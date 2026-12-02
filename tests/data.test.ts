// Integrity of the generated study data (public/data).
import { describe, it, expect } from 'vitest';
import { readJson } from './helpers';
import { splitForms } from '../src/lib/data';
import type { Vocab, Kanji, Detail } from '../src/lib/data';
import { toHiragana } from 'wanakana';

const vocab = readJson<Vocab[]>('public/data/vocab.json');
const kanji = readJson<Kanji[]>('public/data/kanji.json');
const units = readJson<{ id: string; level: number; index: number; kanji: string[]; vocab: string[] }[]>('public/data/units.json');
const dict: Record<string, Detail> = Object.assign({}, ...[5, 4, 3, 2, 1].map((l) => readJson(`public/data/dict-${l}.json`)));
const strokes: Record<string, string[]> = Object.assign({}, ...[6, 5, 4, 3, 2, 1].map((l) => readJson(`public/data/strokes-${l}.json`)));
const KANA = /^[ぁ-ゖァ-ヺー・～〜ゝゞヽヾ]+$/;
const isKanji = (c: string) => /[一-龯㐀-䶿々]/.test(c);

/** Collects failures and reports them all at once (with a cap), so one run shows every problem. */
function collect() {
  const bad: string[] = [];
  return { bad, add: (s: string) => bad.push(s), check: (msg: string) => expect(bad.slice(0, 40), `${msg}: ${bad.length} problems`).toEqual([]) };
}

describe('vocabulary', () => {
  it('has unique ids and complete fields', () => {
    const c = collect();
    const ids = new Set<string>();
    for (const v of vocab) {
      if (ids.has(v.id)) c.add(`duplicate id ${v.id}`);
      ids.add(v.id);
      if (!v.w || !v.r || !v.m?.trim()) c.add(`missing field ${v.id}`);
      if (![1, 2, 3, 4, 5].includes(v.l)) c.add(`bad level ${v.id} ${v.l}`);
    }
    expect(vocab.length).toBeGreaterThan(7900);
    c.check('vocab fields');
  });
  it('readings are kana', () => {
    const c = collect();
    for (const v of vocab) for (const r of [...splitForms(v.r), ...(v.ar ?? [])]) if (!KANA.test(r)) c.add(`${v.id}: reading "${r}"`);
    c.check('readings');
  });
  it('conjugation classes match the word endings', () => {
    const c = collect();
    const END: Record<string, RegExp> = { v1: /[いえ]る$|る$/, v5k: /く$/, 'v5k-s': /く$/, v5g: /ぐ$/, v5s: /す$/, v5t: /つ$/, v5n: /ぬ$/, v5b: /ぶ$/, v5m: /む$/, v5r: /る$/, 'v5r-i': /る$/, v5u: /う$/, 'v5u-s': /う$/, v5aru: /る$/, vk: /る$/, 'adj-i': /い$/, 'adj-ix': /い$/, 'vs-i': /する$/, 'vs-s': /する$/ };
    for (const v of vocab) {
      if (!v.c || !END[v.c]) continue;
      const r = splitForms(v.r)[0].replace(/[～〜]/g, '');
      if (!END[v.c].test(r)) c.add(`${v.id}: ${v.c} but reading ${r}`);
      if (v.c === 'v1' && !/[いきしちにひみりぎじびぴえけせてねへめれげぜでべぺ]る$/.test(r)) c.add(`${v.id}: v1 must end in -iru/-eru (${r})`);
    }
    c.check('conjugation classes');
  });
  it('the dictionary detail matches the word (meanings overlap)', () => {
    const c = collect();
    const words = (s: string) => new Set(s.toLowerCase().replace(/\(.*?\)/g, ' ').split(/[^a-z]+/).filter((w) => w.length > 2).map((w) => w.replace(/(ing|ed|es|s)$/, '')));
    let checked = 0, mismatched = 0;
    for (const v of vocab) {
      const d = dict[v.id];
      if (!d?.s?.length) continue;
      checked++;
      const a = words(v.m), b = words(d.s.map((s) => s[1]).join(' '));
      if (!a.size) continue;
      if (![...a].some((w) => b.has(w) || [...b].some((x) => x.startsWith(w.slice(0, 5)) && w.length >= 5))) { mismatched++; if (/^[ぁ-ゖ]+$/.test(v.w)) c.add(`${v.w}: list "${v.m.slice(0, 30)}" vs dict "${d.s[0][1].slice(0, 30)}"`); }
    }
    expect(checked).toBeGreaterThan(7500);
    expect(mismatched / checked, 'share of words whose dictionary senses share no word with the list meaning').toBeLessThan(0.04);
    // the remaining "mismatches" are paraphrases (おそらく "perhaps" / "probably"); a wrong homophone would show up below
    expect(c.bad.length, c.bad.join('\n')).toBeLessThan(60);
  });
  it('kana words are matched to the right dictionary entry (not a homophone)', () => {
    // each of these was once matched to a homophone: いつ "five", その "garden", なる "bear fruit"…
    const expected: Record<string, RegExp> = {
      'いつ|いつ': /when/, 'その|その': /that|the/, 'ここ|ここ': /here/, 'この|この': /this/, 'そこ|そこ': /there/, 'はい|はい': /yes/,
      'なる|なる': /become/, 'くれる|くれる': /give/, 'ない|ない': /nonexist|not/, 'あれ|あれ': /that/, 'いくら|いくら': /how much/,
      'どう|どう': /how/, 'はく|はく': /put on|wear/, 'コート|コート': /coat/, 'ちょうだい|ちょうだい': /receiv|please/,
      'かかる|かかる': /take/, 'そう; そうです|そう; そうです': /seem|appear|so|way/,
    };
    const bad: string[] = [];
    for (const [id, re] of Object.entries(expected)) {
      const id2 = Object.keys(dict).find((k) => k === id) ?? id;
      const s = dict[id2]?.s?.[0]?.[1] ?? '(missing)';
      if (!re.test(s)) bad.push(`${id}: ${s}`);
    }
    expect(bad).toEqual([]);
  });
});

describe('dictionary detail', () => {
  it('reading breakdowns add up to the word and its reading', () => {
    const c = collect();
    for (const v of vocab) {
      const b = dict[v.id]?.b;
      if (!b) continue;
      const w = splitForms(v.w)[0].replace(/[～〜]/g, '');
      const strip = (x: string) => toHiragana(x.replace(/[～〜]/g, ''));
      const text = b.map((x) => x[0]).join('');
      const reading = b.map((x) => x[1]).join('');
      if (text !== w) c.add(`${v.id}: breakdown text ${text} ≠ ${w}`);
      if (!allR(v).some((r) => strip(r) === strip(reading) || strip(r) === strip(reading) + 'する')) c.add(`${v.id}: breakdown reading ${reading} ≠ ${v.r}`);
    }
    c.check('breakdowns');
  });
  it('example sentences are well formed', () => {
    const c = collect();
    let n = 0;
    for (const [id, d] of Object.entries(dict)) for (const x of d.x ?? []) {
      n++;
      const [jp, en, tid] = x;
      if (!jp || !en || !tid) c.add(`${id}: incomplete example`);
      if (/\{[^|}]*\}|\{[^}]*$|\|[^}]*\|/.test(jp.replace(/\{[^|{}]+\|[^{}]+\}/g, ''))) c.add(`${id}: broken furigana markup ${jp}`);
      for (const m of jp.matchAll(/\{([^|{}]+)\|([^{}]+)\}/g)) {
        if (!/[一-龯㐀-䶿々〆ヶ]/.test(m[1])) c.add(`${id}: furigana on non-kanji ${m[0]}`); // digits only together with a kanji (2日 ふつか)
        if (!KANA.test(m[2])) c.add(`${id}: furigana not kana ${m[0]}`);
      }
    }
    expect(n).toBeGreaterThan(8000);
    c.check('examples');
  });
  it('pitch accents are valid mora positions', () => {
    const c = collect();
    for (const v of vocab) {
      const a = dict[v.id]?.a;
      if (!a) continue;
      const morae = splitForms(v.r)[0].replace(/[ゃゅょぁぃぅぇぉャュョァィゥェォ]/g, '').length;
      for (const n of a.split(',').map(Number)) if (!Number.isInteger(n) || n < 0 || n > morae) c.add(`${v.id}: accent ${a} for ${morae} morae`);
    }
    c.check('pitch');
  });
  it('alternative spellings are clean words', () => {
    const c = collect();
    for (const [id, d] of Object.entries(dict)) for (const f of d.af ?? []) if (/\s|\(|\)/.test(f.replace(/ \((rare|old)\)$/, ''))) c.add(`${id}: "${f}"`);
    c.check('alternative spellings');
  });
});

const allR = (v: Vocab) => [...splitForms(v.r), ...(v.ar ?? [])];

describe('kanji', () => {
  it('have meanings, readings and a level', () => {
    const c = collect();
    for (const k of kanji) {
      if (!k.m.length) c.add(`${k.c}: no meaning`);
      if (!k.on.length && !k.kun.length) c.add(`${k.c}: no reading`);
      // on'yomi may be marked as a suffix form (観音 かん-のん); a few kun'yomi are katakana loanwords (粉 デシメートル)
      for (const r of k.on) if (!/^-?[ぁ-ゖァ-ヺー]+$/.test(r)) c.add(`${k.c}: on'yomi ${r}`);
      for (const r of k.kun) if (!/^-?([ぁ-ゖー]+(\.[ぁ-ゖ]+)?|[ァ-ヺー]+)-?$/.test(r)) c.add(`${k.c}: kun'yomi ${r}`);
      if (![1, 2, 3, 4, 5].includes(k.l)) c.add(`${k.c}: level ${k.l}`);
    }
    expect(kanji.length).toBeGreaterThan(2100);
    c.check('kanji');
  });
  it('stroke data matches the stroke count and every path is valid SVG', () => {
    const c = collect();
    const N: Record<string, number> = { m: 2, c: 6, s: 4, l: 2, h: 1, v: 1, q: 4, t: 2, a: 7, z: 0 };
    let paths = 0, countMismatch = 0;
    for (const k of kanji) {
      const s = strokes[k.c];
      if (!s) { c.add(`${k.c}: no stroke data`); continue; }
      if (k.s && s.length !== k.s) countMismatch++;
      for (const p of s) {
        paths++;
        if (!/^[Mm]/.test(p)) c.add(`${k.c}: path doesn't start with M`);
        for (const seg of p.match(/[a-zA-Z][^a-zA-Z]*/g) ?? []) {
          const nums = (seg.slice(1).match(/-?\d*\.?\d+/g) ?? []).length;
          const n = N[seg[0].toLowerCase()];
          if (n === undefined || (n ? nums === 0 || nums % n !== 0 : nums !== 0)) { c.add(`${k.c}: bad segment "${seg}"`); break; }
        }
      }
    }
    expect(paths).toBeGreaterThan(20000);
    // KanjiVG and KANJIDIC occasionally count a stroke differently; it must stay rare
    expect(countMismatch / kanji.length).toBeLessThan(0.02);
    c.check('strokes');
  });
  it('every kana has stroke data', async () => {
    const { ALL_KANA } = await import('../src/data/kana');
    const missing = ALL_KANA.filter((k) => [...k.kana].length === 1 && !strokes[k.kana]).map((k) => k.kana);
    expect(missing).toEqual([]);
  });
});

describe('units', () => {
  it('cover every word and kanji exactly once, with valid ids', () => {
    const c = collect();
    const vIds = new Set(vocab.map((v) => v.id)), kIds = new Set(kanji.map((k) => k.c));
    const seenV = new Map<string, string>(), seenK = new Map<string, string>();
    for (const u of units) {
      for (const id of u.vocab) { if (!vIds.has(id)) c.add(`${u.id}: unknown word ${id}`); if (seenV.has(id)) c.add(`${id} in ${seenV.get(id)} and ${u.id}`); seenV.set(id, u.id); }
      for (const ch of u.kanji) { if (!kIds.has(ch)) c.add(`${u.id}: unknown kanji ${ch}`); if (seenK.has(ch)) c.add(`${ch} in ${seenK.get(ch)} and ${u.id}`); seenK.set(ch, u.id); }
    }
    for (const v of vocab) if (!seenV.has(v.id)) c.add(`word not in any unit: ${v.id}`);
    for (const k of kanji) if (!seenK.has(k.c)) c.add(`kanji not in any unit: ${k.c}`);
    c.check('units');
  });
  it('words belong to a unit of their own level', () => {
    const c = collect();
    const level = new Map(vocab.map((v) => [v.id, v.l]));
    for (const u of units) for (const id of u.vocab) if (level.get(id) !== u.level) c.add(`${id} (N${level.get(id)}) in ${u.id}`);
    c.check('unit levels');
  });
});

describe('full dictionary and feed', () => {
  const jm = readJson<[string, string, string, string, [string, string, string][], number][]>('public/data/jmdict.json');
  it('jmdict rows are well formed', () => {
    const c = collect();
    for (const r of jm.slice(0, 220000)) {
      if (r.length !== 6) { c.add(`row length ${r[0]}`); continue; }
      const [id, , readings, ranks, senses] = r;
      if (!readings) c.add(`${id}: no reading`);
      if (ranks.split('|').length !== readings.split('|').length) c.add(`${id}: ranks don't align with readings`);
      if (!senses.length || senses.some((s) => !s[1])) c.add(`${id}: empty sense`);
    }
    expect(jm.length).toBeGreaterThan(200000);
    c.check('jmdict');
  });
  it('feed sentences reference real words', () => {
    const file = readJson<{ check: string; rows: [string, string, string, string, (number | string)[]][] }>('public/data/feed.json');
    expect(file.check, 'feed built from the current word list').toBe(`${vocab.length}:${vocab[0].id}:${vocab[vocab.length - 1].id}`);
    const feed = file.rows;
    const ids = new Set(jm.map((r) => r[0]));
    const c = collect();
    for (const [jp, en, , , keys] of feed) {
      if (!jp || !en || !keys.length) c.add(`incomplete: ${jp}`);
      for (const k of keys) {
        if (typeof k === 'number' && (k < -1 || k >= vocab.length)) c.add(`${jp}: bad index ${k}`);
        if (typeof k === 'string' && !ids.has(k.slice(1))) c.add(`${jp}: unknown entry ${k}`);
      }
    }
    expect(feed.length).toBeGreaterThan(25000);
    c.check('feed');
  });
});
