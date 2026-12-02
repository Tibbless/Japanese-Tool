// Scheduling, the daily planner and the store: a simulated learner, plus every store action.
import { describe, it, expect, beforeAll, beforeEach } from 'vitest';
import { getContent } from './helpers';
import type { Content } from '../src/lib/data';
import { newCard, review, retrievability, fuzzRange, balance, loadByDay, Rating, State, setPersonalWeights, type CardRec, type Grade } from '../src/lib/srs';
import { dailyPlan, buildReviewQueue, sustainableNewPerDay, strandShares, trueRetention } from '../src/lib/planner';
import { useStore, streak, todayKey, exportState } from '../src/lib/store';
import { trainingItems } from '../src/lib/optimizer';
import type { JmEntry } from '../src/lib/morph';

const DAY = 864e5;
let c: Content;
beforeAll(async () => { c = await getContent(); });
beforeEach(() => { useStore.getState().reset(); });

describe('FSRS scheduling', () => {
  it('intervals grow with successful reviews and reset on a lapse', () => {
    let r = newCard('vocab:x:meaning', 0);
    const ivs: number[] = [];
    let t = 0;
    for (let i = 0; i < 6; i++) { r = review(r, Rating.Good, 0.9, t); ivs.push(r.due - t); t = r.due; }
    for (let i = 2; i < ivs.length; i++) expect(ivs[i]).toBeGreaterThan(ivs[i - 1]);
    const before = r.stability;
    r = review(r, Rating.Again, 0.9, t);
    expect(r.lapses).toBe(1);
    expect(r.stability).toBeLessThan(before);
    expect(r.due - t).toBeLessThan(DAY);
  });
  it('higher desired retention means shorter intervals', () => {
    let a = newCard('a', 0), b = newCard('b', 0);
    for (let i = 0; i < 4; i++) { a = review(a, Rating.Good, 0.8, a.due); b = review(b, Rating.Good, 0.95, b.due); }
    expect(b.scheduled_days).toBeLessThan(a.scheduled_days);
  });
  it('retrievability falls with time', () => {
    let r = newCard('a', 0);
    for (let i = 0; i < 3; i++) r = review(r, Rating.Good, 0.9, r.due);
    expect(retrievability(r, r.last_review! + DAY)).toBeGreaterThan(retrievability(r, r.last_review! + 60 * DAY));
  });
  it('load balancing stays inside the fuzz range and avoids busy and easy days', () => {
    for (const d of [3, 7, 15, 40, 200]) { const [lo, hi] = fuzzRange(d); expect(lo).toBeLessThanOrEqual(d); expect(hi).toBeGreaterThanOrEqual(d); expect(lo).toBeGreaterThanOrEqual(2); }
    const load = new Map<number, number>([[20, 100], [21, 100]]);
    const rec = { ...newCard('x', 0), state: State.Review, scheduled_days: 20, due: 20 * DAY };
    const out = balance(rec as CardRec, load, (o) => (o === 19 ? 0.1 : 1), 0);
    const [lo, hi] = fuzzRange(20);
    expect(out.scheduled_days).toBeGreaterThanOrEqual(lo);
    expect(out.scheduled_days).toBeLessThanOrEqual(hi);
    expect([19, 20, 21]).not.toContain(out.scheduled_days);
  });
  it('personal parameters change the schedule, and defaults come back', () => {
    const base = review(review(newCard('a', 0), Rating.Good, 0.9, 0), Rating.Good, 0.9, 3 * DAY).scheduled_days;
    setPersonalWeights([0.2, 1.2, 3, 15, 7, 0.5, 2, 0.01, 1.5, 0.1, 1, 1.9, 0.1, 0.3, 2.2, 0.2, 3, 0.5, 0.6, 0.1, 0.2]);
    const custom = review(review(newCard('a', 0), Rating.Good, 0.9, 0), Rating.Good, 0.9, 3 * DAY).scheduled_days;
    setPersonalWeights(null);
    const again = review(review(newCard('a', 0), Rating.Good, 0.9, 0), Rating.Good, 0.9, 3 * DAY).scheduled_days;
    expect(custom).not.toBe(base);
    expect(again).toBe(base);
  });
});

describe('a simulated learner (120 days)', () => {
  it('keeps measured retention near the target and the workload sane', () => {
    // a learner who remembers each card with the model's own probability, studying every day
    const cards: Record<string, CardRec> = {};
    const words = [...c.vocab.values()].filter((v) => v.l === 5).slice(0, 600);
    let rnd = 42;
    const random = () => (rnd = (rnd * 16807) % 2147483647) / 2147483647;
    let t = Date.UTC(2026, 0, 1, 9), learned = 0, reviews = 0, pass = 0, maxDay = 0;
    for (let day = 0; day < 120; day++, t += DAY) {
      for (let k = 0; k < 8 && learned < words.length; k++, learned++) {
        const id = `vocab:${words[learned].id}:meaning`;
        cards[id] = review(newCard(id, t), Rating.Good, 0.9, t);
      }
      const due = Object.values(cards).filter((r) => r.due <= t);
      maxDay = Math.max(maxDay, due.length);
      for (const r of due) {
        const p = r.state === State.Review ? retrievability(r, t) : 0.85;
        const ok = random() < p;
        if (r.state === State.Review) { reviews++; if (ok) pass++; }
        cards[r.id] = balance(review(r, (ok ? Rating.Good : Rating.Again) as Grade, 0.9, t), loadByDay(cards, t), () => 1, t);
      }
    }
    const retention = pass / reviews;
    expect(retention).toBeGreaterThan(0.85);
    expect(retention).toBeLessThan(0.95);
    expect(maxDay).toBeLessThan(120); // 8 new/day should never snowball into hundreds of reviews
    for (const r of Object.values(cards)) { expect(Number.isFinite(r.due)).toBe(true); expect(Number.isFinite(r.stability)).toBe(true); }
  });
});

describe('daily plan', () => {
  it('splits the budget across the four strands by level and balance', () => {
    for (const b of ['balanced', 'exam', 'immersion'] as const) for (const l of [6, 5, 4, 3, 2, 1]) {
      const s = strandShares(b, l);
      expect(s.study + s.input + s.output + s.fluency).toBeCloseTo(1, 5);
    }
    expect(strandShares('balanced', 1).input).toBeGreaterThan(strandShares('balanced', 5).input);
    expect(strandShares('exam', 4).study).toBeGreaterThan(strandShares('balanced', 4).study);
  });
  it('plans reviews and new items within the study share, more minutes → more new items', () => {
    const st = useStore.getState();
    const plan = dailyPlan(c, st);
    const total = plan.strands.reduce((a, x) => a + x.target, 0);
    expect(Math.abs(total - st.settings.dailyMinutes)).toBeLessThanOrEqual(2);
    expect(plan.newItems.length).toBeGreaterThan(0);
    const few = sustainableNewPerDay({ ...st.settings, dailyMinutes: 10 }, st.timing, 5);
    const many = sustainableNewPerDay({ ...st.settings, dailyMinutes: 60 }, st.timing, 5);
    expect(many).toBeGreaterThan(few);
  });
  it('shows one card per item per day (sibling burying) and learning cards first', () => {
    const now = Date.now();
    const mk = (id: string, state: State): CardRec => ({ ...newCard(id, now - 10 * DAY), state, due: now - 1000, stability: 5, last_review: now - 5 * DAY });
    const cards = { a: mk('vocab:x:meaning', State.Review), b: mk('vocab:x:reading', State.Review), c: mk('vocab:y:meaning', State.Learning) };
    const q = buildReviewQueue(Object.fromEntries(Object.values(cards).map((r) => [r.id, r])), now);
    expect(q.queue.filter((id) => id.startsWith('vocab:x:')).length).toBe(1);
    expect(q.queue[0]).toBe('vocab:y:meaning');
  });
});

describe('store', () => {
  it('learning and grading cards logs history and unlocks harder cards', () => {
    const s = useStore.getState();
    const v = [...c.vocab.values()].find((x) => x.l === 5 && /[一-龯]/.test(x.w) && c.dict.get(x.id)?.x?.length)!;
    const id = `vocab:${v.id}:meaning`;
    s.learnCards([id], Rating.Good, 20000);
    expect(useStore.getState().cards[id]).toBeTruthy();
    expect(useStore.getState().revlog[id].length).toBe(2);
    // make it stable, then grade: the listening card (unlocks at ~1 week of stability) appears
    useStore.setState({ cards: { ...useStore.getState().cards, [id]: { ...useStore.getState().cards[id], state: State.Review, stability: 30, due: Date.now() - 1 } } });
    useStore.getState().gradeCard(id, Rating.Good, 4000);
    const after = useStore.getState().cards;
    expect(after[`vocab:${v.id}:listen`]).toBeTruthy();
    expect(useStore.getState().days[todayKey()].reviews).toBe(1);
  });
  it('streak freezes cover one missed day and are earned every 7 days', () => {
    const k = (n: number) => { const d = new Date(); d.setDate(d.getDate() + n); return todayKey(d); };
    const log = (xp: number) => ({ reviews: 0, correct: 0, learned: 0, xp, speak: 0, write: 0, type: 0, rv: 0, rvPass: 0, ms: 0 });
    const days: Record<string, ReturnType<typeof log>> = {};
    for (let i = 2; i < 12; i++) days[k(-i)] = log(5);
    useStore.setState({ days, streakFreeze: { have: 1, frozen: [] } });
    expect(useStore.getState().applyFreezes()).toEqual([k(-1)]);
    expect(streak(useStore.getState().days, useStore.getState().streakFreeze.frozen)).toBe(10);
    const d2: Record<string, ReturnType<typeof log>> = {};
    for (let i = 1; i < 7; i++) d2[k(-i)] = log(5);
    useStore.setState({ days: d2, streakFreeze: { have: 0, frozen: [] } });
    useStore.getState().logActivity('speak');
    expect(useStore.getState().streakFreeze.have).toBe(1);
  });
  it('vacation spreads the overdue backlog over several days', () => {
    const now = Date.now();
    const cards: Record<string, CardRec> = {};
    for (let i = 0; i < 300; i++) cards[`vocab:w${i}:meaning`] = { ...newCard(`vocab:w${i}:meaning`, now - 90 * DAY), state: State.Review, stability: 10, due: now - 20 * DAY, last_review: now - 30 * DAY, reps: 3 };
    useStore.setState({ cards });
    useStore.getState().startVacation();
    expect(useStore.getState().settings.vacation).toBeTruthy();
    const days = useStore.getState().endVacation();
    expect(days).toBeGreaterThan(1);
    const dueNow = Object.values(useStore.getState().cards).filter((r) => r.due <= now).length;
    expect(dueNow).toBeLessThan(300);
    expect(useStore.getState().settings.vacation).toBeUndefined();
  });
  it('moves cards of merged list items to the item that replaced them', () => {
    const now = Date.now();
    useStore.setState({ cards: { 'vocab:old|old:meaning': { ...newCard('vocab:old|old:meaning', now), reps: 4 } }, revlog: { 'vocab:old|old:meaning': [1, 3] }, notes: { 'vocab:old|old': 'my mnemonic' } });
    expect(useStore.getState().applyMoved({ 'old|old': 'new|new' })).toBe(2);
    const s = useStore.getState();
    expect(s.cards['vocab:new|new:meaning'].reps).toBe(4);
    expect(s.cards['vocab:new|new:meaning'].id).toBe('vocab:new|new:meaning');
    expect(s.cards['vocab:old|old:meaning']).toBeUndefined();
    expect(s.revlog['vocab:new|new:meaning']).toEqual([1, 3]);
    expect(s.notes['vocab:new|new']).toBe('my mnemonic');
  });
  it('the shipped id map points at words that exist', () => {
    for (const [from, to] of Object.entries(c.moved)) { expect(c.vocab.has(to), `${from} → ${to}`).toBe(true); expect(c.vocab.has(from), `${from} still exists`).toBe(false); }
  });
  it('words added from reading become cards reviewed with their sentence', () => {
    const e: JmEntry = { id: 'zz1', forms: ['委ねる'], readings: ['ゆだねる'], ranks: [50], jlpt: 0, senses: [{ pos: 'v1,vt', gloss: 'to entrust', marks: '' }] };
    useStore.getState().mineWord(e, '相手に⟦委ねる⟧。', '委ねる');
    const s = useStore.getState();
    expect(s.mined.zz1.sentence).toContain('⟦委ねる⟧');
    expect(s.cards['word:zz1:meaning']).toBeTruthy();
    expect(s.cards['word:zz1:reading']).toBeTruthy();
  });
  it('tracks time per strand, feed reading and compositions', () => {
    const s = useStore.getState();
    s.addStrandTime('input', 60000);
    s.addStrandTime('input', 30000);
    s.feedDone('abc', true, false);
    s.saveComposition('c5-jiko', 'はじめまして。');
    const day = useStore.getState().days[todayKey()];
    expect(day.st?.input).toBe(90000);
    expect(useStore.getState().feed.total).toBe(1);
    expect(useStore.getState().compositions[0].prompt).toBe('c5-jiko');
    expect(dailyPlan(c, useStore.getState()).strands.find((x) => x.strand === 'input')!.spent).toBeCloseTo(1.5, 5);
  });
  it('a backup restores exactly', () => {
    const s = useStore.getState();
    s.learnCards(['vocab:x|x:meaning'], Rating.Good, 1000);
    s.updateSettings({ dailyMinutes: 45, balance: 'immersion' });
    const json = exportState();
    s.reset();
    expect(Object.keys(useStore.getState().cards)).toEqual([]);
    useStore.getState().importState(json);
    const r = useStore.getState();
    expect(r.cards['vocab:x|x:meaning']).toBeTruthy();
    expect(r.settings.dailyMinutes).toBe(45);
    expect(r.settings.balance).toBe('immersion');
    expect(r.revlog['vocab:x|x:meaning'].length).toBe(2);
  });
  it('true retention counts only long-term reviews', () => {
    const k = todayKey();
    const days = { [k]: { reviews: 10, correct: 8, learned: 0, xp: 0, speak: 0, write: 0, type: 0, rv: 10, rvPass: 9, ms: 0 } };
    expect(trueRetention(days, 30).retention).toBeCloseTo(0.9, 5);
  });
});

describe('optimizer input', () => {
  it('builds one training item per review-history prefix, first review per day only', () => {
    const items = trainingItems({ a: [1, 3, 1, 1, 2, 3, 5, 3], b: [1, 3] });
    // card a: days 1 (first only), 2, 5 → histories of length 2 and 3; card b has one review → nothing
    expect(items.lengths).toEqual([2, 3]);
    expect(items.reviews).toBe(2);
    expect(items.deltas).toEqual([0, 1, 0, 1, 3]);
  });
});

describe('stored data from older versions', () => {
  it('migrates v2 and v3 state: drops old grammar ids, moves merged list items', () => {
    const migrate = useStore.persist.getOptions().migrate!;
    const now = Date.now();
    const old = {
      cards: {
        'grammar:g5-1:cloze': { ...newCard('grammar:g5-1:cloze', now) },
        'vocab:かける|かける:meaning': { ...newCard('vocab:かける|かける:meaning', now), reps: 7 },
        'vocab:学校|がっこう:meaning': { ...newCard('vocab:学校|がっこう:meaning', now) },
      },
      revlog: { 'vocab:かける|かける:meaning': [1, 3] },
    };
    const out = migrate(JSON.parse(JSON.stringify(old)), 2) as { cards: Record<string, CardRec>; revlog: Record<string, number[]> };
    expect(out.cards['grammar:g5-1:cloze']).toBeUndefined();
    expect(out.cards['vocab:掛ける|かける:meaning'].reps).toBe(7);
    expect(out.cards['vocab:掛ける|かける:meaning'].id).toBe('vocab:掛ける|かける:meaning');
    expect(out.revlog['vocab:掛ける|かける:meaning']).toEqual([1, 3]);
    expect(out.cards['vocab:学校|がっこう:meaning']).toBeTruthy();
  });
  it('fills in settings added since an old backup was made', () => {
    useStore.getState().importState(JSON.stringify({ state: { cards: {}, settings: { dailyMinutes: 30 } } }));
    const s = useStore.getState().settings;
    expect(s.dailyMinutes).toBe(30);
    expect(s.balance).toBe('balanced');
    expect(s.smartFurigana).toBe(true);
    expect(s.easyDays).toHaveLength(7);
    expect(useStore.getState().feed.seen).toEqual([]);
  });
});
