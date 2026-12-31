// Standalone map and menu controls. Run after npm run build.
import puppeteer from 'puppeteer';
import { PHONES } from '../sizes.mjs';
import assert from 'node:assert/strict';

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
try {
  for (const phone of PHONES ? [false, true] : [false]) {
    const page = await browser.newPage(), errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.setViewport(phone ? { width: 390, height: 844, isMobile: true, hasTouch: true } : { width: 1280, height: 800 });
    await page.setRequestInterception(true);
    page.on('request', r => /^https?:/.test(r.url()) ? r.respond({ status: 200, body: '' }) : r.continue());
    await page.goto(new URL('../../game/dist/index.html', import.meta.url).href);
    await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city' && !document.querySelector('#hud .iris.on'));
    const press = selector => phone ? page.tap(selector) : page.click(selector);
    const fit = selector => page.$eval(selector, el => el.scrollWidth <= el.clientWidth + 1);
    await page.evaluate(() => {
      const w = window.__world;
      w.hud.say(w.city, w.city.player, { key: 'town-visit', name: 'Visitor', text: 'Morning!' });
      localStorage.setItem('fdeg2.round', JSON.stringify({ sid: 'fs-dispute-01' }));
    });
    await page.keyboard.press('Escape');
    assert.equal(await page.$$eval('#speech [data-speaker="town-visit"]', els => els.length), 0, 'a visitor cannot cover the menu');
    assert.equal(await page.$$eval('[data-camera]', els => els.length), 3, 'camera adjustment and reset');
    await press('[data-camera="1"]');
    assert.equal(await page.evaluate(() => window.__world.city.zoomSteps), 1);
    await press('[data-camera="0"]');
    assert.equal(await page.evaluate(() => window.__world.city.zoomSteps), 0);
    assert.ok(await fit('.gm-panel'));
    if (process.argv.includes('--shots')) await page.screenshot({ path: 'tests/out/menu-' + phone + '.png' });
    await press('.gm-panel [data-a="map"]');
    assert.match(await page.$eval('.gm-co[data-id="fs-dispute-01"]', el => el.textContent), /Round open/);
    await page.evaluate(() => localStorage.removeItem('fdeg2.round'));
    const search = '.gm-map input[type=search]';
    const filter = async query => {
      await press(search);
      await page.$eval(search, el => el.select());
      await page.keyboard.type(query);
      return page.$$eval('.gm-co', els => els.filter(b => b.offsetHeight).map(b => b.textContent));
    };
    assert.equal((await filter('no such place')).length, 0);
    assert.ok(await page.$eval('.gm-count', el => /no matches/i.test(el.textContent)));
    assert.ok((await filter('Harbor Junction')).some(t => /tram/i.test(t)));
    assert.ok((await filter('Spire')).some(t => /Spire/.test(t)));
    assert.ok((await filter('Learning Center')).some(t => /Learning Center/.test(t)));
    const bank = await filter('larchMont');
    assert.equal(bank.length, 1);
    assert.match(bank[0], /Larchmont/);
    assert.ok(await fit('.gm-map'));
    if (process.argv.includes('--shots')) await page.screenshot({ path: 'tests/out/map-' + phone + '.png' });
    if (phone) await press('.gm-co[data-id="fs-onboard-01"]');
    else await page.keyboard.press('Enter');
    assert.ok(await page.evaluate(() => !window.__world.paused && window.__world.city.pathLot?.id === 'fs-onboard-01'));
    await page.keyboard.press('m');
    await filter('decomposition');
    await page.keyboard.press('Enter');
    assert.ok(await page.evaluate(() => !window.__world.paused && window.__world.city.path?.length && !window.__world.city.pathLot));
    await page.evaluate(() => window.__bus.emit('hud:worldmap', {}));
    await page.waitForSelector('.wm-pane input[type=search]');
    await page.type('.wm-pane input[type=search]', 'larchmont');
    await page.keyboard.press('Enter');
    assert.equal(await page.$eval('.wm-info', el => el.dataset.id), 'fs-onboard-01');
    assert.equal(await page.evaluate(() => document.activeElement?.hasAttribute('data-go')), true, 'the next Enter sets off');
    await page.waitForFunction(() => { const m = window.__world.mapView; return m.cam.s > m.lo * 1.3; }); // the map goes to it
    await page.$eval('.wm-pane input[type=search]', el => { el.focus(); el.select(); });
    await page.keyboard.type('marlo');
    await page.keyboard.press('Enter');
    assert.equal(await page.$eval('.wm-info', el => el.dataset.region), 'docks');
    await page.$eval('.wm-pane input[type=search]', el => { el.focus(); el.select(); });
    await page.keyboard.type('Harbor Junction');
    await page.keyboard.press('Enter');
    assert.ok(await page.$('.mv-route .spot'), 'a tram stop gets a ring on the map');
    assert.ok(await fit('.wm-pane'));
    if (process.argv.includes('--shots')) await page.screenshot({ path: 'tests/out/world-map-' + phone + '.png' });
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('.wm-pane'));
    assert.deepEqual(errors, []);
    console.log('ok', phone ? 'phone' : 'desktop', 'camera controls, company, landmark, exit, route, world search and Escape');
    await page.close();
  }
} finally { await browser.close(); }
