import { useState } from 'react';
import type { Content, Kanji, Vocab } from '../lib/data';
import { splitForms } from '../lib/data';
import type { GrammarPoint } from '../data/grammar';
import { clozeParts, plainExample, grammarById } from '../data/grammar';
import { Link } from 'react-router-dom';
import { KANA_ORIGIN, KANA_HINT, type KanaChar } from '../data/kana';
import { WordInsights, KanjiInsights } from './Insights';
import { SpeakButton } from './Ruby';
import { StrokeOrder } from './Strokes';
import { useStore } from '../lib/store';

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
      {KANA_HINT[k.kana] && <p className="mnemonic">💡 {KANA_HINT[k.kana]}</p>}
      {KANA_ORIGIN.get([...k.kana][0]) && (
        <p className="small muted">Origin: {[...k.kana][0]} comes from the kanji <span className="jp big-inline">{KANA_ORIGIN.get([...k.kana][0])}</span>, which was used for its sound in the 8th-century man'yōgana writing. {/[\u30a0-\u30ff]/.test(k.kana) ? 'Katakana took a fragment of the kanji.' : 'Hiragana grew out of writing the whole kanji quickly in cursive.'}</p>
      )}
      {/[がぎぐげござじずぜぞだぢづでどばびぶべぼガギグゲゴザジズゼゾダヂヅデドバビブベボ]/.test(k.kana) && <p className="small muted">The two dots (dakuten ゛) voice the consonant: k→g, s→z, t→d, h→b.</p>}
      {/[ぱぴぷぺぽパピプペポ]/.test(k.kana) && <p className="small muted">The circle (handakuten ゜) turns h into p. Historically Japanese "h" was once a p/f sound, which is why は-row gets the p.</p>}
      {/[ゃゅょャュョ]/.test(k.kana) && <p className="small muted">A small ゃ/ゅ/ょ merges with the kana before it into one syllable (one mora): き + ゃ = きゃ "kya".</p>}
      <NoteBox itemKey={`kana:${k.kana}`} />
    </div>
  );
}

export function KanjiCard({ k, content }: { k: Kanji; content: Content }) {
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
      <KanjiInsights k={k} content={content} />
      <NoteBox itemKey={`kanji:${k.c}`} />
    </div>
  );
}

export function VocabCard({ v, content }: { v: Vocab; content: Content }) {
  const reading = splitForms(v.r)[0];
  return (
    <div className="item-card">
      <div className="item-main column">
        <div className="big-word">{v.w}</div>
        {v.r !== v.w && <div className="item-sub">{v.r}</div>}
        <div className="item-meaning">{v.m}</div>
        {v.u && <div className="muted small">Note: <span className="jp">{v.u}</span></div>}
        <div className="row"><SpeakButton text={reading} label="Listen" /> <span className="tag">N{v.l}</span></div>
      </div>
      <WordInsights v={v} content={content} />
      <NoteBox itemKey={`vocab:${v.id}`} />
    </div>
  );
}

export function GrammarCard({ g }: { g: GrammarPoint }) {
  return (
    <div className="item-card">
      <div className="item-main column">
        <div className="big-word">{g.pattern}</div>
        <div className="item-meaning">{g.meaning}</div>
        <div className="formation"><span className="muted small">Formation</span> {g.formation}</div>
        <span className="tag">N{g.level}</span>
      </div>
      <p className="why-p">💡 {g.note}</p>
      <div className="examples">
        {g.examples.map((ex, i) => {
          const [before, target, after] = clozeParts(ex.jp);
          return (
            <div key={i} className="ex-row">
              <SpeakButton text={plainExample(ex.jp)} /> <span className="jp">{before}<mark>{target}</mark>{after}</span>
              <div className="muted">{ex.en}</div>
            </div>
          );
        })}
      </div>
      {g.see.length > 0 && (
        <p className="small">🔗 <b>Related:</b> {g.see.map((id, i) => {
          const o = grammarById.get(id)!;
          return <span key={id}>{i > 0 && ' · '}<Link to={`/dictionary?q=${encodeURIComponent(o.pattern)}`}>{o.pattern}</Link> <span className="muted">(N{o.level}, {o.meaning})</span></span>;
        })}</p>
      )}
      <NoteBox itemKey={`grammar:${g.id}`} />
    </div>
  );
}

export function NoteBox({ itemKey }: { itemKey: string }) {
  const note = useStore((s) => s.notes[itemKey] ?? '');
  const setNote = useStore((s) => s.setNote);
  const [open, setOpen] = useState(!!note);
  if (!open) return <button className="link small" onClick={() => setOpen(true)}>+ Add a mnemonic / note</button>;
  return <textarea className="note" placeholder="Your mnemonic or note…" value={note} onChange={(e) => setNote(itemKey, e.target.value)} rows={2} />;
}
