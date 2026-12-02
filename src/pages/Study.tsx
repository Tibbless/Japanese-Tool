import { useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useContent, pendingItems, sectionsOf, sectionItems, isLearned, type Item, currentUnit } from '../lib/progress';
import { useStore, todayKey } from '../lib/store';
import { dailyPlan, buildReviewQueue, interleave, forecast, sustainableNewPerDay } from '../lib/planner';
import { Rating, isLeech, type Grade } from '../lib/srs';
import { ReviewCard } from '../components/ReviewCard';
import { Learn } from '../components/Learn';
import type { Content } from '../lib/data';
import { lessonsForUnit } from '../data/lessons';
import { LessonView } from '../components/LessonView';

type Phase = 'reviews' | 'learn' | 'summary';

export default function Study() {
  const { content } = useContent();
  if (!content) return <p className="page">Loading…</p>;
  return <Session content={content} />;
}

function Session({ content }: { content: Content }) {
  const [params] = useSearchParams();
  const mode = params.get('mode') ?? 'today'; // today | reviews | leeches | learn
  const store = useStore();
  const plan = useMemo(() => dailyPlan(content, store), []); // eslint-disable-line react-hooks/exhaustive-deps -- snapshot at session start
  const [queue, setQueue] = useState<string[]>(() => {
    if (mode === 'leeches') return Object.values(store.cards).filter(isLeech).map((c) => c.id);
    if (mode === 'reviews') return interleave(buildReviewQueue(store.cards).queue);
    if (mode === 'learn') return [];
    return interleave(plan.reviews);
  });
  const [newItems, setNewItems] = useState<Item[]>(() => {
    if (mode === 'learn') return pendingItems(content, store.units, store.exams, store.cards, Number(params.get('n')) || 5);
    return mode === 'today' ? plan.newItems : [];
  });
  const [phase, setPhase] = useState<Phase>(() => (queue.length ? 'reviews' : newItems.length ? 'learn' : 'summary'));
  const [stats, setStats] = useState({ reviews: 0, pass: 0, learned: 0 });
  const [skippedLessons, setSkippedLessons] = useState<string[]>([]);
  const [openLesson, setOpenLesson] = useState<string | null>(null);
  const started = useRef(Date.now());
  const msBefore = useRef(store.days[todayKey()]?.ms ?? 0);

  const afterReviews = () => setPhase(newItems.length ? 'learn' : 'summary');

  const graded = (g: Grade) => {
    setStats((s) => ({ ...s, reviews: s.reviews + 1, pass: s.pass + (g === Rating.Again ? 0 : 1) }));
    setQueue((q) => {
      const [head, ...rest] = q;
      // Failed cards come back later in this session (after a gap, not immediately).
      const next = g === Rating.Again ? [...rest.slice(0, 6), head, ...rest.slice(6)] : rest;
      if (!next.length) afterReviews();
      return next;
    });
  };

  const budgetMin = store.settings.dailyMinutes;
  const spentMin = ((store.days[todayKey()]?.ms ?? 0)) / 60000;

  if (phase === 'reviews' && queue.length) {
    return (
      <div className="page review">
        <SessionBar label={mode === 'leeches' ? 'Leech practice' : 'Reviews'} left={`${queue.length} left`} spent={spentMin} budget={budgetMin} next={mode === 'today' && newItems.length ? `then ${newItems.length} new` : undefined} />
        <ReviewCard key={`${queue[0]}-${stats.reviews}`} content={content} id={queue[0]} onGraded={graded} onSkip={() => { store.dropCard(queue[0]); setQueue((q) => { const n = q.slice(1); if (!n.length) afterReviews(); return n; }); }} />
        {mode === 'today' && <p className="center"><button className="link small" onClick={afterReviews}>Skip to {newItems.length ? 'new items' : 'summary'} →</button></p>}
      </div>
    );
  }

  if (phase === 'learn' && newItems.length) {
    // Read a unit's lesson before learning its first items (once).
    const units = [...new Set(newItems.map((it) => (it as Item & { unit?: { id: string } }).unit?.id).filter(Boolean))] as string[];
    const all = units.flatMap((id) => lessonsForUnit(id));
    // keep showing the open lesson until the learner presses Continue (finishing its check marks it read)
    const lesson = all.find((l) => l.id === openLesson) ?? all.find((l) => !store.lessons[l.id] && !skippedLessons.includes(l.id));
    if (lesson && openLesson !== lesson.id) setOpenLesson(lesson.id);
    if (lesson) {
      return (
        <div className="page">
          <SessionBar label="Lesson" left="before new items" spent={spentMin} budget={budgetMin} />
          <LessonView key={lesson.id} lesson={lesson} onDone={() => { setSkippedLessons((x) => [...x, lesson.id]); setOpenLesson(null); }} />
        </div>
      );
    }
    return (
      <div className="page">
        <SessionBar label="New items" left={`${newItems.length} items`} spent={spentMin} budget={budgetMin} />
        <Learn content={content} items={newItems} onDone={(learned) => {
          markCompletedSections(content, learned);
          setStats((s) => ({ ...s, learned: s.learned + learned.length }));
          setNewItems([]);
          setPhase('summary');
        }} />
      </div>
    );
  }

  return <Summary content={content} stats={stats} sessionMs={Date.now() - started.current} msBefore={msBefore.current}
    onMoreReviews={(ids) => { setQueue(ids); setPhase('reviews'); }}
    onMoreNew={(items) => { setNewItems(items); setPhase('learn'); }} />;
}

function markCompletedSections(c: Content, learned: Item[]) {
  const { cards, markSection } = useStore.getState();
  const units = new Set<string>();
  for (const it of learned) for (const u of c.order) {
    if (sectionsOf(u).includes(it.kind) && sectionItems(c, u, it.kind).some((x) => x.key === it.key)) units.add(u.id);
  }
  for (const id of units) {
    const u = c.units.get(id)!;
    for (const sec of sectionsOf(u)) if (sectionItems(c, u, sec).every((it) => isLearned(c, it, cards))) markSection(u.id, sec);
  }
}

function SessionBar({ label, left, spent, budget, next }: { label: string; left: string; spent: number; budget: number; next?: string }) {
  return (
    <div className="session-bar">
      <strong>{label}</strong>
      <span className="muted">{left}{next ? ` · ${next}` : ''}</span>
      <span className={spent > budget ? 'bad' : 'muted'} title="Active study time today vs your daily budget">⏱ {Math.round(spent)} / {budget} min</span>
    </div>
  );
}

function Summary({ content, stats, sessionMs, msBefore, onMoreReviews, onMoreNew }: {
  content: Content; stats: { reviews: number; pass: number; learned: number }; sessionMs: number; msBefore: number;
  onMoreReviews: (ids: string[]) => void; onMoreNew: (items: Item[]) => void;
}) {
  const store = useStore();
  const day = store.days[todayKey()];
  const active = ((day?.ms ?? 0) - msBefore) / 60000;
  const remaining = buildReviewQueue(store.cards);
  const pending = pendingItems(content, store.units, store.exams, store.cards, 10);
  const target = sustainableNewPerDay(store.settings, store.timing, currentUnit(content, store.units, store.exams).level);
  const learnedToday = day?.learned ?? 0;
  const tomorrow = forecast(store.cards, 2)[1];
  const blocked = pending.length === 0 ? content.order.find((u) => u.kind !== 'exam' && !store.units[u.id]?.passed) : undefined;
  const nothing = stats.reviews === 0 && stats.learned === 0;

  return (
    <div className="page">
      <div className="card result ok">
        <h1>{nothing ? 'All caught up' : 'お疲れ様! Session complete'}</h1>
        {!nothing && (
          <div className="summary-grid">
            <div><div className="stat-num">{stats.reviews}</div>reviews{stats.reviews > 0 && <div className="muted small">{Math.round((100 * stats.pass) / stats.reviews)}% recalled</div>}</div>
            <div><div className="stat-num">{stats.learned}</div>new items</div>
            <div><div className="stat-num">{Math.max(1, Math.round(active || sessionMs / 60000))}</div>minutes</div>
          </div>
        )}
        <p className="muted">
          {remaining.queue.length ? `${remaining.queue.length} reviews still due today. ` : 'No more reviews due today. '}
          Tomorrow: ~{tomorrow} reviews. Today you've learned {learnedToday} of your sustainable pace of {target} new items/day.
        </p>
        <div className="row center">
          {remaining.queue.length > 0 && <button className="primary" onClick={() => onMoreReviews(interleave(remaining.queue))}>Do remaining reviews</button>}
          {pending.length > 0 && remaining.queue.length === 0 && (
            <button className={learnedToday < target ? 'primary' : ''} onClick={() => onMoreNew(pending.slice(0, 5))}>Learn 5 more{learnedToday >= target ? ' (beyond your pace)' : ''}</button>
          )}
          {blocked && <Link className="btn primary" to={`/unit/${blocked.id}`}>Take the {blocked.title} checkpoint →</Link>}
          <Link className="btn" to="/">Home</Link>
        </div>
        {learnedToday >= target && pending.length > 0 && remaining.queue.length === 0 && (
          <p className="muted small">Going past your pace is fine occasionally, but every new item adds reviews for weeks. Spacing it out across days is more efficient than cramming.</p>
        )}
      </div>
    </div>
  );
}
