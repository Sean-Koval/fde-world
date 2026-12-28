// The street's own signs stay readable while the HUD is up: at every building in the city and Harbor Park, on four
// screen sizes, the door bubble must not cover the building's name or the player, and the gold arrow to this week's
// client must not sit on a panel, a button, the small map or the door bubble.
//   node tests/world/hudclear.mjs [--no-build]
import puppeteer from 'puppeteer';
import { PHONES } from '../sizes.mjs';
import { execSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage(), errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
await page.setRequestInterception(true);
page.on('request', (r) => (/^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' })));
const ready = (place) => page.waitForFunction((p) => window.__world?.city?.player && window.__world.mode === 'city' && (!p || window.__world.city.place === p), { timeout: 30000 }, place);

// Stand at one building's door and read where everything is on the screen.
const look = (i) => page.evaluate(async (i) => {
  const c = window.__world.city, l = c.lots.filter(l => l.signBox)[i]; if (!l) return null;
  c.cancelPath?.(); c.player.body.reset(l.stand.x, l.stand.y); c.cameras.main.centerOn(l.stand.x, l.stand.y);
  await new Promise(r => setTimeout(r, 650));
  const box = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
  const hit = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 1 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 1;
  const world = (x, y, w, h) => [...c.toScreen(x, y), ...c.toScreen(x + w, y + h)];
  const prompt = document.querySelector('#hud .prompt'), arrow = document.querySelector('#hud .arrow'), shown = !prompt.classList.contains('hidden');
  const s = l.signBox, bubble = box(prompt); if (!prompt.classList.contains('below')) bubble[3] += 11; // and its tail
  const others = [...document.querySelectorAll('#hud .hud-panel, #hud .btn, #hud .minimap, #round .rd-float > *')].filter(e => e.offsetWidth).map(e => [e.className, box(e)]);
  if (shown) others.push(['door bubble', box(prompt)]);
  return { id: l.id || l.kind, shown, sign: shown && hit(bubble, world(s.x, s.y, s.w, s.h)), player: shown && hit(box(prompt), world(c.player.x - 6, c.player.y - 20, 12, 20)),
    arrow: arrow.classList.contains('hidden') ? null : others.filter(([, b]) => hit(b, box(arrow))).map(([n]) => n), ...(() => {
      const e = document.querySelector('#hud .arrow-n'), v = !e.classList.contains('hidden') && !e.classList.contains('off'), b = box(e);
      return { name: e.classList.contains('hidden') ? null : e.textContent, named: v, onName: v ? [...others.filter(([, o]) => hit(o, b)).map(([n]) => n), ...(b[0] < 0 || b[1] < 0 || b[2] > innerWidth || b[3] > innerHeight ? ['the edge'] : [])] : [] }; })() };
}, i);

for (const [w, h, touch] of [[1440, 900], [1280, 800], [1100, 620], ...(PHONES ? [[390, 844, true]] : [])]) {
  await page.setViewport({ width: w, height: h, isMobile: !!touch, hasTouch: !!touch, deviceScaleFactor: 1 });
  await page.goto(pathToFileURL(path.join(ROOT, 'game/dist/index.html')).href, { waitUntil: 'load' }); await ready(); await sleep(1000);
  for (const place of ['city', 'park']) {
    await page.evaluate((p) => { const c = window.__world.city; if (c.place !== p) c.switchPlace(p, { quick: true }); }, place); await ready(place); await sleep(1000);
    const all = []; for (let i = 0, r; (r = await look(i)); i++) all.push(r);
    const list = (f) => all.filter(f).map(r => r.id).join(', '), at = `${w}x${h} ${place}`, arrows = all.filter(r => r.arrow);
    check(all.length >= 14 && all.every(r => r.shown), `${at}: a bubble at each of ${all.length} doors (${list(r => !r.shown) || 'none missing'})`);
    check(!all.some(r => r.sign), `${at}: no bubble covers the building's name (${list(r => r.sign) || 'all clear'})`);
    check(!all.some(r => r.player), `${at}: or the player (${list(r => r.player) || 'all clear'})`);
    check(arrows.every(r => r.name) && arrows.filter(r => r.named).length >= arrows.length * 0.6 && !all.some(r => r.onName.length), `${at}: it says what it points at (${arrows[0]?.name}), ${arrows.filter(r => r.named).length} of ${arrows.length} times with room for it, over nothing (${all.filter(r => r.onName.length).map(r => `${r.id} on ${r.onName.join(' and ')}`).join('; ') || 'all clear'})`);
    check(!arrows.some(r => r.arrow.length), `${at}: the arrow is clear of every panel, ${arrows.length} times shown (${arrows.filter(r => r.arrow.length).map(r => `${r.id} on ${r.arrow.join(' and ')}`).join('; ') || 'all clear'})`);
  }
}
check(errors.length === 0, `no page errors ${errors.slice(0, 2).join(' | ')}`);
await browser.close();
console.log(fails ? `\nhudclear: ${fails} check(s) failed` : '\nhudclear: all checks passed');
process.exit(fails ? 1 : 0);
