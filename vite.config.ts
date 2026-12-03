/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import path from 'node:path';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  worker: { format: 'es' },
  // the parser's WebAssembly must not be pre-bundled, or its URL breaks in dev
  optimizeDeps: { exclude: ['lindera-wasm-ipadic-web', 'fsrs-browser'] },
  test: {
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    setupFiles: ['tests/setup.ts'],
    alias: { 'idb-keyval': path.resolve(import.meta.dirname, 'tests/idb-stub.ts') },
    testTimeout: 120000,
    hookTimeout: 120000,
  },
});
