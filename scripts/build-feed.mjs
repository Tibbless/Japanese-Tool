// Builds public/data/feed.json: every example sentence (Tatoeba) with the words it uses, found by the
// same morphological analyzer the app's reader uses. The app ranks these by how many of their words the
// learner already knows, for a stream of comprehensible input (sentences at 90–100% known words).
// Usage: node scripts/build-feed.mjs   (after build-data.mjs and build-jmdict.mjs)
import fs from 'node:fs';
import path from 'node:path';
import { buildSync } from 'esbuild';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const data = path.join(root, 'public', 'data');
const cache = path.join(root, '.data-cache');

// the analyzer (web build, initialised synchronously) and the app's own morph.ts, bundled for Node
const lindera = await import(path.join(root, 'node_modules', 'lindera-wasm-ipadic-web', 'lindera_wasm.js'));
lindera.initSync({ module: fs.readFileSync(path.join(root, 'node_modules', 'lindera-wasm-ipadic-web', 'lindera_wasm_bg.wasm')) });
const tb = new lindera.TokenizerBuilder();
tb.setDictionary('embedded://ipadic');
tb.setMode('normal');
const tokenizer = tb.build();
const bundled = path.join(cache, 'morph.bundle.mjs');
buildSync({ entryPoints: [path.join(root, 'src', 'lib', 'morph.ts')], bundle: true, platform: 'node', format: 'esm', outfile: bundled, logLevel: 'error' });
const { buildDict, analyze } = await import(bundled);
const dict = buildDict(JSON.parse(fs.readFileSync(path.join(data, 'jmdict.json'), 'utf8')));

const vocab = JSON.parse(fs.readFileSync(path.join(data, 'vocab.json'), 'utf8'));
const vocabIndex = new Map(vocab.map((v, i) => [v.id, i]));
const entryVocab = JSON.parse(fs.readFileSync(path.join(cache, 'entry-vocab.json'), 'utf8')); // JMdict id → study-list ids

const strip = (s) => s.replace(/｜([^《]+)《[^》]+》/g, '$1').replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1');
// every example sentence in the dictionary data (JMdict_e_examp links Tatoeba sentences to entries)
function readRows(file) {
  const out = [];
  let inside = false;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!inside) { if (/^\s*rows: \[\s*$/.test(line)) inside = true; continue; }
    const t = line.trim();
    if (t.startsWith(']')) break;
    if (t.startsWith('"')) out.push(JSON.parse(t.replace(/,$/, '')));
  }
  return out;
}
const exDir = path.join(cache, 'jisho', 'package', 'dist', 'data', 'examples');
const seen = new Set();
const rows = [];
for (const f of fs.readdirSync(exDir).filter((f) => /^s\d+\.data\.js$/.test(f)).sort()) {
  for (const row of readRows(path.join(exDir, f))) {
    const [, ...exs] = row.split('\t');
    for (const ex of exs) {
      const [, jpRaw, en, , tid, ja, ea] = ex.split('¦');
      const plain = strip(jpRaw ?? '');
      if (!plain || !en || seen.has(plain) || plain.length < 4 || plain.length > 60) continue;
      seen.add(plain);
      const words = analyze(tokenizer.tokenize(plain).map((t) => ({ s: t.surface, d: t.details })), dict);
      // words that count for comprehension: content words (not particles, symbols, names or numbers)
      const keys = [];
      for (const w of words) {
        if (w.kind !== 'word') continue;
        const e = w.entries[0];
        if (!e) { keys.push(-1); continue; } // unknown to the dictionary: never counts as known
        const vid = (entryVocab[parseInt(e.id, 36)] ?? []).map((id) => vocabIndex.get(id)).find((i) => i !== undefined);
        keys.push(vid !== undefined ? vid : `j${e.id}`);
      }
      if (!keys.length) continue;
      // [Japanese (plain; the reader adds readings), English, Tatoeba id (base 36), credit "ja|en" authors, word keys (study-list index or "j"+JMdict id)]
      rows.push([plain, en, tid, [ja, ea].filter(Boolean).join('|'), keys]);
    }
  }
}
// the word keys are positions in vocab.json: record which list they belong to, so a mismatched pair is detected
const check = `${vocab.length}:${vocab[0].id}:${vocab[vocab.length - 1].id}`;
fs.writeFileSync(path.join(data, 'feed.json'), JSON.stringify({ check, rows }));
fs.rmSync(bundled);
console.log(`feed.json: ${rows.length} sentences, ${(fs.statSync(path.join(data, 'feed.json')).size / 1e6).toFixed(1)} MB`);
