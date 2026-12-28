// Character art in motion: the player sheet has 12 columns (4 idle, 8 walk) in every direction, walk frames
// really move, worn hats and capes move with the body, rides never cut anything off at the top, the world plays
// eight directions, running, actions and expressions, frames still measure 16x32, portraits blink, and the
// Wardrobe preview animates. Saves screenshots to tests/out/charart_*.png
// on a desktop and a phone screen. Exits 1 on a failed check or a console error.
//   node tests/world/charart.mjs [--no-build]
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
  await page.waitForFunction(() => window.__round && window.__world && window.__world.city && window.__world.city.player && window.__cosmetics, { timeout: 20000 });
  await sleep(500);
  return page;
}

// Per frame: count of solid pixels, a hash, and the highest solid row, for a sheet drawn from an outfit.
const SHEET_STATS = (outfit) => {
  const C = window.__cosmetics;
  C._forceAll(true);
  const sheet = C.playerSheet(Object.assign({ hat: null, back: null, ride: null, avatar: null, glasses: null, aura: null, trail: null }, outfit));
  const fh = sheet.height / 4, cols = sheet.width / 48;
  const d = sheet.getContext('2d').getImageData(0, 0, sheet.width, sheet.height).data;
  const frames = [];
  for (let r = 0; r < 4; r++) for (let c = 0; c < cols; c++) {
    let n = 0, h = 0, top = fh;
    for (let y = 0; y < fh; y++) for (let x = 0; x < 48; x++) {
      const i = ((r * fh + y) * sheet.width + c * 48 + x) * 4;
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
  check(plain.cols === 12 && plain.fh === 80, `plain sheet is 12 columns of 48x80 (${plain.cols} x ${plain.fh})`);
  check(plain.frames.every(f => f.n > 600), 'every frame of the plain sheet has a figure in it');
  for (let r = 0; r < 4; r++) {
    const walk = plain.frames.filter(f => f.r === r && f.c >= 4).map(f => f.h);
    const idle = plain.frames.filter(f => f.r === r && f.c < 4).map(f => f.h);
    check(new Set(walk).size >= 4, `row ${r}: walk frames differ from each other (${new Set(walk).size} of 8 unique)`);
    check(new Set(idle).size >= 3, `row ${r}: idle breathes, blinks or glances (${new Set(idle).size} of 4 unique)`);
  }

  for (const [name, outfit] of [['beanie', { hat: 'beanie' }], ['crown + cape', { hat: 'crown', back: 'cape' }], ['backpack', { back: 'backpack' }], ['wizard', { avatar: 'wizard' }], ['robot', { avatar: 'robot' }], ['chicken', { avatar: 'chicken' }]]) {
    const s = await page.evaluate(SHEET_STATS, outfit);
    const walk = s.frames.filter(f => f.r === 1 && f.c >= 4).map(f => f.h);
    check(s.cols === 12 && s.frames.every(f => f.n > 350), `${name}: 12 columns, every frame drawn`);
    check(new Set(walk).size >= 4, `${name}: side walk moves (${new Set(walk).size} of 8 unique)`);
  }
  for (const [name, outfit] of [['skateboard', { ride: 'skateboard' }], ['hoverboard + crown', { ride: 'hoverboard', hat: 'crown' }], ['hoverboard + wizard', { ride: 'hoverboard', avatar: 'wizard' }]]) {
    const s = await page.evaluate(SHEET_STATS, outfit);
    check(s.fh === 80, `${name}: ride frames are the same size as any other (${s.fh})`);
    check(s.frames.every(f => f.top > 0), `${name}: nothing touches the top edge, so hats are never cut off`);
    const idle = s.frames.filter(f => f.r === 1 && f.c < 4).map(f => f.h);
    check(new Set(idle).size >= 2, `${name}: standing on the ride still moves (${new Set(idle).size} of 4 unique)`);
  }

  // In the world: every movement and direction is there when it is played, and a person still measures 16x32.
  const world = await page.evaluate(async () => {
    const C = window.__cosmetics, sc = window.__world.city, wait = ms => new Promise(r => setTimeout(r, ms));
    const p = sc.player, anims = p.anims.animationManager, key = sc.pkey;
    const walk = anims.get(`${key}_walk_down`), idle = anims.get(`${key}_idle_down`);
    const out = { walkFrames: walk ? walk.frames.length : 0, idleFrames: idle ? idle.frames.length : 0, idleDur: idle ? idle.frames.map(f => f.duration) : [] };
    out.dirs = ['down', 'left', 'right', 'up', 'downleft', 'downright', 'upleft', 'upright'].filter(d => anims.exists(`${key}_run_${d}`)).length;
    out.nobody = anims.exists('nobody_walk_down') || anims.exists(`${key}_fly_down`);
    out.w = p.width; out.h = p.height; out.bounds = p.getBounds().height;
    const before = p.anims.currentAnim.key;
    C.emote('wave'); await wait(120); out.act = p.anims.currentAnim.key;
    C.express(p, 'worried'); await wait(60); out.face = p.anims.currentAnim.key; C.express(p, null); await wait(60); out.faceOff = p.anims.currentAnim.key;
    out.before = before;
    // someone who has left the scene can still be told to stop talking: nothing happens
    const gone = sc.add.sprite(0, 0, key, 0); gone.destroy(); try { C.express(gone, 'worried'); C.express(gone, null); out.gone = true; } catch (e) { out.gone = String(e); }
    C._forceAll(true); C.equip('hoverboard'); C.equip('crown'); C.equip('varsity');
    await wait(700);
    out.rideH = p.height; out.bodyOff = p.body.offset.y; out.bodyH = p.body.height; out.tex = p.texture.key;
    return out;
  });
  check(world.walkFrames === 8, `world walk anim has 8 frames (${world.walkFrames})`);
  check(world.idleFrames >= 8 && world.idleDur.some(d => d >= 800), `world idle anim is the breathing loop with a long glance (${world.idleFrames} frames)`);
  check(world.dirs === 8 && !world.nobody, `running has eight directions, and unknown people and movements stay unknown (${world.dirs})`);
  check(world.gone === true, `a person who has left can be told to change face without an error (${world.gone})`);
  check(world.w === 16 && world.h === 32 && world.bounds === 32, `a person still measures 16x32 in the world (${world.w}x${world.h})`);
  check(/_wave_/.test(world.act), `an emote moves the body (${world.act})`);
  check(/!worried_wave_/.test(world.face) && !/!/.test(world.faceOff), `an expression goes on and off without stopping the movement (${world.face})`);
  check(world.rideH === 32 && world.bodyOff + world.bodyH === 31, `riding: same size, feet body at the bottom (offset ${world.bodyOff})`);
  check(/varsity/.test(world.tex) && /crown/.test(world.tex), 'what you wear is on the sprite');
  await sleep(300);
  await page.screenshot({ path: path.join(OUT, 'charart_city_desktop.png') });

  // Wardrobe: the preview animates (frames change over time) and thumbnails are drawn.
  const ok = await page.evaluate(() => { if (!window.__round || !window.__round.career) return false; window.__round.career('wardrobe'); return true; });
  if (ok) {
    await page.waitForSelector('#wdPreview', { timeout: 5000 });
    await page.click('[data-wdtab="hat"]'); await sleep(120);
    const grab = () => page.evaluate(() => document.getElementById('wdPreview').toDataURL());
    const a = await grab(); await sleep(260); const b = await grab(); await sleep(260); const c = await grab();
    check(new Set([a, b, c]).size >= 2, 'Wardrobe preview animates');
    const total = await page.evaluate(() => document.querySelectorAll('.wd-thumb').length);
    const thumbs = await page.evaluate(() => [...document.querySelectorAll('.wd-thumb')].filter(cv => { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return true; return false; }).length);
    check(thumbs >= 8 && thumbs === total, `every Wardrobe thumbnail drawn (${thumbs} of ${total})`);
    await page.screenshot({ path: path.join(OUT, 'charart_wardrobe_desktop.png') });
    const same = await page.evaluate(() => { const C = window.__cosmetics, sum = w => { const c = C.playerSheet({ ...w, medals: [] }), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 0; i < d.length; i += 4) h = (h * 31 + d[i] * 3 + d[i + 1] * 5 + d[i + 2] * 7 + d[i + 3]) >>> 0; return h; }, plain = sum({}), seen = new Map([[plain, 'nothing']]), out = [];
      for (const it of C.items().filter(i => !['aura', 'trail'].includes(i.slot))) { const h = sum({ [it.slot]: it.id }); if (seen.has(h)) out.push(`${it.id} = ${seen.get(h)}`); seen.set(h, it.id); } return out; });
    check(!same.length, `every piece shows on the walking body, and no two look alike (${same.join(', ') || 'all differ'})`);
    await page.click('[data-m="walk"]'); await sleep(150);
    check(await page.evaluate(() => document.querySelector('[data-m="walk"]').getAttribute('aria-pressed') === 'true'), 'the preview walks when asked');
    const dirs = await page.evaluate(async () => { const s = new Set(); for (let i = 0; i < 8; i++) { document.querySelector('.ch-turn.r').click(); s.add(document.getElementById('wdPreview').toDataURL()); } return s.size; });
    check(dirs === 8, `the preview turns through eight directions (${dirs})`);
    for (const t of ['medals', 'top', 'emote']) {
      await page.click(`[data-wdtab="${t}"]`); await sleep(120);
      const n = await page.evaluate(() => [...document.querySelectorAll('.wd-thumb, .wd-case .aw-img')].filter(cv => { if (cv.tagName === 'IMG') return !cv.naturalWidth; const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; for (let i = 3; i < d.length; i += 4) if (d[i]) return false; return true; }).length);
      check(n === 0, `${t}: every picture drawn (${n} empty)`);
    }
    await page.click('[data-wdtab="medals"]'); await page.click('.wd-case [data-msel="clean"]'); await sleep(80);
    check(await page.evaluate(() => /Clean streak/.test(document.querySelector('.wd-detail').textContent)), 'a medal says what it is for');
    await page.evaluate(() => { document.querySelector('.wd-detail [data-msel=""]').click(); }); await sleep(80);
    check(await page.evaluate(() => document.querySelectorAll('.wd-shelf.craft .aw-b').length === 6), 'six craft badges stand on their own shelf');
    // the moment you earn one: a card at the side, no focus taken, gone by itself, and it opens the case
    const moment = await page.evaluate(async () => {
      const wait = ms => new Promise(r => setTimeout(r, ms)), C = window.__cosmetics; window.__round.closeSheet(); await wait(200); const had = document.activeElement;
      C.award([{ id: 'c_discovery', craft: true, name: 'Sharp discovery', label: 'Sharp discovery, silver', lv: 2 }]); await wait(600);
      const el = document.querySelector('.aw-card'), r = el.getBoundingClientRect(), pl = window.__world.city.toScreen ? window.__world.city.toScreen(window.__world.city.player.x, window.__world.city.player.y) : null;
      const out = { text: el.textContent, inside: r.left > innerWidth / 2 && r.right <= innerWidth && r.bottom < innerHeight, focus: document.activeElement === had, clear: !pl || !(pl.x > r.left && pl.x < r.right && pl.y > r.top && pl.y < r.bottom) };
      el.click(); await wait(500); out.opened = !!document.querySelector('.wd-slot.sel[data-msel="c_discovery"]') && !document.querySelector('.aw-card'); return out;
    });
    check(/Sharp discovery/.test(moment.text) && moment.inside && moment.focus && moment.clear, `earning a badge shows a card at the side and takes no keys (${JSON.stringify(moment)})`);
    check(moment.opened, 'a click on the card opens the badge in the case');
    await page.screenshot({ path: path.join(OUT, 'charart_medals_desktop.png') });
  } else check(false, 'could not open the Wardrobe');
  // earned under a sheet: nobody would see it there, so the card waits for the street, and then waits out a menu too
  const wait1 = await page.evaluate(async () => {
    const wait = ms => new Promise(r => setTimeout(r, ms)), card = () => !!document.querySelector('.aw-card'), out = {}, R = window.__round;
    window.__cosmetics._forceAll(false); if (!R.sheet) R.career('overview'); await wait(300);
    localStorage.setItem('fdeg2.tower', JSON.stringify({ top: 4 })); await wait(4600); out.under = card() || !document.body.classList.contains('rd-sheet-open');
    R.closeSheet(); for (let i = 0; i < 50 && !card(); i++) await wait(100); out.after = card(); out.text = document.querySelector('.aw-card')?.innerText || '';
    window.__world.hud.gameMenu.open(); await wait(7200); out.kept = card(); window.__world.hud.gameMenu.close(); await wait(5200); out.gone = !card(); return out;
  });
  check(!wait1.under && wait1.after && wait1.kept && wait1.gone, `a badge earned under a menu waits until you can see it (${JSON.stringify(wait1)})`);
  // a company you can't take yet still shows its own executive, not a stranger with the same name
  await page.evaluate(() => window.__bus.emit('world:enter', { scenarioId: 'fs-wealth-01' }));
  await page.waitForFunction(() => window.__world.office?.execPerson?.name === 'Arthur Pellham', { timeout: 15000 }).catch(() => {});
  const execKey = await page.evaluate(() => window.__world.office?.execPerson?.s.texture.key.split('~')[0] || null);
  const { lookFor } = await import('../../game/src/art/people.js'), { hashStr } = await import('../../game/src/world/util.js');
  const own = 'ppl_o_exec_' + hashStr(JSON.stringify(lookFor('exec', 'CEO', { company: 'fs-wealth-01', exec: true }))) % 99999;
  check(execKey === own, `the executive of a company you can't take yet looks like their portrait (${execKey})`);
  await page.close();

  if (PHONES) { const phone = await open(browser, { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, 'phone');
  await phone.evaluate(async () => { const C = window.__cosmetics; C._forceAll(true); C.equip('wizard'); C.equip('cape'); C.equip('rainbow'); C.equip('golden'); await new Promise(r => setTimeout(r, 300)); });
  await phone.screenshot({ path: path.join(OUT, 'charart_city_phone.png') });
  if (await phone.evaluate(() => { if (!window.__round || !window.__round.career) return false; window.__round.career('wardrobe'); return true; })) {
    await phone.waitForSelector('#wdPreview', { timeout: 5000 });
    await sleep(400);
    const fit = await phone.evaluate(() => { const r = document.getElementById('wdPreview').getBoundingClientRect(); return r.right <= innerWidth && r.left >= 0 && r.height > 100; });
    check(fit, 'Wardrobe preview fits a phone screen');
    await phone.screenshot({ path: path.join(OUT, 'charart_wardrobe_phone.png') });
  } }
} finally {
  await browser.close();
}
check(errors.length === 0, `no console errors${errors.length ? ':\n  ' + errors.slice(0, 8).join('\n  ') : ''}`);
process.exit(failed ? 1 : 0);
