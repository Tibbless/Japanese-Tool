// Stroke-order data from KanjiVG (CC BY-SA 3.0, https://kanjivg.tagaini.net) and a simple stroke grader.
export type Pt = [number, number];

const memo = new Map<string, Promise<string[]>>();
const SOURCES = [
  (hex: string) => `https://cdn.jsdelivr.net/gh/KanjiVG/kanjivg@master/kanji/${hex}.svg`,
  (hex: string) => `https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/${hex}.svg`,
];

/** Returns the SVG path data of each stroke (109×109 coordinate space), in stroke order. */
export function getStrokes(ch: string): Promise<string[]> {
  if (!memo.has(ch)) {
    const p = (async () => {
      const hex = ch.codePointAt(0)!.toString(16).padStart(5, '0');
      const cacheKey = `kvg:${hex}`;
      const cached = localStorage.getItem(cacheKey);
      if (cached) return JSON.parse(cached) as string[];
      let lastErr: unknown;
      for (const src of SOURCES) {
        try {
          const res = await fetch(src(hex));
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const svg = await res.text();
          const paths = [...svg.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((m) => m[1]);
          if (!paths.length) throw new Error('no strokes');
          try { localStorage.setItem(cacheKey, JSON.stringify(paths)); } catch { /* storage full */ }
          return paths;
        } catch (e) { lastErr = e; }
      }
      throw lastErr ?? new Error('Stroke data unavailable');
    })();
    p.catch(() => memo.delete(ch));
    memo.set(ch, p);
  }
  return memo.get(ch)!;
}

let svgNs: SVGSVGElement | null = null;
/** Samples n evenly spaced points along an SVG path. */
export function samplePath(d: string, n = 24): Pt[] {
  if (!svgNs) {
    svgNs = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svgNs.style.position = 'absolute';
    svgNs.style.width = '0';
    svgNs.style.height = '0';
    document.body.appendChild(svgNs);
  }
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  path.setAttribute('d', d);
  svgNs.appendChild(path);
  const len = path.getTotalLength();
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const p = path.getPointAtLength((len * i) / (n - 1));
    pts.push([p.x, p.y]);
  }
  svgNs.removeChild(path);
  return pts;
}

export function resample(points: Pt[], n = 24): Pt[] {
  if (points.length === 0) return [];
  if (points.length === 1) return Array(n).fill(points[0]);
  const dists = [0];
  for (let i = 1; i < points.length; i++) dists.push(dists[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  const total = dists[dists.length - 1] || 1;
  const out: Pt[] = [];
  let j = 1;
  for (let i = 0; i < n; i++) {
    const t = (total * i) / (n - 1);
    while (j < points.length - 1 && dists[j] < t) j++;
    const seg = dists[j] - dists[j - 1] || 1;
    const r = Math.min(1, Math.max(0, (t - dists[j - 1]) / seg));
    out.push([points[j - 1][0] + (points[j][0] - points[j - 1][0]) * r, points[j - 1][1] + (points[j][1] - points[j - 1][1]) * r]);
  }
  return out;
}

export interface StrokeVerdict { ok: boolean; reason?: string }

/** Grades one user stroke (in 109-unit space) against the reference stroke. */
export function gradeStroke(user: Pt[], refD: string): StrokeVerdict {
  const ref = samplePath(refD);
  const u = resample(user);
  if (u.length < 2) return { ok: false, reason: 'too short' };
  const refLen = pathLen(ref), userLen = pathLen(u);
  const avg = ref.reduce((s, p, i) => s + Math.hypot(p[0] - u[i][0], p[1] - u[i][1]), 0) / ref.length;
  const rev = ref.reduce((s, p, i) => s + Math.hypot(p[0] - u[u.length - 1 - i][0], p[1] - u[u.length - 1 - i][1]), 0) / ref.length;
  if (rev < avg && rev < 14 && avg > 14) return { ok: false, reason: 'wrong direction' };
  if (avg > 16 + refLen * 0.08) return { ok: false, reason: 'wrong shape or position' };
  if (userLen < refLen * 0.35 && refLen > 15) return { ok: false, reason: 'too short' };
  return { ok: true };
}

const pathLen = (p: Pt[]) => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
