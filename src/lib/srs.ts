// Spaced repetition built on FSRS (ts-fsrs), the model modern Anki uses.
// Cards are stored with numeric timestamps.
import { fsrs, generatorParameters, createEmptyCard, Rating, State, type Card, type Grade, type FSRS } from 'ts-fsrs';

export { Rating, State };
export type { Grade };

/** word: any dictionary word added while reading (outside the study lists), reviewed with its sentence. */
export type CardKind = 'kana' | 'kanji' | 'vocab' | 'grammar' | 'word';
/**
 * read/meaning/reading/cloze: introduced when an item is learned.
 * listen/produce/write: harder "follow-up" cards unlocked once the easier card is stable
 * (progressive difficulty: recognition first, then listening, recall-from-English and handwriting).
 */
export type CardMode = 'read' | 'meaning' | 'reading' | 'cloze' | 'listen' | 'produce' | 'write' | 'conj' | 'context';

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

const schedulers = new Map<string, FSRS>();
let personalWeights: number[] | null = null;
/** Use parameters fitted to this learner's own review history (null = FSRS defaults). */
export function setPersonalWeights(w: number[] | null | undefined) {
  const next = w && w.length === 21 ? w : null;
  if (JSON.stringify(next) !== JSON.stringify(personalWeights)) { personalWeights = next; schedulers.clear(); }
}
function scheduler(retention: number) {
  const r = Math.round(Math.min(0.97, Math.max(0.7, retention)) * 100) / 100;
  const key = String(r);
  if (!schedulers.has(key)) {
    schedulers.set(key, fsrs(generatorParameters({ request_retention: r, maximum_interval: 3650, enable_fuzz: false, ...(personalWeights ? { w: personalWeights } : {}) })));
  }
  return schedulers.get(key)!;
}

export const cardId = (kind: CardKind, key: string, mode: CardMode) => `${kind}:${key}:${mode}`;
export function parseCardId(id: string) {
  const first = id.indexOf(':');
  const last = id.lastIndexOf(':');
  return { kind: id.slice(0, first) as CardKind, key: id.slice(first + 1, last), mode: id.slice(last + 1) as CardMode };
}
/** "kind:key": cards of the same item are siblings. */
export const itemOf = (id: string) => id.slice(0, id.lastIndexOf(':'));

export function newCard(id: string, now = Date.now()): CardRec {
  return toRec(id, createEmptyCard(new Date(now)), now);
}

function toRec(id: string, c: Card, added: number): CardRec {
  return {
    id, due: c.due.getTime(), stability: c.stability, difficulty: c.difficulty, elapsed_days: c.elapsed_days,
    scheduled_days: c.scheduled_days, learning_steps: c.learning_steps, reps: c.reps, lapses: c.lapses,
    state: c.state, last_review: c.last_review?.getTime(), added,
  };
}

function fromRec(r: CardRec): Card {
  return {
    due: new Date(r.due), stability: r.stability, difficulty: r.difficulty, elapsed_days: r.elapsed_days,
    scheduled_days: r.scheduled_days, learning_steps: r.learning_steps, reps: r.reps, lapses: r.lapses,
    state: r.state, last_review: r.last_review ? new Date(r.last_review) : undefined,
  };
}

const DAY = 86400000;
/** Anki's fuzz range for an interval (in days): reviews may land anywhere in it. */
export function fuzzRange(days: number): [number, number] {
  if (days < 2.5) return [days, days];
  let delta = 1 + 0.15 * (Math.min(days, 7) - 2.5);
  if (days > 7) delta += 0.1 * (Math.min(days, 20) - 7);
  if (days > 20) delta += 0.05 * (days - 20);
  return [Math.max(2, Math.round(days - delta)), Math.min(3650, Math.round(days + delta))];
}

/**
 * Load balancing (as in Anki 23.10+): instead of a random day within the fuzz range, put the
 * review on the least busy day, weighted by how light that day should be (easy days).
 * `load` maps day offsets from today to the number of reviews already due that day.
 */
export function balance(rec: CardRec, load: Map<number, number>, weight: (offset: number) => number, now = Date.now()): CardRec {
  if (rec.state !== State.Review || rec.scheduled_days < 3) return rec;
  const [lo, hi] = fuzzRange(rec.scheduled_days);
  let best = rec.scheduled_days, bestScore = Infinity;
  for (let d = lo; d <= hi; d++) {
    const w = Math.max(0.05, weight(d));
    const score = (((load.get(d) ?? 0) + 1) / w) * (1 + 0.03 * Math.abs(d - rec.scheduled_days)) + Math.random() * 0.01;
    if (score < bestScore) { bestScore = score; best = d; }
  }
  load.set(best, (load.get(best) ?? 0) + 1);
  return { ...rec, scheduled_days: best, due: now + best * DAY };
}

/** Reviews due per day offset from today (review-state cards only). */
export function loadByDay(cards: Record<string, CardRec>, now = Date.now()) {
  const d = new Date(now); d.setHours(0, 0, 0, 0);
  const today = d.getTime();
  const m = new Map<number, number>();
  for (const c of Object.values(cards)) {
    if (c.state !== State.Review) continue;
    const k = Math.floor((c.due - today) / DAY);
    if (k > 0) m.set(k, (m.get(k) ?? 0) + 1);
  }
  return m;
}

export function review(rec: CardRec, grade: Grade, retention: number, now = Date.now()): CardRec {
  const { card } = scheduler(retention).next(fromRec(rec), new Date(now), grade);
  return toRec(rec.id, card, rec.added);
}

/** Probability (0..1) the learner can still recall this card right now. */
export function retrievability(rec: CardRec, now = Date.now()): number {
  if (rec.state === State.New) return 0;
  return scheduler(0.9).get_retrievability(fromRec(rec), new Date(now), false);
}

/** Human-readable next interval for each grade (shown on the rating buttons). */
export function previewIntervals(rec: CardRec, retention: number, now = Date.now()): Record<Grade, string> {
  const p = scheduler(retention).repeat(fromRec(rec), new Date(now));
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

/** Mastery buckets used for stats. */
export function masteryOf(r: CardRec): 'learning' | 'young' | 'mature' | 'burned' {
  if (r.state !== State.Review) return 'learning';
  if (r.stability < 21) return 'young';
  if (r.stability < 180) return 'mature';
  return 'burned';
}

export const isLeech = (r: CardRec) => r.lapses >= 5;

/** Days until a card in review state is next due, used for the workload forecast. */
export const dueInDays = (r: CardRec, now = Date.now()) => Math.max(0, Math.floor((r.due - now) / 86400000));
