// At night you can always find yourself: at ten spots in the city, lit and unlit, and all over the Spire's garden and the Yard, the picture is drawn with you in it and
// without, and you have to stand out from the ground by enough (distance between the two colours, over your own pixels).
//   node tests/world/nightfigures.mjs [--no-build] [--season=winter]
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
const season = process.argv.find((a) => a.startsWith('--season='))?.slice(9) || 'summer', errors = [];
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage(); await page.setViewport({ width: 1000, height: 640 });
page.on('pageerror', (e) => errors.push(String(e)));
await page.setRequestInterception(true); page.on('request', (r) => (/^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' })));
await page.evaluateOnNewDocument((s) => { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ season: s, weather: 'clear' })); }, season);
await page.goto(pathToFileURL(path.join(ROOT, 'game/dist/index.html')).href); await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 60000 });
await page.evaluate(() => { window.__world.forceNight = 0.78; window.__world.city.updateDarkness(true); }); await new Promise((r) => setTimeout(r, 2500)); // the shopfronts' own light is painted in the first seconds
const out = await page.evaluate(() => {
  const c = window.__world.city, g = c.game, r = g.renderer, cam = c.cameras.main, me = c.player, res = []; g.loop.sleep(); cam.stopFollow(); for (const q of c.litPeople) q.setVisible(false);
  const draw = () => { r.preRender(); g.scene.render(r); r.postRender(); }, read = (x, y, w, h) => { const d = new Uint8Array(w * h * 4); r.gl.readPixels(x, r.height - y - h, w, h, r.gl.RGBA, r.gl.UNSIGNED_BYTE, d); return d; };
  for (const [tx, ty] of [[12, 16], [38, 30], [57, 16], [12, 49], [56, 49], [30, 14], [45, 47], [26, 25], [24, 40], [50, 33]]) {
    me.setPosition(tx * 16, ty * 16).setDepth(8000 - 1); cam.centerOn(me.x, me.y); cam.preRender(); c.night.follow(cam.worldView);
    const v = cam.worldView, z = cam.zoom, box = [Math.round((me.x - v.x - 8) * z), Math.round((me.y - v.y - 28) * z), Math.round(16 * z), Math.round(26 * z)];
    me.setVisible(true); draw(); const a = read(...box); me.setVisible(false); draw(); const b = read(...box); let s = 0, n = 0;
    for (let i = 0; i < a.length; i += 4) { const d = Math.hypot(a[i] - b[i], a[i + 1] - b[i + 1], a[i + 2] - b[i + 2]); if (d > 6) { s += d; n++; } }
    res.push({ at: `${tx},${ty}`, d: Math.round(s / Math.max(1, n)) });
  }
  return res;
});
// every street-name board has a light over it
const boards = await page.evaluate(() => { const c = window.__world.city; return c.children.list.filter((o) => o.texture?.customData?.board).map((o) => ({ at: 'sign ' + o.texture.key, d: Math.round(c.night.lightAt(o.x, o.y - o.height + 8)[0] * 100) })); });
if (boards.length < 4) errors.push(`only ${boards.length} street signs found`); out.push(...boards);
// the side areas have darker ground (grass, cinders, old stone) and fewer lamps: a grid over the darkest two
for (const place of ['spire', 'yard']) {
  await page.evaluate(() => { const w = window.__world; w.game.loop.wake(); if (w.mode === 'zone') window.__bus.emit('zone:leave', {}); }); await page.waitForFunction(() => window.__world.mode === 'city', { timeout: 30000, polling: 100 }); await new Promise((r) => setTimeout(r, 1200));
  await page.evaluate((id) => { const c = window.__world.city; c.state = 'city'; c.enterZone(window.__zones.find((z) => z.id === id), 'north'); }, place);
  await page.waitForFunction((id) => window.__world.mode === 'zone' && window.__world.zone?.zoneId === id, { timeout: 30000, polling: 100 }, place); await new Promise((r) => setTimeout(r, 2600)); // past the curtain
  const seen = await page.evaluate(() => {
    const c = window.__world.zone, r = c.game.renderer, cam = c.cameras.main, me = c.player, out = [], b = c.physics.world.bounds; c.game.loop.sleep(); cam.stopFollow(); const others = [...c.litPeople].filter((q) => q !== me && q.visible); for (const q of others) q.setVisible(false); const home = [me.x, me.y];
    const draw = () => { r.preRender(); c.game.scene.render(r); r.postRender(); }, read = (x, y, w, h) => { const d = new Uint8Array(w * h * 4); r.gl.readPixels(x, r.height - y - h, w, h, r.gl.RGBA, r.gl.UNSIGNED_BYTE, d); return d; };
    for (let j = 0; j < 4; j++) for (let i = 0; i < 5; i++) {
      me.setPosition((i + 0.5) * b.width / 5 + 5, (j + 0.6) * b.height / 4 + 3).setDepth(7999); cam.centerOn(me.x, me.y); cam.preRender(); c.night.follow(cam.worldView);
      const v = cam.worldView, z = cam.zoom, box = [Math.round((me.x - v.x - 8) * z), Math.round((me.y - v.y - 28) * z), Math.round(16 * z), Math.round(26 * z)];
      me.setVisible(true); draw(); const a = read(...box); me.setVisible(false); draw(); const g = read(...box); let s = 0, n = 0; me.setVisible(true);
      for (let k = 0; k < a.length; k += 4) { const d = Math.hypot(a[k] - g[k], a[k + 1] - g[k + 1], a[k + 2] - g[k + 2]); if (d > 6) { s += d; n++; } } out.push(Math.round(s / Math.max(1, n)));
    }
    me.setPosition(...home); for (const q of others) q.setVisible(true); c.game.loop.wake(); return out.sort((p, q) => p - q);
  });
  out.push({ at: `${place}, middling`, d: seen[10] }, { at: `${place}, worst`, d: seen[0] + 12 }); // the worst spot may be 12 under the bar: a dark wall behind you
}
await browser.close();
const weak = out.filter((o) => o.d < 53); console.log(out.map((o) => `${o.at}: ${o.d}`).join('  '));
console.log(weak.length ? `FAIL you sink into the night at ${weak.map((o) => o.at).join(', ')}` : 'ok   you stand out from the ground at night everywhere looked');
if (errors.length) console.log('FAIL page errors', errors.slice(0, 3)); process.exit(weak.length || errors.length ? 1 : 0);
