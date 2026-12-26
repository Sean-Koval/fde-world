// Plays the hands-on steps by hand, no testing buttons: sorts evidence, draws a board with taps and with the keyboard,
// reloads half-way, runs the cases, and goes all the way to the debrief. Needs a build (npm run build).
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';
import { PHONES } from '../sizes.mjs';
import { mkdirSync } from 'node:fs';
import { serveFile } from '../serve.mjs';
import { seedFirstLoad } from '../seed.mjs';
import { lockProblem, lockStep, stampCards, sendNote, meet, press, put, dockOn, until } from './steps-ui.mjs';

mkdirSync('tests/out', { recursive: true });
const site = await serveFile('game/dist/index.html');
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
const errors = [], sleep = ms => new Promise(r => setTimeout(r, ms));
const state = p => p.evaluate(() => window.__round.R);
async function open(sid, phone) {
  const page = await (await browser.createBrowserContext()).newPage(); page.on('pageerror', e => errors.push(`${sid}: ${e.message}`));
  await page.setViewport(phone ? { width: 390, height: 844, isMobile: true, hasTouch: true } : { width: 1280, height: 800 });
  await page.setRequestInterception(true); page.on('request', r => (site.allows(r.url()) || /^(blob|data):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' })));
  const done = await seedFirstLoad(page, () => { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', curveT2: false, fast: true, practiceAll: true })); });
  await page.goto(site.url); await done(); await page.waitForFunction(() => window.__round && window.__bus);
  await page.evaluate(id => window.__bus.emit('world:enter', { scenarioId: id }), sid); await until(page, 'brief'); return page;
}
const say = (p, t) => p.evaluate(t => { const f = document.querySelector('#round #bdT'); f.value = t; f.dispatchEvent(new Event('input', { bubbles: true })); }, t);
const nodes = async p => (await state(p)).work.board.nodes;
const fits = p => p.$eval('#round', e => e.scrollWidth <= e.clientWidth + 1);

async function desk() {
  const p = await open('fs-onboard-01');
  // A flag on the brief and a first guess are kept.
  await press(p, '[data-fl="s0"]'); await put(p, '#hunch', 'People give up while they wait.');
  await dockOn(p); await until(p, 'discovery'); await press(p, '[data-id="renee"]'); await press(p, '[data-lead="process"]');
  assert.equal((await state(p)).budget, 15, 'a starter costs nothing until it is asked');
  // Renee's own account of an ordinary case is free; a question that turns up a finding costs one.
  await press(p, '#ask'); await p.waitForFunction(() => window.__round.R.log.length && !window.__round.busy);
  { const s = await state(p); assert.equal(s.budget, s.log[0].hits.length ? 14 : 15); }
  await put(p, '#q', await p.evaluate(() => window.__round.sc.facts.find(f => f.holder === 'renee').sample_questions[0])); await press(p, '#ask');
  await p.waitForFunction(() => window.__round.R.log.length > 1 && !window.__round.busy); assert.equal((await state(p)).budget, 14, 'a finding costs a question');
  await dockOn(p); await dockOn(p); await until(p, 'framing');
  // Every card is sorted from the keyboard, with nothing focused yet, and one is pinned.
  await p.waitForSelector('#round #deckTop'); for (let i = 0; i < 40 && await p.$('#round #deckTop'); i++) { await p.keyboard.press('123'[i % 3]); await sleep(15); }
  const e = (await state(p)).work.evidence; assert.ok(Object.keys(e.bins).length >= 3 && new Set(Object.values(e.bins)).size === 3, 'cards went to all three piles');
  await press(p, '[data-pin]'); assert.equal((await state(p)).work.evidence.pins.length, 1);
  assert.equal(await p.evaluate(() => document.querySelectorAll('#round .fr-part.shut').length), 3, 'the problem card starts with only the statement open');
  await put(p, '#f_problem', 'Members give up before they finish opening an account.'); assert.ok(await p.evaluate(() => !document.querySelector('#round [data-part="num"]').classList.contains('shut')), 'a statement opens the number'); await put(p, '#f_metric', 'Share of applications completed');
  await put(p, '#f_base', '50%'); await put(p, '#f_target', '3 days'); assert.match(await p.$eval('#numNote', x => x.textContent), /target is in days/); await put(p, '#f_target', '60%');
  await lockProblem(p);
  await press(p, '[data-t]'); await put(p, '#pp0', 'Check the uploaded documents'); await put(p, '#pp1', 'Ask the member for missing items'); await put(p, '#f_slice', 'Show members which uploads are missing.');
  await lockStep(p); await sleep(60); if (await p.$('#pushAns')) { await put(p, '#pushAns', 'Not in this one. We look at it after the pilot, once we have a month of numbers.'); await press(p, '.stp-seg [data-v="later"]'); await press(p, '#pushSend'); }
  await until(p, 'design');
  // The board, from the keyboard only: add, name, join, undo.
  for (const [k, t] of [['in', 'Member uploads an ID'], ['model', 'Read the document type and dates'], ['person', 'Staff check it and decide'], ['out', 'Message to the member']]) { await p.focus(`#round .bd-add.k-${k}`); await p.keyboard.press('Enter'); await p.waitForSelector('#round #bdT'); await p.keyboard.type(t); await p.keyboard.press('Enter'); }
  const N = await nodes(p); assert.deepEqual(N.map(n => n.t), ['Member uploads an ID', 'Read the document type and dates', 'Staff check it and decide', 'Message to the member']);
  assert.deepEqual((await state(p)).work.board.edges.map(e => [e.a, e.b]), [0, 1, 2].map(i => [N[i].id, N[i + 1].id]), 'each new piece joins the one before it');
  await p.focus(`#round [data-id="${N[1].id}"]`); await p.keyboard.press('c'); await p.focus(`#round [data-id="${N[3].id}"]`); await p.keyboard.press('Enter');
  assert.equal((await state(p)).work.board.edges.length, 4, 'one more arrow, drawn by hand'); await p.keyboard.down('Control'); await p.keyboard.press('z'); await p.keyboard.up('Control'); assert.equal((await state(p)).work.board.edges.length, 3, 'undo takes one back');
  await press(p, '#runTop'); await p.waitForFunction(() => (window.__round.R.work.runs || []).length > 0, { timeout: 30000 }); await sleep(300);
  assert.match((await state(p)).design.flow, /Read the document type/, 'the drawing is what gets graded'); await p.screenshot({ path: 'tests/out/engagement-board.png' });
  // Reload in the middle: the same board, the same runs.
  await p.waitForFunction(() => JSON.parse(localStorage.getItem('fdeg2.round') || '{}')?.work?.board?.edges?.length === 3); await p.reload(); await p.waitForFunction(() => window.__round?.savedRound()); await p.evaluate(() => window.__round.resume()); await until(p, 'design');
  assert.equal((await nodes(p)).length, 4); assert.ok((await state(p)).work.runs.length >= 1);
  for (let i = 0; i < 3 && await p.$('#round #newsok'); i++) { await p.waitForSelector('#round #newsok:not([disabled])'); await press(p, '#newsok'); await sleep(60); }
  await lockStep(p); await until(p, 'evals');
  await put(p, '#es0', 'Everyday uploads'); await put(p, '[data-en="0"]', '200'); assert.match(await p.$eval('.ev-go', x => x.textContent), /Still to decide/); await put(p, '#ev_from', 'Two people on the team'); await put(p, '#ev_bar', 'documents read right'); await put(p, '#ev_pct', '92'); await press(p, '[data-g]'); await press(p, '#evGo');
  await p.waitForSelector('#round #evCall', { timeout: 20000 }); await sleep(60); await press(p, '#evCall [data-v="hold"]'); await put(p, '#ev_why', 'One kind of upload is well under the bar.'); await lockStep(p); await until(p, 'review');
  await p.waitForSelector('#round #pa0'); await put(p, '#pa0', 'Staff stop incomplete applications before anything is sent.'); await put(p, '#pa1', 'We count mistakes every week before we widen it.'); if (await p.$('#jca')) await put(p, '#jca', 'Not yet. Two people have to agree on more examples first.');
  await dockOn(p); await p.waitForSelector('#round .react.reply'); await dockOn(p); await until(p, 'exec');
  if (await p.$('#badAns')) { await put(p, '#badAns', 'The review ran two weeks long, so the date moves. I need your call by Friday.'); await sendNote(p); }
  await put(p, '#xa', 'We start small. Staff still decide who can open an account, and members hear about missing papers the same day.'); await meet(p);
  await p.waitForFunction(() => window.__round.R.scr !== 'exec', { timeout: 15000 });
  for (let i = 0; i < 60 && (await state(p)).scr === 'golive'; i++) { if (await p.$('#round [data-c]:enabled')) await press(p, '[data-c]:enabled'); else await dockOn(p); await sleep(30); }
  if ((await state(p)).scr === 'selfgrade') await dockOn(p, 1); await until(p, 'debrief');
  assert.equal(typeof (await state(p)).res.avg, 'number'); assert.ok(await fits(p));
}
async function phone() {
  const p = await open('hc-refill-01', true); await p.evaluate(() => window.__round.go('design')); await until(p, 'design');
  for (let i = 0; i < 4 && await p.$('#round #newsok'); i++) { await p.waitForSelector('#round #newsok:not([disabled])'); await press(p, '#newsok'); await sleep(60); }
  const tap = async s => { const el = await p.$('#round ' + s); await el.evaluate(x => x.scrollIntoView({ block: 'center' })); await sleep(60); await el.tap(); await sleep(120); };
  for (const [k, t] of [['in', 'Refill request'], ['rules', 'Look up the last visit'], ['out', 'Reply to the patient']]) { await tap(`.bd-add.k-${k}`); await say(p, t); await press(p, '.bd-x2'); await sleep(60); }
  const N = await nodes(p); assert.equal(N.length, 3);
  for (let i = 0; i < 2; i++) { await tap(`[data-id="${N[i].id}"]`); await press(p, '[data-a="join"]'); await tap(`[data-id="${N[i + 1].id}"]`); if (await p.$('#round .bd-x2')) { await press(p, '.bd-x2'); await sleep(60); } }
  assert.equal((await state(p)).work.board.edges.length, 2, 'two arrows by touch'); assert.ok(await fits(p), 'nothing runs off the side'); await p.screenshot({ path: 'tests/out/engagement-phone.png' });
  assert.equal(await p.$eval('#round .rd-dock .btn', b => b.disabled), false, "a joined board can be locked");
}
let bad = null;
try { await Promise.all([desk(), PHONES && phone()]); assert.deepEqual(errors, []); console.log('Passed: brief to debrief by hand, board by keyboard and by touch, reload half-way.'); } catch (e) { bad = e; console.error(e); } finally { await browser.close(); await site.close(); }
process.exit(bad ? 1 : 0);
