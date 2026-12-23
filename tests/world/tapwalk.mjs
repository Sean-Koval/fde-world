// Tap to walk lands where you tapped, whatever the frame rate: no circling a corner point, no giving up near steps.
// Steps the scene by hand at a fixed frame length, so slow computers are tested without needing one.
//   node tests/world/tapwalk.mjs [--no-build] [--spots=60]
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
const spots = +(process.argv.find(a => a.startsWith('--spots=')) || '=40').split('=')[1];
let failed = false;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed = true; };
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });
  await page.setRequestInterception(true);
  page.on('request', r => (/^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' })));
  await page.goto(pathToFileURL(path.join(ROOT, 'game/dist/index.html')).href, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 30000 });
  await new Promise(r => setTimeout(r, 500));
  for (const frame of [16.7, 50, 100, 160]) {
    const out = await page.evaluate((frame, spots) => {
      const w = window.__world, c = w.city, g = c.grid, T = 16, game = w.game;
      game.loop.stop();
      c.peds.list?.forEach?.(p => p.s?.body && (p.s.body.enable = false)); // people in the way are another test
      c.tram.hits = () => false; // and so is walking round the tram (infront.mjs)
      let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      const bad = []; let n = 0, time = performance.now();
      while (n < spots) {
        // half the walks start and end within a few tiles of steps or a ramp, where the way turns the most
        const sx = 2 + Math.floor(rnd() * 66), sy = 2 + Math.floor(rnd() * 60), gx = sx + Math.floor(rnd() * 13) - 6, gy = sy + Math.floor(rnd() * 13) - 6;
        if (!g.walkable(sx, sy) || !g.walkable(gx, gy) || (sx === gx && sy === gy)) continue;
        c.cancelPath(); c.player.body.reset(sx * T + 8, sy * T + 11); c.edgeCool = 9;
        const tx = gx * T + 4 + rnd() * 8, ty = gy * T + 6 + rnd() * 6;
        if (c.lots.some(l => l.kind !== 'decor' && tx >= l.left && tx <= l.left + l.w && ty >= l.top && ty <= l.bottom)) continue;
        c.tapMove(tx, ty);
        if (!c.path) continue;
        n++;
        let want = 0, px = c.player.x, py = c.player.y; for (const [x, y] of c.path) { want += Math.hypot(x - px, y - py); px = x; py = y; }
        const end = c.path.at(-1); let went = 0, ms = 0; px = c.player.x; py = c.player.y;
        while (c.path && c.path.length && ms < 20000) { c.edgeCool = 9; game.scene.update(time += frame, frame); ms += frame; went += Math.hypot(c.player.x - px, c.player.y - py); px = c.player.x; py = c.player.y; }
        const off = Math.hypot(c.player.x - end[0], c.player.y - end[1]);
        if (off > 7 || went > want * 1.35 + 14) bad.push({ from: [sx, sy], to: [gx, gy], off: Math.round(off), went: Math.round(went), want: Math.round(want) });
      }
      return bad;
    }, frame, spots);
    check(!out.length, `${spots} walks at ${Math.round(1000 / frame)} frames a second end where you tapped${out.length ? ': ' + out.length + ' missed ' + JSON.stringify(out.slice(0, 6)) : ''}`);
  }
  // the Works' levels: a tap in the sunken garden from the spine walks you round by the steps (tests/world/terraces.mjs, at any frame rate)
  await page.reload({ waitUntil: 'load', timeout: 120000 }); // (without a graphics card the frames stepped above are still being drawn)
  await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 60000 });
  await page.evaluate(() => window.__bus.emit('zone:enter', { id: 'works' }));
  await page.waitForFunction(() => window.__world.mode === 'zone' && window.__world.zone?.player && !window.__world.hud.irisClosed, { timeout: 60000 });
  for (const frame of [16.7, 50, 100, 160]) {
    const at = await page.evaluate((frame) => {
      const w = window.__world, z = w.zone, T = 16, game = w.game, p = z.player; let time = performance.now(), ms = 0, idle = 0;
      game.loop.stop(); p.body.reset(28 * T + 8, 14 * T + 11); for (let i = 0; i < 3; i++) game.scene.update(time += frame, frame);
      z.target = { x: 20 * T + 8, y: 21 * T + 11 }; z.stuck = 0;
      while (ms < 60000 && idle < 12) { game.scene.update(time += frame, frame); ms += frame; idle = z.target ? 0 : idle + 1; }
      return [Math.floor(p.x / T), Math.floor((p.y - 3) / T)];
    }, frame);
    check(Math.abs(at[0] - 20) <= 1 && Math.abs(at[1] - 21) <= 1, `${Math.round(1000 / frame)} frames a second: a tap in the Works garden walks you down by the steps (ended at ${at})`);
  }
} finally { await browser.close(); }
process.exit(failed ? 1 : 0);
