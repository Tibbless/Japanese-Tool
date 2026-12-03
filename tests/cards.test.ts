// Review cards for every item and card type; conjugation of every verb and adjective; wrong-answer feedback.
import { describe, it, expect, beforeAll } from 'vitest';
import { getContent } from './helpers';
import type { Content } from '../src/lib/data';
import { splitForms } from '../src/lib/data';
import { viewFor } from '../src/components/ReviewCard';
import { conjugate } from '../src/lib/conjugate';
import { explainMiss, readingSlip } from '../src/lib/feedback';
import { GRAMMAR } from '../src/data/grammar';
import { ALL_KANA } from '../src/data/kana';
import { hasKanji, readingMatches } from '../src/lib/japanese';

let c: Content;
beforeAll(async () => { c = await getContent(); });

describe('review cards', () => {
  it('every vocabulary card type builds (or is skipped on purpose)', () => {
    const bad: string[] = [];
    let built = 0;
    for (const v of c.vocab.values()) for (const mode of ['meaning', 'reading', 'listen', 'produce', 'conj', 'context']) {
      const id = `vocab:${v.id}:${mode}`;
      let view;
      try { view = viewFor(c, id, { level: v.l, reps: 3 }); } catch (e) { bad.push(`${id}: threw ${(e as Error).message}`); continue; }
      const expected = mode === 'meaning' || mode === 'listen' || mode === 'produce' || (mode === 'reading' && hasKanji(v.w));
      if (expected && !view) bad.push(`${id}: no card`);
      if (!view) continue;
      built++;
      if (!view.prompt && !view.audioFirst) bad.push(`${id}: empty prompt`);
      if (view.typed && (!view.typed.accept.length || view.typed.accept.some((a) => !a))) bad.push(`${id}: typed card without answers`);
      // the listed reading must be accepted on reading and production cards
      if ((mode === 'reading' || mode === 'produce') && view.typed && !readingMatches(splitForms(v.r)[0], view.typed.accept)) bad.push(`${id}: rejects its own reading`);
      // a reading card must not show the reading in its prompt
      if (mode === 'reading' && (view.rubyPrompt || (view.prompt.includes(splitForms(v.r)[0]) && hasKanji(view.prompt)))) bad.push(`${id}: prompt gives the reading away`);
    }
    expect(built).toBeGreaterThan(30000);
    expect(bad.slice(0, 30), `${bad.length} problems`).toEqual([]);
  });
  it('kanji, kana and grammar cards build', () => {
    const bad: string[] = [];
    for (const k of c.kanji.values()) for (const m of ['meaning', 'write']) if (!viewFor(c, `kanji:${k.c}:${m}`)) bad.push(`kanji ${k.c} ${m}`);
    for (const k of ALL_KANA) for (const m of ['read', ...([...k.kana].length === 1 ? ['write'] : [])]) if (!viewFor(c, `kana:${k.kana}:${m}`)) bad.push(`kana ${k.kana} ${m}`);
    for (const g of GRAMMAR) for (let reps = 0; reps < g.examples.length; reps++) {
      const v = viewFor(c, `grammar:${g.id}:cloze`, { level: g.level, reps });
      if (!v) { bad.push(`grammar ${g.id}`); continue; }
      if (!v.prompt.includes('＿＿')) bad.push(`grammar ${g.id}: no blank in prompt`);
      // answered, not self-graded: typed (kana answers) or multiple choice
      if (!v.typed && !v.choice) bad.push(`grammar ${g.id}: self-graded`);
      if (v.choice && (new Set(v.choice.options).size !== v.choice.options.length || v.choice.answer < 0 || v.choice.answer >= v.choice.options.length)) bad.push(`grammar ${g.id}: bad options`);
    }
    expect(bad.slice(0, 30), `${bad.length} problems`).toEqual([]);
  });
});

describe('conjugation', () => {
  it('conjugates every verb and adjective in the word list consistently', () => {
    const bad: string[] = [];
    let n = 0;
    for (const v of c.vocab.values()) {
      if (!v.c || !/^(v1|v5|vk|vs|adj-i|adj-ix|adj-na)/.test(v.c)) continue;
      const w = splitForms(v.w)[0], r = splitForms(v.r)[0];
      let cj;
      try { cj = conjugate(w, r, v.c); } catch (e) { bad.push(`${v.id}: threw ${(e as Error).message}`); continue; }
      if (!cj) { if (!/[～〜]/.test(w) && v.c !== 'vs') bad.push(`${v.id} (${v.c}): no conjugation`); continue; }
      n++;
      for (const f of cj.forms) {
        if (!f.text || !f.kana) bad.push(`${v.id} ${f.key}: empty`);
        // the written form and the kana form share the same kana ending (書きます / かきます)
        const tail = f.text.match(/[ぁ-ゖ]*$/)![0];
        if (!f.kana.endsWith(tail)) bad.push(`${v.id} ${f.key}: ${f.text} vs ${f.kana}`);
        if (hasKanji(f.kana)) bad.push(`${v.id} ${f.key}: kanji in kana form ${f.kana}`);
      }
    }
    expect(n).toBeGreaterThan(1500);
    expect(bad.slice(0, 30), `${bad.length} problems`).toEqual([]);
  });
  it('gets the classic irregular and exceptional forms right', () => {
    const f = (w: string, r: string, cls: string, key: string) => conjugate(w, r, cls)!.forms.find((x) => x.key === key)?.kana;
    expect(f('行く', 'いく', 'v5k-s', 'te')).toBe('いって');
    expect(f('来る', 'くる', 'vk', 'nai')).toBe('こない');
    expect(f('する', 'する', 'vs-i', 'potential')).toBe('できる');
    expect(f('ある', 'ある', 'v5r-i', 'nai')).toBe('ない');
    expect(f('帰る', 'かえる', 'v5r', 'nai')).toBe('かえらない');
    expect(f('買う', 'かう', 'v5u', 'nai')).toBe('かわない');
    expect(f('いい', 'いい', 'adj-ix', 'past')).toBe('よかった');
    expect(f('話す', 'はなす', 'v5s', 'te')).toBe('はなして');
    expect(f('泳ぐ', 'およぐ', 'v5g', 'ta')).toBe('およいだ');
    expect(f('死ぬ', 'しぬ', 'v5n', 'te')).toBe('しんで');
    expect(f('いらっしゃる', 'いらっしゃる', 'v5aru', 'masu')).toBe('いらっしゃいます');
  });
});

describe('wrong-answer feedback', () => {
  it('never throws, for any word and any wrong input', () => {
    const inputs = ['', 'a', 'あ', 'がっこう', 'xyz', '学校', 'たべた'];
    let n = 0;
    for (const v of [...c.vocab.values()].filter((_, i) => i % 7 === 0)) for (const mode of ['reading', 'produce', 'context', 'conj']) for (const t of inputs) { explainMiss(c, `vocab:${v.id}:${mode}`, t); n++; }
    for (const k of ALL_KANA) explainMiss(c, `kana:${k.kana}:read`, 'tsu');
    expect(n).toBeGreaterThan(1000);
  });
  it('explains the common slips', () => {
    expect(readingSlip('がこう', 'がっこう')).toMatch(/small っ/);
    expect(readingSlip('びょいん', 'びょういん')).toMatch(/vowel length/);
    expect(readingSlip('てかみ', 'てがみ')).toMatch(/voicing/);
    expect(readingSlip('きよう', 'きょう')).toMatch(/small ゃ\/ゅ\/ょ/);
    expect(explainMiss(c, 'kana:シ:read', 'tsu').join(' ')).toMatch(/ツ/);
  });
});

describe('furigana on words met before their kanji', () => {
  it('shows furigana until the kanji are learned, then not', async () => {
    const { useStore } = await import('../src/lib/store');
    const id = 'vocab:写真|しゃしん:meaning';
    useStore.setState({ cards: {} });
    expect(viewFor(c, id)!.prompt).toBe('{写真|しゃしん}');
    const known = { state: 2, stability: 30 } as never;
    useStore.setState({ cards: { 'kanji:写:meaning': known, 'kanji:真:meaning': known } });
    expect(viewFor(c, id)!.prompt).toBe('写真');
    useStore.setState({ cards: {} });
  });
});
