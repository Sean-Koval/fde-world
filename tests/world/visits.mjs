// Townspeople visit businesses: someone walks to a door near the player, goes in, comes out and says a complaint
// about that company's problem in a speech bubble; once the company is fixed they come out happy. The town mood chip
// shows in the city and flashes when the mood rises.
//   node tests/world/visits.mjs [--no-build]
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = path.join(ROOT, 'game/dist/index.html');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
if (!existsSync(DIST)) { console.error('no build at', DIST); process.exit(1); }

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 800 });
await page.setRequestInterception(true);
page.on('request', (r) => { const u = r.url(); if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) return r.continue(); return r.respond({ status: 200, body: '' }); });
const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
await page.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch (e) {} });
await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
await page.waitForFunction(() => window.__world?.city?.visits && window.__world.mode === 'city', { timeout: 20000 });
let failed = false;
const check = (c, msg) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${msg}`); if (!c) failed = true; };

const chip = await page.evaluate(() => { const m = document.querySelector('#hud .mood'); return m ? { text: m.textContent, score: m.dataset.score, shown: getComputedStyle(m).display !== 'none' } : null; });
check(chip && chip.shown && /Grumpy/.test(chip.text) && chip.score === '10', `town mood chip shows Grumpy 10 in a fresh city (${JSON.stringify(chip)})`);

// One visit to a company near a spot we stand on; returns the bubble it produced.
async function visit(verdict) {
  return page.evaluate(async (verdict) => {
    const c = window.__world.city, V = c.visits, wait = (ms) => new Promise(r => setTimeout(r, ms));
    V.next = 1e9; V.inside = [600, 700]; V.lastSaid = 0;
    const lot = c.lots.find(l => l.kind === 'company' && l.id === 'fs-dispute-01') || c.lots.find(l => l.kind === 'company');
    lot.company = { ...lot.company, verdict };
    c.player.body.reset(lot.stand.x + 60, lot.stand.y + 24);
    c.cameras.main.centerOn(lot.stand.x, lot.stand.y);
    await wait(300);
    const before = V.done;
    if (!V.start(c.player, lot)) return { started: false };
    const p = [...V.active][0];
    let wentIn = false; const t0 = performance.now();
    while (performance.now() - t0 < 45000 && V.done === before) { await wait(100); if (p.away && !p.s.visible) wentIn = true; }
    await wait(250);
    const b = [...document.querySelectorAll('#speech .sp-bubble')].find(e => e.dataset.speaker === 'town-visit');
    return { started: true, wentIn, out: V.done > before, visible: p.s.visible, company: lot.company.company,
      bubble: b ? { name: b.querySelector('.sp-name')?.textContent, text: b.querySelector('.sp-text')?.textContent, cls: b.className } : null,
      secs: (performance.now() - t0) / 1000 };
  }, verdict);
}
const a = await visit(null);
check(a.started && a.wentIn && a.out && a.visible, `a townsperson walked to ${a.company}, went in and came back out (${a.secs?.toFixed(1)} s)`);
check(a.bubble && a.bubble.cls.includes('weak') && a.bubble.name.includes(a.company), `before the fix they complain in a bubble: "${a.bubble?.name}: ${a.bubble?.text}"`);
const b = await visit('Hire');
check(b.out && b.bubble && b.bubble.cls.includes('good'), `after a Hire they come out happy: "${b.bubble?.text}"`);

// standing in a visitor's way: they walk round you and still get to the door (they used to give up on the visit)
const blocked = await page.evaluate(async () => {
  const c = window.__world.city, V = c.visits, P = c.peds, wait = (ms) => new Promise(r => setTimeout(r, ms));
  V.next = 1e9; V.inside = [600, 700]; V.lastSaid = 0;
  const lot = c.lots.find(l => l.kind === 'company' && l.id === 'fs-dispute-01') || c.lots.find(l => l.kind === 'company');
  c.player.body.reset(lot.stand.x + 60, lot.stand.y + 24);
  await wait(200);
  const before = V.done;
  // send someone from down the street, so there is a stretch of sidewalk to stand on
  const far = P.list.filter(q => !q.visit && !q.away && q.s.visible).map(q => [q, Math.hypot(q.s.x - lot.door.x, q.s.y - lot.door.y)])
    .filter(([, d]) => d > 140).sort((a, b) => a[1] - b[1]).map(([q]) => q);
  const parked = P.list.filter(q => !far.includes(q) && !q.away); parked.forEach(q => { q.away = true; });
  const started = V.start(c.player, lot);
  parked.forEach(q => { q.away = false; });
  if (!started) return { started: false };
  const p = [...V.active][0];
  let stood = 0, rerouted = 0; const t0 = performance.now();
  const orig = P.reroute.bind(P); P.reroute = (q, pl, a) => { if (q === p) rerouted++; return orig(q, pl, a); };
  while (performance.now() - t0 < 45000 && V.done === before) {
    // step into their way a few times while they are still on the sidewalk
    if (stood < 3 && p.visit && p.path && p.path.length > 2) {
      const [tx, ty] = p.path[0], dx = tx - p.s.x, dy = ty - p.s.y, d = Math.hypot(dx, dy);
      if (d > 12) { c.player.body.reset(p.s.x + dx / d * 10, p.s.y + dy / d * 10); stood++; await wait(1500); continue; }
    }
    await wait(100);
  }
  P.reroute = orig;
  return { started: true, stood, rerouted, out: V.done > before, kept: V.done > before || !!p.visit, secs: (performance.now() - t0) / 1000 };
});
check(blocked.started && blocked.stood >= 1 && blocked.out, `standing in a visitor's way ${blocked.stood}x: they went round and still went in (${blocked.rerouted} reroutes, ${blocked.secs?.toFixed(1)} s)`);

// mood rise: refresh progress from a lower score shows the flash and a toast in the city
const rise = await page.evaluate(async () => {
  const c = window.__world.city; c.moodScore = -1; c.refreshProgress();
  await new Promise(r => setTimeout(r, 300));
  const t = document.querySelector('#hud .toast');
  return { up: document.querySelector('#hud .mood').classList.contains('up'), toast: t && t.classList.contains('show') ? t.textContent : '' };
});
check(rise.up && /town is happier/.test(rise.toast), `a rising mood flashes the chip and says so ("${rise.toast}")`);

// left alone near businesses, visits happen on their own
const auto = await page.evaluate(async () => {
  const c = window.__world.city, V = c.visits; V.next = 500; V.gap = [1500, 2500]; V.inside = [800, 1200];
  const n0 = V.done; await new Promise(r => setTimeout(r, 14000)); return V.done - n0;
});
check(auto >= 1, `visits happen on their own (${auto} in 14 s)`);
// walking among people, someone says something about the town now and then
const gos = await page.evaluate(async () => {
  const c = window.__world.city, V = c.visits; V.next = 1e9; V.gossipT = 0; V.gossipGap = 300; V.gossipEvery = 1500; V.lastSaid = 0; V.lastGossip = 0;
  const g0 = V.gossiped || 0; let seen = '';
  // a bubble from gossip said before this check (during the visits above) can still be on screen: ignore those,
  // and wait for one said now, with the counter moved. Wall time is generous: a busy machine runs the game slow.
  const old = new Set(document.querySelectorAll('#speech .sp-bubble'));
  const t0 = performance.now();
  while (performance.now() - t0 < 40000 && !(seen && (V.gossiped || 0) > g0)) {
    const p = c.peds.list.find(q => !q.away && !q.visit && q.s.visible);
    c.player.body.reset(p.s.x + 24, p.s.y + 2);
    await new Promise(r => setTimeout(r, 400));
    const b = [...document.querySelectorAll('#speech .sp-bubble')].find(e => e.dataset.speaker === 'town-gossip' && !old.has(e));
    if (b) seen = b.textContent;
  }
  return { n: (V.gossiped || 0) - g0, seen };
});
check(gos.n >= 1 && gos.seen, `a passer-by says something about the town ("${gos.seen}")`);
if (errors.length) { console.log('page errors:', errors.slice(0, 3).join(' | ')); failed = true; }
await browser.close();
console.log(failed ? 'FAIL townspeople visits' : 'ok   townspeople visit businesses and the town mood shows');
process.exit(failed ? 1 : 0);
