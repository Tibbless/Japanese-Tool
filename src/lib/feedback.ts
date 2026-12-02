// Explains wrong answers: instead of just "incorrect", say what the answer was confused with
// (another word's reading, a look-alike kana, a missed long vowel or small っ, another verb form …).
import type { Content } from './data';
import { allReadings, splitForms } from './data';
import { conjugate } from './conjugate';
import { parseCardId } from './srs';
import { hasKanji, levenshtein, toHiragana, normKana } from './japanese';
import { ALL_KANA, kanaById } from '../data/kana';

/** Kana that are easy to mix up, with how to tell them apart. */
const LOOKALIKE_KANA: [string[], string][] = [
  [['シ', 'ツ'], 'シ (shi): the two short strokes sit on the left and the long stroke sweeps up from the bottom. ツ (tsu): the short strokes are on top and the long stroke falls from the top right.'],
  [['ソ', 'ン'], 'ソ (so): both strokes start at the top and fall downward. ン (n): the dot is on the left and the long stroke sweeps up.'],
  [['ぬ', 'め'], 'ぬ (nu) ends in a small loop; め (me) does not.'],
  [['わ', 'れ', 'ね'], 'Same left half; the ending tells them apart: わ (wa) curves round, れ (re) kicks out to the right, ね (ne) ends in a loop.'],
  [['る', 'ろ'], 'る (ru) ends in a loop; ろ (ro) does not.'],
  [['さ', 'ち'], 'Mirror images: ち (chi) looks like the number 5; さ (sa) curves the other way.'],
  [['は', 'ほ'], 'ほ (ho) has an extra stroke closing the top of the right part; は (ha) is open.'],
  [['き', 'さ'], 'き (ki) has two horizontal strokes; さ (sa) has one.'],
  [['あ', 'お'], 'あ (a): the loop crosses the vertical stroke. お (o): there is a separate dot at the top right.'],
  [['い', 'り'], 'り (ri): the right stroke is the long one. い (i): two strokes of similar length.'],
  [['ク', 'ケ', 'タ'], 'ク (ku) is two strokes; タ (ta) adds a short stroke inside; ケ (ke) has a horizontal bar and a stroke falling straight down.'],
  [['ウ', 'ワ', 'フ'], 'ウ (u) has a dot on top; ワ (wa) starts with a short vertical stroke on the left; フ (fu) is a single stroke.'],
  [['コ', 'ユ'], 'ユ (yu): the bottom stroke runs past the vertical. コ (ko) is a closed corner.'],
  [['チ', 'テ'], 'チ (chi) has a slanted top stroke and its vertical curves left; テ (te) has two flat horizontal strokes.'],
  [['ナ', 'メ'], 'ナ (na) is a cross with a long horizontal; メ (me) is a slanted X.'],
  [['マ', 'ム'], 'マ (ma) points down; ム (mu) points up and ends with a dot on the right.'],
];
/** First gloss of a meaning list, without splitting inside parentheses. */
const gloss1 = (m: string) => m.split(/[;,](?![^(]*\))/)[0].trim();
const romajiOf = new Map(ALL_KANA.map((k) => [k.kana, k.romaji]));

const UNVOICE: Record<string, string> = Object.fromEntries(
  [...'がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ'].map((c) => {
    const base = String.fromCharCode(c.charCodeAt(0) - ('ぱぴぷぺぽ'.includes(c) ? 2 : 1));
    return [c, base];
  }),
);
const unvoice = (s: string) => [...s].map((c) => UNVOICE[c] ?? c).join('');
const VOWEL: Record<string, string> = {};
for (const k of ALL_KANA) if (/^[ぁ-ゖ]+$/.test(k.kana)) VOWEL[k.kana[k.kana.length - 1]] ??= k.romaji.slice(-1);
VOWEL['ゃ'] = 'a'; VOWEL['ゅ'] = 'u'; VOWEL['ょ'] = 'o';
/** Collapses long vowels (おう/おお → お, えい → え, ああ → あ…) so length mistakes can be spotted. */
function shortVowels(s: string) {
  let out = '';
  for (const ch of s) {
    const prev = VOWEL[out[out.length - 1]];
    const me = { あ: 'a', い: 'i', う: 'u', え: 'e', お: 'o', ー: '-' }[ch];
    if (prev && me && (me === prev || me === '-' || (prev === 'o' && me === 'u') || (prev === 'e' && me === 'i'))) continue;
    out += ch;
  }
  return out;
}
const bigKana = (s: string) => s.replace(/[ゃゅょ]/g, (c) => ({ ゃ: 'や', ゅ: 'ゆ', ょ: 'よ' })[c]!);

/** Why a typed kana reading differs from the expected one. */
export function readingSlip(typed: string, expected: string): string | null {
  const t = toHiragana(typed), e = toHiragana(expected);
  if (t === e) return null;
  if (shortVowels(t) === shortVowels(e)) return `Watch the vowel length: it's ${expected}, not ${typed}. Long and short vowels make different words (おばさん "aunt" vs おばあさん "grandmother").`;
  if (t.replace(/っ/g, '') === e.replace(/っ/g, '')) return `Watch the small っ (a doubled consonant, a short pause): it's ${expected}, not ${typed}.`;
  if (bigKana(t) === bigKana(e)) return `Watch the small ゃ/ゅ/ょ: きょ is one syllable (kyo), きよ is two (ki-yo). It's ${expected}.`;
  if (unvoice(t) === unvoice(e)) return `Right sounds, wrong voicing (゛/゜): it's ${expected}. In compounds the second part often becomes voiced (rendaku: 手 て + 紙 かみ → てがみ).`;
  if (t.replace(/ん/g, '') === e.replace(/ん/g, '')) return `Watch the ん: it's ${expected}.`;
  if (levenshtein(t, e) === 1) return `Close: one kana is off. It's ${expected}.`;
  return null;
}

/** Explains a wrong typed answer on a review card. */
export function explainMiss(c: Content, id: string, typedRaw: string): string[] {
  const { kind, key, mode } = parseCardId(id);
  const typed = typedRaw.trim();
  const out: string[] = [];
  if (kind === 'kana') {
    const target = kanaById.get(key);
    const r = typed.toLowerCase();
    const tips: string[] = [];
    for (const [group, tip] of LOOKALIKE_KANA) {
      if (!group.includes(key)) continue;
      const other = group.find((g) => g !== key && (romajiOf.get(g) === r || kanaById.get(g)?.alt?.includes(r)));
      if (other) out.push(`You read it as ${other} (${romajiOf.get(other)}). ${tip}`);
      else tips.push(tip);
    }
    if (!out.length) out.push(...tips.slice(0, 1));
    if (target && !out.length) {
      const sameRomaji = ALL_KANA.find((k) => k.kana !== key && (k.romaji === r || k.alt?.includes(r)));
      if (sameRomaji) out.push(`${r} is ${sameRomaji.kana}. This one is ${target.kana} (${target.romaji}).`);
    }
    return out;
  }
  if (kind !== 'vocab') return out;
  const v = c.vocab.get(key);
  if (!v) return out;
  const t = normKana(toHiragana(typed));
  if (mode === 'conj') {
    const cj = conjugate(splitForms(v.w)[0], splitForms(v.r)[0], v.c);
    const f = cj?.forms.find((x) => normKana(x.kana) === t || x.text === typed);
    if (f) out.push(`That's the ${f.label} of ${splitForms(v.w)[0]}.`);
    return out;
  }
  const readings = allReadings(v);
  // another word with that reading?
  const others = (c.byReading.get(t) ?? []).filter((o) => o.id !== v.id).slice(0, 3);
  const same = others.filter((o) => o.w === v.w);
  if (same.length) out.push(`${v.w} can also be read ${t}, meaning "${gloss1(same[0].m)}". In this card it's ${v.r} "${gloss1(v.m)}".`);
  const diff = others.filter((o) => o.w !== v.w);
  if (diff.length) out.push(`${t} is the reading of ${diff.map((o) => `${o.w} "${gloss1(o.m)}"`).join(', ')}.`);
  // a typed kanji spelling of a different word?
  if (hasKanji(typed)) {
    const w = [...c.vocab.values()].find((o) => o.id !== v.id && splitForms(o.w).includes(typed));
    if (w) out.push(`${typed} is a different word: ${w.r} "${gloss1(w.m)}".`);
  }
  // a near miss on the reading
  const closest = readings.slice().sort((a, b) => levenshtein(a, t) - levenshtein(b, t))[0];
  const slip = closest && readingSlip(t, closest);
  if (slip) out.push(slip);
  // which reading each kanji takes here
  const d = c.dict.get(key);
  if (d?.b?.length && hasKanji(v.w)) {
    const TYPE = { o: "on'yomi", k: "kun'yomi", n: '', j: 'special reading of the whole word' } as const;
    const CHANGE = { '': '', r: ', voiced (rendaku)', s: ', shortened to っ', h: ', ハ → パ' } as const;
    const parts = d.b.filter((b) => hasKanji(b[0])).map((b) => `${b[0]} = ${b[1]}${TYPE[b[2]] ? ` (${TYPE[b[2]]}${b[3] ? CHANGE[b[3]] : ''})` : ''}`);
    if (parts.length) out.push(`Here: ${parts.join(' · ')}.`);
    // the typed answer used another reading of one of the kanji
    for (const b of d.b) {
      const k = c.kanji.get(b[0]);
      if (!k) continue;
      const alts = [...k.on.map((x) => toHiragana(x)), ...k.kun.map((x) => x.replace(/\..*$/, '').replace(/-/g, ''))].filter((r) => r && r !== b[1]);
      const used = alts.find((r) => t.includes(r) && !t.includes(b[1]) && r.length >= 2);
      if (used && unvoice(used) !== unvoice(b[1]) && used.replace(/っ$/, '') !== b[1].replace(/っ$/, '')) out.push(`${b[0]} can be read ${used}, but in this word it's ${b[1]}.`);
    }
  }
  // read as a look-alike kanji? (未来 read まつらい: 末 is まつ)
  const seen = new Set<string>();
  for (const ch of new Set([...v.w].filter((x) => hasKanji(x)))) {
    const k = c.kanji.get(ch);
    for (const x of [...(k?.la ?? '')]) {
      if (seen.has(x)) continue;
      const o = c.kanji.get(x);
      const r = o && [...o.on.map((y) => toHiragana(y)), ...o.kun.map((y) => y.replace(/\..*$/, '').replace(/-/g, ''))].find((y) => y.length >= 2 && t.includes(y) && !readings.some((e) => e.includes(y)));
      if (o && r) { seen.add(x); out.push(`${r} is a reading of ${x} "${o.m[0].toLowerCase()}", which looks like ${ch} "${k!.m[0].toLowerCase()}".`); break; }
    }
  }
  return out.slice(0, 5);
}
