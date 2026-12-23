// World smoke test: builds, loads game/dist/index.html via file://, walks to a door, enters, drives the office
// scene with round events, forces night, and saves screenshots to tests/out/. Exits 1 on any console error.
//   node tests/world/smoke.mjs [--no-build]
import puppeteer from 'puppeteer';
import { PHONES } from '../sizes.mjs';
import { execSync } from 'node:child_process';
import { mkdirSync, existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const OUT = path.join(ROOT, 'tests/out');
const DIST = path.join(ROOT, 'game/dist/index.html');
mkdirSync(OUT, { recursive: true });
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
if (!existsSync(DIST)) { console.error('no build at', DIST); process.exit(1); }
const URL = pathToFileURL(DIST).href;

const errors = [], external = [];
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let failed = false;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed = true; };

async function openPage(browser, opts, label) {
  const page = await browser.newPage();
  await page.setViewport(opts.viewport);
  if (opts.ua) await page.setUserAgent(opts.ua);
  await page.setRequestInterception(true);
  page.on('request', (req) => {
    const u = req.url();
    if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) return req.continue();
    if (u.includes('fonts.googleapis.com')) return req.respond({ status: 200, contentType: 'text/css', body: '/* fonts stubbed in tests */' });
    if (u.includes('fonts.gstatic.com')) return req.respond({ status: 200, contentType: 'font/woff2', body: '' });
    external.push(u); return req.abort();
  });
  page.on('console', async (m) => {
    if (m.type() !== 'error') return;
    const parts = await Promise.all(m.args().map(a => a.evaluate(v => (v && v.stack) ? v.stack : String(v)).catch(() => '?')));
    errors.push(`[${label}] ${parts.join(' ') || m.text()}`);
  });
  page.on('pageerror', (e) => errors.push(`[${label}] pageerror ${e.message}`));
  await page.evaluateOnNewDocument((touch) => {
    try { localStorage.clear(); } catch (e) {}
    window.__events = [];
    const hook = () => { if (!window.__bus) return setTimeout(hook, 5); const em = window.__bus.emit; window.__bus.emit = (e, p) => { window.__events.push([e, p && JSON.parse(JSON.stringify(p, (k, v) => (k === 'spec' ? undefined : v && v.sys ? null : v)))]); return em.call(window.__bus, e, p); }; };
    hook();
  }, !!opts.touch);
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__world && window.__world.city && window.__world.city.player, { timeout: 20000 });
  await sleep(600);
  return page;
}
const shot = (page, name) => page.screenshot({ path: path.join(OUT, name) });

async function walkTo(page, x, y) {
  const route = await page.evaluate((x, y) => window.__world.city.routeTo(x, y), x, y);
  if (!route) return false;
  const held = new Set();
  const want = async (keys) => {
    for (const k of held) if (!keys.has(k)) { await page.keyboard.up(k); held.delete(k); }
    for (const k of keys) if (!held.has(k)) { await page.keyboard.down(k); held.add(k); }
  };
  for (const [wx, wy] of route) {
    for (let i = 0; i < 400; i++) {
      const p = await page.evaluate(() => { const pl = window.__world.city.player; return [pl.x, pl.y]; });
      const dx = wx - p[0], dy = wy - p[1];
      if (Math.abs(dx) < 4 && Math.abs(dy) < 4) break;
      const k = new Set();
      if (dx > 3) k.add('ArrowRight'); if (dx < -3) k.add('ArrowLeft');
      if (dy > 3) k.add('ArrowDown'); if (dy < -3) k.add('ArrowUp');
      if (Math.hypot(dx, dy) > 60) k.add('Shift');
      await want(k);
      await sleep(30);
    }
  }
  await want(new Set());
  await sleep(250);
  return true;
}

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });
try {
  // ---------------------------------------------------------------- desktop
  const page = await openPage(browser, { viewport: { width: 1280, height: 800 } }, 'desktop');
  const info = await page.evaluate(() => ({ ph: window.__world.placeholders, zoom: window.__world.city.cameras.main.zoom / window.__world.px, ready: window.__events.some(e => e[0] === 'world:ready') }));
  console.log('placeholders:', info.ph, 'zoom:', info.zoom);
  check(info.ready, 'world:ready emitted');
  check(Math.abs(info.zoom - 3) < 0.01, `desktop: a unit is 3 CSS px (${info.zoom})`);
  await shot(page, 'city-desktop.png');
  // walk with the keyboard to this week's engagement door
  const door = await page.evaluate(() => { const c = window.__world.city; const l = c.weekly; return { id: l.id, x: l.stand.x, y: l.stand.y, name: l.company.company }; });
  console.log('weekly:', door.name);
  const t0 = Date.now();
  await walkTo(page, door.x, door.y);
  console.log('walked in', Date.now() - t0, 'ms');
  await sleep(300);
  const near = await page.evaluate(() => !!window.__world.city.active && window.__world.city.active.id);
  check(near === door.id, 'prompt active at the weekly door');
  await shot(page, 'city-door-prompt.png');
  await page.keyboard.press('KeyE');
  await page.waitForFunction(() => window.__events.some(e => e[0] === 'world:enter'), { timeout: 8000 }).catch(() => {});
  const ent = await page.evaluate(() => window.__events.find(e => e[0] === 'world:enter'));
  check(ent && ent[1].scenarioId === door.id, 'world:enter {scenarioId} emitted after the transition');
  if (!ent || ent[1].scenarioId !== door.id) console.log('events:', JSON.stringify(await page.evaluate(() => window.__events.map(e => e[0]))));
  // wait for round:open (real round UI or world stub); emit a fake one if none arrives
  const opened = await page.waitForFunction(() => window.__events.some(e => e[0] === 'round:open'), { timeout: 4000 }).then(() => true).catch(() => false);
  if (!opened) {
    await page.evaluate(() => window.__bus.emit('round:open', { scenarioId: 'fs-onboard-01', cast: [{ id: 'renee', name: 'Renee Alvarez', role: 'Director of Member Services' }, { id: 'tom', name: 'Tom Becker', role: 'BSA and Compliance Officer' }], executive: { id: 'martin', name: 'Martin Hale', role: 'CEO' } }));
  }
  await page.waitForFunction(() => window.__world.mode === 'office' && window.__world.office && window.__world.office.sys.isActive(), { timeout: 5000 });
  await sleep(900);
  check(await page.evaluate(() => document.body.classList.contains('in-round')), 'body.in-round set');
  await shot(page, 'office-desktop.png');
  // drive the office with round events
  const ids = await page.evaluate(() => [...new Set([...window.__world.office.people.values()].map(p => p.id))]);
  console.log('office people:', ids);
  const castId = ids.find(i => i !== 'player' && !i.startsWith('martin'));
  const steps = [['round:phase', { phase: 'discovery' }], ['round:speaker', { personId: castId, state: 'talk' }], ['round:speaker', { personId: castId, state: 'new_fact' }],
    ['fx', { type: 'reveal' }], ['round:speaker', { personId: ids[1] || castId, state: 'vague' }], ['round:speaker', { personId: castId, state: 'think' }], ['fx', { type: 'curveball' }]];
  for (const [e, p] of steps) { await page.evaluate((e, p) => window.__bus.emit(e, p), e, p); await sleep(350); }
  await sleep(600);
  await shot(page, 'office-emotes.png');
  await page.evaluate(() => window.__bus.emit('round:phase', { phase: 'exec' }));
  await sleep(1800);
  await page.evaluate(() => window.__bus.emit('round:phase', { phase: 'review' }));
  await sleep(1800);
  await page.evaluate(() => window.__bus.emit('round:speaker', { personId: 'sam_fde', state: 'lean_in' }));
  await sleep(300);
  await shot(page, 'office-exec-review.png');
  for (const t of ['stamp', 'confetti', 'levelup']) { await page.evaluate((t) => window.__bus.emit('fx', { type: t }), t); await sleep(t === 'stamp' ? 250 : 400); }
  await shot(page, 'office-fx.png');
  await sleep(1500);
  // close the round: back outside the door, facing down
  const sid = await page.evaluate(() => window.__events.find(e => e[0] === 'round:open')[1].scenarioId);
  // leave through the round UI if it offers a Leave button (real flow); else emit round:closed ourselves
  const left = await page.evaluate(() => { const b = [...document.querySelectorAll('#round button')].find(x => /^\s*leave/i.test(x.textContent)); if (b) { b.click(); return true; } return false; });
  console.log('left via round UI:', left);
  await sleep(300);
  await page.evaluate(() => { const b = document.querySelector('#round #lvSave'); if (b) b.click(); });
  await sleep(300);
  if (!(await page.evaluate(() => window.__events.some(e => e[0] === 'round:closed')))) {
    await page.evaluate((sid) => { window.__bus.emit('round:closed', { scenarioId: sid, verdict: null }); }, sid);
  }
  await page.waitForFunction(() => window.__world.mode === 'city', { timeout: 6000 });
  await sleep(900);
  const back = await page.evaluate(() => { const c = window.__world.city; return { facing: c.facing, x: c.player.x, y: c.player.y, active: c.sys.isActive(), inRound: document.body.classList.contains('in-round') }; });
  check(back.active && !back.inRound && back.facing === 'down' && Math.abs(back.x - door.x) < 8, 'returned outside the door facing down');
  await shot(page, 'city-returned.png');
  // night
  await page.evaluate(() => { window.__world.forceNight = 0.78; window.__world.city.updateDarkness(true); });
  await sleep(400);
  await shot(page, 'city-night.png');
  await page.evaluate(() => { window.__world.forceNight = 0.5; window.__world.rain = true; window.__world.city.rainOn = true; window.__world.city.updateDarkness(true); });
  await sleep(1200);
  await shot(page, 'city-dusk-rain.png');
  await page.evaluate(() => { window.__world.forceNight = 0; window.__world.city.rainOn = false; window.__world.city.updateDarkness(true); });
  // click to move
  await page.mouse.click(900, 300);
  await sleep(150);
  const pathSet = await page.evaluate(() => !!window.__world.city.path);
  if (!pathSet) console.log('click debug:', await page.evaluate(() => [window.__world.city.state, document.elementFromPoint(900, 300)?.className, document.elementFromPoint(900, 300)?.tagName, document.getElementById('round').innerHTML.slice(0, 600), getComputedStyle(document.getElementById('round')).cssText.length]));
  check(pathSet, 'click-to-move found a path');
  await shot(page, 'city-click-path.png');
  await sleep(2500);
  // calm look hides the canvas
  await page.evaluate(() => window.__bus.emit('settings', { look: 'calm', sound: true, reducedMotion: false }));
  await sleep(200);
  check(await page.evaluate(() => getComputedStyle(document.getElementById('game')).visibility === 'hidden'), 'calm look hides the canvas');
  await page.evaluate(() => window.__bus.emit('settings', { look: 'pixel', sound: true, reducedMotion: true }));
  await sleep(400);
  await page.close();

  // ---------------------------------------------------------------- phone
  if (PHONES) {
  const phone = await openPage(browser, { viewport: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, touch: true,
    ua: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' }, 'phone');
  const pz = await phone.evaluate(() => ({ zoom: window.__world.city.cameras.main.zoom / window.__world.px, touch: window.__world.touch }));
  check(pz.zoom === 2 && pz.touch, 'phone zoom 2 with touch controls');
  await shot(phone, 'city-phone.png');
  // joystick drag
  const joy = await phone.evaluate(() => { const r = document.querySelector('#hud .joy').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  const p0 = await phone.evaluate(() => [window.__world.city.player.x, window.__world.city.player.y]);
  const cdp = await phone.createCDPSession();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: joy[0], y: joy[1] }] });
  for (let i = 1; i <= 6; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: joy[0] + i * 8, y: joy[1] }] }); await sleep(30); }
  await sleep(900);
  await shot(phone, 'city-phone-joystick.png');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  const p1 = await phone.evaluate(() => [window.__world.city.player.x, window.__world.city.player.y]);
  check(p1[0] - p0[0] > 20, `joystick moves the player (dx=${(p1[0] - p0[0]).toFixed(1)})`);
  // tap to move (first close the first-launch note, which sits above the joystick on phones)
  await phone.evaluate(() => { const x = document.querySelector('.rd-pill [data-a="x"]'); if (x) x.click(); });
  await phone.touchscreen.tap(200, 560);
  await sleep(200);
  check(await phone.evaluate(() => !!window.__world.city.path), 'tap-to-move sets a path');
  await sleep(1500);
  // enter the weekly door on the phone and show the office band
  const pdoor = await phone.evaluate(() => { const l = window.__world.city.weekly; return { x: l.stand.x, y: l.stand.y }; });
  await phone.evaluate((d) => { const c = window.__world.city; c.player.body.reset(d.x, d.y + 30); c.cameras.main.centerOn(d.x, d.y); }, pdoor);
  await walkTo(phone, pdoor.x, pdoor.y);
  await shot(phone, 'city-phone-prompt.png');
  await phone.evaluate(() => window.__bus.emit('hud:interact', {}));
  await phone.waitForFunction(() => window.__world.mode === 'office', { timeout: 9000 }).catch(() => {});
  if (!(await phone.evaluate(() => window.__world.mode === 'office'))) {
    await phone.evaluate(() => window.__bus.emit('round:open', { scenarioId: 'fs-onboard-01', cast: [{ id: 'renee', name: 'Renee', role: 'Director' }, { id: 'tom', name: 'Tom', role: 'Compliance' }], executive: { id: 'martin', name: 'Martin Hale', role: 'CEO' } }));
  }
  await sleep(1400);
  await phone.evaluate(() => { const o = window.__world.office; const id = [...o.people.values()].find(p => p.id !== 'player').id; window.__bus.emit('round:speaker', { personId: id, state: 'new_fact' }); });
  await sleep(500);
  await shot(phone, 'office-phone.png');
  await phone.close();
  }
} finally {
  await browser.close();
}
check(external.length === 0, `no network requests except fonts (${external.length})`);
if (external.length) console.log(external.slice(0, 10));
check(errors.length === 0, `zero console errors (${errors.length})`);
if (errors.length) console.log(errors.slice(0, 20).join('\n'));
process.exit(failed ? 1 : 0);
