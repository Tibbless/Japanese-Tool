// Builds the static study data in public/data from open datasets.
//   Kanji: davidluzgouveia/kanji-data (MIT; derived from KANJIDIC, CC BY-SA)
//   Vocab: jamsinclair/open-anki-jlpt-decks (MIT; based on Jonathan Waller's JLPT lists, CC BY)
// Usage: node scripts/build-data.mjs   (downloads into .data-cache/ on first run)
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const cache = path.join(root, '.data-cache');
const out = path.join(root, 'public', 'data');
fs.mkdirSync(cache, { recursive: true });
fs.mkdirSync(out, { recursive: true });

const SOURCES = {
  'kanji.json': 'https://raw.githubusercontent.com/davidluzgouveia/kanji-data/master/kanji.json',
  ...Object.fromEntries([5, 4, 3, 2, 1].map((n) => [`n${n}.csv`, `https://raw.githubusercontent.com/jamsinclair/open-anki-jlpt-decks/main/src/n${n}.csv`])),
};

async function get(name) {
  const file = path.join(cache, name);
  if (!fs.existsSync(file)) {
    console.log('downloading', SOURCES[name]);
    const res = await fetch(SOURCES[name]);
    if (!res.ok) throw new Error(`${res.status} for ${SOURCES[name]}`);
    fs.writeFileSync(file, Buffer.from(await res.arrayBuffer()));
  }
  return fs.readFileSync(file, 'utf8');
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

const isKanji = (ch) => /[一-龯㐀-䶿々]/.test(ch) && ch !== '々';
const LEVELS = [5, 4, 3, 2, 1];
// Deterministic shuffle key so units mix topics instead of following the source's あいうえお order.
const hash = (str) => { let h = 2166136261; for (const ch of str) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const clean = (s) => s.replace(/^[\^!]/, '');

const rawKanji = JSON.parse(await get('kanji.json'));
const kanji = [];
for (const [ch, k] of Object.entries(rawKanji)) {
  if (!k.jlpt_new) continue;
  kanji.push({
    c: ch,
    l: k.jlpt_new,
    m: (k.wk_meanings?.filter((m) => !m.startsWith('^')).map(clean).length ? [...new Set([...k.wk_meanings.filter((m) => !m.startsWith('^')).map(clean), ...k.meanings])] : k.meanings).slice(0, 5),
    on: k.readings_on ?? [],
    kun: k.readings_kun ?? [],
    s: k.strokes,
    f: k.freq ?? 9999,
  });
}
kanji.sort((a, b) => b.l - a.l || a.f - b.f || a.s - b.s);
const kanjiLevel = new Map(kanji.map((k) => [k.c, k.l]));

const seen = new Set();
const vocab = [];
for (const n of LEVELS) {
  const rows = parseCsv(await get(`n${n}.csv`)).slice(1);
  for (const [expression, reading, meaning] of rows) {
    if (!expression || !meaning) continue;
    const e = expression.trim(), r = (reading || expression).trim();
    const id = `${e}|${r}`;
    if (seen.has(id)) continue;
    seen.add(id);
    vocab.push({ id, w: e, r, m: meaning.trim(), l: n });
  }
}

// ---- Units: kanji in frequency order, vocab placed once its kanji are taught ----
const units = [];
for (const n of LEVELS) {
  const lk = kanji.filter((k) => k.l === n);
  const lv = vocab.filter((v) => v.l === n);
  const count = Math.ceil(Math.max(lk.length / 12, lv.length / 40));
  const kPer = Math.ceil(lk.length / count);
  const kanjiUnit = new Map();
  lk.forEach((k, i) => kanjiUnit.set(k.c, Math.floor(i / kPer)));
  const vCap = Math.ceil(lv.length / count);
  const withReq = lv.map((v, i) => {
    let req = 0;
    for (const ch of v.w) if (isKanji(ch) && kanjiLevel.get(ch) === n) req = Math.max(req, kanjiUnit.get(ch) ?? 0);
    return { v, req, i: hash(v.id) };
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

fs.writeFileSync(path.join(out, 'kanji.json'), JSON.stringify(kanji));
fs.writeFileSync(path.join(out, 'vocab.json'), JSON.stringify(vocab));
fs.writeFileSync(path.join(out, 'units.json'), JSON.stringify(units));
const summary = LEVELS.map((n) => `N${n}: ${kanji.filter((k) => k.l === n).length} kanji, ${vocab.filter((v) => v.l === n).length} words, ${units.filter((u) => u.level === n).length} units`);
console.log(summary.join('\n'));
