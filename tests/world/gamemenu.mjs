// Game menu test: company names on the minimap, the game menu (Esc and the HUD button), the full map
// (labels, walking to a company), leaderboard / character / settings shortcuts, saving your place in
// the city across a reload, and reset. Desktop and phone. Exits 1 on any failure or console error.
//   node tests/world/gamemenu.mjs [--no-build]
import puppeteer from 'puppeteer';
import { seedFirstLoad } from '../seed.mjs';
import { serveFile } from '../serve.mjs';
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = path.join(ROOT, 'game/dist/index.html');
const OUT = path.join(ROOT, 'tests/out');
mkdirSync(OUT, { recursive: true });
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
if (!existsSync(DIST)) { console.error('no build at', DIST); process.exit(1); }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };

const site = await serveFile(DIST);
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const vp of [{ name: 'desktop', width: 1280, height: 800 }, { name: 'phone', width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]) {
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
    await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city' && window.__world.hud?.miniLabels?.length, { timeout: 20000 });
    await sleep(600);
  };
  await load();

  // minimap labels
  const labels = await page.evaluate(() => window.__world.hud.miniLabels.map(l => [l.short, l.state]));
  check(labels.length >= 4 && labels.some(l => l[0] === 'HQ'), `minimap has ${labels.length} company labels (${labels.map(l => l[0]).join(', ')})`);
  const mini = await page.evaluate(() => { const c = window.__world.hud.miniCanvas; return { w: c.width, cw: c.clientWidth }; });
  check(mini.w >= mini.cw * 2, `minimap drawn at ${mini.w}px for ${mini.cw}px on screen`);
  await page.screenshot({ path: path.join(OUT, `gm-minimap-${vp.name}.png`) });
  const box = await page.evaluate(() => { const r = window.__world.hud.mini.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
  await page.screenshot({ path: path.join(OUT, `gm-minimap-zoom-${vp.name}.png`), clip: { x: box[0], y: box[1], width: box[2], height: box[3] } });

  // menu by Esc (desktop) or the HUD button (phone)
  if (vp.name === 'desktop') await page.keyboard.press('Escape');
  else await page.evaluate(() => window.__world.hud.bMenu.click());
  await sleep(200);
  const menuOpen = await page.evaluate(() => window.__world.hud.gameMenu.view === 'menu' && window.__world.paused === true && !!document.querySelector('.gm-panel [data-a="resume"]'));
  check(menuOpen, 'game menu opens and pauses the city');
  await page.screenshot({ path: path.join(OUT, `gm-menu-${vp.name}.png`) });
  // walking is ignored while paused
  const before = await page.evaluate(() => [window.__world.city.player.x, window.__world.city.player.y]);
  await page.keyboard.down('ArrowLeft'); await sleep(500); await page.keyboard.up('ArrowLeft');
  const after = await page.evaluate(() => [window.__world.city.player.x, window.__world.city.player.y]);
  check(Math.hypot(after[0] - before[0], after[1] - before[1]) < 2, 'player stays put while the menu is open');

  // map from the menu
  await page.click('.gm-panel [data-a="map"]'); await sleep(400);
  const map = await page.evaluate(() => ({ view: window.__world.hud.gameMenu.view, items: document.querySelectorAll('.gm-legend [data-id], .gm-map [data-id]').length, canvas: !!document.querySelector('.gm-map canvas') }));
  check(map.view === 'map' && map.canvas && map.items >= 4, `full map shows with ${map.items} companies listed`);
  await page.screenshot({ path: path.join(OUT, `gm-map-${vp.name}.png`) });
  // Esc goes back to the menu, then the map's list walks you to a company
  if (vp.name === 'desktop') {
    await page.keyboard.press('Escape'); await sleep(150);
    check(await page.evaluate(() => window.__world.hud.gameMenu.view === 'menu'), 'Esc on the map goes back to the menu');
    await page.keyboard.press('Escape'); await sleep(150);
    check(await page.evaluate(() => window.__world.hud.gameMenu.view === null && !window.__world.paused), 'Esc again closes the menu');
    await page.keyboard.press('m'); await sleep(300);
    check(await page.evaluate(() => window.__world.hud.gameMenu.view === 'map'), 'M opens the full map');
  }
  const target = await page.evaluate(() => { const c = window.__world.city; const l = c.lots.find(x => x.kind === 'company' && x.id !== (c.weekly && c.weekly.id)) || c.weekly; return l.id; });
  await page.evaluate((id) => { const b = document.querySelector(`.gm-map [data-id="${id}"]`); b && b.click(); }, target);
  await sleep(300);
  const walking = await page.evaluate((id) => ({ closed: window.__world.hud.gameMenu.view === null, path: !!window.__world.city.path, lot: window.__world.city.pathLot && window.__world.city.pathLot.id }), target);
  check(walking.closed && walking.path && walking.lot === target, `tapping a company on the map walks there (${target})`);
  await sleep(1500);

  // leaderboard, character, settings
  for (const [a, want] of [['board', 'team'], ['character', 'profile']]) {
    await page.evaluate(() => window.__world.hud.gameMenu.open()); await sleep(150);
    await page.click(`.gm-panel [data-a="${a}"]`); await sleep(400);
    const got = await page.evaluate(() => ({ sheet: window.__round && window.__round.sheet, tab: window.__round && window.__round.crTab }));
    check(got.sheet === 'career' && got.tab === want, `${a} opens the Career ${want} tab`);
    if (a === 'character') await page.screenshot({ path: path.join(OUT, `gm-character-${vp.name}.png`) });
    await page.evaluate(() => window.__round.closeSheet()); await sleep(150);
  }
  await page.evaluate(() => window.__world.hud.gameMenu.open()); await sleep(150);
  await page.click('.gm-panel [data-a="settings"]'); await sleep(300);
  check(await page.evaluate(() => window.__round.sheet === 'menu'), 'settings opens the settings sheet');
  if (vp.name === 'desktop') {
    await page.keyboard.press('Escape'); await sleep(200);
    check(await page.evaluate(() => !window.__round.sheet && window.__world.hud.gameMenu.view === null), 'Esc closes the settings sheet without opening the game menu');
  } else { await page.evaluate(() => window.__round.closeSheet()); await sleep(150); }

  // save, reload, same place (first walk well away from HQ, however slowly this machine draws)
  await page.evaluate(() => { const c = window.__world.city; c.walkToLot('fs-onboard-01'); });
  await page.waitForFunction(() => { const c = window.__world.city, h = c.lots.find(l => l.kind === 'hq'); return Math.hypot(c.player.x - h.stand.x, c.player.y - h.stand.y) > 60; }, { timeout: 15000 }).catch(() => {});
  await page.evaluate(() => { window.__world.city.cancelPath(); window.__world.city.player.body.setVelocity(0, 0); });
  await sleep(200);
  await page.evaluate(() => window.__world.hud.gameMenu.open()); await sleep(150);
  await page.click('.gm-panel [data-a="save"]'); await sleep(300);
  const saved = await page.evaluate(() => ({ pos: JSON.parse(localStorage.getItem('fdeg2.world.pos') || 'null'), at: +localStorage.getItem('fdeg2.world.savedAt') || 0, txt: document.querySelector('.gm-panel [data-a="save"]').textContent }));
  check(saved.pos && saved.at > 0 && /Saved/.test(saved.txt), `save game keeps your place (${saved.pos && saved.pos.x}, ${saved.pos && saved.pos.y})`);
  const hq = await page.evaluate(() => { const h = window.__world.city.lots.find(l => l.kind === 'hq'); return [h.stand.x, h.stand.y + 6]; });
  await load();
  const pos = await page.evaluate(() => [window.__world.city.player.x, window.__world.city.player.y]);
  check(saved.pos && Math.hypot(pos[0] - saved.pos.x, pos[1] - saved.pos.y) < 20 && Math.hypot(pos[0] - hq[0], pos[1] - hq[1]) > 30, `after a reload you start where you saved (${Math.round(pos[0])}, ${Math.round(pos[1])})`);
  const sub = await page.evaluate(() => { window.__world.hud.gameMenu.open(); return document.querySelector('.gm-sub').textContent; });
  check(/Last saved/.test(sub), 'menu says when it last saved');

  // reset: two taps, back at HQ, progress cleared
  await page.evaluate(() => localStorage.setItem('probe', '1'));
  await page.click('.gm-panel [data-a="reset"]'); await sleep(100);
  check(await page.evaluate(() => window.__world.hud.gameMenu.view === 'menu' && /Tap again/.test(document.querySelector('.gm-panel [data-a="reset"]').textContent)), 'reset asks for a second tap');
  await page.click('.gm-panel [data-a="reset"]'); await sleep(400);
  const r = await page.evaluate(() => ({ view: window.__world.hud.gameMenu.view, pos: localStorage.getItem('fdeg2.world.pos'), p: [window.__world.city.player.x, window.__world.city.player.y], toast: document.body.innerText.includes('Progress reset') }));
  check(r.view === null && (r.pos === null || r.pos === 'null') && Math.hypot(r.p[0] - hq[0], r.p[1] - hq[1]) < 6, 'reset clears your place and puts you at HQ');

  check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  await page.close();
}
await browser.close();
await site.close();
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
