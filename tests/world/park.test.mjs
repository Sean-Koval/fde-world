// Harbor Park's map (no browser): the second business park is for walking too, so this checks the built map the
// way walkways.test.mjs checks the city.
//   node tests/world/park.test.mjs
// What it proves, on the map buildPark makes from the real company list (and from a short list):
//   1. every company whose vertical has no district in the city stands in Harbor Park, each with a lot of its own
//      and a building whose look fits it, and every city company stays in the city (places.js agrees);
//   2. every walking-lane tile (the north walk, the ring round the green, the south walk, the boardwalk and the
//      pier) is paved, inside no building and under no prop;
//   3. every door opens onto a clear tile that reaches a walking lane within a few steps;
//   4. everywhere paved is one connected network: doors, the green, the tram platform, the pier and the way west
//      to the Docks;
//   5. the tram's rails are paved and clear, round the green (plus the Harbor Park line west from it), with its
//      stop's platform beside them;
//   6. no prop was dropped for want of room, none stands on water or on a lane, and none touches another;
//   (8, 9: every boat floats along its whole run and clears the pier; the deck at the pier's end is open and furnished)
//      and every district has at least two things and a shrub that no other has (world/park-districts.js), off the boardwalk;
//   7. the west gate lines up with the Docks' east path (rows and the y mapping both ways).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { buildCity, PROP_META, lotBoxes, blockedTiles, isPedTile, CITY_VERTICALS } from '../../game/src/world/citymap.js';
import { HARBOR_PARK } from '../../game/src/world/docksmap.js';   // the Docks' east path
import { buildPark, PARK_DISTRICTS, PARK_BUILDING_META, WEST_GATE, DOCKS_GATE, gateToDocksY, docksToGateY, T, harbourBoats } from '../../game/src/world/parkmap.js';
import { placeOf, wayTo } from '../../game/src/world/places.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const index = JSON.parse(readFileSync(path.join(ROOT, 'game/src/data/index.json'), 'utf8'));
let fails = 0, checks = 0;
const check = (ok, msg) => { checks++; if (!ok) { fails++; if (fails < 40) console.error('FAIL', msg); } };

const propBase = (p) => {
  const m = PROP_META[p.name]; const left = p.x - m.a[0] * m.w, top = p.y - m.a[1] * m.h;
  return { x: left + m.c[0], y: top + m.c[1], w: m.c[2], h: m.c[3] };
};
const cos = index.scenarios.map(s => ({ id: s.id, vertical: s.vertical, tier: s.tier, company: s.company }));

// 1. who stands where
const parkCos = cos.filter(c => !CITY_VERTICALS.includes(c.vertical));
check(parkCos.length === 10, `ten companies have no district in the city (${parkCos.length})`);
check(parkCos.every(c => placeOf(c) === 'park') && cos.filter(c => CITY_VERTICALS.includes(c.vertical)).every(c => placeOf(c) === 'city'), 'places.js puts each company in the place its vertical belongs to');
check(parkCos.every(c => wayTo(c, 'city').includes('tram')) && parkCos.every(c => wayTo(c, 'park') === ''), 'the way to a park company from the city names the tram');
const city = buildCity(cos);
check(city.lots.filter(l => l.kind === 'company').length === cos.length - parkCos.length, 'the city builds only its own companies');
check(!city.lots.some(l => l.kind === 'company' && !CITY_VERTICALS.includes(l.company.vertical)), 'no park company in the city');

for (const [label, list] of [['all companies', cos], ['three companies', parkCos.slice(0, 3)]]) {
  const park = buildPark(list);
  park.companies = park.lots.filter(l => l.kind === 'company');
  const { W, H } = park, g = park.ground, idx = (x, y) => y * W + x, inMap = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
  const expect = list.filter(c => placeOf(c) === 'park');
  check(park.companies.length === expect.length, `${label}: one lot per park company (${park.companies.length} of ${expect.length})`);
  check(new Set(park.companies.map(l => l.id)).size === park.companies.length, `${label}: no company twice`);
  for (const l of park.companies) {
    const d = PARK_DISTRICTS.find(x => x.vertical === l.company.vertical);
    check(!!d && d.slots.some(s => s[2] === l.style), `${label}: ${l.id} stands in its district (${l.company.vertical}, ${l.style})`);
    check(!!PARK_BUILDING_META[l.style], `${label}: ${l.id} has park art (${l.style})`);
  }
  if (label === 'all companies') {
    const styles = new Set(park.companies.map(l => l.style));
    check(styles.size === 10, `every park company has a building of its own look (${styles.size} looks)`);
  }

  // what stands where
  const building = new Uint8Array(W * H), prop = new Array(W * H).fill(null);
  const boxes = park.lots.map(l => ({ l, b: lotBoxes(l) }));
  for (const { b } of boxes) for (const [x, y] of blockedTiles(b.footprint)) building[idx(x, y)] = 1;
  const props = park.props.filter(p => PROP_META[p.name]);
  for (const p of props) for (const [x, y] of blockedTiles(propBase(p))) if (inMap(x, y)) prop[idx(x, y)] = p;
  const water = (x, y) => g[y][x].startsWith('water');
  const open = (x, y) => inMap(x, y) && isPedTile(g[y][x]) && !building[idx(x, y)] && !prop[idx(x, y)];
  const walk = (x, y) => inMap(x, y) && !water(x, y) && !building[idx(x, y)] && !prop[idx(x, y)];
  const name = (x, y) => `tile ${x},${y} (${g[y]?.[x]}${prop[idx(x, y)] ? ', ' + prop[idx(x, y)].name : ''}${building[idx(x, y)] ? ', building' : ''})`;

  // 2. lanes
  const lanes = new Set(park.lanes);
  check(lanes.size > 300, `${label}: the park has its walking lanes (${lanes.size} tiles)`);
  for (const i of lanes) { const x = i % W, y = (i / W) | 0; check(open(x, y), `${label}: lane ${name(x, y)} is paved and clear`); }

  // 3. doors
  const laneDist = (sx, sy, max) => {
    const seen = new Set([idx(sx, sy)]); let q = [[sx, sy]];
    for (let d = 0; d <= max; d++) {
      const nq = [];
      for (const [x, y] of q) {
        if (lanes.has(idx(x, y))) return d;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (walk(nx, ny) && !seen.has(idx(nx, ny))) { seen.add(idx(nx, ny)); nq.push([nx, ny]); } }
      }
      q = nq;
    }
    return -1;
  };
  for (const { l, b } of boxes) {
    const dx = Math.floor((b.apron.x + b.apron.w / 2) / T), foot = Math.floor((b.footprint.y + b.footprint.h) / T);
    let dy = foot; while (dy < H && !walk(dx, dy)) dy++; // the first clear tile straight out of the door
    check(dy - foot <= 2, `${label}: ${l.id}'s door opens onto a clear tile (${name(dx, foot)})`);
    const far = l.kind === 'home' ? 14 : 6, d = laneDist(dx, dy, far); // (a house on the hill has a garden path first)
    check(d >= 0, `${label}: ${l.id}'s door reaches a walking lane within ${far} steps (${d})`);
  }

  // 4. one network of paved tiles, from the west gate
  const paved = [];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (open(x, y)) paved.push(idx(x, y));
  const start = idx(0, WEST_GATE.y0 + 1);
  check(open(0, WEST_GATE.y0 + 1), `${label}: the west gate is open boardwalk`);
  const seen = new Set([start]); const q = [start];
  while (q.length) {
    const i = q.pop(), x = i % W, y = (i / W) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy, j = idx(nx, ny); if (open(nx, ny) && !seen.has(j)) { seen.add(j); q.push(j); } }
  }
  // grass is walkable too, so a paved island joined by lawn still counts; but every lane and the platform must be on the paved network
  const lost = [...lanes].filter(i => !seen.has(i));
  check(!lost.length, `${label}: every lane joins the paved network from the west gate (${lost.length} cut off, e.g. ${lost.slice(0, 3).map(i => name(i % W, (i / W) | 0)).join('; ')})`);
  const pf = park.tramStops[0].platform;
  check(seen.has(idx(pf.x0, pf.y0)) || seen.has(idx(pf.x1, pf.y1)), `${label}: the tram platform is on the network`);
  check(paved.filter(i => !seen.has(i)).length < 20, `${label}: almost every paved tile is on one network (${paved.filter(i => !seen.has(i)).length} apart)`);

  // 5. rails
  const rails = park.tram.rails;
  check(rails.length > 40, `${label}: the tram has a loop (${rails.length} rail tiles)`);
  for (const [x, y] of rails) check(open(x, y), `${label}: rail ${name(x, y)} is paved and clear`);
  const gr = park.green;
  const branch = new Set((park.tram.branch?.rails || []).map(([x, y]) => idx(x, y)));
  check(rails.filter(([x, y]) => !branch.has(idx(x, y))).every(([x, y]) => x >= gr.x0 - 1 && x <= gr.x1 + 1 && y >= gr.y0 - 1 && y <= gr.y1 + 1), `${label}: the loop runs round the green`);
  check(branch.size > 0 && [...branch].every(i => (i / W | 0) === gr.y1 && i % W < gr.x0), `${label}: the Harbor Park line runs west from the loop (${branch.size} rail tiles)`);
  check(park.tramStops.length === 1 && park.tramStops[0].id === 'park', `${label}: one stop, the park's own`);
  check(rails.some(([x, y]) => y === pf.y0 + 1 && x >= pf.x0 && x <= pf.x1), `${label}: the platform stands beside the rails`);

  // 6. props
  check(!park.dropped.length, `${label}: no prop dropped for want of room (${park.dropped.map(d => d.name).join(', ')})`);
  for (const p of props) {
    const b = propBase(p);
    for (const [x, y] of blockedTiles(b)) {
      check(inMap(x, y) && !water(x, y), `${label}: ${p.name} at ${Math.round(p.x)},${Math.round(p.y)} stands on land`);
      check(!lanes.has(idx(x, y)), `${label}: ${p.name} at ${Math.round(p.x)},${Math.round(p.y)} is off the lanes`);
    }
    const hit = boxes.find(({ b: bb }) => b.x < bb.base.x + bb.base.w && b.x + b.w > bb.base.x && b.y < bb.base.y + bb.base.h && b.y + b.h > bb.base.y);
    check(!hit, `${label}: ${p.name} at ${Math.round(p.x)},${Math.round(p.y)} is not inside a building (${hit?.l.id})`);
    const door = boxes.find(({ b: bb }) => b.x < bb.apron.x + bb.apron.w && b.x + b.w > bb.apron.x && b.y < bb.apron.y + bb.apron.h && b.y + b.h > bb.apron.y);
    check(!door, `${label}: ${p.name} at ${Math.round(p.x)},${Math.round(p.y)} keeps clear of a door (${door?.l.id})`);
  }
  const solid = props.filter(p => PROP_META[p.name].c[2] > 0);
  for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) {
    const a = propBase(solid[i]), b = propBase(solid[j]);
    check(!(a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y), `${label}: ${solid[i].name} and ${solid[j].name} don't overlap`);
  }

  const kit = props.filter(p => p.name.startsWith('kit_')), where = new Map();
  for (const p of kit) where.set(p.name, (where.get(p.name) || new Set()).add(p.district));
  check([...where.values()].every(s => s.size === 1), `${label}: nothing of one district's stands in another`);
  if (label === 'all companies') for (const d of PARK_DISTRICTS) { const own = new Set(kit.filter(p => p.district === d.name).map(p => p.name)); check(own.size >= 3, `${d.name} has things and a shrub of its own (${[...own].join(', ')})`); }
  for (const p of kit.filter(p => PROP_META[p.name].c[2] > 0)) for (const [x, y] of blockedTiles(propBase(p))) check(!g[y][x].startsWith('floor') && g[y][x] !== 'path', `${label}: ${p.name} keeps off the boardwalk and the paths`);

  // 7. the way west to the Docks
  const end = park.ends.find(e => e.dir === 'west');
  check(!!end && end.zone === 'docks' && end.y0 === WEST_GATE.y0 && end.y1 === WEST_GATE.y1, `${label}: the west end leads to the Docks on rows ${WEST_GATE.y0}-${WEST_GATE.y1}`);
  for (let y = WEST_GATE.y0; y <= WEST_GATE.y1; y++) check(open(0, y) && open(1, y), `${label}: gate row ${y} is open at the edge`);
  // 8. every boat floats: each hull's whole footprint is water, a boat under way along its whole run (so none ever sails through the pier or its deck)
  const boats = harbourBoats(park)
  for (const b of boats) {
    const [from, to] = b.run || [b.x, b.x], xs = Array.from({ length: Math.floor((to - from) / 4) + 1 }, (_, i) => from + i * 4);
    check(!b.run || (b.x >= from && b.x <= to), `${label}: the ${b.kind} starts on its run`);
    const dry = [];
    for (const cx of xs) for (let y = b.y - b.hull; y < b.y; y += 2) for (let x = cx - b.w / 2 + 2; x < cx + b.w / 2 - 2; x += 2) {
      if (x < 0 || x >= W * T) continue; // (off the map: nobody sees it)
      const n = g[Math.floor(y / T)]?.[Math.floor(x / T)];
      if (!n || !n.startsWith('water')) dry.push(`${Math.floor(x / T)},${Math.floor(y / T)}:${n}`);
    }
    check(dry.length === 0, `${label}: the ${b.kind} boat floats, its hull all on water${dry.length ? ' (on ' + [...new Set(dry)].slice(0, 4).join(' ') + ')' : ''}`);
    for (const [, , x, y] of b.tie || []) check(!g[Math.floor((y - 1) / T)][Math.floor(x / T)].startsWith('water'), `${label}: the ${b.kind}'s rope is made fast to the quay (${x},${y})`);
  }
  const still = boats.filter(b => !b.run); // two that lie still never lie in each other
  for (let i = 0; i < still.length; i++) for (let j = i + 1; j < still.length; j++) { const a = still[i], b = still[j]; check(Math.abs(a.x - b.x) >= (a.w + b.w) / 2 || a.y - a.hull >= b.y || b.y - b.hull >= a.y, `${label}: the ${a.kind} and the ${b.kind} have room`); }
  check(boats.filter(b => b.run).length >= 3, `${label}: something is always under way`);

  // 9. the end of the pier: a deck you can reach and stand on, with the light, a seat and the telescope, and its front edge open where the railing is
  const d = park.pierHead, stand = [];
  for (let y = d.y0; y <= d.y1; y++) for (let x = d.x0; x <= d.x1; x++) { check(g[y][x] === 'floor_wood', `${label}: the deck is planked at ${x},${y}`); if (open(x, y)) { stand.push([x, y]); check(seen.has(idx(x, y)), `${label}: you can walk to ${name(x, y)}`); } }
  check(stand.length >= 11, `${label}: there is room on the deck (${stand.length} of 18 tiles)`);
  const onDeck = (n) => props.some(p => p.name === n && p.x >= d.x0 * T && p.x <= (d.x1 + 1) * T && p.y >= d.y0 * T && p.y <= (d.y1 + 1) * T);
  for (const n of ['pier_light', 'pier_scope', 'bench']) check(onDeck(n), `${label}: ${n} stands on the deck`);
  for (let x = d.gap[0] / T; x < d.gap[1] / T; x++) check(open(x, d.y1) && water(x, d.y1 + 1), `${label}: the gap in the deck's railing opens on the water (${x})`);
}
check(DOCKS_GATE.y0 === HARBOR_PARK.y0 && DOCKS_GATE.y1 === HARBOR_PARK.y1, 'the park and the Docks agree on the Docks\' east path rows');
check(gateToDocksY(docksToGateY(200)) === 200 && Math.floor(gateToDocksY(WEST_GATE.y0 * T + 8) / T) === HARBOR_PARK.y0, 'the gate rows map onto the Docks\' path rows and back');

console.log(`${fails ? 'FAIL' : 'ok'} park map: ${checks} checks${fails ? `, ${fails} failed` : ''}`);
process.exit(fails ? 1 : 0);
