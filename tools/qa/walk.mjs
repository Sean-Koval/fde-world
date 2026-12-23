// One side area at player height: the camera as a player has it, standing at the tiles you name.
//   node tools/qa/walk.mjs --zone=spire --at=20.5,26;20.5,12 --out=DIR [--floor=7] [--size=desk,phone] [--night=0,1] [--season=summer] [--hud=1] [--perf=1] [--calm=1]
import puppeteer from 'puppeteer';
import { mkdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || `--${k}=${d}`).slice(k.length + 3);
const DIST = path.resolve(arg('dist', 'game/dist'), 'index.html'), OUT = path.resolve(arg('out', 'tests/out/walk'));
const zone = arg('zone', 'spire'), at = arg('at', '20.5,26').split(';').map(p => p.split(',').map(Number)), tag = arg('tag', zone), floors = arg('floor', '0').split(',').map(Number), hud = arg('hud', '0') === '1', save = arg('save', '');
mkdirSync(OUT, { recursive: true });
const SIZES = { desk: { width: 1280, height: 800 }, phone: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } };
const jobs = []; for (const f of floors) for (const s of arg('size', 'desk').split(',')) for (const n of arg('night', '0').split(',').map(Number)) for (const se of arg('season', 'summer').split(',')) jobs.push([f, s, n, se]);
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-component-update', '--disable-background-networking', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
async function run([floor, size, night, season]) {
  const ctx = await browser.createBrowserContext(), page = await ctx.newPage(); await page.setViewport(SIZES[size]);
  page.on('pageerror', e => console.log('page error', e.message)); page.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load/.test(m.text())) console.log('console', m.text()); });
  await page.setRequestInterception(true); page.on('request', r => /^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' }));
  await page.evaluateOnNewDocument((season, save, calm) => { try { localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', season, weather: 'clear', testing: true, ...(calm ? { calm: true, motion: false } : {}) })); if (save) for (const [k, v] of Object.entries(JSON.parse(save))) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v)); } catch (e) {} }, season, save, arg('calm', '0') === '1');
  await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 60000 });
  await page.evaluate((id, n, floor) => { const w = window.__world; w.forceNight = n ? 0.75 : 0; w.forceWeather = 'clear'; const c = w.city; c.updateDarkness?.(true); c.state = 'city'; c.enterZone(window.__zones.find(z => z.id === id), 'north'); }, zone, night, floor);
  await page.waitForFunction(() => window.__world.mode === 'zone' && window.__world.zone?.player, { timeout: 30000, polling: 100 }); await sleep(900);
  if (floor) { await page.evaluate(f => window.__bus.emit('zone:goto', { id: 'spire', floor: f, from: 'lift' }), floor); await sleep(1800); }
  if (!hud) await page.evaluate(() => { const st = document.createElement('style'); st.textContent = '#hud,#round{visibility:hidden!important}'; document.head.append(st); });
  for (const [i, [x, y]] of at.entries()) {
    await page.evaluate((x, y) => { const z = window.__world.zone; z.target = null; z.player.body.reset(x * 16, y * 16); z.leaving = false; z.arriveT = 5; const cam = z.cameras.main; cam.setLerp(1, 1); setTimeout(() => z.applyMotion?.(), 600); }, x, y);
    await sleep(arg('perf', '0') === '1' ? 1500 : 1300);
    if (arg('perf', '0') === '1') { const r = await page.evaluate(() => new Promise(res => { const g = []; let l = performance.now(); const f = () => { const n = performance.now(); g.push(n - l); l = n; if (g.length < 90) requestAnimationFrame(f); else { g.sort((a, b) => a - b); res([g.reduce((a, b) => a + b) / g.length, g[85]]); } }; requestAnimationFrame(f); })); console.log(`${tag} ${floor || ''} ${size} n${night} at ${x},${y}: ${r.map(v => v.toFixed(1)).join(' p95 ')} ms`); }
    await page.screenshot({ path: path.join(OUT, `${tag}${floor ? '-' + floor : ''}-${size}-${night ? 'night' : 'day'}-${season}-${i}.png`) });
  }
  await ctx.close();
}
const lanes = arg('perf', '0') === '1' ? 1 : 3;
await Promise.all(Array.from({ length: lanes }, async () => { while (jobs.length) { const j = jobs.shift(); try { await run(j); } catch (e) { console.log('failed', j.join(' '), e.message); } } }));
await browser.close();
