// Which ground each outdoor place has: reads a built map (citymap.js, parkmap.js, a side zone) and hands bakeGround()
// what it needs. Pure; ground/layer.js puts the result on screen.
import { bakeGround } from './bake.js';
import { ROAD_ROWS, ROAD_COLS } from '../citymap.js';

const key = (x, y) => `${x},${y}`;
// The city's ground by street: the look follows the buildings that face it; the north-south promenades and the squares
// where they meet the others have one of their own, so a look never changes in the middle of a street.
export function cityDistrict(x, y) {
  const inCol = ROAD_COLS.some((c) => x >= c - 2 && x <= c + 4), row = ROAD_ROWS.findIndex((r) => y >= r - 2 && y <= r + 4);
  if (inCol) return row >= 0 ? 'square' : 'avenue';
  const b = x < 21 ? 'A' : x < 48 ? 'B' : 'C';
  if (row === 0) return { A: 'financial', B: 'civic', C: 'health' }[b];
  if (row === 1) return { A: 'financial', B: 'main', C: 'health' }[b];
  if (row === 2) return b === 'C' ? 'legal' : 'insurance';
  if (y < 11) return { A: 'financial', B: 'civic', C: 'health' }[b];
  if (y < 30) return { A: 'financial', B: 'plaza', C: 'health' }[b];
  return b === 'C' ? 'legal' : 'insurance';
}
export function groundSpec(city, season) {
  const isCity = city.place === 'city', beds = new Set(), rails = city.tram?.rails || [];
  for (const p of city.promenades || []) for (const [a, b] of p.runs) for (let t = a; t <= b; t++) { const x = p.axis === 'h' ? t : p.at + 1, y = p.axis === 'h' ? p.at + 1 : t; if (city.ground[y]?.[x]?.startsWith('grass')) beds.add(key(x, y)); }
  const f = city.props.find((p) => p.name === 'fountain_lg'), g = city.props.find((p) => p.name === 'statue' || p.name === 'fountain');
  return {
    W: city.W, H: city.H, ground: city.ground, season, beds, rails, railSet: new Set(rails.map(([x, y]) => key(x, y))), cut: city.tram?.cut || [],
    district: isCity ? cityDistrict : () => 'park',
    squares: (city.squares || []).map((s, i) => ({ ...s, i })), platforms: city.tramStops || [], crossings: city.paving?.crossings || null,
    rings: isCity && f ? [{ x: f.x, y: f.y - 14, r: 130 }] : !isCity && g ? [{ x: g.x, y: g.y - 14, r: 92, trim: true }] : null,
    trees: city.props.filter((p) => p.name.startsWith('tree_round') || p.name === 'tree_seat').map((p) => ({ x: p.x / 16, y: p.y / 16 })),
  };
}
export const bakeCity = (city, season) => bakeGround(groundSpec(city, season));
