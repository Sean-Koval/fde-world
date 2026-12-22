// Character art in motion: the player sheet has 12 columns (4 idle, 8 walk) in every direction, walk frames
// really move, worn hats and capes move with the body, rides use taller frames so nothing on top is cut off,
// the world plays the new loops, and the Wardrobe preview animates. Saves screenshots to tests/out/charart_*.png
// on a desktop and a phone screen. Exits 1 on a failed check or a console error.
//   node tests/world/charart.mjs [--no-build]
import puppeteer from 'puppeteer';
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
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const errors = [];
let failed = false;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed = true; };

async function open(browser, viewport, label) {
  const page = await browser.newPage();
  await page.setViewport(viewport);
  await page.setRequestInterception(true);
  page.on('request', (req) => {
    const u = req.url();
    if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) return req.continue();
    if (u.includes('fonts.g')) return req.respond({ status: 200, contentType: 'text/css', body: '' });
    return req.abort();
  });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`[${label}] ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`[${label}] pageerror ${e.message}`));
  await page.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch (e) {} });
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__world && window.__world.city && window.__world.city.player && window.__cosmetics, { timeout: 20000 });
  await sleep(500);
  return page;
}

// Per frame: count of solid pixels, a hash, and the highest solid row, for a sheet drawn from an outfit.
const SHEET_STATS = (outfit) => {
  const C = window.__cosmetics;
  C._forceAll(true);
  const sheet = C.playerSheet(Object.assign({ hat: null, back: null, ride: null, avatar: null, glasses: null, aura: null, trail: null }, outfit));
  const fh = sheet.height / 4, cols = sheet.width / 16;
  const d = sheet.getContext('2d').getImageData(0, 0, sheet.width, sheet.height).data;
  const frames = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < cols; c++) {
    let n = 0, h = 0, top = fh;
    for (let y = 0; y < fh; y++) for (let x = 0; x < 16; x++) {
      const i = ((r * fh + y) * sheet.width + c * 16 + x) * 4;
      if (d[i + 3] > 0) { n++; h = (h * 31 + d[i] * 7 + d[i + 1] * 3 + d[i + 2] + x * 131 + y * 17) >>> 0; if (y < top) top = y; }
    }
    frames.push({ r, c, n, h, top });
  }
  return { w: sheet.width, h: sheet.height, fh, cols, frames };
};

const browser = await puppeteer.launch({ headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });
try {
  const page = await open(browser, { width: 1280, height: 800 }, 'desktop');

  const plain = await page.evaluate(SHEET_STATS, {});
  check(plain.cols === 12 && plain.fh === 32, `plain sheet is 12 columns of 16x32 (${plain.cols} x ${plain.fh})`);
  check(plain.frames.every(f => f.n > 60), 'every frame of the plain sheet has a figure in it');
  for (let r = 0; r < 4; r++) {
    const walk = plain.frames.filter(f => f.r === r && f.c >= 4).map(f => f.h);
    const idle = plain.frames.filter(f => f.r === r && f.c < 4).map(f => f.h);
    check(new Set(walk).size >= 4, `row ${r}: walk frames differ from each other (${new Set(walk).size} of 8 unique)`);
    check(new Set(idle).size >= 3, `row ${r}: idle breathes, blinks or glances (${new Set(idle).size} of 4 unique)`);
  }

  for (const [name, outfit] of [['beanie', { hat: 'beanie' }], ['crown + cape', { hat: 'crown', back: 'cape' }], ['backpack', { back: 'backpack' }], ['wizard', { avatar: 'wizard' }], ['robot', { avatar: 'robot' }], ['chicken', { avatar: 'chicken' }]]) {
    const s = await page.evaluate(SHEET_STATS, outfit);
    const walk = s.frames.filter(f => f.r === 1 && f.c >= 4).map(f => f.h);
    check(s.cols === 12 && s.frames.every(f => f.n > 60), `${name}: 12 columns, every frame drawn`);
    check(new Set(walk).size >= 4, `${name}: side walk moves (${new Set(walk).size} of 8 unique)`);
  }
  for (const [name, outfit] of [['skateboard', { ride: 'skateboard' }], ['hoverboard + crown', { ride: 'hoverboard', hat: 'crown' }], ['hoverboard + wizard', { ride: 'hoverboard', avatar: 'wizard' }]]) {
    const s = await page.evaluate(SHEET_STATS, outfit);
    check(s.fh === 42, `${name}: ride frames are 42 tall (${s.fh})`);
    check(s.frames.every(f => f.top > 0), `${name}: nothing touches the top edge, so hats are never cut off`);
    const idle = s.frames.filter(f => f.r === 1 && f.c < 4).map(f => f.h);
    check(new Set(idle).size >= 2, `${name}: standing on the ride still moves (${new Set(idle).size} of 4 unique)`);
  }

  // In the world: the player plays the 8-frame walk and the idle loop, and its feet body fits a tall ride frame.
  const world = await page.evaluate(async () => {
    const C = window.__cosmetics, sc = window.__world.city;
    const p = sc.player;
    const anims = p.anims.animationManager;
    const key = sc.pkey;
    const walk = anims.get(`${key}_walk_down`), idle = anims.get(`${key}_idle_down`);
    const out = { walkFrames: walk ? walk.frames.length : 0, idleFrames: idle ? idle.frames.length : 0, idleDur: idle ? idle.frames.map(f => f.duration) : [] };
    C._forceAll(true); C.equip('hoverboard'); C.equip('crown');
    await new Promise(r => setTimeout(r, 400));
    out.rideH = p.displayHeight; out.bodyOff = p.body.offset.y * p.scaleY; out.bodyH = p.body.height;
    out.sheetWidth = p.frame.width; out.sheetHeight = p.frame.height; out.bodyWidth = p.body.width;
    return out;
  });
  check(world.walkFrames === 8, `world walk anim has 8 frames (${world.walkFrames})`);
  check(world.sheetWidth === 32 && world.sheetHeight === 84 && world.bodyWidth === 10 && world.bodyH === 6,
    'double-density ride art preserves the 10 × 6 ground footprint');
  check(world.idleFrames >= 8 && world.idleDur.some(d => d >= 800), `world idle anim is the breathing loop with a long glance (${world.idleFrames} frames)`);
  check(world.rideH === 42 && world.bodyOff + world.bodyH === 41, `riding: 42-tall frame, feet body at the bottom (offset ${world.bodyOff})`);
  await sleep(300);
  await page.screenshot({ path: path.join(OUT, 'charart_city_desktop.png') });

  // Wardrobe: the preview animates (frames change over time) and thumbnails are drawn.
  const ok = await page.evaluate(() => { if (!window.__round || !window.__round.career) return false; window.__round.career('wardrobe'); return true; });
  if (ok) {
    await page.waitForSelector('#wdPreview', { timeout: 5000 });
    const grab = () => page.evaluate(() => document.getElementById('wdPreview').toDataURL());
    const a = await grab(); await sleep(260); const b = await grab(); await sleep(260); const c = await grab();
    check(new Set([a, b, c]).size >= 2, 'Wardrobe preview animates');
    const total = await page.evaluate(() => document.querySelectorAll('.wd-thumb').length);
    const thumbs = await page.evaluate(() => [...document.querySelectorAll('.wd-thumb')].filter(cv => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return true; return false; }).length);
    check(thumbs >= 15 && thumbs === total, `every Wardrobe thumbnail drawn (${thumbs} of ${total})`);
    await page.screenshot({ path: path.join(OUT, 'charart_wardrobe_desktop.png') });
    await page.click('[data-walk]'); await sleep(150);
    check(await page.evaluate(() => /Walk/.test(document.querySelector('[data-walk]').textContent)), 'Stand button stops the walk');
  } else check(false, 'could not open the Wardrobe');
  await page.close();

  const phone = await open(browser, { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, 'phone');
  await phone.evaluate(async () => { const C = window.__cosmetics; C._forceAll(true); C.equip('wizard'); C.equip('cape'); C.equip('rainbow'); C.equip('golden'); await new Promise(r => setTimeout(r, 300)); });
  await phone.screenshot({ path: path.join(OUT, 'charart_city_phone.png') });
  if (await phone.evaluate(() => { if (!window.__round || !window.__round.career) return false; window.__round.career('wardrobe'); return true; })) {
    await phone.waitForSelector('#wdPreview', { timeout: 5000 });
    await sleep(400);
    const fit = await phone.evaluate(() => { const r = document.getElementById('wdPreview').getBoundingClientRect(); return r.right <= innerWidth && r.left >= 0 && r.height > 100; });
    check(fit, 'Wardrobe preview fits a phone screen');
    await phone.screenshot({ path: path.join(OUT, 'charart_wardrobe_phone.png') });
  }
} finally {
  await browser.close();
}
check(errors.length === 0, `no console errors${errors.length ? ':\n  ' + errors.slice(0, 8).join('\n  ') : ''}`);
process.exit(failed ? 1 : 0);
