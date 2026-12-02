import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { LESSON_GROUPS, lessonById, LESSONS } from '../data/lessons';
import { LEVEL_NAMES } from '../lib/data';
import { useStore } from '../lib/store';
import { LessonView } from '../components/LessonView';
import { useStrandTimer } from '../lib/activity';

export default function Guide() {
  useStrandTimer('study');
  const { id } = useParams();
  const read = useStore((s) => s.lessons);
  useEffect(() => { window.scrollTo(0, 0); }, [id]);
  const lesson = id ? lessonById.get(id) : undefined;
  if (lesson) {
    const i = LESSONS.indexOf(lesson);
    const next = LESSONS[i + 1];
    return (
      <div className="page">
        <Link to="/guide" className="back">← All lessons</Link>
        <LessonView key={lesson.id} lesson={lesson} />
        <div className="row spread">
          {i > 0 ? <Link to={`/guide/${LESSONS[i - 1].id}`}>← {LESSONS[i - 1].title}</Link> : <span />}
          {next && <Link to={`/guide/${next.id}`}>{next.title} →</Link>}
        </div>
      </div>
    );
  }
  const total = LESSONS.length;
  const done = LESSONS.filter((l) => read[l.id]).length;
  return (
    <div className="page">
      <h1>📘 Guide</h1>
      <p className="muted">
        {total} short chapters on how Japanese works: why it's written and pronounced the way it is, how the grammar fits together,
        and where it came from. Each one opens the unit where you first need it, so you'll meet them on your path; you can also read ahead here. {done}/{total} completed.
      </p>
      {LESSON_GROUPS.map((g) => (
        <section key={g.level} className="card">
          <h3>{LEVEL_NAMES[g.level]}</h3>
          {g.lessons.map((l) => (
            <div key={l.id} className="conv-row">
              <span>{read[l.id] ? '✓' : '○'}</span>
              <Link to={`/guide/${l.id}`}>{l.title}</Link>
              <span className="muted small">{l.summary}</span>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
