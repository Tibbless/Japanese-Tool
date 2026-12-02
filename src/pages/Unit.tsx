import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useContent, sectionsOf, sectionItems, cardsForSection, isPassed, isUnlocked, isLearned, type Section, type Item } from '../lib/progress';
import { useStore } from '../lib/store';
import { LEVEL_NAMES, type Content, type Unit } from '../lib/data';
import { Learn, ItemView } from '../components/Learn';
import { lessonsForUnit } from '../data/lessons';
import { LessonView } from '../components/LessonView';
import { grammarById } from '../data/grammar';
import { QuizRunner, type QuizResult } from '../components/QuizRunner';
import { Rating } from '../lib/srs';
import { unitCheckpoint, levelExam, PASS_UNIT, PASS_EXAM, type Question } from '../lib/quiz';

const SECTION_LABEL: Record<Section, string> = { kana: 'Kana', kanji: 'Kanji', vocab: 'Vocabulary', grammar: 'Grammar' };
const BATCH = 8;

type Mode = { t: 'lesson'; id: string } | { t: 'overview' } | { t: 'learn'; section: Section; items: Item[] } | { t: 'browse'; section: Section } | { t: 'checkpoint'; qs: Question[] } | { t: 'result'; r: QuizResult };

export default function UnitPage() {
  const { id = '' } = useParams();
  const { content } = useContent();
  const s = useStore();
  const [mode, setMode] = useState<Mode>({ t: 'overview' });
  const nav = useNavigate();
  if (!content) return <p>Loading…</p>;
  const u = content.units.get(id);
  if (!u) return <div className="page"><p className="card">Unit not found. <Link to="/path">Back to path</Link></p></div>;
  if (!isUnlocked(content, u, s.units, s.exams)) return <div className="page"><p className="card">🔒 <strong>{u.title}</strong> is locked. Pass the previous checkpoint first, or test out of the level with its milestone exam. <Link to="/path">Back to path</Link></p></div>;
  const idx = content.order.indexOf(u);
  const nextUnit = content.order[idx + 1];
  const progress = s.units[u.id];

  const startCheckpoint = () => setMode({ t: 'checkpoint', qs: u.kind === 'exam' ? levelExam(content, u.level) : unitCheckpoint(content, u) });

  if (mode.t === 'lesson') {
    const l = lessonsForUnit(u.id).find((x) => x.id === mode.id)!;
    return (
      <div className="page">
        <Back onClick={() => setMode({ t: 'overview' })} label={u.title} />
        <LessonView key={l.id} lesson={l} onDone={() => setMode({ t: 'overview' })} />
      </div>
    );
  }

  if (mode.t === 'learn') {
    return (
      <div className="page">
        <Back onClick={() => setMode({ t: 'overview' })} label={u.title} />
        <h2>{SECTION_LABEL[mode.section]}</h2>
        <Learn key={mode.items.map((x) => x.key).join()} content={content} items={mode.items} onDone={() => {
          const st = useStore.getState();
          if (sectionItems(content, u, mode.section).every((it) => isLearned(content, it, st.cards))) st.markSection(u.id, mode.section);
          setMode({ t: 'overview' });
        }} />
      </div>
    );
  }

  if (mode.t === 'browse') {
    return (
      <div className="page">
        <Back onClick={() => setMode({ t: 'overview' })} label={u.title} />
        <h2>{SECTION_LABEL[mode.section]}</h2>
        <Flashcards items={sectionItems(content, u, mode.section)} render={(it) => <ItemView content={content} item={it} />} onFinish={() => setMode({ t: 'overview' })} />
      </div>
    );
  }

  if (mode.t === 'checkpoint') {
    return (
      <div className="page">
        <Back onClick={() => setMode({ t: 'overview' })} label={u.title} />
        <QuizRunner title={u.kind === 'exam' ? u.title : `${u.title} checkpoint`} questions={mode.qs} onDone={(r) => {
          const pass = u.kind === 'exam' ? PASS_EXAM : PASS_UNIT;
          if (u.kind === 'exam') s.recordExam(u.id, r.score, r.score >= pass);
          else {
            s.recordCheckpoint(u.id, r.score, r.score >= pass);
            // anything missed goes into (or stays in) the review queue
            if (r.score >= pass) for (const sec of sectionsOf(u)) s.seedCards(cardsForSection(content, u, sec), Rating.Good);
          }
          setMode({ t: 'result', r });
        }} />
      </div>
    );
  }

  if (mode.t === 'result') {
    const pass = u.kind === 'exam' ? PASS_EXAM : PASS_UNIT;
    const ok = mode.r.score >= pass;
    return (
      <div className="page">
        <div className={`card result ${ok ? 'ok' : 'bad'}`}>
          <h1>{ok ? (u.kind === 'exam' ? '🏆 Milestone reached!' : '🎉 Checkpoint passed!') : 'Keep going!'}</h1>
          <div className="stat-num">{mode.r.score}%</div>
          <p>{mode.r.correct} / {mode.r.total} correct · need {pass}% to pass</p>
          <div className="skills">
            {Object.entries(mode.r.bySkill).map(([k, v]) => <span key={k} className="tag">{k}: {Math.round((100 * v.c) / v.t)}%</span>)}
          </div>
          {u.kind === 'exam' && ok && <p>You've completed <strong>{LEVEL_NAMES[u.level]}</strong>{u.level > 1 ? <> and unlocked <strong>{LEVEL_NAMES[u.level - 1]}</strong>.</> : '. おめでとうございます! You have reached the end of the path.'}</p>}
          {mode.r.missed.length > 0 && (
            <details>
              <summary>Review what you missed ({mode.r.missed.length})</summary>
              <ul>{mode.r.missed.map((q) => <li key={q.id}>{q.reveal}</li>)}</ul>
            </details>
          )}
          <div className="row center">
            {!ok && <button className="primary" onClick={startCheckpoint}>Try again</button>}
            {ok && nextUnit && <button className="primary" onClick={() => { setMode({ t: 'overview' }); nav(`/unit/${nextUnit.id}`); }}>Next: {nextUnit.title} →</button>}
            <button onClick={() => setMode({ t: 'overview' })}>Back to unit</button>
            <Link to="/path" className="btn">Path</Link>
          </div>
        </div>
      </div>
    );
  }

  // ---- overview ----
  if (u.kind === 'exam') {
    const best = s.exams[u.id];
    return (
      <div className="page">
        <Back onClick={() => nav('/path')} label="Path" />
        <div className="card">
          <h1>🏆 {u.title}</h1>
          <p>
            {u.level === 6
              ? 'Show that you can read all hiragana and katakana: reading and listening questions.'
              : `A mixed exam covering all of ${LEVEL_NAMES[u.level]}: vocabulary, kanji readings, listening, and grammar.`}{' '}
            Score {PASS_EXAM}% or more to complete the milestone. Passing also counts as a <strong>placement test</strong>: every unit at this level and below is marked complete.
          </p>
          {best && <p>Best score: <strong>{best.score}%</strong> {best.passed ? '✓ passed' : ''}</p>}
          {u.level < 6 && <p className="muted small">Tip: also try a <Link to={`/read?level=${u.level}`}>graded reading</Link> and the <Link to="/speak">speaking drills</Link> at this level.</p>}
          <button className="primary" onClick={startCheckpoint}>Start exam</button>
        </div>
      </div>
    );
  }

  const sections = sectionsOf(u);
  const allStudied = sections.every((x) => sectionItems(content, u, x).every((it) => isLearned(content, it, s.cards)));
  return (
    <div className="page">
      <Back onClick={() => nav('/path')} label="Path" />
      <h1>{u.title} {isPassed(u, s.units, s.exams) && <span className="tag ok">✓ passed</span>}</h1>
      <p className="muted">The easiest way through is <Link to="/study">Today's session</Link>, which feeds you new items from this unit at a sustainable pace alongside your reviews. You can also learn a section directly here. Each item is shown once, recalled twice at growing gaps, then joins your reviews.</p>
      {lessonsForUnit(u.id).map((l) => (
        <div key={l.id} className={`card lesson-card ${s.lessons[l.id] ? 'done' : ''}`}>
          <div><h3>📘 {l.title} {s.lessons[l.id] && '✓'}</h3><p className="muted">{l.summary}</p></div>
          <button className={s.lessons[l.id] ? '' : 'primary'} onClick={() => setMode({ t: 'lesson', id: l.id })}>{s.lessons[l.id] ? 'Read again' : 'Read the lesson'}</button>
        </div>
      ))}
      <div className="sections">
        {sections.map((sec) => {
          const all = sectionItems(content, u, sec);
          const todo = all.filter((it) => !isLearned(content, it, s.cards));
          const n = all.length;
          const done = todo.length === 0;
          return (
            <div key={sec} className={`card section ${done ? 'done' : ''}`}>
              <h3>{SECTION_LABEL[sec]} {done && '✓'}</h3>
              <p className="muted">{n - todo.length} / {n} learned</p>
              <div className="bar"><div style={{ width: `${(100 * (n - todo.length)) / n}%` }} /></div>
              <Preview content={content} u={u} sec={sec} />
              <div className="row">
                {!done && <button className="primary" onClick={() => setMode({ t: 'learn', section: sec, items: todo.slice(0, BATCH) })}>Learn {Math.min(BATCH, todo.length)}</button>}
                <button onClick={() => setMode({ t: 'browse', section: sec })}>Browse</button>
              </div>
            </div>
          );
        })}
      </div>
      <div className="card checkpoint-card">
        <h3>🚩 Checkpoint</h3>
        <p>{progress?.best ? `Best score ${progress.best}%. ` : ''}Score {PASS_UNIT}% to unlock the next unit.{!allStudied && ' (Recommended: study all sections first, or take it now to test out.)'}</p>
        <button className={allStudied ? 'primary' : ''} onClick={startCheckpoint}>Take checkpoint</button>
      </div>
    </div>
  );
}

function Preview({ content, u, sec }: { content: Content; u: Unit; sec: Section }) {
  const text = useMemo(() => {
    const items = sectionItems(content, u, sec).slice(0, 12);
    if (sec === 'vocab') return items.map((i) => content.vocab.get(i.key)?.w).join('・');
    if (sec === 'grammar') return items.map((i) => grammarById.get(i.key)?.pattern).join('・');
    return items.map((i) => i.key).join(' ');
  }, [content, u, sec]);
  return <p className="preview jp">{text}</p>;
}

function Flashcards({ items, render, onFinish }: { items: Item[]; render: (it: Item) => React.ReactNode; onFinish: () => void }) {
  const [i, setI] = useState(0);
  const last = i === items.length - 1;
  return (
    <div>
      <div className="bar"><div style={{ width: `${(100 * (i + 1)) / items.length}%` }} /></div>
      <div className="muted small">{i + 1} / {items.length}</div>
      {render(items[i])}
      <div className="row">
        <button disabled={i === 0} onClick={() => setI(i - 1)}>← Previous</button>
        {last ? <button className="primary" onClick={onFinish}>Practice these →</button> : <button className="primary" onClick={() => setI(i + 1)}>Next →</button>}
      </div>
    </div>
  );
}

function Back({ onClick, label }: { onClick: () => void; label: string }) {
  return <button className="link back" onClick={onClick}>← {label}</button>;
}
