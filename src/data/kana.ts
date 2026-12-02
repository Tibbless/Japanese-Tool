// Kana tables, grouped into the lessons of the Foundations stage.
export interface KanaChar { kana: string; romaji: string; alt?: string[] }
export interface KanaGroup { id: string; script: 'hiragana' | 'katakana'; title: string; chars: KanaChar[] }

const H = (s: string) =>
  s.split(' ').map((p) => {
    const [kana, romaji, ...alt] = p.split(':');
    return { kana, romaji, alt: alt.length ? alt : undefined };
  });

const HIRAGANA: [string, string, string][] = [
  ['h1', 'Vowels & K-row', 'あ:a い:i う:u え:e お:o か:ka き:ki く:ku け:ke こ:ko'],
  ['h2', 'S-row & T-row', 'さ:sa し:shi:si す:su せ:se そ:so た:ta ち:chi:ti つ:tsu:tu て:te と:to'],
  ['h3', 'N-row & H-row', 'な:na に:ni ぬ:nu ね:ne の:no は:ha ひ:hi ふ:fu:hu へ:he ほ:ho'],
  ['h4', 'M, Y, R, W rows & ん', 'ま:ma み:mi む:mu め:me も:mo や:ya ゆ:yu よ:yo ら:ra り:ri る:ru れ:re ろ:ro わ:wa を:wo:o ん:n:nn'],
  ['h5', 'Dakuten & handakuten', 'が:ga ぎ:gi ぐ:gu げ:ge ご:go ざ:za じ:ji:zi ず:zu ぜ:ze ぞ:zo だ:da ぢ:ji:di づ:zu:du で:de ど:do ば:ba び:bi ぶ:bu べ:be ぼ:bo ぱ:pa ぴ:pi ぷ:pu ぺ:pe ぽ:po'],
  ['h6', 'Combinations (yōon)', 'きゃ:kya きゅ:kyu きょ:kyo しゃ:sha:sya しゅ:shu:syu しょ:sho:syo ちゃ:cha:tya ちゅ:chu:tyu ちょ:cho:tyo にゃ:nya にゅ:nyu にょ:nyo ひゃ:hya ひゅ:hyu ひょ:hyo みゃ:mya みゅ:myu みょ:myo りゃ:rya りゅ:ryu りょ:ryo ぎゃ:gya ぎゅ:gyu ぎょ:gyo じゃ:ja:zya じゅ:ju:zyu じょ:jo:zyo びゃ:bya びゅ:byu びょ:byo ぴゃ:pya ぴゅ:pyu ぴょ:pyo'],
];

const toKata = (s: string) => s.replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));

export const KANA_GROUPS: KanaGroup[] = [
  ...HIRAGANA.map(([id, title, s]) => ({ id, script: 'hiragana' as const, title, chars: H(s) })),
  ...HIRAGANA.map(([id, title, s]) => ({
    id: id.replace('h', 'k'),
    script: 'katakana' as const,
    title,
    chars: H(s).map((c) => ({ ...c, kana: toKata(c.kana) })),
  })),
  {
    id: 'k7',
    script: 'katakana',
    title: 'Extended katakana (loanwords)',
    chars: H('ー:- ファ:fa フィ:fi フェ:fe フォ:fo ティ:ti ディ:di トゥ:tu ドゥ:du ウィ:wi ウェ:we ウォ:wo ヴ:vu シェ:she ジェ:je チェ:che'),
  },
];

export const ALL_KANA: KanaChar[] = KANA_GROUPS.flatMap((g) => g.chars);
export const kanaById = new Map(ALL_KANA.map((k) => [k.kana, k]));
