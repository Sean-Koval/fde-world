// Whole-map pictures of every outdoor place, for the city design pass: the city, Harbor Park and the four side zones
// (Spire, Yard, Docks, Works), each as one PNG at 2x with people, the tram, weather and the player hidden.
//   node tools/map-shots.mjs [--no-build] [--out=DIR] [--only=city,park,...] [--season=summer]
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const DIST_DIR = path.resolve(arg('dist', path.join(ROOT, 'game/dist'))), DIST = path.join(DIST_DIR, 'index.html'); // --dist=DIR: build into / read from DIR
const OUT = path.resolve(arg('out', path.join(ROOT, 'tests/out/maps')));
const ONLY = arg('only', 'city,park,spire,yard,docks,works').split(',');
const SEASON = arg('season', 'summer');
const ZOOM = Number(arg('zoom', '2'));
if (!process.argv.includes('--no-build')) execSync(`npx vite build game --outDir ${JSON.stringify(DIST_DIR)} --emptyOutDir --logLevel warn`, { cwd: ROOT, stdio: 'inherit' });
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 1200, height: 800, deviceScaleFactor: 1 });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.setRequestInterception(true);
page.on('request', (r) => { const u = r.url(); if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) return r.continue(); return r.respond({ status: 200, body: '' }); });
await page.evaluateOnNewDocument((s) => { try { localStorage.clear(); localStorage.setItem('fdeg2.world.quality', '"high"'); localStorage.setItem('fdeg2.settings', JSON.stringify({ season: s, weather: 'clear' })); } catch (e) {} }, SEASON);
await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 30000 });
await sleep(800);

// the scene now showing (City or Zone), its world size in px
const scene = () => page.evaluate(() => {
  const w = window.__world, s = w.mode === 'zone' ? w.zone : w.city, b = s.cameras.main.getBounds();
  return { key: s.scene.key, w: b.width, h: b.height, x: b.x, y: b.y };
});
async function shoot(name) {
  const s = await scene();
  await page.setViewport({ width: Math.ceil(s.w * ZOOM), height: Math.ceil(s.h * ZOOM), deviceScaleFactor: 1 });
  await sleep(700);
  await page.evaluate(async (z) => {
    const w = window.__world, sc = w.mode === 'zone' ? w.zone : w.city, cam = sc.cameras.main;
    w.forceWeather = 'clear'; w.forceNight = 0; sc.refreshWeather?.(); sc.updateDarkness?.(true);
    cam.stopFollow(); cam.setZoom(z); const b = cam.getBounds(); cam.centerOn(b.x + b.width / 2, b.y + b.height / 2);
    const before = new Map(sc.children.list.map(o => [o, [o.x, o.y]]));
    await new Promise(r => setTimeout(r, 600));
    for (const o of sc.children.list) { const p = before.get(o); if (!p || p[0] !== o.x || p[1] !== o.y || o.type === 'ParticleEmitter') o.setVisible?.(false); }
    for (const o of [sc.player, sc.marker, sc.target, sc.fog, ...(sc.birds || []), ...(sc.tram?.parts?.() || [])]) o?.setVisible?.(false);
    for (const p of sc.peds?.list || []) for (const v of Object.values(p)) if (v && v.setVisible && v.scene === sc) v.setVisible(false);
    document.querySelectorAll('#hud, .hud, #minimap, #joy, .rd-guide-pill').forEach(e => { e.style.visibility = 'hidden'; });
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  }, ZOOM);
  await sleep(200);
  const file = path.join(OUT, `${name}.png`);
  await page.screenshot({ path: file });
  console.log('saved', file, `${s.w}x${s.h}`);
  await page.setViewport({ width: 1200, height: 800, deviceScaleFactor: 1 });
  await page.evaluate(() => { const w = window.__world, sc = w.mode === 'zone' ? w.zone : w.city; for (const o of sc.children.list) o.setVisible?.(true); });
  await sleep(300);
}
const waitMode = (m, place) => page.waitForFunction((m, p) => window.__world.mode === m && (!p || window.__world.city?.place === p) && !window.__world.hud?.irisClosed, { timeout: 15000, polling: 100 }, m, place);

if (ONLY.includes('city')) await shoot('city');
for (const id of ['spire', 'yard', 'docks', 'works']) {
  if (!ONLY.includes(id)) continue;
  await page.evaluate((id) => { const c = window.__world.city; c.state = 'city'; c.enterZone(window.__zones.find(z => z.id === id), 'north'); }, id);
  await waitMode('zone'); await sleep(1200);
  await shoot(id);
  await page.evaluate(() => window.__bus.emit('zone:leave', {}));
  await sleep(1500);
  await page.waitForFunction(() => window.__world.mode === 'city', { timeout: 15000 }).catch(() => {});
}
if (ONLY.includes('park')) {
  await page.evaluate(() => { window.__world.city.switchPlace('park', { tram: true }); });
  await waitMode('city', 'park'); await sleep(1500);
  await shoot('park');
}
if (errors.length) console.log('page errors:', errors.slice(0, 5));
await browser.close();
