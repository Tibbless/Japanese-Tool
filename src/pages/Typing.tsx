import { useEffect, useMemo, useRef, useState } from 'react';
import { useContent, useLevel } from '../lib/progress';
import { useStore } from '../lib/store';
import { ALL_KANA } from '../data/kana';
import { GRAMMAR, plainExample } from '../data/grammar';
import { splitForms, LEVEL_NAMES, type Vocab } from '../lib/data';
import { imeConvert, normJa, normKana, sample } from '../lib/japanese';
import { speak } from '../lib/speech';
import { useStrandTimer } from '../lib/activity';

type Drill = 'kana' | 'words' | 'listen' | 'sentences';
interface Item { show: string; sub?: string; audio?: string; accept: string[] }

const DRILLS: [Drill, string, string][] = [
  ['kana', 'Kana speed', 'Type the kana you see in romaji. Builds instant kana recognition.'],
  ['words', 'Word typing', 'See a word and its meaning, type its reading. Romaji turns into kana automatically.'],
  ['listen', 'Dictation', 'Listen and type what you hear in kana.'],
  ['sentences', 'Sentence typing (IME)', 'Type full sentences with kanji using your computer\'s Japanese keyboard (IME).'],
];
const ROUND_SECONDS = 60;

export default function Typing() {
  useStrandTimer('fluency');
  const [drill, setDrill] = useState<Drill | null>(null);
  const [level, setLevel] = useState<number | null>(null);
  const my = useLevel();
  const lv = level ?? Math.min(5, my);
  return (
    <div className="page">
      <h1>⌨️ Typing</h1>
      {!drill ? (
        <>
          <p className="muted">Timed {ROUND_SECONDS}-second rounds. Turn on a Japanese keyboard (IME) in your OS for the sentence drill; the other drills convert romaji for you.</p>
          <div className="form-row"><label>Level <select value={lv} onChange={(e) => setLevel(Number(e.target.value))}>{[5, 4, 3, 2, 1].map((l) => <option key={l} value={l}>{LEVEL_NAMES[l]}</option>)}</select></label></div>
          <div className="grid-2">
            {DRILLS.map(([id, name, desc]) => (
              <button key={id} className="card action drill" onClick={() => setDrill(id)}><h3>{name}</h3><p className="muted">{desc}</p></button>
            ))}
          </div>
          <BestScores />
        </>
      ) : <Round drill={drill} level={lv} onExit={() => setDrill(null)} />}
    </div>
  );
}

function BestScores() {
  const best = useStore((s) => s.notes['typing:best']);
  if (!best) return null;
  const b = JSON.parse(best) as Record<string, number>;
  return <p className="muted small">Best: {Object.entries(b).map(([k, v]) => `${k} ${v} chars/min`).join(' · ')}</p>;
}

function Round({ drill, level, onExit }: { drill: Drill; level: number; onExit: () => void }) {
  const { content } = useContent();
  const logActivity = useStore((s) => s.logActivity);
  const notes = useStore((s) => s.notes);
  const setNote = useStore((s) => s.setNote);
  const [item, setItem] = useState<Item | null>(null);
  const [typed, setTyped] = useState('');
  const [started, setStarted] = useState<number | null>(null);
  const [now, setNow] = useState(Date.now());
  const [stats, setStats] = useState({ chars: 0, done: 0, misses: 0 });
  const [flash, setFlash] = useState<'ok' | 'bad' | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const vocab = useMemo(() => (content ? [...content.vocab.values()].filter((v) => v.l === level) : []), [content, level]);

  const make = (): Item => {
    if (drill === 'kana') {
      const ks = sample(ALL_KANA.filter((k) => k.kana !== 'ー'), 3);
      return { show: ks.map((k) => k.kana).join(''), accept: [ks.map((k) => k.kana).join('')] };
    }
    if (drill === 'sentences') {
      const g = sample(GRAMMAR.filter((x) => x.level === level), 1)[0];
      const ex = sample(g.examples, 1)[0];
      const t = plainExample(ex.jp);
      return { show: t, sub: ex.en, audio: t, accept: [t] };
    }
    const v: Vocab = sample(vocab, 1)[0];
    const r = splitForms(v.r);
    return drill === 'listen' ? { show: '🔊', sub: '', audio: r[0], accept: r } : { show: splitForms(v.w)[0], sub: v.m, audio: r[0], accept: [...r, ...splitForms(v.w)] };
  };

  useEffect(() => { if (content || drill === 'kana' || drill === 'sentences') setItem(make()); }, [content]); // eslint-disable-line
  useEffect(() => { if (item?.audio && drill === 'listen') speak(item.audio); inputRef.current?.focus(); }, [item, drill]);
  useEffect(() => {
    if (!started) return;
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, [started]);

  const left = started ? Math.max(0, ROUND_SECONDS - (now - started) / 1000) : ROUND_SECONDS;
  const over = started !== null && left === 0;
  const cpm = started ? Math.round(stats.chars / Math.max(1 / 60, (Math.min(now - started, ROUND_SECONDS * 1000)) / 60000)) : 0;

  useEffect(() => {
    if (!over) return;
    logActivity('type', stats.done);
    const best = notes['typing:best'] ? JSON.parse(notes['typing:best']) : {};
    if ((best[drill] ?? 0) < cpm) setNote('typing:best', JSON.stringify({ ...best, [drill]: cpm }));
  }, [over]); // eslint-disable-line

  const kanaMode = drill !== 'sentences';
  const onChange = (raw: string) => {
    if (over) return;
    if (!started) setStarted(Date.now());
    const v = kanaMode ? imeConvert(raw) : raw;
    setTyped(v);
    if (!item) return;
    const ok = kanaMode ? item.accept.some((a) => normKana(a) === normKana(v)) : item.accept.some((a) => normJa(a) === normJa(v));
    if (ok) {
      setStats((s) => ({ ...s, chars: s.chars + normJa(item.accept[0]).length, done: s.done + 1 }));
      setFlash('ok');
      setTimeout(() => setFlash(null), 200);
      setTyped('');
      setItem(make());
    }
  };
  const skip = () => { setStats((s) => ({ ...s, misses: s.misses + 1 })); setFlash('bad'); setTimeout(() => setFlash(null), 400); setTyped(''); setItem(make()); };

  return (
    <div className="card typing">
      <div className="row spread">
        <button className="link" onClick={onExit}>← Drills</button>
        <span className="timer">{Math.ceil(left)}s</span>
        <span>{cpm} chars/min · {stats.done} done · {stats.misses} skipped</span>
      </div>
      {over ? (
        <div className="result">
          <h2>Time!</h2>
          <div className="stat-num">{cpm}</div><p>characters per minute · {stats.done} items</p>
          <button className="primary" onClick={() => { setStarted(null); setStats({ chars: 0, done: 0, misses: 0 }); setItem(make()); }}>Again</button>
        </div>
      ) : item && (
        <>
          <div className={`prompt ${flash ?? ''}`}>
            {drill === 'listen' ? <button className="big-audio" onClick={() => speak(item.audio!)}>🔊</button> : <span className={item.show.length > 10 ? 'prompt-text long' : 'prompt-text'}>{item.show}</span>}
            {item.sub && <div className="muted">{item.sub}</div>}
          </div>
          <input ref={inputRef} className="answer" value={typed} onChange={(e) => onChange(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape' || (e.key === 'Tab')) { e.preventDefault(); skip(); } }}
            placeholder={kanaMode ? 'type romaji…' : 'type with your Japanese IME…'} autoComplete="off" autoCapitalize="off" spellCheck={false} />
          <p className="muted small center">Timer starts when you type. Tab / Esc to skip{drill === 'listen' ? ' · click 🔊 to replay' : ''}.{flash === 'bad' && ` Answer: ${item.accept[0]}`}</p>
        </>
      )}
    </div>
  );
}
