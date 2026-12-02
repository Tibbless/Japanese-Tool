import { useState } from 'react';
import type { Lesson } from '../data/lessons';
import { useStore } from '../lib/store';
import { Prose } from './Ruby';

/** A lesson chapter followed by a short check: answering it (retrieval) marks the lesson as done. */
export function LessonView({ lesson, onDone }: { lesson: Lesson; onDone?: () => void }) {
  const markLesson = useStore((s) => s.markLesson);
  const read = useStore((s) => !!s.lessons[lesson.id]);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const done = Object.keys(answers).length === lesson.check.length;
  return (
    <article className="card lesson">
      <h2>📘 {lesson.title}</h2>
      <p className="muted">{lesson.summary}</p>
      <Prose text={lesson.body} />
      <div className="lesson-check">
        <h3>Quick check</h3>
        <p className="muted small">Answering from memory, instead of re-reading, is what makes it stick.</p>
        {lesson.check.map(([q, options, answer, why], i) => (
          <div key={i} className="rq">
            <p><strong>{i + 1}.</strong> {q}</p>
            <div className="options">
              {options.map((o, j) => (
                <button key={j} disabled={answers[i] !== undefined}
                  className={`option ${answers[i] !== undefined && j === answer ? 'right' : ''} ${answers[i] === j && j !== answer ? 'wrong' : ''}`}
                  onClick={() => { const next = { ...answers, [i]: j }; setAnswers(next); if (Object.keys(next).length === lesson.check.length) markLesson(lesson.id); }}>
                  {o}
                </button>
              ))}
            </div>
            {answers[i] !== undefined && <p className="small muted">{why}</p>}
          </div>
        ))}
        {(done || read) && <p className="ok"><strong>✓ Lesson complete</strong></p>}
        {onDone && <button className={done || read ? 'primary' : ''} onClick={onDone}>{done || read ? 'Continue →' : 'Skip for now'}</button>}
      </div>
    </article>
  );
}
