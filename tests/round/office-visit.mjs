// Built page, real keyboard and taps. Run from the repository root after npm run build.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import puppeteer from 'puppeteer';
import { serveFile } from '../serve.mjs';
import { seedFirstLoad } from '../seed.mjs';

const site = await serveFile('game/dist/index.html');
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage(), errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.setRequestInterception(true);
page.on('request', r => site.allows(r.url()) || /^(blob|data):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' }));
const waitForRoom = () => page.waitForFunction(() => window.__world.office?.sys.isActive() && window.__world.office.payload.scenarioId === window.__round.R?.sid);
const pos = () => page.evaluate(() => { const {x,y} = window.__world.office.player; return [x,y]; });
const progress = () => page.evaluate(() => { const {budget,draft,found,pins} = window.__round.R; return {budget,draft,found,pins}; });
const room = '#officeVisit', dialog = '#officeDialog';
const tap = async key => { await page.tap('[data-visit="' + key + '"]'); await page.waitForSelector(dialog, { visible: true, timeout: 5000 }); };
const ready = () => page.waitForFunction(() => window.__world?.city?.player && window.__round);
const sid = 'fs-onboard-01';
try {
  await page.setViewport({ width: 1280, height: 800, hasTouch: true });
  const unseed = await seedFirstLoad(page, () => localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', fast: true })));
  await page.goto(site.url); await unseed(); await ready();
  await page.evaluate(scenarioId => window.__bus.emit('world:enter', {scenarioId}), sid);
  await waitForRoom();
  assert.ok(await page.$('#officeExplore'), 'Larchmont offers free walking from the brief');
  await page.click('#officeExplore');
  await page.waitForSelector(room);
  const start = await pos();
  await page.keyboard.down('ArrowLeft');
  await page.waitForFunction(x => window.__world.office.player.x < x - 15, {timeout:3000}, start[0]);
  await page.keyboard.up('ArrowLeft');
  await tap('desk');
  assert.match(await page.$eval(dialog, el => el.innerText), /redacted/i);
  assert.doesNotMatch(await page.$eval(dialog, el => el.innerText), /41%|6 days/);
  assert.deepEqual(await progress(), {budget:15,draft:'',found:[],pins:[]});
  await page.keyboard.press('Escape');
  assert.equal(await page.$(dialog), null);
  const desk = await pos();
  await tap('renee');
  assert.notDeepEqual(await pos(), desk, 'walked to Renee');
  assert.match(await page.$eval(dialog, el => el.innerText), /Renee Alvarez[\s\S]*1 of 2/i);
  await page.click('#visitNext');
  assert.match(await page.$eval(dialog, el => el.innerText), /2 of 2/i);
  await page.click('#visitClose');
  assert.equal(await page.$(dialog), null);
  assert.equal(await page.evaluate(() => document.activeElement.id), 'officeVisit');
  await page.keyboard.press('1'); await page.waitForSelector('#visitAsk');
  await page.click('#visitAsk');
  await page.waitForSelector('#q', {visible:true});
  assert.equal((await progress()).budget, 15);
  await page.type('#q', 'Where do online applications get stuck between upload and decision?');
  await page.click('#ask');
  await page.waitForFunction(() => window.__round.R.found.length === 1);
  await page.type('#q', 'What happens next');
  await page.click('#officeExplore');
  await tap('desk');
  assert.match(await page.$eval(dialog, el => el.innerText), /41%/);
  await page.click('[data-visit-pin="0"]');
  await page.click('#visitClose');
  const saved = await progress();
  assert.equal(saved.draft, 'What happens next');
  assert.equal(saved.budget, 14);
  assert.deepEqual(saved.pins, [0]);
  const savedPos = await pos();
  await page.click('#visitLeave'); await page.click('#lvSave');
  await page.waitForFunction(() => window.__world.mode === 'city');
  await page.reload(); await ready();
  await page.click('.rd-pill [data-a="go"]'); await waitForRoom();
  assert.deepEqual(await progress(), saved);
  assert.equal(await page.$eval('#q', el => el.value), saved.draft);
  await page.click('#officeExplore');
  assert.deepEqual(await pos(), savedPos);
  await page.setViewport({ width: 390, height: 844, hasTouch: true });
  await page.waitForFunction(() => window.__world.office.scale.width === innerWidth);
  await page.tap('[data-marker="renee"]');
  await page.waitForSelector('#visitNext', { visible:true, timeout:6000 });
  await page.tap('#visitNext');
  await page.reload(); await ready(); await page.tap('.rd-pill [data-a="go"]'); await waitForRoom();
  assert.equal(await page.$(dialog), null, 'no orphaned dialogue');
  await page.tap('#officeExplore'); await tap('renee');
  assert.match(await page.$eval(dialog, el => el.innerText), /2 of 2/i);
  await page.tap('#visitClose'); await page.tap('[data-visit="board"]');
  await page.waitForSelector('#q', {visible:true,timeout:6000});
  assert.deepEqual(await progress(), saved);
  // All floor plans must have an approach to each workstation without walking
  // through another person, a wall, or a piece of furniture.
  if (process.argv.includes('--all')) {
    const scenarios = JSON.parse(readFileSync('game/src/data/scenarios.json', 'utf8')).scenarios;
    await page.evaluate(() => window.__round.setSetting('reducedMotion', true));
    for (const sc of scenarios) {
      await page.evaluate(id => { window.__round.visit?.stop(); window.__round.startRound(id, true); }, sc.id);
      await waitForRoom();
      await page.tap('#officeExplore');
      await page.waitForFunction(() => window.__world.office.visit?.targets?.length);
      const distances = await page.evaluate(() => {
        const scene = window.__world.office, result = {};
        const { g, tile, targets } = scene.visit;
        for (const t of targets) {
          scene.walkToVisit(t.id);
          const pts = [[scene.player.x, scene.player.y], ...scene.visit.path];
          if (pts.length < 2) throw Error('No route to ' + t.id);
          for (let i = 1; i < pts.length; ++i) {
            const [x,y] = pts[i-1], dx = pts[i][0] - x, dy = pts[i][1] - y;
            const steps = Math.max(1, Math.ceil(Math.hypot(dx,dy)));
            for (let j = 0; j <= steps; j++) {
              if (!g.walkable(...tile(x + dx*j/steps, y + dy*j/steps))) throw Error('Blocked route to ' + t.id);
            }
          }
          result[t.id] = Math.round(Math.hypot(pts.at(-1)[0] - t.x, pts.at(-1)[1] - t.y));
        }
        scene.walkToVisit(null, scene.player.x, scene.player.y);
        return result;
      });
      assert.equal(Object.keys(distances).length, sc.cast.length + 3, sc.id);
      for (const [name, dist] of Object.entries(distances)) assert.ok(dist <= (name === 'board' ? 52 : 36), sc.id + ' ' + name + ' is ' + dist + 'px away');
      console.log('PASS', sc.id, distances);
    }
  }
  assert.deepEqual(errors, []);
  console.log('PASS Larchmont office, free exploration, evidence, questions, exit and resume');
} catch (e) {
  console.error(errors, await page.evaluate(() => document.body.innerText.slice(-950)));
  throw e;
} finally {
  await browser.close(); await site.close();
}
