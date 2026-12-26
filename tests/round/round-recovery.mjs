// Real round controller, with blocked browser storage and a competing tab.
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';
import { serveFile } from '../serve.mjs';
const site = await serveFile('game/dist/index.html');
const browser = await puppeteer.launch({ headless:true, args:['--no-sandbox'] });
try {
  const page = await browser.newPage(), errors = [];
  await page.setRequestInterception(true);
  page.on('request', r => site.allows(r.url()) || /^(blob|data):/.test(r.url()) ? r.continue() : r.respond({ status:200, body:'' }));
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(site.url);
  await page.waitForFunction(() => window.__round && window.__world?.city?.player);
  await page.evaluate(() => {
    const C = window.__round;
    C.startRound('fs-onboard-01'); C.go('discovery'); C.pickPerson('renee');
    window.write = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new DOMException('Full', 'QuotaExceededError'); };
  });
  await page.waitForFunction(() => window.__world.office?.sys.isActive());
  await page.type('#q', 'What is the turnaround?');
  await page.evaluate(() => window.__round.leaveAsk());
  await page.click('#lvSave');
  assert.ok(await page.$('#draftRetry'), 'a failed save keeps the visit open and offers retry');
  assert.equal(await page.evaluate(() => window.__round.R.draft), 'What is the turnaround?');
  await page.click('#draftExport');
  assert.equal(await page.$eval('#svOut', el => JSON.parse(el.value).round.draft), 'What is the turnaround?');
  await page.click('#shX');
  await page.evaluate(() => { Storage.prototype.setItem = window.write; });
  await page.click('#draftRetry');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('fdeg2.round')).draft), 'What is the turnaround?');
  await page.waitForFunction(() => window.__world.mode === 'city');
  await page.evaluate(() => window.__round.resume());
  await page.waitForFunction(() => window.__world.office?.sys.isActive());
  await page.evaluate(() => {
    const r = JSON.parse(localStorage.getItem('fdeg2.round'));
    r.draft = 'Other tab'; r.saveSeq++;
    localStorage.setItem('fdeg2.round', JSON.stringify(r));
    window.__round.leaveAsk();
  });
  await page.click('#lvSave');
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('fdeg2.round')).draft), 'Other tab');
  await page.click('#draftLoad');
  assert.equal(await page.$eval('#q', el => el.value), 'Other tab');
  await page.focus('#q');
  await page.keyboard.press('End'); await page.keyboard.type(' next'); await page.reload();
  await page.waitForFunction(() => window.__round && window.__world?.city?.player);
  assert.equal(await page.evaluate(() => window.__round.savedRound().R.draft), 'Other tab next');
  // Going into another company puts this round aside with its half-written question, and picking it up brings both back.
  // Only giving it up on purpose removes it.
  const held = await page.evaluate(() => {
    const C = window.__round; C.startRound('hc-refill-01');
    const other = C.engagements().find(e => e.sid === 'fs-onboard-01'); C.pickUp(other.id);
    const back = { sid: C.R.sid, draft: C.R.draft, open: C.engagements().length };
    C.dropRound(C.engagements().find(e => e.sid === 'hc-refill-01').id);
    return { ...back, left: C.engagements().map(e => e.sid), still: C.savedRound()?.R.draft };
  });
  assert.deepEqual(held, { sid: 'fs-onboard-01', draft: 'Other tab next', open: 2, left: ['fs-onboard-01'], still: 'Other tab next' });
  // Closing a screen the moment it appears leaves nothing behind that still looks for it: every step, the debrief and its
  // second draft, and a person you had only just turned to. A frame or a short wait later the screen is gone, or another round's.
  const left = await page.evaluate(async () => {
    const C = window.__round, S = C.sc || C.savedRound().sc, wait = ms => new Promise(r => setTimeout(r, ms)), done = [];
    const res = { avg: 3, verdict: 'Hire', fin: {}, dims: {}, how: 'scripted' };
    const fill = R => Object.assign(R, { found: S.facts.slice(0, 3).map(f => f.id), problem: { ...S.samples.problem_strong }, plan: JSON.parse(JSON.stringify(S.samples.plan)), design: { ...S.samples.design_strong }, probes: ['Why?', 'And then?'], probeAns: ['Because.', 'A person looks.'], exec: S.samples.exec });
    for (const scr of ['brief', 'discovery', 'framing', 'plan', 'design', 'evals', 'review', 'exec', 'golive', 'selfgrade', 'judging']) {
      C.startRound('fs-onboard-01'); fill(C.R); C.go(scr); if (scr === 'discovery') C.pickPerson('renee');
      C.exitOffice(); await wait(120); done.push(scr); const e = C.engagements().find(x => x.now) || C.engagements()[0]; if (e) C.dropRound(e.id);
    }
    // The debrief, scored for real: closed at once, after one frame, on "next", and with the second draft open.
    for (const how of ['at once', 'a frame later', 'next part', 'second draft']) {
      C.startRound('fs-onboard-01', true); fill(C.R); C.R.live = { at: 0, picks: {}, end: false, done: true, engine: 'cases', rules: 3 }; C.go('judging');
      for (let i = 0; i < 200 && C.R?.scr !== 'debrief'; i++) await wait(5);
      if (C.R?.scr !== 'debrief') { done.push('no debrief: ' + how); continue; }
      if (how === 'a frame later') await new Promise(r => requestAnimationFrame(r));
      if (how === 'next part') { await wait(60); C.dockBtns[0].click(); }
      if (how === 'second draft') { C.R.rev = 9; C.render(); await wait(60); const b = [...document.querySelectorAll('#round button')].find(b => /second draft|rewrite|try it again/i.test(b.textContent)); if (b) b.click(); }
      C.closeRound(); await wait(160); done.push('debrief ' + how);
    }
    return done;
  });
  assert.equal(left.filter(x => /^debrief/.test(x)).length, 4, left.join(', '));
  assert.deepEqual(errors, []);
  console.log(`PASS blocked storage, live export, retry, competing tab, pagehide draft flush, a round put aside, ${left.length} screens closed at once`);
} finally { await browser.close(); await site.close(); }
