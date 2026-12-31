// Walking the levels of the Integration Yard and Blueprint Works in the game: down a stair you land on the lower
// level; walking into a wall, a lip or a side drop stops you; a tap on the other level walks you round by the stairs.
// Desktop and phone.   node tests/world/terraces.mjs [--no-build] [--shots]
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
const SHOTS = process.argv.includes('--shots');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const T = 16;

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const vp of sizes([{ name: 'desktop', width: 1280, height: 800 }, { name: 'phone', width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }])) {
  console.log(`--- ${vp.name}`);
  const page = await browser.newPage();
  await page.setViewport(vp);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/net::|Failed to load resource|fonts\.g/.test(m.text())) errors.push(m.text()); });
  await page.setRequestInterception(true);
  page.on('request', (r) => { const u = r.url(); if (/^(file|data|blob):/.test(u)) return r.continue(); return r.respond({ status: 200, body: '' }); });
  await page.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch (e) {} });
  await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 60000 });
  await sleep(600);

  const enter = async (id) => {
    await page.evaluate((id) => { const z = window.__zones.find(q => q.id === id); window.__world.city.enterZone(z, z.dir); }, id);
    await page.waitForFunction((id) => window.__world.mode === 'zone' && window.__world.zone?.zoneId === id && !window.__world.hud?.irisClosed && window.__world.zone.terrain, { timeout: 30000 }, id).catch(() => {});
    await sleep(800);
  };
  const place = (tx, ty) => page.evaluate((x, y) => { const z = window.__world.zone; z.target = null; z.player.body.reset(x, y); }, tx * T + 8, ty * T + 12);
  const tile = () => page.evaluate(() => { const z = window.__world.zone, p = z.player; return { x: Math.floor(p.x / 16), y: Math.floor((p.y - 2) / 16), px: p.x, py: p.y, f: window.__world.game.loop.frame, level: z.terrain.level[Math.floor((p.y - 2) / 16)]?.[Math.floor(p.x / 16)] }; });
  // hold a key until the player stops moving or the time runs out (a software renderer runs few frames a second)
  // With a place to reach, wait up to four times as long: on a slow software renderer the game takes shorter steps than
  // the clock (see edges.mjs), and standing still ends it anyway.
  const hold = async (key, ms = 4000, until) => {
    if (until) ms *= 4;
    await page.keyboard.down(key);
    let last = null, still = 0;
    for (let t = 0; t < ms; t += 200) {
      await sleep(200);
      const s = await tile();
      if (until && until(s)) break;
      if (last && Math.hypot(s.px - last.px, s.py - last.py) < 0.5) { if (++still >= 3 && s.f - last.f >= 6) break; } else { still = 0; last = s; } // still for six frames, not only for a while
    }
    await page.keyboard.up(key); await sleep(150);
    return tile();
  };
  const tap = (tx, ty) => page.evaluate((x, y) => { const z = window.__world.zone; z.target = { x, y }; z.stuck = 0; }, tx * T + 8, ty * T + 10);
  const waitTile = async (tx, ty, ms = 15000) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await tile(); if (Math.abs(s.x - tx) <= 1 && Math.abs(s.y - ty) <= 1) return s; await sleep(250); } return s; };

  // ---- the Integration Yard
  await enter('yard');
  check(await page.evaluate(() => window.__world.zone?.zoneId === 'yard'), 'in the Integration Yard');
  // down the knoll's ramp (x 11-12, row 17) onto the meadow
  await place(11, 16);
  let s = await hold('ArrowDown', 3000, q => q.y >= 19);
  check(s.y >= 18 && s.level === 1, `down the knoll's ramp to the lower ground (row ${s.y}, level ${s.level})`);
  // into the knoll's bank from below: the bank stops you
  await place(6, 19);
  s = await hold('ArrowUp', 3000);
  check(s.y >= 18 && s.level === 1, `walking up into the grass bank stops you below it (row ${s.y})`);
  // down the stairs in the retaining wall (x 14-15, row 9) from the platform to the apron
  await place(14, 8);
  s = await hold('ArrowDown', 3000, q => q.y >= 11);
  check(s.y >= 10 && s.level === 1, `down the stairs from the platform to the apron (row ${s.y}, level ${s.level})`);
  // the overlook: walking east off the knoll's edge stops you at its rail
  await place(10, 12);
  s = await hold('ArrowRight', 3000);
  check(s.x <= 12 && s.level === 2, `the knoll's edge stops you walking east off it (x ${s.x})`);
  // the signal mast: its plinth stops you where it's drawn, and you walk behind its pole on the row above
  await place(11, 8);
  s = await hold('ArrowRight', 3000);
  check(s.px <= 13 * T - 2, `walking east along the platform, the signal mast's plinth stops you at its edge (x ${s.px.toFixed(0)})`);
  await place(11, 7);
  s = await hold('ArrowRight', 4000, q => q.x >= 16);
  check(s.x >= 15, `on the row above, you walk on past the mast, behind its pole (reached x ${s.x})`);
  // the siding: a parked wagon stops you, and you walk round it on the ballast
  await place(16, 4);
  s = await hold('ArrowRight', 3000);
  check(s.px <= 18 * T - 2, `walking east along the siding, the parked boxcar stops you (x ${s.px.toFixed(0)})`);
  await place(16, 5);
  s = await hold('ArrowRight', 4000, q => q.x >= 22);
  check(s.x >= 21, `beside the siding you walk past the boxcar (reached x ${s.x})`);
  // from the cutting floor, the south bank's lip stops you
  await place(26, 23);
  s = await hold('ArrowDown', 3000);
  check(s.y <= 23 && s.level === 0, `the cutting's south edge stops you (row ${s.y})`);
  // a tap on the apron from the knoll walks you round by the ramp
  await place(5, 14);
  await tap(16, 17);
  s = await waitTile(16, 17, 60000);
  check(Math.abs(s.x - 16) <= 1 && Math.abs(s.y - 17) <= 1, `a tap on the apron from the knoll walks you there by the ramp (ended at ${s.x},${s.y})`);
  if (SHOTS) await page.screenshot({ path: `/tmp/terraces-yard-${vp.name}.png` });

  // ---- Blueprint Works (from the city again)
  await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 60000 });
  await sleep(600);
  await enter('works');
  check(await page.evaluate(() => window.__world.zone?.zoneId === 'works'), 'in Blueprint Works');
  // down the sitting steps under the hall door (x 12-14, row 17) into the garden
  await place(13, 15);
  s = await hold('ArrowDown', 3000, q => q.y >= 18);
  check(s.y >= 18 && s.level === 0, `down the sitting steps into the sunken garden (row ${s.y}, level ${s.level})`);
  // the garden wall stops you walking north
  await place(9, 19);
  s = await hold('ArrowUp', 3000);
  check(s.y >= 18 && s.level === 0, `the garden wall stops you walking north (row ${s.y})`);
  // up the grand stair (x 20-22, row 11) to the rig pad
  await place(21, 12);
  s = await hold('ArrowUp', 3000, q => q.y <= 9);
  check(s.y <= 10 && s.level === 2, `up the grand stair to the Test Rig's pad (row ${s.y}, level ${s.level})`);
  // the pad's west edge stops you walking off it
  await place(20, 10);
  s = await hold('ArrowLeft', 3000);
  check(s.x >= 19 && s.level === 2, `the pad's west edge stops you (x ${s.x})`);
  // a tap in the garden from the spine walks you round by the steps
  await place(28, 14);
  await tap(20, 21);
  s = await waitTile(20, 21, 60000);
  check(Math.abs(s.x - 20) <= 1 && Math.abs(s.y - 21) <= 1, `a tap in the garden from the spine walks you down by the steps (ended at ${s.x},${s.y})`);
  if (SHOTS) await page.screenshot({ path: `/tmp/terraces-works-${vp.name}.png` });

  check(errors.length === 0, `no page errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  await page.close();
}
await browser.close();
if (fails) { console.error(`\n${fails} failure(s)`); process.exit(1); }
console.log('\nall terrace checks passed');
