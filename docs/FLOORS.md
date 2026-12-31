# Company floors: walking in, looking round, talking

Every company is a building you walk through. You talk to people by walking up to them, look at things that belong to
their work, and leave by the front door whenever you like. This page is the contract between the pieces.

| Piece | Where |
|---|---|
| The plan: walls, rooms, furniture, who stands where | `game/src/floors/plans/<company>.js` (public, never holds an answer) |
| What there is to learn by looking, staff lines | `scenarios/floors/<scenario id>.yaml` -> `python3 tools/compile_floors.py` -> `game/src/data/floors.json` |
| Rules (what counts, what earns credit) | `game/src/core/floor.js` |
| The scene (Phaser) | `game/src/scenes/Office.js`, art in `game/src/art/hd/*` |
| The page side (prompt, people list, panels) | `game/src/round/floor.js`, `looks.js`, `floor.css` |
| Checks | `tests/round/floors.test.mjs` (every plan and every YAML file), `tests/world/officewalk.mjs` (walks them) |
| See a floor without the game | `npx vite . --port 5199`, then `/tools/lab/floorlab.html?plan=larchmont&night=0` (`?sheet=1` for all furniture) |

## What looking is worth

An object `says` one of four things:

- `fact`: it shows an **important** or **bonus** fact in full, numbers included. Seeing it counts as finding it.
- `clue`: a sign of a **critical** fact or a **trap**, with **none of its numbers** and no conclusion drawn. It earns
  nothing by itself. If you then ask the right person and get the fact, that question is on the house (tiers 1 and 2) and
  never counts against questions per finding (every tier). At most three a round.
- `counter`: it doesn't fit something a person tells you (a red herring, a misbelief). It earns nothing. At tiers 1 and 2
  the panel says so once you've heard the claim.
- `color`: the place itself. Worth having: if everything mattered, looking would be a checklist.

Critical facts and traps can only be earned by asking a person. At tier 3 and up the game never says which kind it was.
Nothing on an object may use the words of the answer key, name a metric to pick, or say what to build.

## The YAML file

```yaml
looks:                       # 6 to 9: at least 2 facts, 2 clues, 1 counter, 1 color
  - id: queue                # unique here; what the save file remembers
    at: queue                # the object's id in the plan, or a staff id (kind: shadow)
    kind: screen             # screen | chart | pile | binder | board | notice | shadow
    title: Online applications, live       # what the prompt says after "Look at"
    source: Queue screen over the applications team   # where the notebook says it came from
    says: clue
    about: F1                # the fact, trap or misbelief it bears on (not for color)
    against: { who: renee, id: R1 }        # counter only: who says it, and the id of the line it argues with
    data: {...}              # by kind, below
    remark: One dry line in the player's own head. Optional.
    note: One full sentence for the notebook, true and plain.
staff:                       # people who work there but aren't stakeholders: 4 to 8
  - { id: maya, name: Maya Lindqvist, role: Application reviewer, look: shadow, lines: [one, two, three] }
back: { renee: You're back. Good, I kept my morning open. Where were we? }   # one per stakeholder
overheard: [four to six short lines heard in passing]
```

`data` by kind:

- `screen`: `{ cols: [..], rows: [[..]], foot }`, up to 8 rows of 2 to 4 columns. A cell that starts with `!` is lit up.
- `chart`: `{ type: bars | line, labels, values, mark: [indexes], unit, foot }`, up to 12 points.
- `pile`: `{ cards: [{ head, lines: [..], stamp }] }`, 2 to 5, gone through one at a time ("2 of 4").
- `binder`: `{ pages: [{ title, text }] }`, 2 to 4.
- `board`: `{ lines: ["What  |||| ||"] }`: two spaces split the text from a tally or a value. 3 to 6 lines.
- `notice`: `{ head, text }`: a letter, a sticky note, a kiosk, a report cover.
- `shadow`: a few minutes beside someone working. `{ steps: [{ t: "9:02", do, say }] }`, 3 to 6. `at` is a staff id, and
  that person's `look:` points back here, so talking to them offers the chair.

Staff `lines` are said one at a time, numbered ("1 of 3"), 1 to 4 lines of at most 140 characters, in that person's
voice. They may point you to the right person. They never carry a critical fact's number.

## The plan file

A plan is a map of characters, one per tile: `#` wall, a letter for each room, a space for outside. Horizontal inside
walls are two rows deep; the front door is the gap in the bottom row.

```js
export default {
  id: 'fs-onboard-01',
  outside: { wall: 'brick', ground: 'ash', yards: [[x0, y0, x1, y1, 'concrete']] },  // the front wall; paved yards off the plan
  map: [ '####', ... ],
  rooms: { a: { name: 'Applications team', floor: 'carpet_teal', wall: 'office' }, ... },
  walls: [ ['window_wide', x, y, { id, ... }], ... ],   // hung on a horizontal wall: y is that wall's top row
  items: [ ['desk', x, y, { id, m: 'honey', ... }], ... ],  // furniture, top left tile of its footprint
  people: { renee: { x, y, face, sit } },                // every stakeholder, feet in tiles
  exec, teammate, desk: { x, y, face },                  // where they stand in the project room; desk is you
  meet: [[x, y, face], ...],                             // stakeholders' places while a document is being written
  staff: [ { id, x, y, face, sit, work, walk: [[x, y, face, ms], ...] } ],
  extras: [ [x, y, face, does, role, look], ... ],       // colleagues at work, see below
};
```

**Colleagues at work** (`extras`) fill the room and never speak: no name, no lines, no E. `does` is any movement in
`art/people/poses.js`: `type sit sittalk eat` on a seat, `phone read write talk listen think point clap` and the rest on
their feet. `look` is optional (`{ outfit: 'scrubs' }`); without it their clothes follow the role. Write one as
`{ x, y, face, do, role, look, z }` when it needs its own depth `z` (tiles), such as someone on an examination bed. They
come in a moment after the room is up, so they never slow a door. The test keeps them out of furniture and out of the
places where you stand to talk to someone or look at something.

Give an item or wall piece an `id` to make it something you can look at. One item must have `id: 'desk'` (a whiteboard or
table in the project room): that is where you start writing the problem card. Names of pieces, materials, floors and wall
styles are in `art/hd/{furniture,mounts,kit,grounds}.js`.

The project room should not look like the last one. `table_long` takes `kind` (slab, oval, pair, trestle, glass, island,
leather, folding; `m2` colours the second half, the drawers or the leather) and `on` (papers, laptops, plans, files,
parcels, charts, lunch, samples); `rug` takes `kind` (field, stripe, check, round, medallion, plain).
See them all at `tools/lab/floorlab.html?variants=table_long:kind=oval,on=files|rug:kind=round,m=red`.

## Between the room and the steps (bus events)

| Event | Direction | Meaning |
|---|---|---|
| `floor:mode { mode, id }` | round to scene | `walk` the player has the controls · `talk` a stakeholder's panel is open · `look` an object's panel is open · `desk` a step's document is up, so everyone gathers in the project room · `wait` brief and reception |
| `floor:use { kind, id }` | scene to round | E, a tap or the end of a guided walk: `person`, `staff`, `look`, `desk`, `door`; `away` is a tap on the room during a talk |
| `floor:near { kind, id, label, sub }` or `null` | scene to round | what E would do now |
| `floor:go { kind, id }` | round to scene | walk there by yourself, then use it |
| `floor:seen`, `floor:said`, `floor:ready` | either | redraw the markers · a staff line came up · the scene is built |

Any step after discovery can be put down: `C.roam(true)` hides the document and lets the player walk, look and hear again
what people told them; `C.roam(false)` (Esc, the whiteboard, "Back to ...") brings the same screen back through `render()`.
So a step's screen must be able to draw itself again from `C.R` at any time. A step that wants something in the room (a
person to walk in, a board to point at) emits `round:speaker` or `round:phase` as before.

What looking round left in the round: `R.seen = [{ id, at, q }]`, `R.foundBy = { factId: lookId }`, `R.heard = [staffId]`,
`R.at = { x, y, facing }`. `seenNotes(sc, R)` in `core/floor.js` turns `R.seen` into notes with their source, for any
step that wants to offer what the player saw as evidence.

## Looking at things

A look opens a card (`round/looks.js`, `looks.css`): a picture of the thing cut from the room (`Office.pictureOf`), then the thing
itself. `screen` and `board` take their material from the words in `title` and `source` (`surface()`): a wall screen is lit,
a clipboard or a printout is paper, and boards are white, chalk or cork. So name the real object in `source`.

## What you see outside

`floors/outside.js` paints the street from the City's own map and art, so the view is the company's real one.

- **Windows** (`window`, `window_wide`, `window_tall`, `cover_port`, `cover_arch`, `money_arch`, `goods_harbour`) leave the
  glass open in the floor's picture. The scene hangs one small live canvas (`Outside`, 420 x 62 art pixels) behind all of them: the
  buildings across the road, that street's trees and lamps, people, the tram where there are rails, the sea by the harbour, rain, snow,
  fog, the hour. A new window mount calls `env.hole(c, x, y, w, h)` for its glass (or clears it itself and calls `env.glass`).
  Between rooms use `glass`, which shows no weather.
- **The ground all round** is the City's own: `floors/round.js` cuts the street in front out of its map, `world/ground`
  paints it stone for stone as it is outside, and `surroundings()` adds its lamps, benches, wild plants and quay railing.
  Things tall enough to stand over the front rooms are left out. The other sides carry on that street's grass or woods.
- **Yards:** anything heavy off the plan (a lorry, containers) stands on a yard, `yards: [[x0, y0, x1, y1, paving]]` in the
  plan's tiles. Paving is `concrete` or `quaysetts`. A yard at the front finds its own way down to the street.
- **Gardens:** a room whose floor is in `GARDEN` (`floors/round.js`) gets the town's grass or gravel, with this season's look.
- **No roof:** a room marked `out: true`, and anything standing off the plan, takes night colours and snow.
- **Light** through the windows leans with the sun, reddens at dusk, goes flat under cloud and is a lamp's glow at night.
- `world.forceSeason`, `forceWeather`, `forceNight` and `forceHour` set it for tests. `tests/world/outside.mjs` checks all 25.

Furniture made for one trade lives in `art/hd/sets/`.

