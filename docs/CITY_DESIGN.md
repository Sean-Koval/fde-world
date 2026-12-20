# City design: where street furniture goes, and why

The rules every outdoor map follows for benches, bikes, fountains, planting, lamps, bins and signs, then a plan for each
area. The reasoning and sources are in `docs/CITY_DESIGN_RESEARCH.md` (NACTO and Global Street Design Guide zones,
APBP bike parking, Whyte and Gehl on seating, Lynch on districts and landmarks, game level design on readability and
edges). `tests/world/placement.test.mjs` checks the rules that can be checked; the rest is for review with
`node tools/map-shots.mjs` (whole-map pictures of the city, Harbor Park and the four side zones).

Status: **done** in this pass, **next** for a later pass.

## Rules

1. **Zones.** A promenade is walking lane | furniture zone | planting strip | furniture zone | walking lane. Nothing
   stands in a walking lane, at a crossing, on the rails or in front of a door (the placer and walkways test already
   enforce this). Furniture lives in the furniture zones; trees and low planting in the strip.
2. **Benches face people, backs covered.** A bench's back is to the planting strip, a hedge or a tree; its seat looks
   out at the walking lane and the shopfronts, a fountain, a pond or a view. Four facings now exist (`bench` looks
   south, `bench_n` north, `bench_w` west, `bench_e` east; `BENCH_FACING` in `citymap.js`). On an east-west promenade:
   `bench_n` on the north side of the strip, `bench` on the south side. On a north-south one: `bench_w` west, `bench_e`
   east. The two tiles in front of a seat are somewhere you can stand (or water, for a view), and the tile right in
   front holds no bin, lamp or rack. Benches either side of a strip are offset along it, never set back to back.
3. **Bikes only in racks, racks only where people arrive.** Racks are rows of inverted-U hoops with some bikes in them
   and some hoops empty. Bikes park parallel to the walk: `bike_rack*` (side view) along east-west walks and platforms
   of those, `bike_rack_v*` (nose-on) along north-south walks and on east-west platforms. A rack stands within a few
   tiles of a door or at a tram stop, on the door's side of the promenade. No bike is ever drawn outside a rack.
4. **Bins at the end of a bench, never in front of it;** one at each tram stop and food stall.
5. **Map posts at decision points.** One `wayfinder` design city-wide (slim post, green stripe, heads-up map with a
   red you-are-here dot) at each tram stop, in squares with an open middle, and in the plaza by the east gate.
6. **Fountains are nodes.** The plaza fountain stands where the plaza's north-south and east-west axes cross, with
   seats round it two tiles out and gaps lined up with every way in.
7. **Lamps and trees keep a rhythm.** Shady runs alternate tree, lamp, tree down the strip; sitting runs put a lamp at
   one end. Lamps never stand under a canopy.
8. **Vignettes, not scatter.** Things come in groups that say who uses the place: bench + bin + lamp + low planting;
   rack + shelter + map post; cafe tables + planter in front of a cafe. Plain paving between groups.
9. **One light, one view.** Every sprite is drawn in the same 3/4 view, lit from the upper left, with the palette's
   own darker outline and a small soft shadow (`tools/art/pix.py`). The new street props are in
   `tools/art/streetprops.py` and land in the props atlas through `npm run art`.

## City (`game/src/world/citymap.js`)

**Promenades, east-west (rows 13, 32, 49).** Doors are only on the north side (buildings face south).
- Sitting runs: low planting in the strip; north side `bench_n` facing the shopfronts, south side `bench` facing
  the lawns and lane, offset when both sides get one; a bin at the bench's end. **done**
- A run within four tiles of a door is always a sitting run, and its north side gets a bike rack at the end nearest the
  door. **done**
- Cafe tables only in front of the six cafe lots, with a planter between them on long runs. **done**
- Shady runs: unchanged (tree, lamp, tree). **done**
- Next: district signature props (brass bollards in the Financial District, hanging baskets in the Insurance
  Quarter, black heritage lamps on Legal Lane), opposite lamps on the Civic Center promenade (row 13 by Pell County),
  staggered elsewhere. **next**

**Promenades, north-south (cols 22, 47).** No doors face them. One bench per run on alternate sides (`bench_w` west,
`bench_e` east), both sides on long runs offset along the strip; a planter on the other side of short runs; a bin
below the bench. **done**

**Squares (where promenades meet).** Features unchanged: tree rings at (22,13), (47,32), (47,49); flower beds at
(47,13); a mosaic at (22,32); a fountain at (22,49). A map post on a free corner of the middle where the feature leaves
room (the flower and mosaic squares). **done** Next: a low sittable ring round the tree-ring squares' trees. **next**

**B2 Plaza (HQ).** Before: a small fountain off to one side, benches facing south away from it, flower beds in a row.
Now: the two-tier `fountain_lg` (with a sittable rim) on the crossing of the north-south gates and the east gate;
`bench` pair north of it and `bench_n` pair south of it, all looking at the water, the north-south axis left open
between each pair; lamps either side of the fountain; a coffee cart in the north-east corner as a second reason to
stop; bins at the outer ends of the bench pairs; a map post by the east gate; planters flanking HQ's door. **done**

**Tram stops.** The shelter has the seats. East-west platforms: map post at one end, a nose-on rack at the other
(the shelter's roof reaches over the furniture zone beside it). North-south platforms: the shelter fills the
platform, so the rack and the map post stand in the furniture zone beside it. Bin at the platform end. **done**

**A2 Financial park.** Benches already face the gravel walk with pines behind them. **done** (kept)

**C2 Health Row pond garden.** Bench by the grove faces the lane; next: a `bench_w` looking west over the pond and a
planter pair at the path's ends. **next**

**B1 Civic Center.** Pell County and the Learning Center share the civic stop; next: opposite lamps and a flagpole
pair in front of Pell County as its landmark. **next**

**A3 / B3 Insurance Quarter, C3 Legal Lane, A1 Financial, C1 Health Row.** Covered by the promenade rules (racks by
their doors, benches facing their shopfronts). Next: per-district palette touches in rule 12 of the research note.
**next**

**Edges.** Tree border unchanged. The gateways stay clear (side-map edges are another thread's work).

## Harbor Park (`game/src/world/parkmap.js`)

- **The green.** North pair of benches face south onto the cross walk and the fountain; south pair now `bench_n`,
  facing back toward it; bins beside each pair. **done** Next: the green's fountain could move to `fountain_lg` if the
  cross walk is widened to fit it. **next**
- **Tram stop.** A bike rack at the far end of the platform (three tiles kept for it), bikes along the platform.
  **done** (The loose rack on the lawn behind Retail Row is gone.)
- **Pond garden.** North bench looks south over the water; the south bench is now `bench_n`, looking north over it.
  **done**
- **Telecom Hill lawn.** Its bench now faces the north walk and its passers-by (`bench_n`). **done**
- **Hilltop lookout, the point, the boardwalk.** Benches look south over the view and the water: correct, kept.
  **done**
- **Retail Row.** Next: cafe tables and a planter in front of Cairnline on the boardwalk side. **next**

## Side zones

- **The Spire** (`Zone.js`): the plaza benches now look up at the Spire's door (`bench_n`). **done**
- **Blueprint Works** (`zone-works.js`): the benches along the south edge now look in at the yard's tables
  (`bench_n`), not at the hedge. **done**
- **Integration Yard** (`zone-yard.js`): benches face the lower track like platform seats: correct, kept. Next: a rack
  by the Switch House door. **next**
- **Decomposition Docks** (`zone-docks.js`): benches face the water: correct, kept. Next: bollards and coiled rope on
  the quay edge. **next** (left for now: the side-map thread is changing these maps' edges)

## Layout (paths, where they lead, how districts read)

Props make a street pleasant; the layout makes it make sense. These are the layout changes this plan proposes for the
next passes. How maps join at their edges (exits, entries and the tram's rail corridor) belongs to the tram and
side-map work; nothing here moves an edge exit.

- **Every path goes somewhere you can name.** Each promenade end, mid-block walk and park path should end at a door,
  a stop, a square or a map edge with a sign. **done** (layout chunk 2): no walkable tile in the city or Harbor Park
  is a dead end (one way in, none out) unless it is a door's step or a way off the map, and every park bench has a
  walk in front of it; `tests/world/placement.test.mjs` checks both. Harbor Park's point gained a gravel walk from the
  lane's corner past its bench down to the boardwalk.
- **One clear main street.** Row 32 (the plaza's south promenade) is the city's spine: HQ, the plaza's south gate, the
  Insurance Quarter stop and the market. It is a boulevard now: every run not by a door is shady (trees alternating
  with lamps), and its lamps carry HQ's orange banners (`lamp_banner`). **done** (layout chunk 1)
- **Squares as nodes.** Each square gets one job a player can remember: the tram corner, the flower square (Civic
  Center), the mosaic (Financial and Insurance), the fountain (south-west gate), the tree rings. The tree rings now have
  a round wooden seat under the tree (`tree_seat`; beside the rails, where it doesn't fit, the tree stands alone).
  **done** (layout chunk 1)
- **Districts read at a glance.** Same rules, different dress (`DISTRICT_OF`, `lampFor` in `citymap.js`): Legal
  Lane's lamps are black heritage iron with brass trim (`lamp_iron`), the Insurance Quarter's carry hanging flower
  baskets (`lamp_basket`), the Financial District's banks have brass-banded bollards by their doors (`dbollard`),
  Health Row's clinics planters, Civic Center's hall two flagpoles on its front lawn. **done** (layout chunk 1)
  Underfoot too (layout chunk 2, `world/paving.js`, colours in `PAVING`): where a promenade crosses to a company's
  door it is paved in that district's setts (grey granite for Financial, pale stone with mint joints for Health Row,
  warm brick for Insurance, dark setts with a bronze edge for Legal Lane, limestone with a blue edge for Civic), and a
  band of the same setts runs along the walking lane in front of each building. A tram platform or a square that
  already paves the stretch keeps its own stone. **done**
- **The tram's corridor is a corridor.** Wherever rails run, the furniture zone beside them carries no seats facing
  the rails and no racks across them; stops are the only places to wait. **done** (benches never face rails; racks
  stand clear of them)
- **Harbor Park's paths.** The green's cross walk, the pond loop and the boardwalk are its three walks. Next: join the
  hilltop lookout to the green with a stepped path, and give the Telecom Hill lawn a short path to its bench. **next**

## Before and after

Pictures in `docs/city-design/` (made with `node tools/map-shots.mjs`): `plaza.png`, `financial-promenade.png`,
`insurance-promenade.png`, `legal-lane.png`, `health-row.png`, `park-green.png`, `park-pond-telecom.png`; layout chunk 1:
`layout1-main-street.png`, `layout1-civic-center.png`, `layout1-legal-lane.png`, `layout1-insurance-quarter.png`,
`layout1-financial-district.png`; layout chunk 2: `layout2-before-city.png` / `layout2-after-city.png` (whole map),
`layout2-*-financial.png`, `layout2-*-south.png`, `layout2-park-point.png`.

## Art added (`tools/art/streetprops.py`)

`bench_n`, `bench_w`, `bench_e`; `bike_rack`, `bike_rack_b`, `bike_rack_c` (three hoops, two or three bikes, side
view); `bike_rack_v`, `bike_rack_v_b` (two hoops, nose-on bikes); `planter` (a granite trough with a clipped shrub,
replacing the code-drawn one); `fountain_lg_0..2` (two tiers, three frames, iced over in winter); `wayfinder`.
Layout chunk 1 added `lamp_iron`, `lamp_basket`, `lamp_banner` (each with a `_lit` frame City.js swaps in at night),
`dbollard`, `flagpole` and `tree_seat`. Sizes are mirrored in `PROP_META` and checked against the atlas by
`tests/world/props.test.mjs`.
