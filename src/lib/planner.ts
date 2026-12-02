// Daily planning: decides what to review and how much new material to learn so that
// study time is spent where it buys the most long-term retention.
import type { Content } from './data';
import { KANA_GROUPS } from '../data/kana';
import { pendingItems, currentUnit } from './progress';
import { itemOf, retrievability, State, type CardRec } from './srs';
import { todayKey, dayWeight, type DayLog, type Settings, type Timing, type UnitProgress, type Strand, type Balance } from './store';

const DAY = 86400000;
const startOfDay = (t = Date.now()) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };

/**
 * Rule of thumb from FSRS/Anki data: at ~90% retention each new item costs about this many
 * reviews per day once a steady state is reached (it settles near 10 for a single card;
 * items here average ~1.5 cards).
 */
const STEADY_REVIEWS_PER_NEW = 12;

export interface ReviewQueue { queue: string[]; due: number; buried: number }

/**
 * Builds the review queue:
 *  - Short-term learning/relearning cards first (they are in the middle of being encoded).
 *  - One card per item per day ("sibling burying"): seeing 食べる's meaning card makes its
 *    reading card trivially easy minutes later, which wastes a review and inflates the schedule.
 *  - When there are more cards due than time allows, cards most likely still remembered go first:
 *    a quick successful review keeps them alive, whereas cards that have mostly decayed cost a
 *    full relearn either way.
 */
export function buildReviewQueue(cards: Record<string, CardRec>, now = Date.now()): ReviewQueue {
  const today = startOfDay(now);
  const due = Object.values(cards).filter((c) => c.due <= now);
  const reviewedToday = new Set(Object.values(cards).filter((c) => (c.last_review ?? 0) >= today && c.state === State.Review).map((c) => itemOf(c.id)));
  const byItem = new Map<string, CardRec>();
  let buried = 0;
  // learning steps first, then newly unlocked follow-up cards (their siblings are already known,
  // so they'd otherwise lose every same-day tie), then reviews by recall probability
  const pri = (c: CardRec) => (c.state === State.Learning || c.state === State.Relearning ? 3 : c.state === State.New ? 2 : retrievability(c, now));
  for (const c of due) {
    const item = itemOf(c.id);
    const learning = c.state === State.Learning || c.state === State.Relearning;
    if (!learning && reviewedToday.has(item)) { buried++; continue; }
    const prev = byItem.get(item);
    if (!prev) byItem.set(item, c);
    else { buried++; if (pri(c) > pri(prev)) byItem.set(item, c); }
  }
  const queue = [...byItem.values()].sort((a, b) => pri(b) - pri(a)).map((c) => c.id);
  return { queue, due: due.length, buried };
}

/** Random order while keeping the queue's priority roughly intact (interleaving card types). */
export function interleave(ids: string[]): string[] {
  const a = [...ids];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.max(0, i - 1 - Math.floor(Math.random() * 8));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * How the daily time is split between Nation's four strands. Beginners need mostly language-focused
 * study (there is little they can read or say yet); from N4 on, meaning-focused input grows toward the
 * equal quarters Nation recommends, and immersion-heavy goes further. Exam-focused keeps most time on
 * reviews and new material, the fastest way through the JLPT lists, at the cost of speaking and writing.
 */
export function strandShares(balance: Balance = 'balanced', level = 5): Record<Strand, number> {
  const table: Record<Balance, Record<number, [number, number, number, number]>> = {
    //            study input output fluency
    balanced:  { 6: [0.8, 0.1, 0.05, 0.05], 5: [0.55, 0.2, 0.15, 0.1], 4: [0.45, 0.25, 0.15, 0.15], 3: [0.35, 0.3, 0.2, 0.15], 2: [0.3, 0.3, 0.2, 0.2], 1: [0.25, 0.35, 0.2, 0.2] },
    exam:      { 6: [0.9, 0.05, 0, 0.05], 5: [0.75, 0.1, 0.05, 0.1], 4: [0.7, 0.15, 0.05, 0.1], 3: [0.6, 0.2, 0.05, 0.15], 2: [0.55, 0.25, 0.05, 0.15], 1: [0.5, 0.3, 0.05, 0.15] },
    immersion: { 6: [0.7, 0.2, 0.05, 0.05], 5: [0.45, 0.3, 0.15, 0.1], 4: [0.35, 0.35, 0.15, 0.15], 3: [0.25, 0.4, 0.2, 0.15], 2: [0.2, 0.45, 0.2, 0.15], 1: [0.15, 0.5, 0.2, 0.15] },
  };
  const [study, input, output, fluency] = table[balance][level] ?? table[balance][5];
  return { study, input, output, fluency };
}

/** New items per day that the time budget can sustain indefinitely once reviews pile up. */
export function sustainableNewPerDay(settings: Settings, timing: Timing, level = 5) {
  // easy days lower the average daily budget; only the study strand's share goes to reviews & new items
  const w = settings.easyDays?.length === 7 ? settings.easyDays.reduce((a, b) => a + b, 0) / 7 : 1;
  const budget = settings.dailyMinutes * 60 * w * strandShares(settings.balance, level).study;
  const n = Math.floor(budget / (timing.secPerNew + STEADY_REVIEWS_PER_NEW * timing.secPerReview));
  return Math.max(1, Math.min(settings.maxNewPerDay, n));
}

export interface Plan {
  reviews: string[]; // reviews that fit in today's budget
  allDue: string[]; // every review available today (for "keep going")
  newItems: ReturnType<typeof pendingItems>;
  minutes: { reviews: number; new: number; spent: number; budget: number };
  strands: { strand: Strand; target: number; spent: number }[]; // minutes per strand today
  level: number;
  backlog: boolean;
  vacation: boolean;
  learnedToday: number;
  newTarget: number;
  blockedBy?: string; // unit whose checkpoint must be passed before more new material
}

export function dailyPlan(
  c: Content,
  s: { settings: Settings; timing: Timing; cards: Record<string, CardRec>; days: Record<string, DayLog>; units: Record<string, UnitProgress>; exams: Record<string, { passed: boolean }> },
): Plan {
  const { settings, timing } = s;
  const day = s.days[todayKey()];
  const level = currentUnit(c, s.units, s.exams).level;
  const shares = strandShares(settings.balance, level);
  const spentSec = ((day?.ms ?? 0) + (day?.st?.study ?? 0)) / 1000;
  const total = settings.dailyMinutes * 60 * dayWeight(settings);
  const budgetSec = Math.max(0, total * shares.study - spentSec);
  const { queue } = buildReviewQueue(s.cards);
  const reviewCap = Math.floor(budgetSec / timing.secPerReview);
  const reviews = queue.slice(0, reviewCap);
  const left = budgetSec - reviews.length * timing.secPerReview;
  const learnedToday = day?.learned ?? 0;
  const newTarget = sustainableNewPerDay(settings, timing, level);
  // A large backlog means the schedule is already behind: clear it before adding load.
  const backlog = queue.length > Math.max(reviewCap, 1) * 1.5;
  const pending = pendingItems(c, s.units, s.exams, s.cards, 100);
  let n = backlog || settings.vacation ? 0 : Math.min(newTarget - learnedToday, Math.floor(left / timing.secPerNew));
  n = Math.max(0, Math.min(n, pending.length));
  const newItems = pending.slice(0, n);
  const lastUnit = c.order.find((u) => u.kind !== 'exam' && !s.units[u.id]?.passed && !pending.some((p) => p.unit === u));
  return {
    reviews,
    allDue: queue,
    newItems,
    minutes: { reviews: (reviews.length * timing.secPerReview) / 60, new: (n * timing.secPerNew) / 60, spent: spentSec / 60, budget: Math.round(settings.dailyMinutes * dayWeight(settings)) },
    strands: (['study', 'input', 'output', 'fluency'] as Strand[]).map((k) => ({
      strand: k,
      target: Math.round((total * shares[k]) / 60),
      spent: (k === 'study' ? spentSec : (day?.st?.[k] ?? 0) / 1000) / 60,
    })),
    level,
    backlog,
    vacation: !!settings.vacation,
    learnedToday,
    newTarget,
    blockedBy: pending.length === 0 ? lastUnit?.id : undefined,
  };
}

/** Reviews falling due on each of the next `days` days (index 0 = today, including overdue). */
export function forecast(cards: Record<string, CardRec>, days = 14) {
  const out = Array(days).fill(0);
  const today = startOfDay();
  for (const c of Object.values(cards)) {
    const d = Math.max(0, Math.floor((c.due - today) / DAY));
    if (d < days) out[d]++;
  }
  return out;
}

/** Measured retention on long-term reviews over the last `n` days. */
export function trueRetention(days: Record<string, DayLog>, n = 30) {
  let rv = 0, pass = 0;
  const d = new Date();
  for (let i = 0; i < n; i++) {
    const log = days[todayKey(d)];
    if (log) { rv += log.rv ?? 0; pass += log.rvPass ?? 0; }
    d.setDate(d.getDate() - 1);
  }
  return { reviews: rv, retention: rv ? pass / rv : null };
}

export function minutesStudied(days: Record<string, DayLog>, n: number) {
  let ms = 0;
  const d = new Date();
  for (let i = 0; i < n; i++) { ms += days[todayKey(d)]?.ms ?? 0; d.setDate(d.getDate() - 1); }
  return ms / 60000;
}

/** Rough projection of when the learner reaches the end of each level at their sustainable pace. */
export function projection(c: Content, cards: Record<string, unknown>, perDay: number) {
  const out: { level: number; days: number }[] = [];
  let remaining = 0;
  for (const level of [6, 5, 4, 3, 2, 1]) {
    for (const u of c.order) {
      if (u.level !== level || u.kind === 'exam') continue;
      for (const g of KANA_GROUPS) if (u.kana?.includes(g.id)) remaining += g.chars.filter((ch) => !cards[`kana:${ch.kana}:read`]).length;
      remaining += u.kanji.filter((k) => !cards[`kanji:${k}:meaning`]).length;
      remaining += u.vocab.filter((v) => !cards[`vocab:${v}:meaning`]).length;
      remaining += u.grammar.filter((g) => !cards[`grammar:${g}:cloze`]).length;
    }
    out.push({ level, days: Math.ceil(remaining / Math.max(1, perDay)) });
  }
  return out;
}
