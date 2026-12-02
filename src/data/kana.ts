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
    chars: H('ファ:fa フィ:fi フェ:fe フォ:fo ティ:ti:thi ディ:di:dhi トゥ:tu:twu ドゥ:du:dwu ウィ:wi ウェ:we ウォ:wo:who ヴ:vu:bu シェ:she ジェ:je チェ:che'),
  },
];

export const ALL_KANA: KanaChar[] = KANA_GROUPS.flatMap((g) => g.chars);
export const kanaById = new Map(ALL_KANA.map((k) => [k.kana, k]));

// Each kana descends from a kanji used for its sound (man'yōgana). Hiragana are cursive simplifications
// of the whole kanji; katakana are usually one fragment of it, which is why katakana look angular.
const H_ORIGIN = 'あ安い以う宇え衣お於か加き幾く久け計こ己さ左し之す寸せ世そ曽た太ち知つ川て天と止な奈に仁ぬ奴ね祢の乃は波ひ比ふ不へ部ほ保ま末み美む武め女も毛や也ゆ由よ与ら良り利る留れ礼ろ呂わ和を遠ん无';
const K_ORIGIN = 'ア阿イ伊ウ宇エ江オ於カ加キ幾ク久ケ介コ己サ散シ之ス須セ世ソ曽タ多チ千ツ川テ天ト止ナ奈ニ仁ヌ奴ネ祢ノ乃ハ八ヒ比フ不ヘ部ホ保マ末ミ三ム牟メ女モ毛ヤ也ユ由ヨ與ラ良リ利ル流レ礼ロ呂ワ和ヲ乎';
const pairs = (s: string) => new Map([...s].reduce<[string, string][]>((a, c, i, arr) => (i % 2 ? a : [...a, [c, arr[i + 1]]]), []));
export const KANA_ORIGIN = new Map([...pairs(H_ORIGIN), ...pairs(K_ORIGIN)]);

/** Memory hooks for the basic hiragana (and the katakana that are easy to mix up). */
export const KANA_HINT: Record<string, string> = {
  あ: 'An Apple with a stem and a cross through it; "Ah!" you say when you bite it.', い: 'Two Eels side by side: "ii".', う: 'A face with an "Oo" mouth and a little hat.',
  え: 'An Exotic bird with a feather on its head.', お: 'A golfer swinging: "Oh!" (the ball is the dot).', か: 'A Karate chop with a sweat drop: "Ka!".',
  き: 'A Key with two teeth.', く: 'A Cuckoo bird\'s open beak: "ku".', け: 'A Keg with a tap.', こ: 'Two Koi fish swimming.',
  さ: 'A Samurai with a sword on his back.', し: 'A fishhook catching a SHeep.', す: 'A Swing with a loop.', せ: 'A Sailor\'s mouth with a fang: "say".',
  そ: 'A zig-zag Sewing thread.', た: 'ta: looks like the letters t and a.', ち: 'A Cheerleader with a pom-pom: "chi!". (Compare さ, which faces the other way.)', つ: 'A Tsunami wave.',
  て: 'A Tennis player\'s arm.', と: 'A Toe with a splinter.', な: 'A Nun praying at a cross.', に: 'A Knee (ni) next to a line.',
  ぬ: 'Noodles twirled on chopsticks.', ね: 'A Nest with a cat (ねこ) curled up, tail at the end.', の: 'A "No" sign: a circle with a slash.', は: 'A Ha-ha: a laughing face with an H.',
  ひ: 'A big smiling Hee-hee mouth.', ふ: 'Mount Fuji with a cloud.', へ: 'A Hill (he).', ほ: 'A Ho-ho Santa with a chimney.',
  ま: 'A Mama with a baby on her back.', み: 'The number 21 (Me, 21!).', む: 'A cow saying "Moo" with a tail.', め: 'An Eye (め = eye) with a swirl.',
  も: 'A fishhook with More bait.', や: 'A Yak with horns.', ゆ: 'A fish hook making a U-turn: "yu".', よ: 'A Yo-yo on a string.', ら: 'A Rabbit with one ear up.',
  り: 'Reeds swaying in water.', る: 'A Loop with a curl: "ru" has a loop, unlike ろ.', れ: 'A man kneeling, Reaching out.', ろ: 'A Road with no loop (compare る).',
  わ: 'A Wasp; ね has a loop, わ doesn\'t.', を: 'A man going "WOah" as he falls off a cliff. Used only as the object particle, and pronounced お today (some speakers say "wo" when singing or speaking very carefully).', ん: 'The letter n written in cursive.',
  シ: 'shi: strokes go up from the left, like a smile (compare ツ).', ツ: 'tsu: strokes come down from the top, like a waterfall (compare シ).',
  ソ: 'so: the long stroke falls from top right down (compare ン).', ン: 'n: the long stroke sweeps up from the bottom (compare ソ).',
  ク: 'ku: like the first part of 久.', ケ: 'ke: like a K leaning.', ヌ: 'nu: chopsticks crossing, like ス with a dash.', ス: 'su: a man running (compare ヌ).',
  ワ: 'wa: wider and flatter than ウ, no top stroke.', ウ: 'u: has a little top stroke (compare ワ).', ロ: 'ro: a square, like the kanji 口 (mouth).', ル: 'ru: two legs.',
};
