# The design board

One whiteboard for the round's design step and for Blueprint Works. Logic: `core/steps/board.js` (the drawing),
`core/steps/cases.js` (running a case through it). Screen: `round/steps/boardview.js`.

## The drawing

```
Board = { v: 1, n, nodes: [Node], edges: [Edge], never: ['text', up to 4] }
Node  = { id, k: 'in' | 'step' | 'sys' | 'out', t: 'their words', x, y }          board units, 1080 x 620
  step:  + who: 'rules' | 'model' | 'person' | null, fail: 'what happens when it breaks'
  model: + size: 'small' | 'mid' | 'large' | null, loop, max, calls, tin, tout
Edge  = { id, a, b, v: 'reads' | 'writes' | null (only into a system), l: 'words on the arrow', f: true when it is the way out on failure }
```

`cleanBoard(b)` makes any saved or uploaded board safe. `boardText(b)` says the drawing in sentences, adding no claim the
player didn't make. `shapeName(b)` names the shape they drew. `costOf(b)` multiplies their own numbers.

## Running cases

```
runCase(board, case, { claims, reads }) -> { id, ok, at: piece id | null, path: [piece ids], line: 'what happened' }
```

`case.checks` run in order; the first that fails is where it breaks. The kinds are in `CHECKS`: `reach`, `reader`, `person`,
`hostile`, `branch`, `fallback`, `live`, `does`, `says`, `before`, `record`, `bounded`.

## Sharing it with Blueprint Works

```js
import { mountBoard } from '../round/steps/boardview.js';
const view = mountBoard(el, {
  board,                     // edited in place
  onChange(board, what),     // save here; what: 'add' | 'move' | 'edit' | 'join' | 'drop' | 'tidy' | 'undo'
  readOnly, palette,         // palette: which kinds and whos to offer, default all
  watchers: [{ id, name, img }],   // people beside the board
});
view.play(results, { onCase, onDone });   // walk runCase results over the drawing
view.point(pieceId, 'words', who);        // someone points at a piece and asks
view.redraw(); view.destroy();
```

A review is the same in both places: `Question = { at: piece id | null, who, t }`, `Answer = { at, say, changed: true when the board
changed after the question }`. Whoever writes questions returns `Question[]`; whoever draws them calls `view.point`.
Blueprint Works can turn a parts design into a board with `cleanBoard({ nodes, edges })` and keep its own save.

## What played rounds changed

Eight full rounds by strong and middling players, and a hundred by players who paste, guess or barely try
(`tests/round/players.test.mjs`), led to these rules:

- **Cases are face down until the first run.** Seeing them first told the player what to draw. A guided round shows them.
- **A broken case says why**, in one plain line beside the story: the kind of gap, never the fix. A case that holds names the piece that handled it.
- **Two arrows can join the same two pieces**: the ordinary way and the way it goes when the first piece breaks.
- **Rules may sort by the outside** (sender, time, channel, size) before anything has read the inside.
- **A model may write to a log, a queue or a draft.** That is not the power to change something.
- **The board in words uses short names** where a piece is only mentioned, so one long card can't trip a check five times.
- **Tidy is not enough.** A plan of cards that would fit any customer earns little for being in order, and a test set without the hard kind of case earns half for the call.
