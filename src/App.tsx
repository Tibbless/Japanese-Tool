import { NavLink, Route, Routes } from 'react-router-dom';
import { useHydrated, useStore } from './lib/store';
import { dueCards } from './pages/Review';
import Dashboard from './pages/Dashboard';
import PathPage from './pages/Path';
import UnitPage from './pages/Unit';
import Review from './pages/Review';
import Writing from './pages/Writing';
import Typing from './pages/Typing';
import Speaking from './pages/Speaking';
import Reading from './pages/Reading';
import Chat from './pages/Chat';
import Dictionary from './pages/Dictionary';
import SettingsPage from './pages/Settings';

const NAV = [
  ['/', '🏠', 'Home'],
  ['/path', '🗺️', 'Path'],
  ['/review', '🔁', 'Review'],
  ['/chat', '💬', 'Conversation'],
  ['/read', '📖', 'Reading'],
  ['/write', '✍️', 'Writing'],
  ['/type', '⌨️', 'Typing'],
  ['/speak', '🎤', 'Speaking'],
  ['/dictionary', '🔎', 'Dictionary'],
  ['/settings', '⚙️', 'Settings'],
] as const;

export default function App() {
  const hydrated = useHydrated();
  const cards = useStore((s) => s.cards);
  const due = hydrated ? dueCards(cards).length : 0;
  if (!hydrated) return <div className="loading">読み込み中…</div>;
  return (
    <div className="app">
      <nav className="sidebar">
        <div className="brand">日本語<span>Path</span></div>
        {NAV.map(([to, icon, label]) => (
          <NavLink key={to} to={to} end={to === '/'} className="nav-item">
            <span className="nav-icon">{icon}</span>
            <span className="nav-label">{label}</span>
            {to === '/review' && due > 0 && <span className="badge">{due > 999 ? '999+' : due}</span>}
          </NavLink>
        ))}
      </nav>
      <main className="main">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/path" element={<PathPage />} />
          <Route path="/unit/:id" element={<UnitPage />} />
          <Route path="/review" element={<Review />} />
          <Route path="/write" element={<Writing />} />
          <Route path="/type" element={<Typing />} />
          <Route path="/speak" element={<Speaking />} />
          <Route path="/read" element={<Reading />} />
          <Route path="/chat" element={<Chat />} />
          <Route path="/dictionary" element={<Dictionary />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<p>Page not found.</p>} />
        </Routes>
      </main>
    </div>
  );
}
