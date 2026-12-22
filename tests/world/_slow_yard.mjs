// The Integration Yard: walking off an east road end takes you in; props never overlap; Dex, the wagons and the
// Switch House respond; Wire It Up and Log Detective play to a result and fill the service log; the World Map and
// Career > Systems show it; walking off the left edge brings you back to the same east road; Back to HQ gets you out.
// Desktop and phone.   node tests/world/yard.mjs [--no-build] [--shots]
import puppeteer from 'puppeteer';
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
for (const vp of [{ name: 'desktop', width: 1280, height: 800 }, { name: 'phone', width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]) {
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
  await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 20000 * 5 });
  await sleep(600);

  const snap = () => page.evaluate(() => {
    const w = window.__world, sc = w.game?.scene;
    return { mode: w.mode, cityState: w.city?.state, cityActive: sc?.isActive('City'), zone: sc?.isActive('Zone'), zoneId: w.zone?.zoneId || null,
      inZone: document.body.classList.contains('in-zone'), sheet: document.querySelector('#round .rd-sheet .top b')?.textContent || null,
      iris: !!w.hud?.irisClosed, px: w.city?.player?.x, py: w.city?.player?.y };
  });
  const waitFor = async (pred, ms = 7000) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms * 5) { s = await snap(); if (pred(s)) return s; await sleep(100); } return s; };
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
  await page.waitForFunction(() => window.__world.zone?.room === 'inside' && !window.__world.hud?.irisClosed, { timeout: 25000 * 5, polling: 100 }).catch(() => {});
  check(await page.evaluate(() => window.__world.zone?.room === 'inside'), 'the door takes you inside (tests/world/rooms.mjs walks the room)');
  await page.evaluate(() => { const z = window.__world.zone, sp = z.L.spots(z).find(x => x.kind === 'door'); z.player.body.reset(sp.door.x, sp.door.y + 12); });
  await sleep(250);
  await page.evaluate(() => window.__bus.emit('hud:interact', {}));
  await page.waitForFunction(() => window.__world.zone && !window.__world.zone.room && !window.__world.zone.leaving && !window.__world.hud?.irisClosed, { timeout: 25000 * 5, polling: 100 }).catch(() => {});
  await sleep(300);
  check(await page.evaluate(() => !window.__world.zone.room && window.__world.zone.active?.kind === 'house'), 'out again, at the door');
  await page.evaluate(() => { const z = window.__world.zone; z.player.body.reset(3 * 16, 14 * 16 + 10); }); // off the door, so a key in the games can't walk you back in
  await page.evaluate(() => window.__bus.emit('hud:yard', {}));
  s = await waitFor(x => x.sheet === 'Integration Yard', 2000);
  check(s.sheet === 'Integration Yard', 'the Integration Yard sheet opens');
  check(await page.evaluate(() => document.querySelectorAll('#round [data-game]').length === 2), 'two games to pick from');
  const rank0 = await page.evaluate(() => { const r = document.querySelector('#round .yd-rank'); return { t: r?.textContent || '', bar: !!r?.querySelector('[role="progressbar"]'), steps: r?.querySelectorAll('.yd-rks span').length || 0 }; });
  check(/Yard rank/.test(rank0.t) && /of 36 points/.test(rank0.t) && rank0.bar && rank0.steps === 5, `the Yard shows your rank with a bar to the next one (${rank0.t.replace(/\s+/g, " ").trim().slice(0, 40)})`);
  const pts0 = +(/(\d+) of 36 points/.exec(rank0.t) || [])[1];

  // 5. Wire It Up: pick a plan for each socket, run it, get a result
  await click('#round [data-game="wire"]'); await sleep(200);
  check(await page.evaluate(() => document.querySelectorAll('#round .yd-step').length === 4 && document.querySelectorAll('#round [data-p]').length === 3 && document.querySelector('#round #ydRun')?.disabled), 'four systems shown one at a time, and Run waits for every pick');
  // two questions to the customer per board: each shows that system's answer; the third is not available
  for (let i = 0; i < 3; i++) {
    const before = await page.evaluate(() => window.__round.yard.asked.length);
    const btn = await page.evaluate(() => { const b = document.querySelector('#round [data-ask]'); return b ? !b.disabled : null; });
    if (i < 2) {
      await click('#round [data-ask]'); await sleep(120);
      const q = await page.evaluate(() => { const st = window.__round.yard, b = window.__yard.wireBoard(st.seed)[st.i]; return { shown: document.querySelector('#round .yd-quote')?.textContent || '', says: b.ask.says, asked: st.asked.length }; });
      check(btn === true && q.shown.includes(q.says) && q.asked === before + 1, `asking the customer shows their answer (question ${i + 1} of 2)`);
    } else check(btn === false, 'a third question is not available on the same board');
    await click('#round [data-next]'); await sleep(120);
  }
  // picking a plan moves on to the next system; the steps above jump back
  // The window updates in place: the same pane stays up (no vanish and re-open) and keeps its place in the list.
  await page.evaluate(() => { window.__ydPane = document.querySelector('#round .rd-sheet .pane'); });
  await click('#round [data-go="0"]'); await sleep(120);
  const inPlace = await page.evaluate(() => { const p = document.querySelector('#round .rd-sheet .pane'); return { same: !!p && p === window.__ydPane, anims: p ? p.getAnimations().filter(a => a.playState === 'running').map(a => a.animationName || 'x') : [] }; });
  check(inPlace.same && !inPlace.anims.length, 'clicking in the window updates it in place, with no flicker ' + JSON.stringify(inPlace));
  for (let i = 0; i < 4; i++) { const at = await page.evaluate(() => window.__round.yard.i); check(at === i, `after a pick you are on system ${i + 1} (${at + 1})`); await click(`#round [data-p="0"]`); await sleep(120); }
  check(await page.evaluate(() => window.__round.yard.picks.every(p => p === 0) && !document.querySelector('#round #ydRun')?.disabled), 'Run is ready once each system has a plan');
  await click('#round #ydRun'); await sleep(300);
  const wire = await page.evaluate(() => ({ title: document.querySelector('#round .yd-res .cr-title')?.textContent || '', rows: document.querySelectorAll('#round .yd-run').length, open: document.querySelectorAll('#round .yd-run.no details[open]').length, no: document.querySelectorAll('#round .yd-run.no').length }));
  check(/lines hold/.test(wire.title) && wire.rows === 4 && wire.open === wire.no, `Run it shows each line, with what bit you open on each broken one (${wire.title})`);
  const wst = await page.evaluate(() => ({ on: document.querySelectorAll('#round .yd-res .yd-stars i.on').length, all: document.querySelectorAll('#round .yd-res .yd-stars i').length, held: document.querySelectorAll('#round .yd-run.ok').length, rank: !!document.querySelector('#round .yd-res .yd-gain, #round .yd-res .yd-promo') }));
  check(wst.all === 4 && wst.on === wst.held && wst.rank, `the board earns a star per line that holds (${wst.on} of ${wst.all}) and says where your rank stands`);
  if (SHOTS) await page.screenshot({ path: `/tmp/yard-${vp.name}-wire.png` });
  await sleep(200);
  const lit = await page.evaluate(() => window.__world.zone.wagons.filter(w => w.lit).length);
  check(lit === 4, `the four systems you met light their wagons (${lit})`);
  await click('#round [data-back]'); await sleep(150);

  // 6. Log Detective, with real mouse clicks or taps (not el.click()), and with Dex's speech bubble up over the sheet
  await page.evaluate(() => { const z = window.__world.zone; z.player.body.reset(z.dex.stand.x, z.dex.stand.y); });
  await sleep(250);
  await page.evaluate(() => { const z = window.__world.zone; z.L.interact(z, z.L.spots(z).find(x => x.kind === 'dex')); }); await sleep(250); // Dex starts talking (he stands near the Switch House door)
  await page.evaluate(() => window.__bus.emit('hud:yard', {}));                        // the Yard's sheet, over his bubble
  await waitFor(x => x.sheet === 'Integration Yard', 2000);
  const press = async (sel) => { const el = await page.$(sel); if (!el) return false; if (vp.hasTouch) await el.tap(); else await el.click(); await sleep(120); return true; };
  await press('#round [data-game="logs"]'); await sleep(150);
  check(await page.evaluate(() => document.querySelectorAll('#round .yd-line').length >= 5 && !document.querySelector('#round [data-fix]')), 'a log shows its lines, and the fixes wait for a line');
  const reach = await page.evaluate(() => [...document.querySelectorAll('#round .yd-line')].map((b, k) => { const r = b.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return b.contains(e) ? null : `line ${k + 1} under ${e?.className || e?.tagName}`; }).filter(Boolean));
  check(reach.length === 0, `every log line can be clicked, even with Dex talking${reach.length ? ': ' + reach.join(', ') : ''}`);
  const cur = () => page.evaluate(() => { const C = window.__round, st = C.yard, it = window.__yard.logCase(st.seed)[st.i]; return { culprit: it.culprit, fix: it.fix, n: it.lines.length, sel: [...document.querySelectorAll('#round .yd-line.sel')].map(b => +b.dataset.line) }; });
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
  const L3 = await page.evaluate(() => { const st = window.__round.yard, it = window.__yard.logCase(st.seed)[st.i]; return { trap: it.trap, shortlist: it.shortlist }; });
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
  check(await page.evaluate(() => document.querySelectorAll('#round .cr-rev .yd-stars i.on').length) === 1, 'right fix on the wrong line with a hint earns one star');
  await press('#round #ydNext');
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
  check(svc.n === 9 && svc.met >= 4, `Career > Systems lists nine systems, ${svc.met} met`);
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
  check(await page.evaluate(() => window.__world.zone.wagons.filter(w => w.lit).length >= 4), 'lit wagons stay lit on the next visit');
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
