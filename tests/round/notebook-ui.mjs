// The first half of a round in the real page: the brief on one screen, answers put in the notebook, the way back to a
// person, and a problem card that takes what the player wrote. Laptop sizes. Needs a build.
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';
import { serveFile } from '../serve.mjs';
import { seedFirstLoad } from '../seed.mjs';
import { press, put, dockOn, until } from './steps-ui.mjs';

const site = await serveFile('game/dist/index.html'), browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] }), errors = [], sleep = ms => new Promise(r => setTimeout(r, ms));
async function round(sid, width, height) {
  const p = await (await browser.createBrowserContext()).newPage(); p.on('pageerror', e => errors.push(`${sid}: ${e.message}`)); await p.setViewport({ width, height });
  await p.setRequestInterception(true); p.on('request', r => (site.allows(r.url()) || /^(blob|data):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' })));
  const done = await seedFirstLoad(p, () => { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', fast: true, practiceAll: true })); });
  await p.goto(site.url); await done(); await p.waitForFunction(() => window.__round && window.__bus); await p.evaluate(id => window.__bus.emit('world:enter', { scenarioId: id }), sid); await until(p, 'brief'); await sleep(300);
  const R = () => p.evaluate(() => window.__round.R), seen = s => p.evaluate(s => { const e = document.querySelector('#round ' + s), d = document.querySelector('#round .rd-dock').getBoundingClientRect(); if (!e) return false; const r = e.getBoundingClientRect(); return r.height > 0 && r.top >= 50 && r.bottom <= d.top + 1; }, s);
  const say = async q => { await put(p, '#q', q); await press(p, '#ask'); await p.waitForFunction(() => !window.__round.busy); await sleep(120); };

  for (const s of ['.br-t', '#hunch', '.br-people .who-list .p:last-child']) assert.ok(await seen(s), `${sid} ${width}: ${s} is on the first screen of the brief`);
  await press(p, '[data-fl="n0"]'); await put(p, '#hunch', 'People give up while they wait.'); await dockOn(p); await until(p, 'discovery');
  assert.match(await p.$eval('#round .nb-mini', e => e.textContent), /What goes wrong\s*nothing yet/); const who = await p.evaluate(() => window.__round.sc.cast.map(c => c.id));
  await p.evaluate(id => window.__round.pickPerson(id), who[0]); await sleep(120); assert.equal(await p.$('#round .nf.live'), null, 'nothing to file before anything is said');
  await say(await p.evaluate(id => { const f = window.__round.sc.facts.find(f => f.holder === id); return (f.sample_questions || [f.hint_q])[0]; }, who[0]));
  assert.ok(await seen('.nf.live [data-h="way"]'), `${sid} ${width}: the headings are in sight under an answer`); assert.equal(await p.$$eval('#round .nf.live [aria-pressed="true"]', l => l.length), 0, 'none is picked for you');
  await press(p, '.nf.live [data-h="wrong"]'); assert.ok(await seen('.nf.live .nf-t')); assert.equal(await p.evaluate(() => document.activeElement.className), 'nf-t', 'straight on to your own line');
  await p.keyboard.type('Half of them never hear back'); await p.keyboard.press('Enter'); assert.equal(await p.evaluate(() => document.activeElement.id), 'q', 'Enter goes back to asking');
  await put(p, '#q', 'half a question'); assert.deepEqual((await R()).work.notes.items.l0, { h: 'wrong', t: 'Half of them never hear back' });
  // From tier 3 up a dot on somebody's name means news you haven't read, never that a question landed.
  if ((await p.evaluate(() => window.__round.sc.tier)) >= 3) assert.equal(await p.evaluate(() => window.__round.R.log.some(l => l.fresh && l.kind !== 'shift')), false);
  await p.evaluate(() => window.__round.stepAway()); await sleep(80); assert.match(await p.$eval('#round .nb-mini', e => e.textContent), /What goes wrong\s*1/);

  // The notebook: what is there, what is still open, and the way back to the person.
  await press(p, '.nb-mini'); await p.waitForSelector('#round .rd-sheet .nb-e'); const page = () => p.$eval('#round #shB', e => e.innerText);
  assert.match(await page(), /The number\s+Nothing yet/); assert.match(await page(), /From the brief/); await press(p, '.nb-q input'); assert.equal((await R()).work.notes.ok.length, 1);
  await p.evaluate(() => { const f = document.querySelector('#round .nb-add'); f.querySelector('input').value = 'Who signs it off'; f.requestSubmit(); }); assert.equal((await R()).work.notes.asks[0].t, 'Who signs it off');
  await put(p, '.rd-sheet [data-own]', 'Half of them never hear back from anyone'); await press(p, '.rd-sheet .nb-ask'); await sleep(120); assert.equal((await R()).with, who[0], 'back with the person who said it'); assert.equal(await p.$('#round .rd-sheet'), null);
  assert.equal(await p.$eval('#round #q', e => e.value), 'half a question', 'a half-written question is kept');
  // A reload keeps all of it.
  await p.evaluate(() => window.__round.save(true)); await p.reload(); await p.waitForFunction(() => window.__round?.savedRound()); await p.evaluate(() => window.__round.resume()); await until(p, 'discovery'); assert.equal((await R()).work.notes.items.l0.t, 'Half of them never hear back from anyone');

  // The problem card: your guess and your line go in with a click, what they said does not.
  await p.evaluate(() => window.__round.endDiscovery()); await until(p, 'framing'); await sleep(200); assert.ok(await seen('#f_problem') && await seen('[data-slips="problem"] .own'), 'the statement and what it can come from share a screen');
  const quoted = await p.evaluate(() => [...document.querySelectorAll('#round [data-slips] button')].filter(b => !b.matches('.own, .fig, [data-nbopen]')).length); assert.equal(quoted, 0, 'no button pastes what somebody said');
  await press(p, '[data-slips="problem"] .nb-slip:first-child .own'); await press(p, '[data-slips="problem"] .nb-slip:nth-child(2) .own'); assert.equal((await R()).problem.problem, 'People give up while they wait. Half of them never hear back from anyone');
  assert.ok(await p.evaluate(() => !document.querySelector('#round [data-part="num"]').classList.contains('shut')), 'and the next part opens, as if it was typed'); assert.match(await p.$eval('#round [data-slips="num"]', e => e.textContent), /Nothing in your notebook under "The number"/);
  // Filed from the open notebook, it turns up beside the box at once; a figure in it goes under Today.
  await press(p, '[data-slips="num"] [data-nbopen]'); await p.waitForSelector('#round .rd-sheet [data-tab]'); await p.evaluate(() => { window.__round.R.log[0].a += ' It takes 9 days.'; window.__round.notebook('log'); }); await press(p, '.rd-sheet .nf-open'); await press(p, '.rd-sheet .nf-h[data-h="number"]');
  await p.evaluate(() => window.__round.closeSheet()); await p.evaluate(() => [...document.querySelectorAll('#round [data-slips="num"] .fig')].find(b => b.textContent === '9 days').click()); assert.equal((await R()).problem.base, '9 days');
  assert.ok(await p.evaluate(() => { const e = document.querySelector('#round'); return e.scrollWidth <= e.clientWidth + 1; })); await p.browserContext().close(); console.log(`ok   ${sid} at ${width}x${height}: brief, notebook and problem card`);
}
try { await Promise.all([round('fs-onboard-01', 1280, 800), round('ed-advising-01', 1366, 768), round('hc-trials-01', 1440, 900)]); assert.deepEqual(errors, []); } finally { await browser.close(); await site.close(); }
