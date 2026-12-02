// Main-thread client for the parser worker (morphological analysis + full JMdict).
import type { JmEntry, MWord } from './morph';

let worker: Worker | null = null;
let seq = 0;
const pending = new Map<number, { resolve: (v: unknown) => void; reject: (e: Error) => void }>();
const cache = new Map<string, MWord[]>();
let state: 'idle' | 'loading' | 'ready' | 'failed' = 'idle';
const listeners = new Set<() => void>();

function get(): Worker {
  if (!worker) {
    state = 'loading';
    worker = new Worker(new URL('../workers/parser.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<{ id: number; result?: unknown; error?: string }>) => {
      const p = pending.get(e.data.id);
      if (!p) return;
      pending.delete(e.data.id);
      if (e.data.error) { state = 'failed'; listeners.forEach((f) => f()); p.reject(new Error(e.data.error)); }
      else { if (state !== 'ready') { state = 'ready'; listeners.forEach((f) => f()); } p.resolve(e.data.result); }
    };
    worker.onerror = (e) => { state = 'failed'; listeners.forEach((f) => f()); for (const p of pending.values()) p.reject(new Error(e.message || 'parser failed')); pending.clear(); };
  }
  return worker;
}
function call<T>(msg: Record<string, unknown>): Promise<T> {
  const id = ++seq;
  return new Promise<T>((resolve, reject) => {
    pending.set(id, { resolve: resolve as (v: unknown) => void, reject });
    get().postMessage({ id, ...msg });
  });
}

export const parserState = () => state;
export function onParserState(f: () => void) { listeners.add(f); return () => { listeners.delete(f); }; }
export const warmParser = () => call<boolean>({ type: 'warm' });

/** Analyses each text (plain, without furigana markup) into words. Results are cached. */
export async function parseTexts(texts: string[]): Promise<MWord[][]> {
  const todo = [...new Set(texts.filter((t) => !cache.has(t)))];
  if (todo.length) {
    const res = await call<MWord[][]>({ type: 'parse', texts: todo });
    todo.forEach((t, i) => cache.set(t, res[i]));
    while (cache.size > 300) cache.delete(cache.keys().next().value!);
  }
  return texts.map((t) => cache.get(t)!);
}
export const parseText = async (t: string) => (await parseTexts([t]))[0];
export const searchDictionary = (q: string) => call<JmEntry[]>({ type: 'search', text: q });
export const lookupWord = (base: string, reading?: string) => call<JmEntry[]>({ type: 'lookup', base, reading });
export function parsedSync(t: string) { return cache.get(t); }
