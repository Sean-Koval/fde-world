// The homes and shops of Harbor Park you can walk into. For each: E at the door takes you in; the room fills the window; you
// can stand at every spot and it lights up; things answer with a line; the keeper's sheet can be played through to a keepsake
// and to a wrong answer; walking down through the doorway puts you back at the same door, quickly. Then your own home shows
// the keepsakes, and a reload from inside starts at its door.
//   node tests/world/houses.mjs [--no-build] [--shots=dir] [--only=shop_cafe] [--night] [--size=1920x1080]
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..'), DIST = path.join(ROOT, 'game/dist/index.html');
const arg = (k) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
const sleep = (ms) => new Promise(r => setTimeout(r, ms)), SHOTS = arg('shots'), [W, H] = (arg('size') || '1280x800').split('x').map(Number); if (SHOTS) mkdirSync(SHOTS, { recursive: true });
let fails = 0; const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage(); await page.setViewport({ width: W, height: H });
const errors = []; page.on('console', (m) => { if (m.type() === 'error' && !/net::|Failed to load resource|fonts\.g/.test(m.text())) errors.push(m.text()); else if (m.type() === 'warn' && /street view|zone|house/.test(m.text())) errors.push(m.text()); }); page.on('pageerror', (e) => errors.push(e.stack || String(e)));
await page.evaluateOnNewDocument((night, hi) => { const go = () => { if (window.__world) { window.__world.forceWeather = 'clear'; window.__world.forceHour = night ? 21 : 13; window.__world.forceNight = night ? 0.78 : 0; } else setTimeout(go, 5); }; go(); if (hi) localStorage.setItem('fdeg2.world.quality', '"high"'); }, process.argv.includes('--night'), !!SHOTS);
await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
const ready = () => page.waitForFunction(() => window.__round && window.__world?.city?.player && window.__world.mode === 'city' && !window.__world.hud?.irisClosed, { timeout: 40000 }); await ready(); await sleep(500);
const explore = () => page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => /I.ll explore/.test(b.textContent)); if (b) b.click(); });
await explore(); await page.evaluate(() => window.__world.city.switchPlace('park')); await sleep(1500); await ready();
const shot = async (n) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, n + '.png') }); };
const wait = (fn, ms = 9000, ...a) => page.waitForFunction(fn, { timeout: ms, polling: 30 }, ...a).then(() => true, () => false);
const E = () => page.evaluate(() => window.__bus.emit('hud:interact', {}));
const enter = async (id) => {
  await page.evaluate((id) => { const c = window.__world.city, l = c.lots.find(l => l.id === id); c.player.body.reset(l.door.x, l.stand.y); c.cancelPath?.(); }, id); await wait((id) => window.__world.city.active?.id === id, 3000, id);
  const t = Date.now(); await E(); const ok = await wait((id) => window.__world.mode === 'zone' && window.__world.zone?.homeId === id && !window.__world.hud.irisClosed && !window.__world.zone.leaving, 12000, id); await sleep(60); return ok && Date.now() - t;
};
const leave = async () => { const t = Date.now(); await page.evaluate(() => { const z = window.__world.zone, f = z.L.floor; z.player.body.reset(f.door.x + 32, f.door.y + 16 - 4); z.target = null; }); await page.keyboard.down('ArrowDown'); const ok = await wait(() => window.__world.mode === 'city' && window.__world.city.state === 'city'); await page.keyboard.up('ArrowDown'); return ok && Date.now() - t; };

const list = (arg('only') || 'shop_cafe,shop_bakery,shop_books,shop_flowers,home_b').split(',');
for (const id of list) {
  if (SHOTS) { await page.evaluate((id) => { const c = window.__world.city, l = c.lots.find(l => l.id === id); c.player.body.reset(l.door.x, l.stand.y); }, id); await sleep(600); await shot(`${id}-0-door`); }
  const ms = await enter(id); check(ms, `${id}: in through the door (${ms} ms)`); if (!ms) continue;
  await sleep(700); await shot(`${id}-1-in`);
  const info = await page.evaluate(() => { const z = window.__world.zone, v = z.cameras.main.worldView; return { zone: z.zoneId, spots: z.L.spots(z).map(s => ({ kind: s.kind, n: s.n, x: s.door.x, y: s.door.y })), room: [z.W * 16, z.H * 16], view: [v.width, v.height], place: window.__world.city.place }; });
  check(info.zone === 'park', `${id}: the map still says Harbor Park`);
  for (const s of info.spots) {
    await page.evaluate((s) => { const z = window.__world.zone; z.target = null; z.player.body.reset(s.x, s.y + 11); }, s); const lit = await wait((s) => { const a = window.__world.zone.active; return a && a.kind === s.kind && (a.n ?? null) === (s.n ?? null); }, 1500, s);
    const free = await page.evaluate(() => { const z = window.__world.zone, b = z.player.body; return !z.colliders.some(c => b.x < c.x + c.width / 2 && b.x + b.width > c.x - c.width / 2 && b.y < c.y + c.height / 2 && b.y + b.height > c.y - c.height / 2); });
    check(lit && free, `${id}: you can stand at ${s.kind}${s.n ?? ''} and it lights up${free ? '' : ' (inside something)'}`);
    if (s.kind === 'door') continue; await sleep(120); if (['keeper', 'medals'].includes(s.kind)) await shot(`${id}-2-${s.kind}`);
    await E(); const said = await wait(() => document.querySelector('#speech .sp-bubble') || document.body.classList.contains('rd-sheet-open'), 2500); check(said, `${id}: ${s.kind}${s.n ?? ''} answers`);
    if (s.kind === 'keeper') {
      const play = (good) => page.evaluate(async (id, good) => {
        const V = window.__visits.VISITS[id], q = (s) => [...document.querySelectorAll('#round .hv-pane ' + s)], nap = () => new Promise(r => setTimeout(r, 30)), press = async (el) => { el.click(); await nap(); }; const c = window.__round.visit.c, by = (i) => q(`[data-pick="${i}"]`)[0];
        if (V.kind === 'ask') { const k = c.qs.map((x, i) => [x.key, i]).filter(([x]) => !!x === good).map(([, i]) => i); await press(by(k[0])); await press(by(k[1])); await press(by(good ? c.real : (c.real + 1) % 3)); }
        if (V.kind === 'count') { const y = c.rows.findIndex(r => r.yes); await press(by(good ? y : (y + 1) % 4)); await press(by(good ? c.act : (c.act + 1) % 3)); }
        if (V.kind === 'cut') { for (let i = 0; i < c.parts.length; i++) { const b = good ? c.parts[i].to[0] : ['later', 'no', 'week'].find(b => !c.parts[i].to.includes(b)); await press(q(`[data-part="${i}"] [data-put="${b}"]`)[0]); } await press(q('[data-go]')[0]); }
        if (V.kind === 'trade') { const y = c.say.findIndex(r => r.yes); await press(by(good ? y : (y + 1) % 3)); }
        const o = q('.hv-out')[0]; return { ok: o?.classList.contains('ok'), gift: !!q('.hv-gift')[0], pane: q('')[0]?.scrollWidth <= q('')[0]?.clientWidth + 1 };
      }, id, good);
      await sleep(250); await shot(`${id}-3-sheet`); const bad = await play(false); check(bad.ok === false && !bad.gift, `${id}: a wrong answer is told so, with no keepsake`); await sleep(150); await shot(`${id}-4-wrong`);
      await page.evaluate(() => document.querySelector('#round .hv-pane [data-again]').click()); await sleep(80); const good = await play(true); check(good.ok && good.gift, `${id}: a right one earns the keepsake`); await sleep(150); await shot(`${id}-5-right`);
    }
    await page.evaluate(() => { document.querySelector('#round #shX')?.click(); document.querySelectorAll('#speech .sp-bubble .sp-x').forEach(b => b.click()); document.querySelectorAll('#speech .sp-bubble').forEach(b => b.click()); }); await sleep(120);
  }
  // every tap a player is likely to make: the open floor in front of each spot can be walked to from the door
  const far = await page.evaluate(async () => { const z = window.__world.zone, out = []; for (const s of z.L.spots(z)) { const w = z.L.way(z, z.L.floor.door.x + 32, z.L.floor.door.y - 4, { x: s.door.x, y: s.door.y + 11 }); const l = w && w[w.length - 1]; if (!l || Math.hypot(l.x - s.door.x, l.y - s.door.y - 11) > 14) out.push(s.kind + (s.n ?? '')); } return out; });
  check(!far.length, `${id}: a way from the door to every spot (${far.join(', ') || 'all'})`);
  const out = await leave(); const back = await page.evaluate((id) => { const c = window.__world.city, l = c.lots.find(l => l.id === id), p = c.player; return { near: Math.hypot(p.x - l.stand.x, p.y - l.stand.y), place: c.place, alpha: p.alpha }; }, id);
  check(out && back.near < 40 && back.place === 'park' && back.alpha === 1, `${id}: out at the same door (${out} ms)`); await sleep(500);
  const again = await enter(id); check(again && again < 2500, `${id}: and in again (${again} ms)`); const o2 = await leave(); check(o2, `${id}: out again (${o2} ms)`); await sleep(400);
}
if (list.includes('home_b')) {
  await enter('home_b'); await sleep(500); const got = await page.evaluate(() => window.__visits.keepsakes().filter(k => k.got).length); check(got === list.filter(i => i.startsWith('shop')).length, `home: ${got} keepsakes on the shelf`);
  await page.evaluate(() => { const z = window.__world.zone, s = z.L.spots(z).find(s => s.kind === 'keeps'); z.player.body.reset(s.door.x, s.door.y + 11); }); await sleep(500); await shot('home_b-6-shelf');
  await page.reload({ waitUntil: 'load' }); await ready(); const at = await page.evaluate(() => { const c = window.__world.city, l = c.lots.find(l => l.id === 'home_b'); return l ? Math.hypot(c.player.x - l.stand.x, c.player.y - l.stand.y) : 1e9; }); check(at < 60, `home: a reload from inside starts at your door (${Math.round(at)})`);
}
check(!errors.length, `no errors in the console${errors.length ? ': ' + errors.slice(0, 4).join(' | ').slice(0, 1500) : ''}`);
await browser.close(); console.log(fails ? `${fails} failed` : 'all good'); process.exit(fails ? 1 : 0);
