import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Content } from '../lib/data';
import { splitForms, allReadings } from '../lib/data';
import { hasKanji } from '../lib/japanese';
import { useStore, contextExample } from '../lib/store';
import { conjugate } from '../lib/conjugate';
import { Ruby, spokenForm, stripFurigana } from './Ruby';
import { useLevel } from '../lib/progress';
import { parseCardId, previewIntervals, Rating, isLeech, type Grade } from '../lib/srs';
import { kanaById } from '../data/kana';
import { grammarById, clozeParts, plainExample } from '../data/grammar';
import { normKana, readingMatches, imeConvert } from '../lib/japanese';
import { speak } from '../lib/speech';
import { StrokeOrder, DrawPad } from './Strokes';
import { NoteBox, GrammarCard } from './ItemCards';
import { WordInsights, KanjiInsights } from './Insights';
import { explainMiss } from '../lib/feedback';
import { grammarQuestion } from '../lib/quiz';
import { Marked } from './QuizRunner';
import { rubyFor } from '../lib/reader';

interface View {
  tag: string;
  prompt: string;
  promptSub?: string;
  ask: string;
  audioFirst?: boolean; // listening card: play audio as the prompt
  typed?: { accept: string[]; input: 'romaji' | 'kana' };
  choice?: { options: string[]; answer: number }; // answered by picking (grammar with kanji in the answer)
  draw?: string; // character to write from memory
  answer: React.ReactNode;
  audio?: string;
  strokeChar?: string;
  noteKey: string;
  context?: string; // sentence the word was met in (furigana markup, ⟦…⟧ marks the word)
  rubyPrompt?: boolean; // the prompt is a sentence: show furigana (never on a word whose reading is being tested)
}

export function viewFor(c: Content, id: string, opts: { level: number; reps: number } = { level: 5, reps: 0 }): View | null {
  const { kind, key, mode } = parseCardId(id);
  if (kind === 'kana') {
    const k = kanaById.get(key);
    if (!k) return null;
    if (mode === 'write') return { tag: 'Write kana', prompt: k.romaji, ask: `Write this in ${/[゠-ヿ]/.test(k.kana) ? 'katakana' : 'hiragana'}`, draw: k.kana, answer: <div className="ans-main">{k.kana}</div>, audio: k.kana, noteKey: `kana:${key}` };
    return { tag: 'Kana', prompt: k.kana, ask: 'Reading?', typed: { accept: [k.romaji, ...(k.alt ?? [])], input: 'romaji' }, answer: <div className="ans-main">{k.romaji}</div>, audio: k.kana, noteKey: `kana:${key}` };
  }
  if (kind === 'kanji') {
    const k = c.kanji.get(key);
    if (!k) return null;
    const readings = `On: ${k.on.join('、') || '-'} · Kun: ${k.kun.join('、') || '-'}`;
    if (mode === 'write') return { tag: 'Write kanji', prompt: k.m.slice(0, 3).join(', '), promptSub: readings, ask: 'Write the kanji from memory', draw: k.c, answer: <div className="ans-main">{k.c}</div>, noteKey: `kanji:${key}` };
    return {
      tag: 'Kanji', prompt: k.c, ask: 'Meaning & readings?', strokeChar: k.c, noteKey: `kanji:${key}`,
      answer: <><div className="ans-main">{k.m.slice(0, 4).join(', ')}</div><div>{readings}</div>{k.p?.length > 0 && <div className="muted small">Parts: {k.p.join(' + ')}</div>}</>,
    };
  }
  if (kind === 'vocab') {
    const v = c.vocab.get(key);
    if (!v) return null;
    const reading = splitForms(v.r)[0];
    const full = <><div className="ans-main">{v.w}</div>{v.r !== v.w && <div>{v.r}</div>}<div>{v.m}</div></>;
    if (mode === 'reading' && !hasKanji(v.w)) return null; // now shown in kana: nothing to read
    if (mode === 'reading') return { tag: 'Reading', prompt: v.w, promptSub: v.m, ask: 'Type the reading', typed: { accept: allReadings(v), input: 'kana' }, answer: <div className="ans-main">{v.r}</div>, audio: reading, noteKey: `vocab:${key}` };
    if (mode === 'listen') return { tag: 'Listening', prompt: '', audioFirst: true, ask: 'What does this word mean?', answer: full, audio: reading, noteKey: `vocab:${key}` };
    if (mode === 'conj') {
      const conj = conjugate(splitForms(v.w)[0], reading, v.c);
      const lv = Math.min(5, opts.level);
      const allowed = (conj?.forms ?? []).filter((f) => f.level >= lv && f.key !== 'plain' && f.key !== 'noun');
      if (!conj || !allowed.length) return null;
      let h = 0; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      const f = allowed[(opts.reps * 7 + h) % allowed.length];
      return {
        tag: 'Conjugate', prompt: splitForms(v.w)[0], promptSub: `${v.m.split(/[,;]/)[0]} · ${conj.label}`, ask: `Type the ${f.label}`,
        typed: { accept: [f.kana, f.text], input: 'kana' }, audio: f.kana, noteKey: `vocab:${key}`,
        answer: <><div className="ans-main">{f.text}</div>{f.kana !== f.text && <div>{f.kana}</div>}<div className="small muted">{f.rule}</div></>,
      };
    }
    if (mode === 'context') {
      const e = contextExample(c.dict.get(key)?.x, v.w);
      if (!e) return null;
      return {
        tag: 'In context', prompt: e[0].replace(/\{([^|{}]+)\|[^{}]+\}/g, (m, base: string) => (base.includes(e[5]) || e[5].includes(base) ? base : m)).replace(e[5], '＿＿'), rubyPrompt: true, promptSub: e[1], ask: 'Which word fills the blank? Type its reading',
        typed: { accept: [...allReadings(v), ...splitForms(v.w)], input: 'kana' }, audio: spokenForm(e[0]), noteKey: `vocab:${key}`,
        answer: <><div className="ans-main jp"><Ruby text={e[0]} /></div><div>{v.w}【{v.r}】 {v.m}</div></>,
      };
    }
    if (mode === 'produce') return { tag: 'Say it in Japanese', prompt: v.m.split(/[,;]/).slice(0, 3).join(', '), ask: 'Type the Japanese (reading)', typed: { accept: [...allReadings(v), ...splitForms(v.w)], input: 'kana' }, answer: full, audio: reading, noteKey: `vocab:${key}` };
    // a word met before its kanji are taught (写真 in N5, its kanji in N4) gets furigana, as textbooks do
    const cards = useStore.getState().cards;
    const unknownKanji = [...v.w].filter(hasKanji).some((ch) => cards[`kanji:${ch}:meaning`]?.state !== 2);
    const shown = unknownKanji && v.w !== v.r ? rubyFor(splitForms(v.w)[0], reading).map((x) => (x.ruby ? `{${x.base}|${x.ruby}}` : x.base)).join('') + (v.w.includes(';') ? v.w.slice(splitForms(v.w)[0].length) : '') : v.w;
    return { tag: 'Vocab', prompt: shown, rubyPrompt: shown !== v.w, promptSub: v.u, ask: 'Meaning?', answer: <><div className="ans-main">{v.m}</div>{v.r !== v.w && <div>{v.r}</div>}</>, audio: reading, noteKey: `vocab:${key}` };
  }
  if (kind === 'word') {
    // a word added from reading: reviewed with the sentence it came from
    const w = useStore.getState().mined[key];
    if (!w) return null;
    const ctx = w.sentence?.replace(/⟦([^⟧]*)⟧/, (_, x: string) => `⟦${stripFurigana(x)}⟧`);
    const full = <><div className="ans-main">{w.w}</div>{w.r !== w.w && <div>{w.r}</div>}<div>{w.m}</div>{w.sentence && <div className="jp small"><Ruby text={w.sentence.replace(/[⟦⟧]/g, '')} /></div>}</>;
    if (mode === 'reading') {
      if (!hasKanji(w.w)) return null;
      return { tag: 'Reading (from your reading)', prompt: w.w, promptSub: w.m.split(';')[0], context: ctx?.replace(/⟦[^⟧]*⟧/, `⟦${w.w}⟧`), ask: 'Type the reading', typed: { accept: w.readings, input: 'kana' }, answer: full, audio: w.r, noteKey: `word:${key}` };
    }
    return { tag: 'Word (from your reading)', prompt: w.w, context: ctx, ask: 'Meaning?', answer: full, audio: w.r, noteKey: `word:${key}` };
  }
  if (kind === 'grammar') {
    const g = grammarById.get(key);
    if (!g) return null;
    // rotate through the examples so the pattern is recalled in different sentences
    const exIndex = opts.reps % g.examples.length;
    const ex = g.examples[exIndex];
    const [b, t, a] = clozeParts(ex.jp);
    // Bunpro-style: produce the answer instead of self-grading. Kana answers are typed;
    // answers with kanji are picked from options (typing them would need an IME).
    const kanaOnly = /^[ぁ-ゖァ-ヺー]+$/.test(t);
    const q = kanaOnly ? null : grammarQuestion(g, undefined, exIndex);
    return {
      tag: 'Grammar', prompt: `${b}＿＿${a}`, rubyPrompt: true, promptSub: ex.en, ask: kanaOnly ? 'Type what goes in the blank' : 'What goes in the blank?', noteKey: `grammar:${key}`,
      ...(kanaOnly ? { typed: { accept: [t], input: 'kana' as const } } : q?.options && q.options.length > 1 ? { choice: { options: q.options, answer: q.answer! } } : {}),
      answer: <><div className="ans-main jp">{b}<mark>{t}</mark>{a}</div><div><strong>{g.pattern}</strong>: {g.meaning}</div><div className="small muted">{g.note}</div></>, audio: plainExample(ex.jp),
    };
  }
  return null;
}

/** Suggested grade from correctness and speed: answers that come instantly are well known. */
function suggest(ok: boolean, ms: number): Grade {
  if (!ok) return Rating.Again;
  if (ms < 3500) return Rating.Easy;
  if (ms > 15000) return Rating.Hard;
  return Rating.Good;
}

export function ReviewCard({ content, id, onGraded, onSkip }: { content: Content; id: string; onGraded: (grade: Grade) => void; onSkip?: () => void }) {
  const rec = useStore((s) => s.cards[id]);
  const settings = useStore((s) => s.settings);
  const gradeCard = useStore((s) => s.gradeCard);
  const level = useLevel();
  const view = useMemo(() => viewFor(content, id, { level, reps: rec?.reps ?? 0 }), [content, id]); // eslint-disable-line react-hooks/exhaustive-deps
  const [revealed, setRevealed] = useState(false);
  const [typed, setTyped] = useState('');
  const [verdict, setVerdict] = useState<boolean | null>(null);
  const [suggested, setSuggested] = useState<Grade | null>(null);
  const [picked, setPicked] = useState<number | null>(null);
  const [miss, setMiss] = useState<string[]>([]);
  const [details, setDetails] = useState(false);
  const shown = useRef(Date.now());
  const answeredAt = useRef<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const intervals = useMemo(() => (rec ? previewIntervals(rec, settings.retention) : null), [rec, settings.retention]);
  const useTyping = !!view?.typed && settings.reviewTyping;

  useEffect(() => {
    shown.current = Date.now();
    if (view?.audioFirst && view.audio) speak(view.audio);
    if (useTyping) inputRef.current?.focus();
  }, [view, useTyping]);

  useEffect(() => { if (!view || !rec) onSkip?.(); }, [view, rec]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!view || !rec) return null;

  const reveal = () => {
    if (revealed) return;
    answeredAt.current ??= Date.now();
    setRevealed(true);
    if (view.audio && settings.autoSpeak && !view.audioFirst) speak(view.audio);
  };
  const check = () => {
    if (!view.typed || !typed.trim() || verdict !== null) return;
    const ok = view.typed.input === 'romaji'
      ? view.typed.accept.some((a) => a === typed.trim().toLowerCase())
      : readingMatches(typed, view.typed.accept) || view.typed.accept.some((a) => normKana(a) === normKana(typed));
    answeredAt.current = Date.now();
    setVerdict(ok);
    setSuggested(suggest(ok, answeredAt.current - shown.current));
    if (!ok) { setMiss(explainMiss(content, id, typed)); setDetails(true); }
    reveal();
  };
  const pick = (i: number) => {
    if (!view.choice || picked !== null) return;
    const ok = i === view.choice.answer;
    answeredAt.current = Date.now();
    setPicked(i);
    setVerdict(ok);
    setSuggested(suggest(ok, answeredAt.current - shown.current));
    if (!ok) setDetails(true);
    reveal();
  };
  const onDrawn = (mistakes: number) => {
    answeredAt.current = Date.now();
    const ok = mistakes <= 2;
    setVerdict(ok);
    setSuggested(mistakes === 0 ? Rating.Good : ok ? Rating.Hard : Rating.Again);
    reveal();
  };
  const grade = (g: Grade) => {
    // time thinking + answering, not time spent reading the answer afterwards
    const ms = (answeredAt.current ?? Date.now()) - shown.current + 1500;
    gradeCard(id, g, ms);
    onGraded(g);
  };

  return (
    <div className="card review-card" onKeyDown={(e) => {
      if ((e.target as HTMLElement).tagName === 'INPUT' && !revealed) return;
      if (!revealed && view.choice && /^[1-9]$/.test(e.key)) { pick(Number(e.key) - 1); return; }
      if (!revealed && view.choice) return;
      if (!revealed && !view.draw && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); reveal(); return; }
      if (revealed && /^[1-4]$/.test(e.key)) grade(Number(e.key) as Grade);
      if (revealed && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); grade(suggested ?? Rating.Good); }
    }} tabIndex={-1} ref={(el) => { if (el && !useTyping && !view.draw) el.focus(); }}>
      <div className="quiz-head"><span className="tag">{view.tag}</span>{isLeech(rec) && <span className="tag leech">leech</span>}</div>
      <div className="prompt">
        {view.audioFirst ? <button className="big-audio" onClick={() => speak(view.audio!)}>🔊</button>
          : <span className={stripFurigana(view.prompt).length > 10 ? 'prompt-text long' : 'prompt-text'}>{view.rubyPrompt ? <Ruby text={view.prompt} /> : view.prompt}</span>}
        {view.promptSub && <div className="muted">{view.promptSub}</div>}
        {view.context && <div className="jp context-line"><Marked text={view.context} /></div>}
      </div>
      <p className="muted instruction">{view.ask}</p>
      {useTyping && (
        <form className="typed" onSubmit={(e) => { e.preventDefault(); check(); }}>
          <input ref={inputRef} key={id} className={`answer ${verdict === true ? 'right' : verdict === false ? 'wrong' : ''}`}
            value={typed} onChange={(e) => setTyped(view.typed!.input === 'kana' ? imeConvert(e.target.value) : e.target.value)}
            readOnly={verdict !== null} placeholder={view.typed!.input === 'kana' ? 'romaji → かな' : 'romaji'} autoComplete="off" autoCapitalize="off" spellCheck={false} />
          {verdict === null && <button className="primary">Check</button>}
        </form>
      )}
      {view.draw && !revealed && (
        <>
          <DrawPad ch={view.draw} showGuide={false} size={260} onComplete={onDrawn} />
          <div className="row center"><button onClick={() => { setVerdict(false); setSuggested(Rating.Again); reveal(); }}>I don't remember</button></div>
        </>
      )}
      {view.choice && (
        <div className="options">
          {view.choice.options.map((o, i) => (
            <button key={i} disabled={picked !== null} onClick={() => pick(i)}
              className={`option jp ${picked !== null && i === view.choice!.answer ? 'right' : ''} ${picked === i && i !== view.choice!.answer ? 'wrong' : ''}`}>
              <span className="key">{i + 1}</span> {o}
            </button>
          ))}
        </div>
      )}
      {!revealed && !useTyping && !view.draw && !view.choice && <button className="primary wide" onClick={reveal}>Show answer (space)</button>}
      {revealed && (
        <div className="answer-box">
          {verdict !== null && <div className={verdict ? 'ok' : 'bad'}><strong>{verdict ? '正解!' : 'Incorrect'}</strong>{!verdict && typed && <span className="muted"> (you typed {typed})</span>}</div>}
          {view.answer}
          {miss.length > 0 && <ul className="why-wrong">{miss.map((m, i) => <li key={i}>{m}</li>)}</ul>}
          {view.audio && <button className="icon-btn" onClick={() => speak(view.audio!)}>🔊</button>}
          {(view.strokeChar || (view.draw && verdict === false)) && <StrokeOrder ch={view.strokeChar ?? view.draw!} size={110} />}
          {intervals && (
            <div className="grades">
              {([Rating.Again, Rating.Hard, Rating.Good, Rating.Easy] as Grade[]).map((g) => (
                <button key={g} className={`g-${['', 'again', 'hard', 'good', 'easy'][g]} ${suggested === g ? 'suggested' : ''}`} onClick={() => grade(g)}>
                  {g} {['', 'Again', 'Hard', 'Good', 'Easy'][g]} <span>{intervals[g]}</span>
                </button>
              ))}
            </div>
          )}
          <p className="muted small">{suggested ? 'Enter accepts the highlighted grade (based on correctness and speed).' : 'Be honest: Again if you could not recall it.'}</p>
          <ItemDetails content={content} id={id} open={details} onToggle={() => setDetails(!details)} />
          {(isLeech(rec) || rec.lapses >= 3) && <div className="leech-box"><strong>This one keeps slipping.</strong> Write a vivid mnemonic; tying it to an image or story is the most effective fix.<NoteBox itemKey={view.noteKey} /></div>}
        </div>
      )}
    </div>
  );
}

/** The item's full card (breakdown, examples, related words), collapsed unless the answer was wrong. */
function ItemDetails({ content, id, open, onToggle }: { content: Content; id: string; open: boolean; onToggle: () => void }) {
  const { kind, key } = parseCardId(id);
  const body = () => {
    if (kind === 'vocab') { const v = content.vocab.get(key); return v && <WordInsights v={v} content={content} />; }
    if (kind === 'kanji') { const k = content.kanji.get(key); return k && <KanjiInsights k={k} content={content} />; }
    if (kind === 'grammar') { const g = grammarById.get(key); return g && <GrammarCard g={g} />; }
    if (kind === 'word') { const w = useStore.getState().mined[key]; return w && <div><p className="jp">{w.w}【{w.readings.join('、')}】</p><p>{w.m}</p>{w.forms.length > 1 && <p className="muted small jp">Also written {w.forms.slice(1).join('、')}</p>}<Link to={`/dictionary?q=${encodeURIComponent(w.w)}`}>Dictionary →</Link></div>; }
    return null;
  };
  if (kind === 'kana') return null;
  return (
    <div className="item-details">
      <button className="link small" onClick={onToggle}>{open ? '▾ Hide details' : '▸ Show details'}</button>
      {open && <div className="details-body">{body()}</div>}
    </div>
  );
}
