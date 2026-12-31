// The real game's feet against every building, in the city and Harbor Park: pushed along every wall, rail and step from
// all round (never inside one, never trapped), sideways off the steps (the rails hold), and up every flight to the door,
// which is only ever offered from its own way in. The node test (boundaries.test.mjs) checks the ground itself, pixel
// by pixel; this one runs the game's own movement and physics, stepped by hand so it is quick and never flaky.
//   node tests/world/boundaries.mjs [--no-build]
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
let fails = 0; const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage(), errors = [];
page.on('pageerror', e => errors.push(String(e)));
await page.setRequestInterception(true);
page.on('request', r => /^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' }));
await page.setViewport({ width: 900, height: 640 });
await page.goto(pathToFileURL(path.join(ROOT, 'game/dist/index.html')).href);
await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 30000 });
for (const place of ['city', 'park']) {
  if (place !== 'city') {
    await page.evaluate(() => { window.__world.city.game.loop.wake(); window.__world.city.switchPlace('park', { hq: true }); });
    await page.waitForFunction(() => window.__world.city?.place === 'park' && window.__world.mode === 'city' && window.__world.city.state === 'city', { timeout: 20000 });
    await new Promise(r => setTimeout(r, 800));
  }
  const ids = await page.evaluate(() => {
    const c = window.__world.city; c.game.loop.sleep(); c.cancelPath?.();
    // only walking matters here: hold everything else still
    const still = () => {}; for (const k of ['updateAmbience', 'updateHud', 'checkEdges', 'animatePlayer']) c[k] = still;
    for (const k of ['peds', 'visits', 'tram', 'occ', 'harbour']) if (c[k]) c[k].update = still;
    const inp = window.__inp = { x: 0, y: 0, run: false, analog: 1, active: false }; c.readInput = () => inp;
    let t = c.time.now;
    window.__step = (dx, dy, n, run, each) => {
      const l = Math.hypot(dx, dy) || 1; inp.x = dx / l; inp.y = dy / l; inp.active = !!(dx || dy); inp.run = !!run;
      for (let i = 0; i < n; i++) { t += 1000 / 60; c.update(t, 1000 / 60); c.physics.world.update(t, 1000 / 60); c.physics.world.postUpdate(); if (each && each() === false) break; }
    };
    window.__at = (x, y) => { c.player.body.reset(x, y); c.player.body.setVelocity(0, 0); c.player.body.updateFromGameObject(); };
    window.__inWall = () => { const b = c.player.body; return c.solids.hits(b.x + .3, b.y + .3, b.width - .6, b.height - .6); };
    return c.lots.filter(l => l.sill).map(l => l.id || l.kind);
  });
  check(ids.length >= 10, `${place}: ${ids.length} buildings to walk round`);
  for (const id of ids) {
    const r = await page.evaluate((id) => {
      const c = window.__world.city, lot = c.lots.find(l => (l.id || l.kind) === id), p = c.player;
      const out = { pushes: 0, inWall: 0, stuck: null, rail: [], beside: null };
      const rects = lot.rects || c.blockRects.filter(q => q.x + q.w > lot.left && q.x < lot.left + lot.w && q.y + q.h > lot.top && q.y < lot.top + lot.h);
      const x0 = Math.min(...rects.map(q => q.x)), x1 = Math.max(...rects.map(q => q.x + q.w)), y0 = Math.min(...rects.map(q => q.y)), y1 = Math.max(...rects.map(q => q.y + q.h));
      const ring = [];
      for (let x = x0 - 8; x <= x1 + 8; x += 9) ring.push([x, y0 - 8, 0, 1], [x, y1 + 16, 0, -1]);
      for (let y = y0 - 4; y <= y1 + 12; y += 9) ring.push([x0 - 12, y, 1, 0], [x1 + 12, y, -1, 0]);
      const see = () => { if (window.__inWall()) { out.inWall++; const b = p.body; out.first ||= [p.x - lot.left, p.y - lot.top, b.x + b.width / 2 - p.x, b.y + b.height - p.y, b.velocity.x, b.velocity.y, last, c.blockRects.filter(q => q.x < b.x + b.width && q.x + q.w > b.x && q.y < b.y + b.height && q.y + q.h > b.y).map(q => [q.x - lot.left, q.y - lot.top, q.w, q.h])]; } last = [p.x - lot.left, p.y - lot.top]; }; let last;
      for (const [x, y, dx, dy] of ring) {
        window.__at(x, y); if (window.__inWall()) continue;
        for (const [ax, ay] of [[dx, dy], [dx || 1, dy || 1], [dx || -1, dy || -1]]) {
          window.__at(x, y); window.__step(ax, ay, 40, true, see); out.pushes++;
          const sx = p.x, sy = p.y; let best = 0;
          for (const [bx, by] of [[-ax, -ay], [0, 1], [1, 0], [-1, 0], [0, -1]]) { window.__at(sx, sy); window.__step(bx, by, 16, true, see); best = Math.max(best, Math.hypot(p.x - sx, p.y - sy)); if (best > 8) break; }
          if (best < 8 && !out.stuck) out.stuck = [Math.round(sx - lot.left), Math.round(sy - lot.top)];
        }
      }
      // up to the door: from the pavement straight ahead, holding "up" (with the lean the steps ask for left to the game)
      window.__at(lot.door.x, lot.door.y + 14); window.__step(0, -1, 110, false, see);
      out.up = Math.round(Math.hypot(p.x - lot.sill.x, p.y - lot.sill.y)); out.end = [p.x - lot.sill.x, p.y - lot.sill.y].map(Math.round); const top = [p.x, p.y]; out.offer = (c.active?.id || c.active?.kind) === id;
      // sideways off the top of the steps, running
      if (lot.rise >= 10) for (const s of [-1, 1]) { window.__at(...top); window.__step(0, 1, 3, false, see); const sx = p.x, b = p.body; let wall = 0; while (wall < 34 && !c.solids.hits(b.x + s * wall, b.y, b.width, b.height)) wall++; if (wall >= 34) continue; // open paving, no rail drawn
        window.__step(s, 0, 60, true, see); out.rail.push(Math.round(Math.abs(p.x - sx))); }
      return out;
    }, id);
    check(!r.inWall && !r.stuck && r.pushes > 60 && r.up <= 12 && r.offer && r.rail.every(d => d < 34),
      `${id}: ${r.pushes} pushes along its edges${r.inWall ? `, ${r.inWall} frames inside a wall` : ''}${r.stuck ? `, trapped at ${r.stuck}` : ''}; up to the door (${r.end}px from the sill, ${r.offer ? 'offered' : 'NOT offered'}); rails stop you ${r.rail.join(' and ') || 'n/a'}px out`);
  }
}
check(!errors.length, `no page errors ${errors.slice(0, 3).join(' | ')}`);
await browser.close();
console.log(fails ? `${fails} failed` : 'every edge, step and door holds'); process.exit(fails ? 1 : 0);
