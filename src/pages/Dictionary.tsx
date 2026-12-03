import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useContent } from '../lib/progress';
import { useStore } from '../lib/store';
import { GRAMMAR, grammarById } from '../data/grammar';
import { KanjiCard, VocabCard, GrammarCard } from '../components/ItemCards';
import { LEVEL_NAMES } from '../lib/data';
import { cardId, masteryOf } from '../lib/srs';
import { hasKanji, toHiragana } from '../lib/japanese';
import { splitForms } from '../lib/data';
import { searchDictionary } from '../lib/parser';
import { Senses } from '../components/Reader';
import type { JmEntry } from '../lib/morph';
import { speak } from '../lib/speech';

type Kind = 'all' | 'kanji' | 'vocab' | 'grammar';
type Hit = { kind: 'kanji' | 'vocab' | 'grammar'; key: string; label: string; sub: string; level: number };

export default function Dictionary() {
  const { content } = useContent();
  const cards = useStore((s) => s.cards);
  const addCards = useStore((s) => s.addCards);
  const [params] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  useEffect(() => { const p = params.get('q'); if (p !== null) { setQ(p); setSel(null); } }, [params]);
  const [kind, setKind] = useState<Kind>('all');
  const [level, setLevel] = useState(0);
  const [onlyLearned, setOnlyLearned] = useState(false);
  const [sel, setSel] = useState<Hit | null>(null);
  const [jm, setJm] = useState<{ q: string; entries: JmEntry[]; loading: boolean }>({ q: '', entries: [], loading: false });
  const [jmSel, setJmSel] = useState<JmEntry | null>(null);
  const mined = useStore((s) => s.mined);
  const mineWord = useStore((s) => s.mineWord);
  // the full JMdict (~217,000 entries) in the parser worker, searched after a short pause in typing
  useEffect(() => {
    const query = q.trim();
    if (!query || (kind !== 'all' && kind !== 'vocab')) { setJm({ q: '', entries: [], loading: false }); return; }
    setJm((j) => ({ ...j, loading: true }));
    const t = setTimeout(() => {
      searchDictionary(query).then((entries) => setJm({ q: query, entries, loading: false })).catch(() => setJm({ q: query, entries: [], loading: false }));
    }, 300);
    return () => clearTimeout(t);
  }, [q, kind]);

  const hits = useMemo<Hit[]>(() => {
    if (!content) return [];
    const query = q.trim().toLowerCase();
    const kana = query && /^[a-z' -]+$/.test(query) ? toHiragana(query) : query;
    const out: Hit[] = [];
    const lvOk = (l: number) => !level || l === level;
    const match = (...fields: string[]) => !query || fields.some((f) => f.toLowerCase().includes(query) || (kana && f.includes(kana)));
    if (kind === 'all' || kind === 'kanji') for (const k of content.kanji.values()) {
      if (lvOk(k.l) && match(k.c, ...k.m, ...k.on, ...k.kun) && (!onlyLearned || cards[cardId('kanji', k.c, 'meaning')])) out.push({ kind: 'kanji', key: k.c, label: k.c, sub: k.m.slice(0, 3).join(', '), level: k.l });
    }
    if (kind === 'all' || kind === 'vocab') for (const v of content.vocab.values()) {
      if (lvOk(v.l) && match(v.w, v.r, v.m, v.o ?? '', ...(v.ar ?? [])) && (!onlyLearned || cards[cardId('vocab', v.id, 'meaning')])) out.push({ kind: 'vocab', key: v.id, label: v.w, sub: `${v.r !== v.w ? v.r + ' · ' : ''}${v.m}`, level: v.l });
    }
    if (kind === 'all' || kind === 'grammar') for (const g of GRAMMAR) {
      if (lvOk(g.level) && match(g.pattern, g.meaning, g.example) && (!onlyLearned || cards[cardId('grammar', g.id, 'cloze')])) out.push({ kind: 'grammar', key: g.id, label: g.pattern, sub: g.meaning, level: g.level });
    }
    // exact matches first
    return out.sort((a, b) => Number(b.label === q) - Number(a.label === q)).slice(0, 300);
  }, [content, q, kind, level, onlyLearned, cards]);

  // jump straight to an exact match when arriving from a link
  const exact = hits.find((h) => h.label === q.trim() || h.label === params.get('q'));
  const shown = jmSel ? null : sel ?? (params.get('q') && exact ? exact : null);
  if (!content) return <p>Loading…</p>;
  // full-dictionary results that aren't already shown from the study list
  const inList = new Set(hits.filter((h) => h.kind === 'vocab').flatMap((h) => { const v = content.vocab.get(h.key)!; return splitForms(v.w).flatMap((w) => splitForms(v.r).map((r) => `${w}|${r}`)); }));
  const extra = jm.entries.filter((e) => !(e.forms.length ? e.forms : e.readings).some((f) => e.readings.some((r) => inList.has(`${f}|${r}`))));

  const idsFor = (h: Hit) => h.kind === 'kanji' ? [cardId('kanji', h.key, 'meaning')]
    : h.kind === 'grammar' ? [cardId('grammar', h.key, 'cloze')]
    : hasKanji(content.vocab.get(h.key)!.w) ? [cardId('vocab', h.key, 'meaning'), cardId('vocab', h.key, 'reading')] : [cardId('vocab', h.key, 'meaning')];

  return (
    <div className="page">
      <h1>🔎 Dictionary</h1>
      <div className="card">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search in English, kana, romaji or kanji…" autoFocus />
        <div className="form-row">
          <select aria-label="Kind of entry" value={kind} onChange={(e) => setKind(e.target.value as Kind)}><option value="all">Everything</option><option value="kanji">Kanji</option><option value="vocab">Vocabulary</option><option value="grammar">Grammar</option></select>
          <select aria-label="JLPT level" value={level} onChange={(e) => setLevel(Number(e.target.value))}><option value={0}>All levels</option>{[5, 4, 3, 2, 1].map((l) => <option key={l} value={l}>{LEVEL_NAMES[l]}</option>)}</select>
          <label className="toggle"><input type="checkbox" checked={onlyLearned} onChange={(e) => setOnlyLearned(e.target.checked)} /> In my reviews</label>
          <span className="muted small">{hits.length === 300 ? '300+' : hits.length} results</span>
        </div>
      </div>
      <div className="dict">
        <div className="dict-list">
          {hits.map((h) => {
            const rec = cards[idsFor(h)[0]];
            return (
              <button key={`${h.kind}:${h.key}`} className={`dict-row ${shown?.key === h.key ? 'sel' : ''}`} onClick={() => { setJmSel(null); setSel(h); }}>
                <span className={`dict-label ${h.kind}`}>{h.label}</span>
                <span className="dict-sub">{h.sub}</span>
                <span className="tag">N{h.level}</span>
                {rec && <span className={`dot m-${masteryOf(rec)}`} title={masteryOf(rec)} />}
              </button>
            );
          })}
          {(extra.length > 0 || jm.loading) && <div className="dict-section muted small">Full dictionary (JMdict){jm.loading ? ': searching…' : ''}</div>}
          {extra.map((e) => (
            <button key={`jm:${e.id}`} className={`dict-row ${jmSel?.id === e.id ? 'sel' : ''}`} onClick={() => setJmSel(e)}>
              <span className="dict-label vocab">{e.forms[0] ?? e.readings[0]}</span>
              <span className="dict-sub">{e.forms.length ? `${e.readings[0]} · ` : ''}{e.senses[0]?.gloss}</span>
              {e.jlpt ? <span className="tag">N{e.jlpt}</span> : null}
              {cards[`word:${e.id}:meaning`] && <span className={`dot m-${masteryOf(cards[`word:${e.id}:meaning`])}`} />}
            </button>
          ))}
        </div>
        <div className="dict-detail">
          {jmSel ? (
            <>
              <div className="row spread">
                <span className="muted">full dictionary entry</span>
                {cards[`word:${jmSel.id}:meaning`] ? <span className="tag ok">✓ in reviews</span> : <button className="primary" onClick={() => mineWord(jmSel)}>+ Add to reviews</button>}
              </div>
              <h2 className="jp">{jmSel.forms[0] ?? jmSel.readings[0]} {jmSel.forms.length > 0 && <span className="muted">【{jmSel.readings[0]}】</span>} <button className="icon-btn" onClick={() => speak(jmSel.readings[0])}>🔊</button></h2>
              <Senses e={jmSel} max={6} />
              {mined[jmSel.id]?.sentence && <p className="small muted">Added from: <span className="jp">{mined[jmSel.id].sentence!.replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1').replace(/[⟦⟧]/g, '')}</span></p>}
            </>
          ) : shown ? (
            <>
              <div className="row spread">
                <span className="muted">{shown.kind} · {LEVEL_NAMES[shown.level]}</span>
                {cards[idsFor(shown)[0]] ? <span className="tag ok">✓ in reviews</span> : <button className="primary" onClick={() => addCards(idsFor(shown))}>+ Add to reviews</button>}
              </div>
              {shown.kind === 'kanji' && <KanjiCard k={content.kanji.get(shown.key)!} content={content} />}
              {shown.kind === 'vocab' && <VocabCard v={content.vocab.get(shown.key)!} content={content} />}
              {shown.kind === 'grammar' && <GrammarCard g={grammarById.get(shown.key)!} />}
            </>
          ) : <p className="muted">Select an entry to see why it's written and read that way, its parts, pitch accent, conjugations, example sentences and connections.</p>}
          <p className="credit">Words from JMdict, the property of the Electronic Dictionary Research and Development Group, used under the Group's licence. Sentences from Tatoeba (CC BY 2.0 FR).</p>
        </div>
      </div>
    </div>
  );
}
