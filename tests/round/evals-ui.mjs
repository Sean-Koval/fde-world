// The evals step on a screen: a case from the tray onto a pile, what the bar lets by, which piles go live, and a reload in
// between. Needs a build. node tests/round/evals-ui.mjs [folder for pictures]
import puppeteer from 'puppeteer';
import { serveFile } from '../serve.mjs';
import { seedFirstLoad } from '../seed.mjs';
import { press, put, dockOn, until } from './steps-ui.mjs';
const out = process.argv[2], site = await serveFile(process.env.DIST || 'game/dist/index.html'), browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] }), sleep = ms => new Promise(r => setTimeout(r, ms));
let fails = 0, n = 0; const ok = (c, t) => { n++; if (!c) { fails++; console.log('FAIL ' + t); } };
const p = await (await browser.createBrowserContext()).newPage(); p.on('pageerror', e => ok(false, 'page error: ' + e.message)); await p.setViewport({ width: 1440, height: 900 });
await p.setRequestInterception(true); p.on('request', r => (site.allows(r.url()) || /^(blob|data):/.test(r.url()) ? r.continue() : r.respond({ status: 200, body: '' })));
const seeded = await seedFirstLoad(p, () => { localStorage.clear(); localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', curveT2: false, fast: true, practiceAll: true })); });
await p.goto(site.url); await seeded(); await p.waitForFunction(() => window.__round && window.__bus); await p.evaluate(() => window.__bus.emit('world:enter', { scenarioId: 'fs-onboard-01' })); await until(p, 'brief');
await p.evaluate(() => { const C = window.__round; C.R.found = C.sc.facts.map(f => f.id); C.go('evals'); }); await p.waitForSelector('#round [data-ex]');
const E = () => p.evaluate(() => window.__round.R.work.evals), pic = async (name, w = 1440, h = 900, sel) => { if (!out) return; await p.setViewport({ width: w, height: h }); await sleep(200); if (sel) await p.evaluate(s => document.querySelector('#round ' + s).scrollIntoView({ block: 'start' }), sel); await sleep(350); await p.screenshot({ path: `${out}/${name}.png` }); };
ok((await p.$$('#round [data-ex]')).length >= 4, 'the tray holds the cases they know');
const id = await p.$eval('#round [data-ex]', b => b.dataset.ex); await press(p, '[data-ex]'); let e = await E(); ok(e.slices[0].ex === id && e.slices[0].t === '', 'a case goes on the first pile, and the name stays theirs to write');
ok(await p.evaluate(() => document.activeElement.id === 'es0') && await p.$eval(`#round [data-ex="${id}"]`, b => b.disabled), 'the name is next, and the case is used');
await press(p, '[data-unlike="0"]'); ok(!(await E()).slices[0].ex, 'it comes off again'); await press(p, '[data-ex]');
await put(p, '#es0', 'Everyday uploads'); await put(p, '#es1', 'Photos of older or foreign documents'); await put(p, '[data-en="0"]', '250'); await put(p, '[data-en="1"]', '100'); await put(p, '#ev_from', 'Two people on the team'); await put(p, '#ev_bar', 'documents read right'); await put(p, '#ev_pct', '90'); await press(p, '[data-g="people"]');
ok((await p.$$('#round .ev-sq i')).length === 100 && (await p.$$('#round .ev-sq i.no')).length === 10, 'a 90% bar shows ten in a hundred');
await pic('evals-set', 1440, 900, '#card'); await pic('evals-set-small', 1280, 800, '#card');
await press(p, '#evGo'); await p.waitForSelector('#round #evCall'); await sleep(700); ok(!(await p.$('#round [data-ex]')), 'the tray goes once the set is fixed'); ok((await p.$$('#round [data-out]')).length === 2, 'each kind has a switch');
await press(p, '[data-out="1"]'); await press(p, '#evCall [data-v="ship"]'); e = await E(); ok(e.slices[1].out === true && /People keep doing "Photos of older/.test(await p.$eval('#round #evMean', x => x.textContent)) && /What would go live/.test(await p.$eval('#round #evSum', x => x.textContent)), 'one kind stays with people');
await put(p, '#ev_why', 'Everyday uploads clear the bar even at the low end. The hard photos wait.'); await pic('evals-call', 1440, 900, '.ev-res'); await pic('evals-call-small', 1280, 800, '.ev-res'); await pic('evals-call-wide', 1920, 1080, '.ev-res');
await p.waitForFunction(() => /"out":true/.test(localStorage.getItem('fdeg2.round') || '')); await p.reload(); await p.waitForFunction(() => window.__round?.savedRound()); await p.evaluate(() => window.__round.resume()); await until(p, 'evals'); await p.waitForSelector('#round .ev-r.kept'); ok(await p.$eval('#round [data-out="1"]', b => b.getAttribute('aria-pressed') === 'true'), 'a reload keeps the switch and the call');
await press(p, '[data-out="0"]'); await dockOn(p); await sleep(80); ok(/nothing would ship/.test(await p.$eval('#round', x => x.textContent)) && (await p.evaluate(() => window.__round.R.scr)) === 'evals', 'shipping nothing is stopped');
await press(p, '[data-out="0"]'); await put(p, '#ev_after', 'The team samples 50 a week'); await dockOn(p); await until(p, 'review'); ok(/People keep doing "Photos of older/.test(await p.evaluate(() => window.__round.R.design.evals)), 'the eval plan says who keeps it');
console.log(`${n} checks, ${fails} failed`); await browser.close(); await site.close(); process.exit(fails ? 1 : 0);
