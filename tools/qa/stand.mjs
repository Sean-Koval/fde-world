// Pictures of a side area from where a player stands: tiles given on the command line, HUD hidden.
//   node tools/qa/stand.mjs --dist=DIR --out=DIR --area=docks --at=20,11;8,15 [--night=0,1] [--sizes=desk,phone] [--season=summer]
import puppeteer from 'puppeteer';
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || `--${k}=${d}`).slice(k.length + 3);
const DIST = path.resolve(arg('dist', 'game/dist'), 'index.html'), OUT = path.resolve(arg('out', 'tests/out/stand')), area = arg('area', 'docks'), season = arg('season', 'summer');
const SIZES = { desk: { width: 1280, height: 800 }, phone: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } };
const at = arg('at', '20,11').split(';').map(s => s.split(',').map(Number)); mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const jobs = []; for (const s of arg('sizes', 'desk').split(',')) for (const n of arg('night', '0').split(',').map(Number)) jobs.push([s, n]);
await Promise.all(jobs.map(async ([size, night]) => {
  const ctx = await browser.createBrowserContext(), page = await ctx.newPage(); await page.setViewport(SIZES[size]); page.on('pageerror', e => console.log('page error', e.message));
  await page.evaluateOnNewDocument(season => { try { localStorage.setItem('fdeg2.world.quality', '"high"'); localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', season, weather: 'clear', testing: true })); } catch (e) {} }, season);
  await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' }); await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 60000 });
  await page.evaluate((id, n) => { const w = window.__world; w.forceNight = n ? 0.75 : 0; w.forceWeather = 'clear'; w.city.updateDarkness?.(true); w.city.enterZone(window.__zones.find(z => z.id === id), 'north'); }, area, night);
  await page.waitForFunction(() => window.__world.mode === 'zone' && window.__world.zone?.player, { timeout: 90000, polling: 100 }); await sleep(900);
  await page.evaluate(() => { const st = document.createElement('style'); st.textContent = '#hud,#round{visibility:hidden!important}'; document.head.append(st); });
  for (const [x, y] of at) { await page.evaluate((x, y) => { const z = window.__world.zone; z.target = null; z.player.body.reset(x * 16 + 8, y * 16 + 12); z.cameras.main.setLerp(1, 1); }, x, y); await sleep(1400); await page.screenshot({ path: path.join(OUT, `${area}-${size}-${night ? 'night' : 'day'}-${x}_${y}.png`) }); }
  await ctx.close();
}));
await browser.close();
