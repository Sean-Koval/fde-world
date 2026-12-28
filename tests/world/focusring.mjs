// Wherever the keyboard goes, you can see where you are: every button, field and link in every window and on every step
// of a round is given the keyboard, and must then look different by an outline, a ring or a change of colour.
//   node tests/world/focusring.mjs [--no-build]
import puppeteer from 'puppeteer';
import { serveFile } from '../serve.mjs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const site = await serveFile(path.join(ROOT, 'game/dist/index.html'));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage(), errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.setRequestInterception(true);
page.on('request', (r) => { const u = r.url(); return site.allows(u) || /^(data|blob):/.test(u) ? r.continue() : r.respond({ status: 200, body: '' }); });
await page.setViewport({ width: 1280, height: 800 });
await page.goto(site.url, { waitUntil: 'load' });
await page.waitForFunction(() => window.__round && window.__world?.city?.player && window.__world.mode === 'city', { timeout: 30000 });
await sleep(500);

async function probe(name, least) {
  await sleep(350); await page.keyboard.press('Tab'); // the browser shows rings once the keyboard is in use
  const r = await page.evaluate(() => {
    const root = ['#hud .gm-back:not(.hidden)', '#round .rd-over', '#round .rd-sheet', '#round'].map(q => document.querySelector(q)).find(Boolean), bad = new Set(); let n = 0;
    // a map site draws its ring on the picture inside it, so the first child counts too
    const look = (e) => [e, e.firstElementChild].filter(Boolean).map(x => { const s = getComputedStyle(x); return [s.boxShadow, s.borderColor, s.backgroundColor, s.textDecorationLine].join(); }).join();
    for (const e of root.querySelectorAll('button:not([disabled]):not([tabindex="-1"]), a[href], input, textarea, select, summary, [tabindex]:not([tabindex="-1"])')) {
      if (!e.getClientRects().length || getComputedStyle(e).visibility === 'hidden') continue;
      e.blur(); const was = look(e); e.focus({ preventScroll: true }); if (document.activeElement !== e) continue;
      n++; const s = getComputedStyle(e);
      if (!(s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2) && look(e) === was) bad.add(`${e.tagName}.${e.className || e.id}`.slice(0, 60));
    }
    return { n, bad: [...bad] };
  });
  check(r.n >= least && !r.bad.length, `${name}: ${r.n} places for the keyboard, each one shows${r.bad.length ? ` (not: ${r.bad.slice(0, 6).join('; ')})` : ''}`);
}
const open = (ev, d = {}) => page.evaluate((ev, d) => { window.__round.closeSheet(); window.__world.hud.gameMenu.close(); window.__bus.emit(ev, d); }, ev, d);
await page.evaluate(() => window.__world.hud.gameMenu.open()); await probe('game menu', 18);
await page.evaluate(() => window.__world.hud.gameMenu.openMap(true)); await probe('city map', 30);
for (const [n, ev] of [['settings', 'menu'], ['Learning Center', 'learn'], ['World Map', 'worldmap'], ['Integration Yard', 'yard'], ['Decomposition Docks', 'docks'], ['Blueprint Works', 'works'], ['the Spire', 'tower']]) { await open('hud:' + ev); await probe(n, 2); }
for (const tab of ['overview', 'team', 'profile', 'wardrobe', 'skills', 'systems', 'rounds', 'drills', 'save']) { await open('hud:career', { tab }); await probe('career, ' + tab, 2); }
// arrows go to the nearest button that way, so every button in sight can be reached without Tab
async function arrows(name) {
  await sleep(300);
  const r = await page.evaluate(() => {
    const root = document.querySelector('#hud .gm-back:not(.hidden)') || document.querySelector('#round .rd-sheet .pane'), start = root.querySelector('#shX, [data-a="close"]');
    const all = [...root.querySelectorAll('button:not([disabled]):not([tabindex="-1"]), a[href], summary')].filter(e => e.checkVisibility() && !e.matches('[role=radio], [role=tab]')), seen = new Set([start]), next = [start];
    for (let n = 0; next.length && n < 160; n++) {
      const at = next.shift(); if (!at.isConnected) continue;
      for (const d of at.matches('[role=tab], [role=radio]') ? ['Right'] : ['Down', 'Right', 'Left', 'Up']) { at.focus(); at.dispatchEvent(new KeyboardEvent('keydown', { key: 'Arrow' + d, bubbles: true, cancelable: true })); const e = document.activeElement; if (root.contains(e) && !seen.has(e)) { seen.add(e); next.push(e); } }
    }
    const miss = all.filter(e => e.isConnected && !seen.has(e)); return { all: all.length, miss: miss.map(e => (e.textContent || e.getAttribute('aria-label')).trim().slice(0, 24)) };
  });
  check(!r.miss.length, `${name}: arrows alone reach all ${r.all} buttons${r.miss.length ? ` (not: ${r.miss.slice(0, 5).join('; ')})` : ''}`);
}
await page.evaluate(() => { window.__round.closeSheet(); window.__world.hud.gameMenu.open(); }); await arrows('game menu');
for (const [n, ev] of [['Learning Center', 'learn'], ['Integration Yard', 'yard'], ['Decomposition Docks', 'docks'], ['Blueprint Works', 'works'], ['the Spire', 'tower']]) { await open('hud:' + ev); await arrows(n); }
await open('hud:career', { tab: 'overview' }); await sleep(250); await page.focus('[data-crtab="overview"]'); await page.keyboard.press('ArrowDown'); await sleep(200);
const tabbed = await page.evaluate(() => [window.__round.crTab, document.activeElement.dataset.crtab]); await page.keyboard.press('ArrowRight'); await sleep(100);
check(tabbed[0] === tabbed[1] && tabbed[0] !== 'overview' && await page.evaluate(t => window.__round.crTab === t && !document.activeElement.dataset.crtab, tabbed[0]), `career: Down goes to the next page (${tabbed[0]}), Right goes into it`);
await page.evaluate(() => { window.__round.closeSheet(); window.__bus.emit('world:enter', { scenarioId: 'fs-onboard-01' }); });
await page.waitForFunction(() => window.__round.R || document.querySelector('#round .rd-dock .btn'), { timeout: 15000 });
await page.evaluate(() => { if (!window.__round.R) document.querySelector('#round .rd-dock .btn').click(); }); await sleep(700);
for (const scr of ['brief', 'discovery', 'framing', 'plan', 'design', 'evals', 'review', 'exec']) { await page.evaluate(s => window.__round.go(s), scr);
  await probe('round, ' + scr, 4);
  if (scr !== 'review') { await page.evaluate(() => document.activeElement.blur()); await page.keyboard.press('Tab'); check(await page.evaluate(() => !!document.activeElement.closest('#round .rd-main')), `round, ${scr}: the first Tab lands on the page`); } }
check(errors.length === 0, `no page errors ${errors.slice(0, 2).join(' | ')}`);
await browser.close(); await site.close();
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
