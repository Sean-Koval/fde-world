// The interface on a big monitor, by mouse and by keyboard: what you drag stays under the pointer, a drop lands where you
// let go, and what belongs to somebody in the city (a speech bubble, a door's bubble, a tip) sits beside them.
//   node tests/round/bigscreen.mjs [--no-build] [--sizes=hd,qhd,ultra] [--out=dir]
// Drawn at half its pixels so a computer with no graphics card keeps up; the layout is the same.
import puppeteer from 'puppeteer';
import { serveFile } from '../serve.mjs';
import { lockProblem, stampCards } from './steps-ui.mjs';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const arg = (k, d) => (process.argv.find(a => a.startsWith(`--${k}=`)) || `--${k}=${d}`).split('=')[1];
if (!process.argv.includes('--no-build')) execSync('npx vite build game --logLevel warn', { cwd: ROOT, stdio: 'inherit' });
const OUT = arg('out', '') && path.resolve(ROOT, arg('out', '')); if (OUT) mkdirSync(OUT, { recursive: true });
const SIZES = { hd: [1920, 1080, 1.25], qhd: [2560, 1440, 1.5], ultra: [3440, 1440, 1.5] };
const srv = await serveFile(path.join(ROOT, 'game/dist/index.html')), sleep = ms => new Promise(r => setTimeout(r, ms));
let failed = 0; const check = (ok, what, more) => { if (!ok) failed++; console.log(`${ok ? 'ok  ' : 'FAIL'} ${what}${ok ? '' : ` (${JSON.stringify(more)})`}`); };
const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

await Promise.all(arg('sizes', 'hd,qhd,ultra').split(',').map(async size => {
  const [width, height, k] = SIZES[size], page = await (await browser.createBrowserContext()).newPage(); await page.setViewport({ width, height, deviceScaleFactor: 0.5 });
  const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.evaluateOnNewDocument(() => {
    if (sessionStorage.getItem('__init')) return; sessionStorage.setItem('__init', '1'); localStorage.clear(); localStorage.setItem('fdeg2.world.quality', '"high"');
    localStorage.setItem('fdeg2.settings', JSON.stringify({ mode: 'scripted', testing: true, fast: true })); localStorage.setItem('fdeg2.pro', JSON.stringify({ tier: 5, hist: [], seen: true })); localStorage.setItem('fdeg2.guide', JSON.stringify('no'));
  });
  await page.goto(srv.url, { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => window.__round && window.__world?.hud && window.__world.city?.player && window.__world.mode === 'city', { timeout: 90000 }); await sleep(1200);
  const say = (ok, what, more) => check(ok, `${size}: ${what}`, more), ev = (f, ...a) => page.evaluate(f, ...a), shot = async n => { if (OUT) await page.screenshot({ path: path.join(OUT, `${size}-${n}.png`) }); };
  const mid = s => ev(s => { const e = document.querySelector(s); if (!e) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, r.width, r.height]; }, s);
  const frames = () => ev(() => new Promise(r => { const t = performance.now(); let n = 0; const f = () => { if (++n > 3 && performance.now() - t > 200) r(); else requestAnimationFrame(f); }; f(); })); // a slow machine may draw one a second
  const still = async s => { let a = null; for (let i = 0; i < 30; i++) { await frames(); const b = JSON.stringify(await mid(s)); if (b === a) return; a = b; } }; // until it has stopped moving
  const tapAt = async s => { const m = await mid(s); if (!m) throw new Error(`${size}: nothing at ${s}`); await page.mouse.click(m[0], m[1]); return m; };
  // press on `from`, go to `to` in steps, and say how far the middle of `held` is from where the pointer has carried it
  const drag = async (from, to, held) => {
    const a = await mid(from), h0 = held && await mid(held), z = typeof to === 'string' ? await mid(to) : [a[0] + to[0], a[1] + to[1]];
    await page.mouse.move(a[0], a[1]); await page.mouse.down(); await page.mouse.move((a[0] + z[0]) / 2, (a[1] + z[1]) / 2, { steps: 4 }); await page.mouse.move(z[0], z[1], { steps: 4 }); await frames();
    const h1 = held && await mid(held), off = h1 ? (h0 ? [h1[0] - h0[0] - (z[0] - a[0]), h1[1] - h0[1] - (z[1] - a[1])] : [h1[0] - z[0], h1[1] - z[1]]) : null;
    return { off: off && Math.round(Math.hypot(...off)), drop: async () => { await page.mouse.up(); await sleep(150); } };
  };

  say(await ev(() => +document.documentElement.style.getPropertyValue('--k')) === k, `drawn at ${k} times its size`);
  const layers = await ev(() => ['#hud', '#round', '#speech'].map(s => { const r = document.querySelector(s)?.getBoundingClientRect(); return r ? [r.width, r.height].map(Math.round).join('x') : 'none'; }));
  say(layers.every(l => l === `${width}x${height}` || l === 'none' || l === '0x0'), 'every layer covers the whole window and no more', layers);
  // ---- the street
  await ev(() => { const c = window.__world.city, l = c.lots.find(l => l.id === 'fs-onboard-01'); c.cancelPath?.(); c.player.body.reset(l.stand.x, l.stand.y); c.cameras.main.centerOn(l.stand.x, l.stand.y); });
  await page.waitForFunction(() => window.__world.city.active?.id === 'fs-onboard-01' && !document.querySelector('#hud .prompt').classList.contains('hidden'), { timeout: 60000 }); await still('#hud .prompt');
  const near = await ev(() => { const c = window.__world.city, l = c.active, p = document.querySelector('#hud .prompt').getBoundingClientRect(), [x] = c.toScreen(l.door.x, l.door.y); return { x, mid: p.left + p.width / 2, left: p.left, right: p.right, top: p.top, bottom: p.bottom, w: p.width }; });
  say(Math.abs(near.mid - near.x) < near.w && near.left >= 0 && near.right <= width && near.top >= 0 && near.bottom <= height, 'a door\'s bubble is at its door', near);
  await page.hover('#hud .btn[data-tip]'); await sleep(700);
  const tip = await ev(() => { const t = document.querySelector('.ui-tip.on')?.getBoundingClientRect(), b = document.querySelector('#hud .btn[data-tip]:hover')?.getBoundingClientRect(); return t && b ? { gap: Math.max(t.top - b.bottom, b.top - t.bottom), apart: Math.max(t.left - b.right, b.left - t.right), in: t.right <= innerWidth && t.left >= 0 } : null; });
  say(tip && tip.gap >= 0 && tip.gap < 30 && tip.apart < 0 && tip.in, 'a tip is beside its button', tip);
  await page.mouse.move(width / 2, height / 2);
  const talk = await ev(async () => { const c = window.__world.city, hud = window.__world.hud; hud.say(c, c.player, { key: 'me', name: 'Me', text: 'A line said by somebody standing right here, long enough to fill the bubble across.', ms: 9000 }); await new Promise(r => setTimeout(r, 400)); for (let i = 0; i < 4; i++) await new Promise(requestAnimationFrame);
    const b = document.querySelector('#speech .sp-bubble').getBoundingClientRect(), t = document.querySelector('#speech .sp-tail').getBoundingClientRect(), [x, y] = c.toScreen(c.player.x, c.player.y), [, head] = c.toScreen(c.player.x, c.player.y - c.player.displayHeight); hud.hush(); return { x, tail: t.left + t.width / 2, gap: Math.max(head - b.bottom, b.top - y), in: b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight }; });
  say(Math.abs(talk.tail - talk.x) < 14 * k && talk.gap >= 0 && talk.gap < 60 * k && talk.in, 'a speech bubble points at who is talking', talk);
  // ---- the maps
  await page.keyboard.press('m'); await sleep(700);
  let map = await ev(() => { const m = document.querySelector('.gm-map .mv, .gm-map.mv, .mv'); return m ? m.querySelectorAll('.mv-site').length : 0; });
  if (!map) { await ev(() => window.__world.hud.gameMenu.openMap(true)); await sleep(700); map = await ev(() => document.querySelectorAll('.mv-site').length); }
  say(map >= 17, 'the city map opens with every building', map); await shot('map');
  const site = '.mv-site[data-id="ins-claims-00"], .mv-site[data-id="ins-uw-01"]', id = await ev(s => document.querySelector(s)?.dataset.id, site);
  if (id) { const m = await mid(`.mv-site[data-id="${id}"]`), hit = await ev(([x, y]) => document.elementFromPoint(x, y)?.closest('.mv-site')?.dataset.id, m); say(hit === id, 'a building on the map is pressed where it is drawn', { hit, id }); }
  const host = await mid('.mv'); await page.mouse.move(host[0], host[1]); await page.mouse.wheel({ deltaY: -300 }); await still('.mv-site[data-id="hq"]');
  const pan = await ev(() => { const b = [...document.querySelectorAll('.mv-site')].map(e => [e.dataset.id, e.getBoundingClientRect()]); const h = document.querySelector('.mv').getBoundingClientRect(); const c = b.filter(([, r]) => r.left > h.left + 200 && r.right < h.right - 200 && r.top > h.top + 150 && r.bottom < h.bottom - 150)[0]; return c && [c[0], c[1].left, c[1].top]; });
  if (pan) { await page.mouse.move(host[0], host[1]); await page.mouse.down(); await page.mouse.move(host[0] + 60, host[1] + 40, { steps: 5 }); await page.mouse.up(); await still(`.mv-site[data-id="${pan[0]}"]`); const q = await ev(i => { const r = document.querySelector(`.mv-site[data-id="${i}"]`)?.getBoundingClientRect(); return r && [r.left, r.top]; }, pan[0]); say(q && q[0] - pan[1] <= 64 && q[1] - pan[2] <= 44 && (Math.abs(q[0] - pan[1] - 60) < 5 || Math.abs(q[1] - pan[2] - 40) < 5), 'the map moves as far as the hand does', { pan, q }); }
  await ev(() => window.__world.hud.gameMenu.close());
  // ---- a round: the cards, the plan, the design board
  await ev(() => window.__bus.emit('world:enter', { scenarioId: 'fs-onboard-01' })); await page.waitForFunction(() => window.__round.R?.scr === 'brief', { timeout: 60000 }); await sleep(900);
  const click = s => ev(s => { const b = document.querySelector(s); b?.click(); return !!b; }, s), dock = () => ev(() => document.querySelector('#round .rd-dock .btn')?.click());
  const read = await ev(() => { const p = [...document.querySelectorAll('#round .rd-main p')].sort((a, b) => b.textContent.length - a.textContent.length)[0], s = getComputedStyle(p), r = p.getBoundingClientRect(), z = p.currentCSSZoom || 1; return { size: parseFloat(s.fontSize) * z, chars: r.width / (parseFloat(s.fontSize) * z * 0.5) }; });
  say(read.size >= 17 && read.chars < 105, 'the brief is easy to read: large, and lines no longer than about 100 letters', read);
  await dock(); await page.waitForFunction(() => window.__round.R.scr === 'discovery', { timeout: 15000 }); await sleep(500);
  const who = await ev(() => window.__round.sc.facts.filter(f => f.hint_q)[0]); await click(`#round .chip[data-id="${who.holder}"]`); await page.waitForSelector('#round #q');
  for (let i = 0, was = ''; i < 40; i++) { await frames(); const o = await ev(() => { const o = window.__world.office; return [o.mode, Math.round(o.px), Math.round(o.py)].join(); }); if (o === was) break; was = o; } // you walk over to them
  await ev(() => window.__world.office.aim(1)); await frames(); // the camera glides over to them; no need to wait for it
  const tray = await ev(i => { const m = document.querySelector('#round .rd-main').getBoundingClientRect(), a = window.__world.office.anchorFor(i)?.(); return { head: a?.top, feet: a?.bottom, tray: m.top, end: m.bottom }; }, who.holder);
  say(tray.feet && tray.head > 54 * k && tray.feet <= tray.tray + 2 && Math.abs(tray.end - height) < 2, 'who you talk to is in view above the talk', tray);
  await page.focus('#round #q'); await page.keyboard.type(who.hint_q); await page.keyboard.press('Enter'); await page.waitForFunction(() => !window.__round.busy && window.__round.R.log.length > 0, { timeout: 20000 }); await sleep(400); await shot('talk');
  for (let i = 0; i < 3 && await ev(() => window.__round.R.scr !== 'framing'); i++) { await dock(); await sleep(400); }
  await page.waitForSelector('#round #deckTop'); await sleep(500);
  const top = await ev(() => document.querySelector('#deckTop').dataset.id), d1 = await drag('#round #deckTop', '#round .fr-bin[data-bin="unchecked"]', '#round #deckTop'); await d1.drop();
  say(d1.off < 12 && await ev(i => window.__round.R.work.evidence.bins[i], top) === 'unchecked', 'a card follows the pointer and lands on the pile under it', { off: d1.off });
  await page.focus('#round #deckTop'); const next = await ev(() => document.querySelector('#deckTop').dataset.id); await page.keyboard.press('1'); await sleep(100); say(await ev(i => window.__round.R.work.evidence.bins[i], next) === 'solid', 'a card sorted from the keyboard'); await shot('cards');
  await click('#round [data-fill="strong"]'); await sleep(200); await lockProblem(page); await sleep(500);
  const ack = async () => { for (let i = 0; i < 4; i++) { const b = await page.waitForSelector('#round #gotit:not([disabled]), #round #newsok:not([disabled])', { timeout: 2000 }).catch(() => null); if (!b) return; await b.click().catch(() => {}); await sleep(500); } };
  await ack(); await click('#round [data-fill="strong"]'); await sleep(1500); await ack(); await stampCards(page); await sleep(300);
  const from = await ev(() => { const c = document.querySelector('#round .pl-c[data-card="0"]'); c.scrollIntoView({ block: 'center' }); return c.closest('.pl-col').dataset.col; }), to = from === 'Later' ? 'Next' : 'Later'; await sleep(200);
  const d2 = await drag('#round .pl-c[data-card="0"] .pl-g', `#round .pl-col[data-col="${to}"]`, '#round .pl-c[data-card="0"]'); await d2.drop();
  say(d2.off < 12 && await ev(() => window.__round.R.plan.st[0]) === to, 'a plan card follows the pointer into another column', { off: d2.off, at: await ev(() => window.__round.R.plan.st[0]) }); await shot('plan');
  await click('#round [data-fill="strong"]'); await sleep(200); await dock(); await sleep(600);
  if (await ev(() => !!document.querySelector('#pushAns'))) { await ev(() => { const t = document.querySelector('#pushAns'); t.value = window.__round.sc.scope_push.good_hold; t.dispatchEvent(new Event('input', { bubbles: true })); }); await click('.pl-ask [data-v="later"]'); await click('#pushSend'); }
  await page.waitForFunction(() => window.__round.R.scr === 'design', { timeout: 15000 }); await ack(); await click('#round [data-fill="strong"]'); await sleep(500); await ack();
  await ev(() => document.querySelector('#round .bd-surf').scrollIntoView({ block: 'center' })); await sleep(200);
  const piece = await ev(() => document.querySelector('#round .bd-n').dataset.id), at = `#round .bd-n[data-id="${piece}"]`, d3 = await drag(at, [70, 160], at); await d3.drop();
  say(d3.off < 8, 'a piece on the board follows the pointer', { off: d3.off });
  const count = () => ev(() => document.querySelectorAll('#round .bd-n').length), n0 = await count(), surf = await mid('#round .bd-surf');
  const add = await mid('#round .bd-add'), d4 = await drag('#round .bd-add', [surf[0] - surf[2] * 0.3 - add[0], surf[1] + surf[3] * 0.3 - add[1]], '.bd-add.ghosting'); const want = [surf[0] - surf[2] * 0.3, surf[1] + surf[3] * 0.3]; await d4.drop();
  const put = await ev(() => { const a = [...document.querySelectorAll('#round .bd-n')].pop().getBoundingClientRect(); return [a.left + a.width / 2, a.top + a.height / 2]; });
  say(await count() === n0 + 1 && d4.off < 30 && Math.hypot(put[0] - want[0], put[1] - want[1]) < 30, 'a new piece dropped on the board stays where you let go', { off: d4.off, put, want });
  await page.focus(at); const y0 = (await mid(at))[0]; await page.keyboard.press('ArrowRight'); await sleep(80); say((await mid(at))[0] > y0 + 5, 'arrow keys move a piece'); await shot('board');
  say(!errs.length, 'no page errors', errs.slice(0, 3)); await page.close();
})).catch(e => { failed++; console.log('FAIL', e.message); });
await browser.close(); srv.close?.(); process.exit(failed ? 1 : 0);
