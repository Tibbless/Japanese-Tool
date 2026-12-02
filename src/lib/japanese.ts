import { toHiragana, toKatakana, isKana } from 'wanakana';

/** Parses "{漢字|かんじ}" furigana markup into segments. */
export function parseFurigana(text: string): { base: string; ruby?: string }[] {
  const out: { base: string; ruby?: string }[] = [];
  const re = /\{([^|{}]+)\|([^{}]+)\}/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push({ base: text.slice(last, m.index) });
    out.push({ base: m[1], ruby: m[2] });
    last = re.lastIndex;
  }
  if (last < text.length) out.push({ base: text.slice(last) });
  return out;
}
export const stripFurigana = (text: string) => text.replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1');

/** Normalises a kana answer so katakana/hiragana and punctuation don't matter. */
export function normKana(s: string) {
  return toHiragana(s.trim().replace(/[\s。、.,!?！？・〜～~\-()（）]/g, ''), { passRomaji: false });
}

export function normJa(s: string) {
  return s.trim().replace(/[\s。、.,!?！？「」『』・〜～~()（）]/g, '');
}

export function readingMatches(answer: string, readings: string[]) {
  const a = normKana(answer);
  if (!a) return false;
  return readings.some((r) => normKana(r.replace(/\..*$/, '').replace(/^-|-$/g, '')) === a || normKana(r.replace(/\./g, '').replace(/-/g, '')) === a);
}

/** Loose English meaning match for typed answers ("to eat" == "eat", ignores articles/punctuation). */
export function meaningMatches(answer: string, meanings: string[]) {
  const norm = (s: string) =>
    s.toLowerCase().replace(/\(.*?\)/g, '').replace(/^(to|a|an|the)\s+/, '').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
  const a = norm(answer);
  if (!a) return false;
  const all = meanings.flatMap((m) => m.split(/[,;/]/)).map(norm).filter(Boolean);
  return all.some((m) => m === a || (a.length >= 4 && (m.startsWith(a) || levenshtein(a, m) <= Math.floor(m.length / 6))));
}

export function levenshtein(a: string, b: string) {
  const dp = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

/** 0..1 similarity of two Japanese strings (used for pronunciation scoring). */
export function similarity(a: string, b: string) {
  const x = normJa(a), y = normJa(b);
  if (!x && !y) return 1;
  return 1 - levenshtein(x, y) / Math.max(x.length, y.length);
}

export const hasKanji = (s: string) => /[一-龯㐀-䶿]/.test(s);
export { toHiragana, toKatakana, isKana };

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export const sample = <T,>(arr: T[], n: number) => shuffle(arr).slice(0, n);

import { toKana } from 'wanakana';
/** Live romaji → kana conversion for text inputs (lowercase → hiragana, UPPERCASE → katakana). */
export const imeConvert = (v: string) => toKana(v, { IMEMode: true });

/** Individual normalized glosses of an English meaning string ("to eat; to live on" → ["eat", "live on"]). */
export function glosses(m: string | string[]) {
  return (Array.isArray(m) ? m : [m]).flatMap((x) => x.split(/[,;/]/))
    .map((g) => g.toLowerCase().replace(/\(.*?\)/g, '').replace(/^\s*(to|a|an|the)\s+/, '').replace(/[^a-z0-9 ]/g, '').trim())
    .filter(Boolean);
}
/** True when two meanings share a gloss, so one can't fairly be a wrong answer for the other. */
export function meaningsOverlap(a: string | string[], b: string | string[]) {
  const A = new Set(glosses(a));
  return glosses(b).some((g) => A.has(g));
}
