import { useEffect, useMemo, useRef, useState } from 'react';
import { useContent } from '../lib/progress';
import { useStore } from '../lib/store';
import type { Content } from '../lib/data';
import { buildMock, mockSpec, scoreMock, type MockSection, type MockResult } from '../lib/mock';
import { Marked } from '../components/QuizRunner';
import { Ruby } from '../components/Ruby';
import { speak, stopSpeaking } from '../lib/speech';
import { useStrandTimer } from '../lib/activity';

export default function Mock() {
  useStrandTimer('study');
  const { content, error } = useContent();
  if (error) return <p className="error page">{error}</p>;
  if (!content) return <p className="page">Loading…</p>;
  return <MockHome content={content} />;
}

function MockHome({ content }: { content: Content }) {
  const [level, setLevel] = useState<number | null>(null);
  const mocks = useStore((s) => s.mocks);
  if (level) return <MockRun key={level} content={content} level={level} onExit={() => { stopSpeaking(); setLevel(null); }} />;
  return (
    <div className="page">
      <h1>📝 Mock JLPT</h1>
      <p className="muted">
        A timed practice test laid out like the real JLPT: vocabulary (漢字読み, 表記, 文脈規定), grammar, reading and listening, scored on the official
        scale with the same pass marks and section minimums. You see the answers only at the end, as in the real exam.
      </p>
      <div className="grid-3">
        {[5, 4, 3, 2, 1].map((l) => {
          const spec = mockSpec(l);
          const best = mocks.filter((m) => m.level === l).sort((a, b) => b.total - a.total)[0];
          return (
            <section key={l} className="card mock-level">
              <h2>N{l}</h2>
              <p className="small muted">Pass: {spec.pass}/180 · {spec.groups.map((g) => `${g.jp} ≥ ${g.min}/${g.max}`).join(' · ')}</p>
              {best && <p className="small">Best: <strong>{best.total}</strong>/180 {best.passed ? '✅ pass' : '❌'}</p>}
              <button className="btn primary" onClick={() => setLevel(l)}>Start N{l} ▶</button>
            </section>
          );
        })}
      </div>
      {mocks.length > 0 && (
        <div className="card">
          <h3>History</h3>
          {mocks.slice(0, 15).map((m, i) => (
            <div key={i} className="conv-row small">
              <span className="tag">N{m.level}</span> {new Date(m.at).toLocaleDateString()} · <strong>{m.total}</strong>/180 {m.passed ? '✅' : '❌'}
              <span className="muted">{m.groups.map((g) => ` ${g.jp.replace(/（.*?）/, '')} ${g.score}`).join(' ·')}</span>
            </div>
          ))}
        </div>
      )}
      <p className="muted small">
        Not included: sentence ordering (★) and long listening dialogues, which need hand-written test items to have exactly one correct answer.
        The real JLPT also equates scores between test forms statistically; here each part is scaled from your raw percentage.
      </p>
    </div>
  );
}

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`;

function MockRun({ content, level, onExit }: { content: Content; level: number; onExit: () => void }) {
  const sections = useMemo(() => buildMock(content, level), [content, level]);
  const addMock = useStore((s) => s.addMock);
  const [si, setSi] = useState(-1); // -1 = intro of the next section
  const [next, setNext] = useState(0);
  const [qi, setQi] = useState(0);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [left, setLeft] = useState(0);
  const [result, setResult] = useState<MockResult | null>(null);
  const sec: MockSection | undefined = si >= 0 ? sections[si] : undefined;

  const finishSection = () => {
    stopSpeaking();
    if (si + 1 < sections.length) { setNext(si + 1); setSi(-1); return; }
    const r = scoreMock(level, sections, answers);
    setResult(r);
    addMock(r);
  };
  const finishRef = useRef(finishSection);
  finishRef.current = finishSection;
  useEffect(() => {
    if (!sec) return;
    const t = setInterval(() => setLeft((x) => { if (x <= 1) { clearInterval(t); setTimeout(() => finishRef.current(), 0); return 0; } return x - 1; }), 1000);
    return () => clearInterval(t);
  }, [sec]);

  if (result) return <MockResults sections={sections} answers={answers} r={result} onExit={onExit} />;
  if (!sec) {
    const s = sections[next];
    return (
      <div className="page">
        <div className="card mock-intro">
          <span className="tag">N{level} · part {next + 1} of {sections.length}</span>
          <h2>{s.jp} <span className="muted">{s.name}</span></h2>
          <p>{s.questions.length} questions · {fmt(s.seconds)} minutes</p>
          {s.listening && <p className="muted small">Each recording plays once automatically; you may replay it once. You can't go back to earlier listening questions.</p>}
          <div className="row">
            <button className="btn primary" onClick={() => { setSi(next); setQi(0); setLeft(s.seconds); }}>Begin ▶</button>
            <button className="btn" onClick={onExit}>Quit</button>
          </div>
        </div>
      </div>
    );
  }
  const q = sec.questions[qi];
  const answeredN = sec.questions.filter((x) => answers[x.id] !== undefined).length;
  return (
    <div className="page mock">
      <div className="card">
        <div className="row spread">
          <span className="tag">N{level} {sec.jp}</span>
          <span className={`timer ${left < 60 ? 'low' : ''}`}>⏱ {fmt(left)}</span>
        </div>
        {!sec.listening && (
          <div className="qnav">
            {sec.questions.map((x, i) => (
              <button key={x.id} className={`${i === qi ? 'cur' : ''} ${answers[x.id] !== undefined ? 'done' : ''}`} onClick={() => setQi(i)}>{i + 1}</button>
            ))}
          </div>
        )}
        <MockQuestion key={q.id} q={q} n={qi + 1} picked={answers[q.id]} onPick={(i) => setAnswers({ ...answers, [q.id]: i })} />
        <div className="row spread">
          {!sec.listening ? <button disabled={qi === 0} onClick={() => setQi(qi - 1)}>← Back</button> : <span />}
          <span className="muted small">{answeredN}/{sec.questions.length} answered</span>
          {qi + 1 < sec.questions.length
            ? <button className="primary" disabled={sec.listening && answers[q.id] === undefined} onClick={() => setQi(qi + 1)}>Next →</button>
            : <button className="primary" onClick={() => { if (answeredN === sec.questions.length || confirm('Some questions are unanswered. Finish this part anyway?')) finishSection(); }}>Finish part ✓</button>}
        </div>
      </div>
    </div>
  );
}

function MockQuestion({ q, n, picked, onPick }: { q: MockSection['questions'][number]; n: number; picked?: number; onPick: (i: number) => void }) {
  const [plays, setPlays] = useState(0);
  useEffect(() => { if (q.audio) { speak(q.audio); setPlays(1); } }, [q]);
  return (
    <div className="mock-q">
      <p className="muted small">{q.type}</p>
      {q.passage && <div className="passage jp mock-passage">{q.passage.split(/\n+/).map((p, i) => <p key={i}><Ruby text={p} /></p>)}</div>}
      <p><strong>問{n}</strong> {q.instruction}</p>
      {q.prompt && <p className="jp mock-prompt"><Marked text={q.prompt} /></p>}
      {q.audio && <button className="big-audio" disabled={plays >= 2} onClick={() => { speak(q.audio!); setPlays(plays + 1); }}>🔊 {plays >= 2 ? '' : 'Replay'}</button>}
      <div className="options">
        {q.options.map((o, i) => (
          <button key={i} className={`option jp ${picked === i ? 'chosen' : ''}`} onClick={() => onPick(i)}>
            <span className="key">{i + 1}</span> <Ruby text={o} />
          </button>
        ))}
      </div>
    </div>
  );
}

function MockResults({ sections, answers, r, onExit }: { sections: MockSection[]; answers: Record<string, number>; r: MockResult; onExit: () => void }) {
  const types = new Map<string, [number, number]>();
  for (const q of sections.flatMap((s) => s.questions)) {
    const t = types.get(q.type) ?? [0, 0];
    t[1]++; if (answers[q.id] === q.answer) t[0]++;
    types.set(q.type, t);
  }
  const wrong = sections.flatMap((s) => s.questions.filter((q) => answers[q.id] !== q.answer).map((q) => ({ s, q })));
  return (
    <div className="page">
      <div className="card">
        <h2>N{r.level} result: {r.passed ? '合格 Pass ✅' : '不合格 Fail ❌'}</h2>
        <p>Total <strong>{r.total}</strong>/180 (pass mark {r.pass})</p>
        <table className="mock-table">
          <thead><tr><th>Section</th><th>Score</th><th>Minimum</th><th /></tr></thead>
          <tbody>
            {r.groups.map((g) => <tr key={g.jp}><td>{g.jp}</td><td>{g.score}/{g.max}</td><td>{g.min}</td><td>{g.ok ? '✓' : '✗ below minimum'}</td></tr>)}
          </tbody>
        </table>
        {!r.passed && r.total >= r.pass && <p className="small">Your total is high enough, but one section is below its minimum. On the real JLPT that is a fail too.</p>}
        <h3>By question type</h3>
        <div className="row wrap">{[...types].map(([t, [a, b]]) => <span key={t} className="tag">{t} {a}/{b}</span>)}</div>
        <div className="row"><button className="btn primary" onClick={onExit}>Done</button></div>
      </div>
      {wrong.length > 0 && (
        <div className="card">
          <h3>Review your mistakes ({wrong.length})</h3>
          {wrong.map(({ s, q }) => (
            <div key={q.id} className="ex-row">
              <span className="tag">{s.jp}</span> <span className="muted small">{q.type}</span>
              {q.prompt && <div className="jp"><Marked text={q.prompt} /></div>}
              {q.audio && <button className="icon-btn" onClick={() => speak(q.audio!)}>🔊</button>}
              {q.passage && <div className="small">{q.instruction}</div>}
              <div className="small">
                {answers[q.id] !== undefined && <>Your answer: <span className="bad"><Ruby text={q.options[answers[q.id]]} /></span> · </>}
                Correct: <strong className="ok"><Ruby text={q.options[q.answer]} /></strong>
              </div>
              <div className="muted small jp"><Ruby text={q.explain} /></div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
