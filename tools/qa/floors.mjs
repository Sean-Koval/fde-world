// The Spire's floors, each pictured whole, one after another in one page (fast), and sheets of them.
//   node tools/qa/floors.mjs --floors=1-60 --out=DIR [--dark=0] [--season=summer] [--top=60] [--dist=DIR]
import puppeteer from 'puppeteer';
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || `--${k}=${d}`).slice(k.length + 3);
const DIST = path.resolve(arg('dist', 'game/dist'), 'index.html'), OUT = path.resolve(arg('out', 'tests/out/floors')), dark = +arg('dark', '0');
const floors = arg('floors', '1-60').split(',').flatMap(s => { const [a, b] = s.split('-').map(Number); return b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a]; });
mkdirSync(OUT, { recursive: true });
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-component-update', '--disable-background-networking', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const lane = async list => {
  const ctx = await browser.createBrowserContext(), page = await ctx.newPage(); await page.setViewport({ width: 768, height: 512 });
  page.on('pageerror', e => console.log('page error', e.message)); page.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load/.test(m.text())) console.log('console', m.text()); });
  await page.setRequestInterception(true); page.on('request', r => /^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' }));
  await page.evaluateOnNewDocument((season, top) => { try { localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', season, weather: 'clear', testing: true })); localStorage.setItem('fdeg2.world.quality', '"low"'); localStorage.setItem('fdeg2.tower', JSON.stringify({ top, tries: {}, best: {}, run: null })); } catch (e) {} }, arg('season', 'summer'), +arg('top', '60'));
  await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 120000 });
  await page.evaluate(d => { const w = window.__world; w.forceNight = d; w.forceWeather = 'clear'; const c = w.city; c.updateDarkness?.(true); c.state = 'city'; const st = document.createElement('style'); st.textContent = '#hud,#round,#speech{visibility:hidden!important}'; document.head.append(st); c.enterZone(window.__zones.find(z => z.id === 'spire'), 'north'); }, dark);
  await page.waitForFunction(() => window.__world.mode === 'zone' && window.__world.zone?.player, { timeout: 60000, polling: 100 });
  await new Promise(r => setTimeout(r, 1200));
  for (const n of list) {
    await page.evaluate(n => window.__bus.emit('zone:goto', { id: 'spire', floor: n, from: 'lift' }), n);
    await page.waitForFunction(n => window.__world.mode === 'zone' && window.__world.zone?.floor === n && window.__world.zone.player && !window.__world.hud?.irisClosed, { timeout: 60000, polling: 60 }, n);
    await page.evaluate(() => { const z = window.__world.zone, cam = z.cameras.main; cam.stopFollow(); z.updateDarkness?.(); z.onResize = () => {}; cam.removeBounds(); cam.setZoom(z.scale.gameSize.width / 384); cam.centerOn(192, 128); });
    await new Promise(r => setTimeout(r, 650));
    await page.screenshot({ path: path.join(OUT, `f${String(n).padStart(2, '0')}.png`) });
  }
  await ctx.close();
};
const k = Math.min(3, Math.ceil(floors.length / 6));
await Promise.all(Array.from({ length: k }, (_, i) => lane(floors.filter((_, j) => j % k === i)).catch(e => console.log('failed', e.message))));
await browser.close();
