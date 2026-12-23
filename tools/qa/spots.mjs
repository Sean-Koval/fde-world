// The same places, pictured the way a player sees them (HUD, people and all), so two builds can be compared side by side.
//   node tools/qa/spots.mjs --dist=DIR --out=DIR [--sizes=desk,phone] [--night=0,1] [--only=hq,spire,...] [--no-perf]
// DIR holds a built index.html. Each spot is named by what it is (a company's door, a side zone's way in), never by
// numbers, so it still finds the place after a map moves. Writes <size>-<day|night>-<spot>.png and perf.json
// (frame time while walking, on this machine's software renderer: compare builds, don't read it as a laptop's speed).
import puppeteer from 'puppeteer';
import { mkdirSync, writeFileSync, statSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || `--${k}=${d}`).slice(k.length + 3);
const DIST = path.resolve(arg('dist', 'game/dist'), 'index.html'), OUT = path.resolve(arg('out', 'tests/out/spots'));
const SIZES = { desk: { width: 1280, height: 800 }, phone: { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }, wide: { width: 1920, height: 1080 } };
const ONLY = arg('only', '').split(',').filter(Boolean), PERF = !process.argv.includes('--no-perf');
const want = id => !ONLY.length || ONLY.includes(id);
mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const errors = [], perf = { bytes: statSync(DIST).size };
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-component-update', '--disable-background-networking', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });

async function open(size) {
  const page = await browser.newPage();
  await page.setViewport(SIZES[size]);
  await page.setRequestInterception(true);
  page.on('request', r => (/^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' })));
  page.on('pageerror', e => errors.push(`[${size}] ${e.message}`));
  await page.evaluateOnNewDocument(() => { try { localStorage.clear(); localStorage.setItem('fdeg2.world.quality', '"high"'); localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', season: 'summer', weather: 'clear', testing: true })); localStorage.setItem('fdeg2.pro', JSON.stringify({ tier: 5, hist: [] })); } catch (e) {} });
  const t0 = Date.now();
  await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 60000 });
  perf[`${size}_load_ms`] = Date.now() - t0;
  await sleep(1200);
  return page;
}
const light = (page, n) => page.evaluate(n => { const w = window.__world; w.forceNight = n ? 0.75 : 0; w.forceWeather = 'clear'; w.city.updateDarkness?.(true); }, n);
const mode = (page, m, place) => page.waitForFunction((m, p) => window.__world.mode === m && (!p || window.__world.city?.place === p) && !window.__world.hud?.irisClosed, { timeout: 90000, polling: 100 }, m, place || null);

// Frame time while the player walks: mean and 95th percentile of the gap between frames, and of the time spent in one.
async function frames(page, key) {
  await page.evaluate(() => {
    const g = window.__world.game, S = (window.__qa = { gaps: [], work: [], t: 0 });
    S.pre = () => { S.a = performance.now(); if (S.t) S.gaps.push(S.a - S.t); S.t = S.a; }; S.post = () => S.work.push(performance.now() - S.a);
    g.events.on('prestep', S.pre); g.events.on('postrender', S.post);
  });
  for (const k of ['ArrowRight', 'ArrowLeft']) { await page.keyboard.down(k); await sleep(2200); await page.keyboard.up(k); }
  perf[key] = await page.evaluate(() => {
    const S = window.__qa, g = window.__world.game; g.events.off('prestep', S.pre); g.events.off('postrender', S.post);
    const st = a => { const b = a.slice(5).sort((x, y) => x - y), r = v => +v.toFixed(1); return { n: b.length, mean: r(b.reduce((s, x) => s + x, 0) / (b.length || 1)), p95: r(b[Math.floor(b.length * 0.95)] || 0) }; };
    return { gap: st(S.gaps), work: st(S.work) };
  });
  console.log(key, JSON.stringify(perf[key]));
}

for (const size of arg('sizes', 'desk,phone').split(',')) for (const night of arg('night', '0,1').split(',').map(Number)) {
  const tag = `${size}-${night ? 'night' : 'day'}`, page = await open(size);
  const shot = async name => { await sleep(900); await page.screenshot({ path: path.join(OUT, `${tag}-${name}.png`) }); console.log('saved', tag, name); };
  await light(page, night);
  // The "New here?" card would sit in every picture; send it away the way a player does.
  await page.evaluate(() => [...document.querySelectorAll('button')].find(b => /I'll explore/.test(b.textContent))?.click());
  // Street spots: the player stands in front of a lot's door.
  const stand = id => page.evaluate(id => {
    const c = window.__world.city, lot = c.city.lots.find(l => l.id === id || l.kind === id); if (!lot) return false;
    const x = lot.door?.x ?? lot.cx, y = (lot.door?.y ?? lot.bottom) + 26; c.cancelPath?.(); c.player.body.reset(x, y); return true;
  }, id);
  const street = async (name, id) => { if (!want(name)) return; if (!(await stand(id))) { console.log('no lot', id); return; } await sleep(900); await shot(name); };
  await street('hq', 'hq');
  if (PERF && !night && want('hq')) await frames(page, `${size}_city`);
  await street('bank', 'fs-onboard-01'); await street('clinic', 'hc-refill-01'); await street('insurer', 'ins-claims-00'); await street('law', 'legal-nda-01'); await street('learn', 'learn');
  for (const id of ['spire', 'yard', 'docks', 'works']) {
    if (!want(id)) continue;
    await page.evaluate(id => { const c = window.__world.city; c.state = 'city'; c.enterZone(window.__zones.find(z => z.id === id), 'north'); }, id);
    await mode(page, 'zone'); await sleep(1500); await shot(id);
    if (PERF && !night) await frames(page, `${size}_${id}`);
    await page.evaluate(() => window.__bus.emit('zone:leave', {})); await sleep(1500);
    await mode(page, 'city').catch(() => {});
  }
  if (want('park')) {
    await page.evaluate(() => window.__world.city.switchPlace('park', { tram: true })); await mode(page, 'city', 'park'); await sleep(1500);
    await shot('park');
    if (PERF && !night) await frames(page, `${size}_park`);
    for (const id of ['rt-returns-01', 'gov-records-01']) if (await stand(id)) await shot('park-' + id);
  }
  // One office, as it looks the moment a round opens, then with the first person.
  for (const id of ['fs-onboard-01', 'lg-dispatch-01']) if (want('office')) {
    await page.reload({ waitUntil: 'load' }); await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 60000 }); await sleep(1000); await light(page, night);
    await page.evaluate(id => window.__bus.emit('world:enter', { scenarioId: id }), id);
    await page.waitForFunction(() => window.__world.mode === 'office', { timeout: 90000 }).catch(() => console.log('no office', id));
    await sleep(1500);
    await page.evaluate(() => document.querySelector('#round .rd-dock .btn')?.click()); // past the brief, into the room
    await sleep(4000); await shot('office-' + id);
  }
  await page.close();
}
await browser.close();
writeFileSync(path.join(OUT, 'perf.json'), JSON.stringify(perf, null, 1));
if (errors.length) console.log('page errors:', [...new Set(errors)].slice(0, 6).join('\n'));
