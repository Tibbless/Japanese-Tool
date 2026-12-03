// The reader: analyzer → learner words, readings, dictionary matches; numbers; composition checks.
import { describe, it, expect, beforeAll } from 'vitest';
import { getContent, parse } from './helpers';
import type { Content } from '../src/lib/data';
import { lexiconFor, tokenize, fromParsed, vocabFor, knowledge, isContentToken } from '../src/lib/reader';
import { numberPhraseReading, parseNumber, numberReading } from '../src/lib/numbers';
import { reviewComposition, sentences } from '../src/lib/composition';
import { PROMPTS } from '../src/data/compositions';
import { BUILTIN_READINGS } from '../src/data/readings';

let c: Content;
beforeAll(async () => { c = await getContent(); });

const word = async (sentence: string, text: string) => (await parse(sentence)).find((w) => w.text === text);

describe('analyzer words', () => {
  it('groups inflections and names the form', async () => {
    const cases: [string, string, string, RegExp][] = [
      ['彼は会社を辞めさせられた。', '辞めさせられた', '辞める', /causative.*passive.*past/],
      ['何も食べませんでした。', '食べませんでした', '食べる', /polite.*negative.*past/],
      ['本を読んでいます。', '読んでいます', '読む', /て-form.*ている.*polite/],
      ['字が書けます。', '書けます', '書く', /potential/],
      ['食べちゃった。', '食べちゃった', '食べる', /ちゃう.*past/],
      ['何も言わずに帰った。', '言わず', '言う', /without/],
      ['行かなければならない。', '行かなければ', '行く', /negative.*conditional/],
      ['勉強しよう。', '勉強しよう', '勉強する', /volitional/],
    ];
    for (const [s, text, base, form] of cases) {
      const w = await word(s, text);
      expect(w, `${text} in ${s}`).toBeTruthy();
      expect(w!.base, text).toBe(base);
      expect(w!.form ?? '', text).toMatch(form);
      expect(w!.entries.length, `${text} has a dictionary entry`).toBeGreaterThan(0);
    }
  });
  it('reads numbers with counters correctly', async () => {
    for (const [s, text, r] of [['三本のペン', '三本', 'さんぼん'], ['二十三人', '二十三人', 'にじゅうさんにん'], ['2日に', '2日', 'ふつか'], ['12月', '12月', 'じゅうにがつ'], ['3冊', '3冊', 'さんさつ'], ['一人で', '一人', 'ひとり'], ['四人', '四人', 'よにん'], ['六百円', '六百円', 'ろっぴゃくえん']]) {
      const w = await word(s, text);
      expect(w?.reading, s).toBe(r);
    }
  });
  it('picks the common homograph and the right part of speech', async () => {
    expect((await word('大人になる。', 'なる'))?.entries[0].senses[0].gloss).toMatch(/become/);
    expect((await word('猫は好きです。', 'は'))?.kind).toBe('particle');
    expect((await word('田中さんは来ない。', 'さん'))?.entries[0].senses[0].gloss).toMatch(/Mr/);
    expect((await word('何ですか。', '何'))?.reading).toBe('なん');
    expect((await word('何を食べる？', '何'))?.reading).toBe('なに');
    expect((await word('本棚に置く', '本棚'))?.reading).toBe('ほんだな');
    expect((await word('東京へ行く', '東京'))?.kind).toBe('name');
  });
  it('finds a dictionary entry for nearly every word in the graded passages', async () => {
    let n = 0, missing = 0;
    for (const r of BUILTIN_READINGS) for (const p of r.passage.replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1').split(/\n+/)) for (const w of await parse(p)) {
      if (w.kind !== 'word') continue;
      n++;
      if (!w.entries.length) missing++;
    }
    expect(n).toBeGreaterThan(300);
    expect(missing / n).toBeLessThan(0.01);
  });
});

describe('reader tokens', () => {
  it('keep the hand-checked furigana of marked text, never ending inside a marked word', async () => {
    const marked = '{七時半|しちじはん}に{家|いえ}を{出|で}て、{電車|でんしゃ}で{会社|かいしゃ}へ{行|い}きます。';
    const plain = marked.replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1');
    const toks = fromParsed(lexiconFor(c), marked, await parse(plain));
    expect(toks.map((t) => t.text).join('')).toBe(plain);
    expect(toks.find((t) => t.text.startsWith('七時半'))?.reading).toBe('しちじはん');
    expect(toks.find((t) => t.text === '行きます')?.vocab?.w).toBe('行く');
  });
  it('link analyzer words to the study list by spelling and reading', async () => {
    const lex = lexiconFor(c);
    for (const [s, text, id] of [['毎朝起きます', '起きます', '起きる|おきる'], ['映画を見た', '見た', '見る|みる'], ['大人になる', 'なる', 'なる|なる']]) {
      const w = (await parse(s)).find((x) => x.text === text)!;
      expect(vocabFor(lex, w)?.id, text).toBe(id);
    }
  });
  it('the word-list tokenizer (used while the parser loads) handles everyday sentences', () => {
    const toks = tokenize(lexiconFor(c), '昨日、友達と映画を見に行きました。とても面白かったです。');
    const text = (t: string) => toks.find((x) => x.text === t);
    expect(text('行きました')?.base).toBe('行く');
    expect(text('面白かった')?.base).toBe('面白い');
    expect(text('とても')?.vocab).toBeTruthy();
    expect(toks.filter((t) => isContentToken(t)).length).toBeGreaterThan(4);
  });
  it('knowledge counts names as known and particles not at all', async () => {
    const toks = fromParsed(lexiconFor(c), '田中さんは本を読む。', await parse('田中さんは本を読む。'));
    const k = knowledge({});
    expect(k.statusOf(toks.find((t) => t.text === '田中')!)).toBe('known');
    expect(isContentToken(toks.find((t) => t.text === 'は')!)).toBe(false);
  });
});

describe('numbers', () => {
  it('parses and reads numbers and counters with their sound changes', () => {
    expect(parseNumber('二千二十六')).toBe(2026);
    expect(parseNumber('３万')).toBe(30000);
    expect(numberReading(600)).toBe('ろっぴゃく');
    expect(numberReading(3000)).toBe('さんぜん');
    expect(numberReading(8000)).toBe('はっせん');
    const cases: [string, string, string][] = [['3', '本', 'さんぼん'], ['1', '人', 'ひとり'], ['4', '日', 'よっか'], ['20', '日', 'はつか'], ['4', '月', 'しがつ'], ['9', '時', 'くじ'], ['4', '時間', 'よじかん'], ['14', '時', 'じゅうよじ'], ['4', '年間', 'よねんかん'], ['3', 'ヶ月', 'さんかげつ'], ['10', '分', 'じゅっぷん'], ['1', '回', 'いっかい'], ['8', '本', 'はっぽん'], ['3', '匹', 'さんびき'], ['6', '杯', 'ろっぱい']];
    for (const [n, k, r] of cases) expect(numberPhraseReading(n, k), `${n}${k}`).toBe(r);
    const big: [string, string, string | null][] = [['１９９０', '年', 'せんきゅうひゃくきゅうじゅうねん'], ['2020', '年', 'にせんにじゅうねん'], ['200', '人', 'にひゃくにん'], ['100', '本', 'ひゃっぽん'], ['300', '本', 'さんびゃっぽん'], ['1000', '本', 'せんぼん'], ['500', '人', 'ごひゃくにん'], ['100', '回', 'ひゃっかい'], ['40', '分', 'よんじゅっぷん']];
    for (const [n, k, r] of big) expect(numberPhraseReading(n, k), `${n}${k}`).toBe(r);
    for (const n of ['1990', '305', '12345', '100']) for (const k of ['年', '人', '本', '分', '回', '円', '日', '月']) expect(numberPhraseReading(n, k) ?? '', `${n}${k}`).not.toMatch(/undefined|NaN/);
  });
});

describe('composition checks', () => {
  const run = async (text: string, p = PROMPTS[0]) => reviewComposition(text, p, await Promise.all(sentences(text).map(parse)), (w) => vocabFor(lexiconFor(c), w), 4);
  it('model answers come out clean', async () => {
    for (const p of PROMPTS) {
      const warn = (await run(p.model.replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1'), p)).filter((f) => f.kind === 'warn');
      expect(warn.map((f) => f.text), p.id).toEqual([]);
    }
  });
  it('catch mixed styles, doubled particles and a missing target', async () => {
    const f = (await run('私はエマです。イギリスから来た。映画がが好きです。')).map((x) => x.text).join('\n');
    expect(f).toMatch(/Mixed styles/);
    expect(f).toMatch(/Doubled particle: がが/);
    expect(f).toMatch(/Try to include 〜ています/);
  });
  it('accept questions and greetings in polite style', async () => {
    const f = (await run('はじめまして。お元気ですか。一緒に行きませんか。よろしくお願いします。')).map((x) => x.text).join('\n');
    expect(f).not.toMatch(/Mixed styles/);
  });
});

describe('example-sentence furigana check', () => {
  it('fixes machine-made misreadings, keeps good ones, and drops what it cannot decide', async () => {
    const { reconcile } = await import('../src/lib/furiganaCheck');
    const { getParser } = await import('./helpers');
    const d = (await getParser()).dict;
    const run = async (marked: string) => reconcile(marked, await parse(marked.replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1')), d).marked;
    expect(await run('すっかり{食|しょく}べ{終|お}わってはいない。')).toContain('{食|た}べ');
    expect(await run('{手紙|てかみ}を{書|か}いた。')).toContain('{手紙|てがみ}');
    expect(await run('{私|わたし}は{毎晩|まいばん}{家|いえ}にいます。')).toContain('{家|いえ}');
    expect(await run('もうすぐ{雨|あめ}が{降|ふ}りそうだ。')).not.toContain('{降|お}');
    expect(await run('{彼|かれ}は{貴族|きぞく}の{出|で}である。')).toContain('{出|で}');
  });
});
