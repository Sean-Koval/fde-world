// What you see out of a company's windows is its own street: every floor has a street of its own on the map, open glass
// where its windows are, and a view that follows the season, the weather and the hour.
//   node tests/world/outside.mjs [--part=k/n]
import puppeteer from 'puppeteer';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { serveFile } from '../serve.mjs';
const root = fileURLToPath(new URL('../../', import.meta.url)), sleep = ms => new Promise(r => setTimeout(r, ms));
const [k, n] = (process.argv.find(a => a.startsWith('--part=')) || '--part=1/1').slice(7).split('/').map(Number);
const ids = JSON.parse(readFileSync(root + 'game/src/data/scenarios.json')).scenarios.map(s => s.id).filter((_, i) => i % n === k - 1);
let bad = 0; const ok = (c, m) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + m); };
const site = await serveFile(root + 'game/dist/index.html');
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), page = await browser.newPage(), errors = [];
await page.setViewport({ width: 1100, height: 760 }); page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (/street view/.test(m.text())) errors.push(m.text()); });
await page.goto(site.url); await page.evaluate(() => { localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', practice: true })); localStorage.setItem('fdeg2.intro', 'true'); }); await page.reload();
await page.waitForFunction(() => window.__world?.city?.player && window.__round, { timeout: 60000 });
const set = (s, w, d) => page.evaluate((s, w, d) => { const W = window.__world; W.forceSeason = s; W.forceWeather = w; W.forceNight = d; W.darkness = d; W.city.refreshWeather?.(); }, s, w, d);
const visit = async (id) => {
  await page.evaluate(s => window.__round.enter(s), id); await page.waitForFunction(s => window.__world.office?.payload?.scenarioId === s && window.__world.office.panes && window.__world.office.player?.active, { timeout: 30000 }, id);
  const r = await page.evaluate(() => {
    const O = window.__world.office, v = O.outside, d = v.canvas.getContext('2d').getImageData(0, 0, v.canvas.width, v.canvas.height).data, seen = new Set(); let sum = 0;
    for (let i = 0; i < d.length; i += 4) { seen.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2]); sum += d[i] + d[i + 1] + d[i + 2]; }
    // the glass is really open: the floor's picture is see-through there, or in the middle of it for a shaped window
    const T = O.textures.get(O.textures.getTextureKeys().find(k => k.startsWith('floor_') && k !== 'floor_view')).getSourceImage().getContext('2d'), mx = (T.canvas.width / 2 - O.f.W) / 2, my = -O.children.list.find(q => q.texture?.key === O.floorKey).y, open = O.panes.filter(p => { const a = T.getImageData((p.x + mx) * 2, (p.y + my) * 2, p.w, p.h).data; let c = 0; for (let i = 3; i < a.length; i += 4) if (a[i] < 250) c++; return c > p.w * p.h * 0.4; }).length;
    return { street: !!v.st, co: v.st?.lot.id, panes: O.panes.length, open, colours: seen.size, light: sum / d.length, key: v.key };
  });
  await page.evaluate(() => (window.__round.quit ? window.__round.quit() : window.__round.leave?.())); await sleep(350); return r;
};
await set('summer', 'clear', 0); const day = {};
for (const id of ids) { const r = day[id] = await visit(id); ok(r.street && r.co === id, `${id}: looks out on its own street`); ok(r.panes > 0 && r.open === r.panes, `${id}: ${r.panes} windows, all open to the view`); ok(r.colours > 60, `${id}: the view has something in it (${r.colours} colours)`); }
const id = ids[0]; await set('winter', 'snow', 0.78); const night = await visit(id);
ok(night.key !== day[id].key && night.light < day[id].light * 0.6, `${id}: a snowy night looks like one (${day[id].light | 0} by day, ${night.light | 0} by night)`);
ok(!errors.length, 'no errors ' + errors.slice(0, 3).join(' | '));
await browser.close(); await site.close(); console.log(bad ? `${bad} failed` : 'the view outside holds'); process.exit(bad ? 1 : 0);
