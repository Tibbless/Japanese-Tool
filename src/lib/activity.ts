// Counts active time per strand: time on a page while the learner is actually doing something
// (an input event in the last 90 s; listening with no clicks still counts for that long).
import { useEffect } from 'react';
import { useStore, type Strand } from './store';

let lastInput = Date.now();
if (typeof window !== 'undefined') {
  for (const ev of ['pointerdown', 'keydown', 'scroll', 'touchstart', 'input']) window.addEventListener(ev, () => { lastInput = Date.now(); }, { passive: true, capture: true });
}
const active = (now: number) => document.visibilityState === 'visible' && now - lastInput < 90000;

export function useStrandTimer(strand: Strand | null | undefined) {
  const add = useStore((s) => s.addStrandTime);
  useEffect(() => {
    if (!strand) return;
    let last = Date.now();
    const tick = () => {
      const now = Date.now();
      const dt = Math.min(now - last, 20000);
      last = now;
      if (active(now) && dt > 0) add(strand, dt);
    };
    const t = setInterval(tick, 15000);
    return () => { clearInterval(t); tick(); };
  }, [strand, add]);
}
