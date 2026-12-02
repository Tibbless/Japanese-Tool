import { useEffect, useState } from 'react';
import { loadContent, type Content, type Unit } from './data';
import { useStore, type UnitProgress } from './store';
import { cardId, type CardKind } from './srs';
import { hasKanji } from './japanese';
import { KANA_GROUPS } from '../data/kana';

export function useContent() {
  const [c, setC] = useState<Content | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => { loadContent().then(setC, (e) => setErr(String(e.message ?? e))); }, []);
  return { content: c, error: err };
}

/** Passing a level's exam "tests out" of that level and every easier level. */
export function testedOut(level: number, exams: Record<string, { passed: boolean }>) {
  for (let l = level; l >= 1; l--) if (exams[`exam-${l}`]?.passed) return true;
  return false;
}

export function isPassed(u: Unit, units: Record<string, UnitProgress>, exams: Record<string, { passed: boolean }>) {
  return !!units[u.id]?.passed || testedOut(u.level, exams);
}

export function isUnlocked(c: Content, u: Unit, units: Record<string, UnitProgress>, exams: Record<string, { passed: boolean }>) {
  if (u.kind === 'exam') return true; // exams double as placement tests
  const i = c.order.indexOf(u);
  if (i <= 0) return true;
  if (testedOut(u.level, exams)) return true;
  return isPassed(c.order[i - 1], units, exams);
}

export function currentUnit(c: Content, units: Record<string, UnitProgress>, exams: Record<string, { passed: boolean }>) {
  return c.order.find((u) => !isPassed(u, units, exams)) ?? c.order[c.order.length - 1];
}

/** The learner's current level (6 = kana foundations, 5 = N5 ... 1 = N1). */
export function useLevel() {
  const { content } = useContent();
  const units = useStore((s) => s.units);
  const exams = useStore((s) => s.exams);
  if (!content) return 5;
  return currentUnit(content, units, exams).level;
}

export type Section = 'kana' | 'kanji' | 'vocab' | 'grammar';
export function sectionsOf(u: Unit): Section[] {
  const s: Section[] = [];
  if (u.kana?.length) s.push('kana');
  if (u.kanji.length) s.push('kanji');
  if (u.vocab.length) s.push('vocab');
  if (u.grammar.length) s.push('grammar');
  return s;
}

/** SRS card ids introduced by one section of a unit. */
export function cardsForSection(c: Content, u: Unit, section: Section): string[] {
  const id = (k: CardKind, key: string, m: Parameters<typeof cardId>[2]) => cardId(k, key, m);
  switch (section) {
    case 'kana':
      return KANA_GROUPS.filter((g) => u.kana?.includes(g.id)).flatMap((g) => g.chars.map((ch) => id('kana', ch.kana, 'read')));
    case 'kanji':
      return u.kanji.map((k) => id('kanji', k, 'meaning'));
    case 'vocab':
      return u.vocab.flatMap((v) => {
        const w = c.vocab.get(v);
        return w && hasKanji(w.w) ? [id('vocab', v, 'meaning'), id('vocab', v, 'reading')] : [id('vocab', v, 'meaning')];
      });
    case 'grammar':
      return u.grammar.map((g) => id('grammar', g, 'cloze'));
  }
}
