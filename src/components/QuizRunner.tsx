import { useEffect, useRef, useState } from 'react';
import type { Question } from '../lib/quiz';
import { normKana, imeConvert } from '../lib/japanese';
import { speak } from '../lib/speech';
import { useStore } from '../lib/store';
import { Ruby } from './Ruby';
import { Rating } from '../lib/srs';

export function checkTyped(q: Question, typed: string) {
  if (q.input === 'digits') return (q.accept ?? []).some((a) => a === typed.replace(/[^0-9]/g, ''));
  const heard = (q as Question & { heard?: string }).heard;
  if (heard) {
    const ph = (x: string) => normKana(x).replace(/は/g, 'わ').replace(/へ/g, 'え').replace(/を/g, 'お').replace(/ぢ/g, 'じ').replace(/づ/g, 'ず');
    if (ph(typed) === ph(heard)) return true;
  }
  return q.input === 'romaji'
    ? (q.accept ?? []).some((a) => a.toLowerCase() === typed.trim().toLowerCase())
    : (q.accept ?? []).some((a) => normKana(a) === normKana(typed));
}

/** One question: multiple choice (keys 1-4) or typed (romaji converts to kana). */
export function QuestionView({ q, onAnswered, onNext, nextLabel = 'Next ⏎', header }: {
  q: Question; onAnswered?: (ok: boolean, ms: number) => void; onNext: (ok: boolean) => void; nextLabel?: string; header?: React.ReactNode;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const [typed, setTyped] = useState('');
  const [checked, setChecked] = useState<boolean | null>(null);
  const [override, setOverride] = useState(false);
  const shown = useRef(Date.now());
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setPicked(null); setTyped(''); setChecked(null); setOverride(false);
    shown.current = Date.now();
    if (q.audio && !q.main && !q.ruby) speak(q.audio);
    if (q.kind === 'type') inputRef.current?.focus();
  }, [q]);

  const answer = (ok: boolean) => {
    if (checked !== null) return;
    setChecked(ok);
    onAnswered?.(ok, Date.now() - shown.current);
    if (q.audio && (q.main || q.ruby)) speak(q.audio);
  };
  const result = () => checked === true || override;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (checked !== null && e.key === 'Enter') { e.preventDefault(); onNext(result()); return; }
      if (q.kind === 'choice' && checked === null && /^[1-4]$/.test(e.key)) {
        const n = Number(e.key) - 1;
        if (q.options && n < q.options.length) { setPicked(n); answer(n === q.answer); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="quiz card">
      {header}
      <p className="muted instruction">{q.instruction}</p>
      <div className="prompt">
        {q.ruby ? <span className="prompt-text long jp"><Marked text={q.ruby} /></span>
          : q.main ? <span className={q.main.length > 12 ? 'prompt-text long' : 'prompt-text'}>{q.main}</span> : <button className="big-audio" onClick={() => speak(q.audio!)}>🔊</button>}
        {q.ruby && q.audio && <button className="icon-btn" onClick={() => speak(q.audio!)}>🔊</button>}
        {q.sub && <div className="muted">{q.sub}</div>}
      </div>
      {q.kind === 'choice' ? (
        <div className="options">
          {q.options!.map((o, n) => (
            <button key={n} disabled={checked !== null}
              className={`option ${checked !== null && n === q.answer ? 'right' : ''} ${checked === false && n === picked ? 'wrong' : ''}`}
              onClick={() => { setPicked(n); answer(n === q.answer); }}>
              <span className="key">{n + 1}</span> {o}
            </button>
          ))}
        </div>
      ) : (
        <form className="typed" onSubmit={(e) => { e.preventDefault(); if (checked === null) { if (typed.trim()) answer(checkTyped(q, typed)); } else onNext(result()); }}>
          <input ref={inputRef} key={q.id}
            className={`answer ${checked === true || override ? 'right' : checked === false ? 'wrong' : ''}`}
            value={typed}
            onChange={(e) => setTyped(q.input === 'kana' ? imeConvert(e.target.value) : e.target.value)}
            inputMode={q.input === 'digits' ? 'numeric' : undefined}
            placeholder={q.input === 'kana' ? 'type in romaji → かな' : q.input === 'digits' ? 'digits, e.g. 3800' : 'type your answer'}
            readOnly={checked !== null} autoComplete="off" autoCapitalize="off" spellCheck={false} />
          {checked === null && <button className="primary">Check</button>}
        </form>
      )}
      {checked !== null && (
        <div className={`feedback ${result() ? 'ok' : 'bad'}`}>
          <strong>{result() ? '正解! Correct' : 'Not quite'}</strong>
          <div>{q.reveal}</div>
          {q.rule && <div className="small muted">{q.rule}</div>}
          <div className="row">
            <button className="primary" onClick={() => onNext(result())} autoFocus>{nextLabel}</button>
            {checked === false && q.kind === 'type' && !override && <button onClick={() => setOverride(true)}>I was right (typo)</button>}
          </div>
        </div>
      )}
    </div>
  );
}

export interface QuizResult { score: number; correct: number; total: number; missed: Question[]; bySkill: Record<string, { c: number; t: number }> }

/** Runs a list of questions; feeds results into the SRS for cards that are due. */
export function QuizRunner({ questions, onDone, title, updateSrs = true }: { questions: Question[]; onDone: (r: QuizResult) => void; title?: string; updateSrs?: boolean }) {
  const [i, setI] = useState(0);
  const results = useRef<{ q: Question; ok: boolean }[]>([]);
  const cards = useStore((s) => s.cards);
  const gradeCard = useStore((s) => s.gradeCard);
  const q = questions[i];
  if (!q) return <p>No questions.</p>;

  const next = (ok: boolean) => {
    results.current.push({ q, ok });
    if (updateSrs && q.card && cards[q.card] && cards[q.card].due <= Date.now()) gradeCard(q.card, ok ? Rating.Good : Rating.Again);
    if (i + 1 < questions.length) { setI(i + 1); return; }
    const r = results.current;
    const correct = r.filter((x) => x.ok).length;
    const bySkill: QuizResult['bySkill'] = {};
    for (const x of r) { bySkill[x.q.skill] ??= { c: 0, t: 0 }; bySkill[x.q.skill].t++; if (x.ok) bySkill[x.q.skill].c++; }
    onDone({ score: Math.round((100 * correct) / Math.max(1, r.length)), correct, total: r.length, missed: r.filter((x) => !x.ok).map((x) => x.q), bySkill });
  };

  return (
    <QuestionView key={i} q={q} onNext={next} nextLabel={i + 1 < questions.length ? 'Next ⏎' : 'Finish'} header={
      <>
        <div className="quiz-head">{title && <strong>{title}</strong>}<span className="muted">{i + 1} / {questions.length}</span></div>
        <div className="bar"><div style={{ width: `${(100 * i) / questions.length}%` }} /></div>
      </>
    } />
  );
}

/** Furigana text where ⟦…⟧ marks a highlighted target (shown without its reading). */
export function Marked({ text }: { text: string }) {
  return <>{text.split(/(⟦[^⟧]*⟧)/g).map((part, i) => (part.startsWith('⟦') ? <mark key={i}>{part.slice(1, -1)}</mark> : <Ruby key={i} text={part} />))}</>;
}
