// At night you can always find yourself: at ten spots in the city, lit and unlit, the picture is drawn with you in it and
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
await browser.close();
const weak = out.filter((o) => o.d < 55); console.log(out.map((o) => `${o.at}: ${o.d}`).join('  '));
console.log(weak.length ? `FAIL you sink into the night at ${weak.map((o) => o.at).join(', ')}` : 'ok   you stand out from the ground at night everywhere looked');
if (errors.length) console.log('FAIL page errors', errors.slice(0, 3)); process.exit(weak.length || errors.length ? 1 : 0);
