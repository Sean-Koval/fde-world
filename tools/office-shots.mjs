// Pictures of every company's office (the room, its windows and the view round the cutaway), for the interiors pass.
//   node tools/office-shots.mjs [--no-build] [--dist=DIR] [--out=DIR] [--only=id,id] [--size=1280x800] [--dark=0]
// --dist builds into (or, with --no-build, reads from) DIR instead of game/dist, so several people can work at once.
// Opens each company's round, hides the round's panels, waits for the people to settle and saves <id>.png.
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const DIST_DIR = path.resolve(arg('dist', path.join(ROOT, 'game/dist'))), DIST = path.join(DIST_DIR, 'index.html');
const OUT = path.resolve(arg('out', path.join(ROOT, 'tests/out/offices')));
const [VW, VH] = arg('size', '1280x800').split('x').map(Number);
const DARK = Number(arg('dark', '0'));
if (!process.argv.includes('--no-build')) execSync(`npx vite build game --outDir ${JSON.stringify(DIST_DIR)} --emptyOutDir --logLevel warn`, { cwd: ROOT, stdio: 'inherit' });
mkdirSync(OUT, { recursive: true });
const index = JSON.parse(readFileSync(path.join(ROOT, 'game/src/data/index.json'), 'utf8'));
const only = arg('only', '') ? arg('only', '').split(',') : null;
const ids = index.scenarios.map(s => s.id).filter(id => !only || only.includes(id));
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: VW, height: VH });
await page.setRequestInterception(true);
page.on('request', (r) => { const u = r.url(); if (/^(file|data|blob):/.test(u)) return r.continue(); return r.respond({ status: 200, body: '' }); });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.evaluateOnNewDocument(() => { try { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ season: 'summer', weather: 'clear', mode: 'scripted' })); } catch (e) {} });
await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
await page.waitForFunction(() => window.__world?.city?.player, { timeout: 30000 });
await sleep(1500);
for (const id of ids) {
  if (DARK) { await page.evaluate((d) => { window.__world.forceNight = d; window.__world.darkness = d; }, DARK); await sleep(700); }
  await page.evaluate((sid, dark) => {
    window.__bus.emit('round:open', { scenarioId: sid, cast: [{ id: 'a', name: 'Ann A', role: 'Ops lead' }, { id: 'b', name: 'Bo B', role: 'Compliance' }, { id: 'c', name: 'Cy C', role: 'IT' }, { id: 'd', name: 'Di D', role: 'Analyst' }], executive: { id: 'boss', name: 'Pat Boss', role: 'CEO' } });
  }, id, DARK);
  try { await page.waitForFunction(() => window.__world.mode === 'office', { timeout: 15000 }); } catch (e) { console.log('no office for', id, await page.evaluate(() => window.__world.mode)); await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.__world?.city?.player, { timeout: 30000 }); await sleep(1500); continue; }
  await sleep(4500);
  await page.evaluate(() => { for (const el of document.querySelectorAll('body > *:not(canvas):not(#game):not(#app)')) if (!el.querySelector('canvas')) el.style.visibility = 'hidden'; });
  await page.screenshot({ path: path.join(OUT, id + '.png') });
  await page.evaluate(() => { for (const el of document.querySelectorAll('body > *')) el.style.visibility = ''; window.__bus.emit('round:close'); window.__world.director?.toCity?.(); });
  await page.evaluate(() => window.__bus.emit('round:abort'));
  await sleep(600);
  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.__world?.city?.player, { timeout: 30000 });
  await sleep(1500);
  console.log('saved', id);
}
await browser.close();
if (errors.length) console.log('page errors:', errors.slice(0, 3).join(' | '));
