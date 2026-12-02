import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useContent, isPassed, isUnlocked, currentUnit } from '../lib/progress';
import { useStore } from '../lib/store';
import { lessonsForUnit } from '../data/lessons';

export default function PathPage() {
  const { content } = useContent();
  const units = useStore((s) => s.units);
  const exams = useStore((s) => s.exams);
  const lessonsRead = useStore((s) => s.lessons);
  const loc = useLocation();
  useEffect(() => {
    if (!content) return;
    const el = loc.hash ? document.querySelector(loc.hash) : document.querySelector('.unit-node.current');
    el?.scrollIntoView({ block: 'center' });
  }, [content, loc.hash]);
  if (!content) return <p>Loading…</p>;
  const cur = currentUnit(content, units, exams);

  return (
    <div className="page">
      <h1>Your path: zero → N1</h1>
      <p className="muted">
        Each unit teaches kanji, vocabulary and grammar, then ends in a <strong>checkpoint</strong> (80% to pass). Each level ends in a{' '}
        <strong>milestone exam</strong> (75% to pass). Already know some Japanese? Take any milestone exam as a placement test to skip ahead.
      </p>
      {content.stages.map((stage) => (
        <section key={stage.level} id={`level-${stage.level}`} className="stage">
          <h2>{stage.name} <span className="muted small">{stage.tagline}</span></h2>
          <div className="unit-grid">
            {stage.units.map((u) => {
              const passed = isPassed(u, units, exams);
              const open = isUnlocked(content, u, units, exams);
              const p = units[u.id];
              const cls = `unit-node ${u.kind} ${passed ? 'passed' : ''} ${u === cur ? 'current' : ''} ${open ? '' : 'locked'}`;
              const body = (
                <>
                  <div className="unit-title">{u.kind === 'exam' ? '🏆 ' : ''}{u.kind === 'kana' ? u.title.replace(/^(Hiragana|Katakana): /, '') : u.kind === 'exam' ? u.title : `Unit ${u.index}`}</div>
                  <div className="small muted">
                    {u.kind === 'kana' ? u.title.split(':')[0] : u.kind === 'exam' ? (exams[u.id] ? `Best ${exams[u.id].score}%` : 'Milestone') : u.kanji.slice(0, 6).join('') || `${u.vocab.length} words`}
                  </div>
                  {passed ? <div className="check">✓</div> : p?.sections.length ? <div className="small">{p.sections.length} studied</div> : null}
                  {lessonsForUnit(u.id).some((l) => !lessonsRead[l.id]) && <div className="lesson-badge" title="Has a lesson">📘</div>}
                </>
              );
              return open ? <Link key={u.id} to={`/unit/${u.id}`} className={cls}>{body}</Link> : <div key={u.id} className={cls} title="Pass the previous checkpoint to unlock">🔒 {body}</div>;
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
