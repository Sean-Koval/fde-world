// World owner. Builds ONE self-contained game/dist/index.html (every asset inlined). See docs/ARCHITECTURE.md.
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { listing } from './src/core/packs.js';

// FDE_PUBLIC=1 (npm run build:public): the page served by the team server and by local play with --server. Its
// scenario data is the company listing only, with no facts, answer keys or samples; rounds get what they need from
// the server as they go, and the full scenario only with the debrief.
const PUBLIC = !!process.env.FDE_PUBLIC;
const publicData = () => ({
  name: 'fde-public-scenarios',
  enforce: 'pre',
  resolveId(src, importer) { if (PUBLIC && /floors\.json$/.test(src)) return '\0fde-public-floors'; return PUBLIC && /scenarios\.json$/.test(src) && importer && /core[\\/]scenarios\.js$/.test(importer) ? '\0fde-public-scenarios' : null; },
  load(id) {
    if (id === '\0fde-public-floors') return 'export default {};'; // what you learn by looking comes with the round
    if (id !== '\0fde-public-scenarios') return null;
    const d = JSON.parse(readFileSync(new URL('./src/data/scenarios.json', import.meta.url), 'utf8'));
    return `export default ${JSON.stringify({ version: d.version, public: true, scenarios: d.scenarios.map(listing) })};`;
  },
});

// The pictures go into the page as lossless WebP (tools/art/small.py), less than half the size. A copy that wasn't made
// from the PNG as it is now is left out and the PNG goes in instead.
const smallArt = () => ({
  name: 'fde-small-art',
  enforce: 'pre',
  apply: 'build',
  load(id) {
    const m = id.match(/^(.*[\\/]src[\\/]assets)[\\/](\w+)\.png\?url$/); if (!m) return null;
    const list = path.join(m[1], 'small/small.json'), webp = path.join(m[1], `small/${m[2]}.webp`), png = path.join(m[1], `${m[2]}.png`);
    if (!existsSync(list) || !existsSync(webp)) return null;
    if (JSON.parse(readFileSync(list, 'utf8'))[m[2]] !== createHash('sha256').update(readFileSync(png)).digest('hex')) { this.warn(`${m[2]}.png has changed: run python3 tools/art/small.py to make the page smaller`); return null; }
    return `export default ${JSON.stringify('data:image/webp;base64,' + readFileSync(webp).toString('base64'))};`;
  },
});

export default defineConfig({
  root: new URL('.', import.meta.url).pathname,
  base: './',
  publicDir: false,
  plugins: [publicData(), smallArt(), viteSingleFile()],
  define: { __FDE_PUBLIC__: JSON.stringify(PUBLIC) },
  build: {
    outDir: PUBLIC ? 'dist-public' : 'dist',
    emptyOutDir: true,
    assetsInlineLimit: 100000000,
    cssCodeSplit: false,
    chunkSizeWarningLimit: 100000000,
    reportCompressedSize: false,
    target: 'es2020',
  },
  server: { host: true },
});
