import { useEffect, useMemo, useRef, useState } from 'react';
import type { PQ } from '../lib/practice';
import { QuestionView } from './QuizRunner';
import type { Question } from '../lib/quiz';
import { Ruby, stripFurigana } from './Ruby';
import { shuffle } from '../lib/japanese';
import { speak } from '../lib/speech';

interface ViewProps { q: PQ; onAnswered: (ok: boolean) => void; onNext: () => void; header?: React.ReactNode; fast?: boolean }

/** Renders any practice question; reports the result once, then waits for "next". */
export function PracticeQuestion(props: ViewProps) {
  const { q } = props;
  if (q.kind === 'tf') return <TrueFalse {...props} />;
  if (q.kind === 'order') return <Order {...props} />;
  if (q.kind === 'match') return <Match {...props} />;
  return <QuestionView q={q as unknown as Question} header={props.header} onAnswered={(ok) => props.onAnswered(ok)} onNext={() => props.onNext()} />;
}

function Feedback({ ok, q, onNext }: { ok: boolean; q: PQ; onNext: () => void }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onNext(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onNext]);
  return (
    <div className={`feedback ${ok ? 'ok' : 'bad'}`}>
      <strong>{ok ? '正解! Correct' : 'Not quite'}</strong>
      <div className="jp">{q.reveal}</div>
      {q.rule && <div className="small muted">{q.rule}</div>}
      <button className="primary" onClick={onNext} autoFocus>Next ⏎</button>
    </div>
  );
}

function TrueFalse({ q, onAnswered, onNext, header, fast }: ViewProps) {
  const [res, setRes] = useState<boolean | null>(null);
  const answer = (said: boolean) => {
    if (res !== null) return;
    const ok = said === q.truth;
    setRes(ok);
    onAnswered(ok);
    if (q.audio) speak(q.audio);
    if (fast) setTimeout(onNext, ok ? 350 : 1400);
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (res !== null) return;
      if (e.key === 'ArrowLeft' || e.key === '1' || e.key.toLowerCase() === 't') answer(true);
      if (e.key === 'ArrowRight' || e.key === '2' || e.key.toLowerCase() === 'f') answer(false);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });
  return (
    <div className="quiz card">
      {header}
      <p className="muted instruction">{q.instruction}</p>
      <div className="prompt"><span className="prompt-text">{q.main}</span><div className="tf-statement">{q.statement}</div></div>
      <div className="tf-buttons">
        <button className={`tf true ${res !== null && q.truth ? 'right' : ''}`} disabled={res !== null} onClick={() => answer(true)}>✓ True <span className="key">←</span></button>
        <button className={`tf false ${res !== null && !q.truth ? 'right' : ''}`} disabled={res !== null} onClick={() => answer(false)}>✗ False <span className="key">→</span></button>
      </div>
      {res !== null && !fast && <Feedback ok={res} q={q} onNext={onNext} />}
      {res !== null && fast && <div className={`feedback ${res ? 'ok' : 'bad'}`}><strong>{res ? '✓' : '✗'}</strong> <span className="jp">{q.reveal}</span></div>}
    </div>
  );
}

function Order({ q, onAnswered, onNext, header }: ViewProps) {
  const chunks = q.chunks!;
  const bank = useMemo(() => {
    let s = shuffle(chunks.map((c, i) => ({ c, i })));
    if (s.every((x, j) => x.i === j)) s = [...s.slice(1), s[0]];
    return s;
  }, [chunks]);
  const [picked, setPicked] = useState<number[]>([]);
  const [res, setRes] = useState<boolean | null>(null);
  const [alt, setAlt] = useState(false);
  const check = () => {
    const exact = picked.map((i) => chunks[i]).join('') === chunks.join('');
    // Japanese word order is flexible: other orders count if the verb-final piece stays last and
    // clause boundaries (pieces ending in 、) keep their place
    const last = chunks.length - 1;
    const flexible = picked[last] === last && picked.every((p, pos) => !chunks[p].endsWith('、') || p === pos)
      && chunks.every((c, idx) => !c.endsWith('、') || picked[idx] === idx);
    const ok = exact || flexible;
    setAlt(!exact && ok);
    setRes(ok);
    onAnswered(ok);
    if (q.audio) speak(q.audio);
  };
  return (
    <div className="quiz card">
      {header}
      <p className="muted instruction">{q.instruction}</p>
      <div className="prompt"><div className="muted">{q.sub}</div></div>
      <div className={`order-line ${res === true ? 'right' : res === false ? 'wrong' : ''}`}>
        {picked.length === 0 && <span className="muted small">Tap the pieces below in order</span>}
        {picked.map((i) => (
          <button key={i} className="chunk placed" disabled={res !== null} onClick={() => setPicked(picked.filter((x) => x !== i))}><Ruby text={chunks[i]} /></button>
        ))}
      </div>
      <div className="order-bank">
        {bank.map(({ c, i }) => (
          <button key={i} className="chunk" disabled={picked.includes(i) || res !== null} onClick={() => setPicked([...picked, i])}><Ruby text={c} /></button>
        ))}
      </div>
      {res === null && <div className="row center"><button className="primary" disabled={picked.length !== chunks.length} onClick={check}>Check</button><button onClick={() => setPicked([])}>Reset</button></div>}
      {res !== null && <Feedback ok={res} q={{ ...q, reveal: (alt ? 'Also a valid order! The original was: ' : '') + stripFurigana(chunks.join('')) }} onNext={onNext} />}
    </div>
  );
}

function Match({ q, onAnswered, onNext, header }: ViewProps) {
  const pairs = q.pairs!;
  const right = useMemo(() => shuffle(pairs.map((p, i) => ({ t: p[1], i }))), [pairs]);
  const [sel, setSel] = useState<number | null>(null);
  const [done, setDone] = useState<number[]>([]);
  const [wrong, setWrong] = useState<number | null>(null);
  const mistakes = useRef(0);
  const [res, setRes] = useState<boolean | null>(null);
  const tryMatch = (ri: number) => {
    if (sel === null || res !== null) return;
    if (ri === sel) {
      const next = [...done, sel];
      setDone(next); setSel(null);
      if (next.length === pairs.length) { const ok = mistakes.current <= 1; setRes(ok); onAnswered(ok); }
    } else { mistakes.current++; setWrong(ri); setTimeout(() => setWrong(null), 500); }
  };
  return (
    <div className="quiz card">
      {header}
      <p className="muted instruction">{q.instruction}</p>
      <div className="match">
        <div className="match-col">
          {pairs.map((p, i) => <button key={i} className={`chunk jp ${sel === i ? 'sel' : ''} ${done.includes(i) ? 'gone' : ''}`} disabled={done.includes(i)} onClick={() => setSel(i)}>{p[0]}</button>)}
        </div>
        <div className="match-col">
          {right.map(({ t, i }) => <button key={i} className={`chunk ${done.includes(i) ? 'gone' : ''} ${wrong === i ? 'wrong' : ''}`} disabled={done.includes(i)} onClick={() => tryMatch(i)}>{t}</button>)}
        </div>
      </div>
      <p className="muted small center">{res === null ? `Pick a word, then its match. ${mistakes.current} mistake${mistakes.current === 1 ? '' : 's'}` : ''}</p>
      {res !== null && <Feedback ok={res} q={{ ...q, reveal: `${mistakes.current} mistake${mistakes.current === 1 ? '' : 's'}${res ? '' : ' (pass with 1 or fewer)'}` }} onNext={onNext} />}
    </div>
  );
}
