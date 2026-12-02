// Learning loop for new items, built on retrieval practice:
//  1. See the item once (with audio, stroke order, components, a slot for your own mnemonic).
//  2. Recall it a few steps later (recognition), then again after a longer gap (production:
//     typing the reading from English, or picking the kanji from its meaning).
//     Expanding gaps + recalling rather than re-reading is what makes memories stick.
//  3. A mistake sends the item back a step, to be tried again shortly.
//  4. At most 4 items are "in flight" at once, which keeps working memory from being overloaded.
//  5. When everything has graduated, one last delayed recall of the whole batch.
// "I already know this" skips straight to a single hard recall, so known items cost seconds.
import { useMemo, useRef, useState } from 'react';
import type { Content } from '../lib/data';
import { baseCards, type Item } from '../lib/progress';
import { useStore } from '../lib/store';
import { Rating } from '../lib/srs';
import { grammarById, GRAMMAR } from '../data/grammar';
import { ALL_KANA, kanaById } from '../data/kana';
import {
  kanaQuestion, kanjiQuestions, kanjiFromMeaning, vocabQuestions, produceQuestion, grammarQuestion, grammarFromMeaning, type Question,
} from '../lib/quiz';
import { QuestionView } from './QuizRunner';
import { KanaCard, KanjiCard, VocabCard, GrammarCard } from './ItemCards';
import { shuffle } from '../lib/japanese';

type Stage = 'present' | 'r1' | 'r2' | 'check';
interface Slot { item: Item; stage: Stage; due: number; errors: number; ms: number; q?: Question }

const MAX_ACTIVE = 4;

export function Learn({ content, items, onDone }: { content: Content; items: Item[]; onDone: (learned: Item[]) => void }) {
  const learnCards = useStore((s) => s.learnCards);
  const gradeCard = useStore((s) => s.gradeCard);
  const pools = useMemo(() => ({
    kanji: (l: number) => [...content.kanji.values()].filter((k) => k.l === l),
    vocab: (l: number) => [...content.vocab.values()].filter((v) => v.l === l),
  }), [content]);

  const question = (it: Item, stage: Stage, final = false): Question => {
    const easy = stage === 'r1' || final;
    switch (it.kind) {
      case 'kana': {
        const k = kanaById.get(it.key)!;
        return kanaQuestion(k, ALL_KANA, !easy);
      }
      case 'kanji': {
        const k = content.kanji.get(it.key)!;
        return easy ? kanjiQuestions(k, pools.kanji(k.l))[0] : kanjiFromMeaning(k, pools.kanji(k.l));
      }
      case 'vocab': {
        const v = content.vocab.get(it.key)!;
        return easy ? vocabQuestions(v, pools.vocab(v.l))[0] : produceQuestion(v);
      }
      case 'grammar': {
        const g = grammarById.get(it.key)!;
        return easy ? grammarQuestion(g, GRAMMAR) : grammarFromMeaning(g);
      }
    }
  };

  const [pool, setPool] = useState(items);
  const [active, setActive] = useState<Slot[]>([]);
  const [step, setStep] = useState(0);
  const [learned, setLearned] = useState<Item[]>([]);
  const [final, setFinal] = useState<{ list: Item[]; i: number; qs: Question[] } | null>(null);
  const stepStart = useRef(Date.now());

  // choose what to show at this step
  const current = useMemo(() => {
    const due = active.filter((a) => a.due <= step).sort((a, b) => a.due - b.due);
    if (due.length) return { slot: due[0], intro: false };
    if (pool.length && active.length < MAX_ACTIVE) return { slot: { item: pool[0], stage: 'present' as Stage, due: step, errors: 0, ms: 0 }, intro: true };
    const next = [...active].sort((a, b) => a.due - b.due)[0];
    return next ? { slot: next, intro: false } : null;
  }, [active, pool, step]);

  const slotQuestion = useMemo(() => {
    if (!current || current.slot.stage === 'present') return null;
    return current.slot.q ?? question(current.slot.item, current.slot.stage);
  }, [current]); // eslint-disable-line react-hooks/exhaustive-deps

  const elapsed = () => { const ms = Math.min(Date.now() - stepStart.current, 120000); stepStart.current = Date.now(); return ms; };

  const update = (slot: Slot, next: Partial<Slot> | null) => {
    setActive((a) => {
      const rest = a.filter((x) => x.item.key !== slot.item.key || x.item.kind !== slot.item.kind);
      return next ? [...rest, { ...slot, ...next, q: undefined }] : rest;
    });
    setStep((s) => s + 1);
  };

  const graduate = (slot: Slot, ms: number, grade: Rating.Easy | Rating.Good | Rating.Hard) => {
    learnCards(baseCards(content, slot.item), grade, slot.ms + ms);
    const done = [...learned, slot.item];
    setLearned(done);
    update(slot, null);
    const remaining = active.length - 1 + pool.length;
    if (remaining === 0) {
      if (done.length >= 3) {
        const list = shuffle(done);
        setFinal({ list, i: 0, qs: list.map((it) => question(it, 'r1', true)) });
      } else onDone(done);
    }
  };

  if (final) {
    const it = final.list[final.i];
    return (
      <QuestionView key={`final-${final.i}`} q={final.qs[final.i]} header={
        <div className="quiz-head"><strong>Final check</strong><span className="muted">delayed recall · {final.i + 1} / {final.list.length}</span></div>
      } onNext={(ok) => {
        // grade the item's first card on this delayed recall
        gradeCard(baseCards(content, it)[0], ok ? Rating.Good : Rating.Again);
        if (final.i + 1 < final.list.length) setFinal({ ...final, i: final.i + 1 });
        else onDone(learned);
      }} nextLabel={final.i + 1 < final.list.length ? 'Next ⏎' : 'Finish'} />
    );
  }

  if (!current) return <p>Nothing to learn here.</p>;
  const total = items.length;
  const header = (
    <div className="learn-head">
      <span className="muted small">{learned.length} / {total} learned · {active.length} in progress</span>
      <div className="bar"><div style={{ width: `${(100 * learned.length) / total}%` }} /></div>
    </div>
  );

  if (current.slot.stage === 'present') {
    const slot = current.slot;
    const intro = () => { setPool((p) => p.slice(1)); };
    return (
      <div>
        {header}
        <ItemView content={content} item={slot.item} />
        <div className="row">
          <button className="primary" autoFocus onClick={() => { intro(); update(slot, { stage: 'r1', due: step + 2, ms: elapsed() }); }}>Got it, test me later →</button>
          <button onClick={() => { intro(); update(slot, { stage: 'check', due: step + 1, ms: elapsed() }); }}>I already know this</button>
        </div>
        <p className="muted small">Tip: say it out loud and picture a vivid image or story for it. Your own mnemonic beats a re-read.</p>
      </div>
    );
  }

  const slot = current.slot;
  return (
    <div>
      {header}
      <QuestionView key={`${slot.item.kind}:${slot.item.key}:${slot.stage}:${step}`} q={slotQuestion!} header={
        <div className="quiz-head"><span className="tag">{slot.stage === 'r1' ? 'Recall' : slot.stage === 'r2' ? 'Recall (harder)' : 'Quick check'}</span></div>
      } onNext={(ok) => {
        const ms = elapsed();
        const s = { ...slot, ms: slot.ms + ms };
        if (slot.stage === 'check') {
          if (ok) graduate(s, 0, Rating.Easy);
          else update(s, { stage: 'r1', due: step + 2, errors: s.errors + 1 });
        } else if (slot.stage === 'r1') {
          update(s, ok ? { stage: 'r2', due: step + 4 } : { stage: 'r1', due: step + 2, errors: s.errors + 1 });
        } else {
          if (ok) graduate(s, 0, s.errors ? Rating.Hard : Rating.Good);
          else update(s, { stage: 'r1', due: step + 2, errors: s.errors + 1 });
        }
      }} />
    </div>
  );
}

export function ItemView({ content, item }: { content: Content; item: Item }) {
  switch (item.kind) {
    case 'kana': return <KanaCard k={kanaById.get(item.key)!} />;
    case 'kanji': return <KanjiCard k={content.kanji.get(item.key)!} content={content} />;
    case 'vocab': return <VocabCard v={content.vocab.get(item.key)!} content={content} />;
    case 'grammar': return <GrammarCard g={grammarById.get(item.key)!} />;
  }
}
