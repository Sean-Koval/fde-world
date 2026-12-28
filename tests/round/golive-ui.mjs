// The Go-live screen in the built page: a strong and a weak Larchmont design each run their eight weeks, on a desktop
// and a phone. Every beat has to be readable, every choice pressable, and nothing may reach the score. The weeks stop only for a
// decision: one press to start, one for each decision and one to leave, with what came of the last one shown beside the next.
//   node tests/round/golive-ui.mjs [--no-build]     screenshots: tests/out/golive-*.png
import puppeteer from 'puppeteer';
import { PHONES } from '../sizes.mjs';
import { meet, put } from './steps-ui.mjs';
import { seedFirstLoad } from '../seed.mjs';
import { playLive } from '../../game/src/core/golive.js';
import { cleanBoard } from '../../game/src/core/steps/board.js';
import { serveFile } from '../serve.mjs';
import { execSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), OUT = path.join(ROOT, 'tests/out');
const DIST_DIR = process.argv.includes('--no-build') ? path.join(ROOT, 'game/dist') : path.join(os.tmpdir(), 'fde-round-dist');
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

// Do not scroll the choices in the test before trying the visible primary
// action. On a phone the entire list can start below the sticky footer.
async function showChoices(page, label, touch) {
  const dock = '#round .rd-dock .btn';
  // With every choice in sight there is nothing to scroll to, and only Skip is offered.
  if (await page.$eval(dock, b => b.style.display === 'none')) {
    check(await page.evaluate(() => { const top = document.querySelector('#round .rd-top').getBoundingClientRect().bottom, bottom = document.querySelector('#round .rd-dock').getBoundingClientRect().top; return [...document.querySelectorAll('#round .gl-opts button')].every(b => { const r = b.getBoundingClientRect(); return r.top >= top && r.bottom <= bottom && r.height >= 44; }); }), label + ': every choice is in sight without scrolling');
    return;
  }
  const before = await page.evaluate(() => JSON.stringify(window.__round.R.live));
  const ready = await page.$$eval(dock, ([guide, skip]) => !guide.disabled && !guide.classList.contains('ghost') &&
    !skip.disabled && skip.classList.contains('ghost') && /Skip/.test(skip.textContent));
  check(ready, label + ': the primary action can reveal choices and Skip is secondary');
  if (!ready) return;
  if (touch) await page.tap(dock); else { await page.focus(dock); await page.keyboard.press('Enter'); }
  const visible = await page.waitForFunction(() => {
    const options = [...document.querySelectorAll('#round .gl-opts button:enabled')];
    const top = document.querySelector('#round .rd-top').getBoundingClientRect().bottom;
    const bottom = document.querySelector('#round .rd-dock').getBoundingClientRect().top;
    const fits = document.querySelector('#round .gl-opts')?.offsetHeight <= bottom - top - 16;
    return options.length && document.activeElement === options[0] && (fits ? options : [options[0]]).every(b => {
      const r = b.getBoundingClientRect();
      return r.top >= top && r.bottom <= bottom && r.height >= 44 && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === b;
    });
  }, { timeout: 2500 }).then(() => true, () => false);
  check(visible, label + ': focus and choices are clear of the header and dock');
  check(await page.evaluate(before => window.__round.R.scr === 'golive' && JSON.stringify(window.__round.R.live) === before &&
    !document.querySelector('#round .gl-result'), before), label + ': showing the choices makes no decision');
}

// Only a browser's front tab draws. Run a pair at a time to limit pressure on shared machines.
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
  const state = () => page.evaluate(() => { const C = window.__round, b = [...document.querySelectorAll('#round .rd-dock .btn')].find(x => x.style.display !== 'none');
    // Check what the player can press before scrolling the page.
    const hit = el => { const r = el.getBoundingClientRect(), at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!at && (at === el || el.contains(at)) && r.height >= 40; };
    const opts = [...document.querySelectorAll('#round [data-c]:not(:disabled)')];
    return { scr: C.R.scr, at: C.R.live && C.R.live.at, opts: opts.length, dock: b && b.textContent, dockOk: b ? hit(b) : null, wide: document.documentElement.scrollWidth > innerWidth + 1, week: (document.querySelector('#glBeat .tag') || {}).textContent, seen: [...document.querySelectorAll('#round .gl-since .gl-news .gl-pn, #glBeat .tag')].map(e => +(e.textContent.match(/^Week (\d)/) || [])[1]).filter(Boolean) }; });
  await sleep(500); await shot('0'); let s = await state(), n = 0, asked = 0, presses = 0, resumed = false; const weeks = [];
  while (s.scr === 'golive' && n++ < 40) {
    if (s.wide) check(false, `${L}: scrolls sideways at "${s.week}"`);
    if (!s.dockOk) check(false, `${L}: the dock button can't be pressed at "${s.week}"`);
    weeks.push(...s.seen);
    if (s.at && !resumed && (asked === 2 || kind === 'strong')) { // leaving and coming back lands on the same beat
      resumed = true; const seen = () => page.evaluate(() => JSON.stringify([window.__round.R.live, document.querySelector('#round .gl-story').textContent])), before = await seen();
      await page.evaluate(() => { const C = window.__round; C.save(true); C.exitOffice(); C.resume(); }); await sleep(200);
      // the closing and opening circles play once each; nobody can press through them, and they always end
      await page.waitForFunction(() => window.__world.mode === 'office' && !document.querySelector('.iris.on') && !window.__world.hud.irisClosed, { timeout: 12000, polling: 100 }); await sleep(150);
      check(before === await seen(), `${L}: a resumed round is on the same beat`);
    }
    if (s.opts) {
      asked++;
      await showChoices(page, L + ' ' + s.week, view === 'phone');
      await sleep(380); await shot(`b${s.at}-ask`);
      const pressable = await page.$$eval('#round [data-c]:enabled', buttons => buttons.every(b => {
        b.scrollIntoView({ block: 'center' });
        const r = b.getBoundingClientRect();
        return r.height >= 44 && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === b;
      }));
      check(pressable, L + ': each choice is pressable at ' + s.week);
      // The hit checks leave the last option centered. With shuffled answers
      // the intended one can now sit behind the sticky header on a phone.
      const target = `#round [data-c="${kind === 'strong' ? 0 : 2}"]`;
      await page.$eval(target, b => b.scrollIntoView({ block: 'center', behavior: 'instant' }));
      const said = await page.$eval(target, b => b.textContent), key = await page.evaluate(() => window.__round.main.querySelector('#glBeat').textContent);
      if (view === 'phone') await page.tap(target); else await page.click(target); presses++;
      await sleep(60);
      const came = await page.evaluate(() => ({ pick: document.querySelector('#round .gl-since .gl-pick')?.textContent || '', result: document.querySelector('#round .gl-since .gl-result')?.textContent || '', top: window.__round.root.scrollTop, focus: document.activeElement?.id, next: document.querySelector('#glBeat')?.textContent }));
      check(came.pick.endsWith(said) && came.result.length > 20 && came.next !== key && came.top === 0 && came.focus === 'glSince', `${L}: a choice at "${s.week}" shows what came of it, on top of what comes next`);
      s = await state(); continue;
    }
    if (/^After/.test(s.week || '')) { await sleep(380); await shot('end'); break; }
    presses++;
    await page.click('#round .rd-dock .btn'); await sleep(60); s = await state();
  }
  check([1, 2, 3, 4, 5, 6, 7, 8].every(w => weeks.includes(w) || (kind === 'weak' && [3, 4, 8].includes(w))), `${L}: the weeks play in order (${weeks.join(' ')})`);
  check(kind === 'strong' ? asked <= 3 : asked >= 4, `${L}: ${asked} choices`);
  const end = await page.evaluate(() => (document.querySelector('.gl-end h1') || {}).textContent);
  check(end === (kind === 'strong' ? 'Rolled out to both states' : 'Shut down'), `${L}: ends "${end}"`);
  await page.click('#round .rd-dock .btn'); presses++; check(presses === asked + 2, `${L}: ${presses} presses for ${asked} decisions`); check(resumed, `${L}: left and came back on the way`);
  await page.waitForFunction(() => ['selfgrade', 'debrief'].includes(window.__round.R.scr), { timeout: 15000 });
  await page.evaluate(() => { const C = window.__round; if (C.R.scr === 'selfgrade') { C.R.self = null; C.go('judging'); } });
  await page.waitForFunction(() => window.__round.R.scr === 'debrief', { timeout: 15000 });
  check(await page.evaluate(t => (document.querySelector('#liveLine') || {}).textContent.includes(t), end), `${L}: the debrief names the ending`);
  await page.evaluate(() => { const r = window.__round.root; r.scrollTop = 40; window.dispatchEvent(new Event('resize')); r.scrollTop = 0; }); await sleep(80); // scrolling after go-live is nothing to it
  // A board-driven launch with a longer case on a small screen, both
  // motion settings. The runs above use Larchmont's numbered legacy beats.
  if (view === 'phone' && kind === 'weak') {
    await page.setViewport({ ...VIEW.phone, width: 320, height: 568 });
    await page.evaluate(() => { const C = window.__round; C.R.live = null; C.R.work.board = { nodes: [{ id: 'i', k: 'in', t: 'Upload' }, { id: 'm', k: 'step', who: 'model', t: 'Read it and open the account' }, { id: 'o', k: 'out', t: 'Welcome letter' }], edges: [{ a: 'i', b: 'm' }, { a: 'm', b: 'o' }], never: [] }; C.go('golive'); });
    for (let i = 0; i < 20 && !await page.$('#round [data-c]:enabled'); i++) await page.tap('#round .rd-dock .btn');
    await page.waitForSelector('#round [data-c]:enabled', { timeout: 3000 });
    check(await page.evaluate(() => { const now = document.querySelector('#round .gl-now'), g = document.querySelector('#round .gl-guard'), first = document.querySelector('#round .gl-opts'); return !!now && !!g && now.textContent.length > 20 && now.getBoundingClientRect().bottom <= first.getBoundingClientRect().top && !document.querySelector('#round .gl-result'); }), '320px case: what is going on stands above the choices');
    for (const reduced of [false, true]) {
      await page.evaluate(reduced => { const C = window.__round; C.setSetting('fast', false); C.setSetting('reducedMotion', reduced); C.root.scrollTop = 0; }, reduced);
      await showChoices(page, '320px case, reduced motion ' + reduced, true);
      if (!reduced) await sleep(450);
      await shot('320-' + (reduced ? 'still' : 'motion'));
      check(await page.evaluate(() => {
        const [primary, skip] = [...document.querySelectorAll('#round .rd-dock .btn')].map(b => b.getBoundingClientRect());
        const first = document.activeElement.getBoundingClientRect();
        return primary.top === skip.top && first.top >= document.querySelector('#round .rd-top').getBoundingClientRect().bottom + 5 &&
          first.bottom + 5 <= document.querySelector('#round .rd-dock').getBoundingClientRect().top;
      }), '320px case: one row of actions and the whole focus ring stays in view');
    }
    await page.keyboard.press('Enter');
    check(!!await page.$('#round .gl-result'), '320px case: a separate Enter confirms the focused choice');
  }
  check(!errs.length, `${L}: no errors ${errs.slice(0, 2).join(' | ')}`);
}
// A company's own weeks on a laptop and a desktop: a board that lets everything through, a different answer each time. The chart
// has to say which work came back, every label has to be readable, the weeks have to open without a mouse, and the list of what
// happened has to tie each decision to its result, also after leaving and coming back.
async function pilot(name, size) {
  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] }), L = 'weeks ' + name, errs = [];
  try {
    const page = await browser.newPage(); await page.setViewport(size); page.on('pageerror', e => errs.push(String(e)));
    const unseed = await seedFirstLoad(page, set => { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify(set)); }, { mode: 'scripted', fast: true });
    await page.goto(SITE.url, { waitUntil: 'load' }); await unseed();
    await page.waitForFunction(() => window.__round && window.__bus, { timeout: 30000 });
    await page.evaluate(() => window.__round.startRound('hc-refill-01', true));
    await page.waitForFunction(() => window.__round.R && window.__round.R.scr === 'brief', { timeout: 10000 });
    await page.evaluate(() => { const C = window.__round; C.R.work.board = { nodes: [{ id: 'i', k: 'in', t: 'Inbox' }, { id: 'm', k: 'step', who: 'model', t: 'Handle everything' }, { id: 'o', k: 'out', t: 'Done' }], edges: [{ a: 'i', b: 'm' }, { a: 'm', b: 'o' }], never: [] }; C.go('golive'); });
    const box = () => page.evaluate(() => { const r = e => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }, q = c => document.querySelector('#round .gl-chart ' + c); const a = q('.now'), g = q('.lab.goal'); if (!a || !g) return null; const x = r(a), y = r(g); return { hit: x[0] < y[2] && y[0] < x[2] && x[1] < y[3] && y[1] < x[3], t: a.textContent }; });
    let n = 0, met = 0, weeks = 0;
    for (let i = 0; i < 60; i++) {
      const b = await box(); if (b) { weeks++; if (b.hit) check(false, `${L}: "${b.t}" is printed over "goal"`); }
      if (await page.$('#round .gl-end')) break;
      const open = await page.$$('#round [data-c]:enabled');
      if (open.length) { const k = [2, 0, 1, 0][n++ % 4] % open.length; await page.$eval(`#round [data-c="${k}"]`, e => e.click()); met++; }
      else await page.click('#round .rd-dock .btn'); await sleep(40);
    }
    check(met >= 8 && weeks >= 8, `${L}: ${met} decisions, the newest figure and "goal" never overlap`);
    const nums = await page.evaluate(() => { const run = document.querySelector('#round .gl-board'), rows = [...run.querySelectorAll('table.sr tr')].slice(1).map(r => [...r.children].map(c => c.textContent)); const sum = i => rows.reduce((a, r) => a + +r[i], 0); return { head: [...run.querySelectorAll('.gl-nums small')].map(e => e.textContent), cost: [...run.querySelectorAll('.gl-cost b')].map(e => +e.textContent), label: run.querySelector('.gl-sum small').textContent, want: [sum(4), sum(5), sum(6)], rows: rows.length, back: run.querySelectorAll('.gl-chart .back').length }; });
    check(/week 8/.test(nums.head[0]) && /all weeks/.test(nums.head[1]) && nums.rows === 8 && /^All weeks/.test(nums.label) && String(nums.cost) === String(nums.want) && nums.cost[1] > 0 && nums.cost[2] > 0 && nums.back > 0, `${L}: this week and all weeks are named apart (${nums.head.join(' / ')}), with ${nums.cost.join(', ')} for checked, held and returned`);
    // The weeks by mouse and by keyboard.
    const read = () => page.$eval('#glRead', e => e.textContent), newest = await read();
    const at = w => page.$eval(`#round .hit[data-w="${w}"]`, e => { const b = e.getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2]; });
    await page.mouse.move(...await at(1)); const one = await read(); await page.mouse.move(size.width - 5, size.height / 2);
    check(/^Week 1 /.test(one) && await read() === newest, `${L}: pointing at a week shows it, and leaving goes back to the newest`);
    await page.mouse.click(...await at(3)); await page.mouse.move(size.width - 5, size.height / 2); const three = await read(); await page.mouse.click(...await at(3)); await page.mouse.move(size.width - 5, size.height / 2); await page.evaluate(() => document.activeElement.blur());
    check(/^Week 3 /.test(three) && await read() === newest, `${L}: a press keeps a week, a second press lets it go`);
    const stops = await page.$$eval('#round .hit', l => l.filter(e => e.getAttribute('tabindex') === '0').length); await page.$eval('#round .hit[tabindex="0"]', e => e.focus());
    await page.keyboard.press('ArrowLeft'); await page.keyboard.press('ArrowLeft'); const six = await read(); await page.keyboard.press('Home'); const first = await read(); await page.keyboard.press('Enter'); await page.evaluate(() => document.activeElement.blur()); const held = await read();
    check(stops === 1 && /^Week 6 /.test(six) && first === one && held === one, `${L}: arrows, Home and Enter do the same without a mouse`);
    // What happened, kept with what came of it.
    await page.$eval('#round .gl-past summary', e => e.click()); await sleep(80);
    const log = () => page.evaluate(() => ({ weeks: [...document.querySelectorAll('#round .gl-log h3')].map(e => e.textContent).join(), rows: [...document.querySelectorAll('#round .gl-log li')].map(e => e.textContent), picks: document.querySelectorAll('#round .gl-log .gl-pick').length, then: [...document.querySelectorAll('#round .gl-then')].every(e => e.textContent.length > 20), names: document.querySelectorAll('#round .gl-pn').length }));
    const a = await log(); check(a.weeks === [1, 2, 3, 4, 5, 6, 7, 8].map(w => 'Week ' + w).join() && a.picks === met && a.then && a.names >= 9, `${L}: the eight weeks list ${a.names} named events and ${a.picks} decisions with their results`);
    // Scrolled down in that list, the weeks on the left stay clear of the top bar, and the list has a surface of its own.
    let clear = true; for (const y of [120, 290, 600]) { await page.evaluate(y => { window.__round.root.scrollTop = y; }, y); await sleep(60); clear = clear && await page.evaluate(() => { const top = document.querySelector('#round .rd-top').getBoundingClientRect().bottom, w = document.querySelector('#round .gl-weeks').getBoundingClientRect(); return w.top >= top - .5; }); if (y === 290) await page.screenshot({ path: path.join(OUT, `golive-weeks-${name}-list.png`) }); }
    check(clear && await page.$eval('#round .gl-past', e => getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)'), `${L}: the weeks stay below the top bar while the list scrolls`);
    await page.evaluate(() => { window.__round.root.scrollTop = 0; }); await page.screenshot({ path: path.join(OUT, `golive-weeks-${name}-end.png`) });
    const title = await page.$eval('.gl-end h1', e => e.textContent);
    await page.evaluate(() => { const C = window.__round; C.save(true); C.exitOffice(); C.resume(); }); await page.waitForFunction(() => document.querySelector('#round .gl-end'), { timeout: 12000 });
    const b = await log(); check(b.rows.join('|') === a.rows.join('|') && title === await page.$eval('.gl-end h1', e => e.textContent), `${L}: the same list and ending after coming back`);
    check(!errs.length, `${L}: no errors ${errs.slice(0, 2).join(' | ')}`);
  } finally { await browser.close(); }
}
// Rounds saved partway under the older screen, which stopped at every event and again after every answer. Opened now, each one stands
// at the decision that was waiting (or at the ending), keeps what was decided, and ends the way it would have ended.
async function older() {
  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] }), errs = []; let tried = 0, wrong = [];
  const all = JSON.parse(readFileSync(path.join(ROOT, 'game/src/data/scenarios.json'), 'utf8')).scenarios;
  try {
    const page = await browser.newPage(); await page.setViewport(VIEW.desk); page.on('pageerror', e => errs.push(String(e)));
    const unseed = await seedFirstLoad(page, set => { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify(set)); }, { mode: 'scripted', fast: true });
    await page.goto(SITE.url, { waitUntil: 'load' }); await unseed(); await page.waitForFunction(() => window.__round && window.__bus, { timeout: 30000 });
    for (const id of ['hc-refill-01', 'gov-records-01', 'tc-billing-01']) {
      const sc = all.find(x => x.id === id), board = cleanBoard(sc.steps.board); board.nodes.forEach(x => { x.fail = ''; }); board.edges = board.edges.filter(e => !e.f); board.never = [];
      await page.evaluate(id => window.__round.startRound(id, true), id); await page.waitForFunction(() => window.__round.R?.scr === 'brief', { timeout: 10000 });
      const R = await page.evaluate(b => { const C = window.__round; C.R.work.board = b; C.R.curve = C.R.curve2 = 1; return JSON.parse(JSON.stringify(C.R)); }, board);
      const live = (at, picks, end = false) => ({ at, picks, end, done: false, engine: 'cases', rules: 3 }), picks = {}, states = []; let run = playLive(sc, { ...R, live: live(0, {}) }), at = 0;
      for (;;) { while (at < run.beats.length) states.push(live(++at, { ...picks })); if (!run.waiting) break; picks[run.waiting] = 1; run = playLive(sc, { ...R, live: live(at, picks) }, picks); states.push(live(at, { ...picks })); }
      states.push(live(at, { ...picks }, true));
      for (const L of states) {
        const want = playLive(sc, { ...R, live: L }, L.picks), got = await page.evaluate(L => { const C = window.__round; C.R.live = L; C.go('golive'); const q = s => document.querySelector('#round ' + s); return { story: !!q('#glBeat'), choices: document.querySelectorAll('#round [data-c]:enabled').length, end: q('.gl-end h1')?.textContent || null, picks: JSON.stringify(C.R.live.picks), rules: C.R.live.rules, decided: document.querySelectorAll('#round .gl-log .gl-pick').length }; }, L);
        tried++; if (!got.story || !!got.choices !== !!want.waiting || got.end !== (want.ending?.title || null) || got.picks !== JSON.stringify(L.picks) || got.rules !== 3 || got.decided !== Object.keys(L.picks).length) wrong.push(`${id} at ${L.at}: ${JSON.stringify(got)}`);
      }
      await page.evaluate(() => window.__round.exitOffice());
    }
    check(tried >= 40 && !wrong.length && !errs.length, `older saves: ${tried} rounds left partway open where they stood, with their decisions and ending ${[...wrong, ...errs].slice(0, 2).join(' | ')}`);
  } finally { await browser.close(); }
}
// Every choice of every decision is in sight as the page opens, in the windows laptops really have: a browser's own bars take a good
// part of a 768-tall screen. The story may run on under the choices in the shortest ones, and scrolling reads it all.
async function inSight() {
  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] }), errs = [], SIZES = [[1280, 720], [1280, 800], [1366, 620], [1366, 768], [1440, 900], [1920, 1080], [1024, 700]]; let n = 0; const wrong = [];
  try {
    const page = await browser.newPage(); await page.setViewport(VIEW.desk); page.on('pageerror', e => errs.push(String(e)));
    const unseed = await seedFirstLoad(page, set => { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify(set)); }, { mode: 'scripted', fast: true });
    await page.goto(SITE.url, { waitUntil: 'load' }); await unseed(); await page.waitForFunction(() => window.__round && window.__bus, { timeout: 30000 });
    for (const id of ['hc-priorauth-01', 'fs-onboard-01', 'en-field-01']) {
      await page.evaluate(id => window.__round.startRound(id, true), id); await page.waitForFunction(() => window.__round.R?.scr === 'brief', { timeout: 10000 });
      await page.evaluate(() => { const C = window.__round; C.R.work.board = { nodes: [{ id: 'i', k: 'in', t: 'Inbox' }, { id: 'm', k: 'step', who: 'model', t: 'Handle everything that arrives and write the answer back' }, { id: 'o', k: 'out', t: 'Done' }], edges: [{ a: 'i', b: 'm' }, { a: 'm', b: 'o' }], never: [] }; C.go('golive'); });
      await page.click('#round .rd-dock .btn');
      for (let i = 0; i < 20 && await page.$('#round [data-c]:enabled'); i++) {
        for (const [width, height] of SIZES) {
          await page.setViewport({ width, height }); await sleep(20); n++;
          const out = await page.evaluate(() => { const r = window.__round.root, top = document.querySelector('#round .rd-top').getBoundingClientRect().bottom, dock = document.querySelector('#round .rd-dock').getBoundingClientRect().top; r.scrollTop = 0;
            const l = [...document.querySelectorAll('#round [data-c]:enabled')].map(b => b.getBoundingClientRect()), off = l.filter(b => b.top < top || b.bottom > dock + 1).length;
            const wide = r.scrollWidth > r.clientWidth + 1; r.scrollTop = 1e6; const say = [...document.querySelectorAll('#glBeat .gl-say, #glBeat .gl-why')].pop().getBoundingClientRect().bottom, ask = document.querySelector('#glBeat .gl-ask').getBoundingClientRect().top; r.scrollTop = 0; return off ? `${off} choices out of sight` : wide ? 'scrolls sideways' : say > ask + 1 ? 'the end of the story stays under the choices' : ''; });
          if (out) wrong.push(`${id} decision ${i + 1} at ${width}x${height}: ${out}`);
        }
        await page.evaluate(i => { const o = document.querySelectorAll('#round [data-c]:enabled'); o[(i * 2) % o.length].click(); }, i); await sleep(20);
      }
      await page.evaluate(() => window.__round.exitOffice());
    }
    check(n >= 80 && !wrong.length && !errs.length, `every choice in sight: ${n} decisions and windows, ${wrong.length} wrong ${[...wrong, ...errs].slice(0, 3).join(' | ')}`);
  } finally { await browser.close(); }
}
const ONLY = (process.argv.find(a => a.startsWith('--view=')) || '').slice(7); // --view=phone plays one screen size
for (const v of Object.keys(VIEW).filter(v => ONLY ? v === ONLY : PHONES || v !== 'phone')) await Promise.all(['strong', 'weak'].map(k => run(v, k).catch(e => check(false, `${v} ${k}: ${e.message}`))));
if (!ONLY || ONLY === 'weeks') for (const [n, z] of [['laptop', { width: 1366, height: 768 }], ['1440', { width: 1440, height: 900 }], ['desktop', { width: 1920, height: 1080 }]]) await pilot(n, z).catch(e => check(false, `weeks ${n}: ${e.message}`));
if (!ONLY || ONLY === 'sight') await inSight().catch(e => check(false, `every choice in sight: ${e.message}`));
if (!ONLY || ONLY === 'saves') await older().catch(e => check(false, `older saves: ${e.message}`));
await SITE.close();
console.log(bad ? `golive-ui: ${bad} failed` : 'golive-ui: ok'); process.exit(bad ? 1 : 0);
