// Plays the Yard's sheet and takes pictures of every step.
//   node tools/qa/yard-sheet.mjs --out=DIR [--size=desk,phone] [--game=menu,map,night,logs] [--rank=0..4]
import puppeteer from 'puppeteer';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=').slice(1).join('=');
const OUT = arg('out', '/tmp'), SIZES = arg('size', 'desk,phone').split(','), GAMES = arg('game', 'menu,map,night,logs').split(','), RANK = +arg('rank', 0);
const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../game/dist/index.html'), sleep = ms => new Promise(r => setTimeout(r, ms));
const b = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const size of SIZES) {
  const p = await b.newPage(); await p.setViewport(size === 'phone' ? { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } : { width: +arg("w", 1280), height: +arg("h", 800) });
  p.on('pageerror', e => console.log(size, 'PAGE ERROR', String(e).slice(0, 300))); p.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load|fonts/.test(m.text())) console.log(size, m.text().slice(0, 300)); });
  await p.setRequestInterception(true); p.on('request', r => (/^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' })));
  await p.evaluateOnNewDocument(rk => { try { if (!sessionStorage.x) { sessionStorage.x = 1; localStorage.clear(); if (rk) { const n = [0, 1, 3, 6, 6][rk], ids = 'paperline,ticketdesk,relaydesk,quarry,gatekeeper,vaultline,chartbridge,policycore,clientmcp'.split(','); localStorage.setItem('fdeg2.yard', JSON.stringify({ sys: Object.fromEntries(ids.map(i => [i, { seen: n, right: n }])) })); } } } catch (e) { /* no storage */ } }, RANK);
  await p.goto(pathToFileURL(DIST).href, { waitUntil: 'load' }); await p.waitForFunction(() => window.__world?.city?.player && window.__bus, { timeout: 30000 }); await sleep(500);
  let n = 0; const shot = async name => { await p.screenshot({ path: `${OUT}/${size}-${String(++n).padStart(2, '0')}-${name}.png` }); const o = await p.evaluate(() => { const q = document.querySelector('#round .rd-sheet .pane'); return q && q.scrollWidth > q.clientWidth + 1 ? q.scrollWidth - q.clientWidth : 0; }); if (o) console.log(size, name, 'scrolls sideways by', o); };
  const tap = async s => { const el = await p.$(s); if (!el) { console.log(size, 'nothing at', s); return; } await el.evaluate(e => { const q = e.closest('.pane'), r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!(hit && e.contains(hit)) && q) q.scrollTop += r.top - q.getBoundingClientRect().top - 220; }); if (size === 'phone') await el.tap(); else await el.click(); await sleep(90); };
  const st = () => p.evaluate(() => { const y = window.__round.yard; return y && { phase: y.phase, game: y.game, i: y.i, def: y.def && { i: y.def.i, a: y.def.qs[y.def.i].answer, picks: y.def.picks.length }, said: y.said, out: !!y.out }; });
  const wait = async f => { for (let t = 0; t < 400; t++) { const s = await st(); if (f(s)) return s; await sleep(100); } console.log(size, 'waited too long', await st()); };
  const defend = async name => { let s = await st(); if (!s.def) return; await shot(`${name}-why`); await tap(`[data-why="${s.def.a}"]`); await shot(`${name}-why-told`); await tap('[data-whynext]'); s = await st(); await tap(`[data-why="${s.def.a}"]`); await tap('[data-whynext]'); };
  await p.evaluate(() => window.__bus.emit('hud:yard', {})); await sleep(350); await p.evaluate(() => window.__world.game.loop.sleep()); // the city behind it stands still: much faster here
  if (GAMES.includes('menu')) await shot('menu');
  const start = async g => { await p.evaluate(() => { window.__round.yard = null; window.__bus.emit('hud:yard', {}); }); await sleep(150); await tap(`[data-game="${g}"]`); await sleep(150); };
  if (GAMES.includes('map')) {
    await start('map'); await shot('map-start');
    const M = await p.evaluate(() => { const { board, wires } = window.__yard.mapFor(window.__round.yard); return { f: board.fields.map(f => ({ t: f.target, treats: f.treats })), wires }; });
    for (let k = 0; k < M.f.length; k++) { const f = M.f[k], w = M.wires[f.t], wrong = k === 0 ? f.treats.find(t => t !== w.treat) : w.treat;
      await tap(`[data-src="${w.src}"]`); if (k === 1) { await tap('[data-ask]'); await shot('map-asked'); }
      await tap(`[data-to="${f.t}"]`); if (k === 1) await shot('map-treat'); await tap(`[data-treat="${wrong}"]`); }
    await shot('map-ready'); await tap('#ymRun'); await sleep(1900); await shot('map-run'); await wait(s => s.phase !== 'run'); await sleep(200); await shot('map-broke');
    await tap('[data-rewire]'); await tap(`[data-to="${M.f[0].t}"]`); await tap(`[data-treat="${M.wires[M.f[0].t].treat}"]`); await tap('#ymRun'); await wait(s => s.phase !== 'run'); await defend('map'); await sleep(150); await shot('map-done');
  }
  if (GAMES.includes('night')) {
    await start('night'); await shot('night-start');
    const J = await p.evaluate(() => window.__yard.nightFor(window.__round.yard).best);
    const set = async plan => { for (const [d, v] of Object.entries(plan)) { if (!await p.$(`[data-dial="${d}"]`)) continue; await tap(`[data-dial="${d}"]`); await tap(`[data-set="${v}"]`); } };
    await set({ ...J, bad: J.bad === 'blank' ? 'park' : 'blank', save: 'top' }); await shot('night-set'); await tap('#ynRun'); await sleep(3500); await shot('night-run'); await wait(s => s.phase !== 'run'); await sleep(200); await shot('night-broke');
    if (await p.$('[data-rewire]')) { await tap('[data-rewire]'); await set(J); await tap('#ynRun'); await wait(s => s.phase !== 'run'); } await defend('night'); await sleep(150); await shot('night-done');
  }
  if (GAMES.includes('logs')) {
    await start('logs'); await shot('logs-start');
    for (let k = 0; k < 3; k++) { const L = await p.evaluate(() => { const y = window.__round.yard, x = window.__yard.logCase(y.seed, y.lv)[y.i]; return { c: x.culprit, f: x.fix }; }); await tap(`[data-line="${k === 1 ? L.c - 1 : L.c}"]`); if (!k) await shot('logs-line'); await tap(`[data-fix="${L.f}"]`); await tap('#ydCheck'); await sleep(1100); await shot(`logs-told-${k + 1}`); await tap('#ydNext'); }
    await defend('logs'); await sleep(150); await shot('logs-done');
  }
  await p.close();
}
await b.close();
