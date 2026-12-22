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
