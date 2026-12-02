// Client for the server's AI endpoints.
import { useEffect, useState } from 'react';
import { useStore, type ChatMessage } from './store';

export interface Word { word: string; reading: string; meaning: string }
export interface ChatResponse {
  correction: { ok: boolean; corrected: string; explanation: string } | null;
  reply: string;
  translation: string;
  vocab: Word[];
  suggestions: string[];
}
export interface ReadingResponse {
  title: string;
  passage: string;
  translation: string;
  vocab: Word[];
  questions: { question: string; options: string[]; answer: number; explanation: string }[];
}
export interface ExplainResponse { explanation: string; mnemonic: string; examples: { jp: string; en: string }[] }
export interface CheckResponse { ok: boolean; score: number; corrected: string; feedback: string; usedTarget: boolean }

async function post<T>(path: string, body: object): Promise<T> {
  const model = useStore.getState().settings.aiModel;
  let res: Response;
  try {
    res = await fetch(`/api/${path}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ model, ...body }) });
  } catch {
    throw new Error('Could not reach the app server. Start it with "npm run dev" (or "npm start").');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data as T;
}

export const ai = {
  chat: (b: { messages: ChatMessage[]; scenario: string; customScenario?: string; level: number; politeness: string }) =>
    post<ChatResponse>('chat', { ...b, messages: b.messages.map((m) => ({ role: m.role, text: m.text })) }),
  reading: (b: { level: number; topic?: string; kind?: string }) => post<ReadingResponse>('reading', b),
  explain: (b: { kind: string; item: string; level: number; question?: string }) => post<ExplainResponse>('explain', b),
  check: (b: { sentence: string; target?: string; intended?: string; level: number }) => post<CheckResponse>('check-sentence', b),
};

let health: Promise<{ ai: boolean; error?: string }> | null = null;
export function useAiStatus() {
  const [s, setS] = useState<{ ai: boolean; error?: string } | null>(null);
  useEffect(() => {
    health ??= fetch('/api/health').then((r) => r.json()).catch(() => ({ ai: false, error: 'The app server is not running, so AI features are unavailable. Run "npm run dev".' }));
    health.then(setS);
  }, []);
  return s;
}
