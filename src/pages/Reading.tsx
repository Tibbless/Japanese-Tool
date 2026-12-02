import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ai, useAiStatus, type ReadingResponse } from '../lib/ai';
import { useContent, useLevel } from '../lib/progress';
import { useStore } from '../lib/store';
import { LEVEL_NAMES } from '../lib/data';
import { Ruby, spokenForm } from '../components/Ruby';
import { speak, stopSpeaking } from '../lib/speech';
import { BUILTIN_READINGS } from '../data/readings';
import { cardId } from '../lib/srs';
import { hasKanji } from '../lib/japanese';

const KINDS = ['short story', 'diary entry', 'email or letter', 'news article', 'opinion essay', 'notice or advertisement', 'dialogue'];

export default function Reading() {
  const status = useAiStatus();
  const myLevel = useLevel();
  const [params] = useSearchParams();
  const [level, setLevel] = useState(Number(params.get('level')) || Math.min(5, myLevel));
  const [topic, setTopic] = useState('');
  const [kind, setKind] = useState(KINDS[0]);
  const [doc, setDoc] = useState<(ReadingResponse & { id: string; level: number }) | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const history = useStore((s) => s.readings);

  const generate = async () => {
    setBusy(true); setErr('');
    try {
      const r = await ai.reading({ level, topic, kind });
      setDoc({ ...r, id: crypto.randomUUID(), level });
    } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };

  if (doc) return <ReadingView doc={doc} onBack={() => { stopSpeaking(); setDoc(null); }} />;

  return (
    <div className="page">
      <h1>📖 Graded reading</h1>
      <p className="muted">Read passages written for your level, with furigana, audio, vocabulary and comprehension questions.</p>
      <div className="card">
        <h3>✨ Generate a new passage</h3>
        {status && !status.ai ? <p className="muted">{status.error}</p> : (
          <>
            <div className="form-row">
              <label>Level <select value={level} onChange={(e) => setLevel(Number(e.target.value))}>{[5, 4, 3, 2, 1].map((l) => <option key={l} value={l}>{LEVEL_NAMES[l]}</option>)}</select></label>
              <label>Type <select value={kind} onChange={(e) => setKind(e.target.value)}>{KINDS.map((k) => <option key={k}>{k}</option>)}</select></label>
            </div>
            <input value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="Topic (optional): e.g. cats, a trip to Kyoto, working from home…" />
            <button className="primary" onClick={generate} disabled={busy || !status}>{busy ? 'Writing your passage…' : 'Generate'}</button>
            {err && <p className="error">{err}</p>}
          </>
        )}
      </div>
      <div className="card">
        <h3>Built-in passages</h3>
        {BUILTIN_READINGS.map((r) => (
          <div key={r.id} className="conv-row">
            <button className="link jp" onClick={() => setDoc(r)}><Ruby text={r.title} force /></button>
            <span className="tag">{LEVEL_NAMES[r.level]}</span>
            {history.find((h) => h.id === r.id)?.score !== undefined && <span className="muted small">score {history.find((h) => h.id === r.id)!.score}%</span>}
          </div>
        ))}
      </div>
    </div>
  );
}

function ReadingView({ doc, onBack }: { doc: ReadingResponse & { id: string; level: number }; onBack: () => void }) {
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
