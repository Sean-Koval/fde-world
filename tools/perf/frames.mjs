// How long the game takes over a frame, in one build or several side by side: standing still in busy streets, by day and
// by night. Headless Chrome draws without a graphics card, so compare builds with each other, never with a laptop.
//   node tools/perf/frames.mjs --dist=DIR[,DIR...] [--secs=4]
import puppeteer from 'puppeteer';
import { pathToFileURL } from 'node:url';
import path from 'node:path';
const arg = (k, d) => { const a = process.argv.find(a => a.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const SECS = +arg('secs', 4), SPOTS = [['Financial', 250, 200, 0], ['Main street', 512, 440, 0], ['Financial, night', 250, 200, 0.75]];
for (const dist of arg('dist', 'game/dist').split(',')) {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage();
  await page.setRequestInterception(true);
  page.on('request', r => /^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' }));
  await page.setViewport({ width: 1280, height: 800 });
  await page.goto(pathToFileURL(path.resolve(dist, 'index.html')).href);
  await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 30000 });
  await new Promise(r => setTimeout(r, 1500));
  for (const [name, x, y, night] of SPOTS) {
    const r = await page.evaluate(async ([x, y, night, secs]) => {
      const c = window.__world.city, g = c.game; window.__world.forceNight = night; c.updateDarkness?.(true); c.cancelPath?.(); c.player.body.reset(x, y);
      await new Promise(r => setTimeout(r, 1200));
      let up = 0, draw = 0, n = 0, t0 = 0; const a = () => { t0 = performance.now(); }, b = () => { const t = performance.now(); up += t - t0; t0 = t; }, d = () => { draw += performance.now() - t0; n++; };
      g.events.on('prestep', a); g.events.on('prerender', b); g.events.on('postrender', d);
      const s = performance.now(); await new Promise(r => setTimeout(r, secs * 1000)); const el = performance.now() - s;
      g.events.off('prestep', a); g.events.off('prerender', b); g.events.off('postrender', d);
      return { fps: n / el * 1000, update: up / n, draw: draw / n, objects: c.children.list.length, statics: c.colliders?.length };
    }, [x, y, night, SECS]);
    console.log(`${dist}  ${name.padEnd(18)} ${r.fps.toFixed(1).padStart(5)} fps  game ${r.update.toFixed(2)} ms  draw calls ${r.draw.toFixed(2)} ms  objects ${r.objects}  walls ${r.statics}`);
  }
  await browser.close();
}
