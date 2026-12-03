// A year of study driven through the real store and planner, the way the app does it: each day take
// the plan, review what it schedules, learn the new items it offers, pass each unit's checkpoint once
// its items are learned and sit each level's exam. Checks that nothing breaks over a long run.
import { describe, it, expect, beforeAll, vi, afterAll } from 'vitest';
import { getContent } from './helpers';
import type { Content } from '../src/lib/data';
import { useStore } from '../src/lib/store';
import { dailyPlan, forecast } from '../src/lib/planner';
import { baseCards, sectionsOf, sectionItems, isLearned, currentUnit } from '../src/lib/progress';
import { retrievability, State, Rating, type Grade } from '../src/lib/srs';
import { viewFor } from '../src/components/ReviewCard';

const DAY = 864e5;
let c: Content;
beforeAll(async () => { c = await getContent(); vi.useFakeTimers({ toFake: ['Date'] }); });
afterAll(() => { vi.useRealTimers(); });

describe('a year through the store and planner', () => {
  it('stays consistent, keeps moving and keeps the workload sane', () => {
    const s = useStore.getState;
    // saving to disk is tested elsewhere; here it would re-serialise a growing review log on every grade
    useStore.persist.setOptions({ partialize: () => ({}) as never });
    s().reset();
    s().updateSettings({ dailyMinutes: 30 });
    let rnd = 7;
    const random = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
    let t = Date.UTC(2027, 0, 4, 8);
    const log: { day: number; reviews: number; due: number; learned: number; cards: number; level: number }[] = [];
    const problems: string[] = [];
    let maxReviews = 0, stalled = 0, lastCards = 0, rv = 0, rvPass = 0;
    const seenViews = new Set<string>();
    for (let day = 0; day < 365; day++, t += DAY) {
      vi.setSystemTime(t);
      // a missed day now and then
      if (day % 23 === 22) continue;
      const st = s();
      const plan = dailyPlan(c, st);
      if (!Number.isFinite(plan.minutes.reviews) || !Number.isFinite(plan.minutes.new)) problems.push(`day ${day}: plan minutes not finite`);
      if (new Set(plan.reviews).size !== plan.reviews.length) problems.push(`day ${day}: duplicate reviews`);
      // reviews (plus any learning steps they spawn, as a session would)
      let done = 0;
      for (let pass = 0; pass < 3; pass++) {
        const q = pass === 0 ? plan.reviews : dailyPlan(c, s()).reviews.filter((id) => { const r = s().cards[id]; return r.state === State.Learning || r.state === State.Relearning; });
        for (const id of q) {
          const r = s().cards[id];
          if (!r) { problems.push(`day ${day}: queued ${id} has no card`); continue; }
          // every card the planner hands out must build a review view (once per card type)
          const type = id.replace(/^(\w+):.*:(\w+)$/, '$1:$2');
          if (!seenViews.has(type)) { seenViews.add(type); if (!viewFor(c, id, { level: plan.level, reps: r.reps })) problems.push(`${id}: no view`); }
          const p = r.state === State.Review ? retrievability(r, t) : 0.85;
          const ok = random() < p;
          if (r.state === State.Review) { rv++; if (ok) rvPass++; }
          s().gradeCard(id, (ok ? Rating.Good : Rating.Again) as Grade, 8000);
          done++;
        }
        t += 10 * 60000; vi.setSystemTime(t);
      }
      maxReviews = Math.max(maxReviews, done);
      // new items, learned as the learn session does
      for (const it of plan.newItems) s().learnCards(baseCards(c, it), Rating.Good as Grade, 20000);
      // checkpoints for units whose items are all learned; exams once a level's units are passed
      const now = s();
      for (const u of c.order) {
        if (now.units[u.id]?.passed) continue;
        if (u.kind === 'exam') {
          const level = c.order.filter((x) => x.level === u.level && x.kind === 'unit');
          if (level.every((x) => s().units[x.id]?.passed)) s().recordExam(u.id, 0.8, true);
          break;
        }
        if (sectionsOf(u).every((sec) => sectionItems(c, u, sec).every((it) => isLearned(c, it, s().cards)))) s().recordCheckpoint(u.id, 0.9, true);
        else break;
      }
      const n = Object.keys(s().cards).length;
      stalled = n === lastCards && !plan.backlog ? stalled + 1 : 0;
      if (stalled > 5) problems.push(`day ${day}: no new cards for 6 days (blocked by ${plan.blockedBy})`);
      lastCards = n;
      log.push({ day, reviews: done, due: plan.allDue.length, learned: plan.newItems.length, cards: n, level: currentUnit(c, s().units, s().exams).level });
      if (problems.length > 20) break;
    }
    // every card stays well-formed
    for (const r of Object.values(s().cards)) {
      if (![r.due, r.stability, r.difficulty, r.reps, r.lapses].every(Number.isFinite)) problems.push(`${r.id}: non-finite field`);
      if (r.state !== State.New && (r.stability <= 0 || r.difficulty < 1 || r.difficulty > 10)) problems.push(`${r.id}: stability ${r.stability} difficulty ${r.difficulty}`);
    }
    // the day log adds up
    const days = Object.values(s().days);
    const studied = days.filter((d) => d.reviews || d.learned).length;
    for (const d of days) if (!Object.values(d).every((v) => typeof v === 'object' || Number.isFinite(v))) problems.push(`day log not finite`);
    expect(studied).toBeGreaterThan(330);
    const last = log[log.length - 1];
    const fc = forecast(s().cards, 30);
    // summary for a human reader of the run
    require('fs').writeFileSync('/tmp/year-sim.json', JSON.stringify({ log: log.filter((_, i) => i % 30 === 0), last, maxReviews, retention: rvPass / rv, studied, forecast: fc, types: [...seenViews] }, null, 1));
    expect(problems.slice(0, 20)).toEqual([]);
    // reached well into the path at 30 minutes a day, without a review pile-up
    expect(last.cards).toBeGreaterThan(1500);
    expect(last.level).toBeLessThan(6);
    expect(maxReviews).toBeLessThan(400);
    // the review queue settles near what the budget allows instead of growing without bound
    expect(Math.max(...log.slice(-60).map((x) => x.due))).toBeLessThan(400);
    expect(rvPass / rv).toBeGreaterThan(0.85);
    expect(rvPass / rv).toBeLessThan(0.95);
    expect(Math.max(...fc)).toBeLessThan(400);
    // follow-up cards (listening, production, writing, conjugation…) were unlocked and reviewed
    expect([...seenViews].length).toBeGreaterThan(6);
  }, 600000);
});
