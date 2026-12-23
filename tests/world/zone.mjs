// Side zones: the map sign by HQ opens the World Map, walking off the north road takes you to The Spire,
// the tower door leads inside (floor masters, residents and notes, barred stairs, the lift and stars, the front door), walking off the Spire's bottom edge brings you back to the same road,
// closed edges push you back with a note, and Back to HQ always gets you out. Desktop and phone.
//   node tests/world/zone.mjs [--no-build]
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
  await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 20000 });
  await sleep(600);

  const snap = () => page.evaluate(() => {
    const w = window.__world, sc = w.game?.scene;
    return { mode: w.mode, cityState: w.city?.state, cityActive: sc?.isActive('City'), citySleeping: sc?.isSleeping('City'),
      zone: sc?.isActive('Zone'), inZone: document.body.classList.contains('in-zone'), sheet: document.querySelector('#round .rd-sheet .top b')?.textContent || null,
      iris: !!w.hud?.irisClosed, px: w.city?.player?.x, py: w.city?.player?.y };
  });
  const waitFor = async (pred, ms = 7000) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await snap(); if (pred(s)) return s; await sleep(100); } return s; };
  const closeSheet = () => page.evaluate(() => document.querySelector('#round #shX')?.click());

  // 1. map sign
  const sign = await page.evaluate(() => {
    const c = window.__world.city, m = c.mapSign; if (!m) return null;
    const near = c.city.props.filter(p => Math.abs(p.x - m.door.x) < 20 && Math.abs(p.y - (m.door.y - 2)) < 16).map(p => p.name);
    c.cancelPath(); c.player.body.reset(m.stand.x, m.stand.y); return { near, x: m.door.x, y: m.door.y };
  });
  check(!!sign, 'map sign stands near HQ');
  check(sign && sign.near.length === 0, `no street prop under the map sign${sign && sign.near.length ? ' (' + sign.near.join(', ') + ')' : ''}`);
  await sleep(300);
  check(await page.evaluate(() => window.__world.city.active?.kind === 'mapsign'), 'standing at the sign selects it');
  await page.evaluate(() => window.__bus.emit('hud:interact', {}));
  let s = await waitFor(x => x.sheet === 'World map', 2000);
  check(s.sheet === 'World map', 'map sign opens the World Map');
  check(await page.evaluate(() => (() => { const i = document.querySelector('#round .wm-info'); return !!i && i.dataset.region === 'city' && /The city/.test(i.textContent) && /You are here/.test(i.textContent) && !!document.querySelector('#round .wm-region.here[data-region="city"]'); })()), 'World Map marks the city as where you are');
  if (SHOTS) await page.screenshot({ path: `/tmp/zone-${vp.name}-worldmap.png` });
  await closeSheet(); await sleep(200);

  // 2. a closed edge pushes you back with a note (the first zone still being built, if any)
  const closed = await page.evaluate(() => { const c = window.__world.city; const z = (window.__zones || []).find(x => !x.open); const dir = z ? z.dir : null; const e = dir && c.edgeEnds.find(e => e.dir === dir); if (!e) return null;
    const off = { north: [6, 24], south: [6, -24], west: [24, 6], east: [-24, 6] }[dir]; c.cancelPath(); c.player.body.reset(e.x * 16 + off[0], e.y * 16 + off[1]); return { dir, x: e.x * 16, y: e.y * 16 }; });
  if (closed) {
    const key = { north: 'ArrowUp', south: 'ArrowDown', west: 'ArrowLeft', east: 'ArrowRight' }[closed.dir];
    await page.keyboard.down(key); await sleep(900); await page.keyboard.up(key); await sleep(200);
    s = await snap();
    check(s.mode === 'city' && s.cityState === 'city' && !s.zone, `${closed.dir} edge (coming soon) keeps you in the city`);
    const inside = { north: s.py >= 22, south: s.py <= 55 * 16 - 4, west: s.px >= 10, east: s.px <= 72 * 16 - 10 }[closed.dir];
    check(inside, `${closed.dir} edge pushes you back onto the road (${Math.round(s.px)}, ${Math.round(s.py)})`);
  } else console.log('skip every zone is open, so there is no closed edge to try');

  // 3. walk off the north road into The Spire
  if (SHOTS) {
    await page.evaluate(() => { const c = window.__world.city, m = c.mapSign; c.player.body.reset(m.stand.x - 30, m.stand.y + 10); });
    await sleep(900); await page.screenshot({ path: `/tmp/zone-${vp.name}-sign.png` });
  }
  const exitX = await page.evaluate(() => { const c = window.__world.city; const e = c.edgeEnds.find(e => e.dir === 'north'); c.player.body.reset(e.x * 16, 70); return e.x * 16; });
  await page.keyboard.down('ArrowUp');
  s = await waitFor(x => x.mode === 'zone' && x.zone && !x.iris, 25000);
  await page.keyboard.up('ArrowUp');
  check(s.mode === 'zone' && s.zone, 'walking off the north road enters The Spire');
  check(s.citySleeping && !s.cityActive, 'the city sleeps while you are in a zone');
  check(s.inZone, 'body marked in-zone (minimap hidden)');
  await sleep(500);
  if (SHOTS) await page.screenshot({ path: `/tmp/zone-${vp.name}-spire.png` });

  // 4. zone props never share or touch a tile, and none sit on water or the path
  const props = await page.evaluate(() => {
    const z = window.__world.zone; const ps = z.props; const bad = [];
    for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) if (Math.abs(ps[i].tx - ps[j].tx) <= 1 && Math.abs(ps[i].ty - ps[j].ty) <= 1) bad.push(`${ps[i].name}@${ps[i].tx},${ps[i].ty} ${ps[j].name}@${ps[j].tx},${ps[j].ty}`);
    const onBad = ps.filter(p => ['water', 'path', 'plaza', 'plaza_trim'].includes(z.ground?.[p.ty]?.[p.tx]) && !p.name.startsWith('bench') && !/^(flower_bed|bin|sp_banner|sp_scope)$/.test(p.name)).map(p => p.name);
    return { n: ps.length, bad, onBad };
  });
  check(props.n > 20 && props.bad.length === 0, `Spire props never touch (${props.n} props)${props.bad.length ? ': ' + props.bad.slice(0, 3).join('; ') : ''}`);
  check(props.onBad.length === 0, `no tree or lamp on the path or in the pool (banners and the telescope stand on paving)${props.onBad.length ? ': ' + props.onBad.join(', ') : ''}`);

  // 5. keeper talks, tower door opens the floor list, a floor plays through to a result
  await page.evaluate(() => { const z = window.__world.zone; z.player.body.reset(z.keeper.stand.x, z.keeper.stand.y); });
  await sleep(300);
  check(await page.evaluate(() => window.__world.zone.active?.kind === 'keeper'), 'the keeper can be talked to');
  await page.evaluate(() => window.__bus.emit('hud:interact', {})); await sleep(450);
  { const kb = await page.evaluate(() => { const b = document.querySelector('#speech .sp-bubble'), t = b && b.querySelector('.sp-text'), r = b && b.getBoundingClientRect(), c = document.querySelector('#game canvas').getBoundingClientRect();
      return b && { text: t.textContent, wraps: t.scrollWidth <= t.clientWidth + 1, inside: r.left >= c.left - 1 && r.right <= c.right + 1 && r.top >= c.top - 1 && r.bottom <= c.bottom + 1, toast: (document.querySelector('#hud .toast.show') || {}).textContent || '' }; });
    check(!!kb && kb.text.length > 10 && kb.wraps && kb.inside && !kb.toast.includes(kb.text), `the keeper speaks in a bubble beside them, wrapped and on screen${kb ? '' : ' (no bubble)'}`); }
  await page.evaluate(() => { const z = window.__world.zone; z.player.body.reset(z.tower.door.x, z.tower.door.y + 12); });
  await sleep(300);
  check(await page.evaluate(() => window.__world.zone.active?.kind === 'tower'), 'standing at the tower door selects it');
  if (SHOTS) { await sleep(700); await page.screenshot({ path: `/tmp/zone-${vp.name}-door.png` }); }
  const zsnap = () => page.evaluate(() => { const z = window.__world.zone; return z ? { floor: z.floor, active: z.active?.kind || null, gate: z.gate ? z.gate.visible : null, px: z.player.x, py: z.player.y, iris: !!window.__world.hud?.irisClosed } : null; });
  const waitZ = async (pred, ms = 7000) => { const t0 = Date.now(); let z; while (Date.now() - t0 < ms) { z = await zsnap(); if (z && pred(z)) return z; await sleep(100); } return z; };
  const standAt = (kind, id) => page.evaluate((k, i) => { const z = window.__world.zone; const sp = z.L.spots(z).find(x => x.kind === k && (!i || x.id === i)); z.player.body.reset(sp.door.x, sp.door.y + 12); return !!sp; }, kind, id || null);
  const bubbles = () => page.evaluate(() => [...document.querySelectorAll('#speech .sp-bubble')].map(b => b.textContent).join(' | '));
  await page.evaluate(() => window.__bus.emit('hud:interact', {}));
  let zs = await waitZ(z => z.floor === 1 && !z.iris);
  check(zs && zs.floor === 1, 'the tower door takes you inside, onto floor 1');
  check(await page.evaluate(() => !document.querySelector('#round .rd-sheet')), 'going in opens no sheet');
  await page.waitForFunction(() => /Marisol/.test(document.querySelector('#speech .sp-bubble')?.textContent || ''), { timeout: 20000 }).catch(() => {});   // the hello comes after a beat of game time, longer on a slow machine
  { const gb = await page.evaluate(() => { const b = document.querySelector('#speech .sp-bubble'); return b ? b.textContent : ''; });
    check(/Marisol/.test(gb), 'the floor master greets you in a bubble'); }
  // furniture never overlaps and stays clear of the lift, stairs, lectern and door
  const roomBad = await page.evaluate(() => {
    const z = window.__world.zone, bad = [], spots = z.L.spots(z);
    const box = (p) => ({ x0: p.x - (p.bw || 28) / 2, x1: p.x + (p.bw || 28) / 2, y0: p.y - (p.bh || 10), y1: p.y });
    z.props.forEach((p, i) => { z.props.slice(i + 1).forEach(q => { const a = box(p), b = box(q); if (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1) bad.push(`${p.name}/${q.name}`); });
      spots.forEach(sp => { if (Math.abs(p.x - sp.door.x) < 8 + (p.bw || 24) / 2 && p.y > sp.door.y - 4 && p.y - (p.bh || 0) < sp.door.y + 24) bad.push(`${p.name} at ${sp.kind}`); }); });
    return bad;
  });
  check(roomBad.length === 0, `floor furniture stays clear${roomBad.length ? ': ' + roomBad.join(', ') : ''}`);
  if (SHOTS) await page.screenshot({ path: `/tmp/zone-${vp.name}-floor1.png` });
  // the stairs are barred until you clear the floor
  check(zs.gate === true, 'the stairs up are barred on a new floor');
  await standAt('up'); await sleep(300);
  await page.evaluate(() => window.__bus.emit('hud:interact', {})); await sleep(500);
  zs = await zsnap();
  check(zs.floor === 1, 'barred stairs keep you on the floor');
  // the floor's resident chats, and a note on the floor can be read and is kept
  await standAt('resident'); await sleep(300);
  check((await zsnap()).active === 'resident', 'standing by the resident selects them');
  await page.evaluate(() => window.__bus.emit('hud:interact', {})); await sleep(400);
  check(/Dot/.test(await bubbles()), 'the resident answers in a bubble');
  await standAt('note', 'a'); await sleep(300);
  check((await zsnap()).active === 'note', 'standing at a note selects it');
  await page.evaluate(() => window.__bus.emit('hud:interact', {})); await sleep(400);
  check(/Visitor log/.test(await bubbles()), 'reading a note shows it in a bubble');
  check(await page.evaluate(() => { const t = JSON.parse(localStorage.getItem('fdeg2.tower') || '{}'); return (t.found?.[1] || []).includes('a') && window.__world.zone.notes.a.found; }), 'the note is kept as found');
  // the floor's own object: a quick sort of four cards
  check(await standAt('piece'), 'floor 1 has its own object');
  await sleep(300);
  check((await zsnap()).active === 'piece', 'standing at the object selects it');
  await page.evaluate(() => window.__bus.emit('hud:interact', {}));
  s = await waitFor(x => x.sheet === 'Request board', 2000);
  check(s.sheet === 'Request board', `the request board opens a sort (${s.sheet})`);
  check(!/Dot|Visitor log/.test(await bubbles()), 'no floor bubble is left over the sort');
  check(await page.evaluate(() => document.querySelectorAll('#round [data-pile]').length === 2 && document.querySelectorAll('#round .cr-prog i').length === 4), 'the sort shows a card, two piles and four steps');
  if (SHOTS) await page.screenshot({ path: `/tmp/zone-${vp.name}-sort.png` });
  for (let k = 0; k < 4; k++) { await page.evaluate(() => document.querySelector('#round [data-pile]')?.click()); await sleep(120); }
  check(await page.evaluate(() => /of 4 in the right pile/.test(document.querySelector('#round .cr-title')?.textContent || '') && document.querySelectorAll('#round .note2').length === 4), 'the sort ends with a score and why for each card');
  check(await page.evaluate(() => JSON.parse(localStorage.getItem('fdeg2.tower') || '{}').sorted?.[1] === true), 'the sort is kept as done');
  if (SHOTS) await page.screenshot({ path: `/tmp/zone-${vp.name}-sorted.png` });
  await page.evaluate(() => document.querySelector('#round #tsBack').click()); await sleep(300);
  check(await page.evaluate(() => !document.querySelector('#round .rd-sheet') && window.__world.zone.piece.glow.alpha > 0.3), 'Back to the floor closes the sort and the object glows');
  // the master runs the floor's challenge
  await standAt('master'); await sleep(300);
  check((await zsnap()).active === 'master', 'standing at the lectern selects the floor master');
  await page.evaluate(() => window.__bus.emit('hud:interact', {}));
  s = await waitFor(x => /^Floor 1/.test(x.sheet || ''), 2000);
  check(/^Floor 1/.test(s.sheet || ''), `the master opens floor 1's challenge (${s.sheet})`);
  check(await page.evaluate(() => /Marisol/.test(document.querySelector('#round .tw-master')?.textContent || '')), 'the challenge shows the master and their line');
  check(await page.evaluate(() => { const t = document.querySelector('#round .tw-notes')?.textContent || ''; return /1 of 2/.test(t) && /Visitor log/.test(t); }), 'the note you found shows next to the questions');
  check(!/Dot|Visitor log/.test(await bubbles()), 'no floor bubble is left over the challenge');
  if (SHOTS) await page.screenshot({ path: `/tmp/zone-${vp.name}-master.png` });
  for (let k = 0; k < 4; k++) {
    const kind = await page.evaluate(() => document.querySelector('#round [data-opt]') ? 'mc' : document.querySelector('#round #crAns') ? 'num' : null);
    if (kind === 'mc') await page.evaluate(() => document.querySelector('#round [data-opt]').click());
    else if (kind === 'num') { await page.evaluate(() => { const i = document.querySelector('#round #crAns'); i.value = '1'; document.querySelector('#round #crCheck').click(); }); }
    await sleep(120);
    const rev = await page.evaluate(() => !!document.querySelector('#round .cr-rev'));
    if (k === 0) {
      check(!!kind && rev, 'a floor question takes an answer and shows the explanation');
      const said = await page.evaluate(() => document.querySelector('#round .tw-say')?.textContent || '');
      check(said.length > 5, 'the master reacts to the answer');
    }
    await page.evaluate(() => document.querySelector('#round #crNext')?.click());
    await sleep(150);
  }
  const res = await page.evaluate(() => document.querySelector('#round .rd-sheet .cr-title')?.textContent || '');
  check(/^Floor 1/.test(res), `floor 1 ends with a result (${res})`);
  check(await page.evaluate(() => !!document.querySelector('#round [data-back]')), 'the result offers a way back to the floor');
  if (SHOTS) await page.screenshot({ path: `/tmp/zone-${vp.name}-tower.png` });
  await page.evaluate(() => document.querySelector('#round [data-back]').click()); await sleep(250);
  check(await page.evaluate(() => !document.querySelector('#round .rd-sheet')), 'Back to the floor closes the sheet');
  // clearing a floor opens its stairs; floors you have reached are on the lift
  await page.evaluate(() => { localStorage.setItem('fdeg2.tower', JSON.stringify({ top: 3, tries: {}, best: { 1: 4, 2: 3, 3: 3 }, run: null })); window.__bus.emit('tower:progress', {}); });
  await sleep(1000);
  zs = await zsnap();
  check(zs.gate === false, 'a cleared floor opens its stairs');
  await standAt('up'); await sleep(300);
  await page.evaluate(() => window.__bus.emit('hud:interact', {}));
  zs = await waitZ(z => z.floor === 2 && !z.iris);
  check(zs.floor === 2, 'the open stairs take you up to floor 2');
  check(zs.py > 150, 'you arrive at the top of floor 2\'s stairs down');
  await standAt('lift'); await sleep(300);
  await page.evaluate(() => window.__bus.emit('hud:interact', {}));
  s = await waitFor(x => x.sheet === 'Lift', 2000);
  check(s.sheet === 'Lift', 'the lift opens its floor list');
  const rides = await page.evaluate(() => [...document.querySelectorAll('#round [data-ride]')].map(b => +b.dataset.ride));
  check(rides.includes(4) && !rides.includes(5) && rides.includes(0), 'the lift goes to every floor reached (up to 4) and the ground');
  check(await page.evaluate(() => /Stars: \d+ of 180/.test(document.querySelector('#round .rd-sheet')?.textContent || '') && document.querySelectorAll('#round .tw-stars').length === 60), 'the lift shows stars for every floor');
  await page.evaluate(() => document.querySelector('#round [data-ride="4"]').click());
  zs = await waitZ(z => z.floor === 4 && !z.iris);
  check(zs.floor === 4, 'the lift takes you to floor 4');
  check(zs.gate === true, 'floor 4 (the first landing) has its stairs barred');
  await sleep(900);
  if (SHOTS) await page.screenshot({ path: `/tmp/zone-${vp.name}-floor4.png` });
  // the landing's boss shows how convinced they are as you answer
  await standAt('master'); await sleep(300);
  await page.evaluate(() => window.__bus.emit('hud:interact', {}));
  s = await waitFor(x => /^Floor 4/.test(x.sheet || ''), 2000);
  check(await page.evaluate(() => /Vance: not convinced/.test(document.querySelector('#round .tw-doubt')?.textContent || '')), 'the boss shows a doubt bar on the landing');
  if (SHOTS) await page.screenshot({ path: `/tmp/zone-${vp.name}-boss.png` });
  // the landing is a live case: a chart, six evidence cards of which two open, and a call that needs a cause and a move
  const caseNow = () => page.evaluate(() => { const q = s => document.querySelectorAll(`#round ${s}`).length, p = document.querySelector('#round .rd-sheet .pane'); return { charts: q('.tc-wall svg'), shut: q('[data-card]'), open: q('[data-open]'), ready: !document.querySelector('#round #tcCall')?.disabled, lamps: q('.tc-lamps i.ok, .tc-lamps i.no'), wide: p ? p.scrollWidth - p.clientWidth : 0 }; });
  let cs = await caseNow();
  check(cs.charts === 2 && cs.shut === 6 && cs.open === 0 && !cs.ready && cs.wide <= 1, `the landing shows two charts and six closed cards, and fits (${JSON.stringify(cs)})`);
  for (let i = 0; i < 2; i++) { await page.evaluate(() => document.querySelector('#round [data-card]')?.click()); await sleep(150); }
  cs = await caseNow(); check(cs.open === 2 && cs.shut === 0 && !cs.ready, 'two cards open and the rest stay shut');
  await page.evaluate(() => { document.querySelector('#round [data-cause]').click(); }); await page.evaluate(() => { document.querySelector('#round [data-act]').click(); }); await sleep(100);
  check((await caseNow()).ready, 'a cause and a move make the call ready');
  await page.evaluate(() => document.querySelector('#round #tcCall').click()); await sleep(200); cs = await caseNow();
  check(cs.lamps === 2 && await page.evaluate(() => !!document.querySelector('#round .tc-res') && !!document.querySelector('#round #tcNext')), 'the call is marked and the next four days are shown');
  await page.evaluate(() => document.querySelector('#round #twLeave')?.click()); await sleep(100);
  check(await page.evaluate(() => /won't count/.test(document.querySelector('#round #twLeave')?.textContent || '')), 'leaving a landing half done asks once');
  await page.evaluate(() => document.querySelector('#round #twLeave')?.click()); await sleep(250);
  check(await page.evaluate(() => !document.querySelector('#round .rd-sheet')), 'Stop for now closes the landing challenge');
  check(await standAt('piece'), 'the landing has a star plinth'); await sleep(300);
  await page.evaluate(() => window.__bus.emit('hud:interact', {})); await sleep(400);
  check(/Star plinth/.test(await bubbles()) && /of 180 stars/.test(await bubbles()), 'the plinth tells you your stars');
  await standAt('down'); await sleep(300);
  await page.evaluate(() => window.__bus.emit('hud:interact', {}));
  zs = await waitZ(z => z.floor === 3 && !z.iris);
  check(zs.floor === 3 && zs.py < 120, 'the stairs down take you to floor 3, by its stairs up');
  await page.evaluate(() => window.__world.zone.goFloor(11, 'lift'));
  zs = await waitZ(z => z.floor === 11 && !z.iris); await sleep(700);
  if (SHOTS) await page.screenshot({ path: `/tmp/zone-${vp.name}-floor11.png` });
  // the high wings: each tier's room keeps its furniture clear and has a master, resident and object
  for (const hn of [13, 24, 25, 37, 48, 49, 60]) {
    await page.evaluate((n) => window.__world.zone.goFloor(n, 'lift'), hn);
    zs = await waitZ(z => z.floor === hn && !z.iris); await sleep(400);
    const hi = await page.evaluate(() => {
      const z = window.__world.zone, bad = [], spots = z.L.spots(z);
      const box = (p) => ({ x0: p.x - (p.bw || 28) / 2, x1: p.x + (p.bw || 28) / 2, y0: p.y - (p.bh || 10), y1: p.y });
      z.props.forEach((p, i) => { z.props.slice(i + 1).forEach(q => { const a = box(p), b = box(q); if (a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1) bad.push(`${p.name}/${q.name}`); });
        spots.forEach(sp => { if (Math.abs(p.x - sp.door.x) < 8 + (p.bw || 24) / 2 && p.y > sp.door.y - 4 && p.y - (p.bh || 0) < sp.door.y + 24) bad.push(`${p.name} at ${sp.kind}`); }); });
      const kinds = new Set(spots.map(sp => sp.kind));
      return { bad, ok: ['master', 'resident', 'piece', 'lift'].every(k => kinds.has(k)) };
    });
    check(zs.floor === hn && hi.ok && hi.bad.length === 0, `floor ${hn} has its people and object, furniture clear${hi.bad.length ? ': ' + hi.bad.join(', ') : ''}`);
    if (SHOTS && (hn === 13 || hn === 37 || hn === 60)) await page.screenshot({ path: `/tmp/zone-${vp.name}-floor${hn}.png` });
  }
  await page.evaluate(() => window.__world.zone.goFloor(1, 'lift'));
  zs = await waitZ(z => z.floor === 1 && !z.iris);
  // out of the front door: back in the park by the tower
  await page.evaluate(() => { const z = window.__world.zone; z.player.body.reset(192, 236); });
  await page.keyboard.down('ArrowDown');
  zs = await waitZ(z => z.floor === 0 && !z.iris);
  await page.keyboard.up('ArrowDown');
  check(zs.floor === 0, 'walking out of the front door takes you back outside');
  check(await page.evaluate(() => { const z = window.__world.zone; return Math.abs(z.player.x - z.tower.door.x) < 20 && z.player.y > z.tower.door.y; }), 'you come out at the tower door');
  // the plain floor list still works for the menu and plain mode
  await page.evaluate(() => window.__bus.emit('hud:tower', {}));
  s = await waitFor(x => x.sheet === 'The Spire', 2000);
  const open2 = await page.evaluate(() => [...document.querySelectorAll('#round [data-floor]')].map(b => +b.dataset.floor));
  check(open2.includes(4) && !open2.includes(5), 'with floor 3 cleared, the floor list has 4 (the first boss) open and not 5');
  await closeSheet(); await sleep(200);

  // 6. M opens the World Map with the Spire marked
  await page.keyboard.press('m'); await sleep(250);
  check(await page.evaluate(() => (() => { const i = document.querySelector('#round .wm-info'); return !!i && i.dataset.region === 'spire' && /The Spire/.test(i.textContent) && /You are here/.test(i.textContent) && !!document.querySelector('#round .wm-region.here[data-region="spire"]'); })()), 'M in the Spire opens the World Map, marked "You are here"');
  await closeSheet(); await sleep(200);

  // 7. walk off the bottom edge: back on the same north road
  await page.evaluate(() => { const z = window.__world.zone; z.player.body.reset(20 * 16 + 8, 28 * 16 - 30); });
  await page.keyboard.down('ArrowDown');
  s = await waitFor(x => x.mode === 'city' && x.cityActive && !x.zone && !x.iris, 25000);
  await page.keyboard.up('ArrowDown');
  check(s.mode === 'city' && s.cityActive && !s.zone && !s.inZone, 'walking off the Spire\'s bottom edge returns to the city');
  check(Math.abs(s.px - exitX) < 40 && s.py < 6 * 16, 'you come back on the road you left by');
  await sleep(1400);
  s = await snap();
  check(s.mode === 'city' && !s.zone, 'arriving does not bounce you straight back out');

  // 8. Back to HQ from inside the zone always gets you out
  await page.evaluate(() => { const c = window.__world.city; const e = c.edgeEnds.find(e => e.dir === 'north'); c.player.body.reset(e.x * 16, 60); });
  await page.keyboard.down('ArrowUp');
  s = await waitFor(x => x.mode === 'zone' && x.zone && !x.iris, 25000);
  await page.keyboard.up('ArrowUp');
  check(s.mode === 'zone', 'entered the Spire again');
  await page.evaluate(() => window.__world.hud.gameMenu.open());
  await sleep(200);
  check(await page.evaluate(() => !!document.querySelector('[data-a="hq"]')), 'game menu opens inside the Spire');
  await page.evaluate(() => document.querySelector('[data-a="hq"]').click());
  s = await waitFor(x => x.mode === 'city' && x.cityActive && !x.zone && !x.iris, 25000);
  check(s.mode === 'city' && !s.zone && !s.inZone && s.cityState === 'city', 'Back to HQ from the Spire puts you in the city');
  const hq = await page.evaluate(() => { const c = window.__world.city, h = c.lots.find(l => l.kind === 'hq'); return Math.hypot(c.player.x - h.stand.x, c.player.y - h.stand.y); });
  check(hq < 30, 'and at HQ');

  check(errors.length === 0, `no console errors${errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''}`);
  await page.close();
}
await browser.close();
console.log(fails ? `\n${fails} failure(s)` : '\nall zone checks passed');
process.exit(fails ? 1 : 0);
