# Art contract: twice the pixels, same world

World units did not change. 1 tile = 16 units; maps, collision, speeds, depths and saves keep their numbers. What changed
is how many **art pixels** a unit holds: new art is drawn at **2 art pixels per unit (32 per tile)**. Old 1x art keeps
working beside it, drawn as it always was, so nobody waits for anybody.

You never scale anything to half size. A texture carries its density, and Phaser is told it is half its real size, so
`setOrigin`, `setScale`, `frame.width`, `getBounds`, physics bodies, occluders and particles all stay in world units.
The code is `game/src/world/density.js`.

## Drawing in the browser (canvas textures)

```js
import { artCanvas, addArt, drawFrame } from '../world/density.js';
const [c, ctx] = artCanvas(24, 40);      // 24 x 40 world units: a 48 x 80 canvas. Draw in art pixels, 0..47, 0..79
ctx.fillRect(0, 0, 2, 80);               // one unit wide, 2 art pixels
const tex = addArt(scene.textures, 'my_key', c);
tex.add('part', 0, 0, 0, 12, 40);        // frames: world units
scene.add.image(x, y, 'my_key').setOrigin(0.5, 1);   // 24 x 40 units on screen, no setScale
```

- Porting old 1x canvas code in one step: `ctx.scale(2, 2)` straight after `artCanvas`, then refine piece by piece.
- `scene.textures.addCanvas(key, canvas)` still means 1x. Copying a frame out of an atlas onto your own canvas: use
  `drawFrame(ctx, frame, x, y, toDensity)` or `framePixels(frame)`, never `cutX`/`cutWidth` on `source.image`.
- A canvas you redraw later: `refreshArt(tex)` instead of `tex.refresh()`.
- People: drawn at 2x by `art/people/` and `world/people.js`, 48 x 80 art px a frame for a 16 x 32 unit person. See
  `docs/CHARACTERS.md`; never read a person's frames by hand, use `portraitURL` or `playPerson`.

## Drawing in Python (the atlases, `npm run art`)

```python
from pix import Art
cv = Art(24, 40)          # world units; draw in art pixels (cv.w == 48, cv.h == 80)
```

`Canvas(w, h)` is still 1x and is enlarged into the same PNG. `props.png` and `buildings.png` are 2x sheets; **their JSON
is all in world units** (x, y, w, h, collide, door, sign, footprint...). Halves are allowed in rectangles inside a
frame; keep the frame itself whole units. Frames drawn at 2x carry `"px": 2`.

**Seasons.** For 2x art, add a frame named `name@winter`, `name@fall`, `name@spring` (or `name@winter_holiday`), the same
size as `name`; the season swaps it in by itself. Without one, a 2x prop keeps its summer look, and a 2x `co_*` building
gets snow on every edge that faces up. The old colour-swap rules in `seasons-art.js` still repaint 1x art.

## Palette

The core 45 colours stay the anchors. Between every two neighbours of a ramp there is now a half step named after the
darker one (`g2h` lies between `g2` and `g3`), and five new ramps: `l0-l3` sunlit leaf, `o0-o3` olive to straw, `e0-e3`
soil, `n0-n3` sand, `q0-q3` terracotta. Python: `PALETTE` in `tools/art/pix.py`; browser: `game/src/art/palette.js`
(generated). Use the half steps for form, not for noise: 4 to 6 tones on a surface, in clusters of 2+ pixels.

## Light, view, outline, shadow

- **Light** from the upper left (`LIGHT = (-0.62, -0.78)`). Lit planes: top, then left; the front is the middle tone;
  right sides and undersides are darkest. A lit edge is 1 art pixel, on the top and left edges.
- **View** is 3/4 from the south: tops and fronts show. A cube 1 unit deep shows about half a unit of top.
- **Outline**: 1 art pixel, a darker colour of the same family (`Canvas.outline()`), `ink` only under things and between
  very dark parts. On lit top edges leave the outline off or use the mid tone.
- **Shadow on the ground**: `ink` at 22-28% alpha, thrown to the right and down, about 1/3 of the height for buildings,
  a flat ellipse under small things. No blur. Shadows on the ground go at depth -5, under everything that stands.
- **Night** is one multiply layer over everything (depth 9000); light sources are additive images above it
  (`fx_glow`, depth 9001). Lit windows are an overlay frame, not painted into the day art.
- Shapes: avoid straight runs with nothing on them longer than about 16 art pixels; break them with a joint, a chip, a
  tuft, a highlight. No dithering checkerboards, no gradients, no semi-transparent edges.

## Camera and canvas

`fitView()` in `world/state.js` sizes the canvas to real screen pixels and picks a camera zoom that is an even whole
number, so every art pixel is the same whole number of screen pixels.

- `cam.zoom` and `scale.gameSize` are in **canvas pixels**. `world.px` is canvas pixels per CSS pixel. For a size in CSS
  pixels divide by `world.px`; pointer distances in canvas pixels compare with `N * world.px`.
- A machine without a graphics chip (headless Chrome in our tests is one), or one that stays under 24 frames a second,
  gets one canvas pixel per CSS pixel: faster, but uneven art pixels. For pictures set localStorage
  `fdeg2.world.quality` to `"high"` first; `art-shots.mjs` and `map-shots.mjs` do.
- Outdoors the zoom is `world.zoom` (`chooseZoom`). Any room that picks its own zoom should pick an even number.
- World to page: use the scene's `toScreen()`; it already handles this.
- `crispCamera(cam)` in place of `cam.setRoundPixels(true)`: movement in single screen pixels instead of whole units.

## Checking your art

`node tools/art-shots.mjs --out=DIR [--only=plaza,health] [--season=winter] [--night=0.78] [--phone] [--perf]` takes
pictures at fixed spots. Take them before and after from the same spot, and look at them at full size.

`tests/golden/` holds the street views every run is compared with (docs/world.md). They were redrawn at the end of the
rebuild. If your change is meant to alter them, look at the new pictures and commit them with it.
