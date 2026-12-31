// Plays landings and question floors of the Spire in the real build and pictures every step, whole sheet at a time.
//   node tools/qa/spire-case.mjs --dist game/dist/index.html --out /tmp/shots [--floors=4,16,48,60,1,37] [--sizes=1280,390] [--wrong] [--look=calm]
import puppeteer from 'puppeteer';
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const arg = (k, d) => { const i = process.argv.findIndex(a => a === `--${k}` || a.startsWith(`--${k}=`)); return i < 0 ? d : process.argv[i].includes('=') ? process.argv[i].split('=')[1] : process.argv[i + 1]; };
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), OUT = arg('out', '/tmp/spire-case'), DIST = path.resolve(arg('dist', path.join(ROOT, 'game/dist/index.html')));
fs.mkdirSync(OUT, { recursive: true });
const core = path.join(OUT, '.core.mjs');
await build({ entryPoints: [path.join(ROOT, 'game/src/core/tower-cases.js')], bundle: true, platform: 'node', format: 'esm', outfile: core, logLevel: 'warning' });
const { makeCase, needs } = await import(pathToFileURL(core).href);
const MARKS = n => (n <= 12 ? 4 : n <= 36 ? 5 : n < 60 ? 6 : 8), WRONG = process.argv.includes('--wrong');
const VP = { 1280: { width: 1280, height: 800 }, 390: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } };
const sleep = ms => new Promise(r => setTimeout(r, ms)), browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const size of arg('sizes', '1280,390').split(',')) {
  const page = await browser.newPage(); await page.setViewport(VP[size]); const errs = [];
  page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load|fonts\.g/.test(m.text())) errs.push(m.text()); });
  await page.setRequestInterception(true); page.on('request', r => (/^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' })));
  await page.evaluateOnNewDocument(look => { localStorage.clear(); if (look) localStorage.setItem('fdeg2.settings', JSON.stringify({ look })); localStorage.setItem('fdeg2.tower', JSON.stringify({ top: 59, tries: {}, best: {}, found: { 4: ['a', 'b'], 16: ['a'] }, run: null })); }, arg('look', ''));
  await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' }); await page.waitForFunction(look => window.__bus && document.body && (look ? document.querySelector('#round') : window.__world?.city?.player && window.__world.mode === 'city'), { timeout: 90000 }, arg('look', '')); await sleep(500);
  const click = s => page.evaluate(q => { const b = document.querySelector(`#round ${q}`); if (!b) return false; b.click(); return true; }, s);
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem('fdeg2.tower')).run);
  // The sheet as you see it, then the whole of it.
  const shot = async name => {
    await sleep(420); await page.screenshot({ path: path.join(OUT, `${size}-${name}.png`) });
    const h = await page.evaluate(() => { const p = document.querySelector('#round .rd-sheet .pane'); return p ? p.scrollHeight : 0; }), wide = await page.evaluate(() => { const p = document.querySelector('#round .rd-sheet .pane'); return p.scrollWidth - p.clientWidth; });
    if (wide > 1) errs.push(`${name}: the sheet scrolls sideways by ${wide}px`);
    if (h > VP[size].height * 0.86) { await page.addStyleTag({ content: '.rd-sheet{align-items:flex-start!important}.rd-sheet .pane{max-height:none!important;height:auto!important;animation:none!important}' }).then(t => t.evaluate(e => { e.id = 'qa-tall'; })); await page.setViewport({ ...VP[size], height: Math.min(6000, h + 90) }); await sleep(250); await page.screenshot({ path: path.join(OUT, `${size}-${name}-whole.png`) }); await page.evaluate(() => document.getElementById('qa-tall').remove()); await page.setViewport(VP[size]); await sleep(150); }
  };
  for (const n of arg('floors', '4,16,48,1,37').split(',').map(Number)) {
    await page.evaluate(k => window.__bus.emit('hud:tower', { floor: k }), n); await sleep(500); await page.evaluate(() => window.__world?.game?.loop?.sleep());   // only the sheet matters from here: stop drawing the city
    if (n % 4) {
      await shot(`f${n}-ask`);
      for (let i = 0; i < 8; i++) { if (!(await click('#crNext')) && i) break; if (await page.evaluate(() => !document.querySelector('#round [data-opt], #round #crAns'))) break;
        if (await page.evaluate(() => { const a = document.querySelector('#round #crAns'); if (a) { a.value = '12'; } return !!a; })) await click('#crCheck'); else await click(`[data-opt="${i % 4}"]`); if (i < 3) await shot(`f${n}-q${i + 1}`); }
      await shot(`f${n}-result`); await click('[data-back]'); await sleep(200); continue;
    }
    const run = await saved(), cs = makeCase(n, run.seed, MARKS(n)); await shot(`f${n}-1-wall`);
    for (let k = 0; k < cs.shifts.length; k++) {
      const c = cs.shifts[k], bad = WRONG && k === 0; console.log(`${size} floor ${n} change ${k + 1}: ${c.causes.join('+')} -> ${c.act}`);
      const cards = [...needs(c), ...Object.keys(c.cards).filter(x => !needs(c).includes(x))].slice(0, cs.looks); if (bad) cards.reverse();
      for (const id of cards) { if (!(await click(`[data-card="${id}"]`))) errs.push(`floor ${n}: no card ${id}`); await sleep(120); }
      for (const x of bad ? [c.causeOpts.find(y => !c.causes.includes(y))] : c.causes) await click(`[data-cause="${x}"]`); await click(`[data-act="${bad ? 'stop' : c.act}"]`); await shot(`f${n}-${k + 1}-open`);
      await click('#tcCall'); await shot(`f${n}-${k + 1}-after`); await click('#tcNext'); await sleep(200);
    }
    if (cs.tell) { await shot(`f${n}-tell`); await click(`[data-tell="${cs.tell.answer}"]`); await sleep(100); await click('#tcNext'); await sleep(200); }
    await shot(`f${n}-why`); for (let i = 0; i < 2; i++) { await click('[data-why="0"]'); if (!i) await shot(`f${n}-why-said`); await click('[data-whynext]'); await sleep(150); }
    await shot(`f${n}-result`); await click('[data-back]'); await sleep(200);
  }
  console.log(size, errs.length ? errs : 'no errors'); await page.close();
}
await browser.close();
