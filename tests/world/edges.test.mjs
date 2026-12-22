// How the maps join (no browser): world/edges.js is the one table, and the maps agree with it.
//   node tests/world/edges.test.mjs
// What it proves, on the maps built from the real company list (side areas read from their layout files, which
// load Phaser):
//   1. every walk pairs one way off a map with one way in on another, and no side of a map has two ways to the same
//      place (so wherever you leave by, you know where you come in);
//   2. the city's road ends are exactly the walks' city ends: one per side, and the other road ends are shut
//      (no gateway paving at the border, no end to walk off);
//   3. each side area's path meets its edge on the walk's span, and the Docks' path to Harbor Park and the park's
//      boardwalk are the same rows apart as the maps' own mapping (gateToDocksY);
//   4. every rail crossing is where the table says on both maps: the city's line leaves the south edge on its column,
//      the Docks' rails come in on theirs and leave the east edge on their row, the park's line comes in on its row;
//   5. a rail crossing is never on a walk, and keeps the same side of it on both maps (on your right going down from
//      the city into the Docks, above you going east from the Docks into the park), about as far along the edge;
//   6. the last tiles before each rail crossing are a fenced cutting, and the maps fence exactly those.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { buildCity, W as CW, H as CH } from '../../game/src/world/citymap.js';
import { buildPark, gateToDocksY } from '../../game/src/world/parkmap.js';
import { WALKS, RAILS, railEnds, cityWalk } from '../../game/src/world/edges.js';
import { docksRails, docksCut } from '../../game/src/world/docksline.js';
import { PATH as YARD_PATH } from '../../game/src/world/yardmap.js';
import { PATH as WORKS_PATH } from '../../game/src/world/worksmap.js';
import { PATH as DOCKS_PATH, HARBOR_PARK } from '../../game/src/world/docksmap.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const src = (f) => readFileSync(path.join(ROOT, 'game/src/scenes', f), 'utf8');
const index = JSON.parse(readFileSync(path.join(ROOT, 'game/src/data/index.json'), 'utf8'));
const companies = index.scenarios.map(s => ({ id: s.id, company: s.company, vertical: s.vertical, tier: s.tier }));
let fails = 0, checks = 0;
const check = (ok, msg) => { checks++; if (!ok) { fails++; console.error('FAIL', msg); } else console.log('  ok', msg); };
const T = 16, ZW = 40, ZH = 28;

const city = buildCity(companies), park = buildPark(companies);
const size = { city: [CW, CH], park: [park.W, park.H], docks: [ZW, ZH], spire: [ZW, ZH], yard: [ZW, ZH], works: [ZW, ZH] };
const num = (re, f) => { const m = src(f).match(re); return m ? m.slice(1).map(Number) : null; };
// each side area's path where it meets its edge, from its layout
const zonePath = {
  spire: num(/PATH_X0 = (\d+), PATH_X1 = (\d+)/, 'Zone.js'),
  docks: [DOCKS_PATH.x0, DOCKS_PATH.x1],
  // the Docks, the Yard and the Works keep their layouts in world/docksmap.js, yardmap.js and worksmap.js
  yard: [YARD_PATH.y0, YARD_PATH.y1],
  works: [WORKS_PATH.y0, WORKS_PATH.y1],
  docksEast: [HARBOR_PARK.y0, HARBOR_PARK.y1],
};
const exitSide = { spire: /exit: 'south'|SPIRE_LAYOUT/, docks: /exit: 'north'/, yard: /exit: 'west'/, works: /exit: 'east'/ };

// 1. pairs
const ends = WALKS.flatMap(w => [w.a, w.b].map(e => ({ ...e, w: w.id, other: e === w.a ? w.b.map : w.a.map })));
for (const e of ends) {
  const same = ends.filter(f => f.map === e.map && f.side === e.side && f.other === e.other);
  check(same.length === 1, `${e.map}'s ${e.side} edge has one way to ${e.other} (${same.map(f => f.w).join(', ')})`);
  check(e.span[1] - e.span[0] === 2, `${e.w}: the ${e.map} end is a three-tile path (${e.span.join('-')})`);
}
// 2. the city's road ends
const along = (e) => (e.dir === 'north' || e.dir === 'south' ? e.x : e.y);
for (const side of ['north', 'south', 'west', 'east']) {
  const walks = WALKS.filter(w => w.a.map === 'city' && w.a.side === side), have = city.ends.filter(e => e.dir === side);
  check(walks.length === 1 && have.length === 1, `city: one way off the ${side} edge (${have.length})`);
  if (walks[0] && have[0]) check(Math.floor(along(have[0])) - 1 === walks[0].a.span[0], `city: the ${side} road end is the one the table pairs with ${walks[0].b.map} (${Math.floor(along(have[0])) - 1} vs ${walks[0].a.span[0]})`);
}
const g = city.ground, border = (x, y) => x < 2 || y < 2 || x >= CW - 2 || y >= CH - 2;
let shutPaved = 0;
for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) {
  if (!border(x, y) || !g[y][x].startsWith('plaza')) continue;
  const onWalk = WALKS.some(w => w.a.map === 'city' && ((w.a.side === 'north' && y < 2) || (w.a.side === 'south' && y >= CH - 2) ? x >= w.a.span[0] && x <= w.a.span[1] : (w.a.side === 'west' && x < 2) || (w.a.side === 'east' && x >= CW - 2) ? y >= w.a.span[0] && y <= w.a.span[1] : false));
  const onRail = city.tram.rails.some(([a, b]) => a === x && b === y);
  if (!onWalk && !onRail) shutPaved++;
}
check(shutPaved === 0, `city: no paving runs out through the border except the open road ends and the rails (${shutPaved} tiles)`);
// 3. side areas
for (const w of WALKS.filter(w => w.a.map === 'city')) {
  const p = zonePath[w.b.map];
  check(!!p && p[0] === w.b.span[0] && p[1] === w.b.span[1], `${w.b.map}: its path meets its ${w.b.side} edge on ${w.b.span.join('-')} (${p})`);
  check(exitSide[w.b.map].test(src(w.b.map === 'spire' ? 'Zone.js' : `zone-${w.b.map}.js`)), `${w.b.map}: its way out is its ${w.b.side} edge`);
}
const dp = WALKS.find(w => w.id === 'docks-park');
check(zonePath.docksEast?.[0] === dp.a.span[0] && zonePath.docksEast?.[1] === dp.a.span[1], `docks: the path to Harbor Park meets the east edge on ${dp.a.span.join('-')} (${zonePath.docksEast})`);
const pe = park.ends.find(e => e.dir === 'west');
check(pe && pe.y0 === dp.b.span[0] && pe.y1 === dp.b.span[1], `park: the boardwalk meets the west edge on ${dp.b.span.join('-')} (${pe?.y0}-${pe?.y1})`);
check(gateToDocksY(dp.b.span[0] * T) === dp.a.span[0] * T && gateToDocksY(dp.b.span[1] * T) === dp.a.span[1] * T, 'docks-park: the boardwalk and the Docks\' path line up row for row');
// 4. rails on the maps
const cr = RAILS.find(r => r.id === 'line-city-docks'), dr = RAILS.find(r => r.id === 'line-docks-park');
const cityBranch = city.tram.branch.rails;
check(cityBranch.every(([x]) => x === cr.a.at) && cityBranch.some(([, y]) => y === CH - 1), `city: the line leaves the south edge on column ${cr.a.at}`);
const dRails = docksRails(ZW);
check(dRails.some(([x, y]) => y === 0 && x === cr.b.at), `docks: the line comes in over the north edge on column ${cr.b.at}`);
check(dRails.some(([x, y]) => x === ZW - 1 && y === dr.a.at), `docks: the line leaves the east edge on row ${dr.a.at}`);
check(park.tram.branch.rails.every(([, y]) => y === dr.b.at) && park.tram.branch.rails.some(([x]) => x === 0), `park: the line comes in over the west edge on row ${dr.b.at}`);
check(gateToDocksY(dr.b.at * T + 8) === dr.a.at * T + 8, 'docks-park: the Docks\' rails and the park\'s are on the same row, by the maps\' own mapping');
// 5. rails apart from walks, same side, exactly as far
for (const r of RAILS) {
  const w = WALKS.find(x => x.id === r.walk);
  const mid = (s) => (s[0] + s[1]) / 2;
  for (const [re, we] of [[r.a, w.a], [r.b, w.b]]) check(re.side === we.side && (re.at < we.span[0] || re.at > we.span[1]), `${re.map}: the rails cross the ${re.side} edge beside the path, not on it (${re.at} vs ${we.span.join('-')})`);
  const da = r.a.at - mid(w.a.span), db = r.b.at - mid(w.b.span);
  check(Math.sign(da) === Math.sign(db), `${r.id}: the rails are on the same side of the path on both maps (${da} and ${db} tiles along the edge)`);
  check(da === db, `${r.id}: and exactly as far from the middle of the path on both maps, so the frames line up (${da} and ${db} tiles)`);
  check(Math.abs(da) <= 12, `${r.id}: close enough to the path to be on screen as you cross (${Math.abs(da)} tiles)`);
}
// 6. cuttings
const key = (t) => t.join(',');
const want = (m) => railEnds(m, ...size[m]).flatMap(e => e.tiles).map(key).sort().join(' ');
check(city.tram.cut.map(key).sort().join(' ') === want('city'), `city: fences off its cutting (${city.tram.cut.map(key).join(' ')})`);
check(park.tram.cut.map(key).sort().join(' ') === want('park'), `park: fences off its cutting (${park.tram.cut.map(key).join(' ')})`);
check(docksCut(ZW, ZH).map(key).sort().join(' ') === want('docks') && want('docks').split(' ').length === 4, `docks: fences off both its cuttings (${want('docks')})`);
const railsAll = (m) => new Set((m === 'docks' ? dRails : m === 'city' ? city.tram.rails : park.tram.rails).map(key));
for (const m of ['city', 'park', 'docks']) check(want(m).split(' ').every(t => railsAll(m).has(t)), `${m}: every fenced tile is on the rails`);
// 7. coming in from each side area you walk straight on: nothing stands on the middle of the way in, from the edge to
// the tram loop (or 26 tiles), and the first square you meet keeps its middle clear (flat paving: no fountain, tree or flower beds)
const BLOCKERS = /fountain|tree|flower|bench|planter|lamp|kiosk|cart|bin|bike|wayfinder|mailbox|tram_stop/;
for (const side of ['north', 'south', 'west', 'east']) {
  const wk = cityWalk(side); if (!wk) continue;
  const ns = side === 'north' || side === 'south', [a, b] = wk.a.span, line = Math.floor((a + b) / 2);
  const railTiles = new Set(city.tram.rails.map(([x, y]) => y * CW + x));
  const all = [...Array(26)].map((_, d) => side === 'north' ? [line, d] : side === 'south' ? [line, CH - 1 - d] : side === 'west' ? [d, line] : [CW - 1 - d, line]);
  const stop = all.findIndex(([x, y]) => railTiles.has(y * CW + x)), tiles = stop < 0 ? all : all.slice(0, stop); // up to the tram loop
  const on = city.props.filter(p => BLOCKERS.test(p.name) && tiles.some(([x, y]) => Math.floor(p.x / T) === x && Math.floor((p.y - 2) / T) === y));
  check(on.length === 0, `city: walking in from the ${side} edge along ${ns ? 'column' : 'row'} ${line}, nothing stands in the way for ${tiles.length} tiles (${on.map(p => p.name).join(', ') || 'clear'})`);
  const near = (q) => side === 'north' ? q.r : side === 'south' ? -q.r : side === 'west' ? q.c : -q.c;
  const sq = city.squares.filter(q => ns ? !(q.c + 2 < a || q.c > b) : !(q.r + 2 < a || q.r > b)).sort((u, v) => near(u) - near(v))[0];
  check(sq && sq.feature === 'mosaic', `city: the first square in from the ${side} edge has a clear middle (${sq ? `${sq.c},${sq.r} ${sq.feature}` : 'none'})`);
}
// both roads down to the Docks' side of town (the south row of squares) keep their squares' middles clear
for (const q of city.squares.filter(q => q.r === Math.max(...city.squares.map(s => s.r)))) check(q.feature === 'mosaic', `city: the square at ${q.c},${q.r}, at the bottom of a road down to the Docks' side, has a clear middle (${q.feature})`);
check(!city.props.some(p => p.name === 'fountain'), 'city: no small fountain stands in a square any more (the plaza\'s is the city\'s fountain)');

console.log(fails ? `FAIL ${fails} of ${checks} checks on how the maps join` : `ok   the maps join where the edge table says (${checks} checks)`);
process.exit(fails ? 1 : 0);
