// The notebook beside the page: on every step of a round, on a laptop and on a big screen, opening it never covers the
// page, the buttons under it or Sam's tips.
//   node tests/round/notebook.mjs [--no-build]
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
await page.evaluate(() => window.__bus.emit('world:enter', { scenarioId: 'fs-onboard-01' }));
await page.waitForFunction(() => window.__round.R || document.querySelector('#round .rd-dock .btn'), { timeout: 15000 });
await page.evaluate(() => { if (!window.__round.R) document.querySelector('#round .rd-dock .btn').click(); }); await sleep(700);
for (const scr of ['brief', 'framing', 'plan', 'design', 'evals', 'exec']) {
  await page.evaluate(s => window.__round.go(s), scr); await sleep(350);
  for (const [w, h] of [[1280, 800], [1366, 768], [1440, 900], [1920, 1080]]) {
    await page.setViewport({ width: w, height: h }); await page.evaluate(() => window.__round.notebook()); await sleep(180);
    const m = await page.evaluate(() => {
      const pane = document.querySelector('.rd-sheet[data-name=notebook] .pane').getBoundingClientRect().left, out = {};
      for (const [k, q] of [['page', '#round .rd-main .wrap'], ['buttons', '#round .rd-dock .row'], ['tips', '#round .gd-tip']]) { const e = document.querySelector(q), r = e?.getBoundingClientRect(); if (r?.width) out[k] = [Math.round(r.left), Math.round(r.right - pane), Math.round(r.width)]; }
      return out;
    });
    const bad = Object.entries(m).filter(([, [left, over, wide]]) => over > 0 || left < 0 || wide < 500);
    check(!bad.length, `${scr} at ${w}x${h}: nothing lies under the notebook${bad.length ? ` (${bad.map(([k, v]) => `${k} left ${v[0]}, ${v[1]} px under, ${v[2]} wide`).join('; ')})` : ''}`);
    await page.evaluate(() => window.__round.closeSheet());
  }
}
check(errors.length === 0, `no page errors ${errors.slice(0, 2).join(' | ')}`);
await browser.close(); await site.close();
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
