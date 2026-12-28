// Career sheet in the built page, driven through the DOM on a phone viewport:
// open it from the plain list, city map (15 buildings, tap a locked one), skill map, a past debrief, a full drill with
// a reload in the middle (it resumes), and the save file (export, wipe, import, reload keeps it). Then the pixel look
// opens the same sheet from the menu on desktop.
//   node tests/round/career-ui.mjs [--build]   (default: uses game/dist from the build step)
// Screenshots go to tests/out/round-career-*.png. Exits 1 on any failed check or console error.
import puppeteer from 'puppeteer';
import { PHONES, LAPTOP } from '../sizes.mjs';
import { seedFirstLoad } from '../seed.mjs';
import { execSync } from 'node:child_process';
import { mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import os from 'node:os';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SKILLS_N = 11; // one per entry in SKILLS (game/src/core/career.js)
const OUT = path.join(ROOT, 'tests/out');
mkdirSync(OUT, { recursive: true });
let DIST = path.join(ROOT, 'game/dist/index.html');
if (process.argv.includes('--build') || !existsSync(DIST)) {
  const dir = path.join(os.tmpdir(), 'fde-career-dist');
  execSync(`npx vite build game --outDir ${JSON.stringify(dir)} --emptyOutDir --logLevel warn`, { cwd: ROOT, stdio: 'inherit' });
  DIST = path.join(dir, 'index.html');
}
const URL = pathToFileURL(DIST).href;
const errors = []; let failed = false;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed = true; };
const PHONE = PHONES ? { width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true } : LAPTOP; // the plain list's page
const DESK = { width: 1280, height: 800 };

const HIST = [{ sid: 'fs-onboard-01', name: 'Larchmont Credit Union', tier: 2, date: '2026-12-15', at: Date.UTC(2026, 11, 15), verdict: 'Hire', avg: 3.4,
  fin: { discovery: 3.5, problem: 3.5, plan: 3, design: 3.5, exec: 3.5 }, weak: { framing: 3.5, injection: 3, judge: 1.5, stats: 2, constraint: 3.5 }, af: 0, mode: 'scripted',
  take: 'Ask about uploads before designing.',
  dbf: { gap: { design: 'Say how you would know the judge agrees with people.' }, afs: [], flags: [], found: 9, facts: 12, missed: ['Pay stubs can carry hidden text'], q: 14,
    curve: true, ship: true, problem: 'Verifiers spend 40 minutes per file', metric: 'minutes per file', pn: '', xn: '' } }];

async function openPage(browser, { viewport = PHONE, settings, storage = {}, label }) {
  const page = await browser.newPage();
  await page.setViewport(viewport);
  await page.setRequestInterception(true);
  page.on('request', req => {
    const u = req.url();
    if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) return req.continue();
    if (u.includes('fonts.googleapis.com')) return req.respond({ status: 200, contentType: 'text/css', body: '' });
    if (u.includes('fonts.gstatic.com')) return req.respond({ status: 200, contentType: 'font/woff2', body: '' });
    errors.push(`[${label}] external request ${u}`); return req.abort();
  });
  page.on('console', m => { if (m.type() === 'error') errors.push(`[${label}] ${m.text()}`); });
  page.on('pageerror', e => errors.push(`[${label}] pageerror ${e.message}`));
  const unseed = await seedFirstLoad(page, (settings, storage) => {
    try { localStorage.clear(); } catch (e) { /* ignore */ }
    localStorage.setItem('fdeg2.settings', JSON.stringify(settings));
    for (const [k, v] of Object.entries(storage)) localStorage.setItem(k, JSON.stringify(v));
  }, settings, storage);
  await page.goto(URL, { waitUntil: 'load' }); await unseed();
  await sleep(700);
  return page;
}
const click = async (page, sel) => { await page.waitForSelector(sel, { timeout: 4000 }); await page.$eval(sel, el => el.click()); await sleep(120); };
const count = (page, sel) => page.$$eval(sel, els => els.length);
const text = (page, sel) => page.$eval(sel, el => el.textContent).catch(() => '');
const ls = (page, k) => page.evaluate(k => JSON.parse(localStorage.getItem('fdeg2.' + k)), k);

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--allow-file-access-from-files'] });
try {
  /* phone, plain list */
  const page = await openPage(browser, { label: 'career-calm', settings: { look: 'calm', mode: 'scripted', fast: true, sound: false },
    storage: { 'fdeg2.pro': { tier: 2, hist: HIST, seen: true, up: ['2026-12-15'], down: 0 } } });
  check(!!(await page.$('#goDrill')), 'plain list offers a 5-minute drill');
  await click(page, '#goProg');
  check((await text(page, '[data-crtab].on')) === 'Career', 'Career opens on the overview');
  check((await text(page, '.cr-title')).includes('FDE'), 'career title shown');
  check(await count(page, '.cr-map .cr-lot') === 25, 'career map shows all 25 companies');
  check(await count(page, '.cr-map.cr-park .cr-lot') === 10, 'ten of them stand in Harbor Park');
  check(await count(page, '.cr-lot.locked') > 0 && await count(page, '.cr-lot.g1, .cr-lot.g2') === 1, 'map marks locked and played companies');
  check((await text(page, '.cr-next')).includes('1 of 2'), 'next unlock shows 1 of 2 Hire rounds');
  await page.screenshot({ path: path.join(OUT, 'round-career-overview.png') });
  const weak = await text(page, '.scl-r.weak .scl-b');
  check(await count(page, '.scl-r') === 6 && await count(page, '.scl-r.weak') === 1, 'the chart has the round score and five skills, one of them the weakest');
  check(!!weak && (await text(page, '.pa-now')).includes(`${weak} is your weakest skill`), `and Play next is about that one (${weak})`);
  check((await text(page, '.scl-h')) === 'One round in', 'one round is not called a trend');
  await click(page, '[data-sclround="0"]');
  check((await text(page, '.cr-carry')).includes('Ask about uploads') && (await text(page, '[data-crtab].on')) === 'Rounds', "a column opens that round's lessons");
  await click(page, '[data-crtab="overview"]');
  await click(page, '[data-sclskill="design"]');
  check((await text(page, '.cr-pick [aria-checked="true"]')) === 'System design' && (await text(page, '.cr-note')).includes('judge agrees with people'), "a skill's name opens every note on it");
  await click(page, '[data-hskill="evals"]');
  check((await text(page, '.ui-empty')).includes('No evals scores yet'), 'a skill with no scores says what will fill it');
  await click(page, '[data-crtab="history"]');
  check(await count(page, '.scl-mini.five') === 1, 'the Rounds button itself shows all rounds');
  await click(page, '[data-crtab="overview"]');
  await click(page, '.cr-lot.locked');
  check((await text(page, '.cr-sel')).includes('Opens at tier'), 'locked building explains when it opens');
  await click(page, '[data-crtab="skills"]');
  check(await count(page, '.cr-skill') === SKILLS_N, `skill map lists ${SKILLS_N} skills`);
  const judgeLv = await page.$$eval('.cr-skill', els => { const e = els.find(x => x.textContent.includes('LLM judge')); return e ? e.querySelectorAll('.cr-lv i.on').length : -1; });
  check(judgeLv === 1, `judge skill at level 1 from a 1.5 (got ${judgeLv})`);
  await page.screenshot({ path: path.join(OUT, 'round-career-skills.png') });
  await click(page, '[data-crtab="history"]');
  await click(page, '[data-h="0"]');
  const dbf = await text(page, '#crBody');
  check(dbf.includes('Pay stubs can carry hidden text') && dbf.includes('judge agrees with people') && dbf.includes('Ask about uploads'), 'past debrief shows missed facts, gaps and takeaway');
  await page.screenshot({ path: path.join(OUT, 'round-career-debrief.png') });

  // a full judge drill, with a reload after the first answer
  await click(page, '[data-crtab="drills"]');
  check(await count(page, '.cr-dk') === 4, 'four kinds of drill');
  await click(page, '.cr-dk [data-drill="judge"]');
  check(await count(page, '.cr-tbl') === 1, 'judge drill shows the agreement table');
  await page.screenshot({ path: path.join(OUT, 'round-career-drill.png') });
  await page.type('#crAns', '50'); await click(page, '#crCheck');
  check(await count(page, '.cr-rev') === 1, 'answer is graded with an explanation');
  await page.reload({ waitUntil: 'load' }); await sleep(700);
  await click(page, '#goProg'); await click(page, '[data-crtab="drills"]');
  check(await count(page, '.cr-rev') === 1 && (await text(page, '.cr-tag')).includes('question 1 of 4'), 'drill resumes after a reload');
  for (let i = 0; i < 3; i++) {
    await click(page, '#crNext');
    if (await page.$('#crAns')) { await page.type('#crAns', '0.5'); await click(page, '#crCheck'); }
    else await click(page, '[data-opt="0"]');
    check(await count(page, '.cr-rev') === 1, `question ${i + 2} graded`);
  }
  await click(page, '#crNext');
  check((await text(page, '.cr-tag')).includes('done'), 'drill summary shown');
  const dr = await ls(page, 'drills');
  check(Array.isArray(dr) && dr.length === 1 && dr[0].kind === 'judge' && dr[0].total === 4, 'drill saved to history');
  await page.reload({ waitUntil: 'load' }); await sleep(700);
  await click(page, '#goProg'); await click(page, '[data-crtab="drills"]');
  check((await text(page, '.cr-tag')).includes('done') && (await ls(page, 'drills')).length === 1, 'summary survives a reload without counting the drill twice');
  await page.screenshot({ path: path.join(OUT, 'round-career-drill-done.png') });

  // save file: export, wipe, import, reload
  await page.evaluate(() => localStorage.setItem('fdeg2.tower', JSON.stringify({ top: 3, tries: { 3: 2 }, best: { 3: 4 }, found: {}, sorted: {}, run: null })));
  await page.reload({ waitUntil: 'load' }); await sleep(700); await click(page, '#goProg');
  await click(page, '[data-crtab="save"]');
  check(await page.$eval('#svDl', b => !b.hidden), 'download button shown when opened as a plain file');
  const saved = await page.$eval('#svOut', el => el.value);
  let parsed = null; try { parsed = JSON.parse(saved); } catch (e) { /* fail below */ }
  check(parsed && parsed.app === 'fde-world' && parsed.pro.hist.length === 1 && parsed.drills.length === 1, 'export holds the round and the drill');
  await page.evaluate(() => { localStorage.setItem('fdeg2.pro', JSON.stringify({ tier: 2, hist: [], seen: true, up: [], down: 0 })); localStorage.removeItem('fdeg2.drills'); localStorage.removeItem('fdeg2.tower'); });
  await page.reload({ waitUntil: 'load' }); await sleep(700);
  await click(page, '#goProg'); await click(page, '[data-crtab="save"]');
  await page.$eval('#svIn', (el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, saved);
  check((await text(page, '#svMsg')).includes('1 round'), 'import preview summarizes the file');
  check((await text(page, '#svMsg')).includes('the Spire'), 'and names the side games in it');
  await click(page, '#svLoad'); await click(page, '#svLoad');
  await page.reload({ waitUntil: 'load' }); await sleep(700);
  check((await ls(page, 'pro')).hist.length === 1 && (await ls(page, 'drills')).length === 1, 'imported save survives a reload');
  check((await ls(page, 'tower')).top === 3, 'and so do the Spire floors');
  await page.$eval('#svIn', el => el.value, '').catch(() => {});
  await click(page, '#goProg'); await click(page, '[data-crtab="save"]');
  await page.$eval('#svIn', el => { el.value = '{"not":"a save"}'; el.dispatchEvent(new Event('input', { bubbles: true })); });
  check((await text(page, '#svMsg')).includes("isn't an FDE game save") && await page.$eval('#svLoad', b => b.disabled), 'a wrong file is refused');
  await page.close();

  /* nobody has played yet; then an old save whose rounds have no eval score, no debrief and odd rows */
  const p0 = await openPage(browser, { label: 'career-empty', settings: { look: 'calm', mode: 'scripted', fast: true, sound: false } });
  await click(p0, '#goProg');
  check((await text(p0, '.scl')).includes('No scores yet') && await count(p0, '.scl-five li') === 5 && !!(await p0.$('.pa-now [data-pago]')), 'no rounds: the five skills are explained and there is a door to go to');
  await click(p0, '[data-crtab="history"]'); check(!!(await p0.$('.ui-empty [data-first]')), 'the empty Rounds page starts your first one');
  await click(p0, '[data-crtab="team"]'); check(await count(p0, '.tm-gain') === 3, 'the Team page says what would add points');
  await click(p0, '[data-crtab="history"]'); await click(p0, '[data-first]'); await sleep(500); check(!!(await p0.$('.rd-top')), 'and the button walks in');
  await p0.close();
  const OLD = [{ sid: 'fs-onboard-01', name: 'Larchmont', date: '2026-10-02', avg: 2.1, verdict: 'Lean no', fin: { discovery: 2, problem: 2, plan: 2, design: 2.4, exec: 2 } }, { sid: 'hc-refill-01', date: '2026-10-04', avg: 1.6 }, null];
  const po = await openPage(browser, { label: 'career-old', settings: { look: 'calm', mode: 'scripted', fast: true, sound: false }, storage: { 'fdeg2.pro': { tier: 2, hist: OLD } } });
  await click(po, '#goProg');
  check((await text(po, '.scl-h')) === 'Slipping' && !/NaN|undefined/.test(await text(po, '#crBody')), 'an old save: falling scores are called slipping, with no holes');
  for (const t of ['skills', 'history', 'team']) { await click(po, `[data-crtab="${t}"]`); check(!/NaN|undefined|Invalid/.test(await text(po, '#crBody')), `an old save: ${t} has no holes`); }
  await click(po, '[data-crtab="history"]'); for (const i of [1, 0]) { await click(po, `[data-h="${i}"]`); check(!/NaN|undefined/.test(await text(po, '#crBody')), `an old save: round ${i + 1} opens`); await click(po, '[data-back]'); }
  check((await ls(po, 'pro')).hist.length >= 2, 'and nothing in it was lost');
  await po.close();

  /* a long save: 64 rounds over fifteen months */
  const LONG = Array.from({ length: 64 }, (_, i) => ({ ...HIST[0], date: new Date(Date.UTC(2025, 9, 1 + i * 7)).toISOString().slice(0, 10), at: Date.UTC(2025, 9, 1 + i * 7), avg: 2 + (i % 5) / 4, rep: i > 60 || undefined }));
  const pl = await openPage(browser, { label: 'career-long', viewport: DESK, settings: { look: 'calm', mode: 'scripted', fast: true, sound: false }, storage: { 'fdeg2.pro': { tier: 2, hist: LONG, seen: true, up: [], down: 0 } } });
  await click(pl, '#goProg');
  check(await count(pl, '[data-sclround]') === 10 && (await text(pl, '.scl-top')).includes('All 64 rounds'), 'a long save shows the last ten rounds and says how many there are');
  await click(pl, '[data-sclby="month"]');
  check(await count(pl, '[data-sclmonth]') === 12 && (await text(pl, '.scl-x')).includes('Dec'), 'or the last twelve months');
  await click(pl, '[data-sclmonth="2026-01"]');
  const seen = await pl.$eval('[data-month="2026-01"]', h => { const p = h.closest('.pane').getBoundingClientRect(), r = h.getBoundingClientRect(); return r.top >= p.top && r.bottom <= p.bottom; });
  check(seen && (await text(pl, '[data-month="2026-01"]')).includes('Jan 2026'), 'a month opens the Rounds page at that month');
  await click(pl, '[data-crtab="history"]'); check(await count(pl, '.cr-hist') === 20 && !!(await pl.$('[data-hall]')), 'the Rounds page starts with the newest twenty');
  await click(pl, '[data-hskill="plan"]'); await click(pl, '[data-lesson]');
  check((await text(pl, '[data-ui-back]')).includes('Career'), 'a lesson opened here has a way back');
  await click(pl, '[data-ui-back]'); check((await text(pl, '.cr-pick [aria-checked="true"]')) === 'Decomposition', 'to the page you left');
  check(await pl.evaluate(() => { const p = document.querySelector('.rd-sheet .pane'); return p.scrollWidth <= p.clientWidth + 1; }), 'and nothing scrolls sideways');
  await pl.close();

  /* desktop, pixel city: menu -> drills */
  const p2 = await openPage(browser, { viewport: DESK, label: 'career-pixel', settings: { look: 'pixel', mode: 'scripted', fast: true, sound: false } });
  await p2.evaluate(() => window.__world.hud.gameMenu.open());
  await sleep(200);
  await click(p2, '#hud .gm-item[data-a="career"]');
  await click(p2, '[data-crtab="drills"]');
  check(await count(p2, '.cr-dk') === 4, 'pixel look: menu opens drills');
  await click(p2, '.cr-dk [data-drill="stats"]');
  check(!!(await p2.$('#crAns')), 'stats drill takes a typed number');
  await p2.screenshot({ path: path.join(OUT, 'round-career-desktop.png') });
  await click(p2, '[data-crtab="skills"]'); await click(p2, '[data-gozone="docks"]');
  check(await p2.evaluate(() => !!window.__world.journey && window.__world.journey.place === 'docks' && !document.querySelector('.rd-sheet')), 'Go and practice sets you walking to the place for that skill');
  await p2.keyboard.press('d'); await sleep(150);
  check(await p2.evaluate(() => !window.__world.journey), 'and a walking key takes the wheel back');
  await p2.evaluate(() => window.__bus.emit('hud:career', { tab: 'overview' })); await sleep(200);
  await click(p2, '.cr-lot:not(.locked)');
  await click(p2, '[data-enter]');
  await sleep(600);
  const ev = await p2.evaluate(() => !!document.querySelector('.rd-top'));
  check(ev, 'entering a company from the map starts its round');
  await p2.close();
} catch (e) { failed = true; console.error(e); }
await browser.close();
const real = errors.filter(e => !/favicon/.test(e));
real.forEach(e => console.error('console:', e));
if (real.length) failed = true;
console.log(failed ? 'career ui: FAILED' : 'career ui: ok');
process.exit(failed ? 1 : 0);
