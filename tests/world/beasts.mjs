// Cats, squirrels, rabbits and fireflies (game/src/world/beasts.js), in the real game: they rest where feet can go and
// where you can see them, a squirrel runs up its tree when someone comes close and comes down again, a rabbit hops off,
// a cat sits up; at night fireflies show; with less motion on, nothing moves; and all of it costs next to nothing.
//   node tests/world/beasts.mjs [--no-build]
import puppeteer from 'puppeteer';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
if (!process.argv.includes('--no-build')) execSync('npx vite build game --logLevel warn', { cwd: ROOT, stdio: 'inherit' });
const b = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const p = await b.newPage(), errors = []; p.on('pageerror', (e) => errors.push(String(e)));
  await p.setRequestInterception(true); p.on('request', (r) => (/^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' })));
  await p.evaluateOnNewDocument(() => { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ season: 'summer', weather: 'clear' })); });
  await p.setViewport({ width: 1280, height: 800 }); await p.goto(pathToFileURL(path.join(ROOT, 'game/dist/index.html')).href);
  await p.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 60000 });
  const r = await p.evaluate(() => {
    const w = window.__world, c = w.city, B = c.beasts, out = {}, seen = (b) => B.open(Math.floor(b.x / 16), Math.floor((b.y - 1) / 16)); let world = c.cameras.main;
    c.scene.pause(); world.stopFollow();
    out.kinds = B.list.map((b) => b.kind); out.hidden = B.list.filter((b) => b.kind !== 'squirrel' && !seen(b)).map((b) => `${b.kind} ${b.x},${b.y}`);
    const run = (k, walkers, secs) => { const b = B.list.find((q) => q.kind === k), s = []; for (let i = 0; i < secs * 30; i++) { B.t += 1 / 30; b.lift = 0; B[k](b, 1 / 30, walkers(b)); s.push(b.state + (b.pose ? '/' + b.pose : '')); } return [...new Set(s)]; };
    out.squirrel = run('squirrel', (b) => [{ x: b.tree.x + 20, y: b.tree.y + 12 }], 6); out.squirrelAfter = run('squirrel', () => [], 14);
    out.rabbit = run('rabbit', (b) => [{ x: b.home.x + 6, y: b.home.y }], 8);
    out.cat = run('cat', (b) => [{ x: b.x + 10, y: b.y }], 3);
    for (const b of B.list) for (let i = 0; i < 3000; i++) { B.t += 1 / 15; b.lift = 0; B[b.kind](b, 1 / 15, []); }           // a few minutes of wandering
    out.lost = B.list.filter((b) => !c.grid.walkable(Math.floor(b.x / 16), Math.floor((b.y - 1) / 16)) && b.kind !== 'squirrel').map((b) => `${b.kind} ${b.x},${b.y}`);
    const f = B.flies[0]; world.centerOn(f.home.x, f.home.y); world.preRender(); w.weatherNow = 'clear'; w.darkness = 0; B.update(0.02, []); out.day = B.flies.filter((q) => q.s.visible).length; w.darkness = 0.8; B.update(0.02, []); out.night = B.flies.filter((q) => q.s.visible).length;
    w.reducedMotion = true; const at = B.list.map((b) => b.x + b.y).join(); for (let i = 0; i < 60; i++) B.update(0.1, [c.player]); out.still = B.list.map((b) => b.x + b.y).join() === at; out.quiet = B.flies.every((q) => !q.s.visible); w.reducedMotion = false;
    const t = performance.now(); for (let i = 0; i < 2000; i++) B.update(1 / 60, [c.player]); out.us = (performance.now() - t) / 2; return out;
  });
  for (const k of ['cat', 'squirrel', 'rabbit']) assert.ok(r.kinds.includes(k), `no ${k}`);
  assert.deepEqual(r.hidden, [], 'resting where nobody can see it'); assert.deepEqual(r.lost, [], 'wandered where feet cannot go');
  assert.ok(r.squirrel.includes('flee') && r.squirrel.includes('up'), `squirrel: ${r.squirrel}`); assert.ok(r.squirrelAfter.includes('down') && r.squirrelAfter.includes('rest'), `squirrel after: ${r.squirrelAfter}`);
  assert.ok(r.rabbit.includes('hop'), `rabbit: ${r.rabbit}`); assert.ok(r.cat.at(-1) === 'rest/sit', `cat: ${r.cat}`);
  assert.ok(r.day === 0 && r.night >= 2, `fireflies: ${r.day} by day, ${r.night} at night`); assert.ok(r.still && r.quiet, 'moves with less motion on');
  assert.ok(r.us < 200, `${r.us.toFixed(0)} microseconds a frame`); assert.deepEqual(errors, []);
  // the side areas have a few of their own
  for (const id of ['works', 'docks', 'yard', 'spire']) {
    await p.evaluate((id) => { const w = window.__world; w.city.scene.resume(); const z = window.__zones.find((q) => q.id === id); w.city.enterZone(z, z.dir); }, id);
    await p.waitForFunction((id) => window.__world.zone?.zoneId === id && window.__world.zone.beasts && window.__world.mode === 'zone', { timeout: 30000 }, id);
    const q = await p.evaluate(() => {
      const z = window.__world.zone, B = z.beasts, ok = (b) => B.grid.walkable(Math.floor(b.x / 16), Math.floor((b.y - 1) / 16)), out = { kinds: B.list.map((b) => b.kind), flies: B.flies.length, butterflies: z.critters.flies.length };
      z.scene.pause(); out.hidden = B.list.filter((b) => b.kind !== 'squirrel' && !B.open(Math.floor(b.x / 16), Math.floor((b.y - 1) / 16))).length;
      for (const b of B.list) for (let i = 0; i < 1500; i++) { B.t += 1 / 15; b.lift = 0; B[b.kind](b, 1 / 15, []); }
      out.lost = B.list.filter((b) => b.kind !== 'squirrel' && !ok(b)).map((b) => `${b.kind} ${b.x},${b.y}`); z.scene.resume(); return out;
    });
    assert.ok(q.kinds.includes('cat') && q.kinds.includes('rabbit'), `${id}: ${q.kinds}`); assert.equal(q.hidden, 0, `${id}: resting out of sight`); assert.deepEqual(q.lost, [], `${id}: where feet cannot go`);
    console.log(`ok   ${id}: ${q.kinds.length} animals, ${q.flies} fireflies, ${q.butterflies} butterflies`);
    await p.waitForFunction(() => window.__world.zone?.arriveT === 0, { timeout: 30000 }); await p.evaluate(() => window.__world.zone.leave());
    await p.waitForFunction(() => window.__world.mode === 'city' && window.__world.city.sys.isActive(), { timeout: 30000 }); await new Promise((r) => setTimeout(r, 900));
  }
  assert.deepEqual(errors, []);
  console.log(`ok   small animals: ${r.kinds.length} of them, ${r.us.toFixed(1)} microseconds a frame`);
} finally { await b.close(); }
