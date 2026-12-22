// The World Map's geography: where each place sits on one shared map, the shape of its edge, the roads and the
// tram line that join them, and how to get from one to another. Pure: no Phaser and no DOM, so the tests can read it.
// round/worldmap.js paints it (each place's own ground, from the same tile functions the game walks on) and makes
// each place clickable.
//
// Units are tiles. Every place keeps its real size (the city 72 x 55, Harbor Park 64 x 50, each side zone 40 x 28)
// and sits the way the game joins them:
//
//                    [ The Spire ]
//   [ Blueprint ]  [   the city   ]  [ Integration ]
//   [   Works   ]  [              ]  [    Yard     ]
//                  [ Decomposition ]      [  Harbor Park  ]
//                  [    Docks      ]      [               ]
//   ~~~~~~~~~~~~~~~~~~~~~~~~ the harbour ~~~~~~~~~~~~~~~~~~~~~~~~~~
//
// The Harbor Park line leaves the city's loop at Harbor Junction and runs straight south into the Docks, so the Docks
// sit where the line's two ends line up (world/edges.js RAILS); the walk to the Docks then lines up too, since the
// rails sit as far from it on both maps. Each way out of the city leads to the zone that way (edges.js WALKS: one per
// side); the Docks' quay runs east into the park's boardwalk (parkmap.js WEST_GATE).
import { WAGON_X, wagonAt } from './yardmap.js';
import { W as CW, H as CH } from './citymap.js';
import { WALKS, RAILS } from './edges.js';
import { PW, PH, GREEN, WEST_GATE, shoreRow } from './parkmap.js';
import { DOCKS_LINE } from './docksline.js';
const LINE = RAILS.find(r => r.id === 'line-city-docks'); // its city end (a) and Docks end (b) are columns
import { hashStr } from './util.js';

export const ZW = 40, ZH = 28; // every side zone (scenes/Zone.js)
export const WORLD = { w: 212, h: 164 };

// x, y: the place's top-left tile on the shared map
export const REGIONS = [
  { id: 'city', name: 'The city', dir: 'Centre', x: 60, y: 40, w: CW, h: CH },
  { id: 'spire', name: 'The Spire', dir: 'North', x: 76, y: 5, w: ZW, h: ZH },
  { id: 'works', name: 'Blueprint Works', dir: 'West', x: 10, y: 54, w: ZW, h: ZH },
  { id: 'yard', name: 'Integration Yard', dir: 'East', x: 142, y: 50, w: ZW, h: ZH },
  // the Docks' rails leave their east edge two rows from the top, so that corner rounds off less
  { id: 'docks', name: 'Decomposition Docks', dir: 'South', x: 60 + LINE.a.at - LINE.b.at, y: 104, w: ZW, h: ZH, round: 3.5 },
  { id: 'park', name: 'Harbor Park', dir: 'South-east', x: 138, y: 100, w: PW, h: PH },
];
// The side zones' buildings and landmarks, in each zone's tiles [x, y, w, h, colour, roof]: the Spire's tower,
// the Harbour Master's office, the fish market and warehouses, the ship, the crane and the lighthouse, the Switch House,
// the roundhouse, its turntable and the wagons, the Drafting Hall and the
// Test Rig (positions from scenes/zone-*.js).
export const LANDMARKS = {
  spire: [[17.3, 9, 6.4, 2.2, '#b7b1c8', '#5f5a78'], [18.3, 3.2, 4.4, 6.4, '#8e88a4', '#f2c14e'], [32.6, 8, 3.8, 2.6, '#e8dfc8', '#3fae9c'], [18, 24.2, 1, 0.8, '#b7b1c8', null], [22, 24.2, 1, 0.8, '#b7b1c8', null]],
  docks: [[5.4, 10, 6.2, 4, '#efe6cf', '#2f6a70'], [23.4, 8.6, 7.2, 2.8, '#d8c9a8', '#c0664a'], [30.9, 7.8, 6.2, 3.6, '#a15b47', '#56586a'],
    [22.6, 21.6, 12.6, 3.2, '#2f5490', '#efe6cf'], [30, 15.4, 2.2, 2.2, '#e6a52e', '#3b3d4c'], [13.6, 22.4, 1.8, 2.4, '#f1ecdf', '#c2493d']],
  yard: [[21.2, 12.6, 7.6, 4.4, '#a15b47', '#4e5267'], [2.6, 1.6, 10.6, 3.6, '#8f5a4b', '#6f7787'], [5.4, 4.9, 5.2, 5.2, '#d9d0be', null], [6, 5.5, 4, 4, '#5d5552', null], [36, 2.6, 2, 2.4, '#8a5c3c', '#565a70'],
    ...WAGON_X.flatMap((row, r) => row.map((cx, i) => [cx - 1.4, wagonAt(r, cx).bottom / 16 - 1.5, 2.8, 1.3, [['#3c6db0', '#c0504d', '#3f8f50', '#8a6a3a', '#6a4f7a'], ['#4a6a8a', '#4f7a6a', '#7a6a4a', '#b0603c']][r][i], null]))],
  works: [[8.5, 7.8, 9, 5.2, '#8a5a48', '#7fa8e8'], [19.5, 7.4, 10, 1.6, '#5a6a7a', '#c9c7d2'], ...[7, 12, 17, 22].map(x => [x - 1, 18.2, 2, 0.8, '#5d93b2', null])],
};

export const regionById = id => REGIONS.find(r => r.id === id) || null;
// A tile in a place's own coordinates, on the shared map.
export const at = (id, tx, ty) => { const r = regionById(id); return [r.x + tx, r.y + ty]; };

// ------------------------------------------------------------------ the edge of each place
// A rounded rectangle round the place's box with wavy sides: the corners round off (never a square corner) and each
// side swells and dips by up to about a tile, with its own slow waves, so no two edges look alike. The edge stays
// within a tile or so of the box, so every building, path end and rail end of the place is inside it.
export function outline(r, n = 112) {
  const s = hashStr(r.id), ph = [(s % 628) / 100, ((s >>> 10) % 628) / 100, ((s >>> 20) % 628) / 100];
  const R = r.round || Math.min(7, r.w / 5, r.h / 4), x0 = r.x, y0 = r.y, x1 = r.x + r.w, y1 = r.y + r.h;
  // the perimeter of the rounded box, as (point, outward normal) at arc length u
  const sw = r.w - 2 * R, sh = r.h - 2 * R, q = Math.PI * R / 2, L = 2 * sw + 2 * sh + 4 * q;
  const along = (u) => {
    const seg = [[sw, (t) => [[x0 + R + t, y0], [0, -1]]], [q, (t) => corner(x1 - R, y0 + R, -Math.PI / 2 + t / R)],
      [sh, (t) => [[x1, y0 + R + t], [1, 0]]], [q, (t) => corner(x1 - R, y1 - R, t / R)],
      [sw, (t) => [[x1 - R - t, y1], [0, 1]]], [q, (t) => corner(x0 + R, y1 - R, Math.PI / 2 + t / R)],
      [sh, (t) => [[x0, y1 - R - t], [-1, 0]]], [q, (t) => corner(x0 + R, y0 + R, Math.PI + t / R)]];
    for (const [len, f] of seg) { if (u <= len) return f(u); u -= len; }
    return seg[0][1](0);
  };
  function corner(cx, cy, a) { return [[cx + R * Math.cos(a), cy + R * Math.sin(a)], [Math.cos(a), Math.sin(a)]]; }
  const pts = [];
  for (let i = 0; i < n; i++) {
    const u = (i / n) * L, t = (i / n) * Math.PI * 2;
    const [[x, y], [nx, ny]] = along(u);
    const k = 0.55 + 0.6 * Math.sin(4 * t + ph[0]) + 0.35 * Math.sin(7 * t + ph[1]) + 0.2 * Math.sin(13 * t + ph[2]);
    pts.push([Math.round((x + nx * k) * 10) / 10, Math.round((y + ny * k) * 10) / 10]);
  }
  return pts;
}
export function inPoly(pts, x, y) {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}
// A closed, smooth SVG path through the outline's points (Catmull-Rom as cubic Béziers).
export function smoothPath(pts) {
  const n = pts.length, f = v => Math.round(v * 100) / 100;
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + 'Z';
}
const OUTLINES = new Map();
export const outlineOf = id => { if (!OUTLINES.has(id)) OUTLINES.set(id, outline(regionById(id))); return OUTLINES.get(id); };
// Which place a tile of the shared map belongs to (inside its outline), or null for the wild land between.
export function regionAt(x, y) {
  for (const r of REGIONS) if (x >= r.x - 3 && x < r.x + r.w + 3 && y >= r.y - 3 && y < r.y + r.h + 3 && inPoly(outlineOf(r.id), x + 0.5, y + 0.5)) return r;
  return null;
}
export const inBox = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

// ------------------------------------------------------------------ the shore
// The first sea row in column x of the shared map. The Docks' harbour opens at their row 18 and Harbor Park's shore
// is parkmap.js shoreRow, so the coast runs through both; to the west it swings south past the Works, and between the
// Docks and the park it bends down along the quay walk.
const smooth = (a, b, t) => { const u = Math.max(0, Math.min(1, t)); return a + (b - a) * u * u * (3 - 2 * u); };
export function coastRow(x) {
  const d = regionById('docks'), p = regionById('park');
  const docksSea = d.y + 18, wob = 1.2 * Math.sin(x * 0.21) + 0.8 * Math.sin(x * 0.53 + 1.3);
  if (x < d.x) return Math.round(smooth(146, docksSea, (x - (d.x - 26)) / 26) + (x < d.x - 2 ? wob : 0));
  if (x < d.x + d.w) return docksSea;
  if (x < p.x) { const t = (x - (d.x + d.w)) / (p.x - 3 - d.x - d.w); return Math.round(smooth(docksSea, p.y + shoreRow(0), t) + wob * 0.6 * Math.sin(Math.PI * Math.min(1, t))); }
  if (x < p.x + p.w) return p.y + shoreRow(x - p.x);
  return p.y + shoreRow(p.w - 1) + Math.round(wob);
}

// ------------------------------------------------------------------ roads and the tram line
// Each link runs between two places, as points on the shared map (a smooth line through them). Walking links start
// at a road end or path in one place and end at the matching way in of the other; the tram links carry the Harbor
// Park line from the city's south edge into the Docks, and from the Docks' east edge into Harbor Park.
const mid = (a, b, k = 0.5) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
function link(kind, a, b, from, to, bend = []) { return { kind, a, b, pts: [from, ...bend, to] }; }
export const LINKS = (() => {
  const L = [];
  // the ways out of the city, one per side (world/edges.js), each to its zone's one path
  const SIZE = { city: [CW, CH], spire: [ZW, ZH], docks: [ZW, ZH], works: [ZW, ZH], yard: [ZW, ZH] };
  const endAt = (e) => { const [w, h] = SIZE[e.map], m = (e.span[0] + e.span[1]) / 2 + 0.5;
    return at(e.map, e.side === 'west' ? 1 : e.side === 'east' ? w - 1 : m, e.side === 'north' ? 1 : e.side === 'south' ? h - 1 : m); };
  const OUT = { north: [0, -1], south: [0, 1], west: [-1, 0], east: [1, 0] };
  for (const wk of WALKS.filter(w => w.a.map === 'city')) {
    const s0 = endAt(wk.a), s1 = endAt(wk.b), o = OUT[wk.a.side];
    L.push(link('walk', 'city', wk.b.map, s0, s1, [[s0[0] + 3 * o[0], s0[1] + 3 * o[1]], mid([s0[0] + 4 * o[0], s0[1] + 4 * o[1]], [s1[0] - 3 * o[0], s1[1] - 3 * o[1]]), [s1[0] - 2 * o[0], s1[1] - 2 * o[1]]]));
  }
  // the quay runs off the Docks' east edge (zone-docks.js HARBOR_PARK, rows 12-14) onto the park's boardwalk
  const qa = at('docks', ZW - 1, 13.5), qb = at('park', 1, (WEST_GATE.y0 + WEST_GATE.y1) / 2 + 0.5);
  L.push(link('walk', 'docks', 'park', qa, qb, [[qa[0] + 3, qa[1]], mid([qa[0] + 4, qa[1] + 1], [qb[0] - 4, qb[1] - 1]), [qb[0] - 3, qb[1]]]));
  // the Harbor Park line
  const ta = at('city', LINE.a.at + 0.5, CH - 1), tb = at('docks', DOCKS_LINE.x + 0.5, 1);
  L.push(link('tram', 'city', 'docks', ta, tb));
  const tc = at('docks', ZW - 1, DOCKS_LINE.y + 0.5), td = at('park', 1, GREEN.y1 + 0.5);
  L.push(link('tram', 'docks', 'park', tc, td, [[tc[0] + 4, tc[1]], mid([tc[0] + 5, tc[1]], [td[0] - 5, td[1]]), [td[0] - 4, td[1]]]));
  return L;
})();
// Points along a link's smooth line, about one per `step` tiles (Catmull-Rom through its points).
export function linkPoints(l, step = 0.25) {
  const P = l.pts, out = [];
  for (let i = 0; i < P.length - 1; i++) {
    const p0 = P[Math.max(0, i - 1)], p1 = P[i], p2 = P[i + 1], p3 = P[Math.min(P.length - 1, i + 2)];
    const n = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(P[P.length - 1]);
  return out;
}
export const linkPath = l => { const p = linkPoints(l, 1.5); return 'M' + p.map(([x, y]) => `${Math.round(x * 10) / 10} ${Math.round(y * 10) / 10}`).join('L'); };

// ------------------------------------------------------------------ getting from one place to another
// Each way out, as you'd do it from that place. The tram rides between the city and Harbor Park; on foot, the park
// is reached along the Docks' quay.
const WAYS = {
  'city>spire': 'walk north off the end of either north promenade',
  'spire>city': 'take the path south back to the city',
  'city>works': 'walk west off the end of any west promenade',
  'works>city': 'take the path east back to the city',
  'city>yard': 'walk east off the end of any east promenade',
  'yard>city': 'take the path west back to the city',
  'city>docks': 'walk south off the end of either south promenade',
  'docks>city': 'take the path north back to the city',
  'docks>park': 'walk east along the quay onto the boardwalk',
  'park>docks': 'walk west along the boardwalk onto the Docks\' quay',
  'city>park': 'ride the tram from any city stop to Harbor Park',
  'park>city': 'ride the tram from the Harbor Park stop to Harbor Junction',
};
const NEXT = {};
for (const k of Object.keys(WAYS)) { const [a, b] = k.split('>'); (NEXT[a] = NEXT[a] || []).push(b); }
// The fewest legs from one place to another, as place ids in order (both ends included).
export function routeOf(from, to) {
  if (from === to) return [from];
  const prev = { [from]: null }, q = [from];
  while (q.length) {
    const a = q.shift();
    for (const b of NEXT[a] || []) if (!(b in prev)) { prev[b] = a; if (b === to) { const out = [to]; let c = a; while (c) { out.unshift(c); c = prev[c]; } return out; } q.push(b); }
  }
  return null;
}
// The route as one sentence: "Take the path south back to the city, then ride the tram from any city stop to Harbor Park."
export function routeText(from, to) {
  const r = routeOf(from, to);
  if (!r) return '';
  if (r.length === 1) return 'You are here.';
  const legs = r.slice(1).map((b, i) => WAYS[`${r[i]}>${b}`]);
  let s = legs.join(', then ');
  if (r[r.length - 2] === 'city' && to === 'park') s += ' (or walk south to the Docks and east along the quay)';
  if (from === 'park' && r[1] === 'city' && to !== 'city') s = s.replace(WAYS['park>city'], `${WAYS['park>city']} (or walk west to the Docks and north)`);
  return s[0].toUpperCase() + s.slice(1) + '.';
}
// The places one place joins directly, with how: [{ id, by: 'walk' | 'tram' }]
export function neighbours(id) {
  const out = [];
  for (const l of LINKS) {
    const o = l.a === id ? l.b : l.b === id ? l.a : null;
    if (o && !out.some(n => n.id === o && n.by === l.kind)) out.push({ id: o, by: l.kind });
  }
  if (id === 'city' && !out.some(n => n.id === 'park')) out.push({ id: 'park', by: 'tram' });
  if (id === 'park' && !out.some(n => n.id === 'city')) out.push({ id: 'city', by: 'tram' });
  return out;
}

// The ways out of a side zone, in its own tiles, from the links above: where each road or the tram line leaves its
// edge and the place it leads to. [{ to, by: 'walk' | 'tram', x, y, edge: 'north' | 'south' | 'east' | 'west' }]
// One entry per way out (the city's two north roads meet at the Spire's one path). The zone's mini map marks these.
export function exitsOf(id) {
  const r = regionById(id); if (!r) return [];
  const out = [];
  for (const l of LINKS) {
    if (l.a !== id && l.b !== id) continue;
    const p = l.a === id ? l.pts[0] : l.pts[l.pts.length - 1], to = l.a === id ? l.b : l.a;
    const x = Math.max(0, Math.min(r.w, p[0] - r.x)), y = Math.max(0, Math.min(r.h, p[1] - r.y));
    const d = { north: y, south: r.h - y, west: x, east: r.w - x }, edge = Object.keys(d).reduce((a, b) => (d[b] < d[a] ? b : a));
    if (!out.some(e => e.to === to && e.by === l.kind && Math.hypot(e.x - x, e.y - y) < 2)) out.push({ to, by: l.kind, x, y, edge });
  }
  return out;
}
