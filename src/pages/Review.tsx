import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useContent } from '../lib/progress';
import { useStore } from '../lib/store';
import { parseCardId, previewIntervals, Rating, isLeech, type CardRec, type Grade } from '../lib/srs';
import { kanaById } from '../data/kana';
import { grammarById, clozeParts, plainExample } from '../data/grammar';
import { splitForms, type Content } from '../lib/data';
import { normKana, readingMatches, shuffle, imeConvert } from '../lib/japanese';
import { speak } from '../lib/speech';
import { StrokeOrder } from '../components/Strokes';

export const dueCards = (cards: Record<string, CardRec>, now = Date.now()) => Object.values(cards).filter((c) => c.due <= now);

interface View { prompt: string; promptSub?: string; ask: string; typed?: { accept: string[]; input: 'romaji' | 'kana' }; answer: React.ReactNode; audio?: string; strokeChar?: string; tag: string }

function viewFor(c: Content, id: string): View | null {
  const { kind, key, mode } = parseCardId(id);
  if (kind === 'kana') {
    const k = kanaById.get(key);
    if (!k) return null;
    return { tag: 'Kana', prompt: k.kana, ask: 'Reading?', typed: { accept: [k.romaji, ...(k.alt ?? [])], input: 'romaji' }, answer: <div className="ans-main">{k.romaji}</div>, audio: k.kana };
  }
  if (kind === 'kanji') {
    const k = c.kanji.get(key);
    if (!k) return null;
    return {
      tag: 'Kanji', prompt: k.c, ask: 'Meaning & readings?', strokeChar: k.c,
      answer: <><div className="ans-main">{k.m.slice(0, 4).join(', ')}</div><div>On: {k.on.join('、') || '-'} · Kun: {k.kun.join('、') || '-'}</div></>,
    };
  }
  if (kind === 'vocab') {
    const v = c.vocab.get(key);
    if (!v) return null;
    const reading = splitForms(v.r)[0];
    if (mode === 'reading') {
      return { tag: 'Reading', prompt: v.w, promptSub: v.m, ask: 'Type the reading', typed: { accept: splitForms(v.r), input: 'kana' }, answer: <div className="ans-main">{v.r}</div>, audio: reading };
    }
    return { tag: 'Vocab', prompt: v.w, ask: 'Meaning?', answer: <><div className="ans-main">{v.m}</div>{v.r !== v.w && <div>{v.r}</div>}</>, audio: reading };
  }
  if (kind === 'grammar') {
    const g = grammarById.get(key);
    if (!g) return null;
    const [b, t, a] = clozeParts(g.example);
    return {
      tag: 'Grammar', prompt: `${b}＿＿${a}`, promptSub: g.translation, ask: 'What goes in the blank?',
      answer: <><div className="ans-main jp">{b}<mark>{t}</mark>{a}</div><div><strong>{g.pattern}</strong>: {g.meaning}</div></>, audio: plainExample(g.example),
    };
  }
  return null;
}

export default function Review() {
  const { content } = useContent();
  const cards = useStore((s) => s.cards);
  const settings = useStore((s) => s.settings);
  const gradeCard = useStore((s) => s.gradeCard);
  const [params] = useSearchParams();
  const leechMode = params.get('mode') === 'leeches';
  // Freeze the queue at session start so newly-due relearning cards come back at the end.
  const [queue, setQueue] = useState<string[]>(() => {
    const list = leechMode ? Object.values(cards).filter(isLeech) : dueCards(cards);
    return shuffle(list.map((c) => c.id)).slice(0, 200);
  });
  const [revealed, setRevealed] = useState(false);
  const [typed, setTyped] = useState('');
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [done, setDone] = useState(0);
  const [correct, setCorrect] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const id = queue[0];
  const view = useMemo(() => (content && id ? viewFor(content, id) : null), [content, id]);
  const rec = id ? cards[id] : undefined;
  const intervals = useMemo(() => (rec ? previewIntervals(rec) : null), [rec]);
  const useTyping = settings.reviewTyping && !!view?.typed;

  useEffect(() => { setRevealed(false); setTyped(''); setVerdict(null); }, [id]);
  useEffect(() => { if (useTyping) inputRef.current?.focus(); }, [id, useTyping]);

  const reveal = () => {
    setRevealed(true);
    if (view?.audio && settings.autoSpeak) speak(view.audio);
  };
  const check = () => {
    if (!view?.typed || !typed.trim()) return;
    const ok = view.typed.input === 'romaji'
      ? view.typed.accept.some((a) => a === typed.trim().toLowerCase())
      : readingMatches(typed, view.typed.accept) || view.typed.accept.some((a) => normKana(a) === normKana(typed));
    setVerdict(ok);
    reveal();
  };
  const grade = (g: Grade) => {
    if (!id) return;
    gradeCard(id, g);
    setDone((d) => d + 1);
    if (g !== Rating.Again) setCorrect((c) => c + 1);
    // failed cards come back later in this session
    setQueue((q) => (g === Rating.Again ? [...q.slice(1), q[0]] : q.slice(1)));
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT' && !revealed) return;
      if (!revealed && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); reveal(); return; }
      if (revealed && /^[1-4]$/.test(e.key)) grade(Number(e.key) as Grade);
      if (revealed && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); grade(verdict === false ? Rating.Again : Rating.Good); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  if (!content) return <p>Loading…</p>;
  if (!id || !view) {
    if (id && !view) { setQueue((q) => q.slice(1)); return null; }
    return (
      <div className="page">
        <div className="card result ok">
          <h1>{done ? 'お疲れ様でした! Session complete' : 'No reviews due'}</h1>
          {done > 0 && <p>{done} reviews · {Math.round((100 * correct) / done)}% correct</p>}
          <p className="muted">{nextDueText(cards)}</p>
          <div className="row center"><Link className="btn primary" to="/path">Learn new items</Link><Link className="btn" to="/chat">Practice conversation</Link></div>
        </div>
      </div>
    );
  }

  return (
    <div className="page review">
      <div className="quiz-head"><span className="tag">{view.tag}</span><span className="muted">{queue.length} left · {done} done{leechMode ? ' · leech practice' : ''}</span></div>
      <div className="card review-card">
        <div className="prompt"><span className={view.prompt.length > 10 ? 'prompt-text long' : 'prompt-text'}>{view.prompt}</span>{view.promptSub && <div className="muted">{view.promptSub}</div>}</div>
        <p className="muted instruction">{view.ask}</p>
        {useTyping && (
          <form className="typed" onSubmit={(e) => { e.preventDefault(); if (verdict === null) check(); }}>
            <input ref={inputRef} key={id} className={`answer ${verdict === true ? 'right' : verdict === false ? 'wrong' : ''}`} value={typed} onChange={(e) => setTyped(view.typed!.input === 'kana' ? imeConvert(e.target.value) : e.target.value)} readOnly={verdict !== null} placeholder={view.typed!.input === 'kana' ? 'romaji → かな' : 'romaji'} autoComplete="off" autoCapitalize="off" spellCheck={false} />
            {verdict === null && <button className="primary">Check</button>}
          </form>
        )}
        {!revealed && !useTyping && <button className="primary wide" onClick={reveal}>Show answer (space)</button>}
        {revealed && (
          <div className="answer-box">
            {verdict !== null && <div className={verdict ? 'ok' : 'bad'}><strong>{verdict ? '正解!' : 'Incorrect'}</strong></div>}
            {view.answer}
            {view.audio && <button className="icon-btn" onClick={() => speak(view.audio!)}>🔊</button>}
            {view.strokeChar && <StrokeOrder ch={view.strokeChar} size={110} />}
            {intervals && (
              <div className="grades">
                {verdict === false ? (
                  <>
                    <button className="g-again" onClick={() => grade(Rating.Again)}>Again <span>{intervals[Rating.Again]}</span></button>
                    <button onClick={() => grade(Rating.Good)}>I was right (typo) <span>{intervals[Rating.Good]}</span></button>
                  </>
                ) : (
                  <>
                    {verdict === null && <button className="g-again" onClick={() => grade(Rating.Again)}>1 Again <span>{intervals[Rating.Again]}</span></button>}
                    <button className="g-hard" onClick={() => grade(Rating.Hard)}>2 Hard <span>{intervals[Rating.Hard]}</span></button>
                    <button className="g-good" onClick={() => grade(Rating.Good)}>3 Good <span>{intervals[Rating.Good]}</span></button>
                    <button className="g-easy" onClick={() => grade(Rating.Easy)}>4 Easy <span>{intervals[Rating.Easy]}</span></button>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
      {rec && rec.lapses >= 3 && <p className="muted small center">This item keeps slipping ({rec.lapses} lapses). Try adding a mnemonic in the Dictionary.</p>}
    </div>
  );
}

function nextDueText(cards: Record<string, CardRec>) {
  const future = Object.values(cards).map((c) => c.due).filter((d) => d > Date.now()).sort((a, b) => a - b);
  if (!future.length) return 'Study a unit on your path to add items to your review queue.';
  const mins = Math.round((future[0] - Date.now()) / 60000);
  const inDay = future.filter((d) => d < Date.now() + 86400000).length;
  return `Next review in ${mins < 60 ? `${mins} min` : `${Math.round(mins / 60)} h`} · ${inDay} due in the next 24h.`;
}
