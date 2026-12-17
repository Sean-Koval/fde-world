# Requests / notes from the art builder

No blocking requests. Notes for world/round builders on what the art JSON provides beyond the contract:

1. `buildings.json`: each `<style>_<a|b>` frame has `sign {x,y,w,h,text,face}` (blank plate where the world renders the
   company name; `text` is the colour to use) and `door.w/h`. `door.y` equals the frame height (door bottom = sprite
   bottom = ground line). Plain style names (`bank`, `clinic`, ...) are aliases (`alias_of`) for the `_a` variant.
2. `props.json`: `fountain` is an alias of `fountain_0` and carries the `anim` list. Cars `_h` face right (flipX for
   left), `_v` face down. `lamp_lit` is same-size as `lamp` and includes the glow.
3. Every JSON has a `_meta` key (documentation only) - skip it when iterating frames.
4. `people.js` also exports `frameIndex(dir, col)` and `spritesheetFor(spec)` (cached canvas), plus `MOODS`, `DIRS`, `COLS`.
5. UI 9-slice insets are in `frames.<name>.nine = {l,t,r,b}` (null for non-sliced frames).
