// Mock JLPT: timed sections built like the real test (question types, sections and scaled scoring).
import type { Content, Vocab } from './data';
import { splitForms } from './data';
import { GRAMMAR } from '../data/grammar';
import { BUILTIN_READINGS } from '../data/readings';
import { grammarQuestion } from './quiz';
import { contextExample } from './store';
import { hasKanji, sample, shuffle, meaningsOverlap } from './japanese';
import { randomNumberItem } from './numbers';

export interface MQ {
  id: string;
  type: string; // question type label (漢字読み …)
  instruction: string;
  prompt?: string; // text with furigana markup; ⟦…⟧ marks the target
  audio?: string; // listening: text to speak
  passage?: string; // reading: the passage (furigana markup)
  options: string[];
  answer: number;
  explain: string;
}
export interface MockSection { key: string; name: string; jp: string; seconds: number; questions: MQ[]; listening?: boolean }
/** A score group of the real test (scored 0–60 or 0–120, with a minimum). */
export interface ScoreGroup { name: string; jp: string; sections: string[]; max: number; min: number }
export interface MockSpec { level: number; pass: number; groups: ScoreGroup[] }

/** Official pass marks (out of 180) and sectional minimums. */
export function mockSpec(level: number): MockSpec {
  const pass = { 1: 100, 2: 90, 3: 95, 4: 90, 5: 80 }[level] ?? 80;
  if (level >= 4) {
    return { level, pass, groups: [
      { name: 'Language knowledge (vocabulary, grammar) & reading', jp: '言語知識（文字・語彙・文法）・読解', sections: ['vocab', 'grammar', 'reading'], max: 120, min: 38 },
      { name: 'Listening', jp: '聴解', sections: ['listening'], max: 60, min: 19 },
    ] };
  }
  return { level, pass, groups: [
    { name: 'Language knowledge (vocabulary, grammar)', jp: '言語知識（文字・語彙・文法）', sections: ['vocab', 'grammar'], max: 60, min: 19 },
    { name: 'Reading', jp: '読解', sections: ['reading'], max: 60, min: 19 },
    { name: 'Listening', jp: '聴解', sections: ['listening'], max: 60, min: 19 },
  ] };
}

const gloss = (v: Vocab) => v.m.split(/[;,](?![^(]*\))/).slice(0, 2).join(', ').trim();
const strip = (s: string) => s.replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1');
const spoken = (s: string) => s.replace(/\{[^|{}]+\|([^{}]+)\}/g, '$1');
const mc = (correct: string, wrong: string[]) => {
  const options = shuffle([correct, ...[...new Set(wrong)].filter((w) => w && w !== correct).slice(0, 3)]);
  return { options, answer: options.indexOf(correct) };
};

/** Plausible wrong readings, the way JLPT 漢字読み distractors are built: long vowels, っ, voicing. */
export function readingVariants(r: string): string[] {
  const out = new Set<string>();
  const voice: Record<string, string> = { か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご', さ: 'ざ', し: 'じ', す: 'ず', せ: 'ぜ', そ: 'ぞ', た: 'だ', ち: 'じ', つ: 'ず', て: 'で', と: 'ど', は: 'ば', ひ: 'び', ふ: 'ぶ', へ: 'べ', ほ: 'ぼ' };
  const unvoice = Object.fromEntries(Object.entries(voice).map(([a, b]) => [b, a]));
  const chars = [...r];
  chars.forEach((ch, i) => {
    const nx = chars[i + 1];
    // lengthen / shorten vowels
    if (nx === 'う' && i > 0) out.add(chars.filter((_, j) => j !== i + 1).join(''));
    if (/[こそとのほもよろごぞどぼぽょ]/.test(ch) && nx !== 'う') out.add([...chars.slice(0, i + 1), 'う', ...chars.slice(i + 1)].join(''));
    if (nx === 'い' && /[えけせてねへめれげぜでべぺ]/.test(ch)) out.add(chars.filter((_, j) => j !== i + 1).join(''));
    // small っ
    if (ch === 'っ') out.add(chars.filter((_, j) => j !== i).join(''));
    if (i > 0 && i < chars.length - 1 && /[かきくけこさしすせそたちつてとぱぴぷぺぽ]/.test(nx ?? '') && /[くちつき]/.test(ch)) out.add([...chars.slice(0, i), 'っ', ...chars.slice(i + 1)].join(''));
    // voicing
    if (i > 0 && voice[ch]) out.add([...chars.slice(0, i), voice[ch], ...chars.slice(i + 1)].join(''));
    if (i > 0 && unvoice[ch]) out.add([...chars.slice(0, i), unvoice[ch], ...chars.slice(i + 1)].join(''));
    // small ゃゅょ
    if ('ゃゅょ'.includes(ch)) out.add([...chars.slice(0, i), { ゃ: 'や', ゅ: 'ゆ', ょ: 'よ' }[ch]!, ...chars.slice(i + 1)].join(''));
    if (ch === 'ゅ') out.add([...chars.slice(0, i), 'ょ', ...chars.slice(i + 1)].join(''));
    if (ch === 'ょ') out.add([...chars.slice(0, i), 'ゅ', ...chars.slice(i + 1)].join(''));
  });
  out.delete(r);
  return [...out];
}

/** A sentence using the word (dictionary form), with the word marked ⟦…⟧. */
function inSentence(c: Content, v: Vocab): { jp: string; en: string } | null {
  const e = contextExample(c.dict.get(v.id)?.x, v.w);
  if (!e || strip(e[0]).length > 40) return null;
  // mark the word: find it in the furigana text by its plain form
  const plain = e[5];
  const marked = markWord(e[0], plain);
  return marked ? { jp: marked, en: e[1] } : null;
}
function markWord(furi: string, word: string): string | null {
  // walk the furigana text keeping a map from plain offsets to markup offsets
  const segs = furi.split(/(\{[^|{}]+\|[^{}]+\})/g).filter(Boolean);
  let plain = '';
  const pieces: { plain: string; raw: string }[] = [];
  for (const s of segs) {
    const m = s.match(/^\{([^|{}]+)\|([^{}]+)\}$/);
    if (m) pieces.push({ plain: m[1], raw: s });
    else for (const ch of s) pieces.push({ plain: ch, raw: ch });
  }
  plain = pieces.map((p) => p.plain).join('');
  const at = plain.indexOf(word);
  if (at < 0) return null;
  let pos = 0, out = '', open = false, closed = false;
  for (const p of pieces) {
    const a = pos, b = pos + p.plain.length;
    if (!open && a >= at && !closed) { out += '⟦'; open = true; }
    if (open && !closed && a >= at + word.length) { out += '⟧'; closed = true; }
    // a marked-up piece straddling the word edge: give up rather than mark half a word
    if (a < at && b > at) return null;
    if (a < at + word.length && b > at + word.length) return null;
    out += p.raw;
    pos = b;
  }
  if (open && !closed) out += '⟧';
  return out;
}

/** 漢字読み: choose the reading of the underlined word. */
function kanjiReading(c: Content, v: Vocab): MQ | null {
  const w = splitForms(v.w)[0];
  const r = splitForms(v.r)[0];
  if (!hasKanji(w)) return null;
  const s = inSentence(c, v);
  const wrong = sample(readingVariants(r).filter((x) => !splitForms(v.r).includes(x) && !(v.ar ?? []).includes(x)), 3);
  if (wrong.length < 3) return null;
  const { options, answer } = mc(r, wrong);
  return {
    id: `kr:${v.id}`, type: '漢字読み', instruction: 'How is the underlined word read?',
    prompt: s ? s.jp.replace(/⟦([^⟧]*)⟧/, (_, x) => `⟦${strip(x)}⟧`) : `⟦${w}⟧`,
    options, answer, explain: `${w}【${r}】 ${gloss(v)}${s ? ` · ${s.en}` : ''}`,
  };
}

/** 表記: choose how the underlined kana word is written in kanji (distractors swap in look-alike or same-sound kanji). */
function orthography(c: Content, v: Vocab, kanjiPool: string[]): MQ | null {
  const w = splitForms(v.w)[0];
  const r = splitForms(v.r)[0];
  const ks = [...w].filter(hasKanji);
  if (!ks.length) return null;
  const variants = new Set<string>();
  for (const ch of ks) {
    const k = c.kanji.get(ch);
    const alts = [...(k?.la ?? '')].slice(0, 3);
    // same on'yomi kanji of the level make good traps too
    if (k?.on[0]) alts.push(...sample(kanjiPool.filter((x) => x !== ch && c.kanji.get(x)?.on.includes(k.on[0])), 2));
    for (const a of alts) variants.add(w.replace(ch, a));
  }
  // never offer a variant that is itself a real word with this reading
  const real = new Set((c.byReading.get(r) ?? []).flatMap((o) => splitForms(o.w)));
  const wrong = sample([...variants].filter((x) => x !== w && !real.has(x)), 3);
  if (wrong.length < 3) return null;
  const s = inSentence(c, v);
  const { options, answer } = mc(w, wrong);
  return {
    id: `or:${v.id}`, type: '表記', instruction: 'How is the underlined word written?',
    prompt: s ? s.jp.replace(/⟦([^⟧]*)⟧/, () => `⟦${r}⟧`) : `⟦${r}⟧`,
    options, answer, explain: `${r} → ${w}: ${gloss(v)}`,
  };
}

/** 文脈規定: choose the word that fits the sentence. */
function wordInContext(c: Content, v: Vocab, pool: Vocab[]): MQ | null {
  const s = inSentence(c, v);
  if (!s) return null;
  const w = splitForms(v.w)[0];
  const pos = (x: Vocab) => (x.c ?? 'n').replace(/[-].*$/, '').slice(0, 2);
  const same = pool.filter((o) => o.id !== v.id && pos(o) === pos(v) && !meaningsOverlap(o.m, v.m) && splitForms(o.w)[0] !== w);
  const wrong = sample(same, 3).map((o) => splitForms(o.w)[0]);
  if (wrong.length < 3) return null;
  const { options, answer } = mc(w, wrong);
  return { id: `cx:${v.id}`, type: '文脈規定', instruction: 'Which word best fits the blank?', prompt: s.jp.replace(/⟦[^⟧]*⟧/, '（　　）'), options, answer, explain: `${w}: ${gloss(v)} · ${s.en}` };
}

/** Sentence comprehension (reading) and listening items from real example sentences. */
function sentenceItems(c: Content, pool: Vocab[], n: number, listening: boolean): MQ[] {
  const sents = shuffle(pool).flatMap((v) => (c.dict.get(v.id)?.x ?? []).slice(0, 2).map((x) => ({ jp: x[0], en: x[1], v })))
    .filter((s) => strip(s.jp).length >= 8 && strip(s.jp).length <= (listening ? 30 : 45));
  const out: MQ[] = [];
  const used = new Set<string>();
  for (const s of sents) {
    if (out.length >= n) break;
    if (used.has(s.en)) continue;
    const others = sample(sents.filter((o) => o.en !== s.en && o.v.id !== s.v.id), 3).map((o) => o.en);
    if (others.length < 3) continue;
    used.add(s.en);
    const { options, answer } = mc(s.en, others);
    out.push(listening
      ? { id: `ls:${s.jp}`, type: '発話理解', instruction: 'Listen. What was said?', audio: spoken(s.jp), options, answer, explain: `${strip(s.jp)} · ${s.en}` }
      : { id: `rs:${s.jp}`, type: '内容理解（短文）', instruction: 'What does this sentence mean?', prompt: s.jp, options, answer, explain: s.en });
  }
  return out;
}

function listeningWords(pool: Vocab[], n: number): MQ[] {
  return sample(pool, n).flatMap((v) => {
    const others = sample(pool.filter((o) => o.id !== v.id && !meaningsOverlap(o.m, v.m)), 3).map(gloss);
    if (others.length < 3) return [];
    const { options, answer } = mc(gloss(v), others);
    return [{ id: `lw:${v.id}`, type: '語の聞き取り', instruction: 'Listen. What does the word mean?', audio: splitForms(v.r)[0], options, answer, explain: `${splitForms(v.w)[0]}【${splitForms(v.r)[0]}】 ${gloss(v)}` }];
  });
}

function listeningNumbers(n: number): MQ[] {
  const out: MQ[] = [];
  for (let i = 0; i < n; i++) {
    const kind = (['price', 'time', 'date'] as const)[i % 3];
    const it = randomNumberItem(kind);
    const wrong = new Set<string>();
    for (let k = 0; k < 20 && wrong.size < 3; k++) { const o = randomNumberItem(kind); if (o.prompt !== it.prompt) wrong.add(o.prompt); }
    if (wrong.size < 3) continue;
    const { options, answer } = mc(it.prompt, [...wrong]);
    out.push({ id: `ln:${it.prompt}:${i}`, type: '数字の聞き取り', instruction: 'Listen. Which did you hear?', audio: it.spoken, options, answer, explain: `${it.prompt} = ${it.spoken}` });
  }
  return out;
}

/** Builds a full mock test for a JLPT level (5 = N5 … 1 = N1). */
export function buildMock(c: Content, level: number): MockSection[] {
  const pool = [...c.vocab.values()].filter((v) => v.l === level);
  const kanjiPool = [...c.kanji.values()].filter((k) => k.l >= level).map((k) => k.c);
  const take = <T,>(gen: (v: Vocab) => T | null, n: number, from = pool) => {
    const out: T[] = [];
    for (const v of shuffle(from)) { if (out.length >= n) break; const q = gen(v); if (q) out.push(q); }
    return out;
  };
  const vocab: MQ[] = [
    ...take((v) => kanjiReading(c, v), level >= 4 ? 7 : 6),
    ...(level >= 2 ? take((v) => orthography(c, v, kanjiPool), level >= 4 ? 5 : 4) : []),
    ...take((v) => wordInContext(c, v, pool), level >= 4 ? 6 : 7),
  ];
  const gPool = GRAMMAR.filter((g) => g.level === level);
  const grammar: MQ[] = sample(gPool, Math.min(gPool.length, level >= 4 ? 12 : 13)).map((g) => {
    const q = grammarQuestion(g, GRAMMAR.filter((x) => Math.abs(x.level - level) <= 1));
    return { id: q.id, type: '文法形式の判断', instruction: 'Which fits the blank?', prompt: q.main, options: q.options!, answer: q.answer!, explain: `${q.reveal}${q.sub ? ` · ${q.sub}` : ''}` };
  }).filter((q) => q.options.length >= 2);
  const passages = shuffle(BUILTIN_READINGS.filter((r) => r.level === level)).slice(0, level >= 4 ? 1 : 2);
  const reading: MQ[] = [
    ...passages.flatMap((p) => p.questions.map((q, i) => {
      const { options, answer } = mc(q.options[q.answer], q.options.filter((_, j) => j !== q.answer));
      return { id: `rp:${p.id}:${i}`, type: '内容理解（長文）', instruction: q.question, passage: `${p.title}\n${p.passage}`, options, answer, explain: q.explanation };
    })),
    ...sentenceItems(c, pool, level >= 4 ? 5 : 8, false),
  ];
  const listening: MQ[] = shuffle([...sentenceItems(c, pool, 7, true), ...listeningWords(pool, 3), ...listeningNumbers(2)]);
  return [
    { key: 'vocab', name: 'Vocabulary', jp: '文字・語彙', seconds: vocab.length * 45, questions: vocab },
    { key: 'grammar', name: 'Grammar', jp: '文法', seconds: grammar.length * 60, questions: grammar },
    { key: 'reading', name: 'Reading', jp: '読解', seconds: reading.length * 90 + passages.length * 120, questions: reading },
    { key: 'listening', name: 'Listening', jp: '聴解', seconds: listening.length * 45, questions: listening, listening: true },
  ];
}

export interface MockResult {
  level: number; at: number; total: number; pass: number; passed: boolean;
  groups: { jp: string; score: number; max: number; min: number; ok: boolean }[];
}

/**
 * Scaled scores per score group. The real JLPT equates scores across test forms with item
 * response theory; here each group's raw percentage is scaled to its range.
 */
export function scoreMock(level: number, sections: MockSection[], answers: Record<string, number>): MockResult {
  const spec = mockSpec(level);
  const groups = spec.groups.map((g) => {
    const qs = sections.filter((s) => g.sections.includes(s.key)).flatMap((s) => s.questions);
    const right = qs.filter((q) => answers[q.id] === q.answer).length;
    const score = qs.length ? Math.round((g.max * right) / qs.length) : 0;
    return { jp: g.jp, score, max: g.max, min: g.min, ok: score >= g.min };
  });
  const total = groups.reduce((s, g) => s + g.score, 0);
  return { level, at: Date.now(), total, pass: spec.pass, passed: total >= spec.pass && groups.every((g) => g.ok), groups };
}

