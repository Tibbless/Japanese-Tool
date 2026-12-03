// Builds public/data/furigana.json: readings for the app's own Japanese text that has no furigana markup
// (grammar examples, lessons, unannotated example sentences), found by the morphological analyzer at
// build time so the app can show furigana instantly. Keys are runs of Japanese text; the app looks up
// each run it displays. Usage: node scripts/build-furigana.mjs (after build-data and build-jmdict)
import fs from 'node:fs';
import path from 'node:path';
import { buildSync } from 'esbuild';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const data = path.join(root, 'public', 'data');
const cache = path.join(root, '.data-cache');
const lindera = await import(path.join(root, 'node_modules', 'lindera-wasm-ipadic-web', 'lindera_wasm.js'));
lindera.initSync({ module: fs.readFileSync(path.join(root, 'node_modules', 'lindera-wasm-ipadic-web', 'lindera_wasm_bg.wasm')) });
const tb = new lindera.TokenizerBuilder();
tb.setDictionary('embedded://ipadic');
tb.setMode('normal');
const tokenizer = tb.build();
const bundled = path.join(cache, 'furigana.bundle.mjs');
buildSync({ entryPoints: [path.join(root, 'scripts', 'furigana-sources.ts')], bundle: true, platform: 'node', format: 'esm', outfile: bundled, logLevel: 'error', define: { 'import.meta.env.BASE_URL': '"/"' }, alias: { 'idb-keyval': path.join(root, 'tests', 'idb-stub.ts') } });
const { analyze, buildDict, rubyFor, texts, reconcile } = await import(bundled);
const dict = buildDict(JSON.parse(fs.readFileSync(path.join(data, 'jmdict.json'), 'utf8')));

// 1. example sentences: the furigana that came with them is machine-made; check it word by word against the analyzer
const plainOf = (s) => s.replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1');
const totals = { sentences: 0, agreed: 0, fixed: 0, dropped: 0 };
for (const l of [5, 4, 3, 2, 1]) {
  const file = path.join(data, `dict-${l}.json`);
  const d = JSON.parse(fs.readFileSync(file, 'utf8'));
  for (const det of Object.values(d)) for (const x of det.x ?? []) {
    const plain = plainOf(x[0]);
    const words = analyze(tokenizer.tokenize(plain).map((t) => ({ s: t.surface, d: t.details })), dict);
    const r = reconcile(x[0], words, dict, process.env.DEBUG_FURIGANA ? (k, w, g, a) => console.log(k, w, 'given', g, 'analyzer', a, '|', plain) : undefined);
    if (plainOf(r.marked) !== plain) throw new Error(`furigana check changed the text: ${plain} → ${r.marked}`);
    x[0] = r.marked;
    totals.sentences++; totals.agreed += r.agreed; totals.fixed += r.fixed; totals.dropped += r.dropped;
  }
  fs.writeFileSync(file, JSON.stringify(d));
}
console.log(`example furigana: ${totals.sentences} sentences · words agreed ${totals.agreed} · corrected ${totals.fixed} · left without furigana ${totals.dropped}`);

// a run: Japanese characters (and digits inside them), without furigana markup; the same split the app uses
export const RUN = /[ぁ-ゖァ-ヺー一-龯㐀-䶿々〆ヶ0-9０-９]+/g;
const strip = (s) => s.replace(/\{[^|{}]+\|[^{}]+\}/g, ' ').replace(/\[\[|\]\]/g, ' ');
const runs = new Set();
const add = (s) => { for (const m of strip(s).matchAll(RUN)) if ([...m[0]].length >= 2 && /[一-龯㐀-䶿々]/.test(m[0])) runs.add(m[0]); };
for (const t of texts()) add(t);
// example sentences that came without furigana
for (const l of [5, 4, 3, 2, 1]) for (const d of Object.values(JSON.parse(fs.readFileSync(path.join(data, `dict-${l}.json`), 'utf8')))) for (const x of d.x ?? []) add(x[0]);

const out = {};
for (const run of runs) {
  const words = analyze(tokenizer.tokenize(run).map((t) => ({ s: t.surface, d: t.details })), dict);
  let marked = '', any = false;
  for (const w of words) {
    if (!/[一-龯㐀-䶿々]/.test(w.text) || !w.reading) { marked += w.text; continue; }
    for (const seg of rubyFor(w.text, w.reading)) { marked += seg.ruby ? `{${seg.base}|${seg.ruby}}` : seg.base; if (seg.ruby) any = true; }
  }
  if (any && marked.replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1') === run) out[run] = marked;
}
fs.writeFileSync(path.join(data, 'furigana.json'), JSON.stringify(out));
fs.rmSync(bundled);
console.log(`furigana.json: ${Object.keys(out).length} runs, ${(fs.statSync(path.join(data, 'furigana.json')).size / 1e6).toFixed(2)} MB`);
