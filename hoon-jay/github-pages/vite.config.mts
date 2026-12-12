import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const project = fileURLToPath(new URL('..', import.meta.url));

export default defineConfig({
  root: fileURLToPath(new URL('.', import.meta.url)),
  base: '/hoon-jay/',
  publicDir: false,
  plugins: [react()],
  css: { postcss: project },
  build: {
    outDir: fileURLToPath(new URL('../dist-pages', import.meta.url)),
    emptyOutDir: true,
    assetsDir: 'pages-assets',
  },
});
