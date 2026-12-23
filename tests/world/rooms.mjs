// Business insides: the Harbour Master's office (Decomposition Docks), the Drafting Hall (Blueprint Works) and the Switch
// House (Integration Yard) each have a room you walk into. The door takes you in; the room fills most of the screen;
// you can walk to every spot; each person talks; each piece of furniture opens its game or answers; nothing in a room
// overlaps, every bit of floor can be walked to from the door and nothing traps you; walking down through the doorway (or the door spot) puts you back outside at the door. Desktop and phone.
//   node tests/world/rooms.mjs [--no-build] [--shots] [--only=desktop|phone] [--room=docks|works|yard]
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
const ROOM = process.argv.find(a => a.startsWith('--room='))?.slice(7);
const ONLY = process.argv.find(a => a.startsWith('--only='))?.slice(7);

// Per business: the door spot outside, the person inside, and what each piece of furniture does.
const ROOMS = [
  { id: 'docks', door: 'office', person: 'harbourmaster', name: /Ines/, sheet: 'Decomposition Docks',
    opens: [['board', 'Decomposition Docks', () => window.__round.docks?.view === 'jobs'], ['chart', 'Decomposition Docks', () => window.__round.docks?.view === 'drill']],
    says: ['log'] },
  { id: 'works', door: 'hall', person: 'lead', name: /Teo/, sheet: 'Blueprint Works',
    opens: [['drafting', 'Blueprint Works', () => true], ['incidents', 'Blueprint Works', () => window.__round.works?.game === 'breaks' || !!document.querySelector('#round .wk-brk, #round [data-break]')]],
    says: ['plans'] },
  { id: 'yard', door: 'house', person: 'operator', name: /Juno/, sheet: 'Integration Yard',
    opens: [['console', 'Integration Yard', () => true], ['patch', 'Integration Yard', () => window.__round.yard?.game === 'map'], ['clock', 'Integration Yard', () => window.__round.yard?.game === 'night'], ['printer', 'Integration Yard', () => window.__round.yard?.game === 'logs'], ['cabinet', null, () => true]],
    says: [] },
];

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
  await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => /I.ll explore/.test(b.textContent)); if (b) b.click(); });
  await sleep(200);

  const snap = () => page.evaluate(() => {
    const w = window.__world, z = w.zone;
    return { mode: w.mode, zoneId: z?.zoneId || null, room: z?.room || null, iris: !!w.hud?.irisClosed, leaving: !!z?.leaving,
      sheet: document.querySelector('#round .rd-sheet .top b')?.textContent || null, px: z?.player?.x, py: z?.player?.y };
  });
  const waitFor = async (pred, ms = 8000) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await snap(); if (pred(s)) return s; await sleep(100); } return s; };
  const interact = () => page.evaluate(() => window.__bus.emit('hud:interact', {}));
  const closeSheet = () => page.evaluate(() => document.querySelector('#round #shX')?.click());
  const hush = () => page.evaluate(() => document.querySelectorAll('#speech .sp-bubble').forEach(b => b.remove()));
  const spot = (k) => page.evaluate((k) => { const z = window.__world.zone, s = z.L.spots(z).find(x => x.kind === k); return s ? { x: s.door.x, y: s.door.y } : null; }, k);
  const stand = (k) => page.evaluate((k) => { const z = window.__world.zone, sp = z.L.spots(z).find(x => x.kind === k); z.target = null; z.player.body.reset(sp.door.x, sp.door.y + 12); return !!sp; }, k);
  // Walk there the way taps do (z.target), by the open floor in front of the door, as a player walks round furniture;
  // true when the spot lights up.
  const tapWalk = async (x, y, until) => {
    await page.evaluate((x, y) => { const z = window.__world.zone; z.target = { x, y }; z.stuck = 0; }, x, y);
    const t0 = Date.now();
    while (Date.now() - t0 < 16000) { if (await page.evaluate(until)) return true; await sleep(100); }
    return false;
  };
  const walkTo = async (k) => {
    const sp = await spot(k); if (!sp) return false;
    const hub = await page.evaluate(() => { const z = window.__world.zone; return { x: z.W * 8, y: z.H * 16 - 38 }; });
    await tapWalk(hub.x, hub.y, () => !window.__world.zone.target);
    await tapWalk(sp.x, sp.y + 10, () => !window.__world.zone.target);
    return page.evaluate((k) => window.__world.zone.active?.kind === k, k);
  };

  for (const R of ROOMS) {
    if (ROOM && R.id !== ROOM) continue;
    console.log(`  ${R.id}`);
    await page.evaluate((id) => window.__bus.emit('zone:enter', { id }), R.id);
    let s = await waitFor(x => x.mode === 'zone' && x.zoneId === R.id && !x.iris, 10000);
    check(s.zoneId === R.id, `into the ${R.id}`);
    await sleep(400);
    const doorAt = await spot(R.door);
    const info = await page.evaluate((k) => { const z = window.__world.zone; return z.L.info(z, z.L.spots(z).find(x => x.kind === k)); }, R.door);
    check(/GO IN/.test(info?.key || ''), `the door's prompt says it goes in (${info?.key})`);

    // the door takes you in
    await stand(R.door); await sleep(250);
    await interact();
    s = await waitFor(x => x.room === 'inside' && !x.iris && !x.leaving, 8000);
    check(s.zoneId === R.id && s.room === 'inside' && !s.sheet, `the door takes you inside, with no sheet over the room`);
    await sleep(500);
    const lay = await page.evaluate(() => {
      const z = window.__world.zone, cam = z.cameras.main, ww = z.W * 16, wh = z.H * 16;
      const shown = Math.min(1, (ww * cam.zoom) / cam.width) * Math.min(1, (wh * cam.zoom) / cam.height);
      const fill = Math.min(1, (ww * cam.zoom) / cam.width);
      if (z.L.floor) { // a floor plan (plan-room.js): furniture never stands in other furniture, and every room can be walked into
      const f = z.L.floor, walls = f.solids.length - (z.L.plan.items || []).length, parts = f.solids.slice(-Math.max(0, [...z.L.plan.items].length)).filter(q => q.w < 200), bad = [];
      for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) { const a = parts[i], b = parts[j]; if (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 6 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 6) bad.push(`${Math.round(a.x / 16)},${Math.round(a.y / 16)}/${Math.round(b.x / 16)},${Math.round(b.y / 16)}`); }
      const seen = new Set(); for (let y = 0; y < f.nav.h; y++) for (let x = 0; x < f.nav.w; x++) if (f.ok[f.nav.idx(x, y)]) seen.add(f.g.at(x >> 1, y >> 1)); const shut = Object.keys(z.L.plan.rooms).filter(k => !seen.has(k)).map(k => z.L.plan.rooms[k].name);
      return { cutOff: [], n: parts.length, floor: 999, zoom: cam.zoom, shown, fill, n: parts.length, bad, shut, rooms: Object.keys(z.L.plan.rooms).length, spawn: [Math.round(z.player.x), Math.round(z.player.y)], spots: z.L.spots(z).map(s => s.kind) };
      }
      // furniture never overlaps other furniture: where it touches the floor, for the rooms drawn by room-kit.js (a thing
      // may stand in front of another there), else its whole picture
      const parts = z.roomParts?.length ? z.roomParts.flatMap(p => p.solids.map(s => ({ k: p.k, x: s.x, y: s.y, w: s.w, h: s.h }))) : z.children.list.filter(o => o.type === 'Image' && /^biz_/.test(o.texture?.key || '')).map(o => ({ k: o.texture.key, x: o.x, y: o.y, w: o.displayWidth, h: o.displayHeight }));
      const bad = [];
      for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) {
        const a = parts[i], b = parts[j];
        if (a.k !== b.k && a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h) bad.push(`${a.k}/${b.k}`);
      }
      // flood the floor with a pair of feet (10 x 6) from the door
      const solid = [...z.solids3d, ...z.colliders.filter(c => c.body).map(c => ({ x: c.body.x, y: c.body.y, w: c.body.width, h: c.body.height }))];
      const free = (x, y) => !solid.some(s => x - 5 < s.x + s.w && x + 5 > s.x && y - 7 < s.y + s.h && y - 1 > s.y), S = 4, grid = new Map(), seen = new Set(), key = (x, y) => y * 1000 + x;
      for (let y = 40; y < wh - 12; y += S) for (let x = 16; x < ww - 12; x += S) if (free(x, y)) grid.set(key(x, y), [x, y]);
      const todo = [[208, 236]]; seen.add(key(208, 236)); while (todo.length) { const [x, y] = todo.pop(); for (const [dx, dy] of [[S, 0], [-S, 0], [0, S], [0, -S]]) { const k = key(x + dx, y + dy); if (grid.has(k) && !seen.has(k)) { seen.add(k); todo.push([x + dx, y + dy]); } } }
      const cutOff = z.L.spots(z).filter(s => ![...seen].some(k => Math.abs(k % 1000 - s.door.x) <= S && Math.abs(Math.floor(k / 1000) - s.door.y - 10) <= S)).map(s => s.kind), shut = [...grid.keys()].filter(k => !seen.has(k)).length;
      return { cutOff, shut, floor: grid.size, zoom: cam.zoom, shown, fill, n: new Set(parts.map(p => p.k)).size, bad, spawn: [Math.round(z.player.x), Math.round(z.player.y)], spots: z.L.spots(z).map(s => s.kind) };
    });
    check(lay.n >= 4 && !lay.bad.length, `${lay.n} pieces of furniture, none overlapping${lay.bad.length ? ': ' + lay.bad.join(', ') : ''}`);
    check(!lay.cutOff.length && lay.floor > 800, `from the door you can walk to every spot${lay.cutOff.length ? ': not to ' + lay.cutOff.join(', ') : ''}`);
    check(Array.isArray(lay.shut) ? !lay.shut.length : lay.shut === 0, `no floor or room you can see but not reach (${lay.shut} of ${lay.floor} places)`);
    check(vp.name === 'phone' ? lay.zoom >= 2 : lay.fill > 0.85, `the room fills the screen (zoom ${lay.zoom}, ${Math.round(lay.fill * 100)}% of the width)`);
    check(lay.spots.includes('door') && lay.spots.includes(R.person), `the room has a person and a way out (${lay.spots.join(', ')})`);
    if (SHOTS) await page.screenshot({ path: `/tmp/room-${R.id}-${vp.name}.png` });

    // walk to the person and talk
    check(await walkTo(R.person), `you can walk to the ${R.person}`);
    await interact(); await sleep(300);
    const said = await page.evaluate(() => document.querySelector('#speech .sp-bubble')?.textContent || '');
    check(R.name.test(said) && said.length > 30, `the ${R.person} answers (${said.slice(0, 60)})`);
    if (SHOTS) await page.screenshot({ path: `/tmp/room-${R.id}-${vp.name}-talk.png` });
    await hush();

    // every piece that opens a game, walked to from where you are
    for (const [k, title, ok] of R.opens) {
      check(await walkTo(k), `you can walk to the ${k}`);
      await interact();
      s = await waitFor(x => !!x.sheet, 3000);
      if (title) check(s.sheet === title && await page.evaluate(ok), `the ${k} opens ${title} in the right place (${s.sheet})`);
      else check(!!s.sheet, `the ${k} opens a sheet (${s.sheet})`);
      if (SHOTS && k === R.opens[1]?.[0]) await page.screenshot({ path: `/tmp/room-${R.id}-${vp.name}-${k}.png` });
      await closeSheet(); await sleep(250);
      check(!(await snap()).sheet, `the ${k}'s sheet closes back to the room`);
    }
    for (const k of R.says) {
      check(await walkTo(k), `you can walk to the ${k}`);
      await interact(); await sleep(300);
      const t = await page.evaluate(() => document.querySelector('#speech .sp-bubble')?.textContent || '');
      check(t.length > 20, `the ${k} answers (${t.slice(0, 60)})`);
      await hush();
    }

    // the people at work: each can be walked up to, has a numbered line or says it and is done, and goes back to work
    const staff = await page.evaluate(() => (window.__world.zone.L.plan?.staff || window.__world.zone.L.staff).map((p, n) => ({ n, name: p.name })));
    for (const p of staff) {
      const sp = await page.evaluate((n) => { const z = window.__world.zone, s = z.L.spots(z).find(x => x.kind === 'worker' && x.n === n); return { x: s.door.x, y: s.door.y }; }, p.n);
      await tapWalk(sp.x, sp.y + 10, () => !window.__world.zone.target); const on = await page.evaluate(n => window.__world.zone.active?.kind === 'worker' && window.__world.zone.active.n === n, p.n); await interact(); await sleep(250);
      const t = await page.evaluate(() => document.querySelector('#speech .sp-bubble')?.textContent || ''); await page.keyboard.press('Escape'); await sleep(250);
      check(on && t.includes(p.name) && await page.evaluate(() => !document.querySelector('#speech .sp-bubble:not(.out)')), `${p.name} can be walked up to, talks and lets you go${on ? '' : ' (not offered: ' + JSON.stringify(await page.evaluate(() => { const z = window.__world.zone; return [z.active?.kind, z.active?.n, Math.round(z.player.x), Math.round(z.player.y), !!z.conversation, document.body.className]; })) + ')'} (${t.slice(0, 24)})`);
    }

    // walk down out of the doorway: back outside, at the door
    check(await walkTo('door'), 'you can walk back to the door');
    await page.keyboard.down('ArrowDown');
    s = await waitFor(x => x.room === null && x.zoneId === R.id && !x.iris && !x.leaving, 20000);
    await page.keyboard.up('ArrowDown');
    await sleep(300);
    s = await snap();
    check(s.room === null && s.zoneId === R.id, 'walking down through the doorway puts you back outside');
    check(Math.abs(s.px - doorAt.x) < 16 && s.py > doorAt.y && s.py - doorAt.y < 40, `outside, you stand at the door (${Math.round(s.px)},${Math.round(s.py)} vs door ${doorAt.x},${doorAt.y})`);
    if (SHOTS) await page.screenshot({ path: `/tmp/room-${R.id}-${vp.name}-out.png` });

    // in again, and out with the door spot
    await stand(R.door); await sleep(200); await interact();
    s = await waitFor(x => x.room === 'inside' && !x.iris && !x.leaving, 8000);
    await stand('door'); await sleep(200); await interact();
    s = await waitFor(x => x.room === null && !x.iris && !x.leaving, 8000);
    check(s.room === null && s.zoneId === R.id, 'the door spot inside also takes you out');

    await page.evaluate(() => window.__bus.emit('zone:leave', {}));
    s = await waitFor(x => x.mode === 'city' && !x.iris, 10000);
    check(s.mode === 'city', 'back to the city');
    await sleep(300);
  }
  check(!errors.length, `no console errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  await page.close();
}
await browser.close();
console.log(fails ? `\n${fails} check(s) failed` : '\nall rooms ok');
process.exit(fails ? 1 : 0);
