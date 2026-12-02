// Practice exercise generators. Everything is built from what the learner has studied (plus an optional
// "stretch" slice of upcoming material), in many formats so recall stays active and flexible.
import type { Content, Kanji, Vocab } from './data';
import { splitForms } from './data';
import type { Question } from './quiz';
import { kanjiQuestions, kanjiFromMeaning, vocabQuestions, produceQuestion, grammarQuestion, grammarFromMeaning } from './quiz';
import { GRAMMAR, type GrammarPoint } from '../data/grammar';
import { parseFurigana, shuffle, sample, hasKanji, toHiragana, meaningsOverlap } from './japanese';
import { conjugate } from './conjugate';
import { randomNumberItem, numberDistractors } from './numbers';
import { pendingItems, currentUnit } from './progress';
import { State, type CardRec } from './srs';
import type { UnitProgress } from './store';

export type PKind = 'choice' | 'type' | 'tf' | 'order' | 'match';
export interface PQ extends Omit<Question, 'kind'> {
  kind: PKind;
  label: string; // exercise name shown to the learner
  ruby?: string; // furigana text shown instead of main; ⟦…⟧ marks the target
  truth?: boolean; // tf
  statement?: string; // tf
  chunks?: string[]; // order: chunks in the correct order (furigana markup allowed)
  pairs?: [string, string][]; // match
  item?: string; // item key for weak-spot tracking
  rule?: string; // extra explanation after answering
  heard?: string; // dictation: phonetic spelling also accepted
}

export interface Ctx {
  content: Content;
  vocab: Vocab[];
  kanji: Kanji[];
  grammar: GrammarPoint[];
  sentences: { jp: string; en: string; v: Vocab }[];
  level: number;
  weak?: Set<string>;
}

const strip = (s: string) => s.replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1');
const spoken = (s: string) => s.replace(/\{[^|{}]+\|([^{}]+)\}/g, '$1');
const m1 = (v: Vocab) => v.m.split(/[,;]/)[0].trim();
const m3 = (v: Vocab) => v.m.split(/[,;]/).slice(0, 3).join(', ');
const pick = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)];
const choice = (correct: string, wrong: string[]) => {
  const options = shuffle([correct, ...[...new Set(wrong)].filter((w) => w && w !== correct).slice(0, 3)]);
  return { options, answer: options.indexOf(correct) };
};

/** Builds the practice pool: studied items, topped up from the current level, plus optional stretch items. */
export function buildCtx(content: Content, cards: Record<string, CardRec>, units: Record<string, UnitProgress>, exams: Record<string, { passed: boolean }>, stretch: boolean): Ctx {
  const vocab = [...content.vocab.values()].filter((v) => cards[`vocab:${v.id}:meaning`]);
  const kanji = [...content.kanji.values()].filter((k) => cards[`kanji:${k.c}:meaning`]);
  const grammar = GRAMMAR.filter((g) => cards[`grammar:${g.id}:cloze`]);
  const cur = currentUnit(content, units, exams);
  const level = cur.level === 6 ? 5 : cur.level;
  // top up thin pools with the first units of the current level so practice works from day one
  if (vocab.length < 30) vocab.push(...[...content.vocab.values()].filter((v) => v.l === level && !vocab.includes(v)).sort((a, b) => a.f - b.f).slice(0, 60 - vocab.length));
  if (kanji.length < 15) kanji.push(...[...content.kanji.values()].filter((k) => k.l === level && !kanji.includes(k)).slice(0, 30 - kanji.length));
  if (grammar.length < 10) grammar.push(...GRAMMAR.filter((g) => g.level === level && !grammar.includes(g)).slice(0, 15 - grammar.length));
  if (stretch) {
    for (const it of pendingItems(content, units, exams, cards, 40)) {
      if (it.kind === 'vocab') { const v = content.vocab.get(it.key); if (v && !vocab.includes(v)) vocab.push(v); }
      if (it.kind === 'kanji') { const k = content.kanji.get(it.key); if (k && !kanji.includes(k)) kanji.push(k); }
      if (it.kind === 'grammar') { const g = GRAMMAR.find((x) => x.id === it.key); if (g && !grammar.includes(g)) grammar.push(g); }
    }
  }
  const sentences = vocab.flatMap((v) => (content.dict.get(v.id)?.x ?? []).map((x) => ({ jp: x[0], en: x[1], v })))
    .filter((s) => strip(s.jp).length <= 36);
  return { content, vocab, kanji, grammar, sentences, level };
}

const vocabPool = (c: Ctx) => (c.weak?.size ? c.vocab.filter((v) => c.weak!.has(`vocab:${v.id}`)) : c.vocab);
const kanjiPool = (c: Ctx) => (c.weak?.size ? c.kanji.filter((k) => c.weak!.has(`kanji:${k.c}`)) : c.kanji);
const grammarPool = (c: Ctx) => (c.weak?.size ? c.grammar.filter((g) => c.weak!.has(`grammar:${g.id}`)) : c.grammar);
const sentencePool = (c: Ctx) => (c.weak?.size ? c.sentences.filter((s) => c.weak!.has(`vocab:${s.v.id}`)) : c.sentences);

// ---------- particles & chunking on furigana text ----------
const PARTICLES = ['は', 'が', 'を', 'に', 'で', 'へ', 'と', 'も'];
const AMBIGUOUS: Record<string, string[]> = { は: ['が', 'も'], が: ['は', 'も', 'を'], を: ['が'], に: ['へ', 'で'], へ: ['に'], で: ['に'], と: ['や'], も: ['は', 'が'] };
interface Tok { text: string; kanji: boolean }
function tokens(jp: string): Tok[] {
  const out: Tok[] = [];
  for (const seg of parseFurigana(jp)) {
    if (seg.ruby) out.push({ text: `{${seg.base}|${seg.ruby}}`, kanji: true });
    else for (const ch of seg.base) out.push({ text: ch, kanji: /[一-鿿゠-ヿ]/.test(ch) });
  }
  return out;
}
/** Index of particle-like kana that sit between two content words (after kanji/katakana, before kanji/katakana/、). */
function particleSlots(t: Tok[]) {
  const slots: number[] = [];
  for (let i = 1; i < t.length - 1; i++) {
    if (!PARTICLES.includes(t[i].text) || !t[i - 1].kanji) continue;
    if (t[i + 1].kanji || t[i + 1].text === '、') slots.push(i);
  }
  return slots;
}

// ---------- generators ----------
type Gen = (c: Ctx) => PQ | null;

const sentenceMeaning: Gen = (c) => {
  const pool = sentencePool(c);
  if (pool.length < 4) return null;
  const s = pick(pool);
  const others = sample(c.sentences.filter((o) => o.en !== s.en), 6).map((o) => o.en);
  const { options, answer } = choice(s.en, others);
  return { id: `pm:${s.jp}`, label: 'Read & understand', instruction: 'What does this sentence mean?', main: '', ruby: s.jp, kind: 'choice', options, answer, audio: spoken(s.jp), reveal: strip(s.jp), skill: 'vocab', item: `vocab:${s.v.id}` };
};
const sentenceListen: Gen = (c) => {
  const q = sentenceMeaning(c);
  if (!q) return null;
  return { ...q, id: `pl:${q.id}`, label: 'Listening', instruction: 'Listen. What was said?', ruby: undefined, main: '', skill: 'listening' };
};
const dictation: Gen = (c) => {
  const pool = sentencePool(c).filter((s) => strip(s.jp).length <= 18);
  if (!pool.length) return null;
  const s = pick(pool);
  const kana = spoken(s.jp).replace(/[。、！？!?「」]/g, '');
  // the particles は/へ/を are heard as わ/え/お; accept either spelling
  const heard = kana.replace(/は/g, 'わ').replace(/へ/g, 'え').replace(/を/g, 'お').replace(/ぢ/g, 'じ').replace(/づ/g, 'ず');
  return { id: `pd:${s.jp}`, label: 'Dictation', instruction: 'Listen and type what you hear (in kana)', main: '', sub: s.en, kind: 'type', input: 'kana', accept: [kana, strip(s.jp)], heard, audio: spoken(s.jp), reveal: strip(s.jp), skill: 'listening', item: `vocab:${s.v.id}` };
};
const readingInContext: Gen = (c) => {
  const pool = sentencePool(c).filter((s) => s.jp.includes('{'));
  for (let tries = 0; tries < 8 && pool.length; tries++) {
    const s = pick(pool);
    const segs = parseFurigana(s.jp);
    // only quiz a segment whose reading agrees with the dictionary entry of the word it belongs to
    const reading = toHiragana(splitForms(s.v.r)[0]);
    const idx = segs.map((g, i) => (g.ruby && s.v.w.includes(g.base) && reading.includes(toHiragana(g.ruby)) ? i : -1)).filter((i) => i >= 0);
    if (!idx.length) continue;
    const target = pick(idx);
    const ruby = segs.map((g, i) => (i === target ? `⟦${g.base}⟧` : g.ruby ? `{${g.base}|${g.ruby}}` : g.base)).join('');
    return { id: `pr:${s.jp}`, label: 'Reading in context', instruction: 'How is the highlighted word read? Type it in kana', main: '', ruby, sub: s.en, kind: 'type', input: 'kana', accept: [segs[target].ruby!], reveal: `${segs[target].base} = ${segs[target].ruby}`, audio: spoken(s.jp), skill: 'kanji', item: `vocab:${s.v.id}` };
  }
  return null;
};
const wordCloze: Gen = (c) => {
  const pool = sentencePool(c);
  for (let tries = 0; tries < 8 && pool.length; tries++) {
    const s = pick(pool);
    const x = c.content.dict.get(s.v.id)?.x?.find((e) => e[0] === s.jp);
    const form = x?.[5];
    if (!form || !strip(s.jp).includes(form)) continue;
    const posOf = (v: Vocab) => (c.content.dict.get(v.id)?.s?.[0]?.[0] ?? '').split(',')[0];
    const same = c.vocab.filter((o) => o.id !== s.v.id && posOf(o) === posOf(s.v) && !o.w.includes(form) && !meaningsOverlap(o.m, s.v.m)).map((o) => splitForms(o.w)[0]);
    if (same.length < 3) continue;
    const { options, answer } = choice(form, sample(same, 5));
    const plain = strip(s.jp).replace(form, '＿＿');
    return { id: `pw:${s.jp}`, label: 'Missing word', instruction: 'Which word fits the blank?', main: plain, sub: s.en, kind: 'choice', options, answer, audio: spoken(s.jp), reveal: `${strip(s.jp)}`, skill: 'vocab', item: `vocab:${s.v.id}` };
  }
  return null;
};
const particle: Gen = (c) => {
  const pool = [...sentencePool(c).map((s) => ({ jp: s.jp, en: s.en, item: `vocab:${s.v.id}` }))];
  for (let tries = 0; tries < 12 && pool.length; tries++) {
    const s = pick(pool);
    const t = tokens(s.jp);
    const slots = particleSlots(t);
    if (!slots.length) continue;
    const i = pick(slots);
    const p = t[i].text;
    const wrong = PARTICLES.filter((x) => x !== p && !(AMBIGUOUS[p] ?? []).includes(x));
    const { options, answer } = choice(p, sample(wrong, 3));
    const ruby = t.map((x, j) => (j === i ? '⟦＿⟧' : x.text)).join('');
    return { id: `pp:${s.jp}:${i}`, label: 'Particles', instruction: 'Which particle goes in the blank (as in the original)?', main: '', ruby, sub: s.en, kind: 'choice', options, answer, audio: spoken(s.jp), reveal: strip(s.jp), skill: 'grammar', item: s.item };
  }
  return null;
};
const sentenceOrder: Gen = (c) => {
  const pool = [...sentencePool(c)];
  for (let tries = 0; tries < 12 && pool.length; tries++) {
    const s = pick(pool);
    const t = tokens(s.jp);
    const cuts = new Set(particleSlots(t));
    t.forEach((x, i) => { if (x.text === '、') cuts.add(i); });
    const chunks: string[] = [];
    let cur = '';
    t.forEach((x, i) => { cur += x.text; if (cuts.has(i)) { chunks.push(cur); cur = ''; } });
    if (cur) chunks.push(cur);
    if (chunks.length < 3 || chunks.length > 6 || new Set(chunks).size !== chunks.length) continue;
    return { id: `po:${s.jp}`, label: 'Sentence building', instruction: 'Put the pieces in order to make the sentence', main: '', sub: s.en, kind: 'order', chunks, audio: spoken(s.jp), reveal: strip(s.jp), skill: 'grammar', item: `vocab:${s.v.id}` };
  }
  return null;
};
const matchPairs: Gen = (c) => {
  const useKanji = Math.random() < 0.35 && kanjiPool(c).length >= 5;
  if (useKanji) {
    const ks = sample(kanjiPool(c), 5);
    if (ks.some((a, i) => ks.some((b, j) => i < j && meaningsOverlap(a.m[0], b.m[0])))) return null;
    return { id: `pmk:${ks.map((k) => k.c).join('')}`, label: 'Match', instruction: 'Match each kanji with its meaning', main: '', kind: 'match', pairs: ks.map((k) => [k.c, k.m[0]]), reveal: ks.map((k) => `${k.c} ${k.m[0]}`).join(' · '), skill: 'kanji' };
  }
  const vs = sample(vocabPool(c), 5);
  if (vs.length < 4 || vs.some((a, i) => vs.some((b, j) => i < j && (meaningsOverlap(a.m, b.m) || a.r === b.r)))) return null;
  const byReading = Math.random() < 0.4 && vs.every((v) => hasKanji(v.w));
  return {
    id: `pmv:${vs.map((v) => v.id).join()}`, label: 'Match', instruction: byReading ? 'Match each word with its reading' : 'Match each word with its meaning', main: '', kind: 'match',
    pairs: vs.map((v) => [splitForms(v.w)[0], byReading ? splitForms(v.r)[0] : m1(v)]), reveal: vs.map((v) => `${v.w} ${v.r} ${m1(v)}`).join(' · '), skill: 'vocab',
  };
};
const trueFalse: Gen = (c) => {
  const r = Math.random();
  if (r < 0.55) {
    const v = pick(vocabPool(c));
    if (!v) return null;
    const truth = Math.random() < 0.5;
    const wrongs = c.vocab.filter((o) => o.id !== v.id && !meaningsOverlap(o.m, v.m));
    if (!truth && !wrongs.length) return null;
    const shown = truth ? m3(v) : m3(pick(wrongs));
    return { id: `ptv:${v.id}`, label: 'True or false', instruction: 'True or false?', main: splitForms(v.w)[0], statement: `means "${shown}"`, truth, kind: 'tf', audio: splitForms(v.r)[0], reveal: `${v.w}【${v.r}】 ${v.m}`, skill: 'vocab', item: `vocab:${v.id}` };
  }
  if (r < 0.85) {
    const k = pick(kanjiPool(c));
    if (!k) return null;
    const truth = Math.random() < 0.5;
    const readings = [...k.on, ...k.kun.map((x) => x.replace(/\..*/, '').replace(/-/g, ''))].filter(Boolean);
    const other = pick(c.kanji.filter((o) => o.c !== k.c));
    const wrong = [...(other?.on ?? []), ...(other?.kun ?? [])].map((x) => x.replace(/\..*/, '').replace(/-/g, '')).find((x) => x && !readings.includes(x));
    if (!readings.length || (!truth && !wrong)) return null;
    return { id: `ptk:${k.c}`, label: 'True or false', instruction: 'True or false?', main: k.c, statement: `can be read ${truth ? pick(readings) : wrong}`, truth, kind: 'tf', reveal: `${k.c}: ${readings.join('、')}`, skill: 'kanji', item: `kanji:${k.c}` };
  }
  const g = pick(grammarPool(c));
  if (!g) return null;
  const truth = Math.random() < 0.5;
  const shown = truth ? g.meaning : pick(GRAMMAR.filter((o) => o.id !== g.id && o.level >= g.level - 1 && !g.see.includes(o.id) && !meaningsOverlap(o.meaning, g.meaning))).meaning;
  return { id: `ptg:${g.id}`, label: 'True or false', instruction: 'True or false?', main: g.pattern, statement: `means "${shown}"`, truth, kind: 'tf', reveal: `${g.pattern}: ${g.meaning}`, skill: 'grammar', item: `grammar:${g.id}` };
};
const homophone: Gen = (c) => {
  const candidates = vocabPool(c).filter((v) => hasKanji(v.w) && !/[～〜]/.test(v.w) && (c.content.byReading.get(splitForms(v.r)[0]) ?? []).filter((o) => hasKanji(o.w) && o.w !== v.w).length >= 1);
  if (!candidates.length) return null;
  const v = pick(candidates);
  const r = splitForms(v.r)[0];
  const others = (c.content.byReading.get(r) ?? []).filter((o) => hasKanji(o.w) && o.w !== v.w && !/[～〜]/.test(o.w) && !meaningsOverlap(o.m, v.m)).map((o) => splitForms(o.w)[0]);
  if (!others.length) return null;
  const { options, answer } = choice(splitForms(v.w)[0], others);
  return { id: `ph:${v.id}`, label: 'Same sound', instruction: `${r}: which spelling means "${m3(v)}"?`, main: r, kind: 'choice', options, answer, audio: r, reveal: `${v.w} = ${v.m}`, skill: 'kanji', item: `vocab:${v.id}`, rule: 'Same sound, different kanji: the kanji carry the meaning that speech leaves ambiguous.' };
};
/** Pitch accent as ‾high / _low per mora, with a following が (0 flat, 1 high first, n = drop after the n-th mora). */
const pitchWord = (r0: string, a: number) => {
  const r = `${r0}が`; // the particle shows the difference between flat [0] and a drop at the very end [n]
  const mo = r.match(/.[ゃゅょぁぃぅぇぉ]?/g) ?? [];
  const hi = (i: number) => (a === 1 ? i === 0 : i > 0 && (a === 0 || i < a));
  return mo.map((m, i) => (hi(i) ? `‾${m}` : `_${m}`)).join('');
};
/** Same sound, different pitch (箸 はし vs 橋 はし): hear one and pick it. Trains the ear for pitch accent. */
const pitch: Gen = (c) => {
  const accentOf = (id: string) => { const a = c.content.dict.get(id)?.a; return a ? Number(a.split(',')[0]) : null; };
  for (let tries = 0; tries < 20; tries++) {
    // nouns with a single reading (a voice reading 四 as よん, not し, would give the wrong answer; 〜が needs a noun)
    const ok = (o: Vocab) => hasKanji(o.w) && !/[～〜]/.test(o.w) && !o.c && !o.ar?.length && !/[;；]/.test(o.r) && !/^[一二三四五六七八九十百千万]$/.test(o.w);
    const v = pick(vocabPool(c));
    if (!v || !ok(v)) continue;
    const r = splitForms(v.r)[0];
    const a = accentOf(v.id);
    if (a === null) continue;
    // one word per accent pattern: words that also share the pitch can't be told apart by ear
    const byAccent = new Map<number, Vocab>([[a, v]]);
    for (const o of c.content.byReading.get(r) ?? []) {
      const oa = accentOf(o.id);
      if (oa !== null && !byAccent.has(oa) && ok(o) && splitForms(o.r)[0] === r) byAccent.set(oa, o);
    }
    if (byAccent.size < 2) continue;
    const opts = [...byAccent.values()].slice(0, 4);
    const label = (o: Vocab) => `${splitForms(o.w)[0]} (${m1(o)})`;
    const { options, answer } = choice(label(v), opts.filter((o) => o !== v).map(label));
    const shapes = opts.map((o) => `${splitForms(o.w)[0]} ${pitchWord(r, accentOf(o.id)!)} [${accentOf(o.id)}]`).join(' · ');
    return {
      id: `pa:${v.id}`, label: 'Pitch accent', instruction: `Listen: which ${r}(が) is it? Same sounds, different pitch.`, main: '', kind: 'choice', options, answer,
      audio: `${splitForms(v.w)[0]}が`, reveal: `${label(v)} · ${shapes}`, skill: 'listening', item: `vocab:${v.id}`,
      rule: 'Spoken with が after it, because some pairs differ only there. Tokyo pitch: ‾ high, _ low; [0] stays high into the particle, [1] drops after the first mora, [n] after the n-th. Text-to-speech voices are usually right on common words, but not always.',
    };
  }
  return null;
};
const antonym: Gen = (c) => {
  const pool = vocabPool(c).flatMap((v) => (c.content.dict.get(v.id)?.s ?? []).filter((s) => s[5]).map((s) => ({ v, ant: s[5]!.split('|')[0].split('・')[0] })));
  if (!pool.length) return null;
  const { v, ant } = pick(pool);
  const same = c.vocab.filter((o) => o.c === v.c && o.id !== v.id && splitForms(o.w)[0] !== ant).map((o) => splitForms(o.w)[0]);
  if (same.length < 2) return null;
  const { options, answer } = choice(ant, sample(same, 3));
  const av = [...c.content.vocab.values()].find((o) => splitForms(o.w).includes(ant));
  return { id: `pa:${v.id}`, label: 'Opposites', instruction: `What is the opposite of ${splitForms(v.w)[0]} (${m1(v)})?`, main: splitForms(v.w)[0], kind: 'choice', options, answer, reveal: `${v.w} ↔ ${ant}${av ? ` (${m1(av)})` : ''}`, skill: 'vocab', item: `vocab:${v.id}` };
};
function transPartner(c: Ctx, v: Vocab) {
  const posOf = (x: Vocab) => (c.content.dict.get(x.id)?.s ?? []).slice(0, 2).flatMap((s) => s[0].split(','));
  const p = posOf(v);
  const t = p.includes('vt') ? 'vt' : p.includes('vi') ? 'vi' : null;
  const lead = v.w.match(/^[一-鿿]+/)?.[0];
  if (!t || !lead) return null;
  for (const o of c.content.withKanji.get(lead[0]) ?? []) {
    // a partner spelled the same (開く ひらく / 開く あく) can't be told apart in the options
    if (o.id === v.id || splitForms(o.w)[0] === splitForms(v.w)[0] || !o.c?.startsWith('v') || !o.w.startsWith(lead) || !/^[ぁ-ゖ]+$/.test(o.w.slice(lead.length))) continue;
    const op = posOf(o);
    if (op.includes(t === 'vt' ? 'vi' : 'vt') && !op.includes(t)) return { o, t };
  }
  return null;
}
const transitivity: Gen = (c) => {
  const verbs = vocabPool(c).filter((v) => v.c?.startsWith('v') && !v.c.startsWith('vs'));
  for (let tries = 0; tries < 10 && verbs.length; tries++) {
    const v = pick(verbs);
    const p = transPartner(c, v);
    if (!p) continue;
    const vt = p.t === 'vt' ? v : p.o, vi = p.t === 'vt' ? p.o : v;
    const askVt = Math.random() < 0.5;
    const target = askVt ? vt : vi;
    const { options, answer } = choice(splitForms(target.w)[0], [splitForms((askVt ? vi : vt).w)[0]]);
    return {
      id: `pt:${v.id}`, label: 'Transitive or intransitive', main: '', kind: 'choice', options, answer, skill: 'grammar', item: `vocab:${v.id}`,
      instruction: askVt ? `Which one takes を (someone does it to something): "${m1(vt)}"?` : `Which one happens by itself (が, no object): "${m1(vi)}"?`,
      reveal: `${vt.w} (transitive, を) ↔ ${vi.w} (intransitive, が)`, rule: 'Transitive verbs take an object with を; their intransitive partners describe the change itself with が.',
    };
  }
  return null;
};
const conjTrap: Gen = (c) => {
  const pool = vocabPool(c).filter((v) => v.c && /^(v1|v5|vk|vs-i|adj-i|adj-ix)/.test(v.c));
  for (let tries = 0; tries < 10 && pool.length; tries++) {
    const v = pick(pool);
    const w = splitForms(v.w)[0], r = splitForms(v.r)[0];
    const conj = conjugate(w, r, v.c);
    if (!conj) continue;
    const forms = conj.forms.filter((f) => f.level >= Math.min(5, c.level) && f.key !== 'plain' && f.key !== 'noun');
    if (!forms.length) continue;
    const f = pick(forms);
    // traps: the same form built with the wrong verb class, and neighbouring forms of the same word
    const wrongClass = v.c!.startsWith('v5') ? 'v1' : v.c === 'v1' ? 'v5r' : null;
    const traps = [
      ...(wrongClass ? [conjugate(w, r, wrongClass)?.forms.find((x) => x.key === f.key)?.text] : []),
      ...shuffle(conj.forms.filter((x) => x.key !== f.key && x.text !== f.text)).map((x) => x.text),
    ].filter((x): x is string => !!x && x !== f.text);
    const { options, answer } = choice(f.text, traps);
    return { id: `pc:${v.id}:${f.key}`, label: 'Conjugation', instruction: `${w} (${m1(v)}) → ${f.label}`, main: w, kind: 'choice', options, answer, reveal: `${f.text}${f.kana !== f.text ? ` (${f.kana})` : ''}`, rule: f.rule, skill: 'grammar', item: `vocab:${v.id}` };
  }
  return null;
};
const conjType: Gen = (c) => {
  const q = conjTrap(c);
  if (!q) return null;
  const v = c.content.vocab.get(q.item!.slice(6))!;
  const key = q.id.split(':').pop()!;
  const f = conjugate(splitForms(v.w)[0], splitForms(v.r)[0], v.c)!.forms.find((x) => x.key === key)!;
  return { ...q, id: `pct:${q.id}`, label: 'Conjugate', kind: 'type', input: 'kana', accept: [f.kana, f.text], options: undefined, answer: undefined };
};
const soundGuess: Gen = (c) => {
  const pool = [...c.content.kanji.values()].filter((k) => k.ph && k.on[0] && (c.content.phonetic.get(k.ph) ?? []).some((o) => o.c !== k.c && c.kanji.includes(o)) && k.l >= c.level - 1);
  if (!pool.length) return null;
  const k = pick(pool);
  const fam = (c.content.phonetic.get(k.ph!) ?? []).filter((o) => o.c !== k.c && o.on[0]).slice(0, 4);
  const wrong = sample([...c.content.kanji.values()].filter((o) => o.ph !== k.ph && o.on[0] && o.on[0] !== k.on[0]), 6).map((o) => o.on[0]);
  const { options, answer } = choice(k.on[0], wrong);
  return {
    id: `ps:${k.c}`, label: 'Guess from the sound part', instruction: `${k.c} contains the sound part ${k.ph}. Family: ${fam.map((o) => `${o.c} ${o.on[0]}`).join(', ')}. Its likely on'yomi?`,
    main: k.c, kind: 'choice', options, answer, reveal: `${k.c}: ${k.on.join('、')} (${k.m.slice(0, 2).join(', ')})`, skill: 'kanji', item: `kanji:${k.c}`,
    rule: 'Most kanji pair a meaning part with a sound part; kanji sharing a sound part often share the on\'yomi.',
  };
};
const kanjiQ: Gen = (c) => {
  const k = pick(kanjiPool(c));
  if (!k) return null;
  const level = c.kanji.length >= 8 ? c.kanji : [...c.content.kanji.values()].filter((x) => x.l === k.l);
  const q = Math.random() < 0.6 ? pick(kanjiQuestions(k, level)) : kanjiFromMeaning(k, level);
  return { ...q, kind: 'choice', label: 'Kanji', item: `kanji:${k.c}` } as PQ;
};
/** Look-alike kanji (未/末, 待/持, 問/間): which one is it? Shows all of them with meanings afterwards. */
const lookalike: Gen = (c) => {
  const K = c.content.kanji;
  const withLa = kanjiPool(c).filter((k) => [...(k.la ?? '')].filter((x) => K.has(x)).length >= 2);
  if (Math.random() < 0.5 && withLa.length) {
    const k = pick(withLa);
    const alts = [...k.la!].map((x) => K.get(x)!).filter((o) => o && !meaningsOverlap(o.m, k.m)).slice(0, 3);
    if (alts.length < 2) return null;
    const { options, answer } = choice(k.c, alts.map((o) => o.c));
    const reveal = [k, ...alts].map((o) => `${o.c} ${o.m.slice(0, 2).join(', ')}`).join(' · ');
    const rd = k.on[0] ?? k.kun[0]?.replace(/\..*$/, '').replace(/-/g, '') ?? '';
    return { id: `pla:${k.c}`, label: 'Look-alike kanji', instruction: 'Which kanji is this?', main: `${k.m.slice(0, 2).join(', ')}${rd ? ` (${rd})` : ''}`, kind: 'choice', options, answer, reveal, skill: 'kanji', item: `kanji:${k.c}` };
  }
  // a word with one kanji swapped for a look-alike
  for (let tries = 0; tries < 15; tries++) {
    const v = pick(vocabPool(c));
    if (!v) return null;
    const w = splitForms(v.w)[0];
    const r = splitForms(v.r)[0];
    const real = new Set((c.content.byReading.get(r) ?? []).flatMap((o) => splitForms(o.w)));
    const wrong = new Set<string>();
    for (const ch of [...w].filter(hasKanji)) for (const x of [...(K.get(ch)?.la ?? '')].slice(0, 3)) { const alt = w.replace(ch, x); if (!real.has(alt)) wrong.add(alt); }
    if (wrong.size < 2) continue;
    const { options, answer } = choice(w, sample([...wrong], 3));
    const swapped = [...w].filter(hasKanji).map((ch) => `${ch} ${K.get(ch)?.m[0] ?? ''}`).join(' · ');
    return { id: `plw:${v.id}`, label: 'Look-alike kanji', instruction: 'Which spelling is correct?', main: `${r}: ${m1(v)}`, kind: 'choice', options, answer, reveal: `${w}【${r}】 (${swapped})`, skill: 'kanji', item: `vocab:${v.id}` };
  }
  return null;
};
const vocabQ: Gen = (c) => {
  const v = pick(vocabPool(c));
  if (!v) return null;
  const pool = c.vocab.length >= 8 ? c.vocab : [...c.content.vocab.values()].filter((x) => x.l === v.l);
  const qs = [...vocabQuestions(v, pool), produceQuestion(v)];
  const q = pick(qs);
  return { ...q, label: 'Vocabulary', item: `vocab:${v.id}` } as PQ;
};
const grammarQ: Gen = (c) => {
  const g = pick(grammarPool(c));
  if (!g) return null;
  const q = Math.random() < 0.7 ? grammarQuestion(g) : grammarFromMeaning(g);
  return { ...q, kind: 'choice', label: 'Grammar', item: `grammar:${g.id}`, rule: g.note } as PQ;
};
const numberQ: Gen = () => {
  const it = randomNumberItem();
  const wrong = numberDistractors(it);
  if (wrong.length >= 2 && Math.random() < 0.5) {
    const { options, answer } = choice(it.accept[0], wrong);
    return { id: `pn:${it.prompt}`, label: 'Numbers & counters', instruction: it.sub, main: it.prompt, kind: 'choice', options, answer, audio: it.spoken, reveal: it.accept.join(' / '), rule: it.rule, skill: 'vocab' };
  }
  return { id: `pn:${it.prompt}`, label: 'Numbers & counters', instruction: `${it.sub}: type the reading`, main: it.prompt, kind: 'type', input: 'kana', accept: it.accept, audio: it.spoken, reveal: it.accept.join(' / '), rule: it.rule, skill: 'vocab' };
};
const numberListen: Gen = () => {
  const it = randomNumberItem((['price', 'big', 'counter'] as const)[Math.floor(Math.random() * 3)]);
  if (!it.answerDigits) return null;
  return { id: `pnl:${it.prompt}`, label: 'Number listening', instruction: 'Listen and type the number in digits', main: '', kind: 'type', input: 'digits', accept: [it.answerDigits], audio: it.spoken, reveal: `${it.prompt} (${it.spoken})`, rule: it.rule, skill: 'listening' };
};

export const GENERATORS: Record<string, { gen: Gen; weight: number; name: string }> = {
  meaning: { gen: sentenceMeaning, weight: 2, name: 'Read & understand' },
  listen: { gen: sentenceListen, weight: 1.5, name: 'Listening' },
  dictation: { gen: dictation, weight: 1, name: 'Dictation' },
  readctx: { gen: readingInContext, weight: 2, name: 'Reading in context' },
  cloze: { gen: wordCloze, weight: 1.5, name: 'Missing word' },
  particle: { gen: particle, weight: 1.5, name: 'Particles' },
  order: { gen: sentenceOrder, weight: 1.2, name: 'Sentence building' },
  match: { gen: matchPairs, weight: 1, name: 'Match' },
  tf: { gen: trueFalse, weight: 1.5, name: 'True or false' },
  homophone: { gen: homophone, weight: 0.8, name: 'Same sound' },
  antonym: { gen: antonym, weight: 0.6, name: 'Opposites' },
  trans: { gen: transitivity, weight: 0.7, name: 'Transitive or intransitive' },
  conj: { gen: conjTrap, weight: 1.3, name: 'Conjugation' },
  conjtype: { gen: conjType, weight: 0.8, name: 'Conjugate' },
  sound: { gen: soundGuess, weight: 0.5, name: 'Guess from the sound part' },
  kanji: { gen: kanjiQ, weight: 1, name: 'Kanji' },
  lookalike: { gen: lookalike, weight: 0.8, name: 'Look-alike kanji' },
  pitch: { gen: pitch, weight: 0.6, name: 'Pitch accent (listening)' },
  vocab: { gen: vocabQ, weight: 1.5, name: 'Vocabulary' },
  grammar: { gen: grammarQ, weight: 2, name: 'Grammar' },
  number: { gen: numberQ, weight: 1.2, name: 'Numbers & counters' },
  numlisten: { gen: numberListen, weight: 0.5, name: 'Number listening' },
};

/** Draws n questions from the given generators, weighted, never the same type twice in a row. */
export function buildSet(c: Ctx, types: string[], n: number): PQ[] {
  const out: PQ[] = [];
  const seen = new Set<string>();
  let last = '';
  for (let tries = 0; out.length < n && tries < n * 12; tries++) {
    const avail = types.filter((t) => t !== last || types.length === 1);
    const total = avail.reduce((s, t) => s + GENERATORS[t].weight, 0);
    let r = Math.random() * total;
    const t = avail.find((x) => (r -= GENERATORS[x].weight) <= 0) ?? avail[0];
    const q = GENERATORS[t].gen(c);
    if (!q || seen.has(q.id)) continue;
    seen.add(q.id);
    out.push(q);
    last = t;
  }
  return out;
}

/** Items to reinforce: recent lapses, fragile memories, and practice misses. */
export function weakItems(cards: Record<string, CardRec>, misses: Record<string, number>) {
  const out = new Set<string>();
  for (const c of Object.values(cards)) {
    if (c.lapses > 0 || c.state === State.Relearning || (c.state === State.Review && c.stability < 4)) out.add(c.id.slice(0, c.id.lastIndexOf(':')));
  }
  for (const [k, n] of Object.entries(misses)) if (n > 0) out.add(k);
  return out;
}
