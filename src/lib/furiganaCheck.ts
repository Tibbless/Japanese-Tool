// Decides the furigana of a sentence from two imperfect sources: machine-made furigana that came with the
// sentence, and the morphological analyser. Where they agree, fine. Where they disagree, the dictionary
// decides; when it can't, the word gets no furigana rather than a reading that may be wrong.
import type { MWord, Dict, JmEntry } from './morph';
import { entryAt } from './morph';
import { rubyFor } from './reader';
import { toHiragana } from 'wanakana';

/** Known analyser misreadings (analyser → correct), which the given furigana usually has right. */
const ANALYSER_WRONG: [string, string][] = [['いちにん', 'ひとり'], ['ににん', 'ふたり'], ['なに', 'なん'], ['ま', 'あいだ'], ['にっぽん', 'にほん'], ['ごと', 'こと'], ['たいせい', 'おおぜい'], ['か', 'した'], ['びょう', 'やまい'], ['いっさくねん', 'おととし'], ['ろ', 'つゆ']];

const hira = (s: string) => toHiragana(s, { passRomaji: true });
const prefix = (a: string, b: string) => { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i; };

const byFirst = new WeakMap<Dict, Map<string, number[]>>();
/** Entries whose written form starts with the given kanji (for finding every verb that shares a stem). */
function startingWith(d: Dict, ch: string): number[] {
  let m = byFirst.get(d);
  if (!m) {
    m = new Map();
    for (const [form, ids] of d.byForm) { const k = form[0]; const l = m.get(k) ?? []; for (const i of ids) l.push(i); m.set(k, l); }
    byFirst.set(d, m);
  }
  return m.get(ch) ?? [];
}
/** Entries that are only a suffix, prefix or counter (家 か "-ist") don't count for a word standing alone. */
const affixOnly = (e: JmEntry) => e.senses.every((s) => /(^|,)(suf|pref|ctr|n-suf|n-pref)(,|$)/.test(s.pos));

/** Whether a reading fits the dictionary: the whole word, or (inflected) any word with the same kanji stem. */
function fits(d: Dict, w: MWord, reading: string): boolean {
  if (w.base === w.text) {
    return (d.byForm.get(w.text) ?? []).some((i) => { const e = entryAt(d, i); return !affixOnly(e) && e.readings.some((r) => hira(r) === reading); });
  }
  // inflected (降りそう): any dictionary word written with the same kanji and some okurigana (降る ふる, 降りる おりる)
  const stem = w.text.replace(/[ぁ-ゖ]+$/, '');
  if (!stem) return false;
  return startingWith(d, stem[0]).some((i) => {
    const e = entryAt(d, i);
    return e.forms.some((f) => f.startsWith(stem) && f.length > stem.length && /^[ぁ-ゖ]+$/.test(f.slice(stem.length)) && f.length <= stem.length + 4)
      && e.readings.some((r0) => { const r = hira(r0); return prefix(r, reading) >= Math.max(1, r.length - 2); });
  });
}

export interface FuriganaResult { marked: string; agreed: number; fixed: number; dropped: number }

/**
 * @param given furigana markup that came with the sentence ({漢字|かな})
 * @param words the analyser's words for the plain sentence
 */
export function reconcile(given: string, words: MWord[], d: Dict, log?: (kind: 'fixed' | 'dropped', word: string, given: string, analyser: string) => void): FuriganaResult {
  // the given furigana as segments with positions in the plain text
  const segs: { start: number; end: number; ruby: string }[] = [];
  let plain = '';
  for (const m of given.matchAll(/\{([^|{}]+)\|([^{}]+)\}|([^{}]+)/g)) {
    if (m[1]) { segs.push({ start: plain.length, end: plain.length + m[1].length, ruby: m[2] }); plain += m[1]; } else plain += m[3];
  }
  let marked = '', agreed = 0, fixed = 0, dropped = 0;
  for (const w of words) {
    const text = plain.slice(w.start, w.end);
    if (!/[一-龯㐀-䶿々]/.test(text)) { marked += text; continue; }
    // the given reading of this word, if its furigana segments sit inside it
    const inside = segs.filter((s) => s.start < w.end && s.end > w.start);
    const straddles = inside.some((s) => s.start < w.start || s.end > w.end);
    let given: string | undefined;
    if (inside.length && !straddles) {
      given = '';
      let pos = w.start;
      for (const s of inside) { given += plain.slice(pos, s.start) + s.ruby; pos = s.end; }
      given = hira(given + plain.slice(pos, w.end));
    }
    const mine = w.reading ? hira(w.reading) : undefined;
    let reading: string | undefined;
    if (given && mine && given === mine) { reading = mine; agreed++; }
    else if (given && mine && ANALYSER_WRONG.some(([a, b]) => mine.includes(a) && given!.includes(b) && mine.replace(a, b) === given)) { reading = given; agreed++; }
    else if (given && mine) {
      const g = fits(d, w, given), a = fits(d, w, mine);
      if (a && !g) { reading = mine; fixed++; log?.('fixed', text, given, mine); } else if (g && !a) { reading = given; agreed++; } else { reading = undefined; dropped++; log?.('dropped', text, given, mine); }
    } else reading = given ?? mine; // only one source: numbers, unmarked words
    if (!reading) { marked += text; continue; }
    for (const seg of rubyFor(text, reading)) marked += seg.ruby ? `{${seg.base}|${seg.ruby}}` : seg.base;
  }
  // anything the words didn't cover (shouldn't happen) is kept as plain text
  if (words.length && words[words.length - 1].end < plain.length) marked += plain.slice(words[words.length - 1].end);
  return { marked, agreed, fixed, dropped };
}
