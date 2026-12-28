// Which ground each outdoor place has: reads a built map (citymap.js, parkmap.js, a side zone) and hands bakeGround()
// what it needs. Pure; ground/layer.js puts the result on screen.
import { bakeGround } from './bake.js';
import { ROAD_ROWS, ROAD_COLS, promTile } from '../citymap.js';

const key = (x, y) => `${x},${y}`;
// The city's ground by street: the look follows the buildings that face it; the north-south promenades and the squares
// where they meet the others have one of their own, so a look never changes in the middle of a street.
export function cityDistrict(x, y) {
  const inCol = ROAD_COLS.some((c) => x >= c - 2 && x <= c + 4), row = ROAD_ROWS.findIndex((r) => y >= r - 2 && y <= r + 4);
  if (inCol) return row >= 0 ? 'square' + (row * 2 + (x < 36 ? 0 : 1)) : 'avenue';
  const b = x < 21 ? 'A' : x < 48 ? 'B' : 'C';
  if (row === 0) return { A: 'financial', B: 'civic', C: 'health' }[b];
  if (row === 1) return { A: 'financial', B: 'main', C: 'health' }[b];
  if (row === 2) return b === 'C' ? 'legal' : 'insurance';
  // the blocks between them, their forecourts too
  if (y < 14) return { A: 'financial', B: 'civic', C: 'health' }[b];
  if (y < 33) return { A: 'financial', B: 'plaza', C: 'health' }[b];
  return b === 'C' ? 'legal' : 'insurance';
}
// Harbor Park's: brick by the schools, cool hexagons on Telecom Hill, concrete at the power plant, basket-weave past the
// shops, setts where the trucks turn. The walks round the green join them all and keep the park's own stone.
export function parkDistrict(x, y) {
  if (y <= 15) return x < 20 ? 'campus' : x > 43 ? 'telecom' : 'park';
  if (x > 43 && y >= 25 && y <= 29) return 'power';
  if (x >= 22 && x <= 45 && y >= 32) return 'retail';
  if (x < (y > 32 ? 22 : 20) && y >= 31) return 'freight';
  return 'park';
}
// Lawns someone mows: 1 stripes north to south, 2 slantwise, 3 east to west. The rest is meadow.
const cityMown = (x, y) => (y < 11 ? 2 : y < 30 ? 1 : 2);
const parkMown = (x, y) => (x > 21 && x < 42 && y > 15 && y < 30 ? 2 : y > 31 && x > 1 && x < 46 ? 1 : 0);
export function groundSpec(city, season) {
  const isCity = city.place === 'city', beds = new Set(), rails = city.tram?.rails || [];
  for (const p of city.promenades || []) for (const [a, b] of p.runs) for (let t = a; t <= b; t++) { const [x, y] = promTile(p, t, 1); if (city.ground[y]?.[x]?.startsWith('grass')) beds.add(key(x, y)); }
  for (const [x, y] of city.wideBeds || []) beds.add(key(x, y));
  const f = city.props.find((p) => p.name === 'fountain_lg'), g = city.props.find((p) => p.name === 'statue' || p.name === 'fountain');
  const inlaid = (x, y) => (city.squares || []).some((s) => Math.abs(x - s.cx) <= 2 && Math.abs(y - s.cy) <= 2);
  return {
    noWear: isCity ? inlaid : undefined,   // no drain covers or cracks in the middle of a medallion
    W: city.W, H: city.H, ground: city.ground, season, beds, borders: city.borders ? new Set(city.borders.map(([x, y]) => key(x, y))) : undefined, rails, railSet: new Set(rails.map(([x, y]) => key(x, y))), cut: city.tram?.cut || [],
    district: isCity ? cityDistrict : parkDistrict, mown: isCity ? cityMown : parkMown,
    squares: (city.squares || []).map((s, i) => ({ ...s, i, look: isCity ? i : 0 })), platforms: city.tramStops || [], crossings: city.paving?.crossings || null,
    squareDecks: !isCity,   // the boardwalk and the pier have square corners, for the railing to follow
    rings: isCity && f ? [{ x: f.x, y: f.y - 14, r: 127 }] : !isCity && g ? [{ x: g.x, y: g.y - 14, r: 92, trim: true }] : null,
    trees: city.props.filter((p) => p.name.startsWith('tree_round') || p.name === 'tree_seat').map((p) => ({ x: p.x / 16, y: p.y / 16 })),
  };
}
export const bakeCity = (city, season) => bakeGround(groundSpec(city, season));
// The part of a map's spec that covers tiles x0..x0+w-1, y0..y0+h-1, for bakeGround() to paint on its own: every stone
// comes out where the whole map has it (floors/outside.js: the street in front of a door). Past the map's edge its last
// tile goes on.
export function partSpec(spec, x0, y0, w, h) {
  const cl = (v, n) => Math.max(0, Math.min(n - 1, v)), near = (l, box) => (l || []).filter((q) => { const [a, b, c, d] = box(q); return c >= x0 && a < x0 + w && d >= y0 && b < y0 + h; });
  return { ...spec, W: w, H: h, x0, y0, ground: Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => spec.ground[cl(y0 + y, spec.H)][cl(x0 + x, spec.W)])),
    rails: near(spec.rails, ([x, y]) => [x, y, x, y]), cut: near(spec.cut, ([x, y]) => [x, y, x, y]), squares: near(spec.squares, (s) => [s.cx - 3, s.cy - 3, s.cx + 3, s.cy + 3]),
    platforms: near(spec.platforms, ({ platform: p }) => [p.x0, p.y0, p.x1, p.y1]), crossings: (spec.crossings || []).filter((c) => c.x0 >= x0 && c.x1 < x0 + w && c.y0 >= y0 && c.y0 < y0 + h) };
}
