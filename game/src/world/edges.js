// How the maps join: one table, read by the maps that lay out their edges and by the tests (docs/MAP-EDGES.md says
// the same in words). Pure: no Phaser.
//
// A walk is a way off one map on foot. It pairs with exactly one way in on the other map: leave by it and you come
// in there, and the other way round. Each side area (the Spire, the Integration Yard, the Decomposition Docks,
// Blueprint Works) has one path to its edge, so the city has one way out on each side, on the road nearest the
// middle of that side; the other road ends on that side stop at the border trees. Where a promenade's middle is a
// planting strip, the way out is its walking lane and the paving beside it (south, west and east), so you come in on
// the lane and walk straight on, never into a lamp, a tree or a fountain.
//
// A rail is where the tram's Harbor Park line crosses an edge. It crosses in a place of its own, never on a walk,
// and it sits the same number of tiles from the walk's middle on both maps, so the last frame before an edge and
// the first after it line up: walking down from the city into the Docks the rails run right beside you, two tiles
// to your right, on both maps; walking east from the Docks into Harbor Park they run eleven tiles above you. You can't
// walk out along the rails: the last tiles before each edge are a fenced cutting, hatched on the setts, that only
// the tram goes through.
//
// span: the tiles along the edge (columns on a north or south edge, rows on an east or west one).

export const WALKS = [
  { id: 'city-spire', a: { map: 'city', side: 'north', span: [47, 49] }, b: { map: 'spire', side: 'south', span: [19, 21] } },
  { id: 'city-docks', a: { map: 'city', side: 'south', span: [24, 26] }, b: { map: 'docks', side: 'north', span: [19, 21] } },
  { id: 'city-works', a: { map: 'city', side: 'west', span: [34, 36] }, b: { map: 'works', side: 'east', span: [13, 15] } },
  { id: 'city-yard', a: { map: 'city', side: 'east', span: [34, 36] }, b: { map: 'yard', side: 'west', span: [13, 15] } },
  { id: 'docks-park', a: { map: 'docks', side: 'east', span: [12, 14] }, b: { map: 'park', side: 'west', span: [39, 41] } },
];

// at: the rail tile's column (north or south edge) or row (east or west edge); cut: how many tiles in from the edge
// are fenced off.
export const RAILS = [
  { id: 'line-city-docks', walk: 'city-docks', a: { map: 'city', side: 'south', at: 27, cut: 2 }, b: { map: 'docks', side: 'north', at: 22, cut: 2 } },
  { id: 'line-docks-park', walk: 'docks-park', a: { map: 'docks', side: 'east', at: 2, cut: 2 }, b: { map: 'park', side: 'west', at: 29, cut: 2 } },
];

// The open road end on each side of the city, by the city's own side name.
export const cityWalk = (side) => WALKS.find(w => w.a.map === 'city' && w.a.side === side) || null;
// How far a rail end sits from the middle of its walk's span, in tiles along the edge (the same on both maps).
export function railOffset(r, end) {
  const w = WALKS.find(x => x.id === r.walk), e = w.a.map === end.map ? w.a : w.b;
  return end.at - (e.span[0] + e.span[1]) / 2;
}
// Tiles of a rail crossing's fenced cutting on map m (w x h tiles): the last `cut` tiles before the edge.
export function cuttingTiles(r, w, h) {
  const out = [];
  for (let k = 0; k < r.cut; k++) {
    if (r.side === 'north') out.push([r.at, k]);
    if (r.side === 'south') out.push([r.at, h - 1 - k]);
    if (r.side === 'west') out.push([k, r.at]);
    if (r.side === 'east') out.push([w - 1 - k, r.at]);
  }
  return out;
}
// Every rail crossing end on map m, with its cutting tiles.
export const railEnds = (m, w, h) => RAILS.flatMap(r => [r.a, r.b]).filter(e => e.map === m).map(e => ({ ...e, tiles: cuttingTiles(e, w, h) }));
