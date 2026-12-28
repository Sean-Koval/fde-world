// Blueprint Works: walking off a west road end takes you in; props never overlap; Wren, the blueprint tables, the
// Drafting Hall and the Test Rig respond; Draft and Test plays a brief to a result with taps, drags and keys; a weak
// design is named and fixed; the next level opens; a curveball lands mid-design; Find the Break plays to a result; the
// World Map shows the zone; walking off the right edge brings you back to the same west road. Desktop and phone.
//   node tests/world/works.mjs [--no-build] [--shots]
import puppeteer from 'puppeteer';
import { sizes } from '../sizes.mjs';
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = path.join(ROOT, 'game/dist/index.html');
if (!process.argv.includes('--no-build')) execSync('npx vite build game', { cwd: ROOT, stdio: 'inherit' });
if (!existsSync(DIST)) { console.error('no build at', DIST); process.exit(1); }
const ANSWERS = JSON.parse(readFileSync(path.join(ROOT, 'tests/round/worksreview.answers.json'), 'utf8'));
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
  await page.waitForFunction(() => window.__round && window.__world?.city?.player && window.__world.mode === 'city', { timeout: 30000 });
  await sleep(600);

  const snap = () => page.evaluate(() => {
    const w = window.__world, sc = w.game?.scene;
    return { mode: w.mode, cityState: w.city?.state, cityActive: sc?.isActive('City'), zone: sc?.isActive('Zone'), zoneId: w.zone?.zoneId || null,
      inZone: document.body.classList.contains('in-zone'), sheet: document.querySelector('#round .rd-sheet .top b')?.textContent || null,
      iris: !!w.hud?.irisClosed, px: w.city?.player?.x, py: w.city?.player?.y };
  });
  const waitFor = async (pred, ms = 8000) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await snap(); if (pred(s)) return s; await sleep(100); } return s; };
  const waitPage = async (fn, ms = 12000, arg) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await page.evaluate(fn, arg)) return true; await sleep(120); } return false; };
  const closeSheet = () => page.evaluate(() => document.querySelector('#round #shX')?.click());
  const press = async (sel) => { const el = await page.$(sel); if (!el) return false; try { if (vp.hasTouch) await el.tap(); else await el.click(); } catch (e) { if (/detached/.test(String(e))) return false; throw e; } await sleep(110); return true; }; // the panel may redraw under the press
  const design = () => page.evaluate(() => window.__round.works?.design);
  const standAt = (expr) => page.evaluate((e) => { const z = window.__world.zone; const p = (new Function('z', `return ${e}`))(z); z.player.body.reset(p.x, p.y); }, expr);
  const interact = () => page.evaluate(() => window.__bus.emit('hud:interact', {}));

  // 1. the west road takes you into Blueprint Works
  const exit = await page.evaluate(() => { const c = window.__world.city; const e = c.edgeEnds.find(e => e.dir === 'west'); c.player.body.reset(e.x * 16 + 40, e.y * 16 + 6); return { x: e.x * 16, y: e.y * 16 + 6 }; });
  await page.keyboard.down('ArrowLeft');
  let s = await waitFor(x => x.mode === 'zone' && x.zone && !x.iris, 45000); // a slow machine walks slowly
  await page.keyboard.up('ArrowLeft');
  check(s.mode === 'zone' && s.zoneId === 'works', 'walking off the west road enters Blueprint Works');
  check(s.inZone, 'body marked in-zone (minimap hidden)');
  await sleep(500);
  if (SHOTS) await page.screenshot({ path: `/tmp/works-${vp.name}-arrive.png` });

  // 2. layout: props never touch; nothing on the path; nothing inside the hall, the rig, a table or Wren
  const lay = await page.evaluate(() => {
    const z = window.__world.zone, ps = z.props, bad = [];
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) if (Math.abs(ps[i].tx - ps[j].tx) <= 1 && Math.abs(ps[i].ty - ps[j].ty) <= 1) bad.push(`${ps[i].name}@${ps[i].tx},${ps[i].ty} ${ps[j].name}@${ps[j].tx},${ps[j].ty}`);
    const onPath = ps.filter(p => z.ground?.[p.ty]?.[p.tx] === 'path' || (p.ty >= 13 && p.ty <= 15 && p.tx >= 29)).map(p => `${p.name}@${p.tx},${p.ty}`);
    const inBox = (p, b, pad = 8) => p.x > b.left - pad && p.x < b.left + b.w + pad && p.y > b.top + 20 && p.y < b.top + b.h + 12;
    const inside = ps.filter(p => inBox(p, z.hall) || inBox(p, z.rig)).map(p => `${p.name}@${p.tx},${p.ty}`);
    const nearTable = ps.filter(p => z.tables.some(t => Math.abs(p.x - t.door.x) < 30 && p.y > t.door.y - 30 && p.y < t.door.y + 18)).map(p => `${p.name}@${p.tx},${p.ty}`);
    const nearWren = ps.filter(p => Math.abs(p.x - z.wren.s.x) < 20 && Math.abs(p.y - z.wren.s.y) < 16).map(p => p.name);
    return { n: ps.length, bad, onPath, inside, nearTable, nearWren, tables: z.tables.length, open: z.tables.filter(t => t.open).length, colliders: z.colliders.length };
  });
  const firstColliders = lay.colliders;
  check(lay.n > 20 && lay.bad.length === 0, `Works props never touch (${lay.n} props)${lay.bad.length ? ': ' + lay.bad.slice(0, 3).join('; ') : ''}`);
  check(lay.onPath.length === 0, `no prop on the path in${lay.onPath.length ? ': ' + lay.onPath.join(', ') : ''}`);
  check(lay.inside.length === 0 && lay.nearTable.length === 0 && lay.nearWren.length === 0, `nothing overlaps the hall, the rig, a table or Wren ${[...lay.inside, ...lay.nearTable, ...lay.nearWren].join(', ')}`);
  check(lay.tables === 4 && lay.open === 1, `four blueprint tables, one per level, only level 1 open (${lay.open})`);

  // 3. you can walk in from the path
  const x0 = await page.evaluate(() => window.__world.zone.player.x);
  await page.keyboard.down('ArrowLeft');
  for (let t = 0; t < 20000; t += 250) { await sleep(250); if (await page.evaluate(x => x - window.__world.zone.player.x, x0) > 70) break; }
  await page.keyboard.up('ArrowLeft'); await sleep(150);
  const x1 = await page.evaluate(() => window.__world.zone.player.x);
  check(x0 - x1 > 60, `walking left from the path moves you into the works (${Math.round(x0 - x1)} px)`);

  // 4. Wren, a table, the rig and the hall door respond
  await standAt('z.wren.stand'); await sleep(300);
  check(await page.evaluate(() => window.__world.zone.active?.kind === 'wren'), 'Wren can be talked to');
  await interact(); await sleep(250);
  const says = await page.evaluate(() => document.querySelector('#speech .sp-bubble')?.textContent || '');
  check(/Wren/.test(says) && says.length > 40, `Wren answers in a speech bubble (${says.slice(0, 50)})`);
  await standAt('({ x: z.tables[1].door.x, y: z.tables[1].door.y + 12 })'); await sleep(300);
  check(await page.evaluate(() => window.__world.zone.active?.kind === 'table' && window.__world.zone.active.n === 2), 'standing at a blueprint table selects its level');
  await standAt('({ x: z.rig.door.x, y: z.rig.door.y + 12 })'); await sleep(300);
  check(await page.evaluate(() => window.__world.zone.active?.kind === 'rig'), 'standing at the Test Rig console selects it');
  await standAt('({ x: z.hall.door.x, y: z.hall.door.y + 12 })'); await sleep(300);
  check(await page.evaluate(() => window.__world.zone.active?.kind === 'hall'), 'standing at the Drafting Hall door selects it');
  if (SHOTS) { await sleep(500); await page.screenshot({ path: `/tmp/works-${vp.name}-door.png` }); }
  await page.evaluate(() => window.__bus.emit('hud:interact', {}));
  s = await waitFor(x => x.zoneId === 'works' && !x.iris, 300);
  await page.waitForFunction(() => window.__world.zone?.room === 'inside' && !window.__world.hud?.irisClosed, { timeout: 8000, polling: 100 }).catch(() => {});
  check(await page.evaluate(() => window.__world.zone?.room === 'inside'), 'the door takes you inside (tests/world/rooms.mjs walks the room)');
  await page.evaluate(() => { const z = window.__world.zone, sp = z.L.spots(z).find(x => x.kind === 'door'); z.player.body.reset(sp.door.x, sp.door.y + 12); });
  await sleep(250);
  await page.evaluate(() => window.__bus.emit('hud:interact', {}));
  await page.waitForFunction(() => window.__world.zone && !window.__world.zone.room && !window.__world.zone.leaving && !window.__world.hud?.irisClosed, { timeout: 8000, polling: 100 }).catch(() => {});
  await sleep(300);
  check(await page.evaluate(() => !window.__world.zone.room && window.__world.zone.active?.kind === 'hall'), 'out again, at the door');
  await page.evaluate(() => window.__bus.emit('hud:works', {}));
  s = await waitFor(x => x.sheet === 'Blueprint Works', 3000);
  check(s.sheet === 'Blueprint Works', 'the Blueprint Works sheet opens');
  const menu = await page.evaluate(() => ({ n: document.querySelectorAll('#round [data-brief]').length, open: document.querySelectorAll('#round [data-brief]:not(:disabled)').length }));
  check(menu.n >= 10 && menu.open === 3, `the menu lists every brief, with level 1 open (${menu.open} of ${menu.n})`);
  if (SHOTS) await page.screenshot({ path: `/tmp/works-${vp.name}-menu.png` });

  // At the table: answer with words written for each question, add a line if they push, then tap the version they meant.
  const type = (t) => page.evaluate((t) => { const a = document.querySelector('#round #rvA'); a.value = t; a.dispatchEvent(new Event('input', { bubbles: true })); }, t);
  const strong = id => q => (ANSWERS.find(a => a[0] === id && a[1] === q && a[2] === 'strong') || [])[3] || '';
  const review = async (say) => {
    const seen = { turns: 0, back: 0 };
    for (let k = 0; k < 3; k++) {
      const q = await page.evaluate(() => window.__round.works.rv?.cur?.id); if (!q) break;
      await type(say(q)); await press('#round #rvGo');
      if (await page.$('#round #rvA')) { await type('It costs a little time and money, and I would drop it if things got quieter.'); await press('#round #rvGo'); }
      const right = await page.evaluate(() => (document.querySelectorAll('#round [data-say]').length === 4 ? window.__round.works.rvw.back.right : -1));
      if (right >= 0) { seen.back++; if (SHOTS && seen.back === 1) await page.screenshot({ path: `/tmp/works-${vp.name}-back.png` }); await press(`#round [data-say="${right}"]`); }
      if (!await page.$('#round .wk-verdict')) return null;
      seen.turns++; await press('#round [data-go="keep"]');
    }
    return await page.evaluate(() => !!window.__round.works.out?.review) ? seen : null;
  };

  // 5. Draft and Test: lay out a design with taps, a drag and keys, run traffic, three stars
  await press('#round [data-brief="pinecrest"]'); await sleep(150);
  check(await page.evaluate(() => document.querySelectorAll('#round [data-slot^="p"]').length === 8 && document.querySelectorAll('#round [data-slot^="s"]').length === 4 && document.querySelector('#round #wkRun')?.disabled), 'the board has eight path slots and four rail slots; Run waits for a part');
  const note = await page.evaluate(() => document.querySelector('#round .wk-wren')?.textContent || '');
  check(/promises/.test(note) && !/retriev|evals|model/i.test(note), 'the very first brief opens with a word from Wren, and no answer in it');
  if (!vp.hasTouch) {
    const said = () => page.evaluate(() => document.querySelector('#round #wkDoes')?.textContent || '');
    await page.hover('#round [data-part="audit"]'); await sleep(80); const on = await said();
    await page.hover('#round .wk-btitle'); await sleep(80); const off = await said();
    check(/Audit log:/.test(on) && !/Audit log/.test(off), 'resting the mouse on a part says what it does');
  }
  await press('#round [data-part="retriever"]');
  check(await page.evaluate(() => /Retriever/.test(document.querySelector('#round .wk-does')?.textContent || '')), 'picking a part says what it does');
  await press('#round [data-slot="p0"]');
  await press('#round [data-part="llm"]'); await press('#round [data-slot="p1"]');
  let d = await design();
  check(d.path[0] === 'retriever' && d.path[1] === 'llm', `tap a part, tap a slot: placed in order (${d.path.slice(0, 2)})`);
  // a rail part does not go on the path
  await press('#round [data-part="evals"]'); await press('#round [data-slot="p2"]');
  d = await design();
  check(!d.path.includes('evals') && /watch rail/.test(await page.evaluate(() => document.querySelector('#round .wk-does')?.textContent || '')), 'a rail part tapped onto the path stays off it, with a note');
  if (!vp.hasTouch) {
    // drag it onto the rail with the mouse
    const a = await (await page.$('#round [data-part="evals"]')).boundingBox(), b = await (await page.$('#round [data-slot="s0"]')).boundingBox();
    await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2); await page.mouse.down();
    for (let k = 1; k <= 8; k++) { await page.mouse.move(a.x + (b.x - a.x) * k / 8 + 10, a.y + (b.y - a.y) * k / 8 + 10); await sleep(20); }
    await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2); await page.mouse.up(); await sleep(200);
    d = await design();
    check(d.side[0] === 'evals', `dragging a part onto a rail slot places it (${d.side})`);
    // keyboard: Delete takes a placed part off, Enter on a part and a slot puts it back
    await page.focus('#round [data-slot="s0"]'); await page.keyboard.press('Delete'); await sleep(150);
    check(!(await design()).side.includes('evals'), 'Delete on a placed part sends it back');
    await page.focus('#round [data-part="evals"]'); await page.keyboard.press('Enter'); await sleep(120);
    await page.focus('#round [data-slot="s1"]'); await page.keyboard.press('Enter'); await sleep(150);
    check((await design()).side[1] === 'evals', 'Enter on a part, then on a slot, places it');
  } else {
    await press('#round [data-slot="s1"]');
    check((await design()).side[1] === 'evals', 'a rail part taps onto the rail');
  }
  // tap a placed part to pick it up, tap a slot to put it down
  await press('#round [data-slot="p1"]');
  check(!(await design()).path.includes('llm') && await page.evaluate(() => window.__round.works.sel === 'llm'), 'tapping a placed part picks it up');
  await press('#round [data-slot="p1"]');
  check((await design()).path[1] === 'llm', 'and tapping a slot puts it down again');
  check(await page.evaluate(() => document.querySelectorAll('#round .wk-meter').length === 1 && !document.querySelector('#round .wk-meter.over')), 'the latency meter shows the design inside its target');
  if (SHOTS) await page.screenshot({ path: `/tmp/works-${vp.name}-draft.png` });
  await press('#round #wkRun');
  const t1 = await review(strong('pinecrest'));
  check(t1 && t1.turns === 3 && t1.back >= 2, `every brief goes to the table: three answers, and they say the good ones back (${t1?.back})`);
  const ran = await waitPage(() => !!document.querySelector('#round .wk-sum'), 20000);
  const r1 = await page.evaluate(() => ({ title: document.querySelector('#round .wk-sum .cr-title')?.textContent || '', stars: window.__round.works.out?.stars, evs: document.querySelectorAll('#round .wk-ev.on').length, all: document.querySelectorAll('#round .wk-ev').length }));
  check(ran && r1.stars === 3 && /Defended/.test(r1.title) && r1.evs === r1.all && r1.all >= 2, `running traffic steps through every event to three stars (${r1.title})`);
  if (SHOTS) await page.screenshot({ path: `/tmp/works-${vp.name}-result.png` });

  // 6. a weak design is named, then fixed
  await press('#round [data-next="brightkettle"]'); await sleep(150);
  for (const [part, slot] of [['retriever', 'p0'], ['llm', 'p1'], ['evals', 's0']]) { await press(`#round [data-part="${part}"]`); await press(`#round [data-slot="${slot}"]`); }
  // The dial turns the rush up, and with no queue the board drops people as you watch.
  check(await page.evaluate(() => !!document.querySelector('#round #wkMult') && !!document.querySelector('#round .wk-traffic')), 'live traffic runs on the board, with a dial');
  await page.evaluate(() => { const r = document.querySelector('#round #wkMult'); r.value = r.max; r.dispatchEvent(new Event('input', { bubbles: true })); });
  check(await waitPage(() => /dropped at the model/.test(document.querySelector('#round #wkRead')?.textContent || ''), 30000), 'with no queue, the rush drops requests at the model');
  if (SHOTS) await page.screenshot({ path: `/tmp/works-${vp.name}-rush.png` });
  // The table: three questions, answered with answers written for them (tests/round/worksreview.answers.json).
  await press('#round #wkRun');
  const rv = await page.evaluate(() => ({ q: document.querySelector('#round #rvQ')?.textContent || '', pin: !!document.querySelector('#round .wk-pin'), part: !!window.__round.works.rv?.cur?.part, off: document.querySelector('#round #rvGo')?.disabled, nums: document.querySelectorAll('#round [data-num]').length }));
  check(rv.q.length > 10 && rv.pin === rv.part && rv.off && rv.nums === 4, `the drawing goes to review first: someone asks, a pin shows the part they mean (${rv.q})`);
  await press('#round [data-num]');
  check(await page.evaluate(() => document.querySelector('#round #rvA').value.length > 5 && !document.querySelector('#round #rvGo').disabled), 'tapping one of their numbers puts it in the answer');
  await page.focus('#round #rvA'); await page.keyboard.type(' my map');
  check(await page.evaluate(() => /my map$/.test(document.querySelector('#round #rvA')?.value || '') && window.__round.works.rv), 'typing stays in the answer: M does not open the map');
  if (SHOTS) await page.screenshot({ path: `/tmp/works-${vp.name}-ask.png` });
  check((await review(strong('brightkettle')))?.turns === 3, 'three answers, three verdicts, then traffic runs');
  if (await page.$('#round [data-skip]')) { await sleep(1700); await press('#round [data-skip]'); }
  await waitPage(() => !!document.querySelector('#round .wk-sum'), 20000);
  const r2 = await page.evaluate(() => ({ stars: window.__round.works.out?.stars, text: document.querySelector('#round .wk-sum')?.textContent || '', no: document.querySelectorAll('#round .wk-ev.no').length }));
  check(r2.stars === 0 && /Dropped at the spike/.test(r2.text) && /queue/i.test(r2.text) && r2.no === 1, `no queue: no stars, and the spike names the missing queue (${r2.stars})`);
  const why = await page.evaluate(() => { const el = document.querySelector('#round .wk-ev.no'), st = getComputedStyle(el.querySelector('.wk-stamp')); return {
    marks: [...document.querySelectorAll('#round .wk-runwrap .wk-bads i')].map(x => x.textContent).join(), n: el.querySelector('.wk-evn').textContent, on: document.querySelector('#round .wk-runwrap .wk-bad')?.dataset.partId,
    trace: [...el.querySelectorAll('.wk-mini')].map(x => x.textContent + (x.classList.contains('stop') ? '!' : '')).join('>'), first: document.querySelector('#round .wk-first b')?.textContent || '', stamp: st.opacity === '1' && el.querySelector('.wk-stamp').textContent }; });
  check(why.marks === why.n && why.on === 'llm' && why.trace === 'USERS>SEARCH>MODEL!', `the drawing marks the part that gave way, and the event shows how far requests got (${why.trace}, mark ${why.marks})`);
  check(why.stamp === 'Breaks' && /Dropped at the spike/.test(why.first), 'the stamp shows, and it says what to fix first');
  const spend = await page.evaluate(() => [...document.querySelectorAll('#round .wk-spend')].map(x => x.textContent).join(' | '));
  check(/Where the time goes.*LLM call.*Where the money goes.*LLM call.*a month/s.test(spend), `under the drawing: where the time and the money go (${spend.slice(0, 80)})`);
  await press('#round [data-replay]'); await sleep(450);
  check(await page.evaluate(() => !!document.querySelector('#round .wk-runwrap .hit')), 'a break can be watched again');
  await press('#round [data-edit]');
  check(await page.evaluate(() => /Dropped at the spike/.test(document.querySelector('#round .wk-last')?.textContent || '')), 'back at the board, it still says what the last run broke on');
  await press('#round [data-part="queue"]'); await press('#round [data-slot="p0"]');
  d = await design();
  check(d.path.slice(0, 3).join() === 'queue,retriever,llm', `a part dropped on a full slot slides the rest along (${d.path.slice(0, 3)})`);
  await press('#round #wkRun');
  const back2 = await page.evaluate(() => ({ kept: window.__round.works.rv?.kept, note: document.querySelector('#round .wk-note')?.textContent || '' }));
  check(back2.kept === 2 && /still stand/.test(back2.note), `a second go keeps the answers they accepted and asks one more (${back2.kept})`);
  await review(strong('brightkettle')); await sleep(300); await press('#round [data-skip]');
  await waitPage(() => !!document.querySelector('#round .wk-sum'), 20000);
  const r3 = await page.evaluate(() => ({ stars: window.__round.works.out?.stars, named: [...document.querySelectorAll('#round .wk-star.on b')].map(x => x.textContent).join(), turns: document.querySelectorAll('#round .wk-turn').length }));
  check(r3.stars === 3 && r3.named === 'Holds,Lean,Defended' && r3.turns === 3, `with a queue it holds, nothing is spare and it was defended: three stars (${r3.named})`);
  if (SHOTS) await page.screenshot({ path: `/tmp/works-${vp.name}-defended.png` });
  const lit = await page.evaluate(() => window.__world.zone.tables.filter(t => t.open).length);
  check(lit === 2, `two briefs with two stars or more open level 2, and its table uncovers (${lit})`);

  // The drawing outlives the sheet and the page: it can be put back on an empty board.
  await press('#round [data-back]'); await press('#round .wk-level [data-brief="brightkettle"]');
  const empty = await design(); await press('#round [data-putback]');
  check(!empty.path.some(Boolean) && (await design()).path.slice(0, 3).join() === 'queue,retriever,llm' && !await page.$('#round [data-putback]'), 'the last drawing for a customer can be put back on the board');

  // 7. a curveball lands mid-design (levels 1 to 3 cleared from a save)
  await page.evaluate(() => { const b = {}; ['pinecrest', 'brightkettle', 'northgate', 'fernhill', 'larkspur', 'tidewater', 'cobalt', 'marrow', 'saltmarsh'].forEach(id => { b[id] = { stars: 3, tries: 1 }; }); localStorage.setItem('fdeg2.works', JSON.stringify({ briefs: b })); window.__round.works = null; });
  await closeSheet(); await sleep(150);
  await page.evaluate(() => window.__bus.emit('hud:works', {}));
  await waitFor(x => x.sheet === 'Blueprint Works', 3000);
  check(await page.evaluate(() => !document.querySelector('#round [data-brief="juniper"]')?.disabled), 'with levels 1 to 3 done, level 4 is open');
  await press('#round [data-brief="juniper"]');
  check(await page.evaluate(() => document.querySelector('#round .rd-sheet .pane').scrollTop === 0), 'a brief picked far down the menu opens at its top');
  for (const [part, slot] of [['queue', 'p0'], ['pii', 'p1']]) { await press(`#round [data-part="${part}"]`); await press(`#round [data-slot="${slot}"]`); }
  check(await page.evaluate(() => !document.querySelector('#round .wk-curve') && !window.__round.works.curved), 'no curveball yet with two parts down');
  await press('#round [data-part="guard"]'); await press('#round [data-slot="p2"]');
  const cv = await page.evaluate(() => ({ banner: document.querySelector('#round .wk-curve')?.textContent || '', chip: document.querySelector('#round .wk-req.new')?.textContent || '' }));
  check(/Legal/.test(cv.banner) && /EU/.test(cv.chip), `the third part brings the curveball: a new requirement chip (${cv.chip})`);
  if (SHOTS) await page.screenshot({ path: `/tmp/works-${vp.name}-curve.png` });
  await press('#round [data-back]');

  // Today's commission: a drawing that breaks, then one that holds with nothing spare. Its stamp shows in the week.
  await waitPage(() => !!document.querySelector('#round [data-today]'), 3000);
  const kept = await page.evaluate(() => localStorage.getItem('fdeg2.works'));
  await press('#round [data-today]');
  check(await page.evaluate(() => document.querySelectorAll('#round .wk-curve').length === 2 && document.querySelectorAll('#round .wk-req.new').length >= 1 && /Run the day/.test(document.querySelector('#round #wkRun')?.textContent || '')), 'today\'s commission shows its two changes and goes straight to a run');
  await press('#round [data-part="audit"]'); await press('#round [data-part="audit"]');
  check((await design()).side[0] === 'audit', 'a second press on a part puts it in the next free slot');
  await press('#round #wkRun'); await press('#round [data-skip]');
  check(await waitPage(() => /No stamp yet/.test(document.querySelector('#round .wk-sum')?.textContent || ''), 9000), 'a drawing that breaks gets no stamp');
  await press('#round [data-edit]');
  await page.evaluate(() => { window.__round.works.design = window.__works.todaysJob().answer; window.__bus.emit('hud:works', {}); }); await sleep(150);
  await press('#round #wkRun'); await press('#round [data-skip]');
  check(await waitPage(() => /Silver stamp/.test(document.querySelector('#round .wk-sum')?.textContent || ''), 9000), 'one that holds with nothing spare on a second run gets silver');
  if (SHOTS) await page.screenshot({ path: `/tmp/works-${vp.name}-today.png` });
  await press('#round [data-back]');
  const after = await page.evaluate(k => ({ day: document.querySelector('#round .wk-day.now')?.className || '', same: JSON.stringify(JSON.parse(localStorage.getItem('fdeg2.works')).briefs) === JSON.stringify(JSON.parse(k).briefs) || JSON.stringify(JSON.parse(localStorage.getItem('fdeg2.works')).briefs) }), kept);
  check(/s2/.test(after.day), `the stamp shows in the week (${after.day})`);
  // The easel by the hall door wears the day's stamp, and opens the day's commission.
  await closeSheet(); await sleep(150);
  await standAt('({ x: z.today.door.x, y: z.today.door.y + 12 })'); await sleep(300);
  check(await page.evaluate(() => { const z = window.__world.zone; return z.active?.kind === 'today' && /^works_today_2_/.test(z.today.img.texture.key); }), 'the easel by the hall door shows the stamp');
  await interact(); await waitFor(x => x.sheet === 'Blueprint Works', 3000);
  check(await page.evaluate(() => window.__round.works?.job?.notes.length === 2 && !!document.querySelector('#round .wk-draft')), 'and opens today\'s commission in one press');
  await press('#round [data-back]');
  // A table outside opens its level's briefs.
  await closeSheet(); await sleep(150);
  await standAt('({ x: z.tables[2].door.x, y: z.tables[2].door.y + 12 })'); await sleep(300); await interact();
  await waitFor(x => x.sheet === 'Blueprint Works', 3000);
  check(await page.evaluate(() => !!document.querySelector('#round [data-level="3"].from') && document.activeElement?.dataset.brief === 'cobalt'), 'an uncovered table opens the briefs of its level');

  // 8. Find the Break from the Test Rig
  await closeSheet(); await sleep(150);
  await standAt('({ x: z.rig.door.x, y: z.rig.door.y + 12 })'); await sleep(300); await interact();
  s = await waitFor(x => x.sheet === 'Blueprint Works', 3000);
  check(await page.evaluate(() => window.__round.works?.game === 'breaks' && !!document.querySelector('#round .wk-incident')), 'the Test Rig opens Find the Break, with an incident report');
  for (let i = 0; i < 4; i++) {
    const c = await page.evaluate(() => { const st = window.__round.works, c = window.__works.breakCase(st.seed)[st.i]; return { answer: c.answer, n: c.design.path.filter(Boolean).length }; });
    const pick = i === 0 ? (c.answer + 1) % c.n : c.answer; // the pool never deals a one-part line, so case 1's pick is always wrong
    check(await page.evaluate(() => document.querySelector('#round #wkCheck')?.disabled === true), `case ${i + 1}: Check waits for a pick`);
    await press(`#round [data-slot="p${pick}"]`); await press('#round #wkCheck');
    const rev = await page.evaluate(() => document.querySelector('#round .cr-rev')?.textContent || '');
    check(i === 0 ? /Not that one/.test(rev) : /Found it/.test(rev), `case ${i + 1}: the reveal says whether you found it (${rev.slice(0, 40)})`);
    const fix = await page.evaluate(() => { const st = window.__round.works; return { n: document.querySelectorAll('#round [data-fix]').length, right: window.__works.breakFixes(window.__works.breakCase(st.seed)[st.i], st.seed + st.i).answer }; });
    if (i === 1 && SHOTS) await page.screenshot({ path: `/tmp/works-${vp.name}-fix.png` });
    await press(`#round [data-fix="${fix.right}"]`);
    const day = await page.evaluate(() => ({ text: document.querySelector('#round .wk-demo')?.textContent || '', no: document.querySelectorAll('#round .wk-demos .no').length, why: /Principle/.test(document.querySelector('#round .cr-rev')?.textContent || '') }));
    check(fix.n === 3 && /Fixed/.test(day.text) && !day.no && day.why, `case ${i + 1}: three fixes, and the right one makes the whole day hold`);
    if (i === 0 && SHOTS) await page.screenshot({ path: `/tmp/works-${vp.name}-break.png` });
    await press('#round #wkNext');
  }
  const fb = await page.evaluate(() => document.querySelector('#round .yd-res .cr-title')?.textContent || '');
  check(/3 of 4 found and fixed/.test(fb), `four cases end in a result (${fb})`);
  await closeSheet(); await sleep(200);

  // 9. M opens the World Map with Works marked
  await page.keyboard.press('m'); await sleep(300);
  check(await page.evaluate(() => (() => { const i = document.querySelector('#round .wm-info'); return !!i && i.dataset.region === 'works' && /Blueprint Works/.test(i.textContent) && /You are here/.test(i.textContent) && !!document.querySelector('#round .wm-region.here[data-region="works"]'); })()), 'M in the works opens the World Map, marked "You are here"');
  await closeSheet(); await sleep(200);

  // 10. walk off the right edge: back on the same west road
  await page.evaluate(() => { const z = window.__world.zone; z.player.body.reset(z.W * 16 - 30, 14 * 16 + 10); });
  await page.keyboard.down('ArrowRight');
  s = await waitFor(x => x.mode === 'city' && x.cityActive && !x.zone && !x.iris, 9000);
  await page.keyboard.up('ArrowRight');
  check(s.mode === 'city' && s.cityActive && !s.zone && !s.inZone, 'walking off the right edge returns to the city');
  check(s.px < 90 && Math.abs(s.py - exit.y) < 40, `you come back on the west road you left by (${Math.round(s.px)}, ${Math.round(s.py)})`);
  await sleep(1400);
  s = await snap();
  check(s.mode === 'city' && !s.zone, 'arriving does not bounce you straight back out');

  // 11. a second visit builds the same works (one scene serves every zone)
  const before = lay.n;
  await page.evaluate(() => { const c = window.__world.city; const e = c.edgeEnds.find(e => e.dir === 'west'); c.player.body.reset(e.x * 16 + 30, e.y * 16 + 6); });
  await page.keyboard.down('ArrowLeft');
  s = await waitFor(x => x.mode === 'zone' && x.zone && !x.iris, 9000);
  await page.keyboard.up('ArrowLeft');
  const again = await page.evaluate(() => { const z = window.__world.zone; return { id: z.zoneId, props: z.props.length, tables: z.tables.length, open: z.tables.filter(t => t.open).length, glow: !!(z.winGlow && z.winGlow.scene), colliders: z.colliders.length }; });
  check(again.id === 'works' && again.props === before && again.tables === 4 && again.open === 4 && again.glow, `a second visit rebuilds the works, with every table now open (${again.open})`);
  check(again.colliders === firstColliders, `and the same solid parts (${again.colliders} of ${firstColliders})`);

  check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  await page.close();
}
await browser.close();
console.log(fails ? `\n${fails} failure(s)` : '\nall works checks passed');
process.exit(fails ? 1 : 0);
