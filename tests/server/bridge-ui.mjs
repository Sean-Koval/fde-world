// The built game served by the local bridge, with a fake CLI behind it, in headless Chrome:
//  - claude-code: a question goes referee -> voice through the bridge and the log says it was played by the model
//  - antigravity: questions stay scripted (no bridge call), the grader runs through the bridge once per round
//   node tests/server/bridge-ui.mjs [--no-build]
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import os from 'node:os';
import { createBridge } from '../../server/play.mjs';
import { seedFirstLoad } from '../seed.mjs';
import { BOILER } from '../round/grading.cases.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIST_DIR = process.argv.includes('--no-build') ? path.join(ROOT, 'game/dist') : path.join(os.tmpdir(), 'fde-bridge-dist');
const DIST = path.join(DIST_DIR, 'index.html');
if (!process.argv.includes('--no-build') || !existsSync(DIST)) execSync(`npx vite build game --outDir ${JSON.stringify(DIST_DIR)} --emptyOutDir --logLevel warn`, { cwd: ROOT, stdio: 'inherit' });

let failed = false;
const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) failed = true; };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const errors = [];

async function open(browser, url, label) {
  const page = await browser.newPage();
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
  const unseed = await seedFirstLoad(page, () => { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'claude', fast: true, testing: true })); });
  await page.goto(url, { waitUntil: 'load' }); await unseed();
  await page.waitForFunction(() => window.__round && window.__bus, { timeout: 20000 });
  await sleep(300);
  return page;
}
const waitScr = (page, scr, t = 15000) => page.waitForFunction(s => window.__round.R && window.__round.R.scr === s, { timeout: t }, scr);
const dock = (page, i = 0) => page.evaluate(i => { const b = document.querySelectorAll('#round .rd-dock .btn')[i]; if (!b) throw new Error('no dock button'); b.click(); }, i);

async function askOne(page, sid) {
  await page.evaluate(sid => window.__bus.emit('world:enter', { scenarioId: sid }), sid);
  await waitScr(page, 'brief'); await dock(page, 0); await waitScr(page, 'discovery');
  const who = await page.evaluate(() => window.__round.sc.cast[0].id);
  await page.evaluate(w => document.querySelector(`#round .chip[data-id="${w}"]`).click(), who);
  await page.waitForSelector('#round #q');
  await page.evaluate(() => { const q = document.querySelector('#round #q'); q.value = 'What happens on a normal day for your team?'; q.dispatchEvent(new Event('input', { bubbles: true })); });
  await page.focus('#round #q'); await page.keyboard.press('Enter');
  await page.waitForFunction(() => !window.__round.busy && window.__round.R.log.length > 0, { timeout: 20000 });
  return page.evaluate(() => window.__round.R.log[0]);
}
async function judge(page) {
  await page.evaluate(B => { const C = window.__round, R = C.R; R.found = C.sc.facts.map(f => f.id); R.problem = { ...B.problem }; R.plan = { parts: [...B.plan.parts], st: [...B.plan.st], slice: B.plan.slice, exit: B.plan.exit }; R.design = { ...B.design }; R.probes = ['q1', 'q2']; R.probeAns = [B.probe, B.probe]; R.judgeCall = B.judgeCall; R.exec = B.exec; C.go('judging'); }, BOILER);
  // the verdict comes back, then the company's eight weeks of go-live, which this test skips
  await page.waitForFunction(() => ['golive', 'debrief'].includes(window.__round.R.scr), { timeout: 30000 });
  if (await page.evaluate(() => window.__round.R.scr) === 'golive') await dock(page, 1);
  await waitScr(page, 'debrief', 30000);
  return page.evaluate(() => window.__round.R.res);
}

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
try {
  // Claude Code behind the bridge (fake CLI).
  const calls = [];
  const runFn = async (kind, prompt, o) => {
    calls.push({ kind, json: o.json, ref: /Reply with JSON only: \{"earn"/.test(prompt), grader: /hiring committee|rubric/i.test(prompt) });
    if (o.json && /Reply with JSON only: \{"earn"/.test(prompt)) return { json: { earn: null, pitch: false, broad: true, redirect: null }, text: '' };
    if (o.json) return { json: null, text: '{}' };
    return { text: 'Fake voice: we mostly chase paperwork.' };
  };
  const b = createBridge({ backend: 'claude-code', dist: DIST, runFn, quiet: true });
  const url = await b.listen(0);
  const page = await open(browser, url, 'claude-code');
  const l = await askOne(page, 'ins-claims-00');
  check(l.src === 'claude' && /Fake voice/.test(l.a), `question played through the bridge (src ${l.src}: "${String(l.a).slice(0, 40)}")`);
  check(calls.filter(c => c.ref).length === 1 && calls.filter(c => !c.json).length === 1 && calls.every(c => c.kind === 'claude-code'), `referee then voice, both on Claude Code (${calls.length} calls)`);
  await page.close(); await b.close();

  // Antigravity: grader only.
  const agCalls = [];
  const agRun = async (kind, prompt, o) => { agCalls.push({ kind, json: o.json }); return { json: null, text: '{}' }; };
  const ag = createBridge({ backend: 'antigravity', dist: DIST, runFn: agRun, quiet: true });
  const agUrl = await ag.listen(0);
  const p2 = await open(browser, agUrl, 'antigravity');
  const l2 = await askOne(p2, 'ins-claims-00');
  check(l2.src === 'script' && agCalls.length === 0, 'Antigravity: questions answered by the scripted referee, no CLI call');
  const res = await judge(p2);
  check(!!res && agCalls.length === 1 && agCalls[0].json === true, `Antigravity: one grader call for the round (${agCalls.length})`);
  await p2.close(); await ag.close();
} catch (e) { console.error(e); failed = true; }
finally { await browser.close(); }
const real = errors.filter(e => !/favicon/.test(e));
check(!real.length, `no page errors${real.length ? ': ' + real.slice(0, 5).join(' | ') : ''}`);
console.log(failed ? '\nbridge page tests FAILED' : '\nbridge page tests passed');
process.exit(failed ? 1 : 0);
