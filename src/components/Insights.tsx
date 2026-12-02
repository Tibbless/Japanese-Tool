// "Why is it like this?" panels for words and kanji: reading breakdown, word formation, pitch accent,
// conjugation, related items. Everything is derived from the bundled dictionary data.
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Content, Kanji, Vocab, Detail } from '../lib/data';
import { splitForms } from '../lib/data';
import { conjugate } from '../lib/conjugate';
import { Ruby, SpeakButton } from './Ruby';
import { toHiragana } from '../lib/japanese';

const POS: Record<string, string> = {
  n: 'noun', 'adj-i': 'い-adjective', 'adj-ix': 'い-adjective (いい/よい)', 'adj-na': 'な-adjective', 'adj-no': 'takes の', 'adj-pn': 'pre-noun adjectival',
  'adj-t': 'たる-adjective', 'adj-f': 'noun modifier', adv: 'adverb', 'adv-to': 'adverb (takes と)', exp: 'expression', int: 'interjection', prt: 'particle',
  conj: 'conjunction', ctr: 'counter', pn: 'pronoun', pref: 'prefix', suf: 'suffix', 'n-suf': 'noun suffix', 'n-pref': 'noun prefix', num: 'numeric',
  'aux-v': 'auxiliary verb', 'aux-adj': 'auxiliary adjective', aux: 'auxiliary', cop: 'copula', vs: 'する verb', 'vs-i': 'する verb', 'vs-s': 'する verb',
  vk: 'irregular (来る)', vt: 'transitive', vi: 'intransitive', v1: 'ichidan verb', 'v1-s': 'ichidan verb', vz: 'ずる verb', unc: 'other',
  'n-adv': 'adverbial noun', 'n-t': 'temporal noun', 'n-pr': 'proper noun',
};
const posLabel = (p: string) => POS[p] ?? (p.startsWith('v5') ? 'godan verb' : p);
const MARKS: Record<string, string> = {
  uk: 'usually written in kana', col: 'colloquial', hon: 'honorific (sonkeigo)', hum: 'humble (kenjōgo)', pol: 'polite (teineigo)', fam: 'familiar',
  arch: 'archaic', abbr: 'abbreviation', 'on-mim': 'onomatopoeia / mimetic', yoji: 'four-character idiom (yojijukugo)', id: 'idiom', sl: 'slang',
  male: 'male speech', fem: 'female speech', form: 'formal', obs: 'obsolete', rare: 'rare', joc: 'humorous', proverb: 'proverb', chn: "children's language",
  'm-sl': 'manga slang', ksb: 'Kansai dialect', poet: 'poetic', euph: 'euphemism', dated: 'dated', litf: 'literary', sens: 'sensitive',
};
const LANG: Record<string, string> = {
  eng: 'English', ger: 'German', fre: 'French', por: 'Portuguese', dut: 'Dutch', ita: 'Italian', rus: 'Russian', spa: 'Spanish', chi: 'Chinese',
  kor: 'Korean', lat: 'Latin', gre: 'Greek', san: 'Sanskrit', ain: 'Ainu', ara: 'Arabic', hin: 'Hindi', swe: 'Swedish', nor: 'Norwegian', heb: 'Hebrew',
};

// ---------------- pitch accent ----------------
const SMALL = /[ゃゅょぁぃぅぇぉゎャュョァィゥェォヮ]/;
export function morae(kana: string) {
  const out: string[] = [];
  for (const ch of kana) { if (SMALL.test(ch) && out.length) out[out.length - 1] += ch; else out.push(ch); }
  return out;
}
const PITCH_NAMES = ['heiban 平板 (flat)', 'atamadaka 頭高 (high first)', 'nakadaka 中高 (high in the middle)', 'odaka 尾高 (drops after the word)'];
export function PitchAccent({ reading, accent }: { reading: string; accent: string }) {
  const n = Number(accent.split(',')[0]);
  const m = morae(toHiragana(reading));
  if (!m.length || Number.isNaN(n)) return null;
  const high = (i: number) => (i === m.length ? (n === 0) : n === 0 ? i > 0 : n === 1 ? i === 0 : i > 0 && i < n);
  const type = n === 0 ? 0 : n === 1 ? 1 : n === m.length ? 3 : 2;
  const cells = [...m, 'が'];
  const W = 26, H = 30;
  const pts = cells.map((_, i) => [i * W + W / 2, high(i) ? 8 : 24]);
  return (
    <div className="pitch">
      <svg width={cells.length * W} height={H + 18} aria-label={`pitch accent ${accent}`}>
        <polyline points={pts.map((p) => p.join(',')).join(' ')} className="pitch-line" />
        {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={4} className={i === m.length ? 'pitch-dot particle' : 'pitch-dot'} />)}
        {cells.map((c, i) => <text key={i} x={i * W + W / 2} y={H + 14} textAnchor="middle" className={i === m.length ? 'pitch-mora particle' : 'pitch-mora'}>{c}</text>)}
      </svg>
      <div className="small muted">Pitch (Tokyo standard): {PITCH_NAMES[type]} [{accent}]{accent.includes(',') ? `; also said as [${accent.split(',').slice(1).join(', ')}]` : ''}. The last dot is a following particle (が), which shows where the pitch drops. Regional accents differ.</div>
    </div>
  );
}

// ---------------- word insights ----------------
export function WordInsights({ v, content }: { v: Vocab; content: Content }) {
  const d: Detail = content.dict.get(v.id) ?? {};
  const form = splitForms(v.w)[0];
  const reading = splitForms(v.r)[0];
  const conj = useMemo(() => conjugate(form, reading, v.c), [form, reading, v.c]);
  const [showConj, setShowConj] = useState(false);
  const marks = new Set((d.s ?? []).flatMap((s) => (s[2] ?? '').split(',').filter(Boolean)));
  const pos = [...new Set((d.s ?? []).slice(0, 2).flatMap((s) => s[0].split(',').filter(Boolean)))];

  const notes: React.ReactNode[] = [];
  const b = d.b;
  if (b) {
    const kanjiSegs = b.filter((s) => s[2] === 'o' || s[2] === 'k');
    if (b[0][2] === 'j') {
      const parts = [...form].filter((ch) => content.kanji.has(ch)).map((ch) => `${ch} "${content.kanji.get(ch)!.m[0].toLowerCase()}"`);
      notes.push(<>Special reading (<b>jukujikun 熟字訓</b>): {form} is read {reading} as a whole. The kanji were chosen for their meaning{parts.length ? ` (${parts.join(' + ')})` : ''}, not their sound: a native word was given a Chinese-character spelling that fit its sense. Learn the reading as a unit.</>);
    } else if (kanjiSegs.length >= 2) {
      const types = kanjiSegs.map((s) => s[2]).join('');
      if (/^o+$/.test(types)) notes.push(<>All on'yomi: a <b>kango 漢語</b> (Sino-Japanese compound). Each kanji keeps its Chinese-derived reading, the usual pattern for compound nouns and formal, abstract vocabulary.</>);
      else if (/^k+$/.test(types)) notes.push(<>All kun'yomi: a native Japanese word (<b>wago 和語</b>) written with kanji for meaning. Wago tend to feel softer and more everyday than kango.</>);
      else if (types === 'ok') notes.push(<>Mixed reading on'yomi + kun'yomi, called <b>jūbako-yomi 重箱読み</b> after the word 重箱 (じゅう + ばこ) that has the same pattern. Mixed readings are less common than on+on or kun+kun, so this word is worth noting.</>);
      else if (types === 'ko') notes.push(<>Mixed reading kun'yomi + on'yomi, called <b>yutō-yomi 湯桶読み</b> after 湯桶 (ゆ + とう). Mixed readings are less common than on+on or kun+kun, so this word is worth noting.</>);
    }
    for (const s of b) {
      if (s[3] === 'r') notes.push(<><b>Rendaku 連濁</b>: {s[0]} is normally {s[4]}, but becomes {s[1]} here. In compounds the second part's first consonant often becomes voiced (か→が, さ→ざ, た→だ, は→ば), which makes the word flow as one unit: 手 + 紙 = てがみ.</>);
      if (s[3] === 's') notes.push(<><b>Gemination 促音化</b>: {s[0]} is normally {s[4]}, but its last sound merges into a small っ before the next consonant ({s[4]} → {s[1]}). That's why 学校 is がっこう, not がくこう.</>);
      if (s[3] === 'h') notes.push(<><b>Handakuten shift</b>: {s[0]} {s[4]} becomes {s[1]}. After っ or ん, an h-sound turns into p (一本 いっぽん, 散歩 さんぽ).</>);
    }
    const hasOkurigana = b.length >= 2 && (b[0][2] === 'o' || b[0][2] === 'k') && b[b.length - 1][2] === 'n' && (v.c?.startsWith('v') || v.c?.startsWith('adj-i'));
    if (hasOkurigana) notes.push(<><b>Okurigana 送り仮名</b>: the kanji carries the meaning and the unchanging stem; the trailing kana ({b[b.length - 1][0]}) spell the part that conjugates. That way one kanji serves every form: {conj?.forms.slice(0, 3).map((f) => f.text).join(', ')}.</>);
  }
  if (d.o) {
    const [lang, word, wasei] = d.o;
    notes.push(wasei
      ? <>Made-in-Japan "English" (<b>wasei-eigo 和製英語</b>), built from {LANG[lang] ?? lang} {word ? `"${word}"` : 'words'}. English speakers wouldn't say it this way, so don't assume it translates back.</>
      : <>Loanword (<b>gairaigo 外来語</b>) from {LANG[lang] ?? lang}{word ? <> "{word}"</> : ''}. Katakana is used for foreign words; sounds Japanese lacks get approximated (extra vowels, l→r) and long words are often shortened.</>);
  } else if (/^[゠-ヿ]+$/.test(form)) {
    notes.push(<>Written in katakana, which marks loanwords, foreign names, onomatopoeia and emphasis. Try to recognize the source word: sounding it out is often enough.</>);
  }
  if (marks.has('uk') && /[一-鿿]/.test(form)) notes.push(<>Usually written in kana ({reading}): the kanji spelling exists but looks stiff or old-fashioned in everyday text.</>);
  if (v.c?.startsWith('v5') && /[いえきけしせちてにねひへみめりれぎげじぜびべぴぺ]る$/.test(reading)) notes.push(<>Ends in -iru/-eru but is <b>godan</b>, not ichidan. One of the classic traps (帰る, 入る, 走る, 知る, 切る, 要る).</>);

  // meaning composition
  const comp = [...form].filter((ch) => content.kanji.has(ch)).map((ch) => content.kanji.get(ch)!);
  // transitivity pair
  const transPair = useMemo(() => {
    const t = pos.includes('vt') ? 'vt' : pos.includes('vi') ? 'vi' : null;
    if (!t || !comp.length) return null;
    const lead = form.match(/^[一-鿿]+/)?.[0];
    if (!lead) return null;
    const want = t === 'vt' ? 'vi' : 'vt';
    for (const o of content.withKanji.get(lead[0]) ?? []) {
      if (o.id === v.id || !o.c?.startsWith('v') || !o.w.startsWith(lead)) continue;
      if (!/^[ぁ-ゖ]+$/.test(o.w.slice(lead.length))) continue;
      const od = content.dict.get(o.id);
      const opos = (od?.s ?? []).slice(0, 2).flatMap((s) => s[0].split(','));
      if (opos.includes(want) && !opos.includes(t)) return { o, t };
    }
    return null;
  }, [content, v.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const homophones = (content.byReading.get(reading) ?? []).filter((o) => o.id !== v.id && o.w !== v.w).slice(0, 5);

  const spellings = (d.af?.length || v.ar?.length) ? (
    <p className="alts small">
      {d.uk ? <>✍️ <b>Usually written in kana.</b> Kanji spelling{d.af && d.af.length > 1 ? 's' : ''}: <span className="jp">{d.af?.join('、')}</span> (seen in formal, older or literary writing). </>
        : d.af?.length ? <>✍️ <b>Also written:</b> <span className="jp">{d.af.join('、')}</span>. Alternative spellings; some carry a slightly different nuance, so check the meanings. </> : null}
      {v.ar?.length ? <>🗣️ <b>Other readings:</b> <span className="jp">{v.ar.join('、')}</span>{' '}(these can differ in formality, frequency or sense; this card teaches {reading}).</> : null}
      {v.o && !d.uk ? <> The JLPT list spells it {v.o}; {form} is the standard spelling.</> : null}
    </p>
  ) : null;

  return (
    <div className="insights">
      {spellings}
      {b && b[0][2] !== 'j' && b.some((s) => s[2] !== 'n') && (
        <div className="breakdown">
          {b.map((s, i) => (
            <div key={i} className={`seg seg-${s[2]}`}>
              <div className="seg-r">{s[1]}</div>
              <div className="seg-t">{s[0]}</div>
              <div className="seg-l">{s[2] === 'o' ? "on'yomi" : s[2] === 'k' ? "kun'yomi" : 'kana'}{s[3] ? ` · was ${s[4]}` : ''}</div>
              {content.kanji.get(s[0]) && <div className="seg-m">{content.kanji.get(s[0])!.m[0]}</div>}
            </div>
          ))}
        </div>
      )}
      {comp.length >= 2 && <p className="compose">{comp.map((k) => `${k.c} (${k.m[0].toLowerCase()})`).join(' + ')} → <b>{v.m.split(/[,;]/)[0]}</b></p>}
      {notes.length > 0 && <ul className="why">{notes.map((n, i) => <li key={i}>{n}</li>)}</ul>}
      {d.a && <PitchAccent reading={reading} accent={d.a} />}
      {d.s && d.s.length > 0 && (
        <div className="senses">
          {pos.length > 0 && <div className="small muted">{pos.map(posLabel).join(' · ')}{[...marks].filter((m) => MARKS[m] && m !== 'uk').map((m) => ` · ${MARKS[m]}`).join('')}</div>}
          <ol>
            {d.s.map((s, i) => (
              <li key={i}>{s[1]}{s[3] ? <span className="muted small"> ({s[3]})</span> : null}
                {s[5] ? <span className="small"> · opposite: {s[5].split('|').map((x) => x.split('・')[0]).join(', ')}</span> : null}
                {s[4] ? <span className="small muted"> · see also: {s[4].split('|').map((x) => x.split('・')[0]).join(', ')}</span> : null}
              </li>
            ))}
          </ol>
        </div>
      )}
      {transPair && (
        <p className="pair">↔ <b>{transPair.t === 'vt' ? 'Intransitive' : 'Transitive'} partner:</b> <Link to={`/dictionary?q=${encodeURIComponent(transPair.o.w)}`}>{transPair.o.w}【{transPair.o.r}】</Link> {transPair.o.m}.{' '}
          <span className="muted small">{transPair.t === 'vt' ? `${form} takes an object (を): someone does it to something.` : `${form} has no object: it happens by itself (が).`} Japanese pairs most such verbs; learn them together.</span>
        </p>
      )}
      {conj && (
        <div className="conj">
          <button className="link" onClick={() => setShowConj(!showConj)}>{showConj ? '▾' : '▸'} {conj.label}: conjugation table</button>
          {showConj && (
            <>
              <p className="small muted">{conj.note}</p>
              <table className="conj-table"><tbody>
                {conj.forms.map((f) => <tr key={f.key}><th>{f.label}</th><td className="jp">{f.text}</td><td className="muted jp">{f.kana !== f.text ? f.kana : ''}</td><td className="tag-cell"><span className="tag">N{f.level}</span></td></tr>)}
              </tbody></table>
            </>
          )}
        </div>
      )}
      {d.x && d.x.length > 0 && (
        <div className="examples">
          <div className="muted small">Example sentences</div>
          {d.x.map((x, i) => (
            <div key={i} className="ex-row">
              <SpeakButton text={x[0]} /> <span className="jp"><Ruby text={x[0]} /></span>
              <div className="muted">{x[1]}</div>
              <div className="credit">Tatoeba #{parseInt(x[2], 36)}{x[3] ? ` · ${x[3]}` : ''}{x[4] ? ` / ${x[4]}` : ''} · CC BY 2.0 FR</div>
            </div>
          ))}
        </div>
      )}
      {homophones.length > 0 && (
        <p className="small">🔀 <b>Same sound ({reading}):</b> {homophones.map((o) => `${o.w} (${o.m.split(/[,;]/)[0]})`).join(' · ')}. {d.a ? 'Pitch accent and context tell them apart.' : 'Context and kanji tell them apart, which is one reason kanji are so useful.'}</p>
      )}
      {comp.length > 0 && <RelatedByKanji content={content} v={v} kanji={comp} />}
    </div>
  );
}

function RelatedByKanji({ content, v, kanji }: { content: Content; v: Vocab; kanji: Kanji[] }) {
  return (
    <div className="related">
      <div className="muted small">Connections through its kanji</div>
      {kanji.map((k) => {
        const others = (content.withKanji.get(k.c) ?? []).filter((o) => o.id !== v.id).slice(0, 5);
        if (!others.length) return null;
        return (
          <div key={k.c} className="rel-row">
            <Link to={`/dictionary?q=${encodeURIComponent(k.c)}`} className="rel-k">{k.c}</Link>
            <span className="muted small">{k.m[0]}</span>
            <span className="jp">{others.map((o) => `${o.w}【${o.r}】${o.m.split(/[,;]/)[0]}`).join(' · ')}</span>
          </div>
        );
      })}
    </div>
  );
}

// ---------------- kanji insights ----------------
export function KanjiInsights({ k, content }: { k: Kanji; content: Content }) {
  const phon = k.ph ? (content.phonetic.get(k.ph) ?? []).filter((x) => x.c !== k.c) : [];
  const asPhon = (content.phonetic.get(k.c) ?? []).filter((x) => x.c !== k.c);
  const usedIn = (content.containing.get(k.c) ?? []).filter((x) => !asPhon.includes(x)).slice(0, 14);
  const cp = k.cp ?? [];
  const sem = cp.filter((c) => !c[2].includes('p'));
  const phonComp = cp.find((c) => c[2].includes('p'));

  // readings → the words that use them
  const byReading = useMemo(() => {
    const m = new Map<string, { type: string; words: Vocab[] }>();
    for (const v of content.withKanji.get(k.c) ?? []) {
      const seg = content.dict.get(v.id)?.b?.find((s) => s[0] === k.c || s[0].includes(k.c));
      if (!seg || seg[2] === 'n') continue;
      const key = seg[2] === 'j' ? 'special' : (seg[4] || seg[1]);
      const e = m.get(key) ?? { type: seg[2], words: [] };
      if (e.words.length < 4) e.words.push(v);
      m.set(key, e);
    }
    return [...m.entries()].sort((a, b) => b[1].words.length - a[1].words.length).slice(0, 6);
  }, [content, k.c]);

  let kind: React.ReactNode = null;
  if (phonComp) {
    kind = <>A <b>semantic–phonetic compound (形声文字)</b>: {sem.map((c) => `${c[0]} "${c[1].toLowerCase()}"`).join(' + ') || 'one part'} hints at the meaning, while {phonComp[0]} {phonComp[1] ? `"${phonComp[1].toLowerCase()}"` : ''} was chosen for its <b>sound</b>{k.on[0] ? <> (→ {k.on[0]})</> : null}. Most kanji are built this way, so once you know a sound part you can often guess the on'yomi of kanji you've never seen.</>;
  } else if (cp.length >= 2) {
    kind = <>Likely a <b>compound ideograph (会意文字)</b> (no sound part is marked): its parts combine their meanings: {cp.map((c) => `${c[0]} "${c[1].toLowerCase()}"`).join(' + ')} → {k.m[0].toLowerCase()}. Turn the parts into a little scene to remember it.</>;
  } else if (k.s <= 6) {
    kind = <>A <b>basic form</b>, likely a pictograph (象形文字) or simple indicator. It's a building block: learning it well pays off in every kanji that contains it.</>;
  }

  return (
    <div className="insights">
      {cp.length > 0 && (
        <div className="components">
          {cp.map((c, i) => (
            <span key={i} className={`comp ${c[2].includes('p') ? 'phon' : ''}`}>
              <span className="comp-el">{c[0]}</span>
              <span className="small">{c[1] || '?'}{c[2].includes('p') ? ' · sound' : c[2].includes('r') ? ' · radical' : ''}</span>
            </span>
          ))}
        </div>
      )}
      {kind && <p className="why-p">{kind}</p>}
      {phon.length > 0 && (
        <p className="small">🔊 <b>Sound family of {k.ph}:</b> {phon.slice(0, 10).map((x) => `${x.c} ${x.on[0] ?? ''}`).join(' · ')}. Kanji sharing a sound part often share (or rhyme with) the on'yomi.</p>
      )}
      {asPhon.length > 0 && <p className="small">🔊 <b>{k.c} lends its sound</b> to: {asPhon.slice(0, 12).map((x) => `${x.c} (${x.on[0] ?? '-'})`).join(' · ')}</p>}
      {usedIn.length > 0 && <p className="small">🧩 <b>Part of:</b> <span className="jp">{usedIn.map((x) => x.c).join(' ')}</span></p>}
      {k.la && <p className="small">⚠️ <b>Don't confuse with:</b> {[...k.la].map((c) => `${c} (${content.kanji.get(c)?.m[0] ?? ''})`).join(' · ')}</p>}
      <p className="small muted">On'yomi (音読み) are readings borrowed from Chinese, used mostly in compounds. Kun'yomi (訓読み) are native Japanese words assigned to the kanji, used mostly on their own or with okurigana. Many kanji have several on'yomi because they were borrowed in different eras (go-on, kan-on, tō-on).</p>
      {byReading.length > 0 && (
        <div className="reading-groups">
          <div className="muted small">Readings in real words</div>
          {byReading.map(([r, e]) => (
            <div key={r} className="rel-row">
              <span className={`rg rg-${e.type}`}>{r === 'special' ? 'special' : r}</span>
              <span className="muted small">{e.type === 'o' ? "on'yomi" : e.type === 'k' ? "kun'yomi" : 'whole-word'}</span>
              <span className="jp">{e.words.map((v) => `${v.w}【${v.r}】`).join(' · ')}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
