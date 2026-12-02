import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useStore } from '../lib/store';
import { loadedContent, LEVEL_NAMES, type Content } from '../lib/data';
import { lexiconFor, tokenize, fromParsed, markupIndex, knowledge, isContentToken, itemKey, type Lexicon, type Token } from '../lib/reader';
import { parseTexts, parsedSync, onParserState, parserState } from '../lib/parser';
import { cardId } from '../lib/srs';
import { hasKanji } from '../lib/japanese';
import { speak } from '../lib/speech';
import { COUNTERS } from '../lib/numbers';
import type { JmEntry } from '../lib/morph';

export function useLexicon(c: Content | null): Lexicon | null {
  return useMemo(() => (c ? lexiconFor(c) : null), [c]);
}

const cardsFor = (vocabId: string, written: string) =>
  hasKanji(written) ? [cardId('vocab', vocabId, 'meaning'), cardId('vocab', vocabId, 'reading')] : [cardId('vocab', vocabId, 'meaning')];

/**
 * Tokens for some paragraphs (furigana markup allowed): the instant word-list tokenizer first,
 * then the morphological analyser's result as soon as the parser has run.
 */
export function useReaderTokens(paras: string[]): { tokens: Token[][]; parsed: boolean } {
  const lex = useLexicon(loadedContent());
  const key = paras.join('\u0001');
  const plains = useMemo(() => paras.map((p) => markupIndex(p).plain), [key]); // eslint-disable-line react-hooks/exhaustive-deps
  const fromCache = useMemo(() => {
    if (!lex) return null;
    const ws = plains.map((p) => parsedSync(p));
    return ws.every(Boolean) ? ws.map((w, i) => fromParsed(lex, paras[i], w!)) : null;
  }, [lex, key]); // eslint-disable-line react-hooks/exhaustive-deps
  const fallback = useMemo(() => (lex && !fromCache ? paras.map((p) => tokenize(lex, p)) : []), [lex, key, fromCache]); // eslint-disable-line react-hooks/exhaustive-deps
  const [parsed, setParsed] = useState<{ key: string; tokens: Token[][] } | null>(null);
  useEffect(() => {
    if (!lex || fromCache) return;
    let alive = true;
    parseTexts(plains).then((ws) => { if (alive) setParsed({ key, tokens: ws.map((w, i) => fromParsed(lex, paras[i], w)) }); }).catch(() => {});
    return () => { alive = false; };
  }, [lex, key, fromCache]); // eslint-disable-line react-hooks/exhaustive-deps
  if (fromCache) return { tokens: fromCache, parsed: true };
  return parsed?.key === key ? { tokens: parsed.tokens, parsed: true } : { tokens: fallback, parsed: false };
}

export function useParserState() {
  const [s, setS] = useState(parserState());
  useEffect(() => onParserState(() => setS(parserState())), []);
  return s;
}

/** Words in a text and how many of them the learner knows (by occurrence, like jpdb's coverage). */
export function coverage(tokens: Token[], cards: Record<string, { state: number; stability: number }>) {
  const k = knowledge(cards);
  let total = 0, known = 0;
  const unknown = new Map<string, Token>();
  for (const t of tokens) {
    if (!isContentToken(t)) continue;
    total++;
    const st = k.statusOf(t);
    if (st === 'known') known++;
    // only study-list words can be added in bulk (they come with full cards and their level)
    else if (st === 'new' && t.vocab && !unknown.has(t.vocab.id)) unknown.set(t.vocab.id, t);
  }
  return { total, known, pct: total ? Math.round((100 * known) / total) : 100, unknown: [...unknown.values()] };
}

/**
 * Tap-to-look-up text (Yomitan-style). Each word can be tapped for its reading, meaning and the
 * form it is in; furigana are shown only on words whose reading isn't well known yet (smart furigana).
 */
export function InteractiveText({ text, highlight = true }: { text: string; highlight?: boolean }) {
  const paras = useMemo(() => text.split(/\n+/), [text]);
  const { tokens } = useReaderTokens(paras);
  const cards = useStore((s) => s.cards);
  const settings = useStore((s) => s.settings);
  const [sel, setSel] = useState<{ t: Token; para: number } | null>(null);
  const k = knowledge(cards);
  if (!tokens.length) return <p>Loading…</p>;
  const showRuby = (t: Token) => settings.showFurigana && !(settings.smartFurigana && k.readingKnownOf(t));
  return (
    <>
      <div className="passage jp interactive">
        {tokens.map((toks, pi) => (
          <p key={pi}>
            {toks.map((t, i) => {
              const status = t.kind === 'name' ? 'name' : t.kind === 'number' ? 'number' : t.particle ? 'particle' : t.kind === 'symbol' ? 'plain' : k.statusOf(t) ?? (isContentToken(t) ? 'unlisted' : 'plain');
              const segs = t.ruby ?? [{ base: t.text }];
              const body = segs.map((s, j) => (s.ruby && showRuby(t) ? <ruby key={j}>{s.base}<rt>{s.ruby}</rt></ruby> : <span key={j}>{s.base}</span>));
              if (status === 'plain') return <span key={i}>{body}</span>;
              return (
                <span key={i} role="button" tabIndex={0} className={`tok tok-${status} ${highlight ? 'hl' : ''} ${sel?.para === pi && sel.t.start === t.start ? 'sel' : ''}`}
                  onClick={() => setSel({ t, para: pi })} onKeyDown={(e) => e.key === 'Enter' && setSel({ t, para: pi })}>{body}</span>
              );
            })}
          </p>
        ))}
      </div>
      {sel && <WordPopup t={sel.t} sentence={sentenceAround(tokens[sel.para], sel.t)} onClose={() => setSel(null)} />}
    </>
  );
}

/** The sentence containing a token, with furigana markup, for mining it with its context. */
function sentenceAround(toks: Token[], t: Token): string {
  const i = toks.indexOf(t);
  let a = i, b = i;
  while (a > 0 && !/[。！？!?]/.test(toks[a - 1].text)) a--;
  while (b < toks.length - 1 && !/[。！？!?]/.test(toks[b].text)) b++;
  return toks.slice(a, b + 1).map((x) => (x === t ? '⟦' : '') + (x.ruby ?? [{ base: x.text }]).map((r) => (r.ruby ? `{${r.base}|${r.ruby}}` : r.base)).join('') + (x === t ? '⟧' : '')).join('').trim();
}

const COUNTER_NOTE: Record<string, string> = { 月: 'month of the year (1月 January …)', 日: 'day of the month / number of days', 時: "o'clock", 時半: 'half past', 分: 'minutes', 年: 'year', 円: 'yen', 時間: 'hours', 年間: 'years (duration)', ヶ月: 'months (duration)' };

function WordPopup({ t, sentence, onClose }: { t: Token; sentence: string; onClose: () => void }) {
  const cards = useStore((s) => s.cards);
  const addCards = useStore((s) => s.addCards);
  const mineWord = useStore((s) => s.mineWord);
  const c = loadedContent();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const v = t.vocab && !t.vocab.id.startsWith('name:') ? t.vocab : undefined;
  const jm = t.jm ?? [];
  const k = knowledge(cards);
  const st = k.statusOf(t);
  const detail = v ? c?.dict.get(v.id) : undefined;
  const reading = t.reading ?? v?.r;
  const counter = t.kind === 'number' ? t.text.replace(/^[0-9０-９〇一二三四五六七八九十百千万,]+/, '') : '';
  const counterNote = counter && (COUNTER_NOTE[counter] ?? COUNTERS.find((x) => x.c === counter)?.what);
  const head = jm[0];
  return (
    <div className="word-popup card" role="dialog">
      <button className="link close" onClick={onClose} aria-label="Close">✕</button>
      <div className="row">
        <strong className="jp big">{t.text}</strong>
        {reading && reading !== t.text && <span className="jp muted">【{reading}】</span>}
        <button className="icon-btn" onClick={() => speak(reading ?? t.text)}>🔊</button>
        {v ? <span className="tag">{LEVEL_NAMES[v.l]}</span> : head?.jlpt ? <span className="tag">N{head.jlpt}</span> : null}
        {t.kind === 'name' && <span className="tag">{t.nameType}</span>}
      </div>
      {t.particle && <p>{t.particle}</p>}
      {t.kind === 'number' && <p className="small">{counter ? <>Number + counter <strong className="jp">{counter}</strong>{counterNote ? `: ${counterNote}` : ''}</> : 'Number'}{reading ? <> · read <span className="jp">{reading}</span></> : null}</p>}
      {t.form && t.kind !== 'number' && <p className="small">Form: <strong>{t.form}</strong> of <span className="jp">{t.base ?? v?.w ?? head?.forms[0] ?? t.text}</span></p>}
      {v ? (
        <>
          <p>{v.m}</p>
          {detail?.s && detail.s.length > 1 && <p className="muted small">{detail.s.slice(1, 3).map((s) => s[1]).join(' · ')}</p>}
        </>
      ) : head && !t.particle && t.kind !== 'number' ? <Senses e={head} /> : null}
      {t.particle && jm[0] && <details className="small muted"><summary>Dictionary</summary><Senses e={jm[0]} /></details>}
      {!t.particle && t.kind !== 'number' && t.kind !== 'symbol' && (
        <div className="row">
          {v ? (
            st === 'new' ? <button className="btn primary" onClick={() => addCards(cardsFor(v.id, v.w))}>+ Add to reviews</button>
              : <span className="muted small">{st === 'known' ? '✓ Known' : '⏳ Learning: in your reviews'}</span>
          ) : head && t.kind !== 'name' ? (
            st === 'new' ? <button className="btn primary" onClick={() => mineWord(head, sentence, t.text)}>+ Add to reviews (with this sentence)</button>
              : <span className="muted small">{st === 'known' ? '✓ Known' : '⏳ Learning: in your reviews'}</span>
          ) : null}
          <Link className="btn" to={`/dictionary?q=${encodeURIComponent(v?.w.split(/;\s*/)[0] ?? head?.forms[0] ?? head?.readings[0] ?? t.text)}`}>Dictionary →</Link>
        </div>
      )}
      {!v && !head && !t.particle && t.kind !== 'number' && (
        <p className="muted small">{t.kind === 'name' ? 'A proper name (not in the dictionary).' : 'Not found in the dictionary.'}</p>
      )}
      {itemKey(t)?.startsWith('word:') && st !== 'new' && <p className="muted small">Added from your reading: reviewed with its sentence.</p>}
    </div>
  );
}

const POS_NAMES: Record<string, string> = {
  n: 'noun', 'adj-i': 'い-adjective', 'adj-na': 'な-adjective', 'adj-no': 'の-adjective', adv: 'adverb', 'adv-to': 'adverb (と)', exp: 'expression', int: 'interjection',
  prt: 'particle', conj: 'conjunction', pref: 'prefix', suf: 'suffix', ctr: 'counter', pn: 'pronoun', vs: 'する verb', vt: 'transitive', vi: 'intransitive', v1: 'ichidan verb',
  'adj-pn': 'pre-noun adjective', aux: 'auxiliary', 'aux-v': 'auxiliary verb', 'n-suf': 'noun suffix', 'n-pref': 'noun prefix', num: 'numeric', 'v5r-i': 'godan verb (ある)', 'vs-i': 'する verb',
};
const MARKS: Record<string, string> = {
  uk: 'usually written in kana', arch: 'archaic', obs: 'obsolete', col: 'colloquial', hon: 'honorific', hum: 'humble', pol: 'polite', abbr: 'abbreviation', fam: 'familiar',
  sl: 'slang', vulg: 'vulgar', derog: 'derogatory', fem: 'feminine', male: 'masculine', joc: 'jocular', yoji: 'four-character idiom', id: 'idiom', poet: 'poetic', form: 'formal',
  rare: 'rare', X: 'rude', 'on-mim': 'onomatopoeia', proverb: 'proverb', ksb: 'Kansai dialect', chn: "children's language", sens: 'sensitive', euph: 'euphemism', dated: 'dated', litf: 'literary',
};
const markNames = (m: string) => m.split(',').map((x) => MARKS[x] ?? x).join(', ');
const posName = (p: string) => p.split(',').map((x) => POS_NAMES[x] ?? (x.startsWith('v5') ? 'godan verb' : x)).filter((x, i, a) => a.indexOf(x) === i).join(', ');

export function Senses({ e, max = 4 }: { e: JmEntry; max?: number }) {
  const other = e.forms.length > 1 ? e.forms.slice(1, 4) : [];
  return (
    <div className="senses">
      <ol>
        {e.senses.slice(0, max).map((s, i) => (
          <li key={i}>{s.pos && <span className="muted small">{posName(s.pos)} </span>}{s.gloss}{s.marks && <span className="muted small"> ({markNames(s.marks)})</span>}</li>
        ))}
      </ol>
      {(other.length > 0 || e.readings.length > 1) && <p className="muted small jp">{other.length > 0 && <>Also written {other.join('、')}. </>}{e.readings.length > 1 && <>Readings: {e.readings.join('、')}</>}</p>}
    </div>
  );
}

export { cardsFor };
