// App state (progress, SRS cards, settings, study stats), persisted to IndexedDB.
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware';
import { get as idbGet, set as idbSet, del as idbDel } from 'idb-keyval';
import { newCard, review as srsReview, parseCardId, cardId, State, Rating, type CardRec, type Grade } from './srs';

export interface UnitProgress {
  sections: string[]; // lesson sections fully learned ('kana' | 'kanji' | 'vocab' | 'grammar')
  passed: boolean; // checkpoint passed
  best: number; // best checkpoint score 0..100
  at?: number;
}

export interface DayLog {
  reviews: number; correct: number; learned: number; xp: number; speak: number; write: number; type: number;
  rv: number; // reviews of cards in long-term (review) state: used to measure true retention
  rvPass: number;
  ms: number; // active study time
}

export interface Settings {
  name: string;
  dailyMinutes: number; // time budget the daily plan is built around
  maxNewPerDay: number; // hard cap on new items per day
  retention: number; // desired retention (FSRS request_retention)
  handwriting: boolean; // add handwriting cards for kanji & kana
  voiceURI: string;
  speechRate: number;
  showFurigana: boolean;
  autoSpeak: boolean;
  reviewTyping: boolean;
}

/** Running averages of how long things take, used to plan sessions that fit the time budget. */
export interface Timing { secPerReview: number; secPerNew: number; samplesReview: number; samplesNew: number }

interface StoreState {
  settings: Settings;
  timing: Timing;
  units: Record<string, UnitProgress>;
  exams: Record<string, { score: number; passed: boolean; at: number }>;
  cards: Record<string, CardRec>;
  days: Record<string, DayLog>;
  notes: Record<string, string>;
  readings: { id: string; level: number; title: string; at: number; score?: number }[];

  updateSettings: (s: Partial<Settings>) => void;
  markSection: (unitId: string, section: string) => void;
  recordCheckpoint: (unitId: string, score: number, passed: boolean) => void;
  recordExam: (examId: string, score: number, passed: boolean) => void;
  addCards: (ids: string[]) => number;
  learnCards: (ids: string[], grade: Grade, ms: number) => void;
  seedCards: (ids: string[], grade: Grade) => void;
  gradeCard: (id: string, grade: Grade, ms?: number) => void;
  logActivity: (k: keyof DayLog, n?: number) => void;
  setNote: (key: string, text: string) => void;
  addReading: (r: { id: string; level: number; title: string; score?: number }) => void;
  importState: (json: string) => void;
  reset: () => void;
}

export const todayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const emptyDay = (): DayLog => ({ reviews: 0, correct: 0, learned: 0, xp: 0, speak: 0, write: 0, type: 0, rv: 0, rvPass: 0, ms: 0 });

const defaults = {
  settings: {
    name: '', dailyMinutes: 20, maxNewPerDay: 15, retention: 0.9, handwriting: true,
    voiceURI: '', speechRate: 0.9, showFurigana: true, autoSpeak: true, reviewTyping: true,
  } as Settings,
  timing: { secPerReview: 9, secPerNew: 35, samplesReview: 0, samplesNew: 0 } as Timing,
  units: {}, exams: {}, cards: {}, days: {}, notes: {}, readings: [],
};

const idbStorage: StateStorage = {
  getItem: async (name) => (await idbGet<string>(name)) ?? null,
  setItem: async (name, value) => idbSet(name, value),
  removeItem: async (name) => idbDel(name),
};

const XP: Partial<Record<keyof DayLog, number>> = { reviews: 1, correct: 1, learned: 3, speak: 3, write: 3, type: 1 };
const DAY = 86400000;
// Ignore idle time: a single answer longer than this is counted as this long.
const MAX_ANSWER_MS = 60000;

/** Exponential moving average that starts as a plain mean, so early estimates settle fast. */
const ema = (avg: number, n: number, x: number) => avg + (x - avg) / Math.min(n + 1, 30);

/**
 * Harder follow-up cards for an item, unlocked once its easier card is stable enough
 * (stability in days). Introduces difficulty gradually instead of all at once.
 */
function followUps(rec: CardRec, cards: Record<string, CardRec>, handwriting: boolean): string[] {
  if (rec.state !== State.Review) return [];
  const { kind, key, mode } = parseCardId(rec.id);
  const out: string[] = [];
  const want = (id: string, minStability: number) => { if (rec.stability >= minStability && !cards[id]) out.push(id); };
  if (kind === 'vocab' && mode === 'meaning') {
    want(cardId('vocab', key, 'listen'), 7);
    want(cardId('vocab', key, 'produce'), 21);
  }
  if (handwriting && kind === 'kanji' && mode === 'meaning') want(cardId('kanji', key, 'write'), 10);
  if (handwriting && kind === 'kana' && mode === 'read' && [...key].length === 1) want(cardId('kana', key, 'write'), 7);
  return out;
}

export const useStore = create<StoreState>()(
  persist(
    (set, get) => {
      const dayWith = (changes: Partial<DayLog>, xp = 0) => {
        const key = todayKey();
        const day = { ...emptyDay(), ...get().days[key] };
        for (const [k, v] of Object.entries(changes) as [keyof DayLog, number][]) {
          day[k] += v;
          xp += (XP[k] ?? 0) * v;
        }
        day.xp += xp;
        return { days: { ...get().days, [key]: day } };
      };
      return {
        ...defaults,
        updateSettings: (s) => set({ settings: { ...get().settings, ...s } }),
        markSection: (unitId, section) => {
          const u = get().units[unitId] ?? { sections: [], passed: false, best: 0 };
          if (u.sections.includes(section)) return;
          set({ units: { ...get().units, [unitId]: { ...u, sections: [...u.sections, section] } } });
        },
        recordCheckpoint: (unitId, score, passed) => {
          const u = get().units[unitId] ?? { sections: [], passed: false, best: 0 };
          set({ units: { ...get().units, [unitId]: { ...u, passed: u.passed || passed, best: Math.max(u.best, score), at: Date.now() } }, ...dayWith({}, passed ? 50 : 10) });
        },
        recordExam: (examId, score, passed) => {
          const prev = get().exams[examId];
          set({
            exams: { ...get().exams, [examId]: { score: Math.max(prev?.score ?? 0, score), passed: (prev?.passed ?? false) || passed, at: Date.now() } },
            units: passed ? { ...get().units, [examId]: { sections: [], passed: true, best: score, at: Date.now() } } : get().units,
            ...dayWith({}, passed ? 300 : 20),
          });
        },
        addCards: (ids) => {
          const cards = { ...get().cards };
          let added = 0;
          const now = Date.now();
          for (const id of ids) if (!cards[id]) { cards[id] = newCard(id, now); added++; }
          if (added) set({ cards, ...dayWith({ learned: added }) });
          return added;
        },
        /** Creates cards for an item learned in a learning session and applies its first grade. */
        learnCards: (ids, grade, ms) => {
          const { settings, timing } = get();
          const cards = { ...get().cards };
          const now = Date.now();
          for (const id of ids) cards[id] = srsReview(cards[id] ?? newCard(id, now), grade, settings.retention, now);
          const t = Math.min(ms, 5 * MAX_ANSWER_MS) / 1000;
          set({
            cards,
            timing: { ...timing, secPerNew: ema(timing.secPerNew, timing.samplesNew, t), samplesNew: timing.samplesNew + 1 },
            ...dayWith({ learned: 1, ms: Math.min(ms, 5 * MAX_ANSWER_MS) }),
          });
        },
        /** Items proven known in a checkpoint/exam: start them as learned, without counting study time. */
        seedCards: (ids, grade) => {
          const { settings } = get();
          const cards = { ...get().cards };
          const now = Date.now();
          let n = 0;
          for (const id of ids) if (!cards[id]) { cards[id] = srsReview(newCard(id, now), grade, settings.retention, now); n++; }
          if (n) set({ cards });
        },
        gradeCard: (id, grade, ms) => {
          const { cards: all, settings, timing } = get();
          const rec = all[id];
          if (!rec) return;
          const next = srsReview(rec, grade, settings.retention);
          const cards = { ...all, [id]: next };
          const now = Date.now();
          for (const f of followUps(next, cards, settings.handwriting)) {
            // start follow-ups tomorrow so they don't pile onto today's session
            cards[f] = { ...newCard(f, now), due: now + DAY };
          }
          const wasReview = rec.state === State.Review;
          const pass = grade !== Rating.Again;
          const t = ms !== undefined ? Math.min(ms, MAX_ANSWER_MS) : 0;
          set({
            cards,
            timing: ms !== undefined ? { ...timing, secPerReview: ema(timing.secPerReview, timing.samplesReview, t / 1000), samplesReview: timing.samplesReview + 1 } : timing,
            ...dayWith({ reviews: 1, correct: pass ? 1 : 0, rv: wasReview ? 1 : 0, rvPass: wasReview && pass ? 1 : 0, ms: t }),
          });
        },
        logActivity: (k, n = 1) => set(dayWith({ [k]: n })),
        setNote: (key, text) => set({ notes: { ...get().notes, [key]: text } }),
        addReading: (r) => set({ readings: [{ ...r, at: Date.now() }, ...get().readings].slice(0, 200) }),
        importState: (json) => {
          const data = JSON.parse(json);
          const s = data.state ?? data;
          if (typeof s !== 'object' || !s.cards) throw new Error('Not a backup file');
          set({ ...defaults, ...s, settings: { ...defaults.settings, ...s.settings }, timing: { ...defaults.timing, ...s.timing } });
        },
        reset: () => set({ ...defaults }),
      };
    },
    {
      name: 'nihongo-path',
      storage: createJSONStorage(() => idbStorage),
      version: 2,
      migrate: (persisted) => persisted as StoreState,
      partialize: (s) => ({
        settings: s.settings, timing: s.timing, units: s.units, exams: s.exams, cards: s.cards, days: s.days, notes: s.notes, readings: s.readings,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<StoreState>;
        return { ...current, ...p, settings: { ...current.settings, ...p.settings }, timing: { ...current.timing, ...p.timing } };
      },
    },
  ),
);

export function exportState() {
  const s = useStore.getState();
  return JSON.stringify({
    app: 'nihongo-path',
    exportedAt: new Date().toISOString(),
    state: { settings: s.settings, timing: s.timing, units: s.units, exams: s.exams, cards: s.cards, days: s.days, notes: s.notes, readings: s.readings },
  });
}

export function streak(days: Record<string, DayLog>) {
  let n = 0;
  const d = new Date();
  const active = (k: string) => (days[k]?.xp ?? 0) > 0;
  if (!active(todayKey(d))) d.setDate(d.getDate() - 1); // today not done yet doesn't break the streak
  while (active(todayKey(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export function useHydrated() {
  const [h, setH] = useState(useStore.persist.hasHydrated());
  useEffect(() => {
    const unsub = useStore.persist.onFinishHydration(() => setH(true));
    setH(useStore.persist.hasHydrated());
    return unsub;
  }, []);
  return h;
}
