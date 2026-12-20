// The tram network (no browser): the city's loop and Harbor Park's loop are one line, not two separate circles.
//   node tests/world/tramline.test.mjs
// What it proves, on the maps buildCity and buildPark make from the real company list:
//   1. each place has a branch: unbroken rails from a junction on its loop straight out to the map's edge, every
//      tile of it on the loop's side of the edge, joined to the loop at the junction;
//   2. the two ends point at each other: the city's runs out of the south edge, through the gateway that leads to
//      the Docks, and the park's runs out of its west edge, toward the Docks (the Docks lie south of the city and
//      west of the park);
//   3. the junction is where the line's stop is: the city's Harbor Junction stop stands on the loop beside it, and
//      the park's one stop is on the loop's side that runs straight on into the branch;
//   4. in the Docks between them the line comes in over the north edge and leaves over the east edge, unbroken,
//      on paving, above the quay; and it lines up with both neighbours where walking across does: down the Docks'
//      path in the same place as the city's rails leave down its south gateway, and out of the east edge on the row
//      that Harbor Park's rails come in on (the same rows apart as the Docks' path and the park's boardwalk);
//   5. places.js lists the same stops by the same names as the maps, every city stop rides through to Harbor Park
//      and the park's stop rides to Harbor Junction, and the network text names every stop.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { buildCity } from '../../game/src/world/citymap.js';
import { buildPark, gateToDocksY, docksToGateY } from '../../game/src/world/parkmap.js';
import { TRAM_NETWORK, PLACES, tramRoute, tramNetworkText } from '../../game/src/world/places.js';
import { zoneByDir } from '../../game/src/world/zones.js';
import { docksRails, docksLinePath } from '../../game/src/world/docksline.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const index = JSON.parse(readFileSync(path.join(ROOT, 'game/src/data/index.json'), 'utf8'));
const companies = (index.scenarios || index).map(s => ({ id: s.id, company: s.company, vertical: s.vertical, tier: s.tier }));
let fails = 0, checks = 0;
const check = (ok, msg) => { checks++; if (!ok) { fails++; console.error('FAIL', msg); } else console.log('  ok', msg); };

const T = 16;
const tile = ([px, py]) => [Math.floor(px / T), Math.floor(py / T)];
for (const [label, m, edge] of [['city', buildCity(companies), 'south'], ['park', buildPark(companies), 'west']]) {
  const b = m.tram.branch;
  check(!!b && b.rails.length > 10, `${label}: the tram has a branch off its loop (${b?.rails.length} rail tiles)`);
  if (!b) continue;
  const key = (x, y) => `${x},${y}`;
  const loop = new Set(m.tram.rails.map(([x, y]) => key(x, y)));
  for (const [x, y] of b.rails) loop.delete(key(x, y));
  const [jx, jy] = tile(b.junction);
  check(loop.has(key(jx, jy)), `${label}: the junction (${jx},${jy}) is on the loop`);
  // unbroken: walking from the junction along the branch, one tile at a time, reaches every branch tile
  const want = new Set(b.rails.map(([x, y]) => key(x, y)));
  const [ex, ey] = { south: [0, 1], west: [-1, 0], north: [0, -1], east: [1, 0] }[edge];
  let x = jx + ex, y = jy + ey, n = 0;
  while (want.has(key(x, y))) { want.delete(key(x, y)); n++; x += ex; y += ey; }
  check(want.size === 0 && n === b.rails.length, `${label}: the branch runs straight ${edge} from the junction with no gap (${n} of ${b.rails.length})`);
  const last = { south: y - ey === m.H - 1, west: x - ex === 0 }[edge];
  check(last, `${label}: the branch reaches the ${edge} edge of the map`);
  check(b.dir === edge, `${label}: the branch says it leaves ${edge} (${b.dir})`);
  const [ox, oy] = b.edge;
  check(edge === 'south' ? oy > m.H * T : ox < 0, `${label}: the line's far end lies past the map's edge (${ox},${oy})`);
  // where it leads
  if (label === 'city') {
    check(zoneByDir('south')?.id === 'docks', 'city: the south edge, where the line leaves, leads to the Docks');
    const gate = m.ends.find(e => e.dir === 'south' && Math.abs(e.x - (jx + 0.5)) < 3);
    check(!!gate, `city: the line leaves through a south gateway (${gate ? Math.floor(gate.x) : 'none'})`);
    check(b.to === 'park', 'city: the branch goes to Harbor Park');
  } else {
    check(m.ends.some(e => e.dir === 'west' && e.zone === 'docks'), 'park: the west edge, where the line leaves, is the way to the Docks');
    check(b.to === 'city', 'park: the branch goes to the city');
  }
  // the line's stop
  const st = m.tramStops.find(s => s.id === PLACES[label].tramStop);
  check(!!st, `${label}: the line's stop ${PLACES[label].tramStop} is on the map`);
  if (st) {
    const [sx, sy] = tile([st.rail.x, st.rail.y]);
    check(sx === jx || sy === jy, `${label}: the line's stop (${sx},${sy}) is on the same straight as the junction (${jx},${jy}), so the tram runs straight in`);
    check(Math.abs(sx - jx) + Math.abs(sy - jy) < 12, `${label}: and close to it (${Math.abs(sx - jx) + Math.abs(sy - jy)} tiles)`);
  }
  // names agree
  const listed = TRAM_NETWORK[label];
  check(listed.length === m.tramStops.length && listed.every(s => m.tramStops.find(t => t.id === s.id)?.name === s.name),
    `${label}: places.js lists the same stops by the same names (${m.tramStops.map(s => s.name).join(', ')})`);
}
// the Docks, between the two ends: the line comes in over the north edge (from the city above) and leaves over the
// east edge (into Harbor Park), unbroken, on paving, clear of the path to the quay, the quay and the trees
{
  const ZW = 40;
  const src = readFileSync(path.join(ROOT, 'game/src/scenes/zone-docks.js'), 'utf8');
  check(/exit: 'north'/.test(src), 'docks: the north edge is the way to the city');
  check(/sideExit[\s\S]*?to: 'park'/.test(src), 'docks: the east edge is the way to Harbor Park');
  const rails = docksRails(ZW), set = new Set(rails.map(([x, y]) => `${x},${y}`));
  const nb = ([x, y]) => [[1, 0], [-1, 0], [0, 1], [0, -1]].filter(([dx, dy]) => set.has(`${x + dx},${y + dy}`)).length;
  check(rails.some(([, y]) => y === 0) && rails.some(([x]) => x === ZW - 1), `docks: the line runs from the north edge to the east edge (${rails.length} rail tiles)`);
  check(rails.filter(r => nb(r) === 1).length === 2 && rails.every(r => nb(r) >= 1 && nb(r) <= 2), 'docks: one unbroken line with two ends');
  const pathM = src.match(/PATH = \{ x0: (\d+), x1: (\d+), y1: (\d+) \}/), quay = src.match(/QUAY = \{ x0: (\d+), x1: (\d+), y0: (\d+), y1: (\d+) \}/);
  // the rails meet the maps on either side where walking across those edges does
  const city = buildCity(companies), park = buildPark(companies);
  const cityCol = city.tram.branch.rails[0][0], gate = city.ends.find(e => e.dir === 'south' && Math.abs(e.x - (cityCol + 0.5)) < 3);
  const gateX0 = gate ? Math.floor(gate.x) - 1 : NaN; // a gateway is three tiles wide, its end marker on the middle one
  const inCol = rails.find(([, y]) => y === 0)?.[0];
  check(!!pathM && inCol - +pathM[1] === cityCol - gateX0, `docks: the line comes in from the city in the same place on the way down (city col ${cityCol} of its gateway ${gateX0}-${gateX0 + 2}; docks col ${inCol} of the path ${pathM?.[1]}-${pathM?.[2]})`);
  const outRow = rails.find(([x]) => x === ZW - 1)?.[1], parkRow = park.tram.branch.rails[0][1];
  check(gateToDocksY(parkRow * T + 8) === outRow * T + 8 && docksToGateY(outRow * T + 8) === parkRow * T + 8, `docks: the line leaves for Harbor Park on the row the park's line comes in on (docks row ${outRow}, park row ${parkRow}, the same rows apart as the walking path and the boardwalk)`);
  check(+pathM?.[1] <= inCol && inCol <= +pathM?.[2], 'docks: the line comes down the path from the city, as the city\'s comes down its gateway');
  check(!!quay && rails.every(([, y]) => y < +quay[3]), 'docks: it runs on the grass above the quay');
  check(/isDocksRail\(x, y, ZW\)\) return 'plaza'/.test(src), 'docks: the rails lie on paving');
  const line = docksLinePath(ZW, T);
  check(line[0][1] < 0 && line[line.length - 1][0] > ZW * T, 'docks: the passing tram comes in and goes out past the edges');
}

// rides
for (const s of TRAM_NETWORK.city) {
  const r = tramRoute('city', s.id);
  check(r[r.length - 1] === 'Harbor Park' && r.includes('Harbor Junction') && r[0] === s.name, `a ride from ${s.name} goes ${r.join(' > ')}`);
}
check(tramRoute('park', 'park').join(' > ') === 'Harbor Park > Harbor Junction', `a ride from Harbor Park goes ${tramRoute('park', 'park').join(' > ')}`);
const text = tramNetworkText();
check([...TRAM_NETWORK.city, ...TRAM_NETWORK.park].every(s => text.includes(s.name)), `the network text names every stop (${text})`);

console.log(fails ? `FAIL ${fails} of ${checks} checks on the tram network` : `ok   the two loops are one tram network (${checks} checks)`);
process.exit(fails ? 1 : 0);
