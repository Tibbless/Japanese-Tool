// Numbers, counters, dates, times and prices: generated readings with the real sound changes
// (三本 さんぼん, 六百 ろっぴゃく, 四日 よっか…), for endless practice.

const DIGIT = ['', 'いち', 'に', 'さん', 'よん', 'ご', 'ろく', 'なな', 'はち', 'きゅう'];
const KDIGIT = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
const THOUSANDS = ['', 'せん', 'にせん', 'さんぜん', 'よんせん', 'ごせん', 'ろくせん', 'ななせん', 'はっせん', 'きゅうせん'];
const HUNDREDS = ['', 'ひゃく', 'にひゃく', 'さんびゃく', 'よんひゃく', 'ごひゃく', 'ろっぴゃく', 'ななひゃく', 'はっぴゃく', 'きゅうひゃく'];

function under10000(n: number): string {
  const th = Math.floor(n / 1000), h = Math.floor((n % 1000) / 100), t = Math.floor((n % 100) / 10), o = n % 10;
  return THOUSANDS[th] + HUNDREDS[h] + (t ? (t === 1 ? '' : DIGIT[t]) + 'じゅう' : '') + DIGIT[o];
}
/** Reading of 0 … 99,999,999 (the 万 unit groups by ten thousand, not thousand). */
export function numberReading(n: number): string {
  if (n === 0) return 'ぜろ';
  const man = Math.floor(n / 10000), rest = n % 10000;
  return (man ? under10000(man) + 'まん' : '') + under10000(rest);
}
function kanji10000(n: number): string {
  const th = Math.floor(n / 1000), h = Math.floor((n % 1000) / 100), t = Math.floor((n % 100) / 10), o = n % 10;
  const part = (d: number, u: string) => (d ? (d === 1 ? '' : KDIGIT[d]) + u : '');
  return part(th, '千') + part(h, '百') + part(t, '十') + KDIGIT[o];
}
export function numberKanji(n: number): string {
  if (n === 0) return '零';
  const man = Math.floor(n / 10000), rest = n % 10000;
  return (man ? kanji10000(man) + '万' : '') + kanji10000(rest);
}

interface Counter { c: string; what: string; units: (string | string[])[]; max: number; compound?: (string | string[])[] }
// units[1..10]: readings with sound changes; compound: readings of the last digit inside bigger numbers (if different)
const C = (c: string, what: string, max: number, s: string, compound?: string): Counter => ({
  c, what, max, units: ['', ...s.split(' ').map((x) => (x.includes('/') ? x.split('/') : x))],
  compound: compound ? ['', ...compound.split(' ').map((x) => (x.includes('/') ? x.split('/') : x))] : undefined,
});
export const COUNTERS: Counter[] = [
  C('本', 'long, thin things (pens, bottles)', 99, 'いっぽん にほん さんぼん よんほん ごほん ろっぽん ななほん はっぽん きゅうほん じゅっぽん/じっぽん'),
  C('匹', 'small animals', 99, 'いっぴき にひき さんびき よんひき ごひき ろっぴき ななひき はっぴき きゅうひき じゅっぴき/じっぴき'),
  C('杯', 'cups, glasses, bowls', 99, 'いっぱい にはい さんばい よんはい ごはい ろっぱい ななはい はっぱい きゅうはい じゅっぱい/じっぱい'),
  C('分', 'minutes', 59, 'いっぷん にふん さんぷん よんぷん ごふん ろっぷん ななふん はっぷん/はちふん きゅうふん じゅっぷん/じっぷん'),
  C('回', 'times, occurrences', 99, 'いっかい にかい さんかい よんかい ごかい ろっかい ななかい はっかい/はちかい きゅうかい じゅっかい/じっかい'),
  C('個', 'small objects', 99, 'いっこ にこ さんこ よんこ ごこ ろっこ ななこ はっこ/はちこ きゅうこ じゅっこ/じっこ'),
  C('階', 'floors', 50, 'いっかい にかい さんがい/さんかい よんかい ごかい ろっかい ななかい はっかい/はちかい きゅうかい じゅっかい/じっかい'),
  C('枚', 'flat things (paper, shirts, tickets)', 99, 'いちまい にまい さんまい よんまい ごまい ろくまい ななまい はちまい きゅうまい じゅうまい'),
  C('冊', 'books, notebooks', 99, 'いっさつ にさつ さんさつ よんさつ ごさつ ろくさつ ななさつ はっさつ きゅうさつ じゅっさつ/じっさつ'),
  C('台', 'machines, vehicles', 99, 'いちだい にだい さんだい よんだい ごだい ろくだい ななだい はちだい きゅうだい じゅうだい'),
  C('人', 'people', 99, 'ひとり ふたり さんにん よにん ごにん ろくにん ななにん/しちにん はちにん きゅうにん じゅうにん',
    'いちにん ににん さんにん よにん ごにん ろくにん ななにん/しちにん はちにん きゅうにん じゅうにん'),
  C('つ', 'general things (native counting)', 10, 'ひとつ ふたつ みっつ よっつ いつつ むっつ ななつ やっつ ここのつ とお'),
  C('歳', 'years of age', 99, 'いっさい にさい さんさい よんさい ごさい ろくさい ななさい はっさい きゅうさい じゅっさい/じっさい'),
  C('年', 'years', 99, 'いちねん にねん さんねん よねん ごねん ろくねん ななねん/しちねん はちねん きゅうねん/くねん じゅうねん'),
  C('週間', 'weeks', 52, 'いっしゅうかん にしゅうかん さんしゅうかん よんしゅうかん ごしゅうかん ろくしゅうかん ななしゅうかん はっしゅうかん きゅうしゅうかん じゅっしゅうかん/じっしゅうかん'),
];
const DATES = ['', 'ついたち', 'ふつか', 'みっか', 'よっか', 'いつか', 'むいか', 'なのか', 'ようか', 'ここのか', 'とおか', 'じゅういちにち', 'じゅうににち', 'じゅうさんにち', 'じゅうよっか', 'じゅうごにち', 'じゅうろくにち', 'じゅうしちにち', 'じゅうはちにち', 'じゅうくにち', 'はつか', 'にじゅういちにち', 'にじゅうににち', 'にじゅうさんにち', 'にじゅうよっか', 'にじゅうごにち', 'にじゅうろくにち', 'にじゅうしちにち', 'にじゅうはちにち', 'にじゅうくにち', 'さんじゅうにち', 'さんじゅういちにち'];
const MONTHS = ['', 'いちがつ', 'にがつ', 'さんがつ', 'しがつ', 'ごがつ', 'ろくがつ', 'しちがつ', 'はちがつ', 'くがつ', 'じゅうがつ', 'じゅういちがつ', 'じゅうにがつ'];
const HOURS = ['', 'いちじ', 'にじ', 'さんじ', 'よじ', 'ごじ', 'ろくじ', 'しちじ', 'はちじ', 'くじ', 'じゅうじ', 'じゅういちじ', 'じゅうにじ'];

const arr = (x: string | string[]) => (Array.isArray(x) ? x : [x]);
const cross = (a: string[], b: string[]) => a.flatMap((x) => b.map((y) => x + y));

/** All accepted readings of n + counter. */
export function counterReadings(n: number, c: Counter): string[] {
  if (n <= 10) return arr(c.units[n]);
  const last = n % 10;
  const tens = n - last;
  if (last === 0) {
    const stem = Math.floor(n / 10) === 1 ? '' : DIGIT[Math.floor(n / 10)];
    return arr(c.units[10]).map((r) => stem + r);
  }
  const unit = (c.compound ?? c.units)[last];
  return cross([numberReading(tens)], arr(unit));
}

export interface NumberItem { prompt: string; sub: string; accept: string[]; spoken: string; answerDigits?: string; rule: string }
const rnd = (n: number) => Math.floor(Math.random() * n);
const pickN = () => { const r = Math.random(); return r < 0.55 ? 1 + rnd(10) : r < 0.85 ? 11 + rnd(39) : 50 + rnd(50); };

const RULES: Record<string, string> = {
  '本': '1, 6, 8, 10 double the consonant (いっぽん, ろっぽん, はっぽん, じゅっぽん) and h→p; 3 voices it (さんぼん).',
  '匹': 'Same pattern as 本: いっぴき, さんびき, ろっぴき, はっぴき.',
  '杯': 'Same pattern as 本: いっぱい, さんばい, ろっぱい.',
  '分': 'ふん becomes ぷん after 1, 3, 4, 6, 8, 10: いっぷん, さんぷん, よんぷん.',
  '階': '3 often voices: さんがい. 1, 6, 8, 10 double: いっかい.',
  '人': '1 and 2 use native words (ひとり, ふたり); 4 is よにん, not よんにん.',
  'つ': 'Native numbers, only up to 10 (とお); beyond that use Sino-Japanese numbers alone.',
  '年': '4 is よねん; 9 is usually きゅうねん.',
};

export function randomNumberItem(kind?: 'counter' | 'price' | 'date' | 'time' | 'big'): NumberItem {
  const k = kind ?? (['counter', 'counter', 'counter', 'price', 'date', 'time', 'big'] as const)[rnd(7)];
  if (k === 'price') {
    const n = [rnd(9) + 1, (rnd(99) + 1) * 10, (rnd(99) + 1) * 100, rnd(9000) + 1000, (rnd(98) + 2) * 1000 + rnd(10) * 100][rnd(5)];
    let r = numberReading(n);
    if (r.endsWith('よん')) r = r.slice(0, -2) + 'よ';
    return { prompt: `${n.toLocaleString('en-US')}円`, sub: 'How do you say this price?', accept: [r + 'えん'], spoken: r + 'えん', answerDigits: String(n), rule: 'Big numbers group by 万 (10,000). Watch 300 さんびゃく, 600 ろっぴゃく, 800 はっぴゃく, 3000 さんぜん, 8000 はっせん. Prices ending in 4 use よ: よえん.' };
  }
  if (k === 'date') {
    const m = 1 + rnd(12), d = 1 + rnd(31);
    return { prompt: `${m}月${d}日`, sub: 'Read the date', accept: [MONTHS[m] + DATES[d]], spoken: MONTHS[m] + DATES[d], rule: 'Days 1–10, 14, 20 and 24 use old native readings (ついたち, ふつか… はつか). Months: 4 しがつ, 7 しちがつ, 9 くがつ.' };
  }
  if (k === 'time') {
    const h = 1 + rnd(12), m = [0, 5, 10, 15, 20, 30, 45, rnd(59) + 1][rnd(8)];
    const min = COUNTERS.find((c) => c.c === '分')!;
    const mins = m === 0 ? [''] : m === 30 ? [...counterReadings(30, min), 'はん'] : counterReadings(m, min);
    const acc = mins.map((x) => HOURS[h] + x);
    return { prompt: `${h}:${String(m).padStart(2, '0')}`, sub: 'Say the time (〜時〜分)', accept: acc, spoken: acc[0], rule: 'Hours: 4 よじ, 7 しちじ, 9 くじ. Minutes follow the ふん/ぷん pattern; :30 can be はん.' };
  }
  if (k === 'big') {
    const n = [rnd(90) * 100 + 1000, rnd(900000) + 10000, (rnd(99) + 1) * 10000, rnd(9999) + 1][rnd(4)];
    return { prompt: n.toLocaleString('en-US'), sub: `Read the number (${numberKanji(n)})`, accept: [numberReading(n)], spoken: numberReading(n), answerDigits: String(n), rule: 'Japanese counts in units of 万 (10,000): 120,000 = 十二万 じゅうにまん. 一 is dropped before 十, 百, 千 but kept before 万 (いちまん).' };
  }
  const c = COUNTERS[rnd(COUNTERS.length)];
  const n = Math.min(c.max, pickN());
  const acc = counterReadings(n, c);
  return { prompt: `${n}${c.c}`, sub: `Counter for ${c.what}`, accept: acc, spoken: acc[0], answerDigits: String(n), rule: RULES[c.c] ?? 'Watch the sound changes at 1, 3, 6, 8 and 10.' };
}

/** Plausible wrong readings: the same number without the sound change, or with the wrong one. */
export function numberDistractors(item: NumberItem): string[] {
  const right = item.accept[0];
  const out = new Set<string>();
  const swaps: [RegExp, string][] = [[/っぽ/, 'ちほ'], [/ぼん/, 'ほん'], [/ほん/, 'ぼん'], [/ぷん/, 'ふん'], [/ふん/, 'ぷん'], [/びき/, 'ぴき'], [/っぴき/, 'ちひき'],
    [/ばい/, 'はい'], [/ぱい/, 'はい'], [/びゃく/, 'ひゃく'], [/ぴゃく/, 'ひゃく'], [/ぜん/, 'せん'], [/っせん/, 'ちせん'], [/がい/, 'かい'], [/よに/, 'よんに'],
    [/よっか/, 'よんにち'], [/ついたち/, 'いちにち'], [/はつか/, 'にじゅうにち'], [/ようか/, 'はちにち'], [/しがつ/, 'よんがつ'], [/くじ/, 'きゅうじ'], [/よじ/, 'よんじ'],
    [/ひとり/, 'いちにん'], [/ふたり/, 'ににん'], [/みっつ/, 'さんつ'], [/っこ/, 'ちこ'], [/っさつ/, 'ちさつ']];
  for (const [re, to] of swaps) if (re.test(right)) out.add(right.replace(re, to));
  out.delete(right);
  for (const a of item.accept) out.delete(a);
  return [...out].slice(0, 3);
}
