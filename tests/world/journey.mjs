// One press on a map takes you all the way: walk, tram, walk (world/journey.js).
//   node tests/world/journey.mjs [--no-build]
// It checks that
//   1. "Go there" for a company in Harbor Park ends at its door with nothing else pressed, and the line at the top names it;
//   2. a walking key takes the wheel back at once, and so does a click somewhere else;
//   3. Skip ahead lands you at the door, in a side zone and back at HQ, from wherever you are;
//   4. from a side zone the way leads out and on to a company;
//   5. the map offers your open round first, marks it, marks a newly opened company until you look at it, and a tram stop
//      can be picked; a double click sets off;
//   6. the line at the top covers no button or panel at laptop and desktop sizes;
//   7. no page errors.
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), DIST = path.join(ROOT, 'game/dist/index.html');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
if (!existsSync(DIST)) { console.error('no build at', DIST); process.exit(1); }
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const errors = [];
async function open(save = {}) {
  const page = await (await browser.createBrowserContext()).newPage(); await page.setViewport({ width: 1280, height: 800 });
  page.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load resource/.test(m.text())) errors.push(m.text()); }); page.on('pageerror', e => errors.push(String(e)));
  await page.setRequestInterception(true); page.on('request', r => (/^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' })));
  await page.evaluateOnNewDocument(s => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, JSON.stringify(v)); }, save);
  await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 30000 }); await sleep(500);
  return page;
}
const state = page => page.evaluate(() => { const w = window.__world, c = w.city, p = c.player, lot = c.lots.filter(l => l.stand).map(l => [l.id || l.kind, Math.hypot(l.stand.x - p.x, l.stand.y - p.y)]).sort((a, b) => a[1] - b[1])[0]; return { mode: w.mode, zone: w.zone?.zoneId, place: c.place, on: !!w.journey, at: lot[0], d: Math.round(lot[1]), bar: document.querySelector('#hud .way')?.textContent.replace(/\s+/g, ' ') || '' }; });
const go = async (page, sel) => { await page.evaluate(sel => { window.__bus.emit('hud:worldmap', {}); window.__world.mapView.onPick(sel); document.querySelector('#round .wm-info [data-go]').click(); }, sel); await sleep(250); return state(page); };
const over = page => page.waitForFunction(() => !window.__world.journey && window.__world.mode !== 'transition' && !window.__world.hud.irisClosed, { timeout: 60000, polling: 100 }).then(() => state(page), () => state(page));
const skip = async page => { await page.evaluate(() => document.querySelector('#hud [data-way="skip"]').click()); return over(page); };

const one = async () => {
  const page = await open(), park = await page.evaluate(() => window.__world.city.awayLabels().find(l => l.state === 'open').id);
  // the way is dotted on the small map while you walk, and gone when you stand
  const dots = () => page.evaluate(() => { const h = window.__world.hud, c = window.__world.city, m = h.miniCanvas, end = c.path?.at(-1), k = m.width / (c.city.W * 16), u = m.width / m.clientWidth; if (!end) return null; const d = m.getContext('2d').getImageData(Math.round(end[0] * k + 3 * u), Math.round(end[1] * k - 7.5 * u), 1, 1).data; return [...d].slice(0, 3).join(); });
  await page.evaluate(() => { const c = window.__world.city, p = c.player; c.walkToLot(c.lots.filter(l => l.kind === 'company').sort((a, b) => Math.hypot(b.door.x - p.x, b.door.y - p.y) - Math.hypot(a.door.x - p.x, a.door.y - p.y))[0].id); });
  let dot; for (let i = 0; i < 30 && dot !== '255,122,89'; i++) { await sleep(100); dot = await dots(); }
  check(dot === '255,122,89', `the small map shows the way you walk, with a flag at its end (${dot})`);
  let s = await go(page, { id: park }); check(s.on && /On the way to/.test(s.bar), `one press sets off for the park (${s.bar})`);
  s = await over(page); check(s.place === 'park' && s.at === park && s.d < 24 && !s.bar, `and ends at the door with nothing else pressed (${s.at}, ${s.d} px)`);
  await go(page, { region: 'docks' }); s = await over(page); check(s.mode === 'zone' && s.zone === 'docks', `on foot along the quay into the Docks (${s.zone})`);
  await go(page, { id: 'hc-refill-01' }); s = await over(page); check(s.place === 'city' && s.at === 'hc-refill-01' && s.d < 24, `out of the Docks and on to a company in the city (${s.at}, ${s.d} px)`);
};
const two = async () => {
  const page = await open(); let s = await go(page, { region: 'works' }); check(s.on, 'on the way west');
  await page.keyboard.press('ArrowRight'); await sleep(200); s = await state(page); check(!s.on && !s.bar, 'a walking key takes over at once');
  await go(page, { region: 'works' }); await page.evaluate(() => { const c = window.__world.city; c.tapMove(c.player.x + 40, c.player.y + 30); }); await sleep(300); check(!(await state(page)).on, 'so does a click somewhere else');
  await go(page, { region: 'works' }); await page.evaluate(() => document.querySelector('#hud [data-way="stop"]').click()); await sleep(150); check(await page.evaluate(() => !window.__world.city.path && !window.__world.journey), 'Stop stops you where you are');
  // the line at the top is clear of everything else, with the longest name
  for (const [w, h] of [[1280, 800], [1366, 768], [1440, 900], [1920, 1080], [2560, 1080]]) {
    await page.setViewport({ width: w, height: h }); await sleep(250); await go(page, { id: 'ins-claims-00' }).catch(() => {}); await go(page, { id: await page.evaluate(() => window.__world.city.companies.slice().sort((a, b) => b.company.length - a.company.length)[0].id) });
    const hit = await page.evaluate(() => { const a = document.querySelector('#hud .way').getBoundingClientRect(); return [...document.querySelectorAll('#hud .hud-panel, #hud .btn, #hud .minimap')].filter(e => { const b = e.getBoundingClientRect(); return b.width && a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; }).length + (a.left < 0 || a.right > innerWidth ? 1 : 0); });
    check(hit === 0, `${w} x ${h}: the line covers no button or panel`); await page.keyboard.press('ArrowLeft'); await sleep(120);
  }
};
const three = async () => {
  const page = await open(), park = await page.evaluate(() => window.__world.city.awayLabels().find(l => l.state === 'open').id);
  await go(page, { id: park }); let t = Date.now(), s = await skip(page); check(s.place === 'park' && s.at === park && s.d < 24, `Skip ahead: at the door in Harbor Park (${Date.now() - t} ms)`);
  await go(page, { region: 'spire' }); s = await skip(page); check(s.mode === 'zone' && s.zone === 'spire', `into the Spire from the park (${s.zone})`);
  await go(page, { id: 'hq' }); s = await skip(page); check(s.mode === 'city' && s.at === 'hq' && s.d < 24, `from the Spire back to HQ (${s.at}, ${s.d} px)`);
  await go(page, { region: 'park' }); s = await skip(page); check(s.place === 'park', 'to Harbor Park\'s stop');
  await go(page, { region: 'docks' }); s = await skip(page); check(s.mode === 'zone' && s.zone === 'docks', 'and into the Docks');
};
const four = async () => {
  const page = await open({ 'fdeg2.pro': { tier: 3, hist: [], seen: true, up: [], down: 0 } });
  await page.evaluate(() => { window.__bus.emit('hud:worldmap', {}); }); await sleep(500);
  const fresh = await page.evaluate(() => { const m = window.__world.mapView; m.focus('city', true); return { n: m.fresh.size, tags: document.querySelectorAll('.mv-tag.new').length, id: [...m.fresh].find(i => m.sites.find(s => s.id === i).place === 'city') }; });
  check(fresh.n > 0 && fresh.tags > 0, `companies that opened with the new tier are marked New (${fresh.n})`);
  await page.evaluate(id => window.__world.mapView.onPick({ id }), fresh.id); check(await page.evaluate(id => !document.querySelector(`.mv-site[data-id="${id}"] .mv-tag`), fresh.id), 'until you look at the card');
  await page.evaluate(() => { document.querySelector('#round #shX').click(); }); await sleep(200); await page.evaluate(() => window.__bus.emit('hud:worldmap', {})); await sleep(300);
  check(await page.evaluate(id => !window.__world.mapView.fresh.has(id), fresh.id), 'and it is remembered');
  // a tram stop on the map
  await page.evaluate(() => window.__world.mapView.focus('city', true)); await sleep(300);
  const stop = await page.$('#round .mv-stop[data-stop="health"]'); await stop.click(); await sleep(200);
  check(await page.evaluate(() => /Health Row/.test(document.querySelector('.wm-info .wm-name').textContent) && !!document.querySelector('.mv-route .spot') && !!document.querySelector('.mv-route .walk')), 'a tram stop on the map has a card and the way to it');
  // double click sets off
  const at = await page.evaluate(() => { const b = document.querySelector('#round .mv-site[data-id="hc-refill-01"]').getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; });
  await page.mouse.click(...at, { count: 2 }); await sleep(300); let s = await state(page); check(s.on && /Brightwater/.test(s.bar), `a double click sets off (${s.bar})`); await page.keyboard.press('ArrowLeft');
  // an open round comes first
  const sid = 'fs-dispute-01'; await page.evaluate(sid => { localStorage.setItem('fdeg2.round', JSON.stringify({ sid, scr: 'problem', started: Date.now() })); window.__bus.emit('hud:worldmap', {}); }, sid); await sleep(400);
  const job = await page.evaluate(() => ({ t: document.querySelector('.wm-job').textContent, id: document.querySelector('[data-job]').dataset.job, run: document.querySelector('.mv-site.run')?.dataset.id }));
  check(job.id === sid && job.run === sid && /open round/i.test(job.t), `a round you left open comes first, on the map and beside it (${job.t.slice(0, 50)})`);
  await page.evaluate(() => document.querySelector('[data-job]').click()); await sleep(250); s = await state(page); check(s.on && !(await page.$('#round .rd-sheet')), 'its Go there shuts the map and sets off');
};
const safe = f => f().catch(e => check(false, 'the test ran to its end: ' + e.message));
await Promise.all([safe(one).then(() => safe(two)), safe(three).then(() => safe(four))]); // two pages at a time: more starve each other
check(errors.length === 0, `no page errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
await browser.close(); console.log(fails ? `FAIL ${fails} problem(s) on the way` : 'ok   one press takes you all the way'); process.exit(fails ? 1 : 0);
