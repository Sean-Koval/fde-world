# How the maps join

One table, `game/src/world/edges.js`, says where every map meets the next. The city, the four side areas and Harbor
Park all lay out their edges from it, and two tests check it: `tests/world/edges.test.mjs` (the layouts match the
table) and `tests/world/edges.mjs` (walking each way in the game comes out where the table says).

## Rules

1. **One way out, one way in.** Every walking exit pairs with exactly one entry on the other map, and the other way
   round. Leave by it and you arrive on its pair, at the same place along the edge (left of the path stays left).
2. **One road per side of the city.** Each side area has one path to its edge, so the city keeps one road end open on
   each side. The other road ends on that side stop at a row of border trees, so two town roads never lead to one path.
3. **The tram has its own lane.** Where the Harbor Park line crosses an edge it uses a crossing of its own, never a
   walking path. The last two tiles before each edge are a fenced cutting, hatched on the setts, that only the tram
   goes through; you can't walk out along the rails.
4. **Same side on both maps.** The rails and the path keep the same order on both sides of an edge, and sit about the
   same share of the way across.

## Walks

| Pair | Leave from | Arrive on |
| --- | --- | --- |
| city-spire | City, north end of the avenue (cols 47-49) | The Spire, south path (cols 19-21) |
| city-docks | City, south end of the fountain road (cols 22-24) | Decomposition Docks, north path (cols 19-21) |
| city-works | City, west end of the lower boulevard (rows 32-34) | Blueprint Works, east path (rows 13-15) |
| city-yard | City, east end of the lower boulevard (rows 32-34) | Integration Yard, west path (rows 13-15) |
| docks-park | Docks, east end of the quay (rows 12-14) | Harbor Park, west boardwalk (rows 39-41) |

Shut road ends: the city's north ends of cols 22-23, south ends of cols 47-48 (the tram cutting), and the west and
east ends of rows 13 and 49.

## Rails (the Harbor Park line)

| Crossing | One side | Other side | Where it sits |
| --- | --- | --- | --- |
| line-city-docks | City south edge, col 47 | Docks north edge, col 33 | On your right walking down the fountain road into the Docks |
| line-docks-park | Docks east edge, row 2 | Harbor Park west edge, row 29 | Above you walking east along the quay into the park |

## Changing an edge

Change `edges.js` first, then the map layout, then run both tests. `edges.test.mjs` fails if a map's paths, road ends,
rails or cuttings drift from the table; `edges.mjs` walks every pair both ways and checks the rails and shut road
ends block you. `node tests/world/edges.mjs --shots` also saves side-by-side pictures of the last frame before and the
first frame after each crossing to `/tmp/edges-*.png`.
