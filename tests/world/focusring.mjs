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
await page.evaluate(() => { window.__round.closeSheet(); window.__bus.emit('world:enter', { scenarioId: 'fs-onboard-01' }); });
await page.waitForFunction(() => window.__round.R || document.querySelector('#round .rd-dock .btn'), { timeout: 15000 });
await page.evaluate(() => { if (!window.__round.R) document.querySelector('#round .rd-dock .btn').click(); }); await sleep(700);
for (const scr of ['brief', 'discovery', 'framing', 'plan', 'design', 'evals', 'review', 'exec']) { await page.evaluate(s => window.__round.go(s), scr); await probe('round, ' + scr, 4); }
check(errors.length === 0, `no page errors ${errors.slice(0, 2).join(' | ')}`);
await browser.close(); await site.close();
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
