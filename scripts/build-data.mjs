// Builds the static study data in public/data from open datasets (downloaded into .data-cache/ on first run).
//   Kanji levels & meanings: davidluzgouveia/kanji-data (MIT; derived from KANJIDIC, CC BY-SA)
//   JLPT vocabulary:         jamsinclair/open-anki-jlpt-decks (MIT; Jonathan Waller's JLPT lists, CC BY)
//   Dictionary & sentences:  @johnmorrisdotca/jisho data files: JMdict & KANJIDIC2 (EDRDG, CC BY-SA 4.0),
//                            Tatoeba sentences (CC BY 2.0 FR, credited per sentence)
//   Pitch accent:            mifunetoshiro/kanjium (CC BY-SA 4.0)
//   Stroke order & parts:    KanjiVG (Ulrich Apel, CC BY-SA 3.0)
// The jisho package is used only as data: its files are read as text and parsed, never imported or executed.
// Usage: node scripts/build-data.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const cache = path.join(root, '.data-cache');
const out = path.join(root, 'public', 'data');
fs.mkdirSync(cache, { recursive: true });
fs.mkdirSync(out, { recursive: true });
const LEVELS = [5, 4, 3, 2, 1];
const log = (...a) => console.log(...a);

const SOURCES = {
  'kanji.json': 'https://raw.githubusercontent.com/davidluzgouveia/kanji-data/master/kanji.json',
  'accents.txt': 'https://raw.githubusercontent.com/mifunetoshiro/kanjium/master/data/source_files/raw/accents.txt',
  ...Object.fromEntries(LEVELS.map((n) => [`n${n}.csv`, `https://raw.githubusercontent.com/jamsinclair/open-anki-jlpt-decks/main/src/n${n}.csv`])),
};

async function get(name) {
  const file = path.join(cache, name);
  if (!fs.existsSync(file)) {
    log('downloading', SOURCES[name]);
    const res = await fetch(SOURCES[name]);
    if (!res.ok) throw new Error(`${res.status} for ${SOURCES[name]}`);
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return fs.readFileSync(file, 'utf8');
}

/** Downloads and unpacks the jisho package's data (a tarball of text files). */
async function jishoData() {
  const dir = path.join(cache, 'jisho');
  const data = path.join(dir, 'package', 'dist', 'data');
  if (fs.existsSync(data)) return data;
  fs.mkdirSync(dir, { recursive: true });
  const meta = await (await fetch('https://registry.npmjs.org/@johnmorrisdotca/jisho/latest')).json();
  log('downloading', meta.dist.tarball);
  const res = await fetch(meta.dist.tarball);
  if (!res.ok) throw new Error(`${res.status} for ${meta.dist.tarball}`);
  const tgz = path.join(dir, 'jisho.tgz');
  fs.writeFileSync(tgz, Buffer.from(await res.arrayBuffer()));
  execFileSync('tar', ['xzf', tgz, '-C', dir]);
  return data;
}

/** Reads the `rows: [ "…", … ]` array of a data file as JSON strings, line by line. */
function readRows(file) {
  const rows = [];
  let inside = false;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!inside) { if (/^\s*rows: \[\s*$/.test(line)) inside = true; continue; }
    const t = line.trim();
    if (t.startsWith(']')) break;
    if (t.startsWith('"')) rows.push(JSON.parse(t.replace(/,$/, '')));
  }
  return rows;
}

function parseCsv(text) {
  const rows = [];
  let row = [], field = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (c === '"') q = false;
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ',') { row.push(field); field = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(field); field = '';
      if (row.some((f) => f !== '')) rows.push(row);
      row = [];
    } else field += c;
  }
  if (field || row.length) { row.push(field); rows.push(row); }
  return rows;
}

const isKanjiChar = (ch) => /[一-鿿㐀-䶿]/.test(ch);
const toHira = (s) => s.replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
const clean = (s) => s.replace(/^[\^!]/, '');
const splitForms = (s) => s.split(/;\s*/).map((x) => x.replace(/\s*\(.*?\)\s*/g, '').replace(/[～〜]/g, '').trim()).filter(Boolean);
const hash = (str) => { let h = 2166136261; for (const ch of str) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

// ---------------- Kanji ----------------
const rawKanji = JSON.parse(await get('kanji.json'));
const kanji = [];
for (const [ch, k] of Object.entries(rawKanji)) {
  if (!k.jlpt_new) continue;
  const wk = (k.wk_meanings ?? []).filter((m) => !m.startsWith('^')).map(clean);
  kanji.push({
    c: ch, l: k.jlpt_new,
    m: (wk.length ? [...new Set([...wk, ...k.meanings])] : k.meanings).slice(0, 5),
    on: k.readings_on ?? [], kun: k.readings_kun ?? [], s: k.strokes, f: k.freq ?? 9999,
    p: (k.wk_radicals ?? []).slice(0, 5),
  });
}
kanji.sort((a, b) => b.l - a.l || a.f - b.f || a.s - b.s);
const kanjiLevel = new Map(kanji.map((k) => [k.c, k.l]));

const jdata = await jishoData();
// KANJIDIC2 table (2,999 kanji) for readings of kanji outside the JLPT lists, when aligning word readings.
const kdText = fs.readFileSync(path.join(jdata, 'kanji.data.js'), 'utf8');
const kdRows = JSON.parse(kdText.slice(kdText.indexOf('rows: ') + 6, kdText.lastIndexOf(']') + 1));
const kd = new Map(kdRows.map((r) => [r[0], { on: r[5], kun: r[6], m: r[7] }]));
const meaningOfChar = (ch) => rawKanji[ch]?.meanings?.[0] ?? kd.get(ch)?.m?.[0];

// ---------------- Dictionary rows (reading → forms, frequency, entry id) ----------------
const wordsDir = path.join(jdata, 'words');
const byReading = new Map();
for (const f of fs.readdirSync(wordsDir).filter((f) => /^r\d+\.data\.js$/.test(f))) {
  for (const row of readRows(path.join(wordsDir, f))) {
    const [reading, forms, flags] = row.split('\t');
    const id = flags.includes('#') ? String(parseInt(flags.slice(flags.indexOf('#') + 1), 36)) : null;
    const band = /(\d\d)(#|$)/.exec(flags.split('#')[0])?.[1];
    const pri = flags.includes('~') ? flags.split('~')[1].split('#')[0] : '';
    const rank = band ? (Number(band) - 1) * 500 + 250 : /[nisg]/.test(pri.replace(/\d+/, '')) ? 12000 : /[mjth]/.test(pri) ? 24000 : 100000;
    const rec = { forms: forms ? forms.split('|') : [], id, rank, common: flags.split('~')[0].includes('C') };
    if (!byReading.has(reading)) byReading.set(reading, []);
    byReading.get(reading).push(rec);
  }
}
log('dictionary readings:', byReading.size);

// ---------------- JLPT vocabulary, matched to dictionary entries ----------------
const seen = new Set();
const vocab = [];
// list items that duplicate another item (old id → kept id); the app moves review cards along
const moved = { 'こうよう もみじ|こうよう もみじ': '紅葉|もみじ', 'しかく しかくい|しかく しかくい': '四角い|しかくい' };
const NOTE_NAMES = { かん: 'interjection' };
/**
 * The lists annotate entries inside the word itself: はい (かん), かび (～がはえる), パート (タイム), けっこん (する),
 * 回る、回す. Keep the word clean (ids stay the same) and move annotations to a usage note.
 */
function cleanItem(e, r) {
  const notes = [];
  const fix = (x) => {
    let out = x.replace(/&nbsp;/g, ' ').trim();
    out = out.replace(/^([ァ-ヺー]+) \(([ァ-ヺー]+)\)$/, '$1; $1$2'); // パート (タイム) → パート; パートタイム
    out = out.replace(/^([ぁ-ゖァ-ヺー]+) ([ぁ-ゖァ-ヺー]+)$/, '$1; $2'); // two spellings separated by a space
    out = out.replace(/([～〜])\(([ぁ-ゖ]{1,2})\)\s*/g, '$1$2'); // ～(て) しまう → ～てしまう: the particle belongs to the expression
    out = out.replace(/\s*\(([^)]*)\)\s*/g, (_, a) => { if (a !== 'する') notes.push(NOTE_NAMES[a] ?? `(${a})`); return ''; });
    out = out.replace(/\s*[、,]\s*/g, '; ').replace(/(?<!;) +/g, '').trim();
    return out;
  };
  let w = fix(e), rd = fix(r);
  if (/[一-龯]/.test(rd) && !/[一-龯]/.test(w)) [w, rd] = [rd, w]; // いただく / 頂く given the wrong way round
  return { w, r: rd, note: [...new Set(notes)].join(' ') || undefined };
}
for (const n of LEVELS) {
  const rows = parseCsv(await get(`n${n}.csv`)).slice(1);
  for (const [expression, reading, meaning] of rows) {
    if (!expression || !meaning) continue;
    const e = expression.trim(), r = (reading || expression).trim();
    const id = `${e}|${r}`;
    if (seen.has(id) || moved[id]) continue;
    seen.add(id);
    const c = cleanItem(e, r);
    const m = meaning.replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').replace(/[,;]\s*$/, '').trim();
    vocab.push({ id, w: c.w, r: c.r, m, l: n, ...(c.note ? { u: c.note } : {}) });
  }
}

function matchCandidates(v) {
  const listForms = splitForms(v.w);
  // 生意気な, コピーする: the dictionary lists the word without な/する
  const forms = [...listForms, ...listForms.map((f) => f.replace(/(する|な)$/, '')).filter((f) => f && !listForms.includes(f))];
  const readings = splitForms(v.r).flatMap((r) => [r, ...(r.endsWith('する') ? [r.slice(0, -2)] : []), ...(r.endsWith('な') && listForms.some((f) => f.endsWith('な')) ? [r.slice(0, -1)] : [])]);
  const exact = (fs) => {
    const out = [];
    for (const rd of readings) for (const row of byReading.get(rd) ?? []) {
      if (row.id && fs.some((f) => row.forms.includes(f) || (f === rd && (row.forms.length === 0 || !isKanjiChar(f[0]))))) out.push(row);
    }
    return out;
  };
  // the list's own spelling first (愛する must match 愛する, not the noun 愛); without な/する only if that finds nothing
  const strict = exact(listForms);
  if (strict.length) return strict;
  const bare = exact(forms);
  if (bare.length) return bare;
  // older or nonstandard okurigana (楽む → 楽しむ, 知合い → 知り合い): same reading, same kanji in the same order
  const kanjiOf = (f) => [...f].filter(isKanjiChar).join('');
  const loose = [];
  for (const rd of readings) for (const row of byReading.get(rd) ?? []) {
    if (row.id && forms.some((f) => kanjiOf(f) && row.forms.some((x) => kanjiOf(x) === kanjiOf(f)))) loose.push({ ...row, weak: 1 });
  }
  if (loose.length) return loose;
  // the list's spelling is wrong altogether (唯 for たった): any entry with the reading, if the meaning agrees (checked later)
  return readings.flatMap((rd) => (byReading.get(rd) ?? []).filter((row) => row.id).map((row) => ({ ...row, weak: 2 })));
}
// A kana-written word (なる, いつ, その) matches every entry with that reading (成る, 生る, 五つ, 園…), so the
// candidates are compared by meaning with the list's English, and entries usually written in kana are preferred.
const candidates = new Map(vocab.map((v) => [v, matchCandidates(v)]));
const need = new Set([...candidates.values()].flatMap((rows) => rows.map((r) => r.id)));
const glossOf = new Map(); // entry id → { text, uk, kanjiForms }
for (const f of fs.readdirSync(wordsDir).filter((f) => /^e\d+\.data\.js$/.test(f))) {
  for (const row of readRows(path.join(wordsDir, f))) {
    const [k36, formsField, , ...senses] = row.split('\t');
    const key = String(parseInt(k36, 36));
    if (!need.has(key)) continue;
    const text = senses.map((x) => x.split('¦').slice(2).filter((g) => !/^[\ue001-\ue007]/.test(g)).join(' ')).join(' ');
    const first = (senses[0] ?? '').split('¦').slice(2).filter((g) => !/^[\ue001-\ue007]/.test(g)).join(' ');
    glossOf.set(key, { text, first, uk: senses.some((x) => x.split('¦')[1]?.split(',').includes('uk')), kanjiForms: !!formsField });
  }
}
const STOP = new Set(['the', 'and', 'for', 'one', 'something', 'someone', 'with', 'from', 'into', 'expression', 'honorific', 'humble', 'to', 'of', 'in', 'on', 'be', 'is', 'it', 'or', 'an', 'as', 'at', 'by', 'e.g', 'eg', 'lit']);
const stem = (w) => (w.length > 4 ? w.replace(/(ing|ed|es|s)$/, '') : w);
// parenthesised words count too ("it takes (time, money)"), at half weight
const meaningWords = (s) => {
  const main = s.toLowerCase().replace(/\(.*?\)/g, ' ').split(/[^a-z]+/).filter((w) => w.length > 1 && !STOP.has(w)).map(stem);
  const paren = (s.toLowerCase().match(/\(.*?\)/g) ?? []).join(' ').split(/[^a-z]+/).filter((w) => w.length > 2 && !STOP.has(w)).map(stem);
  // the first-listed meaning is the main one ("coat; court (e.g., tennis)" is mainly a coat)
  const first = new Set(s.toLowerCase().split(/[;,]/)[0].replace(/\(.*?\)/g, ' ').split(/[^a-z]+/).map(stem));
  return [...new Set(main)].map((w) => [w, first.has(w) ? 2 : 1]).concat([...new Set(paren)].filter((w) => !main.includes(w)).map((w) => [w, 0.5]));
};
function overlap(m, gloss) {
  const a = meaningWords(m);
  if (!a.length) return 0;
  const b = [...new Set(gloss.toLowerCase().split(/[^a-z]+/).filter(Boolean).map(stem))];
  const bs = new Set(b);
  let hit = 0, total = 0;
  for (const [w, wt] of a) { total += wt; if (bs.has(w) || (w.length >= 5 && b.some((y) => y.startsWith(w.slice(0, 5))))) hit += wt; }
  return hit / total;
}
function matchEntry(v) {
  const rows = candidates.get(v);
  if (!rows.length) return null;
  const kanaWord = !splitForms(v.w).some((f) => [...f].some(isKanjiChar));
  let best = null, bestScore = Infinity;
  for (const row of rows) {
    const g = glossOf.get(row.id);
    // a match on the reading alone needs the meaning to agree
    if (row.weak === 2 && !(g && overlap(v.m, g.text) >= 0.5)) continue;
    let score = row.rank;
    if (g) {
      score -= overlap(v.m, g.text) * 200000;
      score -= overlap(v.m, g.first) * 60000; // prefer the entry whose main sense is the list's meaning (うち: 家 "home", not 内 "inside")
      if (kanaWord && (g.uk || !g.kanjiForms)) score -= 50000;
    }
    if (process.env.DEBUG_MATCH && v.w.includes(process.env.DEBUG_MATCH)) log('match', v.w, v.m.slice(0, 30), row.id, row.forms.join('|'), row.rank, g ? overlap(v.m, g.text).toFixed(2) : 'no gloss', g?.uk, Math.round(score));
    if (score < bestScore) { bestScore = score; best = row; }
  }
  return best;
}
let matched = 0;
const entryOf = new Map(); // entry id → [vocab]
for (const v of vocab) {
  const m = matchEntry(v);
  v.f = m?.rank ?? 100000;
  if (m?.weak === 2) v.wrongSpelling = true; // matched by reading and meaning only: the list's kanji is not a spelling of this word
  if (m) { matched++; if (!entryOf.has(m.id)) entryOf.set(m.id, []); entryOf.get(m.id).push(v); v.e = m.id; }
}
log(`vocab matched to JMdict: ${matched}/${vocab.length}`);
// for build-jmdict.mjs: which dictionary entries are JLPT words (entry id → easiest level)
fs.writeFileSync(path.join(cache, 'entry-vocab.json'), JSON.stringify(Object.fromEntries([...entryOf].map(([id, vs]) => [id, vs.map((v) => v.id)]))));
fs.writeFileSync(path.join(cache, 'jlpt-entries.json'), JSON.stringify(Object.fromEntries([...entryOf].map(([id, vs]) => [id, Math.max(...vs.map((v) => v.l))]))));

// ---------------- Whole entries: parts of speech, senses, notes, cross-references ----------------
const mark = (n) => String.fromCharCode(0xe000 + n);
const [ONLY_FORMS, ONLY_READINGS, SEE_ALSO, ANTONYMS, NOTES, SOURCES_M, NUMBER] = [1, 2, 3, 4, 5, 6, 7].map(mark);
function readSense(field) {
  const [pos = '', marks = '', ...rest] = field.split('¦');
  const opt = new Map();
  const glosses = [];
  for (const part of rest) {
    const c = part.charAt(0);
    if (c >= ONLY_FORMS && c <= NUMBER) opt.set(c, part.slice(1));
    else if (c >= mark(0x10) && c <= mark(0x13)) glosses.push(part.slice(1));
    else glosses.push(part);
  }
  const list = (m) => (opt.get(m) ? opt.get(m).split('|') : []);
  return {
    pos: pos ? pos.split(',') : [], marks: marks ? marks.split(',') : [], glosses,
    see: list(SEE_ALSO), ant: list(ANTONYMS), notes: opt.get(NOTES) ? opt.get(NOTES).split(' ') : [],
    src: opt.get(SOURCES_M) ? opt.get(SOURCES_M).split('|').map((t) => { const at = t.indexOf('~'); return [t.slice(0, at).replace(/[pw]+$/, ''), t.slice(at + 1), /w/.test(t.slice(0, at))]; }) : [],
  };
}
const entries = new Map();
const entryForms = new Map();
for (const f of fs.readdirSync(wordsDir).filter((f) => /^e\d+\.data\.js$/.test(f))) {
  for (const row of readRows(path.join(wordsDir, f))) {
    const [k36, formsField, readingsField, ...senses] = row.split('\t');
    const key = String(parseInt(k36, 36));
    if (!entryOf.has(key)) continue;
    entries.set(key, senses.map(readSense));
    // written forms and readings with their marks (rK rare kanji form, ok outdated kana, sk search-only…)
    entryForms.set(key, {
      forms: formsField ? formsField.split('|').map((f) => { const [text, marks = ''] = f.split('~'); return { text, marks: marks ? marks.split(',') : [] }; }) : [],
      readings: readingsField ? readingsField.split('|').map((r) => { const [text, marks = '', only = ''] = r.split('~'); return { text, marks: marks ? marks.split(',') : [], only: only ? only.split(',') : [] }; }) : [],
    });
  }
}
log('entries loaded:', entries.size);

/** Conjugation class from JMdict part-of-speech codes. */
function conjClass(senses, v) {
  const tags = senses.flatMap((s) => s.pos);
  const verb = tags.find((t) => /^(v1|v1-s|v5.*|vk|vs-i|vs-s|vz)$/.test(t));
  if (verb) return verb;
  if (tags.includes('adj-ix')) return 'adj-ix';
  if (tags.includes('adj-i')) return 'adj-i';
  if (splitForms(v.r)[0].endsWith('する') && tags.includes('vs')) return 'vs-c'; // noun + する compound as listed
  if (tags.includes('adj-na')) return 'adj-na';
  if (tags.includes('vs')) return 'vs';
  return '';
}

// ---------------- Example sentences (Tatoeba, linked to senses by JMdict_e_examp) ----------------
// The sentence furigana is machine-made. These standalone readings are systematically wrong in it
// (e.g. 彼 "he" labelled あれ, あの人 labelled じん), so they are corrected by context.
let furiganaFixes = 0;
function fixFurigana(jp) {
  const out = jp.replace(/(.?)\{([^|{}]+)\|([^{}]+)\}/g, (all, prev, base, ruby) => {
    const standalone = prev !== '}' && !/[\u4e00-\u9fff]/.test(prev);
    const digit = /[0-9０-９]/.test(prev);
    let r = ruby;
    if (base === '彼' && ruby === 'あれ') r = 'かれ';
    else if (base === '中' && ruby === 'うち') r = 'なか';
    else if (base === '前' && ruby === 'さき') r = 'まえ';
    else if (base === '悪' && ruby === 'にく') r = 'わる';
    else if (base === '本' && ruby === 'もと' && standalone) r = 'ほん';
    else if (base === '頭' && ruby === 'とう' && standalone && !digit) r = 'あたま';
    else if (base === '人' && ruby === 'じん' && standalone) r = digit ? 'にん' : 'ひと';
    if (r === ruby) return all;
    furiganaFixes++;
    return `${prev}{${base}|${r}}`;
  });
  return out;
}
const examples = new Map();
const exDir = path.join(jdata, 'examples');
for (const f of fs.readdirSync(exDir).filter((f) => /^s\d+\.data\.js$/.test(f))) {
  for (const row of readRows(path.join(exDir, f))) {
    const [k36, ...exs] = row.split('\t');
    const key = String(parseInt(k36, 36));
    if (!entryOf.has(key)) continue;
    examples.set(key, exs.map((x) => {
      const [sense, jp, en, level, tid, ja, ea, form] = x.split('¦');
      return { sense: Number(sense), jp: fixFurigana(jp.replace(/｜([^《]+)《([^》]+)》/g, '{$1|$2}')), en, level: Number(level) || 1, tid, ja, ea, form };
    }));
  }
}
log('words with example sentences:', examples.size, '· furigana corrections:', furiganaFixes);

// ---------------- Pitch accent ----------------
const accents = new Map();
for (const line of (await get('accents.txt')).split('\n')) {
  const [w, r, a] = line.split('\t');
  if (w && a) accents.set(`${w}\t${r || w}`, a.trim());
}

// ---------------- Reading alignment: which kanji carries which part of the reading, and why ----------------
const RENDAKU = { か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご', さ: 'ざ', し: 'じ', す: 'ず', せ: 'ぜ', そ: 'ぞ', た: 'だ', ち: 'ぢ', つ: 'づ', て: 'で', と: 'ど', は: 'ば', ひ: 'び', ふ: 'ぶ', へ: 'べ', ほ: 'ぼ' };
const HANDAKU = { は: 'ぱ', ひ: 'ぴ', ふ: 'ぷ', へ: 'ぺ', ほ: 'ぽ' };
function readingsOf(ch) {
  const src = rawKanji[ch] ? { on: rawKanji[ch].readings_on ?? [], kun: rawKanji[ch].readings_kun ?? [] } : kd.get(ch);
  if (!src) return [];
  const out = [];
  for (const r of src.on ?? []) out.push([toHira(r).replace(/-/g, ''), 'o']);
  for (const r of src.kun ?? []) {
    const base = r.replace(/-/g, '');
    out.push([base.split('.')[0], 'k']);
    if (base.includes('.')) out.push([base.replace('.', ''), 'k']);
  }
  return out.filter(([r]) => r);
}
function variants(r, type, first) {
  const v = [[r, type, '', r]];
  if (!first && RENDAKU[r[0]]) v.push([RENDAKU[r[0]] + r.slice(1), type, 'r', r]);
  if (!first && r[0] === 'ち') v.push(['じ' + r.slice(1), type, 'r', r]);
  if (!first && r[0] === 'つ') v.push(['ず' + r.slice(1), type, 'r', r]);
  if (!first && HANDAKU[r[0]]) v.push([HANDAKU[r[0]] + r.slice(1), type, 'h', r]);
  if (r.length >= 2 && 'つちくき'.includes(r[r.length - 1])) v.push([r.slice(0, -1) + 'っ', type, 's', r]);
  return v;
}
function align(form, reading) {
  const chars = [...form];
  const rd = toHira(reading);
  const memo = new Map();
  const go = (i, j, prev) => {
    if (i === chars.length) return j === rd.length ? [] : null;
    const key = `${i},${j}`;
    if (memo.has(key)) return memo.get(key);
    const ch = chars[i];
    let res = null;
    if (ch === '々' && prev) {
      for (const [r, t, c, b] of variants(prev[1], prev[2], false)) {
        if (rd.startsWith(r, j)) { const rest = go(i + 1, j + r.length, [ch, r, t]); if (rest) { res = [[ch, r, t, c, b], ...rest]; break; } }
      }
    } else if (isKanjiChar(ch)) {
      // same reading listed as both on and kun (差: さ/さす): before kana endings it's the native (kun) word
      const prefer = /[\u3041-\u3096]/.test(chars[i + 1] ?? '') ? 'k' : 'o';
      const cands = readingsOf(ch).flatMap(([r, t]) => variants(r, t, i === 0))
        .sort((a, b) => Number(!!a[2]) - Number(!!b[2]) || b[0].length - a[0].length || Number(a[1] !== prefer) - Number(b[1] !== prefer));
      for (const [r, t, c, b] of cands) {
        if (!rd.startsWith(r, j)) continue;
        const rest = go(i + 1, j + r.length, [ch, r, t]);
        if (rest) { res = [[ch, r, t, c, b], ...rest]; break; }
      }
    } else {
      const k = toHira(ch);
      if (rd[j] === k || (ch === 'ー' && j < rd.length)) { const rest = go(i + 1, j + 1, prev); if (rest) res = [[ch, rd[j], 'n', '', ''], ...rest]; }
    }
    memo.set(key, res);
    return res;
  };
  return go(0, 0, null);
}
function breakdown(v) {
  const form = splitForms(v.w)[0];
  if (![...form].some(isKanjiChar)) return null;
  let reading = splitForms(v.r)[0];
  // the JLPT list writes some する-nouns with する in the reading only (招待 / しょうたいする)
  if (reading.endsWith('する') && !form.endsWith('する')) reading = reading.slice(0, -2);
  const segs = align(form, reading);
  if (!segs) return [[form, reading, 'j', '', '']]; // jukujikun / irregular: the reading belongs to the whole word
  // merge consecutive kana segments for display
  const merged = [];
  for (const s of segs) {
    const last = merged[merged.length - 1];
    if (s[2] === 'n' && last?.[2] === 'n') { last[0] += s[0]; last[1] += s[1]; } else merged.push([...s]);
  }
  // a kana part reads as itself (ローマ字: ローマ, not ろーま)
  return merged.map(([t, r, ty, c, b]) => (ty === 'n' ? [t, t, ty] : c ? [t, r, ty, c, b] : [t, r, ty]));
}

// ---------------- Furigana sanity check ----------------
// Tatoeba furigana is machine-generated. Keep a sentence only if every {kanji|reading} segment either aligns
// with known readings of its kanji (allowing rendaku, gemination…) or is itself a dictionary word.
let rejected = 0;
function furiganaOk(x) {
  for (const m of x.jp.matchAll(/\{([^|{}]+)\|([^{}]+)\}/g)) {
    const [, base, ruby] = m;
    if (align(base, ruby)) continue;
    if ((byReading.get(ruby) ?? []).some((r) => r.forms.includes(base))) continue;
    rejected++;
    return false;
  }
  return true;
}

// ---------------- Per-word dictionary detail ----------------
const dict = Object.fromEntries(LEVELS.map((n) => [n, {}]));
let withEx = 0, jukuji = 0;
for (const v of vocab) {
  const senses = v.e ? entries.get(v.e) ?? [] : [];
  const d = {};
  if (senses.length) {
    v.c = conjClass(senses, v) || undefined;
    d.s = senses.slice(0, 5).map((s) => {
      const o = [s.pos.join(','), s.glosses.slice(0, 5).join('; ')];
      const extra = [s.marks.join(','), s.notes.join(' '), s.see.join('|'), s.ant.join('|')];
      while (extra.length && !extra[extra.length - 1]) extra.pop();
      return [...o, ...extra];
    });
    const src = senses.flatMap((s) => s.src)[0];
    if (src) d.o = src; // loanword origin [lang, word, wasei]
  }
  // ---- spelling: show the form people actually use; keep the others as alternatives ----
  const ef = v.e ? entryForms.get(v.e) : null;
  if (ef && senses.length) {
    const csvForms = splitForms(v.w);
    const csvReadings = splitForms(v.r);
    const usuallyKana = (senses[0].marks ?? []).includes('uk') && csvForms.some((f) => [...f].some(isKanjiChar)) && !/[～〜]/.test(v.w);
    const kanjiForms = ef.forms.filter((f) => !f.marks.includes('sK') && !/[0-9０-９]/.test(f.text));
    const listed = kanjiForms.find((f) => f.text === csvForms[0]);
    const rareListed = listed && listed.marks.some((m) => ['rK', 'oK', 'iK', 'io'].includes(m)); // io: irregular okurigana (落る for 落ちる)
    let display = csvForms[0];
    if (usuallyKana) display = csvReadings[0];
    // the entry has no kanji spelling at all: the list's kanji was a mistake (唯 for たった)
    else if (!kanjiForms.length && csvForms.some((f) => [...f].some(isKanjiChar)) && !/[～〜]/.test(v.w)) display = csvReadings[0];
    else if (!/[～〜]/.test(v.w) && (rareListed || (!listed && kanjiForms.length && [...csvForms[0]].some(isKanjiChar)))) {
      // the list's spelling is rare/outdated or not a dictionary spelling at all: use the standard one
      const first = kanjiForms.find((f) => !f.marks.some((m) => ['rK', 'oK', 'iK', 'io'].includes(m)));
      if (first) display = first.text;
    }
    // the list uses an older okurigana (終る, 曲る) where the dictionary's main spelling has the standard one (終わる, 曲がる):
    // same kanji, more okurigana, nothing rare about it
    if (display === csvForms[0] && listed && kanjiForms[0] && kanjiForms[0].text !== csvForms[0] && !/[～〜]/.test(v.w)) {
      const kanjiOf = (f) => [...f].filter(isKanjiChar).join('');
      const main = kanjiForms[0];
      if (kanjiOf(main.text) === kanjiOf(csvForms[0]) && main.text.length > csvForms[0].length && !main.marks.length) display = main.text;
    }
    const alts = [...new Set([...(v.wrongSpelling ? [] : csvForms), ...kanjiForms.map((f) => f.text)])].filter((f) => f !== display && f !== csvReadings[0]);
    const tag = (t) => { const f = kanjiForms.find((x) => x.text === t); return f?.marks.includes('rK') ? `${t} (rare)` : f?.marks.includes('oK') ? `${t} (old)` : t; };
    if (display !== csvForms[0]) {
      if (!v.wrongSpelling) v.o = v.w;
      // 生意気な → 生意気: the な (and the reading's な) belong to grammar, not to the word
      if (csvForms[0].endsWith('な') && display === csvForms[0].slice(0, -1)) { v.r = splitForms(v.r).map((r) => r.replace(/な$/, '')).join('; '); v.u = v.u ?? 'な-adjective'; delete v.o; }
      v.w = display;
    }
    if (alts.length) d.af = alts.slice(0, 5).map(tag);
    if (usuallyKana) d.uk = 1;
    const altR = ef.readings.filter((r) => !csvReadings.includes(r.text) && toHira(r.text) !== toHira(csvReadings[0]) && !r.marks.some((m) => ['ok', 'sk', 'ik'].includes(m)) && (!r.only.length || r.only.some((o) => csvForms.includes(o) || o === display)));
    // おおまかな → おおまか: a な-adjective is listed without its な (it is grammar, not part of the word)
    if (v.c === 'adj-na' && splitForms(v.w)[0].endsWith('な') && ef.readings.some((r) => r.text === splitForms(v.r)[0].replace(/な$/, ''))) {
      v.w = splitForms(v.w).map((f) => f.replace(/な$/, '')).join('; ');
      v.r = splitForms(v.r).map((r) => r.replace(/な$/, '')).join('; ');
      v.u = v.u ?? 'な-adjective';
    }
    const own = new Set(splitForms(v.r).map(toHira));
    const altR2 = altR.filter((r) => !own.has(toHira(r.text)));
    if (altR2.length) { d.ar = altR2.slice(0, 4).map((r) => r.text); v.ar = d.ar; }
  }
  const ex = (v.e ? examples.get(v.e) ?? [] : []).filter(furiganaOk);
  if (ex.length) {
    withEx++;
    const pick = [...ex].sort((a, b) => Number(b.level < v.l) - Number(a.level < v.l) || a.sense - b.sense || a.jp.length - b.jp.length).slice(0, 3);
    d.x = pick.map((x) => [x.jp, x.en, x.tid, x.ja || '', x.ea || '', x.form || '']);
  }
  const acc = accents.get(`${splitForms(v.w)[0]}\t${toHira(splitForms(v.r)[0])}`) ?? accents.get(`${splitForms(v.r)[0]}\t${toHira(splitForms(v.r)[0])}`);
  // Kanjium sometimes labels accents by part of speech ("(名)0,3,(形動;副)1"); keep the positions, in order
  if (acc) { const nums = [...new Set(acc.match(/\d+/g) ?? [])]; if (nums.length) d.a = nums.join(','); }
  const b = breakdown(v);
  if (b) { d.b = b; if (b[0][2] === 'j') jukuji++; }
  dict[v.l][v.id] = d;
}
// Merge list items that are the same dictionary word with the same spelling (the lists include
// 在る, 有る and 在る; 有る separately; all are ある today). Keep the easiest-level item.
const seenWord = new Map();
const dupes = new Set();
for (const v of vocab) {
  if (!v.e) continue;
  const key = `${v.e}|${v.w}|${v.r}`;
  // the same word with the same spelling would give two identical cards: merge, keeping any meaning
  // the other item adds (掻く "to scratch" + かく (恥を〜) "to humiliate oneself")
  const kept = seenWord.get(key);
  if (!kept) { seenWord.set(key, v); continue; }
  if (Math.max(overlap(v.m, kept.m), overlap(kept.m, v.m)) <= 0.5) kept.m = `${kept.m}; ${v.m}${v.u?.startsWith('(') ? ` ${v.u}` : ''}`;
  dupes.add(v.id); moved[v.id] = kept.id; delete dict[v.l][v.id];
}
for (let i = vocab.length - 1; i >= 0; i--) { if (dupes.has(vocab[i].id)) vocab.splice(i, 1); else { delete vocab[i].e; delete vocab[i].wrongSpelling; } }
log('merged duplicate words:', dupes.size);
log(`examples for ${withEx} words · ${rejected} sentences dropped for suspicious furigana · ${jukuji} whole-word readings`);

// ---------------- KanjiVG: stroke paths and component structure ----------------
const RADICALS = {
  '氵': 'water', '亻': 'person', '扌': 'hand', '忄': 'heart', '艹': 'grass', '⺾': 'grass', '辶': 'movement', '⻌': 'movement', '⻍': 'movement',
  '宀': 'roof', '冖': 'cover', '礻': 'altar, spirit', '衤': 'clothing', '糹': 'thread', '訁': 'speech', '釒': 'metal', '飠': 'food', '阝': 'hill / village',
  '⻏': 'village', '⻖': 'hill', '刂': 'knife', '攵': 'strike, action', '夂': 'go', '彳': 'step, going', '疒': 'sickness', '广': 'building', '尸': 'body, flag',
  '囗': 'enclosure', '⺮': 'bamboo', '灬': 'fire', '犭': 'animal', '⺩': 'jewel', '罒': 'net', '癶': 'legs, departing', '卩': 'seal', '厂': 'cliff', '勹': 'wrap',
  '匚': 'box', '彡': 'hair, pattern', '冫': 'ice', '⺌': 'small', '⺍': 'small', '爫': 'claw', '耂': 'old', '⻊': 'foot', '牜': 'cow', '覀': 'cover, west',
  '亠': 'lid', '丷': 'horns', '丶': 'dot', '丿': 'slash', '乚': 'hook', '亅': 'hook', '儿': 'legs', '几': 'table', '凵': 'container', '匕': 'spoon', '卜': 'divination',
  '厶': 'private', '廾': 'two hands', '弋': 'ceremony', '彐': 'snout', '⺕': 'snout', '尢': 'lame', '巛': 'river', '幺': 'short thread', '廴': 'long stride', '殳': 'weapon',
  '歹': 'death', '疋': 'bolt of cloth', '⺪': 'bolt of cloth', '龶': 'life (top of 生)', '𠂉': 'person', '⺅': 'person', '⺡': 'water', '⺘': 'hand', '⺖': 'heart',
  '⺗': 'heart', '⺝': 'moon, flesh', '⺼': 'flesh', '⺲': 'net', '⺺': 'brush', '⻂': 'clothing', '⻃': 'west', '⻞': 'food', '⺊': 'divination', '𠆢': 'person (roof)',
  '一': 'one', '丨': 'line', '乛': 'hook', '⺄': 'second', '乙': 'second', '⺈': 'knife', '⺶': 'sheep', '⺷': 'sheep', '⺧': 'cow', '⻗': 'rain', '⺹': 'old',
};
const compMeaning = (el) => RADICALS[el] ?? meaningOfChar(el) ?? '';
const kvgDir = path.join(cache, 'kvg-svg');
fs.mkdirSync(kvgDir, { recursive: true });
async function svgFor(ch) {
  const hex = ch.codePointAt(0).toString(16).padStart(5, '0');
  const file = path.join(kvgDir, `${hex}.svg`);
  if (fs.existsSync(file)) return fs.readFileSync(file, 'utf8');
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(`https://raw.githubusercontent.com/KanjiVG/kanjivg/master/kanji/${hex}.svg`);
      if (res.status === 404) { fs.writeFileSync(file, ''); return ''; }
      if (!res.ok) throw new Error(String(res.status));
      const t = await res.text();
      fs.writeFileSync(file, t);
      return t;
    } catch { await new Promise((r) => setTimeout(r, 500 * (attempt + 1))); }
  }
  throw new Error(`could not download strokes for ${ch}`);
}
// one decimal is plenty; a value that rounds to 0 from below (-0.01) must keep a separator, or it fuses with the previous number
const round = (d) => d.replace(/(-?)(\d+\.\d+)/g, (_, sign, n) => { const r = Math.round(Number(sign + n) * 10) / 10; return r === 0 ? (sign ? ',0' : '0') : String(r); }).replace(/(^|[a-zA-Z,]),/g, '$1');
function parseSvg(svg, ch) {
  const paths = [...svg.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((m) => round(m[1]));
  // walk the <g> tree
  const hex = ch.codePointAt(0).toString(16).padStart(5, '0');
  const nodes = [];
  const stack = [];
  for (const m of svg.matchAll(/<g\b([^>]*)>|<\/g>/g)) {
    if (m[0] === '</g>') { stack.pop(); continue; }
    const attr = (n) => new RegExp(`${n}="([^"]*)"`).exec(m[1])?.[1];
    const node = { id: attr('id'), el: attr('kvg:element'), phon: attr('kvg:phon'), radical: attr('kvg:radical'), pos: attr('kvg:position'), parent: stack[stack.length - 1], children: [] };
    node.parent?.children.push(node);
    nodes.push(node);
    stack.push(node);
  }
  const rootNode = nodes.find((n) => n.id === `kvg:${hex}`);
  if (!rootNode) return { paths };
  const comps = [];
  const visit = (n) => { if (n.el) comps.push(n); else n.children.forEach(visit); };
  rootNode.children.forEach(visit);
  const phonNode = nodes.find((n) => n !== rootNode && n.phon);
  const radNode = nodes.find((n) => n !== rootNode && n.radical && n.el);
  const all = [...new Set(nodes.filter((n) => n !== rootNode && n.el && n.el !== ch).map((n) => n.el))];
  const cp = comps.filter((n) => n.el !== ch).map((n) => [n.el, compMeaning(n.el), (n === phonNode || (phonNode && n.el === phonNode.el) ? 'p' : '') + (n === radNode || n.radical ? 'r' : '')]);
  return { paths, cp, ph: phonNode ? phonNode.phon || phonNode.el : undefined, el: all.join('') };
}
const kanaChars = [];
for (let c = 0x3041; c <= 0x3096; c++) kanaChars.push(String.fromCodePoint(c));
for (let c = 0x30a1; c <= 0x30fa; c++) kanaChars.push(String.fromCodePoint(c));
kanaChars.push('ー');
const groups = { 6: kanaChars, ...Object.fromEntries(LEVELS.map((n) => [n, kanji.filter((k) => k.l === n).map((k) => k.c)])) };
const kanjiByChar = new Map(kanji.map((k) => [k.c, k]));
for (const [level, chars] of Object.entries(groups)) {
  const strokes = {};
  for (let i = 0; i < chars.length; i += 24) {
    const batch = chars.slice(i, i + 24);
    const svgs = await Promise.all(batch.map(svgFor));
    batch.forEach((ch, j) => {
      if (!svgs[j]) return;
      const p = parseSvg(svgs[j], ch);
      if (p.paths.length) strokes[ch] = p.paths;
      const k = kanjiByChar.get(ch);
      if (k && p.cp) { if (p.cp.length > 1 || p.ph) k.cp = p.cp; if (p.ph) k.ph = p.ph; if (p.el) k.el = p.el; }
    });
  }
  fs.writeFileSync(path.join(out, `strokes-${level}.json`), JSON.stringify(strokes));
  log(`strokes level ${level}: ${Object.keys(strokes).length}/${chars.length}`);
}
log('kanji with a phonetic component:', kanji.filter((k) => k.ph).length);

// ---------------- Units: kanji by frequency; words by frequency, once their kanji are taught ----------------
const units = [];
for (const n of LEVELS) {
  const lk = kanji.filter((k) => k.l === n);
  const lv = vocab.filter((v) => v.l === n);
  const count = Math.ceil(Math.max(lk.length / 12, lv.length / 40));
  const kPer = Math.ceil(lk.length / count);
  const kanjiUnit = new Map();
  lk.forEach((k, i) => kanjiUnit.set(k.c, Math.floor(i / kPer)));
  const vCap = Math.ceil(lv.length / count);
  const withReq = lv.map((v) => {
    let req = 0;
    for (const ch of v.w) if (isKanjiChar(ch) && kanjiLevel.get(ch) === n) req = Math.max(req, kanjiUnit.get(ch) ?? 0);
    return { v, req, i: v.f * 1e4 + (hash(v.id) % 1e4) };
  }).sort((a, b) => a.req - b.req || a.i - b.i);
  const buckets = Array.from({ length: count }, () => []);
  let p = 0;
  for (const { v, req } of withReq) {
    let u = Math.max(req, p);
    while (u < count - 1 && buckets[u].length >= vCap) u++;
    buckets[u].push(v.id);
    while (p < count - 1 && buckets[p].length >= vCap) p++;
  }
  for (let u = 0; u < count; u++) {
    units.push({ id: `n${n}-u${u + 1}`, level: n, index: u + 1, kanji: lk.filter((k) => kanjiUnit.get(k.c) === u).map((k) => k.c), vocab: buckets[u] });
  }
}

// ---------------- Look-alike kanji (Lars Yencken's confusion data, CC BY 3.0) ----------------
const laText = fs.readFileSync(path.join(jdata, 'look-alike.data.js'), 'utf8');
const pairs = JSON.parse(laText.slice(laText.indexOf('pairs: ') + 7, laText.lastIndexOf(']') + 1));
const alike = new Map();
for (const [pair, a, b] of pairs) {
  const [x, y] = [...pair];
  const score = Math.max(a, b) + Math.min(a, b) / 2;
  if (score < 75 || !kanjiByChar.has(x) || !kanjiByChar.has(y)) continue;
  for (const [p1, p2] of [[x, y], [y, x]]) { if (!alike.has(p1)) alike.set(p1, []); alike.get(p1).push([p2, score]); }
}
for (const k of kanji) { const l = alike.get(k.c); if (l) k.la = l.sort((a, b) => b[1] - a[1]).slice(0, 4).map((x) => x[0]).join(''); }
log('kanji with look-alikes:', kanji.filter((k) => k.la).length);

fs.writeFileSync(path.join(out, 'kanji.json'), JSON.stringify(kanji));
fs.writeFileSync(path.join(out, 'vocab.json'), JSON.stringify(vocab));
fs.writeFileSync(path.join(out, 'moved.json'), JSON.stringify(moved));
fs.writeFileSync(path.join(out, 'units.json'), JSON.stringify(units));
for (const n of LEVELS) fs.writeFileSync(path.join(out, `dict-${n}.json`), JSON.stringify(dict[n]));
log(LEVELS.map((n) => `N${n}: ${kanji.filter((k) => k.l === n).length} kanji, ${vocab.filter((v) => v.l === n).length} words, ${units.filter((u) => u.level === n).length} units`).join('\n'));
