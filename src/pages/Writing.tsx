import { useMemo, useState } from 'react';
import { useContent } from '../lib/progress';
import { useStore } from '../lib/store';
import { KANA_GROUPS } from '../data/kana';
import { DrawPad, StrokeOrder } from '../components/Strokes';
import { LEVEL_NAMES } from '../lib/data';
import { sample } from '../lib/japanese';
import { useStrandTimer } from '../lib/activity';

type Tab = 'hiragana' | 'katakana' | 'kanji';

export default function Writing() {
  useStrandTimer('study');
  const [tab, setTab] = useState<Tab>('hiragana');
  return (
    <div className="page">
      <h1>✍️ Writing</h1>
      <p className="muted">Free practice: watch the stroke order, trace over the guide, then write from memory. Each stroke is checked as you draw. Handwriting is also built into your reviews: once you know a kanji or kana well, "write it from memory" cards are added automatically.</p>
      <div className="tabs">
        {(['hiragana', 'katakana', 'kanji'] as Tab[]).map((t) => (
          <button key={t} className={tab === t ? 'sel' : ''} onClick={() => setTab(t)}>{t[0].toUpperCase() + t.slice(1)}</button>
        ))}
      </div>
      <CharPractice key={tab} tab={tab} />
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
