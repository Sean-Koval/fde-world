# Drawing a building

Every building in the game is a small 3D model that a Python tool turns into pixel art. You build it from boxes, roofs,
columns and domes, and paint each flat face by hand on a canvas. One model gives the day picture, the night lights, the
snow, the collision, the steps you can walk on and the shadow on the ground, so they always agree.

    cd tools/art/vol
    python3 show.py m_health brightwater /tmp/b.png day,night,snow 2     # look at one (module, function names or all, file, modes, scale)
    python3 export.py                                                     # draw what changed, pack the atlases, write bld3d-meta.js

## Space

World units: a person is 32 tall and 16 wide, a tile is 16. `x` runs right, `y` runs back, `z` runs up. The street is
z = 0. Put the main front wall at about y = 6 to 14 and bring steps, canopies and planters forward to y < 0.
The picture is an oblique view: `screen x = x + y/4`, `screen up = z + y/2`. You see fronts, roofs and right-hand walls;
left walls and backs are never seen. So depth reads as roof and side wall: 60 to 96 units deep is right.

Canvases are painted at 2 art px per unit: `front_face(w, h)` is 2w x 2h px. `side_face(depth, h)` is only depth/2 px wide
(a side wall is seen at a sharp angle: paint narrow windows 6 to 8 px wide). `top_face(w, depth)` is 2w x depth px.
Row 0 is the top. Colours are palette names from `pix.py` (`s0..s5` stone, `c0..c4` cream, `w0..w4` wood, `r0..r3` red,
`y0..y3` yellow, `u0..u4` blue, `t0..t3` teal, `g0..g4` green, `p0 p1 k0 k1`, `ink ink2 white`) or `mix/lt/dk` of them.
Paint faces as they look in full sun. The tool shades the side walls, casts shadows from everything on everything, adds
contact shade and outlines. Do not paint shadows or outlines of volumes yourself.

## Parts (kit.py)

Walls: `bricks ashlar panels ribs boards plaster shingles seam gravel curtain_wall`. Openings: `window door shop_window glass`.
Volumes: `m.box`, `parapet_box` (flat roof in a tray), `gable_roof` (gable end to the street), `hip_roof`, `m.roof_front`,
`m.roof_right/left`, `m.cylinder`, `m.dome`, `m.cone`, `m.poly`. Trim: `cornice band column`. Entrance: `steps rail_side
rail_front canopy awning lantern topiary planter bush slab post sign doorway`. Roof: `hvac vent chimney solar tank flagpole`.
`m.light(x, y, z, r)` is a lamp that lights the walls round it at night; `f.glow(...)` makes part of a face shine.
`m.fx.append(dict(type='smoke'|'blink'|'spin', at=m.proj(x,y,z), ...))` adds movement in the game.

## Rules

1. Exactly one `doorway(m, x, z, y, w, h)` where the painted door is; it must be reachable: open ground or `steps` in
   front of it, at least 18 units clear between rails, cheeks or pots. Mark landings, porches and ramps with `m.walkable([...])`.
2. Exactly one `sign(m, 'NAME', cx, z, y)`: the business's name, readable, never covered. Its `y` must be in front of
   anything that overhangs it (a gable sticks out `over` units: use y = wall - over).
3. A `slab` of paving under the door and out to the front, so the way in never crosses grass.
4. Railings, planters, posts and low walls must be solid (the kit's are).
5. Silhouette first: someone should name the business from its black shape. Then one big idea, then small ones.
6. Rich but calm: about a dozen real features (roof kit, signs of the trade, lamps, plants, a few lit rooms), clustered,
   with quiet wall between them.
7. No real brands or logos.
   People behind glass get their heads from `faces.py` (`head(f, x, y, hair)`): eyes, five haircuts, five skin tones.
8. Always look at your own picture at 2x and at night, and redo what looks flat, empty, muddy or misaligned.
9. `node tests/world/facades.test.mjs --print` measures every city front: how busy it is, how far its door stands out from the
   wall, and whether the door is lit at night. Aim under .30 for busy; the brass, white or painted door should be over 40.
