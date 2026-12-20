// The Harbor Park line where it crosses the Decomposition Docks. The line leaves the city south from Harbor Junction
// (citymap.js tram.branch), so it comes into the Docks over the north edge; it leaves the Docks over the east edge
// into Harbor Park, whose end of the line runs in from the park's west edge (parkmap.js tram.branch). Between the
// two it runs on paving across the grass above the quay: down from the north edge, round one corner, and east.
// Pure: no Phaser, so the tests can read it. zone-docks.js lays the paving and draws the rails, and runs a tram
// through now and then (tram.js PassingTram).
//
// The rails cross both edges where world/edges.js says (RAILS), in places of their own, never on a path: they come
// in over the north edge east of the path down from the city, as the city's rails leave east of the road that leads
// here, and they leave over the east edge north of the path to Harbor Park, as the park's rails come in north of its
// boardwalk. The last tiles before each edge are a fenced cutting that only the tram goes through.
import { RAILS, railEnds } from './edges.js';
export const DOCKS_LINE = { x: RAILS.find(r => r.b.map === 'docks').b.at, y: RAILS.find(r => r.a.map === 'docks').a.at }; // the column it comes down and the row it runs east along
// the fenced cuttings at both ends
export const docksCut = (zw, zh) => railEnds('docks', zw, zh).flatMap(e => e.tiles);

// The rail tiles, from the north edge to the east edge of a zone zw tiles wide.
export function docksRails(zw) {
  const out = [];
  for (let y = 0; y <= DOCKS_LINE.y; y++) out.push([DOCKS_LINE.x, y]);
  for (let x = DOCKS_LINE.x + 1; x < zw; x++) out.push([x, DOCKS_LINE.y]);
  return out;
}
export const isDocksRail = (x, y, zw) => (x === DOCKS_LINE.x && y >= 0 && y <= DOCKS_LINE.y) || (y === DOCKS_LINE.y && x > DOCKS_LINE.x && x < zw);

// The line through the middle of the rails as corner points (px), from past the north edge to past the east edge.
export function docksLinePath(zw, t = 16) {
  const cx = DOCKS_LINE.x * t + 8, cy = DOCKS_LINE.y * t + 8;
  return [[cx, -6 * t], [cx, cy], [(zw + 6) * t, cy]];
}
