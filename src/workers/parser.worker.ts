// Runs the Japanese morphological analyser (Lindera with the IPADIC dictionary, WebAssembly)
// and the full JMdict off the main thread. Loaded on first use; both files are cached for offline use.
import init, { TokenizerBuilder, type Tokenizer } from 'lindera-wasm-ipadic-web';
import { toHiragana, isRomaji } from 'wanakana';
import { analyze, buildDict, entryAt, lookup, type Dict, type JmRow, type RawTok } from '../lib/morph';

let tokenizer: Tokenizer | null = null;
let dict: Dict | null = null;
let loading: Promise<void> | null = null;

function load() {
  loading ??= (async () => {
    const [, rows] = await Promise.all([
      init().then(() => {
        const b = new TokenizerBuilder();
        b.setDictionary('embedded://ipadic');
        b.setMode('normal');
        tokenizer = b.build();
      }),
      fetch(`${import.meta.env.BASE_URL}data/jmdict.json`).then((r) => { if (!r.ok) throw new Error(`dictionary: ${r.status}`); return r.json() as Promise<JmRow[]>; }),
    ]);
    dict = buildDict(rows);
  })();
  return loading;
}

function tokens(text: string): RawTok[] {
  return tokenizer!.tokenize(text).map((t: { surface: string; details: string[] }) => ({ s: t.surface, d: t.details }));
}

/** Full-dictionary search: Japanese (exact, then prefix), romaji, or English words in the glosses. */
function search(q: string, limit = 30) {
  const d = dict!;
  const query = q.trim();
  if (!query) return [];
  const jp = /[ぁ-ゖァ-ヺ一-龯㐀-䶿々]/.test(query) ? query : isRomaji(query) && /^[a-z' -]+$/i.test(query) && !/\s/.test(query) ? toHiragana(query) : null;
  const seen = new Set<number>();
  const hits: number[] = [];
  const push = (ids?: number[]) => { for (const i of ids ?? []) if (!seen.has(i)) { seen.add(i); hits.push(i); } };
  if (jp) {
    push(d.byForm.get(jp)); push(d.byKana.get(jp));
    if (hits.length < limit) {
      const pre: number[] = [];
      for (const [k, ids] of d.byForm) if (k.length > jp.length && k.startsWith(jp)) pre.push(...ids);
      for (const [k, ids] of d.byKana) if (k.length > jp.length && k.startsWith(jp)) pre.push(...ids);
      push(pre.sort((a, b) => score(a) - score(b)).slice(0, limit * 2));
    }
  }
  // English (also tried for romaji that is really an English word, like "house")
  if (!/[ぁ-ゖァ-ヺ一-龯]/.test(query) && hits.length < limit) {
    const re = new RegExp(`(^|[;(\\s])(to )?${query.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([;)\\s,]|$)`);
    const en: number[] = [];
    d.rows.forEach((r, i) => { if (re.test(r[4][0][1].toLowerCase()) || (r[4][1] && re.test(r[4][1][1].toLowerCase()))) en.push(i); });
    push(en.sort((a, b) => score(a) - score(b)).slice(0, limit));
  }
  return hits.slice(0, limit).map((i) => entryAt(d, i));
}
const score = (i: number) => { const r = dict!.rows[i]; return Math.min(...r[3].split('|').map(Number)) - (r[5] ? 40 + r[5] * 20 : 0); };

self.onmessage = async (e: MessageEvent<{ id: number; type: 'parse' | 'search' | 'lookup' | 'warm'; text?: string; texts?: string[]; base?: string; reading?: string }>) => {
  const { id, type } = e.data;
  try {
    await load();
    if (type === 'parse') {
      const texts = e.data.texts ?? [e.data.text ?? ''];
      (self as unknown as Worker).postMessage({ id, result: texts.map((t) => analyze(tokens(t), dict!)) });
    } else if (type === 'search') {
      (self as unknown as Worker).postMessage({ id, result: search(e.data.text ?? '') });
    } else if (type === 'lookup') {
      (self as unknown as Worker).postMessage({ id, result: lookup(dict!, e.data.base ?? '', { reading: e.data.reading }) });
    } else (self as unknown as Worker).postMessage({ id, result: true });
  } catch (err) {
    (self as unknown as Worker).postMessage({ id, error: String((err as Error)?.message ?? err) });
  }
};
