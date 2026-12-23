// Doors in the game: for every building the doorway animation covers the door as drawn, standing at a door
// shows the whole door on screen, and walking in takes you up to the drawn door (up the steps at the bank and
// the law firm) with the doorway opening there, not on the steps below it. Desktop and phone.
//   node tests/world/doors.mjs [--no-build] [--shots]
import puppeteer from 'puppeteer';
import { sizes } from '../sizes.mjs';
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = path.join(ROOT, 'game/dist/index.html');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
if (!existsSync(DIST)) { console.error('no build at', DIST); process.exit(1); }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const SHOTS = process.argv.includes('--shots');
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const vp of sizes([{ name: 'desktop', width: 1280, height: 800 }, { name: 'phone', width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }])) {
  console.log(`--- ${vp.name}`);
  const page = await browser.newPage();
  await page.setViewport(vp);
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/net::|Failed to load resource|fonts\.g/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.setRequestInterception(true);
  page.on('request', (r) => { const u = r.url(); if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) return r.continue(); return r.respond({ status: 200, body: '' }); });
  await page.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch (e) {} });
  await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 20000 });
  await sleep(600);

  // 1. every doorway animation sits on its drawn door
  const lots = await page.evaluate(() => window.__world.city.lots.map(l => {
    const fx = l.doorFx, b = fx.getBounds();
    return { id: l.id || l.kind, style: l.style, op: l.opening, fx: { x: b.x, y: b.y, w: b.width, h: b.height }, left: l.left, top: l.top, w: l.w, h: l.h, door: l.door, stand: l.stand };
  }));
  check(lots.length >= 15, `${lots.length} buildings`);
  for (const l of lots) {
    const o = l.op;
    if (!o) { check(false, `${l.id}: knows where its door is drawn`); continue; }
    const inside = l.fx.x >= o.x - 0.5 && l.fx.x + l.fx.w <= o.x + o.w + 0.5 && l.fx.y >= o.y - 0.5 && l.fx.y + l.fx.h <= o.y + o.h + 0.5;
    const covers = l.fx.w >= o.w - 3 && l.fx.h >= o.h - 2;
    check(inside && covers, `${l.id}: the doorway animation covers the drawn door (fx ${[l.fx.x, l.fx.y, l.fx.w, l.fx.h].map(Math.round)}, door ${[o.x, o.y, o.w, o.h]})`);
    check(o.y + o.h <= l.top + l.h - 3, `${l.id}: the door stands on a step, not cut off by the building's bottom edge`);
  }
  // 2. standing at each door, the whole door is on screen
  let offscreen = [];
  for (const l of lots) {
    const r = await page.evaluate(async (l) => {
      const c = window.__world.city, cam = c.cameras.main; c.cancelPath(); c.player.body.reset(l.stand.x, l.stand.y);
      cam.centerOn(l.stand.x, l.stand.y); cam.preRender(); const v = cam.worldView, o = l.op;
      return { in: o.x >= v.x && o.y >= v.y && o.x + o.w <= v.x + v.width && o.y + o.h <= v.y + v.height, v: [v.x, v.y, v.width, v.height].map(Math.round) };
    }, l);
    if (!r.in) offscreen.push(`${l.id} (view ${r.v})`);
  }
  check(!offscreen.length, `standing at any door shows the whole door on screen${offscreen.length ? ': ' + offscreen.join(', ') : ''}`);

  // 3. walking in at a building with steps: you go up to the drawn door and the doorway opens there
  // (each business has its own building now: the bank's, the brownstone's and the county hall's doors are up steps)
  for (const style of ['co_harborview', 'co_ashbykerr', 'co_pellcounty', 'co_brightwater']) {
    const l = lots.find(x => x.style === style); if (!l) { check(false, `found a ${style}`); continue; }
    await page.evaluate((id) => { const c = window.__world.city, lot = c.lots.find(x => (x.id || x.kind) === id); c.cancelPath(); c.player.body.reset(lot.stand.x, lot.stand.y); c.cameras.main.centerOn(lot.stand.x, lot.stand.y); }, l.id);
    await sleep(300);
    // stop the round from opening, so we can look at the doorway as you step in
    await page.evaluate((id) => {
      const c = window.__world.city, lot = c.lots.find(x => (x.id || x.kind) === id);
      window.__doorsTest = { lot: id };
      const iris = window.__world.hud.iris; window.__world.hud.iris = () => new Promise(() => {}); window.__doorsTest.iris = iris;
      c.enterDoor(lot);
    }, l.id);
    // slow machines take their time over the steps: wait until you stand still in the doorway
    await page.waitForFunction((id) => { const c = window.__world.city, l = c.lots.find(x => (x.id || x.kind) === id), p = c.player, t = window.__doorsTest, still = t.y === p.y && t.x === p.x; t.x = p.x; t.y = p.y; return still && l.doorFx.visible && l.doorFx.alpha > 0.5 && p.y < l.stand.y - 4; }, { timeout: 9000, polling: 250 }, l.id).catch(() => {});
    const st = await page.evaluate((id) => {
      const c = window.__world.city, lot = c.lots.find(x => (x.id || x.kind) === id), p = c.player, b = lot.doorFx.getBounds();
      return { px: p.x, py: p.y, pDepth: p.depth, depth: lot.depth, fxVis: lot.doorFx.visible && lot.doorFx.alpha > 0.5, fx: { x: b.x, y: b.y, w: b.width, h: b.height }, hidden: c.occ.hiddenBy };
    }, l.id);
    const o = l.op;
    if (SHOTS) await page.screenshot({ path: `/tmp/doors-${vp.name}-${style}.png` });
    check(st.fxVis && Math.abs(st.fx.y + st.fx.h - (o.y + o.h)) <= 1, `${l.id} (${style}): the doorway opens at the bottom of the drawn door (fx bottom ${Math.round(st.fx.y + st.fx.h)}, door bottom ${o.y + o.h}, ground ${l.door.y})`);
    check(Math.abs(st.px - (o.x + o.w / 2)) <= 1 && st.py >= o.y + o.h && st.py <= Math.max(o.y + o.h, st.depth) + 3, `${l.id}: you walk up to the drawn door (feet ${Math.round(st.px)},${Math.round(st.py)}, door bottom ${o.y + o.h})`);
    check(st.hidden === null, `${l.id}: stepping in never hides you behind the building (${st.hidden})`);
    await page.evaluate((id) => {
      const c = window.__world.city; window.__world.hud.iris = window.__doorsTest.iris;
      c.returnToDoor(id); window.__world.hud.iris?.('open');
    }, l.id);
    await sleep(900);
  }
  check(!errors.length, `no page errors (${errors.slice(0, 3).join(' | ')})`);
  await page.close();
}
await browser.close();
console.log(fails ? `\n${fails} door check(s) failed` : '\ndoors: all checks passed');
process.exit(fails ? 1 : 0);
