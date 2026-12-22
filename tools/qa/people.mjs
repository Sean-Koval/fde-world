// Everybody, in the running game: each company's room with the people in it, and the player in every reward and medal.
//   node tools/qa/people.mjs --dist=DIR --out=DIR [--part=1/2] [--only=rooms|wear]
// Rooms: <scenario>.png with the first contact talking, and <scenario>-cast-<id>.png or -staff-<id>.png, a crop of each person. Wear: wear-<item>.png, a close crop on the street.
import puppeteer from 'puppeteer';
import { mkdirSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || `--${k}=${d}`).slice(k.length + 3);
const DIST = path.resolve(arg('dist', 'game/dist'), 'index.html'), OUT = path.resolve(arg('out', 'tests/out/people')), only = arg('only', '');
const [pk, pn] = arg('part', '1/1').split('/').map(Number);
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ids = JSON.parse(readFileSync('game/src/data/index.json', 'utf8')).scenarios.map(s => s.id).filter((_, i) => i % pn === pk - 1);
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-component-update', '--disable-background-networking', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage(); await page.setViewport({ width: 1280, height: 800 });
await page.setRequestInterception(true); page.on('request', r => (/^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' })));
const errors = []; page.on('pageerror', e => errors.push(e.message));
await page.evaluateOnNewDocument(() => { try { localStorage.clear(); localStorage.setItem('fdeg2.world.quality', '"high"'); localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', season: 'summer', weather: 'clear', testing: true, fast: true })); localStorage.setItem('fdeg2.pro', JSON.stringify({ tier: 5, hist: [] })); } catch (e) {} });
await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 60000 });
await sleep(800);
await page.evaluate(() => { window.__world.forceNight = 0; window.__world.city.updateDarkness?.(true); [...document.querySelectorAll('button')].find(b => /I'll explore/.test(b.textContent))?.click(); });
if (only !== 'rooms' && pk === 1 && await page.evaluate(() => !!window.__cosmetics?.items)) {
  await page.evaluate(() => window.__cosmetics._forceAll(true)); await sleep(400);
  for (const it of await page.evaluate(() => window.__cosmetics.items())) {
    const at = await page.evaluate((it) => { window.__cosmetics.setWorn({ [it.slot]: it.id }); const c = window.__world.city, p = c.player, s = c.toScreen ? c.toScreen(p.x, p.y) : null, cam = c.cameras.main, k = cam.zoom / (window.__world.px || 1); return [(p.x - cam.worldView.x) * k, (p.y - cam.worldView.y) * k]; }, it);
    await sleep(450);
    await page.screenshot({ path: path.join(OUT, `wear-${it.id}.png`), clip: { x: at[0] - 60, y: at[1] - 100, width: 120, height: 120 } });
  }
  await page.evaluate(() => window.__cosmetics._forceAll(false));
}
if (only !== 'wear') for (const id of ids) {
  await page.evaluate(id => window.__bus.emit('world:enter', { scenarioId: id }), id);
  await page.waitForFunction(() => window.__round.R && window.__round.R.scr === 'brief', { timeout: 15000 }).catch(() => {});
  await sleep(1500);
  await page.evaluate(() => { window.__round.go('discovery'); }); await sleep(400);
  await page.evaluate(() => document.querySelector('.chip[data-id]')?.click()); await sleep(900);
  await page.screenshot({ path: path.join(OUT, `${id}.png`) });
  // everyone on the floor, one close crop each, with the panel out of the way
  const crowd = await page.evaluate(() => { const o = window.__world.office; if (!o || !o.castPeople || !o.staff) return []; o.setMode?.({ mode: 'walk' }); o.aim = () => {}; document.querySelector('#round').style.visibility = 'hidden'; return [...o.castPeople().map(p => ['cast', p.id]), ...o.staff.map(p => ['staff', p.staffId])]; });
  if (only !== 'talks') for (const [kind, who] of crowd) {
    await page.evaluate(([kind, who]) => { const o = window.__world.office, p = kind === 'cast' ? o.castPeople().find(q => q.id === who) : o.staff.find(q => q.staffId === who); o.cameras.main.centerOn(p.s.x, p.s.y - 12); }, [kind, who]); await sleep(260);
    await page.screenshot({ path: path.join(OUT, `${id}-${kind}-${who}.png`), clip: { x: 555, y: 325, width: 170, height: 150 } });
  }
  await page.evaluate(() => { document.querySelector('#round').style.visibility = ''; delete window.__world.office.aim; });
  await page.evaluate(() => { const C = window.__round; C.dropSaved(); C.R = null; C.sc = null; C.exitOffice(); });
  await page.waitForFunction(() => window.__world.mode === 'city', { timeout: 15000 }).catch(() => {}); await sleep(500);
}
console.log('errors', errors.length, errors.slice(0, 5));
await browser.close();
