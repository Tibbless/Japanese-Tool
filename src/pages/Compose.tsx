import { useMemo, useState } from 'react';
import { PROMPTS, type Prompt } from '../data/compositions';
import { LEVEL_NAMES, loadedContent, allReadings } from '../lib/data';
import { useContent, useLevel } from '../lib/progress';
import { Ruby } from '../components/Ruby';
import { useStore } from '../lib/store';
import { useStrandTimer } from '../lib/activity';
import { parseTexts } from '../lib/parser';
import { reviewComposition, sentences, type Finding } from '../lib/composition';
import { lexiconFor, vocabFor, tokenize } from '../lib/reader';
import { imeConvert } from '../lib/japanese';

export default function Compose() {
  useStrandTimer('output');
  useContent(); // loads the word list used by the checks
  const [p, setP] = useState<Prompt | null>(null);
  const history = useStore((s) => s.compositions);
  if (p) return <Editor key={p.id} p={p} onBack={() => setP(null)} />;
  return (
    <div className="page">
      <h1>✍️ Composition</h1>
      <p className="muted">
        Writing is the skill the JLPT doesn't test, and the one college courses assign every week (作文). Write on a topic at your level, then get
        automatic checks: consistent style, possible typos, kanji you know but didn't use, target grammar. Compare with a model answer. For handwriting
        practice use Writing; here you type, with your computer's Japanese keyboard (IME) for kanji.
      </p>
      {[5, 4, 3, 2, 1].map((l) => (
        <div key={l} className="card">
          <h3>{LEVEL_NAMES[l]}</h3>
          {PROMPTS.filter((x) => x.level === l).map((x) => {
            const n = history.filter((h) => h.prompt === x.id).length;
            return (
              <div key={x.id} className="conv-row">
                <button className="link jp" onClick={() => setP(x)}><Ruby text={x.title} force /></button>
                <span className="muted small">{x.task}</span>
                {n > 0 && <span className="tag ok">written ×{n}</span>}
              </div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

function Editor({ p, onBack }: { p: Prompt; onBack: () => void }) {
  const level = useLevel();
  const saved = useStore((s) => s.compositions.find((c) => c.prompt === p.id));
  const save = useStore((s) => s.saveComposition);
  const [text, setText] = useState(saved?.text ?? '');
  const [romaji, setRomaji] = useState(false);
  const [findings, setFindings] = useState<Finding[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [showModel, setShowModel] = useState(false);
  const len = useMemo(() => [...text.replace(/\s/g, '')].length, [text]);

  const check = async () => {
    setBusy(true);
    try {
      const sents = sentences(text);
      const words = await parseTexts(sents);
      const c = loadedContent();
      const lex = c ? lexiconFor(c) : null;
      // kana words that are exactly the reading of a study-list word (not an inflected fragment like わたし → 渡す)
      const kana = lex ? sents.flatMap((x) => tokenize(lex, x).map((t) => ({ t, prev: x[t.start - 1] ?? '' }))).flatMap(({ t, prev }) => {
        if (/[一-龯]/.test(t.text) || /[一-龯々]/.test(prev)) return []; // kana right after a kanji is okurigana, not a word
        const exact = (lex.surfaces.get(t.text) ?? []).filter((e) => !e.v.id.startsWith('name:') && /[一-龯]/.test(e.v.w) && allReadings(e.v).includes(t.text));
        const v = exact.sort((a, b) => b.v.l - a.v.l || a.v.f - b.v.f)[0]?.v;
        return v ? [{ text: t.text, vocab: v }] : [];
      }) : undefined;
      setFindings(reviewComposition(text, p, words, (w) => (lex ? vocabFor(lex, w) : undefined), Math.min(5, level), kana));
      save(p.id, text);
    } catch (e) {
      setFindings([{ kind: 'warn', text: `The analyzer couldn't load (${(e as Error).message}). Only the length was checked: ${len} characters.` }]);
    } finally { setBusy(false); }
  };

  return (
    <div className="page">
      <button className="link back" onClick={onBack}>← Compositions</button>
      <div className="card">
        <span className="tag">{LEVEL_NAMES[p.level]}</span> <span className="tag">{p.style === 'polite' ? 'です・ます style' : 'だ・である style'}</span>
        <h2 className="jp"><Ruby text={p.title} /></h2>
        <p>{p.task}</p>
        <p className="small muted">Length: {p.min}–{p.max} characters. Try to use: {p.use.map((u) => `〜${u.split('|')[0]}`).join('、')}</p>
        <textarea className="jp compose-area" rows={10} value={text} placeholder="ここに書いてください。"
          onChange={(e) => setText(romaji ? imeConvert(e.target.value) : e.target.value)} />
        <div className="row spread">
          <label className="toggle"><input type="checkbox" checked={romaji} onChange={(e) => setRomaji(e.target.checked)} /> Convert romaji to kana as I type (no kanji; use your OS keyboard for kanji)</label>
          <span className={`small ${len < p.min ? 'muted' : 'ok'}`}>{len} / {p.min}–{p.max}</span>
        </div>
        <div className="row">
          <button className="primary" disabled={!text.trim() || busy} onClick={check}>{busy ? 'Checking…' : 'Check my writing'}</button>
          <button onClick={() => setShowModel(!showModel)}>{showModel ? 'Hide' : 'Show'} model answer</button>
        </div>
      </div>
      {findings && (
        <div className="card">
          <h3>Feedback</h3>
          <ul className="findings">{findings.map((f, i) => <li key={i} className={`f-${f.kind}`}>{f.kind === 'good' ? '✓' : f.kind === 'warn' ? '⚠️' : '💡'} {f.text}</li>)}</ul>
          <p className="muted small">These checks catch form, not meaning. Compare with the model answer, read yours aloud, and rewrite once: revising is where most of the learning happens.</p>
        </div>
      )}
      {showModel && (
        <div className="card">
          <h3>Model answer</h3>
          <div className="passage jp"><Ruby text={p.model} /></div>
          <p className="muted small">One way to write it, not the only one. Notice the connectors and the sentence endings.</p>
        </div>
      )}
    </div>
  );
}
