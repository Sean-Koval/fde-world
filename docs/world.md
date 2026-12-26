# World (city, office, HUD, audio)

Owner: WORLD builder. Files: `game/index.html`, `game/vite.config.js`, `game/src/main.js`, `game/src/scenes/**`,
`game/src/world/**`, `game/src/audio/**`, `game/src/hud/**`, `tests/world/**`.

## Build and test

```
cd game && npx vite build          # -> game/dist/index.html (one self-contained file, works from file://)
node tests/world/smoke.mjs         # builds, then drives the game in headless Chrome; screenshots in tests/out/
node tests/world/smoke.mjs --no-build
```

The smoke test checks: zoom, walking to the weekly door by keyboard, `world:enter`, `body.in-round`, office cast,
speaker/phase/fx events, leaving through ROUND's own Leave flow, return outside the door facing down, click-to-move,
calm look, phone (390x844, touch) joystick and tap-to-move, no network requests other than fonts, zero console errors.

### Screenshot checks (`tests/world/screens.mjs`)

Runs every season by day and winter at night, with people, the tram, weather and the player hidden and animations
held still, so pictures repeat exactly.

- **Signs never drawn over:** each business sign is captured with the whole street and again with only the ground,
  its building and the sign. The two must match pixel for pixel; a failure names what covers the sign
  (e.g. `art_props:tree_round`). A built-in self-check stands a tree on a sign to prove the check catches it.
- **Golden street views:** three fixed views per run are compared with `tests/golden/city_<run>_<view>.png`
  (fails when more than 0.2% of pixels change). New pictures land in `tests/out/screens/`, and a diff with changed
  pixels in magenta when a view fails. When an art or layout change is wanted, look at the new pictures, then
  `node tests/world/screens.mjs --no-build --update` saves them as the new goldens; commit those with the change.

### 3D buildings, walls and light

One model per building (`tools/art/vol`, see its README) gives everything the game knows about it, so what you see and what
stops you always agree. `python3 tools/art/vol/export.py` writes the pictures and `world/bld3d-meta.js`.

- `world/bld3d.js` stands a building in the city (`standBuilding`) or a side area (`standInZone`): day picture, lit windows
  after dark, snow, shadows that turn with the hour, smoke and beacons.
- `world/solid.js` is feet against walls, with no Phaser in it: `SolidIndex.hits` (can feet stand here?), `wallsAhead` (never
  walk into a wall), `cornerSlip` (round a clipped corner), `atEntrance` (at the door, by its own steps), `feetBetween` (the
  walk grid's check for walls thinner than a tile).
- `lot.door` is the foot of a building's steps and `lot.sill` the top of them.
- `world/bldlights.js` paints each building's pool of light on the ground; `lightsOf()` gives the same lights as data.
- `floors/outside.js` paints what a company's office windows look out on: its real street, live (docs/FLOORS.md).
- `world/zoneway.js` finds the way round things for a tap in a side area. The city has its own walk grid.
- `world/hamlet.js` holds Harbor Park's homes and shops: what stands where, and what you hear when you knock.
- The tram and its shelters come from `tools/art/vol/tram.py` (`world/tram-meta.js`).

Tests: `boundaries.test.mjs` walks every wall, rail and step pixel by pixel with no browser; `boundaries.mjs` does it with the
game's own movement; `entrance.mjs`, `doors.mjs` and `zoneway.test.mjs` cover steps, doors and taps.

### The painted maps

The World Map, the City Map (M), the minimap and the side zones' small maps are one painting at different sizes:

- `world/mapdata.js` lists what stands where on the shared map (`worldgeo.js` tiles) and how you stand with each company
  (`weekly`, `played`, `open`, `locked`; one to three stars for Lean hire, Hire, Strong hire).
- `world/mapart.js` paints any window of it at any number of pixels a tile. `terrain()` works out the lie of the land,
  the sea, the stream, the roads and the woods once per page; `paintMap()` draws a window of that. Its colours are the
  ramps in `minimap-colors.js` (`mapPalette(season)`); the state colours every map shares are there too.
- `world/mapicons.js` brings each building's 3D art (`bld3d-meta.js`, the `bld_*.png` atlases) down to icon size and keeps
  it crisp. A plain block stands in for the moment before the art has loaded.
- `world/maplabels.js` finds a spot for every name so none covers another, a building, the pin or the edge (pure).
- `world/maproute.js` works out the way from where you stand to any place or door, on foot and by tram (pure).
- `world/mapview.js` is the map you can use: pan, zoom, pinch, arrow keys, names as buttons, the pin and the route. The
  World Map sheet (`round/worldmap.js`) and the City Map (`hud/gamemenu.js`) each hold one. `world/minimap.js` draws the
  two small maps.

Paintings are kept (the last eight), so opening a map again costs no painting. The season is in every colour ramp: fresh
lawns and blossom in spring, rust and gold woods in fall, snow, a frozen pond and white roofs in winter.
Tests: `tests/world/maplabels.test.mjs` (names and routes, no browser), `worldmap.mjs`, `gamemenu.mjs`.

### Walkways and the tram (`tests/world/walkways.test.mjs`, `tests/world/tram.mjs`)

`walkways.test.mjs` needs no browser: on the map `buildCity()` makes, every walking-lane tile is paved and clear of
props and buildings, no tree or shrub stands on the paving beside a planting strip, every door opens onto a lane
within a few steps, every square can be crossed both ways, everything walkable is one connected network (the ways
out of town included), and every rail tile is walkable. `tram.mjs` drives the built game's tram on a fixed clock:
it calls at every stop in order and makes laps, stops short and rings for a player on the rails ahead, drives on
once they step off, stands still (see-through) with the player inside it, and leaves no rail tile walled in.

## Controls

| Action | Desktop | Touch |
|---|---|---|
| Walk | Arrows / WASD (8 directions, eased) | Virtual stick (bottom left), or tap the ground |
| Run | Hold Shift | Push the stick to its edge |
| Walk to a spot | Click the ground (A* path, dotted trail, target marker) | Tap |
| Walk to a building | Click the building (goes to its door) | Tap |
| Enter / interact | E, Space or Enter at a door; or click the bubble | Tap the bubble or the ENTER button |
| Minimap | MAP button; click the map (or M) for the City Map | MAP button; tap the map |
| Notebook / menu | N / Esc (emit `hud:notes` / `hud:menu`) | buttons top right |
| Rain toggle | R | - |
| Sound / music / fullscreen | buttons top right | buttons top right (no fullscreen) |
| Week marker | click the WEEK chip: camera pans to this week's company | tap |

Sound starts only after the first key or tap. Mute and music choice persist in localStorage
(`fdeg2.world.mute`, `fdeg2.world.music`, `fdeg2.world.minimap`), all wrapped in try/catch.

## Map legend (72 x 58 tiles of 16 px)

- The city is for walking: no roads and no cars. Where the roads were (rows 13, 32, 51 and columns 22, 47) run
  paved promenades. They run dead straight; the buildings along them stand at different depths (docs/CITY_DESIGN.md). Across each one, from the buildings on one side to the other: a two-tile walking lane, a
  furniture zone, a planting strip down the middle (grass with trees), a second furniture zone and a second
  walking lane. The bottom promenade has one lane on its south side. The walking lanes hold nothing at all; trees
  stand only in the strip; lamps, benches, bins, bike racks, café tables (in front of a few buildings) and two small
  markets (a kiosk and a coffee cart) stand in the furniture zones. The strip is cut wherever people cross: at every
  square, building door, block entrance and mid-block walk, and every few tiles in between, so a run of planting is
  never more than about six tiles long. Runs take turns: shady runs (trees with lamps between) and sitting runs
  (low planting, seats and a lamp).
- Squares: where two promenades meet there is a small square (7 x 7 tiles) paved in rings. Its walking ring is
  clear on all four sides; a feature stands in the middle 3 x 3: a tree ring, flower beds, a mosaic compass, or a
  fountain (the two southern squares).
- Tram: one line in a loop round the plaza (rails on rows 15 and 32 between columns 24 and 47, and down columns 24
  and 47), drawn on the paving (`street_art`, made in `world/tram.js`). A two-car tram with a pantograph runs
  clockwise and calls at four stops, each a platform with a shelter (its bench is the seating), a yellow tactile strip, a
  bike rack and a map post (see docs/CITY_DESIGN.md): Civic Center (top), Harbor Park line (east side, the south-east-most stop), Insurance Quarter (bottom) and
  Financial District (west side). `buildCity()` returns them as `tramStops` (`id`, `name`, `x`, `y`, `platform`,
  `shelter`, `rail`, `axis`). It waits about four seconds at each stop and rings a soft bell (`sfx('bell')`, quiet
  when muted). The rails are walkable and the tram is not solid: if the player stands on the rails ahead it stops
  short and waits (ringing now and then), and if the player is inside its outline it stands still and turns
  see-through. People on the street get a short wait too. Its windows light up at night. The Harbor Park line
  stop is the only one you can ride from: stand by its shelter and press E / Enter (or tap) to "Ride to Harbor
  Park" (see Harbor Park below). The other stops show a note.
- Blocks: three columns (A, B, C) x three zones. Districts by quadrant around the centre:
  Financial District (top left), Health Row (top right), Insurance Quarter (bottom left), Legal Lane (bottom right),
  each with a coloured signpost. The centre block (B2) is the plaza: Forward Deployed HQ, animated fountain,
  benches, planters, lamps.
- Decor: a pond in the C2 park (the B1 apartments and the C2 cafe lots now hold companies), shrubs at building
  corners, two mailboxes on the promenades; a tree border closes the map. The ways out of town (to the side zones)
  leave from the ends of the promenades.
- Company buildings: 15 lots for the verticals with a slot in `DISTRICT_SLOTS` (the other ten companies stand in
  Harbor Park), styled by vertical (bank / clinic / insurer / lawfirm, variants a/b; public sector reuses the bank look for now). The company name
  is drawn on the building's sign in a 3x5 pixel font. Badges: padlock = locked tier, check = done; the bouncing
  arrow marks this week's engagement, and an HUD arrow points to it when it is off screen.
- This week's engagement (`weeklyId` in core/progress.js): the play-first company until the first round; then the lab
  (Anthropic or OpenAI) with fewer rounds played before this Monday (ties alternate by week), and in it the unlocked,
  non-sample company played least and longest ago. Rounds played this week don't move it until next Monday.

## How to add a company

1. Add the scenario to `game/src/data/` and `index.json` (ROUND/core own those). `core/progress.js listCompanies()`
   must return it with `id`, `company`, `vertical`, `tier`.
2. Placement is by vertical. A vertical with a slot in `DISTRICT_SLOTS` (`game/src/world/citymap.js`, block + slot
   index; each block has two slots 9 tiles wide) goes in the city; a vertical listed in `PARK_DISTRICTS`
   (`game/src/world/parkmap.js`) goes in Harbor Park, in the next free lot of its district (two each). A new
   vertical needs a slot in one of them (and, for the park, a building drawn in `world/park-art.js`); anything with
   no slot is left out with a console warning. `world/places.js placeOf(co)` says where a company stands.
3. Run the smoke test and look at `tests/out/city-desktop.png`. Long names wrap to two sign lines; trailing words
   such as "Inc" are dropped first if the sign is still too narrow.

## Business insides (Harbour Master, Drafting Hall, Switch House)

The door of the Docks' Harbour Master's office, the Works' Drafting Hall and the Yard's Switch House takes you into a
room: the same Zone scene restarted with `room: 'inside'` (`zone:goto {id, room, from}`, `z.goRoom(room, from)`).
Rooms are in `game/src/scenes/zone-rooms.js` (`ROOM_LAYOUTS`). The Harbour Master's office and the Switch House are drawn
in `room-harbour.js` and `room-switch.js`, on `room-kit.js`: one angled room each, 26 x 16 tiles, with `fit: true` so the
camera zooms in until it fills the screen. The Drafting Hall is a floor plan (`game/src/floors/side/works.js`, same format
as the companies', see `FLOORS.md`), drawn and walked by `scenes/plan-room.js`; `floors/side/` also holds plans for the
other two, whose people work in the drawn rooms. Everyone at work inside has a line or two of their own. Walk down through
the doorway, or use the door spot, to come back out at the door (`from: 'inside'` spawns there, with no hint).

- Harbour Master's office: Captain Ines Vale at the desk (talks about the jobs you have cleared), the manifest board
  (opens the job list, `hud:docks {view:'jobs'}`), the chart table (First Crate, `view:'drill'`) and the harbour log.
- Drafting Hall: Teo Halden, design lead, the big drafting board (Draft and Test), the incident wall (Find the Break,
  `hud:works {game:'breaks'}`) and the plan chest (stars per level).
- Switch House: Juno Okafor, switch operator (talks about your Yard rank), the console (the Yard's
  menu), the patch panel (Map the Fields, `hud:yard {game:'map'}`), the night clock (Night Run, `game:'night'`), the log
  printer (Log Detective, `game:'logs'`) and the service log cabinet (Career > Systems).

The office and the Switch House are painted at 2x from a plan (`PLAN` in each file): the foot of the back wall and the
edge of the front wall as points, so walls slant, step back or make a bay, and the wall's face is laid along them.
`room-kit.js` turns the same points into what stops your feet (`wallSolids`), cuts windows as holes over a view that
keeps the hour and the season, and stands furniture (`piece`) with its depth at its base; a base given as a `poly`
stands at an angle. Raised floors are solid along their edge but for the steps. `def.draw(z, t)` draws what moves; with
reduced motion it is drawn once and holds still.

Tests: `node tests/world/rooms.mjs [--no-build] [--shots]` walks into each room, to every spot, uses each one and walks
out, on desktop and phone.

## The camera outdoors (`world/camera.js`)

You stay near the middle of the window, with about as much to see ahead as behind, in the city, Harbor Park and the side
zones. The camera rests while you move inside a small box, then glides after you at the same rate at any frame rate
(`easeCamera`), and it never runs ahead of you. A place may lean the view toward what it is about, only through
`leanOver()`, which keeps a lean small and spreads it over a long walk: 24 px over ten rows at the Docks, the tower at the
Spire. A layout's `headroom` and `footroom` let the view look past the map's top or foot, so you aren't at the edge of the
window at the end of a pier. Tests: `camera.test.mjs`, `docksview.test.mjs`.

## Side zones: Decomposition Docks (south)

Walk off a south road end to enter (`zones.js`, `open: true`); walk off the top edge to come back to the same road.
Layout in `game/src/scenes/zone-docks.js`, logic in `game/src/core/docks.js`, the sheet in `game/src/round/docks.js`.

- Map (40 x 28): grass and a tree line with the path down from the north edge (columns 19 to 21), a stone quay
  (rows 9 to 17), water below with a long pier (columns 20 and 21) and a short one (7 and 8). The Harbour Master's
  office (west) is a room you walk into (see "Business insides" above); the cargo ship MV First Slice is moored east of the long pier (stand by the gangway
  to load); a crane stands over the berth. Office, crane and ship use the occluders, so you can walk behind them.
- What stands on the quay keeps to four groups against a wall, a building or the water (`docksProps` in `docksmap.js`), and
  the walking lanes between them stay clear (`docksview.test.mjs`). Add to a group, not to the open ground.
- Marlo, the dock hand, stands by the long pier with seven lines about decomposition and scoping.
- The east edge (rows 11 to 15 of the quay path, `HARBOR_PARK` in zone-docks.js) leads to Harbor Park: walk off it
  and you come out on the park's west gate at the same height (`gateToDocksY` / `docksToGateY` in parkmap.js map
  the rows). The "Harbor Park" sign says so.
- The ship carries one pennant per job, lit once you clear it (two stars or more); after a sailed job (`docks:sail`)
  the ship sails off east and a fresh one comes in. `docks:progress` redraws the pennants.
- Load the Ship: 12 jobs at fictional companies in four levels (Deckhand, Loader, Mate, Harbour master). Each voyage
  draws two to four facts the customer told you, and each fact moves crates, so last time's answer doesn't fit. Every
  crate goes in one of three places: now (v1 needs it), blocked (somebody has to say yes) or later. The "now" crates
  are put in order on a chart of days with three lanes: your crew, their people (one thing at a time each) and requests
  that wait on their own. `core/docks-plan.js` runs the days: a crate waits for what it needs (`after`), is done twice
  when started before its measure is agreed (`redo`), or reaches people unmeasured (`harm`). The sailing day is the best
  plan it can find plus a day or two. Levels 1 and 2 show the waits on the chart. From level 3 the chart doesn't,
  one or two facts only come out if you ask (two or three questions), and news lands about a third of the way in:
  what is done or under way is locked and you plan the rest again. One star each for a working first release, the right
  cargo (one mistake allowed) and being on the day with nothing done twice or too early. Then two questions about your own
  choices; three stars and both right marks the job Defended (`dv` in the save). A level opens when two jobs of the
  level before have two stars or more. Keys: N, B and L sort the crate you are on, the arrow keys move the picked
  crate, S sets sail; crates on the chart can be dragged.
- First Crate: eight quick calls. One thing the customer said and two crates: which goes first, or both at the same time?
- Content is in `core/docks-jobs.js` (crates, facts, changes per job), words in `core/docks-tell.js`, the harbour picture in
  `core/docks-scene.js`, and `core/docks-bots.js` holds players made of rules that the tests use.
- Saved in `fdeg2.docks` (best stars per job, First Crate best, defended marks). Both games add `decomp` entries to the
  skill map's "Decomposition and first slice".
- Tests: `node tests/round/docks.test.mjs` (every job can be sailed for three stars, each mistake costs its own star, the
  news, old saves, and a careful reader against six shortcuts) and `node tests/world/docks.mjs` (desktop and phone).

## Harbor Park (second business park)

A second walkable place with ten companies, built by `buildPark()` in `game/src/world/parkmap.js` (64 x 50 tiles)
and drawn by the same `CityScene` (`this.place` is `'city'` or `'park'`; `switchPlace()` restarts the scene with the
other map, and `create()` resets every per-place field). Places, tram stops and "how to get there" text live in
`game/src/world/places.js`.

- Layout: unlike the downtown grid, a curving boardwalk (`floor_wood`) runs along the harbour on the south side, a
  central green with a fountain sits inside the tram loop, and five campuses hang off one ring of paths, each with a
  signpost: Campus Commons (education, top left), Telecom Hill (telecom, top right), Power & Grid (energy, right),
  Retail Row (retail, bottom centre) and Freight Yard (logistics, bottom left). Two companies per campus.
- Buildings are drawn in code into the `park_art` canvas texture (`world/park-art.js`) with the same frame data as
  the atlas (door, footprint, sign plate, lit windows), so doors, signs, padlocks, the weekly arrow, walk-behind
  and night windows work exactly as in the city: an outdoor goods store with a kayak, a catalog warehouse with
  parcel lockers, a freight shed with roll-up doors, a stone customs house, a substation yard with its control
  house, a solar depot, a copper broadband office with dishes, glass offices under a lattice mast, a college with a
  clock tower and a school with a bell cupola. Snow is painted onto the roofs in winter (`applyParkSeason`).
- Life: walkers on the paths, sailboats, a motorboat and a cruising boat, gulls, water glints, a turning wind
  turbine with a red night light, trucks and pallets in the Freight Yard (`Harbour` class in park-art.js).
- Getting there: the tram (a stop on the green, "Ride to the city" back) or on foot from the Docks' east edge to
  the park's west gate on the boardwalk (and back). The ride: press E at the stop, the tram glides in if it is
  not already standing there (at most about 0.7 s, real time), you step aboard, the screen irises closed and the
  other place opens with you on its platform. Any key or tap skips the glide. Under 2 s in all.
- The weekly marker, the HUD arrow and Locate point at the stop you ride from when this week's company is in the
  other place, and the HUD weekly label adds "by tram". "Go to" from the full map walks to the tram stop. Back to
  HQ from the park rides you home. The World Map shows Harbor Park (its companies, the route, "You are here"), the full map
  and the minimap show the place you are in, and the career map shows the park's districts under the city's.
- Position is saved with its place (`fdeg2.world.pos`), so a reload in the park resumes in the park.
- Tests: `node tests/world/park.test.mjs` (map logic: placement, lanes, doors reach the paths, one network from the
  west gate, rails, props, gate mapping) and `node tests/world/park.mjs` (desktop and phone: ride there, every door
  routable plus one real walk into a round and back, World Map and full map, ride back, Docks to park to Docks on
  foot, reload in the park, Back to HQ, zero console errors).

## Day, night, weather

- Darkness follows the local clock: full night 20:30 to 6:00 (0.78), dusk and dawn ramp in between. At night lamp
  glows (additive) and lit window overlays switch on, the tram's windows and headlight glow.
- Rain falls on about one day in five (seeded by date) or with R. Leaves drift by day, birds cross now and then.
- Test hooks: `window.__world.forceNight = 0..1` overrides the clock; `window.__world.rain`.

## Office (during a round)

- `body.in-round` turns the canvas into a band: top 38dvh on portrait; on wide screens the room fills the screen
  (behind the dialogue tray in discovery, dimmed behind the page on the other screens; see ARCHITECTURE.md Layout).
  ROUND's UI fills `#round`. Room 12 x 10 tiles; floor by vertical; whiteboard, bookshelf, plants, cooler, desks.
- Cast from `round:open` take the desks, whiteboard and side spots. The executive waits outside until phase `exec`;
  the teammate (Sam) walks in at phase `review`. Speaker ids may be `exec`/`executive` and `teammate`/`sam`.
- `round:speaker {id, state}`: `talk` (1 px bob), `new_fact` (hop + "!" emote), `vague`/`redirect` ("..." / turns away),
  `think`, `lean_in`/`happy` (heart), `pitched` (angry wiggle), `arrive`, `leave`, `idle`.
- `fx {type}`: `stamp` (ok unless `ok:false` or `verdict:'fail'`), `shake`, `confetti`, `curveball` (courier walks in
  with an envelope), `reveal` (sparkle at last speaker), `levelup`.

## Settings

`settings` event (from ROUND): `look: 'calm'` hides the canvas (visibility hidden, Phaser loop sleeps);
`reducedMotion` turns off particles, camera lerp, bobbing and walk-in animations; `sound: false` (or 'off') mutes audio.

## Placeholders

Every texture the contract names has a procedural fallback in `world/placeholder-art.js`, used only when ART's PNG
or JSON is missing (`world.placeholders` lists them; a small tag shows in the corner). With ART present the list is empty.
If ROUND's `round/index.js` is missing, `world/stub-round.js` stands in with a minimal Leave panel.

## Performance notes

- Ground is one Tilemap layer; buildings, props and people are sprites y-sorted by footprint. Static colliders only.
- Integer camera zoom (2 on phones, 3 on laptops, 4 on large screens), `pixelArt` + `roundPixels`, no filtering.
- Pedestrians (11 on desktop, 8 on touch devices) re-path rarely with a capped A* (`maxNodes`) and never pick a rail
  tile as somewhere to stand; the walk grid makes rails cost a little more, so routes prefer the walking lanes. The
  tram is one object moving along a fixed loop (two sprites, two night overlays, one glow).
- Particles and glows are pooled; night overlay is a single MULTIPLY rectangle. Office and city never update at the
  same time (City sleeps during a round). Audio is pure WebAudio synthesis, no files.
- The single-file build inlines everything (art as data URIs); currently about 2.3 MB.

## Townspeople and the town mood

Townspeople visit businesses near you (`game/src/world/visits.js`): one walks to a door, goes in for a few seconds,
comes out and says what they think of the place in a speech bubble. Until you finish an engagement there it is a
complaint about the company's visible problem (red edge); after a weak finish (Lean no or Strong no) a mixed line
(yellow); after Lean hire or better a happy one (green), with a little hop.

The lines are in `game/src/data/townsfolk.json`, keyed by scenario id: `who` (the kind of customer), `before`, `mixed`
and `after`. A new business needs no code: add an entry under `companies` with its scenario id. Until then it uses the
lines for its `vertical`, then `default`, with `{company}` filled in. Lines come only from the public brief: no hidden
fact, trap, discovered number or design hint. `tests/round/town.test.mjs` checks every business in the index has
lines and that complaints only use numbers from the public brief.

The town mood (`game/src/core/town.js`) is 10 to 100: each business is worth 1 when fixed and 0.5 after a weak
finish. It shows as the Town chip under the week chip, and flashes with a toast when it rises.

Passers-by also talk about the town as you walk past (`Visits.gossip`, about once every 20 seconds at most): a line for
the current mood, or a remark about a business you fixed or one that is still troubled. Their lines are under `gossip`
in `townsfolk.json`.

## Blueprint Works (west zone)

Walk off a west road end of the city. Files: `game/src/scenes/zone-works.js` (layout), `game/src/core/works.js`
(rules and saved state, no DOM), `game/src/round/works.js` + `works.css` (the sheet, bus `hud:works`).
Tests: `node tests/round/works.test.mjs` and `worksreview.test.mjs` (logic) and `node tests/world/works.mjs [--no-build] [--shots]` (in the page).

- Layout (40 x 28 tiles): a paved campus with the Drafting Hall (a room you walk into, see "Business insides"), the Test Rig (a wind tunnel
  where packets of traffic stream through and now and then one drops; its console opens Find the Break), four blueprint
  tables (one per level, covered until the level opens; star pips show progress) and Wren, the chief draftsperson
  (six lines on AI system design). The way back is the path east; walking off the right edge returns you to the same
  west road. The hall and the rig block only their ground base (walk-behind occluders), like the Yard's Switch House.
- Draft and Test: 14 fictional customer briefs in 4 levels (Drafting basics, Load and trust, Regulated, Curveballs).
  Each brief states requirements (live latency target, cost cap, documents, writes, approvals, untrusted input,
  personal data, account-specific answers, public access, spikes, slow model, EU residency, audit, proof of quality).
  The board has an 8-slot request path (order matters: users left, done right) and a 4-slot watch rail. Parts:
  gateway, queue, batch worker, cache, router, PII redaction, injection filter, retriever, LLM call, human review,
  tool write; rail: evals + monitoring, audit log, EU region lock, timeouts + fallback. Place by tap-then-tap, drag
  (pointer events, works with touch), or keys (Enter on a part then a slot; Delete removes). Live meters show p95
  latency and cents per request against the brief's targets.
- Design review, on every brief: `core/worksreview.js` (rules and grading), `core/worksreview-data.js` and
  `worksreview-more.js` (people, numbers, questions, strong answers), `round/worksreview.js` (the screen). Before any
  traffic runs, three people from the customer each ask one question, with a pin on the part they mean. The player answers
  in their own words, takes the part off, or once a review shows them a day without it. A half answer gets one follow-up.
  Scripted grading listens for ideas (what it does here, where it shows in their business, what it costs) and Claude's
  grade moves it by a point at most, with a real quote. Three stars: it holds, nothing on it is spare, and two of three
  answers held up. Stars from before stay; the `defended` seal and the skill map only come from reviews. Find the Break is
  practice (`tag` on the drill record, `core/career.js`).
  - Right words, wrong idea: `core/worksreview-mix.js` lists what people get wrong about each part ("evals fix the bad
    ones") with one line that puts it right. An answer built on one fails, and the player reads that line.
  - Said back: an answer that passes is said back three ways (`core/worksreview-back.js`) and the player taps the one they
    mean. A wrong one takes back the pass. It is skipped when Claude graded the answer.
  - A second go keeps the answers that were accepted, as long as the drawing under them still fits (`kept` in the save).
  - Tests: `node tests/round/worksreview.test.mjs`. `worksreview.answers.json` has been tuned against.
    `worksreview.fresh.json` (392 answers, all briefs, by a writer who never saw the grader) has not: strong 87 of 98,
    filler 2 of 98, wrong 50 of 196 pass on words alone. In a trial where a reader who believed each wrong answer picked
    the version they meant, about 21 of the 196 would have got through. Don't tune on it, or replace it if you do.
- Live traffic (`core/flow.js`, drawn by `runFlow` in `round/board.js`, see `docs/BOARD.md`): requests
  run along the drawing at the customer's real rate while it is being drawn. A dial goes from a normal day to their worst
  rush. It shows, and judges nothing: `simulate()` in `core/works.js` still decides what holds.
- Run traffic: the brief's events run one by one (normal day, spike, flood, timeout, two customers same words, personal
  data, prompt injection, a write that matters, residency, audit, quality question, cost audit). Packets fly along the
  path to DONE, or stop red at the part that failed. Each break names the weakness and the principle. Stars by distinct
  weaknesses: none 3, one 2, more 1. A level opens when two briefs of the level before have 2+ stars. Level 4 briefs
  drop a curveball (a new requirement) once enough parts are placed, or before the first run.
- Find the Break: four seeded cases, each a working design with one part removed, misplaced or added where it hurts,
  and an incident. Pick the part that fails first (often not the missing one), then the one change that fixes it. Each
  change is run for a whole day, so exactly one of the three holds (`breakFixes`). A case counts when both are right, and
  3 of 4 clears it.
- Napkin board: a bill or a wait to work out. How many of the wrong figures sit below the right one is drawn first, so its
  place among the four says nothing.
- Look: `art/works-art.js` paints the hall, rig, tables, lanterns, beds and paving with `art/paint.js` (see
  `docs/ART_CONTRACT.md`); `world/worksmap.js` holds the layout and the planting.
- Saved in `fdeg2.works` (best stars per brief, Find the Break tries); both games count toward System design on the
  skill map (practice kind `works`). Test hook: `window.__works`.
