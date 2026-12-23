// The same windows in the other states a player can be in: the plain list look, reduced motion, and settings and progress
// saved by the first version of the game.
//   node tests/round/states.mjs [--no-build] [--out=dir]
import puppeteer from 'puppeteer';
import { sizes } from '../sizes.mjs';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { serveFile } from '../serve.mjs';
import { look } from './look.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = (process.argv.find(a => a.startsWith('--out=')) || '').slice(6); if (OUT) mkdirSync(OUT, { recursive: true });
if (!process.argv.includes('--no-build')) execSync('npx vite build game --logLevel warn', { cwd: ROOT, stdio: 'inherit' });
const srv = await serveFile(path.join(ROOT, 'game/dist/index.html')), sleep = ms => new Promise(r => setTimeout(r, ms));
let failed = 0; const check = (ok, what, more = '') => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${!ok && more ? ` (${more})` : ''}`); };
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const PHONE = { width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, DESK = { width: 1280, height: 800 };
const open = async (vp, keys, media) => {
  const page = await (await browser.createBrowserContext()).newPage(); await page.setViewport(vp); page.errs = []; page.on('pageerror', e => page.errs.push(e.message));
  if (media) await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  await page.evaluateOnNewDocument(k => { if (sessionStorage.getItem('i')) return; sessionStorage.setItem('i', '1'); localStorage.clear(); for (const [a, b] of Object.entries(k)) localStorage.setItem(a, JSON.stringify(b)); }, keys);
  await page.goto(srv.url, { waitUntil: 'load', timeout: 90000 }); await page.waitForFunction(() => window.__round && window.__bus && window.__world?.hud, { timeout: 90000 }); return page;
};
const shot = async (page, name) => { if (OUT) await page.screenshot({ path: path.join(OUT, `${name}.png`) }); };
const good = async (page, at, sel) => {
  const v = await page.evaluate(look, sel || null); if (!v) { check(false, `${at}: opens`); return; }
  for (const [k, say] of [['dim', 'words stand out'], ['tiny', 'no tiny words'], ['noname', 'every control has a name'], ['wide', 'nothing off the side'], ['typed', 'no typed symbols']]) check(!v[k].length, `${at}: ${say}`, [...new Set(v[k])].slice(0, 5).join(' | '));
};
const hist = [{ sid: 'fs-onboard-01', avg: 3.4, verdict: 'Hire', date: '2026-12-10', scores: {}, weak: { discovery: 3 }, af: 0 }];

await Promise.all([
  // the plain list: no city at all, every window still opens from the page's own buttons
  ...sizes([['desk', DESK], ['phone', PHONE]]).map(async ([size, vp]) => {
    const page = await open(vp, { 'fdeg2.settings': { mode: 'scripted', look: 'calm' }, 'fdeg2.pro': { tier: 2, hist, seen: true }, 'fdeg2.guide': 'no' });
    await sleep(900); await shot(page, `${size}-plain-list`); await good(page, `${size} plain list`, '#round');
    check(await page.evaluate(() => !!document.querySelector('#boot-msg.gone') || !document.querySelector('#boot-msg') || getComputedStyle(document.querySelector('#boot-msg')).opacity === '0'), `${size} plain list: the start screen has gone`);
    for (const [ev, p, name] of [['hud:menu', {}, 'settings'], ['hud:career', { tab: 'overview' }, 'career'], ['hud:learn', {}, 'learn']]) {
      await page.evaluate(([e, q]) => window.__bus.emit(e, q), [ev, p]); await sleep(450); await shot(page, `${size}-plain-${name}`); await good(page, `${size} plain ${name}`);
      await page.keyboard.press('Escape'); await sleep(80); check(await page.evaluate(() => !document.querySelector('.rd-sheet')), `${size} plain ${name}: Escape goes back to the list`);
    }
    await page.evaluate(() => window.__round.startRound('rt-returns-01')); await sleep(700); await page.waitForFunction(() => !document.querySelector('.svd.busy'), { timeout: 5000 }).catch(() => {}); await sleep(250); await shot(page, `${size}-plain-brief`); await good(page, `${size} plain brief`, '#round');
    check(!page.errs.length, `${size} plain list: no page errors`, page.errs[0]); await page.close();
  }),
]);
await Promise.all([ // two or three pages at a time, so a busy computer keeps up
  // reduced motion: from the game's own switch and from the computer's setting, nothing in a window moves by itself
  ...[['switch', { reducedMotion: true }, false], ['computer setting', {}, true]].map(async ([how, set, media]) => {
    const page = await open(DESK, { 'fdeg2.settings': { mode: 'scripted', ...set }, 'fdeg2.pro': { tier: 3, hist, seen: true }, 'fdeg2.guide': 'no' }, media);
    await page.waitForFunction(() => window.__round && window.__world.city?.player && window.__world.mode === 'city', { timeout: 90000 }); await sleep(1500);
    for (const [name, fn] of [['settings', () => window.__bus.emit('hud:menu', {})], ['wardrobe', () => window.__bus.emit('hud:career', { tab: 'wardrobe' })], ['game menu', () => { window.__round.closeSheet(); window.__world.hud.gameMenu.open(); }], ['closing card', () => { window.__world.hud.gameMenu.close(); window.__shots.endCard(window.__round, { sc: { id: 'fs-wealth-01', company: 'Pellham Wealth Partners' }, res: { verdict: 'Hire', avg: 3.4 }, moved: 'up', open: ['Pellham Wealth Partners'] }); }]]) {
      await page.evaluate(fn); await sleep(350);
      const moving = await page.evaluate(() => [...document.querySelectorAll('#hud, #round')].flatMap(e => e.getAnimations({ subtree: true })).filter(a => a.playState === 'running' && a.effect.getComputedTiming().duration > 20 && a.effect.target.getBoundingClientRect().width).map(a => `${a.effect.target.className || a.effect.target.tagName} ${a.animationName || a.transitionProperty}`));
      check(!moving.length, `reduced motion by ${how}, ${name}: still`, [...new Set(moving)].slice(0, 4).join(' | ')); await shot(page, `still-${how.split(' ')[0]}-${name.replace(' ', '-')}`);
    }
    check(!page.errs.length, `reduced motion by ${how}: no page errors`, page.errs[0]); await page.close();
  }),
  // progress and settings from the first version still load, and the menus show them
  (async () => {
    const page = await open(DESK, { 'fdeg1.set': { mode: 'scripted', fast: true, look: 'pixel' }, 'fdeg1.pro': { tier: 3, hist, seen: true } });
    await page.waitForFunction(() => window.__round && window.__world.city?.player && window.__world.mode === 'city', { timeout: 90000 }); await sleep(800);
    await page.evaluate(() => window.__bus.emit('hud:career', { tab: 'history' })); await sleep(350); const t = await page.evaluate(() => document.querySelector('.rd-sheet').textContent);
    check(/Larchmont/.test(t) && /Hire/.test(t), 'a first-version save: the old round is in the list'); await shot(page, 'old-save-rounds');
    await page.evaluate(() => window.__bus.emit('hud:menu', {})); await sleep(350);
    check(await page.evaluate(() => { const row = [...document.querySelectorAll('.rd-sheet .tog')].find(r => /^\s*Fast mode/.test(r.textContent)); return /On/.test(row?.querySelector('.on, [aria-checked="true"]')?.textContent || ''); }), 'a first-version save: fast mode is still on in Settings'); await shot(page, 'old-save-settings');
    await page.evaluate(() => { window.__round.closeSheet(); window.__world.hud.gameMenu.open(); }); await sleep(350); check(await page.evaluate(() => /tier 3/i.test(document.querySelector('#hud').textContent)), 'a first-version save: the badge shows tier 3'); check(!page.errs.length, 'a first-version save: no page errors', page.errs[0]); await page.close();
  })(),
]);
await browser.close(); srv.close?.(); process.exit(failed ? 1 : 0);
