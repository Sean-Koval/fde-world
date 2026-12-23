// Every window outside a round, on a desktop, a phone, a small phone and a phone on its side: it fits, it is centered,
// its words can be read, its buttons have names and are big enough to tap, focus stays inside, and Close, Escape and a
// tap outside all work.
//   node tests/round/windows.mjs [--no-build] [--sizes=desk,low,laptop14,hd,wide,qhd,ultra, and phone,small,side] [--only=yard,...] [--out=dir] [--list]
// --list prints every finding instead of the first few; --out saves a picture of each window.
import puppeteer from 'puppeteer';
import { LAPTOP, HD, WIDE } from '../sizes.mjs';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { serveFile } from '../serve.mjs';
import { look } from './look.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=')[1];
const has = k => process.argv.includes(`--${k}`);
if (!has('no-build')) execSync('npx vite build game --logLevel warn', { cwd: ROOT, stdio: 'inherit' });
const OUT = arg('out', '') && path.resolve(ROOT, arg('out', '')), ONLY = arg('only', '').split(',').filter(Boolean);
if (OUT) mkdirSync(OUT, { recursive: true });
const srv = await serveFile(path.join(ROOT, 'game/dist/index.html'));
const SIZES = { laptop14: { width: 1440, height: 900 }, qhd: { width: 2560, height: 1440 }, ultra: { width: 3440, height: 1440 }, desk: LAPTOP, hd: HD, wide: WIDE, low: { width: 1366, height: 660 }, phone: { width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, small: { width: 360, height: 640, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, side: { width: 844, height: 390, deviceScaleFactor: 1, isMobile: true, hasTouch: true } };
const BIG = { hd: 14, wide: 14, qhd: 17, ultra: 17 }; // the smallest lettering allowed on a big screen, in pixels on the page
const sleep = ms => new Promise(r => setTimeout(r, ms));
const day = n => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
const HIST = [['fs-onboard-01', 3.4, 'Hire'], ['rt-returns-01', 2.6, 'Lean no'], ['hc-refill-01', 3.8, 'Strong hire']].map(([sid, avg, verdict], i) => ({ sid, avg, verdict, date: day(6 - i * 2), scores: {}, weak: { discovery: 3, constraint: 3.6, judge: 2, injection: 3.6 }, af: 0 }));
const bus = (ev, p) => [([e, q]) => window.__bus.emit(e, q), [ev, p]];
const click = (ev, p, sel) => [([e, q, s]) => { window.__bus.emit(e, q); document.querySelector(s)?.click(); }, [ev, p, sel]];
const VIEWS = {
  menu: [() => window.__world.hud.gameMenu.open()], citymap: [() => window.__world.hud.gameMenu.openMap(true)],
  settings: bus('hud:menu', { back: true }),
  ...Object.fromEntries(['overview', 'profile', 'wardrobe', 'team', 'skills', 'systems', 'history', 'drills', 'save'].map(t => [`career-${t}`, bus('hud:career', { tab: t, back: true })])),
  'career-debrief': click('hud:career', { tab: 'history' }, '[data-h="2"]'), 'career-question': click('hud:career', { tab: 'drills' }, '[data-drill="judge"]'),
  learn: bus('hud:learn', { back: true }), lesson: click('hud:learn', {}, '[data-l]'), worldmap: bus('hud:worldmap', { back: true }),
  yard: bus('hud:yard', {}), 'yard-wire': bus('hud:yard', { game: 'wire' }), 'yard-logs': bus('hud:yard', { game: 'logs' }),
  docks: bus('hud:docks', {}), 'docks-jobs': bus('hud:docks', { view: 'jobs' }), 'docks-load': [() => { window.__bus.emit('hud:docks', { view: 'jobs' }); [...document.querySelectorAll('#round .pane button')].find(b => /^Load/.test(b.textContent) && !b.disabled)?.click(); }], 'docks-load': [() => { window.__bus.emit('hud:docks', { view: 'jobs' }); [...document.querySelectorAll('#round .pane button')].find(b => /^Load/.test(b.textContent) && !b.disabled)?.click(); }], 'docks-load': [() => { window.__bus.emit('hud:docks', { view: 'jobs' }); [...document.querySelectorAll('#round .pane button')].find(b => /^Load/.test(b.textContent) && !b.disabled)?.click(); }], 'docks-drill': bus('hud:docks', { view: 'drill' }),
  works: bus('hud:works', {}), 'works-draft': click('hud:works', {}, '[data-brief], [data-b]'), 'works-breaks': bus('hud:works', { game: 'breaks' }), 'works-napkin': bus('hud:works', { game: 'napkin' }),
  tower: bus('hud:tower', {}), 'tower-lift': bus('hud:tower', { lift: 1 }), 'tower-floor': bus('hud:tower', { floor: 1 }), 'tower-sort': bus('hud:tower', { sort: 3 }), notebook: bus('hud:notes', {}), 'tower-sort': bus('hud:tower', { sort: 3 }), notebook: bus('hud:notes', {}), 'tower-sort': bus('hud:tower', { sort: 3 }), notebook: bus('hud:notes', {}),
};
const results = []; let failed = 0;
const check = (ok, what, more) => { if (!ok) failed++; results.push(`${ok ? 'ok  ' : 'FAIL'} ${what}${!ok && more ? ` (${more})` : ''}`); };

const isOpen = () => { const s = document.querySelector('#round .rd-sheet .pane'); if (s) return true; return !!window.__world.hud.gameMenu.isOpen || [...document.querySelectorAll('#hud [role="dialog"]')].some(e => e.getBoundingClientRect().width && getComputedStyle(e).visibility !== 'hidden'); };

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await Promise.all(arg('sizes', 'desk,hd,low,wide').split(',').map(async size => {
  const page = await (await browser.createBrowserContext()).newPage(); await page.setViewport(SIZES[size]);
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluateOnNewDocument(h => {
    if (sessionStorage.getItem('__init')) return; sessionStorage.setItem('__init', '1'); localStorage.clear();
    localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted' })); localStorage.setItem('fdeg2.pro', JSON.stringify({ tier: 3, up: [1], hist: h, seen: true })); localStorage.setItem('fdeg2.guide', JSON.stringify('no'));
  }, HIST);
  await page.goto(srv.url, { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => window.__round && window.__world?.hud && window.__world.city?.player && window.__world.mode === 'city', { timeout: 90000 }); await sleep(1200);
  await page.evaluate(() => { window.__world.city.scene?.pause?.(); }); // the city stands still: it is not what is looked at here
  const shut = () => page.evaluate(() => { window.__round.closeSheet?.(); window.__world.hud.gameMenu.close(); });
  let n = 0;
  for (const [name, [fn, a]] of Object.entries(VIEWS)) {
    n++; if (ONLY.length && !ONLY.some(o => name.startsWith(o))) continue;
    await shut(); await page.evaluate(fn, a); await sleep(120);
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => { document.querySelectorAll('#round, #hud').forEach(e => e.getAnimations({ subtree: true }).forEach(x => { try { x.finish(); } catch (err) { /* it loops */ } })); r(); })));
    const v = await page.evaluate(look), at = `${size} ${name}`;
    if (OUT) await page.screenshot({ path: path.join(OUT, `${size}-${String(n).padStart(2, '0')}-${name}.png`) });
    if (!v) { check(false, `${at}: opens`); continue; }
    const list = (l, k = 4) => { const u = [...new Set(l)]; return (has('list') ? u : u.slice(0, k)).join(' | ') + (!has('list') && u.length > k ? ` and ${u.length - k} more` : ''); };
    check(v.fits && v.mid && !v.side && !v.wide.length, `${at}: fits and is centered`, `box ${v.box}; ${v.side ? 'scrolls sideways; ' : ''}${list(v.wide)}`);
    check(v.close, `${at}: Close is top right`); check(v.focus, `${at}: focus is inside`);
    check(!v.dim.length, `${at}: words stand out`, list(v.dim)); check(!v.tiny.length, `${at}: no tiny words`, list(v.tiny));
    if (BIG[size]) check(v.least >= BIG[size], `${at}: words grow with the screen`, `smallest ${v.least}px`);
    check(!v.small.length, `${at}: buttons are big enough to tap`, list(v.small)); check(!v.noname.length, `${at}: every control has a name`, list(v.noname)); check(!v.typed.length, `${at}: no typed symbols`, list(v.typed));
    if (v.cut.length && has('list')) results.push(`note ${at}: cut short: ${list(v.cut)}`);
    // Tab never leaves the window
    if (size === 'desk' || size === 'qhd') { let kept = true; for (let i = 0; i < 6; i++) { await page.keyboard.press('Tab'); } for (let i = 0; i < 9; i++) { await page.keyboard.down('Shift'); await page.keyboard.press('Tab'); await page.keyboard.up('Shift'); } kept = await page.evaluate(() => !!document.activeElement.closest('#round .rd-sheet, #hud [role="dialog"], .gm')); check(kept, `${at}: Tab stays inside`); }
    await page.evaluate(() => document.activeElement?.blur?.()); await page.keyboard.press('Escape'); await sleep(60);
    let open = await page.evaluate(isOpen); if (open && name === 'citymap') { await page.keyboard.press('Escape'); await sleep(60); open = await page.evaluate(isOpen); } // the map steps back to the menu it came from
    check(!open, `${at}: Escape closes it`);
    if (size === 'desk' || size === 'qhd') { await shut(); await page.evaluate(fn, a); await sleep(120); await page.mouse.click(6, 420); await sleep(60); check(!(await page.evaluate(isOpen)), `${at}: a click outside closes it`); }
  }
  check(!errs.length, `${size}: no page errors`, errs.slice(0, 3).join(' | ')); await page.close();
}));
await browser.close(); srv.close?.();
const order = { FAIL: 0, note: 1, 'ok  ': 2 }; results.sort((x, y) => order[x.slice(0, 4)] - order[y.slice(0, 4)]).forEach(l => console.log(l));
process.exit(failed ? 1 : 0);
