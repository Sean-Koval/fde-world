// Which ground each outdoor place has: reads a built map (citymap.js, parkmap.js, a side zone) and hands bakeGround()
// what it needs. Pure; ground/layer.js puts the result on screen.
import { bakeGround } from './bake.js';
import { PARK_BENDS, parkBend, parkTile } from '../parkmap.js';
import { ROAD_ROWS, ROAD_COLS, BENDS, bendAt, bendTile, promTile } from '../citymap.js';

const key = (x, y) => `${x},${y}`;
// The city's ground by street: the look follows the buildings that face it; the north-south promenades and the squares
// where they meet the others have one of their own, so a look never changes in the middle of a street.
export function cityDistrict(x, y) {
  const inCol = ROAD_COLS.some((c) => { const q = x - bendTile('v' + c, y); return q >= c - 2 && q <= c + 4; }), row = ROAD_ROWS.findIndex((r) => { const q = y - bendTile('h' + r, x); return q >= r - 2 && q <= r + 4; });
  if (inCol) return row >= 0 ? 'square' : 'avenue';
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
  if (y - parkTile('north', x) <= 15) return x < 20 ? 'campus' : x > 43 ? 'telecom' : 'park';
  if (x > 43 && y - parkTile('power', x) >= 25 && y - parkTile('power', x) <= 29) return 'power';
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
  const f = city.props.find((p) => p.name === 'fountain_lg'), g = city.props.find((p) => p.name === 'statue' || p.name === 'fountain');
  return {
    W: city.W, H: city.H, ground: city.ground, season, beds, rails, railSet: new Set(rails.map(([x, y]) => key(x, y))), cut: city.tram?.cut || [],
    district: isCity ? cityDistrict : parkDistrict, mown: isCity ? cityMown : parkMown,
    squares: (city.squares || []).map((s, i) => ({ ...s, i })), platforms: city.tramStops || [], crossings: city.paving?.crossings || null,
    // the streets that curve: from the kerb of one side to the kerb of the other
    bends: isCity ? Object.keys(BENDS).map((id) => ({ axis: id[0], at0: +id.slice(1), lo: -3, hi: 5, at: (t) => bendAt(id, t), step: (n) => bendTile(id, n) }))
      : Object.entries(PARK_BENDS).map(([id, [axis, at0, lo, hi]]) => ({ axis, at0, lo, hi, at: (t) => parkBend(id, t), step: (n) => parkTile(id, n) })),
    bow: isCity ? (c, t) => bendAt(c.street, t) - bendTile(c.street, c.dc) : null,
    rings: isCity && f ? [{ x: f.x, y: f.y - 14, r: 130 }] : !isCity && g ? [{ x: g.x, y: g.y - 14, r: 92, trim: true }] : null,
    trees: city.props.filter((p) => p.name.startsWith('tree_round') || p.name === 'tree_seat').map((p) => ({ x: p.x / 16, y: p.y / 16 })),
  };
}
export const bakeCity = (city, season) => bakeGround(groundSpec(city, season));
