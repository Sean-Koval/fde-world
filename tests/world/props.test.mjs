// Street props never overlap: builds the city map and checks every lamp, bench, bin, mailbox, café table,
// bike rack, tram shelter, tree and the rest against each other, the water, the buildings and their doors,
// and that the paving still joins up. (Clear walking lanes are walkways.test.mjs's job.) Sizes come straight from the art files, so a wrong size table fails too.
//   node tests/world/props.test.mjs
import { BLD } from '../../game/src/world/bld3d-meta.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { buildCity, districtSignBox, PROP_META, BUILDING_META, FOLIAGE, lotBoxes, blockedTiles, overlaps, isPedTile, BENCH_FACING, isBikeRack, LAMPS, W, H, T } from '../../game/src/world/citymap.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const json = (p) => JSON.parse(readFileSync(path.join(ROOT, p), 'utf8'));
const PF = json('game/src/assets/props.json').frames, BF = json('game/src/assets/buildings.json').frames;
const index = json('game/src/data/index.json');
let fails = 0;
const check = (ok, msg) => { if (!ok) { fails++; console.error('FAIL', msg); } };

// 1. the size table the map uses matches the art
for (const [name, m] of Object.entries(PROP_META)) {
  const f = PF[name]; if (!f) continue; // placeholder art (no frame yet)
  check(f.w === m.w && f.h === m.h, `${name} size ${m.w}x${m.h} but art is ${f.w}x${f.h}`);
  check(Math.abs(f.anchor[0] - m.a[0]) < 1e-3 && Math.abs(f.anchor[1] - m.a[1]) < 1e-3, `${name} anchor differs from art`);
  if (f.collide) check(f.collide.x === m.c[0] && f.collide.y === m.c[1] && f.collide.w === m.c[2] && f.collide.h === m.c[3], `${name} base differs from art`);
}
// a tree's second shape is drawn in place of the first (world/trees.js), so it must stand on the same spot: same
// size, anchor and trunk base; the round seat's front half lines up with its back half
for (const [a, b] of [['tree_round', 'tree_round_b'], ['tree_pine', 'tree_pine_b'], ['tree_seat', 'tree_seat_front']]) {
  const fa = PF[a], fb = PF[b]; check(!!fa && !!fb, `no art for ${!fa ? a : b}`); if (!fa || !fb) continue;
  check(fa.w === fb.w && fa.h === fb.h && fa.anchor[0] === fb.anchor[0] && fa.anchor[1] === fb.anchor[1], `${b} doesn't line up with ${a}`);
  if (fb.collide) check(JSON.stringify(fa.collide) === JSON.stringify(fb.collide), `${b} stands on a different base from ${a}`);
}
for (const [name, m] of Object.entries(BUILDING_META)) {
  const b3 = BLD[name], f = b3 ? { ...b3, door: { x: b3.door.x, y: b3.h } } : BF[`${name}_a`] || BF[name]; check(!!f, `no art for building ${name}`); if (!f) continue;
  check(f.w === m.w && f.h === m.h, `${name} building size differs from art`);
  if (f.footprint) check(f.footprint.x === m.fp[0] && f.footprint.y === m.fp[1] && f.footprint.w === m.fp[2] && f.footprint.h === m.fp[3], `${name} footprint differs from art`);
  if (f.door) check(f.door.x === m.door[0] && f.door.y === m.door[1], `${name} door differs from art`);
}

// boxes from the art itself
const boxes = (p) => {
  const f = PF[p.name] || PF[`${p.name}_0`]; const m = PROP_META[p.name];
  const w = f ? f.w : m.w, h = f ? f.h : m.h, a = f ? f.anchor : m.a, c = f && f.collide ? [f.collide.x, f.collide.y, f.collide.w, f.collide.h] : m.c;
  const left = p.x - a[0] * w, top = p.y - a[1] * h;
  return { sprite: { x: left, y: top, w, h }, base: { x: left + c[0], y: top + c[1], w: c[2], h: c[3] } };
};
const shrink = (r, k) => ({ x: r.x + k, y: r.y + k, w: r.w - 2 * k, h: r.h - 2 * k });
const tileAt = (g, px, py) => g[Math.floor(py / T)]?.[Math.floor(px / T)] || 'grass';

const cos = index.scenarios.map(s => ({ id: s.id, vertical: s.vertical, tier: s.tier, company: s.company }));
for (const [label, list] of [['all companies', cos], ['first five companies', cos.slice(0, 5)]]) {
  const city = buildCity(list);
  const props = city.props.filter(p => PROP_META[p.name]).map(p => ({ ...p, ...boxes(p) }));
  const furn = props.filter(p => !FOLIAGE.has(p.name)), fol = props.filter(p => FOLIAGE.has(p.name));
  const lb = city.lots.map(lotBoxes).filter(Boolean);
  const where = (p) => `${p.name} at tile ${(p.x / T).toFixed(1)},${(p.y / T).toFixed(1)}`;
  // 2. no two pieces of street furniture drawn over each other
  for (let i = 0; i < furn.length; i++) for (let j = i + 1; j < furn.length; j++)
    check(!overlaps(shrink(furn[i].sprite, 1), shrink(furn[j].sprite, 1)), `${label}: ${where(furn[i])} overlaps ${where(furn[j])}`);
  // nor standing in a tree or bush
  for (const a of furn) for (const b of fol) check(!overlaps(a.base, b.base, 2), `${label}: ${where(a)} stands in ${where(b)}`);
  for (let i = 0; i < fol.length; i++) for (let j = i + 1; j < fol.length; j++) check(!overlaps(fol[i].base, fol[j].base), `${label}: ${where(fol[i])} overlaps ${where(fol[j])}`);
  const signs = city.districts.map(districtSignBox);
  for (const p of props) {
    for (const sg of signs) check(!overlaps(shrink(p.sprite, 3), sg.sprite), `${label}: ${where(p)} covers a district sign`);
    // 3. nothing in the water or a hedge, inside a building, or in front of a door
    for (const [cx, cy] of [[p.base.x, p.base.y], [p.base.x + p.base.w - 1, p.base.y], [p.base.x, p.base.y + p.base.h - 1], [p.base.x + p.base.w - 1, p.base.y + p.base.h - 1]]) {
      const t = tileAt(city.ground, cx, cy);
      check(!/^road|^crosswalk|^water|^hedge/.test(t), `${label}: ${where(p)} stands on ${t}`);
    }
    for (const b of lb) {
      check(!overlaps(p.base, b.footprint), `${label}: ${where(p)} is inside a building`);
      if (!FOLIAGE.has(p.name)) check(!overlaps(p.sprite, b.apron), `${label}: ${where(p)} is in front of a door`);
      else check(!overlaps(p.base, b.apron), `${label}: ${where(p)} is in front of a door`);
    }
  }
  // 4. sidewalks still join up: props may not cut off any part of the walkable network
  const solid = new Uint8Array(W * H);
  for (const b of lb) for (const [x, y] of blockedTiles(b.footprint)) solid[y * W + x] = 1;
  const ped = (blockProps) => {
    const s = solid.slice(); if (blockProps) for (const p of props) for (const [x, y] of blockedTiles(p.base)) s[y * W + x] = 1;
    const ok = new Uint8Array(W * H); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) ok[y * W + x] = isPedTile(city.ground[y][x]) && !s[y * W + x] ? 1 : 0;
    const comp = new Int32Array(W * H).fill(-1), sizes = [];
    for (let i = 0; i < W * H; i++) {
      if (!ok[i] || comp[i] >= 0) continue;
      const q = [i]; comp[i] = sizes.length; let n = 0;
      while (q.length) { const c = q.pop(); n++; const x = c % W, y = (c / W) | 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, k = ny * W + nx; if (nx >= 0 && ny >= 0 && nx < W && ny < H && ok[k] && comp[k] < 0) { comp[k] = sizes.length; q.push(k); } } }
      sizes.push(n);
    }
    return sizes.sort((a, b) => b - a);
  };
  const before = ped(false), after = ped(true);
  check(after.length <= before.length, `${label}: props split the sidewalks into ${after.length} pieces (was ${before.length})`);
  // 5. the promenades are furnished: shade, light, seats, bins, bikes, cafés and the tram's shelters
  const n = (...k) => props.filter(p => k.includes(p.name)).length;
  const want = { lamp: 10, bench: 15, tree_round: 50, mailbox: 2, bin: 4, bike_rack: 5, cafe_table: list.length > 10 ? 4 : 0, tram_stop: 3, kiosk: 1, wayfinder: 7 }; // cafés sit in front of particular buildings
  const count = { lamp: props.filter(p => LAMPS.has(p.name)).length, bench: props.filter(p => p.name in BENCH_FACING).length, tree_round: n('tree_round'), mailbox: n('mailbox'), bin: n('bin'), bike_rack: props.filter(p => isBikeRack(p.name)).length, wayfinder: n('wayfinder'),
    cafe_table: n('cafe_table'), tram_stop: n('tram_stop', 'tram_stop_v'), kiosk: n('kiosk') };
  for (const [k, min] of Object.entries(want)) check(count[k] >= min, `${label}: too few ${k} (${count[k]}, want ${min} or more)`);
  check(count.tram_stop === city.tramStops.length, `${label}: ${city.tramStops.length} tram stops but ${count.tram_stop} shelters`);
  console.log(`${label}: ${props.length} props (${Object.entries(count).map(([k, v]) => `${k} ${v}`).join(', ')}), ${city.dropped.length} skipped for lack of room, paving pieces ${before.length} -> ${after.length}`);
}
console.log(fails ? `FAIL ${fails} problem(s) with street props` : 'ok   street props never overlap');
process.exit(fails ? 1 : 0);
