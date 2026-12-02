// Builds checkpoint / exam / practice questions from study items.
import type { Content, Kanji, Unit, Vocab } from './data';
import { loadedContent } from './data';
import { formDistractors } from './reader';
import { splitForms, allReadings } from './data';
import { GRAMMAR, grammarById, clozeParts, type GrammarPoint } from '../data/grammar';
import { KANA_GROUPS, ALL_KANA, type KanaChar } from '../data/kana';
import { hasKanji, sample, shuffle, meaningsOverlap } from './japanese';

export interface Question {
  id: string;
  instruction: string;
  main: string; // big prompt text ('' when audio-only)
  sub?: string;
  audio?: string; // text to speak (auto-played for listening questions)
  kind: 'choice' | 'type';
  options?: string[];
  answer?: number;
  accept?: string[]; // accepted typed answers
  input?: 'kana' | 'romaji' | 'english' | 'digits';
  ruby?: string; // furigana sentence shown as the prompt; ⟦…⟧ marks the target
  rule?: string; // explanation shown after answering
  reveal: string; // shown after answering
  card?: string; // SRS card id this question exercises
  skill: 'kana' | 'vocab' | 'kanji' | 'grammar' | 'listening';
}

/**
 * Up to n random items that pass a check. Distractors need only a few candidates: checking a whole level's
 * 2,000+ words for meaning overlap on every question made a checkpoint take a quarter of a second to build.
 */
function somePassing<T>(pool: T[], ok: (x: T) => boolean, n = 24): T[] {
  const out: T[] = [];
  const idx = shuffle(pool.map((_, i) => i));
  for (const i of idx) { if (ok(pool[i])) out.push(pool[i]); if (out.length >= n) break; }
  return out;
}
const meaningOf = (v: Vocab) => v.m.split(/[,;]/).slice(0, 3).join(', ');
const distinct = (correct: string, pool: string[], n = 3) => sample([...new Set(pool.filter((p) => p && p !== correct))], n);
const choice = (correct: string, wrong: string[]) => {
  const options = shuffle([correct, ...wrong]);
  return { options, answer: options.indexOf(correct) };
};

export function kanaQuestion(k: KanaChar, pool: KanaChar[] = ALL_KANA, typed = true): Question {
  const base = { id: `kana:${k.kana}`, main: k.kana, audio: k.kana, reveal: `${k.kana} = ${k.romaji}`, card: `kana:${k.kana}:read`, skill: 'kana' as const };
  if (typed) return { ...base, instruction: 'Type the romaji for this kana', kind: 'type', accept: [k.romaji, ...(k.alt ?? [])], input: 'romaji' };
  const { options, answer } = choice(k.romaji, distinct(k.romaji, pool.map((p) => p.romaji)));
  return { ...base, instruction: 'Which sound is this?', kind: 'choice', options, answer };
}

export function kanaListenQuestion(k: KanaChar, pool: KanaChar[]): Question {
  // kana that sound identical (じ/ぢ, ず/づ, お/を) can't be told apart by ear
  const sameSound = (p: KanaChar) => p.romaji === k.romaji || (p.alt ?? []).includes(k.romaji) || (k.alt ?? []).includes(p.romaji);
  const { options, answer } = choice(k.kana, distinct(k.kana, pool.filter((p) => !sameSound(p)).map((p) => p.kana)));
  return { id: `kana-l:${k.kana}`, instruction: 'Listen and pick the kana', main: '', audio: k.kana, kind: 'choice', options, answer, reveal: `${k.kana} (${k.romaji})`, skill: 'listening' };
}

export function vocabQuestions(v: Vocab, pool: Vocab[]): Question[] {
  const qs: Question[] = [];
  const m = meaningOf(v);
  const form = splitForms(v.w)[0];
  const reading = splitForms(v.r)[0];
  // never offer a wrong answer that also fits (synonyms, same word in another spelling)
  const others = somePassing(pool, (p) => p.id !== v.id && !meaningsOverlap(p.m, v.m) && splitForms(p.w)[0] !== form);
  const reveal = `${form}${form !== reading ? `【${reading}】` : ''}: ${m}`;
  {
    const { options, answer } = choice(m, distinct(m, others.map(meaningOf)));
    qs.push({ id: `vm:${v.id}`, instruction: 'What does this word mean?', main: form, audio: reading, kind: 'choice', options, answer, reveal, card: `vocab:${v.id}:meaning`, skill: 'vocab' });
  }
  if (hasKanji(form)) {
    qs.push({ id: `vr:${v.id}`, instruction: 'Type the reading in hiragana', main: form, sub: m, kind: 'type', accept: allReadings(v), input: 'kana', reveal, card: `vocab:${v.id}:reading`, skill: 'kanji' });
  }
  {
    const { options, answer } = choice(form, distinct(form, others.map((o) => splitForms(o.w)[0])));
    qs.push({ id: `vw:${v.id}`, instruction: 'Which word means…', main: m, kind: 'choice', options, answer, reveal, card: `vocab:${v.id}:meaning`, skill: 'vocab' });
  }
  {
    const { options, answer } = choice(m, distinct(m, others.map(meaningOf)));
    qs.push({ id: `vl:${v.id}`, instruction: 'Listen. What does it mean?', main: '', audio: reading, kind: 'choice', options, answer, reveal, skill: 'listening' });
  }
  return qs;
}

export function kanjiQuestions(k: Kanji, pool: Kanji[]): Question[] {
  const others = somePassing(pool, (p) => p.c !== k.c && !meaningsOverlap(p.m, k.m));
  const m = k.m.slice(0, 2).join(', ');
  const reveal = `${k.c}: ${k.m.slice(0, 3).join(', ')} · ${[...k.on, ...k.kun].slice(0, 4).join('、')}`;
  const qs: Question[] = [];
  {
    const { options, answer } = choice(m, distinct(m, others.map((o) => o.m.slice(0, 2).join(', '))));
    qs.push({ id: `km:${k.c}`, instruction: 'What does this kanji mean?', main: k.c, kind: 'choice', options, answer, reveal, card: `kanji:${k.c}:meaning`, skill: 'kanji' });
  }
  const clean = (r: string) => r.replace(/\..*/, '').replace(/-/g, '');
  const own = new Set([...k.on, ...k.kun].map(clean));
  const rd = k.on[0] ?? (k.kun[0] ? clean(k.kun[0]) : undefined);
  if (rd) {
    // a distractor must not be another valid reading of this kanji
    const { options, answer } = choice(rd, distinct(rd, others.map((o) => o.on[0] ?? (o.kun[0] ? clean(o.kun[0]) : '')).filter((r) => !own.has(r))));
    qs.push({ id: `kr:${k.c}`, instruction: 'Which is a reading of this kanji?', main: k.c, kind: 'choice', options, answer, reveal, skill: 'kanji' });
  }
  return qs;
}

export function grammarQuestion(g: GrammarPoint, pool: GrammarPoint[] = GRAMMAR, exampleIndex?: number): Question {
  const ex = g.examples[exampleIndex ?? Math.floor(Math.random() * g.examples.length)] ?? g.examples[0];
  const [before, target, after] = clozeParts(ex.jp);
  // exclude related points (often near-synonyms that would also fit) and same-meaning points
  const near = pool.filter((p) => p.id !== g.id && Math.abs(p.level - g.level) <= 1 && !g.see.includes(p.id) && !p.see.includes(g.id) && !meaningsOverlap(p.meaning, g.meaning));
  // when the blank is one inflected word, the wrong options are its other forms (the real decision);
  // otherwise, answers from other grammar points of about the same level
  const c = loadedContent();
  const forms = c && hasKanji(target) ? formDistractors(c, target) : [];
  const wrong = forms.length >= 3 ? forms : distinct(target, near.flatMap((p) => p.examples.map((e) => clozeParts(e.jp)[1])).filter((t) => t !== target));
  const { options, answer } = choice(target, wrong);
  return {
    id: `g:${g.id}`, instruction: 'Fill in the blank', main: `${before}＿＿${after}`, ruby: `${before}⟦＿＿⟧${after}`, sub: ex.en, kind: 'choice', options, answer,
    reveal: `${g.pattern}: ${g.meaning}`, card: `grammar:${g.id}:cloze`, skill: 'grammar',
  };
}

/** Checkpoint for one unit: covers every item once, plus a few listening items. */
export function unitCheckpoint(c: Content, u: Unit): Question[] {
  if (u.kind === 'kana') {
    const chars = KANA_GROUPS.filter((g) => u.kana?.includes(g.id)).flatMap((g) => g.chars);
    return shuffle([...chars.map((k, i) => kanaQuestion(k, chars, i % 2 === 0)), ...sample(chars, 5).map((k) => kanaListenQuestion(k, chars))]);
  }
  const levelVocab = [...c.vocab.values()].filter((v) => v.l === u.level);
  const levelKanji = [...c.kanji.values()].filter((k) => k.l === u.level);
  const qs: Question[] = [];
  for (const id of u.vocab) {
    const v = c.vocab.get(id);
    if (v) qs.push(sample(vocabQuestions(v, levelVocab), 1)[0]);
  }
  for (const ch of u.kanji) {
    const k = c.kanji.get(ch);
    if (k) qs.push(sample(kanjiQuestions(k, levelKanji), 1)[0]);
  }
  for (const g of u.grammar) {
    const gp = grammarById.get(g);
    if (gp) qs.push(grammarQuestion(gp));
  }
  return shuffle(qs).slice(0, 30);
}

/** Milestone exam for a whole level: a balanced sample across skills. */
export function levelExam(c: Content, level: number): Question[] {
  if (level === 6) {
    return shuffle([...sample(ALL_KANA, 30).map((k, i) => kanaQuestion(k, ALL_KANA, i % 3 !== 0)), ...sample(ALL_KANA, 10).map((k) => kanaListenQuestion(k, ALL_KANA))]);
  }
  const vocab = [...c.vocab.values()].filter((v) => v.l === level);
  const kanji = [...c.kanji.values()].filter((k) => k.l === level);
  const grammar = GRAMMAR.filter((g) => g.level === level);
  const vq = sample(vocab, 30).map((v) => vocabQuestions(v, vocab));
  return shuffle([
    ...vq.slice(0, 12).map((q) => q[0]),
    ...vq.slice(12, 20).map((q) => q.find((x) => x.input === 'kana') ?? q[0]),
    ...vq.slice(20, 30).map((q) => q.find((x) => x.skill === 'listening')!),
    ...sample(kanji, 10).map((k) => sample(kanjiQuestions(k, kanji), 1)[0]),
    ...sample(grammar, 10).map((g) => grammarQuestion(g)),
  ]);
}

export const PASS_UNIT = 80;
export const PASS_EXAM = 75;

/** Production: English meaning → type the reading. Harder than recognition, so it builds stronger memories. */
export function produceQuestion(v: Vocab): Question {
  const form = splitForms(v.w)[0];
  const reading = splitForms(v.r)[0];
  return {
    id: `vp:${v.id}`, instruction: 'How do you say this in Japanese? Type the reading', main: meaningOf(v), kind: 'type',
    accept: [...allReadings(v), ...splitForms(v.w)], input: 'kana', audio: reading,
    reveal: `${form}${form !== reading ? `【${reading}】` : ''}: ${v.m}`, card: `vocab:${v.id}:produce`, skill: 'vocab',
  };
}

/** Reverse kanji recognition: meaning → pick the kanji. */
export function kanjiFromMeaning(k: Kanji, pool: Kanji[]): Question {
  const others = somePassing(pool, (p) => p.c !== k.c && !meaningsOverlap(p.m, k.m));
  const { options, answer } = choice(k.c, distinct(k.c, others.map((o) => o.c)));
  return { id: `kc:${k.c}`, instruction: 'Which kanji means…', main: k.m.slice(0, 3).join(', '), kind: 'choice', options, answer, reveal: `${k.c}: ${k.m.slice(0, 3).join(', ')}`, skill: 'kanji' };
}

/** Grammar: meaning → pick the pattern. */
export function grammarFromMeaning(g: GrammarPoint, pool: GrammarPoint[] = GRAMMAR): Question {
  const near = pool.filter((p) => p.id !== g.id && Math.abs(p.level - g.level) <= 1 && !g.see.includes(p.id) && !p.see.includes(g.id) && !meaningsOverlap(p.meaning, g.meaning));
  const { options, answer } = choice(g.pattern, distinct(g.pattern, near.map((p) => p.pattern)));
  return { id: `gm:${g.id}`, instruction: 'Which grammar expresses…', main: g.meaning, sub: g.formation, kind: 'choice', options, answer, reveal: `${g.pattern}: ${g.meaning}`, skill: 'grammar' };
}
