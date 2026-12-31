// Offers outside a round (resume a saved round, the guided first round) survive the player opening and closing a
// sheet: the world map, the career page, the menu. Before this, opening any sheet cleared #round and the offer was
// gone; the guided-round offer is only made once, so a new player who opened the map first never saw it again.
// Desktop and phone. Needs a built page (npm run build). Usage: node tests/round/pills-ui.mjs [--dist path/to/index.html]
import puppeteer from 'puppeteer';
import { sizes, PHONES } from '../sizes.mjs';
import { seedFirstLoad } from '../seed.mjs';
import { serveFile } from '../serve.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = process.argv.includes('--dist') ? path.resolve(process.argv[process.argv.indexOf('--dist') + 1]) : path.join(ROOT, 'game/dist/index.html');
// Served over http, not file://: Chrome's file:// localStorage sometimes drops a page's writes, which made the
// resume-after-reload check fail now and then though the game saved correctly.
const SITE = await serveFile(DIST);
const URL = SITE.url;
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const check = (ok, msg) => { if (!ok) { fails++; console.log('FAIL ' + msg); } else console.log('ok   ' + msg); };
const b = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });

for (const [label, vp] of sizes([['desktop', { width: 1100, height: 900 }], ['phone', { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]])) {
  console.log('--- ' + label);
  const p = await b.newPage(); await p.setViewport(vp);
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.setRequestInterception(true); p.on('request', r => SITE.allows(r.url()) || /^(data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' }));
  const unseed = await seedFirstLoad(p, () => {
    try { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', fast: true, testing: true })); } catch (e) {}
  });
  await p.goto(URL); await unseed(); await p.waitForFunction(() => window.__round && window.__world?.city?.player, { timeout: 20000 }); await sleep(400);
  const pill = re => p.evaluate(s => [...document.querySelectorAll('#round .rd-pill')].some(x => new RegExp(s).test(x.textContent)), re);
  const sheet = () => p.evaluate(() => window.__round.sheet);

  // 1. The guided-round offer stays through the world map, the career page and the menu, closed each way.
  check(await pill('Sam, a senior FDE'), 'first launch offers a guided round');
  await p.evaluate(() => window.__round.worldMap()); await sleep(250);
  check((await sheet()) === 'worldmap', 'the world map opens');
  check(await pill('Sam, a senior FDE'), 'the guided-round offer is still there under the world map');
  await p.evaluate(() => window.__round.closeSheet()); await sleep(250);
  check(await pill('Sam, a senior FDE'), 'closing the world map keeps the guided-round offer');
  await p.evaluate(() => window.__round.progress()); await sleep(250);
  await p.evaluate(() => window.__round.career('badges')); await sleep(250);
  check(/career/.test(await sheet()) && await pill('Sam, a senior FDE'), 'switching career tabs keeps the offer');
  await p.keyboard.press('Escape'); await sleep(250);
  check(!(await sheet()) && await pill('Sam, a senior FDE'), 'Esc closes the career page and keeps the offer');
  await p.evaluate(() => window.__round.menu()); await sleep(250);
  await p.evaluate(() => document.querySelector('.rd-sheet #shX').click()); await sleep(250);
  check(!(await sheet()) && await pill('Sam, a senior FDE'), 'the Close button on the menu keeps the offer');
  check(await p.evaluate(() => document.querySelectorAll('#round .rd-sheet').length === 0 && document.querySelectorAll('#round > .rd-float').length === 1), 'nothing is left behind but the offer');
  await p.evaluate(() => [...document.querySelectorAll('#round .rd-pill')].find(x => /Sam, a senior FDE/.test(x.textContent)).querySelector('[data-a="x"]').click()); await sleep(200);
  check(!(await pill('Sam, a senior FDE')), "I'll explore still closes the offer");

  // 2. A saved round's resume offer survives the map, and Resume still restores the round.
  await p.evaluate(() => window.__bus.emit('world:enter', { scenarioId: 'fs-onboard-01' }));
  await p.waitForFunction(() => window.__round.R && window.__round.R.scr === 'brief', { timeout: 15000 });
  await p.evaluate(() => { const C = window.__round; C.R.scr = 'discovery'; C.save(true); });
  await p.reload({ waitUntil: 'load' }); await p.waitForFunction(() => window.__round, { timeout: 20000 });
  const offered = !!(await p.waitForFunction(() => [...document.querySelectorAll('#round .rd-pill')].some(x => /Round in progress/.test(x.textContent)), { timeout: 8000 }).catch(() => null));
  check(offered, 'reload offers to resume the saved round');
  await p.evaluate(() => window.__round.worldMap()); await sleep(250);
  await p.evaluate(() => window.__round.closeSheet()); await sleep(250);
  check(await pill('Round in progress'), 'opening and closing the world map keeps the resume offer');
  await p.evaluate(() => [...document.querySelectorAll('#round .rd-pill')].find(x => /Round in progress/.test(x.textContent)).querySelector('[data-a="go"]').click());
  const back = !!(await p.waitForFunction(() => window.__round.R && window.__round.R.sid === 'fs-onboard-01', { timeout: 8000 }).catch(() => null));
  check(back, 'Resume still restores the round after the map');
  check(!errs.length, `no page errors${errs.length ? ': ' + errs.slice(0, 2).join(' | ') : ''}`);
  await p.close();
}
// a phone on its side: the first offer stays clear of the small map, the stick and the action button, and its buttons take a tap
for (const [w, h] of PHONES ? [[844, 390], [667, 375]] : []) {
  const p = await b.newPage(); await p.setViewport({ width: w, height: h, isMobile: true, hasTouch: true, isLandscape: true });
  await p.setRequestInterception(true); p.on('request', r => SITE.allows(r.url()) || /^(data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' }));
  const unseed = await seedFirstLoad(p, () => { try { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', fast: true, testing: true })); } catch (e) {} });
  await p.goto(URL); await unseed(); await p.waitForFunction(() => window.__world?.city?.player && document.querySelector('.rd-pill .btn') && !document.querySelector('#boot-msg'), { timeout: 30000 }); await sleep(700);
  const r = await p.evaluate(() => { const e = document.querySelector('.rd-pill'), a = e.getBoundingClientRect(), on = [...document.querySelectorAll('#hud .minimap, #hud .stick, #hud .act, #hud .hud-panel')].filter(x => x.offsetWidth && getComputedStyle(x).visibility !== 'hidden').filter(x => { const q = x.getBoundingClientRect(); return Math.min(a.right, q.right) - Math.max(a.left, q.left) > 1 && Math.min(a.bottom, q.bottom) - Math.max(a.top, q.top) > 1; }).map(x => x.className);
    const taps = [...e.querySelectorAll('button')].map(x => { const q = x.getBoundingClientRect(), t = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return x.contains(t) && q.bottom <= innerHeight; }); return { on, taps }; });
  check(!r.on.length && r.taps.length >= 2 && r.taps.every(Boolean), `${w}x${h}: the offer is clear of the map and the controls, and every button takes a tap (${r.on.join(', ') || 'clear'}, ${r.taps})`);
  if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/pill-${w}.png` }); await p.close();
}
await b.close();
await SITE.close();
console.log(fails ? `${fails} FAILED` : 'all ok');
process.exit(fails ? 1 : 0);
