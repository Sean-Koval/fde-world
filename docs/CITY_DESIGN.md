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
5. **No map posts.** Taken out on 2026-12-23: the minimap and the M key show the map, and the posts took walking room.
   Squares stay open; their mosaics carry no lamps or posts.
   **Beds are laid out from their middle** (citymap.js, "Promenade furniture"): a lamp or tree in the centre, shrubs the
   same distance either side, a bench or rack centred on the bed. Nothing is nudged; what doesn't fit is left out.
6. **Fountains are nodes.** The plaza fountain stands where the plaza's north-south and east-west axes cross, with
   seats round it two tiles out and gaps lined up with every way in.
7. **Lamps and trees keep a rhythm.** Shady runs alternate tree, lamp, tree down the strip; sitting runs put a lamp at
   one end. Lamps never stand under a canopy.
8. **Vignettes, not scatter.** Things come in groups that say who uses the place: bench + bin + lamp + low planting;
   rack + shelter; cafe tables + planter in front of a cafe. Plain paving between groups.
9. **One light, one view.** Every sprite is drawn in the same 3/4 view, lit from the upper left, with the palette's
   own darker outline and a small soft shadow (`tools/art/pix.py`). The new street props are in
   `tools/art/furniture.py` and land in the props atlas through `npm run art`.

## City (`game/src/world/citymap.js`)

**Straight streets, uneven layout.** Streets, paving, kerbs, planks and railings are always drawn dead straight. We tried
bending them (PRs 182 and 187): stones and planks bent with the street and the city looked like a stretched picture, so
Sean asked for it to go. Do not warp drawn ground again. What keeps the city from being a grid of level boxes is its
layout, always in whole tiles:
- Buildings stand at different depths (`SETBACK` in `citymap.js`); the paving in front of one that stands back is its
  forecourt, so the street is wider there. A door never faces lawn.
- The buildings of a block stand a few px aside (`ASIDE`), so a walk or an alley runs through every block but one row: from
  Halvorsen to Ridgeview is 25 tiles on foot, not 45.
- Each square has its own paving, medallion shape and name (`city.squares[].name`, cut into the stone): Tree Ring, Sun Cross, Tide
  Cross, Clover Cross, Gear Cross, Diamond Cross.
- Garden borders (`city.borders`: dug beds with a stone edging, painted by `ground/bake.js`) mark the plaza's corners, each
  a different shape, the place under each district's sign and the lawns along the main street. The way to the Spire is a
  planted avenue; the west street ends in a garden court with a pool.
- Down the north-south streets the beds are two tiles wide and shift from side to side (`city.wideBeds`).
- A street's tile is `promTile(street, along, across)`. `tests/world/layout.test.mjs` checks all of this, and that the
  painted edges run straight.

**Promenades, east-west (rows 13, 32, 51).** Doors are only on the north side (buildings face south).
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

**Squares (where promenades meet).** Features unchanged: tree rings at (22,13), (47,32), (47,51); flower beds at
(47,13); a mosaic at (22,32); a fountain at (22,51). A map post on a free corner of the middle where the feature leaves
room (the flower and mosaic squares). **done** Next: a low sittable ring round the tree-ring squares' trees. **next**

**B2 Plaza (HQ).** Before: a small fountain off to one side, benches facing south away from it, flower beds in a row.
Now: the two-tier `fountain_lg` (with a sittable rim) on the crossing of the north-south gates and the east gate;
`bench` pair north of it and `bench_n` pair south of it, all looking at the water, the north-south axis left open
between each pair; lamps either side of the fountain; a coffee cart in the north-east corner as a second reason to
stop; bins at the outer ends of the bench pairs;  **done**

**Tram stops.** The shelter has the seats. East-west platforms: a nose-on rack at one end
(the shelter's roof reaches over the furniture zone beside it). North-south platforms: the shelter fills the
platform, so the rack stands in the furniture zone beside it. Bin at the platform end. **done**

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

**Straight walks, uneven layout.** As in the city: walks, planks and railing are straight. Some companies stand a tile back
behind a paved forecourt (the fourth value of a slot), and the quay steps in whole tiles (`SHORE`): out into two lookout
decks, and south round the point.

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
- **Blueprint Works** (`zone-works.js`, map in `world/worksmap.js`): rebuilt as a works on a hillside by a stream
  (see "Side zones with levels" below); the garden benches look north at the tables. **done**
- **Integration Yard** (`zone-yard.js`, map in `world/yardmap.js`): rebuilt as a rail yard cut into a hillside (see
  "Side zones with levels" below). A rack by the Switch House door. **done**
- **Decomposition Docks** (`zone-docks.js`): benches face the water: correct, kept. Next: bollards and coiled rope on
  the quay edge. **next** (left for now: the side-map thread is changing these maps' edges)

## Side zones with levels (the Integration Yard and Blueprint Works)

Both side zones used to be a woods border round one flat, rectangular paved yard. A team pass (game design, layout,
engineering and an FDE's view, then two cross-reviews) replaced them. What every side zone with levels follows:

- **No paved rectangle.** Paving goes where people work (an apron round a door, a spine between doors, a platform by
  a track); ballast, gravel, grass and woods take the rest, with ragged edges. `tests/world/sidemaps.test.mjs` fails a
  map whose walkable ground fills 85% or more of its box, or that has fewer than two levels.
- **Levels in 3/4 view.** Higher ground ends in a face drawn on the lower tile south of the drop (a board-marked
  concrete wall in the Yard, limestone in the Works, a grass bank on hillsides), a lip on its north edge, and a thin
  side face on east and west drops. Stairs and ramps (north-south, two or more tiles wide) are the only ways between
  levels; every drop has a collider. `world/terrain.js` holds the rules, `world/terrain-draw.js` draws them.
- **Arrive with a view.** You come in where you can see what the zone is for (the Yard's knoll looks down on the
  Switch House and both tracks; the Works' way in faces the Test Rig's packets), and the paving or a ramp leads on.
- **Loops, not dead ends.** Each map has two ways round between its levels, so you never walk back the way you came.
- **Progress in the world.** Yard: wagon lamps per system met, a red card on a wagon whose last round went wrong (off once you get it right), a cable from every wagon to the Switch House that carries once you get its system right and ends in sparks while it has a red card (`scenes/yard-cables.js`), a signal mast with a lamp per Yard rank. Works:
  pinned sheets and a lantern per open level at the tables, pennants over the Test Rig for your best Find the Break.
- **Woods are solid**, drawn dense; only the path in reaches the edge you leave by. Faces that meet a map edge carry
  on past it, and the tracks run off the Yard's east edge.

**Integration Yard** (`world/yardmap.js`). Purpose: learn how customer systems bite and spot it fast. You arrive on a
gravel knoll (level 2) with an overlook bench (`bench_e`) looking east at the Switch House; the knoll joins the freight
terrace, where the top track runs beside a platform (yellow safety line) behind a concrete retaining wall. A ramp
drops from the knoll to the meadow and the apron (level 1) where the Switch House stands and Dex waits by the door;
stairs in the wall join the apron to the platform. The bottom track lies in a cutting (level 0, stairs down at x
29-30) and runs east under a brick overbridge that leads to a lookout on the south bank (`bench_n` pair looking down
into the cutting). Vignettes: the way in (sign, lamps), the overlook (bench, lamp, bin), Dex's corner
(bench looking at the door, bin, a rack by the door), the break spot (coffee cart, bench, bin, lamp), the lookout.

**Blueprint Works** (`world/worksmap.js`). Purpose: design AI systems, then break them on purpose. The way in from
the east bends past a copse and faces the Test Rig on its raised pad (level 2); a paved spine leads west past Wren,
at the foot of the grand stair up to the rig, to the Drafting Hall door on the middle shelf (level 1). Sitting steps
under the door and a ramp further east drop to the sunken garden (level 0), where the four tables stand with benches
looking at them. A stream runs down the west edge, off the hill and over a weir into the garden pond; a bench on the
shelf looks out over it.

Second pass (Dec 20, after playing it):
- **What blocks you is what's drawn.** The old gantry was drawn as one tall column but blocked only two tiles four rows
  apart, so you bumped into its foot and walked through its middle. It is now a signal mast on one block tile, its
  plinth drawn to fill that tile. The parked wagons, water tower and sleepers are block tiles too, drawn to fill them
  (`sidemaps.test.mjs` checks that the drawn objects and the blocking tiles are the same tiles).
- **The Yard's terrace has a job.** A rusty siding with a boxcar and a tank wagon parked on it, a water tower on the
  knoll's corner, spare sleepers. Weeds in the ballast, oil stains, puddles with the sky sliding across them.
- **Water moves** (`world/water-fx.js`): a current you can see, water pouring over the falls and the weir with foam
  and spray, rings and glints on the pond, lily pads, a fish now and then, rings on every bit of water when it rains;
  ponds and puddles freeze in winter. The Works pond is now a pond (rows 21-24 reach east to x 7).
- **Straight ways out.** The city's east and west ways out end in three tiles of the same gravel you walk on in the
  Yard and the Works, border trees stay two rows clear of them, and both zones' paths run straight to the edge.

Next for these zones (separate PRs): a "which plan works?" card at each wagon you have met; a napkin-math board by the
Test Rig; then picking your questions before Wire It Up and a Draft brief, a permission-leak event in Draft, a
workflow-or-agent call per brief, new Log Detective logs (duplicate retries, a token expiring mid-job, paging that
skips rows, webhooks that fire twice), an access board with lead times, an MCP tool allowlist on the MCP wagon. **next**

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
  Underfoot too (`world/ground/`: materials per district in `materials.js`, artwork in `artwork.js`): where a promenade crosses to a company's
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

## Art added (`tools/art/furniture.py`)

`bench_n`, `bench_w`, `bench_e`; `bike_rack`, `bike_rack_b`, `bike_rack_c` (three hoops, two or three bikes, side
view); `bike_rack_v`, `bike_rack_v_b` (two hoops, nose-on bikes); `planter` (a granite trough with a clipped shrub,
replacing the code-drawn one); `fountain_lg_0..2` (two tiers, three frames, iced over in winter); `wayfinder`.
Layout chunk 1 added `lamp_iron`, `lamp_basket`, `lamp_banner` (each with a `_lit` frame City.js swaps in at night),
`dbollard`, `flagpole` and `tree_seat`. Sizes are mirrored in `PROP_META` and checked against the atlas by
`tests/world/props.test.mjs`.
