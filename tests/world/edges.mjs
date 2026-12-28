// Walking across the map edges in the browser, as a player: every way off the city leads into its side area on that
// area's one path and back out onto the same road end; the Docks' east path and Harbor Park's boardwalk lead into
// each other row for row; and you can't walk out along the tram's rails, in the city, the Docks or the park.
//   node tests/world/edges.mjs [--no-build] [--shots]
// --shots saves the last frame before each edge and the first after, side by side (needs Python's PIL), to
// /tmp/edges-*.png.
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { WALKS, RAILS } from '../../game/src/world/edges.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = path.join(ROOT, 'game/dist/index.html');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
if (!existsSync(DIST)) { console.error('no build at', DIST); process.exit(1); }
const SHOTS = process.argv.includes('--shots');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const T = 16;

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 800 });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error' && !/net::|Failed to load resource|fonts\.g/.test(m.text())) errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.setRequestInterception(true);
page.on('request', (r) => { const u = r.url(); if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) return r.continue(); return r.respond({ status: 200, body: '' }); });
await page.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch (e) {} });
await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 30000 });
await sleep(800);
await page.evaluate(() => { const w = window.__world; w.forceNight = 0; w.forceWeather = 'clear'; w.city.refreshWeather?.(); for (const b of document.querySelectorAll('button')) if (/I'll explore/.test(b.textContent)) b.click(); });
if (SHOTS) await page.addStyleTag({ content: '#hud{visibility:hidden !important}' });

const KEY = { north: 'ArrowUp', south: 'ArrowDown', west: 'ArrowLeft', east: 'ArrowRight' };
const BACK = { north: 'south', south: 'north', west: 'east', east: 'west' };
const where = () => page.evaluate(() => {
  const w = window.__world, z = w.zone, c = w.city;
  if (w.mode === 'zone' && z?.player) return { map: z.zoneId, x: z.player.x, y: z.player.y, mode: w.mode, iris: !!w.hud?.irisClosed };
  return { map: c?.place, x: c?.player?.x, y: c?.player?.y, mode: w.mode, iris: !!w.hud?.irisClosed };
});
const waitMap = async (map, ms = 10000) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await where(); if (s.map === map && !s.iris && (s.mode === 'zone' || s.mode === 'city')) return s; await sleep(60); } return s; };
// stand at (tx, ty) on the map you're on
const standAt = (tx, ty) => page.evaluate((tx, ty) => { const w = window.__world; if (w.mode === 'zone') { const z = w.zone; z.target = null; z.player.body.reset(tx * 16 + 8, ty * 16 + 10); } else { const c = w.city; c.cancelPath(); c.player.body.reset(tx * 16 + 8, ty * 16 + 10); } }, tx, ty);
// tile just inside an edge, on a span
const inside = (side, at, w, h) => side === 'north' ? [at, 1] : side === 'south' ? [at, h - 2] : side === 'west' ? [1, at] : [w - 2, at];
const sizeOf = (m) => m === 'city' ? [72, 58] : m === 'park' ? [64, 50] : [40, 28];
let shotN = 0;
const shot = async (name) => { if (!SHOTS) return null; const f = `/tmp/edges-raw-${++shotN}-${name}.png`; await page.screenshot({ path: f }); return f; };
const pairs = [];

// Walk off `from` (a walk end) and check you come in on the other end's span, on the other map.
async function cross(w, fromEnd, toEnd) {
  const mid = Math.round((fromEnd.span[0] + fromEnd.span[1]) / 2);
  const [tx, ty] = inside(fromEnd.side, mid, ...sizeOf(fromEnd.map));
  await standAt(tx, ty); await sleep(700);
  const before = await shot(`${w.id}-${fromEnd.map}-out`);
  await page.keyboard.down(KEY[fromEnd.side]);
  const s = await waitMap(toEnd.map);
  await page.keyboard.up(KEY[fromEnd.side]);
  await sleep(500);
  const after = await shot(`${w.id}-${toEnd.map}-in`);
  if (before && after) pairs.push({ name: `${fromEnd.map}-to-${toEnd.map}`, before, after, side: fromEnd.side });
  const at = await where();
  const pos = toEnd.side === 'north' || toEnd.side === 'south' ? at.x / T : (at.y - 3) / T;
  check(at.map === toEnd.map, `${w.id}: off ${fromEnd.map}'s ${fromEnd.side} edge you come into ${toEnd.map} (${at.map})`);
  check(pos >= toEnd.span[0] - 0.6 && pos <= toEnd.span[1] + 1.6, `${w.id}: on its path, on the ${toEnd.side} edge's ${toEnd.span.join('-')} (${pos.toFixed(1)})`);
  // and you walk straight on in: nothing stands in your way for the first few tiles (once the scene takes keys)
  await sleep(1400);
  // Walk for 1.5 s of game steps, not wall time. After a frame slower than 200 ms (the software renderer here, loading
  // a map) Phaser moves the game on by at most 1/60 s a frame for the next 120 frames, whatever the clock says, so add up
  // the steps the game really took, from the moment the key reaches the page: on a loaded machine frames slip by between
  // starting the count and the key landing, and the player hasn't been told to walk in those.
  const k = KEY[BACK[toEnd.side]], p0 = await where();
  await page.evaluate(() => { const s = window.__world.mode === 'zone' ? window.__world.zone : window.__world.city; window.__steps = 0; let down = false; window.addEventListener('keydown', () => { down = true; }, { once: true, capture: true }); const f = (t, d) => { if (down) window.__steps += d; }; s.events.on('postupdate', f); window.__stepsOff = () => s.events.off('postupdate', f); });
  await page.keyboard.down(k);
  for (let t = 0; t < 30000; t += 50) { await sleep(50); if (await page.evaluate(() => window.__steps) >= 1500) break; }
  await page.keyboard.up(k); await page.evaluate(() => window.__stepsOff());
  const p1 = await where(), went = Math.hypot(p1.x - p0.x, p1.y - p0.y) / T;
  check(p1.map === toEnd.map && went >= 4, `${w.id}: walking straight on into ${toEnd.map}, nothing blocks you (${went.toFixed(1)} tiles in 1.5 s of game steps, from ${(p0.x / T).toFixed(1)},${(p0.y / T).toFixed(1)} to ${(p1.x / T).toFixed(1)},${(p1.y / T).toFixed(1)})`);
  await standAt(Math.floor(p0.x / T), Math.floor(p0.y / T)); // back where you came in, for the way back
  await sleep(1300); // the edge cools down after you arrive
}

for (const w of WALKS) {
  // get to the start: the city, or (for the Docks' east path) the Docks by way of the city
  if (w.a.map === 'docks') {
    const dw = WALKS.find(x => x.b.map === 'docks');
    if ((await where()).map !== 'docks') await cross(dw, dw.a, dw.b);
  } else {
    const here = (await where()).map;
    if (here === 'park') { const pw = WALKS.find(x => x.id === 'docks-park'); await cross(pw, pw.b, pw.a); }
    const now = (await where()).map;
    if (now !== 'city') { const back = WALKS.find(x => x.b.map === now); if (back) await cross(back, back.b, back.a); }
  }
  await cross(w, w.a, w.b);   // there
  await cross(w, w.b, w.a);   // and back
}

// no way out along the rails
const railShots = {};
async function stuckOn(map, tx, ty, side, label, railShot) {
  await standAt(tx, ty); await sleep(500);
  if (railShot) { await sleep(400); railShots[railShot] = await shot(`rail-${railShot}`); }
  await page.keyboard.down(KEY[side]); await sleep(1800); await page.keyboard.up(KEY[side]);
  const s = await where();
  check(s.map === map, `${label}: walking toward the edge there keeps you in ${map} (${s.map})`);
}
{
  const here = (await where()).map;
  if (here === 'park') { const pw = WALKS.find(x => x.id === 'docks-park'); await cross(pw, pw.b, pw.a); }
  const now = (await where()).map;
  if (now !== 'city') { const back = WALKS.find(x => x.b.map === now); if (back) await cross(back, back.b, back.a); }
}
const cr = RAILS.find(r => r.id === 'line-city-docks');
await stuckOn('city', cr.a.at, 51, 'south', 'city', 'city-south');
// and the road ends that don't lead anywhere are shut: walking off them keeps you in the city
for (const [tx, ty, side] of [[23, 3, 'north'], [48, 52, 'south'], [3, 14, 'west'], [68, 50, 'east']]) await stuckOn('city', tx, ty, side, `city's shut ${side} road end`);
const dw = WALKS.find(x => x.b.map === 'docks');
await cross(dw, dw.a, dw.b);
await stuckOn('docks', cr.b.at, 3, 'north', 'docks (north)', 'docks-north');
await stuckOn('docks', 36, 2, 'east', 'docks (east)', 'docks-east');
const pw = WALKS.find(x => x.id === 'docks-park');
await cross(pw, pw.a, pw.b);
await stuckOn('park', 3, 29, 'west', 'park', 'park-west');
check(errors.length === 0, `no page errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
await browser.close();

if (SHOTS) {
  if (railShots['city-south'] && railShots['docks-north']) pairs.push({ name: 'rails-city-to-docks', before: railShots['city-south'], after: railShots['docks-north'], side: 'south' });
  if (railShots['docks-east'] && railShots['park-west']) pairs.push({ name: 'rails-docks-to-park', before: railShots['docks-east'], after: railShots['park-west'], side: 'east' });
}
if (SHOTS && pairs.length) {
  const py = `
import json, sys
from PIL import Image
for p in json.loads(sys.argv[1]):
    a, b = Image.open(p['before']).convert('RGB'), Image.open(p['after']).convert('RGB')
    if p['side'] in ('north', 'south'):
        out = Image.new('RGB', (a.width, a.height + b.height + 8), (11, 12, 20))
        top, bot = (b, a) if p['side'] == 'north' else (a, b)
        out.paste(top, (0, 0)); out.paste(bot, (0, top.height + 8))
    else:
        out = Image.new('RGB', (a.width + b.width + 8, a.height), (11, 12, 20))
        left, right = (b, a) if p['side'] == 'west' else (a, b)
        out.paste(left, (0, 0)); out.paste(right, (left.width + 8, 0))
    out.thumbnail((1600, 1600)); out.save('/tmp/edges-' + p['name'] + '.png')
`;
  const { writeFileSync, mkdtempSync } = await import('node:fs');
  const dir = mkdtempSync('/tmp/edges-py-'), script = path.join(dir, 'pairs.py'), data = path.join(dir, 'pairs.json');
  writeFileSync(script, py.replace("json.loads(sys.argv[1])", "json.load(open(sys.argv[1]))")); writeFileSync(data, JSON.stringify(pairs));
  try { execSync(`python3 -I ${script} ${data}`, { stdio: 'inherit' }); console.log(`saved ${pairs.length} side-by-side pictures to /tmp/edges-*.png`); } catch (e) { console.log('no side-by-side pictures (PIL missing?)'); }
}
console.log(fails ? `FAIL ${fails} problem(s) crossing the map edges` : 'ok   every way across a map edge comes out where it should');
process.exit(fails ? 1 : 0);
