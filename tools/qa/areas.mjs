// The side areas pictured whole (camera pulled back, HUD hidden) and as a player stands in them, so two builds compare.
//   node tools/qa/areas.mjs --dist=DIR --out=DIR [--only=docks,yard,spire,works,docks-in,yard-in,spire-1,...] [--night=0,1] [--size=desk]
// Writes <area>-<day|night>.png. Four pages run at once.
import puppeteer from 'puppeteer';
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || `--${k}=${d}`).slice(k.length + 3);
const DIST = path.resolve(arg('dist', 'game/dist'), 'index.html'), OUT = path.resolve(arg('out', 'tests/out/areas'));
const season = arg('season', 'summer'), save = arg('save', '');
const ONLY = arg('only', 'docks,yard,spire,works,docks-in,yard-in,spire-1,spire-7,spire-14,spire-30,spire-44,spire-60').split(',');
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-component-update', '--disable-background-networking', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-features=CalculateNativeWinOcclusion', '--disable-backgrounding-occluded-windows', '--disable-renderer-backgrounding'] });
const jobs = []; for (const a of ONLY) for (const n of arg('night', '0,1').split(',').map(Number)) jobs.push([a, n]);
async function shot([area, night]) {
  const ctx = await browser.createBrowserContext(), page = await ctx.newPage();
  await page.setViewport({ width: 1280, height: 896 });
  page.on('pageerror', e => console.log(`[${area}] ${e.message}`));
  await page.evaluateOnNewDocument((season, save) => { try { localStorage.setItem('fdeg2.world.quality', '"high"'); localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', season, weather: 'clear', testing: true })); localStorage.setItem('fdeg2.pro', JSON.stringify({ tier: 5, hist: [] })); localStorage.setItem('fdeg2.tower', JSON.stringify({ top: 59 })); if (save) for (const [k, v] of Object.entries(JSON.parse(save))) localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } }, season, save);
  await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 60000 });
  const [id, sub] = area.split('-');
  await page.evaluate((id, sub, n) => {
    const w = window.__world; w.forceNight = n ? 0.75 : 0; w.forceWeather = 'clear';
    const c = w.city; c.updateDarkness?.(true); c.state = 'city'; c.enterZone(window.__zones.find(z => z.id === id), 'north');
  }, id, sub, night);
  await page.waitForFunction(() => window.__world.mode === 'zone' && window.__world.zone?.player, { timeout: 90000, polling: 100 });
  await sleep(900);
  if (sub) { await page.evaluate(sub => { const z = window.__world.zone; if (sub === 'in') z.goRoom('inside', 'outside'); else window.__bus.emit('zone:goto', { id: 'spire', floor: +sub, from: 'lift' }); }, sub); await page.waitForFunction(sub => { const w = window.__world, z = w.zone; return z?.player && !w.hud?.irisClosed && !z.leaving && (sub === 'in' ? z.room === 'inside' : z.floor === +sub); }, { timeout: 60000, polling: 100 }, sub); await sleep(900); }
  await page.evaluate(() => {
    const st = document.createElement('style'); st.textContent = '#hud,#round{visibility:hidden!important}'; document.head.append(st);
    const w = window.__world, z = w.zone, cam = z.cameras.main; cam.stopFollow(); w.city.updateDarkness?.(true); z.updateDarkness?.(); z.nightT = 0;
    z.onResize = () => {}; const up = z.L.headroom || 0, W = z.W * 16, H = z.H * 16 + up; cam.removeBounds(); cam.setZoom(Math.min(1280 / W, 896 / H)); cam.centerOn(W / 2, H / 2 - up);
  });
  await sleep(2600);
  await page.screenshot({ path: path.join(OUT, `${area}-${night ? 'night' : 'day'}.png`) });
  await ctx.close();
}
await Promise.all([0, 1, 2, 3].map(async () => { while (jobs.length) { const j = jobs.shift(); try { await shot(j); } catch (e) { console.log('failed', j.join(' '), e.message); } } }));
await browser.close();
