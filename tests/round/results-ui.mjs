// The end of a round in the built page, on laptop windows: the results open on the one thing to work on, closing at any point keeps
// everything (the result at once, the rest of the debrief to come back to, one line in the history), and the closing card leads on.
//   node tests/round/results-ui.mjs [--no-build] [--shots=DIR]
import puppeteer from 'puppeteer';
import { seedFirstLoad } from '../seed.mjs';
import { serveFile } from '../serve.mjs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), DIST_DIR = process.argv.includes('--no-build') ? path.join(ROOT, 'game/dist') : path.join(os.tmpdir(), 'fde-round-dist'), SHOTS = (process.argv.find(a => a.startsWith('--shots=')) || '').slice(8);
if (!process.argv.includes('--no-build')) execSync(`npx vite build game --outDir ${JSON.stringify(DIST_DIR)} --emptyOutDir --logLevel warn`, { cwd: ROOT, stdio: 'inherit' });
const SITE = await serveFile(path.join(DIST_DIR, 'index.html'));
let bad = 0; const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) bad++; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const SID = 'fs-onboard-01';

async function with_(name, size, fn) {
  const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox'] }), errs = [];
  try {
    const page = await browser.newPage(); await page.setViewport(size); page.on('pageerror', e => errs.push(String(e)));
    const unseed = await seedFirstLoad(page, set => { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify(set)); }, { mode: 'scripted', fast: true });
    await page.goto(SITE.url, { waitUntil: 'load' }); await unseed(); await ready(page); await fn(page);
  } catch (e) { check(false, `${name}: ${e.message}`); } finally { await browser.close(); }
  check(!errs.length, `${name}: no errors ${errs.slice(0, 2).join(' | ')}`);
}
const ready = p => p.waitForFunction(() => window.__round && window.__bus && window.__world?.city?.player, { timeout: 40000 });
const dock = (p, re) => p.evaluate(re => { const b = [...document.querySelectorAll('#round .rd-dock .btn')].find(b => new RegExp(re).test(b.textContent) && !b.disabled); if (!b) throw new Error('no button ' + re + ' among ' + [...document.querySelectorAll('#round .rd-dock .btn')].map(b => b.textContent)); b.click(); }, re);
const tap = (p, s) => p.evaluate(s => { const b = document.querySelector('#round ' + s); if (!b) throw new Error('missing ' + s); b.click(); }, s);
// A finished weak round, scored, with the results open.
async function scored(p, sid = SID) {
  await p.evaluate(id => window.__round.startRound(id, true), sid); await p.waitForFunction(() => window.__round.R?.scr === 'brief', { timeout: 10000 });
  await p.evaluate(() => { const C = window.__round, R = C.R, S = C.sc.samples; R.problem = { ...S.problem_weak }; R.design = { ...S.design_weak }; R.exec = 'We automate approvals with AI and it saves money.'; R.plan = { parts: ['Read the uploads', 'Approve accounts', '', '', ''], st: ['Now', 'Now', 'Now', 'Now', 'Now'], slice: 'Everyone, all at once', exit: '' };
    R.log = [{ i: 0, to: C.sc.cast[0].id, q: 'Would a chatbot help here?', a: 'No idea.', hits: [], kind: 'miss', at: 1 }]; R.live = { at: 0, picks: {}, end: false, done: true, engine: 'cases', rules: 3 }; C.go('judging'); });
  await p.waitForFunction(() => window.__round.R.scr === 'debrief', { timeout: 20000 }); await sleep(150);
}
const forward = async (p, to) => { for (let i = 0; i < 14; i++) { const r = await p.evaluate(() => ({ rev: window.__round.R.rev || 0, ship: window.__round.R.ship })); if (r.rev >= to) return; if (r.rev === 4 && r.ship === null) await tap(p, '[data-o]'); else await dock(p, '^(Show|Compare|Answer|Write)'); await sleep(60); } };
const saved = p => p.evaluate(() => { const g = k => JSON.parse(localStorage.getItem('fdeg2.' + k) || 'null'), pro = g('pro') || { hist: [] }; return { hist: pro.hist, tier: pro.tier, round: g('round'), kept: (g('debriefs') || []).length }; });
const card = async p => { await p.waitForSelector('#round .ec', { timeout: 9000 }); await sleep(80); return p.evaluate(() => { const ec = document.querySelector('#round .ec'), r = ec.querySelector('.ec-row').getBoundingClientRect(); return { v: ec.querySelector('.ec-v').textContent, go: [...ec.querySelectorAll('[data-go]')].map(b => [b.dataset.go, b.textContent]), more: !!ec.querySelector('[data-more]'), gold: ec.querySelectorAll('.ui-btn.go').length, seen: r.bottom <= innerHeight + 1 && r.top >= 0, focus: document.activeElement?.classList.contains('go') }; }); };
const early = async p => { await dock(p, '^Close'); await p.waitForSelector('#round #ceGo', { timeout: 3000 }); await tap(p, '#ceGo'); };

await Promise.all([
  // The first look, in five windows.
  with_('first look', { width: 1366, height: 768 }, async p => {
    await scored(p);
    for (const [width, height] of [[1280, 720], [1366, 620], [1366, 768], [1440, 900], [1920, 1080]]) {
      await p.setViewport({ width, height }); await sleep(80);
      const s = await p.evaluate(() => { const r = document.querySelector('#round').scrollTop = 0, dock = document.querySelector('#round .rd-dock').getBoundingClientRect().top, one = document.querySelector('#oneThing').getBoundingClientRect(), v = document.querySelector('#vd').getBoundingClientRect(); return { one: one.bottom <= dock + 1, v: v.bottom <= dock, wide: document.documentElement.scrollWidth > innerWidth + 1, wait: document.querySelector('#oneThing').classList.contains('wait'), said: document.querySelectorAll('#oneThing .rs-you q').length, adds: document.querySelector('#oneThing .rs-add p').textContent.length, r }; });
      check(s.one && s.v && !s.wide && !s.wait && s.said > 0 && s.adds > 20, `${width}x${height}: the verdict and the one thing are in sight together, with your words beside what to add ${JSON.stringify(s)}`);
      if (SHOTS) await p.screenshot({ path: `${SHOTS}/results-${width}.png` });
    }
    await p.setViewport({ width: 1366, height: 768 }); await tap(p, '[data-onedraft]'); await sleep(120);
    check(await p.evaluate(() => window.__round.R.rev === 1 && window.__round.R.d2.open && !!document.querySelector('#round [data-d2]')), 'the rewrite opens straight from it');
    for (const [width, height] of [[1280, 720], [1440, 900]]) { await p.setViewport({ width, height }); await sleep(80); check(await p.evaluate(() => { const s = document.querySelector('#round .d2-side').getBoundingClientRect(), t = [...document.querySelectorAll('#round [data-d2]')]; return t.every(x => x.getBoundingClientRect().left >= s.right && x.scrollHeight <= x.clientHeight + 2) && document.querySelector('#round').scrollWidth <= document.querySelector('#round').clientWidth + 1; }), `${width}x${height}: the advice stands beside the boxes, and no box cuts off what you wrote`); }
    await p.evaluate(() => { const t = document.querySelector('#round [data-d2]'); t.value = 'Staff open every account. The model only reads the upload and lists what is missing.'; t.dispatchEvent(new Event('input', { bubbles: true })); }); await dock(p, '^Score my'); await sleep(150);
    check(await p.evaluate(() => { const l = [...document.querySelectorAll('#round .d2-ba > div')]; return l.length === 2 && l[1].textContent.includes('lists what is missing') && !l[0].textContent.includes('lists what is missing') && !!document.querySelector('#oneThing .rs-done'); }), 'scored, it shows the first words beside the new ones, only where they changed');
  }),
  // The count-up with motion on: the card waits for the verdict, then comes in.
  with_('count-up', { width: 1366, height: 768 }, async p => {
    await p.evaluate(() => window.__round.setSetting('fast', false)); await scored(p);
    await p.waitForFunction(() => { const o = document.querySelector('#oneThing'); return o && !o.classList.contains('wait') && document.querySelector('#vd').style.visibility === 'visible'; }, { timeout: 8000 });
    check(true, 'with motion on, the one thing comes in with the verdict');
  }),
  // Close at once, come back to it, add a takeaway: one line in the history all the way.
  with_('close early', { width: 1280, height: 720 }, async p => {
    await scored(p); const res = await p.evaluate(() => window.__round.R.res);
    await tap(p, '#leaveBtn').catch(() => p.evaluate(() => window.__round.leaveAsk())); await p.waitForSelector('#round #lvSave', { timeout: 3000 });
    check(await p.evaluate(() => !document.querySelector('#round #lvDrop') && !!document.querySelector('#round #lvClose')), 'stepping out of a scored round offers to close it, never to drop it'); await p.evaluate(() => window.__round.closeOverlay());
    await early(p); const c = await card(p), s1 = await saved(p);
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/closing-card.png` });
    check(s1.hist.length === 1 && s1.hist[0].verdict === res.verdict && s1.hist[0].avg === res.avg && !s1.round && s1.kept === 1, 'closed at the verdict: the result is in the record at once and nothing is left open');
    check(c.v === res.verdict && c.more && c.gold === 1 && c.seen && c.focus && c.go.length >= 1, `the closing card leads on, in sight at 1280x720 (${JSON.stringify(c.go)})`);
    await tap(p, '.ec [data-more]'); await p.waitForFunction(() => window.__round.R?.scr === 'debrief' && window.__round.R.shut, { timeout: 8000 }); await sleep(200);
    await forward(p, 5); await p.evaluate(() => { const t = document.querySelector('#round #tk'); t.value = 'Ask who signs before I draw anything.'; t.dispatchEvent(new Event('input', { bubbles: true })); });
    await dock(p, '^Save and close'); await sleep(200); const s2 = await saved(p);
    check(s2.hist.length === 1 && s2.hist[0].take === 'Ask who signs before I draw anything.' && s2.hist[0].avg === res.avg && s2.hist[0].at === s1.hist[0].at && s2.tier === s1.tier && s2.hist[0].dbf.ship !== null && !s2.round, 'read on later: the takeaway and the ship answer join the same line, and the score and tier stay');
    // After a reload, from the history, with another company's round in hand.
    await p.reload({ waitUntil: 'load' }); await ready(p); await sleep(300);
    await p.evaluate(() => window.__round.startRound('hc-refill-01', true)); await p.waitForFunction(() => window.__round.R?.scr === 'brief', { timeout: 10000 }); await p.evaluate(() => { window.__round.R.draft = 'half a question'; window.__round.save(true); });
    await p.evaluate(() => { window.__round.histSel = 0; window.__round.career('history'); }); await p.waitForSelector('#round [data-reopen]', { timeout: 4000 }); await tap(p, '[data-reopen]');
    await p.waitForFunction(() => window.__round.R?.sid === 'fs-onboard-01' && window.__round.R.shut, { timeout: 8000 }); await sleep(300);
    check(await p.evaluate(() => document.querySelector('#round #tk')?.value === 'Ask who signs before I draw anything.' && document.querySelectorAll('#round .sec').length >= 5), 'after a reload the whole debrief opens from the history, takeaway and all');
    await dock(p, '^Save and close'); await sleep(200); const s3 = await saved(p);
    check(s3.hist.length === 1 && s3.round?.sid === 'hc-refill-01' && s3.round.draft === 'half a question', 'and the round in hand at another company is as it was');
  }),
  // Every other place to stop.
  ...[[1, 2], [3, 4], [5]].map(revs => with_('stop at ' + revs, { width: 1366, height: 768 }, async p => {
    let n = 0; for (const rev of revs) {
      await scored(p, rev % 2 ? SID : 'hc-refill-01'); await forward(p, rev); await early(p); n++; const c = await card(p), s = await saved(p);
      check(s.hist.length === n && !s.round && s.kept === n && c.more, `closed after ${rev} of 5: recorded once, the rest kept`);
      await p.keyboard.press('Escape'); await sleep(150);
    }
  })),
  // On to the next thing from the card: a company, and a drill.
  with_('on to the next', { width: 1366, height: 768 }, async p => {
    await scored(p); await early(p); let c = await card(p); const co = c.go.find(g => g[0].startsWith('company:')), dr = c.go.find(g => g[0].startsWith('drill:'));
    check(!!dr, `a drill is on the card (${JSON.stringify(c.go)})`);
    if (co) { await tap(p, `.ec [data-go="${co[0]}"]`); await p.waitForFunction(id => window.__round.R?.sid === id, { timeout: 12000 }, co[0].slice(8)); check(true, `"${co[1]}" walks you in`); await p.evaluate(() => { window.__round.dropSaved(); window.__round.R = null; window.__round.exitOffice(); }); await sleep(300); }
    await scored(p, 'hc-refill-01'); await early(p); c = await card(p); const d2 = c.go.find(g => g[0].startsWith('drill:'));
    if (d2) { await tap(p, `.ec [data-go="${d2[0]}"]`); await sleep(400); check(await p.evaluate(() => !!window.__round.drill && !!document.querySelector('#round .rd-sheet')), `"${d2[1]}" opens the drill`); }
  }),
]);
await SITE.close(); console.log(bad ? `results-ui: ${bad} failed` : 'results-ui: ok'); process.exit(bad ? 1 : 0);
