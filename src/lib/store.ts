import { useEffect, useState } from 'react';
// App state (progress, SRS cards, settings), persisted to IndexedDB.
import { create } from 'zustand';
import { persist, createJSONStorage, type StateStorage } from 'zustand/middleware';
import { get as idbGet, set as idbSet, del as idbDel } from 'idb-keyval';
import { newCard, review as srsReview, type CardRec, type Grade, Rating } from './srs';

export interface UnitProgress {
  sections: string[]; // lesson sections studied ('kana' | 'kanji' | 'vocab' | 'grammar')
  passed: boolean; // checkpoint passed
  best: number; // best checkpoint score 0..100
  at?: number;
}

export interface DayLog { reviews: number; correct: number; learned: number; xp: number; chat: number; speak: number; write: number; type: number }

export interface Settings {
  name: string;
  dailyReviewGoal: number;
  voiceURI: string;
  speechRate: number;
  showFurigana: boolean;
  showRomaji: boolean;
  autoSpeak: boolean;
  aiModel: string;
  reviewTyping: boolean; // type reading answers during reviews
}

export interface ChatMessage {
  role: 'user' | 'assistant';
  text: string; // user text, or assistant japanese with {漢字|かな} furigana
  translation?: string;
  correction?: { corrected: string; explanation: string; ok: boolean } | null;
  vocab?: { word: string; reading: string; meaning: string }[];
  suggestions?: string[];
}

export interface Conversation { id: string; scenario: string; title: string; messages: ChatMessage[]; updated: number }

interface State {
  settings: Settings;
  units: Record<string, UnitProgress>;
  exams: Record<string, { score: number; passed: boolean; at: number }>;
  cards: Record<string, CardRec>;
  days: Record<string, DayLog>;
  notes: Record<string, string>; // mnemonics / personal notes per item key
  conversations: Conversation[];
  readings: { id: string; level: number; title: string; at: number; score?: number }[];

  updateSettings: (s: Partial<Settings>) => void;
  markSection: (unitId: string, section: string) => void;
  recordCheckpoint: (unitId: string, score: number, passed: boolean) => void;
  recordExam: (examId: string, score: number, passed: boolean) => void;
  addCards: (ids: string[]) => number;
  gradeCard: (id: string, grade: Grade) => void;
  logActivity: (k: keyof DayLog, n?: number) => void;
  setNote: (key: string, text: string) => void;
  saveConversation: (c: Conversation) => void;
  deleteConversation: (id: string) => void;
  addReading: (r: { id: string; level: number; title: string; score?: number }) => void;
  importState: (json: string) => void;
  reset: () => void;
}

export const todayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const emptyDay = (): DayLog => ({ reviews: 0, correct: 0, learned: 0, xp: 0, chat: 0, speak: 0, write: 0, type: 0 });

const defaults = {
  settings: {
    name: '',
    dailyReviewGoal: 100,
    voiceURI: '',
    speechRate: 0.9,
    showFurigana: true,
    showRomaji: false,
    autoSpeak: true,
    aiModel: 'claude-opus-5-5',
    reviewTyping: true,
  } as Settings,
  units: {},
  exams: {},
  cards: {},
  days: {},
  notes: {},
  conversations: [],
  readings: [],
};

const idbStorage: StateStorage = {
  getItem: async (name) => (await idbGet<string>(name)) ?? null,
  setItem: async (name, value) => idbSet(name, value),
  removeItem: async (name) => idbDel(name),
};

const XP: Partial<Record<keyof DayLog, number>> = { reviews: 1, correct: 1, learned: 3, chat: 5, speak: 3, write: 3, type: 1 };

export const useStore = create<State>()(
  persist(
    (set, get) => {
      const bump = (k: keyof DayLog, n = 1) => {
        const key = todayKey();
        const day = { ...emptyDay(), ...get().days[key] };
        day[k] += n;
        if (k !== 'xp') day.xp += (XP[k] ?? 0) * n;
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
          set({
            units: { ...get().units, [unitId]: { ...u, passed: u.passed || passed, best: Math.max(u.best, score), at: Date.now() } },
            ...bump('xp', passed ? 50 : 10),
          });
        },
        recordExam: (examId, score, passed) => {
          const prev = get().exams[examId];
          set({
            exams: { ...get().exams, [examId]: { score: Math.max(prev?.score ?? 0, score), passed: (prev?.passed ?? false) || passed, at: Date.now() } },
            units: passed ? { ...get().units, [examId]: { sections: [], passed: true, best: score, at: Date.now() } } : get().units,
            ...bump('xp', passed ? 300 : 20),
          });
        },
        addCards: (ids) => {
          const cards = { ...get().cards };
          let added = 0;
          const now = Date.now();
          for (const id of ids) if (!cards[id]) { cards[id] = newCard(id, now); added++; }
          if (added) set({ cards, ...bump('learned', added) });
          return added;
        },
        gradeCard: (id, grade) => {
          const rec = get().cards[id];
          if (!rec) return;
          const next = srsReview(rec, grade);
          const day = bump('reviews');
          if (grade !== Rating.Again) {
            const d = day.days[todayKey()];
            d.correct += 1;
            d.xp += 1;
          }
          set({ cards: { ...get().cards, [id]: next }, ...day });
        },
        logActivity: (k, n = 1) => set(bump(k, n)),
        setNote: (key, text) => set({ notes: { ...get().notes, [key]: text } }),
        saveConversation: (c) => set({ conversations: [c, ...get().conversations.filter((x) => x.id !== c.id)].slice(0, 50) }),
        deleteConversation: (id) => set({ conversations: get().conversations.filter((x) => x.id !== id) }),
        addReading: (r) => set({ readings: [{ ...r, at: Date.now() }, ...get().readings].slice(0, 200) }),
        importState: (json) => {
          const data = JSON.parse(json);
          const s = data.state ?? data;
          if (typeof s !== 'object' || !s.cards) throw new Error('Not a backup file');
          set({ ...defaults, ...s, settings: { ...defaults.settings, ...s.settings } });
        },
        reset: () => set({ ...defaults }),
      };
    },
    {
      name: 'nihongo-path',
      storage: createJSONStorage(() => idbStorage),
      version: 1,
      partialize: (s) => ({
        settings: s.settings, units: s.units, exams: s.exams, cards: s.cards, days: s.days,
        notes: s.notes, conversations: s.conversations, readings: s.readings,
      }),
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Partial<State>;
        return { ...current, ...p, settings: { ...current.settings, ...p.settings } };
      },
    },
  ),
);

export function exportState() {
  const s = useStore.getState();
  return JSON.stringify({
    app: 'nihongo-path',
    exportedAt: new Date().toISOString(),
    state: { settings: s.settings, units: s.units, exams: s.exams, cards: s.cards, days: s.days, notes: s.notes, conversations: s.conversations, readings: s.readings },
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
