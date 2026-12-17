// World owner. Builds ONE self-contained game/dist/index.html (every asset inlined). See docs/ARCHITECTURE.md.
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig({
  root: new URL('.', import.meta.url).pathname,
  base: './',
  publicDir: false,
  plugins: [viteSingleFile()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 100000000,
    reportCompressedSize: false,
    target: 'es2020',
  },
  server: { host: true },
});
