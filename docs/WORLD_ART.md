# The outdoors: how it is drawn

Everything outdoors is two art pixels per unit (docs/ART_CONTRACT.md). Placement rules are in docs/CITY_DESIGN.md.

| What | Where | To change it |
|---|---|---|
| Ground (paving, lawns, paths, banks, mosaics) | `world/ground/` bakes one picture per place and season | materials in `materials.js`, stones in `patterns.js`, squares and emblems in `artwork.js`. Look at it with `node tools/ground-preview.mjs --place=city --season=fall --crop=0,0,40,30` |
| Walls, stairs, banks, ballast in the Yard and Works | `world/terrain-paint.js` | styles come from the map's legend (`world/terrain.js`) |
| Trees, beds, planters, wild plants | `tools/art/flora.py`, placed by the maps and `world/greenery.js` | `npm run art` |
| Benches, bikes, lamps, stalls, fountain, statue | `tools/art/furniture.py` | `npm run art` |
| Boats, gulls, pigeons, butterflies | `tools/art/boats.py`, moved by `world/harbour.js`, `world/critters.js` | |
| Tram stops, cafe tables, trucks, turbine | `tools/art/transit.py` | |
| Name boards | `world/signpost.js` | |

A frame called `name@winter` (also `@fall`, `@spring`, `@winter_holiday`) replaces `name` in that season.

## Water

`world/water.js` draws over every bit of water in the ground picture, using the bake's depth map: swell, a net of light, foam at the bank, glints, rings in the rain, ice on ponds in winter. A side zone's layout can set `flow: [x, y]` (units a second) for a current. With reduced motion it holds one pose.

## Night

`world/light.js` multiplies the scene by "ambient + lamplight". The lamplight is one small picture per place, painted from:
- every lamp (its foot and its head),
- every building's lit windows and door, read from the building's own `_lit` picture, so a redrawn building needs nothing more,
- the things in `GLOWS` in `scenes/City.js` (fountain, statue, kiosk, carts, stops).

A side zone's layout can add `lights: (z) => [{ x, y, rx, ry, a, color }]` and `spills: (z) => [{ x, y, w, h, row }]` (`spillFrom` makes a row from a lit picture). Don't lay an additive glow on the ground for a lamp: it washes the paving out.

## Wind

Give a sprite `.bend = bendOf(name)` (`world/wind.js`) and it leans in the gusts, its foot fixed.
