import { useEffect, useMemo, useRef, useState } from 'react';
import { useContent, useLevel } from '../lib/progress';
import { useStore } from '../lib/store';
import { conjugate, FORM_LABELS, type ConjForm } from '../lib/conjugate';
import { splitForms, LEVEL_NAMES, type Vocab } from '../lib/data';
import { imeConvert, normKana, sample } from '../lib/japanese';
import { speak } from '../lib/speech';
import { useStrandTimer } from '../lib/activity';

type Source = 'learned' | number;
interface Q { v: Vocab; f: ConjForm; kind: string; note: string }

const VERB_KEYS = Object.keys(FORM_LABELS);
const ADJ_KEYS = ['negative', 'past', 'pastneg', 'te', 'adverb', 'ba', 'tara', 'sou', 'sa', 'noun'];

export default function Conjugation() {
  useStrandTimer('study');
  const { content } = useContent();
  const level = Math.min(5, useLevel());
  const cards = useStore((s) => s.cards);
  const logActivity = useStore((s) => s.logActivity);
  const [source, setSource] = useState<Source>('learned');
  const [maxLevel, setMaxLevel] = useState(level); // forms taught at this level and easier
  const [kinds, setKinds] = useState({ verbs: true, adjectives: true, irregular: true });
  const [q, setQ] = useState<Q | null>(null);
  const [typed, setTyped] = useState('');
  const [result, setResult] = useState<boolean | null>(null);
  const [stats, setStats] = useState({ n: 0, ok: 0, streak: 0 });
  const inputRef = useRef<HTMLInputElement>(null);

  const pool = useMemo(() => {
    if (!content) return [];
    const all = [...content.vocab.values()].filter((v) => v.c && /^(v1|v5|vk|vs-i|vs-s|vs-c|adj-i|adj-ix|adj-na)/.test(v.c));
    const picked = source === 'learned' ? all.filter((v) => cards[`vocab:${v.id}:meaning`]) : all.filter((v) => v.l === source);
    return picked.filter((v) => {
      const isAdj = v.c!.startsWith('adj');
      const irregular = /^(vk|vs-i|vs-s|vs-c|v5k-s|v5r-i|v5aru|adj-ix)$/.test(v.c!);
      return (isAdj ? kinds.adjectives : kinds.verbs) || (irregular && kinds.irregular);
    });
  }, [content, source, cards, kinds]);

  const next = () => {
    setTyped(''); setResult(null);
    for (let tries = 0; tries < 30 && pool.length; tries++) {
      const v = sample(pool, 1)[0];
      const conj = conjugate(splitForms(v.w)[0], splitForms(v.r)[0], v.c);
      if (!conj) continue;
      const forms = conj.forms.filter((f) => f.level >= maxLevel && (VERB_KEYS.includes(f.key) || ADJ_KEYS.includes(f.key)) && f.key !== 'noun');
      if (!forms.length) continue;
      setQ({ v, f: sample(forms, 1)[0], kind: conj.label, note: conj.note });
      return;
    }
    setQ(null);
  };
  useEffect(() => { if (content) next(); }, [content, pool.length, maxLevel]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { inputRef.current?.focus(); }, [q]);

  const check = () => {
    if (!q || !typed.trim() || result !== null) return;
    const ok = normKana(typed) === normKana(q.f.kana) || typed.trim() === q.f.text;
    setResult(ok);
    setStats((s) => ({ n: s.n + 1, ok: s.ok + (ok ? 1 : 0), streak: ok ? s.streak + 1 : 0 }));
    speak(q.f.kana);
    logActivity('type');
  };

  if (!content) return <p className="page">Loading…</p>;
  return (
    <div className="page">
      <h1>🔄 Conjugation</h1>
      <p className="muted">
        Producing forms quickly is what turns grammar knowledge into speech. Each verb and adjective you know also gets a conjugation card in your reviews;
        this page is for focused drilling. Type in romaji: it turns into kana.
      </p>
      <div className="card form-row">
        <label>Words <select value={String(source)} onChange={(e) => setSource(e.target.value === 'learned' ? 'learned' : Number(e.target.value))}>
          <option value="learned">Words I've learned</option>
          {[5, 4, 3, 2, 1].map((l) => <option key={l} value={l}>All {LEVEL_NAMES[l]} words</option>)}
        </select></label>
        <label>Forms up to <select value={maxLevel} onChange={(e) => setMaxLevel(Number(e.target.value))}>
          <option value={5}>N5 (ます, て, た, ない, たい)</option><option value={4}>N4 (+ potential, passive, causative, conditionals…)</option><option value={3}>N3 (+ causative-passive)</option>
        </select></label>
        {(['verbs', 'adjectives', 'irregular'] as const).map((k) => (
          <label key={k} className="toggle"><input type="checkbox" checked={kinds[k]} onChange={(e) => setKinds({ ...kinds, [k]: e.target.checked })} /> {k}</label>
        ))}
      </div>
      {!q ? (
        <div className="card muted">{source === 'learned' ? 'No verbs or adjectives learned yet. Pick a JLPT level above, or learn some words first.' : 'No words match these filters.'}</div>
      ) : (
        <div className="card quiz">
          <div className="quiz-head"><span className="tag">{q.kind}</span><span className="muted">{stats.ok}/{stats.n} · 🔥 {stats.streak}</span></div>
          <div className="prompt">
            <span className="prompt-text">{splitForms(q.v.w)[0]}</span>
            {q.v.w !== q.v.r && <div>{splitForms(q.v.r)[0]}</div>}
            <div className="muted">{q.v.m.split(/[,;]/).slice(0, 2).join(', ')}</div>
          </div>
          <p className="instruction"><b>→ {q.f.label}</b></p>
          <form className="typed" onSubmit={(e) => { e.preventDefault(); if (result === null) check(); else next(); }}>
            <input ref={inputRef} className={`answer ${result === true ? 'right' : result === false ? 'wrong' : ''}`} value={typed}
              onChange={(e) => setTyped(imeConvert(e.target.value))} readOnly={result !== null} placeholder="romaji → かな" autoComplete="off" autoCapitalize="off" spellCheck={false} />
            {result === null ? <button className="primary">Check</button> : <button className="primary" autoFocus>Next ⏎</button>}
          </form>
          {result !== null && (
            <div className={`feedback ${result ? 'ok' : 'bad'}`}>
              <strong>{result ? '正解!' : 'Not quite'}: {q.f.text}{q.f.kana !== q.f.text ? ` (${q.f.kana})` : ''}</strong>
              {q.f.rule && <div>{q.f.rule}</div>}
              <div className="small muted">{q.note}</div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
