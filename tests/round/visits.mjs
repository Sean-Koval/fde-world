// Leaving and coming back in the real page: from every step, with another company visited in between, through a reload,
// a second tab, a damaged save, a full house and a copy loaded on another device.
//   node tests/round/visits.mjs   (needs game/dist)
import puppeteer from 'puppeteer';
import { serveFile } from '../serve.mjs';
let failed = 0; const check = (ok, m) => { console.log((ok ? 'ok   ' : 'FAIL ') + m); if (!ok) failed++; };
const sleep = ms => new Promise(r => setTimeout(r, ms)), site = await serveFile(process.argv[2] || 'game/dist/index.html'), browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] }), errors = [];
const openPage = async (ctx = browser, boot = null) => {
  const page = await ctx.newPage(); await page.setViewport({ width: 1100, height: 720 }); await page.setRequestInterception(true);
  page.on('request', q => site.allows(q.url()) || /^(data|blob):/.test(q.url()) ? q.continue() : q.respond({ status: 200, body: '' })); page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  await page.evaluateOnNewDocument(b => { if (!localStorage.getItem('fdeg2.settings')) { localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', practiceAll: true, fast: true })); localStorage.setItem('fdeg2.learn', JSON.stringify({ guide: 'done', read: {}, check: {} })); for (const k in b || {}) localStorage.setItem('fdeg2.' + k, b[k]); } }, boot);
  await page.goto(site.url); await page.waitForFunction(() => window.__round && window.__world?.city?.player, { timeout: 30000 }); return page;
};
const page = await openPage(), ev = (f, ...a) => page.evaluate(f, ...a), until = (f, ...a) => page.waitForFunction(f, { timeout: 12000 }, ...a).then(() => true, () => false);
const inside = id => until(i => window.__world.mode === 'office' && window.__world.office?.sys.isActive() && window.__round.sc?.id === i && !window.__world.hud.irisClosed, id), outside = () => until(() => window.__world.mode === 'city' && !window.__world.hud.irisClosed && !window.__round.R);
const enter = async id => { await ev(i => window.__round.enter(i), id); return inside(id); }, out = async () => { await ev(() => { const b = document.querySelector('#tOut'); if (b) b.click(); else window.__round.leaveAsk(); }); await sleep(80); await ev(() => document.querySelector('#lvSave')?.click()); return outside(); };
const list = () => ev(() => window.__round.engagements().map(x => x.sid + ':' + x.scr)), A = 'fs-onboard-01', B = 'fs-dispute-01';

// the middle of discovery, another company, and back
check(await enter(A), 'in at the first company'); await ev(() => { const C = window.__round; C.go('discovery'); C.pickPerson('renee'); }); await until(() => document.querySelector('#q')); await page.type('#q', 'Where do the applications get stuck?'); await page.keyboard.press('Enter'); await until(() => window.__round.R.log.some(l => l.a) && !window.__round.busy); await ev(() => { const q = document.querySelector('#q'); q.value = 'And who'; q.dispatchEvent(new Event('input', { bubbles: true })); });
const st = () => ev(() => { const R = window.__round.R; return { scr: R.scr, budget: R.budget, log: R.log.length, found: R.found.length, draft: R.draft, act: Math.round(R.act / 1000) }; }), was = await st();
check(await out(), 'out in the middle of a question'); check(await enter(B), 'straight into another company'); check((await list()).join() === `${B}:brief,${A}:discovery`, `both are open (${await list()})`); check(await until(() => /on hold/.test(document.querySelector('#round .rd-toast')?.textContent || '')), 'and it says the first is on hold');
await ev(() => window.__round.go('discovery')); await sleep(1200); check(await out(), 'out again'); check(await enter(A), 'back to the first'); const now = await st(), lag = now.act - was.act; now.act = was.act; check(JSON.stringify(now) === JSON.stringify(was) && lag < 4, `as it was, and the clock stood still (${lag} s): ${JSON.stringify(now)}` + (JSON.stringify(now) === JSON.stringify(was) ? '' : ` not ${JSON.stringify(was)}`));

// from every step: put something down, leave, visit the other one, come back
const steps = await ev(() => window.__round && ['framing', 'plan', 'design', 'evals', 'review', 'exec', 'selfgrade']);
for (const scr of steps) {
  await ev(s => window.__round.go(s), scr); await sleep(180); if (scr === 'review') { await out(); await enter(A); await until(() => window.__round.R.probes.length && !window.__round.samBusy); } const typed = await ev(s => { const t = [...document.querySelectorAll('#round .rd-main textarea, #round .rd-main input[type=text]')].find(e => e.offsetParent && !e.disabled && !e.readOnly); if (t) { t.focus(); t.value = 'Half of ' + s; t.dispatchEvent(new Event('input', { bubbles: true })); } return !!t; }, scr);
  const snap = () => ev(() => { const { savedAt, saveSeq, act, at, locks, ...r } = window.__round.R; return JSON.stringify(r); }), a = await snap(), o1 = await out(), b1 = await enter(B), o2 = await out(), b2 = await enter(A), b = await snap(), ui = await ev(s => { const m = document.querySelector('#round .rd-main'); return !!m && m.textContent.trim().length > 20 && (!s || [...m.querySelectorAll('textarea, input')].some(e => e.value === s)); }, typed ? 'Half of ' + scr : ''); 
  const same = a === b; check(o1 && b1 && o2 && b2 && same && ui, `${scr}: left and came back with it${typed ? ', half a sentence too' : ''}${same ? '' : ' (round differs: ' + (() => { const x = JSON.parse(a), y = JSON.parse(b); return Object.keys({ ...x, ...y }).filter(k => JSON.stringify(x[k]) !== JSON.stringify(y[k])).join() })() + ')'}${ui ? '' : ' (not on screen)'}`);
}
// close the page and open it again
await page.reload(); await page.waitForFunction(() => window.__round && window.__world?.city?.player); check((await list()).length === 2, `after a reload both are there (${await list()})`); check(await until(() => document.querySelectorAll('#round .rd-pill [data-id]').length === 2), 'and the offer names both'); await ev(() => document.querySelectorAll('#round .rd-pill [data-id]')[1].click()); check(await inside(B), 'picking the second opens it'); await out();

// finishing one leaves the other in its place
await enter(A); await ev(() => { window.__round.dropSaved(); window.__round.R = null; window.__round.exitOffice(); }); await outside(); check((await list()).join().startsWith(B) && (await list()).length === 1, `one over, the other still open (${await list()})`); check(await ev(() => JSON.parse(localStorage.getItem('fdeg2.round')).sid) === B, 'and next in hand');

// two tabs, two companies
const tab = await openPage(); await tab.evaluate(i => window.__round.enter(i), A); await tab.waitForFunction(() => window.__round.R); await enter(B); await ev(() => window.__round.save(true)); await sleep(400); await tab.evaluate(() => { window.__round.go('discovery'); return window.__round.save(true); }); await sleep(400); const err = [await ev(() => window.__round.saveError), await tab.evaluate(() => window.__round.saveError)]; check(!err[0] && !err[1] && (await list()).length === 2, `two tabs in two companies don't fight (${await list()})`); await tab.close(); await out();

// a full house
await ev(() => { const ids = ['hc-refill-01', 'legal-nda-01', 'en-outage-01', 'rt-returns-01']; for (const id of ids) { window.__round.enter(id); window.__round.exitOffice(); } }); await outside(); check((await list()).length === 6, `six at once (${(await list()).length})`);
await ev(() => window.__round.enter('tc-billing-01')); await until(() => document.querySelectorAll('#round .open-row').length === 6); check(await ev(() => !window.__round.R && document.querySelectorAll('#round .open-row').length === 6), 'a seventh asks you to finish one or let one go'); await ev(() => { const b = document.querySelector('#round [data-drop]'); b.click(); }); check((await list()).length === 6, 'one tap drops nothing'); await ev(() => document.querySelector('#round [data-drop]').click()); check(await until(() => window.__round.R?.sid === 'tc-billing-01') && (await list()).length === 6, 'the second tap makes room and starts it'); await out();

// a copy, loaded in a fresh browser
const file = await ev(async () => { const C = window.__round; C.career('save'); await new Promise(r => setTimeout(r, 200)); const t = document.querySelector('#svOut').value; C.closeSheet(); return t; }); const ctx = await browser.createBrowserContext(), other = await openPage(ctx);
await other.evaluate(async t => { const C = window.__round; C.career('save'); await new Promise(r => setTimeout(r, 200)); const i = document.querySelector('#svIn'); i.value = t; i.dispatchEvent(new Event('input')); }, file); check(/Open rounds: /.test(await other.evaluate(() => document.querySelector('#svMsg').textContent)), 'the file names its open rounds'); await other.evaluate(() => { document.querySelector('#svLoad').click(); document.querySelector('#svLoad').click(); }); check((await other.evaluate(() => window.__round.engagements().length)) === 6, 'another device has all six'); const first = await other.evaluate(() => window.__round.engagements()[0]); await other.evaluate(id => window.__round.pickUp(id), first.id); check(await other.waitForFunction(() => window.__round.R && window.__world.office?.sys.isActive(), { timeout: 12000 }).then(() => true, () => false), `and can carry on at ${first.company}`); await ctx.close();

// damage
const ctx2 = await browser.createBrowserContext(), good = JSON.parse(file).open[0], hurt = await openPage(ctx2, { round: JSON.stringify({ ...good, plan: { parts: 7 }, problem: null, log: [null], scr: 'framing' }), pro: '{"tier":3,', 'copy.pro': JSON.stringify({ tier: 3, hist: [], up: [], down: 0, seen: true }) });
check(await hurt.waitForFunction(() => /last good copy/.test(document.querySelector('.rd-toast')?.textContent || ''), { timeout: 6000 }).then(() => true, () => false), 'a damaged career is repaired and says so'); await hurt.evaluate(() => window.__round.resume()); await sleep(700); const after = await hurt.evaluate(() => ({ R: !!window.__round.R, dlg: document.querySelector('#round [role=dialog]')?.getAttribute('aria-label') || '', n: window.__round.engagements().length })); check(after.R || (/can't be opened/.test(after.dlg) && after.n === 0), `a badly damaged round opens with what could be saved, or is set aside: never a blank page (${JSON.stringify(after)})`); await ctx2.close();

check(!errors.length, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 4).join(' | ') : '')); await browser.close(); await site.close(); process.exit(failed ? 1 : 0);
