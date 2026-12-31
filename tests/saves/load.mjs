// Old saves still load: each fixture is a real save from an earlier build, kept at every step of a round (make.mjs).
// For each one the current build must open, offer the round, resume on the same step with every word the player wrote,
// survive a second reload, and log no error. A closed round must still be in the history.
//   node tests/saves/load.mjs [--no-build] [--dist=DIR]
import puppeteer from 'puppeteer';
import { execSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { serveFile } from '../serve.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.resolve(HERE, '../..');
const dist = (process.argv.find(a => a.startsWith('--dist=')) || '--dist=' + path.join(ROOT, 'game/dist')).slice(7);
if (!process.argv.includes('--no-build') && !process.argv.some(a => a.startsWith('--dist='))) execSync('npx vite build game --logLevel warn', { cwd: ROOT, stdio: 'inherit' });
const site = await serveFile(path.join(path.resolve(dist), 'index.html'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0; const check = (ok, m) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${m}`); if (!ok) fails++; };
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const long = (o, out = []) => { if (typeof o === 'string') { if (o.length >= 25) out.push(o); } else if (o && typeof o === 'object') for (const v of Object.values(o)) long(v, out); return out; };

async function one(label, step, save) {
  const ctx = await browser.createBrowserContext(), page = await ctx.newPage(), errors = [];
  await page.setViewport({ width: 1100, height: 760 });
  await page.setRequestInterception(true);
  page.on('request', r => (site.allows(r.url()) || /^(data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' })));
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/net::|Failed to load resource/.test(m.text())) errors.push(m.text()); });
  const seed = await page.evaluateOnNewDocument(s => { localStorage.clear(); for (const [k, v] of Object.entries(s)) localStorage.setItem(k, v); }, save);
  const ready = () => page.waitForFunction(() => window.__round && window.__bus && window.__world?.city?.player, { timeout: 40000 });
  await page.goto(site.url, { waitUntil: 'load' }); await page.removeScriptToEvaluateOnNewDocument(seed.identifier); await ready(); await sleep(700);
  const was = save['fdeg2.round'] ? JSON.parse(save['fdeg2.round']) : null, pro = JSON.parse(save['fdeg2.pro']);
  const now = await page.evaluate(() => JSON.parse(localStorage.getItem('fdeg2.pro') || '{}'));
  check((now.hist || []).length === pro.hist.length && now.tier >= pro.tier, `${label} ${step}: history and tier kept (${(now.hist || []).length} rounds, tier ${now.tier})`);
  if (was) for (const again of [false, true]) {
    if (again) { await page.reload({ waitUntil: 'load' }); await ready(); await sleep(700); }
    const offered = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].find(b => /^\s*Resume/i.test(b.textContent) && b.offsetParent); const q = b && b.getBoundingClientRect(), seen = !!q && q.top >= 0 && q.bottom <= innerHeight && q.left >= 0 && q.right <= innerWidth; if (b) b.click(); return seen; }); // offered means on screen, not only in the page
    const R = await page.waitForFunction(() => window.__round.R && window.__round.R.scr && window.__round.R, { timeout: 40000, polling: 200 }).then(h => h.jsonValue()).catch(() => null);
    const words = long(Object.fromEntries(Object.entries(was).filter(([k]) => k !== 'sid'))), kept = JSON.stringify(R || {});
    const lost = words.filter(w => !kept.includes(JSON.stringify(w).slice(1, -1)));
    check(offered && R && R.scr === was.scr && !lost.length, `${label} ${step}${again ? ', reloaded again' : ''}: offered, resumed on ${R && R.scr} (was ${was.scr}), ${words.length - lost.length}/${words.length} texts kept${lost.length ? ', lost: ' + lost[0].slice(0, 60) : ''}`);
  }
  check(!errors.length, `${label} ${step}: no errors${errors.length ? ' (' + errors[0].slice(0, 200) + ')' : ''}`);
  await ctx.close();
}
const jobs = [];
for (const f of readdirSync(HERE).filter(f => f.endsWith('.json'))) for (const [step, save] of Object.entries(JSON.parse(readFileSync(path.join(HERE, f), 'utf8')))) jobs.push([f.replace('.json', ''), step, save]);
await Promise.all([0, 1, 2].map(async () => { while (jobs.length) { const j = jobs.shift(); await one(...j).catch(e => check(false, `${j[0]} ${j[1]}: ${e.message}`)); } }));
await browser.close(); await site.close();
console.log(fails ? `${fails} save check(s) failed` : 'old saves load');
process.exit(fails ? 1 : 0);
