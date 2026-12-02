// JLPT grammar curriculum, N5 → N1. Each point explains why it works the way it does, links related points,
// and has examples in which the target grammar is wrapped in [[ ]] so quizzes can blank it out.
import type { G } from './grammar/types';
import { N5 } from './grammar/n5';
import { N4 } from './grammar/n4';
import { N3 } from './grammar/n3';
import { N2 } from './grammar/n2';
import { N1 } from './grammar/n1';

export interface GrammarPoint {
  id: string;
  level: number;
  pattern: string;
  meaning: string;
  formation: string;
  note: string;
  examples: { jp: string; en: string }[];
  see: string[]; // ids of related points
  /** first example (kept for older call sites) */
  example: string;
  translation: string;
}

const toPoints = (level: number, rows: G[]): GrammarPoint[] =>
  rows.map(([pattern, meaning, formation, note, examples, see]) => ({
    id: `g${level}:${pattern}`, level, pattern, meaning, formation, note,
    examples: examples.map(([jp, en]) => ({ jp, en })),
    see,
    example: examples[0][0], translation: examples[0][1],
  }));

export const GRAMMAR: GrammarPoint[] = [...toPoints(5, N5), ...toPoints(4, N4), ...toPoints(3, N3), ...toPoints(2, N2), ...toPoints(1, N1)];
export const grammarById = new Map(GRAMMAR.map((g) => [g.id, g]));
const byPattern = new Map(GRAMMAR.map((g) => [g.pattern, g.id]));
// resolve related patterns to ids
for (const g of GRAMMAR) g.see = g.see.map((p) => byPattern.get(p)).filter((x): x is string => !!x && x !== g.id);
// make links two-way so every point shows its neighbours
for (const g of GRAMMAR) for (const s of g.see) { const o = grammarById.get(s)!; if (!o.see.includes(g.id)) o.see.push(g.id); }

/** Splits an example into [before, target, after] around the [[ ]] marker. */
export function clozeParts(example: string): [string, string, string] {
  const m = example.match(/^(.*?)\[\[(.+?)\]\](.*)$/);
  if (!m) return [example, '', ''];
  return [m[1], m[2], m[3]];
}
export const plainExample = (example: string) => example.replace(/\[\[|\]\]/g, '');
