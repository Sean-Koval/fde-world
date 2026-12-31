// Harbor Park in the browser: the tram from the city's Harbor Junction stop takes you there in under two seconds
// (and back); all ten company doors can be reached from where you step off (a route to each, and one real walk);
// a park company's door opens its round like any city door, and leaving puts you back at that door in the park;
// the full map, minimap, World Map and HUD know where you are; on foot, the Docks' east path leads onto the park's
// boardwalk and back, and the Docks' north path still leads to the city; a reload resumes in the park. Desktop and
// phone, with no console errors.   node tests/world/park.mjs [--no-build] [--shots]
import puppeteer from 'puppeteer';
import { sizes } from '../sizes.mjs';
import { allowed } from './pace.mjs';
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = path.join(ROOT, 'game/dist/index.html');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
if (!existsSync(DIST)) { console.error('no build at', DIST); process.exit(1); }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const SHOTS = process.argv.includes('--shots');
const ONLY = process.argv.find(a => a.startsWith('--only='))?.slice(7);

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const vp of sizes([{ name: 'desktop', width: 1280, height: 800 }, { name: 'phone', width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }])) {
  if (ONLY && ONLY !== vp.name) continue;
  console.log(`--- ${vp.name}`);
  const page = await browser.newPage();
  await page.setViewport(vp);
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/net::|Failed to load resource|fonts\.g/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.setRequestInterception(true);
  page.on('request', (r) => { const u = r.url(); if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) return r.continue(); return r.respond({ status: 200, body: '' }); });
  // a clean save on the first load only, so the reload at the end resumes where we left off (the flag lives in
  // localStorage itself: sessionStorage is not reliable across reloads of a file:// page)
  await page.evaluateOnNewDocument((run) => { try { if (localStorage.getItem('park-test-run') !== run) { localStorage.clear(); localStorage.setItem('park-test-run', run); } } catch (e) {} }, `${vp.name}-${Date.now()}`);
  const load = async () => {
    await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__round && window.__world?.city?.player && window.__world.mode === 'city', { timeout: 30000 });
    await sleep(600);
  };
  await load();
  // the time stays the same through the run: a clear day
  await page.evaluate(() => { const w = window.__world; w.forceNight = 0; w.forceWeather = 'clear'; w.city.refreshWeather(); });

  const snap = () => page.evaluate(() => {
    const w = window.__world, c = w.city, sc = w.game?.scene;
    return { mode: w.mode, place: c?.place, cityState: c?.state, cityActive: sc?.isActive('City'), zone: sc?.isActive('Zone'), zoneId: w.zone?.zoneId || null,
      office: sc?.isActive('Office'), iris: !!w.hud?.irisClosed, px: c?.player?.x, py: c?.player?.y, alpha: c?.player?.alpha,
      zx: w.zone?.player?.x, zy: w.zone?.player?.y, active: c?.active?.kind || null, activeId: c?.active?.id || null };
  });
  const waitFor = async (pred, ms = 8000) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await snap(); if (pred(s)) return s; await sleep(80); } return s; };
  const settled = (place) => (s) => s.mode === 'city' && s.place === place && s.cityState === 'city' && s.cityActive && !s.iris && s.alpha === 1;
  // E on a desktop; on a phone, a real tap on the bubble that offers it
  const act = async () => {
    if (!vp.hasTouch) { await page.keyboard.press('e'); return true; }
    const el = await page.$('#hud .prompt:not(.hidden)'); if (!el) return false;
    await el.tap(); return true;
  };
  const toStop = () => page.evaluate(() => { const c = window.__world.city; c.cancelPath(); const s = c.tramSpots.find(t => t.ride); const at = c.platformSpot(s); c.player.body.reset(at.x, at.y); return at; });
  // time a ride inside the page, from the press to standing in the other place
  let limit = 2000; const armRide = async () => { limit = await allowed(page, 2000, 26); return page.evaluate(() => {
    window.__ride = { t0: performance.now() };
    const off = window.__bus.on('world:place', () => { window.__ride.ms = Math.round(performance.now() - window.__ride.t0); off && off(); });
  }); };

  // 1. the city's Harbor Junction stop offers the ride
  await toStop(); await sleep(400);
  let s = await snap();
  check(s.active === 'tram', `standing on the Harbor Junction platform offers the tram (${s.active})`);
  const bubble = await page.evaluate(() => document.querySelector('#hud .prompt')?.textContent || '');
  check(/Ride to Harbor Park/.test(bubble), `the bubble says Ride to Harbor Park (${bubble.slice(0, 80)})`);
  const other = await page.evaluate(() => { const c = window.__world.city, o = c.tramSpots.find(t => !t.ride); if (!o) return false; const at = c.platformSpot(o); c.player.body.reset(at.x, at.y); return true; });
  if (other) { await sleep(300); s = await snap(); check(s.active === 'tram' && await page.evaluate(() => { const a = window.__world.city.active; return !a.ride && a.through; }), 'another city stop rides through to Harbor Park too'); }
  const bubble2 = await page.evaluate(() => document.querySelector('#hud .prompt')?.textContent || '');
  check(/Ride to Harbor Park/.test(bubble2) && /Harbor Junction/.test(bubble2), `and its bubble names the way, by Harbor Junction (${bubble2.slice(0, 90)})`);

  // 2. ride to the park
  await toStop(); await sleep(300);
  await armRide();
  check(await act(), 'pressed the ride');
  s = await waitFor(settled('park'), 9000);
  const ride1 = await page.evaluate(() => window.__ride?.ms);
  check(s.place === 'park' && s.mode === 'city', `the tram takes you to Harbor Park (${s.place}, ${s.mode})`);
  check(ride1 > 0 && ride1 < limit, `the ride takes under two seconds (${ride1} ms, ${limit} allowed at this pace)`);
  const here = await page.evaluate(() => { const c = window.__world.city, st = c.city.tramStops[0]; return { stop: st.id, d: Math.hypot(c.player.x - st.shelter.x, c.player.y - st.shelter.y), lots: c.lots.filter(l => l.kind === 'company').length, homes: c.lots.filter(l => l.kind === 'home').length, place: window.__world.place, labels: window.__world.hud?.miniLabels?.length, base: window.__world.hud?.miniBase?.width }; });
  check(here.stop === 'park' && here.d < 64, `you step off at the park's stop (${Math.round(here.d)} px from the shelter)`);
  check(here.lots === 10 && here.labels === 10 && here.base === 64 * 2, `the park has ten companies, all on the minimap (${here.lots}, ${here.labels} labels, map ${here.base} px)`);
  if (SHOTS) await page.screenshot({ path: `/tmp/park-${vp.name}-arrive.png` });

  // 3. every door can be reached from the stop
  const routes = await page.evaluate(() => { const c = window.__world.city; return c.lots.map(l => ({ id: l.id, ok: !!c.routeTo(l.stand.x, l.stand.y) })); });
  check(routes.length === 10 + here.homes && routes.every(r => r.ok), `a route from the stop to every door (${routes.filter(r => !r.ok).map(r => r.id).join(', ') || 'all ' + routes.length})`);
  check(await page.evaluate(() => { const c = window.__world.city; return c.lots.filter(l => l.kind === 'company').every(l => l.img && l.img.frame.name.startsWith('park_') && (l.sign || l.signBox)); }), 'every park company has its own building and a sign with its name');

  // 4. one real walk: tap-to-walk to an open company's door, then its round opens like a city door
  const target = await page.evaluate(() => { const c = window.__world.city; const l = c.lots.filter(l => l.company?.unlocked).sort((a, b) => Math.hypot(a.stand.x - c.player.x, a.stand.y - c.player.y) - Math.hypot(b.stand.x - c.player.x, b.stand.y - c.player.y))[0]; return l && { id: l.id, name: l.company.company, ok: c.walkToLot(l.id) }; });
  check(!!target && target.ok === true, `walking to ${target?.name}`);
  s = await waitFor(x => x.activeId === target.id && !!x.px, 20000);
  check(s.activeId === target.id, `the walk ends at ${target.name}'s door (${s.activeId})`);
  check(await act(), 'pressed the door');
  s = await waitFor(x => x.mode === 'office' && x.office && !x.iris, 9000);
  check(s.mode === 'office', `the door opens ${target.name}'s round (${s.mode})`);
  const sid = await page.evaluate(() => window.__round?.R?.sid || window.__round?.R?.scenarioId || null);
  check(!sid || sid === target.id, `the round is ${target.id}'s (${sid})`);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#round .rd-dock button')].find(x => /^Leave$/.test(x.textContent.trim())); b?.click(); });
  await sleep(250); await page.evaluate(() => document.querySelector('#lvSave')?.click());
  s = await waitFor(settled('park'), 9000);
  const back = await page.evaluate((id) => { const c = window.__world.city, l = c.lots.find(x => x.id === id); return Math.hypot(c.player.x - l.stand.x, c.player.y - l.stand.y); }, target.id);
  check(s.place === 'park' && back < 30, `leaving puts you back at its door in the park (${s.place}, ${Math.round(back)} px)`);

  // 5. the maps know: the World Map says you're in Harbor Park, the full map lists the city's companies by tram
  await page.evaluate(() => window.__bus.emit('hud:worldmap', {})); await sleep(500);
  const wm = await page.evaluate(() => { const c = document.querySelector('#round .wm-info[data-region="park"]'); return c && document.querySelector('#round .wm-region.here[data-region="park"]') ? c.textContent : ''; });
  check(/Harbor Park/.test(wm) && /You are here/.test(wm), `the World Map shows Harbor Park, with you there (${wm.slice(0, 60)})`);
  await page.evaluate(() => document.querySelector('#round #shX')?.click()); await sleep(300);
  await page.evaluate(() => window.__world.hud?.gameMenu?.openMap(false)); await sleep(400);
  const fm = await page.evaluate(() => ({ head: document.querySelector('#hud .gm-maphead span')?.textContent, away: document.querySelector('#hud .gm-away')?.textContent, rows: document.querySelectorAll('#hud .gm-co').length }));
  check(fm.head === 'Harbor Park map' && /15 in the city/.test(fm.away || '') && fm.rows >= 25, `the full map is the park's, with the city's 15 companies by tram (${JSON.stringify(fm)})`);
  await page.evaluate(() => window.__world.hud?.gameMenu?.close()); await sleep(200);

  // 6. ride back to the city
  await toStop(); await sleep(400);
  await armRide();
  check(await act(), 'pressed the ride back');
  s = await waitFor(settled('city'), 9000);
  const ride2 = await page.evaluate(() => window.__ride?.ms);
  check(s.place === 'city', `the tram takes you back to the city (${s.place})`);
  check(ride2 > 0 && ride2 < limit, `under two seconds back (${ride2} ms, ${limit} allowed at this pace)`);
  const atHarbor = await page.evaluate(() => { const c = window.__world.city, st = c.city.tramStops.find(t => t.id === 'harbor'); return Math.hypot(c.player.x - st.shelter.x, c.player.y - st.shelter.y); });
  check(atHarbor < 64, `you step off at the city's Harbor Junction stop (${Math.round(atHarbor)} px)`);

  // 7. on foot: city -> Docks -> east path -> Harbor Park -> back west -> Docks -> north -> city
  await page.evaluate(() => { const c = window.__world.city; const e = c.edgeEnds.find(e => e.dir === 'south'); c.cancelPath(); c.player.body.reset(e.x * 16 + 6, e.y * 16 - 30); });
  await page.keyboard.down('ArrowDown');
  s = await waitFor(x => x.mode === 'zone' && x.zoneId === 'docks' && !x.iris, 9000);
  await page.keyboard.up('ArrowDown');
  check(s.zoneId === 'docks', `the south road leads into the Docks (${s.zoneId})`);
  await sleep(900);
  await page.evaluate(() => { const z = window.__world.zone; z.target = null; z.player.body.reset(37 * 16, 13 * 16 + 8); });
  await page.keyboard.down('ArrowRight');
  s = await waitFor(settled('park'), 10000);
  await page.keyboard.up('ArrowRight');
  check(s.place === 'park', `walking east off the Docks' path leads into Harbor Park (${s.place}, ${s.mode})`);
  const gate = await page.evaluate(() => { const c = window.__world.city; return { x: c.player.x, row: Math.floor((c.player.y - 3) / 16) }; });
  check(gate.x < 80 && gate.row >= 39 && gate.row <= 41, `you come in on the boardwalk at the west edge (x ${Math.round(gate.x)}, row ${gate.row})`);
  await sleep(1300); // the edge cools down after you arrive
  await page.keyboard.down('ArrowLeft');
  s = await waitFor(x => x.mode === 'zone' && x.zoneId === 'docks' && !x.iris, 10000);
  await page.keyboard.up('ArrowLeft');
  check(s.zoneId === 'docks', `walking west off the boardwalk leads back into the Docks (${s.zoneId})`);
  check(s.zx > 34 * 16 && Math.floor((s.zy - 3) / 16) >= 11 && Math.floor((s.zy - 3) / 16) <= 15, `you come in on the Docks' east path (${Math.round(s.zx)}, ${Math.round(s.zy)})`);
  await sleep(900);
  await page.evaluate(() => { const z = window.__world.zone; z.target = null; z.player.body.reset(20 * 16 + 8, 2 * 16 + 4); });
  await page.keyboard.down('ArrowUp');
  s = await waitFor(settled('city'), 10000);
  await page.keyboard.up('ArrowUp');
  check(s.place === 'city', `the Docks' north path still leads to the city (${s.place})`);

  // 8. a reload in the park resumes in the park. Headless Chrome now and then comes back from a reload of a file://
  // page with an empty localStorage (no keys at all, not just the position), so a reload that lost the whole store
  // is tried again, up to three times.
  let tries = 0, lost = 0;
  for (; tries < 3; tries++) {
    await page.evaluate(() => { window.__world.city.switchPlace('park', { tram: true }); }); // the test waits for it below
    s = await waitFor(settled('park'), 9000);
    await page.evaluate(() => { window.__world.city.savePosition(); localStorage.setItem('park-test-mark', '1'); });
    await sleep(300);
    await load();
    s = await snap();
    if (s.place === 'park') break;
    if (await page.evaluate(() => !localStorage.getItem('park-test-mark'))) lost++; else break;
  }
  check(s.place === 'park' && s.mode === 'city', `a reload resumes in Harbor Park (${s.place}${lost ? `; the browser lost its storage on ${lost} reload(s)` : ''})`);

  // 9. Back to HQ from the park goes to the city
  await page.evaluate(() => { window.__world.city.backToHQ(); });
  s = await waitFor(settled('city'), 9000);
  const hq = await page.evaluate(() => { const c = window.__world.city, l = c.lots.find(x => x.kind === 'hq'); return Math.hypot(c.player.x - l.stand.x, c.player.y - l.stand.y); });
  check(s.place === 'city' && hq < 30, `Back to HQ from the park takes you to HQ in the city (${s.place}, ${Math.round(hq)} px)`);

  check(!errors.length, `no console errors (${errors.slice(0, 3).join(' | ')})`);
  await page.close();
}
await browser.close();
console.log(fails ? `FAIL ${fails} check(s)` : 'ok   Harbor Park: tram, doors, rounds, maps and the walk through the Docks');
process.exit(fails ? 1 : 0);
