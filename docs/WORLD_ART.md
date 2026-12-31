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

## Laying out a place's ground

A side area returns these from `groundSpec` (Harbor Park and the city get theirs from `world/ground/index.js`):

- `marks`: what is painted or let into the paving. Lines, bays with stencilled text, hatching, crane rails, inlaid stars, oil and tyre marks. `world/ground/marks.js` lists the fields. Paint wears through by itself.
- `borders`: a Set of `'x,y'` lawn tiles dug as flower beds, with a stone edging and rows of plants for the season.
- `mown(x, y)`: 1, 2 or 3 for striped lawns (north-south, slantwise, east-west), 0 for meadow. Snow hides it.
- `paving2(x, y)`: the name of one of `EXTRA`'s materials for a single tile (`concrete`, `quaysetts`).

Harbor Park's streets have one paving to a neighbourhood: `parkDistrict` in `world/ground/index.js`.

The other end of the tram line is painted ahead, a few milliseconds a frame (`groundAhead`), so the ride never waits for it.

**What shines stays behind people** (`world/lit.js`). Lit windows, doors and lamp glows sit above the night (depth 9001) so it doesn't dim them. Give them `setBlendMode(LIT)`, never `ADD`: people are drawn with `BODY`, which marks where they stand, and `LIT` keeps off the mark. A scene with people calls `litScene(this)` first in `create()` and `lightPeople(this, this.night)` after making its night. Any sprite whose sheet is called `ppl_…` is marked by itself. It works with and without WebGL; `tests/world/litpeople.mjs` checks every place (`--canvas` for no WebGL).

## Light

- A 3D building's own light (`world/bldlights.js`) is painted into the night's lamplight picture, not laid on top, so it colours the paving and shows on the water. Zones collect it in `z.spills`.
- A boat's lamp hangs where `LAMP` in `world/harbour.js` says, and trembles on the water below it.
- The Docks' ship, crane, cargo and bollards come from `tools/art/docks.py`; their lit windows are pictures of their own (`dock_ship_lit`).
