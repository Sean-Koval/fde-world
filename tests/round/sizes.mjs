// The game is played on laptops and desktops: a floor and a talk at a short laptop window, a usual one and a big monitor,
// with keys only. Nothing hangs off the screen, a talk fits its tray without scrolling, and Escape steps away.
// Usage: node tests/round/sizes.mjs [--no-build]
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveFile } from '../serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), DIR = '/tmp/fde-sizes-dist';
if (!process.argv.includes('--no-build')) execSync(`npx vite build game --outDir ${JSON.stringify(DIR)} --emptyOutDir --logLevel warn`, { cwd: ROOT, stdio: 'inherit' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const check = (ok, msg) => { if (!ok) fails++; console.log((ok ? 'ok   ' : 'FAIL ') + msg); };
const site = await serveFile(DIR + '/index.html'), browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [w, h] of [[1280, 620], [1440, 790], [2560, 1440]]) {
  const p = await browser.newPage(), errs = [], at = `${w}x${h}`; p.on('pageerror', e => errs.push(e.message)); await p.setViewport({ width: w, height: h });
  await p.setRequestInterception(true); p.on('request', q => site.allows(q.url()) || /^(data|blob):/.test(q.url()) ? q.continue() : q.respond({ status: 200, body: '' }));
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', practiceAll: true })); localStorage.setItem('fdeg2.learn', JSON.stringify({ guide: 'done', read: {}, check: {} })); });
  await p.goto(site.url); const ev = (f, ...a) => p.evaluate(f, ...a), until = (f, ...a) => p.waitForFunction(f, { timeout: 30000 }, ...a);
  await until(() => window.__world?.city?.player && window.__round);
  const off = () => ev(() => { const out = []; for (const e of document.querySelectorAll('#round button, #round textarea, #round .frame, #hud button')) { const r = e.getBoundingClientRect(), c = getComputedStyle(e); if (!r.width || c.visibility === 'hidden' || c.opacity === '0' || e.closest('.history')) continue; let q = e.parentElement, scrolls = false; while (q && q !== document.body) { if (/auto|scroll/.test(getComputedStyle(q).overflowY) && q.scrollHeight > q.clientHeight + 1) scrolls = true; q = q.parentElement; } if (r.left < -1 || r.right > innerWidth + 1 || (!scrolls && (r.top < -1 || r.bottom > innerHeight + 1))) out.push(`${e.id || e.className} ${(e.textContent || '').trim().slice(0, 20)}`); } return out.slice(0, 4); });
  await ev(() => window.__round.enter('hc-trials-01')); await until(() => window.__world.mode === 'office' && !window.__world.hud.irisClosed); await ev(() => window.__round.go('discovery')); await until(() => window.__world.office.mode === 'walk'); await sleep(500);
  let o = await off(); check(!o.length, `${at}: the floor has everything on the screen ${o.join(' | ')}`);
  await p.keyboard.press('1'); await until(() => document.querySelector('#round #q')); await sleep(300); await p.focus('#round #q'); await p.keyboard.type('What does a normal Monday look like for you?'); await p.keyboard.press('Enter'); await until(() => !window.__round.busy && window.__round.R.log.length > 0); await sleep(400);
  o = await off(); const m = await ev(() => { const x = document.querySelector('#round .rd-main'); return [x.scrollHeight, x.clientHeight]; });
  check(!o.length && m[0] <= m[1] + 1, `${at}: a talk fits its tray (${m.join(' in ')}) ${o.join(' | ')}`);
  for (let i = 0; i < 2 && await ev(() => !!window.__round.R.with); i++) { await p.keyboard.press('Escape'); await sleep(150); }
  check(await ev(() => !window.__round.R.with && window.__world.office.mode === 'walk'), `${at}: Escape steps away`);
  check(!errs.length, `${at}: no page errors ${errs.slice(0, 2).join(' | ')}`); await p.close();
}
await browser.close(); await site.close();
console.log(fails ? 'sizes: FAILED' : 'sizes: passed'); process.exit(fails ? 1 : 0);
