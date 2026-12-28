// The Integration Yard: walking off an east road end takes you in; props never overlap; Dex, the wagons and the
// Switch House respond; Map the Fields, Night Run and Log Detective play to a result and fill the service log; the World Map and
// Career > Systems show it; walking off the left edge brings you back to the same east road; Back to HQ gets you out.
// Desktop and phone.   node tests/world/yard.mjs [--no-build] [--shots]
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
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const SHOTS = process.argv.includes('--shots');

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const vp of sizes([{ name: 'desktop', width: 1280, height: 800 }, { name: 'phone', width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }])) {
  console.log(`--- ${vp.name}`);
  const page = await browser.newPage();
  await page.setViewport(vp);
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error' && !/net::|Failed to load resource|fonts\.g/.test(m.text())) errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.setRequestInterception(true);
  page.on('request', (r) => { const u = r.url(); if (u.startsWith('file:') || u.startsWith('data:') || u.startsWith('blob:')) return r.continue(); return r.respond({ status: 200, body: '' }); });
  await page.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch (e) {} });
  await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__round && window.__world?.city?.player && window.__world.mode === 'city', { timeout: 20000 });
  await sleep(600);

  const snap = () => page.evaluate(() => {
    const w = window.__world, sc = w.game?.scene;
    return { mode: w.mode, cityState: w.city?.state, cityActive: sc?.isActive('City'), zone: sc?.isActive('Zone'), zoneId: w.zone?.zoneId || null,
      inZone: document.body.classList.contains('in-zone'), sheet: document.querySelector('#round .rd-sheet .top b')?.textContent || null,
      iris: !!w.hud?.irisClosed, px: w.city?.player?.x, py: w.city?.player?.y };
  });
  const waitFor = async (pred, ms = 7000) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await snap(); if (pred(s)) return s; await sleep(100); } return s; };
  const closeSheet = () => page.evaluate(() => document.querySelector('#round #shX')?.click());
  const click = (sel) => page.evaluate((q) => { const b = document.querySelector(q); if (b) b.click(); return !!b; }, sel);

  // 1. the east road takes you into the Yard
  const exit = await page.evaluate(() => { const c = window.__world.city; const e = c.edgeEnds.find(e => e.dir === 'east'); c.player.body.reset(c.edgeEnds && e.x * 16 - 40, e.y * 16 + 6); return { x: e.x * 16, y: e.y * 16 + 6 }; });
  await page.keyboard.down('ArrowRight');
  let s = await waitFor(x => x.mode === 'zone' && x.zone && !x.iris, 30000);
  await page.keyboard.up('ArrowRight');
  check(s.mode === 'zone' && s.zoneId === 'yard', 'walking off the east road enters the Integration Yard');
  check(s.inZone, 'body marked in-zone (minimap hidden)');
  await sleep(500);
  if (SHOTS) await page.screenshot({ path: `/tmp/yard-${vp.name}-arrive.png` });

  // 2. layout: props never touch; nothing on the path or tracks; nothing inside the Switch House or under a wagon
  const lay = await page.evaluate(() => {
    const z = window.__world.zone, ps = z.props, T = 16, bad = [];
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) if (Math.abs(ps[i].tx - ps[j].tx) <= 1 && Math.abs(ps[i].ty - ps[j].ty) <= 1) bad.push(`${ps[i].name}@${ps[i].tx},${ps[i].ty} ${ps[j].name}@${ps[j].tx},${ps[j].ty}`);
    const onBad = ps.filter(p => ['path', 'road'].includes(z.ground?.[p.ty]?.[p.tx])).map(p => `${p.name}@${p.tx},${p.ty}`);
    const h = z.house;
    const inHouse = ps.filter(p => p.x > h.left - 8 && p.x < h.left + h.w + 8 && p.y > h.top + 20 && p.y < h.top + h.h + 10).map(p => p.name);
    const nearWagon = ps.filter(p => z.wagons.some(w => Math.abs(p.x - w.door.x) < w.w / 2 + 10 && p.y > w.door.y - 26 && p.y < w.door.y + 18)).map(p => `${p.name}@${p.tx},${p.ty}`);
    const nearDex = ps.filter(p => Math.abs(p.x - z.dex.s.x) < 20 && Math.abs(p.y - z.dex.s.y) < 16).map(p => p.name);
    return { n: ps.length, bad, onBad, inHouse, nearWagon, nearDex, wagons: z.wagons.length, lit: z.wagons.filter(w => w.lit).length };
  });
  check(lay.n > 20 && lay.bad.length === 0, `Yard props never touch (${lay.n} props)${lay.bad.length ? ': ' + lay.bad.slice(0, 3).join('; ') : ''}`);
  check(lay.onBad.length === 0, `no prop on the path or the tracks${lay.onBad.length ? ': ' + lay.onBad.join(', ') : ''}`);
  check(lay.inHouse.length === 0 && lay.nearWagon.length === 0 && lay.nearDex.length === 0, `nothing overlaps the Switch House, a wagon or Dex${[...lay.inHouse, ...lay.nearWagon, ...lay.nearDex].join(', ')}`);
  check(lay.wagons === 9 && lay.lit === 0, 'nine wagons, all unlit before you have met any system');

  // 2b. a cable from every wagon to the Switch House; its lamp and what runs along it follow what you know
  const wires = () => page.evaluate(() => { const C = window.__world.zone.cables, h = window.__world.zone.house; return C.lines.map(l => { const e = l.R.P.at(-1); return { id: l.id, on: l.on, bad: l.bad, n: l.R.P.length, near: Math.hypot(e[0] - h.door.x, e[1] - h.door.y) < 80 }; }); });
  let W = await wires();
  check(W.length === 9 && W.every(l => l.near && l.n > 4 && !l.on && !l.bad), 'every wagon has a cable to the Switch House, dark until you get its system right');
  // 3. you can walk in from the path (nothing blocks the way to the Switch House)
  const x0 = await page.evaluate(() => window.__world.zone.player.x);
  // Hold right until you have moved, up to 20 s: on a slow software renderer the desktop size runs few frames a second.
  await page.keyboard.down('ArrowRight');
  for (let t = 0; t < 20000; t += 250) { await sleep(250); if (await page.evaluate(x => window.__world.zone.player.x - x, x0) > 70) break; }
  await page.keyboard.up('ArrowRight'); await sleep(150);
  const x1 = await page.evaluate(() => window.__world.zone.player.x);
  check(x1 - x0 > 60, `walking right from the path moves you into the yard (${Math.round(x1 - x0)} px)`);

  // 4. Dex, a wagon and the Switch House door respond
  await page.evaluate(() => { const z = window.__world.zone; z.player.body.reset(z.dex.stand.x, z.dex.stand.y); });
  await sleep(300);
  check(await page.evaluate(() => window.__world.zone.active?.kind === 'dex'), 'Dex can be talked to');
  await page.evaluate(() => window.__bus.emit('hud:interact', {})); await sleep(200);
  const dexSays = await page.evaluate(() => { const b = document.querySelector('#speech .sp-bubble'); return b ? b.textContent : ''; });
  check(/Dex/.test(dexSays) && dexSays.length > 30, `Dex answers in a speech bubble beside him (${dexSays.slice(0, 50)})`);
  await page.evaluate(() => { const z = window.__world.zone, w = z.wagons[3]; z.player.body.reset(w.door.x, w.door.y + 12); });
  await sleep(300);
  check(await page.evaluate(() => window.__world.zone.active?.kind === 'wagon'), 'standing at a wagon selects it');
  await page.evaluate(() => { const z = window.__world.zone; z.player.body.reset(z.house.door.x, z.house.door.y + 12); });
  await sleep(300);
  check(await page.evaluate(() => window.__world.zone.active?.kind === 'house'), 'standing at the Switch House door selects it');
  if (SHOTS) { await sleep(600); await page.screenshot({ path: `/tmp/yard-${vp.name}-door.png` }); }
  await page.evaluate(() => window.__bus.emit('hud:interact', {}));
  s = await waitFor(x => x.zoneId === 'yard' && !x.iris, 300);
  await page.waitForFunction(() => window.__world.zone?.room === 'inside' && !window.__world.hud?.irisClosed, { timeout: 30000, polling: 100 }).catch(() => {});
  check(await page.evaluate(() => window.__world.zone?.room === 'inside'), 'the door takes you inside (tests/world/rooms.mjs walks the room)');
  await page.evaluate(() => { const z = window.__world.zone, sp = z.L.spots(z).find(x => x.kind === 'door'); z.player.body.reset(sp.door.x, sp.door.y + 12); });
  await sleep(250);
  await page.evaluate(() => window.__bus.emit('hud:interact', {}));
  await page.waitForFunction(() => window.__world.zone && !window.__world.zone.room && !window.__world.zone.leaving && !window.__world.hud?.irisClosed, { timeout: 30000, polling: 100 }).catch(() => {});
  await sleep(300);
  check(await page.evaluate(() => !window.__world.zone.room && window.__world.zone.active?.kind === 'house'), 'out again, at the door');
  await page.evaluate(() => { const z = window.__world.zone; z.player.body.reset(3 * 16, 14 * 16 + 10); }); // off the door, so a key in the games can't walk you back in
  await page.evaluate(() => window.__bus.emit('hud:yard', {}));
  s = await waitFor(x => x.sheet === 'Integration Yard', 2000);
  check(s.sheet === 'Integration Yard', 'the Integration Yard sheet opens');
  check(await page.evaluate(() => document.querySelectorAll('#round [data-game]').length === 3), 'three games to pick from');
  const rank0 = await page.evaluate(() => { const r = document.querySelector('#round .yd-rank'); return { t: r?.textContent || '', bar: !!r?.querySelector('[role="progressbar"]'), steps: r?.querySelectorAll('.yd-rks span').length || 0 }; });
  check(/Yard rank/.test(rank0.t) && /of 36 points/.test(rank0.t) && rank0.bar && rank0.steps === 5, `the Yard shows your rank with a bar to the next one (${rank0.t.replace(/\s+/g, " ").trim().slice(0, 40)})`);
  const pts0 = +(/(\d+) of 36 points/.exec(rank0.t) || [])[1];

  // 5. Map the Fields: join by tapping, by dragging (mouse) and by keyboard; a wrong wire breaks; rewire; say why
  const press = async (sel) => { const el = await page.$(sel); if (!el) return false; await el.evaluate(e => { const q = e.closest('.pane'), r = e.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (q && !(hit && e.contains(hit))) q.scrollTop += r.top - q.getBoundingClientRect().top - 220; }); if (vp.hasTouch) await el.tap(); else await el.click(); await sleep(120); return true; };
  const yard = () => page.evaluate(() => { const y = window.__round.yard; return { phase: y?.phase, wires: y?.wires, plan: y?.plan, pick: y?.pick, tries: y?.tries, asked: y?.asked?.length, rows: y?.rows, at: y?.at, stars: y?.out?.stars, why: y?.def && !y.said ? y.def.qs[y.def.i].answer : null }; });
  const until = async (f, ms = 25000) => { const t0 = Date.now(); let y; while (Date.now() - t0 < ms) { y = await yard(); if (f(y)) return y; await sleep(120); } return y; };
  const sayWhy = async () => { for (let k = 0; k < 2; k++) { const y = await yard(); await press(`#round [data-why="${y.why}"]`); await press('#round [data-whynext]'); } };
  await press('#round [data-game="map"]'); await sleep(150);
  const M = await page.evaluate(() => { const { board: b, wires } = window.__yard.mapFor(window.__round.yard); return { f: b.fields.map(f => ({ t: f.target, treats: f.treats, ...wires[f.target] })), cols: b.columns.length }; });
  check(await page.evaluate(n => document.querySelectorAll('#round .ym-src').length === n && document.querySelector('#round #ymRun')?.disabled, M.cols) && M.f.length === 4, `the export and their screen side by side (${M.cols} fields, ${M.f.length} to fill), and Run waits for every one`);
  const fit = () => page.evaluate(() => { const p = document.querySelector('#round .rd-sheet .pane'); return p.scrollWidth <= p.clientWidth + 1; });
  check(await fit(), 'the board fits the width');
  await press(`#round [data-src="${M.f[0].src}"]`); await press('#round [data-ask]');
  check((await yard()).asked === 1 && await page.evaluate(() => /"/.test(document.querySelector('#round .ym-says')?.textContent || '')), 'asking about a field gets the customer\'s answer and uses a look');
  await press('#round [data-pull]'); await press('#round [data-pull]');
  check((await yard()).rows === 10 && await page.evaluate(() => document.querySelector('#round [data-pull]').disabled && document.querySelectorAll('#round .ym-seen button').length === 10), 'pulling records shows more of the field, until the looks run out');
  // the window updates in place: the same pane stays up (no vanish and re-open)
  await page.evaluate(() => { window.__ydPane = document.querySelector('#round .rd-sheet .pane'); });
  const wrong = M.f[0].treats.find(t => t !== M.f[0].treat);
  await press(`#round [data-to="${M.f[0].t}"]`); await press(`#round [data-treat="${wrong}"]`);
  const inPlace = await page.evaluate(() => { const p = document.querySelector('#round .rd-sheet .pane'); return { same: !!p && p === window.__ydPane, anims: p ? p.getAnimations().filter(a => a.playState === 'running').map(a => a.animationName || 'x') : [] }; });
  check(inPlace.same && !inPlace.anims.length, 'clicking in the window updates it in place, with no flicker ' + JSON.stringify(inPlace));
  check((await yard()).wires[M.f[0].t]?.treat === wrong && await page.evaluate(() => document.querySelectorAll('#round .ym-cables [data-cable]').length) === 1, 'tap a field, tap its place, pick a treatment: one cable');
  check(await page.evaluate(n => document.querySelectorAll('#round .ym-dry button').length === n || !!document.querySelector('#round .ym-bench .dim'), 10), 'the bench runs every record you have seen through the connection');
  // second join: dragged with the mouse; by touch, place first and then field
  if (!vp.hasTouch) {
    const at = q => page.evaluate(x => { const e = document.querySelector(x); e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, q);
    const a = await at(`#round [data-src="${M.f[1].src}"]`), z = await at(`#round [data-to="${M.f[1].t}"]`); await page.mouse.move(...a); await page.mouse.down(); await page.mouse.move((a[0] + z[0]) / 2, (a[1] + z[1]) / 2, { steps: 4 }); await page.mouse.move(...z, { steps: 4 }); await page.mouse.up(); await sleep(150);
    check((await yard()).wires[M.f[1].t]?.src === M.f[1].src, 'a field can be dragged onto its place');
    // third: keyboard only
    await page.focus(`#round [data-src="${M.f[2].src}"]`); await page.keyboard.press('Enter'); await sleep(80); await page.keyboard.press('ArrowRight'); await sleep(60);
    for (let k = 0; k < 6; k++) { if (await page.evaluate(t => document.activeElement?.dataset.to === t, M.f[2].t)) break; await page.keyboard.press('ArrowDown'); await sleep(50); }
    await page.keyboard.press('Enter'); await sleep(80); await page.keyboard.press(String(M.f[2].treats.indexOf(M.f[2].treat) + 1)); await sleep(80);
    const w = (await yard()).wires[M.f[2].t]; check(w?.src === M.f[2].src && w?.treat === M.f[2].treat, `Enter, arrows and a number join a field without a mouse (${JSON.stringify(w)})`);
  } else {
    await press('#round .ym-tgt.on'); await press(`#round [data-to="${M.f[1].t}"]`); await press(`#round [data-src="${M.f[1].src}"]`);
    check((await yard()).wires[M.f[1].t]?.src === M.f[1].src, 'tapping the place first and then the field joins them too');
  }
  for (const f of M.f.slice(1)) { const w = (await yard()).wires[f.t]; if (w?.src !== f.src) { await press(`#round [data-src="${f.src}"]`); await press(`#round [data-to="${f.t}"]`); } else if ((await yard()).pick?.to !== f.t) { if ((await yard()).pick?.src) await press('#round .ym-src.on'); await press(`#round [data-to="${f.t}"]`); } await press(`#round [data-treat="${f.treat}"]`); }
  await press('#round #ymRun');
  let y = await until(q => q.phase !== 'run');
  check(y.phase === 'broke' && await page.evaluate(t => document.querySelectorAll('#round .ym-tgt.no').length === 1 && document.querySelector('#round .ym-tgt.no').dataset.to === t && /Should be/.test(document.querySelector('#round .ym-fail').textContent), M.f[0].t), 'the whole export runs, the wrong cable breaks, and it says on which record');
  const piles = await page.evaluate(() => [...document.querySelectorAll('#round .ym-cables [data-top]')].map(g => [g.dataset.top, g.querySelectorAll('.car.bad').length, !!g.querySelector('.ym-tag text')?.textContent]));
  check(piles.every(([t, n, tag]) => tag && (t === M.f[0].t ? n >= 1 : n === 0)), `every cable shows its treatment, and tipped wagons lie at the wrong one only (${piles.map(p => p[1])})`);
  if (SHOTS) await page.screenshot({ path: `/tmp/yard-${vp.name}-map.png` });
  await press('#round [data-rewire]'); await press(`#round [data-to="${M.f[0].t}"]`); await press(`#round [data-treat="${M.f[0].treat}"]`); await press('#round #ymRun');
  y = await until(q => q.phase !== 'run'); check(y.phase === 'why' && y.stars === 2, `rewired, everything holds, for two stars at most (${y.stars})`);
  await sayWhy();
  const res = await page.evaluate(() => ({ on: document.querySelectorAll('#round .sd-score .sd-sh .sd-stars i.on').length, seal: !!document.querySelector('#round .sd-seal'), whys: document.querySelectorAll('#round .ym-why').length, rank: !!document.querySelector('#round .yd-gain, #round .yd-promo') }));
  check(res.on === 2 && res.seal && res.whys === 4 && res.rank, `the result: stars, Defended, a reason for every field and your rank (${JSON.stringify(res)})`);
  await sleep(200);
  check(await page.evaluate(() => window.__world.zone.wagons.filter(w => w.lit).length) === 1, 'the system you worked with lights its wagon');
  await click('#round [data-back]'); await sleep(150);

  // 5b. Night Run: set the levers, let it run, get the night back as a chart and a log
  await press('#round [data-game="night"]'); await sleep(150);
  const J = await page.evaluate(() => { const j = window.__yard.nightFor(window.__round.yard); return { best: j.best, dials: [...document.querySelectorAll('#round [data-dial]')].map(b => b.dataset.dial), opts: null }; });
  check(J.dials.length >= 6 && await page.evaluate(() => document.querySelector('#round #ynRun').disabled) && await fit(), `a lever at every point of the track (${J.dials.length}), and the night waits for all of them`);
  if (!vp.hasTouch) { await page.focus('#round [data-set]'); for (let k = 0; k < J.dials.length; k++) { await page.keyboard.press('1'); await sleep(70); } check(Object.keys((await yard()).plan).length === J.dials.length, 'a number sets a lever and moves on to the next'); }
  for (const d of J.dials) { await press(`#round [data-dial="${d}"]`); await press(`#round [data-set="${J.best[d]}"]`); }
  check(await page.evaluate(() => document.querySelectorAll('#round .yn-stop.set').length) === J.dials.length, 'every lever shows its setting');
  await press('#round #ynRun'); await sleep(900);
  check(await page.evaluate(() => !!document.querySelector('#round .yn-chart .ln') && document.querySelectorAll('#round .sd-feed li').length >= 1), 'the night plays out on the chart and in the log');
  if (SHOTS) await page.screenshot({ path: `/tmp/yard-${vp.name}-night.png` });
  await click('#round [data-skip]'); y = await until(q => q.phase !== 'run');
  check(y.phase === 'why' && y.stars === 3, `settings that fit the job get three stars (${y.stars})`);
  await sayWhy();
  check(await page.evaluate(n => document.querySelectorAll('#round .ym-why').length === n && document.querySelectorAll('#round .sd-lines li.on').length === 3, J.dials.length), 'the result says why each setting fits');
  await click('#round [data-back]'); await sleep(150);

  // 5c. a red card: a system that went wrong carries one outside; read it, and its next round is one press away
  await page.evaluate(() => { const y = JSON.parse(localStorage.getItem('fdeg2.yard')); y.sys.quarry = y.sys.quarry || { seen: 1, right: 0 }; y.red = { quarry: { g: 'map', k: 'money' } }; localStorage.setItem('fdeg2.yard', JSON.stringify(y)); window.__round.closeSheet(); window.__bus.emit('hud:yard', {}); window.__bus.emit('yard:progress', {}); });
  await sleep(300);
  check(await page.evaluate(() => window.__world.zone.wagons.filter(w => w.card).map(w => w.id).join()) === 'quarry' && await page.evaluate(() => document.querySelectorAll('#round [data-red]').length === 1), 'a system that went wrong carries a red card, on its wagon and in the menu');
  W = await wires(); check(W.find(l => l.id === 'quarry').bad && !W.find(l => l.id === 'quarry').on && W.some(l => l.on), 'its cable breaks off in sparks, and the ones you got right carry on');
  await press('#round [data-red]'); check(await page.evaluate(() => /How to spot it/.test(document.querySelector('#round .yd-reds')?.textContent || '')), 'the card says how to spot it');
  await press('#round [data-rretry]'); check(await page.evaluate(() => window.__round.yard?.sys === 'quarry' && window.__round.yard.game === 'map' && !!document.querySelector('#round .ym-board')), 'and starts a new round on that system');
  await page.evaluate(() => { window.__round.yard = null; window.__round.closeSheet(); }); await sleep(200);

  // 6. Log Detective, with real mouse clicks or taps (not el.click()), and with Dex's speech bubble up over the sheet
  await page.evaluate(() => { const z = window.__world.zone; z.player.body.reset(z.dex.stand.x, z.dex.stand.y); });
  await sleep(250);
  await page.evaluate(() => { const z = window.__world.zone; z.L.interact(z, z.L.spots(z).find(x => x.kind === 'dex')); }); await sleep(250); // Dex starts talking (he stands near the Switch House door)
  await page.evaluate(() => window.__bus.emit('hud:yard', {}));                        // the Yard's sheet, over his bubble
  await waitFor(x => x.sheet === 'Integration Yard', 2000);
  await press('#round [data-game="logs"]'); await sleep(150);
  check(await page.evaluate(() => document.querySelectorAll('#round .yd-line').length >= 5 && !document.querySelector('#round [data-fix]')), 'a log shows its lines, and the fixes wait for a line');
  check(await page.evaluate(() => /What the job did next/.test(document.querySelector('#round .yd-read')?.textContent || '')), 'a newcomer is told how to read a log');
  const reach = await page.evaluate(() => [...document.querySelectorAll('#round .yd-line')].map((b, k) => { const r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return b.contains(e) ? null : `line ${k + 1} under ${e?.className || e?.tagName}`; }).filter(Boolean));
  check(reach.length === 0, `every log line can be clicked, even with Dex talking${reach.length ? ': ' + reach.join(', ') : ''}`);
  const cur = () => page.evaluate(() => { const C = window.__round, st = C.yard, it = window.__yard.logCase(st.seed, st.lv)[st.i]; return { culprit: it.culprit, fix: it.fix, n: it.lines.length, sel: [...document.querySelectorAll('#round .yd-line.sel')].map(b => +b.dataset.line) }; });
  // log 1: pick a line, change your mind twice, then a wrong fix and the right one; the line you end on is the one judged
  let L = await cur();
  const other = (L.culprit + 2) % L.n;
  await press(`#round [data-line="${other}"]`);
  check((await cur()).sel.join() === String(other), `tapping line ${other + 1} selects it`);
  await press(`#round [data-line="${L.culprit === 0 ? 1 : 0}"]`);
  await press(`#round [data-line="${L.culprit}"]`);
  check((await cur()).sel.join() === String(L.culprit), `tapping another line moves your pick there (line ${L.culprit + 1}), not back to the first`);
  check(await page.evaluate(() => document.querySelector('#round #ydCheck')?.disabled === true), 'Check waits for a fix');
  await press(`#round [data-fix="${(L.fix + 1) % 3}"]`);
  await press(`#round [data-fix="${L.fix}"]`);
  check(await page.evaluate(() => !document.querySelector('#round .cr-rev') && !document.querySelector('#round #ydCheck')?.disabled), 'a fix can be changed too, and nothing is judged before Check');
  await press('#round #ydCheck');
  const rev1 = await page.evaluate(() => document.querySelector('#round .cr-rev')?.textContent || '');
  check(/^Solved\./.test(rev1), `the right line and the right fix are marked solved (${rev1.slice(0, 40)})`);
  check(await page.evaluate(() => { const r = [...document.querySelectorAll('#round .yd-log > .rail')]; return r.length >= 2 && r[0].matches('.right.from') && r.at(-1).matches('.trap.to') && /At a customer/.test(document.querySelector('#round .cr-rev').textContent); }), 'a rail runs from where it broke to where somebody noticed, and it says how to spot it at a customer');
  await press('#round #ydNext');
  // log 2: keyboard. Down arrows move your line, a number picks the fix, Enter checks
  L = await cur();
  if (!vp.hasTouch) {
    await page.focus('#round .yd-line');
    for (let k = 0; k <= L.culprit; k++) { await page.keyboard.press('ArrowDown'); await sleep(60); }
    await page.keyboard.press('ArrowUp'); await sleep(60);
    check((await cur()).sel.join() === String(L.culprit - 1 >= 0 ? L.culprit - 1 : 0), 'up and down arrows move your line');
    await page.keyboard.press('ArrowDown'); await sleep(60);
    if (L.culprit === 0) { await page.keyboard.press('ArrowUp'); await sleep(60); }
    await page.keyboard.press(String(L.fix + 1)); await sleep(80);
    await page.keyboard.press('Enter'); await sleep(120);
    const rev2 = await page.evaluate(() => document.querySelector('#round .cr-rev')?.textContent || '');
    check(/^Solved\./.test(rev2), `arrows, a number and Enter solve a log (${rev2.slice(0, 40)})`);
  } else {
    await press(`#round [data-line="${L.culprit}"]`); await press(`#round [data-fix="${L.fix}"]`); await press('#round #ydCheck');
  }
  await press('#round #ydNext');
  // log 3: the wrong line with the right fix says which line it broke on and which you picked
  // with Dex's hint first: three lines stay open, the cause among them, and a crossed-out line can't be picked
  L = await cur();
  const L3 = await page.evaluate(() => { const st = window.__round.yard, it = window.__yard.logCase(st.seed, st.lv)[st.i]; return { trap: it.trap, shortlist: it.shortlist }; });
  await press('#round [data-hint]');
  const open3 = await page.evaluate(() => [...document.querySelectorAll('#round .yd-line')].filter(b => !b.disabled).map(b => +b.dataset.line));
  check(open3.length === 3 && open3.includes(L.culprit), `Dex's hint leaves three lines open, including where it broke (${open3})`);
  const crossed = [...Array(L.n).keys()].find(k => !open3.includes(k));
  await press(`#round [data-line="${crossed}"]`);
  check((await cur()).sel.length === 0, 'a crossed-out line cannot be picked');
  const wrongLine = open3.find(k => k !== L.culprit && k !== L3.trap) ?? L3.trap;
  await press(`#round [data-line="${wrongLine}"]`); await press(`#round [data-fix="${L.fix}"]`); await press('#round #ydCheck');
  const rev3 = await page.evaluate(() => document.querySelector('#round .cr-rev')?.textContent || '');
  check(rev3.includes(`broke on line ${L.culprit + 1}, not line ${wrongLine + 1}`), `a wrong line names both lines (${rev3.slice(0, 60)})`);
  check(rev3.includes(`Line ${L3.trap + 1} is a symptom`) && await page.evaluate(t => /symptom/.test(document.querySelector(`#round [data-line="${t}"]`)?.textContent || ''), L3.trap) === (wrongLine !== L3.trap), 'the reveal explains the loud symptom line and marks it');
  check(await page.evaluate(() => document.querySelectorAll('#round .cr-rev .sd-stars i.on').length) === 1, 'right fix on the wrong line with a hint earns one star');
  await press('#round #ydNext');
  check((await yard()).why != null, 'then two questions: on what job would the same thing have been right?');
  await sayWhy();
  const logs = await page.evaluate(() => document.querySelector('#round .yd-res .cr-title')?.textContent || '');
  check(/logs solved/.test(logs), `three logs end in a result (${logs})`);
  const stars = await page.evaluate(() => window.__round.yard.out.stars);
  check(stars === 7 && await page.evaluate(() => /7 of 9 stars/.test(document.querySelector('#round .yd-res')?.textContent || '')), `the result counts stars (${stars} of 9)`);
  if (SHOTS) await page.screenshot({ path: `/tmp/yard-${vp.name}-logs.png` });

  // 7. the service log in Career > Systems
  await click('#round [data-back]'); await sleep(120);
  const pts1 = await page.evaluate(() => +(/(\d+) of 36 points/.exec(document.querySelector('#round .yd-rank')?.textContent || '') || [])[1]);
  check(pts1 > pts0, `playing raises your yard points (${pts0} to ${pts1})`);
  await click('#round [data-log]'); await sleep(250);
  const svc = await page.evaluate(() => ({ n: document.querySelectorAll('#round .yd-svc').length, met: document.querySelectorAll('#round .yd-svc:not(.unmet)').length }));
  check(svc.n === 9 && svc.met >= 3, `Career > Systems lists nine systems, ${svc.met} met`);
  if (SHOTS) await page.screenshot({ path: `/tmp/yard-${vp.name}-systems.png` });
  await closeSheet(); await sleep(200);

  // 8. M opens the World Map with the Yard marked
  await page.keyboard.press('m'); await sleep(250);
  check(await page.evaluate(() => (() => { const i = document.querySelector('#round .wm-info'); return !!i && i.dataset.region === 'yard' && /Integration Yard/.test(i.textContent) && /You are here/.test(i.textContent) && !!document.querySelector('#round .wm-region.here[data-region="yard"]'); })()), 'M in the Yard opens the World Map, marked "You are here"');
  await closeSheet(); await sleep(200);

  // 9. walk off the left edge: back on the same east road
  await page.evaluate(() => { const z = window.__world.zone; z.player.body.reset(30, 14 * 16 + 10); });
  await page.keyboard.down('ArrowLeft');
  s = await waitFor(x => x.mode === 'city' && x.cityActive && !x.zone && !x.iris, 30000);
  await page.keyboard.up('ArrowLeft');
  check(s.mode === 'city' && s.cityActive && !s.zone && !s.inZone, 'walking off the Yard\'s left edge returns to the city');
  check(s.px > 72 * 16 - 90 && Math.abs(s.py - exit.y) < 40, `you come back on the east road you left by (${Math.round(s.px)}, ${Math.round(s.py)})`);
  await sleep(1400);
  s = await snap();
  check(s.mode === 'city' && !s.zone, 'arriving does not bounce you straight back out');

  // 10. Back to HQ from inside the Yard
  await page.evaluate(() => { const c = window.__world.city; const e = c.edgeEnds.find(e => e.dir === 'east'); c.player.body.reset(e.x * 16 - 30, e.y * 16 + 6); });
  await page.keyboard.down('ArrowRight');
  s = await waitFor(x => x.mode === 'zone' && x.zone && !x.iris, 30000);
  await page.keyboard.up('ArrowRight');
  check(s.zoneId === 'yard', 'entered the Yard again');
  check(await page.evaluate(() => window.__world.zone.wagons.filter(w => w.lit).length >= 3), 'lit wagons stay lit on the next visit');
  await page.evaluate(() => window.__world.hud.gameMenu.open()); await sleep(200);
  await click('[data-a="hq"]');
  s = await waitFor(x => x.mode === 'city' && x.cityActive && !x.zone && !x.iris, 30000);
  check(s.mode === 'city' && !s.zone && !s.inZone && s.cityState === 'city', 'Back to HQ from the Yard puts you in the city');

  check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  await page.close();
}
await browser.close();
console.log(fails ? `\n${fails} failure(s)` : '\nall yard checks passed');
process.exit(fails ? 1 : 0);
