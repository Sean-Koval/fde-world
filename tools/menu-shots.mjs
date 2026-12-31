// Pictures of every menu and panel outside a round (a design aid, not a test). tools/ui-shots.mjs does the rounds.
//   node tools/menu-shots.mjs [--dist=file] [--out=dir] [--sizes=desk,phone] [--only=hud,menu,...]
import puppeteer from 'puppeteer';
import { mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=')[1];
const OUT = path.resolve(ROOT, arg('out', 'tests/out/menus')), URL = pathToFileURL(path.resolve(ROOT, arg('dist', 'game/dist/index.html'))).href;
const ONLY = arg('only', '').split(',').filter(Boolean);
const SIZES = { laptop14: { width: 1440, height: 900 }, hd: { width: 1920, height: 1080 }, qhd: { width: 2560, height: 1440 }, ultra: { width: 3440, height: 1440 }, desk: { width: 1280, height: 800 }, laptop: { width: 1366, height: 660 }, phone: { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, small: { width: 360, height: 640, deviceScaleFactor: 2, isMobile: true, hasTouch: true }, side: { width: 844, height: 390, deviceScaleFactor: 2, isMobile: true, hasTouch: true } };
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const errors = [];
const day = n => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
const HIST = [['fs-onboard-01', 3.4, 'Hire'], ['rt-returns-01', 2.6, 'Lean no'], ['hc-refill-01', 3.8, 'Strong hire']].map(([sid, avg, verdict], i) => ({ sid, name: { 'fs-onboard-01': 'Larchmont Community Credit Union', 'rt-returns-01': 'Cairnline Outfitters', 'hc-refill-01': 'Brightwater Family Clinics' }[sid], avg, verdict, date: day(6 - i * 2), scores: {}, weak: { discovery: 3, constraint: 3.6, judge: 2, injection: 3.6 }, af: 0 }));
const VIEWS = [
  ['hud', () => {}],
  ['menu', () => window.__world.hud.gameMenu.open()],
  ['map', () => window.__world.hud.gameMenu.openMap(true)],
  ['settings', () => window.__bus.emit('hud:menu', { back: true })],
  ['settings-end', () => { const p = document.querySelector('#round .pane'); p.scrollTop = p.scrollHeight; }],
  ...['overview', 'profile', 'wardrobe', 'team', 'skills', 'systems', 'history', 'drills', 'save'].map(t => [`career-${t}`, t => window.__bus.emit('hud:career', { tab: t, back: true }), t]),
  ['career-debrief', () => { window.__bus.emit('hud:career', { tab: 'history', back: true }); document.querySelector('[data-h="2"]').click(); }],
  ['career-question', () => { window.__bus.emit('hud:career', { tab: 'drills', back: true }); document.querySelector('[data-drill="judge"]').click(); }],
  ['career-companies', () => { window.__round.drill = null; window.__bus.emit('hud:career', { tab: 'overview', back: true }); document.querySelector('.cr-lot:not(.locked)').click(); setTimeout(() => document.querySelector('.cr-map').scrollIntoView(), 60); }],
  ['career-badges', () => { window.__bus.emit('hud:career', { tab: 'overview', back: true }); const p = document.querySelector('#round .pane'); p.scrollTop = p.scrollHeight; }],
  ['learn', () => window.__bus.emit('hud:learn', { back: true })],
  ['world', () => window.__bus.emit('hud:worldmap', { back: true })],
  ['offer-resume', () => { const C = window.__round; C.setSetting('practiceAll', true); C.startRound('fs-onboard-01'); C.save(true); C.exitOffice(); C.offerResume(); }],
  ['offer-drill', () => { document.querySelectorAll('.rd-pill').forEach(p => p.closest('.rd-float').remove()); window.__shots.offerDrill(window.__round); }],
  ['toast', () => { document.querySelectorAll('.rd-pill').forEach(p => p.closest('.rd-float').remove()); window.__round.toast('Badge: Calm under curveballs'); }],
  ['promotion', () => window.__shots.endCard(window.__round, { sc: { id: 'fs-wealth-01', company: 'Pellham Wealth Partners' }, res: { verdict: 'Hire', avg: 3.4 }, moved: 'up', open: ['Pellham Wealth Partners', 'Northfield Commercial', 'Ashby Kerr LLP', 'Halvorsen Health Research', 'Altamira Mobile'] })],
  ['leave', () => { document.querySelector('.rd-promo [data-ok]')?.click(); window.__round.dropSaved(); window.__round.startRound('fs-onboard-01'); setTimeout(() => window.__round.leaveAsk(), 250); }],
  ['save-trouble', () => { window.__round.closeOverlay(); window.__round.saveProblem(null, 'conflict'); }],
  ['round-menu', () => { window.__round.closeOverlay(); window.__round.menu(); }],
  ['switch', () => { window.__round.closeSheet(); window.__round.save(true); window.__round.exitOffice(); const C = window.__round; C.askSwitch(C.savedRound(), { ...C.sc || C.savedRound().sc, id: 'rt-returns-01', company: 'Cairnline Outfitters' }); }],
  ['plain-list', () => { const C = window.__round; C.exitOffice(); C.setSetting('look', 'calm'); }],
  ['notes', () => window.__bus.emit('hud:notes', {})],
];
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
await Promise.all(arg('sizes', 'desk,phone').split(',').map(async size => {
  const page = await (await browser.createBrowserContext()).newPage(); await page.setViewport(SIZES[size]);
  page.on('pageerror', e => errors.push(`[${size}] ${e.message}`));
  await page.evaluateOnNewDocument(h => {
    if (sessionStorage.getItem('__init')) return; sessionStorage.setItem('__init', '1'); localStorage.clear();
    localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted' }));
    localStorage.setItem('fdeg2.pro', JSON.stringify({ tier: 3, up: [1], hist: h, seen: true }));
    localStorage.setItem('fdeg2.guide', JSON.stringify('no'));
  }, HIST);
  await page.goto(URL, { waitUntil: 'load' });
if (!ONLY.length || ONLY.includes('start')) { // the start screen, held still by leaving the scripts off
    const p0 = await browser.newPage(); await p0.setViewport(SIZES[size]); await p0.setJavaScriptEnabled(false); await p0.goto(URL); await sleep(300);
    await p0.screenshot({ path: path.join(OUT, `${size}-00-start.png`) }); await p0.close();
  }
  await page.waitForFunction(() => window.__world?.hud && window.__world.city?.player && window.__world.mode === 'city', { timeout: 60000 }); await sleep(2500);
  let n = 0;
  for (const [name, fn, a] of VIEWS) {
    n++; if (ONLY.length && !ONLY.some(o => name.startsWith(o))) continue;
    if (!name.endsWith('-end')) await page.evaluate(() => { window.__round.closeSheet?.(); window.__world.hud.gameMenu.close(); });
    await page.evaluate(fn, a); await sleep(/^(offer|leave|switch|plain)/.test(name) ? 1900 : 500);
    // anything wider than the screen, or cut off inside its own box
    const cut = await page.evaluate(() => [...document.querySelectorAll('#hud button, #round button, #round h1, #round h2, #round b, #hud b')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > innerWidth + 1 || r.left < -1); }).slice(0, 5).map(e => (e.textContent || e.className).trim().slice(0, 30)));
    if (cut.length) console.log(`${size} ${name}: off screen: ${cut.join(' | ')}`);
    await page.screenshot({ path: path.join(OUT, `${size}-${String(n).padStart(2, '0')}-${name}.png`) });
  }
  await page.close();
}));
await browser.close();
console.log(errors.length ? `page errors:\n${errors.join('\n')}` : 'no page errors');
