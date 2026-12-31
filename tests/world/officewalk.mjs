// Walking a company: you come in at the front door, walk up to people and things, and every panel closes with Escape, a
// tap outside and its cross. Staff talks are numbered. Walls and furniture hold. People who walk in or out end where they
// belong. You can step out at any point and come back to the same spot with everything kept.
//   node tests/world/officewalk.mjs [--no-build] [--dist=DIR] [--only=id,id] [--part=1/3]
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { serveFile } from '../serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || '').split('=')[1] || d;
const DIST_DIR = path.resolve(arg('dist', path.join(ROOT, 'game/dist'))), DIST = path.join(DIST_DIR, 'index.html');
if (!process.argv.includes('--no-build')) execSync(`npx vite build game --outDir ${JSON.stringify(DIST_DIR)} --emptyOutDir --logLevel warn`, { cwd: ROOT, stdio: 'inherit' });
if (!existsSync(DIST)) { console.error('no build at', DIST); process.exit(1); }
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
let failed = false; const errors = [];
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed = true; };
const FLOORS = JSON.parse(readFileSync(path.join(ROOT, 'game/src/data/floors.json'), 'utf8')), PLANS = path.join(ROOT, 'game/src/floors/plans'), all = readdirSync(PLANS).map(f => (readFileSync(path.join(PLANS, f), 'utf8').match(/id: '([a-z]+-[a-z]+-\d+)'/) || [])[1]).filter(Boolean).sort();
const [pk, pn] = arg('part', '1/1').split('/').map(Number), ids = arg('only', '') ? arg('only', '').split(',') : all.filter((_, i) => i % pn === pk - 1);

const site = await serveFile(DIST), browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const page = await browser.newPage(); await page.setViewport({ width: 900, height: 640 });
await page.setRequestInterception(true); page.on('request', q => { const u = q.url(); return site.allows(u) || /^(data|blob):/.test(u) ? q.continue() : q.respond({ status: 200, body: '' }); });
page.on('pageerror', e => errors.push('pageerror ' + e.message)); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
await page.evaluateOnNewDocument(() => { if (!localStorage.getItem('fdeg2.settings')) { localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', practiceAll: true })); localStorage.setItem('fdeg2.learn', JSON.stringify({ guide: 'done', read: {}, check: {} })); } });
await page.goto(site.url); await page.waitForFunction(() => window.__world?.city?.player && window.__round, { timeout: 30000 });
const ev = (f, ...a) => page.evaluate(f, ...a), until = async (f, ms = 8000, ...a) => page.waitForFunction(f, { timeout: ms }, ...a).then(() => true, () => false);
const state = () => ev(() => { const C = window.__round, o = window.__world.office; return { scr: C.R?.scr, with: C.R?.with, look: C.looking || null, mode: o?.mode, near: o?.near?.id || null, over: !!document.querySelector('#round .rd-over'), sheet: !!C.sheet, talk: document.querySelector('.sp-bubble.script:not(.out) .sp-n')?.textContent ?? null, seen: (C.R?.seen || []).length, x: o?.px, y: o?.py, city: window.__world.mode === 'city' }; });
const open = async id => { await ev(id => window.__round.enter(id), id); return until(id => window.__world.mode === 'office' && window.__world.office?.sys.isActive() && window.__round.sc?.id === id && !window.__world.hud.irisClosed, 9000, id); };
const put = (kind, id) => ev((kind, id) => { const o = window.__world.office; o._tn = -1; const t = o.targets().find(t => t.kind === kind && t.id === id); if (!t) return false; const s = t.stand || { x: t.x, y: t.y + 18 }; o.path = o.walkIn = null; o.px = s.x; o.py = s.y; o.vx = o.vy = 0; const dx = t.x - s.x, dy = t.y - s.y; o.facing = Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? 'left' : 'right') : dy < 0 ? 'up' : 'down'; o.syncPlayer(); return true; }, kind, id);

for (const id of ids) {
  check(await open(id), `${id}: opens`); await ev(() => window.__round.go('discovery')); await until(() => window.__world.office.mode === 'walk');
  let s = await state(); check(s.mode === 'walk' && !s.with && await ev(() => { const r = document.querySelector('#round .chip').getBoundingClientRect(), c = document.elementFromPoint(innerWidth * .6, innerHeight * .5); return r.width > 0 && c.tagName === 'CANVAS'; }), `${id}: discovery starts on your feet, the room is under your finger`);
  // everyone and everything is offered when you stand by it
  const T = await ev(() => window.__world.office.targets().map(t => ({ kind: t.kind, id: t.id }))), missed = [];
  const offered = t => until((k, i) => { const n = window.__world.office.near; return n && n.kind === k && n.id === i; }, 1500, t.kind, t.id);
  for (const t of T) { if (!await put(t.kind, t.id)) { missed.push(t.id + ' has no spot'); continue; }
    // staff on their rounds may be stopped right by a thing you can look at, which then comes first: catch them further on
    let ok = await offered(t); for (let k = 0; !ok && k < 8 && t.kind === 'staff'; k++) { await put('look', T.find(x => x.kind === 'look')?.id); await new Promise(r => setTimeout(r, 1500)); await put(t.kind, t.id); ok = await offered(t); }
    if (!ok) missed.push(`${t.kind} ${t.id} (offered ${(await state()).near})`); }
  check(!missed.length, `${id}: all ${T.length} people and things can be used` + (missed.length ? ': ' + missed.join(', ') : ''));
  // look at one thing three times: the cross, Escape, a tap outside
  const L = T.filter(t => t.kind === 'look'); if (L.length) {
    for (const [k, how] of [['the cross', () => ev(() => document.querySelector('.look .lk-x').click())], ['Escape', () => page.keyboard.press('Escape')], ['a tap outside', () => page.mouse.click(5, 630)]]) {
      await put('look', L[0].id); await until(i => window.__world.office.near?.id === i, 1500, L[0].id); await page.keyboard.press('e'); const up = await until(() => window.__round.looking && document.querySelector('.look')); await how(); await sleep(120); s = await state(); check(up && !s.over && !s.look && s.mode === 'walk' && !s.sheet, `${id}: a look closes with ${k}`);
    }
    await put('look', L[0].id); await until(i => window.__world.office.near?.id === i, 1500, L[0].id); await page.keyboard.press('e'); await until(() => document.querySelector('.look')); await until(() => document.querySelector('.lk-pic')?.naturalWidth > 0, 1500);
    const card = await ev(() => ({ pic: document.querySelector('.lk-pic')?.naturalWidth || 0, go: [...document.querySelectorAll('.look .btn:not(.ghost)')].filter(b => b.offsetWidth).length })); check(card.pic > 0 && card.go === 1, `${id}: the card shows the thing itself and one way on (${card.pic}px, ${card.go})`); await page.keyboard.press('Escape'); await sleep(120);
    s = await state(); check(s.seen === 1, `${id}: seen once, kept once`);
  }
  // a numbered talk: on, back, on to the end, and out
  const st = ((FLOORS[id] || {}).staff || []).find(p => p.lines.length > 1 && T.some(t => t.id === p.id)); if (st) {
    await put('staff', st.id); await until(i => window.__world.office.near?.id === i, 1500, st.id); await page.keyboard.press('e'); const n = st.lines.length; await until(() => document.querySelector('.sp-bubble.script'), 1500); const a = (await state()).talk; await page.keyboard.press('e'); const b = (await state()).talk; await page.keyboard.press('Backspace'); const c = (await state()).talk; for (let i = 1; i < n; i++) await page.keyboard.press('e'); const d = await state(), done = await ev(() => document.querySelector('.sp-bubble.script .go').textContent); await page.keyboard.press('e'); await sleep(80); const e = await state();
    check(a === `1 of ${n}` && b === `2 of ${n}` && c === a && d.talk === `${n} of ${n}` && /^Done/.test(done) && e.talk === null, `${id}: ${st.name}'s lines are numbered (${a}, ${b}, back, ${d.talk}, ${done}) and end`);
    for (const [k, how] of [['Escape', () => page.keyboard.press('Escape')], ['the cross', () => ev(() => document.querySelector('.sp-x').click())], ['a tap elsewhere', async () => { const b = await ev(() => { const r = document.querySelector('.sp-bubble.script').getBoundingClientRect(); return r.bottom < 480 ? [560, r.bottom + 30] : [560, r.top - 40]; }); await page.mouse.click(...b); }], ['walking off', () => ev(() => { const o = window.__world.office, d = o.f.door.inside; o.px = d.x; o.py = d.y; })]]) { await put('staff', st.id); await until(i => window.__world.office.near?.id === i, 1500, st.id); await sleep(260); await page.keyboard.press('e'); const up = await until(() => document.querySelector('.sp-bubble.script'), 1500); await sleep(30); await ev(() => { document.querySelector('.sp-bubble.script').dataset.mine = '1'; }); await how(); const gone = await until(() => !document.querySelector('.sp-bubble.script[data-mine]:not(.out)'), 1500); await ev(() => { window.__world.office.path = window.__world.office.walkIn = null; document.querySelector('.sp-x')?.click(); }); check(up && gone && !(await state()).sheet, `${id}: a staff talk closes with ${k}`); }
  }
  // a stakeholder: walk up, talk, step away by Escape even while typing, the draft kept
  const who = T.find(t => t.kind === 'person').id; await ev(() => { window.__world.office.path = null; }); await put('person', who); await until(i => window.__world.office.near?.id === i, 1500, who); await sleep(260); await page.keyboard.press('e'); await until(() => document.querySelector('#q')); await ev(() => { const q = document.querySelector('#q'); q.focus(); q.value = 'What happens when'; q.dispatchEvent(new Event('input', { bubbles: true })); }); await page.keyboard.press('Escape'); await sleep(60); s = await state(); if (s.with) { await page.keyboard.press('Escape'); await sleep(60); s = await state(); }
  check(!s.with && s.mode === 'walk' && !s.sheet && await ev(() => window.__round.R.draft === 'What happens when'), `${id}: Escape steps away from a talk and keeps what you were typing`);
  // walls and furniture hold, whichever way you push
  const held = await ev(async () => { const o = window.__world.office, { blocked } = o.probe(); let out = 0, n = 0; const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1], [.7, .7], [-.7, .7], [.7, -.7], [-.7, -.7]]; let x = o.f.door.inside.x, y = o.f.door.inside.y, r = 12345; for (let i = 0; i < 6000; i++) { r = (r * 1103515245 + 12345) & 0x7fffffff; const [dx, dy] = dirs[(r >> 8) % 8]; for (let k = 0; k < 6; k++) { const q = o.probe().slide(x, y, dx * 4, dy * 4); x = q.x; y = q.y; n++; if (blocked(x, y)) out++; } } return { n, out }; });
  check(held.out === 0, `${id}: ${held.n} random steps, never inside a wall or a desk`);
  // someone walks in and out in a hurry
  const race = await ev(async () => { const o = window.__world.office, w = ms => new Promise(r => setTimeout(r, ms)), p = o.execPerson; if (p.cast) return null; o.arrive(p); await w(250); o.leave(p); await w(250); o.arrive(p); for (let i = 0; i < 130 && Math.hypot(p.s.x - p.home.x, p.s.y - p.home.y) > 1; i++) await w(100); return { vis: p.s.visible, inRoom: p.inRoom, d: Math.round(Math.hypot(p.s.x - p.home.x, p.s.y - p.home.y)) }; });
  if (race) check(race.vis && race.inRoom && race.d <= 1, `${id}: a quick in, out, in ends at home ${JSON.stringify(race)}`);
  // out of the door and back
  await put('person', who); await sleep(80); const was = await state(); await ev(() => document.querySelector('#tOut').click()); check(await until(() => window.__world.mode === 'city' && !window.__world.hud.irisClosed, 9000), `${id}: Step out puts you on the street`); check(await open(id), `${id}: and the door lets you back in`); await sleep(200); s = await state(); check(s.scr === 'discovery' && s.seen === was.seen && Math.hypot(s.x - was.x, s.y - was.y) < 12 && await ev(() => window.__round.R.draft === 'What happens when'), `${id}: same spot, same notebook (${Math.round(s.x)},${Math.round(s.y)} was ${Math.round(was.x)},${Math.round(was.y)})`);
  // close the page and open it again: same spot, same notebook, same half-typed question
  if (id === ids[0]) { await page.reload(); await page.waitForFunction(() => window.__world?.city?.player && window.__round, { timeout: 30000 }); const pill = await until(() => [...document.querySelectorAll('#round .rd-pill')].some(p => /in progress/.test(p.textContent))); await ev(() => window.__round.resume()); await until(() => window.__world.office?.mode === 'walk'); await sleep(250); s = await state(); check(pill && s.scr === 'discovery' && s.seen === was.seen && Math.hypot(s.x - was.x, s.y - was.y) < 12 && await ev(() => window.__round.R.draft === 'What happens when'), `${id}: and after a reload (${Math.round(s.x)},${Math.round(s.y)})`); }
  // bringing up something you looked at goes in front of a written question, never over it
  await ev(() => { window.__world.office.path = null; }); await put('person', who); await until(i => window.__world.office.near?.id === i, 1500, who); await sleep(260); await page.keyboard.press('e'); await until(() => document.querySelector('.raise [data-raise]'));
  const up = await ev(() => { const bs = [...document.querySelectorAll('.raise [data-raise]')], q = document.querySelector('#q'), out = []; for (const b of [bs[0], bs[bs.length - 1], bs[0]]) { b.click(); out.push([q.value === b.dataset.raise + ' What happens when', window.__round.R.draft === q.value]); } return out; });
  check(up.length === 3 && up.flat().every(Boolean), `${id}: bringing something up keeps the question you were writing`);
  // put a document down, walk, pick it up
  await ev(() => window.__round.go('framing')); await sleep(250); const f0 = await ev(() => { const t = document.querySelector('#round .rd-main textarea'); if (t) { t.value = 'Half a thought'; t.dispatchEvent(new Event('input', { bubbles: true })); } return !!t; }); await ev(() => document.querySelector('#tRoam').click()); await until(() => window.__world.office.mode === 'walk'); s = await state(); await page.keyboard.press('Escape'); await sleep(150); const back = await state(), kept = await ev(() => document.querySelector('#round .rd-main textarea')?.value); check(f0 && s.mode === 'walk' && s.scr === 'framing' && back.mode === 'desk' && kept === 'Half a thought', `${id}: the problem card can be put down and picked up (${kept})`);
  await ev(() => { const C = window.__round; C.dropSaved(); C.R = null; C.exitOffice(); }); await until(() => window.__world.mode === 'city' && !window.__world.hud.irisClosed, 9000);
}
check(!errors.length, `no console errors${errors.length ? ': ' + errors.slice(0, 4).join(' | ') : ''}`);
await browser.close(); await site.close(); process.exit(failed ? 1 : 0);
