// Turns the morphological analyser's output (IPADIC units: 食べ・られ・ませ・ん・でし・た) into
// learner-sized words (食べられませんでした = 食べる + potential/passive + polite + negative + past),
// with readings, the dictionary form, and the matching JMdict entries.
// Pure functions: used by the parser worker, and testable in Node.
import { toHiragana } from 'wanakana';
import { numberPhraseReading, parseNumber } from './numbers';

/** One analyser token: surface and IPADIC details [pos1, pos2, pos3, pos4, conjType, conjForm, base, reading, pronunciation]. */
export interface RawTok { s: string; d: string[] }

/** A JMdict entry: [id36, forms ("a|b#hidden"), readings, frequency band per reading ("5|99": 1 = most frequent … 99 = rare), senses [pos, glosses, marks], JLPT level or 0]. */
export type JmRow = [string, string, string, string, [string, string, string][], number];
export interface JmEntry { id: string; forms: string[]; readings: string[]; ranks: number[]; jlpt: number; senses: { pos: string; gloss: string; marks: string }[] }

export interface Dict { rows: JmRow[]; byForm: Map<string, number[]>; byKana: Map<string, number[]> }

export function buildDict(rows: JmRow[]): Dict {
  const byForm = new Map<string, number[]>(), byKana = new Map<string, number[]>();
  const add = (m: Map<string, number[]>, k: string, i: number) => { const l = m.get(k); if (l) { if (l[l.length - 1] !== i) l.push(i); } else m.set(k, [i]); };
  rows.forEach((r, i) => {
    for (const f of r[1].split(/[|#]/)) if (f) add(byForm, f, i);
    for (const k of r[2].split('|')) if (k) add(byKana, k, i);
  });
  return { rows, byForm, byKana };
}

export function entryAt(d: Dict, i: number): JmEntry {
  const [id, f, r, ranks, s, jlpt] = d.rows[i];
  return { id, forms: f.split('#')[0].split('|').filter(Boolean), readings: r.split('|'), ranks: ranks.split('|').map(Number), jlpt, senses: s.map(([pos, gloss, marks]) => ({ pos, gloss, marks })) };
}

export type WordKind = 'word' | 'particle' | 'name' | 'number' | 'symbol' | 'other';
export interface MWord {
  start: number; end: number; text: string;
  reading?: string; // hiragana reading of the text (absent when unknown)
  base: string; // dictionary form
  pos: string; // IPADIC part of speech of the head
  kind: WordKind;
  form?: string; // what was done to the dictionary form, e.g. "polite + negative + past"
  nameType?: string;
  entries: JmEntry[]; // best match first
}

const hira = (k: string) => (k && k !== '*' ? toHiragana(k, { passRomaji: true }) : '');
const isKanji = (s: string) => /[一-龯㐀-䶿々]/.test(s);

/** Labels for what each attached piece adds. */
function label(t: RawTok): string | null {
  const [p1, p2, , , type, cf, base] = t.d;
  if (p1 === '助動詞') {
    if (base === 'ます') return 'polite';
    if (base === 'た' || (base === 'だ' && type === '特殊・タ')) return cf === '仮定形' ? 'conditional (たら)' : 'past';
    if (base === 'ない') return 'negative';
    if (base === 'ぬ') return t.s === 'ず' || t.s === 'ずに' ? 'negative ず (without ~ing)' : 'negative (ぬ, literary)';
    if (base === 'ん') return 'negative';
    if (base === 'たい') return 'want to';
    if (base === 'う' || base === 'よう') return 'volitional (let\'s / I will)';
    if (base === 'まい') return 'negative volitional (will not)';
    if (base === 'です') return 'polite';
    if (base === 'たがる') return 'shows wanting';
  }
  if (p1 === '動詞' && p2 === '接尾') {
    if (base === 'れる' || base === 'られる') return 'passive / potential / honorific (れる・られる)';
    if (base === 'せる' || base === 'させる') return 'causative';
    if (base === 'がる') return 'shows feeling (がる)';
  }
  if (p1 === '助詞' && p2 === '接続助詞') {
    if (base === 'て' || base === 'で') return 'て-form';
    if (base === 'ば') return 'conditional (ば)';
  }
  if (p1 === '動詞' && p2 === '非自立') {
    const AUX: Record<string, string> = {
      いる: '〜ている: ongoing action or resulting state', しまう: '〜てしまう: completely / unfortunately', ちゃう: '〜ちゃう: casual 〜てしまう', じゃう: '〜じゃう: casual 〜でしまう',
      おく: '〜ておく: in advance / leave as is', とく: '〜とく: casual 〜ておく', みる: '〜てみる: try doing', ある: '〜てある: done and left that way', いく: '〜ていく: continuing on / going away',
      くる: '〜てくる: coming toward / beginning', あげる: '〜てあげる: for someone', やる: '〜てやる: for someone (blunt)', くれる: '〜てくれる: someone does for me', もらう: '〜てもらう: get someone to do',
      くださる: '〜てください / くださる: please (do for me)', いただく: '〜ていただく: humbly receive the favour', すぎる: '〜すぎる: too much', 始める: '〜始める: start to', だす: '〜出す: burst out / start',
      出す: '〜出す: burst out / start', 続ける: '〜続ける: keep on', 終わる: '〜終わる: finish', 終える: '〜終える: finish', 合う: '〜合う: each other', 直す: '〜直す: redo', 込む: '〜込む: into / thoroughly',
      いらっしゃる: '〜ていらっしゃる: honorific 〜ている', おる: '〜ておる: humble 〜ている', なる: 'なる (become) / 〜ならない', できる: 'can',
    };
    return AUX[base] ?? `+ ${base}`;
  }
  if (p1 === '形容詞' && (p2 === '非自立' || p2 === '接尾')) {
    const A: Record<string, string> = { やすい: 'easy to ~', にくい: 'hard to ~', づらい: 'hard to ~ (unpleasant)', ない: 'negative', ほしい: '〜てほしい: want someone to', よい: 'may / good to', いい: 'may / good to', っぽい: '-ish', らしい: '-like' };
    return A[base] ?? `+ ${base}`;
  }
  return null;
}

/** Whether token t continues the inflected word w (auxiliaries, endings, helper verbs). */
function attaches(w: Building, t: RawTok): boolean {
  const [p1, p2, , , , , base] = t.d;
  if (!w.inflects) return false;
  const last = w.toks[w.toks.length - 1].d;
  if (p1 === '助動詞') {
    if (['ます', 'た', 'ない', 'ぬ', 'ん', 'たい', 'う', 'よう', 'まい', 'たがる'].includes(base)) return true;
    if (base === 'だ' && t.d[4] === '特殊・タ') return true; // 読んだ
    if (base === 'です') return last[6] === 'ん' || last[6] === 'ない'; // ませんでした, ないです
    return false;
  }
  if (p1 === '動詞' && p2 === '接尾') return true;
  if (p1 === '助詞' && p2 === '接続助詞' && ['て', 'で', 'ば'].includes(base)) return true;
  if (p1 === '動詞' && p2 === '非自立') return last[6] === 'て' || last[6] === 'で' || /^連用/.test(last[5]) || ['ちゃう', 'じゃう', 'とく'].includes(base);
  if (p1 === '形容詞' && (p2 === '非自立' || p2 === '接尾')) return /^連用/.test(last[5]) || last[6] === 'て' || last[6] === 'で';
  return false;
}

interface Building { start: number; toks: RawTok[]; inflects: boolean; base: string; pos: string; prefix?: string; parts: string[] }

const HEAD_FORM: Record<string, string> = { 命令ｅ: 'imperative', 命令ｒｏ: 'imperative', 命令ｙｏ: 'imperative (written)', 命令ｉ: 'imperative / request' };

/** Candidate entries for a dictionary form, best first. */
export function lookup(d: Dict, base: string, opts: { reading?: string; stem?: string; pos?: string } = {}): JmEntry[] {
  const idx = new Set<number>([...(d.byForm.get(base) ?? []), ...(isKanji(base) ? [] : d.byKana.get(base) ?? [])]);
  if (!idx.size) return [];
  const POS: Record<string, RegExp> = { 動詞: /^v|,v/, 形容詞: /adj-i/, 形容動詞: /adj-na/, 副詞: /adv/, 助詞: /prt|conj|aux|cop|exp/, 名詞: /(^|,)(n|pn|n-adv|n-t|adj-no)(,|$)/, 接尾: /suf|n-suf|ctr/, 助数詞: /ctr|suf|n-suf/, 接頭詞: /pref/, 連体詞: /adj-pn/, 感動詞: /int/, 接続詞: /conj/ };
  const posCode = opts.pos ? POS[opts.pos] : undefined;
  const fits = (r: string) => (opts.reading ? r === opts.reading : !!opts.stem && (r.startsWith(opts.stem) || (opts.stem.length >= 2 && r.startsWith(opts.stem.slice(0, -1)) && r.length <= opts.stem.length + 2)));
  const scored = [...idx].map((i) => {
    const e = entryAt(d, i);
    const ri = e.readings.findIndex(fits);
    let score = ri >= 0 ? e.ranks[ri] ?? 99 : Math.min(...e.ranks);
    if (ri >= 0) score -= opts.reading ? 200 : 150;
    else if (opts.reading || opts.stem) score += 50;
    if (e.jlpt) score -= 40 + e.jlpt * 20; // a JLPT word beats a rare homograph, an N5 word an N3 one (なる "become", not 生る "bear fruit")
    if (posCode) score += e.senses.some((s) => posCode.test(s.pos)) ? -60 : 120; // the right part of speech matters most
    const uk = e.senses.some((s) => /\buk\b/.test(s.marks));
    if (!isKanji(base) && uk) score -= 30; // a kana word usually written in kana
    if (!isKanji(base) && e.forms.length && !uk && !e.forms.includes(base)) score += 40;
    if (e.senses.every((s) => /\b(arch|obs|rare)\b/.test(s.marks))) score += 60;
    return { e, score };
  });
  return scored.sort((a, b) => a.score - b.score).slice(0, 4).map((x) => x.e);
}

/** Potential verbs (書ける) aren't JMdict headwords: map back to the godan verb (書く). */
function fromPotential(base: string): string | null {
  const m = base.match(/^(.*)([えけげせてねべめれ])る$/);
  if (!m) return null;
  const map: Record<string, string> = { え: 'う', け: 'く', げ: 'ぐ', せ: 'す', て: 'つ', ね: 'ぬ', べ: 'ぶ', め: 'む', れ: 'る' };
  return m[1] + map[m[2]];
}

export function analyze(raw: RawTok[], d: Dict): MWord[] {
  // 1. group tokens into words
  const groups: Building[] = [];
  let pos = 0;
  for (const t of raw) {
    const start = pos;
    pos += t.s.length;
    const [p1, p2, p3] = t.d;
    const w = groups[groups.length - 1];
    // お茶, ご飯: prefix + noun
    if (w && w.pos === '接頭詞' && w.toks.length === 1 && p1 === '名詞') { w.toks.push(t); w.pos = '名詞'; w.prefix = w.toks[0].s; w.base = w.prefix + (t.d[6] !== '*' ? t.d[6] : t.s); continue; }
    // 勉強 + する
    if (w && w.pos === '名詞' && w.toks.length === 1 && w.toks[0].d[1] === 'サ変接続' && p1 === '動詞' && t.d[6] === 'する') {
      w.toks.push(t); w.inflects = true; w.base = w.toks[0].s + 'する'; w.pos = '動詞'; continue;
    }
    // numbers + counter: 二十三人, 12月, 2026年
    if (w && w.pos === '数') {
      const hasCounter = w.toks.some((x) => x.d[1] !== '数');
      const isCounter = (p2 === '接尾' && p3 === '助数詞') || (p1 === '名詞' && /^(月|日|時|分|秒|年|週間|ヶ月|か月|カ月|時間|年間|時半)$/.test(t.s));
      if (!hasCounter && (p2 === '数' || isCounter)) { w.toks.push(t); continue; }
    }
    if (w && attaches(w, t)) { w.toks.push(t); const l = label(t); if (l) w.parts.push(l); continue; }
    const base = t.d[6] && t.d[6] !== '*' ? t.d[6] : t.s;
    groups.push({
      start, toks: [t], base, parts: [],
      pos: p1 === '名詞' && p2 === '数' ? '数' : p1 === '名詞' && p2 === '形容動詞語幹' ? '形容動詞' : p1,
      inflects: p1 === '動詞' || p1 === '形容詞' || (p1 === '助動詞' && ['ない', 'たい', 'ます'].includes(base)),
    });
  }

  // 2. words with readings, forms and entries
  const words: MWord[] = groups.map((g) => {
    const text = g.toks.map((t) => t.s).join('');
    const known = g.toks.every((t) => t.d[7] && t.d[7] !== '*');
    let reading = known ? g.toks.map((t) => hira(t.d[7])).join('') : undefined;
    const head = g.toks[0].d;
    const w: MWord = { start: g.start, end: g.start + text.length, text, reading, base: g.base, pos: g.pos, kind: 'word', entries: [] };
    if (head[0] === '記号' || !/[ぁ-ゖァ-ヺ一-龯㐀-䶿々0-9０-９]/.test(text)) { w.kind = 'symbol'; return w; }
    if (g.pos === '数') {
      w.kind = 'number';
      const numText = g.toks.filter((t) => t.d[1] === '数').map((t) => t.s).join('');
      const counter = g.toks.filter((t) => t.d[1] !== '数').map((t) => t.s).join('');
      const r = numberPhraseReading(numText, counter);
      w.reading = r ?? (parseNumber(numText) !== null && !counter ? undefined : reading);
      if (counter) w.entries = lookup(d, counter, { pos: '助数詞' }).slice(0, 2);
      w.form = counter ? `number + counter ${counter}` : 'number';
      return w;
    }
    if (head[0] === '助詞' || (head[0] === '助動詞' && !g.inflects) || (head[0] === '名詞' && head[1] === '特殊')) {
      w.kind = 'particle';
      w.entries = lookup(d, g.base, { reading: hira(head[7]), pos: '助詞' }).slice(0, 2);
      return w;
    }
    if (head[1] === '固有名詞') {
      w.kind = 'name';
      w.nameType = head[2] === '人名' ? (head[3] === '姓' ? 'surname' : head[3] === '名' ? 'given name' : "person's name") : head[2] === '地域' ? 'place name' : head[2] === '組織' ? 'organisation' : 'name';
    }
    // dictionary lookup
    const stem = hira(head[7]);
    if (g.inflects) {
      w.entries = lookup(d, g.base, { stem: g.base.endsWith('する') && g.toks.length > 1 && g.toks[0].d[1] === 'サ変接続' ? hira(g.toks[0].d[7]) + 'する' : stem, pos: g.pos });
      if (g.base.endsWith('する') && g.toks[0].d[1] === 'サ変接続') {
        // 勉強する is listed as 勉強 (vs)
        if (!w.entries.length) w.entries = lookup(d, g.toks[0].s, { reading: hira(g.toks[0].d[7]), pos: '名詞' });
      }
      if (!w.entries.length && head[0] === '動詞') {
        const godan = fromPotential(g.base);
        if (godan) { const e = lookup(d, godan, { stem: stem.slice(0, -1), pos: '動詞' }); if (e.length) { w.entries = e; w.base = godan; g.parts.unshift('potential (can ~)'); } }
      }
      // おかけする, お待ちする, ご説明する: humble お/ご + verb stem + する
      if (!w.entries.length && /^[おご御].+する$/.test(g.base)) {
        const stem = g.base.slice(1, -2);
        const godan: Record<string, string> = { い: 'う', き: 'く', ぎ: 'ぐ', し: 'す', ち: 'つ', に: 'ぬ', び: 'ぶ', み: 'む', り: 'る' };
        for (const cand of [...(godan[stem.slice(-1)] ? [stem.slice(0, -1) + godan[stem.slice(-1)]] : []), stem + 'る', stem + 'する', stem]) {
          const e = lookup(d, cand, {});
          if (e.length) { w.entries = e; w.base = cand; g.parts.unshift('humble お〜する (I do it for you)'); break; }
        }
      }
      if (!w.entries.length) w.entries = lookup(d, text, { reading }); // set expressions (ほかならない)
    } else {
      w.entries = lookup(d, g.base, { reading: reading, pos: head[1] === '接尾' ? '接尾' : g.pos === '接頭詞' ? '接頭詞' : g.pos });
      if (!w.entries.length && g.prefix) w.entries = lookup(d, g.base.slice(g.prefix.length), { pos: '名詞' });
      // お待ち, おかけ, お忙しい, お許し: IPADIC keeps the polite prefix as part of one word; look up the word behind it
      if (!w.entries.length && /^[おご御][^ぁ-ゖ]?/.test(text) && text.length > 2) {
        const rest = text.slice(1);
        const godan: Record<string, string> = { い: 'う', き: 'く', ぎ: 'ぐ', し: 'す', ち: 'つ', に: 'ぬ', び: 'ぶ', み: 'む', り: 'る' };
        const verbs = [...(godan[rest.slice(-1)] ? [rest.slice(0, -1) + godan[rest.slice(-1)]] : []), rest + 'る'];
        for (const [cand, pos] of [...verbs.map((v) => [v, '動詞'] as const), [rest, undefined] as const]) {
          const e = lookup(d, cand, { pos }).filter((x) => !pos || x.senses.some((s) => /^v|,v/.test(s.pos)));
          if (e.length) { w.entries = e; w.base = cand; w.form = pos ? 'honorific / humble お〜 (お待ちください "please wait")' : 'polite prefix お/ご'; break; }
        }
      }
      // 堂々たる, 確固たる: literary たる-adjectives are listed without たる
      if (!w.entries.length && /たる$/.test(text)) { const e = lookup(d, text.slice(0, -2), {}); if (e.length) { w.entries = e; w.base = text.slice(0, -2); w.form = '〜たる: literary adjective before a noun'; } }
      if (!w.entries.length && text !== g.base) w.entries = lookup(d, text, { reading });
    }
    // describe the form
    const parts = g.parts.filter((p, i) => p !== g.parts[i - 1] && !(p === 'polite' && g.parts.indexOf('polite') < i));
    const hf = HEAD_FORM[head[5]];
    if (hf && g.toks.length === 1) parts.unshift(hf);
    if (g.toks.length === 1 && head[0] === '動詞' && /^連用/.test(head[5]) && text !== g.base) parts.unshift('ます-stem (連用形)');
    if (g.toks.length === 1 && head[0] === '形容詞' && head[5] === '連用テ接続') parts.unshift('adverb / linking form (く)');
    if (head[0] === '動詞' && head[5] === '仮定形' && !parts.length) parts.unshift('conditional stem');
    if (parts.length) w.form = parts.join(' + ');
    return w;
  });

  // standalone nouns IPADIC tends to misread (checked against hand-written furigana)
  const NOUN_FIX: Record<string, [string, string]> = { 間: ['ま', 'あいだ'], 日本: ['にっぽん', 'にほん'], 日本人: ['にっぽんじん', 'にほんじん'], 日本語: ['にっぽんご', 'にほんご'], 事: ['ごと', 'こと'], 大勢: ['たいせい', 'おおぜい'], 下: ['か', 'した'], 一日中: ['いちにちちゅう', 'いちにちじゅう'], 出: ['しゅつ', 'で'], 夜中: ['やちゅう', 'よなか'], 朝型: ['ちょうがた', 'あさがた'] };
  for (const w of words) { const f = NOUN_FIX[w.text]; if (f && w.reading === f[0] && w.kind === 'word') w.reading = f[1]; }
  // 何 is なん before だ/です/で/の/と/に and counters (何ですか, 何の, 何人), なに elsewhere (何を, 何が, 何も); IPADIC often says なに
  words.forEach((w, i) => {
    if (w.text !== '何' || w.reading !== 'なに') return;
    const next = words[i + 1];
    if (next && (/^(だ|で|の|と|なの|なん)/.test(next.text) || next.kind === 'number' || next.pos === '名詞' && /^[時分日年月回人本枚個杯歳階週]/.test(next.text))) w.reading = 'なん';
  });

  // 3. compound nouns that JMdict lists as one word (日本 + 語 → 日本語 when the analyser splits them)
  const out: MWord[] = [];
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    let merged: MWord | null = null;
    if (w.kind === 'word' || w.kind === 'name') {
      for (let j = Math.min(words.length, i + 4); j >= i + 2 && !merged; j--) {
        const span = words.slice(i, j);
        if (span.some((x) => (x.kind !== 'word' && x.kind !== 'name') || (x.pos !== '名詞' && x.pos !== '形容動詞') || x.form)) continue;
        const text = span.map((x) => x.text).join('');
        const cands = d.byForm.get(text);
        if (!cands?.length) continue;
        const concat = span.every((x) => x.reading) ? span.map((x) => x.reading).join('') : undefined;
        const entries = lookup(d, text, { reading: concat, pos: '名詞' });
        // the entry's own reading is right even when the parts' readings miss a sound change (本棚 ほんだな)
        const reading = entries[0]?.readings.find((r) => r === concat) ?? entries[0]?.readings[0] ?? concat;
        merged = { start: w.start, end: span[span.length - 1].end, text, reading, base: text, pos: '名詞', kind: 'word', entries };
        i = j - 1;
      }
    }
    out.push(merged ?? w);
  }
  return out;
}

/** Readings for display: hiragana, with katakana words left as they are. */
export const isKatakanaWord = (s: string) => /^[ァ-ヺー・]+$/.test(s);
