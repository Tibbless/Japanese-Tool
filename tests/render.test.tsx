// Renders every word, kanji, grammar point, lesson and review card to HTML (server rendering, no browser):
// a sweep over all content that the browser test can only sample.
import { describe, it, expect, beforeAll } from 'vitest';
import { renderToString } from 'react-dom/server';
import { MemoryRouter } from 'react-router-dom';
import { getContent } from './helpers';
import type { Content } from '../src/lib/data';
import { VocabCard, KanjiCard, GrammarCard } from '../src/components/ItemCards';
import { LessonView } from '../src/components/LessonView';
import { GRAMMAR } from '../src/data/grammar';
import { LESSONS } from '../src/data/lessons';
import { viewFor } from '../src/components/ReviewCard';
import { ALL_KANA } from '../src/data/kana';

let c: Content;
beforeAll(async () => { c = await getContent(); });
const html = (el: React.ReactElement) => renderToString(<MemoryRouter>{el}</MemoryRouter>);
/** Text that should never reach the page. */
const LEAKS = /undefined|NaN|\[object Object\]|\{[^|{}<>]+\|[^{}<>]+\}|⟦|⟧|\[\[|\]\]/;
const visible = (h: string) => h.replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/g, ' ');

describe('every item renders', () => {
  it('all vocabulary cards', () => {
    const bad: string[] = [];
    for (const v of c.vocab.values()) {
      try {
        const t = visible(html(<VocabCard v={v} content={c} />));
        const m = t.match(LEAKS);
        if (m) bad.push(`${v.id}: "${t.slice(Math.max(0, m.index! - 30), m.index! + 30)}"`);
      } catch (e) { bad.push(`${v.id}: threw ${(e as Error).message}`); }
    }
    expect(bad.slice(0, 20), `${bad.length} problems`).toEqual([]);
  });
  it('all kanji cards', () => {
    const bad: string[] = [];
    for (const k of c.kanji.values()) {
      try {
        const t = visible(html(<KanjiCard k={k} content={c} />));
        const m = t.match(LEAKS);
        if (m) bad.push(`${k.c}: "${t.slice(Math.max(0, m.index! - 30), m.index! + 30)}"`);
      } catch (e) { bad.push(`${k.c}: threw ${(e as Error).message}`); }
    }
    expect(bad.slice(0, 20), `${bad.length} problems`).toEqual([]);
  });
  it('all grammar cards', () => {
    const bad: string[] = [];
    for (const g of GRAMMAR) {
      try {
        const t = visible(html(<GrammarCard g={g} />));
        if (LEAKS.test(t)) bad.push(`${g.id}: ${t.match(LEAKS)![0]}`);
      } catch (e) { bad.push(`${g.id}: threw ${(e as Error).message}`); }
    }
    expect(bad).toEqual([]);
  });
  it('all lessons', () => {
    const bad: string[] = [];
    for (const l of LESSONS) {
      try {
        const t = visible(html(<LessonView lesson={l} onDone={() => {}} />));
        if (LEAKS.test(t)) bad.push(`${l.id}: "${t.slice(Math.max(0, t.search(LEAKS) - 30), t.search(LEAKS) + 30)}"`);
        // markdown that wasn't turned into formatting
        if (/\*\*|(^|\s)#{2,}\s/.test(t)) bad.push(`${l.id}: raw markdown`);
      } catch (e) { bad.push(`${l.id}: threw ${(e as Error).message}`); }
    }
    expect(bad).toEqual([]);
  });
});

describe('every review card renders its answer cleanly', () => {
  it('vocabulary, kanji, kana and grammar answers', () => {
    const bad: string[] = [];
    const ids = [
      ...[...c.vocab.values()].flatMap((v) => ['meaning', 'reading', 'listen', 'produce', 'conj', 'context'].map((m) => `vocab:${v.id}:${m}`)),
      ...[...c.kanji.values()].flatMap((k) => [`kanji:${k.c}:meaning`, `kanji:${k.c}:write`]),
      ...ALL_KANA.map((k) => `kana:${k.kana}:read`),
      ...GRAMMAR.map((g) => `grammar:${g.id}:cloze`),
    ];
    for (const id of ids) {
      const v = viewFor(c, id, { level: 3, reps: 1 });
      if (!v) continue;
      const answer = visible(html(<>{v.answer}</>));
      // the prompt is shown raw unless marked as a sentence; either way no markup may leak
      const prompt = v.rubyPrompt ? '' : v.prompt;
      for (const [what, t] of [['answer', answer], ['prompt', prompt], ['sub', v.promptSub ?? '']] as const) {
        if (LEAKS.test(t)) bad.push(`${id} ${what}: "${t.slice(Math.max(0, t.search(LEAKS) - 25), t.search(LEAKS) + 25)}"`);
      }
    }
    expect(ids.length).toBeGreaterThan(50000);
    expect(bad.slice(0, 20), `${bad.length} problems`).toEqual([]);
  });
});
