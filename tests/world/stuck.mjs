// Stuck-in-a-business test: every way of walking into a company must end with a working way out.
// Tries normal enter/leave, entering with the game menu open, leaving the instant the office opens,
// Esc during the door walk, resuming from the pill while walking in, a reload mid-round, and a stuck
// state forced on purpose (Esc menu > Back to HQ must always rescue it). Desktop and phone.
//   node tests/world/stuck.mjs [--no-build]
import puppeteer from 'puppeteer';
import { sizes } from '../sizes.mjs';
import { seedFirstLoad } from '../seed.mjs';
import { serveFile } from '../serve.mjs';
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = path.join(ROOT, 'game/dist/index.html');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
if (!existsSync(DIST)) { console.error('no build at', DIST); process.exit(1); }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };

// Served over http, not file://: steps 5, 6 and 9 reload and need the saved round back (see tests/serve.mjs).
const site = await serveFile(DIST);
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const vp of sizes([{ name: 'desktop', width: 1280, height: 800 }, { name: 'phone', width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }])) {
  console.log(`--- ${vp.name}`);
  const page = await browser.newPage();
  await page.setViewport(vp);
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/net::|Failed to load resource|fonts\.g/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.setRequestInterception(true);
  page.on('request', (r) => { const u = r.url(); if (site.allows(u) || u.startsWith('data:') || u.startsWith('blob:')) return r.continue(); return r.respond({ status: 200, body: '' }); });
  // Wipe storage on the first load only; later loads must keep what the test saved.
  const unseed = await seedFirstLoad(page, () => { try { localStorage.clear(); } catch (e) {} });
  const load = async () => {
    await page.goto(site.url, { waitUntil: 'load' }); await unseed();
    await page.waitForFunction(() => window.__round && window.__world?.city?.player && window.__world.mode === 'city', { timeout: 20000 });
    await sleep(500);
  };
  const snap = () => page.evaluate(() => {
    const w = window.__world, g = w.city?.game, sc = g?.scene;
    return {
      mode: w.mode, paused: !!w.paused, cityState: w.city?.state,
      cityActive: sc?.isActive('City'), citySleeping: sc?.isSleeping('City'), office: sc?.isActive('Office'),
      inRound: document.body.classList.contains('in-round'), sheetOpen: document.body.classList.contains('rd-sheet-open'),
      iris: !!w.hud?.irisClosed, menu: w.hud?.gameMenu?.view || null,
      dock: [...document.querySelectorAll('#round .rd-dock button')].map(b => b.textContent.trim()),
      overlay: !!document.querySelector('#round .rd-overlay, #round [role="dialog"]'),
      alpha: w.city?.player?.alpha,
    };
  });
  const sigCity = (s) => s.mode === 'city' && s.cityState === 'city' && !s.paused && s.cityActive && !s.office && !s.inRound && !s.iris && s.alpha === 1;
  const waitCity = async (ms = 6000) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await snap(); if (sigCity(s)) return s; await sleep(100); } return s; };
  const waitOffice = async (ms = 6000) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await snap(); if (s.mode === 'office' && s.office && !s.iris && s.dock.length) return s; await sleep(100); } return s; };
  const atDoor = async () => page.evaluate(() => {
    const c = window.__world.city; const lot = c.weekly || c.lots.find(l => l.kind === 'company' && l.company.unlocked);
    c.cancelPath?.(); c.player.body.reset(lot.stand.x, lot.stand.y); c.active = lot; return lot.id;
  });
  const enter = async () => { await atDoor(); await page.evaluate(() => window.__bus.emit('hud:interact', {})); };
  // Leave the way a player would: the dock's Leave, or the round menu's Leave this round mid-round.
  const leave = async () => {
    const how = await page.evaluate(() => {
      const b = [...document.querySelectorAll('#round .rd-dock button')].find(x => /^Leave$/.test(x.textContent.trim()));
      if (b) { b.click(); return 'dock'; }
      const m = document.querySelector('#tMenu'); if (m) { m.click(); return 'menu'; }
      return null;
    });
    await sleep(200);
    if (how === 'menu') { await page.evaluate(() => document.querySelector('#mLeave')?.click()); await sleep(150); }
    await page.evaluate(() => { const s = document.querySelector('#lvSave'); if (s) s.click(); });
    return !!how;
  };
  const canWalk = async () => {
    const a = await page.evaluate(() => [window.__world.city.player.x, window.__world.city.player.y]);
    await page.evaluate(() => { const c = window.__world.city; c.tapMove(c.player.x, c.player.y + 60); });
    // Poll up to 6 s rather than one look at 700 ms: under the full run the software renderer draws a few frames a
    // second, so the player can be walking (on a path, at walking speed) yet not 4px further along yet.
    const t0 = Date.now(); let ok = false;
    while (!ok && Date.now() - t0 < 6000) {
      await sleep(100);
      const b = await page.evaluate(() => { const c = window.__world.city, v = c.player.body.velocity; return [c.player.x, c.player.y, Math.hypot(v.x, v.y), !!c.path]; });
      ok = Math.hypot(a[0] - b[0], a[1] - b[1]) > 4 || (b[3] && b[2] > 20);
    }
    return ok;
  };
  await load();

  // 1. normal enter and leave
  await enter();
  let s = await waitOffice(); check(s.mode === 'office' && s.dock.includes('Leave'), `1 enter: office open with a Leave button (${JSON.stringify(s)})`);
  check(await leave(), '1 Leave pressed');
  s = await waitCity(); check(sigCity(s), `1 back in the city (${JSON.stringify(s)})`);
  check(await canWalk(), '1 can walk after leaving');

  // 2. enter with the game menu open (door button on the phone, E on desktop)
  await atDoor();
  await page.evaluate(() => window.__world.hud.gameMenu.open());
  await sleep(150);
  await page.evaluate(() => window.__bus.emit('hud:interact', {}));
  await sleep(1500);
  s = await snap();
  check(s.menu === null, `2 the game menu closes when you go through a door (${JSON.stringify(s)})`);
  if (s.mode === 'office' || s.mode === 'transition') { await waitOffice(); await leave(); }
  s = await waitCity(); check(sigCity(s), `2 menu open + door: ends in a working city (${JSON.stringify(s)})`);
  check(await canWalk(), '2 can walk');

  // 3. leave the instant the office starts opening
  await enter();
  await page.waitForFunction(() => window.__world.mode === 'office', { timeout: 6000 });
  await page.evaluate(() => window.__round.leaveAsk());
  await page.evaluate(() => { const s = document.querySelector('#lvSave'); if (s) s.click(); });
  s = await waitCity(); check(sigCity(s), `3 leave at once: back in the city (${JSON.stringify(s)})`);
  check(await canWalk(), '3 can walk');

  // 4. Esc and taps during the door walk
  await enter();
  await sleep(100);
  await page.keyboard.press('Escape');
  await page.evaluate(() => window.__bus.emit('hud:interact', {}));
  s = await waitOffice(); check(s.mode === 'office' && s.dock.length > 0, `4 Esc during the door walk: office still opens (${JSON.stringify(s)})`);
  await leave(); s = await waitCity(); check(sigCity(s), `4 back in the city (${JSON.stringify(s)})`);

  // 5. reload in the middle of a round, then walk back in and out
  await enter(); await waitOffice();
  await page.evaluate(() => window.__round.go('discovery'));
  await load();
  s = await snap(); check(sigCity(s), `5 reload mid-round lands in the city (${JSON.stringify(s)})`);
  await page.evaluate(() => document.querySelector('.rd-float [data-a="x"]')?.click());
  await enter(); s = await waitOffice(); check(s.mode === 'office' && s.dock.length > 0, `5 walk back in: round resumes (${JSON.stringify(s)})`);
  await leave(); s = await waitCity(); check(sigCity(s), `5 back out (${JSON.stringify(s)})`);

  // 6. resume pill pressed while walking through a door
  await load();
  const pill = await page.evaluate(() => !!document.querySelector('.rd-float [data-a="go"]'));
  if (pill) {
    await enter(); await sleep(150);
    await page.evaluate(() => document.querySelector('.rd-float [data-a="go"]')?.click());
    s = await waitOffice(); check(s.mode === 'office' && s.dock.length > 0, `6 pill + door: one office open (${JSON.stringify(s)})`);
    await sleep(1500); s = await snap(); check(s.mode === 'office' && s.office && !s.iris, `6 still a working office after both settle (${JSON.stringify(s)})`);
    await leave(); s = await waitCity(); check(sigCity(s), `6 back out (${JSON.stringify(s)})`);
  } else check(false, '6 resume pill shows after a reload with a round saved');

  // 7. the round sheet (notebook/settings) open inside the office, then leave from its menu
  await enter(); await waitOffice();
  await page.evaluate(() => window.__bus.emit('hud:menu', {}));
  await sleep(300);
  await page.evaluate(() => document.querySelector('#mLeave')?.click());
  await sleep(150); await page.evaluate(() => document.querySelector('#lvSave')?.click());
  s = await waitCity(); check(sigCity(s), `7 leave from the settings sheet (${JSON.stringify(s)})`);

  // 8. stuck states forced on purpose: there is always a way out
  // 8a. the door walk never finishes: Esc or the menu button opens the game menu, and Back to HQ gets you out
  await load();
  await page.evaluate(() => { const w = window.__world, c = w.city; c.state = 'transition'; w.mode = 'transition'; c.doorT = Date.now() - 5000; c.player.setAlpha(0); w.hud.iris('close'); });
  await sleep(700);
  if (vp.name === 'desktop') await page.keyboard.press('Escape');
  else await page.evaluate(() => window.__world.hud.gameMenu.toggle());
  await sleep(300);
  s = await snap(); check(s.menu === 'menu', `8a stuck in a door: the game menu opens (${JSON.stringify(s)})`);
  await page.evaluate(() => document.querySelector('.gm-panel [data-a="hq"]')?.click());
  s = await waitCity(); check(sigCity(s), `8a Back to HQ gets you out (${JSON.stringify(s)})`);
  check(await canWalk(), '8a can walk');
  // 8b. an office with nothing on screen: it walks you back out by itself
  await enter(); await waitOffice();
  await page.evaluate(() => { const C = window.__round; C.R = null; C.sc = null; C.locked = null; C.render(); });
  s = await waitCity(); check(sigCity(s), `8b office with no screen: back in the city (${JSON.stringify(s)})`);
  // 8c. a pause left behind with no menu showing: you can still walk and open the menu
  await page.evaluate(() => { window.__world.paused = true; });
  await sleep(200);
  s = await snap(); check(!s.paused, `8c a pause with no menu showing clears itself (${JSON.stringify(s)})`);
  if (vp.name === 'desktop') { await page.keyboard.press('Escape'); await sleep(300); s = await snap(); check(s.menu === 'menu', '8c Esc opens the menu'); await page.keyboard.press('Escape'); await sleep(200); }
  // 8d. the round menu always offers a way out, even on the screen for a second company
  await enter(); await waitOffice();
  await page.evaluate(() => { window.__round.menu(); });
  await sleep(250);
  check(await page.evaluate(() => !!document.querySelector('#mLeave')), '8d round menu has Leave');
  await page.evaluate(() => document.querySelector('#mLeave')?.click()); await sleep(150);
  await page.evaluate(() => document.querySelector('#lvSave')?.click());
  s = await waitCity(); check(sigCity(s), `8d left from the round menu (${JSON.stringify(s)})`);

  // 9. a round saved at one company, then walking into another: it opens its own brief, Leave works, and both are kept
  const two = await page.evaluate(() => window.__world.city.lots.filter(l => l.kind === 'company' && l.company.unlocked).map(l => l.id).slice(0, 2));
  const enterId = (id) => page.evaluate((id) => { const c = window.__world.city; const lot = c.lots.find(l => l.id === id); c.cancelPath(); c.player.body.reset(lot.stand.x, lot.stand.y); c.active = lot; window.__bus.emit('hud:interact', {}); }, id);
  await enterId(two[0]); await waitOffice(); await page.evaluate(() => window.__round.go('discovery')); await leave(); await waitCity();
  await enterId(two[1]); s = await waitOffice();
  check(s.dock.includes('Start discovery') && await page.evaluate(id => window.__round.sc.id === id, two[1]), `9 the second company opens its own brief (${JSON.stringify(s.dock)})`);
  await page.evaluate(() => { window.__round.render(); });
  await sleep(300); s = await snap();
  check(s.mode === 'office' && s.dock.includes('Leave'), `9 a redraw keeps its screen (${JSON.stringify(s.dock)})`);
  await page.evaluate(() => [...document.querySelectorAll('#round .rd-dock button')].find(b => b.textContent.trim() === 'Leave')?.click());
  await sleep(150); await page.evaluate(() => document.querySelector('#lvSave')?.click());
  s = await waitCity(); check(sigCity(s), `9 Leave gets you out (${JSON.stringify(s)})`);
  await enterId(two[0]); await waitOffice(); await sleep(300);
  check(await page.evaluate(id => window.__round.sc?.id === id && (window.__round.R?.scr === 'discovery' || !!document.querySelector('#round [data-a="resume"], #round .rd-dock')), two[0]), `9 the first company's round is still there (${await page.evaluate(() => window.__round.R?.scr)})`);
  await page.evaluate(() => { const C = window.__round; C.dropSaved?.(); C.R = null; C.exitOffice(); }); await waitCity();

  check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  await page.close();
}
await browser.close();
await site.close();
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
