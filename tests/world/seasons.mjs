// Seasons and weather: each season's art is in the atlases (and differs from summer where it should), weather
// follows the setting and the R key, the HUD names the season, the Settings sheet switches both, reduced motion
// stops the flakes, and nothing logs an error. Screenshots of each season go to tests/out/.
//   node tests/world/seasons.mjs [--no-build]
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = path.join(ROOT, 'game/dist/index.html');
const OUT = path.join(ROOT, 'tests/out');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
if (!existsSync(DIST)) { console.error('no build at', DIST); process.exit(1); }
mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
async function open(settings) {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/net::|Failed to load resource|fonts\.g/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.setRequestInterception(true);
  page.on('request', (r) => { const u = r.url(); if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) return r.continue(); return r.respond({ status: 200, body: '' }); });
  await page.evaluateOnNewDocument((s) => { try { localStorage.clear(); if (s) localStorage.setItem('fdeg2.settings', JSON.stringify(s)); } catch (e) {} }, settings);
  await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 20000 });
  await sleep(500);
  // close a first-visit card if one is showing, so screenshots show the street
  await page.evaluate(() => { const r = document.getElementById('round'); if (r && !document.body.classList.contains('rd-sheet-open')) r.style.visibility = 'hidden'; });
  return { page, errors };
}
// in-page: a checksum per atlas, and colour counts inside named tiles/frames
// tile indices for the street-layout tiles (lush lawn, pond edge) from the atlas index
const TILES = JSON.parse(readFileSync(path.join(ROOT, 'game/src/assets/tiles.json'), 'utf8')).tiles;
const XT = { lush: [].concat(TILES.grass_lush ?? [])[0], edge: [].concat(TILES.water_n ?? [])[0] };
const PROBE = (xt) => {
  const w = window.__world, T = w.city.textures;
  const data = (k) => { const c = T.get(k).getSourceImage(); return c.getContext('2d').getImageData(0, 0, c.width, c.height); };
  const sum = (k) => { const d = data(k).data; let h = 2166136261; for (let i = 0; i < d.length; i += 3) { h ^= d[i]; h = Math.imul(h, 16777619); } return h >>> 0; };
  const hex = (d, i) => '#' + [d[i], d[i + 1], d[i + 2]].map(v => v.toString(16).padStart(2, '0')).join('');
  const colours = (k, x0, y0, wd, ht) => { const img = data(k), out = {}; for (let y = y0; y < y0 + ht; y++) for (let x = x0; x < x0 + wd; x++) { const i = (y * img.width + x) * 4; if (img.data[i + 3] !== 255) continue; const c = hex(img.data, i); out[c] = (out[c] || 0) + 1; } return out; };
  const fr = (k, n) => { const f = T.get(k).get(n), D = T.get(k).customData.density || 1; return [f.cutX * D, f.cutY * D, f.cutWidth * D, f.cutHeight * D]; };
  const label = document.querySelector('#hud .clock em')?.textContent || '';
  // the minimap base: the colour at the first plain lawn tile and the first open-water tile (2 px per tile)
  const mini = (() => {
    const b = w.hud?.miniBase; if (!b) return null;
    const g = w.city.city.ground, md = b.getContext('2d').getImageData(0, 0, b.width, b.height);
    const at = (pred) => { for (let y = 0; y < g.length; y++) for (let x = 0; x < g[y].length; x++) if (pred(g[y][x])) { const i = ((y * 2 + 1) * b.width + x * 2) * 4; return hex(md.data, i); } return null; };
    // lawn: the most common colour over every plain lawn tile that no building's block is drawn over (a few carry a one-pixel fleck)
    const under = (x, y) => w.city.lots.some(l => x * 16 + 24 > l.left && x * 16 - 8 < l.left + l.w && y * 16 + 24 > l.top && y * 16 - 8 < l.top + l.h);
    const cnt = {};
    for (let y = 0; y < g.length; y++) for (let x = 0; x < g[y].length; x++) if (g[y][x] === 'grass' && !under(x, y)) for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const c = hex(md.data, ((y * 2 + dy) * b.width + x * 2 + dx) * 4); cnt[c] = (cnt[c] || 0) + 1; }
    const grass = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]?.[0] || null;
    return { season: w.miniSeason, grass, water: at(n => n.startsWith('water')) };
  })();
  return {
    season: w.season, weather: w.weatherNow, art: w.seasonArt,
    sums: { tiles: sum('art_tiles'), props: sum('art_props'), buildings: w.city.lots.filter(l => l.snowParts?.some(x => x.visible)).length },
    flat: w.city.lots.filter(l => l.kind !== 'decor' && !l.vol).map(l => l.id || l.kind),
    grass: colours('art_tiles', 0, 0, 16, 16),
    lush: xt.lush == null ? null : colours('art_tiles', (xt.lush % 16) * 16, Math.floor(xt.lush / 16) * 16, 16, 16),
    edge: xt.edge == null ? null : colours('art_tiles', (xt.edge % 16) * 16, Math.floor(xt.edge / 16) * 16, 16, 16),
    water: colours('art_tiles', (53 % 16) * 16, Math.floor(53 / 16) * 16, 16, 16),
    tree: colours('art_props', ...fr('art_props', 'tree_round')), cherry: colours('art_props', ...fr('art_props', 'tree_round_d')), pine: colours('art_props', ...fr('art_props', 'tree_pine')),
    rain: w.city.rain.emitting, snow: w.city.snow.emitting, fog: w.city.fog.visible, label, mini,
  };
};
const setSeason = (page, s, wx) => page.evaluate((s, wx) => { const w = window.__world; w.forceSeason = s; w.forceWeather = wx; w.city.refreshWeather(); }, s, wx);
const shot = async (page, name) => { await sleep(1800); await page.screenshot({ path: path.join(OUT, `seasons_${name}.png`) }); };
const share = (counts, cols) => { const n = Object.values(counts).reduce((a, b) => a + b, 0) || 1; return cols.reduce((a, c) => a + (counts[c] || 0), 0) / n; };

// ---- one page: switch through every season at run time
{
  const { page, errors } = await open({ season: 'summer', weather: 'clear' });
  const base = await page.evaluate(PROBE, XT);
  check(base.season === 'summer' && base.weather === 'clear', `settings pick summer + clear at load (${base.season}, ${base.weather})`);
  check(base.art.tiles === 'summer' && base.art.props === 'summer' && base.sums.buildings === 0, 'summer uses the art as drawn');
  check(/Summer/.test(base.label), `HUD shows the season (${base.label})`);
  await shot(page, 'summer');
  const seen = {};
  for (const [s, wx] of [['winter', 'snow'], ['fall', 'rain'], ['spring', 'fog'], ['summer', 'clear']]) {
    await setSeason(page, s, wx); await sleep(300);
    const p = await page.evaluate(PROBE, XT); seen[s] = p;
    check(p.season === s && p.weather.startsWith(wx), `${s}: season and weather applied (${p.season}, ${p.weather})`);
    check(p.rain === (wx === 'rain') && p.snow === (wx === 'snow') && p.fog === (wx === 'fog'), `${s}: only the ${wx} effect runs (rain ${p.rain}, snow ${p.snow}, fog ${p.fog})`);
    const MINI_GRASS = { spring: '#5c9a4a', summer: '#4f8a43', fall: '#7f9b48', winter: '#e6e7ec' };
    check(p.mini && p.mini.season === s && p.mini.grass === MINI_GRASS[s], `${s}: the minimap follows the season (lawn ${p.mini?.grass})`);
    if (p.mini?.water) check((p.mini.water === '#b6e1f0') === (s === 'winter'), `${s}: minimap pond ${s === 'winter' ? 'frozen' : 'open'} (${p.mini.water})`);
    if (s !== 'summer') {
      check(p.sums.tiles !== base.sums.tiles && p.sums.props !== base.sums.props, `${s}: tiles and props differ from summer`);
      check((p.sums.buildings >= 15) === (s === 'winter') && (s === 'winter' || !p.sums.buildings), `${s}: ${s === 'winter' ? `${p.sums.buildings} buildings get snow on the roofs` : 'no snow on any roof'}`);
      check(p.flat.length === 0, `every building on the street is a 3D one (${p.flat.join(', ') || 'yes'})`);
      await shot(page, `${s}_${wx}`);
    } else check(JSON.stringify(p.sums) === JSON.stringify(base.sums), 'back to summer restores the original pixels exactly');
  }
  const w = seen.winter, f = seen.fall, sp = seen.spring;
  check(share(w.grass, ['#e6e7ec', '#fbf7ef', '#c4c7d3']) > 0.7, `winter grass is mostly snow (${(share(w.grass, ['#e6e7ec', '#fbf7ef', '#c4c7d3']) * 100).toFixed(0)}%)`);
  check(share(w.grass, ['#2d5e3e', '#6aa84f']) > 0.02, 'winter grass still shows some grass');
  check(!w.water['#3f7cba'], 'winter pond is frozen (no open water colour)');
  if (w.lush) check(share(w.lush, ['#e6e7ec', '#fbf7ef', '#c4c7d3']) > 0.6, 'winter covers the lush lawn patches too');
  if (w.edge) check(!w.edge['#3f7cba'], 'winter freezes the pond edge tiles too');
  // the trees are drawn per season (tools/art/flora.py), so ask what kind of colour they are, not which one
  const part = (counts, ok) => { let n = 0, k = 0; for (const [c, v] of Object.entries(counts)) { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); n += v; if (ok(r, g, b)) k += v; } return k / (n || 1); };
  const snowy = (r, g, b) => Math.min(r, g, b) > 180, green = (r, g, b) => g > r + 8 && g > b, warm = (r, g, b) => r > g + 15 && g >= b - 10 && r > 110, pink = (r, g, b) => r > 170 && r > g + 12 && b > g;
  check(part(w.pine, snowy) > 0.1, 'winter pines carry snow');
  check(part(f.tree, green) < 0.1 && part(f.tree, warm) > 0.4, 'fall round trees turned orange, gold and red');
  check(part(f.pine, green) > 0.3, 'fall pines stay green');
  check(part(sp.cherry, pink) > 0.08, 'spring cherry trees blossom');
  // the R key turns rain on and off (over the Settings pick; a test's forced weather would win, so drop it)
  await setSeason(page, 'summer', null);
  await page.evaluate(() => document.querySelector('canvas').focus());
  await page.keyboard.press('r'); await sleep(200);
  let r = await page.evaluate(PROBE, XT);
  check(r.weather === 'rain' && r.rain, 'R starts rain');
  await page.keyboard.press('r'); await sleep(200);
  r = await page.evaluate(PROBE, XT);
  check(r.weather !== 'rain' && !r.rain, 'R stops it again');
  // reduced motion: no flakes
  await setSeason(page, 'winter', 'snow');
  await page.evaluate(() => { window.__world.reducedMotion = true; window.__world.city.applyMotion(); }); await sleep(300);
  r = await page.evaluate(() => ({ snow: window.__world.city.snow.emitting, alive: window.__world.city.snow.getAliveParticleCount() }));
  check(!r.snow && r.alive === 0, 'reduced motion: no snow particles');
  check(errors.length === 0, `no console errors (${errors.slice(0, 3).join(' | ')})`);
  await page.close();
}

// ---- winter from the Settings sheet, and the calendar default
{
  const { page, errors } = await open(null);
  const month = new Date().getMonth();
  const want = month === 11 || month <= 1 ? 'winter' : month <= 4 ? 'spring' : month <= 7 ? 'summer' : 'fall';
  let p = await page.evaluate(PROBE, XT);
  check(p.season === want, `Auto follows the month (${p.season}, want ${want})`);
  await page.evaluate(() => window.__world.hud.gameMenu.open()); await sleep(150);
  await page.evaluate(() => document.querySelector('.gm-panel [data-a="settings"]').click()); await sleep(300);
  const has = await page.evaluate(() => !!document.querySelector('[data-set="season"][data-v="winter"]') && !!document.querySelector('[data-set="weather"][data-v="snow"]'));
  check(has, 'Settings has Season and Weather choices');
  if (has) {
    await page.evaluate(() => document.querySelector('[data-set="season"][data-v="fall"]').click()); await sleep(200);
    await page.evaluate(() => document.querySelector('[data-set="weather"][data-v="snow"]').click()); await sleep(300);
    p = await page.evaluate(PROBE, XT);
    check(p.season === 'fall' && p.weather.startsWith('snow') && p.snow, `Settings switch season and weather at once (${p.season}, ${p.weather})`);
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('fdeg2.settings') || '{}'));
    check(saved.season === 'fall' && saved.weather === 'snow', 'the choices are saved');
    await page.evaluate(() => { document.querySelector('[data-set="season"][data-v="auto"]').click(); });
    await sleep(100);
    await page.evaluate(() => { document.querySelector('[data-set="weather"][data-v="auto"]').click(); });
    await sleep(200);
    p = await page.evaluate(PROBE, XT);
    check(p.season === want, 'Auto again follows the month');
  }
  check(errors.length === 0, `no console errors (${errors.slice(0, 3).join(' | ')})`);
  await page.close();
}

// ---- a winter page from load, at night, with the holiday touch in December
{
  const { page, errors } = await open({ season: 'winter', weather: 'snow' });
  await page.evaluate(() => { window.__world.forceNight = 0.7; window.__world.city.updateDarkness(true); });
  const p = await page.evaluate(PROBE, XT);
  check(p.art.tiles === 'winter' && p.sums.buildings >= 15, 'winter art from a saved setting at load');
  check(p.art.props === (new Date().getMonth() === 11 ? 'winter_holiday' : 'winter'), `lamp wreaths only in December (${p.art.props})`);
  await shot(page, 'winter_night');
  check(errors.length === 0, `no console errors (${errors.slice(0, 3).join(' | ')})`);
  await page.close();
}
await browser.close();
console.log(fails ? `\n${fails} check(s) failed` : '\nseasons: all checks passed');
process.exit(fails ? 1 : 0);
