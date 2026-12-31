// Walking behind buildings, in the game: in the city you can walk from the street behind a company's
// building down to its base (where it stops you), the building fades and a pale outline of you shows while
// you're hidden, and from back there a tap on the door walks you round to the front, where it all clears.
// Then the same at The Spire (walk down behind the tower, round its side, out in front) and the Switch
// House in the Integration Yard. Desktop and phone.
//   node tests/world/behind.mjs [--no-build] [--shots]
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
const SHOTS = process.argv.includes('--shots');
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const vp of sizes([{ name: 'desktop', width: 1280, height: 800 }, { name: 'phone', width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }])) {
  console.log(`--- ${vp.name}`);
  const page = await browser.newPage();
  await page.setViewport(vp);
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/net::|Failed to load resource|fonts\.g/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.setRequestInterception(true);
  page.on('request', (r) => { const u = r.url(); if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) return r.continue(); return r.respond({ status: 200, body: '' }); });
  await page.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch (e) {} });
  const load = async () => {
    await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 20000 });
    await sleep(600);
  };
    // headless frames are slow, so hold a key until the player has stopped moving (or a time limit)
  const holdUntilStill = async (key, max = 14000) => {
    const pos = () => page.evaluate(() => { const s = window.__world.mode === 'zone' ? window.__world.zone : window.__world.city; return s.player.x * 1000 + s.player.y; });
    await page.keyboard.down(key);
    const t0 = Date.now(); let last = await pos(), still = 0;
    while (Date.now() - t0 < max) { await sleep(150); const now = await pos(); still = Math.abs(now - last) < 0.5 ? still + 150 : 0; last = now; if (still >= 900) break; }
    await page.keyboard.up(key); await sleep(150);
  };
  await load();

  // ---------------------------------------------------------------- city
  const lot = await page.evaluate(() => {
    const c = window.__world.city;
    // a company building on a southern block: the sidewalk runs right behind it
    const l = c.lots.filter(l => l.kind === 'company' && l.top > 32 * 16).sort((a, b) => a.cx - b.cx)[0] || c.lots.find(l => l.kind === 'company');
    return { id: l.id, cx: l.left + l.w / 2, left: l.left, top: l.top, w: l.w, h: l.h, depth: l.depth, base: l.base, vol: !!l.vol, stand: l.stand };
  });
  check(!!lot.base && lot.base.h <= (lot.vol ? lot.h * 0.45 : 30), `${lot.id}: only the ground it stands on blocks (${lot.base && lot.base.h}px of a ${lot.h}px building)`);
  // start on the sidewalk just behind (above) the building and walk down into the space behind it
  await page.evaluate((l) => { const c = window.__world.city; c.cancelPath(); c.player.body.reset(l.cx + 6, l.top - 4); }, lot);
  await sleep(200);
  await holdUntilStill('ArrowDown');
  let st = await page.evaluate((id) => {
    const c = window.__world.city, p = c.player, l = c.lots.find(x => x.id === id);
    return { x: p.x, y: p.y, hiddenBy: c.occ.hiddenBy, alpha: l.img.alpha, signA: l.sign ? l.sign.alpha : l.img.alpha, ghost: !!(c.occ.ghost && c.occ.ghost.visible && c.occ.ghost.alpha > 0.3), pAlpha: p.alpha, depthOk: p.depth < l.depth };
  }, lot.id);
  check(st.y > lot.top + 60 || (lot.vol && st.y > lot.base.y - 6), `walked down behind the building, well past where its roof starts (feet ${Math.round(st.y - lot.top)}px below its top)`);
  check(st.y <= lot.base.y + 3, `stopped by the ground base, not walked through it (feet at ${Math.round(st.y)}, base starts ${lot.base.y})`);
  check(st.depthOk, 'the building is drawn over you while you are behind it');
  check(st.hiddenBy === lot.id, `the game knows you are behind ${lot.id} (${st.hiddenBy})`);
  check(st.alpha < 0.8 && st.signA < 0.8, `the building and its sign fade while you are behind it (alpha ${st.alpha.toFixed(2)})`);
  check(st.ghost, 'a pale outline of you shows through the building');
  check(st.pAlpha === 1, 'you yourself stay fully drawn');
  if (SHOTS) await page.screenshot({ path: `/tmp/behind-${vp.name}-city.png` });
  // the walk grid lets you path back there too, and a tap on the building walks you round to its door
  const walkable = await page.evaluate((l) => { const c = window.__world.city; return c.grid.walkable(Math.floor(l.cx / 16), Math.floor(l.base.y / 16) - 1); }, lot); // the first whole tile behind it
  check(walkable, 'the walk grid counts the space behind the building as open ground');
  await page.evaluate((l) => { const c = window.__world.city; c.tapMove(l.cx, l.top + l.h / 2); }, lot);
  const t0 = Date.now(); let near = null;
  while (Date.now() - t0 < 25000) {
    near = await page.evaluate((l) => { const c = window.__world.city, p = c.player; return { d: Math.hypot(p.x - l.stand.x, p.y - l.stand.y), path: !!c.path, y: p.y, active: c.active?.id || null }; }, lot);
    if (!near.path && near.d < 20) break; await sleep(150);
  }
  check(near.d < 20, `a tap on the building walks you round from behind it to its door (${Math.round(near.d)}px away)`);
  await sleep(500); await page.waitForFunction((id) => window.__world.city.lots.find(x => x.id === id).img.alpha === 1, { timeout: 6000 }, lot.id).catch(() => {});
  st = await page.evaluate((id) => { const c = window.__world.city, l = c.lots.find(x => x.id === id); return { hiddenBy: c.occ.hiddenBy, alpha: l.img.alpha, ghost: !!(c.occ.ghost && c.occ.ghost.visible), active: c.active?.id || null, mode: window.__world.mode }; }, lot.id);
  check(st.hiddenBy === null && st.alpha === 1 && !st.ghost, `out in front: the building is solid again and the outline is gone (alpha ${st.alpha})`);
  check(st.active === lot.id, `the door still works from the front (${st.active})`);
  // straight up into the base from the street: still blocked
  await page.evaluate((l) => { const c = window.__world.city; c.cancelPath(); c.player.body.reset(l.base.x + 20, l.base.y + l.base.h + 14); }, lot);
  await holdUntilStill('ArrowUp', 4000);
  const yUp = await page.evaluate(() => window.__world.city.player.y);
  check(yUp >= lot.base.y + lot.base.h - 2, `walking up into the front of the building stops at its base (feet ${Math.round(yUp)}, base front ${lot.base.y + lot.base.h})`);
  // a tree: stand behind one and it fades too
  const tree = await page.evaluate(() => {
    const c = window.__world.city; const t = c.occ.list.find(o => o.kind === 'prop' && o.id.startsWith('tree') && o.rect.y > 3 * 16 && o.rect.x > 3 * 16 && o.rect.x < 66 * 16);
    if (!t) return null; c.cancelPath(); c.player.body.reset(t.rect.x + t.rect.w / 2, t.front - 9); return t.id;
  });
  await sleep(900);
  if (tree) {
    const tr = await page.evaluate((id) => { const c = window.__world.city; const o = c.occ.list.find(x => x.id === id); return { hiddenBy: c.occ.hiddenBy, a: o.parts()[0].alpha }; }, tree);
    check(tr.hiddenBy === tree && tr.a < 0.8, `standing behind a tree fades it too (${tree}, alpha ${tr.a.toFixed(2)})`);
  } else check(false, 'found a tree to stand behind');

  // ---------------------------------------------------------------- The Spire
  await page.evaluate(() => { const c = window.__world.city; const e = c.edgeEnds.find(e => e.dir === 'north'); c.cancelPath(); c.player.body.reset(e.x * 16, 70); });
  await page.keyboard.down('ArrowUp');
  await page.waitForFunction(() => window.__world.mode === 'zone' && window.__world.zone?.tower && !window.__world.hud?.irisClosed, { timeout: 20000 }).catch(() => {});
  await page.keyboard.up('ArrowUp');
  await sleep(900);
  const tw = await page.evaluate(() => { const z = window.__world.zone; return z && z.tower ? { left: z.tower.left, top: z.tower.top, w: z.tower.w, h: z.tower.h, base: z.tower.base, door: z.tower.door } : null; });
  check(!!tw, 'reached The Spire');
  if (tw) {
    // from the grass behind the tower, walk down: you go behind it and stop at its base
    await page.evaluate((t) => { const z = window.__world.zone; z.target = null; z.player.body.reset(t.left + t.w / 2 + 6, t.base.y - 66); }, tw);
    await sleep(200);
    await holdUntilStill('ArrowDown');
    await page.waitForFunction(() => window.__world.zone.towerImg.alpha < 0.75, { timeout: 10000 }).catch(() => {});   // it fades over a few frames
    let zs = await page.evaluate(() => { const z = window.__world.zone, p = z.player; return { x: p.x, y: p.y, hiddenBy: z.occ.hiddenBy, alpha: z.towerImg.alpha, ghost: !!(z.occ.ghost && z.occ.ghost.visible && z.occ.ghost.alpha > 0.3), depthOk: p.depth < z.towerImg.depth }; });
    check(zs.y > tw.base.y - 34 && zs.y <= tw.base.y + 3, `walked down behind the Spire to its base (feet ${Math.round(zs.y - tw.top)}px below its top, base at ${tw.base.y - tw.top})`);
    check(zs.depthOk && zs.hiddenBy === 'spire', `you are drawn behind the Spire and the game knows it (${zs.hiddenBy})`);
    check(zs.alpha < 0.8 && zs.ghost, `the Spire fades and your outline shows through it (alpha ${zs.alpha.toFixed(2)})`);
    if (SHOTS) await page.screenshot({ path: `/tmp/behind-${vp.name}-spire.png` });
    // round the side and out in front
    await page.keyboard.down('ArrowLeft');
    await page.waitForFunction((l) => window.__world.zone.player.x < l - 12, { timeout: 20000 }, tw.left + 6).catch(() => {});
    await page.keyboard.up('ArrowLeft'); await sleep(150);
    await page.keyboard.down('ArrowDown');
    await page.waitForFunction((y) => window.__world.zone.player.y > y + 6, { timeout: 20000 }, tw.base.y + tw.base.h).catch(() => {});
    await page.keyboard.up('ArrowDown'); await sleep(150);
    zs = await page.evaluate(() => { const z = window.__world.zone, p = z.player; return { x: p.x, y: p.y, hiddenBy: z.occ.hiddenBy, alpha: z.towerImg.alpha, ghost: !!(z.occ.ghost && z.occ.ghost.visible), mode: window.__world.mode }; });
    check(zs.mode === 'zone' && zs.y > tw.base.y + tw.base.h, `walked round the Spire's side and out in front of it (feet ${Math.round(zs.y)}, base front ${tw.base.y + tw.base.h})`);
    await sleep(400);
    zs = await page.evaluate(() => { const z = window.__world.zone; return { hiddenBy: z.occ.hiddenBy, alpha: z.towerImg.alpha, ghost: !!(z.occ.ghost && z.occ.ghost.visible) }; });
    check(zs.hiddenBy === null && zs.alpha === 1 && !zs.ghost, 'in front of the Spire it is solid again and the outline is gone');
    // the door still works
    await page.evaluate((t) => { const z = window.__world.zone; z.player.body.reset(t.door.x, t.door.y + 12); }, tw);
    await sleep(300);
    check(await page.evaluate(() => window.__world.zone.active?.kind === 'tower'), 'the Spire door still works from the front');
  }

  // ---------------------------------------------------------------- the Integration Yard's Switch House
  await load();
  await page.evaluate(() => { const c = window.__world.city; const e = c.edgeEnds.find(e => e.dir === 'east'); c.cancelPath(); c.player.body.reset(e.x * 16 - 40, e.y * 16 + 6); });
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => window.__world.mode === 'zone' && window.__world.zone?.house && !window.__world.hud?.irisClosed, { timeout: 20000 }).catch(() => {});
  await page.keyboard.up('ArrowRight');
  await sleep(900);
  const hs = await page.evaluate(() => { const z = window.__world.zone; return z && z.house ? { left: z.house.left, top: z.house.top, w: z.house.w, h: z.house.h, base: z.house.base } : null; });
  check(!!hs && !!hs.base, 'reached the Integration Yard');
  if (hs && hs.base) {
    await page.evaluate((h) => { const z = window.__world.zone; z.target = null; z.player.body.reset(h.left + h.w / 2 - 30, h.top + 36); }, hs);
    await sleep(200);
    await holdUntilStill('ArrowDown');
    const ys = await page.evaluate(() => { const z = window.__world.zone, p = z.player; return { y: p.y, hiddenBy: z.occ.hiddenBy, ghost: !!(z.occ.ghost && z.occ.ghost.visible && z.occ.ghost.alpha > 0.3) }; });
    check(ys.y > hs.top + 50 && ys.y <= hs.base.y + 3, `walked behind the Switch House to its base (feet ${Math.round(ys.y - hs.top)}px below its top)`);
    check(ys.hiddenBy === 'switch-house' && ys.ghost, `the Switch House fades and shows your outline (${ys.hiddenBy})`);
  }

  check(errors.length === 0, `no page errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  await page.close();
}
await browser.close();
console.log(fails ? `\n${fails} failure(s)` : '\nall behind-building checks passed');
process.exit(fails ? 1 : 0);
