// People on the street, in the real page, on the game's own clock (so a slow machine changes nothing):
// they curve round a player who stands still and never brush them; umbrellas come out in the rain and seats empty;
// a neighbour comes over after a round; a talk opens, goes on with a click anywhere and ends with a step.
//   node tests/world/street-life.mjs [--no-build] [--shots]
import puppeteer from 'puppeteer';
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';

if (!process.argv.includes('--no-build')) execSync('npx vite build game --logLevel warn', { stdio: 'inherit' });
const browser = await puppeteer.launch({ headless: true, protocolTimeout: 300000, args: ['--no-sandbox', '--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.stack));
  await page.setViewport({ width: 1280, height: 800 });
  await page.setRequestInterception(true);
  page.on('request', r => /^https?:/.test(r.url()) ? r.respond({ status: 200, body: '' }) : r.continue());
  await page.goto(new URL('../../game/dist/index.html', import.meta.url).href);
  await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city');
  const shot = async (name) => { if (!process.argv.includes('--shots')) return; mkdirSync('tests/out', { recursive: true }); await new Promise(r => setTimeout(r, 600)); await page.screenshot({ path: `tests/out/street-${name}.png` }); };

  // 1. walkers sent straight at a player who stands still, from four sides, at every small offset and in several places
  const walks = await page.evaluate(() => {
    const w = window.__world, c = w.city, P = c.peds, T = 16, W = P.grid.w, out = [];
    w.forceHour = 12; w.forceWeather = 'clear'; c.refreshWeather();
    { let n = 20261228; P.rnd = c.visits.rnd = () => ((n = (n * 16807) % 2147483647) / 2147483647); } // the same choices every run
    c.scene.pause(); // only our own steps move anybody
    c.visits.next = c.visits.gossipT = c.visits.homeT = 1e12; c.visits.clear(); P.routines.clear(); P.nextActivity = 1e12;
    const p = P.list[0]; for (const q of P.list) if (q !== p) { q.away = true; q.path = null; }
    const lane = (x, y, dx, dy, n) => { for (let k = -n; k <= n; k++) for (const s of [0, 1]) { const i = (y + dy * k + dx * s) * W + x + dx * k + dy * s; if (!P.mask[i]) return false; } return true; };
    const all = [];
    for (const i of P.tiles) { const x = i % W, y = (i / W) | 0; for (const [dx, dy] of [[1, 0], [0, 1]]) if (lane(x, y, dx, dy, 4)) all.push([x, y, dx, dy]); }
    const spots = Array.from({ length: Math.min(36, all.length) }, (_, k) => all[Math.floor(k * all.length / Math.min(36, all.length))]);
    let n = 0;
    for (const [x, y, dx, dy] of spots) for (const side of [1, -1]) {
      const ox = (n * 5) % 15 - 7, oy = (n * 7) % 15 - 7; n++;
      const px = x * T + 8 + ox, py = y * T + 12 + oy, hx = x * T + 8, hy = y * T + 12;
      c.player.body.reset(px, py); c.player.setPosition(px, py);
      const sx = hx - dx * side * 60, sy = hy - dy * side * 60, gx = hx + dx * side * 60, gy = hy + dy * side * 60;
      Object.assign(p, { path: [[gx, gy]], goal: null, wait: 0, held: 0, stall: 0, dodge: 0, passing: 0, blocked: 0, onArrive: null, dest: null, visit: null, activity: null, cooldown: 1e9, v: 30 });
      p.s.setPosition(sx, sy); p.cx = sx; p.cy = sy;
      let min = 1e9, still = 0, longest = 0, done = null, stop = 0;
      for (let f = 0; f < 60 * 14; f++) {
        const bx = p.s.x, by = p.s.y;
        P.update(1 / 60, c.player);
        min = Math.min(min, Math.hypot(p.s.x - px, p.s.y - py));
        if (p.path && Math.hypot(p.s.x - bx, p.s.y - by) < 0.02) { still += 1 / 60; stop += 1 / 60; longest = Math.max(longest, still); } else still = 0;
        if ((p.s.x - hx) * dx * side + (p.s.y - hy) * dy * side > 24) { done = f / 60; break; }
      }
      out.push({ at: [x, y, dx, dy, side, ox, oy], min, longest, done });
    }
    c.scene.resume(); for (const q of P.list) { q.away = false; q.cooldown = 0; }
    return out;
  });
  assert.ok(walks.length >= 60, walks.length + ' walks');
  const close = walks.filter(w => w.min < 9.9), stuck = walks.filter(w => w.longest > 1.2), past = walks.filter(w => w.done != null);
  assert.deepEqual(close.slice(0, 3), [], `${close.length} of ${walks.length} brushed the player`);
  assert.deepEqual(stuck.slice(0, 3), [], `${stuck.length} of ${walks.length} stood waiting`);
  assert.ok(past.length > walks.length * 0.85, `${past.length} of ${walks.length} got to the other side`);
  console.log(`ok   ${walks.length} walks straight at a standing player: none came nearer than ${Math.min(...walks.map(w => w.min)).toFixed(1)}, ${past.length} went round and on, longest pause ${Math.max(...walks.map(w => w.longest)).toFixed(1)} s`);

  // 2. rain: seats empty, umbrellas open, the rest hurry; dry again and they are gone
  const rain = await page.evaluate(() => {
    const w = window.__world, c = w.city, P = c.peds;
    P.routines.clear(); c.visits.homeT = 1e12; for (const q of P.list) q.cooldown = 0;
    let sat = 0; for (const s of P.spots.filter(s => s.kind === 'bench')) if (P.startActivity(s, c.player)) { sat++; if (sat === 2) break; }
    w.forceSeason = 'spring'; w.forceWeather = 'rain'; c.refreshWeather();
    P.update(1 / 60, c.player);
    const left = [...P.routines.active].filter(r => r.spot.kind === 'bench').length;
    for (let i = 0; i < 240; i++) P.update(1 / 60, c.player);
    const up = P.list.filter(p => p.canopy?.visible).length, own = P.list.filter(p => p.brolly && !p.away).length;
    const fast = P.list.filter(p => !p.brolly && p.path && p.v > p.speed * 1.2).length;
    return { sat, left, up, own, fast, dry: P.list.filter(p => !p.brolly && p.path).length };
  });
  assert.ok(rain.sat >= 1 && rain.left === 0, JSON.stringify(rain));
  assert.equal(rain.up, rain.own); assert.ok(rain.up >= 5 && (!rain.dry || rain.fast), JSON.stringify(rain));
  await shot('rain');
  const dried = await page.evaluate(() => { const w = window.__world, c = w.city; w.forceWeather = 'clear'; c.refreshWeather(); c.peds.update(1 / 60, c.player); return c.peds.list.filter(p => p.canopy?.visible).length; });
  assert.equal(dried, 0);
  console.log(`ok   rain: ${rain.up} umbrellas up, seats empty, ${rain.fast} hurrying without one; gone when it stops`);

  // 3. night: part of the town goes home, and comes out again
  const night = await page.evaluate(() => {
    const w = window.__world, c = w.city, P = c.peds, V = c.visits; w.forceHour = 23; V.homeT = 0; P.nextActivity = 1e12;
    let inside = 0; // people come and go: the most at any one time
    for (let i = 0; i < 60 * 50; i++) { P.update(1 / 60, c.player); V.update(1 / 60, c.player); inside = Math.max(inside, P.list.filter(p => p.away).length); }
    w.forceHour = 12;
    for (let i = 0; i < 60 * 60; i++) { P.update(1 / 60, c.player); V.homeT = 1e12; V.update(1 / 60, c.player); }
    return { inside, after: P.list.filter(p => p.away && p.visit?.stay).length, of: P.list.length };
  });
  assert.ok(night.inside >= 2 && night.inside <= 8 && night.after <= 1, JSON.stringify(night));
  console.log(`ok   ${night.inside} of ${night.of} indoors at eleven at night, ${night.after} still in by noon`);

  // 4. out of a business after a good round: somebody comes over and says so, once
  const news = await page.evaluate(() => {
    const w = window.__world, c = w.city, P = c.peds; w.hud.speech.clear();
    const lot = c.lots.find(l => l.kind === 'company'); c.player.body.reset(lot.stand.x, lot.stand.y + 20); c.player.setPosition(lot.stand.x, lot.stand.y + 20);
    c.visits.next = c.visits.gossipT = 1e12; c.visits.clear(); P.routines.clear(); P.nextActivity = 1e12; for (const q of P.list) { q.cooldown = 0; q.path = null; }
    P.list.slice(0, 5).forEach((q, i) => { const t = P.tiles.slice().sort((a, b) => { const d = k => Math.hypot((k % P.grid.w) * 16 - c.player.x, ((k / P.grid.w) | 0) * 16 - c.player.y); return Math.abs(d(a) - 90) - Math.abs(d(b) - 90); })[i * 3]; q.s.setPosition((t % P.grid.w) * 16 + 8, ((t / P.grid.w) | 0) * 16 + 12); });
    P.news.constructor.hear({ scenarioId: lot.id, verdict: 'Hire' });
    let f = 0; while (!P.news.told && f++ < 60 * 25) P.update(1 / 60, c.player);
    const b = document.querySelector('#speech .sp-bubble[data-speaker="town-news"]');
    for (let i = 0; i < 600; i++) P.update(1 / 60, c.player);
    return { told: P.news.told, secs: f / 60, text: b?.querySelector('.sp-text').textContent, company: lot.company.company };
  });
  assert.equal(news.told, 1, JSON.stringify(news)); assert.ok(news.text && news.secs < 14, JSON.stringify(news));
  console.log(`ok   a neighbour came over ${news.secs.toFixed(1)} s after the round: "${news.text}"`);
  await shot('news');

  // 4b. dogs keep to their person and the ground they walk on; neighbours take the tram and get off again
  const town = await page.evaluate(() => {
    const w = window.__world, c = w.city, P = c.peds; w.hud.speech.clear(); w.forceHour = 9; w.reducedMotion = true;
    P.routines.clear(); P.nextActivity = 0; for (const q of P.list) q.cooldown = 0;
    c.scene.pause(); let far = 0, sat = 0, off = 0, n = 0;
    for (let i = 0; i < 60 * 240; i++) {
      P.update(1 / 60, c.player); c.tram.update(1 / 60, c.player, P);
      for (const d of P.dogs.dogs) if (d.s.visible && i > 60) { n++; const g = Math.hypot(d.x - d.p.s.x, d.y - d.p.s.y); if (g > 34) far++; if (/sit/.test(d.s.frame.name)) sat++; if (!c.grid.walkable(Math.floor(d.x / 16), Math.floor((d.y - 4) / 16))) off++; }
      if (P.riders.off >= 1 && i > 60 * 90) break;
    }
    c.scene.resume(); w.reducedMotion = false;
    return { dogs: P.dogs.dogs.length, far: far / n, sat, off: off / n, on: P.riders.on, got: P.riders.off, lost: P.list.filter(p => p.away && !p.visit && !P.riders.riding.some(r => r.p === p)).length };
  });
  assert.ok(town.dogs === 2 && town.far < 0.02 && town.sat > 0 && town.off < 0.08, JSON.stringify(town));
  assert.ok(town.on >= 1 && town.got >= 1 && town.lost === 0, JSON.stringify(town));
  console.log(`ok   two dogs keep to their people, and ${town.on} got on the tram, ${town.got} off`);

  // 5. a talk: short, on with a click on the bubble, gone with one step
  const start = () => page.evaluate(() => {
    const c = window.__world.city, P = c.peds; window.__world.hud.speech.clear(); c.conversation?.close();
    const p = P.list.find(q => !q.away && !q.visit && q.s.visible && P.mask[Math.floor((q.s.y - 4) / 16) * P.grid.w + Math.floor(q.s.x / 16) + 1]);
    if (p.activity) P.routines.cancel(p.activity); p.path = null; p.wait = 1e6; c.player.body.reset(p.s.x + 20, p.s.y); c.player.setPosition(p.s.x + 20, p.s.y);
    P.talk(p.spot); window.who = p;
    return { of: c.conversation.of, text: document.querySelector('.town-script .sp-text').textContent, doing: p.s.anims.currentAnim.key };
  });
  const said = [];
  for (let k = 0; k < 6; k++) { const t = await start(); assert.ok(t.of <= 2); assert.match(t.doing, /_(talk|wave|sittalk)_/); assert.notEqual(t.text, said.at(-1)); said.push(t.text); await page.evaluate(() => window.__world.city.conversation.close()); }
  await page.waitForFunction(() => !window.__world.city.conversation);
  let t = await start(); while (t.of < 2) t = await start();
  await page.click('.town-script .sp-text');
  assert.equal(await page.evaluate(() => window.__world.city.conversation?.at), 1, 'a click on the words goes on');
  await page.click('.town-script .sp-text');
  assert.equal(await page.evaluate(() => !!window.__world.city.conversation), false, 'and the last click puts it away');
  await start(); await shot('talk');
  const from = await page.evaluate(() => window.__world.city.player.x);
  await page.keyboard.down('ArrowRight');
  await page.waitForFunction(() => !window.__world.city.conversation, { timeout: 5000 });
  await page.waitForFunction(x => window.__world.city.player.x > x + 2, { timeout: 5000 }, from);
  await page.keyboard.up('ArrowRight');
  assert.ok(await page.evaluate(() => !window.who.talking && !document.querySelector('.town-script')));
  console.log('ok   a talk is one or two lines, a click goes on, a step ends it and is taken');
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
