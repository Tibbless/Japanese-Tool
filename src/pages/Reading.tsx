import { useMemo, useState } from 'react';
import { useContent } from '../lib/progress';
import { useStore } from '../lib/store';
import { LEVEL_NAMES } from '../lib/data';
import { Ruby, spokenForm } from '../components/Ruby';
import { speak, stopSpeaking } from '../lib/speech';
import { BUILTIN_READINGS, type Passage } from '../data/readings';
import { cardId } from '../lib/srs';
import { hasKanji } from '../lib/japanese';

type Doc = Passage & { id: string; level: number };

export default function Reading() {
  const [doc, setDoc] = useState<Doc | null>(null);
  const history = useStore((s) => s.readings);
  if (doc) return <ReadingView doc={doc} onBack={() => { stopSpeaking(); setDoc(null); }} />;
  return (
    <div className="page">
      <h1>📖 Graded reading</h1>
      <p className="muted">
        Read for meaning first without the translation, then answer the questions. Turn furigana off once a passage feels easy:
        working out readings yourself is a harder but more effective kind of practice.
      </p>
      <div className="card">
        {BUILTIN_READINGS.map((r) => {
          const h = history.find((x) => x.id === r.id);
          return (
            <div key={r.id} className="conv-row">
              <span className="tag">{LEVEL_NAMES[r.level]}</span>
              <button className="link jp" onClick={() => setDoc(r)}><Ruby text={r.title} force /></button>
              {h?.score !== undefined && <span className="muted small">last score {h.score}%</span>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ReadingView({ doc, onBack }: { doc: Doc; onBack: () => void }) {
  const [showEn, setShowEn] = useState(false);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const addReading = useStore((s) => s.addReading);
  const addCards = useStore((s) => s.addCards);
  const cards = useStore((s) => s.cards);
  const settings = useStore((s) => s.settings);
  const update = useStore((s) => s.updateSettings);
  const { content } = useContent();
  const [saved, setSaved] = useState(false);
  const vocabIndex = useMemo(() => {
    const m = new Map<string, string>();
    if (content) for (const v of content.vocab.values()) m.set(v.w, v.id);
    return m;
  }, [content]);

  const answered = Object.keys(answers).length;
  const score = Math.round((100 * doc.questions.filter((q, i) => answers[i] === q.answer).length) / doc.questions.length);
  if (answered === doc.questions.length && !saved) {
    setSaved(true);
    addReading({ id: doc.id, level: doc.level, title: doc.title, score });
  }

  return (
    <div className="page reading">
      <button className="link back" onClick={onBack}>← Reading</button>
      <div className="card">
        <div className="row spread">
          <span className="tag">{LEVEL_NAMES[doc.level]}</span>
          <div className="row">
            <label className="toggle"><input type="checkbox" checked={settings.showFurigana} onChange={(e) => update({ showFurigana: e.target.checked })} /> Furigana</label>
            <button onClick={() => speak(spokenForm(doc.title + '。' + doc.passage))}>🔊 Read aloud</button>
            <button onClick={() => stopSpeaking()}>■</button>
          </div>
        </div>
        <h2 className="jp"><Ruby text={doc.title} /></h2>
        <div className="passage jp">{doc.passage.split(/\n+/).map((p, i) => <p key={i}><Ruby text={p} /></p>)}</div>
        <button className="link" onClick={() => setShowEn(!showEn)}>{showEn ? 'Hide' : 'Show'} translation</button>
        {showEn && <div className="translation">{doc.translation.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}</div>}
      </div>
      <div className="card">
        <h3>Key vocabulary</h3>
        {doc.vocab.map((w, i) => {
          const id = vocabIndex.get(w.word);
          const has = id && cards[cardId('vocab', id, 'meaning')];
          return (
            <div key={i} className="ex-row">
              <button className="icon-btn" onClick={() => speak(w.reading)}>🔊</button> <strong className="jp">{w.word}</strong> <span className="muted">【{w.reading}】</span> {w.meaning}{' '}
              {id && <button className="link small" disabled={!!has} onClick={() => addCards(hasKanji(w.word) ? [cardId('vocab', id, 'meaning'), cardId('vocab', id, 'reading')] : [cardId('vocab', id, 'meaning')])}>{has ? '✓ in reviews' : '+ review'}</button>}
            </div>
          );
        })}
      </div>
      <div className="card">
        <h3>Comprehension</h3>
        {doc.questions.map((q, i) => (
          <div key={i} className="rq">
            <p><strong>{i + 1}.</strong> <Ruby text={q.question} /></p>
            <div className="options">
              {q.options.map((o, j) => (
                <button key={j} disabled={answers[i] !== undefined} className={`option ${answers[i] !== undefined && j === q.answer ? 'right' : ''} ${answers[i] === j && j !== q.answer ? 'wrong' : ''}`} onClick={() => setAnswers({ ...answers, [i]: j })}><Ruby text={o} /></button>
              ))}
            </div>
            {answers[i] !== undefined && <p className="muted small">{q.explanation}</p>}
          </div>
        ))}
        {answered === doc.questions.length && <p className="result-line">Score: <strong>{score}%</strong></p>}
      </div>
    </div>
  );
}
