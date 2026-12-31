// Decomposition Docks: walking off a south road end takes you in; props never overlap or sit on water, path or piers;
// the east edge is the path to Harbor Park (tests/world/park.mjs walks it); Marlo, the ship and the Harbour Master's door respond; Load the Ship
// plays to a result (taps or clicks, the arrows, a drag, keys), opens the next level, lights a pennant and sails the ship;
// level 3 hides the waits, answers questions and brings news at sea; level 4 offers more to ask; First Crate plays through;
// the World Map shows the Docks; walking off the top edge brings you back to the same south road; Back to HQ gets
// you out. Desktop and phone.   node tests/world/docks.mjs [--no-build] [--shots]
import puppeteer from 'puppeteer';
import { sizes } from '../sizes.mjs';
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = path.join(ROOT, 'game/dist/index.html');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
if (!existsSync(DIST)) { console.error('no build at', DIST); process.exit(1); }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const SHOTS = process.argv.includes('--shots');
const ONLY = process.argv.find(a => a.startsWith('--only='))?.slice(7);

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const vp of sizes([{ name: 'desktop', width: 1280, height: 800 }, { name: 'phone', width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }])) {
  if (ONLY && ONLY !== vp.name) continue;
  console.log(`--- ${vp.name}`);
  const page = await browser.newPage();
  await page.setViewport(vp);
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/net::|Failed to load resource|fonts\.g/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.setRequestInterception(true);
  page.on('request', (r) => { const u = r.url(); if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) return r.continue(); return r.respond({ status: 200, body: '' }); });
  await page.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch (e) {} });
  await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__round && window.__world?.city?.player && window.__world.mode === 'city', { timeout: 30000 });
  await sleep(600);

  const snap = () => page.evaluate(() => {
    const w = window.__world, sc = w.game?.scene;
    return { mode: w.mode, cityState: w.city?.state, cityActive: sc?.isActive('City'), zone: sc?.isActive('Zone'), zoneId: w.zone?.zoneId || null,
      inZone: document.body.classList.contains('in-zone'), sheet: document.querySelector('#round .rd-sheet .top b')?.textContent || null,
      iris: !!w.hud?.irisClosed, px: w.city?.player?.x, py: w.city?.player?.y };
  });
  const waitFor = async (pred, ms = 8000) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await snap(); if (pred(s)) return s; await sleep(100); } return s; };
  const waitDom = (fn, arg, ms = 4000) => page.waitForFunction(fn, { timeout: ms, polling: 50 }, arg).then(() => true, () => false);
  const closeSheet = () => page.evaluate(() => document.querySelector('#round #shX')?.click());
  const click = (sel) => page.evaluate((q) => { const b = document.querySelector(q); if (b) b.click(); return !!b; }, sel);
  // A real mouse click or finger tap on an element (not el.click()), after scrolling it into view.
  const press = async (sel) => {
    const el = await page.$(sel); if (!el) return false;
    await el.evaluate(e => e.scrollIntoView({ block: 'center' }));
    if (vp.hasTouch) await el.tap(); else await el.click();
    await sleep(60); return true;
  };
  // held for ms of the game's own time (a frame moves you 50 ms at most), so a slow machine walks as far as a fast one
  const clock = () => page.evaluate(() => { const g = window.__world.city.game; if (!g.walkClock) { g.walkClock = { t: 0 }; g.events.on('step', (t, d) => { g.walkClock.t += Math.min(50, d); }); } return g.walkClock.t; });
  const zoneHold = async (key, until, ms = 6000) => { const c0 = await clock(), t0 = Date.now(); await page.keyboard.down(key); while (await clock() - c0 < ms && Date.now() - t0 < 60000) { if (await page.evaluate(until)) break; await sleep(100); } await page.keyboard.up(key); await sleep(120); };
  const stand = (kind) => page.evaluate((k) => { const z = window.__world.zone, sp = z.L.spots(z).find(x => x.kind === k); z.target = null; z.player.body.reset(sp.door.x, sp.door.y + 12); return !!sp; }, kind);
  const docks = () => page.evaluate(() => { const st = window.__round.docks; return st ? JSON.parse(JSON.stringify(st)) : null; });

  // 1. the south road takes you into the Docks
  const exit = await page.evaluate(() => { const c = window.__world.city; const e = c.edgeEnds.find(e => e.dir === 'south'); c.cancelPath(); c.player.body.reset(e.x * 16 + 6, e.y * 16 - 30); return { x: e.x * 16 + 6, y: e.y * 16 }; });
  await page.keyboard.down('ArrowDown');
  let s = await waitFor(x => x.mode === 'zone' && x.zone && !x.iris, 30000);
  await page.keyboard.up('ArrowDown');
  check(s.mode === 'zone' && s.zoneId === 'docks', `walking off the south road enters the Decomposition Docks (${s.zoneId})`);
  check(s.inZone, 'body marked in-zone (minimap hidden)');
  await sleep(500);
  if (SHOTS) await page.screenshot({ path: `/tmp/docks-${vp.name}-arrive.png` });

  // 2. layout: props never touch; none on water, path or piers; nothing on the office, the crane's feet or Marlo
  const lay = await page.evaluate(() => {
    const z = window.__world.zone, ps = z.props, T = 16, bad = [];
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) if (Math.abs(ps[i].tx - ps[j].tx) <= 1 && Math.abs(ps[i].ty - ps[j].ty) <= 1) bad.push(`${ps[i].name}@${ps[i].tx},${ps[i].ty} ${ps[j].name}@${ps[j].tx},${ps[j].ty}`);
    const onBad = ps.filter(p => ['path', 'water', 'floor_wood'].includes(z.ground?.[p.ty]?.[p.tx])).map(p => `${p.name}@${p.tx},${p.ty}`);
    const o = z.office;
    const inOffice = ps.filter(p => p.x > o.left - 8 && p.x < o.left + o.w + 8 && p.y > o.top + 20 && p.y < o.top + o.h + 10).map(p => p.name);
    const nearHand = ps.filter(p => Math.abs(p.x - z.hand.s.x) < 20 && Math.abs(p.y - z.hand.s.y) < 16).map(p => p.name);
    const c = z.crane, nearCrane = ps.filter(p => p.x > c.left - 6 && p.x < c.left + c.w + 6 && p.y > c.top + c.h - 24 && p.y < c.top + c.h + 12).map(p => p.name);
    const water = z.ground.flat().filter(n => n === 'water').length, piers = z.ground.flat().filter(n => n === 'floor_wood').length;
    // the east edge: path tiles off the quay, and no collider in the corridor
    const east = [12, 13, 14].every(y => z.ground[y][38] === 'path' && z.ground[y][39] === 'path');
    const blocked = z.colliders.filter(b => { const r = b.body; return r.right > 33 * T && r.x < 40 * T && r.bottom > 12 * T + 4 && r.y < 15 * T - 4; }).length;
    return { n: ps.length, bad, onBad, inOffice, nearHand, nearCrane, water, piers, east, blocked, sign: !!z.parkSign, ship: !!z.ship, pennants: z.litPennants };
  });
  check(lay.n > 30 && lay.bad.length === 0, `Docks props never touch (${lay.n} props)${lay.bad.length ? ': ' + lay.bad.slice(0, 3).join('; ') : ''}`);
  check(lay.onBad.length === 0, `no prop on the water, the path or a pier${lay.onBad.length ? ': ' + lay.onBad.join(', ') : ''}`);
  check(!lay.inOffice.length && !lay.nearHand.length && !lay.nearCrane.length, `nothing on the office, Marlo or the crane's feet${[...lay.inOffice, ...lay.nearHand, ...lay.nearCrane].join(', ')}`);
  check(lay.water > 200 && lay.piers >= 20 && lay.ship, `a harbour with water, piers and a ship (${lay.water} water, ${lay.piers} pier tiles)`);
  check(lay.east && lay.blocked === 0 && lay.sign, 'the east edge stays open toward Harbor Park, with its sign');
  check(lay.pennants === 0, 'no pennants lit before you have cleared a job');

  // 2b. the Docks use the city's zoom (a closer zoom of their own looked zoomed in on a big window), you stand near
  // the middle of the window on the quay, and no window shape shows black bands round the map (the skirt carries land and water on)
  if (!vp.isMobile) {
    const frame = async (w, h) => {
      await page.setViewport({ ...vp, width: w, height: h });
      await page.evaluate(() => { const z = window.__world.zone; z.target = null; z.player.body.reset(20 * 16 + 8, 13 * 16); });
      await page.waitForFunction(() => { const c = window.__world.zone.cameras.main; return Math.abs(c.scrollY - (c._lastY ?? NaN)) < 0.5 || ((c._lastY = c.scrollY), false); }, { timeout: 6000, polling: 150 }).catch(() => {});
      await sleep(300);
      return page.evaluate(() => new Promise((res) => {
        const z = window.__world.zone, c = z.cameras.main, v = c.worldView, sk = z.skirt;
        const city = window.__world.city?.cameras?.main?.zoom;
        const out = { zoom: c.zoom, px: window.__world.px, city, top: Math.round(v.y), bottom: Math.round(v.y + v.height), py: Math.round(z.player.y),
          covered: !!sk && sk.x <= v.x && sk.y <= v.y && sk.x + sk.w >= v.right && sk.y + sk.h >= v.bottom };
        // the game's background colour in a run of 6+ pixels along any edge of the canvas is a black band
        z.game.renderer.snapshot((img) => {
          const cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
          const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
          const d = g.getImageData(0, 0, cv.width, cv.height).data, W = cv.width, H = cv.height;
          const bg = (x, y) => { const i = (y * W + x) * 4; return d[i] === 15 && d[i + 1] === 16 && d[i + 2] === 24; };
          const lines = [[0, 0, 1, 0, W], [0, H - 1, 1, 0, W], [0, 0, 0, 1, H], [W - 1, 0, 0, 1, H], [0, H >> 1, 1, 0, W], [W >> 1, 0, 0, 1, H]];
          let band = 0;
          for (const [x0, y0, dx, dy, n] of lines) { let run = 0; for (let k = 0; k < n; k++) { run = bg(x0 + dx * k, y0 + dy * k) ? run + 1 : 0; band = Math.max(band, run); } }
          out.band = band; res(out);
        });
      }));
    };
    const short = await frame(1280, 650);
    check(Math.abs(short.zoom / short.px - 3) < 0.01, `1280x650: the Docks use the city's zoom (${short.zoom})`);
    const at = (short.py - short.top) / (short.bottom - short.top);
    check(at > 0.38 && at < 0.62, `1280x650: on the quay you stand near the middle of the window (${Math.round(at * 100)}% down)`);
    if (SHOTS) await page.screenshot({ path: `/tmp/docks-1280x650-quay.png` });
    for (const [w, h] of [[1280, 650], [1366, 700], [1920, 900], [1920, 1080], [900, 950], [768, 1024], [2560, 1440], [3440, 1440], [1080, 1600]]) {
      const f = w === 1280 && h === 650 ? short : await frame(w, h);
      check(f.covered && f.band < 6, `${w}x${h}: no black bands round the Docks (zoom ${f.zoom}, longest background run ${f.band} px)`);
      const cityZ = await page.evaluate(() => window.__world.zoom);
      check(f.zoom === cityZ, `${w}x${h}: the Docks use the city's zoom (${f.zoom}, city ${cityZ}): not zoomed in`);
      check(f.top <= 9 * 16 + 4 && f.bottom >= 25 * 16 || f.bottom - f.top < 304, `${w}x${h}: the quay and the ship's keel both in view when the window is tall enough (rows ${(f.top / 16).toFixed(1)}-${(f.bottom / 16).toFixed(1)})`);
    }
    await page.setViewport(vp); await sleep(400);
    await page.evaluate(() => { const z = window.__world.zone; z.target = null; z.player.body.reset(20 * 16 + 8, 2 * 16 + 12); });
    await sleep(300);
  }

  // 3. you can walk down the path onto the quay, and along the quay out to the east edge
  const y0 = await page.evaluate(() => window.__world.zone.player.y);
  await zoneHold('ArrowDown', () => window.__world.zone.player.y > 10 * 16);
  const y1 = await page.evaluate(() => window.__world.zone.player.y);
  check(y1 - y0 > 80, `walking down the path reaches the quay (${Math.round(y1 - y0)} px)`);
  await page.evaluate(() => { const z = window.__world.zone; z.player.body.reset(33 * 16, 13 * 16 + 10);
    // hold the player at the last tile, so a slow machine doesn't walk on into Harbor Park before the key is let go
    const g = window.__world.city.game; window.__hold = () => { if (z.player.x > 38 * 16 + 8) z.player.body.reset(38 * 16 + 9, z.player.y); }; g.events.on('step', window.__hold); });
  await zoneHold('ArrowRight', () => window.__world.zone.player.x > 38 * 16 + 8);
  const ex = await page.evaluate(() => ({ x: window.__world.zone.player.x, mode: window.__world.mode }));
  check(ex.x > 38 * 16 + 8 && ex.mode === 'zone', `walking east along the quay reaches the Harbor Park path and stays in the Docks until the very edge (${Math.round(ex.x)})`);
  await page.evaluate(() => window.__world.city.game.events.off('step', window.__hold));
  await stand('parksign'); await sleep(250);
  check(await page.evaluate(() => window.__world.zone.active?.kind === 'parksign'), 'the Harbor Park sign can be read');
  // water blocks: walking south off the quay stops at the waterfront
  await page.evaluate(() => { const z = window.__world.zone; z.player.body.reset(25 * 16 + 8, 15 * 16 + 4); });
  await zoneHold('ArrowDown', () => false, 1400);
  check(await page.evaluate(() => window.__world.zone.player.y < 17 * 16 + 4), 'the quay\'s edge stops you above the water');
  // the levels: down the slipway onto the beach, along the breakwater to the lighthouse, and the water stops you there too
  await page.evaluate(() => { const z = window.__world.zone; z.player.body.reset(5 * 16 + 10, 16 * 16 + 8); });
  await zoneHold('ArrowDown', () => window.__world.zone.player.y > 19 * 16 + 8, 9000);
  const beach = await page.evaluate(() => { const z = window.__world.zone, p = z.player, x = Math.floor(p.x / 16), y = Math.floor((p.y - 2) / 16); return { x, y, level: z.terrain.level[y][x], code: z.terrain.style[y][x] }; });
  check(beach.level === 0 && beach.code === 'sand', `the slipway takes you down to the beach (${beach.x},${beach.y}: ${beach.code}, level ${beach.level})`);
  await page.evaluate(() => { const z = window.__world.zone; z.player.body.reset(12 * 16, 25 * 16 + 4); });
  await zoneHold('ArrowDown', () => false, 1600);
  check(await page.evaluate(() => window.__world.zone.player.y < 27 * 16 + 6), 'the water stops you at the edge of the breakwater');
  // the board at the foot of the stairs names the next job, and the mast on the lookout has a flag per level
  await stand('board'); await sleep(250);
  const brd = await page.evaluate(() => { const z = window.__world.zone; return { kind: z.active?.kind, title: z.L.info(z, { kind: 'board' }).title, next: z.board.next.company, flags: z.mast.flags }; });
  check(brd.kind === 'board' && brd.title.includes(brd.next), `the job board shows the next job (${brd.title})`);
  await stand('mast'); await sleep(250);
  check(await page.evaluate(() => window.__world.zone.active?.kind === 'mast') && brd.flags.length === 4 && brd.flags.every(n => n === 0), 'the signal mast can be read: four levels, no flags filled yet');

  // 3b. the cutting yard: read from in front of it and from behind it, never walked through, and it opens the jobs
  const yard = () => page.evaluate(() => { const z = window.__world.zone; return { kind: z.active?.kind, y: z.yard.y, x: z.yard.x, py: z.player.y, info: z.L.info(z, { kind: 'yard' }) }; });
  const yardAt = (dy) => page.evaluate((d) => { const z = window.__world.zone; z.target = null; z.player.body.reset(z.yard.x, z.yard.y + d); }, dy);
  await yardAt(11); await sleep(300); const front = await yard();
  await zoneHold('ArrowUp', () => false, 900); const push = await yard();
  await yardAt(-14); await sleep(300); const back = await yard();
  check(front.kind === 'yard' && back.kind === 'yard' && front.info.title === 'The cutting yard' && /too big to sail/.test(front.info.status), `the cutting yard can be read from both sides (${front.kind}, ${back.kind})`);
  check(push.py > push.y, `you can't walk through the big crate (${Math.round(push.py)} against ${push.y})`);
  await yardAt(11); await sleep(300); await page.evaluate(() => window.__bus.emit('hud:interact', {}));
  check(await waitDom(() => !!document.querySelector('#round [data-job]')), 'pressing E at the cutting yard opens the jobs');
  await press('#round [data-back]'); await closeSheet(); await sleep(200);
  await page.evaluate(() => { const r = window.__world.zone.rounds[1]; r.i = r.stops.findIndex(q => q.saw); const q = r.stops[r.i]; r.s.setPosition(q.x, q.y); r.legs = []; r.wait = 6; }); 
  const saws = await page.waitForFunction(() => { const y = window.__world.zone.yard; return y.on && y.saw.x !== y.sx; }, { timeout: 8000, polling: 50 }).then(() => true, () => false);
  check(saws, 'the dock hand saws when his round brings him to the yard');
  // the ship's board hangs on the quay's wall, clear of the ground people walk on
  check(await page.evaluate(() => { const b = window.__world.zone.berth.img; return b.y - b.displayHeight > 15.6 * 16 && b.depth < 0; }), 'the berth\'s board hangs on the wall over the water, and covers nobody');

  // 4. Marlo, the ship and the office door respond
  await stand('hand'); await sleep(300);
  check(await page.evaluate(() => window.__world.zone.active?.kind === 'hand'), 'Marlo can be talked to');
  await page.evaluate(() => window.__bus.emit('hud:interact', {}));
  await waitDom(() => /Marlo/.test(document.querySelector('#speech .sp-bubble')?.textContent || ''));
  const says = await page.evaluate(() => document.querySelector('#speech .sp-bubble')?.textContent || '');
  check(/Marlo/.test(says) && says.length > 40, `Marlo answers in a speech bubble (${says.slice(0, 50)})`);
  await stand('ship'); await sleep(300);
  check(await page.evaluate(() => window.__world.zone.active?.kind === 'ship'), 'standing on the pier by the gangway selects the ship');
  await stand('office'); await sleep(300);
  check(await page.evaluate(() => window.__world.zone.active?.kind === 'office'), 'standing at the Harbour Master\'s door selects it');
  if (SHOTS) { await sleep(500); await page.screenshot({ path: `/tmp/docks-${vp.name}-door.png` }); }
  await page.evaluate(() => window.__bus.emit('hud:interact', {}));
  s = await waitFor(x => x.zoneId === 'docks' && !x.iris, 300);
  await page.waitForFunction(() => window.__world.zone?.room === 'inside' && !window.__world.hud?.irisClosed, { timeout: 25000, polling: 100 }).catch(() => {});
  check(await page.evaluate(() => window.__world.zone?.room === 'inside'), 'the door takes you inside (tests/world/rooms.mjs walks the room)');
  await page.evaluate(() => { const z = window.__world.zone, sp = z.L.spots(z).find(x => x.kind === 'door'); z.player.body.reset(sp.door.x, sp.door.y + 12); });
  await sleep(250);
  await page.evaluate(() => window.__bus.emit('hud:interact', {}));
  await page.waitForFunction(() => window.__world.zone && !window.__world.zone.room && !window.__world.zone.leaving && !window.__world.hud?.irisClosed, { timeout: 25000, polling: 100 }).catch(() => {});
  await sleep(300);
  check(await page.evaluate(() => !window.__world.zone.room && window.__world.zone.active?.kind === 'office'), 'out again, at the door');
  await page.evaluate(() => window.__bus.emit('hud:docks', {}));
  s = await waitFor(x => x.sheet === 'Decomposition Docks', 3000);
  check(s.sheet === 'Decomposition Docks', 'the Decomposition Docks sheet opens');
  check(await page.evaluate(() => document.querySelectorAll('#round [data-go]').length === 2), 'two games to pick from');

  // 5. the job list: twelve jobs, only level 1 open
  await press('#round [data-go="jobs"]');
  await waitDom(() => document.querySelectorAll('#round [data-job]').length > 0);
  const jobs = await page.evaluate(() => ({ n: document.querySelectorAll('#round [data-job]').length, open: document.querySelectorAll('#round [data-job]:not([disabled])').length }));
  check(jobs.n === 12 && jobs.open === 3, `twelve jobs, three open at first (${jobs.n}, ${jobs.open})`);

  // Load the Ship from here on: the hook fixes the voyage (seed) and says what a careful player would do now.
  const seed = (n) => page.evaluate((n) => { window.__docks.seed = n; }, n);
  const good = () => page.evaluate(() => window.__docks.good());
  const openJob = async (id, n) => { await seed(n); await press(`#round [data-job="${id}"]`); return waitDom((id) => window.__round.docks?.pid === id && window.__round.docks.stage === 'plan' && !!document.querySelector('#round .dk-cards'), id); };
  const bin = (id, b) => press(`#round [data-id="${id}"][data-bin="${b}"]`);
  // sorts every crate that can still move: the ones that sail first, in order. skip: ids put somewhere else.
  const load = async (g, skip = {}) => { if (g.cut != null) { if (await page.$('#round [data-recut]')) await press('#round [data-recut]'); await press(`#round [data-cut="${g.cut}"]`); await waitDom(() => !!document.querySelector('#round [data-recut]')); } const bins = { ...g.bins, ...skip }; const can = await page.evaluate(() => [...document.querySelectorAll('#round .dk-seg')].map(x => x.closest('[data-crate]').dataset.crate)); const lead = g.order.filter(i => bins[i] === 'now'); for (const id of [...lead, ...Object.keys(bins).filter(i => !lead.includes(i))]) if (can.includes(id)) await bin(id, bins[id]); };
  const skipRun = async () => { await waitDom(() => !!document.querySelector('#round [data-skip], #round [data-on]')); await click('#round [data-skip]'); await waitDom(() => !!document.querySelector('#round [data-on]')); };
  const answer = async (right = true) => { for (let i = 0; i < 2; i++) { const a = await page.evaluate(() => { const w = window.__round.docks.why; return { a: w.qs[w.i].answer, n: w.qs[w.i].options.length }; }); const k = right ? a.a : (a.a + 1) % a.n; if (!vp.hasTouch && !i) await page.keyboard.press(String(k + 1)); else await press(`#round [data-why="${k}"]`); await waitDom(() => !!document.querySelector('#round [data-whynext]')); await press('#round [data-whynext]'); } return waitDom(() => !!document.querySelector('#round .sd-score')); };
  const result = () => page.evaluate(() => ({ stars: document.querySelectorAll('#round .sd-lines li.on').length, text: document.querySelector('#round .sd-score')?.textContent || '', all: document.querySelector('#round #shB')?.textContent || '', seal: !!document.querySelector('#round .sd-score .sd-seal'), miss: document.querySelectorAll('#round .dk-miss').length }));

  // 6. job 1 by taps or clicks: notes to read, crates to sort, an order to set, a voyage to watch, two questions, stars
  await openJob('invoices', 77);
  const g1 = await good();
  const first = await page.evaluate(() => ({ notes: document.querySelectorAll('#round .sd-note').length, cards: document.querySelectorAll('#round .dk-c').length, sail: document.querySelector('#round #dkSail').disabled, lanes: document.querySelectorAll('#round .dk-lane').length }));
  check(first.notes === 2 && first.cards >= 10 && first.lanes === 3 && first.sail, `a job shows what the customer said, a dock of crates and three lanes; Set sail waits (${first.notes} notes, ${first.cards} crates)`);
  const line = () => page.evaluate(() => document.querySelector('#round .dk-tool')?.textContent || '');
  await bin(g1.order[1], 'now'); await bin(g1.order[0], 'now');
  check((await docks()).order.join() === [g1.order[1], g1.order[0]].join() && /finishes on day \d+/.test(await line()), `the chart follows as crates come on board (${(await line()).slice(0, 60)})`);
  await press(`#round .dk-order [data-pickid="${g1.order[0]}"]`); await press('#round [data-move="-1"]');
  check((await docks()).order.join() === g1.order.slice(0, 2).join(), 'the arrows move a picked crate earlier');
  await bin(g1.order[0], 'later'); check(!(await docks()).order.includes(g1.order[0]), 'a crate put away for later leaves the chart');
  await bin(g1.order[0], 'now'); await bin(g1.order[1], 'later');
  await load(g1);
  const st1 = await docks();
  check(st1.order.slice().sort().join() === g1.order.slice().sort().join() && await page.evaluate(() => !document.querySelector('#round #dkSail').disabled), 'every crate sorted: Set sail opens');
  // drag a crate along the days with a real pointer
  if (!vp.hasTouch) {
    const was = (await docks()).order, last = was[was.length - 1];
    const at = await page.evaluate((id) => { const b = document.querySelector(`#round [data-box="${id}"]`), r = b.getBoundingClientRect(), t = b.parentElement.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2, to: t.left + 2 }; }, last);
    await page.mouse.move(at.x, at.y); await page.mouse.down(); await page.mouse.move((at.x + at.to) / 2, at.y, { steps: 4 }); await page.mouse.move(at.to, at.y, { steps: 4 }); await page.mouse.up(); await sleep(100);
    const now = (await docks()).order;
    check(now.indexOf(last) < was.indexOf(last) && now.length === was.length, `dragging a crate to the left moves it earlier (${was.indexOf(last) + 1} to ${now.indexOf(last) + 1})`);
    await bin(last, 'now'); // put on the end again
  }
  const fix = async (g) => { for (let k = 0; k < g.order.length; k++) for (let guard = 0; guard < 20; guard++) { const o = (await docks()).order, i = o.indexOf(g.order[k]); if (i <= k) break; if ((await docks()).sel !== g.order[k]) await click(`#round .dk-order [data-pickid="${g.order[k]}"]`); await click('#round [data-move="-1"]'); } };
  await fix(g1);
  check((await docks()).order.join() === g1.order.join(), 'the arrows can put the crates in any order');
  const reach = await page.evaluate(() => [...document.querySelectorAll('#round .dk-seg button, #round #dkSail')].map(b => { b.scrollIntoView({ block: 'center' }); const r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return b.contains(e) ? null : (b.dataset.id || b.id); }).filter(Boolean));
  check(reach.length === 0, `every crate's buttons and Set sail can be pressed${reach.length ? ': ' + reach.join(', ') : ''}`);
  const wide = await page.evaluate(() => { const p = document.querySelector('#round .rd-sheet .pane'); return p.scrollWidth - p.clientWidth; });
  check(wide <= 1, `nothing hangs over the side (${wide} px)`);
  if (SHOTS) await page.screenshot({ path: `/tmp/docks-${vp.name}-load.png` });
  const shipX0 = await page.evaluate(() => window.__world.zone.ship.img.x);
  if (vp.hasTouch) await press('#round #dkSail'); else await page.keyboard.press('s');
  await waitDom(() => document.querySelectorAll('#round .sd-feed li').length >= 2);
  check(await page.evaluate(() => !document.querySelector('#round .dk-cursor').hidden && document.querySelectorAll('#round .dk-box.ghost').length > 0), 'the days go by one after another, with what happens written beside them');
  await skipRun();
  if (SHOTS) await page.screenshot({ path: `/tmp/docks-${vp.name}-run.png` });
  await press('#round [data-on]');
  await waitDom(() => !!document.querySelector('#round [data-why]'));
  check(await page.evaluate(() => JSON.parse(localStorage.getItem('fdeg2.docks')).best.invoices === 3), 'the stars are saved as soon as the voyage is over');
  await answer();
  const r1 = await result();
  check(r1.stars === 3 && r1.miss === 0 && r1.seal, `a voyage planned on the facts earns three stars, and is Defended (${r1.text.slice(0, 40)})`);
  check(/What decided the last day/.test(r1.all) && await page.evaluate(() => document.querySelectorAll('#round .dk-box.gold').length > 1), 'the result shows the crates that decided the last day');
  await sleep(700);
  const z1 = await page.evaluate(() => ({ x: window.__world.zone.ship.img.x, lit: window.__world.zone.litPennants, sailing: window.__world.zone.ship.sailing }));
  check(z1.lit === 1, `the ship lights a pennant for the cleared job (${z1.lit})`);
  check(z1.x > shipX0 + 5 || z1.sailing, 'the ship in the harbour sails off');
  if (SHOTS) await page.screenshot({ path: `/tmp/docks-${vp.name}-result.png` });

  // 7. job 2: one crate too many is allowed, and the second cleared job opens level 2. Keys on desktop.
  await seed(5); await press('#round [data-next]');
  await waitDom(() => window.__round.docks?.pid === 'telecom' && !!document.querySelector('#round .dk-cards'));
  const g2 = await good();
  if (!vp.hasTouch) { const id = g2.order[0]; await page.focus(`#round [data-id="${id}"][data-bin="later"]`); await page.keyboard.press('n'); await sleep(60); check((await docks()).bins[id] === 'now', 'N, B and L sort the crate you are on'); }
  await load(g2); await fix(g2);
  await press('#round #dkSail'); await skipRun(); await press('#round [data-on]'); await waitDom(() => !!document.querySelector('#round [data-why]')); await answer(false);
  const r2 = await result();
  check(r2.stars === 3 && !r2.seal, 'wrong answers to the captain cost no stars, only the Defended mark');
  check(/Level 2 is open/.test(r2.all), 'the result says level 2 opened');
  // everything on board: no working plan, and it says what each choice came to
  await seed(77); await press('#round [data-back]'); await waitDom(() => !!document.querySelector('#round [data-job]')); await openJob('claims', 78);
  const g3 = await good(); await load(g3, Object.fromEntries(Object.keys(g3.bins).map(id => [id, 'now'])));
  await press('#round #dkSail'); await skipRun(); await press('#round [data-on]'); await waitDom(() => !!document.querySelector('#round [data-why]')); await answer();
  const r3 = await result();
  const bet = await page.evaluate(() => ({ n: document.querySelectorAll('#round .dk-better li').length, lost: +document.querySelector('#round .dk-lostbar').dataset.lost, you: document.querySelector('#round .dk-better .you')?.textContent || '' }));
  check(bet.n > 0 && bet.lost > 0 && /^You /.test(bet.you), `the result counts the lost days and says, step by step, what a stronger split changes (${bet.lost} days, ${bet.n} steps)`);
  check(r3.stars <= 1 && r3.miss >= 3 && /You took it along/.test(r3.all) && /A plan that would have worked/.test(r3.all), `everything on board earns at most one star, with a reason for each crate (${r3.stars} stars, ${r3.miss} reasons)`);

  // 8. level 3: no waits on the chart, questions to ask, and news at sea with the finished crates locked
  await page.evaluate(() => { const b = {}; for (const p of window.__docks.PUZZLES) if (p.level <= 2) b[p.id] = 3; localStorage.setItem('fdeg2.docks', JSON.stringify({ best: b, tries: 6 })); });
  await press('#round [data-back]');
  await waitDom(() => document.querySelectorAll('#round [data-job]:not([disabled])').length === 9);
  check(await page.evaluate(() => document.querySelectorAll('#round [data-job]:not([disabled])').length === 9), 'clearing levels 1 and 2 opens level 3');
  await openJob('returns', 9);
  const asks = await page.evaluate(() => ({ n: document.querySelectorAll('#round [data-ask]').length, notes: document.querySelectorAll('#round .sd-note').length }));
  const useful = await page.evaluate(() => window.__round.docks.v.asks.findIndex(a => a.f && !a.quiet));
  await press(`#round [data-ask="${useful}"]`);
  check(asks.n === 4 && await page.evaluate((n) => document.querySelectorAll('#round .sd-note').length === n + 1 && document.querySelectorAll('#round [data-ask]').length === 3, asks.notes), 'a question brings out another fact');
  await press('#round [data-ask]');
  check(await page.evaluate(() => !document.querySelector('#round [data-ask]') && /No questions left/.test(document.querySelector('#round .dk-asks').textContent)), 'two questions and no more');
  // the big crate: four ways to handle it; a cut folds the yard to a line and puts both parts on the dock
  const yd = await page.evaluate(() => ({ ways: document.querySelectorAll('#round [data-cut]').length, whole: document.querySelector('#round [data-cut="whole"]')?.getAttribute('aria-pressed'), rest: !!document.querySelector('#round [data-crate="rest"]') }));
  check(yd.ways === 4 && yd.whole === 'true' && !yd.rest, 'a job from level 2 on brings a crate too big to sail whole, with four ways to handle it');
  await press('#round [data-cut="layers"]');
  check(await page.evaluate(() => !!document.querySelector('#round [data-crate="rest"]') && !!document.querySelector('#round .dk-yard.shut') && window.__round.docks.v.big.how === 'layers'), 'a cut puts two parts on the dock');
  if (!vp.hasTouch) { // drag a crate off the dock: to the warehouse, onto the plan, and off the plan into the customs shed
    const drag = async (sel, to) => { const f = await page.evaluate((s, t) => { const a = document.querySelector(s); a.scrollIntoView({ block: 'nearest' }); const m = document.querySelector(t); if (!a.closest('.dk-side') || t.includes('place')) m.scrollIntoView({ block: 'nearest' }); const r = a.getBoundingClientRect(), q = m.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + (a.classList.contains('dk-c') ? 14 : r.height / 2), tx: q.left + q.width / 2, ty: q.top + q.height / 2 }; }, sel, to);
      await page.mouse.move(f.x, f.y); await page.mouse.down(); await page.mouse.move((f.x + f.tx) / 2, (f.y + f.ty) / 2, { steps: 4 }); await page.mouse.move(f.tx, f.ty, { steps: 4 }); await page.mouse.up(); await sleep(120); };
    const A = await page.evaluate(() => document.querySelector('#round .dk-c').dataset.crate);
    await drag(`#round [data-crate="${A}"]`, '#round [data-place="later"]'); check((await docks()).bins[A] === 'later', `a crate dropped on the warehouse is for later (${(await docks()).bins[A]})`);
    await drag(`#round [data-crate="${A}"]`, '#round .dk-lanes'); check((await docks()).bins[A] === 'now' && (await docks()).order.includes(A), 'a crate dropped on the plan sails');
    await drag(`#round [data-box="${A}"]`, '#round [data-place="blocked"]'); check((await docks()).bins[A] === 'blocked' && !(await docks()).order.includes(A) && await page.evaluate(() => !document.querySelector('.dk-ghost')), 'and dragged off the plan into the customs shed it waits for a yes');
  }
  if (SHOTS) await page.screenshot({ path: `/tmp/docks-${vp.name}-yard.png` });
  const g4 = await good(); await load(g4); await fix(g4);
  check(await page.evaluate(() => !document.querySelector('#round .dk-gap')) && /If nothing had to wait/.test(await line()), 'from level 3 the chart no longer shows who has to wait');
  await press('#round #dkSail'); await skipRun();
  check(await page.evaluate(() => /news for you/.test(document.querySelector('#round .sd-feed').textContent)), 'the voyage stops for news');
  await press('#round [data-on]'); await waitDom(() => !!document.querySelector('#round .dk-news'));
  const nw = await page.evaluate(() => ({ text: document.querySelector('#round .dk-news').textContent, lock: document.querySelectorAll('#round .dk-c.lock').length, seg: !!document.querySelector('#round .dk-c.lock .dk-seg') }));
  check(/sails on day \d+/.test(nw.text) && nw.lock > 0 && !nw.seg, `the news says when she sails now, and what is under way can't be changed (${nw.lock} locked)`);
  if (SHOTS) await page.screenshot({ path: `/tmp/docks-${vp.name}-news.png` });
  const g5 = await good(); await load(g5); await fix(g5);
  await press('#round #dkSail'); await skipRun(); await press('#round [data-on]'); await waitDom(() => !!document.querySelector('#round [data-why]')); await answer();
  check((await result()).stars === 3, 'planned again after the news, she still earns three stars');

  // 9. level 4: three questions out of five. Leaving in the middle of a plan and coming back keeps it
  await page.evaluate(() => { const b = {}; for (const p of window.__docks.PUZZLES) if (p.level <= 3) b[p.id] = 3; localStorage.setItem('fdeg2.docks', JSON.stringify({ best: b, tries: 9 })); });
  await press('#round [data-back]');
  await waitDom(() => !document.querySelector('#round [data-job="priorauth"]')?.disabled);
  await openJob('priorauth', 31);
  check(await page.evaluate(() => document.querySelectorAll('#round [data-ask]').length === 6 && window.__round.docks.v.rules.asks === 4 && /Ask before you cut/.test(document.querySelector('#round .dk-yard').textContent)), 'a level 4 job offers six questions, you may ask four, and one of them says where to cut');
  const keep = await page.evaluate(() => document.querySelector('#round [data-crate]').dataset.crate);
  await bin(keep, 'later'); await closeSheet(); await sleep(150);
  await page.evaluate(() => window.__bus.emit('hud:docks', { view: 'jobs' }));
  await waitDom(() => !!document.querySelector('#round .dk-cards'));
  check((await docks()).bins[keep] === 'later', 'closing the sheet keeps the plan you were making');
  await press('#round [data-back]');
  await waitDom(() => !!document.querySelector('#round [data-job]'));
  await press('#round [data-back]');

  // 10. First Crate: eight quick calls
  await waitDom(() => !!document.querySelector('#round [data-go="drill"]'));
  await press('#round [data-go="drill"]');
  await waitDom(() => !!document.querySelector('#round [data-pick]'));
  for (let i = 0; i < 8; i++) {
    const a = await page.evaluate(() => { const st = window.__round.docks; return window.__docks.drillSet(st.seed)[st.i].answer; });
    const k = i === 0 ? (a + 1) % 3 : a;
    if (!vp.hasTouch && i === 1) await page.keyboard.press(String(k + 1)); else await press(`#round [data-pick="${k}"]`);
    await waitDom(() => !!document.querySelector('#round #dkNext'));
    if (i === 0) check(await page.evaluate(() => /goes first|same time/.test(document.querySelector('#round .dk-because')?.textContent || '') && document.querySelectorAll('#round .sd-note').length === 1), 'each call shows what the customer said, and then the answer and why');
    await press('#round #dkNext');
  }
  await waitDom(() => !!document.querySelector('#round .yd-res'));
  const dr = await page.evaluate(() => document.querySelector('#round .yd-res .cr-title')?.textContent || '');
  check(/7 of 8 calls right/.test(dr), `First Crate ends in a result (${dr})`);
  if (SHOTS) await page.screenshot({ path: `/tmp/docks-${vp.name}-drill.png` });
  await closeSheet(); await sleep(200);

  // 11. M opens the World Map with the Docks marked
  await page.keyboard.press('m');
  await waitDom(() => !!document.querySelector('#round .wm-info'));
  check(await page.evaluate(() => (() => { const i = document.querySelector('#round .wm-info'); return !!i && i.dataset.region === 'docks' && /Decomposition Docks/.test(i.textContent) && /You are here/.test(i.textContent) && !!document.querySelector('#round .wm-region.here[data-region="docks"]'); })()), 'M in the Docks opens the World Map, marked "You are here"');
  await closeSheet(); await sleep(200);

  // 12. walk off the top edge: back on the same south road
  await page.evaluate(() => { const z = window.__world.zone; z.player.body.reset(20 * 16 + 8, 3 * 16); });
  await page.keyboard.down('ArrowUp');
  s = await waitFor(x => x.mode === 'city' && x.cityActive && !x.zone && !x.iris, 30000);
  await page.keyboard.up('ArrowUp');
  check(s.mode === 'city' && s.cityActive && !s.zone && !s.inZone, 'walking off the top of the Docks returns to the city');
  check(Math.abs(s.px - exit.x) < 40 && s.py > exit.y - 90, `you come back on the south road you left by (${Math.round(s.px)}, ${Math.round(s.py)})`);
  await sleep(1400);
  s = await snap();
  check(s.mode === 'city' && !s.zone, 'arriving does not bounce you straight back out');

  // 13. Back to HQ from inside the Docks
  await page.evaluate(() => { const c = window.__world.city; const e = c.edgeEnds.find(e => e.dir === 'south'); c.cancelPath(); c.player.body.reset(e.x * 16 + 6, e.y * 16 - 30); });
  await page.keyboard.down('ArrowDown');
  s = await waitFor(x => x.mode === 'zone' && x.zone && !x.iris, 30000);
  await page.keyboard.up('ArrowDown');
  check(s.zoneId === 'docks', 'entered the Docks again');
  check(await page.evaluate(() => window.__world.zone.litPennants >= 9), 'lit pennants stay lit on the next visit');
  await page.evaluate(() => window.__world.hud.gameMenu.open()); await sleep(200);
  await click('[data-a="hq"]');
  s = await waitFor(x => x.mode === 'city' && x.cityActive && !x.zone && !x.iris, 30000);
  check(s.mode === 'city' && !s.zone && !s.inZone && s.cityState === 'city', 'Back to HQ from the Docks puts you in the city');

  check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  await page.close();
}
await browser.close();
console.log(fails ? `\n${fails} failure(s)` : '\nall docks checks passed');
process.exit(fails ? 1 : 0);
