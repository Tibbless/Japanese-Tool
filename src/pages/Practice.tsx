import { useEffect, useMemo, useRef, useState } from 'react';
import { useContent } from '../lib/progress';
import { useStore } from '../lib/store';
import { buildCtx, buildSet, weakItems, GENERATORS, type Ctx, type PQ } from '../lib/practice';
import { PracticeQuestion } from '../components/PracticeViews';
import type { Content } from '../lib/data';
import { useStrandTimer } from '../lib/activity';

interface Mode { id: string; icon: string; name: string; desc: string; types: string[]; n?: number; hearts?: number; timer?: number; weak?: boolean }
const ALL = Object.keys(GENERATORS);
const MODES: Mode[] = [
  { id: 'mix', icon: '🎲', name: 'Daily mix', desc: '20 questions across everything you know, every format mixed. 3 hearts: three misses and the run ends.', types: ALL, n: 20, hearts: 3 },
  { id: 'speed', icon: '⚡', name: 'Speed round', desc: '60 seconds of quick-fire true/false and multiple choice. Answers come back automatically.', types: ['tf', 'kanji', 'vocab', 'tf', 'grammar'], timer: 60 },
  { id: 'weak', icon: '🩹', name: 'Weak spots', desc: 'Items you missed here recently, plus fragile or forgotten cards from your reviews.', types: ['vocab', 'kanji', 'grammar', 'readctx', 'tf', 'cloze', 'meaning', 'match'], n: 15, weak: true },
  { id: 'sentences', icon: '💬', name: 'Real sentences', desc: 'Understand, listen to, dictate and rebuild real sentences that use your words.', types: ['meaning', 'listen', 'dictation', 'readctx', 'cloze', 'particle', 'order'], n: 15 },
  { id: 'grammar', icon: '🧩', name: 'Grammar & conjugation', desc: 'Cloze, particles, conjugation traps, transitive pairs and sentence building.', types: ['grammar', 'particle', 'conj', 'conjtype', 'trans', 'order'], n: 15 },
  { id: 'kanji', icon: '漢', name: 'Kanji & readings', desc: 'Readings in context, same-sound words, look-alike kanji, sound-part guesses and matching.', types: ['kanji', 'readctx', 'homophone', 'sound', 'lookalike', 'match', 'tf'], n: 15 },
  { id: 'listening', icon: '🎧', name: 'Listening', desc: 'Sentences, dictation, numbers and pitch accent, by ear only.', types: ['listen', 'dictation', 'numlisten', 'pitch'], n: 12 },
  { id: 'numbers', icon: '🔢', name: 'Numbers & counters', desc: 'Prices, dates, times and counters with all their sound changes (三本 さんぼん, 八日 ようか…). Endless.', types: ['number', 'numlisten'], n: 15 },
];

export default function Practice() {
  const { content } = useContent();
  if (!content) return <p className="page">Loading…</p>;
  return <Hub content={content} />;
}

function Hub({ content }: { content: Content }) {
  const s = useStore();
  const [stretch, setStretch] = useState(false);
  const [mode, setMode] = useState<Mode | null>(null);
  const [custom, setCustom] = useState<string[]>(['meaning', 'readctx', 'particle', 'conj', 'grammar', 'vocab']);
  const [run, setRun] = useState(0);
  const weak = useMemo(() => weakItems(s.cards, s.practice.misses), [s.cards, s.practice.misses]);
  const learnedCount = Object.keys(s.cards).length;
  useStrandTimer(mode?.timer ? 'fluency' : 'study'); // timed rounds are fluency practice

  if (mode) return <Runner key={run} content={content} mode={mode} stretch={stretch} weak={weak} onExit={() => setMode(null)} onAgain={() => setRun(run + 1)} />;

  return (
    <div className="page">
      <h1>🎲 Practice</h1>
      <p className="muted">
        Extra practice on top of your reviews, built from what you've studied, in many different formats so you can't coast on recognition alone.
        It doesn't change your review schedule, but anything you miss shows up in <b>Weak spots</b> until you get it right.
        {learnedCount < 20 && ' You haven\'t learned much yet, so questions are topped up from the start of your current level.'}
      </p>
      <label className="toggle"><input type="checkbox" checked={stretch} onChange={(e) => setStretch(e.target.checked)} /> Stretch mode: mix in material from your next units</label>
      <div className="practice-grid">
        {MODES.map((m) => (
          <button key={m.id} className="card action practice-mode" onClick={() => setMode(m)} disabled={m.weak && weak.size === 0}>
            <div className="pm-icon">{m.icon}</div>
            <div>
              <h3>{m.name}{m.weak ? ` (${weak.size})` : ''}</h3>
              <p className="muted small">{m.weak && weak.size === 0 ? 'Nothing weak right now. Nice!' : m.desc}</p>
              {s.practice.best[m.id] ? <p className="small">Best: <b>{s.practice.best[m.id]}</b></p> : null}
            </div>
          </button>
        ))}
      </div>
      <div className="card">
        <h3>Custom set</h3>
        <div className="type-chips">
          {ALL.map((t) => (
            <label key={t} className={`chip ${custom.includes(t) ? 'on' : ''}`}>
              <input type="checkbox" checked={custom.includes(t)} onChange={(e) => setCustom(e.target.checked ? [...custom, t] : custom.filter((x) => x !== t))} /> {GENERATORS[t].name}
            </label>
          ))}
        </div>
        <button className="primary" disabled={!custom.length} onClick={() => setMode({ id: 'custom', icon: '⚙️', name: 'Custom set', desc: '', types: custom, n: 15 })}>Start custom set</button>
      </div>
      <p className="muted small">{s.practice.answered.toLocaleString()} practice questions answered so far.</p>
    </div>
  );
}

function Runner({ content, mode, stretch, weak, onExit, onAgain }: { content: Content; mode: Mode; stretch: boolean; weak: Set<string>; onExit: () => void; onAgain: () => void }) {
  const store = useStore();
  const ctx: Ctx = useMemo(() => ({ ...buildCtx(content, store.cards, store.units, store.exams, stretch), weak: mode.weak ? weak : undefined }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [qs, setQs] = useState<PQ[]>(() => buildSet(ctx, mode.types, mode.n ?? 20));
  const [i, setI] = useState(0);
  const [hearts, setHearts] = useState(mode.hearts ?? 0);
  const [combo, setCombo] = useState(0);
  const [score, setScore] = useState(0);
  const [results, setResults] = useState<{ q: PQ; ok: boolean }[]>([]);
  const [ended, setEnded] = useState(false);
  const [now, setNow] = useState(Date.now());
  const started = useRef(Date.now());
  const answered = useRef<number>(-1);
  const timeLeft = mode.timer ? Math.max(0, mode.timer - (now - started.current) / 1000) : null;

  useEffect(() => {
    if (!mode.timer || ended) return;
    const t = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(t);
  }, [mode.timer, ended]);
  useEffect(() => { if (timeLeft === 0 && !ended) setEnded(true); }, [timeLeft, ended]);
  // endless modes: keep generating
  useEffect(() => { if (mode.timer && qs.length - i < 5) setQs((x) => [...x, ...buildSet(ctx, mode.types, 20)]); }, [i]); // eslint-disable-line react-hooks/exhaustive-deps

  const [isBest, setIsBest] = useState(false);
  useEffect(() => { if (ended) setIsBest(useStore.getState().practiceBest(mode.id, score)); }, [ended]); // eslint-disable-line react-hooks/exhaustive-deps

  const q = qs[i];
  const next = () => {
    if (ended) return;
    if (i + 1 >= qs.length && !mode.timer) { setEnded(true); return; }
    setI((x) => x + 1);
  };
  const onAnswered = (ok: boolean) => {
    if (answered.current === i) return;
    answered.current = i;
    store.practiceAnswer(q.item, ok);
    setResults((r) => [...r, { q, ok }]);
    if (ok) { setScore((s) => s + 10 * (1 + Math.floor(combo / 3))); setCombo((c) => c + 1); }
    else {
      setCombo(0);
      if (mode.hearts) setHearts((h) => { if (h - 1 <= 0) setTimeout(() => setEnded(true), 1500); return h - 1; });
    }
    if (mode.timer) setTimeout(next, ok ? 400 : 1300);
  };

  if (!qs.length) return (
    <div className="page"><div className="card"><p>Not enough material for this mode yet. Learn a few more items on your path first.</p><button onClick={onExit}>Back</button></div></div>
  );

  if (ended || !q) {
    const correct = results.filter((r) => r.ok).length;
    const byType = new Map<string, { c: number; t: number }>();
    for (const r of results) { const e = byType.get(r.q.label) ?? { c: 0, t: 0 }; e.t++; if (r.ok) e.c++; byType.set(r.q.label, e); }
    const missed = results.filter((r) => !r.ok);
    return (
      <div className="page">
        <div className="card result ok">
          <h1>{mode.hearts && hearts <= 0 ? '💔 Out of hearts' : mode.timer ? '⏱ Time!' : '🎉 Set complete'}</h1>
          <div className="stat-num">{score}</div>
          <p>{correct} / {results.length} correct{isBest && score > 0 ? ' · 🏆 new best!' : ` · best ${store.practice.best[mode.id] ?? score}`}</p>
          <div className="skills">{[...byType.entries()].map(([t, v]) => <span key={t} className="tag">{t}: {v.c}/{v.t}</span>)}</div>
          {missed.length > 0 && (
            <details open={missed.length <= 6}>
              <summary>What you missed ({missed.length}): these now appear in Weak spots</summary>
              <ul className="missed">{missed.map((r, k) => <li key={k} className="jp">{r.q.reveal}{r.q.rule ? <span className="muted small"> · {r.q.rule}</span> : null}</li>)}</ul>
            </details>
          )}
          <div className="row center">
            <button className="primary" onClick={onAgain}>Play again</button>
            <button onClick={onExit}>Practice menu</button>
          </div>
        </div>
      </div>
    );
  }

  const header = (
    <div className="practice-head">
      <span className="tag">{q.label}</span>
      {mode.hearts ? <span className="hearts">{'❤️'.repeat(Math.max(0, hearts))}{'🤍'.repeat(Math.max(0, (mode.hearts ?? 0) - hearts))}</span> : null}
      {timeLeft !== null ? <span className="timer">{Math.ceil(timeLeft)}s</span> : <span className="muted small">{i + 1} / {qs.length}</span>}
      <span className={`combo ${combo >= 3 ? 'hot' : ''}`}>{combo >= 3 ? `🔥 ×${1 + Math.floor(combo / 3)}` : ''} {score}</span>
    </div>
  );
  return (
    <div className="page practice-run">
      <button className="link back" onClick={() => setEnded(true)}>← End {mode.name}</button>
      <PracticeQuestion key={`${i}-${q.id}`} q={q} header={header} onAnswered={onAnswered} onNext={next} fast={!!mode.timer} />
    </div>
  );
}
