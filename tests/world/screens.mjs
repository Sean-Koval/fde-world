// Screenshot checks for the city, in every season by day and in winter at night.
//  1. Signs stay clear: each business sign is drawn twice, once with the whole street and once with only the ground,
//     its own building and the sign. The pixels inside the sign must match, so no lamp, tree, bench, roof, district
//     sign or other building ever draws over a business sign again.
//  2. Golden views: three fixed views of the street are compared with the pictures in tests/golden/. People, the tram,
//     weather and the player are hidden and animations held still, so the pictures repeat exactly. A change to the
//     art or layout shows up here on purpose: look at the pictures in tests/out/screens/, and if the change is
//     wanted, run with --update to save new goldens.
//   node tests/world/screens.mjs [--no-build] [--update]
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = path.join(ROOT, 'game/dist/index.html');
const GOLD = path.join(ROOT, 'tests/golden');
const OUT = path.join(ROOT, 'tests/out/screens');
const UPDATE = process.argv.includes('--update');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
if (!existsSync(DIST)) { console.error('no build at', DIST); process.exit(1); }
mkdirSync(OUT, { recursive: true }); mkdirSync(GOLD, { recursive: true });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };

// a pixel counts as changed when any channel moves by more than this; a view fails when more than MAX_SHARE of its
// pixels change (room for tiny GPU rounding, none for a moved prop or a new colour)
const PIX_TOL = 24, MAX_SHARE = 0.002;
const VIEWS = [
  { id: 'downtown', at: [0.5, 0.5] },
  { id: 'park', at: [0.78, 0.36] },
  { id: 'west', at: [0.2, 0.7] },
];
const RUNS = [
  { id: 'summer', season: 'summer', night: 0 },
  { id: 'spring', season: 'spring', night: 0 },
  { id: 'fall', season: 'fall', night: 0 },
  { id: 'winter', season: 'winter', night: 0 },
  { id: 'winter_night', season: 'winter', night: 0.7 },
];

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 960, height: 600, deviceScaleFactor: 1 });
const errors = [];
page.on('console', (m) => { if (m.type() === 'error' && !/net::|Failed to load resource|fonts\.g/.test(m.text())) errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.setRequestInterception(true);
page.on('request', (r) => { const u = r.url(); if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) return r.continue(); return r.respond({ status: 200, body: '' }); });
await page.evaluateOnNewDocument(() => { try { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ season: 'summer', weather: 'clear' })); } catch (e) {} });
await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 20000 });
// One step further out, so that the picture is one canvas pixel per CSS pixel on a computer with no graphics card too.
await page.evaluate(() => { const c = window.__world.city; c.zoomSteps = -1; c.onResize(); });
await sleep(800);

// In-page helpers, installed once.
await page.evaluate(() => {
  const w = window.__world, city = w.city, game = city.game, cam = city.cameras.main;
  const H = (window.__shots = {});
  // Anything that moves on its own (people, cars, birds, the bobbing arrow) is found by watching for a moment.
  H.findMovers = async () => {
    const list = city.children.list;
    const before = new Map(list.map(o => [o, [o.x, o.y]]));
    await new Promise(r => setTimeout(r, 600));
    const movers = new Set();
    for (const o of city.children.list) {
      const b = before.get(o);
      if (!b || b[0] !== o.x || b[1] !== o.y) movers.add(o);
      if (o.type === 'ParticleEmitter') movers.add(o);
      if (/^(pigeon|sparrow)_/.test(o.frame?.name || '')) movers.add(o); // a flock lands where it likes, and may be standing still just now
    }
    for (const o of [city.player, city.marker, city.target, city.fog, ...(city.birds || [])]) if (o) movers.add(o);
    for (const p of city.peds?.list || []) for (const v of Object.values(p)) if (v && v.setVisible && v.scene === city) movers.add(v);
    for (const v of city.tram?.parts() || []) movers.add(v);
    return movers;
  };
  // The clock is stopped, so the night and the moving water are put where the camera now looks by hand.
  H.settle = () => { cam.preRender(); city.night.follow(cam.worldView); city.sea?.update(cam.worldView, { rain: 0 }); };
  H.setup = async (season, night) => {
    if (city.scene.isPaused()) city.scene.resume();
    w.forceSeason = season; w.forceWeather = 'clear'; w.forceNight = night;
    city.refreshWeather(); city.updateDarkness(true);
    city.cameras.main.stopFollow();
    await new Promise(r => setTimeout(r, 300));
    H.movers = await H.findMovers();
    H.still = w.reducedMotion; w.reducedMotion = true; // no wind in the leaves, and the water at one fixed moment
    H.shown = new Map();
    for (const o of H.movers) { H.shown.set(o, o.visible); o.setVisible?.(false); }
    await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))); // lights that blink go steady
    for (const o of H.movers) o.setVisible?.(false); // (the tram's lights came on again meanwhile)
    // hold every animation on its first frame, then stop the clock
    for (const o of city.children.list) if (o.anims?.currentAnim) o.anims.pause(o.anims.currentAnim.frames[0]);
    city.updateDarkness(true);
    city.scene.pause();
  };
  H.teardown = () => { w.reducedMotion = H.still; for (const [o, v] of H.shown || []) o.setVisible?.(v); H.shown = null; if (city.scene.isPaused()) city.scene.resume(); };
  // grab a rectangle of the game canvas (canvas pixels) after the next render
  H.grab = (x, y, wd, ht) => new Promise((res) => {
    game.renderer.snapshotArea(Math.round(x), Math.round(y), Math.round(wd), Math.round(ht), (img) => {
      const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
      const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0);
      res(c);
    });
  });
  const k = () => game.canvas.width / game.scale.width;
  const toCanvas = (b) => { const v = cam.worldView, z = cam.zoom * k(); return { x: (b.x - v.x) * z, y: (b.y - v.y) * z, w: b.w * z, h: b.h * z }; };
  const tick = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  const diff = (a, b) => {
    const da = a.getContext('2d').getImageData(0, 0, a.width, a.height).data, db = b.getContext('2d').getImageData(0, 0, b.width, b.height).data;
    let n = 0; for (let i = 0; i < da.length; i += 4) if (Math.abs(da[i] - db[i]) > 24 || Math.abs(da[i + 1] - db[i + 1]) > 24 || Math.abs(da[i + 2] - db[i + 2]) > 24) n++;
    return n;
  };
  const name = (o) => (o.texture?.key || o.type) + (o.frame?.name && o.frame.name !== '__BASE' ? ':' + o.frame.name : '');
  // 1. every business sign, with and without the rest of the street
  H.signs = async () => {
    const out = [];
    const ground = city.children.list.filter(o => o.type === 'TilemapLayer');
    for (const lot of city.lots) {
      if (!lot.signBox) continue;                  // a 3D building has its name painted on it: signBox says where
      const b = lot.signBox, own = [lot.img, lot.sign, lot.badge, lot.lit, ...(lot.parts || []), ...(lot.litParts || []), ...(lot.snowParts || [])].filter(Boolean);
      const at = lot.sign ? lot.sign.depth : lot.depth;
      cam.centerOn(b.x + b.w / 2, b.y + b.h / 2); H.settle(); await tick();
      const r = toCanvas(b);
      const full = await H.grab(r.x, r.y, r.w, r.h);
      const keep = new Set([...ground, ...own, city.night].filter(Boolean));
      const hidden = [];
      for (const o of city.children.list) if (!keep.has(o) && o.visible) { hidden.push(o); o.setVisible(false); }
      await tick();
      const alone = await H.grab(r.x, r.y, r.w, r.h);
      for (const o of hidden) o.setVisible(true);
      const n = diff(full, alone);
      // name what draws over the sign, for the failure message
      const over = n ? hidden.filter(o => {
        if (!o.getBounds || (o.depth ?? 0) < at) return false;
        const g = o.getBounds(); return g.x < b.x + b.w && g.right > b.x && g.y < b.y + b.h && g.bottom > b.y;
      }).map(name) : [];
      out.push({ id: lot.id || lot.kind, n, over });
    }
    return out;
  };
  // 2. a fixed view of the street, as a PNG data URL
  H.view = async (fx, fy) => {
    cam.setZoom(2); { const bd = cam.getBounds(); cam.centerOn(bd.x + fx * bd.width, bd.y + fy * bd.height); }; H.settle(); await tick();
    const c = await H.grab(0, 0, game.canvas.width, game.canvas.height);
    return c.toDataURL('image/png');
  };
  // compare two PNG data URLs; also returns a picture with the changed pixels in magenta
  H.compare = async (aUrl, bUrl) => {
    const load = (u) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = u; });
    const [a, b] = await Promise.all([load(aUrl), load(bUrl)]);
    if (a.width !== b.width || a.height !== b.height) return { size: `${a.width}x${a.height} vs ${b.width}x${b.height}` };
    const ca = document.createElement('canvas'); ca.width = a.width; ca.height = a.height; const xa = ca.getContext('2d'); xa.drawImage(a, 0, 0);
    const cb = document.createElement('canvas'); cb.width = b.width; cb.height = b.height; cb.getContext('2d').drawImage(b, 0, 0);
    const da = xa.getImageData(0, 0, a.width, a.height), db = cb.getContext('2d').getImageData(0, 0, b.width, b.height).data;
    let n = 0;
    for (let i = 0; i < da.data.length; i += 4) {
      const ch = Math.abs(da.data[i] - db[i]) > 24 || Math.abs(da.data[i + 1] - db[i + 1]) > 24 || Math.abs(da.data[i + 2] - db[i + 2]) > 24;
      if (ch) { n++; da.data[i] = 255; da.data[i + 1] = 0; da.data[i + 2] = 255; }
      else { const g = (da.data[i] + da.data[i + 1] + da.data[i + 2]) / 6; da.data[i] = da.data[i + 1] = da.data[i + 2] = g; }
    }
    xa.putImageData(da, 0, 0);
    return { n, total: a.width * a.height, diff: ca.toDataURL('image/png') };
  };
});

const STALE = existsSync(path.join(GOLD, 'STALE')); // the art is being redrawn: report changes, don't fail on them
const png = (dataUrl) => Buffer.from(dataUrl.split(',')[1], 'base64');
for (const run of RUNS) {
  await page.evaluate((s, n) => window.__shots.setup(s, n), run.season, run.night);
  const signs = await page.evaluate(() => window.__shots.signs());
  const bad = signs.filter(s => s.n > 0);
  if (run.id === 'summer') {
    // the check must catch a real overlap: stand a tree on the first sign and expect exactly that sign to fail
    const caught = await page.evaluate(async () => {
      const city = window.__world.city, lot = city.lots.find(l => l.signBox), b = lot.signBox;
      const f = city.textures.get('art_props').has('tree_round') ? ['art_props', 'tree_round'] : null;
      const t = f ? city.add.image(b.x + b.w / 2, b.y + b.h + 4, ...f).setOrigin(0.5, 1).setDepth((lot.sign || lot).depth + 40) : null;
      const r = t ? await window.__shots.signs() : [];
      t?.destroy();
      return { id: lot.id || lot.kind, bad: r.filter(x => x.n > 0).map(x => x.id + ' under ' + x.over.join(',')) };
    });
    check(caught.bad.length === 1 && caught.bad[0].startsWith(caught.id) && /tree_round/.test(caught.bad[0]), `self-check: a tree stood on the ${caught.id} sign is caught (${caught.bad.join('; ')})`);
  }
  check(signs.length >= 15 && bad.length === 0, `${run.id}: ${signs.length} business signs, none drawn over${bad.length ? ': ' + bad.map(b => `${b.id} (${b.n} px${b.over.length ? ', under ' + b.over.join(', ') : ''})`).join('; ') : ''}`);
  for (const v of VIEWS) {
    const shot = await page.evaluate((x, y) => window.__shots.view(x, y), v.at[0], v.at[1]);
    const file = `city_${run.id}_${v.id}.png`;
    writeFileSync(path.join(OUT, file), png(shot));
    const gold = path.join(GOLD, file);
    if (UPDATE || !existsSync(gold)) { writeFileSync(gold, png(shot)); console.log(`saved ${UPDATE ? 'new' : 'first'} golden ${file}`); continue; }
    const r = await page.evaluate((a, b) => window.__shots.compare(a, b), shot, 'data:image/png;base64,' + readFileSync(gold).toString('base64'));
    if (r.size) { if (STALE) { console.log(`note  ${run.id} ${v.id}: picture size changed (${r.size}); goldens are stale during the rebuild`); continue; } check(false, `${run.id} ${v.id}: picture size changed (${r.size}); run with --update if that is wanted`); continue; }
    const share = r.n / r.total;
    if (share > MAX_SHARE) writeFileSync(path.join(OUT, `diff_${file}`), png(r.diff));
    if (STALE && share > MAX_SHARE) { console.log(`note  ${run.id} ${v.id}: ${(share * 100).toFixed(1)}% of pixels changed; goldens are stale during the rebuild`); continue; }
    check(share <= MAX_SHARE, `${run.id} ${v.id}: matches the golden picture (${(share * 100).toFixed(2)}% of pixels changed${share > MAX_SHARE ? `; see tests/out/screens/diff_${file}, and run with --update if the change is wanted` : ''})`);
  }
  await page.evaluate(() => window.__shots.teardown());
}
check(errors.length === 0, `no console errors (${errors.slice(0, 3).join(' | ')})`);
await browser.close();
console.log(fails ? `\nscreens: ${fails} check(s) failed` : '\nscreens: all checks passed');
process.exit(fails ? 1 : 0);
