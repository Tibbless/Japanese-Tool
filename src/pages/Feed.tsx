import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useContent, useLevel } from '../lib/progress';
import { useStore } from '../lib/store';
import { loadContent } from '../lib/data';
import type { Content } from '../lib/data';
import { useStrandTimer } from '../lib/activity';
import { InteractiveText } from '../components/Reader';
import { speak, stopSpeaking } from '../lib/speech';
import { shuffle } from '../lib/japanese';

/** [Japanese, English, Tatoeba id (base 36), "ja|en" authors, word keys: study-list index, "j"+JMdict id, or -1 (unknown)] */
type Row = [string, string, string, string, (number | string)[]];
/** The feed's word keys index vocab.json; if the two files come from different builds, drop the list keys rather than mislabel words. */
async function feedRows(f: { check: string; rows: Row[] }): Promise<Row[]> {
  const v = [...(await loadContent()).vocab.values()];
  if (f.check === `${v.length}:${v[0].id}:${v[v.length - 1].id}`) return f.rows;
  return f.rows.map((r) => [r[0], r[1], r[2], r[3], r[4].map((k) => (typeof k === 'number' ? -1 : k))]);
}

let feedCache: Promise<Row[]> | null = null;
const loadFeed = () => (feedCache ??= fetch(`${import.meta.env.BASE_URL}data/feed.json`).then((r) => { if (!r.ok) throw new Error('Could not load the sentence feed.'); return r.json(); }).then(feedRows));

export default function Feed() {
  useStrandTimer('input');
  const { content, error } = useContent();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [err, setErr] = useState('');
  useEffect(() => { loadFeed().then(setRows, (e) => setErr(String(e.message ?? e))); }, []);
  if (error || err) return <p className="error page">{error || err}</p>;
  if (!content || !rows) return <p className="page">Loading sentences…</p>;
  return <FeedView content={content} rows={rows} />;
}

type Mode = 'read' | 'listen';

function FeedView({ content, rows }: { content: Content; rows: Row[] }) {
  const cards = useStore((s) => s.cards);
  const feed = useStore((s) => s.feed);
  const feedDone = useStore((s) => s.feedDone);
  const level = useLevel();
  const [mode, setMode] = useState<Mode>('read');
  const [stretch, setStretch] = useState(1); // unknown words allowed
  const vocab = useMemo(() => [...content.vocab.values()], [content]);

  // how well each sentence's words are known; the queue is built once per visit (and per setting)
  const queue = useMemo(() => {
    const st = (k: number | string) => {
      const id = typeof k === 'number' ? (k >= 0 ? `vocab:${vocab[k]?.id}` : null) : `word:${k.slice(1)}`;
      if (!id) return 'new';
      const c = cards[`${id}:meaning`];
      return !c ? 'new' : c.state === 2 ? 'known' : 'learning';
    };
    const seen = new Set(feed.seen);
    const scored = rows.map((r) => {
      const s = r[4].map(st);
      const unknown = s.filter((x) => x === 'new').length;
      const learning = s.filter((x) => x === 'learning').length;
      return { r, unknown, learning, pct: (s.length - unknown) / s.length };
    }).filter((x) => !seen.has(x.r[2]));
    let pool = scored.filter((x) => x.unknown <= stretch && x.pct >= 0.75);
    // early on there is little to read: take the sentences with the fewest unknown words
    if (pool.length < 30) pool = scored.slice().sort((a, b) => a.unknown - b.unknown || a.r[0].length - b.r[0].length).slice(0, 200);
    // sentences that use words you are still learning first (they reinforce them), then the rest, shuffled
    const reinforce = shuffle(pool.filter((x) => x.learning > 0));
    const rest = shuffle(pool.filter((x) => x.learning === 0));
    return { items: [...reinforce, ...rest].slice(0, 300), available: pool.length, total: scored.length };
  }, [rows, stretch, vocab]); // eslint-disable-line react-hooks/exhaustive-deps -- not on every review: the queue would reshuffle

  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false); // listen mode: text revealed
  const [en, setEn] = useState(false);
  const cur = queue.items[i];
  useEffect(() => { setShown(mode === 'read'); setEn(false); if (cur && mode === 'listen') speak(cur.r[0]); }, [i, mode, cur]);
  useEffect(() => () => stopSpeaking(), []);

  const next = (understood: boolean) => {
    if (cur) feedDone(cur.r[2], understood, mode === 'listen');
    setI(i + 1);
  };

  return (
    <div className="page">
      <h1>📰 Read & listen</h1>
      <p className="muted">
        A stream of real sentences (from the Tatoeba corpus) chosen so you already know almost every word. Lots of easy, comprehensible input
        is how vocabulary and grammar become automatic. Aim for volume, not perfection. Tap any word to look it up, and add the useful ones to your reviews with their sentence.
      </p>
      <div className="card row wrap">
        <div className="seg">
          <button className={mode === 'read' ? 'primary' : ''} onClick={() => setMode('read')}>📖 Read</button>
          <button className={mode === 'listen' ? 'primary' : ''} onClick={() => setMode('listen')}>🎧 Listen first</button>
        </div>
        <label>New words per sentence <select value={stretch} onChange={(e) => { setStretch(Number(e.target.value)); setI(0); }}>
          <option value={0}>0: everything known (fluency)</option><option value={1}>at most 1 (recommended)</option><option value={2}>at most 2 (challenge)</option>
        </select></label>
        <span className="muted small">{queue.available} sentences at this level of ease · {feed.total} read so far, {feed.total ? Math.round((100 * feed.understood) / feed.total) : 0}% understood</span>
      </div>
      {level === 6 && <p className="card small">You're still on kana: the feed gets much better once you've learned your first N5 words. Sentences with the fewest unknown words are shown meanwhile.</p>}
      {cur ? (
        <div className="card feed-item">
          <div className="row spread">
            <span className="tag">{cur.unknown === 0 ? 'all words known' : `${cur.unknown} new word${cur.unknown > 1 ? 's' : ''}`}{cur.learning ? ` · ${cur.learning} you're learning` : ''}</span>
            <span className="muted small">{i + 1} / {queue.items.length}</span>
          </div>
          {mode === 'listen' && (
            <div className="row center">
              <button className="big-audio" onClick={() => speak(cur.r[0])}>🔊</button>
              <button onClick={() => speak(cur.r[0], { rate: 0.7 })}>🐢 Slower</button>
              {!shown && <button className="primary" onClick={() => setShown(true)}>Show the text</button>}
            </div>
          )}
          {shown && <div className="feed-text"><InteractiveText key={cur.r[2]} text={cur.r[0]} /></div>}
          {shown && mode === 'read' && <button className="link small" onClick={() => speak(cur.r[0])}>🔊 Listen</button>}
          <div className="feed-en">{en ? <p>{cur.r[1]}</p> : <button className="link" onClick={() => setEn(true)}>Show translation</button>}</div>
          <div className="row center">
            <button className="primary" onClick={() => next(true)}>✓ Understood</button>
            <button onClick={() => next(false)}>✗ Not really</button>
          </div>
          <p className="credit">Tatoeba #{parseInt(cur.r[2], 36)}{cur.r[3] ? `, by ${cur.r[3].split('|').join(' / ')}` : ''} (CC BY 2.0 FR)</p>
        </div>
      ) : (
        <div className="card">
          <p>That's everything at this level of ease for now. Learn more words (or allow one more new word per sentence) and the feed refills.</p>
          <Link to="/study" className="btn primary">Study ▶</Link>
        </div>
      )}
    </div>
  );
}
