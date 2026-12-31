// How long everything takes, on this computer: opening the game (first visit and return), then every common action,
// from the key press or click to the first picture that shows the answer.
//   node tools/perf/speed.mjs [--dir=game/dist-web] [--cpu=1] [--net=50] [--runs=3] [--only=load|act] [--json=out.json] [--size=1280x800]
// --dir takes a build folder; --cpu slows the processor that many times; --net is the connection in megabits a second.
// The computers these run on have no graphics card, so a frame alone costs 30 to 90 ms here. Each action therefore has
// two numbers: `ms`, what you would see on this computer, and `busy`, how long the page itself was at work.
import puppeteer from 'puppeteer';
import path from 'node:path';
import { writeFileSync } from 'node:fs';
import { serve } from './serve.mjs';

const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || `--${k}=${d}`).slice(k.length + 3);
export const median = (l) => { const s = l.filter(x => x != null).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : null; };

const seed = () => {
  if (window.top !== window) return;
  if (!localStorage.getItem('fdeg2.speed')) { localStorage.clear(); localStorage.setItem('fdeg2.speed', '1'); localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', sound: false, music: false, practiceAll: true, testing: true })); localStorage.setItem('fdeg2.pro', JSON.stringify({ tier: 4, hist: [], seen: true })); }
  const m = window.__t = {};
  const look = () => {
    const now = performance.now(), W = window.__world;
    if (!m.screen && document.getElementById('boot-msg')) m.screen = now;
    if (!m.walk && W?.city?.player && W.mode === 'city' && !W.city.booting) m.walk = now;
    if (!m.clear && m.walk && !document.getElementById('boot-msg')?.isConnected) m.clear = now;
    if (!m.all && window.__round) m.all = now;
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
  window.__long = []; try { new PerformanceObserver(l => { for (const e of l.getEntries()) window.__long.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch (e) { /* not here */ }
  // Run `go`, then wait for the first drawn frame in which `done` holds.
  window.__act = async (go, done, cap = 6000) => {
    const frame = () => new Promise(r => requestAnimationFrame(() => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }));
    await frame(); const t0 = performance.now(); go(); const sync = performance.now() - t0;
    let ok = false, frames = 0; while (performance.now() - t0 < cap) { await frame(); frames++; let d = false; try { d = done(); } catch (e) { d = false; } if (d) { ok = true; break; } }
    const t1 = performance.now(); return { ok, ms: Math.round(t1 - t0), sync: Math.round(sync), frames };
  };
};

export const launch = () => puppeteer.launch({ headless: true, protocolTimeout: 120000, args: ['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'] });

export async function open(browser, url, { cpu = 1, net = 0, size = [1280, 800], errors = [] } = {}) {
  const ctx = await browser.createBrowserContext(), page = await ctx.newPage();
  await page.setViewport({ width: size[0], height: size[1] });
  const c = await page.createCDPSession(); await c.send('Network.enable');
  if (cpu > 1) await c.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  if (net) await c.send('Network.emulateNetworkConditions', { offline: false, latency: 20, downloadThroughput: net * 125000, uploadThroughput: net * 125000 });
  page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon|ERR_|404/.test(m.text())) errors.push(m.text()); });
  await page.evaluateOnNewDocument(seed);
  return { page, ctx, async go() { await page.goto(url, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.__t?.all && window.__t.clear, { timeout: 25000, polling: 100 }).catch(async e => { throw new Error("never ready: " + JSON.stringify(await page.evaluate(() => [window.__t, window.__world?.mode, window.__world?.city?.booting, document.getElementById("boot-msg")?.textContent?.slice(0, 80)])) + " " + errors.join(" | ")); }); return page.evaluate(() => { const o = {}; for (const [k, v] of Object.entries(window.__t)) o[k] = Math.round(v); return o; }); } };
}

// Opening the game: the first visit, then the next one with the files kept by the browser.
export async function timeLoad(browser, url, o) {
  const p = await open(browser, url, o); const first = await p.go(); await new Promise(r => setTimeout(r, 1500)); const again = await p.go(); await p.ctx.close(); return { first, again };
}

// Everything you do often. Each: [name, what to do, when it is on screen]. Functions run in the page.
export async function timeActions(page) {
  const out = [], act = async (name, go, done, target = 50) => {
    const r = await page.evaluate(async (g, d) => window.__act(new Function(g), new Function(`return (${d})`)), go, done);
    out.push({ name, target, ...r }); if (process.env.SPEED_LOG) console.log('  ' + name, JSON.stringify(r)); await rest(); return r;
  };
  const rest = (ms = 350) => new Promise(r => setTimeout(r, ms));
  const key = (k) => `const k = ${JSON.stringify(k)}; (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keydown', { key: k, code: k.length === 1 ? 'Key' + k.toUpperCase() : k, bubbles: true, cancelable: true })); (document.activeElement || document.body).dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true }));`;
  const click = (s) => `const e = document.querySelector(${JSON.stringify(s)}); if (!e) throw new Error('nothing at ' + ${JSON.stringify(s)}); e.click();`;
  await rest(3500); // what is fetched ahead has had a moment, as it would while you look round
  await act('open the game menu', key('Escape'), "window.__world.hud.gameMenu.isOpen && document.querySelector('#hud .gm-panel .gm-item')");
  await act('menu to city map', click('#hud .gm-panel [data-a="map"]'), "document.querySelector('#hud .gm-map canvas, #hud .gm-map')");
  const shut = 'window.__world.hud.gameMenu.close()', gone = "document.querySelector('#hud .gm-back.hidden')";
  await act('close the map', shut, gone);
  await act('city map (M)', key('m'), "document.querySelector('#hud .gm-map') && window.__world.hud.gameMenu.view === 'map'");
  await act('city map, painted sharp', '0', '!window.__world.mapView || window.__world.mapView.last', 100);
  await act('close the map again', shut, gone);
  await act('world map', "window.__bus.emit('hud:worldmap', {})", "document.querySelector('#round .wm-svg')");
  await act('world map, painted sharp', '0', '!window.__world.mapView || window.__world.mapView.last', 100);
  await act('close the world map', click('#round #shX'), "!document.querySelector('#round .rd-sheet')");
  for (const t of ['overview', 'team', 'wardrobe', 'profile', 'skills', 'drills', 'history', 'save']) await act(`career: ${t}`, `window.__bus.emit('hud:career', { tab: '${t}' })`, `document.querySelector('#round [data-crtab="${t}"].on')`);
  await act('close career', click('#round #shX'), "!document.querySelector('#round .rd-sheet')");
  await act('settings', "window.__bus.emit('hud:menu', {})", "document.querySelector('#round .rd-sheet[data-name=menu]')");
  await act('close settings', click('#round #shX'), "!document.querySelector('#round .rd-sheet')");
  await act('Learning Center', "window.__bus.emit('hud:learn', {})", "document.querySelector('#round .rd-sheet')");
  await act('close Learning Center', click('#round #shX'), "!document.querySelector('#round .rd-sheet')");
  // walking: the first step after a key goes down
  await act('first step', "const p = window.__world.city.player; window.__x0 = p.x + p.y; window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', code: 'ArrowDown', bubbles: true }))", "Math.abs(window.__world.city.player.x + window.__world.city.player.y - window.__x0) > 0.2");
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ArrowDown', code: 'ArrowDown', bubbles: true })));
  // into three companies and out again
  const doors = await page.evaluate(() => { const c = window.__world.city; return c.lots.filter(l => l.company && l.company.unlocked).map(l => l.id).slice(0, 3); });
  for (const [i, id] of doors.entries()) {
    await page.evaluate((id) => { const c = window.__world.city, l = c.lots.find(x => x.id === id); c.player.body.reset(l.stand.x, l.stand.y); c.facing = 'up'; }, id); await rest(2000); // you walked there, and looked at the sign
    const n = i ? ` (another, ${i + 1})` : '';
    await act(`enter a company${n}`, key('e'), "window.__world.mode === 'office' && window.__world.office?.sys?.isActive() && !window.__world.hud.irisClosed && !window.__world.hud.irisEl.classList.contains('on') && document.querySelector('#round .rd-main')?.textContent.length > 80", 100);
    if (!i) {
      await act('start: walk in from the brief', "[...document.querySelectorAll('#round .rd-dock button')][0].click()", "window.__round.R.scr === 'discovery'");
      const who = await page.evaluate(() => window.__round.sc.cast[0].id);
      await act('start a talk', `window.__round.pickPerson('${who}')`, "document.querySelector('#round #q')");
      await act('the greeting, all of it', '0', "!document.querySelector('#round .say.typing')", 50);
      await act('ask a question', "const q = document.querySelector('#round #q'); q.value = 'How does the work get done today?'; q.dispatchEvent(new Event('input', { bubbles: true })); window.__n = window.__round.R.log.length; document.querySelector('#round #ask').click();", "window.__round.R.log.length > window.__n && !window.__round.busy");
      await act('the answer, all of it', '0', "!document.querySelector('#round .say.typing')", 50);
      await act('notebook', key('n'), "document.querySelector('#round .rd-sheet[data-name=notebook]') || window.__round.sheet === 'notebook'");
      await act('close the notebook', "window.__round.closeSheet()", "!window.__round.sheet");
      for (const s of ['framing', 'plan', 'design', 'evals', 'review', 'exec']) await act(`round step: ${s}`, `window.__round.go('${s}')`, `window.__round.shownScr === '${s}' && document.querySelector('#round .rd-main').textContent.length > 60`, 100);
      await act('save the round', "window.__ok = window.__round.save(true)", 'window.__ok', 50);
    }
    await act(`back out to the street${n}`, "window.__round.save(true); window.__round.exitOffice()", "window.__world.mode === 'city' && !window.__world.hud.irisClosed && !window.__world.hud.irisEl.classList.contains('on') && !window.__world.city.sys.isSleeping()", 100);
  }
  const inZone = (id) => `window.__world.mode === 'zone' && window.__world.zone?.zoneId === '${id}' && window.__world.zone.player && !window.__world.hud.irisClosed && !window.__world.hud.irisEl.classList.contains('on')`;
  const inCity = "window.__world.mode === 'city' && !window.__world.hud.irisClosed && !window.__world.hud.irisEl.classList.contains('on') && window.__world.city.state === 'city'";
  for (const id of ['spire', 'docks', 'works', 'yard']) {
    await act(`into ${id}`, `window.__bus.emit('zone:enter', { id: '${id}' })`, inZone(id), 100);
    if (id === 'spire') { await act('into the tower', "window.__bus.emit('zone:goto', { id: 'spire', floor: 1 })", "window.__world.zone?.floor === 1 && !window.__world.hud.irisClosed && !window.__world.hud.irisEl.classList.contains('on')", 100); }
    await act(`out of ${id}`, `window.__bus.emit('zone:leave', { id: '${id}' })`, inCity, 100);
  }
  const ride = "const c = window.__world.city, s = c.tramSpots.find(t => t.ride); const at = c.platformSpot(s); c.player.body.reset(at.x, at.y); c.rideTram(s);";
  await act('tram to Harbor Park', ride, "window.__world.city.place === 'park' && " + inCity, 1000);
  await act('tram back', ride, "window.__world.city.place === 'city' && " + inCity, 1000);
  return out;
}

// A long session: in and out of companies and side areas, `laps` times. Answers what the page holds after each lap: pictures,
// millions of pixels in them, people met inside, MB of memory in use.
export async function longSession(page, laps = 3, each = 5) {
  const c = await page.createCDPSession(); await c.send('HeapProfiler.enable');
  const until = (f, ...a) => page.waitForFunction(f, { timeout: 15000, polling: 40 }, ...a), wait = (ms) => new Promise(r => setTimeout(r, ms)), out = [];
  const holds = async () => { await wait(1200); await c.send('HeapProfiler.collectGarbage'); const { usedSize } = await c.send('Runtime.getHeapUsage'); return { mb: +(usedSize / 1e6).toFixed(1), ...await page.evaluate(() => { const T = window.__world.game.textures, keys = T.getTextureKeys(); let px = 0; for (const k of keys) for (const s of T.get(k).source) px += s.width * s.height; return { pictures: keys.length, mpx: +(px / 1e6).toFixed(1), met: new Set(keys.filter(k => k.startsWith('ppl_o_')).map(k => k.split(/[~!]/)[0])).size }; }) }; };
  const ids = await page.evaluate(() => window.__world.city.lots.filter(l => l.company?.unlocked).map(l => l.id)), home = () => until(() => window.__world.mode === 'city' && !window.__world.hud.irisClosed && !window.__world.city.sys.isSleeping());
  for (let l = 0; l < laps; l++) {
    for (let i = 0; i < each; i++) {
      await page.evaluate((id) => { const s = window.__world.city, q = s.lots.find(x => x.id === id); s.player.body.reset(q.stand.x, q.stand.y); s.facing = 'up'; }, ids[(l * each + i) % ids.length]); await wait(150);
      await page.keyboard.press('e'); await until(() => window.__world.mode === 'office' && window.__world.office?.sys?.isActive() && !window.__world.hud.irisClosed);
      await page.evaluate(() => { window.__round.save(true); window.__round.exitOffice(); }); await home();
    }
    for (const id of ['spire', 'docks', 'works', 'yard']) { await page.evaluate((id) => window.__bus.emit('zone:enter', { id }), id); await until((id) => window.__world.mode === 'zone' && window.__world.zone?.zoneId === id && !window.__world.hud.irisClosed, id); await page.evaluate((id) => window.__bus.emit('zone:leave', { id }), id); await home(); }
    out.push(await holds());
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const dir = path.resolve(arg('dir', 'game/dist-web')), cpu = +arg('cpu', 1), net = +arg('net', 0), runs = +arg('runs', 3), only = arg('only', ''), size = arg('size', '1280x800').split('x').map(Number);
  const site = await serve(dir), browser = await launch(), errors = [], result = { dir: path.basename(dir), cpu, net, size };
  if (only !== 'act') {
    const l = []; for (let i = 0; i < runs; i++) l.push(await timeLoad(browser, site.url, { cpu, net, size, errors }));
    result.load = {}; for (const w of ['first', 'again']) { result.load[w] = {}; for (const k of ['screen', 'walk', 'clear', 'all']) result.load[w][k] = median(l.map(x => x[w][k])); console.log(`${w === 'first' ? 'first visit ' : 'next visit  '} something on screen ${result.load[w].screen} ms, town drawn ${result.load[w].walk}, uncovered ${result.load[w].clear}, everything ${result.load[w].all}`); }
  }
  if (only !== 'load') {
    const p = await open(browser, site.url, { cpu, size, errors }); await p.go(); result.actions = await timeActions(p.page);
    for (const a of result.actions) console.log(`${String(a.ms).padStart(6)} ms  ${String(a.sync).padStart(5)} sync ${String(a.frames).padStart(4)} frames  ${a.ok ? '' : 'NEVER '}${a.name}`);
  }
  if (errors.length) console.log('errors:', errors.slice(0, 5));
  const j = arg('json', ''); if (j) writeFileSync(j, JSON.stringify(result, null, 1));
  await browser.close(); site.close();
}
