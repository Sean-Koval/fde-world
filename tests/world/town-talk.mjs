// Against the standalone build: node tests/world/town-talk.mjs
import puppeteer from 'puppeteer';
import { PHONES } from '../sizes.mjs';
import assert from 'node:assert/strict';

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
try {
  for (const touch of PHONES ? [false, true] : [false]) {
    const page = await browser.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.setViewport(touch ? { width: 390, height: 844, isMobile: true, hasTouch: true } : { width: 1280, height: 800 });
    await page.setRequestInterception(true);
    page.on('request', r => /^https?:/.test(r.url()) ? r.respond({ status: 200, body: '' }) : r.continue());
    await page.goto(new URL('../../game/dist/index.html', import.meta.url).href);
    await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city');
    await page.evaluate(() => window.__bus.emit('zone:enter', { id: 'docks' }));
    await page.waitForFunction(() => window.__world.zone?.hand && !document.querySelector('#hud .iris.on'));
    await page.evaluate(() => {
      const z = window.__world.zone;
      z.player.body.reset(z.hand.stand.x, z.hand.stand.y);
    });
    await page.waitForFunction(() => window.__world.zone.active?.kind === 'hand');
    const talk = async () => touch ? page.tap('#hud .act.show') : page.keyboard.press('e');
    const bubble = '#speech .sp-bubble[data-speaker="docks-hand"]';
    await talk();
    await page.waitForSelector(bubble);
    const read = () => page.$eval(bubble, el => ({
      text: el.textContent, portrait: !!el.querySelector('canvas, img'),
      action: el.querySelector('.go')?.firstChild.textContent, w: el.offsetWidth, right: el.getBoundingClientRect().right,
      backDisabled: el.querySelector('.prev')?.disabled,
    }));
    let line = await read();
    assert.match(line.text, /Marlo.*1 of 7/s);
    assert.ok(line.portrait && line.action === 'Next' && line.backDisabled);
    assert.ok(line.right <= await page.evaluate(() => innerWidth));
    if (!touch) {
      await page.keyboard.press('Tab');
      assert.ok(await page.$eval(bubble, el => el.querySelector('.sp-x') === document.activeElement));
      await page.keyboard.down('Shift'); await page.keyboard.press('Tab'); await page.keyboard.up('Shift');
      assert.ok(await page.$eval(bubble, el => el.querySelector('.go') === document.activeElement));
    }
    if (process.argv.includes('--shots')) {
      await page.waitForFunction(sel => getComputedStyle(document.querySelector(sel)).opacity === '1', {}, bubble);
      await page.screenshot({ path: 'tests/out/town-talk-' + (touch ? 'phone' : 'desktop') + '.png' });
    }
    if (touch) await page.tap(bubble + ' .go');
    else await page.keyboard.press('e');
    assert.match((await read()).text, /2 of 7/);
    if (touch) await page.tap(bubble + ' .prev');
    else await page.keyboard.press('q');
    assert.match((await read()).text, /1 of 7/);
    if (touch) await page.tap(bubble + ' .sp-x');
    else await page.keyboard.press('Escape');
    assert.equal(await page.$(bubble), null);
    assert.ok(await page.evaluate(() => !window.__world.paused && !window.__world.zone.conversation));
    await page.waitForFunction(() => !window.__world.hud.prompt.classList.contains('hidden'));
    await talk();
    for (let i = 1; i <= 7; i++) {
      line = await read();
      assert.match(line.text, new RegExp(i + ' of 7'));
      assert.equal(line.action, i === 7 ? 'Done' : 'Next');
      if (touch) await page.tap(bubble + ' .go');
      else await page.keyboard.press('Enter');
    }
    assert.equal(await page.$(bubble), null);
    assert.ok(await page.evaluate(() => document.activeElement === window.__world.game.canvas));
    await page.waitForFunction(() => !window.__world.hud.prompt.classList.contains('hidden'));
    await talk();
    await page.waitForSelector(bubble);
    // The shared bubble starts listening for outside presses after the opening event.
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    if (touch) await page.touchscreen.tap(12, 260);
    else await page.mouse.click(12, 260);
    assert.equal(await page.$(bubble), null);
    assert.ok(await page.evaluate(() => !window.__world.zone.hand.talking && !window.__world.hud.speech.live));
    await page.waitForFunction(() => !window.__world.hud.prompt.classList.contains('hidden'));
    await talk();
    await page.waitForSelector(bubble);
    assert.ok(await page.evaluate(() => {
      const { hud, zone } = window.__world;
      const field = document.createElement('input');
      document.body.append(field);
      field.focus();
      hud.hush('docks-hand');
      const preserved = document.activeElement === field;
      field.remove();
      return preserved && !zone.conversation && !hud.speech.live && !zone.hand.talking;
    }), 'hushing the guide releases the keyboard and both conversation handles immediately');
    await page.waitForFunction(() => !window.__world.hud.prompt.classList.contains('hidden'));
    await talk();
    await page.evaluate(() => window.__world.zone.player.body.reset(320, 180));
    await page.waitForFunction(() => !window.__world.zone.conversation);
    assert.equal(await page.$(bubble), null);
    assert.deepEqual(errors, []);
    console.log('ok', touch ? 'touch' : 'keyboard', 'speaker, portrait, counters, close, restart and walking away');
    await page.close();
  }
} finally { await browser.close(); }
