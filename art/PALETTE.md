# FDE game v2 - palette and pixel style

One palette for every environment sprite (tiles, props, buildings, UI): **45 named colours**, defined once in
`tools/art/pix.py` (`PALETTE`) and exported to the game as `game/src/art/palette.js`. Characters additionally use the
skin and hair ramps listed at the end (needed so 6 skin tones and 8 hair colours each get a full 4-step ramp); their
clothes use the core palette.

## Core palette

**Ink & paper**

| name | hex |
|---|---|
| `ink` | `#1b1726` |
| `ink2` | `#2e2738` |
| `white` | `#fbf7ef` |

**Slate (s) - stone, asphalt, metal, shadow-side cool**

| name | hex |
|---|---|
| `s0` | `#3b3d52` |
| `s1` | `#555a72` |
| `s2` | `#767c94` |
| `s3` | `#9da2b6` |
| `s4` | `#c4c7d3` |
| `s5` | `#e6e7ec` |

**Cream (c) - sidewalk, plaster, paper**

| name | hex |
|---|---|
| `c0` | `#6e5c55` |
| `c1` | `#9a8578` |
| `c2` | `#c2ae98` |
| `c3` | `#ddd0b8` |
| `c4` | `#f3ecdc` |

**Green (g) - grass, foliage, hedges**

| name | hex |
|---|---|
| `g0` | `#1f3d33` |
| `g1` | `#2d5e3e` |
| `g2` | `#3f8443` |
| `g3` | `#6aa84f` |
| `g4` | `#a6cf62` |

**Wood/brick (w)**

| name | hex |
|---|---|
| `w0` | `#3a2329` |
| `w1` | `#5c3830` |
| `w2` | `#874f3a` |
| `w3` | `#b37548` |
| `w4` | `#dba36a` |

**Red (r) - brick, awnings, cars**

| name | hex |
|---|---|
| `r0` | `#4f1f2e` |
| `r1` | `#7f2e38` |
| `r2` | `#b2463f` |
| `r3` | `#dc6b4e` |

**Yellow/orange (y) - light, road paint, brand accent**

| name | hex |
|---|---|
| `y0` | `#c06a2b` |
| `y1` | `#e89a3c` |
| `y2` | `#f5c85a` |
| `y3` | `#fbe9a6` |

**Blue (u) - glass, water, sky reflections**

| name | hex |
|---|---|
| `u0` | `#1e2a4f` |
| `u1` | `#2c4d86` |
| `u2` | `#3f7cba` |
| `u3` | `#6db1dc` |
| `u4` | `#b6e1f0` |

**Teal (t) - clinic, HQ alt, player blazer**

| name | hex |
|---|---|
| `t0` | `#164a4f` |
| `t1` | `#217a78` |
| `t2` | `#3fae9c` |
| `t3` | `#8fdcc3` |

**Purple (p) & pink (k) - accents, flowers, blush**

| name | hex |
|---|---|
| `p0` | `#5b3a6e` |
| `p1` | `#8c5aa0` |
| `k0` | `#d9779a` |
| `k1` | `#f2aebe` |
## Character ramps (people.js)

Each ramp is `[outline, shadow, base, highlight]`.

| skin | ramp |
|---|---|
| 0 | `#8a4f4a #e3ab92 #f6cfb5 #fde6d4` |
| 1 | `#7d4640 #d4936f #ecb990 #f7d6b2` |
| 2 | `#6d3d34 #b97a55 #d9a073 #ecc196` |
| 3 | `#5a2f2b #9a5e40 #bf8356 #d9a274` |
| 4 | `#45221f #7a4530 #9c6240 #bd8055` |
| 5 | `#2f1719 #57301f #74432c #94603c` |

Hair: black, darkbrown, brown, auburn, blonde, grey, white, plum (values in `HAIR` in `game/src/art/people.js`).
Portrait blush uses `r1 r2 k0 k1`.

## Style rules

1. **Light comes from the top-left** (vector `LIGHT = (-0.62, -0.78)` in `pix.py`). Top and left faces are lit, right
   and bottom faces fall into shadow; every sprite agrees.
2. **Hue-shifted ramps.** Shadows go cooler and more saturated (towards blue/purple), highlights warmer and lighter
   (towards yellow/cream). Never darken by mixing with black.
3. **Selective outlines.** No pure-black outline. Each colour is outlined by a darker member of its own ramp
   (`OUTLINE` map); outlines are dropped on lit top-left edges of large shapes and kept on the shadow side and the
   ground line. `ink` (`#1b1726`) only where small sprites need maximum separation (character silhouettes, UI).
4. **No pillow shading.** Shading follows the form and the light direction (banded "blob" shading for foliage,
   planes for buildings), never a gradient that darkens toward every edge.
5. **No dithering, no noise.** Texture comes from deliberate clusters (cracks, weeds, bricks, flagstones), placed
   with a deterministic position hash, not random single pixels.
6. **Shadows** are `ink` at low alpha (about 25-35%), cast down-right, flat-bottomed ellipses for props and people.
7. **Light sources** (lamp glow, lit windows) use `y2`/`y3` at low alpha so they read at night when the game tints
   the scene; lit-window overlays are separate same-size frames, never baked into the day sprite.
8. **Readability at 3x.** 1 px details only where they read at 3x zoom; character features are 1-2 px clusters.
9. **Seamless tiles.** Every 16x16 tile wraps; variants share edges so random variant picks never show seams.

## Seasons

Seasonal art is made at run time from these atlases (`game/src/world/seasons-art.js`): exact palette colours in named
tiles and props (and the building roofs, in winter) are swapped for other palette colours, so the seasons stay in
this palette. Three extra colours exist for autumn lawns only: `olive` `#7f9b48`, `olive_d` `#5c7a3c`, `straw` `#c3aa5c`.

