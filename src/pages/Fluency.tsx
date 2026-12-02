import { useEffect, useMemo, useRef, useState } from 'react';
import { useContent, useLevel } from '../lib/progress';
import { useStore } from '../lib/store';
import { loadContent } from '../lib/data';
import { useStrandTimer } from '../lib/activity';
import { Ruby } from '../components/Ruby';
import { PROMPTS } from '../data/compositions';
import { LEVEL_NAMES } from '../lib/data';
import { shuffle, sample } from '../lib/japanese';
import { listen, recognitionAvailable } from '../lib/speech';

type Row = [string, string, string, string, (number | string)[]];
/** The feed's word keys index vocab.json; if the two files come from different builds, drop the list keys rather than mislabel words. */
async function feedRows(f: { check: string; rows: Row[] }): Promise<Row[]> {
  const v = [...(await loadContent()).vocab.values()];
  if (f.check === `${v.length}:${v[0].id}:${v[v.length - 1].id}`) return f.rows;
  return f.rows.map((r) => [r[0], r[1], r[2], r[3], r[4].map((k) => (typeof k === 'number' ? -1 : k))]);
}
let feedCache: Promise<Row[]> | null = null;
const loadFeed = () => (feedCache ??= fetch(`${import.meta.env.BASE_URL}data/feed.json`).then((r) => r.json()).then(feedRows));

export default function Fluency() {
  useStrandTimer('fluency');
  const [tab, setTab] = useState<'read' | 'talk'>('read');
  return (
    <div className="page">
      <h1>⚡ Fluency</h1>
      <p className="muted">
        Fluency practice uses only what you already know, and pushes speed. Knowing a word and using it without effort are different skills, and
        the second only comes from doing easy things fast, often. Two classic exercises: speed reading of fully known text, and the 4/3/2 talk.
      </p>
      <div className="seg">
        <button className={tab === 'read' ? 'primary' : ''} onClick={() => setTab('read')}>📖 Speed reading</button>
        <button className={tab === 'talk' ? 'primary' : ''} onClick={() => setTab('talk')}>🗣️ 4/3/2 talk</button>
      </div>
      {tab === 'read' ? <SpeedReading /> : <FourThreeTwo />}
    </div>
  );
}

function SpeedReading() {
  const { content } = useContent();
  const cards = useStore((s) => s.cards);
  const history = useStore((s) => s.speed);
  const addSpeed = useStore((s) => s.addSpeed);
  const level = useLevel();
  const [rows, setRows] = useState<Row[] | null>(null);
  useEffect(() => { loadFeed().then(setRows, () => setRows([])); }, []);
  const [phase, setPhase] = useState<'ready' | 'reading' | 'check' | 'done'>('ready');
  const [round, setRound] = useState(0);
  const start = useRef(0);
  const [elapsed, setElapsed] = useState(0);
  const [answers, setAnswers] = useState<Record<number, boolean>>({});

  // a passage of sentences whose words are all known (the easiest available when few are)
  const passage = useMemo(() => {
    if (!rows || !content) return null;
    const vocab = [...content.vocab.values()];
    const known = (k: number | string) => {
      const id = typeof k === 'number' ? (k >= 0 ? `vocab:${vocab[k]?.id}` : null) : `word:${k.slice(1)}`;
      return !!id && cards[`${id}:meaning`]?.state === 2;
    };
    const scored = rows.map((r) => ({ r, unknown: r[4].filter((k) => !known(k)).length }));
    let pool = scored.filter((x) => x.unknown === 0);
    const easy = pool.length >= 12;
    if (!easy) pool = scored.sort((a, b) => a.unknown - b.unknown || a.r[0].length - b.r[0].length).slice(0, 150);
    const picked: Row[] = [];
    let chars = 0;
    for (const x of shuffle(pool)) { if (chars > 350) break; picked.push(x.r); chars += x.r[0].length; }
    // comprehension check: 2 sentences that were in the text, 1 that wasn't
    const inText = sample(picked, Math.min(2, picked.length));
    const outside = sample(scored.filter((x) => !picked.includes(x.r)), 1).map((x) => x.r);
    const qs = shuffle([...inText.map((r) => ({ en: r[1], was: true })), ...outside.map((r) => ({ en: r[1], was: false }))]);
    return { picked, chars: picked.reduce((n, r) => n + [...r[0]].length, 0), easy, qs };
  }, [rows, content, round]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!passage) return <p>Loading…</p>;
  const cpm = elapsed ? Math.round((passage.chars * 60000) / elapsed) : 0;
  const best = history.length ? Math.max(...history.map((h) => h.cpm)) : 0;
  const right = passage.qs.filter((q, i) => answers[i] === q.was).length;
  return (
    <div className="card">
      {phase === 'ready' && (
        <>
          <p>Read the passage at a comfortable but quick pace, for meaning, without stopping to study words. Then answer three quick questions.
            {passage.easy ? ' Every word in it is one you know.' : ' You don\'t know many words yet, so these are the easiest sentences available.'}</p>
          <p className="small muted">{passage.chars} characters. Native adults read roughly 500–1000 characters per minute; learners at first often read under 150. Watch your own number grow.{best ? ` Your best so far: ${best} per minute.` : ''}</p>
          <button className="primary" onClick={() => { start.current = Date.now(); setAnswers({}); setPhase('reading'); }}>Start reading ▶</button>
        </>
      )}
      {phase === 'reading' && (
        <>
          <div className="passage jp speed-text">{passage.picked.map((r, i) => <span key={i}>{r[0]}</span>)}</div>
          <button className="primary" onClick={() => { setElapsed(Date.now() - start.current); setPhase('check'); }}>Done ✓</button>
        </>
      )}
      {phase === 'check' && (
        <>
          <p><strong>{cpm}</strong> characters per minute. Was this in the text?</p>
          {passage.qs.map((q, i) => (
            <div key={i} className="row spread tf-row">
              <span>{q.en}</span>
              <span className="row">
                <button className={answers[i] === true ? 'primary' : ''} onClick={() => setAnswers({ ...answers, [i]: true })}>Yes</button>
                <button className={answers[i] === false ? 'primary' : ''} onClick={() => setAnswers({ ...answers, [i]: false })}>No</button>
              </span>
            </div>
          ))}
          <button className="primary" disabled={Object.keys(answers).length < passage.qs.length} onClick={() => { addSpeed({ cpm, chars: passage.chars, level }); setPhase('done'); }}>Check</button>
        </>
      )}
      {phase === 'done' && (
        <>
          <p><strong>{cpm}</strong> characters per minute · comprehension {right}/{passage.qs.length}.</p>
          <p className="small muted">{right < passage.qs.length ? 'Missing some meaning: slow down a little next time. Speed only counts with understanding.' : cpm < best ? 'Good comprehension. Try to keep this understanding at a slightly faster pace.' : 'New personal best with full understanding. 🎉'}</p>
          <button className="primary" onClick={() => { setRound(round + 1); setPhase('ready'); }}>Another passage</button>
        </>
      )}
      {history.length > 1 && (
        <div className="speed-history small muted">Last sessions: {history.slice(0, 10).map((h) => h.cpm).join(' · ')} characters/min</div>
      )}
    </div>
  );
}

/** Rounds per level, in seconds: the same talk three times, faster each time (Nation's 4/3/2). */
const ROUNDS: Record<number, number[]> = { 6: [60, 45, 30], 5: [60, 45, 30], 4: [90, 60, 45], 3: [120, 90, 60], 2: [240, 180, 120], 1: [240, 180, 120] };

function FourThreeTwo() {
  const level = useLevel();
  const logActivity = useStore((s) => s.logActivity);
  const topics = useMemo(() => PROMPTS.filter((p) => p.level >= Math.min(5, level)), [level]);
  const [topic, setTopic] = useState(topics[topics.length - 1] ?? PROMPTS[0]);
  const rounds = ROUNDS[level] ?? ROUNDS[5];
  const [r, setR] = useState(-1); // -1 = not started; 0..2 rounds; 3 = finished
  const [left, setLeft] = useState(0);
  const [clips, setClips] = useState<(string | null)[]>([]);
  const [said, setSaid] = useState<string[]>([]);
  const rec = useRef<MediaRecorder | null>(null);
  const stopListen = useRef<(() => void) | null>(null);
  const text = useRef('');

  const startRound = async (i: number) => {
    setR(i); setLeft(rounds[i]); text.current = '';
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      mr.ondataavailable = (e) => chunks.push(e.data);
      mr.onstop = () => { stream.getTracks().forEach((t) => t.stop()); setClips((c) => { const n = [...c]; n[i] = URL.createObjectURL(new Blob(chunks, { type: mr.mimeType })); return n; }); };
      mr.start();
      rec.current = mr;
    } catch { setClips((c) => { const n = [...c]; n[i] = null; return n; }); }
    // live transcript (where the browser offers recognition) to count how much was said
    if (recognitionAvailable()) {
      const loop = () => {
        const l = listen((t) => { setSaid((s) => { const n = [...s]; n[i] = text.current + t; return n; }); });
        stopListen.current = l.stop;
        l.promise.then((alts) => { text.current += alts[0] ?? ''; }, () => {}).finally(() => { if (stopListen.current === l.stop) loop(); });
      };
      loop();
    }
  };
  const endRound = () => {
    rec.current?.stop(); rec.current = null;
    const s = stopListen.current; stopListen.current = null; s?.();
    logActivity('speak');
    setR((x) => x + 0.5); // between rounds
  };
  useEffect(() => {
    if (r < 0 || r > 2 || !Number.isInteger(r)) return;
    if (left <= 0) { endRound(); return; }
    const t = setTimeout(() => setLeft(left - 1), 1000);
    return () => clearTimeout(t);
  }, [r, left]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => { rec.current?.stop(); stopListen.current?.(); }, []);

  const rate = (i: number) => (said[i] ? Math.round(([...said[i].replace(/\s/g, '')].length * 60) / rounds[i]) : null);
  return (
    <div className="card">
      <p>Talk about the topic for {rounds[0]} seconds. Then tell the <em>same</em> content again in {rounds[1]} seconds, and once more in {rounds[2]}.
        Repeating it under time pressure makes the words come faster, with no new material to think of. Speak aloud, even alone.</p>
      {r < 0 && (
        <>
          <label>Topic <select value={topic.id} onChange={(e) => setTopic(PROMPTS.find((p) => p.id === e.target.value)!)}>
            {topics.map((p) => <option key={p.id} value={p.id}>{LEVEL_NAMES[p.level]}: {p.task.slice(0, 60)}</option>)}
          </select></label>
          <p className="jp"><Ruby text={topic.title} /> · <span className="muted small">{topic.task}</span></p>
          <button className="primary" onClick={() => startRound(0)}>Start round 1 ({rounds[0]} s) ▶</button>
        </>
      )}
      {r >= 0 && r <= 2 && Number.isInteger(r) && (
        <div className="talk-live">
          <div className="timer big">{left}s</div>
          <p className="jp"><Ruby text={topic.title} /></p>
          {said[r] && <p className="small muted jp">{said[r]}</p>}
          <button onClick={endRound}>Finish early</button>
        </div>
      )}
      {!Number.isInteger(r) && r < 3 && (
        <>
          <p>Round {Math.ceil(r)} done.{rate(Math.floor(r)) ? ` About ${rate(Math.floor(r))} characters per minute.` : ''}</p>
          {clips[Math.floor(r)] && <audio controls src={clips[Math.floor(r)]!} />}
          {r < 2 ? <button className="primary" onClick={() => startRound(Math.ceil(r))}>Round {Math.ceil(r) + 1}: same talk in {rounds[Math.ceil(r)]} s ▶</button>
            : <button className="primary" onClick={() => setR(3)}>See results</button>}
        </>
      )}
      {r === 3 && (
        <>
          <h3>Results</h3>
          {rounds.map((sec, i) => (
            <div key={i} className="row">
              <span>Round {i + 1} ({sec} s){rate(i) ? `: ~${rate(i)} characters/min` : ''}</span>
              {clips[i] && <audio controls src={clips[i]!} />}
            </div>
          ))}
          <p className="small muted">{rate(0) && rate(2) ? (rate(2)! > rate(0)! ? `Your speaking rate rose ${Math.round((100 * (rate(2)! - rate(0)!)) / rate(0)!)}% from round 1 to round 3.` : 'Your rate didn\'t rise this time: in round 3, aim to say everything from round 1, just faster.') : 'Listen to round 1 and round 3: the last one should flow noticeably better.'}
            {' '}Then write the same topic as a composition: speaking first, writing second is how college courses integrate the skills.</p>
          <button className="primary" onClick={() => { setR(-1); setClips([]); setSaid([]); }}>New talk</button>
        </>
      )}
    </div>
  );
}
