import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildCity, blockedTiles, propBoxes, lotBoxes, isPedTile } from '../../game/src/world/citymap.js';
import { buildPark } from '../../game/src/world/parkmap.js';
import { Grid, astar } from '../../game/src/world/pathfind.js';
import { activitySpots, Reservations } from '../../game/src/world/routines.js';

const companies = JSON.parse(readFileSync(new URL('../../game/src/data/index.json', import.meta.url))).scenarios;
function layout(map) {
  const grid = new Grid(map.W, map.H);
  const mask = new Uint8Array(map.W * map.H);
  const block = r => { if (r) for (const [x, y] of blockedTiles(r)) grid.set(x, y, 0); };
  for (const p of map.props) block(propBoxes(p.name, p.x, p.y)?.base);
  for (const l of map.lots) {
    const b = lotBoxes(l);
    block(b?.footprint);
    l.stand = { x: b ? b.apron.x + b.apron.w / 2 : l.cx, y: l.bottom + 10 }; // in front of the door as drawn
  }
  map.ground.forEach((row, y) => row.forEach((g, x) => {
    if (grid.walkable(x, y) && isPedTile(g)) mask[grid.idx(x, y)] = 1;
  }));
  return { grid, mask, spots: activitySpots(map, grid, mask) };
}

test('Larchmont pedestrians can reach a seat and a conversation from the promenade', () => {
  const map = buildCity(companies);
  const bank = map.lots.find(l => l.id === 'fs-onboard-01');
  const { grid, mask, spots } = layout(map);
  for (const kind of ['bench', 'chat', 'meal']) {
    const reachable = spots.find(s => s.kind === kind && s.places.every(a =>
      Math.hypot(a.x - bank.cx, a.y - bank.bottom) < 300 &&
      astar(grid, 15, 30, a.tx, a.ty, { allow: i => mask[i] })));
    assert.ok(reachable, kind);
  }
});

test('city and park approaches are adjacent, on footpaths, off rails and clear of entrances', () => {
  for (const map of [buildCity(companies), buildPark(companies)]) {
    const { grid, mask, spots } = layout(map);
    assert.ok(spots.some(s => s.kind === 'bench'));
    assert.ok(spots.some(s => s.kind === 'chat'));
    assert.ok(spots.some(s => s.kind === 'meal'), map.place + ' needs a reachable table');
    for (const spot of spots) {
      for (const a of spot.places) {
        assert.ok(grid.walkable(a.tx, a.ty) && mask[grid.idx(a.tx, a.ty)]);
        assert.ok(!map.tram.rails.some(([x, y]) => x === a.tx && y === a.ty));
        assert.ok(!map.lots.some(l => Math.hypot(l.stand.x - a.x, l.stand.y - a.y) < 30));
        if (spot.prop) assert.ok(Math.hypot(spot.prop.x - a.x, spot.prop.y - a.y) <= 28);
      }
      if (spot.kind === 'chat') {
        const [a, b] = spot.places;
        assert.equal(Math.hypot(a.x - b.x, a.y - b.y), 16);
        assert.equal(a.dir, 'right');
        assert.equal(b.dir, 'left');
      }
    }
  }
});

test('a conversation never spans the width of a narrow north-south path', () => {
  const grid = new Grid(6, 8), mask = new Uint8Array(48);
  for (let y = 0; y < grid.h; y++) for (const x of [1, 2]) mask[grid.idx(x, y)] = 1;
  assert.equal(activitySpots({ props: [] }, grid, mask).length, 0);
  mask.fill(1);
  const spots = activitySpots({ props: [] }, grid, mask);
  assert.ok(spots.length);
  for (const spot of spots) {
    const [a, b] = spot.places;
    assert.ok(spot.passage.some(p => p.tx === a.tx - 1 && p.ty === a.ty));
    assert.ok(spot.passage.some(p => p.tx === b.tx + 1 && p.ty === b.ty));
  }
});

test('a blocked or disconnected seat is skipped, never snapped across a wall', () => {
  const map = { props: [{ name: 'bench', x: 40, y: 47 }] };
  const grid = new Grid(5, 6), mask = new Uint8Array(30).fill(1);
  const seats = () => activitySpots(map, grid, mask).filter(s => s.kind === 'bench');
  assert.equal(seats().length, 1);
  grid.set(2, 3, 0);
  assert.equal(seats().length, 0);
  grid.set(2, 3, 1);
  mask[grid.idx(2, 3)] = 0;
  assert.equal(seats().length, 0);
});

test('a shared conversation starts only on the second arrival and expires for both people', () => {
  const book = new Reservations(), a = {}, b = {}, c = {};
  const spot = { kind: 'chat', places: [{ tx: 2, ty: 1 }, { tx: 3, ty: 1 }] };
  const plan = book.reserve(spot, [a, b], 6000);
  assert.ok(plan);
  assert.equal(book.reserve({ places: [{ tx: 3, ty: 1 }] }, [c], 8000), null);
  book.arrive(a);
  book.advance(3000);
  assert.equal(plan.phase, 'going');
  book.arrive(b);
  assert.equal(plan.phase, 'active');
  book.advance(5900);
  assert.equal(a.activity, plan);
  book.advance(200);
  assert.ok(!a.activity && !b.activity && !book.active.size);
  assert.ok(book.reserve(spot, [b, c], 5000));
});

test('failed routes, interruption and shutdown release the entire reservation', () => {
  const book = new Reservations(), a = {}, b = {};
  const spot = { places: [{ tx: 1, ty: 1 }] };
  book.reserve(spot, [a], 5000);
  book.advance(35000);
  assert.equal(book.active.size, 0);
  assert.ok(!a.activity);
  book.reserve(spot, [b], 5000);
  book.arrive(b);
  book.cancel(b.activity);
  const next = book.reserve(spot, [a], 5000);
  assert.ok(next);
  book.clear();
  assert.equal(book.active.size, 0);
  assert.ok(!a.activity && !b.activity);
});

test('the town clock changes the length of breaks without starving the night shift', () => {
  function visit(kind, hour) {
    const book = new Reservations(), person = { s: { scene: { hourNow: () => hour } } };
    const plan = book.reserve({ kind, places: [{ tx: 2, ty: 2 }] }, [person], 10000);
    book.arrive(person);
    book.advance(30000);
    assert.equal(book.active.size, 0);
    return plan;
  }
  assert.ok(visit('meal', 12).duration > visit('meal', 9).duration);
  assert.ok(visit('fish', 6).duration > visit('fish', 14).duration);
  assert.equal(visit('bench', 23).period, 'night');
  assert.ok(visit('bench', 23).duration > 0);
});

test('a late walker yields the booking if the player takes their place, but not while talking', () => {
  const book = new Reservations(), player = { x: 160, y: 160 };
  const a = { s: { scene: { player } } }, b = {};
  const chat = { kind: 'chat', places: [{tx:2,ty:2,x:40,y:44},{tx:3,ty:2,x:56,y:44}] };
  const r = book.reserve(chat, [a,b], 8000);
  book.arrive(a);
  player.x = 55; player.y = 44;
  book.advance(100);
  assert.ok(a.activity, 'a passing player has time to cross');
  book.advance(1500);
  assert.equal(book.active.size, 0);
  assert.equal(b.activity, null);
  assert.equal(book.reserve(chat, [a,b], 8000), null, 'no booking on top of player');
  player.x = 90;
  const next = book.reserve(chat, [a,b], 8000);
  book.arrive(a); book.arrive(b);
  a.talking = true; player.x = 40;
  book.advance(25000);
  assert.equal(b.activity, next);
  a.talking = false;
  book.advance(12000);
  assert.ok(!a.activity && !b.activity && r !== next);
});

test('a second plan cannot take the passing lane or the same seat from the other side', () => {
  const book = new Reservations(), prop = { name:'bench', x:40, y:40 };
  const spot = (tx,ty) => ({kind:'bench', places:[{tx,ty}]});
  assert.ok(book.reserve({ ...spot(2,3), prop }, [{}], 5000));
  assert.equal(book.reserve({ ...spot(2,1), prop }, [{}], 5000), null);
  assert.equal(book.reserve({kind:'chat',places:[{tx:2,ty:2},{tx:3,ty:2}], passage:[{tx:2,ty:3},{tx:3,ty:3}]}, [{},{}], 5000), null);
});
