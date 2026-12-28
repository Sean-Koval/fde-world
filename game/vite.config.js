// World owner. Two builds of the same game (docs/SPEED.md):
//   npm run build      game/dist/index.html, ONE self-contained file: tests, local play, the team server
//   npm run build:web  game/dist-web/, a small index.html and its files: what is published. The page shows the street
//                      first and loads the rest behind it.
import { defineConfig } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { prebake } from '../tools/web/prebake.mjs';
import { listing } from './src/core/packs.js';

// FDE_PUBLIC=1 (npm run build:public): the page served by the team server and by local play with --server. Its
// scenario data is the company listing only, with no facts, answer keys or samples; rounds get what they need from
// the server as they go, and the full scenario only with the debrief.
const PUBLIC = !!process.env.FDE_PUBLIC;
const WEB = !!process.env.FDE_WEB && !PUBLIC;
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
    if (WEB) return `export default import.meta.ROLLUP_FILE_URL_${this.emitFile({ type: 'asset', name: m[2] + '.webp', source: readFileSync(webp) })};`;
    return `export default ${JSON.stringify('data:image/webp;base64,' + readFileSync(webp).toString('base64'))};`;
  },
});

// Grounds painted ahead of time, a file each (game/src/world/prebaked.js), and how deep the water is, a file for each place
// (the seasons share it). A visit needs one of each. Only the published page has them.
let grounds = [];
const DEPTH = 'virtual:fde-depth/', deepName = (key) => key.replace('ground', 'depth').replace(/_[a-z]+$/, '');
const prebaked = () => ({
  name: 'fde-prebaked',
  resolveId: (src) => (src === 'virtual:fde-prebaked' ? '\0fde-prebaked' : src.startsWith(DEPTH) ? '\0' + src : null),
  load(id) {
    if (id.startsWith('\0' + DEPTH)) return `export default ${JSON.stringify(grounds.find((g) => g.key === id.slice(DEPTH.length + 1)).depth)};`;
    if (id !== '\0fde-prebaked') return null;
    if (!WEB) return 'export default {};';
    grounds = prebake().map((g) => ({ ...g, ref: this.emitFile({ type: 'asset', name: `${g.key}.${g.ext}`, source: g.data }) }));
    for (const g of grounds) if (g.depth) g.deep = grounds.find((h) => JSON.stringify(h.depth) === JSON.stringify(g.depth)).key;
    return `export default { ${grounds.map((g) => `${g.key}: { url: import.meta.ROLLUP_FILE_URL_${g.ref}, w: ${g.w}, h: ${g.h}, depth: ${g.depth ? `() => import('${DEPTH}${g.deep}')` : 'null'} }`).join(', ')} };`;
  },
});
// The maps are painted in a worker on the published page (game/src/world/painter.js); the one-file build paints them itself.
const paintWorker = () => ({
  name: 'fde-paint-worker',
  resolveId: (src) => (src === 'virtual:fde-paintworker' ? '\0fde-paintworker' : null),
  load: (id) => (id !== '\0fde-paintworker' ? null : WEB ? `import W from '/src/world/paintworker.js?worker'; export default () => new W();` : 'export default null;'),
});
// The scenes run once more in a worker, on an empty stage, to paint a place before you walk in (game/src/world/ahead). In
// there Phaser is a stub, and there is no scenario text: nothing painted needs it.
const sceneWorker = () => ({
  name: 'fde-scene-worker',
  resolveId: (src) => (src === 'virtual:fde-sceneworker' ? '\0fde-sceneworker' : null),
  load: (id) => (id !== '\0fde-sceneworker' ? null : WEB ? `import W from '/src/world/ahead/sceneworker.js?worker'; export default () => new W();` : 'export default null;'),
});
const EMPTY = { prebaked: 'export default {};', none: 'export default null;', nothing: '', floors: 'export default {};' };
const inWorker = () => ({
  name: 'fde-in-worker',
  enforce: 'pre',
  resolveId(src) {
    if (src === 'phaser') return path.join(path.dirname(new URL(import.meta.url).pathname), 'src/world/ahead/phaser-stub.js');
    if (src === 'virtual:fde-prebaked') return '\0w-prebaked';
    if (/^virtual:fde-\w+worker$/.test(src)) return '\0w-none';
    if (/\.css$/.test(src)) return '\0w-nothing';
    if (/floors\.json$/.test(src)) return '\0w-floors';
    if (/scenarios\.json$/.test(src)) return '\0w-scenarios';
    return null;
  },
  load(id) {
    if (/\.png\?url$/.test(id)) return 'export default "sent";'; // the page sends the pictures' addresses
    if (id === '\0w-scenarios') { const d = JSON.parse(readFileSync(new URL('./src/data/scenarios.json', import.meta.url), 'utf8')); return `export default ${JSON.stringify({ version: d.version, public: true, scenarios: d.scenarios.map(listing) })};`; }
    return id.startsWith('\0w-') ? EMPTY[id.slice(3)] : null;
  },
});
// The published page asks for everything the first street needs at once, before the first script has run: the code by
// preload, the pictures straight into bitmaps (game/src/world/pics.js picks them up).
const FIRST_PICS = { bld_city: 'bld_city', bld_tram: 'bld_tram', src_props: 'props', src_tiles: 'tiles', art_ui: 'ui' };
const firstFiles = () => ({
  name: 'fde-first-files',
  enforce: 'post',
  generateBundle(o, bundle) {
    const page = bundle['index.html']; if (!page || !WEB) return;
    const all = Object.values(bundle), asset = (name) => './' + all.find((f) => f.type === 'asset' && (f.names || [f.name]).includes(name)).fileName;
    const pics = Object.fromEntries(Object.entries(FIRST_PICS).map(([k, n]) => [k, asset(n + '.webp')])), park = asset('bld_park.webp');
    const ground = Object.fromEntries(grounds.map((g) => [g.key, './' + this.getFileName(g.ref)]));
    const deep = Object.fromEntries(grounds.filter((g) => g.depth).map((g) => [g.key, './' + all.find((f) => f.type === 'chunk' && f.name === deepName(g.deep)).fileName]));
    const js = `(()=>{const F=${JSON.stringify(pics)},G=${JSON.stringify(ground)},D=${JSON.stringify(deep)},P=window.__pics={},J=k=>{try{return JSON.parse(localStorage.getItem('fdeg2.'+k))}catch(e){}},S=J('settings')||{},M=new Date().getMonth(),
get=(k,u)=>{P[k]=fetch(u).then(r=>r.blob()).then(b=>createImageBitmap(b,{premultiplyAlpha:'premultiply'}));P[k].catch(()=>{})},pos=J('world.pos'),park=pos&&pos.place==='park';
if(S.look!=='calm'&&/^http/.test(location.protocol)&&window.createImageBitmap){const s=/^(spring|summer|fall|winter)$/.test(S.season)?S.season:M===11||M<=1?'winter':M<=4?'spring':M<=7?'summer':'fall',g='ground_'+(park?'park_':'city_')+s;get(g,G[g]);if(D[g]){const l=document.createElement('link');l.rel='modulepreload';l.href=D[g];document.head.append(l)}if(park){F.bld_park=${JSON.stringify(park)}}for(const k in F)get(k,F[k])}})()`;
    page.source = page.source.replace('<head>', () => `<head>\n<script>${js}</script>`);
  },
});

export default defineConfig({
  root: new URL('.', import.meta.url).pathname,
  base: './',
  publicDir: false,
  plugins: [publicData(), smallArt(), prebaked(), paintWorker(), sceneWorker(), ...(WEB ? [firstFiles()] : [viteSingleFile()])],
  define: { __FDE_PUBLIC__: JSON.stringify(PUBLIC) },
  build: {
    outDir: WEB ? 'dist-web' : PUBLIC ? 'dist-public' : 'dist',
    emptyOutDir: true,
    assetsInlineLimit: WEB ? 0 : 100000000,
    cssCodeSplit: WEB,
    // the engine and the company data change least: files of their own, so a new version of the game keeps them cached
    ...(WEB ? { rollupOptions: { output: { manualChunks: (id) => (/node_modules[\\/]phaser/.test(id) ? 'phaser' : id.includes(DEPTH) ? deepName(id.split('/').pop()) : /data[\\/]scenarios\.json/.test(id) ? 'companies' : /data[\\/]wordvecs/.test(id) ? 'words' : undefined) } } } : {}),
    chunkSizeWarningLimit: 100000000,
    reportCompressedSize: false,
    target: 'es2020',
  },
  worker: { format: 'es', plugins: () => [inWorker()] },
  server: { host: true },
});
