import { useEffect, useMemo, useRef, useState } from 'react';
import type { Question } from '../lib/quiz';
import { normKana, imeConvert } from '../lib/japanese';
import { speak } from '../lib/speech';
import { useStore } from '../lib/store';
import { Rating } from '../lib/srs';

export interface QuizResult { score: number; correct: number; total: number; missed: Question[]; bySkill: Record<string, { c: number; t: number }> }

/** Runs a list of questions; optionally feeds results into the SRS for cards the learner already has. */
export function QuizRunner({ questions, onDone, title, updateSrs = true }: { questions: Question[]; onDone: (r: QuizResult) => void; title?: string; updateSrs?: boolean }) {
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [typed, setTyped] = useState('');
  const [checked, setChecked] = useState<boolean | null>(null);
  const results = useRef<{ q: Question; ok: boolean }[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const cards = useStore((s) => s.cards);
  const gradeCard = useStore((s) => s.gradeCard);
  const q = questions[i];

  useEffect(() => {
    setPicked(null); setTyped(''); setChecked(null);
    if (q?.audio && !q.main) speak(q.audio);
  }, [i, q]);

  useEffect(() => { if (q?.kind === 'type') inputRef.current?.focus(); }, [q]);

  const answer = (ok: boolean) => {
    setChecked(ok);
    results.current.push({ q, ok });
    if (updateSrs && q.card && cards[q.card] && cards[q.card].due <= Date.now()) gradeCard(q.card, ok ? Rating.Good : Rating.Again);
    if (q.audio && q.main) speak(q.audio);
  };

  const submitTyped = () => {
    if (checked !== null || !typed.trim()) return;
    const ok = q.input === 'romaji'
      ? (q.accept ?? []).some((a) => a.toLowerCase() === typed.trim().toLowerCase())
      : (q.accept ?? []).some((a) => normKana(a) === normKana(typed));
    answer(ok);
  };

  const next = () => {
    if (i + 1 < questions.length) { setI(i + 1); return; }
    const r = results.current;
    const correct = r.filter((x) => x.ok).length;
    const bySkill: QuizResult['bySkill'] = {};
    for (const x of r) { bySkill[x.q.skill] ??= { c: 0, t: 0 }; bySkill[x.q.skill].t++; if (x.ok) bySkill[x.q.skill].c++; }
    onDone({ score: Math.round((100 * correct) / Math.max(1, r.length)), correct, total: r.length, missed: r.filter((x) => !x.ok).map((x) => x.q), bySkill });
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (checked !== null && e.key === 'Enter') { e.preventDefault(); next(); return; }
      if (q?.kind === 'choice' && checked === null && /^[1-4]$/.test(e.key)) {
        const n = Number(e.key) - 1;
        if (q.options && n < q.options.length) { setPicked(n); answer(n === q.answer); }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const progress = useMemo(() => Math.round((100 * i) / questions.length), [i, questions.length]);
  if (!q) return <p>No questions.</p>;

  return (
    <div className="quiz card">
      <div className="quiz-head">
        {title && <strong>{title}</strong>}
        <span className="muted">{i + 1} / {questions.length}</span>
      </div>
      <div className="bar"><div style={{ width: `${progress}%` }} /></div>
      <p className="muted instruction">{q.instruction}</p>
      <div className="prompt">
        {q.main ? <span className={q.main.length > 12 ? 'prompt-text long' : 'prompt-text'}>{q.main}</span> : <button className="big-audio" onClick={() => speak(q.audio!)}>🔊</button>}
        {q.sub && <div className="muted">{q.sub}</div>}
      </div>
      {q.kind === 'choice' ? (
        <div className="options">
          {q.options!.map((o, n) => (
            <button
              key={n}
              disabled={checked !== null}
              className={`option ${checked !== null && n === q.answer ? 'right' : ''} ${checked === false && n === picked ? 'wrong' : ''}`}
              onClick={() => { setPicked(n); answer(n === q.answer); }}
            >
              <span className="key">{n + 1}</span> {o}
            </button>
          ))}
        </div>
      ) : (
        <form className="typed" onSubmit={(e) => { e.preventDefault(); if (checked === null) submitTyped(); else next(); }}>
          <input
            ref={inputRef}
            key={q.id}
            className={`answer ${checked === true ? 'right' : checked === false ? 'wrong' : ''}`}
            value={typed}
            onChange={(e) => setTyped(q.input === 'kana' ? imeConvert(e.target.value) : e.target.value)}
            placeholder={q.input === 'kana' ? 'type in romaji → かな' : 'type your answer'}
            readOnly={checked !== null}
            autoComplete="off" autoCapitalize="off" spellCheck={false}
          />
          {checked === null && <button className="primary">Check</button>}
        </form>
      )}
      {checked !== null && (
        <div className={`feedback ${checked ? 'ok' : 'bad'}`}>
          <strong>{checked ? '正解! Correct' : 'Not quite'}</strong>
          <div>{q.reveal}</div>
          <button className="primary" onClick={next} autoFocus>{i + 1 < questions.length ? 'Next ⏎' : 'Finish'}</button>
        </div>
      )}
    </div>
  );
}
