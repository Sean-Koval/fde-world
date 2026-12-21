// Office walking test: in each office layout, people who walk in or out go round the furniture, and a quick
// leave -> arrive (or arrive -> leave -> arrive) ends with the person visible at their spot, not stuck in a desk.
//   node tests/world/officewalk.mjs [--no-build] [--dist=DIR] [--all | --only=id,id]
// Default: the five city verticals' first offices plus every company with a room of its own (rooms/*.js).
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const DIST_DIR = path.resolve(arg('dist', path.join(ROOT, 'game/dist'))), DIST = path.join(DIST_DIR, 'index.html');
if (!process.argv.includes('--no-build')) execSync(`npx vite build game --outDir ${JSON.stringify(DIST_DIR)} --emptyOutDir --logLevel warn`, { cwd: ROOT, stdio: 'inherit' });
if (!existsSync(DIST)) { console.error('no build at', DIST); process.exit(1); }

const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let failed = false;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed = true; };
const errors = [];

const INDEX = JSON.parse(readFileSync(path.join(ROOT, 'game/src/data/index.json'), 'utf8')).scenarios;
const { ROOMS } = await import('../../game/src/art/rooms/index.js');
const ONLY = arg('only', '') ? arg('only', '').split(',') : null;
const base = ['fs-onboard-01', 'hc-refill-01', 'ins-claims-00', 'legal-nda-01', 'gov-records-01'];
const OFFICES = INDEX.filter(s => ONLY ? ONLY.includes(s.id) : process.argv.includes('--all') || base.includes(s.id) || ROOMS[s.id]).map(s => [s.id, s.vertical]);

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 800 });
await page.setRequestInterception(true);
page.on('request', (req) => { const u = req.url(); if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) return req.continue(); return req.respond({ status: 200, body: '' }); });
page.on('pageerror', (e) => errors.push('pageerror ' + e.message));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
await page.goto(pathToFileURL(DIST).href);
await page.waitForFunction(() => window.__world && window.__world.city && window.__world.city.player, { timeout: 20000 });

for (const [sid, vertical] of OFFICES) {
  await page.evaluate((sid) => window.__bus.emit('round:open', { scenarioId: sid, cast: [{ id: 'a', name: 'Ann A', role: 'Ops lead' }, { id: 'b', name: 'Bo B', role: 'Compliance' }, { id: 'c', name: 'Cy C', role: 'IT' }, { id: 'd', name: 'Di D', role: 'Analyst' }], executive: { id: 'boss', name: 'Pat Boss', role: 'CEO' } }), sid);
  await page.waitForFunction((v) => window.__world.mode === 'office' && window.__world.office && window.__world.office.sys.isActive() && window.__world.office.vertical === v, { timeout: 8000 }, vertical);
  await sleep(300);

  // every walk-in route from just inside the door to a spot stays off furniture footprints
  const res = await page.evaluate(() => {
    const o = window.__world.office, { g, C, ox = 0 } = o.navGrid();
    const targets = [...o.layoutDef.spots.map(([x, y]) => [x, y]), [o.layoutDef.exec.x, o.layoutDef.exec.y], [o.layoutDef.teammate.x, o.layoutDef.teammate.y]];
    const start = o.doorIn ? [o.doorIn.x, o.doorIn.y] : [2 * 16 + 8 + 14, 9 * 16 + 14 - 14];
    const bad = [];
    for (const [tx, ty] of targets) {
      const pts = [start, ...o.route(start[0], start[1], tx, ty)];
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 2));
        for (let k = 0; k <= n; k++) {
          const x = ax + (bx - ax) * k / n, y = ay + (by - ay) * k / n;
          if (Math.hypot(tx - x, ty - y) < 12) continue; // the last step onto a workstation spot may touch its desk
          if (!g.walkable(Math.floor((x - ox) / C), Math.floor(y / C))) { bad.push([tx, ty, Math.round(x), Math.round(y)]); k = n; i = pts.length; }
        }
      }
    }
    return { bad, blockers: o.blockers.length };
  });
  check(res.blockers > 0, `${vertical}: furniture registered (${res.blockers})`);
  check(res.bad.length === 0, `${vertical}: walk-in routes avoid furniture` + (res.bad.length ? ' ' + JSON.stringify(res.bad) : ''));

  // quick leave -> arrive and arrive -> leave -> arrive end with the person visible at home
  const race = await page.evaluate(async () => {
    const o = window.__world.office, w = (ms) => new Promise(r => setTimeout(r, ms));
    const p = o.execPerson;
    o.arrive(p); await w(250); o.leave(p); await w(250); o.arrive(p);
    await w(6000);
    const a = { vis: p.s.visible, inRoom: p.inRoom, dx: Math.round(p.s.x - p.home.x), dy: Math.round(p.s.y - p.home.y) };
    o.leave(p); await w(200); o.arrive(p);
    await w(6000);
    const b = { vis: p.s.visible, inRoom: p.inRoom, dx: Math.round(p.s.x - p.home.x), dy: Math.round(p.s.y - p.home.y) };
    return { a, b };
  });
  for (const [k, r] of Object.entries(race)) check(r.vis && r.inRoom && Math.abs(r.dx) <= 1 && Math.abs(r.dy) <= 1, `${vertical}: race ${k} ends visible at home ${JSON.stringify(r)}`);

  await page.evaluate((sid) => window.__bus.emit('round:closed', { scenarioId: sid }), sid);
  await page.waitForFunction(() => window.__world.mode === 'city', { timeout: 8000 });
  await sleep(300);
}

check(errors.length === 0, `zero console errors (${errors.length})` + (errors.length ? '\n  ' + errors.slice(0, 5).join('\n  ') : ''));
await browser.close();
process.exit(failed ? 1 : 0);
