// The side zones' practice cards in the game: in the Integration Yard a wagon you've met opens "which plan works?"
// (one you haven't only says where to meet it), and in Blueprint Works the napkin-math board by the Test Rig opens a
// monthly bill to price. Desktop and phone.   node tests/world/sidegames.mjs [--no-build]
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

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
for (const vp of sizes([{ name: 'desktop', width: 1280, height: 800 }, { name: 'phone', width: 390, height: 844, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }])) {
  console.log(`--- ${vp.name}`);
  const page = await browser.newPage();
  await page.setViewport(vp);
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error' && !/net::|Failed to load resource|fonts\.g/.test(m.text())) errors.push(m.text()); });
  await page.setRequestInterception(true);
  page.on('request', (r) => { const u = r.url(); if (/^(file|data|blob):/.test(u)) return r.continue(); return r.respond({ status: 200, body: '' }); });
  // two systems met (Paperline and TicketDesk), the rest not yet
  await page.evaluateOnNewDocument(() => { try { localStorage.clear(); localStorage.setItem('fdeg2.yard', JSON.stringify({ sys: { paperline: { seen: 1, right: 0 }, ticketdesk: { seen: 1, right: 1 } } })); } catch (e) {} });
  await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 60000 });
  await sleep(600);
  const sheet = () => page.evaluate(() => document.querySelector('#round .rd-sheet .top b')?.textContent || null);
  const waitSheet = async (want, ms = 4000) => { const t0 = Date.now(); let s; while (Date.now() - t0 < ms) { s = await sheet(); if (want ? s === want : !s) return s; await sleep(100); } return s; };
  const enter = async (id) => {
    await page.evaluate((id) => { const z = window.__zones.find(q => q.id === id); window.__world.city.enterZone(z, z.dir); }, id);
    await page.waitForFunction((id) => window.__world.mode === 'zone' && window.__world.zone?.zoneId === id && !window.__world.hud?.irisClosed, { timeout: 30000 }, id).catch(() => {});
    await sleep(800);
  };

  // ---- the Yard: a wagon you've met
  await enter('yard');
  const at = (id) => page.evaluate((id) => { const z = window.__world.zone, sp = z.L.spots(z).find(s => s.kind === 'wagon' && s.id === id); z.player.body.reset(sp.door.x, sp.door.y + 12); }, id);
  await at('paperline'); await sleep(350);
  const info = await page.evaluate(() => { const z = window.__world.zone, a = z.active; return a && a.kind === 'wagon' ? z.L.info(z, a) : null; });
  check(info && /which plan works/i.test(info.status) && /PRACTICE/.test(info.key), `a wagon you've met offers practice (${info && info.status})`);
  await page.evaluate(() => window.__bus.emit('hud:interact', {}));
  check(await waitSheet('Which plan works?') === 'Which plan works?', 'its card opens');
  const card = await page.evaluate(() => ({ t: document.querySelector('#round .rd-sheet')?.textContent || '', n: document.querySelectorAll('#round [data-rp]').length }));
  check(card.n === 3 && /Paperline Suite/.test(card.t) && /Job:/.test(card.t) && /nothing is scored/.test(card.t), 'it shows the system, its job, three plans, and says it is practice');
  const before = await page.evaluate(() => localStorage.getItem('fdeg2.yard'));
  await page.evaluate(() => document.querySelector('#round [data-rp="0"]').click()); await sleep(250);
  const after = await page.evaluate(() => ({ ok: document.querySelectorAll('#round .yd-rplan.ok').length, why: document.querySelector('#round .yd-rwhy')?.textContent || '', next: !!document.querySelector('#round [data-rnext]'), off: [...document.querySelectorAll('#round [data-rp]')].every(b => b.disabled) }));
  check(after.ok === 1 && /Pattern:/.test(after.why) && after.off, 'after a pick it marks the plan that works, says why and names the pattern');
  check(after.next, 'another wagon you have met is one tap away');
  check(await page.evaluate(() => localStorage.getItem('fdeg2.yard')) === before, 'nothing is saved: practice only');
  await page.evaluate(() => document.querySelector('#round [data-rnext]').click()); await sleep(250);
  const next = await page.evaluate(() => document.querySelector('#round .rd-sheet')?.textContent || '');
  check(/TicketDesk/.test(next), 'the next card is the other system you have met');
  await page.evaluate(() => document.querySelector('#round [data-rclose]').click());
  check(await waitSheet(null) === null, 'Back to the yard closes it');
  // a wagon you haven't met: no card, a line on where to meet it
  await sleep(400); await at('quarry');
  for (let t = 0; t < 2500; t += 150) { await sleep(150); if (await page.evaluate(() => window.__world.zone.active?.id === 'quarry')) break; }
  const act = await page.evaluate(() => { const a = window.__world.zone.active; return a ? `${a.kind}:${a.id || ''}` : 'none'; });
  if (process.env.DEBUG) console.log(await page.evaluate(() => JSON.stringify({ cls: document.body.className, paused: window.__world.paused, mode: window.__world.mode, p: [window.__world.zone.player.x, window.__world.zone.player.y], talk: !!window.__world.zone.talking, leaving: window.__world.zone.leaving })));
  await page.evaluate(() => window.__bus.emit('hud:interact', {})); await sleep(400);
  const sh = await sheet();
  check(act === 'wagon:quarry' && sh === null, `a wagon you have not met opens no card (${act}, ${sh})`);

  // ---- the Works: the napkin-math board
  await page.goto(pathToFileURL(DIST).href, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city', { timeout: 60000 });
  await sleep(600);
  await enter('works');
  const nap = await page.evaluate(() => { const z = window.__world.zone, sp = z.L.spots(z).find(s => s.kind === 'napkin'); if (!sp) return null; z.player.body.reset(sp.door.x, sp.door.y + 8); return sp.door; });
  check(!!nap, 'Blueprint Works has a napkin-math board');
  await sleep(350);
  check(await page.evaluate(() => window.__world.zone.active?.kind === 'napkin'), 'standing by the board selects it');
  await page.evaluate(() => window.__bus.emit('hud:interact', {}));
  check(await waitSheet('Napkin math') === 'Napkin math', 'the board opens');
  const nb = await page.evaluate(() => ({ t: document.querySelector('#round .rd-sheet')?.textContent || '', n: document.querySelectorAll('#round [data-np]').length }));
  check(nb.n >= 3 && ((/a day|a month/.test(nb.t) && /cents a request|per million tokens/.test(nb.t) && /30 days/.test(nb.t)) || (/model calls, one after another/.test(nb.t) && /at p95/.test(nb.t))),
    `it gives a volume and a price (or the steps and their p95) and ${nb.n} answers to pick from`);
  await page.evaluate(() => document.querySelector('#round [data-np="0"]').click()); await sleep(250);
  const nw = await page.evaluate(() => ({ steps: document.querySelectorAll('#round .wk-nwork li').length, ok: document.querySelectorAll('#round .wk-nopt.ok').length, next: !!document.querySelector('#round [data-nnext]') }));
  check(nw.steps === 3 && nw.ok === 1 && nw.next, 'after a pick it shows the right bill and the working, and offers another brief');
  // the board is solid where it stands: walking up into it from below stops you
  await page.evaluate(() => { document.querySelector('#round [data-nclose]').click(); });
  await waitSheet(null);
  await page.evaluate(() => { const z = window.__world.zone; z.target = null; z.player.body.reset(31 * 16 + 8, 9 * 16 + 12); });
  await page.keyboard.down('ArrowUp');
  for (let t = 0; t < 3000; t += 200) await sleep(200);
  await page.keyboard.up('ArrowUp'); await sleep(150);
  const py = await page.evaluate(() => window.__world.zone.player.y);
  check(py >= 7 * 16 + 6, `walking up into the board stops you below it (feet at ${Math.round(py)})`);

  check(errors.length === 0, `no page errors${errors.length ? ': ' + errors.slice(0, 2).join(' | ') : ''}`);
  await page.close();
}
await browser.close();
console.log(fails ? `FAIL ${fails} side-zone practice checks` : 'all side-zone practice checks passed');
process.exit(fails ? 1 : 0);
