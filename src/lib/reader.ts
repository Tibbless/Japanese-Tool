// Reader tokens. The main path uses the morphological analyser (parser worker, see morph.ts);
// this file also has a small dictionary-driven tokenizer (longest match against the word list,
// with inflected forms from the conjugation engine) that is used instantly while the parser loads.
import type { Content, Vocab } from './data';
import { splitForms, allReadings } from './data';
import type { JmEntry, MWord, WordKind } from './morph';
import { conjugate } from './conjugate';
import { hasKanji, toHiragana, parseFurigana } from './japanese';

export interface Token {
  start: number;
  text: string;
  reading?: string; // kana reading of the whole token
  vocab?: Vocab;
  form?: string; // e.g. "polite past (ました)"
  base?: string; // dictionary form when inflected
  particle?: string; // gloss for common particles and endings
  ruby?: { base: string; ruby?: string }[]; // furigana segments
  // from the parser:
  kind?: WordKind;
  jm?: JmEntry[]; // JMdict entries, best first (words outside the study list too)
  nameType?: string;
}

interface Entry { v: Vocab; reading: string; form?: string; base?: string; alt?: boolean }
interface Infl extends Entry { surface: string }
export interface Lexicon { surfaces: Map<string, Entry[]>; byFirst: Map<string, Vocab[]>; forms: Map<string, Infl[]>; maxLen: number }

const CONJ = /^(v1|v5|vk|vs-i|vs-s|vs-c|vs$|adj-i|adj-ix)/;

/** Common particles and grammar endings, for tapping on the small words between content words. */
export const PARTICLES: Record<string, string> = {
  は: 'topic marker: "as for ~" (pronounced わ)', が: 'subject marker; also "but"', を: 'direct-object marker (pronounced お)', に: 'at/in/to (time, place, target)',
  で: 'at/in (place of action); by means of', へ: 'toward (pronounced え)', と: 'and; with; quotation marker', も: 'also, too; even',
  の: 'possessive "\'s"; links nouns; nominaliser', や: 'and (among others)', か: 'question marker; or', ね: 'sentence ending: seeking agreement',
  よ: 'sentence ending: assertion, new information', から: 'from; because', まで: 'until; up to', より: 'than; from (formal)', けど: 'but (casual)',
  けれど: 'but', けれども: 'but (formal)', だけ: 'only', しか: 'only (with a negative verb)', ので: 'because (softer, explanatory)', のに: 'even though; in order to',
  です: 'copula: is/am/are (polite)', でした: 'copula: was (polite)', だ: 'copula: is (plain)', だった: 'copula: was (plain)', でしょう: 'probably; right?',
  ながら: 'while ~ing', ても: 'even if', たり: 'doing things like ~', って: 'casual quotation; "I hear"', など: 'and so on', ごろ: 'around (a time)',
  ずつ: 'each, at a time', ほど: 'to the extent; about', くらい: 'about; to the extent', ぐらい: 'about; to the extent', な: 'links a な-adjective to a noun; "don\'t!"',
  という: 'called ~; that ~ (quoting)', とか: 'and things like; or something', さ: 'noun suffix: -ness (高さ height)', ば: 'if (conditional ending)',
  いけません: 'must not; no good (polite)', いけない: 'must not; no good', なければ: 'if not (なければならない: must)',
  じゃない: 'is not (casual)', ではない: 'is not', ません: 'polite negative ending', ましょう: "let's (polite)", ください: 'please (give/do)',
};

/** Common place names (the word list has no proper nouns). */
const NAMES: [string, string, string][] = [
  ['東京', 'とうきょう', 'Tokyo'], ['京都', 'きょうと', 'Kyoto'], ['大阪', 'おおさか', 'Osaka'], ['北海道', 'ほっかいどう', 'Hokkaido'],
  ['沖縄', 'おきなわ', 'Okinawa'], ['富士山', 'ふじさん', 'Mount Fuji'], ['横浜', 'よこはま', 'Yokohama'], ['名古屋', 'なごや', 'Nagoya'],
  ['広島', 'ひろしま', 'Hiroshima'], ['九州', 'きゅうしゅう', 'Kyushu'], ['奈良', 'なら', 'Nara'], ['神戸', 'こうべ', 'Kobe'],
  ['札幌', 'さっぽろ', 'Sapporo'], ['福岡', 'ふくおか', 'Fukuoka'], ['新宿', 'しんじゅく', 'Shinjuku'], ['渋谷', 'しぶや', 'Shibuya'],
  ['日本', 'にほん', 'Japan (also にっぽん)'], ['中国', 'ちゅうごく', 'China'], ['韓国', 'かんこく', 'South Korea'], ['アメリカ', 'アメリカ', 'America, USA'],
  ['イギリス', 'イギリス', 'the UK, Britain'], ['田中', 'たなか', 'Tanaka (surname)'], ['山田', 'やまだ', 'Yamada (surname)'], ['鈴木', 'すずき', 'Suzuki (surname)'],
  ['佐藤', 'さとう', 'Sato (surname)'], ['高橋', 'たかはし', 'Takahashi (surname)'], ['中村', 'なかむら', 'Nakamura (surname)'], ['木村', 'きむら', 'Kimura (surname)'],
];

let lexCache: { c: Content; lex: Lexicon } | null = null;
/** The lexicon for the loaded content, built once. */
export function lexiconFor(c: Content): Lexicon {
  if (lexCache?.c !== c) lexCache = { c, lex: buildLexicon(c) };
  return lexCache.lex;
}

/**
 * Other forms of the same word, as wrong options for a fill-in-the-blank ("新しい" → 新しく, 新しかった, 新しくて).
 * Returns [] unless the text is a single inflectable word.
 */
export function formDistractors(c: Content, text: string, n = 3): string[] {
  const toks = tokenize(lexiconFor(c), text);
  if (toks.length !== 1 || !toks[0].vocab?.c) return [];
  const v = toks[0].vocab;
  const base = toks[0].base ?? text;
  const reading = toks[0].base ? splitForms(v.r)[0] + (base.endsWith('する') && !v.r.endsWith('する') ? 'する' : '') : (toks[0].reading ?? v.r);
  const cj = conjugate(base.replace(/する$/, v.c === 'vs' ? '' : 'する'), v.c === 'vs' ? splitForms(v.r)[0] : reading, v.c);
  if (!cj) return [];
  const forms = [...new Set([base, ...cj.forms.map((f) => f.text)])].filter((f) => f && f !== text);
  // prefer forms of similar length/shape, then shuffle a little
  return forms.sort((a, b) => Math.abs(a.length - text.length) - Math.abs(b.length - text.length) || Math.random() - 0.5).slice(0, n);
}

export function buildLexicon(c: Content): Lexicon {
  const surfaces = new Map<string, Entry[]>();
  const byFirst = new Map<string, Vocab[]>();
  let maxLen = 1;
  const put = (s: string, e: Entry) => {
    if (!s) return;
    const list = surfaces.get(s);
    if (list) { if (!list.some((x) => x.v.id === e.v.id)) list.push(e); } else surfaces.set(s, [e]);
    maxLen = Math.max(maxLen, s.length);
  };
  for (const v of c.vocab.values()) {
    const ws = splitForms(v.w).map((w) => w.replace(/[～〜]/g, ''));
    const rs = splitForms(v.r).map((r) => r.replace(/[～〜]/g, ''));
    ws.forEach((w, i) => put(w, { v, reading: rs[i] ?? rs[0] }));
    if (v.o) for (const o of splitForms(v.o)) put(o, { v, reading: rs[0], alt: true });
    for (const af of c.dict.get(v.id)?.af ?? []) put(af.replace(/ \((rare|old)\)$/, ''), { v, reading: rs[0], alt: true });
    // a word written in kanji can also turn up in kana; only longer readings, to avoid false matches
    if (ws.some(hasKanji)) for (const r of rs) if (r.length >= 3) put(r, { v, reading: r, alt: true });
    if (v.c && CONJ.test(v.c)) for (const w of new Set([...ws, ...rs])) {
      const k = w[0];
      if (!k) continue;
      const list = byFirst.get(k) ?? [];
      if (!list.includes(v)) list.push(v);
      byFirst.set(k, list);
    }
  }
  // irregular verbs change their first kana when inflected (する → します/される/せず, くる → こない/きます)
  for (const v of c.vocab.values()) {
    const extra = v.c === 'vs-i' ? ['し', 'さ', 'せ', 'で'] : v.c === 'vk' ? ['こ', 'き'] : [];
    for (const k of extra) { const list = byFirst.get(k) ?? []; if (!list.includes(v)) list.push(v); byFirst.set(k, list); }
  }
  for (const [w, r, m] of NAMES) put(w, { v: { id: `name:${w}`, w, r, m, l: 5, f: 0 }, reading: r });
  return { surfaces, byFirst, forms: new Map(), maxLen };
}

/** Every inflected surface of a word (one level of chaining: 食べたくなかった, 書かれました). */
function inflections(lex: Lexicon, v: Vocab): Infl[] {
  const hit = lex.forms.get(v.id);
  if (hit) return hit;
  const ws = splitForms(v.w).map((w) => w.replace(/[～〜]/g, ''));
  const rs = splitForms(v.r).map((r) => r.replace(/[～〜]/g, ''));
  const pairs: [string, string][] = ws.map((w, i) => [w, rs[i] ?? rs[0]]);
  if (ws.some(hasKanji)) for (const r of rs) pairs.push([r, r]); // the word written in kana
  const out: Infl[] = [];
  for (const [w, r] of pairs) {
    const cj = conjugate(w, r, v.c);
    if (!cj) continue;
    const nounSuru = cj.kind === 'suru' && v.c === 'vs';
    const base = nounSuru ? w + 'する' : w;
    if (nounSuru) out.push({ v, surface: w + 'する', reading: r + 'する', form: 'する verb', base }); // 勉強する
    for (const f of cj.forms) {
      if (!f.text || f.text === w) continue;
      out.push({ v, surface: f.text, reading: f.kana, form: f.label, base });
      if (f.key === 'masu') out.push({ v, surface: f.text.slice(0, -2), reading: f.kana.slice(0, -2), form: 'ます-stem (連用形)', base });
      if (f.key === 'nai' && cj.kind !== 'i-adj') {
        // classical negative ず / ずに "without doing" (する → せず)
        const [st, sk] = cj.kind === 'suru' ? [f.text.slice(0, -3) + 'せ', f.kana.slice(0, -3) + 'せ'] : [f.text.slice(0, -2), f.kana.slice(0, -2)];
        out.push({ v, surface: st + 'ず', reading: sk + 'ず', form: 'negative ず (without ~ing; written style)', base });
        out.push({ v, surface: st + 'ずに', reading: sk + 'ずに', form: 'ずに: without ~ing', base });
      }
      // derived verbs and adjectives conjugate again
      const chainCls = ['potential', 'passive', 'causative', 'causpass'].includes(f.key) ? 'v1' : ['tai', 'nai'].includes(f.key) && cj.kind !== 'i-adj' ? 'adj-i' : null;
      if (!chainCls) continue;
      for (const g of conjugate(f.text, f.kana, chainCls)?.forms ?? []) {
        if (g.text && g.key !== 'plain' && g.text !== f.text) out.push({ v, surface: g.text, reading: g.kana, form: `${f.label} + ${g.label}`, base });
      }
    }
  }
  lex.forms.set(v.id, out);
  return out;
}

/** Furigana for a token from its reading: ruby over the kanji part, kana prefix/suffix left bare. */
export function rubyFor(text: string, reading?: string): { base: string; ruby?: string }[] {
  if (!reading || !hasKanji(text) || !/^[ぁ-ゖァ-ヺー]+$/.test(reading)) return [{ base: text }];
  // split into kanji and kana groups and anchor on the kana: 食べ終わって + たべおわって → 食|た べ 終|お わって
  // (digits belong with their kanji: 2日 ふつか is one reading)
  const groups = text.match(/[一-龯㐀-䶿々〆ヶ0-9０-９]+|[^一-龯㐀-䶿々〆ヶ0-9０-９]+/g) ?? [text];
  const kanjiGroup = (g: string) => /[一-龯㐀-䶿々〆ヶ0-9０-９]/.test(g);
  const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`^${groups.map((g) => (kanjiGroup(g) ? '(.+?)' : `(${esc(toHiragana(g, { passRomaji: true }))})`)).join('')}$`);
  const m = groups.every((g) => !kanjiGroup(g) || hasKanji(g)) ? toHiragana(reading, { passRomaji: true }).match(re) : null;
  if (m) return groups.map((g, i) => (kanjiGroup(g) ? { base: g, ruby: m[i + 1] } : { base: g }));
  // no clean alignment: one reading over the whole kanji part
  const h = toHiragana(text);
  let a = 0, b = 0;
  while (a < text.length && a < reading.length && !hasKanji(text[a]) && h[a] === reading[a]) a++;
  while (b < text.length - a && b < reading.length - a && !hasKanji(text[text.length - 1 - b]) && h[h.length - 1 - b] === reading[reading.length - 1 - b]) b++;
  const out: { base: string; ruby?: string }[] = [];
  if (a) out.push({ base: text.slice(0, a) });
  out.push({ base: text.slice(a, text.length - b), ruby: reading.slice(a, reading.length - b) });
  if (b) out.push({ base: text.slice(text.length - b) });
  return out;
}

const isHira = (s: string) => /^[ぁ-ゖー]+$/.test(s);
const isWordChar = (ch: string) => /[ぁ-ゖァ-ヺー一-龯㐀-䶿々〆ヶ0-9０-９]/.test(ch);
const script = (c: string) => (hasKanji(c) || c === '々' ? 'k' : /[ァ-ヺー]/.test(c) ? 'K' : /[0-9０-９]/.test(c) ? 'd' : 'h');

interface Edge { to: number; cost: number; e?: Entry; particle?: string }

/**
 * Splits text into tokens by finding the cheapest segmentation (Viterbi over a word lattice):
 * dictionary words and inflected forms cost little, rare kana-only words cost more (so
 * こと + に beats the rare adverb ことに), and unknown characters cost a lot.
 * Accepts furigana markup ({漢字|かな}): a token never ends inside a marked-up word,
 * and the markup's readings are used for its furigana.
 */
export function tokenize(lex: Lexicon, marked: string): Token[] {
  const segs = parseFurigana(marked);
  let plain = '';
  const segStart: number[] = [];
  const noEnd = new Set<number>(); // positions inside a marked-up word
  for (const s of segs) {
    segStart.push(plain.length);
    if (s.ruby) for (let k = 1; k < s.base.length; k++) noEnd.add(plain.length + k);
    plain += s.base;
  }
  const rubyIn = (from: number, to: number) => {
    const out: { base: string; ruby?: string }[] = [];
    segs.forEach((s, i) => {
      const a = segStart[i], b = a + s.base.length;
      if (b <= from || a >= to) return;
      if (s.ruby) out.push({ base: s.base, ruby: s.ruby });
      else out.push({ base: plain.slice(Math.max(a, from), Math.min(b, to)) });
    });
    return out;
  };
  const marks = segs.some((s) => s.ruby);
  const n = plain.length;
  // N5 words count as common, N1 words as rare (the frequency field is too coarse on its own)
  const rarity = (v: Vocab) => (5 - Math.min(5, v.l)) * 1.5 + Math.min(2, v.f / 20000);
  const edgesAt = (i: number): Edge[] => {
    const ch = plain[i];
    if (!isWordChar(ch)) { let j = i + 1; while (j < n && !isWordChar(plain[j])) j++; return [{ to: j, cost: 0 }]; }
    const out: Edge[] = [];
    const word = (len: number, e: Entry) => {
      if (noEnd.has(i + len)) return;
      const surf = plain.slice(i, i + len);
      const hira = isHira(surf);
      let cost = 8 + rarity(e.v) * (hira ? 2 : 0.5) + (e.alt ? 3 : 0);
      if (hira && len === 1) cost += 12;
      if (hira && len <= 2 && i > 0 && hasKanji(plain[i - 1])) cost += 8; // probably okurigana
      if (e.form) cost += 0.5;
      out.push({ to: i + len, cost, e });
    };
    for (let len = Math.min(lex.maxLen, n - i); len >= 1; len--) {
      const list = lex.surfaces.get(plain.slice(i, i + len));
      if (list) word(len, [...list].sort((a, b) => Number(!!a.alt) - Number(!!b.alt) || b.v.l - a.v.l || a.v.f - b.v.f)[0]);
    }
    for (const v of lex.byFirst.get(ch) ?? []) {
      for (const e of inflections(lex, v)) if (plain.startsWith(e.surface, i) && (e.surface.length > 1 || hasKanji(e.surface))) word(e.surface.length, e);
    }
    for (const p of Object.keys(PARTICLES)) if (plain.startsWith(p, i) && !noEnd.has(i + p.length)) out.push({ to: i + p.length, cost: 6, particle: p });
    // unknown: a marked-up word as a whole, else a run of one script
    let j = i + 1;
    while (noEnd.has(j)) j++;
    if (j === i + 1 && script(ch) !== 'h') while (j < n && script(plain[j]) === script(ch)) j++;
    out.push({ to: j, cost: 20 * (j - i) });
    if (j > i + 1 && !noEnd.has(i + 1)) out.push({ to: i + 1, cost: 20 });
    return out;
  };
  const best: { cost: number; from: number; edge?: Edge }[] = Array.from({ length: n + 1 }, () => ({ cost: Infinity, from: -1 }));
  best[0].cost = 0;
  for (let i = 0; i < n; i++) {
    if (best[i].cost === Infinity) continue;
    for (const ed of edgesAt(i)) {
      const c = best[i].cost + ed.cost;
      if (c < best[ed.to].cost) best[ed.to] = { cost: c, from: i, edge: ed };
    }
  }
  const path: [number, Edge][] = [];
  for (let k = n; k > 0; k = best[k].from) path.unshift([best[k].from, best[k].edge!]);
  return path.map(([i, ed]) => {
    const text = plain.slice(i, ed.to);
    if (ed.particle) return { start: i, text, particle: PARTICLES[ed.particle], ruby: [{ base: text }] };
    if (ed.e) {
      const reading = isHira(text) ? text : ed.e.reading;
      return { start: i, text, reading, vocab: ed.e.v, form: ed.e.form, base: ed.e.base, ruby: marks ? rubyIn(i, ed.to) : rubyFor(text, reading) };
    }
    return { start: i, text, ruby: marks ? rubyIn(i, ed.to) : [{ base: text }] };
  });
}

/** Content words (excludes particles, punctuation and stray kana) for coverage counts. */
export const isContentToken = (t: Token) => t.kind
  ? t.kind === 'word' && (!!t.vocab || !!t.jm?.length || /[一-龯㐀-䶿ァ-ヺ]/.test(t.text)) // parser: real words only (not particles, names, numbers)
  : !!t.vocab || (!t.particle && /[一-龯㐀-䶿ァ-ヺ]/.test(t.text) && !/[0-9０-９一二三四五六七八九十百千万]/.test(t.text)); // numbers + counters aren't vocabulary

/** Splits furigana markup into plain text, with the readings of marked words by position. */
export function markupIndex(marked: string) {
  const segs = parseFurigana(marked);
  let plain = '';
  const segStart: number[] = [];
  const inside = new Set<number>(); // positions inside a marked-up word (a token can't end there)
  for (const sg of segs) {
    segStart.push(plain.length);
    if (sg.ruby) for (let k = 1; k < sg.base.length; k++) inside.add(plain.length + k);
    plain += sg.base;
  }
  const rubyIn = (from: number, to: number) => {
    const out: { base: string; ruby?: string }[] = [];
    segs.forEach((sg, i) => {
      const a = segStart[i], b = a + sg.base.length;
      if (b <= from || a >= to) return;
      if (sg.ruby) out.push({ base: sg.base, ruby: sg.ruby });
      else out.push({ base: plain.slice(Math.max(a, from), Math.min(b, to)) });
    });
    return out;
  };
  return { plain, inside, rubyIn, marked: segs.some((sg) => sg.ruby) };
}

/** The study-list word for a parsed word, when there is one (matched by spelling and reading). */
export function vocabFor(lex: Lexicon, w: MWord): Vocab | undefined {
  const readings = new Set([...(w.entries[0]?.readings ?? []), ...(w.reading && w.base === w.text ? [w.reading] : [])]);
  for (const key of [w.base, w.base.replace(/する$/, ''), w.text]) {
    const list = (lex.surfaces.get(key) ?? []).filter((e) => !e.v.id.startsWith('name:'));
    if (!list.length) continue;
    const hit = list.find((e) => allReadings(e.v).some((r) => readings.has(r) || readings.has(r.replace(/する$/, '')))) ?? (readings.size ? undefined : list.find((e) => !e.alt));
    if (hit) return hit.v;
  }
  return undefined;
}

/**
 * Reader tokens from the parser's words. When the text has furigana markup, its hand-checked readings
 * are used, and a word never ends inside a marked-up word (neighbouring words are joined instead).
 */
export function fromParsed(lex: Lexicon, marked: string, words: MWord[]): Token[] {
  const { inside, rubyIn, marked: hasMarks } = markupIndex(marked);
  // join words split inside a marked-up word ({七時半|しちじはん} read as 七時 + 半)
  const joined: MWord[] = [];
  for (const w of words) {
    const prev = joined[joined.length - 1];
    if (prev && inside.has(w.start)) {
      joined[joined.length - 1] = { ...prev, end: w.end, text: prev.text + w.text, reading: prev.reading && w.reading ? prev.reading + w.reading : undefined, form: prev.form ?? w.form };
    } else joined.push(w);
  }
  return joined.map((w) => {
    const t: Token = { start: w.start, text: w.text, kind: w.kind, nameType: w.nameType, jm: w.entries, reading: w.reading };
    if (w.kind === 'symbol') { t.ruby = [{ base: w.text }]; return t; }
    t.ruby = hasMarks ? rubyIn(w.start, w.end) : rubyFor(w.text, w.reading);
    if (hasMarks) t.reading = t.ruby.map((r) => r.ruby ?? toHiragana(r.base)).join('');
    if (w.kind === 'particle') { t.particle = PARTICLES[w.text] ?? PARTICLES[w.base] ?? w.entries[0]?.senses[0]?.gloss.split(';')[0] ?? 'grammar word'; return t; }
    if (w.base !== w.text) t.base = w.base;
    t.form = w.form;
    if (w.kind === 'word') t.vocab = vocabFor(lex, w);
    return t;
  });
}

/** Item key for a token's review cards: a study-list word, or any JMdict word added from reading. */
export const itemKey = (t: Token) => (t.vocab ? `vocab:${t.vocab.id}` : t.jm?.[0] ? `word:${t.jm[0].id}` : undefined);

/** Learner knowledge of words, from their review cards. */
export type Status = 'known' | 'learning' | 'new';
export interface Knowledge {
  status: (vocabId: string) => Status;
  readingKnown: (vocabId: string) => boolean;
  /** For any token: study-list words and words added from reading (JMdict). */
  statusOf: (t: Token) => Status | null;
  readingKnownOf: (t: Token) => boolean;
}

export function knowledge(cards: Record<string, { state: number; stability: number }>): Knowledge {
  const st = (item: string): Status => {
    const m = cards[`${item}:meaning`];
    if (!m) return 'new';
    return m.state === 2 && m.stability >= 7 ? 'known' : 'learning';
  };
  const rk = (item: string) => {
    const r = cards[`${item}:reading`] ?? cards[`${item}:meaning`];
    return !!r && r.state === 2 && r.stability >= 7;
  };
  return {
    status: (id) => st(`vocab:${id}`),
    readingKnown: (id) => rk(`vocab:${id}`),
    statusOf: (t) => {
      if (t.vocab?.id.startsWith('name:') || t.kind === 'name') return 'known';
      const k = itemKey(t);
      return k ? st(k) : null;
    },
    readingKnownOf: (t) => { const k = itemKey(t); return !!k && !t.vocab?.id.startsWith('name:') && rk(k); },
  };
}

const knownCache = new WeakMap<object, Set<string>>();
/** "written|reading" pairs whose reading the learner knows well: smart furigana hides these. */
export function knownReadings(cards: Record<string, { state: number; stability: number }>, c: Content | null, mined: Record<string, { forms: string[]; readings: string[]; w: string }> = {}): Set<string> {
  const hit = knownCache.get(cards);
  if (hit) return hit;
  const out = new Set<string>();
  if (c) {
    const k = knowledge(cards);
    for (const id of Object.keys(cards)) {
      if (id.startsWith('word:') && id.endsWith(':meaning')) {
        // words added from reading
        const wid = id.slice(5, -8);
        const m = mined[wid];
        const r = cards[`word:${wid}:reading`] ?? cards[id];
        if (m && r.state === 2 && r.stability >= 7) for (const f of m.forms.length ? m.forms : [m.w]) out.add(`${f}|${m.readings[0]}`);
        continue;
      }
      if (!id.startsWith('vocab:')) continue;
      const vid = id.slice(6, id.lastIndexOf(':'));
      const v = c.vocab.get(vid);
      if (!v || !k.readingKnown(vid)) continue;
      const rs = splitForms(v.r);
      splitForms(v.w).forEach((w, i) => out.add(`${w}|${rs[i] ?? rs[0]}`));
    }
  }
  knownCache.set(cards, out);
  return out;
}
