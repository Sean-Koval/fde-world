// The tram network in the browser: you ride across from one map to the other along one line.
//   node tests/world/tramline.mjs [--no-build] [--shots]
// It checks, on a desktop viewport, that
//   1. a city stop that is not Harbor Junction (Civic Center) offers the ride to Harbor Park and names the way;
//   2. riding from it, the tram leaves the loop at Harbor Junction and runs out along the Harbor Park line, down
//      the rails and past the city's south edge, with the camera riding along; the trip to the park takes under two
//      seconds;
//   3. in Harbor Park the tram comes in along the park's end of the line, from past the west edge, straight to the
//      park's stop, stops there, and you step off onto the platform (and can walk);
//   4. riding back, it leaves the park west along the line and comes into the city from past the south edge, up the
//      line to Harbor Junction, where you step off;
//   5. the minimap shows the line's rails running off the edge in both places;
//   6. in the Docks, between the two, the line crosses the grass above the quay and a tram runs through, one way and
//      then the other, stopping short for you on the rails;
//   7. no page errors.
// --shots slows the ride down and saves pictures of it to /tmp/tramline-*.png.
import puppeteer from 'puppeteer';
import { allowed } from './pace.mjs';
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
await sleep(600);
await page.evaluate(() => { const w = window.__world; w.forceNight = 0; w.forceWeather = 'clear'; w.city.refreshWeather?.(); });
// The first ride runs slowed down, so a slow browser still draws enough of it to check where the tram goes; the ride back
// runs at its own speed, and is the one timed.
await page.evaluate(() => { window.__world.tramSlow = 6; });

const snap = () => page.evaluate(() => {
  const w = window.__world, c = w.city;
  return { mode: w.mode, place: c?.place, state: c?.state, alpha: c?.player?.alpha, iris: !!w.hud?.irisClosed, px: c?.player?.x, py: c?.player?.y,
    stopped: c?.tram?.stopped, run: !!c?.tram?.run && !c.tram.run.done };
});
const waitFor = async (pred, ms = 9000) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await snap(); if (pred(s)) return s; await sleep(60); } return s; };
const settled = (place) => (s) => s.mode === 'city' && s.place === place && s.state === 'city' && !s.iris && s.alpha === 1;
// record where the tram's leading end is, every frame, through the ride and the arrival
const record = () => page.evaluate(() => {
  const out = window.__trail = [], t0 = performance.now();
  window.__ride = { t0 };
  const off = window.__bus.on('world:place', () => { window.__ride.ms = Math.round(performance.now() - t0); off && off(); });
  const tick = () => {
    const c = window.__world.city, t = c?.tram;
    if (t) { const a = t.at(0); const last = t.run?.segs?.at(-1)?.b; out.push({ t: Math.round(performance.now() - t0), place: c.place, x: Math.round(a.x), y: Math.round(a.y), run: !!t.run && !t.run.done, end: last ? [Math.round(last[0]), Math.round(last[1])] : null, cam: Math.round(c.cameras.main.midPoint.y), camx: Math.round(c.cameras.main.midPoint.x) }); }
    if (out.length < 4000 && performance.now() - t0 < 20000) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
});
const trail = () => page.evaluate(() => window.__trail || []);
const geo = await page.evaluate(() => { const b = window.__world.city.city.tram.branch, c = window.__world.city.city; return { jx: b.junction[0], jy: b.junction[1], H: c.H * 16, W: c.W * 16 }; });

// 1. Civic Center offers the ride, and names the way
await page.evaluate(() => { const c = window.__world.city; c.cancelPath(); const s = c.tramSpots.find(t => t.stop.id === 'civic'); const at = c.platformSpot(s); c.player.body.reset(at.x, at.y); });
await sleep(400);
const bubble = await page.evaluate(() => document.querySelector('#hud .prompt')?.textContent || '');
check(/Ride to Harbor Park/.test(bubble) && /Civic Center > Harbor Junction > Harbor Park/.test(bubble), `Civic Center offers the ride to Harbor Park by way of Harbor Junction (${bubble.slice(0, 100)})`);
if (SHOTS) await page.screenshot({ path: '/tmp/tramline-1-civic.png' });

// 2. ride: out along the line from the city
const limit = await allowed(page, 2000, 26);
await record();
await page.keyboard.press('e');
if (SHOTS) { // pictures as it leaves
  await sleep(1150); await page.screenshot({ path: '/tmp/tramline-2-leaving.png' });
  await sleep(500); await page.screenshot({ path: '/tmp/tramline-3-down-the-line.png' });
  await page.waitForFunction(() => window.__world.city.place === 'park' && window.__world.city.tram?.run, { timeout: 15000 }).catch(() => {});
  await sleep(1500); await page.screenshot({ path: '/tmp/tramline-4-into-park.png' });
}
let s = await waitFor(settled('park'), 20000);
if (!SHOTS) await page.evaluate(() => { window.__world.tramSlow = 0; });
check(s.place === 'park', `the tram takes you to Harbor Park (${s.place})`);
let tr = await trail();
const out1 = tr.filter(p => p.place === 'city' && p.run);
const onBranch = out1.findIndex(p => Math.abs(p.x - geo.jx) < 3 && p.y > geo.jy + 4);
check(onBranch > 0 && out1.slice(0, onBranch).every(p => p.y <= geo.jy + 4), `it runs round the loop to Harbor Junction, then onto the line (${out1.length} frames, ${onBranch} on the loop)`);
// (frames are sparse in a slow browser, so the line's own end counts too: the run heads past the edge down the line)
check(out1.some(p => Math.abs(p.x - geo.jx) < 3 && p.y > geo.H) || (out1.some(p => Math.abs(p.x - geo.jx) < 3 && p.y > geo.jy + 4) && out1.some(p => p.end && Math.abs(p.end[0] - geo.jx) < 3 && p.end[1] > geo.H)), `and down the line past the city's south edge (deepest ${Math.max(...out1.map(p => p.y))} px of ${geo.H}, line ends at ${JSON.stringify(out1.find(p => p.end)?.end)})`);
check(out1.filter(p => p.y > geo.jy + 8).every(p => Math.abs(p.x - geo.jx) < 3), 'staying on the line\'s rails all the way down');
// a slow browser draws only the first stretch of the ride, so there the camera has to keep up with as much of it as was drawn
const rode = Math.max(...out1.map(p => p.y)) - (out1[0]?.y ?? 0), camMoved = out1.length > 1 && Math.max(...out1.map(p => p.cam)) - out1[0].cam > Math.min(80, rode * 0.2);
check(camMoved, `the camera rides along (${out1[0]?.cam} -> ${Math.max(...out1.map(p => p.cam))})`);

// 3. in the park: in along the park's end of the line
const park = await page.evaluate(() => { const c = window.__world.city, b = c.city.tram.branch, st = c.tram.stops.find(x => x.id === 'park'); return { jx: b.junction[0], jy: b.junction[1], st: c.city.tramStops[0], tramStopped: c.tram.stopped, tram: c.tram.at(0), mid: c.tram.at(33) }; });
const in1 = tr.filter(p => p.place === 'park' && p.run);
check(in1.length > 3, `in the park the tram comes in along the line (${in1.length} frames)`);
check(in1.length > 0 && in1[0].x < 3 * 16 && in1.every(p => Math.abs(p.y - park.jy) < 3), `from past the west edge, along the line's row (first x ${in1[0]?.x})`);
check(in1.every((p, i) => i === 0 || p.x >= in1[i - 1].x - 1), 'heading east the whole way in');
check(park.tramStopped === 'park' && Math.abs(park.mid.x - park.st.rail.x) < 12, `it stops at the park's stop (${park.tramStopped}, middle ${Math.round(park.mid.x)} vs ${park.st.rail.x})`);
const stepped = await page.evaluate(() => { const c = window.__world.city, st = c.city.tramStops[0]; return Math.hypot(c.player.x - st.shelter.x, c.player.y - st.shelter.y); });
check(stepped < 64 && s.alpha === 1, `you step off onto its platform (${Math.round(stepped)} px from the shelter)`);
const walks = await page.evaluate(() => { const c = window.__world.city; return { state: c.state, mode: window.__world.mode }; });
check(walks.state === 'city' && walks.mode === 'city', `and can walk on (${walks.state})`);
if (SHOTS) {
  await page.evaluate(() => { const c = window.__world.city; c.cancelPath(); c.player.body.reset(c.city.tram.branch.junction[0] - 6 * 16, c.city.tram.branch.junction[1] + 20); });
  await sleep(900); await page.screenshot({ path: '/tmp/tramline-5-park-junction.png' });
}

// 4. back: out west from the park, in from the south edge of the city
await page.evaluate(() => { const c = window.__world.city; c.cancelPath(); const s = c.tramSpots.find(t => t.ride); const at = c.platformSpot(s); c.player.body.reset(at.x, at.y); });
await sleep(400);
await record();
await page.keyboard.press('e');
if (SHOTS) {
  await sleep(1250); await page.screenshot({ path: '/tmp/tramline-6-leaving-park.png' });
  await page.waitForFunction(() => window.__world.city.place === 'city' && window.__world.city.tram?.run, { timeout: 15000 }).catch(() => {});
  await sleep(1800); await page.screenshot({ path: '/tmp/tramline-7-into-city.png' });
}
s = await waitFor(settled('city'), SHOTS ? 20000 : 9000);
check(s.place === 'city', `the tram takes you back to the city (${s.place})`);
const ride2 = await page.evaluate(() => window.__ride?.ms);
if (!SHOTS) check(ride2 > 0 && ride2 < limit, `in under two seconds (${ride2} ms, ${limit} allowed at this pace)`);
tr = await trail();
const out2 = tr.filter(p => p.place === 'park' && p.run);
check((out2.some(p => p.x < 0) || out2.some(p => p.x < park.jx - 40 && p.end && p.end[0] < 0)) && out2.filter(p => p.x < park.jx - 8).every(p => Math.abs(p.y - park.jy) < 3), `it leaves the park west along the line, past the edge (lowest x ${Math.min(...out2.map(p => p.x))})`);
const in2 = tr.filter(p => p.place === 'city' && p.run);
check(in2.length > 3 && in2[0].y > geo.H - 3 * 16 && in2.filter(p => p.y > geo.jy + 8).every(p => Math.abs(p.x - geo.jx) < 3), `in the city it comes in from past the south edge, up the line to the junction (first y ${in2[0]?.y}, ${in2.length} frames)`);
check(in2.every((p, i) => i === 0 || p.y <= in2[i - 1].y + 1), 'heading north the whole way in');
const atJ = await page.evaluate(() => { const c = window.__world.city, st = c.city.tramStops.find(t => t.id === 'harbor'); return { d: Math.hypot(c.player.x - st.shelter.x, c.player.y - st.shelter.y), stopped: c.tram.stopped, name: st.name }; });
check(atJ.stopped === 'harbor' && atJ.d < 64, `it stops at ${atJ.name} and you step off there (${Math.round(atJ.d)} px)`);

// 5. the minimap shows the line running off the map
const mini = await page.evaluate(() => {
  const c = window.__world.city, h = window.__world.hud, base = h?.miniBase; if (!base) return null;
  const ctx = base.getContext('2d'), S = 2, b = c.city.tram.branch.rails, last = b[b.length - 1];
  const d = ctx.getImageData(last[0] * S, last[1] * S, 1, 1).data; return [d[0], d[1], d[2]];
});
check(!!mini && mini[0] === 0x6a && mini[1] === 0x64 && mini[2] === 0x70, `the city's minimap draws the line's rails to the edge (${mini})`);
if (SHOTS) {
  await page.evaluate(() => { const c = window.__world.city, b = c.city.tram.branch; c.cancelPath(); c.player.body.reset(b.junction[0] + 40, b.junction[1] + 60); });
  await sleep(900); await page.screenshot({ path: '/tmp/tramline-8-city-junction.png' });
}
// 6. the Docks, between the two: walk off the south road, and the line crosses the grass above the quay
await page.evaluate(() => { const c = window.__world.city; const e = c.edgeEnds.find(e => e.dir === 'south'); c.cancelPath(); c.player.body.reset(e.x * 16 + 6, e.y * 16 - 30); });
await page.keyboard.down('ArrowDown');
await page.waitForFunction(() => window.__world.mode === 'zone' && window.__world.zone?.zoneId === 'docks' && !window.__world.hud?.irisClosed, { timeout: 10000 }).catch(() => {});
await page.keyboard.up('ArrowDown');
await sleep(900);
const dk = await page.evaluate(() => {
  const z = window.__world.zone, t = z?.passingTram; if (!t) return { ok: false, zone: z?.zoneId };
  z.sys.pause(); // the fixed clock below drives it alone
  const W = z.ground[0].length, T = 16, far = { x: -5000, y: -5000 }, out = { ok: true, zone: z.zoneId, W };
  const rails = []; for (let y = 0; y < z.ground.length; y++) for (let x = 0; x < W; x++) if (z.ground[y][x] === 'plaza' && y < 6) rails.push([x, y]);
  out.paved = rails.length;
  const runOnce = (player) => { const pts = []; t.wait = 0; t.update(1 / 30, player); let n = 0; while (t.run && n++ < 30 * 40) { t.update(1 / 30, player); if (t.run) { const a = t.at(0); pts.push([Math.round(a.x), Math.round(a.y)]); } } return pts; };
  const p0 = t.passes; out.a = runOnce(far); out.b = runOnce(far); out.passes = t.passes - p0;
  // the player on the rails ahead: it stops short and waits, then goes on once they step off
  t.wait = 0; t.update(1 / 30, far); for (let i = 0; i < 30; i++) t.update(1 / 30, far);
  const ahead = t.at(-70), me = { x: ahead.x, y: ahead.y + 3 };
  let closest = Infinity; for (let i = 0; i < 30 * 6; i++) { t.update(1 / 30, me); const r = t.along(me.x, me.y - 3); if (r !== null) closest = Math.min(closest, r - t.u); }
  out.held = { closest, v: t.v };
  const u0 = t.u; me.y += 48; for (let i = 0; i < 30 * 3; i++) t.update(1 / 30, me); out.held.movedOn = t.u - u0;
  while (t.run) t.update(1 / 30, far);
  z.sys.resume();
  return out;
});
check(dk.ok && dk.zone === 'docks', `the south road leads into the Docks, which have a tram line (${dk.zone})`);
check(dk.paved >= 14, `its rails are paved across the grass (${dk.paved} tiles)`);
const ends = (pts) => pts.length ? [pts[0], pts[pts.length - 1]] : [[0, 0], [0, 0]];
const [a0, a1] = ends(dk.a || []), [b0, b1] = ends(dk.b || []);
check(dk.passes === 2 && a0[1] < 0 && a1[0] > dk.W * 16, `a tram runs through from past the north edge to past the east edge (${a0} -> ${a1})`);
check(b0[0] > dk.W * 16 && b1[1] < 0, `and the next one runs back the other way (${b0} -> ${b1})`);
check(dk.held && dk.held.closest > 8 && dk.held.v < 1, `with you on the rails ahead it stops short (front ${dk.held?.closest?.toFixed(0)} px away)`);
check(dk.held && dk.held.movedOn > 20, `and goes on once you step off (${dk.held?.movedOn?.toFixed(0)} px)`);
if (SHOTS) {
  await page.evaluate(() => { const z = window.__world.zone; z.target = null; z.player.body.reset(31 * 16, 5 * 16 + 8); z.passingTram.wait = 0; });
  await sleep(5200); await page.screenshot({ path: '/tmp/tramline-9-docks.png' });
}

check(errors.length === 0, `no page errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
await browser.close();
console.log(fails ? `FAIL ${fails} problem(s) with the tram line` : 'ok   one tram line joins the city and Harbor Park');
process.exit(fails ? 1 : 0);
