// Everything drawn in the game, counted from the running page: for each place, every texture and frame on show, how
// often, and how many art pixels it has per world unit (1 = the old art, 2 = the new). Anything still at 1 beside new
// art shows up here, and so does anything no thread's inventory names.
//   node tools/qa/census.mjs --dist=DIR --out=FILE.json [--places=city,park,spire,yard,docks,works,rooms,offices] [--md=FILE.md]
import puppeteer from 'puppeteer';
import { writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || `--${k}=${d}`).slice(k.length + 3);
const PLACES = arg('places', 'city,park,spire,yard,docks,works,offices').split(',');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const url = pathToFileURL(path.resolve(arg('dist', 'game/dist'), 'index.html')).href, out = {};
async function open() {
  const ctx = await browser.createBrowserContext(), page = await ctx.newPage(); await page.setViewport({ width: 900, height: 600 });
  await page.setRequestInterception(true); page.on('request', r => (/^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' })));
  await page.evaluateOnNewDocument(() => { try { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', season: 'summer', weather: 'clear', fast: true })); localStorage.setItem('fdeg2.pro', JSON.stringify({ tier: 5, hist: [], seen: true })); } catch (e) {} });
  await page.goto(url, { waitUntil: 'load' }); await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 60000 }); await sleep(800);
  return page;
}
const take = (page, name) => page.evaluate(() => {
  const w = window.__world, g = w.game, seen = {};
  const add = (kind, key, frame, o, dens) => { const k = `${key}|${frame}`; const e = (seen[k] = seen[k] || { kind, key, frame, n: 0, density: dens, w: Math.round(o.displayWidth || 0), h: Math.round(o.displayHeight || 0), depth: Math.round(o.depth || 0) }); e.n++; };
  const walk = (o, sx) => {
    if (!o || o.visible === false) return;
    if (o.list && Array.isArray(o.list)) for (const c of o.list) walk(c, sx * Math.abs(o.scaleX || 1));
    if (o.type === 'Graphics') return add('graphics', '(drawn shapes)', String(Math.round((o.depth || 0) / 100) * 100), o, null);
    if (o.type === 'TilemapLayer') return add('tiles', o.tileset?.[0]?.name || 'tiles', o.layer?.name || '', o, +(1 / (sx * Math.abs(o.scaleX || 1))).toFixed(2));
    if (o.type === 'Text' || o.type === 'BitmapText') return add('text', o.type, String(o.text || '').slice(0, 24), o, null);
    if (o.type === 'ParticleEmitter') return add('particles', o.texture?.key || '?', '', o, null);
    if (o.texture && o.frame) add(o.type.toLowerCase(), o.texture.key.replace(/_[0-9a-f]{6,}$/, '_*'), String(o.frame.name).replace(/^__BASE$/, ''), o, +(1 / (sx * Math.abs(o.scaleX || 1))).toFixed(2));
  };
  for (const s of g.scene.getScenes(true)) for (const o of s.children.list) walk(o, 1);
  return Object.values(seen);
}).then(r => { out[name] = r; console.log(name, r.length, 'things, still 1x:', r.filter(x => x.density != null && x.density < 1.5).length); });
const jobs = [];
const mode = (page, m, p) => page.waitForFunction((m, p) => window.__world.mode === m && (!p || window.__world.city?.place === p) && !window.__world.hud?.irisClosed, { timeout: 30000, polling: 100 }, m, p || null);
for (const p of PLACES) {
  if (p === 'city') jobs.push(async () => { const g = await open(); await take(g, 'city'); await g.close(); });
  else if (p === 'park') jobs.push(async () => { const g = await open(); await g.evaluate(() => window.__world.city.switchPlace('park', { tram: true })); await mode(g, 'city', 'park'); await sleep(1200); await take(g, 'park'); await g.close(); });
  else if (['spire', 'yard', 'docks', 'works'].includes(p)) jobs.push(async () => { const g = await open(); await g.evaluate(id => { const c = window.__world.city; c.state = 'city'; c.enterZone(window.__zones.find(z => z.id === id), 'north'); }, p); await mode(g, 'zone'); await sleep(1200); await take(g, p); await g.close(); });
  else if (p === 'offices') for (const id of ['fs-onboard-01', 'hc-refill-01', 'lg-dispatch-01', 'rt-returns-01']) jobs.push(async () => { const g = await open(); await g.evaluate(id => window.__bus.emit('world:enter', { scenarioId: id }), id); await g.waitForFunction(() => window.__world.mode === 'office', { timeout: 30000 }); await sleep(3500); await take(g, 'office ' + id); await g.close(); });
}
await Promise.all([0, 1, 2].map(async () => { while (jobs.length) await jobs.shift()().catch(e => console.log('failed:', e.message)); }));
await browser.close();
writeFileSync(arg('out', 'census.json'), JSON.stringify(out));
if (arg('md', '')) {
  const L = ['# Everything drawn, place by place (from the running game)', ''];
  for (const [p, r] of Object.entries(out)) { L.push(`## ${p}`, '| texture | frame | shown | size | art px per unit |', '|---|---|---|---|---|'); for (const x of r.filter(x => x.kind !== 'text').sort((a, b) => (a.key + a.frame).localeCompare(b.key + b.frame))) L.push(`| ${x.key} | ${x.frame} | ${x.n} | ${x.w}x${x.h} | ${x.density ?? ''} |`); L.push(''); }
  writeFileSync(arg('md', ''), L.join('\n'));
}
