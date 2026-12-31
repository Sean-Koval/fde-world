// The game stays quick: opens the published build (npm run build:web) and times the opening and some fifty everyday actions,
// each against a limit about two and a half times what it takes today. The limits stretch on a slower computer (a short sum is
// timed first), so what fails here is the game getting slower, not the machine.
//   node tests/perf/speed.mjs [--no-build] [--dir=game/dist-web]
import { execSync } from 'node:child_process';
import { existsSync, mkdtempSync, readdirSync, rmSync, statSync, readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, longSession, open, timeActions, timeLoad } from '../../tools/perf/speed.mjs';
import { serve } from '../../tools/perf/serve.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const given = (process.argv.find(a => a.startsWith('--dir=')) || '').slice(6), keep = process.argv.includes('--no-build');
const dir = given ? path.resolve(given) : keep ? path.join(ROOT, 'game/dist-web') : mkdtempSync(path.join(os.tmpdir(), 'fde-web-'));
if (!keep && !given) execSync(`npx vite build game --outDir ${JSON.stringify(dir)} --emptyOutDir --logLevel error`, { cwd: ROOT, stdio: 'inherit', env: { ...process.env, FDE_WEB: '1' } });
let bad = 0; const check = (ok, t) => { console.log((ok ? 'ok   ' : 'FAIL ') + t); if (!ok) bad++; };

// ---- what has to arrive before the street shows
const page = readFileSync(path.join(dir, 'index.html'), 'utf8'), files = readdirSync(path.join(dir, 'assets')), size = (f) => statSync(path.join(dir, 'assets', f)).size, zip = (f) => gzipSync(readFileSync(path.join(dir, 'assets', f))).length;
const first = [...new Set([...page.matchAll(/(?:src|href)="\.\/assets\/([^"]+)"/g)].map(m => m[1]))], kb = Math.round(first.reduce((a, f) => a + zip(f), gzipSync(page).length) / 1024);
check(files.length < 200, `the published page is ${files.length + 1} files (the host takes 256)`);
check(kb < 850, `the code and styles the first street needs: ${kb} KB on the wire (limit 850)`);
check(!first.some(f => /companies|scenarios|round-|Zone|Office|words/.test(f)), 'company text, the round, insides and side areas are not fetched before the street');
check(files.filter(f => /^ground_/.test(f)).length === 8 && files.filter(f => /^ground_/.test(f)).every(f => size(f) < 900e3), 'both streets are painted ahead of time, in four seasons');

// ---- how long it takes. REF: the sum below on the computer the limits were set on.
const REF = 320, sum = () => { const t = performance.now(); let x = 0; for (let i = 0; i < 6e7; i++) x = (x * 31 + i) | 0; return performance.now() - t + (x === 1 ? 1 : 0); };
const busy = Math.max(1, os.loadavg()[0] / (os.cpus().length * 0.6));   // other work on this computer at the same time
sum(); const pace = Math.max(1, sum() / REF); const slow = Math.min(5, pace * busy); console.log(`this computer: limits x${slow.toFixed(2)}`);
const LOAD = { first: { screen: 350, walk: 2800, clear: 3300, all: 3800 }, again: { screen: 350, walk: 2300, clear: 2900, all: 3300 } };
const LIMIT = [[/^enter a company/, 1400], [/^back out/, 1000], [/^into |^out of /, 1500], [/^tram/, 3200], [/sharp/, 600], [/./, 280]];
const site = await serve(dir), browser = await launch(), errors = [];
try {
  const l = await timeLoad(browser, site.url, { errors });
  for (const w of ['first', 'again']) for (const [k, t] of [['screen', 'something on screen'], ['walk', 'the town, ready to walk'], ['clear', 'nothing over it'], ['all', 'everything answers']]) check(l[w][k] <= LOAD[w][k] * slow, `${w === 'first' ? 'first visit' : 'next visit'}: ${t} after ${l[w][k]} ms (limit ${Math.round(LOAD[w][k] * slow)})`);
  const p = await open(browser, site.url, { errors }); await p.go(); const acts = await timeActions(p.page);
  const again = acts.filter(a => !a.ok || a.ms > LIMIT.find(([re]) => re.test(a.name))[1] * slow).map(a => a.name);
  // a single slow one may be the machine catching its breath: the whole list is walked once more for those
  const second = again.length ? await (async () => { const q = await open(browser, site.url, { errors }); await q.go(); return timeActions(q.page); })() : [];
  for (const a of acts) { const lim = LIMIT.find(([re]) => re.test(a.name))[1] * slow, b = second.find(x => x.name === a.name), best = b && b.ok && (!a.ok || b.ms < a.ms) ? b : a; check(best.ok && best.ms <= lim, `${a.name}: ${best.ms} ms${best.ok ? '' : ', never came'} (limit ${Math.round(lim)})`); }
  check(!(await p.page.evaluate(() => window.__world.aheadNow().some(x => x.state === 'done' && !x.pictures))), 'the places near you were painted ahead by the worker');
  // ---- what is kept: a long session must stop growing
  const q = await open(browser, site.url, { errors }); await q.go(); await new Promise(r => setTimeout(r, 4000));
  const laps = await longSession(q.page), a = laps[1], z = laps.at(-1); console.log('after each lap of five companies and four side areas:', JSON.stringify(laps));
  check(z.met <= 45, `people met inside companies are let go again: ${z.met} kept (limit 45)`);
  check(z.mpx < 40 && z.pictures < 1100, `pictures in memory: ${z.pictures}, ${z.mpx} million pixels (limits 1100, 40)`);
  check(z.mb - a.mb < 6, `memory from lap 2 to lap ${laps.length}: ${a.mb} to ${z.mb} MB (limit 6 more)`);
  const spare = await q.page.evaluate(() => { const r = window.__world.game.renderer; return [r.maskTarget, r.maskSource].map(t => t?.width || 0); });
  check(spare.every(w => w <= 1), 'no picture the size of the window is kept for masks nobody uses');
  // ---- the one-file page (npm run build), when it has been built: what the preview is made of
  const one = path.join(ROOT, 'game/dist/index.html');
  if (!given && existsSync(one)) {
    await p.ctx.close(); await q.ctx.close(); // two games going on behind it would be timed too
    const text = readFileSync(one, 'utf8'), mb = statSync(one).size / 1e6;
    check(mb < 14, `the one-file page is ${mb.toFixed(1)} MB (limit 14)`);
    check(text.indexOf('id="boot-msg"') > 0 && text.indexOf('id="boot-msg"') < text.indexOf('<script type="module"'), 'its start picture comes before its script, so it shows while the rest arrives');
    const own = await serve(path.dirname(one)), o = await open(browser, own.url, { errors }), l1 = await o.go();
    check(l1.walk <= 5000 * slow, `one-file page: the town after ${l1.walk} ms (limit ${Math.round(5000 * slow)})`);
    const ready = await o.page.waitForFunction(() => window.__world.aheadNow().some(x => x.state === 'done' && x.pictures), { timeout: 40000, polling: 200 }).then(() => true, () => false);
    check(ready, 'its packed worker paints the places near you ahead of time'); own.close(); await o.ctx.close();
  }
  check(!errors.length, `no errors in the page ${errors.slice(0, 3).join(' | ')}`);
} finally { await browser.close(); site.close(); if (!keep && !given) rmSync(dir, { recursive: true, force: true }); }
console.log(bad ? `\nspeed: ${bad} check(s) failed` : '\nspeed: all checks passed'); process.exit(bad ? 1 : 0);
