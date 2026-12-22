// A player who presses anything: random walking, doors, buttons, typing, Esc and reloads, looking for places with no way out.
//   node tools/qa/monkey.mjs --dist=DIR --out=DIR [--seconds=55] [--seed=1] [--size=desk|phone]
// Every dozen moves it checks for a way on: either the player can walk, or something on screen can be pressed and
// changes something. When there is none it saves a picture and the last 40 things it did. Page errors are saved too.
import puppeteer from 'puppeteer';
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { serveFile } from '../../tests/serve.mjs';

const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || `--${k}=${d}`).slice(k.length + 3);
const OUT = path.resolve(arg('out', 'tests/out/monkey')), SEED = +arg('seed', '1'), SIZE = arg('size', 'desk'), T = +arg('seconds', '55') * 1000;
mkdirSync(OUT, { recursive: true });
let s = SEED * 7919 + 13; const rnd = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff), pick = a => a[Math.floor(rnd() * a.length)];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const site = await serveFile(path.resolve(arg('dist', 'game/dist'), 'index.html'));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport(SIZE === 'phone' ? { width: 390, height: 844, isMobile: true, hasTouch: true } : { width: 1000, height: 700 });
await page.setRequestInterception(true);
page.on('request', r => (site.allows(r.url()) || /^(data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' })));
const did = [], problems = [], seen = {};
const problem = async (kind, more) => { const key = kind + String(more).slice(0, 80); if (seen[key]) return; seen[key] = 1; const file = `${SIZE}-${SEED}-${problems.length + 1}.png`; await page.screenshot({ path: path.join(OUT, file) }).catch(() => {}); problems.push({ kind, more, file, did: did.slice(-40), at: await where().catch(() => null) }); console.log('PROBLEM', kind, String(more).slice(0, 300), file); };
page.on('pageerror', e => problem('page error', (e.stack || e.message).slice(0, 500)));
page.on('dialog', d => d.dismiss().catch(() => {}));
const ready = () => page.waitForFunction(() => window.__round && (window.__world?.city?.player || document.body.classList.contains('look-calm')), { timeout: 40000 });
const where = () => page.evaluate(() => { const w = window.__world, r = window.__round, z = w.mode === 'zone' ? w.zone : w.mode === 'office' ? w.office || w.game.scene.getScene('Office') : w.city, p = z && z.player; return { mode: w.mode, place: w.city?.place, zone: w.zone?.zone?.id || null, scr: r.R?.scr || null, x: Math.round(p?.x || 0), y: Math.round(p?.y || 0) }; });
await page.goto(site.url, { waitUntil: 'load' });
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', fast: true, testing: true, curveT2: true })); localStorage.setItem('fdeg2.pro', JSON.stringify({ tier: 5, hist: [], seen: true })); });
await page.reload({ waitUntil: 'load' }); await ready(); await sleep(500);
// what can be pressed now, by its words (nothing that wipes the save or leaves the page)
const press = async (prefer) => {
  const r = await page.evaluate((k, prefer) => {
    const ok = b => { if (b.disabled || !b.offsetParent) return false; const q = b.getBoundingClientRect(); if (q.width < 4 || q.bottom < 0 || q.top > innerHeight) return false; const top = document.elementFromPoint(Math.min(innerWidth - 1, Math.max(0, q.x + q.width / 2)), Math.min(innerHeight - 1, Math.max(0, q.y + q.height / 2))); return !!top && (b === top || b.contains(top)); };
    let all = [...document.querySelectorAll('button, [role=button], .chip, a[href="#"]')].filter(ok).filter(b => !/reset|delete|erase|import|download|export|connect/i.test(b.textContent));
    if (prefer) { const p = all.filter(b => new RegExp(prefer, 'i').test(b.textContent + ' ' + (b.getAttribute('aria-label') || ''))); if (p.length) all = p; }
    if (!all.length) return null; const b = all[Math.floor(k * all.length)]; const t = (b.textContent.trim() || b.getAttribute('aria-label') || b.className).slice(0, 40); b.click(); return t;
  }, rnd(), prefer || null);
  if (r) did.push('press ' + r); return r;
};
const walk = async () => { const k = pick(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']); await page.keyboard.down(k); await sleep(200 + rnd() * 700); await page.keyboard.up(k); did.push(k); };
const type = async () => { const n = await page.evaluate(k => { const f = [...document.querySelectorAll('#round textarea, #round input[type=text], #round input:not([type])')].filter(e => e.offsetParent && !e.readOnly && !e.disabled); if (!f.length) return 0; const t = f[Math.floor(k * f.length)]; t.value = 'Cut the wait for members from 6 days to 1 with a person approving every case.'; t.dispatchEvent(new Event('input', { bubbles: true })); return f.length; }, rnd()); if (n) did.push('type'); };
async function wayOn() {
  const a = await where();
  for (const k of ['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp']) { await page.keyboard.down(k); await sleep(350); await page.keyboard.up(k); const b = await where(); if (b.mode !== a.mode || Math.abs(b.x - a.x) + Math.abs(b.y - a.y) > 3) return true; }
  const look = () => page.evaluate(() => (window.__world.mode + (window.__round.R?.scr || '') + (document.querySelector('#round')?.innerText || '') + document.querySelectorAll('button').length).slice(0, 4000));
  const before = await look();
  for (let i = 0; i < 8; i++) { if (i % 3 === 0) { await page.keyboard.press('Escape'); did.push('Esc'); } else await press(i > 4 ? null : 'close|got it|leave|back|continue|next|ok|later|start|lock|finish|bring|send|show'); await sleep(700); if ((await look()) !== before) return true; const b = await where(); if (b.mode !== a.mode) return true; }
  return false;
}
const t0 = Date.now(), visited = {};
let n = 0, rounds = 0;
while (Date.now() - t0 < T) {
  n++;
  try {
    const w = await where(); visited[w.mode + (w.zone && w.mode === 'zone' ? ':' + w.zone : '') + (w.scr ? '/' + w.scr : '')] = 1;
    const p = rnd();
    const plain = await page.evaluate(() => document.body.classList.contains('look-calm')); if (plain) visited.plain = 1;
    if (plain) { if (p < 0.2) await type(); else if (p < 0.25) await page.keyboard.press('Escape'); else await press(); }
    else if (w.mode === 'city' && p < 0.12) { // straight to somewhere new, the way the map or a door would take you
      const go = await page.evaluate(k => { const c = window.__world.city, l = c.city.lots.filter(l => l.kind === 'company'); const t = l[Math.floor(k * l.length)]; if (!t) return null; c.cancelPath?.(); c.player.body.reset(t.door?.x ?? t.cx, (t.door?.y ?? t.bottom) + 10); return t.id; }, rnd()); did.push('stand at ' + go); await sleep(300); await page.keyboard.press('e');
    } else if (w.mode === 'city' && p < 0.18) { const id = pick(['spire', 'yard', 'docks', 'works']); await page.evaluate(id => { const c = window.__world.city; if (c.state === 'city') c.enterZone(window.__zones.find(z => z.id === id), 'north'); }, id); did.push('zone ' + id); await sleep(1200); }
    else if (p < 0.45) await walk(); else if (p < 0.52) { await page.keyboard.press(pick(['e', 'Enter', ' '])); did.push('use'); }
    else if (p < 0.58) { await page.keyboard.press(pick(['Escape', 'm', 'n'])); did.push('key'); }
    else if (p < 0.66) await type();
    else if (w.scr && p < 0.78) { await page.evaluate(() => document.querySelector('#round [data-fill="strong"]')?.click()); await press('lock|start|finish|bring|send|show|got it|see|answer|close the round'); }
    else await press();
    await sleep(120);
    if (n % 60 === 0) { did.push('reload'); await page.reload({ waitUntil: 'load' }); await ready(); rounds++; await sleep(400); }
    else if (n % 14 === 0 && !(await wayOn())) { await problem('no way on', JSON.stringify(await where())); await page.reload({ waitUntil: 'load' }); await ready(); did.push('reload after stuck'); }
  } catch (e) { if (/Execution context|detached|Target closed/.test(e.message)) { await sleep(500); continue; } await problem('driver', e.message); }
}
await browser.close(); await site.close();
writeFileSync(path.join(OUT, `${SIZE}-${SEED}.json`), JSON.stringify({ moves: n, visited: Object.keys(visited), problems }, null, 1));
console.log(`${SIZE} seed ${SEED}: ${n} moves, ${Object.keys(visited).length} kinds of place (${Object.keys(visited).join(', ')}), ${problems.length} problem(s)`);
process.exit(problems.length ? 1 : 0);
