import { useMemo, useState } from 'react';
import { useContent } from '../lib/progress';
import { useStore } from '../lib/store';
import { GRAMMAR, grammarById } from '../data/grammar';
import { KanjiCard, VocabCard, GrammarCard } from '../components/ItemCards';
import { LEVEL_NAMES } from '../lib/data';
import { cardId, masteryOf } from '../lib/srs';
import { hasKanji, toHiragana } from '../lib/japanese';

type Kind = 'all' | 'kanji' | 'vocab' | 'grammar';
type Hit = { kind: 'kanji' | 'vocab' | 'grammar'; key: string; label: string; sub: string; level: number };

export default function Dictionary() {
  const { content } = useContent();
  const cards = useStore((s) => s.cards);
  const addCards = useStore((s) => s.addCards);
  const [q, setQ] = useState('');
  const [kind, setKind] = useState<Kind>('all');
  const [level, setLevel] = useState(0);
  const [onlyLearned, setOnlyLearned] = useState(false);
  const [sel, setSel] = useState<Hit | null>(null);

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
      if (lvOk(v.l) && match(v.w, v.r, v.m) && (!onlyLearned || cards[cardId('vocab', v.id, 'meaning')])) out.push({ kind: 'vocab', key: v.id, label: v.w, sub: `${v.r !== v.w ? v.r + ' · ' : ''}${v.m}`, level: v.l });
    }
    if (kind === 'all' || kind === 'grammar') for (const g of GRAMMAR) {
      if (lvOk(g.level) && match(g.pattern, g.meaning, g.example) && (!onlyLearned || cards[cardId('grammar', g.id, 'cloze')])) out.push({ kind: 'grammar', key: g.id, label: g.pattern, sub: g.meaning, level: g.level });
    }
    // exact matches first
    return out.sort((a, b) => Number(b.label === q) - Number(a.label === q)).slice(0, 300);
  }, [content, q, kind, level, onlyLearned, cards]);

  if (!content) return <p>Loading…</p>;

  const idsFor = (h: Hit) => h.kind === 'kanji' ? [cardId('kanji', h.key, 'meaning')]
    : h.kind === 'grammar' ? [cardId('grammar', h.key, 'cloze')]
    : hasKanji(content.vocab.get(h.key)!.w) ? [cardId('vocab', h.key, 'meaning'), cardId('vocab', h.key, 'reading')] : [cardId('vocab', h.key, 'meaning')];

  return (
    <div className="page">
      <h1>🔎 Dictionary</h1>
      <div className="card">
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search in English, kana, romaji or kanji…" autoFocus />
        <div className="form-row">
          <select value={kind} onChange={(e) => setKind(e.target.value as Kind)}><option value="all">Everything</option><option value="kanji">Kanji</option><option value="vocab">Vocabulary</option><option value="grammar">Grammar</option></select>
          <select value={level} onChange={(e) => setLevel(Number(e.target.value))}><option value={0}>All levels</option>{[5, 4, 3, 2, 1].map((l) => <option key={l} value={l}>{LEVEL_NAMES[l]}</option>)}</select>
          <label className="toggle"><input type="checkbox" checked={onlyLearned} onChange={(e) => setOnlyLearned(e.target.checked)} /> In my reviews</label>
          <span className="muted small">{hits.length === 300 ? '300+' : hits.length} results</span>
        </div>
      </div>
      <div className="dict">
        <div className="dict-list">
          {hits.map((h) => {
            const rec = cards[idsFor(h)[0]];
            return (
              <button key={`${h.kind}:${h.key}`} className={`dict-row ${sel?.key === h.key ? 'sel' : ''}`} onClick={() => setSel(h)}>
                <span className={`dict-label ${h.kind}`}>{h.label}</span>
                <span className="dict-sub">{h.sub}</span>
                <span className="tag">N{h.level}</span>
                {rec && <span className={`dot m-${masteryOf(rec)}`} title={masteryOf(rec)} />}
              </button>
            );
          })}
        </div>
        <div className="dict-detail">
          {sel ? (
            <>
              <div className="row spread">
                <span className="muted">{sel.kind} · {LEVEL_NAMES[sel.level]}</span>
                {cards[idsFor(sel)[0]] ? <span className="tag ok">✓ in reviews</span> : <button className="primary" onClick={() => addCards(idsFor(sel))}>+ Add to reviews</button>}
              </div>
              {sel.kind === 'kanji' && <KanjiCard k={content.kanji.get(sel.key)!} content={content} />}
              {sel.kind === 'vocab' && <VocabCard v={content.vocab.get(sel.key)!} />}
              {sel.kind === 'grammar' && <GrammarCard g={grammarById.get(sel.key)!} />}
            </>
          ) : <p className="muted">Select an entry to see details, stroke order, examples, and AI explanations.</p>}
        </div>
      </div>
    </div>
  );
}
