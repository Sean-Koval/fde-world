// Tram test: loads the build and drives the city's tram with a fixed clock (fast, and the same every run).
//   node tests/world/tram.mjs [--no-build]
// It checks that the tram
//   1. keeps going round: it calls at every stop in turn, waits there, and makes laps;
//   2. never runs anyone down: with the player standing on the rails ahead it stops short and waits (ringing
//      its bell), then drives on once they step off;
//   3. never traps anyone: were the player ever inside its outline it would stand still and turn see-through, and the
//      player's walk grid still lets them walk off the rails in every direction (tests/world/infront.mjs walks into it);
//   4. moves on its own in the running game too.
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = path.join(ROOT, 'game/dist/index.html');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
if (!existsSync(DIST)) { console.error('no build at', DIST); process.exit(1); }
let fails = 0;
const check = (ok, msg) => { if (!ok) { fails++; console.error('FAIL', msg); } else console.log('  ok', msg); };

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 800 });
await page.setRequestInterception(true);
page.on('request', (r) => { const u = r.url(); if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) return r.continue(); return r.respond({ status: 200, body: '' }); });
const errors = []; page.on('pageerror', (e) => errors.push(e.message));
await page.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch (e) {} });
await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
await page.waitForFunction(() => window.__world?.city?.tram, { timeout: 20000 });

// 4. first, the running game moves it (before the fixed-clock runs take over)
const s0 = await page.evaluate(() => { const t = window.__world.city.tram; return { s: t.s, visits: t.visits.length }; });
// (until it has, up to 40 s: it waits at a stop for the game's own seconds, and a busy computer draws those slowly)
await page.waitForFunction(s => { const t = window.__world.city.tram; return t.s !== s.s || t.visits.length > s.visits; }, { timeout: 40000, polling: 200 }, s0).catch(() => { /* said below */ });
const s1 = await page.evaluate(() => { const t = window.__world.city.tram; return { s: t.s, visits: t.visits.length }; });
check(s1.s !== s0.s || s1.visits > s0.visits, `the running game moves the tram (along the loop ${s0.s.toFixed(0)} -> ${s1.s.toFixed(0)})`);

const r = await page.evaluate(() => {
  const city = window.__world.city, t = city.tram;
  city.scene?.pause?.(); city.sys?.pause?.(); // the fixed clock below drives it alone
  const far = { x: -5000, y: -5000 }, none = { list: [] }, out = {};
  const run = (secs, player) => { for (let i = 0; i < secs * 30; i++) t.update(1 / 30, player, none); };
  // 1. laps
  const v0 = t.visits.length, l0 = t.laps; let maxGap = 0, gap = 0, moving = 0;
  for (let i = 0; i < 160 * 30; i++) { const before = t.s; t.update(1 / 30, far, none); if (t.s === before) gap += 1 / 30; else { moving++; maxGap = Math.max(maxGap, gap); gap = 0; } }
  out.visits = t.visits.slice(v0); out.laps = t.laps - l0; out.maxGap = maxGap; out.stops = t.stops.map(s => s.id); out.L = t.L;
  // 2. the player on the rails ahead: 70 px in front of it, from every part of the loop. (It used to be tried once, from
  // wherever the clock had left the tram: near a corner, stepping off one row of rails led onto the next.)
  const offRails = (x, y) => t.project(x, y - 3).d > 20;
  const from = (s0) => {
    t.s = s0; t.v = 38; t.dwell = 0; t.stopped = null; t.bellCool = 0; t.heldFor = 0; t.next = t.stops.reduce((b, st, i) => (t.wrap(st.s + 41 - s0) < t.wrap(t.stops[b].s + 41 - s0) ? i : b), 0);
    const ahead = t.pointAt(t.s + 70), me = { x: ahead.x, y: ahead.y + 3 }, r = { s0, closest: Infinity };
    for (let i = 0; i < 10 * 30; i++) { t.update(1 / 30, me, none); const rel = t.relative(me.x, me.y - 3); if (rel !== null) r.closest = Math.min(r.closest, rel); }
    r.v = t.v; r.rang = t.bellCool > 0; const sWait = t.s;
    [me.x, me.y] = [[48, 0], [-48, 0], [0, 48], [0, -48]].map(([dx, dy]) => [me.x + dx, me.y + dy]).find(p => offRails(...p)); run(4, me); // step off the rails, to whichever side is clear of them
    if (t.dwell > 0) { while (t.dwell > 0) run(0.1, me); run(2.5, me); } // a stop just ahead: it calls there first, then goes on
    r.movedOn = t.wrap(t.s - sWait); return r;
  };
  const tries = []; for (let s0 = 0; s0 < t.L; s0 += 23) tries.push(from(s0));
  out.ahead = { n: tries.length, closest: Math.min(...tries.map(r => r.closest)), v: Math.max(...tries.map(r => r.v)), rang: tries.every(r => r.rang), movedOn: Math.min(...tries.map(r => r.movedOn)) };
  // 3. the player inside the tram's outline
  const mid = t.pointAt(t.s - 30), inside = { x: mid.x, y: mid.y + 3 }, sIn = t.s;
  run(5, inside);
  out.inside = { moved: t.wrap(t.s - sIn), alpha: t.cars[0].s.alpha };
  run(1, far);
  out.inside.alphaAfter = t.cars[0].s.alpha;
  // 4. it waits for you: with you on the platform the doors stay open a good while longer, then it goes all the same
  const stay = me => { t.standAt(st.id); t.held = 0; let n = 0; while (t.dwell > 0 && n < 60 * 30) { t.update(1 / 30, me, none); n++; } return n / 30; };
  const st = t.stops[0], pf = st.platform, onIt = { x: (pf.x0 + pf.x1 + 1) * 8, y: (pf.y0 + pf.y1 + 1) * 8 + 3 };
  out.wait = { near: stay(onIt), far: stay(far) };
  // 5. its light: a beam, a tail lamp and the windows on the paving after dark, none of it by day; the engine draws it over the night
  const lights = dark => { window.__world.darkness = dark; t.place(); return t.light.parts().filter(p => p.visible && p.alpha > 0.05).length; };
  t.s = t.stops[0].s; const was = window.__world.darkness;
  out.light = { night: lights(0.78), dusk: lights(0.2), day: lights(0), over: t.light.parts().every(p => p.depth > 9000) };
  window.__world.darkness = was; t.place();
  // and the walk grid lets them off the rails: every rail tile has a walkable neighbour off the rails
  const rails = new Set(city.city.tram.rails.map(([x, y]) => `${x},${y}`)), grid = city.grid;
  let trapped = 0, gridOk = !!grid;
  // (the fenced cutting where the line leaves the map is the tram's alone: nobody walks there)
  const cut = new Set((city.city.tram.cut || []).map(([x, y]) => `${x},${y}`));
  if (grid) for (const [x, y] of city.city.tram.rails) {
    if (cut.has(`${x},${y}`)) continue;
    if (!grid.walkable(x, y)) trapped++;
    else if (![[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !rails.has(`${x + dx},${y + dy}`) && grid.walkable(x + dx, y + dy))) trapped++;
  }
  out.grid = { gridOk, trapped };
  city.scene?.resume?.(); city.sys?.resume?.();
  return out;
});

const want = r.stops;
check(want.length >= 3 && want.length <= 4, `${want.length} stops: ${want.join(', ')}`);
check(want.every(id => r.visits.includes(id)), `in 160 s it calls at every stop (${r.visits.join(' > ')})`);
const order = r.visits.every((id, i) => i === 0 || want.indexOf(id) === (want.indexOf(r.visits[i - 1]) + 1) % want.length);
check(order, 'it calls at the stops in order round the loop');
check(r.laps >= 2, `it makes laps (${r.laps} in 160 s on a ${r.L} px loop)`);
check(r.maxGap < 6, `it never stands still longer than a stop's wait when nobody is in the way (longest ${r.maxGap.toFixed(1)} s)`);
check(r.ahead.closest > 8 && r.ahead.v < 1, `from ${r.ahead.n} places round the loop, with the player on the rails ahead it stops short (front at least ${r.ahead.closest.toFixed(0)} px away, speed ${r.ahead.v.toFixed(1)})`);
check(r.ahead.rang, 'and rings its bell while it waits');
check(r.ahead.movedOn > 20, `once the player steps off it drives on (${r.ahead.movedOn.toFixed(0)} px at least in 4 s)`);
check(r.inside.moved < 0.5 && r.inside.alpha < 1, `with the player inside its outline it stays put and turns see-through (moved ${r.inside.moved.toFixed(1)} px, alpha ${r.inside.alpha})`);
check(r.inside.alphaAfter === 1, 'and turns solid again once they are clear');
check(r.wait.far < 5 && r.wait.near > r.wait.far + 8 && r.wait.near < 25, `it holds its doors for someone on the platform (${r.wait.near.toFixed(1)} s, ${r.wait.far.toFixed(1)} s with nobody there)`);
check(r.light.night >= 4 && !r.light.dusk && !r.light.day && r.light.over, `after dark it lights the rails and the paving, by day it doesn't (${r.light.night}, ${r.light.day} lights)`);
check(r.grid.gridOk && r.grid.trapped === 0, `the walk grid lets the player on and off every rail tile (${r.grid.trapped} trapped)`);
check(errors.length === 0, `no page errors${errors.length ? ': ' + errors.join(' | ') : ''}`);

await browser.close();
console.log(fails ? `FAIL ${fails} problem(s) with the tram` : 'ok   the tram keeps going and never traps or runs anyone down');
process.exit(fails ? 1 : 0);
