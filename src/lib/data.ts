// Study content: loads the generated JSON in public/data and builds the zero-to-N1 curriculum.
import { GRAMMAR, type GrammarPoint } from '../data/grammar';
import { KANA_GROUPS } from '../data/kana';

export interface Kanji {
  c: string; l: number; m: string[]; on: string[]; kun: string[]; s: number; f: number; p: string[];
  cp?: [el: string, meaning: string, flags: string][]; // components (flags: p = phonetic, r = radical)
  ph?: string; // phonetic component (gives the on'yomi)
  el?: string; // every component at any depth
  la?: string; // look-alike kanji
}
export interface Vocab {
  id: string; w: string; r: string; m: string; l: number; f: number; c?: string;
  o?: string; // the JLPT list's spelling, when the usual spelling differs
  ar?: string[]; // other valid readings (JMdict)
  u?: string; // usage note from the list ("interjection", "(～がはえる)")
}
/** Dictionary detail for a word (JMdict senses, Tatoeba examples, pitch accent, reading breakdown). */
export interface Detail {
  s?: [pos: string, gloss: string, marks?: string, notes?: string, see?: string, ant?: string][];
  o?: [lang: string, word: string, wasei: boolean];
  x?: [jp: string, en: string, tatoebaId: string, jpAuthor: string, enAuthor: string, form: string][];
  a?: string;
  b?: [text: string, reading: string, type: 'o' | 'k' | 'n' | 'j', change?: '' | 'r' | 's' | 'h', base?: string][];
  af?: string[]; // other spellings
  uk?: 1; // usually written in kana
}
interface RawUnit { id: string; level: number; index: number; kanji: string[]; vocab: string[] }

export interface Unit {
  id: string;
  level: number; // 6 = foundations (kana), 5..1 = JLPT N5..N1
  index: number;
  title: string;
  kind: 'kana' | 'unit' | 'exam';
  kana?: string[]; // kana group ids
  kanji: string[];
  vocab: string[];
  grammar: string[];
}

export interface Stage {
  level: number;
  name: string;
  tagline: string;
  units: Unit[];
}

export interface Content {
  kanji: Map<string, Kanji>;
  vocab: Map<string, Vocab>;
  dict: Map<string, Detail>;
  byReading: Map<string, Vocab[]>; // homophones
  withKanji: Map<string, Vocab[]>; // words containing each kanji, most frequent first
  containing: Map<string, Kanji[]>; // kanji that use a component
  phonetic: Map<string, Kanji[]>; // kanji sharing a phonetic component
  stages: Stage[];
  units: Map<string, Unit>;
  order: Unit[]; // the whole path, in order
  moved: Record<string, string>; // old word ids → current ids (list items merged by a data rebuild)
  furigana: Record<string, string>; // readings for the app's own text that has no furigana markup (see build-furigana.mjs)
}

export const LEVEL_NAMES: Record<number, string> = { 6: 'Foundations', 5: 'N5', 4: 'N4', 3: 'N3', 2: 'N2', 1: 'N1' };
const TAGLINES: Record<number, string> = {
  6: 'Hiragana & katakana: the sounds and letters of Japanese',
  5: 'Basic phrases, everyday words, your first 80 kanji',
  4: 'Daily conversation, verb forms, ~250 kanji total',
  3: 'Bridge to natural Japanese, ~600 kanji total',
  2: 'News, business & general topics, ~1000 kanji total',
  1: 'Abstract & complex Japanese, ~2200 kanji total',
};

let cache: Promise<Content> | null = null;
let loaded: Content | null = null;
/** Content once loaded (for non-React code such as the store); null before the first load finishes. */
export const loadedContent = () => loaded;

export function loadContent(): Promise<Content> {
  if (!cache) cache = build().catch((e) => { cache = null; throw e; });
  return cache;
}

async function getJson<T>(name: string): Promise<T> {
  const res = await fetch(`${import.meta.env.BASE_URL}data/${name}`);
  if (!res.ok) throw new Error(`Failed to load ${name}`);
  return res.json();
}

async function build(): Promise<Content> {
  const [kanjiList, vocabList, rawUnits, ...dicts] = await Promise.all([
    getJson<Kanji[]>('kanji.json'),
    getJson<Vocab[]>('vocab.json'),
    getJson<RawUnit[]>('units.json'),
    ...[5, 4, 3, 2, 1].map((l) => getJson<Record<string, Detail>>(`dict-${l}.json`)),
  ]);
  const [moved, furigana] = await Promise.all([
    getJson<Record<string, string>>('moved.json').catch(() => ({})),
    getJson<Record<string, string>>('furigana.json').catch(() => ({})),
  ]);
  const kanji = new Map(kanjiList.map((k) => [k.c, k]));
  const vocab = new Map(vocabList.map((v) => [v.id, v]));
  const dict = new Map<string, Detail>();
  for (const d of dicts as Record<string, Detail>[]) for (const [k, v] of Object.entries(d)) dict.set(k, v);
  const push = <K, V>(m: Map<K, V[]>, k: K, v: V) => { const l = m.get(k); if (l) l.push(v); else m.set(k, [v]); };
  const byReading = new Map<string, Vocab[]>();
  const withKanji = new Map<string, Vocab[]>();
  for (const v of [...vocabList].sort((a, b) => a.f - b.f)) {
    for (const r of splitForms(v.r)) push(byReading, r, v);
    for (const ch of new Set(v.w)) if (kanji.has(ch)) push(withKanji, ch, v);
  }
  const containing = new Map<string, Kanji[]>();
  const phonetic = new Map<string, Kanji[]>();
  for (const k of kanjiList) {
    for (const el of new Set(k.el ?? '')) if (el !== k.c) push(containing, el, k);
    if (k.ph) push(phonetic, k.ph, k);
  }

  const stages: Stage[] = [];
  const kanaUnits: Unit[] = KANA_GROUPS.map((g, i) => ({
    id: `kana-${g.id}`,
    level: 6,
    index: i + 1,
    title: `${g.script === 'hiragana' ? 'Hiragana' : 'Katakana'}: ${g.title}`,
    kind: 'kana',
    kana: [g.id],
    kanji: [],
    vocab: [],
    grammar: [],
  }));
  kanaUnits.push(examUnit(6));
  stages.push({ level: 6, name: LEVEL_NAMES[6], tagline: TAGLINES[6], units: kanaUnits });

  for (const level of [5, 4, 3, 2, 1]) {
    const lu = rawUnits.filter((u) => u.level === level);
    const lg: GrammarPoint[] = GRAMMAR.filter((g) => g.level === level);
    const units: Unit[] = lu.map((u, i) => {
      // spread grammar evenly across the level's units
      const from = Math.floor((i * lg.length) / lu.length);
      const to = Math.floor(((i + 1) * lg.length) / lu.length);
      return {
        id: u.id,
        level,
        index: u.index,
        title: `${LEVEL_NAMES[level]} Unit ${u.index}`,
        kind: 'unit',
        kanji: u.kanji,
        vocab: u.vocab,
        grammar: lg.slice(from, to).map((g) => g.id),
      };
    });
    units.push(examUnit(level));
    stages.push({ level, name: LEVEL_NAMES[level], tagline: TAGLINES[level], units });
  }
  const order = stages.flatMap((s) => s.units);
  loaded = { kanji, vocab, dict, byReading, withKanji, containing, phonetic, stages, units: new Map(order.map((u) => [u.id, u])), order, moved, furigana };
  return loaded;
}

function examUnit(level: number): Unit {
  return {
    id: `exam-${level}`,
    level,
    index: 999,
    title: level === 6 ? 'Kana Mastery Exam' : `${LEVEL_NAMES[level]} Milestone Exam`,
    kind: 'exam',
    kanji: [],
    vocab: [],
    grammar: [],
  };
}

/** All items taught up to and including a level (used to build level exams). */
export function unitsOfLevel(c: Content, level: number) {
  return c.order.filter((u) => u.level === level && u.kind !== 'exam');
}

export const splitForms = (s: string) => s.split(/;\s*/).map((x) => x.replace(/\s*\(.*?\)\s*/g, '').trim()).filter(Boolean);

/** Every accepted reading of a word: the main one(s) plus other valid dictionary readings. */
export const allReadings = (v: Vocab) => [...splitForms(v.r), ...(v.ar ?? [])];
