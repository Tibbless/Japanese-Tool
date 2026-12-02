import { Link } from 'react-router-dom';
import { useContent, currentUnit, isPassed } from '../lib/progress';
import { useStore, streak, todayKey } from '../lib/store';
import { LEVEL_NAMES } from '../lib/data';
import { masteryOf, isLeech } from '../lib/srs';
import { dueCards } from './Review';

export default function Dashboard() {
  const { content, error } = useContent();
  const s = useStore();
  const due = dueCards(s.cards);
  const today = s.days[todayKey()];
  const st = streak(s.days);
  const all = Object.values(s.cards);
  const m = { learning: 0, young: 0, mature: 0, burned: 0 };
  for (const c of all) m[masteryOf(c)]++;
  const leeches = all.filter(isLeech).length;

  if (error) return <p className="error">{error}</p>;
  if (!content) return <p>Loading…</p>;
  const cur = currentUnit(content, s.units, s.exams);
  const stage = content.stages.find((x) => x.level === cur.level)!;
  const stageDone = stage.units.filter((u) => isPassed(u, s.units, s.exams)).length;
  const totalDone = content.order.filter((u) => isPassed(u, s.units, s.exams)).length;
  const knownKanji = new Set(all.filter((c) => c.id.startsWith('kanji:') && c.state === 2).map((c) => c.id)).size;
  const knownWords = new Set(all.filter((c) => c.id.startsWith('vocab:') && c.id.endsWith(':meaning') && c.state === 2).map((c) => c.id)).size;

  return (
    <div className="page">
      <header className="hero">
        <div>
          <h1>{s.settings.name ? `おかえり、${s.settings.name}さん!` : 'ようこそ! Welcome!'}</h1>
          <p className="muted">Stage: <strong>{LEVEL_NAMES[cur.level]}</strong> · {stage.tagline}</p>
        </div>
        <div className="streak" title="Days in a row with study activity">🔥 {st} day{st === 1 ? '' : 's'}</div>
      </header>

      <div className="grid-3">
        <Link to="/review" className="card stat action">
          <div className="stat-num">{due.length}</div>
          <div>reviews due</div>
          <div className="muted small">{today?.reviews ?? 0} / {s.settings.dailyReviewGoal} done today</div>
          <div className="bar"><div style={{ width: `${Math.min(100, (100 * (today?.reviews ?? 0)) / s.settings.dailyReviewGoal)}%` }} /></div>
        </Link>
        <Link to={`/unit/${cur.id}`} className="card stat action">
          <div className="stat-label">Next up</div>
          <div className="stat-title">{cur.title}</div>
          <div className="muted small">{cur.kind === 'exam' ? 'Milestone exam: pass to unlock the next level' : `${cur.kanji.length} kanji · ${cur.vocab.length} words · ${cur.grammar.length} grammar`}</div>
        </Link>
        <Link to="/chat" className="card stat action">
          <div className="stat-label">Practice speaking</div>
          <div className="stat-title">💬 Talk with Sakura</div>
          <div className="muted small">AI conversation partner at your level</div>
        </Link>
      </div>

      <section className="card">
        <h3>Road to N1</h3>
        <div className="roadmap">
          {content.stages.map((stg) => {
            const done = stg.units.filter((u) => isPassed(u, s.units, s.exams)).length;
            const pct = Math.round((100 * done) / stg.units.length);
            return (
              <Link to={`/path#level-${stg.level}`} key={stg.level} className={`milestone ${pct === 100 ? 'done' : stg.level === cur.level ? 'current' : ''}`}>
                <div className="ms-name">{stg.name}</div>
                <div className="bar"><div style={{ width: `${pct}%` }} /></div>
                <div className="muted small">{done}/{stg.units.length}</div>
              </Link>
            );
          })}
        </div>
        <p className="muted small">Overall: {totalDone} / {content.order.length} units · Current stage {stageDone}/{stage.units.length}</p>
      </section>

      <div className="grid-2">
        <section className="card">
          <h3>Memory</h3>
          <div className="mastery">
            <Mastery label="Learning" n={m.learning} cls="m-learning" />
            <Mastery label="Young" n={m.young} cls="m-young" />
            <Mastery label="Mature" n={m.mature} cls="m-mature" />
            <Mastery label="Burned" n={m.burned} cls="m-burned" />
          </div>
          <p className="muted small">
            {knownKanji} kanji and {knownWords} words in long-term review.{' '}
            {leeches > 0 && <Link to="/review?mode=leeches">{leeches} leech{leeches > 1 ? 'es' : ''} need extra work →</Link>}
          </p>
        </section>
        <section className="card">
          <h3>Activity</h3>
          <Heatmap days={s.days} />
        </section>
      </div>
    </div>
  );
}

function Mastery({ label, n, cls }: { label: string; n: number; cls: string }) {
  return <div className={`m-box ${cls}`}><div className="stat-num">{n}</div><div className="small">{label}</div></div>;
}

function Heatmap({ days }: { days: Record<string, { xp: number }> }) {
  const cells = [];
  const d = new Date();
  d.setDate(d.getDate() - 7 * 17 - d.getDay());
  for (let i = 0; i < 7 * 18; i++) {
    const k = todayKey(d);
    const xp = days[k]?.xp ?? 0;
    const lvl = xp === 0 ? 0 : xp < 30 ? 1 : xp < 100 ? 2 : xp < 250 ? 3 : 4;
    cells.push(<div key={k} className={`hm hm-${lvl}`} title={`${k}: ${xp} XP`} />);
    d.setDate(d.getDate() + 1);
  }
  const total = Object.values(days).reduce((a, b) => a + b.xp, 0);
  return (
    <>
      <div className="heatmap">{cells}</div>
      <p className="muted small">{total.toLocaleString()} XP total</p>
    </>
  );
}
