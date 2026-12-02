import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  worker: { format: 'es' },
  // the parser's WebAssembly must not be pre-bundled, or its URL breaks in dev
  optimizeDeps: { exclude: ['lindera-wasm-ipadic-web', 'fsrs-browser'] },
});
