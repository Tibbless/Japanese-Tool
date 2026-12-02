import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useContent, currentUnit, isPassed } from '../lib/progress';
import { useStore, streak, todayKey } from '../lib/store';
import { LEVEL_NAMES, type Content } from '../lib/data';
import { masteryOf, isLeech } from '../lib/srs';
import { dailyPlan, forecast, trueRetention, sustainableNewPerDay, projection, minutesStudied } from '../lib/planner';

export default function Dashboard() {
  const { content, error } = useContent();
  if (error) return <p className="error page">{error}</p>;
  if (!content) return <p className="page">Loading…</p>;
  return <Home content={content} />;
}

function Home({ content }: { content: Content }) {
  const s = useStore();
  const plan = useMemo(() => dailyPlan(content, s), [content, s]);
  const today = s.days[todayKey()];
  const st = streak(s.days, s.streakFreeze.frozen);
  const [covered, setCovered] = useState<string[]>([]);
  const [backMsg, setBackMsg] = useState('');
  const applyFreezes = s.applyFreezes;
  useEffect(() => { setCovered(applyFreezes()); }, [applyFreezes]);
  const all = Object.values(s.cards);
  const m = { learning: 0, young: 0, mature: 0, burned: 0 };
  for (const c of all) m[masteryOf(c)]++;
  const leeches = all.filter(isLeech).length;
  const cur = currentUnit(content, s.units, s.exams);
  const stage = content.stages.find((x) => x.level === cur.level)!;
  const ret = trueRetention(s.days, 30);
  const fc = forecast(s.cards, 14);
  const pace = sustainableNewPerDay(s.settings, s.timing);
  const proj = projection(content, s.cards, pace);
  const spent = (today?.ms ?? 0) / 60000;
  const work = plan.reviews.length + plan.newItems.length;
  const week = minutesStudied(s.days, 7);

  return (
    <div className="page">
      <header className="hero">
        <div>
          <h1>{s.settings.name ? `おかえり、${s.settings.name}さん!` : 'ようこそ! Welcome!'}</h1>
          <p className="muted">Stage: <strong>{LEVEL_NAMES[cur.level]}</strong> · {stage.tagline}</p>
        </div>
        <div className="streak" title={`Days in a row with study activity. Streak freezes: ${s.streakFreeze.have}/2 (one is earned every 7 days of streak and covers a missed day automatically).`}>
          🔥 {st} day{st === 1 ? '' : 's'}{s.streakFreeze.have > 0 && <span className="freeze"> · 🧊{s.streakFreeze.have}</span>}
        </div>
      </header>
      {covered.length > 0 && !s.settings.vacation && (
        <p className="card notice">🧊 A streak freeze covered {covered.length === 1 ? 'yesterday' : `${covered.length} missed days`}, so your streak is safe. Welcome back!</p>
      )}
      {s.settings.vacation ? (
        <section className="card notice">
          🏖️ <strong>Vacation mode</strong> since {new Date(s.settings.vacation).toLocaleDateString()}: your streak is paused and no new items are scheduled.
          Reviews are still here if you want them.
          {' '}<button className="btn primary" onClick={() => { const d = s.endVacation(); setBackMsg(d > 1 ? `Welcome back! Your overdue reviews are spread over the next ${d} days, hardest first.` : 'Welcome back!'); }}>I'm back</button>
        </section>
      ) : backMsg && <p className="card notice">{backMsg}</p>}

      <section className="card plan">
        <div className="plan-main">
          <div>
            <div className="stat-label">Today's session · {plan.minutes.budget} min budget{plan.minutes.budget < s.settings.dailyMinutes && ' (easy day)'}</div>
            {work > 0 ? (
              <div className="plan-items">
                <span><strong>{plan.reviews.length}</strong> review{plan.reviews.length === 1 ? "" : "s"} <span className="muted">~{Math.round(plan.minutes.reviews)} min</span></span>
                <span><strong>{plan.newItems.length}</strong> new item{plan.newItems.length === 1 ? "" : "s"} <span className="muted">~{Math.round(plan.minutes.new)} min</span></span>
              </div>
            ) : (
              <div className="plan-items"><span>{plan.blockedBy ? 'Reviews done. Next step: pass your checkpoint.' : spent > 0 ? "Today's plan is done. お疲れ様!" : 'Nothing due right now.'}</span></div>
            )}
            <div className="bar"><div style={{ width: `${Math.min(100, (100 * spent) / Math.max(1, plan.minutes.budget))}%` }} /></div>
            <div className="muted small">
              {Math.round(spent)} of {plan.minutes.budget} min studied today
              {plan.backlog && ' · You have a review backlog, so new items are paused until it is cleared (the most-recallable cards go first).'}
              {plan.allDue.length > plan.reviews.length && !plan.backlog && ` · ${plan.allDue.length - plan.reviews.length} more reviews due beyond your budget`}
            </div>
          </div>
          <div className="plan-actions">
            {work > 0 && <Link to="/study" className="btn primary big">Start ▶</Link>}
            {plan.blockedBy && <Link to={`/unit/${plan.blockedBy}`} className="btn primary">Checkpoint →</Link>}
            {work === 0 && !plan.blockedBy && plan.allDue.length === 0 && <Link to="/study?mode=learn&n=5" className="btn">Learn 5 extra</Link>}
          </div>
        </div>
      </section>

      <div className="grid-3">
        <section className="card">
          <div className="stat-label">Retention (last 30 days)</div>
          <div className="stat-num">{ret.retention === null ? '-' : `${Math.round(ret.retention * 100)}%`}</div>
          <div className="muted small">
            target {Math.round(s.settings.retention * 100)}% · {ret.reviews} long-term reviews
            {ret.retention !== null && ret.reviews >= 50 && (
              ret.retention < s.settings.retention - 0.05 ? <><br />Below target: check that you grade honestly, and add mnemonics to leeches.</> :
              ret.retention > s.settings.retention + 0.05 ? <><br />Above target: you could lower desired retention in Settings to save time.</> : <><br />On target 👍</>
            )}
          </div>
        </section>
        <section className="card">
          <div className="stat-label">Pace</div>
          <div className="stat-num">{pace}<span className="small"> new/day</span></div>
          <div className="muted small">Sustainable for {s.settings.dailyMinutes} min/day at ~{Math.round(s.timing.secPerReview)}s per review. {Math.round(week)} min studied this week.</div>
        </section>
        <Link to="/practice" className="card action">
          <div className="stat-label">Extra practice</div>
          <div className="stat-title">🎲 Daily mix</div>
          <div className="muted small">Sentences, particles, conjugation traps, numbers and more, from what you know.{s.practice.best.mix ? ` Best ${s.practice.best.mix}.` : ''}</div>
        </Link>
        <Link to={`/unit/${cur.id}`} className="card action">
          <div className="stat-label">Current unit</div>
          <div className="stat-title">{cur.title}</div>
          <div className="muted small">{cur.kind === 'exam' ? 'Milestone exam: pass to unlock the next level' : `${cur.kanji.length} kanji · ${cur.vocab.length} words · ${cur.grammar.length} grammar`}</div>
        </Link>
      </div>

      <section className="card">
        <h3>Road to N1</h3>
        <div className="roadmap">
          {content.stages.map((stg) => {
            const done = stg.units.filter((u) => isPassed(u, s.units, s.exams)).length;
            const pct = Math.round((100 * done) / stg.units.length);
            const eta = proj.find((p) => p.level === stg.level)!;
            return (
              <Link to={`/path#level-${stg.level}`} key={stg.level} className={`milestone ${pct === 100 ? 'done' : stg.level === cur.level ? 'current' : ''}`}>
                <div className="ms-name">{stg.name}</div>
                <div className="bar"><div style={{ width: `${pct}%` }} /></div>
                <div className="muted small">{done}/{stg.units.length}</div>
                {pct < 100 && <div className="small eta" title="Estimated time to learn every item up to this level at your sustainable pace">~{fmtDays(eta.days)}</div>}
              </Link>
            );
          })}
        </div>
        <p className="muted small">Time estimates assume your current pace ({pace} new items/day). Raise your daily minutes in Settings to go faster.</p>
      </section>

      <div className="grid-2">
        <section className="card">
          <h3>Upcoming reviews</h3>
          <Forecast data={fc} />
        </section>
        <section className="card">
          <h3>Memory</h3>
          <div className="mastery">
            <Mastery label="Learning" n={m.learning} cls="m-learning" />
            <Mastery label="Young" n={m.young} cls="m-young" />
            <Mastery label="Mature" n={m.mature} cls="m-mature" />
            <Mastery label="Burned" n={m.burned} cls="m-burned" />
          </div>
          <p className="muted small">
            Cards by memory strength: young &lt; 3 weeks, mature &lt; 6 months, burned beyond.{' '}
            {leeches > 0 && <Link to="/study?mode=leeches">{leeches} leech{leeches > 1 ? 'es' : ''} need a mnemonic →</Link>}
          </p>
        </section>
      </div>
      <section className="card">
        <h3>Activity</h3>
        <Heatmap days={s.days} />
      </section>
    </div>
  );
}

const fmtDays = (d: number) => (d === 0 ? 'done' : d < 60 ? `${d} days` : d < 730 ? `${Math.round(d / 30)} months` : `${(d / 365).toFixed(1)} years`);

function Forecast({ data }: { data: number[] }) {
  const max = Math.max(10, ...data);
  const label = (i: number) => (i === 0 ? 'Today' : i === 1 ? 'Tmrw' : new Date(Date.now() + i * 86400000).toLocaleDateString(undefined, { weekday: 'short' }));
  return (
    <div className="forecast">
      {data.map((n, i) => (
        <div key={i} className="fc-col" title={`${label(i)}: ${n} reviews`}>
          <div className="fc-num small">{n || ''}</div>
          <div className="fc-bar" style={{ height: `${(70 * n) / max}px` }} />
          <div className="fc-label">{label(i)}</div>
        </div>
      ))}
    </div>
  );
}

function Mastery({ label, n, cls }: { label: string; n: number; cls: string }) {
  return <div className={`m-box ${cls}`}><div className="stat-num">{n}</div><div className="small">{label}</div></div>;
}

function Heatmap({ days }: { days: Record<string, { xp: number; ms?: number }> }) {
  const cells = [];
  const d = new Date();
  d.setDate(d.getDate() - 7 * 25 - d.getDay());
  for (let i = 0; i < 7 * 26; i++) {
    const k = todayKey(d);
    const min = (days[k]?.ms ?? 0) / 60000;
    const lvl = min === 0 && !(days[k]?.xp) ? 0 : min < 5 ? 1 : min < 15 ? 2 : min < 30 ? 3 : 4;
    cells.push(<div key={k} className={`hm hm-${lvl}`} title={`${k}: ${Math.round(min)} min`} />);
    d.setDate(d.getDate() + 1);
  }
  const total = Object.values(days).reduce((a, b) => a + (b.ms ?? 0), 0) / 3600000;
  return (
    <>
      <div className="heatmap">{cells}</div>
      <p className="muted small">{total.toFixed(1)} hours studied in total</p>
    </>
  );
}
