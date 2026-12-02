import { parseFurigana, stripFurigana } from '../lib/japanese';
import { useStore } from '../lib/store';
import { speak } from '../lib/speech';

/** Renders text with {漢字|かな} markup as ruby (furigana) text. */
export function Ruby({ text, force }: { text: string; force?: boolean }) {
  const show = useStore((s) => s.settings.showFurigana);
  return (
    <>
      {parseFurigana(text).map((seg, i) =>
        seg.ruby && (show || force) ? (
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

/** Very small markdown renderer: paragraphs, bullet lists, **bold**; Japanese may contain furigana markup. */
export function Prose({ text }: { text: string }) {
  const blocks = text.split(/\n{2,}/);
  const inline = (s: string) =>
    s.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
      part.startsWith('**') ? <strong key={i}><Ruby text={part.slice(2, -2)} /></strong> : <Ruby key={i} text={part} />,
    );
  return (
    <div className="prose">
      {blocks.map((b, i) => {
        const lines = b.split('\n');
        if (lines.every((l) => /^\s*[-*•]\s+/.test(l))) return <ul key={i}>{lines.map((l, j) => <li key={j}>{inline(l.replace(/^\s*[-*•]\s+/, ''))}</li>)}</ul>;
        if (/^#{1,4}\s/.test(b)) return <h4 key={i}>{inline(b.replace(/^#+\s/, ''))}</h4>;
        return <p key={i}>{lines.map((l, j) => <span key={j}>{inline(l)}{j < lines.length - 1 && <br />}</span>)}</p>;
      })}
    </div>
  );
}
