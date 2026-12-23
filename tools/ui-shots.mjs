// UI screenshot tour (a design aid, not a test): every round stage, the sheets and the game menu, at desktop and phone size.
//   node tools/ui-shots.mjs [--no-build] [--audit: also print faint, tiny, cut or unnamed things on each screen] [--out=dir] [--sizes=desk,phone,tablet]
// Writes PNGs named <size>-<nn>-<stage>.png to tests/out/ui (or --out). Plays Larchmont (or --id=scenario) scripted with the
// card's sample fills, so the screens hold real text.
import puppeteer from 'puppeteer';
import { lockProblem, stampCards, passEvals, sendNote, meet } from '../tests/round/steps-ui.mjs';
import { look } from '../tests/round/look.mjs';
import { execSync } from 'node:child_process';
import { mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import os from 'node:os';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=')[1];
const OUT = path.resolve(ROOT, arg('out', 'tests/out/ui'));
const DIST_DIR = path.join(os.tmpdir(), 'fde-ui-shots-dist');
mkdirSync(OUT, { recursive: true });
if (!process.argv.includes('--no-build')) execSync(`npx vite build game --outDir ${JSON.stringify(DIST_DIR)} --emptyOutDir --logLevel warn`, { cwd: ROOT, stdio: 'inherit' });
if (!existsSync(path.join(DIST_DIR, 'index.html'))) { console.error('no build'); process.exit(1); }
const URL = pathToFileURL(path.join(DIST_DIR, 'index.html')).href;
const PLAY = arg('play', 'strong'); // which sample fills the design card: strong or weak (weak gets the second draft)
const ID = arg('id', 'fs-onboard-01'); // the company to play
const SIZES = { laptop14: { width: 1440, height: 900 }, hd: { width: 1920, height: 1080 }, qhd: { width: 2560, height: 1440 }, ultra: { width: 3440, height: 1440 },
  desk: { width: 1280, height: 800 },
  phone: { width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
  tablet: { width: 1024, height: 768, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
  wide: { width: 1920, height: 1080 },
};
const AUDIT = process.argv.includes('--audit');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const errors = [];

async function tour(browser, size) {
  const page = await browser.newPage();
  await page.setViewport(SIZES[size]);
  await page.setRequestInterception(true);
  page.on('request', req => { const u = req.url(); if (/^(file|data|blob):/.test(u)) return req.continue(); return req.respond({ status: 200, body: '' }); });
  page.on('pageerror', e => errors.push(`[${size}] ${e.message}`));
  await page.evaluateOnNewDocument(() => {
    if (!sessionStorage.getItem('__init')) { sessionStorage.setItem('__init', '1'); localStorage.clear();
      localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', fast: false, testing: true, curveT2: true })); localStorage.setItem('fdeg2.pro', JSON.stringify({ tier: 5, hist: [] })); }
  });
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__round && window.__bus && window.__world && window.__world.hud, { timeout: 30000 });
  await sleep(1500);
  // Testing buttons fill the cards; keep them out of the pictures.
  await page.addStyleTag({ content: '.rd .testing, .rd [data-fill], .rd #fireC, .rd #fireC2 { display: none !important; }' });
  let n = 0;
  const shot = async name => { await sleep(250); if (AUDIT) { const v = await page.evaluate(look, '#round'); for (const [k, l] of Object.entries(v || {})) if (Array.isArray(l) && k !== 'box' && l.length) console.log(`${size} ${name} ${k}: ${[...new Set(l)].slice(0, 9).join(' | ')}`); }
    await page.screenshot({ path: path.join(OUT, `${size}-${String(++n).padStart(2, '0')}-${name}.png`) }); };
  const ev = (fn, ...a) => page.evaluate(fn, ...a);
  const dock = (i = 0) => ev(i => { const b = document.querySelectorAll('#round .rd-dock .btn')[i]; if (b && !b.disabled) b.click(); return b && b.textContent; }, i);
  const fill = async (sel, get) => { const v = await ev(get); await ev((sel, v) => { const t = document.querySelector(sel); t.value = v; t.dispatchEvent(new Event('input', { bubbles: true })); }, sel, v); };
  const click = sel => ev(sel => { const b = document.querySelector(sel); if (b) b.click(); return !!b; }, sel);
  const waitScr = s => page.waitForFunction(s => window.__round.R && window.__round.R.scr === s, { timeout: 15000 }, s).catch(() => null);
  const ack = async () => { for (let i = 0; i < 4; i++) { const b = await page.waitForSelector('#round #gotit:not([disabled]), #round #newsok:not([disabled])', { timeout: 2500 }).catch(() => null); if (!b) return; await b.click().catch(() => {}); await sleep(150); } };
  const ask = async (who, q) => {
    await click(`#round .chip[data-id="${who}"]`); await page.waitForSelector('#round #q', { timeout: 5000 });
    await ev(q => { const el = document.querySelector('#round #q'); el.value = q; el.dispatchEvent(new Event('input', { bubbles: true })); }, q);
    const n0 = await ev(() => window.__round.R.log.length);
    await page.focus('#round #q'); await page.keyboard.press('Enter');
    await page.waitForFunction(n => !window.__round.busy && window.__round.R.log.length > n, { timeout: 20000 }, n0).catch(() => null);
  };

  await shot('city');
  await ev(() => window.__world.hud.gameMenu.open()); await shot('game-menu');
  await ev(() => window.__world.hud.gameMenu.close());
  await ev(() => window.__bus.emit('hud:worldmap')); await shot('world-map'); await ev(() => window.__round.closeSheet());
  await ev(() => window.__bus.emit('hud:career', { tab: 'overview' })); await shot('career'); await ev(() => window.__round.closeSheet());
  await ev(() => window.__bus.emit('hud:career', { tab: 'wardrobe' })); await shot('wardrobe'); await ev(() => window.__round.closeSheet());

  await ev(id => window.__bus.emit('world:enter', { scenarioId: id }), ID); await waitScr('brief'); await sleep(800);
  await shot('brief');
  await dock(0); await waitScr('discovery'); await sleep(400); await shot('discovery-pick');
  const sc = await ev(() => { const s = window.__round.sc; return { cast: s.cast.map(c => c.id), facts: s.facts.filter(f => f.hint_q).map(f => [f.holder, f.hint_q]) }; });
  for (const [who, q] of sc.facts.slice(0, 3)) await ask(who, q);
  await sleep(1500); await shot('discovery-answer');
  await ev(() => window.__round.notebook()); await shot('notebook'); await ev(() => window.__round.closeSheet());
  await ev(() => window.__round.menu()); await shot('round-menu'); await ev(() => window.__round.closeSheet());
  for (let i = 0; i < 3 && !(await ev(() => window.__round.R.scr === 'framing')); i++) { await dock(0); await sleep(300); }
  await waitScr('framing'); await click('#round [data-fill="strong"]'); await sleep(200); await shot('problem');
  await lockProblem(page); await sleep(900); await shot('react-problem');
  await waitScr('plan'); await ack(); await click('#round [data-fill="strong"]'); await sleep(1600); await shot('curveball'); await ack(); await shot('stamps'); await stampCards(page);
  await shot('plan');
  await dock(0); await sleep(500);
  if (await ev(() => !!document.querySelector('#pushAns'))) { await shot('scope-push'); await fill('#pushAns', () => window.__round.sc.scope_push.good_hold); await click('.pl-ask [data-v="later"]'); await click('#pushSend'); }
  await waitScr('design'); await ack(); await click(`#round [data-fill="${PLAY}"]`); await sleep(300); await ack(); await shot('design');
  await ev(() => document.querySelector('#runTop')?.click()); await sleep(3500); await shot('design-run'); await ev(() => document.querySelector('.stp-skip')?.click()); await sleep(1200);
  await dock(0); await waitScr('evals'); await sleep(500); await click('#round [data-fill="strong"]'); await sleep(200); await shot('evals'); await click('#round #evGo'); await sleep(2600); await shot('evals-run'); await passEvals(page, { fill: null }); await ack();
  await page.waitForSelector('#round [data-a="0"]', { timeout: 20000 }).catch(() => null);
  await ev(() => document.querySelectorAll('#round [data-a]').forEach(t => { t.value = 'Rules check every field and a person reviews anything the model is unsure of.'; t.dispatchEvent(new Event('input', { bubbles: true })); }));
  if (await ev(() => !!document.querySelector('#round #jca'))) await click('#round [data-jfill="strong"]');
  await shot('review');
  await dock(0); await sleep(1200); await dock(0); await waitScr('exec'); await sleep(400);
  if (await ev(() => !!document.querySelector('#badAns'))) { await shot('bad-news'); await fill('#badAns', () => window.__round.sc.bad_news.good_note); await sendNote(page); await sleep(400); }
  await click('#round #smS'); await sleep(200); await shot('exec');
  await dock(0); await sleep(1500); await shot('exec-asks'); await meet(page);
  await sleep(2500);
  if (await ev(() => window.__round.R.scr === 'golive')) { await shot('golive'); await dock(0); await sleep(600); await shot('golive-week'); await ev(() => [...document.querySelectorAll('#round .rd-dock .btn')].find(b => /Skip/.test(b.textContent))?.click()); await sleep(900); }
  if (await ev(() => window.__round.R.scr === 'selfgrade')) {
    for (const d of ['discovery', 'problem', 'plan', 'design', 'evals', 'exec']) await click(`#round [data-d="${d}"][data-n="3"]`);
    await shot('selfgrade'); await dock(0);
  }
  await waitScr('debrief'); await sleep(3000); await shot('debrief');
  await dock(0); await sleep(900); await shot('phase-scores');
  if (/second draft/.test(await ev(() => document.querySelector('#round .rd-dock .btn').textContent))) { await dock(0); await sleep(900); await shot('second-draft'); await dock(1); await sleep(300); }
  for (const what of ['facts', 'beside-a-4', 'ship', 'takeaway']) { if (what === 'takeaway') await click('#round [data-o="0"]'); await dock(0); await sleep(900); await shot(what); }
  await shot('debrief-end');
  await page.close();
}

const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
try { for (const s of arg('sizes', 'desk,phone').split(',')) { console.log('tour', s); await tour(browser, s); } }
finally { await browser.close(); }
if (errors.length) { console.log(errors.join('\n')); }
console.log('shots in', OUT);
