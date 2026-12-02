// Collects the app's own unannotated Japanese text (bundled and run by build-furigana.mjs).
import { GRAMMAR } from '../src/data/grammar';
import { LESSONS } from '../src/data/lessons';
import { DIALOGUES } from '../src/data/dialogues';
import { PROMPTS } from '../src/data/compositions';
import { BUILTIN_READINGS } from '../src/data/readings';
export { analyze, buildDict } from '../src/lib/morph';
export { rubyFor } from '../src/lib/reader';
export { reconcile } from '../src/lib/furiganaCheck';

export function texts(): string[] {
  const out: string[] = [];
  for (const g of GRAMMAR) { out.push(g.pattern, g.meaning, g.formation, g.note); for (const e of g.examples) out.push(e.jp); }
  for (const l of LESSONS) out.push(l.title, l.summary, l.body, JSON.stringify(l.check ?? ''));
  for (const d of DIALOGUES) out.push(...d.notes, d.situation);
  for (const p of PROMPTS) out.push(p.task);
  for (const r of BUILTIN_READINGS) for (const q of r.questions) out.push(q.explanation);
  return out;
}
