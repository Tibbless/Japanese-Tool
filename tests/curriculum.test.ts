// Hand-written content: grammar points, lessons, graded passages, dialogues, compositions, kana.
import { describe, it, expect } from 'vitest';
import { GRAMMAR, grammarById, clozeParts } from '../src/data/grammar';
import { LESSONS } from '../src/data/lessons';
import { BUILTIN_READINGS } from '../src/data/readings';
import { DIALOGUES } from '../src/data/dialogues';
import { PROMPTS } from '../src/data/compositions';
import { KANA_GROUPS, ALL_KANA } from '../src/data/kana';
import { readJson, analyzerReading, getContent } from './helpers';
import { toHiragana } from 'wanakana';


const unmarkedKanji = (s: string) => /[一-龯々]/.test(s.replace(/\{[^|{}]+\|[^{}]+\}/g, ''));
const spoken = (s: string) => s.replace(/\{[^|{}]+\|([^{}]+)\}/g, '$1');
const plain = (s: string) => s.replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1');
const punct = (s: string) => toHiragana(s).replace(/[、。！？!?「」『』（）()…・\s〜～ー]/g, '');

/**
 * Compares hand-written furigana with the analyzer's reading of the same sentence. The analyzer (IPADIC)
 * has known weak spots, all checked by hand: these are its reading → the correct one. Anything else fails.
 */
const ANALYSER_FIXES: [string, string][] = [
  ['いちにん', 'ひとり'], ['ににん', 'ふたり'], ['よんにん', 'よにん'], ['ななじ', 'しちじ'], ['きゅうじ', 'くじ'], ['よんじ', 'よじ'],
  ['にじゅうよんじかん', 'にじゅうよじかん'], ['いちかしょ', 'いっかしょ'], ['おなかがあい', 'おなかがすい'], ['だけあいて', 'だけすいて'],
  ['さんかい', 'さんがい'], ['ちょうがた', 'あさがた'], ['やちゅう', 'よなか'], ['さんじゅうふん', 'さんじゅっぷん'], ['いちしゅうかん', 'いっしゅうかん'],
  ['にっぽん', 'にほん'], ['ひとでふそく', 'ひとでぶそく'], ['りょうしゃのま', 'りょうしゃのあいだ'],
  ['なにですか', 'なんですか'], ['なにぷん', 'なんぷん'], ['なにふん', 'なんぷん'], ['なんふん', 'なんぷん'], ['じゅうぶんぐらい', 'じゅっぷんぐらい'],
];
async function furiganaDiff(text: string) {
  const mine = punct(spoken(text));
  let theirs = punct(await analyzerReading(plain(text)));
  for (const [x, y] of ANALYSER_FIXES) theirs = theirs.split(x).join(y);
  return mine === theirs ? null : { mine, theirs };
}

describe('grammar points', () => {
  it('have a pattern, meaning, formation and examples with one blank each', () => {
    const bad: string[] = [];
    for (const g of GRAMMAR) {
      if (!g.pattern || !g.meaning || !g.formation || !g.note) bad.push(`${g.id}: missing field`);
      if (g.examples.length < 2) bad.push(`${g.id}: fewer than 2 examples`);
      for (const e of g.examples) {
        const n = (e.jp.match(/\[\[/g) ?? []).length;
        if (n !== 1 || (e.jp.match(/\]\]/g) ?? []).length !== 1) bad.push(`${g.id}: example needs exactly one [[blank]]: ${e.jp}`);
        const [, t] = clozeParts(e.jp);
        if (!t.trim()) bad.push(`${g.id}: empty blank in ${e.jp}`);
        if (!e.en) bad.push(`${g.id}: example without translation`);
      }
      for (const s of g.see) if (!grammarById.has(s)) bad.push(`${g.id}: broken link ${s}`);
    }
    expect(GRAMMAR.length).toBeGreaterThan(390);
    expect(bad).toEqual([]);
  });
  it('ids are unique', () => {
    const ids = GRAMMAR.map((g) => g.id);
    expect(ids.length).toBe(new Set(ids).size);
  });
});

describe('lessons', () => {
  it('point at real units and have valid checks', async () => {
    const units = new Set((await getContent()).order.map((u) => u.id));
    const bad: string[] = [];
    for (const l of LESSONS) {
      if (l.unit && !units.has(l.unit)) bad.push(`${l.id}: unknown unit ${l.unit}`);
      if (!l.body || l.body.length < 300) bad.push(`${l.id}: body too short`);
      for (const [q, opts, ans, ex] of l.check) {
        if (!q || !ex) bad.push(`${l.id}: incomplete check`);
        if (ans < 0 || ans >= opts.length) bad.push(`${l.id}: answer index out of range in "${q}"`);
        if (new Set(opts).size !== opts.length) bad.push(`${l.id}: duplicate options in "${q}"`);
      }
    }
    expect(LESSONS.length).toBeGreaterThanOrEqual(39);
    expect(bad).toEqual([]);
  });
});

describe('graded passages', () => {
  it('have complete furigana, valid questions and known key words', () => {
    const vocab = readJson<{ w: string; o?: string }[]>('public/data/vocab.json');
    const jm = readJson<[string, string][]>('public/data/jmdict.json');
    // key words must be addable to reviews: in the study list, or at least in the full dictionary
    const words = new Set([...vocab.flatMap((v) => [...v.w.split(/;\s*/), ...(v.o ? [v.o] : [])]), ...jm.flatMap((r) => r[1].split(/[|#]/))]);
    const bad: string[] = [];
    for (const r of BUILTIN_READINGS) {
      for (const t of [r.title, r.passage, ...r.questions.flatMap((q) => [q.question, ...q.options])]) if (unmarkedKanji(t)) bad.push(`${r.id}: kanji without furigana in "${plain(t).slice(0, 30)}"`);
      for (const q of r.questions) {
        if (q.answer < 0 || q.answer >= q.options.length) bad.push(`${r.id}: answer out of range`);
        if (new Set(q.options).size !== q.options.length) bad.push(`${r.id}: duplicate options`);
      }
      for (const w of r.vocab) if (!words.has(w.word)) bad.push(`${r.id}: key word ${w.word} is in neither the word list nor JMdict`);
    }
    expect(bad).toEqual([]);
  });
  it('furigana agree with the analyzer (apart from its known weak spots)', async () => {
    const bad: string[] = [];
    for (const r of BUILTIN_READINGS) for (const p of [r.title, ...r.passage.split(/(?<=。)/)]) {
      const d = await furiganaDiff(p);
      if (d) bad.push(`${r.id}: ${plain(p).slice(0, 40)}\n   furigana: ${d.mine}\n   analyzer: ${d.theirs}`);
    }
    expect(bad, bad.join('\n')).toEqual([]);
  });
});

describe('dialogues and compositions', () => {
  it('every kanji has furigana', () => {
    const bad: string[] = [];
    for (const d of DIALOGUES) for (const t of [d.title, ...d.lines.map((l) => l.jp)]) if (unmarkedKanji(t)) bad.push(`${d.id}: ${t}`);
    for (const p of PROMPTS) for (const t of [p.title, p.model]) if (unmarkedKanji(t)) bad.push(`${p.id}: ${t.slice(0, 30)}`);
    expect(bad).toEqual([]);
  });
  it('furigana agree with the analyzer (apart from its known weak spots)', async () => {
    const bad: string[] = [];
    const lines = [...DIALOGUES.flatMap((d) => d.lines.map((l) => [d.id, l.jp])), ...PROMPTS.flatMap((p) => p.model.split(/(?<=。)/).map((s) => [p.id, s]))];
    for (const [id, t] of lines) {
      const d = await furiganaDiff(t);
      if (d) bad.push(`${id}: ${plain(t)}\n   furigana: ${d.mine}\n   analyzer: ${d.theirs}`);
    }
    expect(bad, bad.join('\n')).toEqual([]);
  });
  it('dialogues alternate speakers sensibly and have notes', () => {
    for (const d of DIALOGUES) {
      expect(d.lines.length, d.id).toBeGreaterThanOrEqual(6);
      expect(d.lines.some((l) => l.who === 'A') && d.lines.some((l) => l.who === 'B'), d.id).toBe(true);
      expect(d.notes.length, d.id).toBeGreaterThan(0);
    }
  });
  it('composition model answers fit their own length and style', () => {
    for (const p of PROMPTS) {
      const len = [...plain(p.model).replace(/\s/g, '')].length;
      expect(len, `${p.id} model length`).toBeGreaterThanOrEqual(p.min);
      expect(len, `${p.id} model length`).toBeLessThanOrEqual(p.max);
      for (const u of p.use) expect(u.split('|').some((a) => plain(p.model).includes(a)), `${p.id} model uses ${u}`).toBe(true);
    }
  });
});

describe('generated furigana', () => {
  const map = readJson<Record<string, string>>('public/data/furigana.json');
  it('each entry reads as its own text', () => {
    const bad = Object.entries(map).filter(([k, v]) => plain(v) !== k).map(([k]) => k);
    expect(bad).toEqual([]);
  });
  it('covers the grammar examples', () => {
    const RUN = /[ぁ-ゖァ-ヺー一-龯㐀-䶿々〆ヶ0-9０-９]+/g;
    const runs = GRAMMAR.flatMap((g) => g.examples.flatMap((e) => [...e.jp.replace(/\[\[|\]\]/g, ' ').matchAll(RUN)].map((m) => m[0]))).filter((r) => [...r].length >= 2 && /[一-龯]/.test(r));
    const missing = runs.filter((r) => !map[r]);
    expect(missing.length / runs.length).toBeLessThan(0.02);
  });
});

describe('kana', () => {
  it('each kana appears once with a romaji', () => {
    const seen = new Set<string>();
    for (const g of KANA_GROUPS) for (const k of g.chars) {
      expect(k.romaji, k.kana).toMatch(/^[a-z]+$/);
      expect(seen.has(k.kana), `duplicate ${k.kana}`).toBe(false);
      seen.add(k.kana);
    }
    expect(ALL_KANA.length).toBeGreaterThan(200);
  });
});
