// Each company's own room and view (docs/BUILDINGS_PLAN.md). interiors.js reads these; anything a company leaves out
// comes from its vertical. Keyed by scenario id.
//   ROOMS[id] = { look, layout, walls, floor(x, y), rugs, vault, logo, windowFrame, whiteboard(ctx, KIT, wb),
//                 decor(ctx, KIT, info), props: { int_name: [w, h, draw(ctx, KIT)] } }
//   VIEWS[id] = { facade, accent, window(ctx, KIT, glass), backdrop(ctx, KIT, env), grounds(ctx, KIT, env),
//                 front(ctx, KIT, env), mark(ctx, KIT, x, y), sideProps, street }
import { CITY_ROOMS } from './city.js';
import { PARK_ROOMS } from './park.js';
import { CITY_VIEWS, PARK_VIEWS } from './views.js';

export const ROOMS = { ...CITY_ROOMS, ...PARK_ROOMS };
export const VIEWS = { ...CITY_VIEWS, ...PARK_VIEWS };
