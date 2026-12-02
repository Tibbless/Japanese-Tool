import { useMemo, useState } from 'react';
import { useContent, useLevel } from '../lib/progress';
import { useStore } from '../lib/store';
import { KANA_GROUPS } from '../data/kana';
import { GRAMMAR } from '../data/grammar';
import { DrawPad, StrokeOrder } from '../components/Strokes';
import { ai, useAiStatus, type CheckResponse } from '../lib/ai';
import { Ruby, SpeakButton } from '../components/Ruby';
import { LEVEL_NAMES } from '../lib/data';
import { imeConvert, sample } from '../lib/japanese';

type Tab = 'hiragana' | 'katakana' | 'kanji' | 'compose';

export default function Writing() {
  const [tab, setTab] = useState<Tab>('hiragana');
  return (
    <div className="page">
      <h1>✍️ Writing</h1>
      <p className="muted">Learn correct stroke order: watch the animation, trace over the guide, then write from memory. Each stroke is checked as you draw.</p>
      <div className="tabs">
        {(['hiragana', 'katakana', 'kanji', 'compose'] as Tab[]).map((t) => (
          <button key={t} className={tab === t ? 'sel' : ''} onClick={() => setTab(t)}>{t === 'compose' ? 'Compose sentences' : t[0].toUpperCase() + t.slice(1)}</button>
        ))}
      </div>
      {tab === 'compose' ? <Compose /> : <CharPractice key={tab} tab={tab} />}
    </div>
  );
}

function CharPractice({ tab }: { tab: 'hiragana' | 'katakana' | 'kanji' }) {
  const { content } = useContent();
  const cards = useStore((s) => s.cards);
  const logActivity = useStore((s) => s.logActivity);
  const [level, setLevel] = useState<number | 'learned'>('learned');
  const [sel, setSel] = useState<string | null>(null);
  const [memory, setMemory] = useState(false);
  const [round, setRound] = useState(0);

  const chars: { ch: string; hint: string }[] = useMemo(() => {
    if (tab !== 'kanji') {
      return KANA_GROUPS.filter((g) => g.script === tab && g.id !== 'h6' && g.id !== 'k6').flatMap((g) => g.chars)
        .filter((c) => [...c.kana].length === 1).map((c) => ({ ch: c.kana, hint: c.romaji }));
    }
    if (!content) return [];
    const list = level === 'learned'
      ? [...content.kanji.values()].filter((k) => cards[`kanji:${k.c}:meaning`])
      : [...content.kanji.values()].filter((k) => k.l === level);
    return list.map((k) => ({ ch: k.c, hint: `${k.m.slice(0, 2).join(', ')} · ${[...k.on, ...k.kun].slice(0, 2).join('、')}` }));
  }, [tab, content, level, cards]);

  const current = chars.find((c) => c.ch === sel) ?? chars[0];
  const nextChar = () => {
    const i = chars.findIndex((c) => c.ch === current?.ch);
    setSel(chars[(i + 1) % chars.length].ch);
    setRound((r) => r + 1);
  };

  return (
    <div>
      {tab === 'kanji' && (
        <div className="form-row">
          <label>Kanji set <select value={level} onChange={(e) => setLevel(e.target.value === 'learned' ? 'learned' : Number(e.target.value))}>
            <option value="learned">Kanji I've learned</option>
            {[5, 4, 3, 2, 1].map((l) => <option key={l} value={l}>All {LEVEL_NAMES[l]}</option>)}
          </select></label>
        </div>
      )}
      {!current ? (
        <p className="muted">No kanji learned yet. Study a unit on your path, or choose a JLPT level above.</p>
      ) : (
        <div className="write-layout">
          <div className="card">
            <div className="row spread">
              <label className="toggle"><input type="checkbox" checked={memory} onChange={(e) => setMemory(e.target.checked)} /> From memory (hide guide)</label>
              <button onClick={() => setSel(sample(chars, 1)[0].ch)}>🎲 Random</button>
            </div>
            {memory ? (
              <div className="prompt"><div className="item-meaning">{current.hint}</div><div className="muted small">Write the character for this</div></div>
            ) : (
              <div className="row"><StrokeOrder ch={current.ch} size={120} /><div><div className="big-char">{current.ch}</div><div>{current.hint}</div></div></div>
            )}
            <DrawPad key={`${current.ch}-${round}-${memory}`} ch={current.ch} showGuide={!memory} onComplete={() => logActivity('write')} />
            <div className="row"><button className="primary" onClick={nextChar}>Next character →</button></div>
          </div>
          <div className="char-grid">
            {chars.slice(0, 400).map((c) => (
              <button key={c.ch} className={`char-btn ${c.ch === current.ch ? 'sel' : ''}`} onClick={() => setSel(c.ch)}>{c.ch}</button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function Compose() {
  const status = useAiStatus();
  const level = useLevel();
  const { content } = useContent();
  const cards = useStore((s) => s.cards);
  const logActivity = useStore((s) => s.logActivity);
  const [target, setTarget] = useState<{ text: string; meaning: string } | null>(null);
  const [sentence, setSentence] = useState('');
  const [kana, setKana] = useState(false);
  const [res, setRes] = useState<CheckResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const pick = () => {
    setRes(null); setSentence('');
    const learnedGrammar = GRAMMAR.filter((g) => cards[`grammar:${g.id}:cloze`]);
    const learnedVocab = content ? [...content.vocab.values()].filter((v) => cards[`vocab:${v.id}:meaning`]) : [];
    const pool = [
      ...learnedGrammar.map((g) => ({ text: g.pattern, meaning: `grammar: ${g.meaning}` })),
      ...learnedVocab.map((v) => ({ text: v.w, meaning: v.m })),
    ];
    const fallback = GRAMMAR.filter((g) => g.level === Math.min(5, level)).map((g) => ({ text: g.pattern, meaning: `grammar: ${g.meaning}` }));
    setTarget(sample(pool.length ? pool : fallback, 1)[0]);
  };

  const check = async () => {
    setBusy(true); setErr('');
    try { setRes(await ai.check({ sentence, target: target?.text, level })); logActivity('write'); } catch (e) { setErr((e as Error).message); }
    setBusy(false);
  };

  if (status && !status.ai) return <div className="card muted">{status.error}</div>;
  return (
    <div className="card">
      <p>Write your own sentence using a word or grammar point you've learned. Sakura will correct it and explain any mistakes.</p>
      {!target ? <button className="primary" onClick={pick}>Give me a prompt</button> : (
        <>
          <div className="prompt"><div className="big-word">{target.text}</div><div className="muted">{target.meaning}</div></div>
          <div className="row">
            <label className="toggle"><input type="checkbox" checked={kana} onChange={(e) => setKana(e.target.checked)} /> romaji → kana</label>
          </div>
          <textarea rows={3} value={sentence} onChange={(e) => setSentence(kana ? imeConvert(e.target.value) : e.target.value)} placeholder="Write a sentence in Japanese…" />
          <div className="row">
            <button className="primary" onClick={check} disabled={busy || !sentence.trim()}>{busy ? 'Checking…' : 'Check my sentence'}</button>
            <button onClick={pick}>New prompt</button>
          </div>
          {err && <p className="error">{err}</p>}
          {res && (
            <div className={`feedback ${res.ok ? 'ok' : 'bad'}`}>
              <strong>{res.score}/100 {res.ok ? '· Great!' : ''}</strong>
              <div className="jp big"><Ruby text={res.corrected} /> <SpeakButton text={res.corrected} /></div>
              <p>{res.feedback}</p>
              {!res.usedTarget && <p className="small">Tip: try to use 「{target.text}」 in your sentence.</p>}
            </div>
          )}
        </>
      )}
    </div>
  );
}
