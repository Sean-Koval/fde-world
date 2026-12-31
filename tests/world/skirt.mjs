// No black bands round any side zone (the Spire, the Integration Yard, Decomposition Docks, Blueprint Works) or Harbor
// Park, at window shapes that used to show them: a narrow, tall panel (the Claude app's side panel, a phone-width
// window), a wide monitor, a short laptop window. Snapshots the game canvas and fails on any run of the game's
// background colour along the edges.   node tests/world/skirt.mjs [--no-build] [--shots]
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = path.join(ROOT, 'game/dist/index.html');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
if (!existsSync(DIST)) { console.error('no build at', DIST); process.exit(1); }
const SHOTS = process.argv.includes('--shots');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const SIZES = [[480, 1000], [500, 950], [1366, 700], [2560, 1100]];
const DIRS = { spire: 'north', yard: 'east', docks: 'south', works: 'west' };

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: SIZES[0][0], height: SIZES[0][1] });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error' && !/net::|Failed to load resource|fonts\.g/.test(m.text())) errors.push(m.text()); });
await page.setRequestInterception(true);
page.on('request', (r) => { const u = r.url(); if (/^(file|data|blob):/.test(u)) return r.continue(); return r.respond({ status: 200, body: '' }); });
await page.evaluateOnNewDocument(() => { try { if (!sessionStorage.getItem('skirt-test')) { localStorage.clear(); sessionStorage.setItem('skirt-test', '1'); } } catch (e) {} });
const load = async () => { await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' }); await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 60000 }); await sleep(600); };
// the longest run of the game's background colour (#0f1018) along the canvas edges, and two rows in from top and bottom
const band = () => page.evaluate(() => new Promise((res) => {
  const w = window.__world, sc = w.mode === 'zone' ? w.zone : w.city;
  sc.game.renderer.snapshot((img) => {
    const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, cv.width, cv.height).data, W = cv.width, H = cv.height;
    const bg = (x, y) => { const i = (y * W + x) * 4; return d[i] === 15 && d[i + 1] === 16 && d[i + 2] === 24; };
    let run = 0, best = 0;
    for (const [x0, y0, dx, dy, n] of [[0, 0, 1, 0, W], [0, H - 1, 1, 0, W], [0, 0, 0, 1, H], [W - 1, 0, 0, 1, H], [0, 2, 1, 0, W], [0, H - 3, 1, 0, W]]) { run = 0; for (let k = 0; k < n; k++) { run = bg(x0 + dx * k, y0 + dy * k) ? run + 1 : 0; best = Math.max(best, run); } }
    res({ band: best, zoom: sc.cameras.main.zoom });
  });
}));

await load();
for (const id of ['spire', 'yard', 'docks', 'works', 'park']) {
  await page.setViewport({ width: SIZES[0][0], height: SIZES[0][1] }); await sleep(300);
  if (id === 'park') {
    await page.evaluate(() => window.__world.city.switchPlace('park', { tram: true }));
    await page.waitForFunction(() => window.__world.city?.place === 'park' && window.__world.mode === 'city', { timeout: 30000 }).catch(() => {});
  } else {
    await page.evaluate((id, dir) => window.__world.city.enterZone(window.__zones.find(z => z.id === id), dir), id, DIRS[id]);
    await page.waitForFunction((id) => window.__world.mode === 'zone' && window.__world.zone?.zoneId === id && !window.__world.hud?.irisClosed, { timeout: 30000 }, id).catch(() => {});
  }
  await sleep(1200);
  const where = await page.evaluate(() => window.__world.mode === 'zone' ? window.__world.zone.zoneId : window.__world.city.place);
  check(where === id, `in ${id}`);
  if (id !== 'park') check(await page.evaluate(() => !!window.__world.zone.skirt), `${id} has a skirt past its edges`);
  if (id !== 'park') {
    const f = await page.evaluate((id) => { const z = window.__world.zone, l = z.children.list, img = l.find(o => o.texture?.key.startsWith(`skirt_forest_${id}_`)); return { ok: !!img && img.depth > z.skirt.layer.depth, hidden: l.filter(o => /^tree_/.test(o.frame?.name) && o.depth < z.skirt.layer.depth).length, objects: l.length }; }, id);
    check(f.ok && f.hidden === 0, `${id}: the forest past the edges is drawn over the ground on every side (${f.hidden} trees under it)`);
    check(f.objects < 700, `${id}: the forest is one picture, not a tree at a time (${f.objects} objects)`);
  }
  // walk to the bottom-left corner and the top-right corner, where the camera shows the most past the edges
  for (const [w, h] of SIZES) {
    await page.setViewport({ width: w, height: h }); await sleep(500);
    for (const corner of ['low', 'high']) {
      await page.evaluate((c) => { const w = window.__world, sc = w.mode === 'zone' ? w.zone : w.city; const p = sc.player; const b = sc.physics.world.bounds; sc.target = null; p.body.reset(c === 'low' ? b.x + 20 : b.right - 20, c === 'low' ? b.bottom - 20 : b.y + 24); sc.cameras.main.centerOn(p.x, p.y); }, corner);
      await sleep(700);
      const r = await band();
      check(r.band < 6, `${id} ${w}x${h} ${corner === 'low' ? 'bottom-left' : 'top-right'}: no black band (zoom ${r.zoom}, longest background run ${r.band} px)`);
      if (SHOTS) await page.screenshot({ path: `/tmp/skirt-${id}-${w}x${h}-${corner}.png` });
    }
  }
  if (id !== 'park') await load();
}
check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
await browser.close();
if (fails) { console.error(`\n${fails} failure(s)`); process.exit(1); }
console.log('\nall skirt checks passed');
