// Every question generator: well-formed questions with exactly one right answer, for learners at different stages.
import { describe, it, expect, beforeAll } from 'vitest';
import { getContent } from './helpers';
import type { Content } from '../src/lib/data';
import { unitCheckpoint, levelExam, type Question } from '../src/lib/quiz';
import { buildCtx, GENERATORS, type PQ } from '../src/lib/practice';
import { buildMock, scoreMock, mockSpec } from '../src/lib/mock';
import { newCard, review, Rating, type CardRec } from '../src/lib/srs';
import { stripFurigana } from '../src/lib/japanese';
import { readingMatches } from '../src/lib/japanese';

let c: Content;
beforeAll(async () => { c = await getContent(); });

function checkChoice(q: { options?: string[]; answer?: number }, where: string, bad: string[]) {
  const o = q.options ?? [];
  if (o.length < 2) bad.push(`${where}: only ${o.length} option(s)`);
  if (new Set(o).size !== o.length) bad.push(`${where}: duplicate options ${JSON.stringify(o)}`);
  if (q.answer === undefined || q.answer < 0 || q.answer >= o.length) bad.push(`${where}: answer index ${q.answer} of ${o.length}`);
  if (o.some((x) => !x || !String(x).trim())) bad.push(`${where}: empty option`);
}
function checkQuestion(q: Question | PQ, where: string, bad: string[]) {
  const kind = (q as PQ).kind;
  if (kind === 'choice') checkChoice(q, where, bad);
  else if (kind === 'type') { if (!q.accept?.length || q.accept.some((a) => !a)) bad.push(`${where}: no accepted answers`); }
  else if (kind === 'tf') { const p = q as PQ; if (typeof p.truth !== 'boolean' || !p.statement) bad.push(`${where}: true/false without statement`); }
  else if (kind === 'order') { const p = q as PQ; if (!p.chunks || p.chunks.length < 2) bad.push(`${where}: order with <2 chunks`); else if (stripFurigana(p.chunks.join('')).replace(/\s/g, '') !== stripFurigana(p.reveal).replace(/\s/g, '')) bad.push(`${where}: chunks don't rebuild the sentence`); }
  else if (kind === 'match') { const p = q as PQ; if (!p.pairs || p.pairs.length < 3 || new Set(p.pairs.map((x) => x[0])).size !== p.pairs.length || new Set(p.pairs.map((x) => x[1])).size !== p.pairs.length) bad.push(`${where}: match pairs not unique`); }
  else bad.push(`${where}: unknown kind ${kind}`);
  if (!q.reveal) bad.push(`${where}: no reveal`);
  if (!q.instruction) bad.push(`${where}: no instruction`);
}

describe('checkpoints and level exams', () => {
  it('every unit checkpoint is well formed and covers the unit', () => {
    const bad: string[] = [];
    for (const u of c.order) {
      if (u.kind === 'exam') continue;
      const qs = unitCheckpoint(c, u);
      if (!qs.length) bad.push(`${u.id}: empty checkpoint`);
      for (const q of qs) checkQuestion(q, `${u.id}/${q.id}`, bad);
    }
    expect(bad.slice(0, 30), `${bad.length} problems`).toEqual([]);
  });
  it('every level exam is well formed', () => {
    const bad: string[] = [];
    for (const l of [6, 5, 4, 3, 2, 1]) for (let k = 0; k < 3; k++) {
      const qs = levelExam(c, l);
      if (qs.length < 20) bad.push(`level ${l}: only ${qs.length} questions`);
      for (const q of qs) checkQuestion(q, `exam ${l}/${q.id}`, bad);
    }
    expect(bad.slice(0, 30), `${bad.length} problems`).toEqual([]);
  });
  it('typed vocabulary answers accept the listed reading', () => {
    const bad: string[] = [];
    for (const u of c.order.filter((x) => x.kind === 'unit')) for (const q of unitCheckpoint(c, u)) {
      if (q.kind === 'type' && q.input === 'kana' && q.accept && !readingMatches(q.accept[0], q.accept)) bad.push(q.id);
    }
    expect(bad).toEqual([]);
  });
});

/** Learners at three stages: nothing yet, ~300 N5 words, ~3000 words through N3 (all cards stable). */
function learner(n: number, levels: number[]): Record<string, CardRec> {
  const cards: Record<string, CardRec> = {};
  const now = Date.now() - 40 * 864e5;
  const words = [...c.vocab.values()].filter((v) => levels.includes(v.l)).slice(0, n);
  const kanji = [...c.kanji.values()].filter((k) => levels.includes(k.l)).slice(0, Math.round(n / 4));
  const add = (id: string) => { let r = newCard(id, now); for (const dt of [0, 1, 4, 10]) r = review(r, Rating.Good, 0.9, now + dt * 864e5); cards[id] = r; };
  for (const v of words) add(`vocab:${v.id}:meaning`);
  for (const k of kanji) add(`kanji:${k.c}:meaning`);
  return cards;
}

describe('practice generators', () => {
  for (const [name, stage] of [['new learner', () => ({})], ['N5 learner', () => learner(300, [5])], ['N3 learner', () => learner(3000, [5, 4, 3])]] as const) {
    it(`all ${Object.keys(GENERATORS).length} formats for a ${name}`, () => {
      const ctx = buildCtx(c, stage(), {}, {}, name === 'new learner');
      const bad: string[] = [];
      const produced: Record<string, number> = {};
      for (const [type, g] of Object.entries(GENERATORS)) {
        for (let i = 0; i < 120; i++) {
          let q: PQ | null = null;
          try { q = g.gen(ctx); } catch (e) { bad.push(`${type}: threw ${(e as Error).message}`); break; }
          if (!q) continue;
          produced[type] = (produced[type] ?? 0) + 1;
          checkQuestion(q, `${type}/${q.id}`, bad);
        }
      }
      expect(bad.slice(0, 30), `${bad.length} problems`).toEqual([]);
      // every format must work for a learner with some vocabulary
      if (name !== 'new learner') for (const t of Object.keys(GENERATORS)) expect(produced[t] ?? 0, `${t} produced nothing`).toBeGreaterThan(0);
    });
  }
});

describe('mock JLPT', () => {
  it('builds valid tests at every level', () => {
    const bad: string[] = [];
    for (const l of [5, 4, 3, 2, 1]) for (let k = 0; k < 4; k++) {
      const secs = buildMock(c, l);
      for (const s of secs) {
        if (s.questions.length < 5) bad.push(`N${l} ${s.key}: only ${s.questions.length} questions`);
        if (s.seconds <= 0) bad.push(`N${l} ${s.key}: no time`);
        const ids = new Set<string>();
        for (const q of s.questions) {
          checkChoice(q, `N${l} ${s.key} ${q.id}`, bad);
          if (ids.has(q.id)) bad.push(`N${l}: repeated question ${q.id}`);
          ids.add(q.id);
          if (!q.prompt && !q.audio && !q.passage) bad.push(`N${l} ${q.id}: nothing to read or hear`);
        }
      }
      // N1 has no orthography (表記) section on the real test
      if (l === 1 && secs[0].questions.some((q) => q.type === '表記')) bad.push('N1 has 表記 questions');
    }
    expect(bad.slice(0, 30), `${bad.length} problems`).toEqual([]);
  });
  it('kanji-reading distractors are never another valid reading of the word', () => {
    const bad: string[] = [];
    for (const l of [5, 4, 3, 2, 1]) for (let k = 0; k < 4; k++) for (const q of buildMock(c, l)[0].questions.filter((x) => x.type === '漢字読み')) {
      const v = c.vocab.get(q.id.slice(3));
      if (!v) continue;
      const valid = new Set([...v.r.split(/;\s*/), ...(v.ar ?? [])]);
      q.options.forEach((o, i) => { if (i !== q.answer && valid.has(o)) bad.push(`${v.w}: distractor ${o} is a valid reading`); });
    }
    expect(bad).toEqual([]);
  });
  it('scores on the official scale with sectional minimums', () => {
    for (const l of [5, 4, 3, 2, 1]) {
      const secs = buildMock(c, l);
      const all = Object.fromEntries(secs.flatMap((s) => s.questions.map((q) => [q.id, q.answer])));
      const none = Object.fromEntries(secs.flatMap((s) => s.questions.map((q) => [q.id, -1])));
      const full = scoreMock(l, secs, all), zero = scoreMock(l, secs, none);
      expect(full.total).toBe(180);
      expect(full.passed).toBe(true);
      expect(zero.total).toBe(0);
      expect(zero.passed).toBe(false);
      expect(full.pass).toBe(mockSpec(l).pass);
      // passing total but one section below its minimum fails, as on the real test
      const listening = secs.find((s) => s.key === 'listening')!;
      const noListening = { ...all, ...Object.fromEntries(listening.questions.map((q) => [q.id, -1])) };
      const r = scoreMock(l, secs, noListening);
      expect(r.groups.find((g) => g.jp === '聴解')!.ok).toBe(false);
      expect(r.passed).toBe(false);
    }
  });
});
