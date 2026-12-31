// Hints in the page: easy mode gives more and sharper hints, marks them found, hard mode stops at one, and both the
// round and the game menu can switch modes. Needs a built page (npm run build). Usage: node tests/round/hints-ui.mjs
import puppeteer from 'puppeteer';
import { sizes } from '../sizes.mjs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const URL = 'file://' + path.join(ROOT, 'game/dist/index.html');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const check = (ok, msg) => { if (!ok) { fails++; console.log('FAIL ' + msg); } else console.log('ok   ' + msg); };
const b = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });

for (const [label, vp] of sizes([['desktop', { width: 1100, height: 900 }], ['phone', { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]])) {
  console.log('--- ' + label);
  const p = await b.newPage(); await p.setViewport(vp);
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  await p.setRequestInterception(true); p.on('request', r => /^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' }));
  await p.evaluateOnNewDocument(() => { try { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted' })); } catch (e) {} });
  await p.goto(URL); await p.waitForFunction(() => window.__round && window.__world?.city?.player, { timeout: 20000 });

  // The game menu switches hint mode.
  await p.evaluate(() => window.__world.hud.gameMenu.open()); await sleep(300);
  const before = await p.evaluate(() => document.querySelector('#hud [data-a="hints"]')?.textContent || '');
  check(/Hints: Easy/.test(before), `game menu shows the hint mode (${before.slice(0, 11)})`);
  await p.evaluate(() => document.querySelector('#hud [data-a="hints"]').click()); await sleep(200);
  const after = await p.evaluate(() => [document.querySelector('#hud [data-a="hints"]').textContent, JSON.parse(localStorage.getItem('fdeg2.settings')).hints]);
  check(/Hints: Hard/.test(after[0]) && after[1] === 'hard', `tapping it switches to hard and saves it (${after[1]})`);
  await p.evaluate(() => document.querySelector('#hud [data-a="hints"]').click()); await sleep(200);
  check(await p.evaluate(() => JSON.parse(localStorage.getItem('fdeg2.settings')).hints === 'easy'), 'tapping again switches back to easy');
  await p.evaluate(() => window.__world.hud.gameMenu.close()); await sleep(200);

  // Easy mode in a round.
  await p.evaluate(() => window.__bus.emit('world:enter', { scenarioId: 'fs-onboard-01' })); await sleep(2500);
  await p.evaluate(() => window.__round.go('discovery')); await sleep(800);
  const hintBtn = () => p.evaluate(() => { const h = document.querySelector('#round #hint'); return h ? h.textContent : null; });
  check(/costs a little/.test(await hintBtn() || ''), `the hint button is there (${await hintBtn()})`);
  const tap = async () => { await p.evaluate(() => document.querySelector('#round #hint').click()); await sleep(400); };
  await tap(); await tap(); await tap();
  const hs = await p.evaluate(() => window.__round.R.hints.map(h => [h.level, h.target, h.text]));
  check(hs.length === 3 && hs[0][0] === 1 && hs[2][0] === 3 && hs[0][1] === hs[2][1], `three taps sharpen one hint: ${hs.map(h => h[0] + ' ' + h[1]).join(', ')}`);
  const shown = await p.evaluate(() => [...document.querySelectorAll('#round .hints .hint, #round .hints .hint-old')].map(e => e.textContent.trim()));
  check(shown.length === 3 && /^Hint 3/.test(shown[2]), `all three show, newest last: "${(shown[2] || '').slice(0, 90)}"`);
  const q = hs[2][2].match(/“([^”]+)”/)[1], who = await p.evaluate(() => window.__round.R.hints[2].who);
  await p.evaluate(w => [...document.querySelectorAll('#round .chip')].find(x => x.dataset.id === w).click(), who); await sleep(500);
  await p.evaluate(q => { const t = document.querySelector('#round #q'); t.value = q; document.querySelector('#round #ask').click(); }, q); await sleep(2500);
  check(await p.evaluate(() => /Found/.test(document.querySelector('#round .hints .hint')?.textContent || '')), `asking the suggested question marks the hint found`);
  await tap();
  const h4 = await p.evaluate(() => window.__round.R.hints[3]);
  check(h4 && h4.level === 1 && h4.target !== hs[2][1], `the next hint moves on to something new (${h4 && h4.target}): "${h4 && h4.text}"`);
  await tap(); await tap();
  const rows = await p.evaluate(() => [...document.querySelectorAll('#round .hints .hint, #round .hints .hint-old')].map(e => e.querySelector('b').textContent));
  check(rows.join() === 'Hint 3,Hint 4,Hint 5,Hint 6', `found hints fold to their last step (${rows.join(', ')})`);

  // Hard mode from the round itself.
  await p.evaluate(() => document.querySelector('#round #hintMode').click()); await sleep(400);
  const hard = await p.evaluate(() => [document.querySelector('#round #hintMode')?.textContent, !!document.querySelector('#round #hint'), document.querySelector('#round .hint-note')?.textContent || '']);
  check(hard[0] === 'Hints: Hard' && !hard[1] && /one hint a round/.test(hard[2]), `switching to hard stops more hints here: "${hard[2]}"`);
  await p.evaluate(() => window.__round.menu()); await sleep(400);
  check(await p.evaluate(() => !!document.querySelector('.rd-sheet [data-set="hints"][data-v="hard"].on')), 'settings shows Hints: Hard');
  await p.evaluate(() => window.__round.closeSheet()); await sleep(300);

  // A fresh round in hard mode gives one hint at the who-and-topic level.
  await p.evaluate(() => { const C = window.__round; C.R = null; });
  await p.evaluate(() => { localStorage.removeItem('fdeg2.round'); });
  await p.evaluate(() => window.__bus.emit('world:enter', { scenarioId: 'hc-refill-01' })); await sleep(2500);
  await p.evaluate(() => window.__round.go('discovery')); await sleep(800);
  check(/one a round/.test(await hintBtn() || ''), `hard mode's button says one a round (${await hintBtn()})`);
  await tap();
  const one = await p.evaluate(() => [window.__round.R.hints.map(h => h.level), !!document.querySelector('#round #hint')]);
  check(one[0].length === 1 && one[0][0] === 2 && !one[1], `hard mode gives one hint at level 2 and no more`);
  check(!errs.length, `no page errors${errs.length ? ': ' + errs.join(' | ') : ''}`);
  await p.close();
}
await b.close();
console.log(fails ? `${fails} failed` : 'all passed');
process.exit(fails ? 1 : 0);
