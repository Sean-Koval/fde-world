// The Settings window: every switch in sight on a laptop with nothing to scroll, one column when the window is narrow,
// and the whole of it by keyboard: Up and Down between switches, Left and Right to change one, the ring always shown.
//   node tests/world/settings.mjs [--no-build]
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

await page.keyboard.press('Escape'); await sleep(80); await page.keyboard.press('9'); await sleep(250);
for (const [w, h] of [[1280, 800], [1366, 768], [1440, 900], [1920, 1080], [2560, 1080]]) {
  await page.setViewport({ width: w, height: h }); await sleep(120);
  const m = await page.evaluate(() => { const p = document.querySelector('.rd-sheet .pane'), t = [...p.querySelectorAll('.tog')], r = p.getBoundingClientRect();
    return { rows: t.length, over: p.scrollHeight - p.clientHeight, side: p.scrollWidth - p.clientWidth, fits: r.top >= 0 && r.bottom <= innerHeight,
      cols: new Set(t.map(x => Math.round(x.getBoundingClientRect().left))).size, clipped: t.filter(x => { const o = x.querySelector('.opt').getBoundingClientRect(), l = x.querySelector('.lab').getBoundingClientRect(); return l.right > o.left + 1; }).length }; });
  check(m.rows >= 13 && m.over <= 1 && m.side <= 0 && m.fits && m.cols === 2 && !m.clipped, `${w}x${h}: ${m.rows} switches in two columns, nothing to scroll (${JSON.stringify(m)})`);
}
await page.setViewport({ width: 700, height: 800 }); await sleep(120);
check(await page.evaluate(() => { const p = document.querySelector('.rd-sheet .pane'); return new Set([...p.querySelectorAll('.tog')].map(x => Math.round(x.getBoundingClientRect().left))).size === 1 && p.scrollWidth <= p.clientWidth; }), 'a narrow window gets one column, with no sideways scroll');
await page.setViewport({ width: 1280, height: 800 }); await sleep(120);

const at = () => page.evaluate(() => { const f = document.activeElement; return { k: f.dataset.set || f.dataset.hud || f.id || f.tagName, v: f.dataset.v, on: f.getAttribute('aria-checked'), ring: f.matches(':focus-visible') && getComputedStyle(f).outlineStyle !== 'none' }; });
const before = await page.evaluate(() => JSON.stringify([...document.querySelectorAll('.rd-sheet [aria-checked=true]')].map(b => b.dataset.v)));
const seen = [await at()];
for (let i = 0; i < 12; i++) { await page.keyboard.press('ArrowDown'); seen.push(await at()); }
check(new Set(seen.map(s => s.k)).size === 13 && seen.every(s => s.ring && s.on === 'true'), `Down visits every switch, ring shown (${seen.map(s => s.k).join(', ')})`);
check(before === await page.evaluate(() => JSON.stringify([...document.querySelectorAll('.rd-sheet [aria-checked=true]')].map(b => b.dataset.v))), 'and changes none of them');
while ((await at()).k !== 'fast') await page.keyboard.press('ArrowUp');
await page.keyboard.press('ArrowLeft'); await sleep(120);
const f = await at();
check(f.k === 'fast' && f.v === 'true' && f.on === 'true' && await page.evaluate(() => JSON.parse(localStorage.getItem('fdeg2.settings')).fast === true), `Left turns Fast mode on and the keyboard stays there (${JSON.stringify(f)})`);
await page.click('.rd-sheet [data-set="fast"][data-v="false"]'); await sleep(120);
check((await at()).k === 'fast', 'after a click the keyboard carries on from the switch you pressed');
await page.click('.rd-sheet [data-hud="map"][data-v="false"]'); await sleep(200);
const g = await at(); check(g.k === 'map' && g.v === 'false' && g.on === 'true', `the same for the small map (${JSON.stringify(g)})`);
await page.keyboard.press('ArrowLeft'); await sleep(200);
check(await page.evaluate(() => window.__world.minimap === true), 'and Left brings the small map back');
await page.keyboard.press('Escape'); await sleep(150);
check(await page.evaluate(() => !window.__round.sheet), 'Esc closes Settings');
// inside an office the same window is the menu: the round first, then places on number keys
await page.evaluate(() => window.__bus.emit('world:enter', { scenarioId: 'fs-onboard-01' }));
await page.waitForFunction(() => window.__round.R || document.querySelector('#round .rd-dock .btn'), { timeout: 15000 });
await page.evaluate(() => { if (!window.__round.R) document.querySelector('#round .rd-dock .btn').click(); }); await sleep(900);
await page.keyboard.press('Escape'); await sleep(250);
check((await at()).k === 'mBack', 'in a round, Esc opens the menu with the keyboard on Back to the round');
for (const [k, want] of [['1', 'notebook'], ['2', 'career'], ['3', 'learn']]) {
  await page.keyboard.press(k); await sleep(300);
  const got = await page.evaluate(() => window.__round.sheet); check(got === want, `and ${k} opens ${want} (${got})`);
  await page.evaluate(() => { window.__round.closeSheet(); window.__round.menu(); }); await sleep(200);
}
await page.keyboard.press('Enter'); await sleep(200);
check(await page.evaluate(() => !window.__round.sheet && !!window.__round.R), 'Enter goes back to the round');
check(errors.length === 0, `no page errors ${errors.slice(0, 2).join(' | ')}`);
await browser.close(); await site.close();
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
