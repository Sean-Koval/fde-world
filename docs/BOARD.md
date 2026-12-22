# The drawing board and the design review

Two pieces that any screen can use. Blueprint Works owns them: ask before changing how they behave.

## The board: `game/src/round/board.js` (styles in `board.css`)

A board has a path (parts in order) and a rail (parts that watch the whole line). It holds no game rules.

- A part: `{ id, short, name, lane: 'path' | 'side', color }`. `color` is one of the `wk-c-*` letters in `board.css`.
- A design: `{ path: [partId or null, ...], side: [partId or null, ...] }`. The arrays' lengths set the number of slots.
- `boardHTML(design, { byId, mode, sel, pick, judged, active, pin, words })` returns the markup.
  `byId(id)` returns the part. `mode` is `edit` (every slot can be pressed), `pick` (only filled path slots) or `view`.
  `pin` puts a red pin on that part. `words` renames the lanes: `{ path, pathNote, side, sideNote, from, to }`.
- `placePart(design, part, slotKey)` puts a part in a slot (`p0`, `s2`) and slides others along. It changes the design
  and returns `{ ok, msg }`; `msg` says why a part can't go there.
- `bindDrag(pane, { byId, from(el), drop(id, slotEl, srcEl) })` adds dragging. Mark draggables with `data-part` (loose)
  or let the board's own `data-slot` do it. Tapping still works for touch: bind `onclick` on both yourself.
- `flyPackets(wrapEl, { held, breaks: [{ at }] })` runs four packets to DONE, or to the part that failed. The board sits
  in a `.wk-runwrap` with an empty `.wk-fly` beside it.

## The design review: `game/src/core/worksreview.js`, screen in `game/src/round/worksreview.js`

Three people from the customer each ask one question about the drawing. The rules, grading and wording are pure logic in
core; the questions for each brief are data in `core/worksreview-data.js`.
