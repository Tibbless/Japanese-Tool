import { useEffect, useRef, useState } from 'react';
import { getStrokes, gradeStroke, type Pt, type StrokeVerdict } from '../lib/strokes';

function useStrokes(ch: string) {
  const [paths, setPaths] = useState<string[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    setPaths(null); setError('');
    getStrokes(ch).then(setPaths, () => setError('Stroke data could not be loaded (offline?).'));
  }, [ch]);
  return { paths, error };
}

/** Animated stroke-order diagram. */
export function StrokeOrder({ ch, size = 160 }: { ch: string; size?: number }) {
  const { paths, error } = useStrokes(ch);
  const [run, setRun] = useState(0);
  if (error) return <div className="stroke-box muted" style={{ width: size, height: size }}>{ch}</div>;
  if (!paths) return <div className="stroke-box muted" style={{ width: size, height: size }}>…</div>;
  const per = 0.6;
  return (
    <div className="stroke-wrap">
      <svg key={run} className="stroke-box" viewBox="0 0 109 109" width={size} height={size} onClick={() => setRun(run + 1)}>
        <Grid />
        {paths.map((d, i) => <path key={`g${i}`} d={d} className="stroke-ghost" />)}
        {paths.map((d, i) => (
          <path key={i} d={d} className="stroke-anim" pathLength={1} style={{ animationDelay: `${i * per}s`, animationDuration: `${per}s` }} />
        ))}
      </svg>
      <div className="muted small">{paths.length} strokes · tap to replay</div>
    </div>
  );
}

const Grid = () => (
  <g className="grid">
    <line x1="54.5" y1="0" x2="54.5" y2="109" />
    <line x1="0" y1="54.5" x2="109" y2="54.5" />
  </g>
);

/** Handwriting canvas that grades each stroke against KanjiVG stroke order as you draw. */
export function DrawPad({ ch, showGuide, size = 300, onComplete }: { ch: string; showGuide: boolean; size?: number; onComplete?: (mistakes: number) => void }) {
  const { paths, error } = useStrokes(ch);
  const [strokes, setStrokes] = useState<{ pts: Pt[]; v: StrokeVerdict }[]>([]);
  const [current, setCurrent] = useState<Pt[] | null>(null);
  const [hint, setHint] = useState(false);
  const svgRef = useRef<SVGSVGElement>(null);
  const mistakes = useRef(0);

  useEffect(() => { setStrokes([]); mistakes.current = 0; setHint(false); }, [ch]);

  const toPt = (e: React.PointerEvent): Pt => {
    const r = svgRef.current!.getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 109, ((e.clientY - r.top) / r.height) * 109];
  };
  const done = paths ? strokes.filter((s) => s.v.ok).length >= paths.length : false;

  const onUp = () => {
    if (!current || !paths) { setCurrent(null); return; }
    const idx = strokes.filter((s) => s.v.ok).length;
    if (idx >= paths.length) { setCurrent(null); return; }
    const v = gradeStroke(current, paths[idx]);
    if (!v.ok) mistakes.current++;
    const next = [...strokes.filter((s) => s.v.ok), { pts: current, v }];
    setStrokes(next);
    setCurrent(null);
    if (v.ok && next.length === paths.length) onComplete?.(mistakes.current);
  };

  if (error) return <p className="error">{error}</p>;
  const okCount = strokes.filter((s) => s.v.ok).length;
  const last = strokes[strokes.length - 1];

  return (
    <div className="drawpad">
      <svg
        ref={svgRef}
        viewBox="0 0 109 109"
        width={size}
        height={size}
        className="pad"
        onPointerDown={(e) => { if (done) return; (e.target as Element).setPointerCapture(e.pointerId); setCurrent([toPt(e)]); }}
        onPointerMove={(e) => current && setCurrent([...current, toPt(e)])}
        onPointerUp={onUp}
        onPointerCancel={() => setCurrent(null)}
      >
        <Grid />
        {paths && showGuide && paths.map((d, i) => <path key={i} d={d} className="stroke-ghost" />)}
        {paths && (hint || (last && !last.v.ok)) && okCount < paths.length && <path d={paths[okCount]} className="stroke-hint" />}
        {paths && strokes.map((s, i) => (s.v.ok ? <path key={i} d={paths[i]} className="stroke-done" /> : <polyline key={i} points={s.pts.map((p) => p.join(',')).join(' ')} className="stroke-bad" />))}
        {current && <polyline points={current.map((p) => p.join(',')).join(' ')} className="stroke-live" />}
      </svg>
      <div className="pad-status">
        {!paths ? 'Loading strokes…' : done ? <span className="ok">✓ Complete! {mistakes.current === 0 ? 'Perfect.' : `${mistakes.current} mistake${mistakes.current > 1 ? 's' : ''}.`}</span>
          : last && !last.v.ok ? <span className="bad">Stroke {okCount + 1}: {last.v.reason}. Follow the red hint.</span>
          : <span>Stroke {okCount + 1} of {paths.length}</span>}
      </div>
      <div className="row">
        <button onClick={() => { setStrokes([]); mistakes.current = 0; }}>Clear</button>
        <button onClick={() => setStrokes(strokes.filter((s) => s.v.ok).slice(0, -1))}>Undo</button>
        <button onClick={() => setHint(!hint)}>{hint ? 'Hide hint' : 'Hint'}</button>
      </div>
    </div>
  );
}
