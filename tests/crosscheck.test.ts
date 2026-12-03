// Cross-checks against independent sources: the morphological analyzer (IPADIC) checks the conjugation
// engine, the grammar examples and lessons; wanakana checks the kana tables; KANJIDIC checks breakdowns.
import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import { getContent, getParser, parse } from './helpers';
import type { Content } from '../src/lib/data';
import { splitForms } from '../src/lib/data';
import { conjugate } from '../src/lib/conjugate';
import { GRAMMAR, clozeParts } from '../src/data/grammar';
import { LESSONS } from '../src/data/lessons';
import { ALL_KANA } from '../src/data/kana';
import { toRomaji, toHiragana, toKatakana } from 'wanakana';

let c: Content;
beforeAll(async () => { c = await getContent(); await getParser(); });
const report: Record<string, string[]> = {};
const note = (k: string, s: string) => (report[k] ??= []).push(s);
const write = () => fs.writeFileSync('/tmp/crosscheck-report.json', JSON.stringify(report, null, 1));

describe('conjugation engine vs the analyzer', () => {
  it('every conjugated form is recognized as the same verb', async () => {
    const p = await getParser();
    let n = 0, bad = 0;
    for (const v of c.vocab.values()) {
      if (!v.c || !/^(v1|v5|vk|vs-i|adj-i|adj-ix)/.test(v.c) || /[～〜]/.test(v.w)) continue;
      const w = splitForms(v.w)[0], r = splitForms(v.r)[0];
      const cj = conjugate(w, r, v.c);
      if (!cj) continue;
      for (const f of cj.forms) {
        // the analyzer lists causatives and potentials as verbs of their own (働かせる, 書ける): not a test of the engine
        if (['plain', 'imperative', 'prohibitive', 'sa', 'sou', 'adverb', 'causative', 'causpass', 'potential', 'passive'].includes(f.key)) continue;
        if (v.l < 4 || /[ぁ-ゖ]{2,}[一-龯]|[一-龯][ぁ-ゖ]+[一-龯]/.test(w)) continue; // N5–N4 words, no compounds (噛み切る)
        n++;
        const toks = p.tok.tokenize(f.text);
        // the first token must be the verb/adjective itself, with the right dictionary form
        const head = toks[0]?.details;
        const ok = head && (head[6] === w || head[6] === toHiragana(w) || (v.c.startsWith('vs') && head[6] === 'する') || (f.key === 'potential' && head[0] === '動詞'));
        if (!ok) { bad++; note('conjugation', `${w} ${f.key}: ${f.text} → analyzer sees ${toks.map((t) => `${t.surface}(${t.details[6]})`).join(' ')}`); }
      }
    }
    write();
    expect(n).toBeGreaterThan(3000);
    // what remains are the analyzer's homographs (降ります read as 降りる, はいて as はい); an engine bug would show as many more
    expect(bad / n, `${bad} of ${n} forms not recognized; see /tmp/crosscheck-report.json`).toBeLessThan(0.03);
  });
});

describe('grammar examples vs the analyzer', () => {
  it('every example parses into known words', async () => {
    let words = 0, unknown = 0;
    for (const g of GRAMMAR) for (const e of g.examples) {
      for (const w of await parse(e.jp.replace(/\[\[|\]\]/g, ''))) {
        if (w.kind !== 'word') continue;
        words++;
        if (!w.entries.length) { unknown++; note('grammar-unknown', `${g.id}: ${w.text} in ${e.jp}`); }
      }
    }
    write();
    expect(unknown / words).toBeLessThan(0.01);
  });
  it('the blank holds part of the grammar point', () => {
    // the blank shares at least one character with the pattern (しかし for でも / しかし, たくない for たい)
    const bad: string[] = [];
    // patterns named in English (な-adjectives, Causative-passive) and the listed variants are exempt
    const VARIANTS = new Set(['いただけませんか', 'じゃった', 'きた']);
    for (const g of GRAMMAR) for (const e of g.examples) {
      const [, t] = clozeParts(e.jp);
      if (/[A-Za-z]/.test(g.pattern) || VARIANTS.has(t)) continue;
      const chars = new Set([...toHiragana(g.pattern.replace(/[～〜~\s/／・、,()（）A-Za-z]/g, ''))]);
      if (chars.size && ![...toHiragana(t)].some((ch) => chars.has(ch))) bad.push(`${g.id}: pattern ${g.pattern} · blank "${t}"`);
    }
    expect(bad).toEqual([]);
  });
});

describe('lessons vs the analyzer', () => {
  it('Japanese in the lessons is made of real words', async () => {
    const RUN = /[ぁ-ゖァ-ヺー一-龯々]{3,}/g;
    let n = 0, unknown = 0;
    for (const l of LESSONS) for (const m of l.body.replace(/\{[^|{}]+\|[^{}]+\}/g, '').matchAll(RUN)) {
      for (const w of await parse(m[0])) {
        if (w.kind !== 'word') continue;
        n++;
        if (!w.entries.length && /[一-龯]/.test(w.text)) { unknown++; note('lesson-unknown', `${l.id}: ${w.text} in ${m[0]}`); }
      }
    }
    write();
    expect(unknown / n).toBeLessThan(0.005);
  });
});

describe('word readings vs the analyzer', () => {
  it('the analyzer reads most written forms the way the list does', async () => {
    const p = await getParser();
    let n = 0, differ = 0;
    for (const v of c.vocab.values()) {
      const w = splitForms(v.w)[0].replace(/[～〜]/g, '');
      if (!/[一-龯]/.test(w)) continue;
      n++;
      const r = toHiragana(p.tok.tokenize(w).map((t) => (t.details[7] !== '*' ? t.details[7] : t.surface)).join(''));
      const ok = [...splitForms(v.r), ...(v.ar ?? [])].some((x) => toHiragana(x.replace(/[～〜]/g, '')) === r || toHiragana(x.replace(/[～〜]/g, '')).replace(/する$/, '') === r);
      if (!ok) { differ++; note('reading', `${w}: list ${v.r} · analyzer ${r}`); }
    }
    write();
    // single words out of context are ambiguous (今日 きょう/こんにち); a high rate would mean a data problem
    expect(differ / n).toBeLessThan(0.08);
  });
});

describe('breakdowns vs KANJIDIC', () => {
  it('each kanji in a breakdown uses one of its readings (allowing sound changes)', () => {
    const variants = (r: string) => {
      const h = toHiragana(r.replace(/[.-]/g, (m) => (m === '.' ? '' : '')));
      const base = toHiragana(r.split('.')[0].replace(/-/g, ''));
      const out = new Set([h, base]);
      const voice: Record<string, string> = { か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご', さ: 'ざ', し: 'じ', す: 'ず', せ: 'ぜ', そ: 'ぞ', た: 'だ', ち: 'ぢ', つ: 'づ', て: 'で', と: 'ど', は: 'ば', ひ: 'び', ふ: 'ぶ', へ: 'べ', ほ: 'ぼ' };
      const p: Record<string, string> = { は: 'ぱ', ひ: 'ぴ', ふ: 'ぷ', へ: 'ぺ', ほ: 'ぽ' };
      for (const x of [...out]) {
        if (voice[x[0]]) out.add(voice[x[0]] + x.slice(1));
        if (p[x[0]]) out.add(p[x[0]] + x.slice(1));
        if (/[くちつき]$/.test(x)) out.add(x.slice(0, -1) + 'っ');
        if (x === 'ち' || x.endsWith('ち')) out.add(x.slice(0, -1) + 'じ');
      if (x.startsWith('ち')) out.add('じ' + x.slice(1)); // 年中 ねんじゅう
      if (x.startsWith('つ')) out.add('ず' + x.slice(1)); // 融通 ゆうずう
      }
      return out;
    };
    let n = 0, bad = 0;
    for (const v of c.vocab.values()) for (const b of c.dict.get(v.id)?.b ?? []) {
      if (b[2] !== 'o' && b[2] !== 'k') continue;
      if ([...b[0]].length !== 1) continue;
      const k = c.kanji.get(b[0]);
      if (!k) continue;
      n++;
      const all = new Set([...k.on, ...k.kun].flatMap((r) => [...variants(r)]));
      if (!all.has(toHiragana(b[1]))) { bad++; note('breakdown', `${v.w}: ${b[0]} = ${b[1]} (${b[2]}) not among ${[...k.on, ...k.kun].join('、')}`); }
    }
    write();
    expect(n).toBeGreaterThan(3000);
    expect(bad / n).toBeLessThan(0.01);
  });
});

describe('kana tables vs wanakana', () => {
  it('each kana is what its romaji spells', () => {
    // checked from romaji to kana (wanakana turns ファ into "fua" going the other way)
    const bad: string[] = [];
    for (const k of ALL_KANA) {
      const kata = /[ァ-ヺ]/.test(k.kana);
      const spelled = [k.romaji, ...(k.alt ?? [])].map((r) => (kata ? toKatakana(r) : toHiragana(r)));
      // ティ is "ti" in Hepburn but typed "thi"; the keyboard spelling is listed as an alternative
      if (!spelled.includes(k.kana) && toRomaji(k.kana) !== k.romaji && !(k.alt ?? []).some((a) => (kata ? toKatakana(a) : toHiragana(a)) === k.kana)) bad.push(`${k.kana}: ${k.romaji} spells ${spelled.join('/')}`);
    }
    expect(bad).toEqual([]);
  });
});
