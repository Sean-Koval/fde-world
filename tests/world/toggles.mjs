// Menu toggles test: switch every setting on and off several times (Settings sheet, the game menu's Hints,
// the HUD sound and music buttons), in the city and inside an office, then check the game still runs:
// the frame counter moves, the player walks (tap, and keys on desktop), a door opens an office, Leave works.
// Desktop and phone. Regression for "the game froze after switching settings": Plain list put the game
// loop to sleep and switching back to Pixel city never woke it.
//   node tests/world/toggles.mjs [--no-build]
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
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const ROUNDS = 3;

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
  await page.waitForFunction(() => window.__round && window.__world?.city?.player && window.__world.mode === 'city', { timeout: 20000 });
  await sleep(600);

  const snap = () => page.evaluate(() => {
    const w = window.__world, g = w.city.game, sc = g.scene;
    return { mode: w.mode, paused: !!w.paused, running: g.loop.running, frame: g.loop.frame, cityState: w.city.state,
      office: sc.isActive('Office'), look: w.look, sheet: document.body.classList.contains('rd-sheet-open'),
      inRound: document.body.classList.contains('in-round'), menu: w.hud?.gameMenu?.view || null,
      dock: [...document.querySelectorAll('#round .rd-dock button')].map(b => b.textContent.trim()) };
  });
  // the loop goes round: a few more frames, however long this machine takes to draw them
  const ticking = async () => { const a = (await snap()).frame, t = Date.now(); while (Date.now() - t < 4000) { await sleep(100); if ((await snap()).frame - a > 3) return true; } return false; };
  const pos = () => page.evaluate(() => [window.__world.city.player.x, window.__world.city.player.y]);
  const moved = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) > 4;
  // walked as soon as they have, given up on after 8 s: how far you get in half a second depends on the computer
  const walked = async (a) => { const t = Date.now(); while (Date.now() - t < 8000) { await sleep(60); if (moved(a, await pos())) return true; } return false; };
  const tapWalk = async (dy) => { const a = await pos(); await page.evaluate((dy) => { const c = window.__world.city; c.tapMove(c.player.x, c.player.y + dy); }, dy); return walked(a); };
  const keyWalk = async (key) => { const a = await pos(); await page.keyboard.down(key); const ok = await walked(a); await page.keyboard.up(key); await sleep(150); return ok; };
  // Open the Settings sheet the way a player does: the game menu's Settings in the city, the top bar's menu in an office.
  const openSettings = async () => {
    const inOffice = await page.evaluate(() => document.body.classList.contains('in-round'));
    if (inOffice) await page.evaluate(() => document.querySelector('#tMenu')?.click());
    else {
      await page.evaluate(() => window.__world.hud.bMenu.click()); await sleep(200);
      await page.evaluate(() => document.querySelector('.gm-item[data-a="settings"]')?.click());
    }
    await sleep(250);
    return page.evaluate(() => document.body.classList.contains('rd-sheet-open') && !!document.querySelector('[data-set]'));
  };
  const closeSheet = async () => {
    if (vp.name === 'desktop') await page.keyboard.press('Escape');
    else await page.evaluate(() => { const b = [...document.querySelectorAll('#round button')].find(x => /close|done/i.test((x.getAttribute('aria-label') || '') + x.textContent)); b ? b.click() : window.__round.closeSheet(); });
    await sleep(350);
  };
  // Flip every setting through every value ROUNDS times, then put each back where it started.
  const flipAll = async (where) => {
    check(await openSettings(), `${where}: Settings sheet opens`);
    const keys = await page.evaluate(() => [...new Set([...document.querySelectorAll('[data-set]')].map(b => b.dataset.set))]);
    const start = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-set].on')].map(b => [b.dataset.set, b.dataset.v])));
    for (let r = 0; r < ROUNDS; r++) for (const k of keys) {
      const vals = await page.evaluate((k) => [...document.querySelectorAll(`[data-set="${k}"]`)].map(b => b.dataset.v), k);
      for (const v of [...vals, start[k]]) { await page.evaluate((k, v) => document.querySelector(`[data-set="${k}"][data-v="${v}"]`)?.click(), k, v); await sleep(40); }
    }
    const end = await page.evaluate(() => Object.fromEntries([...document.querySelectorAll('[data-set].on')].map(b => [b.dataset.set, b.dataset.v])));
    check(JSON.stringify(end) === JSON.stringify(start), `${where}: ${keys.length} settings switched ${ROUNDS}x each and put back (${keys.join(', ')})`);
    await closeSheet();
  };
  // Leave each setting on its other value with the sheet closed, then come back: catches a freeze that only
  // shows once you're out of the menu in the other state (Plain list, then back to Pixel city).
  const visitEach = async (where) => {
    for (const k of ['look', 'reducedMotion', 'sound', 'fast']) {
      await openSettings();
      const [orig, other] = await page.evaluate((k) => { const bs = [...document.querySelectorAll(`[data-set="${k}"]`)]; const on = bs.find(b => b.classList.contains('on')); return [on.dataset.v, bs.find(b => b !== on).dataset.v]; }, k);
      await page.evaluate((k, v) => document.querySelector(`[data-set="${k}"][data-v="${v}"]`).click(), k, other);
      await closeSheet(); await sleep(300);
      await openSettings();
      await page.evaluate((k, v) => document.querySelector(`[data-set="${k}"][data-v="${v}"]`).click(), k, orig);
      await closeSheet();
      const s = await snap();
      check(s.running && !s.sheet && await ticking(), `${where}: ${k} to ${other} and back, game still running (${JSON.stringify({ running: s.running, look: s.look, sheet: s.sheet })})`);
    }
  };
  const cityWorks = async (where) => {
    const s = await snap();
    check(s.mode === 'city' && s.running && !s.paused && !s.sheet && !s.menu && s.look === 'pixel', `${where}: city state clean (${JSON.stringify(s)})`);
    check(await ticking(), `${where}: game loop ticking`);
    check(await tapWalk(60) || await tapWalk(-60), `${where}: tap to walk moves the player`);
    if (vp.name === 'desktop') check(await keyWalk('ArrowDown') || await keyWalk('ArrowUp'), `${where}: arrow keys move the player`);
  };
  const enterOffice = async () => {
    await page.evaluate(() => { const c = window.__world.city; const lot = c.weekly || c.lots.find(l => l.kind === 'company' && l.company.unlocked); c.cancelPath?.(); c.player.body.reset(lot.stand.x, lot.stand.y); c.active = lot; });
    await page.evaluate(() => window.__bus.emit('hud:interact', {}));
    const t0 = Date.now(); let s; while (Date.now() - t0 < 7000) { s = await snap(); if (s.mode === 'office' && s.office && s.dock.length) return s; await sleep(100); } return s;
  };
  const leaveOffice = async () => {
    const how = await page.evaluate(() => {
      const b = [...document.querySelectorAll('#round .rd-dock button')].find(x => /^Leave$/.test(x.textContent.trim()));
      if (b) { b.click(); return 'dock'; }
      document.querySelector('#tMenu')?.click(); return 'menu';
    });
    await sleep(250);
    if (how === 'menu') { await page.evaluate(() => document.querySelector('#mLeave')?.click()); await sleep(150); }
    await page.evaluate(() => document.querySelector('#lvSave')?.click());
    const t0 = Date.now(); let s; while (Date.now() - t0 < 7000) { s = await snap(); if (s.mode === 'city' && s.cityState === 'city' && !s.inRound && !s.paused) return s; await sleep(100); } return s;
  };

  await cityWorks('start');

  // 1. City: every setting, several times, from the Settings sheet.
  await flipAll('1 city');
  await cityWorks('1 after switching settings in the city');
  await visitEach('1b city');
  await cityWorks('1b after leaving settings switched');

  // 2. Game menu Hints toggle and the HUD sound and music buttons.
  await page.evaluate(() => window.__world.hud.bMenu.click()); await sleep(200);
  for (let i = 0; i < 6; i++) { await page.evaluate(() => document.querySelector('.gm-item[data-a="hints"]')?.click()); await sleep(60); }
  await page.evaluate(() => window.__world.hud.gameMenu.close()); await sleep(200);
  for (let i = 0; i < 6; i++) { await page.evaluate(() => { window.__world.hud.bSound.click(); window.__world.hud.bMusic.click(); }); await sleep(60); }
  await cityWorks('2 after game menu Hints and HUD sound and music');

  // 3. A door still opens an office.
  let s = await enterOffice();
  check(s.mode === 'office' && s.office && s.dock.length > 0, `3 a door opens an office (${JSON.stringify(s)})`);

  // 4. In the office: every setting several times, then the office still answers and Leave works.
  await flipAll('4 office');
  await visitEach('4b office');
  s = await snap();
  check(s.mode === 'office' && s.office && s.running && s.dock.length > 0 && !s.sheet, `4 office still open with buttons after switching (${JSON.stringify(s)})`);
  const clickedTalk = await page.evaluate(() => { const b = [...document.querySelectorAll('#round .rd-dock button')].find(x => !/^Leave$/.test(x.textContent.trim())); if (b) { b.click(); return b.textContent.trim(); } return null; });
  await sleep(500);
  const s2 = await snap();
  check(s2.mode === 'office' && s2.running && await ticking(), `4 office still responds to a button (${clickedTalk})`);
  s = await leaveOffice();
  check(s.mode === 'city' && !s.inRound, `4 Leave gets back to the city (${JSON.stringify(s)})`);
  await cityWorks('4 back in the city');

  // 5. Again, to make sure nothing stacks up over repeated visits.
  await flipAll('5 city again');
  s = await enterOffice(); check(s.mode === 'office', '5 second door opens an office');
  s = await leaveOffice(); check(s.mode === 'city', '5 second Leave works');
  await cityWorks('5 end');

  check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  await page.close();
}
await browser.close();
console.log(fails ? `${fails} FAILED` : 'all toggle checks passed');
process.exit(fails ? 1 : 0);
