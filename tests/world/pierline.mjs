// The end of Harbor Park's long pier in the browser: walk there, cast, wait, land it, read the card, open the log. Walking
// off, Esc and a missed bite just bring the line in; a sheet over the street has the keys; an old save has an empty log.
//   node tests/world/pierline.mjs [--no-build] [--shots=DIR]
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), DIST = path.join(ROOT, 'game/dist/index.html');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
const SHOTS = process.argv.find(a => a.startsWith('--shots='))?.slice(8); if (SHOTS) mkdirSync(SHOTS, { recursive: true });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let fails = 0; const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 800 });
const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error' && !/net::|Failed to load/.test(m.text())) errors.push(m.text()); });
await page.setRequestInterception(true);
page.on('request', (r) => /^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' }));
// a save from before there was a log, left in the park
await page.evaluateOnNewDocument((q) => { try { if (!localStorage.getItem('pier-test')) { localStorage.clear(); localStorage.setItem('pier-test', '1'); localStorage.setItem('fdeg2.settings', JSON.stringify({ season: 'summer', weather: 'clear' })); if (q) localStorage.setItem('fdeg2.world.quality', '"high"'); } } catch (e) { /* none */ } }, !!SHOTS);
const load = async () => { await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' }); await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 40000 }); await sleep(500); };
await load();
await page.evaluate(() => { const w = window.__world; w.forceNight = 0; w.forceWeather = 'clear'; w.city.switchPlace('park', { hq: true }); });
await page.waitForFunction(() => window.__world.city?.place === 'park' && window.__world.mode === 'city' && window.__world.city.state === 'city' && window.__world.city.pierLine, { timeout: 20000 }); await sleep(500);
const S = () => page.evaluate(() => { const c = window.__world.city, l = c.pierLine; return { state: l.state, active: c.active?.kind || null, card: !!document.querySelector('#harbor-card'), sheet: document.body.classList.contains('rd-sheet-open'), prompt: document.querySelector('#hud .prompt:not(.hidden)')?.textContent || '', got: JSON.parse(localStorage.getItem('fdeg2.harbour') || 'null')?.got || {}, focus: document.activeElement?.textContent || '', x: c.player.x, y: c.player.y, at: l.at, menu: !!window.__world.hud.gameMenu?.isOpen }; });
const until = async (f, ms = 25000) => { const t0 = Date.now(); let s = await S(); while (!f(s) && Date.now() - t0 < ms) { await sleep(40); s = await S(); } return s; };
const force = (id, wait, hold = 20) => page.evaluate((id, wait, hold) => { window.__world.city.pierLine.force = { id, wait, hold }; }, id, wait, hold);
const shot = (n) => SHOTS && page.screenshot({ path: path.join(SHOTS, n + '.png') });
const stand = () => page.evaluate(() => { const c = window.__world.city; c.cancelPath(); c.player.body.reset(c.pierLine.at.x, c.pierLine.at.y); c.player.body.setVelocity(0, 0); });

if (SHOTS) await page.addStyleTag({ content: '#round, #hud .hint { visibility: hidden !important }' });
// on foot: from the boardwalk to the spot, by one click there
await page.evaluate(() => { const c = window.__world.city, m = c.city.marina; c.player.body.reset((m.x0 + 1) * 16, 44 * 16); c.player.body.setVelocity(0, 0); c.tapMove(c.pierLine.at.x, c.pierLine.at.y); });
let s = await until((s) => s.active === 'pierline' && Math.hypot(s.x - s.at.x, s.y - s.at.y) < 6, 60000);
check(s.active === 'pierline', `you can walk to the end of the pier (${Math.round(s.x)},${Math.round(s.y)}), and it offers a cast ("${s.prompt}")`);
check(/cast/i.test(s.prompt) && Object.keys(s.got).length === 0, 'an old save starts with an empty log'); await sleep(500); await shot('pier-idle');
await force('jack', 0.5); await page.keyboard.press('e'); s = await until((s) => s.state !== 'idle');
check(s.state === 'fling' || s.state === 'wait', 'E casts'); s = await until((s) => s.state === 'bite');
check(s.state === 'bite', 'something bites'); await page.keyboard.press('e'); s = await until((s) => s.card);
check(s.card && s.got.jack === 1 && s.sheet, 'landing it shows its card and writes it down'); check(/cast again/i.test(s.focus), `the keyboard is on Cast again (${s.focus})`); await sleep(300); await shot('card-fish');
// the street holds still behind the card
const x0 = s.x; await page.keyboard.down('ArrowLeft'); await sleep(400); await page.keyboard.up('ArrowLeft'); s = await S(); check(Math.abs(s.x - x0) < 1, 'you don’t walk off behind the card');
await force('n2', 0.4); await sleep(200); await page.keyboard.press('Enter'); s = await until((s) => s.state === 'bite'); check(s.state === 'bite' && !s.card && !s.sheet, 'Enter casts again');
await page.click('#hud .prompt'); s = await until((s) => s.card); check(s.got.n2 === 1, 'a click on the bubble lands it too, and a bottle holds a note'); await sleep(250); await shot('card-note');
await page.click('#harbor-card [data-hb=log]'); await sleep(150); await shot('log-finds');
await page.click('#harbor-card [data-tab=notes]'); await sleep(150); await shot('log-notes');
const words = await page.evaluate(() => document.querySelector('#harbor-card .hb-count').textContent); check(/2 of 26/.test(words), `the log counts what you found (${words.trim()})`);
await page.click('#harbor-card .hb-count'); await page.keyboard.press('Escape'); s = await until((s) => !s.card); check(!s.card && !s.sheet && !s.menu, 'Esc closes the log and nothing else, even after a click on its text'); await sleep(200);
// the same fish again: no card in the way
await force('jack', 0.3); await page.keyboard.press('e'); await until((s) => s.state === 'bite'); await page.keyboard.press('e'); s = await until((s) => s.state === 'idle'); await sleep(150); s = await S(); check(!s.card && s.got.jack === 2, 'the same fish again is counted without a card');
// Esc, walking off, a miss
await force('eel', 30); await page.keyboard.press('e'); await until((s) => s.state === 'wait'); await sleep(300); await shot('waiting'); await page.keyboard.press('Escape'); s = await until((s) => s.state === 'idle'); check(s.state === 'idle' && !s.menu, 'Esc brings the line in and opens no menu');
await sleep(150); await page.keyboard.press('e'); await until((s) => s.state === 'wait'); const y0 = (await S()).y; await page.keyboard.down('ArrowUp'); s = await until((s) => y0 - s.y > 12); await page.keyboard.up('ArrowUp'); s = await until((s) => s.state === 'idle'); check(s.state === 'idle' && !s.got.eel && y0 - s.y > 10, 'walking off is never held up and brings the line in');
await stand(); await sleep(250); await force('eel', 0.2, 0.9); await page.keyboard.press('e'); s = await until((s) => s.state === 'bite'); await shot('bite'); s = await until((s) => s.state === 'idle'); check(!s.got.eel && !s.card, 'a missed bite costs nothing');
// a sheet over the street has the keys
await page.evaluate(() => document.body.classList.add('rd-sheet-open')); await page.keyboard.press('e'); await page.keyboard.press('l'); await sleep(200); s = await S(); check(s.state === 'idle' && !s.card, 'with a sheet open the pier leaves the keys alone'); await page.evaluate(() => document.body.classList.remove('rd-sheet-open'));
// reduced motion: still plays
await page.evaluate(() => { window.__world.reducedMotion = true; }); await force('crab', 0.3); await sleep(150); await page.keyboard.press('e'); await until((s) => s.state === 'bite'); await page.keyboard.press('e'); s = await until((s) => s.card); check(s.got.crab === 1, 'it plays with reduced motion'); await page.keyboard.press('Escape'); await until((s) => !s.card);
await page.evaluate(() => { window.__world.reducedMotion = false; });
if (SHOTS) {
  await page.evaluate(() => { const ids = ['brinkle', 'dab', 'eel', 'crab', 'boot', 'kettle', 'perch', 'jack', 'bream', 'smelt', 'goby', 'n1', 'n2', 'n5', 'n7', 'n9']; localStorage.setItem('fdeg2.harbour', JSON.stringify({ got: Object.fromEntries(ids.map((k, i) => [k, 1 + i % 3])) })); });
  await sleep(200); await page.keyboard.press('l'); await sleep(200); await page.click('#harbor-card [data-tab=finds]'); await sleep(200); await shot('log-full'); await page.click('#harbor-card [data-tab=notes]'); await sleep(200); await shot('log-full-notes'); await page.setViewport({ width: 1920, height: 1080 }); await sleep(500); await shot('log-1920'); await page.keyboard.press('Escape'); await sleep(300);
  await force('goby', 0.3); await page.evaluate(() => { localStorage.removeItem('fdeg2.harbour'); window.__world.forceNight = 0.78; window.__world.city.updateDarkness(true); }); await page.keyboard.press('e'); await until((s) => s.state === 'bite'); await shot('night-1920'); await page.keyboard.press('e'); await sleep(330); await shot('landing-1920'); await until((s) => s.card); await sleep(300); await shot('card-1920');
  await page.keyboard.press('Escape');
}
// kept over a reload
const kept = (await S()).got, all = await page.evaluate(() => JSON.stringify(localStorage)); await load();
// (now and then a busy headless Chrome opens a file:// page again with nothing in its storage at all, this test's own mark
// included: put it back and load once more, so what is checked is the game reading its log)
if (!(await page.evaluate(() => localStorage.getItem('fdeg2.harbour')))) { console.log('     (the browser dropped its storage; put back)'); await page.evaluate((a) => { for (const [k, v] of Object.entries(JSON.parse(a))) localStorage.setItem(k, v); }, all); await sleep(1500); await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 40000 }); }
await page.evaluate(() => { const c = window.__world.city; if (!c.pierLine) c.switchPlace('park', { hq: true }); }); // (a page closed a moment after a jump opens where you were before it)
await page.waitForFunction(() => window.__world.city?.pierLine && window.__world.city.state === 'city', { timeout: 20000 }); s = await S(); check(JSON.stringify(s.got) === JSON.stringify(kept) && Object.keys(kept).length > 0, `the log is still there after a reload (${JSON.stringify(s.got)} of ${JSON.stringify(kept)})`);
check(!errors.length, `no errors (${errors.slice(0, 3).join(' | ')})`);
await browser.close(); console.log(fails ? `${fails} failed` : 'pier line: ok'); process.exit(fails ? 1 : 0);
