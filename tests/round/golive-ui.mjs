// The Go-live screen in the built page: a strong and a weak Larchmont design each run their eight weeks, on a desktop
// and a phone. Every beat has to be readable, every choice pressable, and nothing may reach the score.
//   node tests/round/golive-ui.mjs [--no-build]     screenshots: tests/out/golive-*.png
import puppeteer from 'puppeteer';
import { meet, put } from './steps-ui.mjs';
import { seedFirstLoad } from '../seed.mjs';
import { serveFile } from '../serve.mjs';
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), OUT = path.join(ROOT, 'tests/out');
const DIST_DIR = path.join(os.tmpdir(), 'fde-round-dist');
mkdirSync(OUT, { recursive: true });
if (!process.argv.includes('--no-build')) execSync(`npx vite build game --outDir ${JSON.stringify(DIST_DIR)} --emptyOutDir --logLevel warn`, { cwd: ROOT, stdio: 'inherit' });
const SITE = await serveFile(path.join(DIST_DIR, 'index.html'));
const sc = JSON.parse(readFileSync(path.join(ROOT, 'game/src/data/scenarios.json'), 'utf8')).scenarios.find(s => s.id === 'fs-onboard-01');
let bad = 0; const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) bad++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const VIEW = { desk: { width: 1280, height: 800 }, phone: { width: 390, height: 844, isMobile: true, hasTouch: true } };
const S = sc.samples;
const CARDS = {
  strong: { problem: S.problem_strong, plan: S.plan, design: S.design_strong, exec: S.exec, found: ['S1', 'T1', 'T1+', 'F2'] },
  weak: { problem: S.problem_weak, plan: { parts: ['Read the uploads', 'Approve accounts automatically', '', '', ''], st: ['Now', 'Now', 'Now', 'Now', 'Now'], slice: 'All members, all at once', exit: '' }, design: S.design_weak, exec: 'We automate approvals with AI.', found: [] },
};

// Each run has its own browser: only the front tab of a browser draws, and the runs go side by side.
async function run(view, kind) {
  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
  try { await play(await browser.newPage(), view, kind); } finally { await browser.close(); }
}
async function play(page, view, kind) {
  const L = `${view} ${kind}`, errs = [];
  await page.setViewport(VIEW[view]); page.on('pageerror', e => errs.push(String(e)));
  page.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) errs.push(m.text()); });
  const unseed = await seedFirstLoad(page, set => { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify(set)); }, { mode: 'scripted', fast: true });
  await page.goto(SITE.url, { waitUntil: 'load' }); await unseed();
  await page.waitForFunction(() => window.__round && window.__bus, { timeout: 30000 });
  await page.evaluate(() => window.__round.startRound('fs-onboard-01', true));
  await page.waitForFunction(() => window.__round.R && window.__round.R.scr === 'brief', { timeout: 10000 });
  await page.evaluate(c => { const C = window.__round; Object.assign(C.R, c); C.go('exec'); }, CARDS[kind]);
  // The real way in: the meeting with the executive.
  await page.waitForSelector('#round #xa'); await put(page, '#xa', CARDS[kind].exec || 'We start small and your team decides.'); await meet(page);
  await page.waitForFunction(() => window.__round.R.scr === 'golive', { timeout: 8000 });
  check((await page.$eval('#round .rd-steps', e => e.textContent)).includes('Go-live'), `${L}: the phase bar shows Go-live`);
  const shot = n => page.screenshot({ path: path.join(OUT, `golive-${view}-${kind}-${n}.png`) });
  const state = () => page.evaluate(() => { const C = window.__round, b = document.querySelector('#round .rd-dock .btn');
    // Pressable: the middle of the button, scrolled into view, is the button itself.
    const hit = el => { el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(), at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!at && (at === el || el.contains(at)) && r.height >= 40; };
    const opts = [...document.querySelectorAll('#round [data-c]:not(:disabled)')], ok = opts.every(hit); const top = document.querySelector('#round').scrollTop; if (opts.length) { C.root.scrollTop = 0; window.scrollTo(0, 0); }
    return { scr: C.R.scr, at: C.R.live && C.R.live.at, opts: opts.length, optsOk: ok, dock: b && b.textContent, off: b && b.disabled, dockOk: b ? hit(b) : null, wide: document.documentElement.scrollWidth > innerWidth + 1, week: (document.querySelector('#glBeat .tag') || {}).textContent, why: !!document.querySelector('#round .gl-why'), top }; });
  await sleep(500); await shot('0'); let s = await state(), n = 0, asked = 0, resumed = false; const weeks = [];
  while (s.scr === 'golive' && n++ < 40) {
    if (s.wide) check(false, `${L}: scrolls sideways at "${s.week}"`);
    if (!s.dockOk) check(false, `${L}: the dock button can't be pressed at "${s.week}"`);
    if (s.opts) {
      asked++; if (!s.optsOk) check(false, `${L}: a choice can't be pressed at "${s.week}"`);
      if (!s.off) check(false, `${L}: could move on without choosing at "${s.week}"`);
      await sleep(380); await shot(`b${s.at}-ask`);
      const want = kind === 'strong' ? 0 : 2; await page.click(`#round [data-c="${want}"]`); await sleep(60);
      if (!(await page.$('#round .gl-result'))) check(false, `${L}: no result shown at "${s.week}"`);
      await sleep(80); await shot(`b${s.at}-picked`);
    } else if (s.at) { await sleep(380); await shot(`b${s.at}`); }
    if (/^After/.test(s.week || '')) { await sleep(380); await shot('end'); break; }
    if (s.week) weeks.push(+(s.week.match(/Week (\d)/) || [])[1] || 0);
    if (s.at === 4 && !resumed) { // leaving and coming back lands on the same beat
      resumed = true; const before = await page.evaluate(() => { const C = window.__round; C.save(true); return JSON.stringify([C.R.live, document.querySelector('#glBeat .gl-say').textContent]); });
      await page.evaluate(() => { const C = window.__round; C.exitOffice(); C.resume(); }); await sleep(200);
      // the closing and opening circles play once each; nobody can press through them, and they always end
      await page.waitForFunction(() => window.__world.mode === 'office' && !document.querySelector('.iris.on') && !window.__world.hud.irisClosed, { timeout: 12000, polling: 100 }); await sleep(150);
      check(before === await page.evaluate(() => JSON.stringify([window.__round.R.live, document.querySelector('#glBeat .gl-say').textContent])), `${L}: a resumed round is on the same beat`);
    }
    await page.click('#round .rd-dock .btn'); await sleep(60); s = await state();
  }
  check([1, 2, 3, 4, 5, 6, 7, 8].every(w => weeks.includes(w) || (kind === 'weak' && [3, 4, 8].includes(w))), `${L}: the weeks play in order (${weeks.join(' ')})`);
  check(kind === 'strong' ? asked <= 3 : asked >= 4, `${L}: ${asked} choices`);
  const end = await page.evaluate(() => (document.querySelector('.gl-end h1') || {}).textContent);
  check(end === (kind === 'strong' ? 'Rolled out to both states' : 'Shut down'), `${L}: ends "${end}"`);
  await page.click('#round .rd-dock .btn');
  await page.waitForFunction(() => ['selfgrade', 'debrief'].includes(window.__round.R.scr), { timeout: 15000 });
  await page.evaluate(() => { const C = window.__round; if (C.R.scr === 'selfgrade') { C.R.self = null; C.go('judging'); } });
  await page.waitForFunction(() => window.__round.R.scr === 'debrief', { timeout: 15000 });
  check(await page.evaluate(t => (document.querySelector('#liveLine') || {}).textContent.includes(t), end), `${L}: the debrief names the ending`);
  check(!errs.length, `${L}: no errors ${errs.slice(0, 2).join(' | ')}`);
}
await Promise.all(Object.keys(VIEW).flatMap(v => ['strong', 'weak'].map(k => run(v, k).catch(e => check(false, `${v} ${k}: ${e.message}`)))));
await SITE.close();
console.log(bad ? `golive-ui: ${bad} failed` : 'golive-ui: ok'); process.exit(bad ? 1 : 0);
