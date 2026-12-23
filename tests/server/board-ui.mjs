// The game page with the team board, in headless Chrome:
//  - served by the team server (hosted, AUTH=dev) with the public build: the page holds no facts or answer keys; a
//    round's question goes to the server's referee, facts arrive one by one, the round is scored by the server, it
//    lands on the ranked board, and the full scenario arrives only with the debrief
//  - served by the local bridge with --server (Practice setting): the finished round uploads through the bridge
//    and lands on the self-reported board with the backend that played it
//   node tests/server/board-ui.mjs [--no-build]
import puppeteer from 'puppeteer';
import http from 'node:http';
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';
import { createBridge } from '../../server/play.mjs';
import { createApp } from '../../server/app.mjs';
import { MemoryStore } from '../../server/lib/store.mjs';
import { makeAuth } from '../../server/lib/auth.mjs';
import { loadScenarios } from '../../server/lib/rounds.mjs';
import { makeGateway } from '../../server/lib/gateway.mjs';
import { seedFirstLoad } from '../seed.mjs';
import { BOILER } from '../round/grading.cases.mjs';
import { lockProblem } from '../round/steps-ui.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST_DIR = path.join(os.tmpdir(), 'fde-board-dist');
const DIST = path.join(DIST_DIR, 'index.html');
const PUB_DIR = path.join(os.tmpdir(), 'fde-board-dist-public'), PUB = path.join(PUB_DIR, 'index.html');
if (!process.argv.includes('--no-build') || !existsSync(DIST)) execSync(`npx vite build game --outDir ${JSON.stringify(DIST_DIR)} --emptyOutDir --logLevel warn`, { cwd: ROOT, stdio: 'inherit' });
if (!process.argv.includes('--no-build') || !existsSync(PUB)) execSync(`npx vite build game --outDir ${JSON.stringify(PUB_DIR)} --emptyOutDir --logLevel warn`, { cwd: ROOT, stdio: 'inherit', env: Object.assign({}, process.env, { FDE_PUBLIC: '1' }) });

let failed = false;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed = true; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const errors = [];

async function open(browser, url, label, settings, ctx = null) {
  const page = await (ctx || browser).newPage();
  await page.setViewport({ width: 1280, height: 800 });
  await page.setRequestInterception(true);
  page.on('request', req => {
    const u = req.url();
    if (u.startsWith(url) || u.startsWith('data:') || u.startsWith('blob:')) return req.continue();
    if (u.includes('fonts.googleapis.com')) return req.respond({ status: 200, contentType: 'text/css', body: '' });
    if (u.includes('fonts.gstatic.com')) return req.respond({ status: 200, contentType: 'font/woff2', body: '' });
    errors.push(`[${label}] external request ${u}`); return req.abort();
  });
  page.on('console', m => { if (m.type() === 'error') errors.push(`[${label}] ${m.text()}`); });
  page.on('pageerror', e => errors.push(`[${label}] ${e.message}`));
  const unseed = await seedFirstLoad(page, s => { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify(s)); }, settings);
  await page.goto(url, { waitUntil: 'load' }); await unseed();
  await page.waitForFunction(() => window.__round && window.__bus, { timeout: 20000 });
  await sleep(300);
  return page;
}
const waitScr = (page, scr, t = 15000) => page.waitForFunction(s => window.__round.R && window.__round.R.scr === s, { timeout: t }, scr);
const dock = (page, i = 0) => page.evaluate(i => { const b = document.querySelectorAll('#round .rd-dock .btn')[i]; if (!b) throw new Error('no dock button'); b.click(); }, i);
async function askFirst(page, sid, q) {
  await page.evaluate(sid => window.__bus.emit('world:enter', { scenarioId: sid }), sid);
  await waitScr(page, 'brief'); await dock(page, 0); await waitScr(page, 'discovery');
  const who = await page.evaluate(() => window.__round.sc.cast[0].id);
  await page.evaluate(w => document.querySelector(`#round .chip[data-id="${w}"]`).click(), who);
  await page.waitForSelector('#round #q');
  await page.evaluate(q => { const el = document.querySelector('#round #q'); el.value = q; el.dispatchEvent(new Event('input', { bubbles: true })); }, q);
  await page.focus('#round #q'); await page.keyboard.press('Enter');
  await page.waitForFunction(() => !window.__round.busy && window.__round.R.log.length > 0, { timeout: 20000 });
  return page.evaluate(() => ({ log: window.__round.R.log[0], srv: window.__round.R.srv, budget: window.__round.R.budget, pack: window.__round.sc.pack, facts: (window.__round.sc.facts || []).length, key: !!window.__round.sc.answer_key }));
}
async function finish(page) {
  await page.evaluate(B => { const C = window.__round, R = C.R; R.problem = { ...B.problem }; R.plan = { parts: [...B.plan.parts], st: [...B.plan.st], slice: B.plan.slice, exit: B.plan.exit }; R.design = { ...B.design }; R.probes = ['q1', 'q2']; R.probeAns = [B.probe, B.probe]; R.judgeCall = B.judgeCall; R.exec = B.exec; C.go('judging'); }, BOILER);
  // the verdict comes back, then the company's eight weeks of go-live, which this test skips
  await page.waitForFunction(() => ['golive', 'debrief'].includes(window.__round.R.scr), { timeout: 30000 });
  if (await page.evaluate(() => window.__round.R.scr) === 'golive') await dock(page, 1);
  await waitScr(page, 'debrief', 30000);
  const r = await page.evaluate(() => ({ res: window.__round.R.res, srv: window.__round.R.srv, full: !!(window.__round.sc.answer_key && window.__round.sc.facts.length > 3) }));
  await page.evaluate(() => window.__round.closeRound());
  return r;
}
const listen = srv => new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv.address().port)));

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
try {
  const scenarios = loadScenarios();
  const store = new MemoryStore('');
  const app = createApp({ store, auth: makeAuth({ mode: 'dev', store }), scenarios, dist: PUB, boardTitle: 'Test board' });
  // The public build carries no fact text or answer key.
  const pub = readFileSync(PUB, 'utf8'), anySc = scenarios.get('ins-claims-00');
  check(!anySc.facts.some(f => pub.includes(f.text.slice(0, 60))) && !pub.includes(anySc.samples.exec.slice(0, 50)), 'public build holds no fact text or sample answers');
  const webSrv = http.createServer(app('web')), upSrv = http.createServer(app('upload'));
  const W = await listen(webSrv), U = await listen(upSrv);

  // Hosted page, ranked round.
  const page = await open(browser, `http://127.0.0.1:${W}/`, 'hosted', { mode: 'scripted', fast: true, testing: true });
  const menu = await page.evaluate(() => { window.__round.menu(); return document.body.innerText; });
  check(/Team server/.test(menu) && /Ranked/.test(menu), 'settings show the team server ranked/practice switch');
  await page.evaluate(() => window.__round.closeSheet && window.__round.closeSheet());
  const a = await askFirst(page, 'ins-claims-00', 'How many claims emails come in on a normal day?');
  check(!!(a.srv && a.srv.id) && a.log.src === 'server', `ranked round: the question went to the server's referee (src ${a.log.src})`);
  check(a.pack === 'round' && !a.key && a.facts <= 2, `the page holds the round pack and only the facts it earned (${a.facts})`);
  // A hint comes from the server (the page has no fact sheet to pick one from).
  const hb = await page.evaluate(() => { const b = document.querySelector('#round #hint'); if (!b || b.disabled) return false; b.click(); return true; });
  if (hb) await page.waitForFunction(() => (window.__round.R.hints || []).length === 1, { timeout: 10000 }).catch(() => null);
  const hs = await page.evaluate(() => ({ n: (window.__round.R.hints || []).length, left: window.__round.R.srv.hintLeft }));
  check(hb && hs.n === 1 && typeof hs.left === 'number', `a hint from the server (${hs.n} taken, ${hs.left} targets left)`);
  // The problem card's reaction comes from the server too.
  await page.evaluate(B => { const C = window.__round; C.R.problem = { ...B.problem }; C.go('framing'); }, BOILER);
  await page.waitForSelector('#round .rd-dock .btn');
  await lockProblem(page).catch(e => check(false, `the problem card locks in a server round (${e.message.slice(0, 160)})`));
  await page.waitForFunction(() => window.__round.R.scr === 'plan' && window.__round.R.reacts && window.__round.R.reacts.problem, { timeout: 15000 }).catch(() => null);
  const pr = await page.evaluate(() => window.__round.R.reacts && window.__round.R.reacts.problem);
  check(!!(pr && pr.line), `the problem card's reaction came back from the server (${pr && pr.tone})`);
  // The hands-on steps ask the server too: the page holds no cheats, cases or results to work them out from.
  const tried = await page.evaluate(() => window.__round.R.work.metric);
  check(tried.tries >= 1 && tried.seen.length === 3, `three people tried to cheat the number, from the server (${tried.seen && tried.seen.length})`);
  await page.evaluate(() => { const C = window.__round; Object.assign(C.R.work.board, { n: 3, nodes: [{ id: 'n1', k: 'in', t: 'Claims email arrives' }, { id: 'n2', k: 'step', who: 'person', t: 'An adjuster reads every email and answers it' }, { id: 'n3', k: 'out', t: 'Reply to the customer' }], edges: [{ id: 'e1', a: 'n1', b: 'n2' }, { id: 'e2', a: 'n2', b: 'n3' }] }); C.go('design'); });
  await page.waitForSelector('#round #runTop:not([disabled])', { timeout: 10000 }).catch(() => null); await page.evaluate(() => { const b = document.querySelector('#round #runTop'); b && b.click(); });
  await page.waitForFunction(() => window.__round.R.work.runs.length === 1, { timeout: 15000 }).catch(() => null);
  const ran = await page.evaluate(() => window.__round.R.work.runs[0]);
  check(!!(ran && ran.cases.length >= 1 && ran.cases.every(c => typeof c.ok === 'boolean')), `the board ran the server's cases (${ran && ran.cases.length})`);
  await page.evaluate(() => { const C = window.__round; Object.assign(C.R.work.evals, { slices: [{ t: 'Everyday emails', n: 100 }, { t: 'Angry emails', n: 60 }], from: 'two adjusters', grader: 'people', bar: { t: 'right answers', pct: 90 }, read: 'low' }); C.go('evals'); });
  await page.waitForSelector('#round #evGo:not([disabled])', { timeout: 10000 }).catch(() => null); await page.evaluate(() => { const b = document.querySelector('#round #evGo'); b && b.click(); });
  await page.waitForFunction(() => window.__round.R.work.evals.result, { timeout: 15000 }).catch(() => null);
  const ev = await page.evaluate(() => window.__round.R.work.evals.result);
  check(!!(ev && ev.rows.length === 2 && ev.rows.every(r => r.ok <= r.n)), `version one ran on the player's set, on the server (${ev && ev.rows.map(r => r.ok).join(', ')})`);
  const live = await store.getRanked(a.srv.id);
  check(live && live.state.log.filter(l => l.q).length === 1 && (live.state.hints || []).length === 1, 'the server keeps the question log and the hints taken');
  const f = await finish(page);
  check(f.srv && f.srv.done && f.res && typeof f.res.avg === 'number', `the server scored the round (${f.res && f.res.verdict})`);
  check(f.full, 'the full scenario arrived with the debrief');
  await sleep(300);
  const ranked = await store.board({ board: 'ranked' });
  check(ranked.length === 1 && ranked[0].user === 'dev@localhost' && Math.abs(ranked[0].avg - f.res.avg) < 0.01, 'the round is on the ranked board with the same score');
  check((await store.board({ board: 'self_reported' })).length === 0, 'a ranked round is not uploaded again as self-reported');
  // Cloud save: the finished round reaches the server a few seconds later...
  await page.waitForFunction(() => { try { return !JSON.parse(localStorage.getItem('fdeg2.sync') || '{}').dirty; } catch (e) { return false; } }, { timeout: 15000 }).catch(() => null);
  const cs = await store.getSave('dev@localhost');
  const histA = await page.evaluate(() => JSON.parse(localStorage.getItem('fdeg2.pro') || '{}').hist || []);
  check(cs && cs.data.pro && cs.data.pro.hist.length === histA.length && histA.length >= 1, `the finished round is in the cloud save (rev ${cs && cs.rev}, ${histA.length} rounds)`);
  await page.close();
  // ...and another computer (a fresh browser profile) opens with it.
  const ctx2 = await browser.createBrowserContext();
  const other = await open(browser, `http://127.0.0.1:${W}/`, 'hosted-other', { mode: 'scripted', fast: true, testing: true }, ctx2);
  await sleep(800);
  const histB = await other.evaluate(() => JSON.parse(localStorage.getItem('fdeg2.pro') || '{}').hist || []);
  check(histB.length === histA.length, `another computer loads the save from the team server (${histB.length} rounds)`);
  const said = await other.waitForFunction(() => /Loaded your save from the team server/.test(document.body.innerText), { timeout: 8000 }).then(() => true).catch(() => false);
  check(said, 'and says it loaded the save');
  await other.close(); await ctx2.close();

  // Board page renders the ranked row.
  const bp2 = await browser.newPage();
  await bp2.goto(`http://127.0.0.1:${W}/board`, { waitUntil: 'load' });
  await bp2.waitForFunction(() => document.querySelector('#rows') && !/Loading/.test(document.querySelector('#rows').innerText), { timeout: 10000 });
  const bt = await bp2.evaluate(() => document.body.innerText);
  check(/dev/.test(bt) && /Make an upload token/.test(bt), 'board page lists the round and offers an upload token');
  await bp2.close();

  // Local bridge with --server, Practice setting: upload after the round.
  const tok = await store.createToken('ana@example.com', 'laptop');
  const b = createBridge({ backend: 'codex', model: 'gpt-x', dist: PUB, quiet: true, runFn: async () => ({ text: 'ok' }), board: { url: `http://127.0.0.1:${U}`, token: tok.token } });
  const bu = await b.listen(0);
  const p2 = await open(browser, bu, 'bridge', { mode: 'scripted', fast: true, testing: true, ranked: false });
  const a2 = await askFirst(p2, 'ins-claims-00', 'How many claims emails come in on a normal day?');
  check(!a2.srv && a2.log.src === 'script' && a2.key, 'Practice setting: the bridge fetched the full scenario and the round plays locally');
  check(await store.hasSeen('ana@example.com', 'ins-claims-00'), 'opening the full scenario marks it seen for that player');
  await finish(p2);
  await p2.waitForFunction(() => [...document.querySelectorAll('.rd-toast, .toast, [class*=toast]')].some(t => /Uploaded to the team board/.test(t.textContent)), { timeout: 10000 }).catch(() => null);
  await sleep(500);
  const self = await store.board({ board: 'self_reported' });
  const mine = await store.myRounds('ana@example.com');
  check(self.length === 1 && mine[0] && mine[0].backend === 'codex' && mine[0].model === 'gpt-x', 'the finished round uploaded through the bridge as self-reported, with the CLI that played it');
  await p2.close(); await b.close();

  // Hosted with models: a ranked round's question is judged by the server and voiced through the server's gateway.
  const gw = makeGateway({ label: 'Claude on Google Cloud', providers: { v: { kind: 'vertex-claude', project: 'p' } }, roles: { voice: [{ provider: 'v', model: 'claude-haiku-5-5' }] } },
    { env: { GOOGLE_ACCESS_TOKEN: 't' }, log: () => {}, fetchFn: async () => ({ ok: true, status: 200, text: async () => JSON.stringify({ content: [{ type: 'text', text: 'Gateway voice: about forty a day.' }], usage: {} }) }) });
  const store3 = new MemoryStore('');
  const app3 = createApp({ store: store3, auth: makeAuth({ mode: 'dev', store: store3 }), scenarios, dist: PUB, gateway: gw, boardTitle: 'Test board' });
  const srv3 = http.createServer(app3('web')); const W3 = await listen(srv3);
  const p3 = await open(browser, `http://127.0.0.1:${W3}/`, 'hosted-models', { mode: 'claude', fast: true, testing: true });
  const a3 = await askFirst(p3, 'ins-claims-00', 'What does a normal week look like for you?');
  check(a3.srv && a3.srv.id && a3.log.src === 'claude' && /Gateway voice/.test(a3.log.a), `hosted with models: server referee, gateway voice (src ${a3.log.src}, ${a3.log.kind})`);
  await p3.close(); await new Promise(r => srv3.close(r));
  await new Promise(r => webSrv.close(r)); await new Promise(r => upSrv.close(r));
} catch (e) { console.error(e); failed = true; }
finally { await browser.close(); }
const real = errors.filter(e => !/favicon|401/.test(e));
check(!real.length, `no page errors${real.length ? ': ' + real.slice(0, 5).join(' | ') : ''}`);
console.log(failed ? '\nboard page tests FAILED' : '\nboard page tests passed');
process.exit(failed ? 1 : 0);
