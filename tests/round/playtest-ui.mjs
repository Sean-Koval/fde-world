// What the Dec 22 playtest found in the engagement steps, played the way it was found (KAN-761's tickets).
// node tests/round/playtest-ui.mjs [--no-build] [--only=774,781]
import puppeteer from 'puppeteer';
import { sizes, PHONES } from '../sizes.mjs';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';
import { serveFile } from '../serve.mjs';
import { press, put } from './steps-ui.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), DIST = process.argv.includes('--no-build') ? path.join(ROOT, 'game/dist') : path.join(os.tmpdir(), 'fde-round-dist');
if (!process.argv.includes('--no-build')) execSync(`npx vite build game --outDir ${JSON.stringify(DIST)} --emptyOutDir --logLevel warn`, { cwd: ROOT, stdio: 'inherit' });
const only = ((process.argv.find(a => a.startsWith('--only=')) || '').split('=')[1] || '').split(',').filter(Boolean);
const site = await serveFile(path.join(DIST, 'index.html')), browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const DESK = { width: 1280, height: 800 }, PHONE = { width: 390, height: 844, deviceScaleFactor: 1, isMobile: true, hasTouch: true };
let fails = 0; const errors = []; const ok = (c, t) => { if (!c) fails++; console.log((c ? 'ok   ' : 'FAIL ') + t); };

// Wait until a piece has stopped moving (the page glides to it).
const still = async (p, sel) => { let last = '', same = 0; for (let i = 0; i < 40 && same < 3; i++) { await sleep(60); const now = await p.evaluate(s => { const x = document.querySelector('#round ' + s); return x ? String(Math.round(x.getBoundingClientRect().top)) : 'none'; }, sel); same = now === last ? same + 1 : 0; last = now; } };
const ctxs = [];
async function open(viewport = DESK) {
  for (const c of ctxs.splice(0)) await c.close(); const ctx = await browser.createBrowserContext(); ctxs.push(ctx); const p = await ctx.newPage(); await p.setViewport(viewport); p.on('pageerror', e => errors.push(e.message));
  await p.setRequestInterception(true); p.on('request', q => { const u = q.url(); if (site.allows(u) || /^(data|blob):/.test(u)) q.continue(); else q.respond({ status: 200, contentType: 'text/css', body: '' }); });
  await p.evaluateOnNewDocument(() => { if (sessionStorage.getItem('x')) return; sessionStorage.setItem('x', '1'); localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', testing: true })); localStorage.setItem('fdeg2.guide', JSON.stringify('skipped')); });
  await load(p); return p;
}
async function load(p) { await p.goto(site.url, { waitUntil: 'load' }); await p.waitForFunction(() => window.__round && window.__bus, { timeout: 30000 }); await sleep(300); }
// Go to a step of a company with the cards before it filled in.
async function at(p, sid, scr) {
  await p.evaluate(sid => window.__round.startRound(sid, true), sid); await sleep(300); await p.evaluate(() => window.__round.go('discovery')); await sleep(80); if (scr === 'discovery') return;
  await p.evaluate(() => { const C = window.__round; C.R.found = C.sc.facts.map(f => f.id); });
  for (const s of ['framing', 'plan', 'design', 'evals', 'review', 'exec', 'judging']) {
    await p.evaluate((s, last) => { const C = window.__round; C.R.curve = last ? (s === 'plan' ? 0 : 2) : 2; C.R.curve2 = 2; if (s === 'review') { C.R.probes = ['Where does a person stay in the loop?', 'What stops a wrong answer?']; C.R.probeAns = ['', '']; } C.go(s); }, s, s === scr); await sleep(120); if (s === scr) return;
    await p.evaluate(() => { const b = document.querySelector('#round [data-fill="strong"]'); if (b) b.click(); }); await sleep(40);
  }
}
// Reload the page and carry on with the saved round.
async function again(p) {
  await p.evaluate(() => window.__round.save(true)); await sleep(60); await load(p);
  for (let i = 0; i < 100 && !(await p.evaluate(() => { if (window.__round.R) return true; const b = [...document.querySelectorAll('.rd-pill button, button.rd-pill')].find(x => /resume|back|carry|continue/i.test(x.textContent)); if (b) b.click(); return false; })); i++) await sleep(150);
  await p.waitForFunction(() => window.__round.R, { timeout: 15000 }); await sleep(500);
}
const val = (p, s) => p.evaluate(s => { const e = document.querySelector('#round ' + s); return e ? e.value : null; }, s);
const txt = (p, s) => p.evaluate(s => { const e = document.querySelector('#round ' + s); return e ? e.textContent : null; }, s);
const seen = (p, s) => p.evaluate(s => { const e = document.querySelector('#round ' + s); if (!e) return null; const r = e.getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), inside: r.height > 0 && r.top >= 0 && r.bottom <= innerHeight }; }, s);

const T = {
  async 774() {
    const p = await open(); await at(p, 'hc-refill-01', 'exec'); await p.waitForSelector('#round #badAns');
    await put(p, '#badAns', 'We need three more weeks for the'); await again(p); await p.waitForSelector('#round #badAns', { timeout: 8000 });
    ok(await val(p, '#badAns') === 'We need three more weeks for the', '774 a note you were still writing is there after a reload');
    await put(p, '#badAns', 'We need three more weeks.'); await press(p, '#badSend'); await p.waitForFunction(() => /answer/i.test((document.querySelector('#round #badSend') || {}).textContent || ''), { timeout: 15000 });
    const asked = await txt(p, '#badLog .them'); await put(p, '#badAns', 'It moves to the ninth because'); await again(p);
    await p.waitForSelector('#round #badAns', { timeout: 8000 }).catch(() => {});
    ok(/answer/i.test(await txt(p, '#badSend') || ''), '774 the question you had not answered is still waiting');
    ok(!!asked && await txt(p, '#badLog .them') === asked, '774 ...and it is the same question'); ok(await val(p, '#badAns') === 'It moves to the ninth because', '774 ...with the answer you had started');
    if (await val(p, '#badAns') !== null) { await put(p, '#badAns', 'It moves to the ninth because the vendor is late. I need your yes by Friday.'); await press(p, '#badSend'); await sleep(200); }
    const b = await p.evaluate(() => { const R = window.__round.R; return { ans: R.bad && R.bad.ans, first: R.bad && R.bad.first, open: !!document.querySelector('#round #badAns') }; });
    ok(!b.open && /three more weeks\. It moves/.test(b.ans || '') && b.first === 'We need three more weeks.', '774 both halves of the exchange are kept'); await again(p); ok(await val(p, '#badAns') === null, '774 an exchange that is over stays over');
  },
  async '774b'() { // the meeting itself: an answer to an interruption, half written
    const p = await open(); await at(p, 'fs-onboard-01', 'exec'); await p.waitForSelector('#round #xa');
    await put(p, '#xa', 'We are trying it at two clinics first.'); await p.evaluate(() => document.querySelector('#round .rd-dock .btn').click()); await p.waitForFunction(() => window.__round.R.work.exec.turns.length === 1 && (window.__round.R.work.exec.ask || window.__round.R.work.exec.over), { timeout: 15000 }); await sleep(100);
    const q = await p.evaluate(() => (window.__round.R.work.exec.ask || {}).t); if (q) { await put(p, '#xa', 'Your nurses still'); await again(p); ok(await val(p, '#xa') === 'Your nurses still' && await p.evaluate(() => (window.__round.R.work.exec.ask || {}).t) === q, '774 an answer you were writing in the meeting is kept, with its question'); }
  },
  async 766() {
    const p = await open(); await at(p, 'fs-onboard-01', 'discovery');
    const mine = 'How many applications stop at the upload page each week?';
    await lookAt(p); await p.evaluate(() => { const C = window.__round; C.R.with = C.sc.cast[0].id; C.R.greeted.push(C.R.with); C.render(); }); await p.waitForSelector('#round [data-raise]', { timeout: 5000 });
    await put(p, '#q', mine); const opener = await p.evaluate(() => document.querySelector('#round [data-raise]').dataset.raise); await press(p, '[data-raise]');
    const v = await val(p, '#q'); ok(v.includes(mine), '766 Bring up keeps the question you had written'); ok(v.includes(opener), '766 ...and adds what you looked at'); ok(await p.evaluate(m => window.__round.R.draft.includes(m), mine), '766 ...and saves both');
    await press(p, '[data-raise]'); ok((await val(p, '#q')).split(opener).length === 2, '766 pressing it twice adds it once'); await put(p, '#q', ''); await press(p, '[data-raise]'); ok((await val(p, '#q')).startsWith(opener), '766 with an empty box it starts the question');
  },
  async 765() {
    const p = await open(); await at(p, 'fs-onboard-01', 'discovery'); await p.evaluate(() => { const C = window.__round, id = C.sc.cast[0].id; C.R.with = id; C.R.greeted.push(id); C.R.log.push({ i: 0, to: id, q: 'Where do people stop?', a: 'At the upload.', hits: [], kind: 'fact', free: true }); C.render(); });
    const t = await txt(p, '.budget'); ok(/1 asked/.test(t) && /15 left/.test(t), `765 a free question counts as asked and costs nothing (${t})`);
  },
  async 762() {
    for (const v of sizes([DESK, PHONE])) { const n = v === PHONE ? 'phone' : 'desktop', p = await open(v); await at(p, 'fs-onboard-01', 'evals');
      await press(p, '[data-g="model"]'); await put(p, '#ev_n', '200'); await press(p, '[data-g="people"]'); await put(p, '#es0', 'Clear photos'); await put(p, '#es1', 'Dark photos'); await put(p, '[data-en="0"]', '300'); await put(p, '[data-en="1"]', '100'); await press(p, '[data-g="model"]'); await put(p, '#ev_pct', '90'); await sleep(60);
      const s = await p.evaluate(() => ({ time: document.querySelector('#round #evTime').textContent, off: document.querySelector('#round #evGo').disabled, say: document.querySelector('#round #evGo').nextElementSibling.textContent }));
      ok(s.off && /over|too many|hours/i.test(s.say), `762 ${n}: over 20 hours it can't run, and says why (${s.say})`); ok(!/-|−/.test(s.time) && /over/i.test(s.time), `762 ${n}: the clock says how far over (${s.time})`);
      await put(p, '#ev_n', '0'); await sleep(40); ok(!(await p.evaluate(() => document.querySelector('#round #evGo').disabled)), `762 ${n}: taking the checks back lets it run`); }
  },
  async 763() {
    const p = await open(); await at(p, 'fs-dispute-01', 'evals'); await put(p, '#es0', 'Recent disputes'); await put(p, '[data-en="0"]', '5'); await put(p, '[data-en="1"]', '300'); await press(p, '[data-g="people"]'); await put(p, '#ev_pct', '90'); await sleep(60);
    const s = await p.evaluate(() => ({ time: document.querySelector('#round #evTime').textContent, range: document.querySelector('#round #evRange').textContent, off: document.querySelector('#round #evGo').disabled, say: document.querySelector('#round #evGo').nextElementSibling.textContent }));
    ok(/of your 5 /.test(s.range) && /19\.8/.test(s.time), `763 cases with no name don't count (${s.time}; ${s.range.slice(0, 50)})`); ok(s.off && /name/i.test(s.say), `763 ...and it asks for the name before it runs (${s.say})`);
  },
  async 779() {
    const p = await open(); await at(p, 'hc-refill-01', 'framing'); const note = () => txt(p, '#numNote');
    for (const [a, b, bad] of [['10 minutes', '5 minutes by week 4', 0], ['10 min', '5 min in 4 weeks', 0], ['6 days', '2 days within 3 months', 0], ['40%', '20% by week 6', 0], ['10 minutes', '2 hours', 1], ['3 days', 'under 4 hours by week 6', 1], ['week 1: 10 minutes', '5 minutes', 0]]) {
      await put(p, '#f_base', a); await put(p, '#f_target', b); await sleep(30); const t = await note(); ok(/Today is in/.test(t) === !!bad, `779 "${a}" to "${b}" ${bad ? 'is' : 'is not'} a mismatch`); }
  },
  async 780() {
    for (const [v, n] of sizes([[DESK, 'desktop'], [PHONE, 'phone']])) { const p = await open(v); await at(p, 'hc-refill-01', 'plan'); await put(p, '#pp0', 'Sort the inbox'); await put(p, '#f_slice', 'Two clinics see refills sorted.'); await put(p, '#f_exit', 'Half as many wait a day.'); await p.focus('#round #pp1'); await p.keyboard.type('Launch it to two clinics', { delay: 15 });
      ok(await val(p, '#pp1') === 'Launch it to two clinics', `780 ${n}: the letter doesn't cut you off mid-word`);
      await p.evaluate(() => document.activeElement.blur()); await p.waitForSelector('#round #gotit', { timeout: 15000 }); await p.waitForFunction(() => { const b = document.querySelector('#round #gotit'); return b && !b.disabled; }, { timeout: 15000 }); await sleep(100); await press(p, '#gotit'); await p.waitForSelector('#round [data-hit]', { timeout: 8000 });
      const l = await p.evaluate(() => [...document.querySelectorAll('#round [data-hit]')].map(x => x.textContent)); ok(l.some(x => x.includes('Launch it to two clinics')), `780 ${n}: the list to stamp shows the whole card (${l.join(' | ')})`); }
  },
  async 781() {
    if (!PHONES) return;
    const p = await open(PHONE); await at(p, 'hc-refill-01', 'design'); await p.evaluate(() => scrollTo(0, 0));
    for (const k of ['in', 'model', 'out']) { await p.evaluate(k => document.querySelector(`#round .bd-add.k-${k}`).click(), k); await still(p, '.bd-n.sel');
      const f = await seen(p, '.bd-insp [data-f="t"]'), j = await seen(p, '.bd-insp [data-a="join"]'), n = await seen(p, '.bd-n.sel'), top = (await seen(p, '.bd-insp')).top;
      ok(f.inside && j.inside, `781 adding "${k}" puts its text box and buttons on the screen (${f.top}, ${j.top})`); ok(n.inside && n.bottom <= top + 2, `781 ...and the piece itself stays in view above them (${n.top} to ${n.bottom}, editor at ${top})`);
      await put(p, '.bd-insp [data-f="t"]', `A piece for ${k}`); await press(p, '.bd-insp [data-a="close"]'); await sleep(60); }
    const pal = await seen(p, '.bd-pal'); ok(pal.inside, '781 after closing, the pieces to add are still in reach');
  },
  async 777() {
    if (!PHONES) return;
    const p = await open(PHONE); await at(p, 'hc-revcycle-01', 'design');
    for (const k of ['in', 'rules', 'model', 'rules', 'person', 'rules', 'out']) { await p.evaluate(k => document.querySelector(`#round .bd-add.k-${k}`).click(), k); await sleep(60); await put(p, '.bd-insp [data-f="t"]', k === 'rules' ? 'Check the claim against the payer rules, the dates of service, the codes on the chart and the letter that came back, then put the odd ones on a list for the desk' : 'Short'); await press(p, '.bd-insp [data-a="close"]'); }
    for (let i = 0; i < 20 && !(await p.$('#round .rd-env')); i++) await sleep(150); for (let i = 0; i < 20 && await p.$('#round .rd-env'); i++) { await p.evaluate(() => { const b = document.querySelector('#round .rd-env .btn'); if (b) b.click(); }); await sleep(200); } // the customer's letter comes first
    const ids = await p.evaluate(() => window.__round.R.work.board.nodes.map(n => n.id)), edges = () => p.evaluate(() => window.__round.R.work.board.edges.length); let e = await edges();
    for (let i = 0; i + 1 < ids.length; i++) {
      const tap = async id => { const q = `.bd-n[data-id="${id}"]`; await still(p, q); await p.evaluate(q => document.querySelector('#round ' + q).scrollIntoView({ block: 'center' }), q); await still(p, q); const c = await p.evaluate(q => { const r = document.querySelector('#round ' + q).getBoundingClientRect(); return [r.left + r.width / 2, r.top + 33]; }, q); await p.touchscreen.tap(...c); await still(p, q); };
      if (await p.evaluate((a, b) => window.__round.R.work.board.edges.some(q => q.a === a && q.b === b), ids[i], ids[i + 1])) continue;
      await tap(ids[i]); await press(p, '.bd-insp [data-a="join"]'); await sleep(100); await tap(ids[i + 1]); const now = await edges(); ok(now === e + 1, `777 piece ${i + 1} to ${i + 2}: the tap lands on the next piece`); e = now; await p.evaluate(() => { const x = document.querySelector('#round .bd-insp [data-a="close"]'); if (x) x.click(); const s = document.querySelector('#round [data-a="stop"]'); if (s) s.click(); });
    }
  },
  async 773() {
    const p = await open(); await at(p, 'ed-advising-01', 'judging');
    for (let i = 0; i < 60 && await p.evaluate(() => window.__round.R.scr !== 'debrief'); i++) { await p.evaluate(() => { const l = [...document.querySelectorAll('#round .rd-dock .btn')], b = l.find(x => /Skip/.test(x.textContent)) || (window.__round.R.scr === 'golive' ? l[0] : null); if (b) b.click(); }); await sleep(200); }
    for (let i = 0; i < 8 && !(await p.$('#round [data-bt="four"]')); i++) { await p.evaluate(() => { const b = document.querySelector('#round .rd-dock .btn'); if (b && !b.disabled) b.click(); }); await sleep(500); } await p.waitForSelector('#round [data-bt="four"]', { timeout: 10000 });
    const which = () => p.evaluate(() => document.querySelector('#round [data-bt].on').dataset.bt), lit = () => p.evaluate(() => document.querySelectorAll('#round #dbB .passed, #round #dbB .lit, #round #dbB .cracked').length);
    await press(p, '[data-bt="four"]'); await press(p, '[data-lw]'); await sleep(200); ok(await which() === 'four', "773 a case walks the board you're looking at"); await p.waitForFunction(() => document.querySelectorAll('#round #dbB .passed, #round #dbB .lit, #round #dbB .cracked').length > 0, { timeout: 5000 }).catch(() => {}); ok(await lit() > 0, "773 ...and it really walks over the 4's board");
    const four = await txt(p, '#lwSay'); await press(p, '[data-bt="you"]'); await sleep(200); ok(await which() === 'you' && (await txt(p, '#lwSay')).length > 20, '773 switching boards keeps the case'); ok(/4's board/.test(four), "773 it says whose board the result is for");
  },
};
// Look at something in the room that this company's floor holds, the way the floor screen records it.
async function lookAt(p) { await p.evaluate(() => { const C = window.__round, l = C.sc.floor.looks[0]; C.R.seen = [{ id: l.id }]; }); }
for (const [k, f] of Object.entries(T)) { if (only.length && !only.includes(k)) continue; try { await f(); } catch (e) { ok(false, `${k} stopped: ${e.message.split('\n')[0]}`); } }
ok(!errors.length, 'no page errors ' + errors.slice(0, 3).join(' | '));
await browser.close(); if (site.close) site.close(); console.log(fails ? `FAIL playtest: ${fails}` : 'ok   playtest'); process.exit(fails ? 1 : 0);
