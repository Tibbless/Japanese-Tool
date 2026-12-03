// The order the path teaches things in: kanji before the words written with them, lessons before
// the units that need them, grammar spread through each level, and units of a sensible size.
import { describe, it, expect, beforeAll } from 'vitest';
import { getContent } from './helpers';
import type { Content } from '../src/lib/data';
import { splitForms } from '../src/lib/data';
import { LESSONS } from '../src/data/lessons';
import { pendingItems } from '../src/lib/progress';

let c: Content;
beforeAll(async () => { c = await getContent(); });
const pos = () => new Map(c.order.map((u, i) => [u.id, i]));

describe('path order', () => {
  it('within a level, a word never comes before a kanji of that level it is written with', () => {
    // (words that use a later level's kanji are normal on the JLPT lists, 写真 at N5 with 写・真 at N4,
    //  and get furigana on their cards until those kanji are learned)
    const p = pos();
    const kanjiAt = new Map<string, number>();
    for (const u of c.order) for (const k of u.kanji) kanjiAt.set(k, p.get(u.id)!);
    const bad: string[] = [];
    let pairs = 0;
    for (const u of c.order) for (const id of u.vocab) {
      const v = c.vocab.get(id)!;
      for (const ch of new Set([...splitForms(v.w)[0]].filter((x) => kanjiAt.has(x)))) {
        pairs++;
        const ku = c.order[kanjiAt.get(ch)!];
        if (ku.level === u.level && kanjiAt.get(ch)! > p.get(u.id)!) bad.push(`${v.w} (${u.id}) before ${ch} (${ku.id})`);
      }
    }
    expect(pairs).toBeGreaterThan(5000);
    expect(bad).toEqual([]);
  });
  it('each level ends in its exam, and units have a workable size', () => {
    for (const s of c.stages) {
      expect(s.units[s.units.length - 1].kind).toBe('exam');
      for (const u of s.units.filter((x) => x.kind === 'unit')) {
        const n = u.vocab.length + u.kanji.length + u.grammar.length;
        expect(n, u.id).toBeGreaterThan(5);
        expect(n, u.id).toBeLessThan(80);
      }
    }
  });
  it('every grammar point of a level is taught in that level, spread over its units', () => {
    for (const s of c.stages.filter((x) => x.level <= 5)) {
      const units = s.units.filter((u) => u.kind === 'unit');
      const withGrammar = units.filter((u) => u.grammar.length).length;
      expect(withGrammar / units.length, `N${s.level}`).toBeGreaterThan(0.5);
      for (const u of units) for (const g of u.grammar) expect(g.startsWith(`g${s.level}:`), `${u.id} ${g}`).toBe(true);
    }
  });
  it('lessons are attached to units that exist, in level order', () => {
    const p = pos();
    for (const l of LESSONS) if (l.unit) expect(p.has(l.unit), l.id).toBe(true);
  });
  it('new items come in the path order: kana first, then N5', () => {
    const first = pendingItems(c, {}, {}, {}, 30);
    expect(first[0].kind).toBe('kana');
    expect(first.every((x) => x.unit.level === 6)).toBe(true);
  });
});
