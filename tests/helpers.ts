import fs from 'node:fs';
import path from 'node:path';
import { loadContent, type Content } from '../src/lib/data';
import { buildDict, analyze, type Dict, type RawTok, type MWord } from '../src/lib/morph';

export const root = path.resolve(__dirname, '..');
export const readJson = <T = unknown>(rel: string): T => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));

let content: Promise<Content> | null = null;
export const getContent = () => (content ??= loadContent());

let parser: { tok: { tokenize: (s: string) => { surface: string; details: string[] }[] }; dict: Dict } | null = null;
/** The real analyzer (Lindera + IPADIC) and full JMdict, as the parser worker uses them. */
export async function getParser() {
  if (!parser) {
    const dir = path.join(root, 'node_modules', 'lindera-wasm-ipadic-web');
    const m = await import(path.join(dir, 'lindera_wasm.js'));
    m.initSync({ module: fs.readFileSync(path.join(dir, 'lindera_wasm_bg.wasm')) });
    const b = new m.TokenizerBuilder();
    b.setDictionary('embedded://ipadic');
    b.setMode('normal');
    parser = { tok: b.build(), dict: buildDict(readJson('public/data/jmdict.json')) };
  }
  return parser;
}
export async function parse(text: string): Promise<MWord[]> {
  const p = await getParser();
  return analyze(p.tok.tokenize(text).map((t): RawTok => ({ s: t.surface, d: t.details })), p.dict);
}
/** Kana reading of a plain text according to the analyzer. */
export async function analyzerReading(text: string) {
  const p = await getParser();
  return p.tok.tokenize(text).map((t) => (t.details[7] && t.details[7] !== '*' ? t.details[7] : t.surface)).join('');
}
