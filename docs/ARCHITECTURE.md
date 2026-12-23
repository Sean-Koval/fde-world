# FDE game v2: architecture and contracts

The game teaches forward deployed engineering (FDE) skills: discovery and scoping, task decomposition, and system design.
A player walks a pixel city between client companies. Inside a company the round is played through menus and dialogue
(no walking between questions). Rule from the owner: **walking only between teams and companies, never between
questions inside one engagement.**

v1 (single HTML file, hand-drawn canvas) lives in `legacy/prototype-v1/`. Its `src/engine.js` holds the full round logic
(referee, actor, scoring, debrief) and is the reference for behaviour. v2 rebuilds it on Phaser 3.90.0 with original
pixel art, real movement and more features.

## Stack

- Phaser 3.90.0 (npm `phaser`), Vite 6, plain ES modules (JavaScript, no TypeScript).
- `npm run build` must produce **one self-contained `game/dist/index.html`** (vite-plugin-singlefile; all images inlined
  as data URIs, at most ~50 data URIs in total, so pack sprites into atlases). It is published as a claude.ai artifact.
- `npm run build:web` makes the same game as many files, the street first and the rest behind it: what is published. How it
  stays quick, and what to keep to: `docs/SPEED.md`.
- Artifact page rules: no network requests except Google Fonts stylesheets/fonts and the Claude runtime (`window.claude`).
  No alert/confirm/prompt. localStorage may throw: always try/catch. Must work on a phone (touch) and desktop (keyboard).
- Claude runtime (only inside the artifact): `const sample = await window.claude?.use?.("sample")` (null = unavailable);
  `await sample(prompt, {onText, modelTier:'quick'|'default'|'complex'})` -> `{text}`; `await sample.json(prompt, opts)` -> value.
  Calls can reject with `{code:'not_granted'|'rate_limited'}`. Always keep the scripted fallback working.
- Real headless Chrome is available for tests: `import puppeteer from 'puppeteer'` (Chrome 131 is cached). Use it for
  screenshots and smoke tests (`tests/`). Screenshots go to `tests/out/` (gitignored).

## Directory ownership (each builder writes only in their own paths)

| Owner | Paths |
|---|---|
| art | `tools/art/**`, `art/**` (previews, palette notes), `game/src/assets/**`, `game/src/art/**` |
| world | `game/index.html`, `game/vite.config.js`, `game/src/main.js`, `game/src/scenes/**`, `game/src/world/**`, `game/src/audio/**`, `game/src/hud/**`, `tests/world/**` |
| round | `game/src/core/**`, `game/src/round/**`, `game/src/data/scenarios.json`, `tools/compile_scenarios.py`, `tools/overrides/**`, `tests/round/**` |
| shared (lead only) | `game/src/bus.js`, `game/src/data/index.json`, `docs/ARCHITECTURE.md`, `package.json` |

If you need something from another owner's path, write a note in `docs/requests-<you>.md` and work around it (stub
inside your own paths). Do not edit their files.

## Rendering conventions

- Tile size 16 px. Characters are 16x32 frames (feet at the bottom 4 px of the frame). Game renders with
  `pixelArt: true`, `roundPixels: true`, integer zoom (3x on desktop, 2x or 3x on phones, chosen from the viewport).
- One palette for everything (art owner picks and documents it in `art/PALETTE.md`).
- Pixel font: "Silkscreen" or "Pixelify Sans" from Google Fonts for HUD/signs; body text in the round UI may use a
  clean readable font ("Inter") for long passages, with pixel-styled frames.

## Art contract (art owner delivers, world and round consume)

All files under `game/src/assets/` unless noted. JSON describes every frame; consumers read names from JSON, never
hard-code pixel offsets.

1. `tiles.png` + `tiles.json`: 16x16 tileset. `tiles.json` = `{ "tileSize":16, "columns":N, "tiles": { name: index | [indices...] } }`
   (an array means visual variants; pick one by position hash). Required names:
   `grass, grass_flowers, grass_dark, path, sidewalk, sidewalk_edge_n, sidewalk_edge_s, sidewalk_edge_e, sidewalk_edge_w,
   sidewalk_corner_ne, sidewalk_corner_nw, sidewalk_corner_se, sidewalk_corner_sw, road, road_line_h, road_line_v,
   crosswalk_h, crosswalk_v, road_curb_n, road_curb_s, road_curb_e, road_curb_w, plaza, plaza_trim, water, hedge,
   fence_h, fence_v, floor_wood, floor_carpet_a, floor_carpet_b, floor_tile, wall_face, wall_top, wall_window, rug`.
2. `props.png` + `props.json`: `{ "frames": { name: {x,y,w,h, anchor:[ax,ay], collide:{x,y,w,h}|null, anim:[names]|null} } }`.
   Required: `tree_round, tree_pine, bush, flower_bed, lamp (+ lamp_lit), bench, bin, hydrant, mailbox, bus_stop,
   fountain (3 anim frames fountain_0..2), car_red_h, car_red_v, car_blue_h, car_blue_v, car_white_h, car_white_v,
   desk, desk_computer, chair, plant_pot, whiteboard, bookshelf, water_cooler, meeting_table, sofa, sign_plate, door_mat,
   coffee_cart, kiosk`.
3. `buildings.png` + `buildings.json`: whole building sprites (front view, 3/4 top-down like a classic handheld RPG).
   One style per vertical, each 6-8 tiles wide: `bank` (financial services: columns, stone), `clinic` (healthcare:
   white/teal, cross-free original emblem), `insurer` (insurance: brick + glass), `lawfirm` (legal: brownstone),
   `hq` (player's own office: "Forward Deployed" base), `cafe` (decor), `apartments` (decor). Each building has
   `{x,y,w,h, door:{x,y} (pixel offset of the door's bottom center), footprint:{x,y,w,h} (collision), windows_lit: name of
   a same-size overlay frame for night}`. Two colour variants per vertical style (`bank_a`, `bank_b`, ...) so 13
   companies don't look identical.
4. `game/src/art/people.js`: framework-free paper-doll generator. Exports:
   - `lookFor(personId, role, opts?) -> spec` deterministic appearance from a seed (skin tone, hair style/colour, outfit,
     accessory; executives wear suits; the player has a fixed signature look).
   - `drawSpritesheet(spec) -> HTMLCanvasElement` frames 16x32 laid out in 4 rows (down, left, right, up) x 6 columns
     (idle0, idle1, walk0, walk1, walk2, walk3). Walk cycles must read clearly (arms and legs move, 1 px body bob).
   - `drawPortrait(spec, mood='neutral'|'talk'|'think'|'happy'|'worried') -> HTMLCanvasElement` 48x48 bust.
   - `portraitURL(spec, mood) -> dataURL` (cached).
   - `PLAYER_SPEC`.
5. `ui.png` + `ui.json`: 9-slice frames `panel`, `dialog`, `button`, `button_pressed`, `card`, `stamp_ok`, `stamp_no`,
   `envelope`, emote bubbles `emote_new` ("!"), `emote_vague` ("?"), `emote_think` ("..."), `emote_happy`, `emote_angry`,
   icons `icon_notes, icon_menu, icon_brief, icon_clock, icon_star, icon_lock, icon_check, icon_sound, icon_mute`.
6. Previews at 4x in `art/previews/*.png` (for human review). Everything must be original work: no copying of existing
   games' sprites, tiles, characters or look. Do not recreate any specific existing game.

Until real art exists, world and round use clearly marked placeholders that read the same JSON names (if the JSON is
missing, fall back to coloured rectangles).

## Event bus (`game/src/bus.js`)

`bus.on(evt, fn)`, `bus.off(evt, fn)`, `bus.emit(evt, payload)`.

| Event | Emitter | Payload | Meaning |
|---|---|---|---|
| `world:ready` | world | `{}` | city scene is up |
| `world:enter` | world | `{scenarioId}` | player walked into a company door (after the transition). Round opens the engagement. |
| `round:open` | round | `{scenarioId, cast:[{id,name,role,spec}], executive}` | engagement UI is showing; world switches to `OfficeScene` with this cast |
| `round:phase` | round | `{phase}` one of `brief, discovery, framing, plan, design, review, exec, selfgrade, judging, debrief` | |
| `round:speaker` | round | `{personId, state, mood?}` state: `talk, idle, think, new_fact, vague, lean_in, pitched, redirect, leave, arrive`; `mood` (`happy, think, worried`) when a person reacts to the player's work | office scene animates that person and shows an emote |
| `round:closed` | round | `{scenarioId, verdict|null}` | engagement over; world returns to the city outside that door |
| `fx` | any | `{type}` `stamp, shake, confetti, curveball, reveal, levelup` | visual effect, world draws it on the canvas |
| `sfx` | any | `{name}` `blip, door, step, stamp, paper, alert, success, fail, click, type, levelup` | audio module plays it |
| `settings` | round | full settings object | look `pixel|calm`, sound on/off, reduced motion, fast mode |
| `profile` | round | `{look|null}` | the player's profile changed; the city swaps the player's sprite (`ensurePlayer`) |

## Layout

- City mode: canvas fills the screen; HUD (world owner) on top: company/week marker, clock, notebook/menu buttons,
  minimap, on-screen joystick on touch devices.
- Engagement mode: body gets class `in-round`. On phones the canvas is a band at the top (about 38% of the height)
  showing `OfficeScene` and the `#round` DOM panel (round owner) fills the rest. On wide screens
  ((min-aspect-ratio: 5/4) and (min-width: 820px)) the room fills the screen and the round stages itself by screen:
  body class `rd-talk` (discovery: room is the stage, dialogue tray along the bottom), `rd-doc` (brief and the five
  cards: centered page over the dimmed room) or `rd-full` (self-grade, judging, debrief: wider centered page). Menus
  open as centered windows (`body[data-rd-sheet]`), the notebook as a side panel, docked beside the page at 1180px+.
  Phaser uses `Scale.RESIZE` and must re-layout on resize.
- Calm look (`settings.look === 'calm'`): canvas hidden entirely; city becomes a list of companies (round owner renders
  it in `#round`), office band hidden. This is the accessible, low-distraction skin.

## Progress API (`game/src/core/progress.js`, round owner; world reads)

`listCompanies() -> [{id, company, title, vertical, tier, unlocked, verdict|null, weekly:boolean, sample:boolean}]`,
`onProgress(fn)`. A stub exists from the start; the round owner keeps the signature.

## Profiles and the team board

- `core/profile.js`: the player's chosen name and paper-doll look (`fdeg2.profile`, this browser only). `playerSpec(base)`
  is the spec every player sprite and portrait uses; `world/assets.js ensurePlayer(scene)` keys the texture by look.
- `core/points.js`: the points formula (documented at the top of the file), `computeBoard`, `cleanRow`, `rankRows`.
  Only quality scores: the best round per company, quality squared and tier weighted, plus the last three drills per kind.
  Entries imported from a save file carry `imp: true` and never score.
- `core/team.js`: the shared board. On claude.ai it uses the artifact's own `db` and `user` capabilities: each player who
  opts in writes `players/<their account id>` (rules: everyone signed in reads `players`, each writes only their own
  row, the owner can tidy). Rows are untrusted and re-checked with `cleanRow` when read. Outside claude.ai the board is
  `unavailable` and everything else works offline. Writing needs Editor (or Contributor) access to the page; viewers
  see the board read-only. Scores are computed in each player's browser, so the board is an honour system.
- UI: `round/team.js`, the Profile and Team tabs of the career sheet.

## Scenario data

- Source of truth: `scenarios/*.yaml` (schema in `scenarios/SCHEMA.md`). Never edit them; send fixes as notes.
- `game/src/data/index.json` (lead): light index for the city (id, company, vertical, tier, cast names).
- `game/src/data/scenarios.json` (round owner): compiled full rounds for **all 15 scenarios**, from
  `tools/compile_scenarios.py`. Larchmont (fs-onboard-01) and Meridian (ins-claims-00) keep their hand-tuned keyword
  lists from v1 (`tools/legacy_build_v1_data.py`, `legacy/prototype-v1/data/*.json`) as overrides; the other 11 get
  keyword lists derived from triggers and sample questions, and are best played in Claude mode.

## Wiring

- `game/index.html` (world) has `<div id="game"></div>`, `<div id="hud"></div>`, `<div id="round"></div>`.
- `game/src/round/index.js` (round) exports `initRound({ root })`; `game/src/main.js` (world) calls it once after
  creating the Phaser game. Round code must not import Phaser; world code must not import round internals (only
  `core/progress.js` and the bus).
- Settings and progress keys: `fdeg2.*` in localStorage. Round owner migrates v1 keys (`fdeg1.set`, `fdeg1.pro`,
  `fdeg1.round`) on first load so a v1 player keeps their history.
- Nobody commits or pushes: the lead commits. Nobody publishes artifacts: the lead publishes.
