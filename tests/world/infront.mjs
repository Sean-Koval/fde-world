// Three things you see at once when they are wrong:
//   1. whoever stands at a business is in front of its door and walls, day and night, all the way up to the door, and at
//      night the lights shine beside them, not through them;
//   2. the tram is solid: nobody walks through it, standing or moving, and a walk you clicked goes round it;
//   3. inside a business you are the middle of the view, in every corner of the floor.
//   node tests/world/infront.mjs [--no-build]
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), DIST = path.join(ROOT, 'game/dist/index.html');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
let fails = 0; const check = (ok, msg) => { if (!ok) { fails++; console.error('FAIL', msg); } else console.log('  ok', msg); };
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 720 });
const errors = []; page.on('pageerror', e => errors.push(e.message));
await page.setRequestInterception(true); page.on('request', r => /^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' }));
await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 40000 });

// ---- 1. every business in both places: the picture of the lights has a hole where the player stands, and only there
for (const place of ['city', 'park']) {
  if (place === 'park') { await page.evaluate(() => window.__world.city.switchPlace('park', { hq: true })); await page.waitForFunction(() => window.__world.city?.place === 'park' && window.__world.mode === 'city', { timeout: 20000 }); await sleep(800); }
  const out = await page.evaluate(async () => {
    const w = window.__world, c = w.city, cam = c.cameras.main, p = c.player, res = []; w.forceNight = 0.78; w.forceWeather = 'clear'; c.refreshWeather(); c.updateDarkness(true);
    const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
    for (const lot of c.lots.filter(l => l.vol && l.kind !== 'decor' && l.kind !== 'home')) {
      c.cancelPath(); p.body.reset(lot.sill.x, lot.sill.y + 2); cam.stopFollow(); cam.centerOn(lot.sill.x, lot.sill.y - 30); await frame(); await frame();
      const d = c.behindGlow.drawn, me = d.findIndex(q => q.o === p), own = lot.litParts.filter(o => o.x < p.x + 6 && o.x + o.displayWidth > p.x - 6), line = Math.max(-1, ...own.map(o => d.findIndex(q => q.o === o)));
      // drawn over every strip of the front, planters and all, unless it is a canopy: at the door, and on the way up to it
      let hidden = 0; for (let y = lot.sill.y + 1; y <= lot.bottom + 8; y += 2) { const k = Math.max(0, Math.min(1, (lot.door.y - y) / Math.max(1, lot.rise))), x = lot.door.x + (lot.sill.x - lot.door.x) * k; p.body.reset(x, y); await frame();
        if (c.solids.hits(p.x - 4.5, p.y - 6.5, 9, 5)) continue; const strips = c.fronts.find(f => f.x0 === lot.left && f.y0 === lot.top).strips; if (strips.some(s => p.x - 6 < s.x1 && p.x + 6 > s.x0 && s.depth >= p.depth)) hidden++; }
      const shines = lot.litParts.some(o => d.some(q => q.o === o)), over = c.children.list.some(o => lot.litParts.includes(o));
      res.push({ id: lot.id || lot.kind, ok: !hidden && shines && !over && (line < 0 || (me > 0 && d[me].cut)) });
    }
    return res;
  });
  check(out.length > 5 && out.every(o => o.ok), `${place}: at all ${out.length} doors the front is behind you, lights too (${out.filter(o => !o.ok).map(o => o.id).join(', ') || 'none wrong'})`);
}
// and in real pixels, at HQ: the lit door does not change you, but it lights the glass beside you
await page.evaluate(() => window.__world.city.switchPlace('city', { hq: true })); await page.waitForFunction(() => window.__world.city?.place === 'city' && window.__world.mode === 'city', { timeout: 20000 }); await sleep(800);
const px = await page.evaluate(async () => {
  const w = window.__world, c = w.city, cam = c.cameras.main, p = c.player, lot = c.lots.find(l => l.kind === 'hq'), R = c.game.renderer; w.forceNight = 0.78; w.reducedMotion = true; c.updateDarkness(true);
  for (const q of c.peds.list) { q.s.setVisible(false); }
  p.body.reset(lot.sill.x, lot.sill.y + 3); cam.stopFollow(); cam.centerOn(lot.sill.x, lot.sill.y - 20);
  const wait = (n) => new Promise(r => { const f = () => (n-- ? requestAnimationFrame(f) : r()); f(); });
  const at = (x, y) => new Promise(r => R.snapshotPixel(Math.round((x - cam.worldView.x) * cam.zoom), Math.round((y - cam.worldView.y) * cam.zoom), q => r([q.red, q.green, q.blue])));
  await wait(6); const o = lot.opening, body = [p.x + 0.25, p.y - 12.25], glass = [lot.left + 12.25, lot.sill.y - 20.25];
  const on = [await at(...body), await at(...glass)]; c.behindGlow.imgs.forEach(i => i.setAlpha(0)); await wait(3); const off = [await at(...body), await at(...glass)]; c.behindGlow.imgs.forEach(i => i.setAlpha(1));
  const d = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i]))); return { me: d(on[0], off[0]), glass: d(on[1], off[1]) };
});
check(px.me < 12, `the lit door adds nothing to your own colours (${px.me})`); check(px.glass > 40, `the window beside it is lit (${px.glass})`);

// ---- 2. the tram
const tr = await page.evaluate(async () => {
  const w = window.__world, c = w.city, t = c.tram, p = c.player, out = []; w.forceNight = 0; w.reducedMotion = false;
  const wait = (ms) => new Promise(r => setTimeout(r, ms)), inside = () => t.hits(p.body.x + 1, p.body.y + 1, 8, 4);
  for (const st of t.stops) {
    t.standAt(st.id, 60); const m = t.at(41), h = m.seg.axis === 'h';
    // from both sides, straight at its middle
    for (const s of [-1, 1]) {
      const x = m.x + (h ? 0 : s * 26), y = m.y + 4 + (h ? s * 22 : 0); if (c.solids.hits(x - 6, y - 8, 12, 8)) continue;
      p.body.reset(x, y); await wait(60); const key = h ? (s < 0 ? 'ArrowDown' : 'ArrowUp') : (s < 0 ? 'ArrowRight' : 'ArrowLeft'); let bad = 0;
      window.dispatchEvent(new KeyboardEvent('keydown', { key, code: key })); for (let i = 0; i < 30; i++) { await wait(30); if (inside()) bad++; } window.dispatchEvent(new KeyboardEvent('keyup', { key, code: key }));
      const crossed = h ? (p.y - 4 - m.y) * s < 0 && Math.abs(p.x - m.x) < 38 : (p.x - m.x) * s < 0 && Math.abs(p.y - m.y) < 38, moved = Math.hypot(p.x - x, p.y - y);
      out.push({ stop: st.id, s, bad, crossed, moved: Math.round(moved) }); await wait(150);
    }
  }
  return out;
});
check(tr.length >= 4 && tr.every(r => !r.bad && !r.crossed && r.moved > 2), `walking straight at the standing tram never gets into it (${tr.map(r => `${r.stop}${r.s > 0 ? '+' : '-'} ${r.moved}px${r.bad || r.crossed ? ' THROUGH' : ''}`).join(', ')})`);
const walk = await page.evaluate(async () => {
  const c = window.__world.city, t = c.tram, p = c.player, wait = (ms) => new Promise(r => setTimeout(r, ms));
  for (const st of t.stops) {
    t.standAt(st.id, 60); const m = t.at(41); if (m.seg.axis !== 'h') continue; const free = ([x, y]) => c.grid.walkable(Math.floor(x / 16), Math.floor((y - 3) / 16)), near = (s) => { for (let d = 20; d < 60; d += 4) for (const o of [0, 12, -12, 24, -24]) { const q = [m.x + o, m.y + 4 + s * d]; if (free(q)) return q; } return null; }, a = near(1), b = near(-1); if (!a || !b) continue;
    p.body.reset(...a); await wait(80); c.tapMove(...b); let bad = 0; const t0 = performance.now(); while (c.path && performance.now() - t0 < 12000) { await wait(30); if (t.hits(p.body.x + 1, p.body.y + 1, 8, 4)) bad++; }
    return { stop: st.id, bad, left: Math.round(Math.hypot(p.x - b[0], p.y - b[1])) };
  }
  return null;
});
check(!walk || (!walk.bad && walk.left < 12), walk ? `a click across it walks you round (${walk.stop}: ${walk.left} px from the spot)` : 'no stop with ground on both sides to click across');
// it drives past someone standing right beside the rails, and never into someone standing where it is going
const run = await page.evaluate(() => {
  const c = window.__world.city, t = c.tram, none = { list: [] }; c.sys.pause(); const far = { x: -5000, y: -5000 }; let worst = 0, laps = 0;
  const feet = (q) => t.hits(q.x - 4, q.y - 6, 8, 4);
  for (let k = 0; k < 40; k++) { // forty places round the loop, on the rails and at their edge
    t.dwell = 0; for (let i = 0; i < 90; i++) t.update(1 / 30, far, none);
    const a = t.pointAt(t.s + 60), h = a.seg.axis === 'h', o = [0, 6, -6, 10, -10, 14, -14, 18][k % 8], q = { x: a.x + (h ? 0 : o), y: a.y + 4 + (h ? o : 0) };
    for (let i = 0; i < 240; i++) { t.update(1 / 30, q, none); if (feet(q)) worst++; }
    laps++;
  }
  c.sys.resume(); return { worst, laps };
});
check(run.worst === 0, `the moving tram never runs into you, on the rails or beside them (${run.laps} places, ${run.worst} touches)`);

// ---- 3. indoors
await page.evaluate(() => { const c = window.__world.city; c.enterDoor(c.lots.find(l => l.company?.unlocked)); });
await page.waitForFunction(() => window.__world.office?.f, { timeout: 30000 }); await sleep(3500);
for (const [w, h] of [[1280, 720], [1920, 1080], [1440, 900]]) {
  await page.setViewport({ width: w, height: h }); await sleep(700);
  const r = await page.evaluate(async () => {
    const o = window.__world.office, n = o.f.nav, cam = o.cameras.main, c = [], out = [], wait = (ms) => new Promise(r => setTimeout(r, ms));
    for (let y = 0; y < n.h; y++) for (let x = 0; x < n.w; x++) if (n.walkable(x, y)) c.push([x * 8 + 4, y * 8 + 4]);
    const f = (s) => c.reduce((a, b) => (s(b) < s(a) ? b : a)), pic = o.children.list.find(q => q.texture?.key === o.floorKey);
    for (const s of [p => p[0] + p[1], p => p[0] - p[1], p => p[1] - p[0], p => -p[0] - p[1]]) {
      o.walkIn = null; o.path = null; [o.px, o.py] = f(s); o.aim(1); await wait(120); const v = cam.worldView;
      out.push({ dx: (o.px - v.centerX) * cam.zoom, dy: (o.py - 12 - v.centerY) * cam.zoom, bare: v.x < pic.x - 0.5 || v.y < pic.y - 0.5 || v.right > pic.x + pic.displayWidth + 0.5 || v.bottom > pic.y + pic.displayHeight + 0.5 });
    }
    return out;
  });
  check(r.every(q => Math.abs(q.dx) < 8 && Math.abs(q.dy) < 40 && !q.bare), `${w}x${h}: in all four corners of the floor you are the middle of the view, with ground to its edges (${r.map(q => `${q.dx.toFixed(0)},${q.dy.toFixed(0)}${q.bare ? ' BARE' : ''}`).join('  ')})`);
}
check(!errors.length, `no page errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
await browser.close(); console.log(fails ? `FAIL ${fails} problem(s)` : 'ok   in front of the lights, round the tram, centred indoors'); process.exit(fails ? 1 : 0);
