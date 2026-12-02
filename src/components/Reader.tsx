import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../lib/store';
import { loadedContent, LEVEL_NAMES, type Content } from '../lib/data';
import { lexiconFor, tokenize, knowledge, isContentToken, type Lexicon, type Token } from '../lib/reader';
import { cardId } from '../lib/srs';
import { hasKanji } from '../lib/japanese';
import { speak } from '../lib/speech';

export function useLexicon(c: Content | null): Lexicon | null {
  return useMemo(() => (c ? lexiconFor(c) : null), [c]);
}

const cardsFor = (vocabId: string, written: string) =>
  hasKanji(written) ? [cardId('vocab', vocabId, 'meaning'), cardId('vocab', vocabId, 'reading')] : [cardId('vocab', vocabId, 'meaning')];

/** Words in a text and how many of them the learner knows (by occurrence, like jpdb's coverage). */
export function coverage(tokens: Token[], cards: Record<string, { state: number; stability: number }>) {
  const k = knowledge(cards);
  let total = 0, known = 0;
  const unknown = new Map<string, Token>();
  for (const t of tokens) {
    if (!isContentToken(t)) continue;
    total++;
    if (!t.vocab) continue; // not in the word list: counted, never "known"
    const st = t.vocab.id.startsWith('name:') ? 'known' : k.status(t.vocab.id);
    if (st === 'known') known++;
    else if (st === 'new' && !unknown.has(t.vocab.id)) unknown.set(t.vocab.id, t);
  }
  return { total, known, pct: total ? Math.round((100 * known) / total) : 100, unknown: [...unknown.values()] };
}

/**
 * Tap-to-look-up text (Yomitan-style). Each word can be tapped for its reading, meaning and the
 * form it is in; furigana are shown only on words whose reading isn't well known yet (smart furigana).
 */
export function InteractiveText({ text, highlight = true }: { text: string; highlight?: boolean }) {
  const c = loadedContent();
  const lex = useLexicon(c);
  const cards = useStore((s) => s.cards);
  const settings = useStore((s) => s.settings);
  const [sel, setSel] = useState<Token | null>(null);
  const paras = useMemo(() => (lex ? text.split(/\n+/).map((p) => tokenize(lex, p)) : []), [lex, text]);
  const k = knowledge(cards);
  if (!lex) return <p>Loading…</p>;
  const showRuby = (t: Token) => settings.showFurigana && !(settings.smartFurigana && t.vocab && !t.vocab.id.startsWith('name:') && k.readingKnown(t.vocab.id));
  return (
    <>
      <div className="passage jp interactive">
        {paras.map((toks, pi) => (
          <p key={pi}>
            {toks.map((t, i) => {
              const st = t.vocab ? (t.vocab.id.startsWith('name:') ? 'known' : k.status(t.vocab.id)) : t.particle ? 'particle' : isContentToken(t) ? 'unlisted' : 'plain';
              const segs = t.ruby ?? [{ base: t.text }];
              const body = segs.map((s, j) => (s.ruby && showRuby(t) ? <ruby key={j}>{s.base}<rt>{s.ruby}</rt></ruby> : <span key={j}>{s.base}</span>));
              if (st === 'plain') return <span key={i}>{body}</span>;
              return (
                <span key={i} role="button" tabIndex={0} className={`tok tok-${st} ${highlight ? 'hl' : ''} ${sel?.start === t.start && sel.text === t.text ? 'sel' : ''}`}
                  onClick={() => setSel(t)} onKeyDown={(e) => e.key === 'Enter' && setSel(t)}>{body}</span>
              );
            })}
          </p>
        ))}
      </div>
      {sel && <WordPopup t={sel} onClose={() => setSel(null)} />}
    </>
  );
}

function WordPopup({ t, onClose }: { t: Token; onClose: () => void }) {
  const cards = useStore((s) => s.cards);
  const addCards = useStore((s) => s.addCards);
  const c = loadedContent();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const v = t.vocab;
  const isName = v?.id.startsWith('name:');
  const st = v && !isName ? knowledge(cards).status(v.id) : null;
  const detail = v && !isName ? c?.dict.get(v.id) : undefined;
  const reading = t.reading ?? v?.r;
  return (
    <div className="word-popup card" role="dialog">
      <button className="link close" onClick={onClose} aria-label="Close">✕</button>
      <div className="row">
        <strong className="jp big">{t.text}</strong>
        {reading && reading !== t.text && <span className="jp muted">【{reading}】</span>}
        <button className="icon-btn" onClick={() => speak(reading ?? t.text)}>🔊</button>
        {v && !isName && <span className="tag">{LEVEL_NAMES[v.l]}</span>}
      </div>
      {t.particle && <p>{t.particle}</p>}
      {v && (
        <>
          {t.form && <p className="small">Form: <strong>{t.form}</strong> of <span className="jp">{t.base ?? v.w}</span></p>}
          <p>{v.m}</p>
          {detail?.s && detail.s.length > 1 && <p className="muted small">{detail.s.slice(1, 3).map((s) => s[1]).join(' · ')}</p>}
          {!isName && (
            <div className="row">
              {st === 'new' ? <button className="btn primary" onClick={() => addCards(cardsFor(v.id, v.w))}>+ Add to reviews</button>
                : <span className="muted small">{st === 'known' ? '✓ Known' : '⏳ Learning: in your reviews'}</span>}
              <Link className="btn" to={`/dictionary?q=${encodeURIComponent(v.w.split(/;\s*/)[0])}`}>Dictionary →</Link>
            </div>
          )}
        </>
      )}
      {!v && !t.particle && (
        <p className="muted small">Not in the word list (a name, a rarer word, or a split the reader couldn't resolve).{' '}
          <Link to={`/dictionary?q=${encodeURIComponent(t.text)}`}>Search the dictionary</Link></p>
      )}
    </div>
  );
}

export { cardsFor };
