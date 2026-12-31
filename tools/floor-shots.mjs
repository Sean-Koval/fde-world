// A picture of each whole company floor as the game draws it: people, windows, light. For the interiors.
//   npx vite game --port 5199 &   then   node tools/floor-shots.mjs [--only=id,id] [--out=DIR] [--night=0.78] [--jobs=3] [--url=...]
import puppeteer from 'puppeteer';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const OUT = path.resolve(arg('out', path.join(ROOT, 'tests/out/floors'))), NIGHT = +arg('night', 0), URL0 = arg('url', 'http://localhost:5199/');
mkdirSync(OUT, { recursive: true });
const all = JSON.parse(readFileSync(path.join(ROOT, 'game/src/data/index.json'), 'utf8')).scenarios.map(s => s.id), ids = arg('only', '') ? arg('only', '').split(',') : all;
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), next = [...ids];
async function work() {
  const ctx = await browser.createBrowserContext(), page = await ctx.newPage(); await page.setViewport({ width: 1420, height: 960 });
  await page.setRequestInterception(true); page.on('request', q => (q.url().startsWith(URL0) || /^(data|blob):/.test(q.url()) ? q.continue() : q.respond({ status: 200, body: '' })));
  page.on('pageerror', e => console.log('page error:', e.message));
  await page.evaluateOnNewDocument(() => { localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', practiceAll: true, season: 'summer', weather: 'clear' })); localStorage.setItem('fdeg2.learn', JSON.stringify({ guide: 'done', read: {}, check: {} })); localStorage.setItem('fdeg2.world.quality', '"high"'); });
  await page.goto(URL0); await page.waitForFunction(() => window.__world?.city?.player && window.__round, { timeout: 60000 });
  for (let id; (id = next.shift());) {
    try {
      await page.evaluate((id, n) => { const w = window.__world; w.forceNight = n; w.darkness = n; w.forceHour = n ? 21 : 10; window.__round.enter(id); }, id, NIGHT);
      await page.waitForFunction(id => window.__world.mode === 'office' && window.__world.office?.sys.isActive() && window.__round.sc?.id === id && !window.__world.hud.irisClosed, { timeout: 30000 }, id);
      await page.evaluate(() => window.__round.go('discovery')); await page.waitForFunction(() => window.__world.office.mode === 'walk', { timeout: 20000 }); await page.waitForFunction(() => (window.__world.office.extras || []).every(e => e.s && e.s.alpha === 1), { timeout: 30000 }).catch(() => console.log('someone is still to come in', id)); await new Promise(r => setTimeout(r, 1200));
      await page.evaluate(() => { const o = window.__world.office, c = o.cameras.main; o.aim = () => { c.setZoom(2 * (window.__world.px || 1)); c.centerOn(o.f.W / 2, o.f.H / 2); }; o.layout = () => {}; o.aim(); document.querySelectorAll('body > *').forEach(e => { if (!e.querySelector('canvas')) e.style.visibility = 'hidden'; }); document.querySelectorAll('#round, #hud, .hud').forEach(e => (e.style.visibility = 'hidden')); });
      await new Promise(r => setTimeout(r, 700)); await page.screenshot({ path: path.join(OUT, id + '.png') }); console.log('saved', id);
    } catch (e) { console.log('no picture of', id, e.message); }
    await page.reload(); await page.waitForFunction(() => window.__world?.city?.player && window.__round, { timeout: 60000 });
  }
}
await Promise.all(Array.from({ length: Math.min(+arg('jobs', 3), ids.length) }, work)); await browser.close();
