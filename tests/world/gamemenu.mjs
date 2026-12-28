// Game menu test: company names on the minimap, the game menu (Esc and the HUD button), the full map
// (labels, walking to a company), leaderboard / character / settings shortcuts, saving your place in
// the city across a reload, and reset. Desktop and phone. Exits 1 on any failure or console error.
//   node tests/world/gamemenu.mjs [--no-build]
import puppeteer from 'puppeteer';
import { sizes } from '../sizes.mjs';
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
    await page.waitForFunction(() => window.__round && window.__world?.city?.player && window.__world.mode === 'city' && window.__world.hud?.miniLabels?.length, { timeout: 20000 });
    await sleep(600);
  };
  await load();

  // minimap labels
  const labels = await page.evaluate(() => window.__world.hud.miniLabels.map(l => [l.short, l.state]));
  check(labels.length >= 4 && labels.some(l => l[0] === 'HQ'), `minimap has ${labels.length} company labels (${labels.map(l => l[0]).join(', ')})`);
  const mini = await page.evaluate(() => { const c = window.__world.hud.miniCanvas; return { w: c.width, cw: c.clientWidth }; });
  check(mini.w >= mini.cw * 2, `minimap drawn at ${mini.w}px for ${mini.cw}px on screen`);
  await page.screenshot({ path: path.join(OUT, `gm-minimap-${vp.name}.png`) });
  await page.waitForFunction(() => window.__world.hud.miniNames, { timeout: 8000 }).catch(() => {});
  const mn = await page.evaluate(() => { const m = window.__world.hud.miniNames; if (!m) return null; const hit = (a, b) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1], R = m.placed.map(p => [p.x, p.y, p.w, p.h]); const can = m.sites.filter(s => s.name && s.state !== 'locked'); return { n: R.length, missing: can.filter(s => !m.placed.some(p => p.id === s.id)).map(s => s.short), small: Math.min(...m.placed.map(p => p.h)) / (m.cv.width / window.__world.hud.miniCanvas.clientWidth), bad: R.filter((a, i) => R.some((b, j) => j > i && hit(a, b)) || m.blocks.some(b => hit(a, b)) || a[0] < 0 || a[0] + a[2] > m.cv.width || a[1] + a[3] > m.cv.height).length, weekly: m.placed.some(p => p.id === window.__world.city.weeklyCo?.id) || !!window.__world.city.weeklyAway }; });
  check(mn && mn.n >= 5 && !mn.missing.length && mn.small >= 10 && mn.bad === 0 && mn.weekly, `the minimap names every place you can walk into (${mn?.n}, the smallest plate ${mn?.small.toFixed(1)} px high), over no building and no other name, this week's among them`);
  const box = await page.evaluate(() => { const r = window.__world.hud.mini.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; });
  await page.screenshot({ path: path.join(OUT, `gm-minimap-zoom-${vp.name}.png`), clip: { x: box[0], y: box[1], width: box[2], height: box[3] } });

  if (vp.name === 'desktop') {
    const long = await page.evaluate(async () => { const h = window.__world.hud, keep = window.__world.city.weeklyCo, out = [];
      for (const c of window.__world.city.lots.filter(l => l.company).map(l => l.company).concat({ company: 'Tamarack Valley Electric Cooperative' })) { h.setWeekly(c); const b = h.week.querySelector('b'); if (b.scrollWidth > b.clientWidth) out.push(c.company); }
      h.setWeekly(keep); return out; });
    check(!long.length, `the week's client shows its whole name (${long.join(', ') || 'none cut'})`);
    const msg = await page.evaluate(() => { const h = window.__world.hud; h.toast('Walking to Larchmont.'); const a = h.toastEl; const r = { text: a.textContent, pic: !!a.querySelector('.ui-gl, .ui-ic') }; h.toast('A plain line.'); r.plain = !a.querySelector('.ui-gl, .ui-ic'); a.classList.remove('show'); return r; });
    check(msg.text === 'Walking to Larchmont.' && msg.pic && msg.plain, 'a short message has a picture only when it has a kind, and its words are unchanged');
    await page.focus('#hud .btn[aria-label="Small map"]'); await page.keyboard.press('Enter'); await sleep(60);
    const f = await page.evaluate(() => ({ at: document.activeElement.getAttribute('aria-label'), map: window.__world.minimap }));
    await page.keyboard.press('Enter'); await sleep(60);
    check(f.at === 'Small map' && f.map === false && await page.evaluate(() => window.__world.minimap === true), 'a button on the street pressed from the keyboard keeps its place, so a second press undoes it');
    await page.evaluate(() => document.activeElement.blur());
  }

  // menu by Esc (desktop) or the HUD button (phone)
  if (vp.name === 'desktop') await page.keyboard.press('Escape');
  else await page.evaluate(() => window.__world.hud.bMenu.click());
  await sleep(200);
  const menuOpen = await page.evaluate(() => window.__world.hud.gameMenu.view === 'menu' && window.__world.paused === true && !!document.querySelector('.gm-panel [data-a="resume"]'));
  check(menuOpen, 'game menu opens and pauses the city');
  await page.screenshot({ path: path.join(OUT, `gm-menu-${vp.name}.png`) });
  if (vp.name === 'desktop') {
    const m = await page.evaluate(() => { const b = document.querySelector('.gm-panel .ui-body'), f = document.activeElement, r = document.querySelector('.gm-panel').getBoundingClientRect();
      return { go: document.querySelectorAll('.gm-panel .ui-btn.go').length, first: f?.closest('.gm-next') && f.classList.contains('go'), scroll: b.scrollHeight > b.clientHeight + 1, fits: r.top >= 0 && r.bottom <= innerHeight, keys: [...document.querySelectorAll('.gm-panel [data-key]')].map(x => x.dataset.key).join('') }; });
    check(m.go === 1 && m.first && m.fits && !m.scroll, `what to do next holds the one gold button and the keyboard, and nothing scrolls (${JSON.stringify(m)})`);
    check(m.keys === '123456789', 'every place in the menu has its own number');
    // Esc and one key reach every place; before this it took up to seven
    const at = () => page.evaluate(() => [window.__round.sheet || window.__world.hud.gameMenu.view || '', window.__round.sheet === 'career' ? window.__round.crTab : ''].join(' ').trim());
    const want = { 1: 'map', 2: 'worldmap', 3: 'learn', 5: 'career overview', 6: 'career skills', 7: 'career wardrobe', 8: 'career team', 9: 'menu' }, got = {};
    for (const k of Object.keys(want)) {
      if (await page.evaluate(() => window.__world.hud.gameMenu.view !== 'menu')) { await page.keyboard.press('Escape'); await sleep(60); }
      await page.keyboard.press(k); await sleep(250); got[k] = await at();
      await page.evaluate(() => { if (window.__round.sheet) window.__round.closeSheet(); window.__world.hud.gameMenu.close(); }); await sleep(80);
    }
    check(JSON.stringify(got) === JSON.stringify(want), `Esc and a number open each place (${JSON.stringify(got)})`);
    // Backspace takes the Back button, from a sheet and from the map, but not out of a field you are typing in
    await page.keyboard.press('Escape'); await sleep(60); await page.keyboard.press('5'); await sleep(250); await page.keyboard.press('Backspace'); await sleep(150);
    check(await page.evaluate(() => !window.__round.sheet && window.__world.hud.gameMenu.view === 'menu'), 'Backspace goes back from a window to the menu');
    await page.keyboard.press('1'); await sleep(300); await page.keyboard.type('ab'); await page.keyboard.press('Backspace'); await sleep(60);
    check(await page.evaluate(() => window.__world.hud.gameMenu.view === 'map' && document.activeElement.value === 'a'), 'in the search field it only rubs out a letter');
    await page.evaluate(() => window.__world.hud.gameMenu.close()); await sleep(60);
    await page.keyboard.press('Escape'); await sleep(60);
    const walk = []; for (const k of ['s', 'd', 's', 'a', 'w', 'w']) { await page.keyboard.press(k); walk.push(await page.evaluate(() => { const f = document.activeElement; return `${f.dataset.a}${f.matches(':focus-visible') && getComputedStyle(f).outlineStyle !== 'none' ? '' : ' (no ring)'}`; })); }
    check(new Set(walk).size >= 4 && !walk.some(x => /undefined|no ring/.test(x)), `WASD moves between buttons and the ring shows where you are (${walk.join(', ')})`);
    await page.focus('.gm-panel [data-a="hq"]'); await page.keyboard.press('ArrowLeft');
    check(await page.evaluate(() => document.activeElement.dataset.a === 'character'), 'Left from the places goes to your badge beside them, not to the row below');
    await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: '9', repeat: true, bubbles: true }))); await sleep(60);
    check(await page.evaluate(() => window.__world.hud.gameMenu.view === 'menu'), 'a key still held from the street picks nothing');
    const ms = await page.evaluate(async () => { const g = window.__world.hud.gameMenu, t = []; for (let i = 0; i < 9; i++) { g.close(); const a = performance.now(); g.open(); document.querySelector('.gm-panel').offsetHeight; t.push(performance.now() - a); } return t.sort((a, b) => a - b)[4]; });
    check(ms < 50, `the menu is up in ${ms.toFixed(1)} ms`);
  }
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
  const cm = await page.evaluate(() => {
    const map = document.querySelector('.gm-map .wm-map'), o = map.getBoundingClientRect(), Z = map.currentCSSZoom || 1, L = o.left + map.clientLeft * Z, T = o.top + map.clientTop * Z, mv = window.__world.hud.gameMenu.map;
    const box = e => { const r = e.getBoundingClientRect(); return [(r.left - L) / Z, (r.top - T) / Z, r.width / Z, r.height / Z, e.textContent]; }, hit = (a, b) => a[0] < b[0] + b[2] - 0.6 && a[0] + a[2] > b[0] + 0.6 && a[1] < b[1] + b[3] - 0.6 && a[1] + a[3] > b[1] + 0.6;
    const n = [...map.querySelectorAll('.mv-name')].map(box), bad = []; n.forEach((a, i) => { if (n.some((b, j) => j > i && hit(a, b)) || mv.blocks.some(b => hit(a, b)) || a[0] < 0 || a[1] < 0 || a[0] + a[2] > map.clientWidth || a[1] + a[3] > map.clientHeight) bad.push(a[4]); });
    const wrap = document.querySelector('.gm-map').getBoundingClientRect();
    return { sites: map.querySelectorAll('.mv-site').length, named: map.querySelectorAll('.mv-site .mv-name').length, bad, fits: wrap.top >= 0 && wrap.bottom <= innerHeight && wrap.left >= 0 && wrap.right <= innerWidth, stars: document.querySelectorAll('.gm-legend .gm-co').length };
  });
  check(cm.sites === 17 && cm.named === 17 && cm.bad.length === 0, `every building on it is named, and no name covers another, a building or you (${cm.named} of ${cm.sites}${cm.bad.length ? '; ' + cm.bad.join(', ') : ''})`);
  check(cm.fits, 'the map and its list fit the window');
  const order = await page.evaluate(() => [...document.querySelectorAll('.gm-legend .gm-co')].map(b => b.className.match(/st-(\w+)/)[1]));
  const away = await page.evaluate(() => document.querySelectorAll('.gm-away ~ .gm-co').length), here = order.slice(0, order.length - away), shut = here.indexOf('locked');
  check(/active|weekly|open/.test(order[0]) && here.slice(shut).every(x => x === 'locked'), `the list starts with what you can walk into and leaves the locked companies for last (${here.join(' ')})`);
  check(await page.evaluate(() => { document.querySelectorAll('.gm-legend [data-id]')[3].focus(); return document.querySelectorAll('.gm-map .mv-route path').length > 1; }), 'looking at a company in the list draws the way there');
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

  // reset, in Settings: two taps, back at HQ, progress cleared
  await page.evaluate(() => localStorage.setItem('probe', '1'));
  await page.click('.gm-panel [data-a="settings"]'); await sleep(200);
  await page.click('#mReset'); await sleep(100);
  check(await page.evaluate(() => window.__round.sheet === 'menu' && /Click again/.test(document.querySelector('#mReset').textContent)), 'reset asks for a second tap');
  await page.click('#mReset'); await sleep(400);
  const r = await page.evaluate(() => ({ view: window.__world.hud.gameMenu.view, pos: localStorage.getItem('fdeg2.world.pos'), p: [window.__world.city.player.x, window.__world.city.player.y], toast: document.body.innerText.includes('Progress reset') }));
  check(r.view === null && (r.pos === null || r.pos === 'null') && Math.hypot(r.p[0] - hq[0], r.p[1] - hq[1]) < 6, 'reset clears your place and puts you at HQ');

  // in a side area the menu's first place is the area itself, and the client's button walks you all the way out
  if (vp.name === 'desktop') {
    await page.evaluate(() => window.__bus.emit('zone:enter', { id: 'docks', from: 'city' }));
    await page.waitForFunction(() => window.__world.mode === 'zone' && window.__world.zone?.player, { timeout: 20000 }); await sleep(900);
    await page.keyboard.press('Escape'); await sleep(100); await page.keyboard.press('1'); await sleep(350);
    check(await page.evaluate(() => window.__round.sheet === 'docks'), 'at the Docks, Esc and 1 open what there is to practice there');
    await page.evaluate(() => window.__round.closeSheet()); await sleep(150);
    await page.waitForFunction(() => !document.body.classList.contains('rd-sheet-open'));
    await page.keyboard.press('Escape'); await page.waitForFunction(() => document.activeElement.closest('.gm-next'), { timeout: 5000 }).catch(() => {}); await page.keyboard.press('Enter');
    await page.waitForFunction(() => window.__world.journey, { timeout: 5000 }).catch(() => {});
    const j = await page.evaluate(() => ({ place: window.__world.journey?.place, id: window.__world.journey?.sel?.id, want: window.__world.city.weeklyCo.id }));
    check(j.id === j.want, `Esc and Enter set off for this week's client from there (${JSON.stringify(j)})`);
    const out = await page.waitForFunction(() => window.__world.mode === 'city', { timeout: 25000 }).then(() => true, () => false);
    check(out, 'and the walk leads out of the side area into the city');
  }

  check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  await page.close();
}
await browser.close();
await site.close();
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
