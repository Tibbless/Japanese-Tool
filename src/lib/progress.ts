import { useEffect, useState } from 'react';
import { loadContent, type Content, type Unit } from './data';
import { useStore, type UnitProgress } from './store';
import { cardId } from './srs';
import { hasKanji } from './japanese';
import { KANA_GROUPS } from '../data/kana';

let migrated = false;
export function useContent() {
  const [c, setC] = useState<Content | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    loadContent().then((c) => {
      // once per session: cards of list items merged by a data update move to the item that replaced them
      if (!migrated) { migrated = true; if (Object.keys(c.moved).length) useStore.getState().applyMoved(c.moved); }
      setC(c);
    }, (e) => setErr(String(e.message ?? e)));
  }, []);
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
export interface Item { kind: Section; key: string }

export function sectionsOf(u: Unit): Section[] {
  const s: Section[] = [];
  if (u.kana?.length) s.push('kana');
  if (u.kanji.length) s.push('kanji');
  if (u.vocab.length) s.push('vocab');
  if (u.grammar.length) s.push('grammar');
  return s;
}

export function sectionItems(c: Content, u: Unit, sec: Section): Item[] {
  switch (sec) {
    case 'kana': return KANA_GROUPS.filter((g) => u.kana?.includes(g.id)).flatMap((g) => g.chars.map((ch) => ({ kind: sec, key: ch.kana })));
    case 'kanji': return u.kanji.filter((k) => c.kanji.has(k)).map((k) => ({ kind: sec, key: k }));
    case 'vocab': return u.vocab.filter((v) => c.vocab.has(v)).map((v) => ({ kind: sec, key: v }));
    case 'grammar': return u.grammar.map((g) => ({ kind: sec, key: g }));
  }
}

/** The cards an item starts with when it is learned (follow-up cards are unlocked later). */
export function baseCards(c: Content, it: Item): string[] {
  switch (it.kind) {
    case 'kana': return [cardId('kana', it.key, 'read')];
    case 'kanji': return [cardId('kanji', it.key, 'meaning')];
    case 'grammar': return [cardId('grammar', it.key, 'cloze')];
    case 'vocab': {
      const w = c.vocab.get(it.key);
      return w && hasKanji(w.w) ? [cardId('vocab', it.key, 'meaning'), cardId('vocab', it.key, 'reading')] : [cardId('vocab', it.key, 'meaning')];
    }
  }
}

export const isLearned = (c: Content, it: Item, cards: Record<string, unknown>) => !!cards[baseCards(c, it)[0]];

/** SRS card ids introduced by one section of a unit. */
export function cardsForSection(c: Content, u: Unit, section: Section): string[] {
  return sectionItems(c, u, section).flatMap((it) => baseCards(c, it));
}

/** Unlocked items not yet learned, in path order: the queue new material is drawn from. */
export function pendingItems(c: Content, units: Record<string, UnitProgress>, exams: Record<string, { passed: boolean }>, cards: Record<string, unknown>, limit = 200) {
  const out: (Item & { unit: Unit })[] = [];
  for (const u of c.order) {
    if (u.kind === 'exam') continue;
    if (!isUnlocked(c, u, units, exams)) break;
    if (isPassed(u, units, exams) && testedOut(u.level, exams)) continue;
    for (const it of unitOrder(c, u)) {
      if (!isLearned(c, it, cards)) out.push({ ...it, unit: u });
      if (out.length >= limit) return out;
    }
  }
  return out;
}

/**
 * Teaching order inside a unit: kana/kanji first (the building blocks), then vocabulary with the
 * unit's grammar points spread evenly through it rather than saved for the end.
 */
export function unitOrder(c: Content, u: Unit): Item[] {
  const base = u.kana?.length ? sectionItems(c, u, 'kana') : sectionItems(c, u, 'kanji');
  const vocab = u.vocab.length ? sectionItems(c, u, 'vocab') : [];
  const grammar = u.grammar.length ? sectionItems(c, u, 'grammar') : [];
  const mixed: Item[] = [];
  const every = Math.max(1, Math.floor(vocab.length / (grammar.length + 1)));
  let g = 0;
  vocab.forEach((v, i) => {
    if (g < grammar.length && i > 0 && i % every === 0) mixed.push(grammar[g++]);
    mixed.push(v);
  });
  while (g < grammar.length) mixed.push(grammar[g++]);
  return [...base, ...mixed];
}
