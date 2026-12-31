// Real scene routes and animations. Advance the same game clock as Phaser so the test
// does not depend on framerate, the random spawn points or the order of errands.
import puppeteer from 'puppeteer';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
try {
  const page = await browser.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.setViewport({ width: 1080, height: 720 });
  await page.setRequestInterception(true);
  page.on('request', r => /^https?:/.test(r.url()) ? r.respond({ status: 200, body: '' }) : r.continue());
  await page.goto(new URL('../../game/dist/index.html', import.meta.url).href);
  await page.waitForFunction(() => window.__world?.city?.player && window.__world.mode === 'city');
  const check = async (area, kind, night = false) => {
    const result = await page.evaluate(({ area, kind, night }) => {
      const w = window.__world, scene = area === 'docks' ? w.zone : w.city, P = scene.peds;
      w.forceHour = night ? 22 : 12;
      w.forceNight = night ? .78 : 0;
      w.darkness = w.forceNight;
      w.reducedMotion = night;
      scene.updateDarkness?.(true);
      if (!P?.routines) return { error: 'no routines' };
      if (scene.visits) { scene.visits.next = 1e9; scene.visits.clear(); }
      P.routines.clear();
      P.nextActivity = 1e9;
      const start = area === 'city' ? scene.lots.find(l => l.id === 'fs-onboard-01').stand :
        area === 'park' ? { x: 510, y: 380 } : { x: 180, y: 290 };
      const spots = P.spots.filter(s => s.kind === kind).sort((a, b) =>
        Math.hypot(a.places[0].x - start.x, a.places[0].y - start.y) - Math.hypot(b.places[0].x - start.x, b.places[0].y - start.y));
      const available = P.tiles.slice().sort((a, b) => {
        const distance = i => Math.hypot((i % P.grid.w) * 16 - start.x, Math.floor(i / P.grid.w) * 16 - start.y);
        return distance(a) - distance(b);
      });
      if (!spots.length) return { error: 'no spots' };
      // Other randomly spawned residents must not replace these two with a
      // farther walker on the opposite side of a building.
      for (const p of P.list) p.cooldown = 60000;
      for (let i = 0; i < 2; i++) {
        const p = P.list[i], t = available[3 + i * 4];
        p.s.setPosition((t % P.grid.w) * 16 + 8, Math.floor(t / P.grid.w) * 16 + 12);
        p.path = null; p.wait = 60000; p.cooldown = 0;
      }
      scene.player.body.reset(scene.W ? 560 : 880, 220);
      const spot = spots.find(s => P.startActivity(s, scene.player));
      if (!spot) return { error: 'route unavailable' };
      const plan = [...P.routines.active][0];
      for (let frame = 0; frame < 510 && plan.phase !== 'active'; frame++) P.update(.05, scene.player);
      if (plan.phase !== 'active') return { error: 'did not arrive ' + JSON.stringify({ spot, elapsed: plan.elapsed, position: plan.people.map(q => [q.s.x, q.s.y, q.path]) }) };
      for (let frame = 0; frame < 30; frame++) P.update(.05, scene.player);
      const p = plan.people[0];
      scene.player.body.reset(p.s.x + 22, p.s.y);
      scene.cameras.main.centerOn(p.s.x, p.s.y);
      window.townPlan = plan;
      return { count: plan.people.length, dirs: plan.people.map(q => q.dir),
        art: !!p.activityArt?.active, doing: plan.people.map(q => q.s.anims.currentAnim.key.slice(q.key.length + 1).split('_')[0]) };
    }, { area, kind, night });
    assert.equal(result.error, undefined, area + ' ' + kind + ': ' + result.error);
    assert.equal(result.count, kind === 'chat' ? 2 : 1);
    if (kind === 'chat') assert.deepEqual(result.dirs, ['right', 'left']);
    assert.ok(result.art);
    // each activity is a real movement of the person, not a standing figure with parts painted on
    const moves = { bench: ['sit'], meal: ['eat'], fish: ['fish'], chat: ['listen', 'talk'] }[kind];
    assert.deepEqual(result.doing.slice().sort(), moves, area + ' ' + kind + ' movement');
    if (area === 'docks') {
      assert.equal(await page.evaluate(() => {
        const z = window.__world.zone;
        z.checkTargets();
        return z.active?.kind;
      }), 'resident', 'the player can talk from the adjacent pier lane');
    }
    if (process.argv.includes('--shots')) {
      mkdirSync('tests/out', { recursive: true });
      await new Promise(r => setTimeout(r, 500));
      await page.screenshot({ path: 'tests/out/' + area + '-' + kind + (night ? '-night' : '-day') + '.png' });
    }
    assert.equal(await page.evaluate(() => window.townPlan.period), night ? 'night' : 'lunch');
    if (kind === 'chat') {
      const chat = await page.evaluate(() => {
        const { people } = window.townPlan;
        const c = window.__world.city;
        c.peds.talk(people[0].spot);
        const spoke = () => c.conversation.el.querySelector('.sp-name').textContent;
        const before = spoke();
        c.conversation.next();
        const after = spoke();
        c.conversation.back();
        const back = spoke();
        while (c.conversation.at < c.conversation.of - 1) c.conversation.next();
        const el = c.conversation.el;
        const buttons = [...el.querySelectorAll('.sp-foot button')];
        return { before, after, back, label: el.querySelector('.act').textContent,
          rows: new Set(buttons.map(b => b.offsetTop)).size };
      });
      assert.notEqual(chat.before, chat.after);
      assert.equal(chat.before, chat.back);
      assert.equal(chat.label, 'Join in');
      assert.equal(chat.rows, 1, 'Join in, Back and Done stay together');
      if (process.argv.includes('--shots')) await page.screenshot({ path: 'tests/out/' + area + '-join-' + (night ? 'night' : 'day') + '.png' });
      await page.click('.town-script .act');
      assert.ok(await page.evaluate(() => {
        const c = window.__world.city, { people } = window.townPlan;
        const joined = c.conversation?.of === 2 && c.conversation?.at === 0 && people.every(p => p.talking);
        c.conversation?.close();
        return joined && people.every(p => !p.talking);
      }));
    }
    assert.ok(await page.evaluate(() => {
      const w = window.__world, P = (w.zone || w.city).peds, plan = window.townPlan;
      const person = plan.people[0];
      P.talk(person.spot);
      P.update(.05, P.scene.player);
      const opened = person.talking && P.scene.conversation && !!document.querySelector('.town-script');
      P.scene.conversation?.close();
      P.routines.advance(40000);
      return opened && plan.people.every(p => !p.talking && !p.activity && !p.activityArt && !/_(sit|eat|fish)_/.test(p.s.anims.currentAnim.key));
    }));
    console.log('ok', area, kind, night ? 'night, reduced motion' : 'day', 'arrived, posed, spoke, released');
  };
  assert.ok(await page.evaluate(() => {
    const c = window.__world.city, V = c.visits;
    const bank = c.lots.find(l => l.id === 'fs-onboard-01');
    c.player.body.reset(bank.stand.x + 60, bank.stand.y);
    V.next = 1e9; V.clear();
    if (!V.start(c.player, bank)) return false;
    const [visitor] = V.active;
    const last = visitor.path.at(-1);
    const correct = last[0] === bank.door.x && last[1] <= bank.opening.y + bank.opening.h + 3;
    V.clear();
    return correct;
  }), 'the Larchmont visitor goes up the center of the steps to the actual opening');
  for (const place of ['city', 'park']) {
    if (place === 'park') await page.evaluate(() => window.__world.city.switchPlace('park', { hq: true }));
    for (const kind of ['bench', 'meal', 'chat']) {
      await check(place, kind);
      await check(place, kind, true);
    }
  }
  await page.evaluate(() => window.__bus.emit('zone:enter', { id: 'docks', from: 'park' }));
  await page.waitForFunction(() => window.__world.zone?.hand && !document.querySelector('#hud .iris.on'));
  await check('docks', 'fish');
  await check('docks', 'fish', true);
  assert.deepEqual(errors, []);
} finally { await browser.close(); }
