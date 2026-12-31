// Every picture on show in a side area with its box, and the whole area at 2x:
//   node tools/inventory/side-things.mjs DIST OUT docks,yard,spire   then   python3 tools/inventory/side-sheet.py AREA DIR
import puppeteer from 'puppeteer';
import { pathToFileURL } from 'node:url'; import { writeFileSync } from 'node:fs';
const [dist, out, areas] = process.argv.slice(2);
const b = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-dev-shm-usage'] });
await Promise.all(areas.split(',').map(async area => {
  const ctx = await b.createBrowserContext(), p = await ctx.newPage(); await p.setViewport({ width: 1280, height: 896, deviceScaleFactor: 2 });
  await p.evaluateOnNewDocument(() => { localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', testing: true, weather: 'clear', season: 'summer' })); localStorage.setItem('fdeg2.world.quality', '"high"'); });
  await p.goto(pathToFileURL(dist + '/index.html').href); await p.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 90000 });
  const [id, sub] = area.split('-');
  await p.evaluate(id => { window.__world.forceNight = 0; const c = window.__world.city; c.state = 'city'; c.enterZone(window.__zones.find(z => z.id === id), 'north'); }, id);
  await p.waitForFunction(() => window.__world.mode === 'zone' && window.__world.zone?.player, { timeout: 90000 }); await new Promise(r => setTimeout(r, 1500));
  if (sub) { await p.evaluate(() => window.__world.zone.goRoom('inside', 'outside')); await p.waitForFunction(() => window.__world.zone?.room === 'inside' && !window.__world.zone.leaving && !window.__world.hud?.irisClosed, { timeout: 60000 }); await new Promise(r => setTimeout(r, 1500)); }
  await p.evaluate(() => { const st = document.createElement('style'); st.textContent = '#hud,#round{visibility:hidden!important}'; document.head.append(st); const z = window.__world.zone, cam = z.cameras.main; cam.stopFollow(); z.onResize = () => {}; const up = z.L.headroom || 0, W = z.W * 16, H = z.H * 16 + up; cam.removeBounds(); cam.setZoom(Math.min(1280 / W, 896 / H)); cam.centerOn(W / 2, H / 2 - up); window.__world.city.updateDarkness?.(true); z.updateDarkness?.(); z.nightT = 0; });
  await new Promise(r => setTimeout(r, 2500));
  const list = await p.evaluate(() => { const z = window.__world.zone, v = z.cameras.main.worldView, k = 2560 / v.width, seen = {}; for (const o of z.children.list) { if (!o.texture || !o.frame || !o.visible || !o.getBounds || o.alpha < 0.05) continue; const key = o.texture.key; if (/^fx_glow|haze|_lit|lightmap|shadow|skirt|ground_/.test(key)) continue; const r = o.getBounds(); if (r.x > v.right || r.y > v.bottom || r.right < v.x || r.bottom < v.y) continue; const id = key + '|' + o.frame.name; (seen[id] = seen[id] || { key, frame: String(o.frame.name), n: 0, x: Math.round((r.x - v.x) * k), y: Math.round((r.y - v.y) * k), w: Math.round(r.width * k), h: Math.round(r.height * k) }).n++; } return Object.values(seen); });
  await p.screenshot({ path: `${out}/${area}.png` }); writeFileSync(`${out}/${area}.json`, JSON.stringify(list)); console.log(area, list.length); await ctx.close();
}));
await b.close();
