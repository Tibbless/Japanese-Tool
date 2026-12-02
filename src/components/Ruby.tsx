import { parseFurigana, stripFurigana } from '../lib/japanese';
import { useStore } from '../lib/store';
import { speak } from '../lib/speech';
import { knownReadings } from '../lib/reader';
import { loadedContent } from '../lib/data';

/**
 * Renders text with {漢字|かな} markup as ruby (furigana) text.
 * With smart furigana on, readings of words you already know well are left out (Satori Reader style).
 */
/** The same runs build-furigana.mjs precomputes: Japanese characters (and digits), outside any markup. */
const RUN = /\{[^|{}]+\|[^{}]+\}|([ぁ-ゖァ-ヺー一-龯㐀-䶿々〆ヶ0-9０-９]+)/g;
/** Adds furigana markup to unannotated Japanese runs the build analysed (grammar examples, lessons, sentences). */
export function withFurigana(text: string): string {
  const map = loadedContent()?.furigana;
  if (!map || !/[一-龯㐀-䶿々]/.test(text)) return text;
  return text.replace(RUN, (m, run?: string) => (run && map[run]) || m);
}

export function Ruby({ text: raw, force }: { text: string; force?: boolean }) {
  const show = useStore((s) => s.settings.showFurigana);
  const text = show || force ? withFurigana(raw) : raw;
  const smart = useStore((s) => s.settings.smartFurigana);
  const cards = useStore((s) => s.cards);
  const mined = useStore((s) => s.mined);
  const known = smart && show && !force ? knownReadings(cards, loadedContent(), mined) : null;
  return (
    <>
      {parseFurigana(text).map((seg, i) =>
        seg.ruby && (show || force) && !known?.has(`${seg.base}|${seg.ruby}`) ? (
          <ruby key={i}>
            {seg.base}
            <rt>{seg.ruby}</rt>
          </ruby>
        ) : (
          <span key={i}>{seg.base}</span>
        ),
      )}
    </>
  );
}

/** Spoken form of furigana text: uses the readings so TTS pronounces words correctly. */
export const spokenForm = (text: string) => text.replace(/\{[^|{}]+\|([^{}]+)\}/g, '$1');

export function SpeakButton({ text, label, className = '' }: { text: string; label?: string; className?: string }) {
  return (
    <button type="button" className={`icon-btn ${className}`} title="Listen" aria-label="Listen" onClick={(e) => { e.stopPropagation(); speak(spokenForm(text)); }}>
      🔊{label ? <span> {label}</span> : null}
    </button>
  );
}

export { stripFurigana };

/** Small markdown renderer: paragraphs, "### " headings, "- " bullet lists, **bold**; Japanese may use furigana markup. */
export function Prose({ text }: { text: string }) {
  const inline = (s: string) =>
    s.split(/(\*\*[^*]+\*\*|\*[^*\s][^*]*\*)/g).map((part, i) =>
      part.startsWith('**') ? <strong key={i}><Ruby text={part.slice(2, -2)} /></strong>
        : part.length > 2 && part.startsWith('*') && part.endsWith('*') ? <em key={i}><Ruby text={part.slice(1, -1)} /></em>
        : <Ruby key={i} text={part} />,
    );
  const out: React.ReactNode[] = [];
  let list: string[] = [];
  let para: string[] = [];
  const flush = () => {
    if (para.length) { out.push(<p key={out.length}>{para.map((l, j) => <span key={j}>{inline(l)}{j < para.length - 1 && ' '}</span>)}</p>); para = []; }
    if (list.length) { out.push(<ul key={out.length}>{list.map((l, j) => <li key={j}>{inline(l)}</li>)}</ul>); list = []; }
  };
  for (const raw of text.split('\n')) {
    const line = raw.trimEnd();
    if (!line.trim()) { flush(); continue; }
    const h = line.match(/^#{1,4}\s+(.*)$/);
    if (h) { flush(); out.push(<h3 key={out.length}>{inline(h[1])}</h3>); continue; }
    const b = line.match(/^\s*[-*•]\s+(.*)$/);
    if (b) { if (para.length) { const p = para; para = []; out.push(<p key={out.length}>{p.map((l, j) => <span key={j}>{inline(l)} </span>)}</p>); } list.push(b[1]); continue; }
    if (list.length) flush();
    para.push(line);
  }
  flush();
  return <div className="prose">{out}</div>;
}
