// Study content: loads the generated JSON in public/data and builds the zero-to-N1 curriculum.
import { GRAMMAR, type GrammarPoint } from '../data/grammar';
import { KANA_GROUPS } from '../data/kana';

export interface Kanji { c: string; l: number; m: string[]; on: string[]; kun: string[]; s: number; f: number; p: string[] }
export interface Vocab { id: string; w: string; r: string; m: string; l: number }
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
  stages: Stage[];
  units: Map<string, Unit>;
  order: Unit[]; // the whole path, in order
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
  const [kanjiList, vocabList, rawUnits] = await Promise.all([
    getJson<Kanji[]>('kanji.json'),
    getJson<Vocab[]>('vocab.json'),
    getJson<RawUnit[]>('units.json'),
  ]);
  const kanji = new Map(kanjiList.map((k) => [k.c, k]));
  const vocab = new Map(vocabList.map((v) => [v.id, v]));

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
  return { kanji, vocab, stages, units: new Map(order.map((u) => [u.id, u])), order };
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
