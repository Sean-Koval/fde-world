# Interface style

One look for every menu, panel and card. Tokens and classes: `game/src/ui/ui.css`. Helpers: `game/src/ui/ui.js`.
Icons: `tools/art/icons.py` draws `game/src/ui/icons.png`.

## Three materials

| Material | For | Looks like |
|---|---|---|
| **City** | anything the game says: HUD, windows, menus, toasts, tabs, docks | night blue, pixel type, 3px dark outline with the corner pixels missing |
| **Document** | anything you read or write for the job: briefs, cards, findings, letters, debriefs | white paper, Inter, hairlines, soft shadow |
| **Bubble** | anything a person says | white bubble with a tail (`hud/speech.js`) |

A document lies *on* the city. Never put city type inside a document or paper texture in a menu. That contrast is the point.

## Adopt it in five minutes

1. Do nothing first: `.rd .btn`, `.rd .frame`, `.rd .card`, `.rd-sheet`, `.tabs`, `.tog`, fields and toasts already use it.
2. Delete your own colours. Use the tokens below. No hex for a surface, a line or text.
3. New markup uses the `ui-` classes. They work anywhere, with no `.rd` parent.
4. Swap emoji and typed arrows (★ ✓ ✗ ‹ › 🔒) for `icon()` and `glyph()`.
5. Give your sheet an icon in `SHEET_ICON` (`round/index.js`). The bar, Back and Close come with `C.openSheet`.

## Tokens

| Token | Use |
|---|---|
| `--ui-well` `--ui-1` `--ui-2` `--ui-3` | city surfaces from sunk to raised: field or track, window, box, button |
| `--ui-hi` `--ui-line` | the light top edge; the dark outline |
| `--ui-ink` `--ui-dim` `--ui-faint` | text on city surfaces; `faint` only for marks, never for sentences |
| `--gold` `--gold-hi` `--gold-lo` `--gold-ink` | the one action per screen, and what is selected |
| `--ok` `--no` `--info` | meaning, on dark. Add `-d` for the same meaning on paper or as a fill under white text |
| `--doc` `--doc-2` `--doc-line` `--doc-line-2` `--doc-ink` `--doc-dim` | paper, tinted paper, hairline, field border, text, quiet text |
| `--s1`..`--s5` | 4 8 12 16 24 px. Every gap is one of these |

## Type

- `--pixel-face` is Jersey 10, enlarged so 14px and 21px land on its pixel grid. City sizes: 11 (badges only), 12, 14, 21, 28.
- `--body` is Inter. Documents: 24 title, 15 heading (650), 15 text, 13 the smallest. City sentences are Inter too; pixel type is for names, numbers and buttons, not for reading.
- Inside `.frame`, `.card` and `.ui-doc`, `--pixel` *is* Inter, so labels turn plain by themselves. Stamps and verdicts ask for `--pixel-face`.
- Sentence case everywhere. No all-caps labels, no letter-spaced headings.
- Both fonts are inside the page. Nothing loads from Google, so tests and offline play look the same as the live page.

## Parts

| Class | What |
|---|---|
| `.ui-back` > `.ui-win` > `.ui-bar` `.ui-body` `.ui-foot` | a centred window; only the body scrolls |
| `.ui-btn` + `.go` (the one gold action) `.no` (erases) `.flat` (quiet) `.sm` `.sq` | buttons |
| `.ui-tile` | a place to go: icon, name, one line |
| `.ui-box` + `.well` `.gold` | a group inside a window |
| `.ui-tabs` > `.ui-tab[role=tab][aria-selected]` | tabs |
| `.ui-seg[role=radiogroup]` > `button[role=radio][aria-checked]` | pick one of a few |
| `.ui-in` | a field on a city surface (documents style their own) |
| `.ui-chip` `.ui-badge` `.ui-key` `.ui-meter` `.ui-empty` `.ui-h` `.ui-kick` | small parts |
| `.ui-doc` | paper, outside `.rd` |
| `data-tip="..."` | a tip on hover or Tab; never the only place something is said |

```js
import { icon, glyph, winBar, holdFocus, twoTap } from '../ui/ui.js';
icon('map')                       // a thing, in colour, 24px
icon('trophy', { size: 48 })      // 24 or 48 only, so pixels stay whole
glyph('close')                    // an act, in the text colour, 16px
winBar('Wardrobe', { ic: 'shirt', back: 'Menu' })   // [data-ui-back] and [data-ui-close]
const free = holdFocus(el); free();                 // keep Tab inside; give focus back
twoTap(btn, 'Tap again to erase it', erase);        // anything you can't undo
```

Icon names are in `game/src/ui/icons.json`. To add one, write a function in `tools/art/icons.py` with `@icon` or `@glyph`
and run it. 24x24, body inside 20x20, light from the upper left, the ink outline is added for you.

## How menus behave

- Close is always top right and always says "Close" to a screen reader. Back is top left, only when there is somewhere to go back to.
- Arrow keys go to the nearest button that way in every window (`nearest()` in `ui.js`), unless the window uses them itself. Tabs in a column take Up and Down, tabs in a row Left and Right.
- On a new step of a round the first Tab goes to the first thing on the page, past the bar above it.
- Backspace takes the Back button (`[data-ui-back]`), except while typing.
- Escape closes the top layer, one at a time. A tap outside does the same, unless something would be lost.
- Opening a window moves focus in, Tab stays in, closing puts focus back.
- One gold button per screen. Anything that erases work asks twice, in the same place, in red.
- Targets are 44px, or 36px in a dense row with a mouse. Fields are 16px on touch, so phones don't zoom.
- A window that scrolls shows a shade along its bottom edge until the end (`.ui-body` and every sheet have it).
- A page of switches carries `data-rows`: Up and Down go from switch to switch, Left and Right change the one you are on.
- A switch is `.ui-btn` with `aria-pressed`: off looks sunk and grey by itself.
- A key that opens something goes on it: `<kbd class="ui-key dim">1</kbd>` as the last child of a tile.
- Nothing scrolls sideways on a phone. If tabs don't fit, they wrap or show their icon.
- Empty lists say what will fill them and offer the button that starts it.

## Motion and sound

- Windows rise 6px in 100ms. Buttons drop 3px. Meters fill in steps. Nothing loops except the loader.
- `prefers-reduced-motion`, the Reduced motion setting and the calm look turn all of it off.
- Sounds: `click` for a press, `paper` for a document or notebook, `door` for places, `success` and `fail` for results. One sound per act.

## Size on a big window

The game is for laptops and desktops. A laptop shows the interface at its own size; on a bigger window all of it grows together, in steps (`game/src/ui/scale.js`): 1.25 from about 1920 x 1080, 1.5 from about 2560 x 1440 (ultrawides too), 2 on a 4K screen at full resolution. A step is used only when it leaves at least a laptop's worth of room, so the layouts, line lengths and proportions you design at 1440 x 900 are what a big screen shows. The city and the rooms are not part of this: the canvas picks its own zoom.

- `#hud`, `#round`, `#speech`, tips and drag ghosts carry `zoom: var(--k)`. A new layer on the body needs the same.
- In CSS write lengths as always. For a share of the window write `calc(90 * var(--vh))` or `calc(90 * var(--vw))`, never `90vh`: inside a zoomed layer that is taller than the window. `tests/round/scale.test.mjs` fails on it.
- In code, a place on the page (a pointer, `getBoundingClientRect`, the canvas, `innerWidth`) is in page pixels, and styles are in the interface's own. Go through `rectOf(el)`, `pointOf(event)`, `uiW()`, `uiH()` or divide by `uiK()`. `offsetWidth`, `clientWidth` and `scrollTop` need nothing.
- Icons stay sharp at a size and a half: the sheet is swapped for one enlarged with hard edges first.
- Look at a change at 1280, 1440, 1920, 2560 and 3440 wide: `node tests/round/windows.mjs --sizes=laptop14,hd,qhd,ultra --out=dir`, `node tests/round/bigscreen.mjs`, or run any browser suite on a big monitor with `node --import ./tests/bigview.mjs tests/world/works.mjs`.

## Offers, questions and the start screen

| Need | Use |
|---|---|
| An offer at the bottom of the city (resume, a drill, Sam's guided round) | `offerCard({ ic, title, text, yes, no, cls, label })` from `round/dom.js`. `img` puts a portrait in place of the icon. Buttons are `[data-a="go"]` and `[data-a="x"]`. |
| A question that stops play (leave, two saved versions) | `C.ask({ title, ic, body, foot }, (el, close) => { ... })`. It holds keyboard focus and closes on Escape. Put the safe answer first. |
| A step that throws work away | `twoTap(button)`: the first press asks, the second does it. |
| The round button on a touch screen | `hud.setAct('Talk')`. It picks the icon from the verb. Never write to the button yourself. |
| A door or person label in the city | pass `key: 'E TO TALK'` or `'TAP TO TALK'`; the display draws the key and the verb. |

The start screen is plain HTML in `game/index.html` so it shows before any script runs. It fades once the city has a player in it.

Menu bus events: `hud:gamemenu`, `hud:resumeround`, `hud:togglesound`, `hud:togglemusic`, `hud:togglemap`, `hud:togglefull`. Pass `{ back: true }` when a menu opens a sheet and the window shows Back to Menu.
