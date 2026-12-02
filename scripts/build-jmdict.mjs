// Builds public/data/jmdict.json: every JMdict entry in a compact form, for looking up any word
// met while reading (the study lists cover ~8,000 JLPT words; JMdict has ~200,000 entries).
//   JMdict: EDRDG, CC BY-SA 4.0 (https://www.edrdg.org/edrdg/licence.html), read from the
//   @johnmorrisdotca/jisho data files (downloaded by build-data.mjs into .data-cache/).
// Usage: node scripts/build-jmdict.mjs   (after npm run data has filled .data-cache)
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const wordsDir = path.join(root, '.data-cache', 'jisho', 'package', 'dist', 'data', 'words');
if (!fs.existsSync(wordsDir)) throw new Error('Run `npm run data` first (it downloads the dictionary into .data-cache).');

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
const mark = (n) => String.fromCharCode(0xe000 + n);
/** Glosses of a sense field ("pos¦marks¦gloss¦gloss¦<marked options>"), without the cross-references and notes. */
function sense(field) {
  const [pos = '', marks = '', ...rest] = field.split('¦');
  const glosses = [];
  for (const part of rest) {
    const c = part.charAt(0);
    if (c >= mark(1) && c <= mark(7)) continue; // restrictions, see-also, antonyms, notes, sources, numbers
    glosses.push(c >= mark(0x10) && c <= mark(0x13) ? part.slice(1) : part);
  }
  return { pos, marks, glosses };
}

// frequency rank and "common" flag per entry, from the reading index
const rank = new Map();
for (const f of fs.readdirSync(wordsDir).filter((f) => /^r\d+\.data\.js$/.test(f))) {
  for (const row of readRows(path.join(wordsDir, f))) {
    const [reading, , flags] = row.split('\t');
    if (!flags.includes('#')) continue;
    const id = `${parseInt(flags.slice(flags.indexOf('#') + 1), 36)}|${reading}`;
    const band = /(\d\d)(#|$)/.exec(flags.split('#')[0])?.[1];
    const pri = flags.includes('~') ? flags.split('~')[1].split('#')[0] : '';
    const r = band ? Number(band) : /[nisg]/.test(pri.replace(/\d+/, '')) ? 50 : /[mjth]/.test(pri) ? 70 : 99;
    rank.set(id, Math.min(rank.get(id) ?? 99, r));
  }
}

// JLPT words get their level, so a lookup prefers them over rare homographs (written by build-data.mjs)
const jlpt = new Map(Object.entries(JSON.parse(fs.readFileSync(path.join(root, '.data-cache', 'jlpt-entries.json'), 'utf8'))));

// rows: [id, forms, readings, ranks per reading ("5|99"), senses: [pos, glosses, marks][], JLPT level or 0]
const out = [];
const SKIP_FORM = /\b(sK|iK|oK)\b/; // search-only, irregular and outdated spellings are not shown as headwords
for (const f of fs.readdirSync(wordsDir).filter((f) => /^e\d+\.data\.js$/.test(f)).sort()) {
  for (const row of readRows(path.join(wordsDir, f))) {
    const [k36, formsField, readingsField, ...senses] = row.split('\t');
    const id = parseInt(k36, 36);
    const forms = formsField ? formsField.split('|').map((x) => x.split('~')) : [];
    const readings = readingsField ? readingsField.split('|').map((x) => x.split('~')) : [];
    const shownForms = forms.filter(([, m = '']) => !SKIP_FORM.test(m)).map(([t]) => t);
    const allForms = forms.map(([t]) => t);
    const shownReadings = readings.filter(([, m = '']) => !/\b(sk|ok|ik)\b/.test(m)).map(([t]) => t);
    const ss = senses.map(sense).filter((s) => s.glosses.length).slice(0, 6)
      .map((s) => [s.pos, s.glosses.slice(0, 5).join('; '), s.marks]);
    if (!ss.length) continue;
    // shown forms first; hidden ones kept after a "|" separator so they still match a lookup
    const hidden = allForms.filter((x) => !shownForms.includes(x));
    const rs = shownReadings.length ? shownReadings : readings.map(([t]) => t);
    const level = jlpt.get(String(id)) ?? 0;
    out.push([id.toString(36), shownForms.join('|') + (hidden.length ? `#${hidden.join('|')}` : ''), rs.join('|'), rs.map((r) => rank.get(`${id}|${r}`) ?? 99).join('|'), ss, level]);
  }
}
const file = path.join(root, 'public', 'data', 'jmdict.json');
fs.writeFileSync(file, JSON.stringify(out));
console.log(`jmdict.json: ${out.length} entries, ${(fs.statSync(file).size / 1e6).toFixed(1)} MB`);
