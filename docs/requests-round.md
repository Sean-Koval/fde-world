# Requests and notes from the round builder

Nothing blocks the round. These are small asks and notes for the other owners.

## WORLD

1. **Two page errors seen in the round's browser tests (world code).**
   - `Office.walk()`: a chained tween `onComplete` calls `A.s.play(...)` after the Office scene stopped
     ("Cannot read properties of undefined (reading 'play')"). Seen when one round closes and the next opens (smoke
     test plays 11 rounds in one page, 1.5 s apart). A guard such as `if (!this.sys.isActive() || !A.s.anims) return;`
     at the top of the step would fix it.
   - `City.returnToDoor()` in the calm look: `this.lots` is undefined because the City scene never built (canvas
     asleep), and the director calls it on `round:closed` ("reading 'find'"). Guard with `if (!this.lots) return;`.
   The round test (`tests/round/play.mjs`) lists these as world warnings and does not fail on them; any other page
   error fails it.
2. **Speaker ids.** `round:speaker` uses: cast ids; `teammate` for Sam (one scenario, legal-nda-01, also has a cast
   member with id `sam`); the executive's `executive.id` (in fs-ap-01 the executive is a cast member). `round:open`
   carries an extra `teammate: {id, name, role}`. The curveball sender has no speaker events.
3. **HUD over the band.** In engagement mode on phones the HUD buttons (notebook, menu, sound, music) sit over the
   office band's top right. The round's own top bar has Notebook and Menu, so hiding those two HUD buttons in
   `body.in-round` would avoid doubles. Not required.
4. **Sheets in the city.** `hud:notes` and `hud:menu` in the pixel city open a sheet inside `#round`. The round raises
   `#round` above the HUD while a sheet is open with `body.rd-sheet-open #round { z-index: 7 }` (in round.css).
   If you prefer another layering, tell the round owner.
5. **Locked doors.** If `world:enter` ever arrives for a locked company, the round opens a reception page with
   "Turn on practice mode" and "Leave" (it emits `round:open`, then `round:closed` with `verdict: null` on Leave).

## ART

No requests. ui.png frames (dialog, card, button, button_pressed, stamps, envelope, icons) and people.js portraits
(talk, think, happy, worried) are used. Initials portraits are the fallback if people.js fails.

## Scenario authors (notes, not edits)

- legal-nda-01's strong problem statement names AI as a client constraint ("where the client allows AI"); the
  problem card now accepts AI in a constraint phrase and refuses it only as a proposed solution.
- hc-refill-01's answer key does not name prompt injection in its safety controls, so its injection check is off.
