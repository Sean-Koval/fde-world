// The street as you look at it: beds laid out from their middle, no map stands, doors that swing, a tram that turns
// through a corner instead of flipping, and water that moves at the Spire.   node tests/world/tidy.mjs [--no-build]
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import { buildCity, promTile, LAMPS } from '../../game/src/world/citymap.js';
import { buildPark } from '../../game/src/world/parkmap.js';
import { yardProps } from '../../game/src/world/yardmap.js';
import { worksProps } from '../../game/src/world/worksmap.js';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), DIST = path.join(ROOT, 'game/dist/index.html'), T = 16;
let fails = 0; const check = (ok, msg) => { if (!ok) { fails++; console.error('FAIL', msg); } else console.log('  ok', msg); };
const cos = JSON.parse(readFileSync(path.join(ROOT, 'game/src/data/index.json'), 'utf8')).scenarios;

// ---- the maps
const city = buildCity(cos), park = buildPark(cos), bad = []; let beds = 0;
for (const p of city.promenades) for (const [a, b] of p.runs) {
  const [x0, y0] = promTile(p, a, 1), h = p.axis === 'h', n = b - a + 1; if (!city.ground[y0][x0].startsWith('grass')) continue;
  const mid = (h ? x0 : y0) * T + n * T / 2, into = city.props.filter(q => (LAMPS.has(q.name) || q.name === 'bush' || /^tree_round/.test(q.name)) && (h ? q.y > y0 * T && q.y <= (y0 + 1) * T && q.x > x0 * T && q.x < (x0 + n) * T : q.x > x0 * T && q.x < (x0 + 1) * T && q.y > y0 * T && q.y < (y0 + n) * T + 4)); beds++;
  const at = into.map(q => ({ name: q.name, d: (h ? q.x : q.y) - mid, off: Math.abs(h ? 0 : q.x - (x0 * T + 8)) }));
  for (const q of at) if (q.off > 0.6 || !at.some(r => r.name === q.name && Math.abs(r.d + q.d - (h ? 0 : 2 * (LAMPS.has(q.name) ? 2 : q.name === 'bush' ? 3 : 1.5))) < 3.2)) bad.push(`${q.name} in ${p.id}:${a}, ${q.d.toFixed(1)} px off the middle`);
}
check(beds > 25 && !bad.length, `all ${beds} beds are the same on both sides of their middle${bad.length ? ': ' + bad.join('; ') : ''}`);
const stands = [['city', city.props], ['park', park.props], ['yard', yardProps()], ['works', worksProps()]].filter(([, l]) => l.some(q => q.name === 'wayfinder')).map(([k]) => k);
check(!stands.length, `no map stands anywhere${stands.length ? ' but ' + stands : ''}`);
check(city.squares.filter(s => s.feature === 'mosaic').every(s => !city.props.some(q => q.x > s.c * T && q.x < (s.c + 3) * T && q.y > s.r * T && q.y < (s.r + 3) * T)), 'nothing stands on the mosaics');
const lamps = city.props.filter(q => LAMPS.has(q.name)).length; check(lamps >= 14, `the city still has its lamps (${lamps})`);
{ const g = park.props.filter(q => ['lamp', 'bench', 'bench_n', 'cafe_table', 'flower_bed', 'bin'].includes(q.name) && q.x > 23 * T && q.x < 41 * T && q.y > 17 * T && q.y < 28 * T), one = g.filter(q => !g.some(r => r.name === q.name && Math.abs(r.x + q.x - 1024) < 1.5 && Math.abs(r.y - q.y) < 1.5));
  check(g.length > 12 && !one.length, `the green has the same on both sides of the statue${one.length ? ': alone ' + one.map(q => q.name) : ''}`); }

// ---- the game
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage(); await page.setViewport({ width: 900, height: 700 });
const errors = []; page.on('pageerror', e => errors.push(e.message));
await page.setRequestInterception(true); page.on('request', r => /^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' }));
await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 40000 });
const turn = await page.evaluate(() => {
  const c = window.__world.city, t = c.tram, far = { x: -5000, y: -5000 }; c.sys.pause(); let jump = 0, swing = 0, was = null, frames = new Set();
  for (let i = 0; i < 60 * 120; i++) {
    t.update(1 / 60, far, { list: [] });
    const now = t.cars.map(q => ({ ...q.pose }));
    if (was) now.forEach((q, k) => { jump = Math.max(jump, Math.hypot(q.x - was[k].x, q.y - was[k].y)); let d = Math.abs(q.deg - was[k].deg); swing = Math.max(swing, Math.min(d, 360 - d)); });
    was = now; t.cars.forEach(q => frames.add(q.name));
  }
  c.sys.resume(); return { jump, swing, frames: frames.size, laps: t.laps };
});
check(turn.laps >= 1 && turn.swing < 6 && turn.jump < 2, `round the loop no car turns more than ${turn.swing.toFixed(1)} degrees or moves more than ${turn.jump.toFixed(2)} px in a frame`);
check(turn.frames >= 60, `and it is drawn at every angle between (${turn.frames} pictures)`);
for (const place of ['city', 'park']) {
  if (place === 'park') { await page.evaluate(() => window.__world.city.switchPlace('park', { hq: true })); await page.waitForFunction(() => window.__world.city?.place === 'park' && window.__world.mode === 'city', { timeout: 20000 }); await new Promise(r => setTimeout(r, 600)); }
  const doors = await page.evaluate(async () => {
    const c = window.__world.city, V = c.visits || c.townVisits, out = [];
    const lots = c.lots.filter(l => l.vol && l.company);
    for (const lot of lots) V.goIn({ visit: { lot }, s: c.add.image(-99, -99, 'fx_glow') }); // a visitor goes in, and the door shuts behind them
    for (let i = 0; i < 100 && lots.some(l => l.swing.k > 0 || i < 12); i++) await new Promise(r => setTimeout(r, 100));
    for (const lot of lots) {
      const s = lot.swing; s.set(0);
      const seen = []; s.open(180); for (let i = 0; i < 40 && s.k < 1; i++) { await new Promise(r => requestAnimationFrame(r)); seen.push(s.k); } const over = c.fronts.find(f => f.x0 === lot.left && f.y0 === lot.top).strips.filter(q => q.x0 < lot.opening.x + lot.opening.w && q.x1 > lot.opening.x).every(q => q.depth < lot.doorFx.depth);
      out.push({ id: lot.id, ok: s.leaves.length > 0 && s.k === 1 && over && lot.doorFx.visible && seen.every((k, i) => !i || k >= seen[i - 1]) }); s.set(0); if (lot.doorFx.visible) out.at(-1).ok = false;
    }
    return out;
  });
  check(doors.length > 7 && doors.every(d => d.ok), `${place}: ${doors.length} doors swing open in front of their own wall${doors.some(d => !d.ok) ? ', not ' + doors.filter(d => !d.ok).map(d => d.id) : ''}`);
}
await page.evaluate(() => { const w = window.__world; w.forceSeason = 'summer'; w.forceWeather = 'clear'; window.__bus.emit('zone:enter', { id: 'spire' }); });
await page.waitForFunction(() => window.__world.mode === 'zone' && window.__world.zone?.player && !window.__world.hud.irisClosed, { timeout: 60000 }); await new Promise(r => setTimeout(r, 800));
const wet = await page.evaluate(async () => {
  const z = window.__world.zone, cam = z.cameras.main, R = z.game.renderer, wait = n => new Promise(r => { const f = () => (n-- ? requestAnimationFrame(f) : r()); f(); }), out = {};
  const shot = (x, y, w, h) => new Promise(r => R.snapshotArea(Math.round((x - cam.worldView.x) * cam.zoom), Math.round((y - cam.worldView.y) * cam.zoom), Math.round(w * cam.zoom), Math.round(h * cam.zoom), im => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); r(g.getImageData(0, 0, c.width, c.height).data); }));
  for (const [k, x, y, w, h] of [['pool', 80, 385, 60, 30], ['stream', 82, 190, 28, 24], ['fall', 82, 246, 28, 18]]) {
    cam.stopFollow(); cam.centerOn(x + w / 2, y + h / 2); await wait(4); const a = await shot(x, y, w, h); await new Promise(r => setTimeout(r, 500)); const b = await shot(x, y, w, h); let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 24) n++; out[k] = Math.round(n / (a.length / 4) * 100);
  }
  return out;
});
check(wet.pool > 8 && wet.stream > 8 && wet.fall > 8, `at the Spire the water moves: ${JSON.stringify(wet)} percent of it changes in half a second`);
check(!errors.length, `no page errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
await browser.close(); console.log(fails ? `FAIL ${fails} problem(s)` : 'ok   the street is tidy'); process.exit(fails ? 1 : 0);
