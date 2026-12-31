// People on the street keep moving: loads the build, stands the player on a sidewalk and checks that
// (1) people walking straight at the standing player get round them or turn back within a few seconds,
// (2) nobody with somewhere to go stands still for long, and (3) people don't gather round the player.
//   node tests/world/peds.mjs [--no-build] [--seconds 30]
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = path.join(ROOT, 'game/dist/index.html');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
if (!existsSync(DIST)) { console.error('no build at', DIST); process.exit(1); }
const si = process.argv.indexOf('--seconds');
const SECONDS = si > 0 ? Number(process.argv[si + 1]) : 30;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const browser = await puppeteer.launch({ headless: true, protocolTimeout: 600000, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 800 });
await page.setRequestInterception(true);
page.on('request', (r) => { const u = r.url(); if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) return r.continue(); return r.respond({ status: 200, body: '' }); });
const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
await page.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch (e) {} });
await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
await page.waitForFunction(() => window.__world?.city?.peds?.list?.length, { timeout: 20000 });
let failed = false;

// Stand on the south walking lane of the top promenade, in front of block A: tile 10, row 17.
const PX = 10 * 16 + 8, PY = 17 * 16 + 12;
await page.evaluate((x, y) => { const c = window.__world.city; c.player.body.reset(x, y); }, PX, PY);
await sleep(500);

// 1. send people straight through the standing player, from both sides, and see that each gets by
const trials = await page.evaluate(async (x, y) => {
  const c = window.__world.city, out = [];
  // Hold business visits during the trials: a visit can take a test walker mid-walk and send it to a door,
  // so it never reaches the player (seen as "never"). Use people on the street with no errand and no outing with a friend.
  const nextVisit = c.visits ? c.visits.next : null;
  if (c.visits) c.visits.next = 1e12;
  const peds = c.peds.list.filter(p => !p.away && !p.visit && !p.activity && p.s.visible).slice(0, 4);
  if (c.peds.__clock == null) { const up = c.peds.update.bind(c.peds); c.peds.__clock = 0; c.peds.update = (dt, pl) => { c.peds.__clock += dt; return up(dt, pl); }; }
  const wait = (ms) => new Promise(r => setTimeout(r, ms));
  for (let k = 0; k < peds.length; k++) {
    const p = peds[k], from = k % 2 ? 1 : -1;
    p.s.x = x + from * 56; p.s.y = y; p.path = [[x - from * 56, y]]; p.goal = null; p.wait = 0; p.held = 0; p.stall = 0; p.cx = p.s.x; p.cy = p.s.y;
    p.dodge = 0; p.passing = 0; p.blocked = 0; p.onArrive = null; p.dest = null;
    // time from reaching the player (blocked) until they are past or have turned and walked off
    // timed on the people's own clock (the time steps their update is given): a busy machine slows the
    // whole game down, which says nothing about how people walk round the player
    // the trial also ends on the people's clock (12 s of game time), with a generous wall-clock cap: under a
    // full test run frames can come ten times slower than real time, and 24 s of wall clock was ~2 s of game
    let reached = null, freed = null, minD = 1e9; const t0 = performance.now(), now = () => c.peds.__clock * 1000, g0 = now();
    while (now() - g0 < 12000 && performance.now() - t0 < 60000) {
      await wait(100);
      const d = Math.hypot(p.s.x - c.player.x, p.s.y - c.player.y); minD = Math.min(minD, d);
      if (reached === null && d < 24) reached = now();
      const passed = from < 0 ? p.s.x > c.player.x + 16 : p.s.x < c.player.x - 16;
      if (reached !== null && (passed || d > minD + 16)) { freed = (now() - reached) / 1000; break; }
    }
    out.push(freed);
  }
  if (c.visits) c.visits.next = nextVisit;
  return out;
}, PX, PY);
if (trials.length < 4) failed = true;
for (const t of trials) if (t === null || t > 5) failed = true;
console.log(`people walking into the standing player got by or turned back within: ${trials.map(t => t === null ? 'never' : t.toFixed(1) + ' s').join(', ')}`);

// 2 and 3. let the street run with the player standing still
await page.evaluate(() => {
  const c = window.__world.city;
  window.__pd = { longest: 0, near: [], clumps: 0, samples: 0, since: new Map(), rails: new Map(), tramWait: 0 };
  const tick = () => {
    const now = c.peds.__clock * 1000, P = window.__pd;   // the people's own clock, as in part 1
    // waiting beside the rails until the tram has gone is what they should do: it counts apart, and only up to 12 s
    const forTram = (p) => { const [x, y] = p.path[0] || [p.s.x, p.s.y], d = Math.hypot(x - p.s.x, y - p.s.y) || 1;
      return !!c.tram?.hits(p.s.x + (x - p.s.x) / d * 2 - 5, p.s.y + (y - p.s.y) / d * 2 - 7, 10, 6); };
    c.peds.list.forEach((p, i) => {
      const s = P.since.get(i);
      if (!p.path) { P.since.delete(i); P.rails.delete(i); return; }
      if (forTram(p)) {
        if (!P.rails.has(i)) P.rails.set(i, now);
        P.tramWait = Math.max(P.tramWait, (now - P.rails.get(i)) / 1000); P.since.delete(i); return;
      }
      P.rails.delete(i);
      if (!s || Math.hypot(p.s.x - s.x, p.s.y - s.y) > 6) { P.since.set(i, { x: p.s.x, y: p.s.y, t: now }); return; }
      P.longest = Math.max(P.longest, (now - s.t) / 1000);
    });
    requestAnimationFrame(tick);
  };
  tick();
  setInterval(() => {
    const P = window.__pd, L = c.peds.list;
    P.samples++;
    P.near.push(L.filter(p => Math.hypot(p.s.x - c.player.x, p.s.y - c.player.y) < 28).length);
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++)
      if (!L[i].path && !L[j].path && Math.hypot(L[i].s.x - L[j].s.x, L[i].s.y - L[j].s.y) < 8) P.clumps++;
  }, 500);
});
await sleep(SECONDS * 1000);
const r = await page.evaluate(() => { const P = window.__pd; const near = P.near.slice().sort((a, b) => a - b); return { longest: P.longest, tramWait: P.tramWait, nearMax: near[near.length - 1], nearP90: near[Math.floor(near.length * 0.9)], clumps: P.clumps, samples: P.samples, count: window.__world.city.peds.list.length }; });
console.log(`${r.count} people over ${SECONDS} s: longest standstill with somewhere to go ${r.longest.toFixed(1)} s, waiting for the tram ${r.tramWait.toFixed(1)} s; people within 2 tiles of the standing player: most ${r.nearMax}, usually at most ${r.nearP90}; ${r.clumps} times two people stood on the same spot (${r.samples} looks)`);
if (r.longest > 3.5 || r.tramWait > 12 || r.nearP90 > 2 || r.nearMax > 3 || r.clumps > r.samples * 0.1) failed = true;
if (errors.length) { console.log('page errors:', errors.slice(0, 3).join(' | ')); failed = true; }
await browser.close();
console.log(failed ? 'FAIL people on the street get stuck or bunch up' : 'ok   people on the street keep moving');
process.exit(failed ? 1 : 0);
