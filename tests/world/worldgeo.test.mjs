// The World Map's geography (game/src/world/worldgeo.js): every place on one map, no two overlapping, edges that are
// not squares, the roads and the tram line joining the places where the game joins them, the shore through the
// Docks' harbour and Harbor Park's beach, and a way from every place to every other.
//   node tests/world/worldgeo.test.mjs
import { WALKS } from '../../game/src/world/edges.js';
import { REGIONS, WORLD, outlineOf, inPoly, regionAt, inBox, LINKS, linkPoints, coastRow, routeOf, routeText, neighbours, at, ZW, ZH } from '../../game/src/world/worldgeo.js';
import { buildCity, W as CW, H as CH } from '../../game/src/world/citymap.js';
import { buildPark, PW, PH, shoreRow, WEST_GATE } from '../../game/src/world/parkmap.js';
import { docksRails } from '../../game/src/world/docksline.js';
import { ZONES } from '../../game/src/world/zones.js';

let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const byId = Object.fromEntries(REGIONS.map(r => [r.id, r]));

// 1. the places: all six, real sizes, inside the map, zones the way their edge says
check(REGIONS.length === 6 && ['city', 'park', ...ZONES.map(z => z.id)].every(id => byId[id]), 'the map has the city, Harbor Park and every side zone');
check(byId.city.w === CW && byId.city.h === CH && byId.park.w === PW && byId.park.h === PH && ZONES.every(z => byId[z.id].w === ZW && byId[z.id].h === ZH), 'every place keeps its real size in tiles');
check(REGIONS.every(r => outlineOf(r.id).every(([x, y]) => x >= 0 && y >= 0 && x <= WORLD.w && y <= WORLD.h)), 'every edge lies inside the map');
const c = (r) => [r.x + r.w / 2, r.y + r.h / 2], C = c(byId.city);
const side = { north: ([x, y]) => y < byId.city.y && Math.abs(x - C[0]) < 40, south: ([x, y]) => y > byId.city.y + byId.city.h, east: ([x]) => x > byId.city.x + byId.city.w, west: ([x]) => x < byId.city.x };
for (const z of ZONES) check(side[z.dir](c(byId[z.id])), `${z.name} lies ${z.dir} of the city, as its road end says`);
check(c(byId.park)[0] > C[0] && c(byId.park)[1] > C[1] && byId.park.x > byId.docks.x + byId.docks.w, 'Harbor Park lies south-east of the city and east of the Docks');

// 2. edges: no overlaps, not squares, everything of each place inside its own edge
let shared = 0;
for (let y = 0; y < WORLD.h; y++) for (let x = 0; x < WORLD.w; x++) if (REGIONS.filter(r => inPoly(outlineOf(r.id), x + 0.5, y + 0.5)).length > 1) shared++;
check(shared === 0, `no tile lies inside two places (${shared})`);
for (const r of REGIONS) {
  const o = outlineOf(r.id), cx = r.x + r.w / 2, cy = r.y + r.h / 2;
  const corners = [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.h], [r.x + r.w, r.y + r.h]];
  check(corners.every(([x, y]) => !inPoly(o, x, y)), `${r.name}: its edge rounds off all four corners of its box`);
  // a straight side would keep the same distance from the box all along; ours swells and dips
  const off = o.map(([x, y]) => Math.min(Math.abs(x - r.x), Math.abs(x - r.x - r.w), Math.abs(y - r.y), Math.abs(y - r.y - r.h)));
  check(Math.max(...off) - Math.min(...off) > 0.8 && Math.max(...off) < 2.5, `${r.name}: the edge wavers along each side and stays within a few tiles of the place`);
  check(inPoly(o, cx, cy) && [[0.2, 0.5], [0.8, 0.5], [0.5, 0.15], [0.5, 0.85]].every(([fx, fy]) => regionAt(Math.floor(r.x + r.w * fx), Math.floor(r.y + r.h * fy)) === r), `${r.name}: its middle and the middles of its sides are inside its edge`);
}
const companies = [{ id: 'a', company: 'A', vertical: 'financial services', tier: 2 }, { id: 'b', company: 'B', vertical: 'healthcare', tier: 3 }, { id: 'c', company: 'C', vertical: 'retail', tier: 2 }, { id: 'd', company: 'D', vertical: 'telecom', tier: 3 }, { id: 'e', company: 'E', vertical: 'education', tier: 4 }, { id: 'f', company: 'F', vertical: 'logistics', tier: 2 }, { id: 'g', company: 'G', vertical: 'energy', tier: 5 }, { id: 'h', company: 'H', vertical: 'legal', tier: 4 }];
const city = buildCity(companies), park = buildPark(companies);
const lotIn = (r, lot) => inPoly(outlineOf(r.id), r.x + lot.cx / 16, r.y + lot.bottom / 16 - 3);
check(city.lots.every(l => lotIn(byId.city, l)), `every city building stands inside the city's edge (${city.lots.length})`);
check(park.lots.every(l => lotIn(byId.park, l)), `every Harbor Park building stands inside the park's edge (${park.lots.length})`);

// 3. roads and the tram: each link runs from its own place to the other, and the tram lines up with the rails
for (const l of LINKS) {
  const p = linkPoints(l), a = p[0], b = p[p.length - 1];
  check(regionAt(Math.floor(a[0]), Math.floor(a[1]))?.id === l.a && regionAt(Math.floor(b[0]), Math.floor(b[1]))?.id === l.b, `${l.kind} link ${l.a} to ${l.b} starts in ${l.a} and ends in ${l.b}`);
  check(p.every(([x, y]) => y < coastRow(Math.floor(x))), `${l.kind} link ${l.a} to ${l.b} stays on land`);
}
for (const z of ZONES) check(LINKS.some(l => l.kind === 'walk' && l.a === 'city' && l.b === z.id), `a road joins the city and ${z.name}`);
check(['spire', 'docks', 'yard', 'works'].every(id => LINKS.filter(l => l.kind === 'walk' && l.a === 'city' && l.b === id).length === 1), 'each way out of the city has its one road (one per side, as in world/edges.js)');
{ const wk = WALKS.find(w => w.id === 'city-docks'), l = LINKS.find(x => x.kind === 'walk' && x.b === 'docks');
  check(Math.abs(l.pts[0][0] - l.pts.at(-1)[0]) < 0.01, 'the road from the city to the Docks runs straight south, lined up like the tram beside it'); }
check(LINKS.some(l => l.kind === 'walk' && l.a === 'docks' && l.b === 'park'), 'the quay walk joins the Docks and Harbor Park');
const tram = LINKS.filter(l => l.kind === 'tram');
const cityEnd = city.tram.branch.rails.at(-1), docksTop = docksRails(ZW)[0], docksEnd = docksRails(ZW).at(-1), parkEnd = park.tram.branch.rails.at(-1);
const near = (p, q, d = 1.01) => Math.abs(p[0] - q[0]) <= d && Math.abs(p[1] - q[1]) <= d;
check(tram.length === 2 && near(tram[0].pts[0], at('city', cityEnd[0] + 0.5, cityEnd[1])) && near(tram[0].pts.at(-1), at('docks', docksTop[0] + 0.5, docksTop[1] + 1)), 'the tram line leaves the city where its rails leave the south edge and enters the Docks on their rails');
check(Math.abs(tram[0].pts[0][0] - tram[0].pts.at(-1)[0]) < 0.01, 'the city\'s and the Docks\' ends of the line line up, so it runs straight south');
check(near(tram[1].pts[0], at('docks', docksEnd[0], docksEnd[1] + 0.5)) && near(tram[1].pts.at(-1), at('park', parkEnd[0] + 1, parkEnd[1] + 0.5)), 'the tram line leaves the Docks on their east edge and enters Harbor Park on its rails');

// 4. the shore runs through the Docks' harbour and Harbor Park's beach
const d = byId.docks, p = byId.park;
check([0, 10, 20, 39].every(x => coastRow(d.x + x) === d.y + 18), 'the shore meets the Docks where their harbour starts (row 18)');
check([0, 20, 40, 63].every(x => coastRow(p.x + x) === p.y + shoreRow(x)), 'the shore meets Harbor Park along its own beach');
check(inPoly(outlineOf('park'), ...at('park', 1, (WEST_GATE.y0 + WEST_GATE.y1) / 2 + 0.5)), 'the park\'s west gate is inside its edge');

// 5. getting about
const ids = REGIONS.map(r => r.id);
for (const a of ids) for (const b of ids) {
  const r = routeOf(a, b), t = routeText(a, b);
  if (!r || !t.endsWith('.')) { check(false, `a way from ${a} to ${b}`); continue; }
}
check(ids.every(a => ids.every(b => routeOf(a, b))), 'every place can be reached from every other');
check(routeText('city', 'city') === 'You are here.', 'from a place to itself: "You are here."');
check(/tram/.test(routeText('city', 'park')) && /quay/.test(routeText('city', 'park')), 'city to Harbor Park: the tram, or the walk along the quay');
check(routeOf('spire', 'docks').join() === 'spire,city,docks', 'the Spire to the Docks goes through the city');
check(routeOf('park', 'docks').join() === 'park,docks' && /boardwalk/.test(routeText('park', 'docks')), 'Harbor Park to the Docks: west along the boardwalk');
check(ids.every(a => neighbours(a).every(n => neighbours(n.id).some(m => m.id === a && m.by === n.by))), 'every link works both ways');

console.log(fails ? `\n${fails} failed` : '\nall ok');
process.exit(fails ? 1 : 0);
