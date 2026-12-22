// Run against a standalone build. Use npm run build first.
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';
import { mkdirSync } from 'node:fs';
import { serveFile } from '../serve.mjs';
import { seedFirstLoad } from '../seed.mjs';

mkdirSync('tests/out', { recursive: true });
const site = await serveFile('game/dist/index.html');
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
const errors = [];
try {
  for (const sid of ['fs-onboard-01', 'hc-refill-01']) {
    const phone = sid === 'hc-refill-01';
    const page = await browser.newPage();
    page.on('pageerror', e => errors.push(e.message));
    await page.setViewport(phone ? { width: 390, height: 844, isMobile: true, hasTouch: true } : { width: 1280, height: 800 });
    await page.setRequestInterception(true);
    page.on('request', r => site.allows(r.url()) || /^(blob|data):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' }));
    const cleanup = await seedFirstLoad(page, () => {
      localStorage.clear();
      localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', curveT2: false, fast: true, practiceAll: true }));
    });
    const click = sel => page.$eval('#round ' + sel, b => { if (b.disabled) throw new Error('Disabled ' + b.textContent); b.click(); });
    const fill = (sel, text) => page.$eval('#round ' + sel, (f, v) => { f.value = v; f.dispatchEvent(new Event('input', { bubbles: true })); }, text);
    const phase = s => page.waitForFunction(scr => window.__round.R?.scr === scr, { timeout: 10000 }, s);
    const dock = () => click('.rd-dock .btn');
    const state = () => page.evaluate(() => window.__round.R);
    const block = async (type, op) => {
      await click('[data-add="' + type + '"]');
      await page.select('#bp-op', op);
    };
    await page.goto(site.url); await cleanup();
    await page.waitForFunction(() => window.__round && window.__bus);
    await page.evaluate(id => window.__bus.emit('world:enter', { scenarioId: id }), sid);
    await phase('brief');
    if (!phone) {
      await click('[data-mark-ask]');
      await dock(); await phase('discovery');
      await click('[data-id="renee"]');
      await click('[data-lead="process"]');
      assert.equal((await state()).budget, 15);
      await click('#ask');
      await page.waitForFunction(() => window.__round.R.log.length && !window.__round.busy);
      assert.equal((await state()).budget, 14);
      await click('.pin'); await dock(); await dock(); await phase('framing');
      await page.select('#frame-source', 'log-0');
      await fill('#f_problem', 'Members give up before they finish opening an account.');
      await fill('#f_metric', 'Share of applications completed');
      await fill('#f_base', '50%'); await fill('#f_target', '3 days');
      assert.match(await page.$eval('#frame-check', e => e.textContent), /unit/i);
      await fill('#f_target', '60%'); await dock(); await phase('plan');
      await fill('#pp0', 'Check the uploaded documents'); await fill('#pp1', 'Ask the member for missing items');
      await page.select('[data-needs="1"]', '0'); await click('[data-s="0"][data-v="Later"]');
      assert.match(await page.$eval('#plan-test', e => e.textContent), /depends/i);
      await click('[data-s="0"][data-v="Now"]'); await fill('#f_slice', 'Show members which uploads are missing.');
      await dock();
      if (await page.$('#pushAns')) { await fill('#pushAns', 'Keep the first slice. Review that work after the pilot.'); await click('#pushSend'); }
    } else await page.evaluate(() => window.__round.go('design'));
    await phase('design');
    await click('[data-shape="Fixed workflow"]'); await fill('#f_flow', 'Original unsubmitted flow.');
    if (phone) await page.tap('[data-route="board"]'); else await page.click('[data-route="board"]');
    await block('input', 'upload'); await block('rule', 'complete'); await block('output', 'result'); await block('output', 'hold');
    await click('[data-step="2"]'); await page.select('#bp-no', '3');
    await page.select('#bp-sample', 'missing'); await click('#bp-run');
    assert.equal((await state()).blueprint.last.status, 'escaped');
    await page.select('#bp-no', '4'); await click('#bp-run');
    assert.equal((await state()).blueprint.last.status, 'held');
    assert.equal(await page.$$eval('.bp-path .traced', els => els.length), 3);
    await click('#bp-delete'); await click('#bp-undo');
    await click('[data-route="written"]');
    assert.equal(await page.$eval('#f_flow', f => f.value), 'Original unsubmitted flow.');
    await click('[data-route="board"]');
    await click('#bp-run');
    await page.waitForFunction(() => JSON.parse(localStorage.getItem('fdeg2.round'))?.blueprint?.last?.status === 'held');
    await page.reload(); await page.waitForFunction(() => window.__round?.savedRound());
    await page.evaluate(() => window.__round.resume()); await phase('design');
    assert.equal((await state()).blueprint.last.status, 'held');
    assert.equal((await state()).writtenDesign.flow, 'Original unsubmitted flow.');
    assert.equal(await page.$eval('#round', e => e.scrollWidth <= e.clientWidth + 1), true);
    await page.$eval('.bp-path', e => e.scrollIntoView({ block: 'center' }));
    await page.screenshot({ path: 'tests/out/engagement-' + sid + '.png' });
    if (phone) { await page.close(); continue; }
    await fill('#f_safety', 'A reviewer handles cases with incomplete identity documents.');
    await dock(); await page.waitForSelector('#bp-confirm'); await click('#bp-confirm');
    await phase('review'); await page.waitForSelector('#pa0');
    assert.doesNotMatch((await state()).design.flow, /Original/);
    await click('[data-check-case="missing"]'); await click('[data-call="hold"]');
    assert.match(await page.$eval('#case-feedback', e => e.textContent), /correct/i);
    await fill('#pa0', 'Reviewers stop incomplete applications.'); await fill('#pa1', 'Measure mistakes before release.');
    if (await page.$('#jca')) await fill('#jca', 'Do not use the judge until two reviewers agree on more examples.');
    await dock(); await page.waitForSelector('.react.reply'); await dock(); await phase('exec');
    await click('[data-recommend="pilot"]');
    await fill('#xa', 'Start small. Staff still decide who can open an account, and members see missing items sooner.');
    await dock();
    for (let i = 0; i < 45 && (await state()).scr === 'golive'; i++) {
      if (await page.$('[data-c]:enabled')) await click('[data-c]:enabled'); else await dock();
    }
    if ((await state()).scr === 'selfgrade') await click('.rd-dock .btn:nth-child(2)');
    await phase('debrief'); assert.equal(typeof (await state()).res.avg, 'number');
    await page.close();
  }
  assert.deepEqual(errors, []);
  console.log('Passed Larchmont brief to debrief, mobile clinic board, reload, branching, safety and written draft isolation.');
} finally {
  await browser.close();
  await site.close();
}
