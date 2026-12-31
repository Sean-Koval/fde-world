// Close-up pictures of the running game at named spots, for judging art by eye and for before / after pairs.
//   node tools/look.mjs --dist=DIR --out=DIR --shots='[{"id":"bank","lot":"fs-dispute-01","zoom":4},{"id":"pt","at":[512,300],"night":0.75}]'
// shot: id, place (city|park), lot (a building's id, or hq / learn) or at [x,y] world px, dx, dy, zoom (default 4), w, h (viewport),
//       zone (spire|yard|docks|works) with at, zoom, night
//       season, hour, night (0..1), player [x,y] (stand the player there; hidden otherwise), life (keep people and the tram)
import puppeteer from 'puppeteer';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const OUT = path.resolve(arg('out', 'tests/out/look')), DIST = path.resolve(arg('dist', 'game/dist'));
const raw = arg('shots', '[]'), shots = JSON.parse(existsSync(raw) ? readFileSync(raw, 'utf8') : raw);
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
const errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load/.test(m.text())) errors.push(m.text()); });
await page.setRequestInterception(true);
page.on('request', (r) => { const u = r.url(); if (/^(file|data|blob):/.test(u)) return r.continue(); return r.respond({ status: 200, body: '' }); });
await page.evaluateOnNewDocument(() => { try { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ season: 'summer', weather: 'clear' })); localStorage.setItem('fdeg2.world.quality', 'high'); } catch (e) {} });
await page.setViewport({ width: 900, height: 640 });
await page.goto(pathToFileURL(path.join(DIST, 'index.html')).href, { waitUntil: 'load' });
await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 30000 });
await sleep(500);
let place = 'city';
// a side zone, the whole of it: {"id":"w","zone":"works","night":0.75,"zoom":2}
const zoneShot = async (s) => {
  await page.setViewport({ width: s.w || 1300, height: s.h || 900 });
  if (place !== 'z:' + s.zone) {
    if (place.startsWith('z:')) { await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 30000 }); await sleep(500); }
    await page.evaluate((id) => { const w = window.__world; w.forceSeason = 'summer'; w.city.enterZone({ id }, 'north'); }, s.zone);
    await page.waitForFunction(() => window.__world.mode === 'zone' && window.__world.zone?.player && !window.__world.hud?.irisClosed, { timeout: 20000 }); await sleep(700); place = 'z:' + s.zone;
  }
  await page.evaluate(async (s) => {
    const w = window.__world, z = w.zone, cam = z.cameras.main; w.forceNight = s.night || 0; w.forceHour = s.hour ?? null; w.city.updateDarkness?.(true); w.darkness = s.night || 0; z.updateDarkness?.(); z.darkT = 1e9;
    document.querySelectorAll('#hud, .hud, #minimap, #joy, .rd-pill').forEach(e => { e.style.visibility = 'hidden'; });
    cam.stopFollow(); cam.removeBounds(); cam.setZoom(s.zoom || 2); if (s.at) cam.centerOn(s.at[0], s.at[1]); if (s.player) z.player.body.reset(...s.player);
    await new Promise(r => setTimeout(r, 900)); if (s.at) cam.centerOn(s.at[0], s.at[1]); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  }, s);
  await page.screenshot({ path: path.join(OUT, s.id + '.png') }); console.log(s.id, s.zone);
};
for (const s of shots) {
  if (s.zone) { await zoneShot(s); continue; }
  const want = s.place || 'city';
  if (want !== place) {
    await page.evaluate((p) => window.__world.city.switchPlace(p, { hq: true }), want);
    await page.waitForFunction((p) => window.__world.city?.place === p && window.__world.mode === 'city', { timeout: 15000 }, want); await sleep(600); place = want;
  }
  await page.setViewport({ width: s.w || 900, height: s.h || 640 }); await sleep(150);
  const info = await page.evaluate(async (s) => {
    const w = window.__world, c = w.city, cam = c.cameras.main;
    w.forceSeason = s.season || 'summer'; w.forceWeather = 'clear'; w.forceNight = s.night || 0; w.forceHour = s.hour ?? null; c.refreshWeather(); c.updateDarkness(true);
    document.querySelectorAll('#hud, .hud, #minimap, #joy, .rd-pill').forEach(e => { e.style.visibility = s.hud ? '' : 'hidden'; });
    cam.stopFollow(); cam.setZoom(s.zoom || 4);
    let [x, y] = s.at || [0, 0];
    if (s.lot) { const l = c.lots.find(l => l.id === s.lot || l.kind === s.lot); x = l.left + l.w / 2; y = l.top + l.h / 2 + 8; }
    x += s.dx || 0; y += s.dy || 0;
    cam.centerOn(x, y);
    const p = c.player; if (s.player) { p.body.reset(s.player[0], s.player[1]); p.setVisible(true); } else { p.body.reset(8, 8); p.setVisible(false); }
    if (!s.life) { for (const q of c.peds?.list || []) for (const v of Object.values(q)) if (v && v.setVisible && v.scene === c) v.setVisible(false); for (const o of c.tram?.parts?.() || []) o.setVisible(false); }
    c.marker?.setVisible(!!s.life);
    cam.centerOn(x, y);
    await new Promise(r => setTimeout(r, 350));
    cam.centerOn(x, y);
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    return [Math.round(x), Math.round(y)];
  }, s);
  await page.screenshot({ path: path.join(OUT, s.id + '.png') });
  console.log(s.id, info.join(','));
}
if (errors.length) console.log('page errors:', errors.slice(0, 6));
await browser.close();
