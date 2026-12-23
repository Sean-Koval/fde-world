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
  assert.deepEqual(errors, []);
  console.log('PASS blocked storage, live export, retry, competing tab, pagehide draft flush, a round put aside');
} finally { await browser.close(); await site.close(); }
