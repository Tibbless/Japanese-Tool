// App state (progress, SRS cards, settings, study stats), persisted to IndexedDB.
import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware';
import { get as idbGet, set as idbSet, del as idbDel } from 'idb-keyval';
import { loadedContent } from './data';
import type { MockResult } from './mock';
import type { JmEntry } from './morph';
import { newCard, review as srsReview, balance, loadByDay, retrievability, parseCardId, cardId, State, Rating, setPersonalWeights, type CardRec, type Grade } from './srs';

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
  ms: number; // active study time (reviews and new items)
  st?: Partial<Record<Strand, number>>; // active time per strand, ms (reviews count as 'study' via ms)
}

/**
 * Paul Nation's four strands: a well-rounded course spends time on all four.
 * study = language-focused learning (reviews, lessons, drills); input = reading & listening for meaning;
 * output = speaking & writing to communicate; fluency = doing easy things fast.
 */
export type Strand = 'study' | 'input' | 'output' | 'fluency';
export type Balance = 'exam' | 'balanced' | 'immersion';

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
  fsrsWeights?: number[]; // personal FSRS parameters (null = defaults)
  fsrsInfo?: { at: number; reviews: number };
  smartFurigana: boolean; // hide furigana on words whose reading you know
  easyDays: number[]; // workload weight per weekday (0 = Sunday): 1 normal, 0.5 reduced, 0.1 minimum
  vacation?: number; // start time while vacation mode is on
  balance: Balance; // how the daily time is split between the four strands
}

/** Running averages of how long things take, used to plan sessions that fit the time budget. */
export interface Timing { secPerReview: number; secPerNew: number; samplesReview: number; samplesNew: number }

interface StoreState {
  settings: Settings;
  timing: Timing;
  units: Record<string, UnitProgress>;
  exams: Record<string, { score: number; passed: boolean; at: number }>;
  cards: Record<string, CardRec>;
  revlog: Record<string, number[]>; // card id → [day, rating, …] for the FSRS optimizer
  streakFreeze: { have: number; frozen: string[]; lastEarned?: string };
  days: Record<string, DayLog>;
  notes: Record<string, string>;
  lessons: Record<string, number>; // lesson id → when it was completed
  practice: { best: Record<string, number>; misses: Record<string, number>; answered: number };
  readings: { id: string; level: number; title: string; at: number; score?: number }[];
  mocks: MockResult[];
  mined: Record<string, MinedWord>; // JMdict id → word added from reading
  feed: { seen: string[]; understood: number; total: number; listened: number }; // input feed: Tatoeba ids recently shown
  compositions: { prompt: string; text: string; at: number }[];
  speed: { at: number; cpm: number; chars: number; level: number }[]; // timed reading results

  updateSettings: (s: Partial<Settings>) => void;
  markSection: (unitId: string, section: string) => void;
  recordCheckpoint: (unitId: string, score: number, passed: boolean) => void;
  recordExam: (examId: string, score: number, passed: boolean) => void;
  addCards: (ids: string[]) => number;
  learnCards: (ids: string[], grade: Grade, ms: number) => void;
  seedCards: (ids: string[], grade: Grade) => void;
  gradeCard: (id: string, grade: Grade, ms?: number) => void;
  dropCard: (id: string) => void;
  /** Adds active time to a strand for today. */
  addStrandTime: (strand: Strand, ms: number) => void;
  /** Moves review cards, history and notes of list items that a data update merged into another item. */
  applyMoved: (moved: Record<string, string>) => number;
  logActivity: (k: keyof DayLog, n?: number) => void;
  setNote: (key: string, text: string) => void;
  markLesson: (id: string) => void;
  practiceAnswer: (item: string | undefined, ok: boolean) => void;
  practiceBest: (mode: string, score: number) => boolean;
  addReading: (r: { id: string; level: number; title: string; score?: number }) => void;
  addMock: (r: MockResult) => void;
  /** Adds any dictionary word to reviews, with the sentence it was met in (sentence mining). */
  mineWord: (e: JmEntry, sentence?: string, surface?: string) => void;
  feedDone: (tid: string, understood: boolean, listened: boolean) => void;
  saveComposition: (prompt: string, text: string) => void;
  addSpeed: (r: { cpm: number; chars: number; level: number }) => void;
  importState: (json: string) => void;
  /** Covers missed days with streak freezes (or vacation); returns the days covered. */
  applyFreezes: () => string[];
  startVacation: () => void;
  /** Ends vacation mode and spreads the overdue backlog over the next days. Returns the number of days used. */
  endVacation: () => number;
  reset: () => void;
}

export interface MinedWord { id: string; w: string; r: string; m: string; pos: string; readings: string[]; forms: string[]; sentence?: string; surface?: string; jlpt?: number; at: number }

export const todayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const emptyDay = (): DayLog => ({ reviews: 0, correct: 0, learned: 0, xp: 0, speak: 0, write: 0, type: 0, rv: 0, rvPass: 0, ms: 0 });

const defaults = {
  settings: {
    name: '', dailyMinutes: 20, maxNewPerDay: 15, retention: 0.9, handwriting: true,
    voiceURI: '', speechRate: 0.9, showFurigana: true, autoSpeak: true, reviewTyping: true,
    easyDays: [1, 1, 1, 1, 1, 1, 1], smartFurigana: true, balance: 'balanced',
  } as Settings,
  timing: { secPerReview: 9, secPerNew: 35, samplesReview: 0, samplesNew: 0 } as Timing,
  units: {}, exams: {}, cards: {}, revlog: {}, streakFreeze: { have: 0, frozen: [] as string[] }, days: {}, notes: {}, lessons: {}, readings: [], mocks: [] as MockResult[], mined: {} as Record<string, MinedWord>, feed: { seen: [] as string[], understood: 0, total: 0, listened: 0 }, compositions: [] as { prompt: string; text: string; at: number }[], speed: [] as { at: number; cpm: number; chars: number; level: number }[],
  practice: { best: {}, misses: {}, answered: 0 },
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

const dayNo = (t = Date.now()) => Math.floor(t / 86400000);
const logged = (revlog: Record<string, number[]>, ids: string[], grade: number) => {
  const out = { ...revlog };
  for (const id of ids) out[id] = [...(out[id] ?? []), dayNo(), grade];
  return out;
};

/** Workload weight for the day `offset` days from today (easy days). */
export const dayWeight = (settings: Settings, offset = 0) => {
  const d = new Date(); d.setDate(d.getDate() + offset);
  return settings.easyDays?.[d.getDay()] ?? 1;
};
const addDays = (key: string, n: number) => { const [y, m, d] = key.split('-').map(Number); return todayKey(new Date(y, m - 1, d + n)); };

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
    const c = loadedContent();
    const v = c?.vocab.get(key);
    // conjugation practice for verbs & い-adjectives, once the word itself is known
    if (v?.c && /^(v1|v5|vk|vs-i|vs-s|vs-c|adj-i|adj-ix)/.test(v.c)) want(cardId('vocab', key, 'conj'), 14);
    // the word in a real sentence, once it's well known
    if (c && contextExample(c.dict.get(key)?.x, v?.w)) want(cardId('vocab', key, 'context'), 30);
  }
  if (handwriting && kind === 'kanji' && mode === 'meaning') want(cardId('kanji', key, 'write'), 10);
  if (handwriting && kind === 'kana' && mode === 'read' && [...key].length === 1) want(cardId('kana', key, 'write'), 7);
  return out;
}

/** An example sentence that contains the word in its dictionary form (usable as a fill-in-the-blank). */
export function contextExample(x: [string, string, string, string, string, string][] | undefined, written?: string) {
  if (!x || !written) return undefined;
  const forms = written.split(/;\s*/);
  return x.find((e) => e[5] && forms.includes(e[5]));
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
        const firstToday = !(get().days[key]?.xp) && day.xp + xp > 0;
        day.xp += xp;
        const days = { ...get().days, [key]: day };
        // a streak freeze is earned for every 7 days of streak (holding at most 2)
        const sf = get().streakFreeze;
        if (firstToday && sf.lastEarned !== key && sf.have < 2) {
          const n = streak(days, sf.frozen);
          if (n > 0 && n % 7 === 0) return { days, streakFreeze: { ...sf, have: sf.have + 1, lastEarned: key } };
        }
        return { days };
      };
      const weightOf = () => { const st = get().settings; return (o: number) => dayWeight(st, o); };
      return {
        ...defaults,
        updateSettings: (s) => { const settings = { ...get().settings, ...s }; setPersonalWeights(settings.fsrsWeights); set({ settings }); },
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
            revlog: logged(get().revlog, ids, grade),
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
          const load = loadByDay(cards, now), w = weightOf();
          for (const id of ids) if (!cards[id]) { cards[id] = balance(srsReview(newCard(id, now), grade, settings.retention, now), load, w, now); n++; }
          if (n) set({ cards });
        },
        gradeCard: (id, grade, ms) => {
          const { cards: all, settings, timing } = get();
          const rec = all[id];
          if (!rec) return;
          const now = Date.now();
          const next = balance(srsReview(rec, grade, settings.retention, now), loadByDay(all, now), weightOf(), now);
          const cards = { ...all, [id]: next };
          for (const f of followUps(next, cards, settings.handwriting)) {
            // start follow-ups tomorrow so they don't pile onto today's session
            cards[f] = { ...newCard(f, now), due: now + DAY };
          }
          const wasReview = rec.state === State.Review;
          const pass = grade !== Rating.Again;
          const t = ms !== undefined ? Math.min(ms, MAX_ANSWER_MS) : 0;
          set({
            cards,
            revlog: logged(get().revlog, [id], grade),
            timing: ms !== undefined ? { ...timing, secPerReview: ema(timing.secPerReview, timing.samplesReview, t / 1000), samplesReview: timing.samplesReview + 1 } : timing,
            ...dayWith({ reviews: 1, correct: pass ? 1 : 0, rv: wasReview ? 1 : 0, rvPass: wasReview && pass ? 1 : 0, ms: t }),
          });
        },
        /** Removes a card that no longer applies (e.g. a reading card for a word now written in kana). */
        dropCard: (id) => { const cards = { ...get().cards }; delete cards[id]; set({ cards }); },
        logActivity: (k, n = 1) => set(dayWith({ [k]: n })),
        applyMoved: (moved) => {
          const { cards, revlog, notes } = get();
          const re = /^vocab:(.+):([a-z]+)$/;
          const target = (id: string) => { const m = id.match(re); return m && moved[m[1]] ? `vocab:${moved[m[1]]}:${m[2]}` : null; };
          let n = 0;
          const nc = { ...cards }, nr = { ...revlog }, nn = { ...notes };
          for (const id of Object.keys(cards)) {
            const to = target(id);
            if (!to) continue;
            n++;
            if (!nc[to]) nc[to] = { ...cards[id], id: to };
            delete nc[id];
            if (revlog[id]) { nr[to] = [...(nr[to] ?? []), ...revlog[id]]; delete nr[id]; }
          }
          for (const k of Object.keys(notes)) { const m = k.match(/^vocab:(.+)$/); if (m && moved[m[1]]) { const to = `vocab:${moved[m[1]]}`; nn[to] = nn[to] ? `${nn[to]}\n${notes[k]}` : notes[k]; delete nn[k]; n++; } }
          if (n) set({ cards: nc, revlog: nr, notes: nn });
          return n;
        },
        addStrandTime: (strand, ms) => {
          const key = todayKey();
          const day = { ...emptyDay(), ...get().days[key] };
          day.st = { ...day.st, [strand]: (day.st?.[strand] ?? 0) + ms };
          set({ days: { ...get().days, [key]: day } });
        },
        setNote: (key, text) => set({ notes: { ...get().notes, [key]: text } }),
        practiceAnswer: (item, ok) => {
          const p = get().practice;
          const misses = { ...p.misses };
          // a miss marks the item as weak; two later hits clear it
          if (item) { misses[item] = ok ? Math.max(0, (misses[item] ?? 0) - 0.5) : (misses[item] ?? 0) + 1; if (!misses[item]) delete misses[item]; }
          set({ practice: { ...p, misses, answered: p.answered + 1 }, ...dayWith({ correct: ok ? 1 : 0 }, ok ? 2 : 1) });
        },
        practiceBest: (mode, score) => {
          const p = get().practice;
          if ((p.best[mode] ?? 0) >= score) return false;
          set({ practice: { ...p, best: { ...p.best, [mode]: score } } });
          return true;
        },
        markLesson: (id) => { if (!get().lessons[id]) set({ lessons: { ...get().lessons, [id]: Date.now() }, ...dayWith({}, 20) }); },
        mineWord: (e, sentence, surface) => {
          const w = e.forms[0] ?? e.readings[0];
          const m = e.senses.slice(0, 3).map((x) => x.gloss.split('; ').slice(0, 3).join(', ')).join('; ');
          const word: MinedWord = { id: e.id, w, r: e.readings[0], m, pos: e.senses[0]?.pos ?? '', readings: e.readings, forms: e.forms, sentence, surface, jlpt: e.jlpt || undefined, at: Date.now() };
          set({ mined: { ...get().mined, [e.id]: word } });
          get().addCards(/[一-龯㐀-䶿々]/.test(w) ? [`word:${e.id}:meaning`, `word:${e.id}:reading`] : [`word:${e.id}:meaning`]);
        },
        feedDone: (tid, understood, listened) => {
          const f = get().feed;
          set({ feed: { seen: [...f.seen.filter((x) => x !== tid), tid].slice(-3000), understood: f.understood + (understood ? 1 : 0), total: f.total + 1, listened: f.listened + (listened ? 1 : 0) }, ...dayWith({}, understood ? 2 : 1) });
        },
        saveComposition: (prompt, text) => set({ compositions: [{ prompt, text, at: Date.now() }, ...get().compositions].slice(0, 100), ...dayWith({ write: 1 }, Math.min(30, Math.round(text.length / 20))) }),
        addSpeed: (r) => set({ speed: [{ ...r, at: Date.now() }, ...get().speed].slice(0, 200), ...dayWith({}, 5) }),
        addMock: (r) => set({ mocks: [r, ...get().mocks].slice(0, 100), ...dayWith({}, r.passed ? 100 : 30) }),
        addReading: (r) => set({ readings: [{ ...r, at: Date.now() }, ...get().readings].slice(0, 200) }),
        importState: (json) => {
          const data = JSON.parse(json);
          const s = data.state ?? data;
          if (typeof s !== 'object' || !s.cards) throw new Error('Not a backup file');
          const settings = { ...defaults.settings, ...s.settings };
          setPersonalWeights(settings.fsrsWeights);
          set({ ...defaults, ...s, settings, timing: { ...defaults.timing, ...s.timing }, streakFreeze: { ...defaults.streakFreeze, ...s.streakFreeze } });
        },
        applyFreezes: () => {
          const { days, streakFreeze: sf, settings } = get();
          const today = todayKey();
          const missing: string[] = [];
          let k = addDays(today, -1);
          for (let i = 0; i < 60; i++, k = addDays(k, -1)) {
            if ((days[k]?.xp ?? 0) > 0 || sf.frozen.includes(k)) break;
            missing.push(k);
            if (i === 59) return []; // no recent activity: nothing to protect
          }
          if (!missing.length || !Object.keys(days).some((d) => d < missing[missing.length - 1] && (days[d]?.xp ?? 0) > 0)) return [];
          if (settings.vacation) { set({ streakFreeze: { ...sf, frozen: [...sf.frozen, ...missing].slice(-400) } }); return missing; }
          if (missing.length > sf.have) return [];
          set({ streakFreeze: { ...sf, have: sf.have - missing.length, frozen: [...sf.frozen, ...missing].slice(-400) } });
          return missing;
        },
        startVacation: () => { get().applyFreezes(); set({ settings: { ...get().settings, vacation: Date.now() } }); },
        endVacation: () => {
          get().applyFreezes();
          const { cards: all, settings, timing, streakFreeze: sf } = get();
          const now = Date.now();
          const today = todayKey();
          const frozen = (get().days[today]?.xp ?? 0) > 0 || sf.frozen.includes(today) ? sf.frozen : [...sf.frozen, today];
          // overdue reviews: least-remembered first, spread so each day stays within ~60% of the time budget
          const overdue = Object.values(all).filter((c) => c.state === State.Review && c.due <= now)
            .sort((a, b) => retrievability(a, now) - retrievability(b, now));
          const perDay = Math.max(10, Math.floor((settings.dailyMinutes * 60 * 0.6) / timing.secPerReview));
          const cards = { ...all };
          overdue.forEach((c, i) => { const d = Math.floor(i / perDay); if (d > 0) cards[c.id] = { ...c, due: now + d * DAY - 3600000 }; });
          set({ cards, settings: { ...settings, vacation: undefined }, streakFreeze: { ...sf, frozen } });
          return Math.ceil(overdue.length / perDay);
        },
        reset: () => { setPersonalWeights(null); set({ ...defaults }); },
      };
    },
    {
      name: 'nihongo-path',
      storage: createJSONStorage(() => idbStorage),
      version: 4,
      migrate: (persisted, version) => {
        const p = persisted as StoreState;
        // v3: grammar ids changed from g5-1 to g5:pattern; drop cards that point at the old ids
        if (version < 3 && p?.cards) p.cards = Object.fromEntries(Object.entries(p.cards).filter(([id]) => !/^grammar:g\d-\d+:/.test(id)));
        // v4: kana words are now matched to the right dictionary entry, which merged a few duplicate list items
        if (version < 4 && p?.cards) {
          const MOVED: Record<string, string> = { 'かける|かける': '掛ける|かける', '付ける|つける': 'つける|つける', '為る|なる': 'なる|なる' };
          const move = <T,>(rec: Record<string, T> | undefined, fix?: (id: string, v: T) => T) => {
            if (!rec) return rec;
            const out: Record<string, T> = {};
            for (const [id, v] of Object.entries(rec)) {
              const m = id.match(/^vocab:(.+):([a-z]+)$/);
              const to = m && MOVED[m[1]] ? `vocab:${MOVED[m[1]]}:${m[2]}` : id;
              if (!(to in out) || to === id) out[to] = fix ? fix(to, v) : v;
            }
            return out;
          };
          p.cards = move(p.cards, (id, c) => ({ ...(c as CardRec), id })) as Record<string, CardRec>;
          p.revlog = move(p.revlog) ?? {};
        }
        return p;
      },
      partialize: (s) => ({
        settings: s.settings, timing: s.timing, units: s.units, exams: s.exams, cards: s.cards, revlog: s.revlog, streakFreeze: s.streakFreeze, days: s.days, notes: s.notes, lessons: s.lessons, practice: s.practice, readings: s.readings, mocks: s.mocks, mined: s.mined, feed: s.feed, compositions: s.compositions, speed: s.speed,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<StoreState>;
        setPersonalWeights(p.settings?.fsrsWeights);
        return { ...current, ...p, settings: { ...current.settings, ...p.settings }, timing: { ...current.timing, ...p.timing }, practice: { ...current.practice, ...p.practice }, streakFreeze: { ...current.streakFreeze, ...p.streakFreeze }, feed: { ...current.feed, ...p.feed } };
      },
    },
  ),
);

export function exportState() {
  const s = useStore.getState();
  return JSON.stringify({
    app: 'nihongo-path',
    exportedAt: new Date().toISOString(),
    state: { settings: s.settings, timing: s.timing, units: s.units, exams: s.exams, cards: s.cards, revlog: s.revlog, streakFreeze: s.streakFreeze, days: s.days, notes: s.notes, lessons: s.lessons, practice: s.practice, readings: s.readings, mocks: s.mocks, mined: s.mined, feed: s.feed, compositions: s.compositions, speed: s.speed },
  });
}

/** Days in a row with study. Days covered by a streak freeze or vacation keep the streak alive without adding to it. */
export function streak(days: Record<string, DayLog>, frozen: string[] = []) {
  let n = 0;
  const d = new Date();
  const active = (k: string) => (days[k]?.xp ?? 0) > 0;
  const kept = new Set(frozen);
  if (!active(todayKey(d))) d.setDate(d.getDate() - 1); // today not done yet doesn't break the streak
  for (;;) {
    const k = todayKey(d);
    if (active(k)) n++;
    else if (!kept.has(k)) break;
    d.setDate(d.getDate() - 1);
  }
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
