# Speed

What the game promises on a laptop or desktop: something real on screen in under 0.2 s, a town you can walk in under a
second, an answer to every key and click within 50 ms, a door or a map edge within about 0.1 s and 60 pictures a second.
`node tools/perf/speed.mjs` times all of it; `tests/perf/speed.mjs` fails when it gets clearly slower.

## Two builds

| | file(s) | for |
|---|---|---|
| `npm run build` | `game/dist/index.html`, one self-contained file | tests, local play, `npm run serve` |
| `npm run build:web` | `game/dist-web/`, a small `index.html` and about 45 files | what is published |
| `npm run build:public` | `game/dist-public/index.html` | the team server (no answers) |

Same source, same game. The one-file build carries what it can of the same help inside it: the workers' code, zipped
(`world/packedworker.js`), the two streets of the season it is built in, and its script after the page's own content, so that the
start picture shows while the rest is still arriving. It still has to arrive and be read whole before you can walk: the web build
opens about twice as fast. The team server's page has none of it: there the same calls answer "not here" and the page does the
work itself.

## How a visit goes

1. `index.html` shows the start picture and at once asks for the street's pictures (an inline script written by
   `vite.config.js`, `firstFiles`), before any code has arrived.
2. The engine and the street's code run: `Boot` waits for the pictures, `City` stands the street up. The ground is a picture
   painted at build time (`tools/web/prebake.mjs`, one a place and season). People get one frame each and breathe a moment
   later; light pools and the small map fill in over the next frames.
3. Behind it: the round UI and the company text, then the other buildings, the insides and the side areas (`world/parts.js`).
   What you press before the round UI is there waits for it (`bus.hold`).
4. `world/ahead/` looks where you are going and has that place painted by a worker: the two nearest doors, the door you are
   walking to, the side area at the end of the road, the next floor. Entering then only shows pictures. The worker builds the
   very same scene on an empty stage (`ahead/stage.js`), so there is no second list of art to keep.

## Rules that keep it quick

- **Paint into a texture under a key that says what it shows** (`hd_docks_winter`), behind `if (!textures.exists(key))`.
  That is what lets the worker's picture be used. A fact worked out while painting goes in `notes('name')[key]`
  (`world/notes.js`), not in a module variable, so it travels with the picture.
- **No page in painting code**: `makeCanvas()` works in the worker, `document.createElement('canvas')` does too, reading the
  layout doesn't. `world.hud?.`, always with the question mark.
- Nothing new in the street's own imports that the street doesn't show. Import a scene, the round or company text only
  through `import()`; `tests/perf/speed.mjs` checks what the first download holds.
- **The street knows the side areas only through `core/side-facts.js`.** Badges, clothes and the menu must not import the Spire,
  the Yard, the Works or the Docks: that is half a megabyte before the street. `node tools/perf/sizes.mjs` prints what each
  file is made of; `tests/round/side-facts.test.mjs` fails when an area creeps back in.
- **At a door you are standing at**, the room and its people go to the graphics card in spare moments (`ahead/scout.js`); people
  met inside are let go again, the last 30 stay (`forgetMet`, world/people.js).
- **No waiting for show.** Movement on screen is welcome, a player waiting for it is not. `beat(ms)` (round/dom.js) for a
  pause that any key or click ends; the wipe between places is 70 and 130 ms; words sweep in within a quarter of a second.
- Shaders of the same kind share one program, canvases are painted by the processor and never read back
  (`world/quicktex.js`).
- Without a graphics card (`world.lite`) the canvas has one pixel per art pixel and the browser enlarges it; shaders choose
  between two pictures and not sixteen (`noCard`, `viewScale` in world/state.js). Set `fdeg2.world.quality` to `high` or
  `lite` in the browser's storage to try either.

## Publishing the web build

`npm run build:web`, then publish **every** file in `game/dist-web/` under the path it has there (`index.html`,
`assets/...`), replacing the old set, since the names change with their contents. A worker or a file that the host refuses
costs speed, not function: the page paints for itself.
