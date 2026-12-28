// Four faults a playtest found round the maps and the buildings, each checked everywhere it could happen:
//  1. on a phone, no door bubble lies on the small map, a panel or a button (KAN-764)
//  2. in a browser without WebGL, the maps show every company's own building, the same as with it (KAN-767)
//  3. keys pressed while a sheet is open never move the player or press the door behind it (KAN-772)
//  4. a click on open ground beside or behind a building walks to that ground, and a click on the building to its door (KAN-775)
//   node tests/world/mapfaults.mjs [--no-build] [--only=1,2]
import puppeteer from 'puppeteer';
import { PHONES } from '../sizes.mjs';
import { execSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const only = (process.argv.find(a => a.startsWith('--only=')) || '--only=1,2,3,4').slice(7).split(',').map(Number), has = (n) => only.includes(n);
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const errors = [];
async function open(w, h, { touch = false, plain = false } = {}) {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', ...(plain ? ['--disable-gpu', '--disable-3d-apis'] : ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'])] });
  const page = await browser.newPage(); await page.setViewport({ width: w, height: h, isMobile: touch, hasTouch: touch, deviceScaleFactor: 1 });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.setRequestInterception(true);
  page.on('request', (r) => (/^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' })));
  await page.evaluateOnNewDocument(() => { try { localStorage.setItem('fdeg2.settings', JSON.stringify({ season: 'summer', weather: 'clear' })); } catch (e) { /* none */ } });
  await page.goto(pathToFileURL(path.join(ROOT, 'game/dist/index.html')).href, { waitUntil: 'load' }); await ready(page); await sleep(1200);
  return { browser, page };
}
const ready = (page, place) => page.waitForFunction((p) => window.__world?.city?.player && window.__world.mode === 'city' && (!p || window.__world.city.place === p), { timeout: 30000 }, place);
const go = async (page, place) => { await page.evaluate((p) => { const c = window.__world.city; if (c.place !== p) c.switchPlace(p, { quick: true }); }, place); await ready(page, place); await sleep(900); };
const until = async (page, fn, ms, ...a) => { const t = Date.now(); for (;;) { const v = await page.evaluate(fn, ...a); if (v || Date.now() - t > ms) return v; await sleep(120); } };

// ---- 1. the bubble and the small map
if (has(1)) for (const [w, h, touch] of [...(PHONES ? [[390, 844, true], [360, 640, true], [844, 390, true]] : []), [1280, 800], [1440, 900]]) {
  const { browser, page } = await open(w, h, { touch });
  for (const place of ['city', 'park']) {
    await go(page, place);
    const bad = [], n = await page.evaluate(() => window.__world.city.lots.filter(l => l.signBox).length); let taps = 0;
    for (let i = 0; i < n; i++) {
      const r = await page.evaluate(async (i) => {
        const c = window.__world.city, l = c.lots.filter(l => l.signBox)[i];
        c.cancelPath?.(); c.player.body.reset(l.stand.x, l.stand.y); c.cameras.main.centerOn(l.stand.x, l.stand.y); await new Promise(r => setTimeout(r, 550));
        const p = document.querySelector('#hud .prompt'), a = p.getBoundingClientRect(); if (p.classList.contains('hidden')) return { id: l.id || l.kind, on: ['no bubble'] };
        const on = [...document.querySelectorAll('#hud .hud-panel, #hud .btn, #hud .minimap')].filter(e => e.offsetWidth).filter(e => { const b = e.getBoundingClientRect(); return Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1; }).map(e => e.className.split(' ')[0]);
        const m = document.querySelector('#hud .minimap'), b = m.getBoundingClientRect(), top = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2);
        return { id: l.id || l.kind, on, tap: !b.width || m.contains(top), off: a.left < 0 || a.right > innerWidth || a.top < 0 || a.bottom > innerHeight };
      }, i);
      if (r.on.length) bad.push(`${r.id} on ${r.on.join(' and ')}`); if (r.off) bad.push(`${r.id} off the screen`); if (r.tap) taps++;
    }
    check(!bad.length, `${w}x${h} ${place}: at all ${n} doors the bubble is clear of the small map, panels and buttons (${bad.join('; ') || 'all clear'})`);
    check(taps === n, `${w}x${h} ${place}: a tap on the middle of the small map reaches it at every door (${taps} of ${n})`);
  }
  await browser.close();
}

// ---- 2. the maps' little buildings, with and without WebGL
if (has(2)) {
  const shots = {};
  for (const plain of [false, true]) {
    const { browser, page } = await open(1280, 800, { plain });
    const gl = await page.evaluate(() => !!window.__world.city.game.renderer.gl); check(gl === !plain, `${plain ? 'a browser without' : 'a browser with'} WebGL (${gl ? 'WebGL' : 'canvas'})`);
    shots[plain] = await page.evaluate(async () => {
      const out = {};
      for (const place of ['city', 'park']) {
        const c = window.__world.city; if (c.place !== place) { c.switchPlace(place, { quick: true }); while (window.__world.mode !== 'city' || window.__world.city.place !== place) await new Promise(r => setTimeout(r, 100)); }
        for (const l of window.__world.city.lots.filter(l => l.parts)) { const { c: cv } = window.__mapIcon(l.parts[0].frame.name.split('|')[0], 60, 60, 60, 60); out[l.id || l.kind] = [cv.width, ...cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data]; }
      }
      return out;
    });
    await browser.close();
  }
  const ids = Object.keys(shots.false), bad = [];
  for (const id of ids) { const a = shots.false[id], b = shots.true[id]; let n = 0, solid = 0; for (let i = 1; i < a.length; i += 4) { if (a[i + 3]) solid++; if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) + Math.abs(a[i + 3] - b[i + 3]) > 60) n++; } if (!solid || n > solid * 0.02) bad.push(`${id} ${Math.round(n / Math.max(1, solid) * 100)}% different`); }
  check(ids.length >= 31 && !bad.length, `without WebGL all ${ids.length} buildings look the same on the maps as with it (${bad.join(', ') || 'all the same'})`);
}

// ---- 3. an open sheet has the keys
if (has(3)) {
  const { browser, page } = await open(1280, 800);
  const pos = () => page.evaluate(() => { const p = window.__world.city.player; return [p.x, p.y]; }), dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const sheets = [['the World Map', 'hud:worldmap', '.wm-views button'], ['the Learning Center', 'hud:learn', null], ['the notes', 'hud:notes', null]];
  for (const [name, event, focus] of sheets) {
    await page.evaluate((e) => window.__bus.emit(e, {}), event); await sleep(600);
    const open = await page.evaluate((f) => { if (f) document.querySelector(f)?.focus(); return document.body.classList.contains('rd-sheet-open'); }, focus);
    const a = await pos();
    for (const key of ['ArrowRight', 'ArrowDown', 'a']) { await page.keyboard.down(key); await sleep(500); await page.keyboard.up(key); }
    const b = await pos(); check(open && dist(a, b) < 0.5, `${name}: arrow keys and A leave the player where they stand (moved ${dist(a, b).toFixed(1)})`);
    // a key still down when the sheet closes doesn't walk them off either, and the next press does
    await page.keyboard.down('ArrowRight'); await sleep(200);
    await page.evaluate(() => document.querySelector('#shX').click()); await sleep(300); for (let i = 0; i < 4; i++) { await page.keyboard.down('ArrowRight'); await sleep(80); }
    const c = await pos(); await page.keyboard.up('ArrowRight'); check(dist(b, c) < 0.5, `${name}: nor does a key still held as it closes (moved ${dist(b, c).toFixed(1)})`);
  }
  { const a = await pos(); await page.keyboard.down('ArrowDown'); for (let i = 0; i < 80 && dist(a, await pos()) <= 5; i++) await sleep(100); await page.keyboard.up('ArrowDown'); await sleep(200); check(dist(a, await pos()) > 4, `with every sheet closed the keys walk again (${dist(a, await pos()).toFixed(1)})`); }
  // at an open company's door: Enter and Space on the sheet's Close button only close the sheet
  for (const key of ['Enter', 'Space']) {
    await page.evaluate(() => { const c = window.__world.city, l = c.weekly || c.lots.find(l => l.company?.unlocked); c.cancelPath?.(); c.player.body.reset(l.stand.x, l.stand.y); }); await sleep(700);
    await page.keyboard.press('m'); await sleep(500);
    await page.evaluate(() => { window.__world.hud.gameMenu.close(); window.__bus.emit('hud:worldmap', {}); }); await sleep(600);
    const shown = await page.evaluate(() => { document.querySelector('#shX').focus(); return { door: !!window.__world.city.active, open: document.body.classList.contains('rd-sheet-open') }; });
    await page.keyboard.press(key); await sleep(1800);
    const after = await page.evaluate(() => ({ mode: window.__world.mode, state: window.__world.city.state, open: document.body.classList.contains('rd-sheet-open') }));
    check(shown.door && shown.open && !after.open && after.mode === 'city' && after.state === 'city', `${key} on the World Map's Close button at a door only closes the map (${JSON.stringify(after)})`);
    if (after.mode !== 'city') break;
  }
  await browser.close();
}

// ---- 4. clicks near buildings
if (has(4)) {
  const { browser, page } = await open(1280, 800);
  for (const place of ['city', 'park']) {
    await go(page, place);
    const r = await page.evaluate(() => {
      const c = window.__world.city, T = 16, open = [], doors = []; let tried = 0;
      const seen = (l, x, y) => l.parts.some(p => { const f = p.frame, big = f.texture.customData.big || f.source.image, d = f.texture.customData.density || 1, u = x - (p.x - p.displayOriginX), v = y - (p.y - p.displayOriginY); if (u < 0 || v < 0 || u >= f.cutWidth || v >= f.cutHeight) return false; const q = seen.c ||= Object.assign(document.createElement('canvas'), { width: 1, height: 1 }).getContext('2d', { willReadFrequently: true }); q.clearRect(0, 0, 1, 1); q.drawImage(big, Math.floor((f.cutX + u) * d), Math.floor((f.cutY + v) * d), 1, 1, 0, 0, 1, 1); return q.getImageData(0, 0, 1, 1).data[3] > 40; });
      const vol = c.lots.filter(l => l.parts);
      for (const l of vol) {
        for (let y = Math.ceil(l.top / T); y * T + 8 < l.bottom; y++) for (let x = Math.ceil(l.left / T); x * T + 8 < l.left + l.w; x++) {
          const wx = x * T + 8, wy = y * T + 11; if (!c.grid.walkable(x, y) || vol.some(o => seen(o, wx, wy))) continue; // open ground you can see, inside the picture's frame
          tried++; /* a tile walled in on every side ends beside it */ c.cancelPath?.(); c.player.body.reset(c.lots.find(k => k !== l && k.stand).stand.x, c.lots.find(k => k !== l && k.stand).stand.y); c.tapMove(wx, wy);
          const e = c.path?.at(-1); if (!e || c.pathLot || Math.hypot(e[0] - wx, e[1] - wy) > 24) open.push(`${l.id || l.kind} at ${wx},${wy}`);
        }
        c.cancelPath?.(); const ox = l.opening.x + l.opening.w / 2, oy = l.opening.y + l.opening.h / 2; c.tapMove(ox, oy); if (c.pathLot !== l) doors.push(l.id || l.kind);
        c.cancelPath?.(); const s = l.signBox; if (s) { c.tapMove(s.x + s.w / 2, s.y + s.h / 2); if (c.pathLot !== l) doors.push(`${l.id || l.kind} by its name`); }
        c.cancelPath?.(); c.walkToLot(l.id || l.kind); if (c.pathLot !== l) doors.push(`${l.id || l.kind} from the map`);
      }
      c.cancelPath?.(); return { tried, open, doors, n: vol.length };
    });
    check(!r.open.length, `${place}: a click on open ground round the buildings walks to it, ${r.tried} spots (${r.open.length ? `${r.open.length} went to a door: ${r.open.slice(0, 6).join('; ')}` : 'all of them'})`);
    check(!r.doors.length, `${place}: a click on a door or a name, and "walk there" on the map, still lead to all ${r.n} doors (${r.doors.join(', ') || 'all of them'})`);
  }
  // standing on open ground inside a building's frame, clear of the building, nothing fades and no outline shows; behind
  // its roof both still do
  {
    const r = await page.evaluate(() => {
      const c = window.__world.city, wrong = []; let open = 0, behind = 0;
      for (const l of c.lots.filter(l => l.parts)) for (let y = Math.ceil(l.top / 16); y * 16 < l.bottom - 30; y++) for (let x = Math.ceil(l.left / 16); x * 16 + 8 < l.left + l.w; x++) {
        if (!c.grid.walkable(x, y)) continue; const px = x * 16 + 8, py = y * 16 + 11, o = c.occ.list.filter(o => o.kind === 'building' && o.covers);
        let n = 0; for (let i = -5; i <= 5; i += 2) for (let j = -25; j <= -3; j += 2) if (o.some(b => py < b.front && b.covers(px + i, py + j))) n++;
        const hit = c.occ.which(px, py), h = hit && hit.kind === 'building'; if (n === 0) { open++; if (h) wrong.push(`${hit.id} fades at ${px},${py}`); } if (n >= 60) { behind++; if (!h) wrong.push(`nothing fades at ${px},${py}`); }
      }
      return { open, behind, wrong };
    });
    check(r.open > 40 && r.behind > 40 && !r.wrong.length, `buildings fade only when they hide you: ${r.open} open spots, ${r.behind} behind a roof (${r.wrong.slice(0, 5).join('; ') || 'all right'})`);
  }
  // the spot from the report, behind Larchmont, walked for real with the mouse
  await go(page, 'city');
  const spot = await page.evaluate(() => {
    const c = window.__world.city, l = c.lots.find(l => l.style === 'co_larchmont' || /larchmont/.test(l.parts?.[0]?.frame.name || '')); let to = null;
    for (let y = Math.floor(l.top / 16); y * 16 < l.top + l.h * 0.5 && !to; y++) for (let x = Math.floor(l.left / 16) + 1; x * 16 < l.left + l.w - 16; x++) if (c.grid.walkable(x, y) && y * 16 + 11 > l.top + 2) { to = [x * 16 + 8, y * 16 + 11]; break; }
    if (!to) return null; const away = (dx) => c.grid.nearestWalkable(Math.floor((to[0] + dx) / 16), Math.floor((to[1] - 3) / 16)), far = (g) => Math.abs(g[0] * 16 + 8 - to[0]) >= 32, s = [-64, 64, -96, 96].map(away).find(g => g && far(g)); c.player.body.reset(s[0] * 16 + 8, s[1] * 16 + 11); return to;
  });
  if (spot) {
    await sleep(600); await page.waitForFunction(() => { const v = window.__world.city.cameras.main.worldView, k = `${v.x.toFixed(1)},${v.y.toFixed(1)}`, same = window.__cam === k; window.__cam = k; return same; }, { polling: 400, timeout: 9000 }); // (the camera has caught up)
    const at = await page.evaluate((s) => window.__world.city.toScreen(...s), spot); await page.mouse.click(...at); await sleep(300);
    const end = await until(page, (s) => { const c = window.__world.city, p = c.player; return !c.path && Math.hypot(p.x - s[0], p.y - s[1]) < 10 && [p.x, p.y].map(Math.round); }, 9000, spot);
    check(!!end, `a mouse click on the path behind Larchmont walks there (${spot} asked, ${end || await page.evaluate(() => { const p = window.__world.city.player; return [p.x, p.y].map(Math.round); })} reached)`);
  } else console.log('note  no open ground lies inside Larchmont\'s frame any more');
  await browser.close();
}
check(errors.length === 0, `no page errors ${errors.slice(0, 2).join(' | ')}`);
console.log(fails ? `\nmapfaults: ${fails} check(s) failed` : '\nmapfaults: all checks passed');
process.exit(fails ? 1 : 0);
