// Never stuck walking one way: a key release (or a joystick let-go) that the game never hears must not leave the
// player walking. Covers a release some other handler cancels, the page being hidden mid-step, a Cmd/Windows-key
// shortcut that swallows the release, the window losing focus, the same in a side zone, and the touch joystick
// losing its pointer (hidden or covered mid-drag). Plus the plain cases still work: hold, release, WASD, Shift.
//   node tests/world/heldkeys.mjs [--no-build]
import puppeteer from 'puppeteer';
import { PHONES } from '../sizes.mjs';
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

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const open = async (vp) => {
  const page = await browser.newPage();
  await page.setViewport(vp);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.setRequestInterception(true);
  page.on('request', (r) => { const u = r.url(); if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) return r.continue(); return r.respond({ status: 200, body: '' }); });
  await page.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch (e) {} });
  await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 30000 });
  await sleep(700);
  return { page, errors };
};
// a clear stretch of road so walking down is never blocked: the HQ's stand spot, nudged down a little
const toOpenGround = (page) => page.evaluate(() => {
  const w = window.__world, s = w.mode === 'zone' ? w.zone : w.city, p = s.player;
  if (w.mode === 'zone') { s.target = null; p.body.reset(s.W * 8, s.H * 4); }
  else { s.cancelPath(); const hq = s.lots.find(l => l.kind === 'hq'); p.body.reset(hq.stand.x, hq.stand.y + 8); }
  p.body.setVelocity(0, 0);
});
const st = (page) => page.evaluate(() => {
  const w = window.__world, s = w.mode === 'zone' ? w.zone : w.city, p = s.player;
  return { mode: w.mode, x: p.x, y: p.y, v: Math.hypot(p.body.velocity.x, p.body.velocity.y), vy: p.body.velocity.y, held: window.__held?.size?.() ?? -1 };
});
// Poll the player until `ok` holds (or time runs out) instead of sleeping a fixed time: under the full test run
// the software renderer drops frames, so a 450 ms sleep sometimes saw too few steps to count as walking, or caught
// the player one frame before it stopped. A stuck key still fails: it walks on long past the wait.
const until = async (page, ok, ms = 6000) => { const t0 = Date.now(); let s = await st(page); while (!ok(s) && Date.now() - t0 < ms) { await sleep(120); s = await st(page); } return s; };
// walking down for a moment, then whatever `lose` does to the release; afterwards the player must come to a stop
const stopsAfter = async (page, label, key, lose) => {
  await toOpenGround(page); await sleep(150);
  const a = await st(page);
  await page.keyboard.down(key);
  await until(page, (s) => s.y - a.y > 3); await sleep(250);
  const b = await st(page);
  await lose();
  const c = await until(page, (s) => s.v < 5); await sleep(400); const d = await st(page);
  check(b.y - a.y > 3, `${label}: holding ${key} walks you down (${Math.round(b.y - a.y)}px)`);
  check(d.v < 5 && Math.abs(d.y - c.y) < 3, `${label}: you stop once the key is let go, even though the game never saw the release (speed ${d.v.toFixed(1)}, still moved ${Math.round(d.y - c.y)}px)`);
};

for (const where of ['city', 'zone']) {
  console.log(`--- desktop, ${where}`);
  const { page, errors } = await open({ width: 1280, height: 800 });
  if (where === 'zone') {
    await page.evaluate(() => window.__bus.emit('zone:enter', { id: 'spire' }));
    await page.waitForFunction(() => window.__world.mode === 'zone' && window.__world.zone?.player, { timeout: 15000 });
    await sleep(900);
  }
  // plain hold and release, arrows and WASD, Shift to run
  await toOpenGround(page); await sleep(150);
  let a = await st(page); await page.keyboard.down('KeyS'); let b = await until(page, (s) => s.y - a.y > 3); await page.keyboard.up('KeyS'); let c = await until(page, (s) => s.v < 5);
  check(b.y - a.y > 3 && c.v < 5, `S walks you down and stops when let go (${Math.round(b.y - a.y)}px, then speed ${c.v.toFixed(1)})`);
  await toOpenGround(page); await sleep(150);
  a = await st(page); await page.keyboard.down('ArrowRight'); b = await until(page, (s) => s.x - a.x > 3); await page.keyboard.up('ArrowRight'); await until(page, (s) => s.v < 5);
  check(b.x - a.x > 3, `the right arrow walks you right (${Math.round(b.x - a.x)}px)`);
  await toOpenGround(page); await sleep(150);
  await page.keyboard.down('Shift'); await page.keyboard.down('ArrowDown'); const run = await until(page, (s) => s.v > 90);
  await page.keyboard.up('ArrowDown'); await page.keyboard.up('Shift'); await until(page, (s) => s.v < 5);
  check(run.v > 90, `Shift runs (speed ${run.v.toFixed(0)})`);

  // 1. another handler cancels the key-up before the game sees it
  await stopsAfter(page, 'a cancelled release', 'ArrowDown', async () => {
    await page.evaluate(() => { window.__eat = (e) => e.preventDefault(); document.addEventListener('keyup', window.__eat, true); });
    await page.keyboard.up('ArrowDown');
    await page.evaluate(() => document.removeEventListener('keyup', window.__eat, true));
  });
  // 2. the page is hidden mid-step (switching apps or tabs) and the release goes somewhere else
  await stopsAfter(page, 'the page hidden mid-step', 'KeyS', async () => {
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); });
    await sleep(200);
    await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => false }); document.dispatchEvent(new Event('visibilitychange')); });
  });
  await page.keyboard.up('KeyS'); await sleep(200); // tidy puppeteer's own idea of what is held
  // 3. a shortcut key swallows the release (Cmd on a Mac never sends the key-up of a key pressed with it)
  await stopsAfter(page, 'a shortcut that swallows the release', 'ArrowDown', async () => {
    await page.keyboard.down('Meta');
    await page.evaluate(() => { window.__eat = (e) => { if (e.key === 'ArrowDown') e.preventDefault(); }; document.addEventListener('keyup', window.__eat, true); });
    await page.keyboard.up('ArrowDown');
    await page.keyboard.up('Meta');
    await page.evaluate(() => document.removeEventListener('keyup', window.__eat, true));
  });
  // 4. the window loses focus and the release never comes
  await stopsAfter(page, 'the window losing focus', 'ArrowDown', async () => {
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  });
  await page.keyboard.up('ArrowDown'); await sleep(200);
  // and a fresh press still works after all that
  await toOpenGround(page); await sleep(150);
  a = await st(page); await page.keyboard.down('ArrowUp'); b = await until(page, (s) => a.y - s.y > 3); await page.keyboard.up('ArrowUp'); c = await until(page, (s) => s.v < 5);
  check(a.y - b.y > 3 && c.v < 5, `afterwards the up arrow still walks you up and stops (${Math.round(a.y - b.y)}px)`);
  check(errors.length === 0, `no page errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  await page.close();
}

if (PHONES) {
  console.log('--- phone, touch joystick');
  const { page, errors } = await open({ width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
  await toOpenGround(page); await sleep(150);
  const a = await st(page);
  const ok = await page.evaluate(() => {
    const j = document.querySelector('#hud .joy'); if (!j || j.classList.contains('hidden')) return false;
    const r = j.getBoundingClientRect();
    const ev = (type, y) => j.dispatchEvent(new PointerEvent(type, { pointerId: 7, bubbles: true, cancelable: true, clientX: r.left + r.width / 2, clientY: y, pointerType: 'touch', isPrimary: true }));
    ev('pointerdown', r.top + r.height / 2 + 30); ev('pointermove', r.top + r.height / 2 + 45);
    window.__joyEv = ev; return true;
  });
  check(ok, 'the joystick shows on a touch screen');
  const b = await until(page, (s) => s.y - a.y > 6);
  check(b.y - a.y > 6, `pushing the stick down walks you down (${Math.round(b.y - a.y)}px)`);
  // the stick loses its pointer (hidden or covered mid-drag) and no pointerup ever comes
  await page.evaluate(() => document.querySelector('#hud .joy').dispatchEvent(new PointerEvent('lostpointercapture', { pointerId: 7, bubbles: true })));
  const c = await until(page, (s) => s.v < 5); await sleep(400); const d = await st(page);
  check(d.v < 5 && Math.abs(d.y - c.y) < 3, `you stop when the stick loses its pointer (speed ${d.v.toFixed(1)})`);
  // and a round opening over a held stick lets it go too
  await page.evaluate(() => { const j = document.querySelector('#hud .joy'), r = j.getBoundingClientRect(); window.__joyEv('pointerdown', r.top + r.height / 2 + 40); });
  await sleep(200);
  const held = await page.evaluate(() => window.__world.hud.joyState.active);
  await page.evaluate(() => window.__bus.emit('world:rescue', { placed: true }));
  await sleep(300);
  const after = await page.evaluate(() => window.__world.hud.joyState.active);
  check(held && !after, 'a change of scene lets go of a held stick');
  check(errors.length === 0, `no page errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  await page.close();
}

await browser.close();
console.log(fails ? `\n${fails} check(s) failed` : '\nall held-key checks passed');
process.exit(fails ? 1 : 0);
