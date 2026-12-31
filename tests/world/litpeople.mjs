// Light stays behind people. After dark, whoever stands in front of a lit door, a window or a lamp is drawn over its
// glow, never under it (world/lit.js). Checked where light really falls: the picture is drawn with the glow and without
// it, the brightest spots are found, and someone (you, and a passer-by) stands with their head in each of them. Not one
// pixel of them may change when the glow is switched on.
//   node tests/world/litpeople.mjs [--no-build] [--canvas] [--only=city,docks]
//   --canvas: as on a computer whose browser has no WebGL
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), DIST = path.join(ROOT, 'game/dist/index.html');
const arg = (n, d) => process.argv.find(a => a.startsWith(`--${n}=`))?.split('=')[1] ?? d, CANVAS = process.argv.includes('--canvas');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
const sleep = (ms) => new Promise(r => setTimeout(r, ms)), PLACES = arg('only', 'city,park,docks,yard,spire,works').split(','), AT_ONCE = 2;
let fails = 0; const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'] });

// runs in the page, with the game's clock stopped, so two pictures differ only by what we switch
const look = () => {
  const LIT = 40, BODY = 41, w = window.__world, g = w.game, r = g.renderer, S = g.scene.getScenes(true).find(s => s.player?.active && s.night), cam = S.cameras.main;
  g.loop.sleep(); cam.stopFollow(); cam.removeBounds();
  const W = r.width, H = r.height;
  const draw = () => { r.preRender(); g.scene.render(r); r.postRender(); };
  const read = (x, y, a, b) => { // canvas px from the top left
    if (r.gl) { const d = new Uint8Array(a * b * 4); r.gl.readPixels(x, H - y - b, a, b, r.gl.RGBA, r.gl.UNSIGNED_BYTE, d); return d; }
    return r.gameContext.getImageData(x, y, a, b).data;
  };
  const lights = () => S.children.list.filter(o => o.blendMode === LIT);
  const off = () => { const l = lights().filter(o => o.visible); for (const o of l) o.visible = false; return () => l.forEach(o => { o.visible = true; }); };
  const go = (x, y) => { cam.centerOn(x, y); cam.preRender(); S.night.follow(cam.worldView); };
  const z = cam.zoom, B = S.night.bounds || { x: 0, y: 0, w: S.physics.world.bounds.width, h: S.physics.world.bounds.height };
  for (const p of S.litPeople) p.setVisible(false);
  for (const o of S.children.list) if (o.type === 'Graphics' && o.depth > 8000 && o.blendMode !== LIT) o.setVisible(false); // chimney smoke may drift past, and light does show through that
  // where the glow is: look at the place a screen at a time
  const spots = [], vw = W / z, vh = H / z, CELL = 12;
  for (let y = vh / 2; y < B.h + vh / 2; y += vh) for (let x = vw / 2; x < B.w + vw / 2; x += vw) {
    go(x, y); draw(); const a = read(0, 0, W, H), on = off(); draw(); const b = read(0, 0, W, H); on(); const v = cam.worldView;
    for (let cy = 0; cy + CELL <= vh; cy += CELL) for (let cx = 0; cx + CELL <= vw; cx += CELL) {
      let n = 0; for (let j = 1; j < 4; j++) for (let i = 1; i < 4; i++) { const px = Math.round((cx + i * CELL / 4) * z), py0 = Math.round((cy + j * CELL / 4) * z), k = ((r.gl ? H - 1 - py0 : py0) * W + px) * 4; n += a[k] + a[k + 1] + a[k + 2] - b[k] - b[k + 1] - b[k + 2]; }
      if (n / 9 > 60) spots.push({ x: v.x + cx + CELL / 2, y: v.y + cy + CELL / 2, n: n / 9 });
    }
  }
  spots.sort((p, q) => q.n - p.n); const at = []; for (const s of spots) if (at.length < 16 && !at.some(q => Math.hypot(q.x - s.x, q.y - s.y) < 40)) at.push(s);
  const others = [...S.litPeople].filter(p => p !== S.player && p.depth < 8000), res = { found: spots.length, tried: 0, seen: 0, over: [], others: 0, bodies: [...S.litPeople].every(p => p.blendMode === BODY) };
  at.forEach((s, i) => {
    const who = i % 2 && others.length ? others[i % others.length] : S.player; if (who !== S.player) res.others++;
    const old = [who.x, who.y, who.depth, who.alpha]; who.setPosition(s.x, s.y + 20).setDepth(7990).setAlpha(1); // in front of every wall and post
    go(s.x, s.y);
    // from the shins up: the soft shadow at the feet is part of the ground
    const v = cam.worldView, a = Math.round(20 * z), b = Math.round(30 * z), x = Math.round((who.x - v.x) * z - a / 2), y = Math.round((who.y - v.y - 34) * z), px = (vis) => { who.setVisible(vis); draw(); return read(x, y, a, b); };
    const lit = px(true), glow = px(false), on = off(), plain = px(true), bare = px(false); on(); who.setPosition(old[0], old[1]).setDepth(old[2]).setAlpha(old[3]);
    let mine = 0, over = 0, worst = 0, would = 0;
    for (let k = 0; k < lit.length; k += 4) {
      const d = (p, q) => Math.abs(p[k] - q[k]) + Math.abs(p[k + 1] - q[k + 1]) + Math.abs(p[k + 2] - q[k + 2]);
      if (d(plain, bare) < 12) continue; mine++; if (d(glow, bare) > 40) would++; const e = d(lit, plain); if (e > 12) { over++; worst = Math.max(worst, e); }
    }
    if (mine < 60) return; res.tried++; if (would > 40) res.seen++;
    if (over > mine * 0.01) res.over.push(`${who.texture.key.slice(0, 18)} at ${Math.round(who.x)},${Math.round(who.y)} spot ${Math.round(s.x)},${Math.round(s.y)}: ${over} of ${mine} px, by up to ${worst}`);
  });
  g.loop.wake(); return res;
};
async function run(place) {
  const page = await (await browser.createBrowserContext()).newPage(); await page.setViewport({ width: 800, height: 560 }); const errors = [];
  page.on('pageerror', e => errors.push(String(e))); page.on('console', m => m.type() === 'error' && !/net::|Failed to load/.test(m.text()) && errors.push(m.text()));
  await page.setRequestInterception(true); page.on('request', q => /^(file|data|blob):/.test(q.url()) ? q.continue() : q.respond({ status: 200, body: '' }));
  await page.evaluateOnNewDocument((canvas) => {
    localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ season: 'summer', weather: 'clear' }));
    if (canvas) { const get = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : get.call(this, k, ...a); }; }
  }, CANVAS);
  await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 60000 });
  await page.evaluate(() => { window.__world.forceNight = 0.78; window.__world.city.updateDarkness(true); }); await sleep(400);
  if (place === 'park') { await page.evaluate(() => { window.__world.city.switchPlace('park', { tram: true }); }); await page.waitForFunction(() => window.__world.mode === 'city' && window.__world.city.city.place === 'park' && !window.__world.hud?.irisClosed, { timeout: 40000 }); }
  else if (place !== 'city') { await page.evaluate((id) => { const z = window.__zones.find(q => q.id === id); window.__world.city.enterZone(z, z.dir); }, place); await page.waitForFunction(() => window.__world.game.scene.getScenes(true).some(s => s.scene.key !== 'City' && s.player?.active && s.night), { timeout: 40000 }); }
  await sleep(1500);
  const q = await page.evaluate(look), how = CANVAS ? ' without WebGL' : '';
  check(q.found > 10 && q.seen >= 5, `${place}${how}: light falls in ${q.found} spots, and someone's body is in it at ${q.seen} of the ${q.tried} tried (${q.others} by other people)`);
  check(q.bodies, `${place}${how}: everyone there is drawn as a person`);
  check(!q.over.length, `${place}${how}: no glow lies over anyone${q.over.length ? ':\n       ' + q.over.slice(0, 8).join('\n       ') : ''}`);
  check(!errors.length, `${place}${how}: no errors ${errors.slice(0, 2)}`); await page.close();
}
const todo = [...PLACES]; await Promise.all(Array.from({ length: AT_ONCE }, async () => { while (todo.length) { const p = todo.shift(); try { await run(p); } catch (e) { check(false, `${p}: ${String(e).slice(0, 300)}`); } } }));
await browser.close(); console.log(fails ? `${fails} failed` : 'all ok'); process.exit(fails ? 1 : 0);
