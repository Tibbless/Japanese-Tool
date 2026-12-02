// Spaced repetition built on FSRS (ts-fsrs). Cards are stored with numeric timestamps.
import { fsrs, generatorParameters, createEmptyCard, Rating, State, type Card, type Grade } from 'ts-fsrs';

export { Rating, State };
export type { Grade };

export type CardKind = 'kana' | 'kanji' | 'vocab' | 'grammar';
export type CardMode = 'read' | 'meaning' | 'reading' | 'cloze';

export interface CardRec {
  id: string; // `${kind}:${key}:${mode}`
  due: number;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: State;
  last_review?: number;
  added: number;
}

const scheduler = fsrs(generatorParameters({ request_retention: 0.9, maximum_interval: 3650, enable_fuzz: true }));

export const cardId = (kind: CardKind, key: string, mode: CardMode) => `${kind}:${key}:${mode}`;
export function parseCardId(id: string) {
  const first = id.indexOf(':');
  const last = id.lastIndexOf(':');
  return { kind: id.slice(0, first) as CardKind, key: id.slice(first + 1, last), mode: id.slice(last + 1) as CardMode };
}

export function newCard(id: string, now = Date.now()): CardRec {
  const c = createEmptyCard(new Date(now));
  return toRec(id, c, now);
}

function toRec(id: string, c: Card, added: number): CardRec {
  return {
    id,
    due: c.due.getTime(),
    stability: c.stability,
    difficulty: c.difficulty,
    elapsed_days: c.elapsed_days,
    scheduled_days: c.scheduled_days,
    learning_steps: c.learning_steps,
    reps: c.reps,
    lapses: c.lapses,
    state: c.state,
    last_review: c.last_review?.getTime(),
    added,
  };
}

function fromRec(r: CardRec): Card {
  return {
    due: new Date(r.due),
    stability: r.stability,
    difficulty: r.difficulty,
    elapsed_days: r.elapsed_days,
    scheduled_days: r.scheduled_days,
    learning_steps: r.learning_steps,
    reps: r.reps,
    lapses: r.lapses,
    state: r.state,
    last_review: r.last_review ? new Date(r.last_review) : undefined,
  };
}

export function review(rec: CardRec, grade: Grade, now = Date.now()): CardRec {
  const { card } = scheduler.next(fromRec(rec), new Date(now), grade);
  return toRec(rec.id, card, rec.added);
}

/** Human-readable next interval for each grade (shown on the rating buttons). */
export function previewIntervals(rec: CardRec, now = Date.now()): Record<Grade, string> {
  const p = scheduler.repeat(fromRec(rec), new Date(now));
  const fmt = (d: Date) => formatInterval(d.getTime() - now);
  return {
    [Rating.Again]: fmt(p[Rating.Again].card.due),
    [Rating.Hard]: fmt(p[Rating.Hard].card.due),
    [Rating.Good]: fmt(p[Rating.Good].card.due),
    [Rating.Easy]: fmt(p[Rating.Easy].card.due),
  } as Record<Grade, string>;
}

export function formatInterval(ms: number) {
  const m = ms / 60000;
  if (m < 60) return `${Math.max(1, Math.round(m))}m`;
  const h = m / 60;
  if (h < 24) return `${Math.round(h)}h`;
  const d = h / 24;
  if (d < 30) return `${Math.round(d)}d`;
  if (d < 365) return `${Math.round(d / 30)}mo`;
  return `${(d / 365).toFixed(1)}y`;
}

/** Mastery buckets used for stats: new/learning → apprentice → guru → master → burned */
export function masteryOf(r: CardRec): 'learning' | 'young' | 'mature' | 'burned' {
  if (r.state === State.Learning || r.state === State.Relearning || r.state === State.New) return 'learning';
  if (r.stability < 21) return 'young';
  if (r.stability < 180) return 'mature';
  return 'burned';
}

export const isLeech = (r: CardRec) => r.lapses >= 5;
