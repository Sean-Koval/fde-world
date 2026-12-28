// The World Map sheet: one painted map with every place on it; names that never cover anything at any size; places and
// companies you click, tap or reach by keyboard, each with a card, a drawn route and "Go there"; zoom, drag and pinch;
// the season on the map. Desktop, a short wide Windows-app window, and a phone.
//   node tests/world/worldmap.mjs [--no-build] [--shots]   (--shots saves /tmp/worldmap-<window>-<place>.png)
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
const SHOTS = process.argv.includes('--shots');
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const NAMES = { city: 'The city', spire: 'The Spire', works: 'Blueprint Works', yard: 'Integration Yard', docks: 'Decomposition Docks', park: 'Harbor Park' };

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const vp of sizes([
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'windows', width: 1100, height: 620 },
  { name: 'phone', width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 },
])) {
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

  // 0. every way in opens the painted map: the game menu and the City Map's World map button
  const painted = () => page.evaluate(() => { const c = document.querySelector('#round .wm-map canvas.wm-img'); if (!c || c.width < 200) return false; const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data, n = new Set(); for (let i = 0; i < d.length; i += 4004) n.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); return n.size > 40; }); // a real picture: many colours
  const shut = async () => { await page.evaluate(() => document.querySelector('#round #shX')?.click()); await sleep(250); };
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
    const map = document.querySelector('#round .wm-map'), r = map.getBoundingClientRect(), svg = map.querySelector('.wm-svg'), pane = document.querySelector('#round .rd-sheet .pane');
    return { w: r.width, h: r.height, left: r.left, right: r.right, top: r.top, vw: innerWidth, vh: innerHeight,
      regions: [...svg.querySelectorAll('.wm-region')].map(p => p.dataset.region), d: [...svg.querySelectorAll('.wm-region')].map(p => p.getAttribute('d')),
      labels: [...map.querySelectorAll('.wm-place')].map(b => b.dataset.region), unnamed: [...map.querySelectorAll('button')].filter(b => !(b.getAttribute('aria-label') || b.textContent).trim()).length,
      paneScroll: Math.max(pane.scrollWidth - pane.clientWidth, pane.scrollHeight - pane.clientHeight), info: document.querySelector('#round .wm-info')?.dataset.region };
  });
  check(m.regions.length === 6 && Object.keys(NAMES).every(id => m.regions.includes(id)) && Object.keys(NAMES).every(id => m.labels.includes(id)), 'all six places are on the map, each with its name on a button');
  check(m.unnamed === 0, 'everything you can press on the map says what it is');
  check(m.d.every(d => /C/.test(d) && !/^M[\d. ]+L[\d. ]+L[\d. ]+L[\d. ]+Z$/.test(d)), 'each place\'s edge is a smooth curve, not a rectangle');
  check(m.left >= 0 && m.right <= m.vw + 0.5 && m.paneScroll <= 1, `the map fits across the window (${Math.round(m.left)} to ${Math.round(m.right)} of ${m.vw})`);
  check(m.w > Math.min(300, vp.width - 60) && m.h > (vp.name === 'phone' ? 260 : vp.height * 0.55), `the map gets most of the window (${Math.round(m.w)} x ${Math.round(m.h)})`);
  check(m.top >= 0 && m.top + m.h <= m.vh, `the whole map shows without scrolling (${Math.round(m.top)} to ${Math.round(m.top + m.h)} of ${m.vh})`);
  check(m.info === 'city', 'the details start on the place you are in');
  check(await page.evaluate(() => { const i = document.querySelector('#round .wm-info'); return /The city/.test(i.textContent) && /You are here/.test(i.textContent) && !!document.querySelector('#round .wm-region.here[data-region="city"]') && !!document.querySelector('#round .wm-pin.f-down, #round .wm-pin.f-up, #round .wm-pin.f-left, #round .wm-pin.f-right'); }), 'the city is marked "You are here", with a pin on the map that shows the way you face');
  const side = await page.evaluate(() => { const a = document.querySelector('#round .wm-map').getBoundingClientRect(), b = document.querySelector('#round .wm-side').getBoundingClientRect(); return { beside: b.left >= a.right - 1, under: b.top >= a.bottom - 1 }; });
  check(vp.name === 'phone' ? side.under : side.beside, vp.name === 'phone' ? 'on a phone the details sit under the map' : 'on a wide window the details sit beside the map');
  check(await page.evaluate(() => ['You', 'This week', 'Worked', 'Open', 'Locked', 'Tram'].every(t => document.querySelector('#round .wm-key').textContent.includes(t))), 'a short key says what the marks mean');
  if (SHOTS) await page.screenshot({ path: `/tmp/worldmap-${vp.name}-city.png` });

  // 1b. names never cover each other, a building, the pin, the buttons or the edge: whole map, city, park, and closer in
  const names = () => page.evaluate(() => {
    const map = document.querySelector('#round .wm-map'), o = map.getBoundingClientRect(), k = o.width / map.offsetWidth, L = o.left + map.clientLeft * k, T = o.top + map.clientTop * k, mv = window.__world.mapView; // k: a big screen shows the sheet larger
    const box = e => { const r = e.getBoundingClientRect(); return [(r.left - L) / k, (r.top - T) / k, r.width / k, r.height / k, e.textContent]; }, hit = (a, b) => a[0] < b[0] + b[2] - 0.6 && a[0] + a[2] > b[0] + 0.6 && a[1] < b[1] + b[3] - 0.6 && a[1] + a[3] > b[1] + 0.6;
    const n = [...map.querySelectorAll('.wm-place, .mv-name')].map(box), pin = map.querySelector('.wm-pin b'), solid = [...mv.blocks.map(b => [...b]), ...(pin ? [box(pin)] : [])], bad = [];
    n.forEach((a, i) => { n.forEach((b, j) => { if (j > i && hit(a, b)) bad.push(`${a[4]} / ${b[4]}`); }); if (solid.some(b => hit(a, b))) bad.push(`${a[4]} on a building`); if (a[0] < 0 || a[1] < 0 || a[0] + a[2] > map.clientWidth || a[1] + a[3] > map.clientHeight) bad.push(`${a[4]} past the edge`); });
    const cut = [...map.querySelectorAll('.wm-place, .mv-name')].filter(e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map(e => e.textContent);
    return { n: n.length, bad, cut, sites: map.querySelectorAll('.mv-site').length, named: map.querySelectorAll('.mv-site .mv-name').length, dist: map.querySelectorAll('.mv-name.dist').length, dropped: mv.dropped, squares: map.querySelectorAll('.mv-name.sq').length, brief: [...map.querySelectorAll('.mv-site .mv-name')].filter(e => { const s = mv.sites.find(s => s.id === e.closest('.mv-site').dataset.id); return s && e.textContent.replace(/\s/g, '') !== s.name.replace(/\s/g, ''); }).map(e => e.textContent), astray: mv.labels.filter(l => l.id.startsWith('d:')).filter(l => { const bs = mv.sites.filter(s => s.district === l.id.slice(2)).map(s => mv.sx(s.x)), c = l.x + l.w / 2; return !bs.length || c < Math.min(...bs) - 190 || c > Math.max(...bs) + 190 || (c < Math.min(...bs) - 70 && c > map.clientWidth * 0.3) || (c > Math.max(...bs) + 110 && c < map.clientWidth * 0.7); }).map(l => l.id.slice(2)) };
  });
  for (const [v, want] of [['world', 0], ['city', 17], ['park', 10]]) {
    await page.evaluate((v) => document.querySelector(`#round .wm-views [data-view="${v}"]`).click(), v); await sleep(650);
    const l = await names();
    check(l.bad.length === 0 && l.n >= 6, `${v}: ${l.n} names, none covers another name, a building, the pin or the edge${l.bad.length ? ' (' + l.bad.slice(0, 4).join('; ') + ')' : ''}`);
    check(l.cut.length === 0, `${v}: every name fits its plate${l.cut.length ? ' (' + l.cut.slice(0, 3).join(', ') + ')' : ''}`);
    if (want) check(l.sites === want && l.named === want, `${v}: one press names every building one by one (${l.named} of ${want}${l.named < want ? ', missing ' + l.dropped.join() : ''})`);
    if (want && vp.name !== 'phone') { check(l.dist === 5, `${v}: all five districts are named`) }
    if (SHOTS) await page.screenshot({ path: `/tmp/worldmap-${vp.name}-near-${v}.png` });
  }
  // at every laptop and desktop size: whole names, and each district's name by its own block
  if (vp.name === 'desktop') {
    for (const [width, height] of [[1280, 800], [1366, 768], [1920, 1080], [2560, 1080], [1440, 900]]) {
      await page.setViewport({ width, height }); await sleep(350);
      const bad = []; for (const v of ['world', 'city', 'park']) { await page.evaluate((v) => window.__world.mapView.focus(v, true), v); await sleep(200); const l = await names(); if (v === 'city' && l.squares < 5) bad.push(`only ${l.squares} of 6 squares named`); bad.push(...l.bad, ...l.cut, ...(v === 'world' ? [] : [...l.brief.map(n => n + ' cut short'), ...l.astray.map(n => n + ' off its block'), ...l.dropped.map(n => n + ' unnamed')])); }
      check(!bad.length, `${width} x ${height}: every name whole, clear and by its own building${bad.length ? ' (' + bad.slice(0, 4).join('; ') + ')' : ''}`);
    }
  }
  await page.evaluate(() => { const b = document.querySelector('#round [data-z="in"]'); b.click(); }); await sleep(600);
  { const l = await names(); check(l.bad.length === 0, `closer in still: no name covers anything${l.bad.length ? ' (' + l.bad.slice(0, 4).join('; ') + ')' : ''}`); }
  // drag to look round, and on a phone pinch
  const cam = () => page.evaluate(() => { const c = window.__world.mapView.cam; return [c.x, c.y, c.s]; });
  const mid = await page.evaluate(() => { const r = document.querySelector('#round .wm-map').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
  const c0 = await cam(), sel0 = await page.evaluate(() => document.querySelector('#round .wm-info').textContent.slice(0, 60));
  if (vp.hasTouch) {
    const cdp = await page.createCDPSession(), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
    await touch('touchStart', [mid]); for (let i = 1; i <= 6; i++) await touch('touchMove', [[mid[0] + i * 12, mid[1] + i * 8]]); await touch('touchEnd', []); await sleep(500);
    const c1 = await cam(); check(Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) > 1, 'a finger drags the map');
    await touch('touchStart', [[mid[0] - 80, mid[1]], [mid[0] + 80, mid[1]]]); for (let i = 1; i <= 6; i++) await touch('touchMove', [[mid[0] - 80 + i * 8, mid[1]], [mid[0] + 80 - i * 8, mid[1]]]); await touch('touchEnd', []); await sleep(500);
    const c2 = await cam(); check(c2[2] < c1[2] * 0.8, `two fingers pinch it (${c1[2].toFixed(1)} to ${c2[2].toFixed(1)})`);
    const small = await page.evaluate(() => [...document.querySelectorAll('#round .wm-views button, #round [data-z], #round .wm-chip, #round .wm-acts .btn')].map(b => [b.textContent, b.getBoundingClientRect()]).filter(([, r]) => r.height < 43.5 || r.width < 43.5).map(([t, r]) => `${t} ${Math.round(r.width)}x${Math.round(r.height)}`));
    check(small.length === 0, `the buttons are big enough for a thumb${small.length ? ': ' + small.join(', ') : ''}`);
  } else {
    await page.mouse.move(...mid); await page.mouse.down(); await page.mouse.move(mid[0] + 90, mid[1] + 40, { steps: 6 }); await page.mouse.up(); await sleep(500);
    const c1 = await cam(); check(Math.hypot(c1[0] - c0[0], c1[1] - c0[1]) > 1, 'dragging moves the map');
    await page.mouse.wheel({ deltaY: 600 }); await sleep(500); check((await cam())[2] < c1[2], 'the wheel zooms out');
  }
  check(await page.evaluate(() => document.querySelector('#round .wm-info').textContent.slice(0, 60)) === sel0, 'looking round the map picks nothing by accident');
  await page.evaluate(() => { document.querySelector('#round .wm-views [data-view="world"]').click(); document.querySelector('#round .wm-chip[data-region="city"]').click(); }); await sleep(600);

  // 2. click (or tap) each place on the map: its details show
  for (const id of Object.keys(NAMES)) {
    const pt = await page.evaluate((id) => {
      const p = document.querySelector(`#round .wm-region[data-region="${id}"]`), r = p.getBoundingClientRect();
      // a spot inside the place that nothing else covers; the city's middle is all buildings, so also try its edges
      for (const [fx, fy] of [[0.5, 0.5], [0.35, 0.5], [0.65, 0.5], [0.5, 0.35], [0.5, 0.65], [0.3, 0.3], [0.7, 0.7], [0.32, 0.9], [0.5, 0.94], [0.68, 0.9], [0.32, 0.5], [0.94, 0.5]]) {
        const x = r.left + r.width * fx, y = r.top + r.height * fy, el = document.elementFromPoint(x, y);
        if (el === p) return { x, y };
      }
      return null;
    }, id);
    if (!pt) { check(false, `${NAMES[id]} can be hit on the map`); continue; }
    if (vp.hasTouch) await page.touchscreen.tap(pt.x, pt.y); else await page.mouse.click(pt.x, pt.y);
    await sleep(250);
    const st = await page.evaluate(() => { const i = document.querySelector('#round .wm-info'); return { id: i.dataset.region, text: i.textContent, sel: [...document.querySelectorAll('#round .wm-region.sel')].map(p => p.dataset.region), chip: document.querySelector('#round .wm-chip.on')?.dataset.region, route: [...document.querySelectorAll('#round .mv-route path:not(.o)')].map(p => p.getAttribute('class')).join(), go: !!i.querySelector('[data-go]') }; });
    check(st.id === id && st.text.includes(NAMES[id]) && /What's here/i.test(st.text) && /Get there/i.test(st.text), `${vp.hasTouch ? 'tapping' : 'clicking'} ${NAMES[id]} shows what's there and how to get there`);
    check(st.sel.length === 1 && st.sel[0] === id && st.chip === id, `${NAMES[id]} is outlined on the map and its button is on`);
    check(id === 'city' ? !st.route && !st.go : /walk/.test(st.route) && st.go && /tram/.test(st.route) === (id === 'park'), id === 'city' ? 'no route to where you already are' : `the way to ${NAMES[id]} is drawn (${st.route}), with a "Go there" button`);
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
    await page.evaluate(() => document.querySelector('#round .wm-place[data-region="works"]').focus()); await page.keyboard.press('Enter'); await sleep(200);
    const kb = await page.evaluate(() => ({ r: document.querySelector('#round .wm-info').dataset.region, a: document.activeElement?.getAttribute('data-region') || document.activeElement?.tagName }));
    check(kb.r === 'works' && kb.a === 'works', `Enter on a place picks it and stays on it (${JSON.stringify(kb)})`);
    // right, right and back: every press moves on to another place (up from the topmost place has nowhere to go)
    const walk = ['works']; for (const k of ['ArrowRight', 'ArrowRight', 'ArrowLeft']) { await page.keyboard.press(k); walk.push(await page.evaluate(() => document.activeElement?.dataset.key)); }
    check(walk.every((w, i) => w && (!i || w !== walk[i - 1])), `the arrow keys step from one to the next (${walk.join(', ')})`);
    check(await page.evaluate(() => { const c = window.__world.city; return window.__world.mode === 'city' && !c.path; }), 'and nobody walks off in the street behind');
    const z0 = (await cam())[2]; await page.keyboard.press('+'); await sleep(500); check((await cam())[2] > z0, 'the + key zooms in'); await page.evaluate(() => document.querySelector('#round .wm-views [data-view="world"]').click()); await sleep(500);
    await page.mouse.move(5, 5);
  }
  // 3b. a company's card: district, tier, how you stand with it, the way there; then set off
  await page.evaluate(() => document.querySelector('#round .wm-chip[data-region="park"]').click()); await sleep(150);
  await page.evaluate(() => document.querySelector('#round .wm-info .wm-co').click()); await sleep(250);
  const card = await page.evaluate(() => { const i = document.querySelector('#round .wm-info'); return { t: i.textContent, id: i.dataset.id, steps: [...i.querySelectorAll('.wm-steps li')].map(l => l.className), route: [...document.querySelectorAll('#round .mv-route path:not(.o)')].map(p => p.getAttribute('class')).join(), sel: document.querySelector('#round .mv-site.sel .mv-name')?.textContent }; });
  check(/Campus Commons/.test(card.t) && /Tier/.test(card.t) && /Open|Locked|Worked|This week/.test(card.t) && /Go there/.test(card.t), `a company's card names its district, tier and state (${card.id})`);
  check(card.steps.join() === 'by-walk,by-tram,by-walk' && card.route === 'walk,tram,walk' && !!card.sel, `its way there is listed and drawn: walk, tram, walk (${card.route}), and it is named on the map`);
  const locked = await page.evaluate(() => { const c = window.__world.mapView.sites.find(s => s.state === 'locked'); if (!c) return null; window.__world.mapView.onPick({ id: c.id }); return document.querySelector('#round .wm-info').textContent; });
  check(!locked || /Locked\. It opens at tier \d; you are at tier \d/.test(locked), 'a locked company says what opens it');
  if (SHOTS) await page.screenshot({ path: `/tmp/worldmap-${vp.name}-card.png` });
  // 4. clicking between places (the woods, the sea) changes nothing
  const before = await page.evaluate(() => document.querySelector('#round .wm-info').textContent);
  const sea = await page.evaluate(() => { const r = document.querySelector('#round .wm-map').getBoundingClientRect(); return { x: r.left + r.width * 0.06, y: r.top + r.height * 0.97 }; });
  if (vp.hasTouch) await page.touchscreen.tap(sea.x, sea.y); else await page.mouse.click(sea.x, sea.y);
  await sleep(200);
  check(await page.evaluate(() => !!document.querySelector('#round .wm-svg')) && await page.evaluate(() => document.querySelector('#round .wm-info').textContent) === before, 'clicking the sea keeps the map open and the details as they were');
  await page.evaluate(() => document.querySelector('#round #shX')?.click()); await sleep(250);
  check(await page.evaluate(() => !document.querySelector('#round .rd-sheet')), 'Close shuts the map');
  const again = await page.evaluate(() => { const t = performance.now(); window.__bus.emit('hud:worldmap', {}); return Math.round(performance.now() - t); });
  check(again < 300, `opening it again is quick: the painting is kept (${again} ms)`);

  // 4b. "Go there": to a company on this map, and to a place past the end of a road
  const go = async (sel) => { await page.evaluate((sel) => { window.__world.city.cancelPath(); window.__bus.emit('hud:worldmap', {}); window.__world.mapView.onPick(sel); document.querySelector('#round .wm-info [data-go]').click(); }, sel); await sleep(150); return page.evaluate(() => { const c = window.__world.city; return { shut: !document.querySelector('#round .rd-sheet'), lot: c.pathLot?.id, end: c.path?.at(-1), toast: document.querySelector('#hud .way')?.textContent.replace(/\s+/g, ' ') }; }); };
  let g = await go({ id: 'hc-refill-01' }); check(g.shut && g.lot === 'hc-refill-01', `"Go there" shuts the map and walks to the company (${g.toast})`);
  g = await go({ region: 'spire' }); check(g.shut && g.end && g.end[1] < 0 && /Spire/.test(g.toast), `to the Spire it walks out along the north road (${g.toast})`);
  g = await go({ region: 'park' }); check(g.shut && g.end && /tram/i.test(g.toast) && /Harbor Park/.test(g.toast), `to Harbor Park it walks to the tram (${g.toast})`);
  await page.evaluate(() => window.__world.city.cancelPath());

  // 4c. the season is on the map, and reduced motion keeps it still
  const paint = (season) => page.evaluate(async (season) => { window.__world.forceSeason = season; window.__bus.emit('hud:worldmap', {}); await new Promise(r => setTimeout(r, 60)); const c = document.querySelector('#round canvas.wm-img'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let r = 0, g = 0, b = 0, n = 0; for (let i = 0; i < d.length; i += 404) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; } document.querySelector('#round #shX').click(); return [r / n, g / n, b / n].map(Math.round); }, season);
  const su = await paint('summer'), wi = await paint('winter'), fa = await paint('fall');
  check(wi[0] > su[0] + 30 && wi[2] > su[2] + 30, `winter lies white on the map (${su} to ${wi})`); check(fa[0] > su[0] + 15, `fall turns the woods (${fa})`);
  await page.evaluate(() => { window.__world.forceSeason = null; window.__world.wasRM = window.__world.reducedMotion; window.__world.reducedMotion = true; window.__bus.emit('hud:worldmap', {}); }); await sleep(200);
  check(await page.evaluate(() => { const m = document.querySelector('#round .wm-map'); return getComputedStyle(m.querySelector('.wm-pulse')).animationName === 'none' && !m.querySelector('animateMotion'); }), 'with reduced motion the pin does not pulse and the tram stays put');
  await page.evaluate(() => { document.querySelector('#round #shX').click(); window.__world.reducedMotion = window.__world.wasRM; }); await sleep(200);

  // 5. opened in Harbor Park, it marks the park as where you are
  await page.evaluate(() => { const c = window.__world.city; c.scene?.restart ? c.scene.restart({ place: 'park' }) : null; });
  await page.waitForFunction(() => window.__world?.city?.place === 'park' && window.__world.city.player && window.__world.mode === 'city', { timeout: 20000 }).catch(() => {});
  await sleep(600);
  if (await page.evaluate(() => window.__world?.city?.place === 'park')) {
    await page.evaluate(() => window.__bus.emit('hud:worldmap', {})); await sleep(500);
    check(await page.evaluate(() => { const i = document.querySelector('#round .wm-info'); return i?.dataset.region === 'park' && /You are here/.test(i.textContent) && !!document.querySelector('#round .wm-region.here[data-region="park"]'); }), 'in Harbor Park the map starts on the park, marked "You are here"');
    const pin = await page.evaluate(() => { const g = document.querySelector('#round .wm-pin').getBoundingClientRect(), p = document.querySelector('#round .wm-region[data-region="park"]').getBoundingClientRect(); return g.left >= p.left && g.right <= p.right && g.top >= p.top && g.bottom <= p.bottom; });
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
    // from a zone, "Go there" walks you out by its road (one zone is enough: they share the code)
    if (id === 'spire') { await page.evaluate(() => { document.querySelector('#round .wm-chip[data-region="city"]').click(); document.querySelector('#round .wm-info [data-go]').click(); }); const out = await page.waitForFunction(() => window.__world.mode === 'city', { timeout: 12000 }).then(() => true, () => false); check(out, 'from the Spire, "Go there" walks back to the city'); await sleep(700); continue; }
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
