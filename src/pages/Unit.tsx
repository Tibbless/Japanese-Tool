import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useContent, sectionsOf, cardsForSection, isPassed, isUnlocked, type Section } from '../lib/progress';
import { useStore } from '../lib/store';
import { LEVEL_NAMES, type Content, type Unit } from '../lib/data';
import { KANA_GROUPS } from '../data/kana';
import { grammarById } from '../data/grammar';
import { KanaCard, KanjiCard, VocabCard, GrammarCard } from '../components/ItemCards';
import { QuizRunner, type QuizResult } from '../components/QuizRunner';
import { unitCheckpoint, levelExam, kanaQuestion, vocabQuestions, kanjiQuestions, grammarQuestion, PASS_UNIT, PASS_EXAM, type Question } from '../lib/quiz';
import { sample, shuffle } from '../lib/japanese';

const SECTION_LABEL: Record<Section, string> = { kana: 'Kana', kanji: 'Kanji', vocab: 'Vocabulary', grammar: 'Grammar' };
const BATCH = 10;

type Mode = { t: 'overview' } | { t: 'study'; section: Section; batch: number } | { t: 'practice'; section: Section; batch: number; qs: Question[] } | { t: 'checkpoint'; qs: Question[] } | { t: 'result'; r: QuizResult };

export default function UnitPage() {
  const { id = '' } = useParams();
  const { content } = useContent();
  const s = useStore();
  const [mode, setMode] = useState<Mode>({ t: 'overview' });
  const nav = useNavigate();
  if (!content) return <p>Loading…</p>;
  const u = content.units.get(id);
  if (!u) return <p>Unit not found. <Link to="/path">Back to path</Link></p>;
  if (!isUnlocked(content, u, s.units, s.exams)) return <p>🔒 This unit is locked. Pass the previous checkpoint first. <Link to="/path">Back to path</Link></p>;
  const idx = content.order.indexOf(u);
  const nextUnit = content.order[idx + 1];
  const progress = s.units[u.id];

  const startCheckpoint = () => setMode({ t: 'checkpoint', qs: u.kind === 'exam' ? levelExam(content, u.level) : unitCheckpoint(content, u) });

  if (mode.t === 'study') {
    const items = sectionItems(content, u, mode.section);
    const batches = Math.ceil(items.length / BATCH);
    const slice = items.slice(mode.batch * BATCH, (mode.batch + 1) * BATCH);
    return (
      <div className="page">
        <Back onClick={() => setMode({ t: 'overview' })} label={u.title} />
        <h2>{SECTION_LABEL[mode.section]} {batches > 1 && <span className="muted">· set {mode.batch + 1} of {batches}</span>}</h2>
        <Flashcards key={`${mode.section}-${mode.batch}`} items={slice} render={(it) => renderItem(content, it)} onFinish={() =>
          setMode({ t: 'practice', section: mode.section, batch: mode.batch, qs: practiceFor(content, u, mode.section, slice) })
        } />
      </div>
    );
  }

  if (mode.t === 'practice') {
    const items = sectionItems(content, u, mode.section);
    const batches = Math.ceil(items.length / BATCH);
    return (
      <div className="page">
        <Back onClick={() => setMode({ t: 'overview' })} label={u.title} />
        <QuizRunner title={`Quick practice: ${SECTION_LABEL[mode.section]}`} questions={mode.qs} updateSrs={false} onDone={() => {
          const slice = items.slice(mode.batch * BATCH, (mode.batch + 1) * BATCH);
          s.addCards(cardsForItems(content, u, mode.section, slice));
          if (mode.batch + 1 < batches) setMode({ t: 'study', section: mode.section, batch: mode.batch + 1 });
          else { s.markSection(u.id, mode.section); setMode({ t: 'overview' }); }
        }} />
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
            if (r.score >= pass) for (const sec of sectionsOf(u)) s.addCards(cardsForSection(content, u, sec));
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
          {u.level < 6 && <p className="muted small">Tip: also try a <Link to={`/read?level=${u.level}`}>graded reading</Link> and a <Link to="/chat">conversation</Link> at this level.</p>}
          <button className="primary" onClick={startCheckpoint}>Start exam</button>
        </div>
      </div>
    );
  }

  const sections = sectionsOf(u);
  const allStudied = sections.every((x) => progress?.sections.includes(x));
  return (
    <div className="page">
      <Back onClick={() => nav('/path')} label="Path" />
      <h1>{u.title} {isPassed(u, s.units, s.exams) && <span className="tag ok">✓ passed</span>}</h1>
      <p className="muted">Study each section: you'll see each item, do a quick practice, and it joins your review queue. Then take the checkpoint.</p>
      <div className="sections">
        {sections.map((sec) => {
          const n = sectionItems(content, u, sec).length;
          const done = progress?.sections.includes(sec);
          return (
            <div key={sec} className={`card section ${done ? 'done' : ''}`}>
              <h3>{SECTION_LABEL[sec]} {done && '✓'}</h3>
              <p className="muted">{n} item{n > 1 ? 's' : ''}</p>
              <Preview content={content} u={u} sec={sec} />
              <button className={done ? '' : 'primary'} onClick={() => setMode({ t: 'study', section: sec, batch: 0 })}>{done ? 'Study again' : 'Study'}</button>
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

type Item = { kind: Section; key: string };

function sectionItems(c: Content, u: Unit, sec: Section): Item[] {
  switch (sec) {
    case 'kana': return KANA_GROUPS.filter((g) => u.kana?.includes(g.id)).flatMap((g) => g.chars.map((ch) => ({ kind: sec, key: ch.kana })));
    case 'kanji': return u.kanji.map((k) => ({ kind: sec, key: k }));
    case 'vocab': return u.vocab.filter((v) => c.vocab.has(v)).map((v) => ({ kind: sec, key: v }));
    case 'grammar': return u.grammar.map((g) => ({ kind: sec, key: g }));
  }
}

function cardsForItems(c: Content, u: Unit, sec: Section, items: Item[]) {
  const keys = new Set(items.map((i) => i.key));
  return cardsForSection(c, u, sec).filter((id) => {
    const key = id.slice(id.indexOf(':') + 1, id.lastIndexOf(':'));
    return keys.has(key);
  });
}

const kanaChar = (k: string) => KANA_GROUPS.flatMap((g) => g.chars).find((c) => c.kana === k)!;

function renderItem(c: Content, it: Item) {
  switch (it.kind) {
    case 'kana': return <KanaCard k={kanaChar(it.key)} />;
    case 'kanji': return <KanjiCard k={c.kanji.get(it.key)!} content={c} />;
    case 'vocab': return <VocabCard v={c.vocab.get(it.key)!} />;
    case 'grammar': return <GrammarCard g={grammarById.get(it.key)!} />;
  }
}

function practiceFor(c: Content, u: Unit, sec: Section, items: Item[]): Question[] {
  if (sec === 'kana') {
    const pool = items.map((i) => kanaChar(i.key));
    return shuffle(pool.map((k) => kanaQuestion(k, pool, false)));
  }
  if (sec === 'kanji') {
    const pool = [...c.kanji.values()].filter((k) => k.l === u.level);
    return shuffle(items.map((i) => kanjiQuestions(c.kanji.get(i.key)!, pool)[0]));
  }
  if (sec === 'vocab') {
    const pool = [...c.vocab.values()].filter((v) => v.l === u.level);
    return shuffle(items.map((i) => sample(vocabQuestions(c.vocab.get(i.key)!, pool).slice(0, 3), 1)[0]));
  }
  return items.map((i) => grammarQuestion(grammarById.get(i.key)!));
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
