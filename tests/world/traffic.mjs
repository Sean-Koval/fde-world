// Traffic test: loads the build, lets the city run, and fails if cars jam (a car stays stopped
// for 10 s or more while visible, or the safety valve has to remove stuck cars more than about once a minute). Also counts how many cars made progress.
//   node tests/world/traffic.mjs [--no-build] [--seconds 60]
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = path.join(ROOT, 'game/dist/index.html');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
if (!existsSync(DIST)) { console.error('no build at', DIST); process.exit(1); }
const si = process.argv.indexOf('--seconds');
const SECONDS = si > 0 ? Number(process.argv[si + 1]) : 60;
const ti = process.argv.indexOf('--throttle');
const THROTTLE = ti > 0 ? Number(process.argv[ti + 1]) : 1;
const sleep = (ms) => new Promise(r => setTimeout(r, ms));

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
let worst = 0, failed = false;
for (const vp of [{ width: 1280, height: 800 }, { width: 390, height: 844, isMobile: true, hasTouch: true }]) {
  const page = await browser.newPage();
  await page.setViewport(vp);
  if (THROTTLE > 1) { const cdp = await page.createCDPSession(); await cdp.send('Emulation.setCPUThrottlingRate', { rate: THROTTLE }); }
  await page.setRequestInterception(true);
  page.on('request', (r) => { const u = r.url(); if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) return r.continue(); return r.respond({ status: 200, body: '' }); });
  await page.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch (e) {} });
  await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__world?.city?.traffic, { timeout: 20000 });
  await page.evaluate(() => {
    const t = window.__world.city.traffic;
    window.__jam = { max: 0, moved: new Set(), stuck: new Map(), why: {} };
    const tick = () => {
      const now = performance.now();
      t.cars.forEach((c, i) => {
        if (c.wait > 0 || !c.s.visible) { window.__jam.stuck.delete(i); return; }
        if (c.v > 2) { window.__jam.stuck.delete(i); window.__jam.moved.add(i); return; }
        if (!window.__jam.stuck.has(i)) window.__jam.stuck.set(i, now);
        const d = (now - window.__jam.stuck.get(i)) / 1000; if (d > window.__jam.max) { window.__jam.max = d; window.__jam.worstWhy = c.why; }
      });
      // cars on crossing streets drawn on top of each other
      const live = t.cars.filter(c => c.wait <= 0 && c.s.visible);
      const box = (c) => c.lane.axis === 'h' ? { x: c.pos - 13, y: c.lane.at - 5, w: 26, h: 10 } : { x: c.lane.at - 6, y: c.pos - 12, w: 12, h: 24 };
      for (let a = 0; a < live.length; a++) for (let b = a + 1; b < live.length; b++) {
        if (live[a].lane.axis === live[b].lane.axis) continue;
        const A = box(live[a]), B = box(live[b]);
        if (A.x < B.x + B.w && A.x + A.w > B.x && A.y < B.y + B.h && A.y + A.h > B.y) window.__jam.crashFrames = (window.__jam.crashFrames || 0) + 1;
      }
      requestAnimationFrame(tick);
    };
    tick();
  });
  await sleep(SECONDS * 1000);
  const r = await page.evaluate(() => ({ max: window.__jam.max, moved: window.__jam.moved.size, cars: window.__world.city.traffic.cars.length,
    stopped: window.__world.city.traffic.cars.filter(c => c.wait <= 0 && c.v <= 2).length, valves: window.__world.city.traffic.valves || 0, why: window.__jam.worstWhy || '-', crash: window.__jam.crashFrames || 0 }));
  console.log(`${vp.width}x${vp.height}: ${r.cars} cars, ${r.moved} moved, ${r.stopped} stopped now, longest stop ${r.max.toFixed(1)} s, ${r.valves} stuck cars removed (longest stop was for: ${r.why}), ${r.crash} frames with crossing cars overlapping`);
  worst = Math.max(worst, r.max);
  if (r.max >= 10 || r.moved < r.cars || r.valves > Math.max(1, SECONDS / 60) || r.crash > 10) failed = true;
  await page.close();
}
await browser.close();
console.log(failed ? `FAIL traffic jammed (longest stop ${worst.toFixed(1)} s)` : 'ok   traffic keeps moving');
process.exit(failed ? 1 : 0);
