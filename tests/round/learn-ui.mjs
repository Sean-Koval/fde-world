// Learning Center in the page: the first-launch offer, the building, the menu entry, a lesson with its check, and a
// guided round with Sam from the brief to the debrief, where Study next links back to lessons. Desktop and phone.
// Needs a built page (npm run build). Usage: node tests/round/learn-ui.mjs [--shots dir] [--dist path/to/index.html]
import puppeteer from 'puppeteer';
import { sizes } from '../sizes.mjs';
import { lockProblem, stampCards, passEvals, meet, goLive } from './steps-ui.mjs';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST = process.argv.includes('--dist') ? path.resolve(process.argv[process.argv.indexOf('--dist') + 1]) : path.join(ROOT, 'game/dist/index.html');
const URL = 'file://' + DIST;
const SHOTS = process.argv.includes('--shots') ? process.argv[process.argv.indexOf('--shots') + 1] : '';
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0;
const check = (ok, msg) => { if (!ok) { fails++; console.log('FAIL ' + msg); } else console.log('ok   ' + msg); };
const b = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });

// Desktop is wide enough (5:4 or more) for the staged layout, where discovery is a tray under the office.
for (const [label, vp] of sizes([['desktop', { width: 1280, height: 800 }], ['phone', { width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }]])) {
  console.log('--- ' + label);
  const p = await b.newPage(); await p.setViewport(vp);
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  const shot = async n => { if (SHOTS) await p.screenshot({ path: path.join(SHOTS, `learn-${label}-${n}.png`) }); };
  await p.setRequestInterception(true); p.on('request', r => /^(file|data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' }));
  await p.evaluateOnNewDocument(() => {
    try { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', fast: true, testing: true })); } catch (e) {}
    window.__events = [];
    const hook = () => { if (!window.__bus) return setTimeout(hook, 5); const em = window.__bus.emit; window.__bus.emit = (e, pl) => { window.__events.push([e, pl && JSON.parse(JSON.stringify(pl, (k, v) => (k === 'spec' ? undefined : v)))]); return em.call(window.__bus, e, pl); }; };
    hook();
  });
  await p.goto(URL); await p.waitForFunction(() => window.__round && window.__world?.city?.player, { timeout: 20000 }); await sleep(400);
  const $t = sel => p.evaluate(s => document.querySelector(s)?.textContent || '', sel);
  const tap = sel => p.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('missing ' + s); e.click(); }, sel);
  const learn = () => p.evaluate(() => JSON.parse(localStorage.getItem('fdeg2.learn') || 'null'));
  const R = () => p.evaluate(() => { const C = window.__round; return C.R ? { scr: C.R.scr, guided: C.R.guided, sid: C.R.sid, found: C.R.found.slice(), budget: C.R.budget, with: C.R.with, hints: C.R.hints.length, busy: C.busy } : null; });
  const waitScr = (s, t = 15000) => p.waitForFunction(s => window.__round.R && window.__round.R.scr === s, { timeout: t }, s);
  const dock = () => p.evaluate(() => { const b = document.querySelector('#round .rd-dock .btn'); if (!b || b.disabled) throw new Error('dock ' + (b && b.textContent)); b.click(); });

  // 1. First launch offers the guided round; "I'll explore" leaves it for later.
  const pill = await $t('#round .rd-guide-pill');
  check(/Sam, a senior FDE/.test(pill), `first launch offers a guided round: "${pill.slice(0, 70)}"`);
  await shot('1-offer');
  await tap('#round .rd-guide-pill [data-a="x"]'); await sleep(200);
  check(/gold arrow to \w+/.test(await $t('.rd-toast')), `and it says where to go instead ("${await $t('.rd-toast')}")`);
  check(!(await p.$('#round .rd-guide-pill')) && (await learn()).guide === 'skipped', 'I\'ll explore closes the offer and remembers it');

  // 2. The Learning Center is a building in the city and a game menu item.
  const lot = await p.evaluate(() => { const l = (window.__world.city.lots || []).find(x => x.id === 'learn'); return l ? { kind: l.kind, x: l.door.x, y: l.door.y } : null; });
  check(lot && lot.kind === 'learn', 'the city has a Learning Center building');
  // Walk up to its door and use it.
  await p.evaluate(() => { const c = window.__world.city, l = c.lots.find(x => x.id === 'learn'); c.player.body.reset(l.door.x, l.door.y + 10); c.cameras.main.centerOn(l.door.x, l.door.y); c.checkDoors(); }); await sleep(400);
  await shot('2a-building');
  await p.evaluate(() => window.__world.city.interact()); await sleep(400);
  check(/Learning Center/.test(await $t('.rd-sheet .top')), 'using its door opens the Learning Center');
  await p.evaluate(() => window.__round.closeSheet()); await sleep(200);
  await p.evaluate(() => window.__world.hud.gameMenu.open()); await sleep(300);
  check(!!(await p.$('#hud [data-a="learn"]')), 'the game menu has a Learning Center item');
  await tap('#hud [data-a="learn"]'); await sleep(400);
  check(/Learning Center/.test(await $t('.rd-sheet .top')), 'the menu item opens the Learning Center');
  const n = await p.evaluate(() => document.querySelectorAll('.rd-sheet .lc-item').length);
  check(n >= 8, `lesson list shows ${n} lessons`);
  await shot('2-center');

  // 3. A lesson, its check (wrong, retry, right) and its drill link.
  await tap('.rd-sheet .lc-item[data-l="discovery"]'); await sleep(300);
  check(/Discovery/i.test(await $t('.rd-sheet .lc-title')) && (await p.evaluate(() => document.querySelectorAll('.rd-sheet .lc-tips li').length)) >= 3, 'the discovery lesson shows its tips');
  check(!!(await p.$('.rd-sheet .lc-ex.weak')) && !!(await p.$('.rd-sheet .lc-ex.strong')), 'the lesson shows a weak and a strong example');
  const opts = await p.evaluate(() => document.querySelectorAll('.rd-sheet .lc-opt').length);
  // find the right option by trying the first and reading the result
  await tap('.rd-sheet .lc-opt[data-o="0"]'); await sleep(250);
  const first = await learn();
  const ok0 = first.check.discovery.ok;
  check(!!(await p.$(`.rd-sheet .lc-why.${ok0 ? 'ok' : 'no'}`)) && (await p.evaluate(() => document.querySelectorAll('.rd-sheet .lc-opt[disabled]').length)) === opts, 'answering shows the result and locks the options');
  if (!ok0) {
    check(!(await p.$('.rd-sheet .lc-opt.right')) && !!(await p.$('.rd-sheet #lcShow')), 'a wrong answer keeps the right option hidden and offers to show it');
    await tap('.rd-sheet #lcShow'); await sleep(250);
    check(!!(await p.$('.rd-sheet .lc-opt.right')) && /Not quite/.test(await $t('.rd-sheet .lc-why')) && !(await p.$('.rd-sheet #lcShow')), 'Show the answer marks the right option and explains it');
    await tap('.rd-sheet #lcRetry'); await sleep(250);
    check((await p.evaluate(() => document.querySelectorAll('.rd-sheet .lc-opt.right, .rd-sheet .lc-opt.pick, .rd-sheet .lc-opt[disabled]').length)) === 0 && !(await learn()).check.discovery, 'trying again clears the answer and reveals nothing');
    for (let k = 1; k < opts; k++) { await tap(`.rd-sheet .lc-opt[data-o="${k}"]`); await sleep(200); if ((await learn()).check.discovery.ok) break; await tap('.rd-sheet #lcRetry'); await sleep(200); }
  }
  check((await learn()).check.discovery.ok && /Right/.test(await $t('.rd-sheet .lc-why')), 'the right answer is marked right and saved');
  check(!!(await p.$('.rd-sheet #lcDrill')), 'the lesson links a five-minute drill');
  await shot('3-lesson');
  await tap('.rd-sheet #lcBack'); await sleep(250);
  check(/1 of \d+ read/.test(await $t('.rd-sheet .lc h2')), `the list counts it as read (${(await $t('.rd-sheet .lc h2')).trim()})`);

  // the "Read" tag once took the round screen's own class, and with it a dark box as tall as the card
  const tag = await p.evaluate(() => { const e = document.querySelector('.rd-sheet .lc-item[data-l="discovery"] .lc-st'), s = getComputedStyle(e); return { h: e.offsetHeight, bg: s.backgroundColor, rd: e.classList.contains('rd') }; });
  check(tag.h < 40 && /rgba\(0, 0, 0, 0\)|transparent/.test(tag.bg) && !tag.rd, `a lesson's tag is a plain word (${tag.h} px high, ${tag.bg})`);

  // 4. The guided round: Sam on every screen, free suggestions that find the key facts.
  await tap('.rd-sheet #lcGuide'); await waitScr('brief'); await sleep(300);
  let st = await R();
  check(st.guided && st.sid === 'fs-onboard-01', 'the guided round starts at Larchmont');
  check(/Sam/.test(await $t('#round #coach')), 'Sam\'s card is on the brief');
  await dock(); await waitScr('discovery'); await sleep(200);
  check(!(await p.$('#round #hint')), 'paid hints are hidden in the guided round');
  check(!!(await p.$('#round .fl-hud #coach')), 'Sam says who to start with while you walk');
  check(await p.evaluate(() => { const b = document.querySelector('#round #coach'), h = b.closest('.fl-hud').getBoundingClientRect(); return [...b.querySelectorAll('*')].every(e => { const r = e.getBoundingClientRect(); return !r.width || (r.left >= h.left - 1 && r.right <= h.right + 1); }); }), 'Sam\'s tip fits the panel it sits in');
  // What a player can see and press, not only what exists: Sam's card once sat on top of the whole conversation.
  const reach = sel => p.evaluate(s => { const e = document.querySelector('#round ' + s); if (!e) return 'missing'; const x = e.getBoundingClientRect(), y = x.top + x.height / 2; if (y < 0 || y > innerHeight) return 'off screen';
    const t = document.elementFromPoint(x.left + x.width / 2, y); return t && t.closest(s) ? 'ok' : `under ${t ? t.id || t.className || t.tagName : 'nothing'}`; }, sel);
  await tap('#round #coachUse'); await sleep(400);
  for (const s of ['#say', '#q', '#ask']) { const r = await reach(s); check(r === 'ok', `${s} can be seen and pressed beside Sam's tip (${r})`); }
  check((await p.evaluate(() => document.querySelector('#round #q').value.length)) > 10, 'Sam\'s button puts the suggestion in the question box');
  await shot('4-discovery');
  let asked = 0;
  for (let k = 0; k < 14; k++) {
    const use = await p.evaluate(() => { const b = document.querySelector('#round #coachUse'); return b ? b.textContent : ''; });
    if (!use && k) break; if (/problem card/.test(use)) break;
    const before = await p.evaluate(() => window.__round.R.log.length);
    if (use) await tap('#round #coachUse'); await sleep(250); // the first question is already in the box
    const q = await p.evaluate(() => document.querySelector('#round #q')?.value || '');
    if (!q) { check(false, 'the suggestion fills the question box'); break; }
    await tap('#round #ask');
    await p.waitForFunction(n => !window.__round.busy && window.__round.R.log.length > n, { timeout: 15000 }, before); await sleep(150);
    asked++;
  }
  st = await R();
  const key = await p.evaluate(() => window.__round.sc.facts.filter(f => ['critical', 'trap'].includes(f.kind)).map(f => f.id));
  check(key.every(id => st.found.includes(id)), `following Sam's suggestions found every key fact in ${asked} questions (${st.found.join(',')})`);
  check(st.hints === 0, 'suggestions cost nothing');
  check(asked >= 3 && !(await p.$('#round .frame.coach')), 'Sam\'s tips stay in one bar');
  await shot('5-after-asks');
  // Hide and show the card.
  await tap('#round #coachT'); await sleep(150);
  check(!!(await p.$('#round #coach.off')), 'the card can be hidden');
  await tap('#round #coachT'); await sleep(150);
  // Finish discovery and play the rest with the testing fills.
  st = await R(); if (st.budget > 0) await dock(); await dock(); await waitScr('framing');
  check(!!(await p.$('#round #coach')), 'Sam is on the problem card');
  await tap('#round [data-fill="strong"]'); await sleep(80); await lockProblem(p); await waitScr('plan');
  check(!!(await p.$('#round #coach')), 'Sam is on the plan');
  await tap('#round [data-fill="strong"]'); await p.waitForSelector('#round #gotit:not([disabled])', { timeout: 5000 }); await tap('#round #gotit'); await sleep(80); await stampCards(p);
  await dock();
  // The guided scenario has a scope push: a stakeholder asks to add to v1 as the plan locks. Hold the slice.
  if (await p.evaluate(() => !!window.__round.sc.scope_push)) {
    await p.waitForSelector('#round #pushAns', { timeout: 5000 });
    check(!!(await p.$('#round #coach')), 'Sam stays beside the scope push');
    await tap('#round [data-pfill="strong"]'); await sleep(80); await tap('#round #pushSend');
  }
  await waitScr('design');
  check(!!(await p.$('#round #coach')), 'Sam is on the design');
  await tap('#round [data-fill="strong"]'); await sleep(80); await dock(); await passEvals(p); await waitScr('review');
  await p.waitForSelector('#round [data-a="0"]', { timeout: 20000 });
  for (const k of [0, 1]) await p.evaluate(k => { const e = document.querySelector(`#round [data-a="${k}"]`); e.value = 'Uploads are untrusted data; rules check every field and staff sign the decision. We compare the grader with two reviewers on 100 labelled cases.'; e.dispatchEvent(new Event('input', { bubbles: true })); }, k);
  if (await p.$('#round #jca')) await tap('#round [data-jfill="strong"]');
  await dock(); await p.waitForSelector('#round .react.reply', { timeout: 5000 }); await dock(); await waitScr('exec'); await tap('#round #smS'); await sleep(80); await meet(p); await goLive(p, 4);
  await p.waitForFunction(() => ['selfgrade', 'judging', 'debrief'].includes(window.__round.R.scr), { timeout: 5000 });
  if ((await R()).scr === 'selfgrade') { for (const d of ['discovery', 'problem', 'plan', 'design', 'evals', 'exec']) await tap(`#round [data-d="${d}"][data-n="3"]`); await dock(); }
  await waitScr('debrief', 30000); await sleep(400);
  check(/debrief|verdict|committee/i.test(await $t('#round #coach')), 'Sam explains the debrief');
  await dock(); await sleep(200);
  // Force a low phase so Study next has something to show, then check it links back to a lesson.
  await p.evaluate(() => { const r = window.__round.R.res; r.fin.design = 1.5; window.__round.render(); }); await sleep(200);
  check(/Study next/.test(await $t('#round .lc-next')), 'the debrief shows Study next');
  await shot('6-debrief');
  await tap('#round .lc-next [data-lesson]'); await sleep(300);
  check(/Learning Center/.test(await $t('.rd-sheet .top')) && !!(await p.$('.rd-sheet .lc-title')), 'Study next opens the matching lesson');
  await p.evaluate(() => window.__round.closeSheet()); await sleep(150);
  for (let i = 0; i < 3; i++) { await dock(); await sleep(120); }
  const correctShip = await p.evaluate(() => window.__round.sc.ship.correct);
  await tap(`#round [data-o="${correctShip}"]`); await sleep(80); await dock(); await sleep(80);
  await p.evaluate(() => { const t = document.querySelector('#round #tk'); t.value = 'Ask the people who do the work first.'; t.dispatchEvent(new Event('input', { bubbles: true })); });
  const tierBefore = await p.evaluate(() => JSON.parse(localStorage.getItem('fdeg2.pro') || '{"tier":2,"hist":[]}'));
  await dock(); await sleep(400);
  const after = await p.evaluate(() => JSON.parse(localStorage.getItem('fdeg2.pro') || '{"tier":2,"hist":[]}'));
  const closed = await p.evaluate(() => window.__events.filter(e => e[0] === 'round:closed').pop());
  check(!(await R()) && closed && closed[1].scenarioId === 'learn', 'closing the guided round returns to the Learning Center');
  check(/on my own/i.test(await $t('#round .rd-guide-pill')), 'and Sam offers the next thing to do');
  check(after.tier === tierBefore.tier && (after.hist || []).length === (tierBefore.hist || []).length, 'the guided round does not change tier or history');
  check((await learn()).guide === 'done', 'the guided round is marked done');
  await sleep(1500);
  check(!errs.length, `no page errors${errs.length ? ': ' + errs.join(' | ') : ''}`);
  await p.close();
}
await b.close();
console.log(fails ? `\n${fails} failed` : '\nlearning center in the page: all ok');
process.exit(fails ? 1 : 0);
