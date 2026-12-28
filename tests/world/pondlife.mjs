// The ducks and the fish (world/pond-life.js), in the browser: a pair on the city's pond and on the park's; ten minutes
// of paddling never puts one on the bank; somebody standing still by the water brings them over, somebody running at
// them sends them off; after dark they sleep; in winter they stand on the ice with no reflection, in spring two
// ducklings follow; with reduced motion nothing moves; and none of it costs a frame.
//   node tests/world/pondlife.mjs [--no-build]
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), DIST = path.join(ROOT, 'game/dist/index.html');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
let fails = 0; const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage();
await page.setViewport({ width: 1280, height: 800 });
const errors = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error' && !/net::|Failed to load/.test(m.text())) errors.push(m.text()); });
await page.setRequestInterception(true); page.on('request', (r) => (/^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' })));
await page.evaluateOnNewDocument(() => { try { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ season: 'summer', weather: 'clear' })); } catch (e) { /* none */ } });
await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 60000 });
const run = (o) => page.evaluate(async (o) => {
  const w = window.__world, c = w.city; w.forceSeason = o.season || 'summer'; w.forceNight = o.night || 0; w.forceWeather = 'clear'; c.refreshWeather(); c.updateDarkness(true);
  await new Promise((r) => setTimeout(r, 250));
  const L = c.pondLife, f = L.flocks[0]; if (!f) return null; const cam = c.cameras.main; cam.stopFollow(); cam.centerOn(f.box.x + f.box.w / 2, f.box.y + f.box.h / 2);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  const wet = () => f.birds.every((b) => L.depth(b.x, b.y) > 0), who = o.player ? { x: o.player === 'bank' ? f.box.x + f.box.w / 2 : f.birds[0].x + 30, y: o.player === 'bank' ? f.box.y + f.box.h + 8 : f.birds[0].y, body: { velocity: { x: o.speed || 0, y: 0 } } } : null;
  const dist = () => Math.hypot(who.x - f.birds[0].x, who.y - f.birds[0].y), d0 = who && dist(); let dry = 0, moved = 0, min = 1e9, far = 0; const was = f.birds.map((b) => [b.x, b.y]), t0 = performance.now();
  for (let i = 0; i < o.steps; i++) { L.update(0.05, who); if (!wet()) dry++; if (who) { min = Math.min(min, dist()); far = Math.max(far, dist()); } }
  f.birds.forEach((b, i) => { moved += Math.hypot(b.x - was[i][0], b.y - was[i][1]); });
  return { n: L.flocks.length, kinds: f.birds.map((b) => b.kind), frames: f.birds.map((b) => b.frame), dry, moved, d0, min, far, mirror: f.birds.some((b) => b.mirror.visible), ms: (performance.now() - t0) / o.steps };
}, o);
for (const place of ['city', 'park']) {
  if (place === 'park') { await page.evaluate(() => window.__world.city.switchPlace('park', { hq: true })); await page.waitForFunction(() => window.__world.city?.place === 'park' && window.__world.mode === 'city', { timeout: 60000 }); await new Promise((r) => setTimeout(r, 1500)); }
  const a = await run({ steps: 12000 });
  check(a?.kinds.join() === 'drake,hen', `${place}: a pair of ducks on the pond (${a?.kinds})`);
  check(a && !a.dry, `${place}: ten minutes and never a foot on the bank (${a?.dry} of 12000)`);
  check(a && a.ms < 0.5, `${place}: they cost ${a?.ms.toFixed(3)} ms a frame`);
}
const look = await run({ steps: 900, player: 'bank' }); check(look.min < 46, `standing still brings them over (from ${look.d0 | 0} to ${look.min | 0} units)`);
const run1 = await run({ steps: 60, player: 'near', speed: 150 }); check(run1.far > run1.d0 + 12, `running at them sends them off (${run1.d0 | 0} to ${run1.far | 0} units)`);
const night = await run({ steps: 400, night: 0.78 }); check(night.frames.every((f) => f.endsWith('sleep')), `after dark they sleep (${night.frames})`);
const ice = await run({ steps: 2000, season: 'winter' }); check(!ice.mirror && !ice.dry, 'in winter they stand on the ice, with no reflection');
const spring = await run({ steps: 6000, season: 'spring' }); check(spring.kinds.length === 4 && !spring.dry, `in spring two ducklings follow, on the water (${spring.kinds})`);
const still = await page.evaluate(() => { const w = window.__world, L = w.city.pondLife, f = L.flocks[0], at = () => JSON.stringify(f.birds.map((b) => [b.x, b.y])); w.reducedMotion = true; const a = at(); for (let i = 0; i < 200; i++) L.update(0.05, null); const b = at(); w.reducedMotion = false; return a === b; });
check(still, 'with reduced motion they hold still');
check(!errors.length, `no errors (${errors.slice(0, 2)})`);
await browser.close(); console.log(fails ? `\n${fails} failed` : '\npond life ok'); process.exit(fails ? 1 : 0);
