import { lazy, Suspense } from 'react';
import { Navigate, NavLink, Route, Routes } from 'react-router-dom';
import { useHydrated, useStore } from './lib/store';
import { buildReviewQueue } from './lib/planner';
import Dashboard from './pages/Dashboard';
import PathPage from './pages/Path';
import UnitPage from './pages/Unit';
import Study from './pages/Study';
const Writing = lazy(() => import('./pages/Writing'));
const Typing = lazy(() => import('./pages/Typing'));
const Speaking = lazy(() => import('./pages/Speaking'));
const Reading = lazy(() => import('./pages/Reading'));
const Dictionary = lazy(() => import('./pages/Dictionary'));
const SettingsPage = lazy(() => import('./pages/Settings'));
const Conjugation = lazy(() => import('./pages/Conjugation'));
const Guide = lazy(() => import('./pages/Guide'));
const Practice = lazy(() => import('./pages/Practice'));
const Mock = lazy(() => import('./pages/Mock'));
const Feed = lazy(() => import('./pages/Feed'));
const Converse = lazy(() => import('./pages/Converse'));
const Compose = lazy(() => import('./pages/Compose'));
const Fluency = lazy(() => import('./pages/Fluency'));

// grouped like the four strands, so the menu itself shows what a well-rounded day contains
const NAV: [string, [string, string, string][]][] = [
  ['', [['/', '🏠', 'Home'], ['/path', '🗺️', 'Path'], ['/study', '🎯', 'Today']]],
  ['Study', [['/guide', '📘', 'Guide'], ['/practice', '🎲', 'Practice'], ['/conjugate', '🔄', 'Conjugation'], ['/write', '✍️', 'Kanji writing'], ['/mock', '📝', 'Mock JLPT']]],
  ['Read & listen', [['/feed', '📰', 'Feed'], ['/read', '📖', 'Reading']]],
  ['Speak & write', [['/converse', '🗣️', 'Conversation'], ['/speak', '🎤', 'Shadowing'], ['/compose', '🖋️', 'Composition']]],
  ['Fluency', [['/fluency', '⚡', 'Speed & 4/3/2'], ['/type', '⌨️', 'Typing']]],
  ['', [['/dictionary', '🔎', 'Dictionary'], ['/settings', '⚙️', 'Settings']]],
];

export default function App() {
  const hydrated = useHydrated();
  const cards = useStore((s) => s.cards);
  const due = hydrated ? buildReviewQueue(cards).queue.length : 0;
  if (!hydrated) return <div className="loading">読み込み中…</div>;
  return (
    <div className="app">
      <nav className="sidebar">
        <div className="brand">日本語<span>Path</span></div>
        {NAV.map(([group, items], gi) => (
          <div key={gi} className="nav-group">
            {group && <div className="nav-heading">{group}</div>}
            {items.map(([to, icon, label]) => (
              <NavLink key={to} to={to} end={to === '/'} className="nav-item">
                <span className="nav-icon">{icon}</span>
                <span className="nav-label">{label}</span>
                {to === '/study' && due > 0 && <span className="badge">{due > 999 ? '999+' : due}</span>}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>
      <main className="main">
        <Suspense fallback={<p className="page muted">読み込み中…</p>}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/path" element={<PathPage />} />
          <Route path="/guide" element={<Guide />} />
          <Route path="/guide/:id" element={<Guide />} />
          <Route path="/unit/:id" element={<UnitPage />} />
          <Route path="/study" element={<Study />} />
          <Route path="/practice" element={<Practice />} />
          <Route path="/review" element={<Navigate to="/study?mode=reviews" replace />} />
          <Route path="/write" element={<Writing />} />
          <Route path="/type" element={<Typing />} />
          <Route path="/conjugate" element={<Conjugation />} />
          <Route path="/speak" element={<Speaking />} />
          <Route path="/read" element={<Reading />} />
          <Route path="/mock" element={<Mock />} />
          <Route path="/feed" element={<Feed />} />
          <Route path="/converse" element={<Converse />} />
          <Route path="/compose" element={<Compose />} />
          <Route path="/fluency" element={<Fluency />} />
          <Route path="/dictionary" element={<Dictionary />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
        </Suspense>
      </main>
    </div>
  );
}
