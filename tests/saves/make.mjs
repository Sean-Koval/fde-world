// Makes the old-save fixtures: plays a scripted round in a built page and keeps localStorage at every step.
// Run once against the build whose saves must keep loading (the fixtures here came from cc00938), not against new code.
//   node tests/saves/make.mjs --dist=DIR --id=fs-onboard-01 --name=cc00938
import puppeteer from 'puppeteer';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { serveFile } from '../serve.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || `--${k}=${d}`).slice(k.length + 3);
const ID = arg('id', 'fs-onboard-01'), NAME = arg('name', 'cc00938');
const sc = JSON.parse(readFileSync(path.join(HERE, '../../game/src/data/scenarios.json'), 'utf8')).scenarios.find(s => s.id === ID);
const site = await serveFile(path.resolve(arg('dist', 'game/dist'), 'index.html'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--disable-dev-shm-usage', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 800 });
await page.setRequestInterception(true);
page.on('request', r => (site.allows(r.url()) || /^(data|blob):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' })));
await page.goto(site.url, { waitUntil: 'load' });
await page.evaluate(() => { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', fast: true, curveT2: true, testing: true })); localStorage.setItem('fdeg2.pro', JSON.stringify({ tier: 5, hist: [], seen: true })); });
await page.reload({ waitUntil: 'load' });
await page.waitForFunction(() => window.__round && window.__bus && window.__world?.city?.player, { timeout: 30000 });
const ev = (f, ...a) => page.evaluate(f, ...a), out = {};
const dock = (i = 0) => ev(i => { const b = document.querySelectorAll('#round .rd-dock .btn')[i]; if (!b || b.disabled) throw new Error('dock ' + i + ' ' + (b && b.textContent)); b.click(); }, i);
const click = s => ev(s => { const b = document.querySelector('#round ' + s); if (!b) throw new Error('missing ' + s); b.click(); }, s);
const set = (s, v) => ev((s, v) => { const t = document.querySelector('#round ' + s); if (!t) throw new Error('missing ' + s); t.value = v; t.dispatchEvent(new Event('input', { bubbles: true })); }, s, v);
const scr = s => page.waitForFunction(s => window.__round.R?.scr === s, { timeout: 20000 }, s);
const letters = async () => { for (let i = 0; i < 4; i++) { const b = await page.waitForSelector('#round #gotit:not([disabled]), #round #newsok:not([disabled])', { timeout: 1200 }).catch(() => null); if (!b) return; await b.evaluate(x => x.click()); await sleep(100); } };
const keep = async step => { await sleep(900); out[step] = await ev(() => Object.fromEntries(Object.keys(localStorage).filter(k => k.startsWith('fdeg')).map(k => [k, localStorage.getItem(k)]))); console.log('kept', step, (out[step]['fdeg2.round'] || '').length); };

await ev(id => window.__bus.emit('world:enter', { scenarioId: id }), ID); await scr('brief'); await dock(0); await scr('discovery');
for (const st of sc.discovery.ideal_path.slice(0, 5)) {
  await click(`.chip[data-id="${st.to}"]`); await page.waitForSelector('#round #q'); const n = await ev(() => window.__round.R.log.length);
  await set('#q', st.q); await page.focus('#round #q'); await page.keyboard.press('Enter'); await page.waitForFunction(n => !window.__round.busy && window.__round.R.log.length > n, { timeout: 20000 }, n);
}
await keep('discovery');
await dock(0); await sleep(150); if ((await ev(() => window.__round.R.scr)) === 'discovery') await dock(0);
await scr('framing'); await click('[data-fill="strong"]'); await keep('framing');
await dock(0); await scr('plan'); await letters(); await click('[data-fill="strong"]'); await letters(); await keep('plan');
await dock(0); await sleep(300);
if (await page.$('#round #pushAns')) { await set('#pushAns', sc.scope_push.good_hold); await click('#pushSend'); }
await scr('design'); await letters(); await click('[data-fill="strong"]'); await letters(); await keep('design');
await dock(0); await scr('review'); await letters(); await page.waitForSelector('#round [data-a="0"]', { timeout: 20000 });
await set('[data-a="0"]', 'Rules check every field and a person reviews anything the model is unsure of.'); await set('[data-a="1"]', 'We compare the grader with two reviewers on 100 labelled cases first.');
if (await page.$('#round #jca')) await click('[data-jfill="strong"]');
await keep('review');
await dock(0); await sleep(300); await dock(0); await scr('exec');
if (sc.bad_news) { await page.waitForSelector('#round #badAns'); await set('#badAns', sc.bad_news.good_note); await click('#badSend'); await page.waitForSelector('#round #smS'); }
await click('#smS'); await keep('exec');
await dock(0); await page.waitForFunction(() => ['selfgrade', 'debrief'].includes(window.__round.R.scr), { timeout: 20000 });
if ((await ev(() => window.__round.R.scr)) === 'selfgrade') { for (const d of ['discovery', 'problem', 'plan', 'design', 'evals', 'exec']) await click(`[data-d="${d}"][data-n="3"]`); await dock(0); }
await scr('debrief'); await sleep(2600); await keep('debrief');
for (let i = 0; i < 8 && (await ev(() => window.__round.R.rev || 0)) < 4; i++) { const second = await ev(() => /second draft/i.test(document.querySelector('#round .rd-dock .btn').textContent)); await dock(second ? 1 : 0); await sleep(200); }
await click('[data-o="0"]'); await sleep(100); await dock(0); await sleep(200); await set('#tk', 'Ask where the data goes before I draw anything.'); await dock(0); await sleep(600);
await keep('closed');
await browser.close(); await site.close?.();
writeFileSync(path.join(HERE, `${NAME}-${ID}.json`), JSON.stringify(out));
process.exit(0);
