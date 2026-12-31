// Round interface checks in the built page (own build in the temp dir, via file://):
//   1. a letter (curveball) never fires mid-typing, never steals keys, and closes only by a click or Enter on its button
//   3. card errors are on screen with the offending field focused
//   4. "Finish discovery" with questions left says how many
//   5. the executive waits until Sam's questions and the judge check have answers
//   6. news on the same question shows under the answer, keeping "You:"
//   8. first names skip titles ("Dr. Paul Mendez" is Paul)
//   10. the phase bar has Review and Exec
//   11. news shown above a card reads dark on its white note
//   node tests/round/interface.mjs [--no-build]
import puppeteer from 'puppeteer';
import { PHONES, LAPTOP } from '../sizes.mjs';
import { lockProblem } from './steps-ui.mjs';
import { seedFirstLoad } from '../seed.mjs';
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import os from 'node:os';
import { firstName } from '../../game/src/core/text.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST_DIR = process.argv.includes('--no-build') ? path.join(ROOT, 'game/dist') : path.join(os.tmpdir(), 'fde-interface-dist'), DIST = path.join(DIST_DIR, 'index.html');
if (!process.argv.includes('--no-build')) execSync(`npx vite build game --outDir ${JSON.stringify(DIST_DIR)} --emptyOutDir --logLevel warn`, { cwd: ROOT, stdio: 'inherit' });
if (!existsSync(DIST)) { console.error('no build at', DIST); process.exit(1); }
const URL = pathToFileURL(DIST).href;
const PHONE = PHONES ? { width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true } : LAPTOP;
const DESK = { width: 1280, height: 800 };
const sleep = ms => new Promise(r => setTimeout(r, ms));
let failed = false; const errors = [];
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed = true; };

// 8, without a browser
check(firstName('Dr. Paul Mendez') === 'Paul' && firstName('Dr Hannah Brooks') === 'Hannah' && firstName('Prof. Ada Lane') === 'Ada' && firstName('Mei Tan') === 'Mei' && firstName('') === '', 'firstName skips Dr, Prof and friends');

const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] });
async function open(viewport, settings = { mode: 'scripted', fast: true }) {
  const page = await browser.newPage(); await page.setViewport(viewport);
  await page.setRequestInterception(true);
  page.on('request', r => /^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' }));
  page.on('pageerror', e => errors.push('pageerror ' + e.message));
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
  const unseed = await seedFirstLoad(page, s => { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify(s)); }, settings);
  await page.goto(URL, { waitUntil: 'load' }); await unseed(); await page.waitForFunction(() => window.__round && window.__bus, { timeout: 20000 }); await sleep(300);
  return page;
}
async function enter(page, sid, scr) {
  await page.evaluate(sid => window.__bus.emit('world:enter', { scenarioId: sid }), sid);
  await page.waitForFunction(() => window.__round.R || document.querySelector('#round .rd-dock .btn'), { timeout: 10000 });
  if (!(await page.evaluate(() => !!window.__round.R))) { await page.evaluate(() => document.querySelector('#round .rd-dock .btn').click()); }
  await page.waitForFunction(() => window.__round.R && window.__round.R.scr === 'brief', { timeout: 10000 });
  if (scr) { await page.evaluate(s => window.__round.go(s), scr); await sleep(150); }
}
const st = page => page.evaluate(() => { const C = window.__round, a = document.activeElement; return { overlay: !!C.overlayEl, active: a && (a.id || a.tagName), sheet: C.sheet, curve: C.R && C.R.curve, scr: C.R && C.R.scr, gotitOff: !!document.querySelector('#round #gotit:disabled') }; });
const visible = (page, sel) => page.evaluate(sel => { const e = document.querySelector(sel); if (!e) return false; const r = e.getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; }, sel);
const dock = page => page.evaluate(() => { const b = document.querySelector('#round .rd-dock .btn'); b.click(); return b.textContent; });
const setVal = (page, sel, v) => page.evaluate((sel, v) => { const e = document.querySelector('#round ' + sel); e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); }, sel, v);

try {
  /* 11: the news note above the design card is readable (it once took the page's cream text on white) */
  {
    const page = await open(DESK); await enter(page, 'hc-priorauth-01', 'design'); await sleep(200);
    const c = await page.evaluate(() => {
      const m = [...document.querySelectorAll('#round .memo')].find(e => !e.closest('.card')); if (!m) return null;
      const lum = v => { const [r, g, b] = v.match(/[\d.]+/g).map(Number).map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const s = getComputedStyle(m), a = lum(s.color), b = lum(s.backgroundColor); return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    });
    check(c && c >= 4.5, `11: the news note above the card has readable text (contrast ${c && c.toFixed(1)})`);
    await page.close();
  }
  /* 1: the curveball letter and typing (keyboard, desktop) */
  {
    const page = await open(DESK, { mode: 'scripted' });
    await enter(page, 'ins-uw-01', 'plan'); const into = async sel => { await page.$eval('#round ' + sel, e => e.scrollIntoView({ block: 'center' })); await sleep(80); await page.click('#round ' + sel); }; // off from under the bar at the bottom
    await into('#pp0'); await page.keyboard.type('Measure where submissions wait'); await setVal(page, '#f_slice', 'Sort one line of business as it arrives.');
    { await into('#pp1'); await page.keyboard.type('Draft'); await sleep(1800); const q = await st(page); check(!q.curve && !q.overlay, `1: no surprise before there is a first draft of the plan (${JSON.stringify(q)})`); await setVal(page, '#pp1', ''); await setVal(page, '#f_exit', 'Nine in ten land with the right person.'); }
    await into('#pp1'); await page.keyboard.type('Sort new', { delay: 20 });
    let s = await st(page);
    check(s.curve === 1 && !s.overlay && s.active === 'pp1', `1: the curveball is due but waits while you type (${JSON.stringify(s)})`);
    await page.keyboard.type(' in order', { delay: 20 });
    const v = await page.$eval('#round #pp1', e => e.value);
    s = await st(page);
    check(v === 'Sort new in order' && !s.sheet && !s.overlay, `1: every key lands in the field, no notebook, no letter ("${v}")`);
    await page.waitForFunction(() => !!window.__round.overlayEl, { timeout: 4000 }).catch(() => {});
    s = await st(page);
    check(s.overlay && s.active !== 'gotit' && s.gotitOff, `1: after a pause the letter shows, focus on the letter, its button asleep (${JSON.stringify(s)})`);
    await page.keyboard.press('Space'); await page.keyboard.press('n'); await page.keyboard.press('Enter'); await sleep(50);
    s = await st(page);
    check(s.overlay && !s.sheet && s.curve === 1, `1: Space, n and Enter on the letter do nothing (${JSON.stringify(s)})`);
    await page.waitForSelector('#round #gotit:not([disabled])', { timeout: 4000 });
    await page.focus('#round #gotit'); await page.keyboard.press('Space'); await sleep(50);
    check((await st(page)).overlay, '1: Space on the button does not close it');
    await page.keyboard.press('Enter'); await sleep(100);
    s = await st(page);
    const seen = await visible(page, '#round #stopH');
    check(!s.overlay && s.curve === 2 && s.active === 'stopH' && seen, `1: Enter on the button closes it onto the news and its question (${JSON.stringify(s)})`);
    await page.close();
  }
  /* 1 on a phone: the new requirement on the design card waits for the field to lose focus */
  {
    const page = await open(PHONE);
    await enter(page, 'ins-uw-01', 'design');
    for (let i = 0; i < 4 && (await page.$('#round #newsok')); i++) { await page.waitForSelector('#round #newsok:not([disabled])'); await page.evaluate(() => document.querySelector('#round #newsok').click()); await sleep(60); }
    check(await page.evaluate(() => (window.__round.R.newsAck || []).length >= 1), '7: design news needed an acknowledgement');
    // A person lifts their finger before typing: give the tap a moment to settle, or Chrome can drop the first keys.
    const tap = async sel => { const el = await page.$('#round ' + sel); await el.evaluate(e => e.scrollIntoView({ block: 'center' })); await el.tap(); await sleep(200); };
    // Four pieces on the board, typing in the last: the requirement comes once there is something to change.
    for (const [k, t] of [['in', 'Submission email'], ['model', 'Read the submission'], ['rules', 'Appetite rules'], ['person', 'Underwriter checks']]) {
      if (await page.$('#round .bd-x2')) { await page.evaluate(() => document.querySelector('#round .bd-x2').click()); await sleep(120); }
      await tap(`.bd-add.k-${k}`); await tap('#bdT'); await page.keyboard.type(t, { delay: 10 });
    }
    let s = await page.evaluate(() => ({ c2: window.__round.R.curve2, ov: !!window.__round.overlayEl, typing: document.querySelector('#round .rd').classList.contains('rd-typing') }));
    check(s.c2 === 1 && !s.ov, `1: the second requirement waits while you type (${JSON.stringify(s)})`);
    if (PHONES) check(s.typing, '2: the dock steps aside while a field has focus on a touch screen');
    await page.evaluate(() => document.activeElement.blur()); await sleep(400);
    s = await page.evaluate(() => ({ ov: !!window.__round.overlayEl, typing: document.querySelector('#round .rd').classList.contains('rd-typing') }));
    check(s.ov && !s.typing, `1: it lands once the field loses focus, and the dock is back (${JSON.stringify(s)})`);
    await page.close();
  }
  /* 3: card errors on screen, field focused */
  {
    const page = await open(PHONE);
    await enter(page, 'fs-onboard-01', 'framing');
    await setVal(page, '#f_problem', 'Build an AI agent that approves accounts'); await setVal(page, '#f_metric', 'Days to open');
    await page.evaluate(() => { document.querySelector('#round').scrollTop = 0; }); await dock(page); await sleep(300);
    const a = await page.evaluate(() => document.activeElement && document.activeElement.id);
    check(await visible(page, '#round #perr .err') && a === 'f_problem', `3: the refusal is on screen and the problem statement focused (${a})`);
    await setVal(page, '#f_problem', 'Members wait days to open an account and many give up.'); await lockProblem(page); await sleep(400);
    await page.waitForFunction(() => window.__round.R.scr === 'plan');
    for (let i = 0; i < 3 && (await page.$('#round #newsok')); i++) { await page.waitForSelector('#round #newsok:not([disabled])'); await page.evaluate(() => document.querySelector('#round #newsok').click()); await sleep(60); }
    await setVal(page, '#pp0', 'Measure where applications wait');
    await page.evaluate(() => { document.querySelector('#round').scrollTop = 0; }); await dock(page); await sleep(300);
    const b = await page.evaluate(() => document.activeElement && document.activeElement.id);
    check(await visible(page, '#round #perr .err') && b === 'pp1', `3: the plan error is on screen and the empty part focused (${b})`);
    await page.close();
  }
  /* 4, 6, 8, 10: discovery */
  {
    const page = await open(PHONE);
    await enter(page, 'ins-uw-01'); await dock(page); await sleep(150);
    const t = await dock(page).then(() => page.evaluate(() => document.querySelector('#round .rd-dock .btn').textContent));
    const left = await page.evaluate(() => window.__round.R.budget);
    check(t === `Finish with ${left} questions left?` && (await page.evaluate(() => window.__round.R.scr)) === 'discovery', `4: the confirm says how many questions are left ("${t}")`);
    await page.evaluate(() => window.__round.pickPerson('chris')); await sleep(100);
    // Six different questions, some of them small talk that costs nothing: the sixth brings the news.
    const six = ['What does a normal Monday look like for you?', 'How do brokers usually reach you?', 'Who do you hand a file to when you are done with it?', 'What software do you have open all day?', 'What was the last complaint you heard?', 'Who covers for you when you are away?'], lastQ = six[5];
    for (const q of six) { const n = await page.evaluate(() => window.__round.R.log.length); await setVal(page, '#q', q); await page.evaluate(() => document.querySelector('#round #ask').click()); await page.waitForFunction(n => !window.__round.busy && window.__round.R.log.length > n, {}, n); await sleep(80); }
    await page.waitForSelector('#round #sayNews', { timeout: 4000 }).catch(() => {});
    const d = await page.evaluate(() => ({ you: (document.querySelector('#round #dlgbox .mute') || {}).textContent || '', news: !!document.querySelector('#round #sayNews') }));
    check(d.news && d.you.includes(lastQ), `6: news lands under the answer and "You:" stays (${JSON.stringify(d)})`);
    const steps = await page.evaluate(() => [...document.querySelectorAll('#round .rd-steps .st')].map(s => s.textContent));
    check(steps.includes('Review') && steps.includes('Exec'), `10: the phase bar has Review and Exec (${steps.join(' ')})`);
    await page.close();
    const p2 = await open(PHONE); await enter(p2, 'hc-priorauth-01'); await dock(p2); await sleep(150);
    const names = await p2.evaluate(() => [...document.querySelectorAll('#round .chip .nm')].map(e => e.textContent));
    check(!names.some(n => /^(Dr|Mr|Ms|Mrs|Prof)\.?$/.test(n)) && names.includes('Paul'), `8: chips show first names, not titles (${names.join(', ')})`);
    await p2.close();
  }
  /* 5: the executive waits for answers */
  {
    const page = await open(PHONE);
    await enter(page, 'ins-uw-01');
    await page.evaluate(() => { const C = window.__round; C.R.probes = ['What stops a bad submission?', 'How do you know the grader is right?']; C.R.probeAns = ['', '']; C.go('review'); }); await sleep(200);
    const hasJ = !!(await page.$('#round #jca'));
    await dock(page); await sleep(300);
    let s = await page.evaluate(() => ({ scr: window.__round.R.scr, hint: (document.querySelector('#round #rvLeft') || {}).textContent || '', a: document.activeElement && document.activeElement.id }));
    check(s.scr === 'review' && /Sam's question 1/.test(s.hint) && s.a === 'pa0', `5: empty answers keep the executive out, with a hint (${JSON.stringify(s)})`);
    await setVal(page, '#pa0', 'Rules check every field.'); await setVal(page, '#pa1', 'Two reviewers label 100 cases.');
    if (hasJ) {
      await dock(page); await sleep(300);
      s = await page.evaluate(() => ({ scr: window.__round.R.scr, hint: (document.querySelector('#round #rvLeft') || {}).textContent || '', a: document.activeElement && document.activeElement.id }));
      check(s.scr === 'review' && /judge check/.test(s.hint) && s.a === 'jca' && (await visible(page, '#round #jca')), `5: the judge check is required and scrolled into view (${JSON.stringify(s)})`);
      await setVal(page, '#jca', 'Not alone: it passed 6 real failures, so a person checks every pass.');
    }
    // With every answer in, the first press has Sam reply under each answer and the second brings the executive in.
    await dock(page); await sleep(200);
    s = await page.evaluate(() => ({ scr: window.__round.R.scr, replies: document.querySelectorAll('#round .react.reply').length, hint: !!document.querySelector('#round #rvLeft') }));
    check(s.scr === 'review' && s.replies >= 2 && !s.hint, `5: with every answer in, Sam replies first (${JSON.stringify(s)})`);
    await dock(page); await sleep(200);
    check((await page.evaluate(() => window.__round.R.scr)) === 'exec', '5: then the executive comes in');
    await page.close();
  }
} finally { await browser.close(); }
check(!errors.length, `no console errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
process.exit(failed ? 1 : 0);
