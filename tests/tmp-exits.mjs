import puppeteer from 'puppeteer';
import { pathToFileURL } from 'node:url';
const DIST = process.env.DIST || '/home/claude/fde-world/game/dist/index.html';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage(); await page.setViewport({ width: 1600, height: 900 });
await page.setRequestInterception(true); page.on('request', r => { const u = r.url(); if (/^(file|data|blob):/.test(u)) return r.continue(); return r.respond({ status: 200, body: '' }); });
await page.evaluateOnNewDocument(() => { try { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ season: 'summer', weather: 'clear' })); } catch (e) {} });
await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 60000 });
await sleep(800);
console.log(JSON.stringify(await page.evaluate(() => window.__world.city.edgeEnds.map(e => ({ dir: e.dir, x: e.x, y: e.y, zone: e.zone })))));
await page.evaluate(() => document.querySelectorAll('.rd-guide-pill, #newhere, .nh').forEach(e => e.remove()));
for (const dir of ['east', 'west']) {
  await page.evaluate((dir) => { const c = window.__world.city, e = c.edgeEnds.find(q => q.dir === dir); const T = 16;
    const x = dir === 'east' ? e.x * T - 60 : dir === 'west' ? e.x * T + 60 : e.x * T, y = dir === 'south' ? e.y * T - 60 : dir === 'north' ? e.y * T + 80 : e.y * T + 6;
    c.player.body.reset(x, y); c.cameras.main.stopFollow(); c.cameras.main.setZoom(1.5); c.cameras.main.centerOn(dir === 'east' ? e.x * T : e.x * T, y); }, dir);
  await sleep(1500);
  await page.screenshot({ path: `${process.env.OUT || '/tmp/exit'}-city-${dir}.png` });
}
for (const id of ['yard', 'works']) {
  await page.evaluate((id) => { const z = window.__zones.find(q => q.id === id); window.__world.city.enterZone(z, z.dir); }, id);
  await page.waitForFunction((id) => window.__world.zone?.zoneId === id && !window.__world.hud?.irisClosed, { timeout: 30000 }, id);
  await sleep(1500);
  await page.evaluate((id) => { const z = window.__world.zone, cam = z.cameras.main; cam.stopFollow(); cam.setBounds(-2000, -2000, 6000, 6000); cam.setZoom(1.5); cam.centerOn(id === 'yard' ? 0 : 640, 14 * 16); }, id);
  await sleep(800);
  await page.screenshot({ path: `${process.env.OUT || '/tmp/exit'}-${id}.png` });
  await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 60000 });
  await sleep(800);
}
await browser.close();
