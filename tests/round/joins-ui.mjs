// From step to step in the built page: the line on what you just made, "step n of N", tips that move on when a part is
// filled, no old notes over a new step, and a round you come back to says where you were.
//   node tests/round/joins-ui.mjs [--dist path/to/index.html] [--shots dir]
import puppeteer from 'puppeteer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import { serveFile } from '../serve.mjs';
import { seedFirstLoad } from '../seed.mjs';
import { press, put, dockOn, until, lockProblem } from './steps-ui.mjs';

const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : ''; };
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), SITE = await serveFile(path.resolve(arg('--dist') || path.join(ROOT, 'game/dist/index.html'))), SHOTS = arg('--shots');
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
let bad = 0; const check = (ok, m) => { if (!ok) bad++; console.log((ok ? 'ok   ' : 'FAIL ') + m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SID = 'fs-onboard-01';

async function run(label, vp, hist) {
  const b = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }); // a browser each: a page in the background stands still
  const errs = [], p = await b.newPage(); await p.setViewport(vp); p.on('pageerror', e => errs.push(String(e)));
  const unseed = await seedFirstLoad(p, (hist) => { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', testing: true, fast: true })); localStorage.setItem('fdeg2.learn', JSON.stringify({ read: {}, check: {}, guide: 'skipped' })); if (hist) localStorage.setItem('fdeg2.pro', JSON.stringify(hist)); }, hist);
  await p.goto(SITE.url); await unseed(); const ready = () => p.waitForFunction(() => window.__round && window.__world?.city?.player, { timeout: 30000 }); await ready(); await sleep(300);
  const t = s => p.evaluate(s => document.querySelector(s)?.textContent || '', s), has = s => p.evaluate(s => !!document.querySelector(s), s);
  const shot = n => SHOTS && p.screenshot({ path: path.join(SHOTS, `${label}-${n}.png`) });
  // Nothing sits on anything: the line, the bar and the card come one after the other, inside the window.
  const clear = () => p.evaluate(() => { const l = ['.rd-top', '#join', '#coach', '.rd-main .wrap > *'].map(s => document.querySelector('#round ' + s)).filter(Boolean).map(e => e.getBoundingClientRect()); return l.every((r, i) => r.left >= -1 && r.right <= innerWidth + 1 && (!i || r.top >= l[i - 1].bottom - 1)); });
  await p.evaluate(s => window.__bus.emit('world:enter', { scenarioId: s }), SID); await until(p, 'brief'); await sleep(500);
  const first = !hist;
  check(await has('#round #coach') === first, `${label}: ${first ? 'your very first round has a tip on the brief' : 'later rounds have no tips'}`);
  check(await p.evaluate(() => document.querySelector('.rd-steps').getAttribute('aria-label')) === 'Step 1 of 10: Brief' && await p.evaluate(() => [...document.querySelectorAll('.rd-steps .st')].every(e => e.dataset.tip)), `${label}: the step bar says step 1 of 10, and each step what it is`);
  await press(p, '[data-fl]'); await dockOn(p); await until(p, 'discovery'); await sleep(400);
  check(first ? await has('.fl-hud #coach') : /You flagged 1 line/.test(await t('.fl-goal')), `${label}: the room opens with what to do (${(await t(first ? '#coachTip' : '.fl-goal')).slice(0, 60)})`);
  await shot('room');
  const q = await p.evaluate(() => window.__round.sc.discovery.ideal_path[0]); await p.evaluate(w => window.__round.pickPerson(w), q.to); await p.waitForSelector('#round #q');
  await put(p, '#q', q.q); await press(p, '#ask'); await p.waitForFunction(() => !window.__round.busy && window.__round.R.log.length); await sleep(100);
  await p.evaluate(() => { window.__round.toast('One old note'); window.__round.toast('Two old notes'); window.__round.endDiscovery(); }); await until(p, 'framing'); await sleep(500);
  check(!(await has('.rd-toast.on')), `${label}: notes from the last step don't pop up over the next`);
  check(/^You asked 1 question\./.test(await t('#join')) && /Step 3 of 10/.test(await t('#join')) && await clear(), `${label}: the problem card opens with what you made (${await t('#join span')})`);
  await shot('problem');
  if (first) {
    const one = await t('#coachTip'); for (let i = 0; i < 12 && await has('#round #wall [data-put]'); i++) { await press(p, '#wall [data-put]'); await sleep(160); }
    const two = await t('#coachTip'); check(one && two && one !== two, `${label}: sort the last card and the tip moves on by itself`);
    await put(p, '#f_problem', 'New members wait six days because a document is missing.'); check((await t('#coachTip')) !== two && /Tip 3 of/.test(await t('#coachLead')), `${label}: write the statement and it moves on again (${await t('#coachLead')})`);
    await press(p, '#coachT'); await sleep(80); check(!(await has('#coach')) && await has('#join #coachT') && await clear(), `${label}: Hide puts the tips away, and the way back sits on the line`);
  }
  await press(p, '[data-fill="strong"]'); await sleep(80); await lockProblem(p); await sleep(400);
  check(/The problem is agreed\./.test(await t('#join')) && await clear() && (!first || (await has('#join #coachT') && !(await has('#coachTip')))), `${label}: the plan opens with what it builds on, tips still away`);
  await shot('plan');
  const nexts = () => p.evaluate(() => [...document.querySelectorAll('#round #kanNext, #round .rd-next button')].filter(e => /Next/.test(e.textContent) && getComputedStyle(e).visibility !== 'hidden').length);
  check(await nexts() === 1, `${label}: the plan asks for one thing at a time`);
  await press(p, '.rd-steps [data-step="Problem"]'); await sleep(250);
  const mine = await t('.rd-sheet .nb-w[data-step="Problem"] dd'), wrote = await p.evaluate(() => window.__round.R.problem.problem);
  check(mine && mine === wrote.trim() && !(await has('.rd-sheet .nb-w[data-step="Plan"]')), `${label}: click a finished step to read what you wrote`); await shot('work');
  check(await p.evaluate(() => document.querySelector('#round #card').getBoundingClientRect().right <= document.querySelector('.rd-sheet .pane').getBoundingClientRect().left + 1), `${label}: the notebook sits beside the card, not on it`);
  await p.keyboard.press('Escape'); await sleep(150); check(!(await has('.rd-sheet')) && await p.evaluate(() => window.__round.R.scr) === 'plan', `${label}: and Escape is back at the plan`);
  await p.reload(); await ready(); await sleep(500);
  const card = await t('.rd-pill'); check(/Plan, step 4 of 10\. Last done: the problem\./.test(card), `${label}: after a reload the offer says where you were (${card.replace(/\s+/g, ' ').trim().slice(0, 90)})`);
  await shot('back'); await p.evaluate(() => document.querySelector('.rd-pill [data-a="go"]').click()); await until(p, 'plan'); await sleep(500);
  check(/Welcome back\. Last done: the problem\./.test(await t('#join')), `${label}: and the step says it again (${await t('#join span')})`);
  check(!(await has('.rd-toast.on')), `${label}: once, not in a note on top as well`);
  await p.evaluate(() => window.__round.setSetting('look', 'calm')); await sleep(300); check(await has('#join') && await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${label}: the plain list has the line too`);
  check(!errs.length, `${label}: no page errors${errs.length ? ' ' + errs.join(' | ') : ''}`); await b.close();
}
const HIST = { tier: 2, hist: [{ sid: 'hc-refill-01', name: 'Brightwater', date: '2026-12-20', verdict: 'Hire', avg: 3, fin: {}, weak: {}, mode: 'scripted' }], up: [], down: 0, seen: true };
await Promise.all([run('first round, 1280', { width: 1280, height: 800 }, null), run('later round, 1920', { width: 1920, height: 1080 }, HIST), run('later round, 1366', { width: 1366, height: 768 }, HIST)]);
console.log(bad ? `${bad} failed` : 'joins in the page: all ok'); process.exit(bad ? 1 : 0);
