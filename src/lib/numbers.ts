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
/** Accepted variants: 7 can be しち (なな is the common spoken form), 0 can be れい. */
export function numberReadings(n: number): string[] {
  const main = numberReading(n);
  const out = new Set([main]);
  if (n === 0) out.add('れい');
  if (main.includes('なな')) out.add(main.replace(/なな/g, 'しち'));
  return [...out];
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
  C('杯', 'cups, glasses, bowls', 99, 'いっぱい にはい さんばい よんはい ごはい ろっぱい ななはい はっぱい/はちはい きゅうはい じゅっぱい/じっぱい'),
  C('分', 'minutes', 59, 'いっぷん にふん さんぷん よんぷん ごふん ろっぷん ななふん はっぷん/はちふん きゅうふん じゅっぷん/じっぷん'),
  C('回', 'times, occurrences', 99, 'いっかい にかい さんかい よんかい ごかい ろっかい ななかい はっかい/はちかい きゅうかい じゅっかい/じっかい'),
  C('個', 'small objects', 99, 'いっこ にこ さんこ よんこ ごこ ろっこ ななこ はっこ/はちこ きゅうこ じゅっこ/じっこ'),
  C('階', 'floors', 50, 'いっかい にかい さんがい/さんかい よんかい ごかい ろっかい ななかい はっかい/はちかい きゅうかい じゅっかい/じっかい'),
  C('枚', 'flat things (paper, shirts, tickets)', 99, 'いちまい にまい さんまい よんまい ごまい ろくまい ななまい はちまい きゅうまい じゅうまい'),
  C('冊', 'books, notebooks', 99, 'いっさつ にさつ さんさつ よんさつ ごさつ ろくさつ ななさつ はっさつ/はちさつ きゅうさつ じゅっさつ/じっさつ'),
  C('台', 'machines, vehicles', 99, 'いちだい にだい さんだい よんだい ごだい ろくだい ななだい はちだい きゅうだい じゅうだい'),
  C('人', 'people', 99, 'ひとり ふたり さんにん よにん ごにん ろくにん ななにん/しちにん はちにん きゅうにん じゅうにん',
    'いちにん ににん さんにん よにん ごにん ろくにん ななにん/しちにん はちにん きゅうにん じゅうにん'),
  C('つ', 'general things (native counting)', 10, 'ひとつ ふたつ みっつ よっつ いつつ むっつ ななつ やっつ ここのつ とお'),
  C('歳', 'years of age', 99, 'いっさい にさい さんさい よんさい ごさい ろくさい ななさい はっさい/はちさい きゅうさい じゅっさい/じっさい'),
  C('年', 'years', 99, 'いちねん にねん さんねん よねん ごねん ろくねん ななねん/しちねん はちねん きゅうねん/くねん じゅうねん'),
  C('週間', 'weeks', 52, 'いっしゅうかん にしゅうかん さんしゅうかん よんしゅうかん ごしゅうかん ろくしゅうかん ななしゅうかん はっしゅうかん きゅうしゅうかん じゅっしゅうかん/じっしゅうかん'),
];
const DATES = ['', 'ついたち', 'ふつか', 'みっか', 'よっか', 'いつか', 'むいか', 'なのか', 'ようか', 'ここのか', 'とおか', 'じゅういちにち', 'じゅうににち', 'じゅうさんにち', 'じゅうよっか', 'じゅうごにち', 'じゅうろくにち', 'じゅうしちにち', 'じゅうはちにち', 'じゅうくにち', 'はつか', 'にじゅういちにち', 'にじゅうににち', 'にじゅうさんにち', 'にじゅうよっか', 'にじゅうごにち', 'にじゅうろくにち', 'にじゅうしちにち', 'にじゅうはちにち', 'にじゅうくにち', 'さんじゅうにち', 'さんじゅういちにち'];
const MONTHS = ['', 'いちがつ', 'にがつ', 'さんがつ', 'しがつ', 'ごがつ', 'ろくがつ', 'しちがつ', 'はちがつ', 'くがつ', 'じゅうがつ', 'じゅういちがつ', 'じゅうにがつ'];
const HOURS: (string | string[])[] = ['', 'いちじ', 'にじ', 'さんじ', 'よじ', 'ごじ', 'ろくじ', ['しちじ', 'ななじ'], 'はちじ', 'くじ', 'じゅうじ', 'じゅういちじ', 'じゅうにじ'];
// 17th/19th/27th/29th: しち/く are standard, なな/きゅう also common
const DATE_ALT: Record<number, string> = { 17: 'じゅうななにち', 19: 'じゅうきゅうにち', 27: 'にじゅうななにち', 29: 'にじゅうきゅうにち' };

const arr = (x: string | string[]) => (Array.isArray(x) ? x : [x]);
const cross = (a: string[], b: string[]) => a.flatMap((x) => b.map((y) => x + y));

/** All accepted readings of n + counter. */
export function counterReadings(n: number, c: Counter): string[] {
  if (c.c === '歳' && n === 20) return ['はたち', 'にじゅっさい', 'にじっさい']; // 二十歳 has its own word
  if (n <= 10) return arr(c.units[n]);
  const last = n % 10;
  const tens = n - last;
  if (last === 0) {
    const t = Math.floor(n / 10) % 10;
    // 20, 90, 1990: the tens digit + the reading of ten-and-counter (じゅうねん, じゅっぷん)
    if (t > 0) return arr(c.units[10]).map((r) => (n >= 100 ? numberReading(n - 10 * t) : '') + (t === 1 ? '' : DIGIT[t]) + r);
    // 100, 300, 2000: the counter after ひゃく doubles k/s/t/h sounds (ひゃっぽん, ひゃっかい); after ん, h becomes b (せんぼん)
    const head = numberReading(n);
    const base = (arr((c.compound ?? c.units)[2])[0] ?? '').replace(/^に/, ''); // 二本 にほん → ほん; 人 uses ににん, not ふたり
    if (!base) return [];
    const first = base[0];
    if (/[ひびぴ]ゃく$/.test(head) && /[かきくけこさしすせそたちつてとはひふへほ]/.test(first)) {
      const p: Record<string, string> = { は: 'ぱ', ひ: 'ぴ', ふ: 'ぷ', へ: 'ぺ', ほ: 'ぽ' };
      return [head.slice(0, -1) + 'っ' + (p[first] ?? first) + base.slice(1)];
    }
    if (head.endsWith('ん') && /[はひふへほ]/.test(first)) return [head + ({ は: 'ば', ひ: 'び', ふ: 'ぶ', へ: 'べ', ほ: 'ぼ' } as Record<string, string>)[first] + base.slice(1)];
    if (/[かきくけこさしすせそたちつてとはひふへほ]/.test(first) && !/([ひびぴ]ゃく|ん)$/.test(head)) return []; // unsure: better no reading than a wrong one
    return [head + base];
  }
  const unit = (c.compound ?? c.units)[last];
  return cross([numberReading(tens)], arr(unit));
}

export interface NumberItem { prompt: string; sub: string; accept: string[]; spoken: string; answerDigits?: string; rule: string }
const rnd = (n: number) => Math.floor(Math.random() * n);
const pickN = () => { const r = Math.random(); return r < 0.55 ? 1 + rnd(10) : r < 0.85 ? 11 + rnd(39) : 50 + rnd(50); };

const RULES: Record<string, string> = {
  '本': '1, 6, 8, 10 double the consonant (いっぽん, ろっぽん, はっぽん, じゅっぽん) and h→p; 3 voices it (さんぼん). For 10, じゅっ- is now most common and じっ- is the traditional standard; both are correct.',
  '匹': 'Same pattern as 本: いっぴき, さんびき, ろっぴき, はっぴき.',
  '杯': 'Same pattern as 本: いっぱい, さんばい, ろっぱい.',
  '分': 'ふん becomes ぷん after 1, 3, 4, 6, 8, 10: いっぷん, さんぷん, よんぷん. 10: じゅっぷん is now most common; じっぷん is the traditional standard. 8: はっぷん or はちふん.',
  '階': '3 often voices: さんがい. 1, 6, 8, 10 double: いっかい.',
  '人': '1 and 2 use native words (ひとり, ふたり); 4 is よにん, not よんにん; 7 is しちにん or ななにん.',
  '歳': '20 years old has its own word: はたち (二十歳). 1, 8, 10 double: いっさい, はっさい, じゅっさい. (Often written 才 informally.)',
  'つ': 'Native numbers, only up to 10 (とお); beyond that use Sino-Japanese numbers alone.',
  '年': '4 is よねん; 9 is usually きゅうねん.',
};

export function randomNumberItem(kind?: 'counter' | 'price' | 'date' | 'time' | 'big'): NumberItem {
  const k = kind ?? (['counter', 'counter', 'counter', 'price', 'date', 'time', 'big'] as const)[rnd(7)];
  if (k === 'price') {
    const n = [rnd(9) + 1, (rnd(99) + 1) * 10, (rnd(99) + 1) * 100, rnd(9000) + 1000, (rnd(98) + 2) * 1000 + rnd(10) * 100][rnd(5)];
    const fix = (r: string) => (r.endsWith('よん') ? r.slice(0, -2) + 'よ' : r);
    const rs = numberReadings(n).map((r) => fix(r) + 'えん');
    const r = fix(numberReading(n));
    return { prompt: `${n.toLocaleString('en-US')}円`, sub: 'How do you say this price?', accept: rs, spoken: r + 'えん', answerDigits: String(n), rule: 'Big numbers group by 万 (10,000). Watch 300 さんびゃく, 600 ろっぴゃく, 800 はっぴゃく, 3000 さんぜん, 8000 はっせん. Prices ending in 4 use よ: よえん.' };
  }
  if (k === 'date') {
    const m = 1 + rnd(12), d = 1 + rnd(31);
    const days = [DATES[d], ...(DATE_ALT[d] ? [DATE_ALT[d]] : [])];
    return { prompt: `${m}月${d}日`, sub: 'Read the date', accept: days.map((x) => MONTHS[m] + x), spoken: MONTHS[m] + DATES[d], rule: 'Days 1–10, 14, 20 and 24 use old native readings (ついたち, ふつか… はつか). Months: 4 しがつ, 7 しちがつ, 9 くがつ (never よんがつ/きゅうがつ). For the 17th/19th, しち/く are standard and なな/きゅう are also heard.' };
  }
  if (k === 'time') {
    const h = 1 + rnd(12), m = [0, 5, 10, 15, 20, 30, 45, rnd(59) + 1][rnd(8)];
    const min = COUNTERS.find((c) => c.c === '分')!;
    const mins = m === 0 ? [''] : m === 30 ? [...counterReadings(30, min), 'はん'] : counterReadings(m, min);
    const acc = arr(HOURS[h]).flatMap((hr) => mins.map((x) => hr + x));
    return { prompt: `${h}:${String(m).padStart(2, '0')}`, sub: 'Say the time (〜時〜分)', accept: acc, spoken: acc[0], rule: 'Hours: 4 よじ (not よんじ), 9 くじ (not きゅうじ), 7 しちじ (ななじ is also used, to avoid confusion with いちじ). Minutes follow the ふん/ぷん pattern; :30 can be はん. 10 minutes: じゅっぷん is now most common, じっぷん is the traditional standard.' };
  }
  if (k === 'big') {
    const n = [rnd(90) * 100 + 1000, rnd(900000) + 10000, (rnd(99) + 1) * 10000, rnd(9999) + 1][rnd(4)];
    return { prompt: n.toLocaleString('en-US'), sub: `Read the number (${numberKanji(n)})`, accept: numberReadings(n), spoken: numberReading(n), answerDigits: String(n), rule: 'Japanese counts in units of 万 (10,000): 120,000 = 十二万 じゅうにまん. 一 is dropped before 十, 百, 千 but kept before 万 (いちまん). 7 is usually なな in numbers (しち also exists); 4 is よん and 9 きゅう.' };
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

const KNUM: Record<string, number> = { 〇: 0, 零: 0, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 };
const KUNIT: Record<string, number> = { 十: 10, 百: 100, 千: 1000 };
/** Parses 23, ２３, 二十三, 二三 (digit by digit) and 3万; null if it isn't a number. */
export function parseNumber(s: string): number | null {
  const t = s.replace(/[０-９]/g, (d) => String.fromCharCode(d.charCodeAt(0) - 0xfee0)).replace(/,/g, '');
  if (/^\d+$/.test(t)) return Number(t);
  if (!/^[〇零一二三四五六七八九十百千万\d]+$/.test(t)) return null;
  if (/^[〇一二三四五六七八九]+$/.test(t) && t.length > 1) return Number([...t].map((c) => KNUM[c]).join(''));
  let total = 0, section = 0, digit = 0;
  for (const ch of t) {
    if (ch in KNUM) digit = KNUM[ch];
    else if (/\d/.test(ch)) digit = digit * 10 + Number(ch);
    else if (ch in KUNIT) { section += (digit || 1) * KUNIT[ch]; digit = 0; }
    else if (ch === '万') { total += (section + digit || 1) * 10000; section = 0; digit = 0; }
  }
  return total + section + digit;
}

/**
 * Reading of a number + counter as written in a text (三本 → さんぼん, 4日 → よっか, 12月 → じゅうにがつ, 7時 → しちじ).
 * Returns null when the counter isn't one we know the sound changes of.
 */
export function numberPhraseReading(num: string, counter: string): string | null {
  const n = parseNumber(num);
  if (n === null || n > 99999999) return null;
  if (!counter) return numberReading(n);
  if (counter === '日' && n >= 1 && n <= 31) return DATES[n];
  if (counter === '月' && n >= 1 && n <= 12) return MONTHS[n];
  if (counter === 'ヶ月' || counter === 'か月' || counter === 'カ月') return counterReadings(n, KAGETSU)[0];
  // hours: 4 → よ, 9 → く, 7 → しち (also なな)
  const hourStem = (k: number) => (k >= 1 && k <= 12 ? arr(HOURS[k])[0].slice(0, -1) : numberReading(k).replace(/よん$/, 'よ').replace(/きゅう$/, 'く'));
  if (counter === '時' || counter === '時半') return hourStem(n) + 'じ' + (counter === '時半' ? 'はん' : '');
  if (counter === '時間') return hourStem(n) + 'じかん';
  if (counter === '年間') { const y = COUNTERS.find((x) => x.c === '年'); return y ? counterReadings(n, y)[0] + 'かん' : null; }
  if (counter === '円') return numberReading(n).replace(/よん$/, 'よ') + 'えん';
  const c = COUNTERS.find((x) => x.c === counter);
  if (c) return counterReadings(n, c)[0] ?? null;
  // counters with no sound changes
  const plain: Record<string, string> = { 万: 'まん', 億: 'おく', 度: 'ど', 番: 'ばん', 位: 'い', 号: 'ごう', 倍: 'ばい', 秒: 'びょう', 名: 'めい', 円: 'えん' };
  if (plain[counter]) return numberReading(n) + plain[counter];
  return null;
}
const KAGETSU = C('ヶ月', 'months', 99, 'いっかげつ にかげつ さんかげつ よんかげつ ごかげつ ろっかげつ ななかげつ はちかげつ/はっかげつ きゅうかげつ じゅっかげつ/じっかげつ');
