import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useContent } from '../lib/progress';
import { useStore } from '../lib/store';
import { LEVEL_NAMES } from '../lib/data';
import { Ruby, spokenForm } from '../components/Ruby';
import { speak, stopSpeaking } from '../lib/speech';
import { BUILTIN_READINGS, type Passage } from '../data/readings';
import { cardId } from '../lib/srs';
import { InteractiveText, useReaderTokens, useParserState, coverage, cardsFor } from '../components/Reader';
import { lookupWord } from '../lib/parser';
import { stripFurigana } from '../components/Ruby';
import { useStrandTimer } from '../lib/activity';

type Doc = Passage & { id: string; level: number };

const OWN = 'own';
const paragraphs = (d: { title: string; passage: string }) => [d.title, ...d.passage.split(/\n+/)].filter(Boolean);

export default function Reading() {
  useStrandTimer('input');
  const [doc, setDoc] = useState<Doc | null>(null);
  const [own, setOwn] = useState('');
  const history = useStore((s) => s.readings);
  const cards = useStore((s) => s.cards);
  const { content } = useContent();
  // ?level=N (from a unit page): that level's passages first
  const want = Number(useSearchParams()[0].get('level')) || 0;
  const list = useMemo(() => (want ? [...BUILTIN_READINGS].sort((a, b) => Number(b.level === want) - Number(a.level === want)) : BUILTIN_READINGS), [want]);
  // every passage's paragraphs, parsed together in one call
  const allParas = useMemo(() => BUILTIN_READINGS.flatMap((r) => paragraphs(r)), []);
  const { tokens } = useReaderTokens(content ? allParas : []);
  const cover = useMemo(() => {
    const m = new Map<string, number>();
    if (tokens.length) {
      let at = 0;
      for (const r of BUILTIN_READINGS) { const n = paragraphs(r).length; m.set(r.id, coverage(tokens.slice(at, at + n).flat(), cards).pct); at += n; }
    }
    return m;
  }, [tokens, cards]);
  if (doc) return <ReadingView doc={doc} onBack={() => { stopSpeaking(); setDoc(null); }} />;
  return (
    <div className="page">
      <h1>📖 Graded reading</h1>
      <p className="muted">
        Read for meaning first without the translation, then answer the questions. Tap any word for its reading, meaning and form.
        Furigana appear only on words whose reading you don't know well yet (smart furigana; change it in Settings).
        The percentage is how much of each text you already know: 90–98% is the sweet spot for learning from reading.
      </p>
      <div className="card">
        {want > 0 && !list.some((r) => r.level === want) && <p className="muted small">No passage at {LEVEL_NAMES[want]} yet: the nearest levels are below.</p>}
        {list.map((r) => {
          const h = history.find((x) => x.id === r.id);
          return (
            <div key={r.id} className={`conv-row${r.level === want ? ' current' : ''}`}>
              <span className="tag">{LEVEL_NAMES[r.level]}</span>
              <button className="link jp" onClick={() => setDoc(r)}><Ruby text={r.title} force /></button>
              {cover.has(r.id) && <span className={`small cover ${(cover.get(r.id) ?? 0) >= 90 ? 'good' : ''}`} title="Words in this text you already know">{cover.get(r.id)}% known</span>}
              {h?.score !== undefined && <span className="muted small">last score {h.score}%</span>}
            </div>
          );
        })}
      </div>
      <div className="card">
        <h3>Read your own text</h3>
        <p className="muted small">Paste anything in Japanese (a news article, lyrics, a message). Every word becomes tappable, with furigana on the words you don't know yet.</p>
        <textarea className="jp own-text" rows={5} value={own} onChange={(e) => setOwn(e.target.value)} placeholder="ここに日本語の文章を貼り付けてください。" />
        <button className="btn primary" disabled={!own.trim()} onClick={() => setDoc({ id: OWN, level: 0, title: '', passage: own.trim(), translation: '', vocab: [], questions: [] })}>Read ▶</button>
      </div>
    </div>
  );
}

/** Key words outside the study list: added from the full dictionary, with the sentence they appear in. */
function MineButton({ word, reading, passage }: { word: string; reading: string; passage: string }) {
  const mined = useStore((s) => s.mined);
  const cards = useStore((s) => s.cards);
  const mineWord = useStore((s) => s.mineWord);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const already = Object.values(mined).find((m) => m.forms.includes(word) || m.w === word);
  if (already && cards[`word:${already.id}:meaning`]) return <span className="muted small">✓ in reviews</span>;
  const add = async () => {
    setBusy(true);
    try {
      const entries = await lookupWord(word, reading);
      const e = entries.find((x) => x.readings.includes(reading)) ?? entries[0];
      if (!e) { setErr('not in the dictionary'); return; }
      // the sentence of the passage that contains the word, with the word marked
      const sentence = passage.split(/(?<=。)/).find((x) => stripFurigana(x).includes(word));
      mineWord(e, sentence ? markWordIn(sentence.trim(), word) : undefined, word);
    } catch (x) { setErr((x as Error).message); } finally { setBusy(false); }
  };
  return <>{err ? <span className="muted small">{err}</span> : <button className="link small" disabled={busy} onClick={add}>{busy ? '…' : '+ review'}</button>}</>;
}

/** Marks a word (given in plain text) inside a furigana-marked sentence with ⟦…⟧, when its edges fall between segments. */
function markWordIn(marked: string, word: string): string | undefined {
  const parts = marked.match(/\{[^|{}]+\|[^{}]+\}|[^{}]/g) ?? [];
  const plains = parts.map((p) => p.replace(/\{([^|{}]+)\|[^{}]+\}/, '$1'));
  for (let i = 0; i < parts.length; i++) {
    let acc = '';
    for (let j = i; j < parts.length && acc.length < word.length; j++) {
      acc += plains[j];
      if (acc === word) return [...parts.slice(0, i), '⟦', ...parts.slice(i, j + 1), '⟧', ...parts.slice(j + 1)].join('');
    }
  }
  return undefined;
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
  const paras = useMemo(() => (content ? paragraphs(doc) : []), [content, doc]);
  const { tokens, parsed } = useReaderTokens(paras);
  const parser = useParserState();
  const [highlight, setHighlight] = useState(true);
  const cov = useMemo(() => (tokens.length ? coverage(tokens.flat(), cards) : null), [tokens, cards]);
  const vocabIndex = useMemo(() => {
    const m = new Map<string, string>();
    if (content) for (const v of content.vocab.values()) m.set(v.w, v.id);
    return m;
  }, [content]);

  const answered = Object.keys(answers).length;
  const score = Math.round((100 * doc.questions.filter((q, i) => answers[i] === q.answer).length) / doc.questions.length);
  if (doc.questions.length && answered === doc.questions.length && !saved) {
    setSaved(true);
    addReading({ id: doc.id, level: doc.level, title: doc.title, score });
  }

  return (
    <div className="page reading">
      <button className="link back" onClick={onBack}>← Reading</button>
      <div className="card">
        <div className="row spread">
          {doc.id === OWN ? <span className="tag">Your text</span> : <span className="tag">{LEVEL_NAMES[doc.level]}</span>}
          <div className="row">
            <label className="toggle"><input type="checkbox" checked={settings.showFurigana} onChange={(e) => update({ showFurigana: e.target.checked })} /> Furigana</label>
            <label className="toggle" title="Hide furigana on words whose reading you know"><input type="checkbox" checked={settings.smartFurigana} disabled={!settings.showFurigana} onChange={(e) => update({ smartFurigana: e.target.checked })} /> Smart</label>
            <label className="toggle" title="Underline words you haven't learned"><input type="checkbox" checked={highlight} onChange={(e) => setHighlight(e.target.checked)} /> Mark new words</label>
            <button onClick={() => speak(spokenForm(doc.title + '。' + doc.passage))}>🔊 Read aloud</button>
            <button onClick={() => stopSpeaking()}>■</button>
          </div>
        </div>
        {cov && (
          <div className="coverage">
            <div className="bar"><div style={{ width: `${cov.pct}%` }} /></div>
            <span className="small">You know <strong>{cov.pct}%</strong> of the words here ({cov.known}/{cov.total}).
              <span className="muted">{parsed ? ' Analysed with the full parser and dictionary.' : parser === 'failed' ? ' The full parser could not load; using the word list only.' : ' Loading the full parser…'}</span></span>
            {cov.unknown.length > 0 && (
              <button className="link small" onClick={() => addCards(cov.unknown.flatMap((t) => cardsFor(t.vocab!.id, t.vocab!.w)))}>
                + Add the {cov.unknown.length} new word{cov.unknown.length === 1 ? '' : 's'} to reviews (learn them first, then read)
              </button>
            )}
          </div>
        )}
        {doc.title && <h2 className="jp"><Ruby text={doc.title} /></h2>}
        <InteractiveText text={doc.passage} highlight={highlight} />
        {doc.translation && <button className="link" onClick={() => setShowEn(!showEn)}>{showEn ? 'Hide' : 'Show'} translation</button>}
        {showEn && <div className="translation">{doc.translation.split(/\n+/).map((p, i) => <p key={i}>{p}</p>)}</div>}
      </div>
      {doc.vocab.length > 0 && <div className="card">
        <h3>Key vocabulary</h3>
        {doc.vocab.map((w, i) => {
          const id = vocabIndex.get(w.word);
          const has = id && cards[cardId('vocab', id, 'meaning')];
          return (
            <div key={i} className="ex-row">
              <button className="icon-btn" onClick={() => speak(w.reading)}>🔊</button> <strong className="jp">{w.word}</strong> <span className="muted">【{w.reading}】</span> {w.meaning}{' '}
              {id ? <button className="link small" disabled={!!has} onClick={() => addCards(cardsFor(id, w.word))}>{has ? '✓ in reviews' : '+ review'}</button>
                : <MineButton word={w.word} reading={w.reading} passage={doc.passage} />}
            </div>
          );
        })}
      </div>}
      {doc.questions.length > 0 && <div className="card">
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
      </div>}
    </div>
  );
}
