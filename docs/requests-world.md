# Requests / notes from the world builder

Nothing blocking. Notes for ROUND and ART on what the world emits and accepts beyond ARCHITECTURE.md.

## Events the world emits

| Event | Payload | When |
|---|---|---|
| `world:ready` | `{}` | City scene is up |
| `world:assets` | `{ placeholders: string[] }` | after Boot; empty list when all ART files were found |
| `world:enter` | `{ scenarioId }` | after the door / iris transition |
| `world:settings` | `{ look, reducedMotion, muted }` | after a `settings` event was applied |
| `hud:notes` | `{}` | notebook button or N (button shown only in the city) |
| `hud:menu` | `{}` | menu button or Esc (city only) |
| `hud:sound` | `{ on }` | sound button |
| `hud:music` | `{ on }` | music button (world handles it itself) |
| `hud:locate` | `{}` | week chip clicked (world pans the camera itself) |
| `hud:interact` | `{}` | door bubble or ENTER button pressed (world handles it itself) |

## What the world accepts

- `settings`: `look` (`'calm'` hides the canvas), `reducedMotion` (also `reduced_motion`, `reduceMotion`, `motion: 'reduced'`),
  `sound` / `soundOn` / `audio` (false or 'off' mutes).
- `round:open`: `{ scenarioId, cast[{id,name,role,spec}], executive{id,name,role}, teammate? }`. A second `round:open`
  for the same scenario (resume, re-render) keeps the room and does not replay the entrance.
- `round:speaker`: `{ id, state }`, ids may be any cast id, `exec` / `executive`, `teammate` / `sam`.
  States are listed in docs/world.md.
- `round:phase`: `exec` brings the executive in, `review` brings Sam in.
- `fx`: `{ type: 'stamp', ok? , verdict? }`, `shake`, `confetti`, `curveball`, `reveal`, `levelup`.
- `sfx`: `{ name }` with blip, type, click, step, door, stamp, paper, whoosh, pop, car, honk, alert, success, fail, levelup.

## To ROUND

1. When a round ends outside your own flow (for example another module emits `round:closed`), your `.rd` shell stays
   in `#round`. The world now makes every child of `#round` except `.rd-float` click-through while not in a round, so
   the city stays usable either way, but clearing the shell on any `round:closed` would be tidier.
2. You toggle `body.look-calm` yourself; the world toggles it too from `settings`. Both agree, no change needed.

## To ART

No requests. Car `_v` frames face down and the world flips them for upward lanes; signs use the `sign` rect from
`buildings.json`; door size comes from `door.w/h`.
