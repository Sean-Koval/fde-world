import puppeteer from 'puppeteer';
import { pathToFileURL } from 'node:url';
const DIST = process.env.DIST || '/home/claude/fde-world/game/dist/index.html', OUT = process.argv[2] || '/tmp/side', SEASON = process.argv[3] || 'summer', WEATHER = process.argv[4] || 'clear';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 896 });
const errs = []; page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error') errs.push(m.text()); });
await page.setRequestInterception(true); page.on('request', r => { const u = r.url(); if (/^(file|data|blob):/.test(u)) return r.continue(); return r.respond({ status: 200, body: '' }); });
await page.evaluateOnNewDocument((s, w) => { try { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ season: s, weather: w })); } catch (e) {} }, SEASON, WEATHER);
for (const id of ['yard', 'works']) {
  await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 60000 });
  await sleep(600);
  await page.evaluate(() => document.querySelectorAll('.rd-guide-pill, #newhere, .nh').forEach(e => e.remove()));
  await page.evaluate((id) => { const z = window.__zones.find(q => q.id === id); window.__world.city.enterZone(z, z.dir); }, id);
  await page.waitForFunction((id) => window.__world.zone?.zoneId === id && !window.__world.hud?.irisClosed, { timeout: 30000 }, id);
  await sleep(1500);
  await page.evaluate(() => document.querySelectorAll('.rd-guide-pill, #newhere, .nh, .toast').forEach(e => e.remove()));
  await page.evaluate(() => { const z = window.__world.zone, cam = z.cameras.main; cam.stopFollow(); cam.setBounds(-2000, -2000, 6000, 6000); cam.setZoom(2); cam.centerOn(320, 224); z.player.setVisible(false); document.querySelectorAll('.hint, #hint, [class*=hint]').forEach(e => e.style.display = 'none'); });
  await sleep(700);
  await page.screenshot({ path: `${OUT}-${id}.png` });
  const close = id === 'works' ? [[60, 300, 4], [64, 70, 4]] : [[216, 80, 4], [300, 360, 4]];
  for (const [i, [cx, cy, zm]] of close.entries()) {
    await page.evaluate((cx, cy, zm) => { const cam = window.__world.zone.cameras.main; cam.setZoom(zm); cam.centerOn(cx, cy); }, cx, cy, zm);
    await sleep(500); await page.screenshot({ path: `${OUT}-${id}-close${i}a.png` }); await sleep(350); await page.screenshot({ path: `${OUT}-${id}-close${i}b.png` });
  }
}
console.log('errors', JSON.stringify(errs));
await browser.close();
