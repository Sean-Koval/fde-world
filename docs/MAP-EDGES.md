# How the maps join

One table, `game/src/world/edges.js`, says where every map meets the next. The city, the four side areas and Harbor
Park all lay out their edges from it, and two tests check it: `tests/world/edges.test.mjs` (the layouts match the
table) and `tests/world/edges.mjs` (walking each way in the game comes out where the table says).

## Rules

1. **One way out, one way in.** Every walking exit pairs with exactly one entry on the other map, and the other way
   round. Leave by it and you arrive on its pair, at the same place along the edge (left of the path stays left).
2. **One road per side of the city.** Each side area has one path to its edge, so the city keeps one road end open on
   each side. The other road ends on that side stop at a row of border trees, so two town roads never lead to one path.
   Where the road's middle is a planting strip (south, west, east), the way out is its walking lane and the paving
   beside it, so you come in on the lane and walk straight on. The first square you meet keeps its middle clear.
3. **The tram has its own lane.** Where the Harbor Park line crosses an edge it uses a crossing of its own, never a
   walking path. The last two tiles before each edge are a fenced cutting, hatched on the setts, that only the tram
   goes through; you can't walk out along the rails.
4. **Same place on both maps.** The rails sit the same number of tiles from the middle of the path on both sides of
   an edge, so the last frame before you cross and the first after it line up.

## Walks

| Pair | Leave from | Arrive on |
| --- | --- | --- |
| city-spire | City, north end of the avenue (cols 47-49) | The Spire, south path (cols 19-21) |
| city-docks | City, south end of the west promenade's east lane (cols 24-26) | Decomposition Docks, north path (cols 19-21) |
| city-works | City, west end of the main street's south lane (rows 34-36) | Blueprint Works, east path (rows 13-15) |
| city-yard | City, east end of the main street's south lane (rows 34-36) | Integration Yard, west path (rows 13-15) |
| docks-park | Docks, east end of the quay (rows 12-14) | Harbor Park, west boardwalk (rows 39-41) |

Shut road ends: the city's north end of cols 22-24, south ends of cols 22-23 and 47-49, and the west and east ends of
rows 13-15, 32-33 and 49-51.

## Rails (the Harbor Park line)

The line leaves the city's tram loop at Harbor Junction, the stop on the main street south of the plaza, and runs
straight south in its own lane beside the west promenade.


| Crossing | One side | Other side | Where it sits |
| --- | --- | --- | --- |
| line-city-docks | City south edge, col 27 | Docks north edge, col 22 | Right beside you, 2 tiles to your right of the path's middle on both maps |
| line-docks-park | Docks east edge, row 2 | Harbor Park west edge, row 29 | 11 tiles above the path's middle on both maps |

## Changing an edge

Change `edges.js` first, then the map layout, then run both tests. `edges.test.mjs` fails if a map's paths, road ends,
rails or cuttings drift from the table; `edges.mjs` walks every pair both ways and checks the rails and shut road
ends block you. `node tests/world/edges.mjs --shots` also saves side-by-side pictures of the last frame before and the
first frame after each crossing to `/tmp/edges-*.png`.
