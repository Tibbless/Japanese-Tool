// Test environment: serve /data/* from public/, and keep the store's IndexedDB in memory.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(__dirname, '..');
globalThis.fetch = (async (u: string | URL) => {
  const url = String(u);
  const file = path.join(root, 'public', url.replace(/^.*?\/data\//, 'data/'));
  if (!fs.existsSync(file)) return { ok: false, status: 404, json: async () => { throw new Error('404 ' + url); } };
  const text = fs.readFileSync(file, 'utf8');
  return { ok: true, status: 200, json: async () => JSON.parse(text), text: async () => text };
}) as unknown as typeof fetch;
