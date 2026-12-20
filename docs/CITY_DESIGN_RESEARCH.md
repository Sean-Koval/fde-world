# City design research for the FDE game pixel city

This note guides a per-area prop and layout pass on the car-free pixel city (16 px tiles, Phaser 3, 3/4 top-down view). It pulls from real street design guides (NACTO, the Global Street Design Guide, APBP bike parking, Portland bike rack spacing, Project for Public Spaces, William H. Whyte, Jan Gehl, Kevin Lynch, Legible London) and from game environment and pixel art writing. Real distances are compressed for the game. As a working scale, treat 1 tile as about 1 m, then shrink long distances by roughly half so streets stay lively on screen. Numbers marked "our choice" are design decisions, not sourced figures.

## Principles we will apply

1. **Zones are sacred.** Every promenade keeps its order: walking lane | furniture zone | planting strip | furniture zone | walking lane. Walking lanes hold nothing fixed: no lamp, bin, bench legroom, bike, sign or tree. Building entrances, cafe tables and shop signs sit in a 1 tile frontage zone against the facade, never in the walking lane.
2. **Benches face activity and have their backs protected.** A bench sits in the furniture zone with its back to the planting strip (or a hedge, wall or tree) and its seat facing the walking lane and the shopfronts. Its legroom (the tile in front) stays inside the furniture zone. Never face a bench toward a wall, a bin, a rack, a lamp post or the back of another bench. In plazas and parks, benches face the fountain, the pond or the main path.
3. **Bench sprites match orientation.** We need four facings (seat toward south, north, east, west). On east-west promenades, benches use the south-facing or north-facing sprite depending on which side of the planting strip they sit; on north-south promenades they use the side views. A bench must never show its back to the thing it is supposed to face.
4. **Group seating for talking.** At squares and plazas, place benches in pairs or L shapes at roughly 45 to 90 degrees to each other, 1 to 2 tiles apart, so they read as conversation spots. Mix sun and shade: at least half of plaza seats sit next to a tree.
5. **Bikes stand only in racks.** Racks are inverted-U hoops, each hoop holding two bikes (one per side), hoops 1 tile apart on center, in rows of 2 to 5 hoops. The row runs parallel to the walking lane inside the furniture zone (or perpendicular inside a wide square), with 1 tile of clear access on the bike side. No loose bikes anywhere. Racks sit within about 3 to 6 tiles of the door or tram stop they serve and are visible from it. Leave some hoops empty (60 to 80 percent full looks real).
6. **Every rack serves something.** One rack group at each tram stop, one near each district's busiest entrance, one at each park gate. No rack in the middle of nowhere.
7. **Lamp rhythm.** Pedestrian lamps every 6 tiles (our choice, compressed from about 15 m pedestrian spacing) on both sides of a promenade. Grand axes and the Civic Center use lamps directly opposite each other (formal); side streets and parks use a staggered pattern (informal). Lamps go in the furniture zone, never in the walking lane, and add one at every square corner, bench group and tram stop.
8. **Tree rhythm.** Street trees go in the planting strip at a steady interval (every 4 to 5 tiles, our choice), alternating with lamps so a lamp never sits under a canopy. Each street tree gets a tree pit or grate tile (about 1 by 2 tiles) or a continuous planted bed. Keep low planting (under knee height) within 2 tiles of a corner so corners stay open.
9. **Bins where litter happens.** One bin beside each bench group (at the end of the bench, not in front of it), one at each tram stop, one at each corner square and food stall. Bins sit at the edge of the walking lane, never blocking a bench seat or a rack.
10. **Wayfinding at decision points.** A finger post or map sign stands at every square where promenades meet, at each tram stop and at each map exit. Maps are "heads up" (drawn in the direction the reader faces). Signs share one visual language city-wide: same pole, same colour stripe, same icon set.
11. **Fountains are nodes on axes.** The central fountain sits exactly on the crossing of the two main axes. Seating rings it at a distance (2 to 3 tiles from the basin edge) with gaps lined up with every incoming path. The basin edge itself is a low sittable ledge. Add a focal draw nearby (a food cart, a statue, a busker spot) so the square has more than one reason to stop.
12. **Each district has a palette and a signature prop.** Paving tint, lamp style, planter type, awning colour and one signature prop change per district; furniture zone rules stay the same everywhere. Suggested: Financial (cool grey granite, navy awnings, brass bollards, clipped box hedges); Health Row (pale stone, mint and teal, generous planters, benches every few tiles); Insurance Quarter (warm brick, terracotta, green awnings, hanging baskets); Legal Lane (dark stone setts, deep red, black iron heritage lamps); Civic Center (limestone, flagpoles, formal opposite lamps, wide open paving); Docks (weathered timber, bollards, rope, rust and teal); Yard (concrete, rust, yellow safety paint, gravel); Harbor Park (meadow greens, sand paths, picnic tables).
13. **Walkable ground is quieter than obstacles.** Paving and grass use low contrast, low texture tiles; props use stronger value, saturation and a darker outline so the player reads "blocked" instantly. Props cast a small consistent drop shadow down and to the right (light from upper left), the same on every sprite.
14. **Maps never end in black.** Every map edge continues the world: water to the horizon at the Docks and Harbor Park, a dense tree mass or building row at land edges, rail lines and fences that run off screen at the Yard, all extended at least one screen past the playable bounds. A believable barrier (railing, hedge, quay wall) marks where walking stops.
15. **Vignettes over scatter.** Props come in small purposeful groups that imply a user: bench + bin + lamp + tree; rack + bikes + tram shelter + map sign; cafe tables + umbrella + planter + menu board. Leave plain paving between vignettes (at least 2 to 3 empty tiles) so the eye can rest.
16. **Rule-based variation.** Within a vignette type, vary one or two things by seeded random (flower colour, bike colour, which hoops are full, tree size) but never position or facing.

## Real-world street design: key takeaways

- **Sidewalk zones.** NACTO splits a sidewalk into frontage zone (doors, cafes, sandwich boards), pedestrian through zone (the clear path, 8 to 12 ft downtown), and a street furniture zone for lighting, benches, kiosks, tree pits and bike parking. The Global Street Design Guide adds that bench legroom must not block the clear path and that seating needs backs and a mix of shade and sun.
- **Seating behaviour.** Whyte found that "people tend to sit where there are places to sit", that sittable space predicts a plaza's use better than open area, and that people choose seats with a view of the passing scene. Trees are best liked when people can sit under them with a view of the street. Linear seating suits singles and pairs; groups settle at roughly 45 degree angles. People stand and talk near objects (statues, steps, pool edges), rarely in the middle of open space. Gehl's criteria ask for protection, places to stop, face-to-face seating and sun plus shade.
- **Water.** Whyte: water should be "accessible, touchable, splashable", and water noise gives a space privacy. A good plaza starts at the street corner and should not be walled off from it.
- **Bike parking.** APBP recommends the inverted U, supporting the bike frame at two points, two bikes per element, elements at least 30 in apart, about 72 in depth per row of bikes, placed right next to the entrance it serves (preferably within 50 ft) and visible from the approach, without blocking entrances or pedestrian flow. Portland aligns racks with other furniture, parallel to the curb on narrow sidewalks and perpendicular only on wide ones.
- **Lighting.** PPS contrasts tall road lighting with pedestrian fixtures about 13 ft high every 50 ft. Opposite pairs feel formal; staggered feels informal and saves fixtures. Close spacing makes a street feel like an outdoor room.
- **Trees.** NACTO says street trees give a street rhythm and human scale; spacing depends on species and coordination with lights and furniture. Seattle's minimum tree pit is about 4 by 6 ft.
- **Bins and wayfinding.** The Global Street Design Guide places bins near corners, vendors and crossings beside the clear path, and asks for consistent signs with walking times. Legible London uses heads-up maps, 5 and 15 minute walking circles, landmarks drawn in 3D, and one consistent sign family with a bright identifying stripe.
- **Places and districts.** PPS's Power of 10 says a good place offers ten or more reasons to be there (sit, play, eat, see art, meet). Lynch's five elements (paths, edges, districts, nodes, landmarks) give us a checklist: districts need shared identifying traits, nodes are the squares and tram stops, landmarks (the Spire, the fountain) are things you orient by but do not enter.

## Game environment design: key takeaways

- **Guide without telling.** Landmarks visible from afar give direction; leading lines (hedges, paving bands, lamp rows) draw the eye along a path; breadcrumbs (repeated similar objects) mark routes; light and colour mark exits and points of interest. Consistent colour for one meaning becomes a readable language.
- **Contrast and negative space.** Key objects pop against sparse surroundings; busy texture next to busy texture is noise. Keep ground textures calm and hide tile repetition with mirrored variants.
- **Perspective and light consistency.** All props must follow the same 3/4 projection, because man-made geometry exposes mistakes. Pick one light source (upper left is common) and derive every highlight and shadow from it. Props need different colour, brightness and saturation from ground tiles and a small drop shadow so they sit in the scene; outlines are a darker local colour, not pure black.
- **Scale.** Most props fit one 16 px tile; rare, larger focal props can span 2 by 2.
- **Environmental storytelling.** Arrange props the way people in the world plausibly would, so players infer who uses a space. Small self-contained vignettes carry more meaning than scattered objects.
- **Edges.** Use believable in-world barriers rather than invisible walls or UI; water, steep terrain and walls can make a small map feel like it continues beyond its bounds.

## Sources

- NACTO, Urban Street Design Guide, Sidewalk Zones: https://nacto.org/publication/urban-street-design-guide/street-design-elements/sidewalks/sidewalk-zones/
- NACTO, Urban Street Design Guide, Sidewalk Design: https://nacto.org/publication/urban-street-design-guide/street-design-elements/sidewalks/sidewalk-design/
- Global Designing Cities Initiative, Global Street Design Guide, Pedestrian Toolbox: https://globaldesigningcities.org/publication/global-street-design-guide/designing-streets-people/designing-for-pedestrians/pedestrian-toolbox/
- APBP, Bicycle Parking Guidelines (via pedbikeinfo.org): https://www.pedbikeinfo.org/cms/downloads/BikePark_Guidelines.pdf
- City of Portland, Bike rack design and spacing: https://www.portland.gov/transportation/walking-biking-transit-safety/bikerackdesignspacing
- Project for Public Spaces, Sitwalls, Ledges and Steps (Whyte excerpt): https://www.pps.org/article/sitwalls
- Project for Public Spaces, What Holly Whyte's Social Life Film Can Teach Us Today: https://www.pps.org/article/what-holly-whytes-social-life-film-can-teach-us-today
- William H. Whyte, The Social Life of Small Urban Spaces (text): https://posgradsoc.ufc.br/wp-content/uploads/2023/05/whyte-urban-spaces.pdf
- Project for Public Spaces, The Power of 10+: https://pps.org/article/the-power-of-10
- Project for Public Spaces, Lighting Use and Design: https://pps.org/article/streetlights
- Gehl, Twelve Quality Criteria (NACTO copy): https://nacto.org/wp-content/uploads/Gehl-Quality-Criteria.pdf
- Seattle Streets Illustrated, Street Trees: https://streetsillustrated.seattle.gov/design-standards/street-trees
- Wikipedia, The Image of the City: https://en.wikipedia.org/wiki/The_Image_of_the_City
- Wikipedia, Legible London: https://en.wikipedia.org/wiki/Legible_London
- Unity Blog, Level design basics: Guiding players without telling them: https://unity.com/blog/level-design-basics
- 80 Level, Dealing with Navigation and Players' Behavior: https://80.lv/articles/dealing-with-navigation-players-behavior/
- Game Developer, Level Design Tricks of the Trade: https://gamedeveloper.com/design/level-design-tricks-of-the-trade
- Game Developer, Environmental Storytelling: https://gamedeveloper.com/design/environmental-storytelling
- Slynyrd, Pixelblog 20: Top Down Tiles: https://slynyrd.com/blog/2019/8/27/pixelblog-20-top-down-tiles
- Slynyrd, Pixelblog 21: Top Down Objects: https://www.slynyrd.com/blog/2019/9/18/pixelblog-21-top-down-objects
- OpenGameArt, Chapter 4: Shadow and Light: https://opengameart.org/content/chapter-4-shadow-and-light
- Liberated Pixel Cup Style Guide: https://lpc.opengameart.org/static/LPC-Style-Guide/build/styleguide.html
- Carolyn Hess, Boundaries: The Edge of the Game: https://medium.com/@carolynehess/boundaries-the-edge-of-the-game-9cffe210aeec
