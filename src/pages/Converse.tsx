import { useEffect, useRef, useState } from 'react';
import { DIALOGUES, type Dialogue } from '../data/dialogues';
import { LEVEL_NAMES } from '../lib/data';
import { Ruby, spokenForm, stripFurigana } from '../components/Ruby';
import { speak, stopSpeaking, listen, recognitionAvailable } from '../lib/speech';
import { similarity, toHiragana, imeConvert } from '../lib/japanese';
import { useStore } from '../lib/store';
import { useStrandTimer } from '../lib/activity';

/** How close an attempt is to the model line: by kana reading, and by text when recognition returns kanji. */
function closeness(attempt: string, jp: string) {
  const strip = (s: string) => s.replace(/[、。！？!?「」…・\s]/g, '');
  const model = strip(toHiragana(spokenForm(jp)));
  return Math.max(similarity(strip(toHiragana(attempt)), model), similarity(strip(attempt), strip(stripFurigana(jp))));
}

export default function Converse() {
  useStrandTimer('output');
  const [d, setD] = useState<Dialogue | null>(null);
  const done = useStore((s) => s.practice.best);
  useEffect(() => () => stopSpeaking(), []);
  if (d) return <DialogueView key={d.id} d={d} onBack={() => { stopSpeaking(); setD(null); }} />;
  return (
    <div className="page">
      <h1>🗣️ Conversation</h1>
      <p className="muted">
        College courses are built around model conversations: you learn a short exchange in a real situation, then perform it until it comes out
        without thinking. Listen first, then take one of the parts: the app plays the other person, you say (or type) your lines from the English cue.
        The notes explain the social side, such as how to refuse politely or which forms to use with whom.
      </p>
      {[5, 4, 3, 2, 1].map((l) => (
        <div key={l} className="card">
          <h3>{LEVEL_NAMES[l]}</h3>
          {DIALOGUES.filter((x) => x.level === l).map((x) => (
            <div key={x.id} className="conv-row">
              <button className="link jp" onClick={() => setD(x)}><Ruby text={x.title} force /></button>
              <span className="muted small">{x.situation}</span>
              {done[`conv:${x.id}`] ? <span className="tag ok">best {done[`conv:${x.id}`]}%</span> : null}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

function DialogueView({ d, onBack }: { d: Dialogue; onBack: () => void }) {
  const [tab, setTab] = useState<'listen' | 'play'>('listen');
  const [showEn, setShowEn] = useState(false);
  const [playing, setPlaying] = useState<number | null>(null);
  const stopRef = useRef(false);
  const playAll = (from = 0) => {
    stopRef.current = false;
    const step = (i: number) => {
      if (stopRef.current || i >= d.lines.length) { setPlaying(null); return; }
      setPlaying(i);
      speak(spokenForm(d.lines[i].jp), { onEnd: () => setTimeout(() => step(i + 1), 500) });
    };
    step(from);
  };
  const stop = () => { stopRef.current = true; stopSpeaking(); setPlaying(null); };
  return (
    <div className="page">
      <button className="link back" onClick={onBack}>← Conversations</button>
      <div className="card">
        <span className="tag">{LEVEL_NAMES[d.level]}</span>
        <h2 className="jp"><Ruby text={d.title} /></h2>
        <p className="muted">{d.situation}</p>
        <div className="seg">
          <button className={tab === 'listen' ? 'primary' : ''} onClick={() => { stop(); setTab('listen'); }}>🎧 Listen & read</button>
          <button className={tab === 'play' ? 'primary' : ''} onClick={() => { stop(); setTab('play'); }}>🎭 Role-play</button>
        </div>
      </div>
      {tab === 'listen' ? (
        <div className="card dialogue">
          <div className="row">
            {playing === null ? <button className="primary" onClick={() => playAll()}>▶ Play the conversation</button> : <button onClick={stop}>■ Stop</button>}
            <label className="toggle"><input type="checkbox" checked={showEn} onChange={(e) => setShowEn(e.target.checked)} /> English</label>
          </div>
          {d.lines.map((l, i) => (
            <div key={i} className={`dl-line who-${l.who} ${playing === i ? 'playing' : ''}`}>
              <span className="dl-who">{l.who === 'A' ? d.roles.A : d.roles.B}</span>
              <div>
                <div className="jp dl-jp"><Ruby text={l.jp} /> <button className="icon-btn" onClick={() => speak(spokenForm(l.jp))}>🔊</button></div>
                {showEn && <div className="muted small">{l.en}</div>}
              </div>
            </div>
          ))}
          <h3>Notes</h3>
          <ul>{d.notes.map((n, i) => <li key={i}>{n}</li>)}</ul>
        </div>
      ) : <RolePlay d={d} />}
    </div>
  );
}

function RolePlay({ d }: { d: Dialogue }) {
  const [role, setRole] = useState<'A' | 'B' | null>(null);
  const [i, setI] = useState(0);
  const [attempt, setAttempt] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [scores, setScores] = useState<number[]>([]);
  const [rec, setRec] = useState<null | (() => void)>(null);
  const [err, setErr] = useState('');
  const [hidePartner, setHidePartner] = useState(false);
  const logActivity = useStore((s) => s.logActivity);
  const practiceBest = useStore((s) => s.practiceBest);
  const line = d.lines[i];
  const mine = role && line?.who === role;

  // the partner's lines are spoken automatically
  useEffect(() => {
    if (!role || !line) return;
    setAttempt(''); setRevealed(false); setErr('');
    if (line.who !== role) speak(spokenForm(line.jp));
  }, [role, i]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!role) {
    return (
      <div className="card">
        <p>Choose your part. You'll see the English of your lines as cues; say them in Japanese, then compare with the model.</p>
        <div className="row">
          <button className="primary" onClick={() => setRole('A')}>Play {d.roles.A}</button>
          <button className="primary" onClick={() => setRole('B')}>Play {d.roles.B}</button>
        </div>
        <label className="toggle"><input type="checkbox" checked={hidePartner} onChange={(e) => setHidePartner(e.target.checked)} /> Listening challenge: hide the other person's text</label>
      </div>
    );
  }
  if (!line) {
    const avg = scores.length ? Math.round((100 * scores.reduce((a, b) => a + b, 0)) / scores.length) : 0;
    return (
      <div className="card">
        <h3>おつかれさまでした!</h3>
        <p>You said {scores.length} line{scores.length === 1 ? '' : 's'}, on average <strong>{avg}%</strong> like the model.</p>
        <p className="muted small">Perform it again until it flows; then swap parts. Being able to say the whole exchange without cues is the goal.</p>
        <div className="row">
          <button className="primary" onClick={() => { setI(0); setScores([]); }}>Again</button>
          <button onClick={() => { setRole(role === 'A' ? 'B' : 'A'); setI(0); setScores([]); }}>Swap parts</button>
        </div>
      </div>
    );
  }
  const check = (text: string) => {
    const sc = closeness(text, line.jp);
    setAttempt(text);
    setScores((s) => [...s, sc]);
    setRevealed(true);
    speak(spokenForm(line.jp));
    logActivity('speak');
    if (i === d.lines.length - 1 || !d.lines.slice(i + 1).some((l) => l.who === role)) {
      const all = [...scores, sc];
      practiceBest(`conv:${d.id}`, Math.round((100 * all.reduce((a, b) => a + b, 0)) / all.length));
    }
  };
  const record = () => {
    setErr('');
    const l = listen((t) => setAttempt(t));
    setRec(() => l.stop);
    l.promise.then((alts) => {
      setRec(null);
      if (!alts.length) { setErr("I didn't catch that. Try again, or type it."); return; }
      const best = alts.reduce((b, a) => (closeness(a, line.jp) > closeness(b, line.jp) ? a : b), alts[0]);
      check(best);
    }, (e) => { setRec(null); setErr(e.message); });
  };
  const sc = scores[scores.length - 1] ?? 0;
  return (
    <div className="card dialogue">
      <div className="row spread"><span className="tag">You are: {role === 'A' ? d.roles.A : d.roles.B}</span><span className="muted small">line {i + 1} / {d.lines.length}</span></div>
      {d.lines.slice(0, i).map((l, k) => (
        <div key={k} className={`dl-line who-${l.who} past`}><span className="dl-who">{l.who === role ? 'You' : l.who === 'A' ? d.roles.A : d.roles.B}</span><div className="jp dl-jp"><Ruby text={l.jp} /></div></div>
      ))}
      {mine ? (
        <div className="dl-line mine current">
          <span className="dl-who">You</span>
          <div>
            <div className="cue">Say: <strong>{line.en}</strong></div>
            {!revealed ? (
              <>
                <form className="typed" onSubmit={(e) => { e.preventDefault(); if (attempt.trim()) check(attempt); }}>
                  <input className="answer" value={attempt} placeholder="type in romaji → かな, or use the microphone" onChange={(e) => setAttempt(imeConvert(e.target.value))} autoFocus />
                  <button className="primary" disabled={!attempt.trim()}>Check</button>
                </form>
                <div className="row">
                  {recognitionAvailable() && (rec ? <button onClick={() => rec()}>■ Stop</button> : <button onClick={record}>🎤 Say it</button>)}
                  <button onClick={() => { setScores((s) => [...s, 0]); setRevealed(true); speak(spokenForm(line.jp)); }}>Show me</button>
                </div>
                {err && <p className="error small">{err}</p>}
              </>
            ) : (
              <>
                {attempt && <p className="small">You: <span className="jp">{attempt}</span> · <strong className={sc >= 0.8 ? 'ok' : sc >= 0.5 ? '' : 'bad'}>{Math.round(sc * 100)}%</strong> like the model</p>}
                <div className="jp dl-jp model"><Ruby text={line.jp} /> <button className="icon-btn" onClick={() => speak(spokenForm(line.jp))}>🔊</button></div>
                <p className="muted small">{sc >= 0.8 ? 'Great. Say it once more along with the audio.' : 'Other wordings can be fine too. Repeat the model aloud twice before moving on.'}</p>
                <button className="primary" onClick={() => setI(i + 1)}>Next →</button>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="dl-line current">
          <span className="dl-who">{line.who === 'A' ? d.roles.A : d.roles.B}</span>
          <div>
            {hidePartner && !revealed ? <button className="link" onClick={() => setRevealed(true)}>Show what they said</button> : <div className="jp dl-jp"><Ruby text={line.jp} /></div>}
            <div className="row">
              <button className="icon-btn" onClick={() => speak(spokenForm(line.jp))}>🔊 Again</button>
              <button className="primary" onClick={() => setI(i + 1)}>Next →</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
