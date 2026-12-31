// The outdoors at night and in motion: water moves on every pond and the harbour, lamps and lit shopfronts throw light
// on the ground (bright under a lamp, dark away from one), birds fly up when you walk into them, the statue on the
// green can be read, and with reduced motion all of it holds still.
//   node tests/world/outdoors.mjs [--no-build]
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), DIST = path.join(ROOT, 'game/dist/index.html');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let fails = 0; const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage(); await page.setViewport({ width: 960, height: 600 });
const errors = [];
page.on('console', (m) => { if ((m.type() === 'error' || /shader|GLSL/i.test(m.text())) && !/net::|Failed to load/.test(m.text())) errors.push(m.text()); });
page.on('pageerror', (e) => errors.push(String(e)));
await page.setRequestInterception(true);
page.on('request', (r) => /^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' }));
await page.evaluateOnNewDocument(() => { try { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ season: 'summer', weather: 'clear' })); } catch (e) { /* none */ } });
await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 40000 });
await sleep(500);
const stand = (x, y) => page.evaluate(async (x, y) => { const c = window.__world.city; c.state = 'city'; c.player.body.reset(x, y); c.cameras.main.centerOn(x, y); await new Promise(r => setTimeout(r, 900)); }, x, y);

// ---- night in the city
const night = await page.evaluate(async () => {
  const w = window.__world, c = w.city; w.forceNight = 0.78; c.updateDarkness(true);
  const src = c.textures.get(c.night.lightKey).getSourceImage(), d = src.getContext('2d').getImageData(0, 0, src.width, src.height);
  const at = (x, y) => { const i = (Math.round(y / 2) * d.width + Math.round(x / 2)) * 4; return d.data[i] + d.data[i + 1] + d.data[i + 2]; };
  const lamps = c.lamps.map(l => at(l.obj.x, l.obj.y)), far = [];
  for (let y = 24; y < d.height * 2; y += 37) for (let x = 24; x < d.width * 2; x += 41) if (!c.lamps.some(l => Math.hypot(l.obj.x - x, l.obj.y - y) < 110) && !c.lots.some(l => l.door && Math.hypot(l.door.x - x, l.door.y - y) < 150)) far.push(at(x, y));
  far.sort((a, b) => a - b);
  const shops = c.lots.filter(l => l.lit || l.spill).map(l => Math.max(...[-16, -8, 0, 8, 16].map(dx => at(l.door.x + dx, l.door.y + 4))));
  return { lamps: Math.min(...lamps), n: lamps.length, far: far[far.length >> 1], shops: Math.min(...shops), all: c.lots.filter(l => l.lit || l.spill).map((l, i) => (l.style || l.kind) + ':' + shops[i]).join(' '), nShops: shops.length, lit: c.night.lit, visible: c.night.visible, seas: c.sea.quads.length };
});
check(night.visible && night.lit > 0.9, `the night is drawn with its lamps up (${night.lit})`);
check(night.n > 16 && night.lamps > 300, `every one of ${night.n} lamps lights the ground at its foot (dimmest ${night.lamps} of 765)`);
check(night.far < 40, `away from lamps and doors it stays dark (${night.far})`);
check(night.nShops > 8 && night.shops > 200, `${night.nShops} buildings throw light from the door onto the pavement (dimmest ${night.shops}: ${night.all})`);
check(night.seas >= 1, `the city's pond is moving water (${night.seas})`);
// a jump across the map: the dark is there in the very first frame, not one frame late
const bare = await page.evaluate(async () => {
  const c = window.__world.city, cam = c.cameras.main; let n = 0, seen = 0;
  const look = () => { const v = cam.worldView, q = c.night; seen++; if ((q.cameraFilter & cam.id) || q.x > v.x || q.y > v.y || q.x + q.displayWidth < v.right || q.y + q.displayHeight < v.bottom) n++; };
  c.game.events.on('postrender', look);
  for (const [x, y] of [[12, 8], [60, 34], [12, 48], [36, 8], [60, 50]]) { c.player.body.reset(x * 16, y * 16); cam.centerOn(x * 16, y * 16); await new Promise(r => setTimeout(r, 350)); }
  c.game.events.off('postrender', look); return { n, seen };
});
// and not even when the view moves first and the dark follows
bare.late = await page.evaluate(async () => {
  const c = window.__world.city, cam = c.cameras.main; c.scene.pause(); let n = 0;
  for (const [x, y] of [[12, 8], [60, 34], [12, 48]]) { cam.centerOn(x * 16, y * 16); cam.preRender(); c.night.follow(cam.worldView); if (c.night.cameraFilter & cam.id) n++; await new Promise(r => setTimeout(r, 60)); }
  c.scene.resume(); return n;
});
check(bare.late === 0, `the dark is never left out as off screen (${bare.late} of 3)`);
check(bare.seen >= 5 && bare.n === 0, `jumping across the city at night never shows a bare, daylit frame (${bare.n} of ${bare.seen} frames)`);
await page.evaluate(() => { window.__world.forceNight = 0; window.__world.city.updateDarkness(true); });

// ---- birds
const fl = await page.evaluate(() => { const f = window.__world.city.critters.flocks[0]; return f && { x: f.at.x, y: f.at.y, n: f.birds.length }; });
check(fl && fl.n >= 3, `a flock on the paving (${fl?.n})`);
await stand(fl.x, fl.y);
check(await page.evaluate(() => window.__world.city.critters.flocks[0].state !== 'down'), 'walking into it sends it up');

// ---- Harbor Park: the statue and the harbour
await page.evaluate(() => { window.__world.city.switchPlace('park', { tram: true }); });
await page.waitForFunction(() => window.__world.mode === 'city' && window.__world.city.city.place === 'park' && !window.__world.hud?.irisClosed, { timeout: 30000 });
await sleep(1500);
const st = await page.evaluate(() => { const c = window.__world.city, s = c.statue; return { x: s.stand.x, y: s.stand.y, seas: c.sea.quads.length, boats: c.harbour.boats.length }; });
check(st.seas >= 2 && st.boats >= 4, `the park's pond and harbour move (${st.seas}), with ${st.boats} things afloat`);
const pier = await page.evaluate(async () => { // the light at the pier's end: dark by day, turning at night; a boat at the end of its run turns about
  const w = window.__world, c = w.city, L = c.harbour.light, wait = (ms) => new Promise(r => setTimeout(r, ms)), was = w.forceNight, out = {};
  w.forceNight = 0; c.updateDarkness(true); await wait(300); out.day = L.beam.visible;
  w.forceNight = 0.78; c.updateDarkness(true); await wait(300); const a = L.beam.rotation; out.night = L.beam.visible && L.lit.alpha > 0.5; await wait(500); out.turned = L.beam.rotation !== a;
  const f = c.harbour.floats.find(q => q.trip?.back), [lo, hi] = f.trip.run, side = f.flip; f.x = side ? lo + 0.5 : hi - 0.5;
  for (let i = 0; i < 40 && f.flip === side; i++) c.harbour.sail(f, 0.05); out.about = f.flip !== side && f.x > lo - 1 && f.x < hi + 1;
  // gulls keep off when you come close, and the seal looks out of the water, always over water
  const life = c.harbour.life, at = { x: life.birds[0].x, y: life.birds[0].y + 6 }; for (let i = 0; i < 30; i++) life.update(0.05, at); out.flew = life.birds[0].away > 0;
  life.seal.wait = 0.01; life.update(0.05, at); out.seal = life.seal.img.visible && life.spots.every(([x, y]) => c.city.ground[Math.floor((y - 1) / 16)][Math.floor(x / 16)].startsWith('water'));
  w.forceNight = was; c.updateDarkness(true); return out;
});
check(!pier.day && pier.night && pier.turned, `the pier's light is dark by day and turns at night (${JSON.stringify(pier)})`);
check(pier.flew && pier.seal, 'gulls leave the railing when you come close, and a seal looks out of the water');
check(pier.about, 'a boat at the end of its run turns about');
await stand(st.x, st.y + 2); await sleep(500);
await page.keyboard.press('e'); await sleep(900);
check(await page.evaluate(() => !!document.body.innerText.match(/Tolliver|plaque|field/i)), 'the statue has a plaque you can read');
await page.keyboard.press('Escape'); await sleep(200);
const still = await page.evaluate(async () => {
  const w = window.__world, c = w.city; w.reducedMotion = true; await new Promise(r => setTimeout(r, 400));
  const grab = () => JSON.stringify([c.sea.quad.shader?.uniforms.uT.value, c.harbour.boats.map(b => [b.x, b.y])]); const a = grab(); await new Promise(r => setTimeout(r, 700)); return a === grab();
});
check(still, 'with reduced motion the water and the boats hold still');
check(!errors.length, `no console or shader errors (${errors.slice(0, 3).join(' | ')})`);
await browser.close();

// ---- night in a browser with no WebGL: the tint must darken the town, not paint over it
{
  const b = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-3d-apis'] }), p = await b.newPage(); await p.setViewport({ width: 960, height: 600 });
  await p.setRequestInterception(true); p.on('request', (r) => /^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' }));
  await p.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
  await p.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 40000 });
  const plain = await p.evaluate(async () => {
    const w = window.__world, c = w.city; w.forceNight = 0.78; c.updateDarkness(true); await new Promise(r => setTimeout(r, 900));
    const v = c.game.canvas, d = v.getContext('2d').getImageData(0, 0, v.width, v.height).data, seen = new Map(); let n = 0;
    for (let i = 0; i < d.length; i += 4 * 37) { const k = d[i] << 16 | d[i + 1] << 8 | d[i + 2]; seen.set(k, (seen.get(k) || 0) + 1); n++; }
    return { gl: !!c.game.renderer.gl, most: Math.max(...seen.values()) / n };
  });
  check(!plain.gl && plain.most < 0.25, `without WebGL the town still shows at night (the commonest colour covers ${Math.round(plain.most * 100)}% of the view)`);
  await b.close();
}
if (fails) { console.log(`\n${fails} check(s) failed`); process.exit(1); }
console.log('\noutdoors ok');
