// The World Map sheet: one painted map with every place on it, places you click or tap to see what's there, and the
// details beside the map (wide windows) or under it (phones). Desktop, a short wide Windows-app window, and a phone.
//   node tests/world/worldmap.mjs [--no-build] [--shots]   (--shots saves /tmp/worldmap-<window>-<place>.png)
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = path.join(ROOT, 'game/dist/index.html');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
if (!existsSync(DIST)) { console.error('no build at', DIST); process.exit(1); }
const SHOTS = process.argv.includes('--shots');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const NAMES = { city: 'The city', spire: 'The Spire', works: 'Blueprint Works', yard: 'Integration Yard', docks: 'Decomposition Docks', park: 'Harbor Park' };

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const vp of [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'windows', width: 1280, height: 650 },
  { name: 'phone', width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
]) {
  console.log(`--- ${vp.name} (${vp.width} x ${vp.height})`);
  const page = await browser.newPage();
  await page.setViewport(vp);
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/net::|Failed to load resource|fonts\.g/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.setRequestInterception(true);
  page.on('request', (r) => { const u = r.url(); if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) return r.continue(); return r.respond({ status: 200, body: '' }); });
  await page.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch (e) {} });
  await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 20000 });
  await sleep(600);

  // 0. every way in opens the painted map: the map sign by HQ, the game menu, and the City Map's World map button
  const painted = () => page.evaluate(() => !!document.querySelector('#round .wm-svg .wm-img') && !document.querySelector('#round .wm-cell'));
  const shut = async () => { await page.evaluate(() => document.querySelector('#round #shX')?.click()); await sleep(250); };
  await page.evaluate(() => { const c = window.__world.city, m = c.mapSign; c.cancelPath(); c.player.body.reset(m.stand.x, m.stand.y); });
  await sleep(300);
  await page.evaluate(() => window.__bus.emit('hud:interact', {})); await sleep(500);
  check(await painted(), 'the map sign by HQ opens the painted World Map');
  await shut();
  await page.evaluate(() => window.__world.hud?.gameMenu?.open()); await sleep(300);
  await page.evaluate(() => document.querySelector('#hud .gm-item[data-a="world"]')?.click()); await sleep(500);
  check(await painted(), 'World map in the game menu opens the painted World Map');
  await shut();
  await page.evaluate(() => window.__world.hud?.gameMenu?.openMap(false)); await sleep(400);
  await page.evaluate(() => document.querySelector('#hud .gm-maphead [data-a="world"]')?.click()); await sleep(500);
  check(await painted(), 'the City Map\'s World map button opens the painted World Map');
  await shut();
  check(await page.evaluate(() => window.__world.mode === 'city' && !window.__world.paused), 'closing it leaves you walking in the city');

  // 1. it opens as one map with every place on it
  await page.evaluate(() => window.__bus.emit('hud:worldmap', {}));
  await page.waitForFunction(() => document.querySelector('#round .wm-svg'), { timeout: 5000 });
  await sleep(500);
  const m = await page.evaluate(() => {
    const svg = document.querySelector('#round .wm-svg'), r = svg.getBoundingClientRect(), img = svg.querySelector('.wm-img');
    const pane = document.querySelector('#round .rd-sheet .pane');
    return { w: r.width, h: r.height, left: r.left, right: r.right, top: r.top, vw: innerWidth, vh: innerHeight,
      img: img ? img.getAttribute('href').slice(0, 22) : '', regions: [...svg.querySelectorAll('.wm-region')].map(p => p.dataset.region),
      d: [...svg.querySelectorAll('.wm-region')].map(p => p.getAttribute('d')), labels: svg.querySelectorAll('.wm-label').length,
      paneScroll: pane.scrollWidth - pane.clientWidth, info: document.querySelector('#round .wm-info')?.dataset.region };
  });
  check(m.img.startsWith('data:image/png'), 'the map is painted (a picture of every place\'s ground)');
  check(m.regions.length === 6 && Object.keys(NAMES).every(id => m.regions.includes(id)) && m.labels === 6, 'all six places are on the map, each with its name');
  check(m.d.every(d => /C/.test(d) && !/^M[\d. ]+L[\d. ]+L[\d. ]+L[\d. ]+Z$/.test(d)), 'each place\'s edge is a smooth curve, not a rectangle');
  check(m.left >= 0 && m.right <= m.vw + 0.5 && m.paneScroll <= 1, `the map fits across the window (${Math.round(m.left)} to ${Math.round(m.right)} of ${m.vw})`);
  check(m.w > Math.min(300, vp.width - 60) && Math.abs(m.w / m.h - 212 / 164) < 0.02, `the map keeps its shape (${Math.round(m.w)} x ${Math.round(m.h)})`);
  if (vp.name !== 'phone') check(m.top >= 0 && m.top + m.h <= m.vh, `the whole map shows without scrolling (${Math.round(m.top)} to ${Math.round(m.top + m.h)} of ${m.vh})`);
  check(m.info === 'city', 'the details start on the place you are in');
  check(await page.evaluate(() => { const i = document.querySelector('#round .wm-info'); return /The city/.test(i.textContent) && /You are here/.test(i.textContent) && !!document.querySelector('#round .wm-region.here[data-region="city"]') && !!document.querySelector('#round .wm-pin'); }), 'the city is marked "You are here", with a pin on the map');
  const side = await page.evaluate(() => { const a = document.querySelector('#round .wm-map').getBoundingClientRect(), b = document.querySelector('#round .wm-side').getBoundingClientRect(); return { beside: b.left >= a.right - 1, under: b.top >= a.bottom - 1 }; });
  check(vp.name === 'phone' ? side.under : side.beside, vp.name === 'phone' ? 'on a phone the details sit under the map' : 'on a wide window the details sit beside the map');
  if (SHOTS) await page.screenshot({ path: `/tmp/worldmap-${vp.name}-city.png` });

  // 2. click (or tap) each place on the map: its details show
  for (const id of Object.keys(NAMES)) {
    await sleep(vp.hasTouch ? 700 : 100); // a phone scrolls the details into view after a tap: let it settle
    const pt = await page.evaluate((id) => {
      const p = document.querySelector(`#round .wm-region[data-region="${id}"]`);
      p.scrollIntoView({ block: 'center' });
      const r = p.getBoundingClientRect();
      // a spot inside the place that nothing else covers: try round the middle
      for (const [fx, fy] of [[0.5, 0.5], [0.35, 0.5], [0.65, 0.5], [0.5, 0.35], [0.5, 0.65], [0.3, 0.3], [0.7, 0.7]]) {
        const x = r.left + r.width * fx, y = r.top + r.height * fy, el = document.elementFromPoint(x, y);
        if (el === p) return { x, y };
      }
      return null;
    }, id);
    if (!pt) { check(false, `${NAMES[id]} can be hit on the map`); continue; }
    await sleep(150);
    if (vp.hasTouch) await page.touchscreen.tap(pt.x, pt.y); else await page.mouse.click(pt.x, pt.y);
    await sleep(250);
    const st = await page.evaluate(() => { const i = document.querySelector('#round .wm-info'); return { id: i.dataset.region, text: i.textContent, sel: [...document.querySelectorAll('#round .wm-region.sel')].map(p => p.dataset.region), chip: document.querySelector('#round .wm-chip.on')?.dataset.region }; });
    check(st.id === id && st.text.includes(NAMES[id]) && /What's here/i.test(st.text) && /Get there/i.test(st.text), `${vp.hasTouch ? 'tapping' : 'clicking'} ${NAMES[id]} shows what's there and how to get there`);
    check(st.sel.length === 1 && st.sel[0] === id && st.chip === id, `${NAMES[id]} is outlined on the map and its button is on`);
    if (id === 'city') check(/You are here/.test(st.text), 'the city still says "You are here"');
    if (id === 'park') check(/tram/i.test(st.text) && /quay/.test(st.text) && /Retail Row/.test(st.text), 'Harbor Park: its districts, and the tram or the quay walk to get there');
    if (id === 'docks') check(/no stop here/i.test(st.text) && /south/.test(st.text), 'the Docks: the tram runs through without a stop, and you walk south to get there');
    if (id === 'spire') check(/north/.test(st.text) && /sixty floors/i.test(st.text), 'the Spire: north of the city, sixty floors');
    if (SHOTS && ['park', 'docks'].includes(id)) await page.screenshot({ path: `/tmp/worldmap-${vp.name}-${id}.png` });
  }

  // 3. the buttons under or beside the map do the same, and the keyboard can pick a place
  await page.evaluate(() => document.querySelector('#round .wm-chip[data-region="yard"]').click()); await sleep(200);
  check(await page.evaluate(() => document.querySelector('#round .wm-info').dataset.region === 'yard'), 'the Integration Yard button shows the Yard');
  if (!vp.hasTouch) {
    await page.evaluate(() => document.querySelector('#round .wm-region[data-region="works"]').focus()); await page.keyboard.press('Enter'); await sleep(200);
    const kb = await page.evaluate(() => ({ r: document.querySelector('#round .wm-info').dataset.region, a: document.activeElement?.getAttribute('data-region') || document.activeElement?.tagName }));
    check(kb.r === 'works', `Enter on a place picks it (${JSON.stringify(kb)})`);
    await page.mouse.move(5, 5);
  }
  // 4. clicking between places (the woods, the sea) changes nothing
  const before = await page.evaluate(() => document.querySelector('#round .wm-info').dataset.region);
  const sea = await page.evaluate(() => { const s = document.querySelector('#round .wm-svg'); s.scrollIntoView({ block: 'center' }); const r = s.getBoundingClientRect(); return { x: r.left + r.width * 0.06, y: r.top + r.height * 0.97 }; });
  await sleep(150);
  if (vp.hasTouch) await page.touchscreen.tap(sea.x, sea.y); else await page.mouse.click(sea.x, sea.y);
  await sleep(200);
  check(await page.evaluate(() => !!document.querySelector('#round .wm-svg')) && await page.evaluate(() => document.querySelector('#round .wm-info').dataset.region) === before, 'clicking the sea keeps the map open and the details as they were');
  await page.evaluate(() => document.querySelector('#round #shX')?.click()); await sleep(250);
  check(await page.evaluate(() => !document.querySelector('#round .rd-sheet')), 'Close shuts the map');

  // 5. opened in Harbor Park, it marks the park as where you are
  await page.evaluate(() => { const c = window.__world.city; c.scene?.restart ? c.scene.restart({ place: 'park' }) : null; });
  await page.waitForFunction(() => window.__world?.city?.place === 'park' && window.__world.city.player && window.__world.mode === 'city', { timeout: 20000 }).catch(() => {});
  await sleep(600);
  if (await page.evaluate(() => window.__world?.city?.place === 'park')) {
    await page.evaluate(() => window.__bus.emit('hud:worldmap', {})); await sleep(500);
    check(await page.evaluate(() => { const i = document.querySelector('#round .wm-info'); return i?.dataset.region === 'park' && /You are here/.test(i.textContent) && !!document.querySelector('#round .wm-region.here[data-region="park"]'); }), 'in Harbor Park the map starts on the park, marked "You are here"');
    const pin = await page.evaluate(() => { const g = document.querySelector('#round .wm-pin').getBoundingClientRect(), p = document.querySelector('#round .wm-region[data-region="park"]').getBoundingClientRect(); return g.left >= p.left && g.right <= p.right + 20 && g.top >= p.top - 20 && g.bottom <= p.bottom; });
    check(pin, 'the pin stands inside Harbor Park');
    check(await page.evaluate(() => /Ride the tram from the Harbor Park stop/.test((document.querySelector('#round .wm-chip[data-region="city"]').click(), document.querySelector('#round .wm-info').textContent))), 'from the park, the city says to ride the tram back');
    if (SHOTS) await page.screenshot({ path: `/tmp/worldmap-${vp.name}-from-park.png` });
    await page.evaluate(() => document.querySelector('#round #shX')?.click()); await sleep(200);
  } else check(false, 'moved to Harbor Park for the last check');

  // 6. each side zone has its own small map in the top right: it shows, stays clear of the buttons, and opens the World Map
  await page.evaluate(() => { const c = window.__world.city; c.scene?.restart ? c.scene.restart({ place: 'city' }) : null; });
  await page.waitForFunction(() => window.__world?.city?.place === 'city' && window.__world.city.player && window.__world.mode === 'city', { timeout: 20000 }).catch(() => {});
  await sleep(500);
  for (const id of ['spire', 'yard', 'docks', 'works']) {
    await page.evaluate((id) => window.__bus.emit('zone:enter', { id, from: 'city' }), id);
    await page.waitForFunction((id) => window.__world.mode === 'zone' && window.__world.zone?.zoneId === id && window.__world.zone.player, { timeout: 15000 }, id).catch(() => {});
    await sleep(900);
    const z = await page.evaluate(() => {
      const m = document.querySelector('#hud .zmini'), c = m?.querySelector('canvas'), r = m?.getBoundingClientRect();
      const city = document.querySelector('#hud .minimap'), btns = [...document.querySelectorAll('#hud .btn')].filter(b => b.offsetParent).map(b => b.getBoundingClientRect());
      let ink = 0; try { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; for (let i = 0; i < d.length; i += 64) if (d[i + 3]) ink++; } catch (e) { /* */ }
      return { shown: !!m && getComputedStyle(m).display !== 'none', title: m?.querySelector('b')?.textContent, r: r && { l: r.left, t: r.top, rt: r.right, b: r.bottom },
        city: city ? getComputedStyle(city).display : 'none', ink, overlap: btns.some(b => r && b.left < r.right && b.right > r.left && b.top < r.bottom && b.bottom > r.top), vw: innerWidth };
    });
    check(z.shown && z.ink > 50 && z.city === 'none', `${NAMES[id]} shows its own small map in the corner (${z.title})`);
    check(z.r && z.r.l >= 0 && z.r.rt <= z.vw && z.r.t >= 0 && !z.overlap, `${NAMES[id]}'s small map fits the window and covers no button`);
    await page.evaluate(() => document.querySelector('#hud .zmini').click()); await sleep(500);
    check(await page.evaluate((id) => document.querySelector('#round .wm-info')?.dataset.region === id && !!document.querySelector(`#round .wm-region.here[data-region="${id}"]`), id), `clicking it opens the World Map on ${NAMES[id]}`);
    if (SHOTS && (id === 'docks' || id === 'spire')) await page.screenshot({ path: `/tmp/worldmap-${vp.name}-zone-${id}.png` });
    await page.evaluate(() => document.querySelector('#round #shX')?.click()); await sleep(250);
    await page.evaluate(() => window.__bus.emit('zone:leave', {}));
    await page.waitForFunction(() => window.__world.mode === 'city' && window.__world.city?.player, { timeout: 15000 }).catch(() => {});
    await sleep(700);
  }
  check(await page.evaluate(() => getComputedStyle(document.querySelector('#hud .zmini')).display === 'none' && getComputedStyle(document.querySelector('#hud .minimap')).display !== 'none'), 'back in the city, the city\'s own small map is back');

  check(errors.length === 0, `no page errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  await page.close();
}
await browser.close();
console.log(fails ? `\n${fails} failed` : '\nall ok');
process.exit(fails ? 1 : 0);
