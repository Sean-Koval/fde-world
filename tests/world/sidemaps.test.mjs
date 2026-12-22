// The Integration Yard, Blueprint Works, Decomposition Docks and Spire maps (no browser): none is a flat, square yard, and the
// terraces still walk.   node tests/world/sidemaps.test.mjs
// What it proves, on the real maps (world/yardmap.js, world/worksmap.js, world/docksmap.js, world/spiremap.js) and on small made-up grids:
//   1. the walkable ground is not a plain rectangle (it fills well under its bounding box and has many corners),
//      and it has at least two levels joined by stairs or ramps;
//   2. every wall or bank face stands on the lower tile south of higher ground, every stair and ramp joins a higher
//      tile north to a lower one south, and stairs are at least two tiles wide;
//   3. from the way in you can walk to every door, person, wagon, table and the rig's console, and to every walkable
//      tile that props and buildings leave open (no pockets you can see but never reach);
//   4. only the paths' own rows or columns touch the edges you leave by;
//   5. no prop stands on a face, a stair, a ramp, the tile at either end of one, water, the bridge or the path;
//   6. every drop between walkable tiles has a collider across it, and no collider covers the middle of a tile you
//      can walk on;
//   7. every ground tile is a real tile; the terrain rules (steps, merged colliders, routes) hold on small grids.
import { BLD } from '../../game/src/world/bld3d-meta.js';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { buildTerrain, terrainColliders, dropEdges, reachable, route, turns, shapeOf, T } from '../../game/src/world/terrain.js';
import * as Y from '../../game/src/world/yardmap.js';
import * as K from '../../game/src/world/worksmap.js';
import * as D from '../../game/src/world/docksmap.js';
import * as S from '../../game/src/world/spiremap.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const tiles = JSON.parse(readFileSync(path.join(ROOT, 'game/src/assets/tiles.json'), 'utf8')).tiles;
const propsMeta = JSON.parse(readFileSync(path.join(ROOT, 'game/src/assets/props.json'), 'utf8'));
const frames = propsMeta.frames || propsMeta;
let fails = 0, checks = 0;
const check = (ok, msg) => { checks++; if (!ok) { fails++; console.error('FAIL', msg); } };

// a pixel rect blocks a tile when it covers the tile's middle (4 x 4 px)
const blocksTile = (r, x, y) => r.x < x * T + 10 && r.x + r.w > x * T + 6 && r.y < y * T + 10 && r.y + r.h > y * T + 6;
function propRects(props, name) {
  const out = [];
  for (const p of props) {
    const m = frames[p.name]?.meta || frames[p.name];
    if (p.name === 'crates' || p.name === 'rolls') { out.push({ x: p.x - 8, y: p.y - 6, w: 16, h: 6, p }); continue; }
    const body = name === 'Integration Yard' ? Y.YARD_BODIES[p.name] : name === 'The Spire' ? S.SOLID[p.name] : D.BODIES[p.name];
    if (body) { const [w, h] = body; out.push({ x: p.x - w / 2, y: p.y - h, w, h, p }); continue; }
    if (p.name === 'signpost') { out.push({ x: p.x - 2, y: p.y - 4, w: 4, h: 4, p }); continue; }
    if (!m) continue;
    const a = m.anchor || [0.5, 1], left = p.x - a[0] * m.w, top = p.y - a[1] * m.h;
    if (m.collide) out.push({ x: left + m.collide.x, y: top + m.collide.y, w: m.collide.w, h: m.collide.h, p });
    else if (p.name.startsWith('tree')) out.push({ x: p.x - 4, y: p.y - 6, w: 8, h: 6, p });
  }
  return out;
}
const base = (b, depth = 28) => ({ x: b.x, y: b.y + b.h - Math.min(depth, b.h), w: b.w, h: Math.min(depth, b.h) });

function checkMap(name, t, props, { spawn, exitX, exits, must, solids }) {
  // 1. shape and levels
  const sh = shapeOf(t);
  check(sh.fill < 0.85, `${name}: walkable ground is not a plain rectangle (fills ${(sh.fill * 100).toFixed(0)}% of its box)`);
  check(sh.corners >= 16, `${name}: its outline turns many corners (${sh.corners})`);
  const levels = sh.levels.filter(([, n]) => n >= 20);
  check(levels.length >= 2, `${name}: at least two levels you can stand on (${sh.levels.map(([l, n]) => `level ${l}: ${n}`).join(', ')})`);
  check(sh.levels.every(([, n]) => n <= sh.tiles * 0.8), `${name}: no level holds over 80% of the ground`);
  let stairs = 0;
  for (let y = 0; y < t.H; y++) for (let x = 0; x < t.W; x++) if (t.isStep(x, y)) stairs++;
  check(stairs >= 4, `${name}: stairs or ramps join the levels (${stairs} tiles)`);

  // 2. faces and stairs the right way round for a 3/4 view
  const badFace = [], badStair = [];
  for (let y = 0; y < t.H; y++) for (let x = 0; x < t.W; x++) {
    const k = t.kind[y][x];
    if (k === 'face') { if (!(y > 0 && t.level[y - 1][x] > t.level[y][x])) badFace.push(`${x},${y}`); }
    if (k === 'stairs' || k === 'ramp') {
      let n = y - 1; while (n >= 0 && t.isStep(x, n)) n--;
      let s = y + 1; while (s < t.H && t.isStep(x, s)) s++;
      if (!(t.walkable(x, n) && t.walkable(x, s) && t.level[n][x] > t.level[s][x])) badStair.push(`${x},${y}`);
      if (!t.isStep(x - 1, y) && !t.isStep(x + 1, y)) badStair.push(`${x},${y} (one tile wide)`);
    }
  }
  check(!badFace.length, `${name}: every face is on the lower tile south of higher ground${badFace.length ? ': ' + badFace.slice(0, 6).join(' ') : ''}`);
  check(!badStair.length, `${name}: every stair and ramp runs from higher ground north to lower ground south, two tiles wide${badStair.length ? ': ' + badStair.slice(0, 6).join(' ') : ''}`);

  // 3. reachability, with props, buildings, wagons, tables and people in the way
  const rects = [...propRects(props, name), ...solids];
  const blocked = (x, y) => rects.some(r => blocksTile(r, x, y));
  const seen = reachable(t, spawn[0], spawn[1], blocked);
  check(seen.size > 100, `${name}: you can walk in from (${spawn}) (${seen.size} tiles reached)`);
  for (const [label, [x, y]] of Object.entries(must)) check(seen.has(`${x},${y}`), `${name}: you can walk to ${label} (${x},${y})`);
  const pockets = [];
  for (let y = 0; y < t.H; y++) for (let x = 0; x < t.W; x++) if (t.walkable(x, y) && !blocked(x, y) && !seen.has(`${x},${y}`)) pockets.push(`${x},${y}`);
  check(!pockets.length, `${name}: no walkable ground you can never reach${pockets.length ? ': ' + pockets.slice(0, 10).join(' ') : ''}`);

  // 4. the edges you leave by: exits = { n|e|s|w: 'rows or columns you can walk on there' }
  const want = exits || { [exitX ? 'e' : 'w']: '13,14,15' };
  for (const [side, n] of [['w', t.H], ['e', t.H], ['n', t.W], ['s', t.W]]) {
    const open = []; for (let k = 0; k < n; k++) if (side === 'w' ? t.walkable(0, k) : side === 'e' ? t.walkable(t.W - 1, k) : side === 'n' ? t.walkable(k, 0) : t.walkable(k, t.H - 1)) open.push(k);
    if (side in want || exits) check(open.join() === (want[side] || ''), `${name}: only the ways out reach the ${side} edge (${open.join(',') || 'none'}, want ${want[side] || 'none'})`);
  }

  // 5. where props stand
  const near = (x, y) => [[0, -1], [0, 1]].some(([dx, dy]) => t.isStep(x + dx, y + dy));
  const badProp = props.filter(p => {
    const k = t.kind[p.ty]?.[p.tx], g = t.ground[p.ty]?.[p.tx];
    if (t.code[p.ty][p.tx] === ',' && /^tree|^bush/.test(p.name)) return false; // trees in the woods
    return k !== 'walk' || g === 'path' || near(p.tx, p.ty);
  }).map(p => `${p.name}@${p.tx},${p.ty}`);
  check(!badProp.length, `${name}: no prop on a face, stair, ramp, landing, water, the bridge or the path${badProp.length ? ': ' + badProp.join(', ') : ''}`);
  const touch = [];
  for (let i = 0; i < props.length; i++) for (let j = i + 1; j < props.length; j++) if (Math.abs(props[i].tx - props[j].tx) <= 1 && Math.abs(props[i].ty - props[j].ty) <= 1) touch.push(`${props[i].name}@${props[i].tx},${props[i].ty}`);
  check(!touch.length, `${name}: props never touch${touch.length ? ': ' + touch.join(', ') : ''}`);

  // 6. colliders
  const cols = terrainColliders(t);
  const missing = dropEdges(t).filter(e => {
    const px = e.dir === 'n' ? e.x * T + 8 : e.x * T, py = e.dir === 'n' ? e.y * T : e.y * T + 8;
    return !cols.some(r => px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h);
  }).map(e => `${e.x},${e.y}${e.dir}`);
  check(!missing.length, `${name}: a collider across every drop (${cols.length} colliders)${missing.length ? ': ' + missing.slice(0, 6).join(' ') : ''}`);
  const covered = [];
  for (let y = 0; y < t.H; y++) for (let x = 0; x < t.W; x++) if (t.walkable(x, y) && cols.some(r => blocksTile(r, x, y))) covered.push(`${x},${y}`);
  check(!covered.length, `${name}: no collider over the middle of a walkable tile${covered.length ? ': ' + covered.slice(0, 6).join(' ') : ''}`);
  check(cols.length < 120, `${name}: colliders merged into runs (${cols.length})`);

  // 7. real tiles
  const unknown = new Set(); for (const row of t.ground) for (const g of row) if (!(g in tiles) && !(g === 'gravel' && Y.yardTile(15, 10) in tiles)) unknown.add(g);
  check(!unknown.size, `${name}: every ground tile exists in tiles.json${unknown.size ? ': ' + [...unknown].join(', ') : ''}`);
  console.log(`${name}: ${sh.tiles} walkable tiles in a ${sh.box}-tile box (${(sh.fill * 100).toFixed(0)}%), ${sh.corners} corners, levels ${sh.levels.map(([l, n]) => `${l}:${n}`).join(' ')}, ${stairs} stair/ramp tiles, ${cols.length} colliders, ${props.length} props`);
}

// a 3D building's own walls, where the scene stands it (world/bld3d.js standInZone); its record on the map matches its art
function walls(name, at) {
  const m = BLD[name]; check(m.w === at.w && m.h === at.h && Math.abs(at.left + m.door.x - at.cx) <= 1, `${name}: the map's size and door match the art`);
  return m.solid.map(([x, y, w, h]) => ({ x: at.left + x, y: at.bottom - m.h + y, w, h }));
}
// ---- the Integration Yard
{
  const t = Y.YARD_TERRAIN, props = Y.yardProps(), HOUSE = Y.HOUSE;
  const left = HOUSE.cx - HOUSE.w / 2, top = HOUSE.bottom - HOUSE.h;
  const solids = [base({ x: left + 6, y: top + 30, w: HOUSE.w - 12, h: HOUSE.h - 30 }), { x: Y.DEX.x - 5, y: Y.DEX.y - 5, w: 10, h: 5 }];
  const must = { 'the Switch House door': [HOUSE.cx / T | 0, (HOUSE.bottom + 11) / T | 0], 'Dex': [Y.DEX.x / T | 0, (Y.DEX.y + 12) / T | 0] };
  Y.WAGON_X.forEach((row, r) => row.forEach((c, i) => {
    const w = Y.wagonAt(r, c), [bw, bh] = Y.WAGON_BODY;
    solids.push({ x: w.x - bw / 2, y: w.bottom - bh, w: bw, h: bh });
    must[`wagon ${r ? 'bottom' : 'top'} ${i + 1}`] = [w.x / T | 0, (w.bottom + 10) / T | 0];
    check(Math.abs(w.slope) < 0.22, `Integration Yard: wagon ${r ? 'bottom' : 'top'} ${i + 1} stands on a gentle curve (slope ${w.slope.toFixed(2)})`);
  }));
  must['the overlook bench'] = [Y.OVERLOOK.x + 1, Y.OVERLOOK.y];
  must['the bridge'] = [Y.BRIDGE.x0, Y.BRIDGE.y0 + 2];
  must['the lookout'] = [31, 25]; must['the turntable'] = [12, 8]; must['the meadow'] = [6, 21];
  checkMap('Integration Yard', t, props, { spawn: [3, 14], exitX: 0, must, solids });
  check(t.walkable(3, 14) && [4, 5, 6, 7, 8].every(x => t.walkable(x, 14) && t.step(x - 1, 14, x, 14)), 'Integration Yard: the first steps east from where you arrive are open');
  check(t.level[14][3] > t.level[17][25], 'Integration Yard: you arrive higher than the Switch House door');
  check(Y.TRACKS.every(r => t.ground[r][39] === 'road'), 'Integration Yard: both tracks run off the east edge');
  // what blocks you is what's drawn there: the signal mast's plinth, the parked wagons, the water tower and the
  // sleepers each stand on exactly their own block tiles (zone-yard.js draws them to fill those tiles), and nothing
  // else in the terrace blocks
  {
    const want = new Map(), put = (x0, x1, y0, y1, what) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) want.set(`${x},${y}`, what); };
    put(Y.MAST.x, Y.MAST.x, Y.MAST.y, Y.MAST.y, 'mast');
    for (const p of Y.PARKED) put(p.x0, p.x1, Y.SIDING.row, Y.SIDING.row, 'stock');
    put(Y.TOWER.x0, Y.TOWER.x1, Y.TOWER.y0, Y.TOWER.y1, 'tower');
    put(Y.SLEEPERS.x0, Y.SLEEPERS.x1, Y.SLEEPERS.y, Y.SLEEPERS.y, 'sleepers');
    put(Y.ROUNDHOUSE.x0, Y.ROUNDHOUSE.x1, Y.ROUNDHOUSE.y0, Y.ROUNDHOUSE.y1, 'roundhouse');
    for (let y = Y.TABLE.y0; y <= Y.TABLE.y1; y++) for (let x = Y.TABLE.x0; x <= Y.TABLE.x1; x++) if (Math.hypot(x + 0.5 - Y.TABLE.cx, y + 0.5 - Y.TABLE.cy) < Y.TABLE.r) want.set(`${x},${y}`, 'turntable');
    let same = 0, bad = [];
    for (let y = 0; y < t.H; y++) for (let x = 0; x < t.W; x++) {
      const st = t.style[y][x], k = want.get(`${x},${y}`);
      if (['mast', 'stock', 'tower', 'sleepers', 'roundhouse', 'turntable'].includes(st) || k) { if (st === k && t.kind[y][x] === 'block') same++; else bad.push(`${x},${y} ${st}/${k}`); }
    }
    check(!bad.length, `Integration Yard: the mast, parked wagons, water tower, sleepers, roundhouse and turntable block exactly the tiles they're drawn on (${same} tiles${bad.length ? '; ' + bad.join(' ') : ''})`);
    check(t.style[Y.SIDING.row][Y.SIDING.x0 - 1] === 'buffer' && Math.abs(Y.roadY('siding', 38.6) - Y.roadY('top', 38.6)) < 0.02, 'Integration Yard: the siding ends at a buffer stop in the west and joins the top road in the east');
    check(t.walkable(Y.MAST.x - 1, Y.MAST.y), 'Integration Yard: you can stand beside the signal mast to read it');
  }
}

// ---- Blueprint Works
{
  const t = K.WORKS_TERRAIN, props = K.worksProps(), { HALL, RIG, WREN } = K;
  const rl = RIG.cx - RIG.w / 2, rt = RIG.bottom - RIG.h;
  const solids = [...walls('drafting', HALL), base({ x: rl + 2, y: rt + 8, w: RIG.w - 4, h: RIG.h - 8 }, 22), { x: WREN.x - 5, y: WREN.y - 5, w: 10, h: 5 }];
  const must = { 'the Drafting Hall door': [HALL.cx / T | 0, (HALL.bottom + 11) / T | 0], 'the Test Rig console': [(rl + 80) / T | 0, (RIG.bottom + 11) / T | 0], 'Wren': [WREN.x / T | 0, (WREN.y + 12) / T | 0] };
  K.TABLE_X.forEach((tx, i) => {
    const x = tx * T + 8, bottom = (K.TABLE_ROW + 1) * T - 1;
    solids.push({ x: x - 15, y: bottom + 2 - 14, w: 30, h: 10 });
    must[`table L${i + 1}`] = [x / T | 0, (bottom + 2 + 12) / T | 0];
  });
  must['the pond bench'] = [9, 22];
  checkMap('Blueprint Works', t, props, { spawn: [37, 14], exitX: 39, must, solids });
  check([32, 33, 34, 35, 36].every(x => t.walkable(x, 14) && t.step(x + 1, 14, x, 14)), 'Blueprint Works: the first steps west from where you arrive are open');
  const lv = (x, y) => t.level[y][x];
  check(lv(24, 9) > lv(13, 13) && lv(13, 13) > lv(12, 20), 'Blueprint Works: the rig stands highest, the hall in the middle, the tables lowest');
}

// ---- Decomposition Docks
{
  const t = D.DOCKS_TERRAIN, props = D.docksProps(), solids = Object.values(D.docksSolids()), at = n => props.find(p => p.name === n);
  const must = { 'the Harbour Master\'s door': [D.OFFICE.cx / T | 0, (D.OFFICE.bottom + 11) / T | 0], 'Marlo': [D.HAND.x / T | 0, (D.HAND.y + 12) / T | 0],
    'the ship\'s gangway': [21, 21], 'the job board': [at('jobboard').tx, at('jobboard').ty + 1], 'the berth sign': [at('berthsign').tx, at('berthsign').ty + 1],
    'the fish market': [D.MARKET.cx / T | 0, 12], 'the warehouse': [D.WAREHOUSE.cx / T | 0, 12], 'the lookout': [D.LOOKOUT.x + 1, D.LOOKOUT.y],
    'the end of the long pier': [20, 25], 'the end of the bent pier': [17, 19], 'the water taxi\'s pier': [36, 20], 'the beach': [5, 20], 'the lighthouse': [15, 25], 'the way to Harbor Park': [39, 13] };
  checkMap('Decomposition Docks', t, props, { spawn: [20, 2], exits: { n: '19,20,21', e: '12,13,14' }, must, solids });
  const lv = (x, y) => t.level[y][x], rows = [], tops = [];
  check(lv(20, 5) > lv(20, 11) && lv(20, 11) > lv(5, 20), 'Decomposition Docks: the harbour road stands highest, the quay in the middle, the beach lowest');
  // the quay is not a straight edge: its waterfront and the wall behind it both bend
  for (let x = 2; x < 38; x++) { let y = 27; while (y > 0 && !(t.kind[y][x] === 'face' && t.style[y][x] === 'quaywall')) y--; rows.push(y); y = 0; while (y < 27 && t.style[y][x] !== 'seawall') y++; tops.push(y); }
  check(new Set(rows.filter(y => y > 0)).size >= 4, `Decomposition Docks: the waterfront bends (its wall stands on rows ${[...new Set(rows)].sort((a, b) => a - b).join(',')})`);
  check(new Set(tops.filter(y => y < 27)).size >= 4, `Decomposition Docks: the sea wall above the quay bends too (rows ${[...new Set(tops)].sort((a, b) => a - b).join(',')})`);
  check(new Set(D.PIERS.map(p => p.y1 - p.y0)).size >= 2 && D.PIERS.length >= 3, 'Decomposition Docks: piers of different lengths');
  // every building's base stands on the quay (or the breakwater), clear of walls, water and steps
  for (const [id, r] of Object.entries(D.docksSolids())) for (const [px, py] of [[r.x + 1, r.y + 1], [r.x + r.w - 1, r.y + 1], [r.x + 1, r.y + r.h - 1], [r.x + r.w - 1, r.y + r.h - 1]]) check(t.kind[py / T | 0][px / T | 0] === 'walk', `Decomposition Docks: the ${id}'s foot stands on open ground (${px / T | 0},${py / T | 0} is ${t.kind[py / T | 0][px / T | 0]})`);
}
// ---- The Spire
{
  const t = S.SPIRE_TERRAIN, props = S.spireProps(), TW = S.TOWER_AT, at = (x, y) => [x / T | 0, y / T | 0];
  const solids = [...S.spireSolids(), S.personBox(S.KEEPER_AT), S.personBox(S.GARDENER)];
  const must = {
    'the Spire door': at(TW.x, TW.y + 13), 'the keeper': at(S.KEEPER_AT.x, S.KEEPER_AT.y + 12), 'behind the Spire': at(TW.x, TW.y - 48),
    'the reading nook over the stream': [4, 19], 'the nook under the lookout': [32, 21], 'the bench by the upper fall': [10, 15], 'the lookout': [32, 17],
    'the observatory door': at(S.DOME.cx, S.DOME.bottom + 12), 'the pool': [13, 25],
  };
  checkMap('The Spire', t, props, { spawn: [20, 26], exits: { s: '19,20,21' }, must, solids });
  const lv = (x, y) => t.level[y][x];
  check(lv(20, 11) > lv(15, 15) && lv(15, 15) > lv(15, 19) && lv(15, 19) > lv(20, 25), 'The Spire: you climb three times on the way to its door');
  const blocked = (x, y) => [...propRects(props), ...solids].some(r => blocksTile(r, x, y));
  const way = route(t, [20, 26], at(TW.x, TW.y + 13), blocked);
  check(way && turns(way).length >= 6, `The Spire: the way up winds (${way && turns(way).length} turns, ${way && way.length} tiles)`);
  check(way && way.length < 60, 'The Spire: but it is not a long walk');
  // two ways up at least: with either lower flight shut you still get to the door
  for (const [y, xs] of [[22, [19, 20, 21]], [23, [30, 31]]]) check(!!route(t, [20, 26], at(TW.x, TW.y + 13), (x, yy) => blocked(x, yy) || (yy === y && xs.includes(x))), `The Spire: another way up when the stairs at row ${y} are busy`);
  check(S.MARKERS.length === 5 && new Set(S.MARKERS.map(m => m.wing)).size === 5, 'The Spire: a marker stone for each of the five wings');
}

// ---- the rules on small grids
{
  const legend = { '.': { ground: 'grass', kind: 'walk' }, '#': { ground: 'road', kind: 'face' }, 'S': { ground: 'plaza', kind: 'stairs' }, ',': { ground: 'grass_dark', kind: 'block' } };
  const t = buildTerrain({ legend, mat: ['......', '......', '#SS##.', '......', '......', '......'], lvl: ['111111', '111111', '0ss001', '000011', '000011', '000000'] });
  check(t.step(1, 1, 1, 2) && t.step(1, 2, 1, 3), 'small grid: you walk down a stair');
  check(!t.step(1, 2, 0, 2) && !t.step(2, 2, 3, 2) === true, 'small grid: you never step off a stair\'s side');
  check(t.step(1, 2, 2, 2), 'small grid: you walk across a stair');
  check(!t.step(3, 3, 4, 3) && t.step(4, 3, 4, 4), 'small grid: a side drop stops you');
  check(!t.step(5, 4, 5, 5), 'small grid: higher ground ends at a drop even with no face drawn (the lip)');
  const cols = terrainColliders(t);
  check(cols.filter(c => c.kind === 'block').length === 2, `small grid: the faces either side of the stair are two colliders (${cols.filter(c => c.kind === 'block').length})`);
  check(cols.some(c => c.kind === 'side' && c.h === 2 * T), 'small grid: a side drop two tiles long is one collider');
  check(cols.filter(c => c.kind === 'lip').length === 1 && cols.find(c => c.kind === 'lip').w === 2 * T, 'small grid: a lip two tiles long is one collider');
  const r = route(t, [0, 0], [0, 3]);
  check(r && r.some(([x, y]) => x === 1 || x === 2) && r.at(-1).join() === '0,3', 'small grid: a route down goes by the stair');
  check(turns(r).length < r.length, 'small grid: a route keeps only its turns');
  check(!route(t, [0, 0], [0, 2]), 'small grid: no route onto a face');
}

console.log(`\n${checks - fails}/${checks} side-map checks passed`);
if (fails) process.exit(1);
