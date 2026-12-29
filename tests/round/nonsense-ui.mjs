// Plays whole rounds in the running page the way somebody does who types nonsense in every box and clicks sensibly: the
// brief, discovery, every hands-on step, Sam, the note, the meeting and go-live. No score on the way or in the debrief may
// rise above the floor, and the debrief says why. Needs a build (npm run build).
// Usage: node tests/round/nonsense-ui.mjs [scenario ids, comma separated] [the words to type] [-v]
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';
import { mkdirSync, writeFileSync } from 'node:fs';
import { serveFile } from '../serve.mjs';
import { seedFirstLoad } from '../seed.mjs';
import { press, put, dockOn, until, goLive } from './steps-ui.mjs';

const args = process.argv.slice(2).filter(a => !a.startsWith('-')), V = process.argv.includes('-v');
const ids = (args[0] || 'fs-onboard-01,gov-records-01,ins-service-01').split(','), SAID = args[1] || 'asdf', MIX = SAID === '@words';
// '@words': two to four real work words at random in every box, which may not reach 2 on any card.
const POOL = 'claims speed model people data queue review quality cases errors staff policy ticket report system customer rules approval risk cost timeline baseline workflow email document manager accuracy audit backlog launch pilot'.split(' ');
let turn = 7; const draw = n => Array.from({ length: n }, () => { turn = (turn * 16807) % 2147483647; return POOL[turn % POOL.length]; }).join(' ');
const X = () => (MIX ? draw(2 + (turn % 3)) : SAID), X3 = () => (MIX ? draw(4) : SAID.split(/\s+/).length >= 3 ? SAID : `${SAID} ${SAID} ${SAID}`), TOP = MIX ? 1.75 : 1;
mkdirSync('tests/out', { recursive: true });
const site = await serveFile('game/dist/index.html');
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
let LAST = null; const errors = [], sleep = ms => new Promise(r => setTimeout(r, ms));
const state = p => p.evaluate(() => window.__round.R), has = (p, s) => p.evaluate(s => !!document.querySelector('#round ' + s), s);
const text = p => p.$eval('#round', e => e.innerText);
// Any letter that has landed: read it and close it.
const ACK = '#newsok, [data-ack]';
async function news(p) { for (let i = 0; i < 6; i++) { const on = await p.evaluate(a => { const b = [...document.querySelectorAll(a.split(', ').map(x => '#round ' + x).join(', '))][0]; if (!b) return null; if (b.disabled) return false; b.click(); return true; }, ACK); if (on === null) return; await sleep(on ? 80 : 200); } }
async function fillAll(p, sel) { for (const id of await p.$$eval('#round ' + sel, l => l.map(e => e.id).filter(Boolean))) await put(p, '#' + id, X()); }
async function play(sid) {
  const p = await (await browser.createBrowserContext()).newPage(); LAST = p; p.on('pageerror', e => errors.push(`${sid}: ${e.message}`)); await p.setViewport({ width: 1280, height: 800 });
  await p.setRequestInterception(true); p.on('request', r => (site.allows(r.url()) || /^(blob|data):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' })));
  const done = await seedFirstLoad(p, () => { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', curveT2: true, fast: true, practiceAll: true })); });
  await p.goto(site.url); await done(); await p.waitForFunction(() => window.__round && window.__bus);
  await p.evaluate(id => window.__bus.emit('world:enter', { scenarioId: id }), sid); await until(p, 'brief');
  await put(p, '#hunch', X()); await dockOn(p); await until(p, 'discovery');
  for (const c of await p.evaluate(() => window.__round.sc.cast.map(c => c.id))) { await press(p, `[data-id="${c}"]`); await put(p, '#q', X()); await press(p, '#ask'); await p.waitForFunction(() => !window.__round.busy); await sleep(60); }
  for (let i = 0; i < 4 && (await state(p)).scr === 'discovery'; i++) { await dockOn(p); await sleep(80); } await until(p, 'framing');
  for (let i = 0; i < 40 && await has(p, '#deckTop'); i++) { await p.keyboard.press('1'); await sleep(20); }
  for (let i = 0; i < 3; i++) { const q = await p.$('#round [data-pin][aria-pressed="false"]'); if (q) await press(p, '[data-pin][aria-pressed="false"]'); }
  for (const k of ['problem', 'metric', 'base', 'target', 'how', 'g1', 'g2', 'assume', 'ins', 'outs']) await put(p, '#f_' + k, k === 'problem' ? X().replace(/\bmodel\b/g, 'queue') : X()); // a problem statement that names the technology is sent back, rightly
  for (let i = 0; i < 6 && (await state(p)).scr === 'framing'; i++) { if (!(await p.evaluate(() => document.querySelector('#round .rd-dock .btn').disabled))) await dockOn(p); await sleep(400); } await until(p, 'plan');
  await news(p); const t = await p.$$eval('#round [data-t]', l => l.map(b => b.dataset.t)); if (t.length) { await press(p, `[data-t="${t[1]}"]`); await press(p, `[data-t="${t[2]}"]`); }
  for (const k of ['slice', 'exit']) await put(p, '#f_' + k, X());
  for (const k of [0, 1]) { await put(p, `#pp${k}`, X()); await sleep(30); } await sleep(150); await news(p); await sleep(300); await news(p);
  if (await has(p, '#hitNone')) { await press(p, '#hitNone'); await sleep(80); } for (const k of [0, 1]) if (await has(p, `[data-size="${k}"] button`)) await press(p, `[data-size="${k}"] [data-v="3"]`);
  for (let i = 0; i < 8 && (await state(p)).scr === 'plan'; i++) {
    if (await has(p, '#pushAns')) { await put(p, '#pushAns', X3()); if (await has(p, '.stp-seg [data-v="later"]')) await press(p, '.stp-seg [data-v="later"]'); await press(p, '#pushSend'); } else { await news(p); if (await has(p, '#hitNone')) await press(p, '#hitNone'); await dockOn(p); } await sleep(150);
  } await until(p, 'design'); await news(p);
  for (const k of ['in', 'rules', 'model', 'person', 'out']) { await p.focus(`#round .bd-add.k-${k}`); await p.keyboard.press('Enter'); await p.waitForSelector('#round #bdT'); await p.keyboard.type(X()); await p.keyboard.press('Enter'); await sleep(30); }
  const N = (await state(p)).work.board.nodes; for (let i = 0; i + 1 < N.length; i++) { await p.focus(`#round [data-id="${N[i].id}"]`); await p.keyboard.press('c'); await p.focus(`#round [data-id="${N[i + 1].id}"]`); await p.keyboard.press('Enter'); }
  await fillAll(p, '[data-nv]'); await put(p, '#f_trade', X()); await news(p);
  if (await has(p, '#runTop:not([disabled])')) { const n = (await state(p)).work.runs.length; await press(p, '#runTop'); await p.waitForFunction(n => window.__round.R.work.runs.length > n, { timeout: 30000 }, n); await sleep(400); if (await has(p, '.stp-skip')) await press(p, '.stp-skip'); await sleep(1200); }
  for (let i = 0; i < 6 && (await state(p)).scr === 'design'; i++) { await news(p); await dockOn(p); await sleep(200); } await until(p, 'evals');
  await put(p, '#es0', X()); await put(p, '#es1', X()); await put(p, '[data-en="0"]', '200'); await put(p, '[data-en="1"]', '100'); await put(p, '#ev_from', X()); await press(p, '[data-g="people"]'); await put(p, '#ev_bar', X()); await put(p, '#ev_pct', '90'); await press(p, '#evRead [data-v="low"]'); await put(p, '#ev_after', X());
  await press(p, '#evGo'); await p.waitForSelector('#round #evCall', { timeout: 20000 }); await sleep(100); await press(p, '#evCall [data-v="hold"]'); await put(p, '#ev_why', X3()); await dockOn(p); await until(p, 'review');
  await p.waitForSelector('#round #pa0'); await fillAll(p, 'textarea'); await dockOn(p); await p.waitForSelector('#round .react.reply'); const sam = await text(p); await dockOn(p); await until(p, 'exec');
  for (let i = 0; i < 4 && await has(p, '#badAns'); i++) { await put(p, '#badAns', X3()); await press(p, '#badSend'); await sleep(400); }
  for (let i = 0; i < 6 && (await state(p)).scr === 'exec'; i++) { if (await has(p, '#xa')) await put(p, '#xa', X3()); await sleep(50); await dockOn(p); await sleep(400); }
  await p.waitForFunction(() => window.__round.R.scr !== 'exec', { timeout: 15000 });
  if ((await state(p)).scr === 'golive' && !MIX) { assert.match(await text(p), /Nothing to launch/, 'go-live has nothing to run'); await p.screenshot({ path: `tests/out/nonsense-${sid}-golive.png` }); }
  await goLive(p); const live = (await state(p)).live || null; for (let i = 0; i < 40 && (await state(p)).scr !== 'debrief'; i++) { if ((await state(p)).scr === 'selfgrade') await dockOn(p, 1); await sleep(250); } await until(p, 'debrief');
  await sleep(800); await p.screenshot({ path: `tests/out/nonsense-${sid}.png` }); const R = await state(p), pages = [];
  if (await p.evaluate(() => /Show phase scores/.test(document.querySelector('#round .rd-dock').textContent))) await dockOn(p); await sleep(200); await p.screenshot({ path: `tests/out/nonsense-${sid}-phases.png`, fullPage: true });
  pages.push(await text(p));
  if (await p.evaluate(() => /second draft/.test(document.querySelector('#round .rd-dock').textContent))) { await dockOn(p); await p.waitForSelector('#round #d2 textarea'); await fillAll(p, '#d2 textarea'); await dockOn(p); await sleep(300); pages.push(await text(p)); }
  for (let i = 0; i < 2; i++) { await dockOn(p); await sleep(200); } pages.push(await text(p)); const R2 = await state(p); await p.close();
  writeFileSync(`tests/out/nonsense-${sid}.txt`, [`SAM\n${sam}`, ...pages].join('\n\n=====\n\n')); return { sid, r: R.res, d2: R2.d2, live, R: R2 };
}
let bad = 0;
for (const sid of ids) {
  let o; try { o = await play(sid); } catch (e) { bad++; if (LAST) { await LAST.screenshot({ path: `tests/out/nonsense-${sid}-stuck.png` }).catch(() => {}); console.log(await text(LAST).then(t => t.slice(0, 1500)).catch(() => '')); } console.log(`FAIL ${sid}: ${e.stack}`); continue; }
  const { r } = o; console.log(sid.padEnd(16), JSON.stringify(r.fin), r.avg, r.verdict, 'draft', o.d2 && `${o.d2.k} ${o.d2.before} to ${o.d2.after}`, o.live ? `live ${o.live.title || (o.live.end && o.live.end.title) || ''}` : '');
  if (V) { console.log('  hands', Object.entries(r.hands || {}).map(([k, h]) => h && `${k} ${h.score} [${h.parts.map(x => x.join(':')).join(', ')}]`).join('\n        ')); console.log('  evals', (r.evalParts || []).map(x => `${x.ok ? 'Covered' : x.part ? 'Partly' : 'Missing'} ${x.label}`).join('; ')); console.log('  weak', JSON.stringify(r.weak)); }
  for (const [k, v] of Object.entries(r.fin)) if (v > TOP) { bad++; console.log(`FAIL ${sid}: ${k} scored ${v}`); }
  for (const [k, v] of Object.entries(r.weak || {})) if (v > TOP) { bad++; console.log(`FAIL ${sid}: the skill map gets ${v} for ${k}`); }
  if (!MIX) for (const x of r.evalParts || []) if (x.ok || x.part) { bad++; console.log(`FAIL ${sid}: the eval checklist ticks "${x.label}"`); }
  if (o.d2 && o.d2.after > TOP) { bad++; console.log(`FAIL ${sid}: a second draft of nonsense scored ${o.d2.after}`); }
}
await browser.close(); await site.close(); try { assert.deepEqual(errors, []); } catch (e) { bad++; console.log(e.message); }
console.log(bad ? `FAIL nonsense rounds: ${bad}` : `ok   nonsense rounds at ${ids.length} companies ${MIX ? 'stay under 2' : 'stay on the floor'}`); process.exit(bad ? 1 : 0);
