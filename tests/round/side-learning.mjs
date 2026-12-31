// Standalone build. Exercise each optional lesson through its ordinary sheet, including close and resume.
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';
import { PHONES, LAPTOP } from '../sizes.mjs';
import { mkdirSync } from 'node:fs';
import { seedFirstLoad } from '../seed.mjs';
import { serveFile } from '../serve.mjs';

mkdirSync('tests/out', { recursive: true });
const site = await serveFile('game/dist/index.html');
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
const errors = [];
try {
  const page = await browser.newPage();
  page.on('pageerror', e => errors.push(e.message));
  await page.setViewport({ width: 1280, height: 800 });
  await page.setRequestInterception(true);
  page.on('request', r => site.allows(r.url()) || /^(data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' }));
  const cleanup = await seedFirstLoad(page, () => {
    localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', reducedMotion: true }));
  });
  await page.goto(site.url); await cleanup();
  const open = async (zone, p = {}) => {
    await page.waitForFunction(() => window.__bus && window.__round);
    await page.evaluate((z, p) => window.__bus.emit('hud:' + z, p), zone, p);
    await page.waitForSelector('.rd-sheet .pane');
  };
  const click = sel => page.$eval(sel, el => { if (el.disabled) throw Error('Disabled ' + el.textContent); el.click(); });
  const metric = key => page.$eval('[data-value="' + key + '"]', el => Number(el.textContent));
  const text = sel => page.$eval(sel, el => el.textContent);
  const shot = async id => {
    await page.$eval('.field-lab[open]', el => el.scrollIntoView({ block: 'center' }));
    assert.equal(await page.$eval('.rd-sheet .pane', p => p.scrollWidth <= p.clientWidth + 1), true);
    await page.screenshot({ path: 'tests/out/lab-' + id + '.png' });
  };
  const close = async () => {
    await click('#shX');
    assert.equal(await page.$('.rd-sheet'), null);
  };
  await open('works');
  await click('[data-brief="pinecrest"]');
  await click('[data-part="llm"]'); await click('[data-slot="p1"]');
  await click('#wk-lab summary');
  await click('[data-rate="6"]'); await click('[data-workers="1"]'); await click('#wk-trial');
  const dropped = await metric('lost');
  assert.ok(dropped > 0);
  await click('[data-part="queue"]'); await click('[data-slot="p0"]');
  await click('#wk-trial');
  assert.equal(await metric('lost'), 0);
  assert.ok(await metric('waiting') > 0);
  assert.match(await text('#wk-change'), /previous/i);
  await click('[data-workers="6"]'); await click('#wk-trial');
  assert.equal(await metric('waiting'), 0);
  await shot('works'); await page.focus('#wk-trial'); await page.keyboard.press('Escape');
  assert.equal(!!(await page.$('.rd-sheet')), false, 'Escape closes a practice sheet with a focused control');
  await page.reload(); await open('works'); await click('[data-brief="pinecrest"]');
  assert.match(await text('#wk-change'), /previous/i);
  assert.equal(await page.evaluate(() => window.__round.works.tries), 0);
  await close();
  await page.setViewport(PHONES ? { width: 390, height: 844, isMobile: true, hasTouch: true } : LAPTOP);
  await open('yard');
  await click('#yd-lab summary');
  await click('[data-inspect="ledger"]');
  assert.match(await text('#yd-trace'), /posted/i);
  await click('[data-replay="fresh"]'); assert.equal(await metric('writes'), 2);
  await click('#yd-retry'); await click('[data-replay="same"]'); assert.equal(await metric('writes'), 1);
  assert.match(await text('#yd-response'), /same|existing/i);
  await shot('yard'); await close();
  await page.reload(); await open('yard');
  assert.equal(await metric('writes'), 1);
  await click('#yd-next'); await click('[data-inspect="ledger"]'); await click('[data-replay="stop"]');
  assert.equal(await metric('writes'), 0);
  await click('#yd-retry'); await click('[data-replay="same"]'); assert.equal(await metric('writes'), 1);
  await close();
  await open('tower');
  await click('#tw-lab summary'); await click('[data-threshold="80"]'); await click('#tw-audit');
  assert.ok(await metric('missed') > 0);
  await click('[data-threshold="85"]'); await click('[data-review="1"]'); await click('#tw-audit');
  assert.equal(await metric('missed'), 0);
  assert.equal(await metric('reviews'), 4);
  assert.match(await text('#tw-feedback'), /capacity|over/i);
  await click('[data-review="6"]'); await click('#tw-audit');
  assert.equal(await metric('reviews'), 3);
  assert.equal(await metric('missed'), 0);
  assert.match(await text('#tw-feedback'), /within/i);
  await shot('spire'); await close();
  await page.reload(); await open('tower');
  assert.equal(await metric('reviews'), 3);
  const tower = await page.evaluate(() => JSON.parse(localStorage.getItem('fdeg2.tower')));
  assert.equal(tower?.top || 0, 0); assert.equal(tower?.run?.res?.length || 0, 0);
  assert.deepEqual(errors, []);
  await close();
  console.log('Works capacity experiments, Yard delivery replay and Spire risk decisions passed, including mobile, reload and score isolation.');
} finally {
  await browser.close();
  await site.close();
}
