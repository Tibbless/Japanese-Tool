// Conjugation engine driven by JMdict's part-of-speech classes (v1, v5k, vs-i, adj-i …).
// Works on the written form and the reading in parallel, so 書く → 書きます / かきます.

export interface ConjForm { key: string; label: string; level: number; text: string; kana: string; rule: string }
export interface Conjugation { kind: 'godan' | 'ichidan' | 'suru' | 'kuru' | 'i-adj' | 'na-adj'; label: string; note: string; forms: ConjForm[] }

const ROW: Record<string, string[]> = {
  う: ['わ', 'い', 'う', 'え', 'お'], く: ['か', 'き', 'く', 'け', 'こ'], ぐ: ['が', 'ぎ', 'ぐ', 'げ', 'ご'],
  す: ['さ', 'し', 'す', 'せ', 'そ'], つ: ['た', 'ち', 'つ', 'て', 'と'], ぬ: ['な', 'に', 'ぬ', 'ね', 'の'],
  ぶ: ['ば', 'び', 'ぶ', 'べ', 'ぼ'], む: ['ま', 'み', 'む', 'め', 'も'], る: ['ら', 'り', 'る', 'れ', 'ろ'],
};
const TE: Record<string, string> = { う: 'って', つ: 'って', る: 'って', く: 'いて', ぐ: 'いで', す: 'して', ぬ: 'んで', ぶ: 'んで', む: 'んで' };

/** Form definitions: label, JLPT level where it's taught, and the rule shown after a drill answer. */
const VERB_FORMS: [key: string, label: string, level: number][] = [
  ['masu', 'polite (ます)', 5], ['masen', 'polite negative (ません)', 5], ['mashita', 'polite past (ました)', 5],
  ['masendeshita', 'polite past negative (ませんでした)', 5], ['mashou', "polite volitional: let's (ましょう)", 5],
  ['nai', 'plain negative (ない)', 5], ['ta', 'plain past (た)', 5], ['nakatta', 'plain past negative (なかった)', 5],
  ['te', 'て-form', 5], ['tai', 'want to (たい)', 5], ['potential', 'potential: can (られる/える)', 4],
  ['volitional', "plain volitional: let's / I will (よう/おう)", 4], ['ba', 'conditional ば', 4], ['tara', 'conditional たら', 4],
  ['imperative', 'imperative (command)', 4], ['prohibitive', "prohibitive: don't (な)", 4], ['passive', 'passive (られる/れる)', 4],
  ['causative', 'causative: make/let (させる/せる)', 4], ['causpass', 'causative-passive: be made to (させられる)', 3],
];

const GODAN_RULE: Record<string, string> = {
  masu: 'Godan: final -u → -i, then add ます (書く → 書き + ます).', masen: 'Godan: -u → -i + ません.', mashita: 'Godan: -u → -i + ました.',
  masendeshita: 'Godan: -u → -i + ませんでした.', mashou: 'Godan: -u → -i + ましょう.',
  nai: 'Godan: final -u → -a, then ない. Verbs ending in う use わ, not あ (買う → 買わない).',
  ta: 'Same sound change as the て-form, with た/だ instead of て/で.', nakatta: 'Negative ない → なかった (ない conjugates like an い-adjective).',
  te: 'Godan て-form sound changes: う/つ/る → って, ぬ/ぶ/む → んで, く → いて, ぐ → いで, す → して. Exception: 行く → 行って.',
  tai: 'Godan: -u → -i + たい. Conjugates like an い-adjective (たくない, たかった).',
  potential: 'Godan: final -u → -e, then る (書く → 書ける). The result is an ichidan verb.',
  volitional: 'Godan: final -u → -o, then う (書く → 書こう).', ba: 'Godan: final -u → -e, then ば (書く → 書けば).',
  tara: 'Past (た) + ら.', imperative: 'Godan: final -u → -e (書く → 書け). Blunt; mostly heard in sports, signs and rough speech.',
  prohibitive: 'Dictionary form + な. Very blunt ("Don\'t ~!").', passive: 'Godan: -u → -a, then れる (書く → 書かれる).',
  causative: 'Godan: -u → -a, then せる (書く → 書かせる). A shorter colloquial form exists too: 書かす.', causpass: 'Godan: -u → -a, then せられる. In speech the shorter される is more common (書かされる, 待たされる), except for verbs ending in す (話させられる only).',
};
const ICHIDAN_RULE: Record<string, string> = {
  masu: 'Ichidan: drop る, add ます.', masen: 'Ichidan: drop る, add ません.', mashita: 'Ichidan: drop る, add ました.',
  masendeshita: 'Ichidan: drop る, add ませんでした.', mashou: 'Ichidan: drop る, add ましょう.', nai: 'Ichidan: drop る, add ない.',
  ta: 'Ichidan: drop る, add た.', nakatta: 'Ichidan: drop る, add なかった.', te: 'Ichidan: drop る, add て. No sound changes.',
  tai: 'Ichidan: drop る, add たい.', potential: 'Ichidan: drop る, add られる. In casual speech it is very often shortened to れる (ら抜き言葉: 見れる, 食べれる). That is common and widely accepted in speech, but られる remains the standard in writing and formal speech.',
  volitional: 'Ichidan: drop る, add よう.', ba: 'Ichidan: drop る, add れば.', tara: 'Ichidan: drop る, add たら.',
  imperative: 'Ichidan: drop る, add ろ (見ろ). Formal written commands use よ instead (見よ). くれる → くれ.', prohibitive: 'Dictionary form + な.',
  passive: 'Ichidan: drop る, add られる (same as the potential; context tells them apart).', causative: 'Ichidan: drop る, add させる.',
  causpass: 'Ichidan: drop る, add させられる.',
};

const kanaSplit = (w: string, r: string, n: number) => [w.slice(0, w.length - n), r.slice(0, r.length - n)];

export function conjugate(written: string, reading: string, cls?: string): Conjugation | null {
  if (!cls) return null;
  const w0 = written.replace(/[～〜]/g, '');
  const r0 = reading.replace(/[～〜]/g, '');
  const forms: ConjForm[] = [];
  const add = (key: string, label: string, level: number, textEnd: string, kanaEnd: string, rule: string, ws: string, rs: string) =>
    forms.push({ key, label, level, text: ws + textEnd, kana: rs + kanaEnd, rule });

  // ---- verbs ----
  if (cls.startsWith('v5')) {
    const end = r0[r0.length - 1];
    const row = ROW[end];
    if (!row || w0[w0.length - 1] !== end) return null;
    const [ws, rs] = kanaSplit(w0, r0, 1);
    const [a, i, , e, o] = row;
    let te = TE[end];
    if (cls === 'v5k-s') te = 'って';
    if (cls === 'v5u-s') te = 'うて';
    const ta = te.replace('て', 'た').replace('で', 'だ');
    const iStem = cls === 'v5aru' ? 'い' : i;
    const nai = cls === 'v5r-i' ? null : a + 'ない';
    const map: Record<string, string | null> = {
      masu: iStem + 'ます', masen: iStem + 'ません', mashita: iStem + 'ました', masendeshita: iStem + 'ませんでした', mashou: iStem + 'ましょう',
      nai, ta, nakatta: nai ? a + 'なかった' : null, te, tai: i + 'たい', potential: e + 'る', volitional: o + 'う', ba: e + 'ば', tara: ta + 'ら',
      imperative: cls === 'v5aru' ? 'い' : e, prohibitive: end + 'な', passive: a + 'れる', causative: a + 'せる', causpass: a + 'せられる',
    };
    for (const [key, label, level] of VERB_FORMS) {
      const m = map[key];
      if (m) add(key, label, level, m, m, GODAN_RULE[key], ws, rs);
      else if (cls === 'v5r-i' && key === 'nai') forms.push({ key, label, level, text: 'ない', kana: 'ない', rule: 'ある is irregular: its negative is simply ない.' });
      else if (cls === 'v5r-i' && key === 'nakatta') forms.push({ key, label, level, text: 'なかった', kana: 'なかった', rule: 'ある → なかった.' });
    }
    const trap = end === 'る' && /[いきしちにひみりぎじびぴえけせてねへめれげぜべぺ]る$/.test(r0);
    return {
      kind: 'godan', label: 'Godan verb (う-verb)',
      note: (cls === 'v5k-s' ? '行く is a godan verb with one irregular form: 行って / 行った (not 行いて). ' : '')
        + (cls === 'v5aru' ? 'An honorific verb: its ます form and command use い (いらっしゃいます, いらっしゃい). ' : '')
        + (cls === 'v5r-i' ? 'ある is godan, except that its negative is ない. ' : '')
        + (trap ? 'Trap: it ends in -iru/-eru like an ichidan verb, but it is godan. Remember it with its ない form: ' + (map.nai ? ws + map.nai : '') + '.' : 'Its ending changes through the vowel row of its last kana (あ・い・う・え・お), which is where the name godan "five rows" comes from.'),
      forms,
    };
  }
  if (cls === 'v1' || cls === 'v1-s') {
    if (!r0.endsWith('る') || !w0.endsWith('る')) return null;
    const [ws, rs] = kanaSplit(w0, r0, 1);
    const map: Record<string, string> = {
      masu: 'ます', masen: 'ません', mashita: 'ました', masendeshita: 'ませんでした', mashou: 'ましょう', nai: 'ない', ta: 'た', nakatta: 'なかった',
      te: 'て', tai: 'たい', potential: 'られる', volitional: 'よう', ba: 'れば', tara: 'たら', imperative: cls === 'v1-s' ? '' : 'ろ', prohibitive: 'るな',
      passive: 'られる', causative: 'させる', causpass: 'させられる',
    };
    for (const [key, label, level] of VERB_FORMS) add(key, label, level, map[key], map[key], ICHIDAN_RULE[key], ws, rs);
    return { kind: 'ichidan', label: 'Ichidan verb (る-verb)', note: 'The stem never changes: drop る and attach the ending. Ichidan means "one row": only one vowel appears before the ending.', forms };
  }
  if (cls === 'vk') {
    const ws = w0.endsWith('来る') ? w0.slice(0, -2) : w0.slice(0, -2);
    const rs = r0.slice(0, -2);
    const kanji = w0.includes('来');
    const map: Record<string, string> = {
      masu: 'きます', masen: 'きません', mashita: 'きました', masendeshita: 'きませんでした', mashou: 'きましょう', nai: 'こない', ta: 'きた',
      nakatta: 'こなかった', te: 'きて', tai: 'きたい', potential: 'こられる', volitional: 'こよう', ba: 'くれば', tara: 'きたら',
      imperative: 'こい', prohibitive: 'くるな', passive: 'こられる', causative: 'こさせる', causpass: 'こさせられる',
    };
    for (const [key, label, level] of VERB_FORMS) {
      const k = map[key];
      add(key, label, level, kanji ? '来' + k.slice(1) : k, k, key === 'potential' ? '来る → こられる (standard). Casual speech often drops ら: これる.' : '来る is irregular: its vowel shifts between き, こ and く (きます, こない, くれば). The kanji 来 stays; only its reading changes.', ws, rs);
    }
    return { kind: 'kuru', label: 'Irregular verb (来る)', note: 'One of only two truly irregular verbs. The written 来 never changes, but it is read き, こ or く depending on the form.', forms };
  }
  if (cls === 'vs-i' || cls === 'vs-s' || cls === 'vs-c' || cls === 'vs') {
    let ws = w0, rs = r0;
    if (ws.endsWith('する')) ws = ws.slice(0, -2);
    if (rs.endsWith('する')) rs = rs.slice(0, -2);
    if (cls === 'vs-s' && !w0.endsWith('する')) return null;
    const map: Record<string, string> = {
      masu: 'します', masen: 'しません', mashita: 'しました', masendeshita: 'しませんでした', mashou: 'しましょう', nai: 'しない', ta: 'した',
      nakatta: 'しなかった', te: 'して', tai: 'したい', potential: 'できる', volitional: 'しよう', ba: 'すれば', tara: 'したら', imperative: 'しろ',
      prohibitive: 'するな', passive: 'される', causative: 'させる', causpass: 'させられる',
    };
    for (const [key, label, level] of VERB_FORMS) {
      add(key, label, level, map[key], map[key], key === 'potential' ? 'する has no regular potential; it uses the separate verb できる.' : key === 'imperative' ? 'しろ in speech; formal written instructions use せよ (e.g. on exam papers: 答えよ, 説明せよ).' : 'する is irregular: し・す・さ・せ appear in different forms (します, すれば, させる).', ws, rs);
    }
    return {
      kind: 'suru', label: cls === 'vs' ? 'Noun that becomes a verb with する' : 'する verb',
      note: cls === 'vs'
        ? `Add する to make it a verb: ${ws}する "to do ${ws}". Thousands of Sino-Japanese nouns work this way (勉強する, 電話する). You can also say ${ws}をする.`
        : cls === 'vs-s' ? 'A する verb with a one-kanji stem. These mix in godan-like forms: 愛する also has 愛さない and 愛せる, and the plain する forms (愛しない) are less common for some verbs.' : 'する ("to do") is one of the two irregular verbs. It combines with nouns to form countless verbs.',
      forms,
    };
  }
  // ---- adjectives ----
  if (cls === 'adj-i' || cls === 'adj-ix') {
    if (!r0.endsWith('い') || !w0.endsWith('い')) return null;
    let [ws, rs] = kanaSplit(w0, r0, 1);
    const ii = cls === 'adj-ix';
    if (ii) { ws = w0.slice(0, -2) + 'よ'; rs = r0.slice(0, -2) + 'よ'; }
    const A: [string, string, number, string, string][] = [
      ['negative', 'negative (くない)', 5, 'くない', 'Drop い, add くない.'],
      ['past', 'past (かった)', 5, 'かった', 'Drop い, add かった. Not でした: 楽しかったです, never 楽しいでした.'],
      ['pastneg', 'past negative (くなかった)', 5, 'くなかった', 'Drop い, add くなかった.'],
      ['te', 'て-form (くて)', 5, 'くて', 'Drop い, add くて to link adjectives: 安くておいしい "cheap and tasty".'],
      ['adverb', 'adverb (く)', 5, 'く', 'Drop い, add く: 早い → 早く "early/quickly".'],
      ['ba', 'conditional (ければ)', 4, 'ければ', 'Drop い, add ければ.'],
      ['tara', 'conditional (かったら)', 4, 'かったら', 'Drop い, add かったら.'],
      ['sou', 'looks ~ (そう)', 4, 'そう', 'Drop い, add そう "looks ~". Exceptions: いい → よさそう, ない → なさそう.'],
      ['sa', 'noun: -ness (さ)', 3, 'さ', 'Drop い, add さ to make a noun of degree: 高さ "height".'],
    ];
    forms.push({ key: 'plain', label: 'dictionary form', level: 5, text: w0, kana: r0, rule: '' });
    for (const [key, label, level, end, rule] of A) {
      const e = key === 'sou' && ii ? 'さそう' : end;
      add(key, label, level, e, e, ii ? 'いい conjugates from its older form よい: よくない, よかった.' : rule, ws, rs);
    }
    return { kind: 'i-adj', label: ii ? 'い-adjective (irregular: いい / よい)' : 'い-adjective', note: ii ? 'Only the dictionary form is いい; every other form is built from よい.' : 'い-adjectives conjugate themselves, like verbs: the final い changes. (Historically they were verb-like words; that is why they carry tense.)', forms };
  }
  if (cls === 'adj-na') {
    const ws = w0, rs = r0;
    const A: [string, string, number, string, string][] = [
      ['noun', 'before a noun (な)', 5, 'な', 'な links it to a noun: 静かな町 "a quiet town".'],
      ['plain', 'plain (だ)', 5, 'だ', 'The copula だ / です carries the tense, not the adjective.'],
      ['negative', 'negative (じゃない)', 5, 'じゃない', 'じゃない (casual) or ではない (written).'],
      ['past', 'past (だった)', 5, 'だった', 'だった / でした.'],
      ['pastneg', 'past negative (じゃなかった)', 5, 'じゃなかった', 'じゃなかった / ではなかった.'],
      ['te', 'て-form (で)', 5, 'で', 'で links clauses: 静かできれい "quiet and clean".'],
      ['adverb', 'adverb (に)', 5, 'に', 'に makes an adverb: 静かに "quietly".'],
      ['ba', 'conditional (なら)', 4, 'なら', 'なら "if it is ~".'],
    ];
    for (const [key, label, level, end, rule] of A) add(key, label, level, end, end, rule, ws, rs);
    return { kind: 'na-adj', label: 'な-adjective', note: 'な-adjectives behave like nouns: they never change, and the copula (だ/です) does the conjugating. The な is what is left of なる, the noun-modifying form of the classical copula なり. Many are Sino-Japanese words (便利, 簡単).', forms };
  }
  return null;
}

export const FORM_LABELS = Object.fromEntries(VERB_FORMS.map(([k, l]) => [k, l]));
