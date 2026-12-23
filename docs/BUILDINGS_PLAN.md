# Buildings and interiors: one look per business

Sean's ask (Dec 20): buildings in each district look the same; every business should look like the kind of building
that business would have, each one unique and far more detailed. The view inside each business should be far better
too, including what you see outside while you are in it.

## Audit (main f5c8e5e)

**City exteriors.** 15 city companies share 5 building drawings (`tools/art/buildings.py`): `bank`, `clinic`,
`insurer`, `lawfirm`, each with an `a` and `b` variant that is the same drawing in other colours. `citymap.js` picks
the style from the vertical and alternates a/b by tier order, so:

| District | Companies | Building today |
| --- | --- | --- |
| Financial District | Larchmont CU, Harborview Bank, Pellham Wealth, Tessellate Industrial | bank_a, bank_b, bank_a, bank_b (two identical pairs) |
| Civic Center | Pell County | bank_a (the same bank as Larchmont and Pellham) |
| Health Row | Brightwater Clinics, Summit Health Plan, Halvorsen Research, Ridgeview Health | clinic a/b/a/b |
| Insurance Quarter | Meridian Mutual, Granite Ridge, Northfield Commercial, Bayline Life | insurer a/b/a/b |
| Legal Lane | Corran & Vale, Ashby Kerr | lawfirm a/b |

A credit union, a card bank, a wealth boutique, a manufacturer's finance office and a county hall are the same temple.
A hospital system, a health plan's offices and a research institute are the same two-storey clinic.

**Harbor Park exteriors.** The 10 park companies each have their own drawing (`park-art.js`), so they already differ;
they are simpler than the city's and get a detail pass after the city.

**Interiors.** (As it was; since KAN-755 every company has its own floor plan, see `FLOORS.md`.) `game/src/art/interiors.js` drew one room per *vertical*, not per company: every bank in the Financial
District has the same vault, teller line and rug, and every clinic the same exam bed. The five Harbor Park verticals
(education, telecom, energy, retail, logistics) have no layout at all and fall back to the bank: a school district and
a freight carrier both show a vault and a teller counter. The windows show a plain sky gradient. The view round the
cutaway (`drawExterior`) is the same for every company: a generic band of facade, a lawn with a hedge and a row of
anonymous grey towers on the horizon. It does not match the building you walked into (an insurer's band is brick
whatever its building is made of) or the district you are in.

## Rules every building keeps

- Same 3/4 view, one light from the upper left, palette colours only (`tools/art/pix.py`), selective dark outline.
- Same width as the district's current building, so lots, walks, door aprons and street furniture still fit:
  bank/civic 128, clinic 112, insurer 112, law 96. Height may vary but stays inside its zone:
  zone 1 slots at most 144, zone 2 at most 176, zone 3 at most 160.
- A door the game can open (`opening` centred on `door.x`, ending 3px or more above the sprite's bottom), a sign plate
  the game writes the name on, a footprint, panes recorded for the night overlay.
- Silhouette first: each building must be recognisable as a black shape (roofline, towers, setbacks, canopies).
- No two businesses share a drawing (tested).

## Per business

Exterior = what you see in the city. Interior = the room you walk into. Outside view = what shows through its windows
and round the cutaway while you are inside.

### Financial District (grey granite setts, brass bollards)

- **Larchmont Community Credit Union** (tier 2). Friendly neighbourhood branch: warm brick and cream stone, a big
  arched front window with a teller line visible, green awning, ATM in the wall with a lit screen, a community notice
  board, a bench and planters, a low clock on a short gable. Interior: open teller line, member kiosk, a kids' corner,
  a community board, pennants. View: the leafy promenade and the plaza fountain.
- **Harborview Bank** (tier 3). The classic regional bank: the temple stays here (columns, pediment, dome lantern),
  redrawn with fluted columns, bronze doors, a gilded "established" date band, carved coin medallions, iron lamps,
  night-lit cornice. Interior: marble hall, brass teller grilles, vault door, a card-services desk with screens.
  View: harbour masts and cranes on the horizon (it is Harbor*view*).
- **Pellham Wealth Partners** (tier 4). Private townhouse: dark green paint, black railings, a brass nameplate,
  bay window, a mansard roof with dormers and copper flashing, a discreet doorbell and a flower box. Interior:
  library-style client room, leather chairs, a fireplace, a ticker on a small screen, art on the walls.
  View: rooftops and chimneys, a church spire.
- **Tessellate Industrial** (tier 5). The manufacturer's finance office: a modern curtain-wall tower with a tessellated
  triangle pattern in the glass, a steel canopy, a gear logo, a rooftop plant room and a crane, loading door at the side.
  Interior: open-plan finance floor, invoice scanners, stacked paper trays, a wall of plant-floor monitors.
  View: factory chimneys and a rail spur in the distance.

### Civic Center (limestone, blue edge, flagpoles)

- **Pell County** (tier 3). County records hall: limestone with a clock tower, a county seal over the door, a wide
  flight of steps with a ramp, banners, a bulletin case, a book-drop. Interior: records counter with numbered windows,
  a ticket machine and "now serving" sign, map drawers, a county seal on the wall. View: the plaza's flagpoles and the
  tram.

### Health Row (pale stone, mint joints)

- **Brightwater Family Clinics** (tier 2). Small primary-care clinic: one storey and a half, timber and white render,
  a big welcoming canopy, an accessible ramp with rails, a pharmacy window, bike parking, a teal cross. Interior:
  bright waiting room with kids' toys, check-in kiosk, two exam doors with status lights. View: a garden and the street.
- **Summit Health Plan** (tier 3). A health plan's office block, not a clinic: mid-rise with blue glass bands, a
  mountain-peak logo, a member-services entrance, rooftop solar. Interior: call-centre pods with headsets, a prior-auth
  queue board, a quiet room. View: hills behind the skyline.
- **Halvorsen Health Research** (tier 4). Research institute: lab building with a glass atrium, fume-hood stacks on
  the roof, a sample-delivery bay, a DNA-helix mural. Interior: lab benches, freezers, a sample fridge with a lock,
  a trial-status board. View: the hospital campus next door.
- **Ridgeview Health System** (tier 5). Hospital: the tallest on Health Row, white with a red-cross band, an emergency
  canopy, a rooftop helipad with an H, many windows. Interior: billing and revenue office over the hospital, claim
  queues on screens, a hospital corridor glimpsed. View: ambulance bay and helipad lights.

### Insurance Quarter (warm brick, hanging baskets)

- **Meridian Mutual** (tier 3). Property insurer: red brick with a white house-shaped gable over the entrance (a roof
  as its symbol), storm shutters, a weather vane, a lighthouse-style corner turret. Interior: claims floor, a storm-map
  wall, a stack of photos from adjusters. View: rain clouds over the rooftops.
- **Granite Ridge Mutual** (tier 3). Auto insurer: granite-clad with a drive-up claims bay (garage door, chequered
  floor), a car-shield logo, a tow-hook sign. Interior: subrogation desks, a whiteboard of car-crash sketches, a parts
  catalogue. View: the street and parked cars.
- **Northfield Commercial** (tier 4). Insurer for small businesses: a converted warehouse, brick with big steel-framed
  windows, a loading-dock door turned into the entrance, a row of small-business shop signs in the window. Interior:
  underwriting desks with stacks of applications, a map of insured shops. View: shopfronts across the way.
- **Bayline Life & Annuity** (tier 5). Old-line life insurer: a tall 1920s tower with setbacks, a lit clock face,
  bronze revolving door, stone urns, a bay-and-lighthouse emblem. Interior: a calm service hall for older
  policyholders, wide chairs, a large-print sign, a carpet runner. View: the bay and a lighthouse.

### Legal Lane (dark setts, bronze edge)

- **Corran & Vale LLP** (tier 2). Big corporate firm: a glass-and-steel tower with a bronze vertical fin, a revolving
  door, a lobby wall with the firm's initials. Interior: glass conference room, a deal-closing table with binders,
  tombstone trophies on a shelf. View: the city skyline from high up.
- **Ashby Kerr LLP** (tier 4). Litigation firm: brownstone with heavy stone steps, iron lanterns, a carved lintel, a
  courier dropping boxes at the side door. Interior: war room with banker's boxes, an evidence wall with red string,
  a privilege-review station. View: the courthouse dome across the street.

### Harbor Park (detail pass after the city)

Each park building keeps its shape and gains detail; each park company gets its own room instead of the bank:

- **Wynmoor Community College** (education): advising centre, course boards, beanbags; view of the quad.
- **Brookhollow Unified** (education): district office with a grading desk, lockers, trophy case; view of a school yard.
- **Kestrel Ridge Power** / **Tamarack Valley Co-op** (energy): control room with a grid map; view of power lines /
  wind turbine.
- **Copperleaf Broadband** / **Altamira Mobile** (telecom): billing floor / network operations centre with a wall of
  screens; view of the dish / the mast.
- **Cairnline Outfitters** / **Bramblecart** (retail): returns counter with gear / catalogue studio with a photo table;
  view of the shop row / the harbour.
- **Redtail Freight** / **Ostrander Customs** (logistics): dispatch room with a route board / brokerage desk with entry
  forms; view of trucks / container cranes.

## How it ships

1. **Exteriors (city):** one drawing per city business, in `tools/art/bld_*.py` (one file per district), mapped by
   company id in `citymap.js` (`COMPANY_BUILDING`); the old vertical styles stay as the fallback for any new company.
   New test: no two companies share a building frame, and the frames differ pixel for pixel.
2. **Interiors and outside views:** per-company room themes (wall, floor, props, wall decor) with the vertical as the
   fallback, layouts for the five Harbor Park verticals, windows that show the district's view, and a cutaway
   surround that matches the building outside and its district.
3. **Harbor Park detail pass.**

Each step is its own PR with before and after pictures in `/mnt/project-files/fde-game/buildings/`.
