import { useMemo, useState } from 'react';
import { useContent, useLevel } from '../lib/progress';
import { useStore } from '../lib/store';
import { GRAMMAR, plainExample } from '../data/grammar';
import { splitForms, LEVEL_NAMES } from '../lib/data';
import { listen, recognitionAvailable, speak } from '../lib/speech';
import { sample, similarity, toHiragana } from '../lib/japanese';
import { Ruby, spokenForm, stripFurigana } from '../components/Ruby';
import { useStrandTimer } from '../lib/activity';

interface Target { text: string; reading?: string; en: string; ruby?: string; credit?: string }

export default function Speaking() {
  useStrandTimer('output');
  const { content } = useContent();
  const my = useLevel();
  const [level, setLevel] = useState<number | null>(null);
  const lv = level ?? Math.min(5, my);
  const [kind, setKind] = useState<'words' | 'sentences' | 'real'>('real');
  const [target, setTarget] = useState<Target | null>(null);
  const [heard, setHeard] = useState<string>('');
  const [score, setScore] = useState<number | null>(null);
  const [rec, setRec] = useState<null | (() => void)>(null);
  const [err, setErr] = useState('');
  const logActivity = useStore((s) => s.logActivity);
  const cards = useStore((s) => s.cards);

  const pool: Target[] = useMemo(() => {
    if (kind === 'sentences') return GRAMMAR.filter((g) => g.level === lv).flatMap((g) => g.examples.map((ex) => ({ text: plainExample(ex.jp), en: ex.en })));
    if (kind === 'real') {
      if (!content) return [];
      // real sentences (Tatoeba) for words at this level, preferring words you've learned
      const vs = [...content.vocab.values()].filter((v) => v.l === lv);
      const learned = vs.filter((v) => cards[`vocab:${v.id}:meaning`]);
      return (learned.length >= 10 ? learned : vs).flatMap((v) => (content.dict.get(v.id)?.x ?? []).slice(0, 1))
        .filter((x) => stripFurigana(x[0]).length <= 40)
        .map((x) => ({ text: stripFurigana(x[0]), ruby: x[0], reading: spokenForm(x[0]), en: x[1], credit: `Tatoeba #${parseInt(x[2], 36)}` }));
    }
    if (!content) return [];
    const vs = [...content.vocab.values()].filter((v) => v.l === lv);
    const learned = vs.filter((v) => cards[`vocab:${v.id}:meaning`]);
    return (learned.length >= 10 ? learned : vs).map((v) => ({ text: splitForms(v.w)[0], reading: splitForms(v.r)[0], en: v.m }));
  }, [kind, lv, content, cards]);

  const next = () => { setHeard(''); setScore(null); setErr(''); setTarget(sample(pool, 1)[0]); };

  const record = () => {
    if (!target) return;
    setErr(''); setHeard(''); setScore(null);
    const l = listen((t) => setHeard(t));
    setRec(() => l.stop);
    l.promise.then((alts) => {
      setRec(null);
      if (!alts.length) { setErr("I didn't catch that. Try again, a little louder."); return; }
      const best = Math.max(...alts.flatMap((a) => [similarity(a, target.text), target.reading ? similarity(toHiragana(a), toHiragana(target.reading)) : 0]));
      const bestAlt = alts.reduce((b, a) => (similarity(a, target.text) > similarity(b, target.text) ? a : b), alts[0]);
      setHeard(bestAlt);
      setScore(Math.round(best * 100));
      logActivity('speak');
    }, (e) => { setRec(null); setErr(e.message); });
  };

  return (
    <div className="page">
      <h1>🎤 Speaking</h1>
      <p className="muted">Shadowing practice: listen to a native-like voice, repeat it, and get a pronunciation match score from speech recognition.</p>
      {!recognitionAvailable() && <p className="card error">Speech recognition isn't available in this browser. Use Chrome or Edge (desktop or Android) or Safari 17+. You can still listen and shadow.</p>}
      <div className="form-row">
        <label>Level <select value={lv} onChange={(e) => { setLevel(Number(e.target.value)); setTarget(null); }}>{[5, 4, 3, 2, 1].map((l) => <option key={l} value={l}>{LEVEL_NAMES[l]}</option>)}</select></label>
        <label>Practice <select value={kind} onChange={(e) => { setKind(e.target.value as 'words' | 'sentences' | 'real'); setTarget(null); }}><option value="real">Real sentences (Tatoeba)</option><option value="sentences">Grammar sentences</option><option value="words">Words</option></select></label>
      </div>
      <div className="card speak-card">
        {!target ? <button className="primary" onClick={next} disabled={!pool.length}>Start</button> : (
          <>
            <div className="prompt">
              <span className={target.text.length > 10 ? 'prompt-text long' : 'prompt-text'}>{target.ruby ? <Ruby text={target.ruby} /> : target.text}</span>
              {target.reading && !target.ruby && target.reading !== target.text && <div>{target.reading}</div>}
              {target.credit && <div className="credit">{target.credit} · CC BY 2.0 FR</div>}
              <div className="muted">{target.en}</div>
            </div>
            <div className="row center">
              <button onClick={() => speak(target.reading ?? target.text)}>🔊 Listen</button>
              <button onClick={() => speak(target.reading ?? target.text, { rate: 0.6 })}>🐢 Slow</button>
              {rec ? <button className="rec" onClick={() => rec()}>■ Stop</button> : <button className="primary" onClick={record} disabled={!recognitionAvailable()}>🎤 Say it</button>}
              <button onClick={next}>Next →</button>
            </div>
            {heard && <p className="center">I heard: <span className="jp big">{heard}</span></p>}
            {score !== null && (
              <div className={`feedback ${score >= 80 ? 'ok' : 'bad'}`}>
                <strong>{score >= 90 ? '素晴らしい! Excellent' : score >= 80 ? 'Good!' : score >= 50 ? 'Close, try again' : 'Keep practicing'} · {score}% match</strong>
              </div>
            )}
            {err && <p className="error">{err}</p>}
          </>
        )}
      </div>
    </div>
  );
}
