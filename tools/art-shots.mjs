// Pictures of the outdoor world at the same spots, for judging art before and after (and frame time on the way).
//   node tools/art-shots.mjs --dist=DIR --out=DIR [--only=plaza,park-green] [--season=summer] [--night=0.78]
//                            [--grid=city,park,spire,yard,docks,works] every street and green, square by square (a1, b1...)
//                            [--size=1280x800] [--dpr=2] [--weather=clear] [--perf] [--phone]
import puppeteer from 'puppeteer';
import { mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const has = (k) => process.argv.includes(`--${k}`);
// place, and where to stand in tiles
export const SPOTS = {
  plaza: ['city', 38.5, 27.5], civic: ['city', 34, 13.5], finance: ['city', 12, 14], health: ['city', 57, 32], pond: ['city', 55, 22],
  square: ['city', 23, 33], insurance: ['city', 12, 49], legal: ['city', 60, 49], edge: ['city', 3, 33],
  stop: ['city', 26, 30], northend: ['city', 37, 3], freight: ['park', 10, 35], point: ['park', 56, 39],
  green: ['park', 32, 22], boardwalk: ['park', 34, 41], marina: ['park', 51, 43], parkpond: ['park', 14, 24], campus: ['park', 14, 12],
  spire: ['spire', 20.5, 18], yard: ['yard', 14, 14], docks: ['docks', 20.5, 14], berth: ['docks', 27, 19], works: ['works', 21, 14], stream: ['works', 7, 21],
};
const SIZE = { city: [72, 58], park: [64, 50], spire: [40, 28], yard: [40, 28], docks: [40, 28], works: [40, 28] };
const grid = (process.argv.find(a => a.startsWith('--grid=')) || '').split('=')[1];
if (grid) {
  for (const k of Object.keys(SPOTS)) delete SPOTS[k];
  for (const id of grid.split(',')) { const [w, h] = SIZE[id], nx = Math.ceil(w / 25), ny = Math.ceil(h / 15); for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) SPOTS[`${id}-${'abcdef'[i]}${j + 1}`] = [id, (i + 0.5) * w / nx, (j + 0.5) * h / ny]; }
}
const DIST = path.join(path.resolve(arg('dist', path.join(ROOT, 'game/dist'))), 'index.html');
const OUT = path.resolve(arg('out', path.join(ROOT, 'tests/out/art'))); mkdirSync(OUT, { recursive: true });
const ONLY = arg('only', Object.keys(SPOTS).join(',')).split(',');
const SEASON = arg('season', 'summer'), NIGHT = +arg('night', '0'), WX = arg('weather', 'clear'), TAG = arg('tag', '');
const [VW, VH] = arg('size', has('phone') ? '390x844' : '1280x800').split('x').map(Number), DPR = +arg('dpr', has('phone') ? '2' : '1');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: VW, height: VH, deviceScaleFactor: DPR, isMobile: has('phone'), hasTouch: has('phone') });
const errors = []; page.on('pageerror', (e) => { errors.push(String(e)); console.error('page error', e.stack || e); }); page.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load/.test(m.text())) errors.push(m.text()); });
await page.setRequestInterception(true);
page.on('request', (r) => { const u = r.url(); if (/^(file|data|blob):/.test(u)) return r.continue(); return r.respond({ status: 200, body: '' }); });
await page.evaluateOnNewDocument((s, w, q) => { try { localStorage.clear(); if (q) localStorage.setItem('fdeg2.world.quality', '"high"'); localStorage.setItem('fdeg2.settings', JSON.stringify({ season: s, weather: w })); } catch (e) {} }, SEASON, WX, !has('lite'));
const t0 = Date.now();
await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 60000 });
if (has('perf')) console.log('boot ms', Date.now() - t0);
await page.evaluate((n) => { window.__world.forceNight = n; window.__world.city.updateDarkness(true); }, NIGHT);
await sleep(500);
let at = 'city';
const go = async (place) => {
  if (place === at) return;
  const mode = () => page.waitForFunction((p) => { const w = window.__world; return !w.hud?.irisClosed && (p === 'city' || p === 'park' ? w.mode === 'city' && w.city?.place === p : w.mode === 'zone' && w.zone?.zoneId === p); }, { timeout: 30000, polling: 100 }, place);
  if (at !== 'city' && at !== 'park') { await page.evaluate(() => window.__bus.emit('zone:leave', {})); await sleep(1800); at = 'city'; if (place === 'city') { await mode(); return; } }
  if (place === 'park') await page.evaluate(() => { window.__world.city.switchPlace('park', { tram: true }); });
  else if (place === 'city') await page.evaluate(() => { window.__world.city.switchPlace('city', { hq: true }); });
  else { if (at === 'park') { await page.evaluate(() => { window.__world.city.switchPlace('city', { hq: true }); }); await sleep(1500); } await page.evaluate((id) => { const c = window.__world.city; c.state = 'city'; c.enterZone(window.__zones.find(z => z.id === id), 'north'); }, place); }
  await mode(); at = place; await sleep(1600);
};
for (const [name, [place, x, y]] of Object.entries(SPOTS)) {
  if (!ONLY.includes(name)) continue;
  await go(place);
  const ms = await page.evaluate(async (x, y, perf, hide) => {
    const w = window.__world, s = w.mode === 'zone' ? w.zone : w.city, cam = s.cameras.main;
    s.player.body.reset(x * 16, y * 16); if (s.state) s.state = 'city'; s.updateDarkness?.(true); cam.centerOn(s.player.x, s.player.y - 8);
    document.querySelectorAll('.rd-guide-pill, .toast, #hud .hint').forEach(e => { e.style.visibility = 'hidden'; });
    if (hide) { s.player.setVisible(false); const st = document.createElement('style'); st.textContent = '#hud{visibility:hidden!important}'; document.head.append(st); }
    await new Promise(r => setTimeout(r, 900));
    for (let i = 0; i < 4; i++) await new Promise(r => requestAnimationFrame(r)); // drawn since the move, however slow the machine
    if (!perf) return 0;
    return new Promise((res) => { const t = []; let last = performance.now(); const f = () => { const n = performance.now(); t.push(n - last); last = n; if (t.length < 60) requestAnimationFrame(f); else { t.sort((a, b) => a - b); res(t[30]); } }; requestAnimationFrame(f); });
  }, x, y, has('perf'), !!grid);
  const file = path.join(OUT, `${name}${TAG}.png`);
  await page.screenshot({ path: file });
  console.log(name, has('perf') ? `${ms.toFixed(1)} ms` : '', file);
}
if (errors.length) { console.log('errors:', errors.slice(0, 5)); process.exitCode = 1; }
await browser.close();
