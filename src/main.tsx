import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import './index.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);

// Offline support in production builds (the dev server is left alone).
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
    // Warm the offline cache with everything not needed for the first screen.
    const warm = () => {
      for (const load of [() => import('./pages/Guide'), () => import('./pages/Reading'), () => import('./pages/Writing'), () => import('./pages/Typing'),
        () => import('./pages/Speaking'), () => import('./pages/Dictionary'), () => import('./pages/Settings'), () => import('./pages/Conjugation'), () => import('./pages/Practice'), () => import('./pages/Mock'), () => import('./pages/Feed'), () => import('./pages/Converse'), () => import('./pages/Compose'), () => import('./pages/Fluency')]) load().catch(() => {});
      // files loaded before the service worker took control: request them again so it caches them
      const seen = performance.getEntriesByType('resource').map((e) => e.name).filter((u) => u.startsWith(location.origin));
      const data = ['kanji', 'vocab', 'units', ...[1, 2, 3, 4, 5].map((n) => `dict-${n}`), ...[1, 2, 3, 4, 5, 6].map((n) => `strokes-${n}`)].map((f) => `/data/${f}.json`);
      for (const u of new Set([...seen, ...data, '/'])) fetch(u).catch(() => {});
    };
    navigator.serviceWorker.ready.then(() => setTimeout(warm, 3000));
  });
}
