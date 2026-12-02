import { useMemo, useState } from 'react';
import type { Content, Kanji, Vocab } from '../lib/data';
import { splitForms } from '../lib/data';
import type { GrammarPoint } from '../data/grammar';
import { clozeParts, plainExample } from '../data/grammar';
import type { KanaChar } from '../data/kana';
import { SpeakButton, Ruby, Prose } from './Ruby';
import { StrokeOrder } from './Strokes';
import { ai, useAiStatus, type ExplainResponse } from '../lib/ai';
import { useStore } from '../lib/store';
import { useLevel } from '../lib/progress';

export function KanaCard({ k }: { k: KanaChar }) {
  return (
    <div className="item-card">
      <div className="item-main">
        <StrokeOrder ch={[...k.kana][0]} size={150} />
        <div>
          <div className="big-char">{k.kana}</div>
          <div className="item-sub">{k.romaji}{k.alt ? <span className="muted"> (also {k.alt.join(', ')})</span> : null}</div>
          <SpeakButton text={k.kana} />
        </div>
      </div>
      <NoteBox itemKey={`kana:${k.kana}`} />
    </div>
  );
}

export function KanjiCard({ k, content }: { k: Kanji; content: Content }) {
  const words = useMemo(() => [...content.vocab.values()].filter((v) => v.w.includes(k.c) && v.l >= k.l).slice(0, 6), [k, content]);
  return (
    <div className="item-card">
      <div className="item-main">
        <StrokeOrder ch={k.c} size={150} />
        <div>
          <div className="item-meaning">{k.m.join(', ')}</div>
          <table className="readings"><tbody>
            <tr><th>On'yomi</th><td>{k.on.join('、') || '-'}</td></tr>
            <tr><th>Kun'yomi</th><td>{k.kun.join('、') || '-'}</td></tr>
            <tr><th>Strokes</th><td>{k.s} · JLPT N{k.l}</td></tr>
          </tbody></table>
        </div>
      </div>
      {words.length > 0 && (
        <div className="examples">
          <div className="muted small">Words with {k.c}</div>
          {words.map((v) => (
            <div key={v.id} className="ex-row"><SpeakButton text={splitForms(v.r)[0]} /> <strong>{v.w}</strong> <span className="muted">【{v.r}】</span> {v.m}</div>
          ))}
        </div>
      )}
      <Explain kind="kanji" item={`${k.c} (${k.m.slice(0, 2).join(', ')})`} noteKey={`kanji:${k.c}`} />
      <NoteBox itemKey={`kanji:${k.c}`} />
    </div>
  );
}

export function VocabCard({ v }: { v: Vocab }) {
  const reading = splitForms(v.r)[0];
  return (
    <div className="item-card">
      <div className="item-main column">
        <div className="big-word">{v.w}</div>
        {v.r !== v.w && <div className="item-sub">{v.r}</div>}
        <div className="item-meaning">{v.m}</div>
        <div className="row"><SpeakButton text={reading} label="Listen" /> <span className="tag">N{v.l}</span></div>
      </div>
      <Explain kind="vocab" item={`${v.w}【${v.r}】 (${v.m})`} noteKey={`vocab:${v.id}`} />
      <NoteBox itemKey={`vocab:${v.id}`} />
    </div>
  );
}

export function GrammarCard({ g }: { g: GrammarPoint }) {
  const [before, target, after] = clozeParts(g.example);
  return (
    <div className="item-card">
      <div className="item-main column">
        <div className="big-word">{g.pattern}</div>
        <div className="item-meaning">{g.meaning}</div>
        <div className="formation"><span className="muted small">Formation</span> {g.formation}</div>
        <div className="example">
          <SpeakButton text={plainExample(g.example)} />{' '}
          <span className="jp">{before}<mark>{target}</mark>{after}</span>
          <div className="muted">{g.translation}</div>
        </div>
        <span className="tag">N{g.level}</span>
      </div>
      <Explain kind="grammar" item={`${g.pattern} (${g.meaning})`} noteKey={`grammar:${g.id}`} />
      <NoteBox itemKey={`grammar:${g.id}`} />
    </div>
  );
}

/** "Explain with AI": deeper explanation, mnemonic, and fresh example sentences. */
export function Explain({ kind, item, noteKey }: { kind: string; item: string; noteKey?: string }) {
  const status = useAiStatus();
  const level = useLevel();
  const [res, setRes] = useState<ExplainResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [q, setQ] = useState('');
  const setNote = useStore((s) => s.setNote);
  if (status && !status.ai) return null;
  const run = async () => {
    setBusy(true); setErr('');
    try { setRes(await ai.explain({ kind, item, level, question: q || undefined })); } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };
  return (
    <div className="explain">
      {!res && (
        <div className="row">
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask a question about this (optional)" onKeyDown={(e) => e.key === 'Enter' && run()} />
          <button onClick={run} disabled={busy}>{busy ? 'Thinking…' : '✨ Explain more'}</button>
        </div>
      )}
      {err && <p className="error">{err}</p>}
      {res && (
        <div className="ai-box">
          <Prose text={res.explanation} />
          {res.mnemonic && (
            <p className="mnemonic">💡 {res.mnemonic} <button className="link" onClick={() => setNote(noteKey ?? `${kind}:${item}`, res.mnemonic)}>save</button></p>
          )}
          {res.examples.map((ex, i) => (
            <div key={i} className="ex-row"><SpeakButton text={ex.jp} /> <span className="jp"><Ruby text={ex.jp} /></span><div className="muted">{ex.en}</div></div>
          ))}
          <button className="link" onClick={() => setRes(null)}>Ask something else</button>
        </div>
      )}
    </div>
  );
}

function NoteBox({ itemKey }: { itemKey: string }) {
  const note = useStore((s) => s.notes[itemKey] ?? '');
  const setNote = useStore((s) => s.setNote);
  const [open, setOpen] = useState(!!note);
  if (!open) return <button className="link small" onClick={() => setOpen(true)}>+ Add a mnemonic / note</button>;
  return <textarea className="note" placeholder="Your mnemonic or note…" value={note} onChange={(e) => setNote(itemKey, e.target.value)} rows={2} />;
}
