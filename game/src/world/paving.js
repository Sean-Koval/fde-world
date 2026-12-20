// District paving: each district's own setts at the crossings to its doors and in a band along the walking lane in
// front of its buildings (citymap.js builds the list, PAVING has the colours). One canvas, laid just under the street
// art (the rails, the squares and the platforms are drawn over it). docs/CITY_DESIGN.md, "Districts".
import { makeCanvas } from './util.js';
import { PAVING } from './citymap.js';

const T = 16;
// a tile of 4 px setts in a running bond, with a lighter top edge on each sett (light from the upper left)
function setts(ctx, px, py, [stone, joint], alpha) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = joint; ctx.fillRect(px, py, T, T);
  for (let r = 0; r < 4; r++) for (let k = -1; k < 4; k++) {
    const x = px + k * 4 + (r % 2 ? 2 : 0) + 1, y = py + r * 4 + 1;
    const x0 = Math.max(px, x), x1 = Math.min(px + T, x + 3);
    if (x1 <= x0) continue;
    ctx.fillStyle = stone; ctx.fillRect(x0, y, x1 - x0, 3);
    ctx.globalAlpha = alpha * 0.35; ctx.fillStyle = '#ffffff'; ctx.fillRect(x0, y, x1 - x0, 1); ctx.globalAlpha = alpha;
  }
  ctx.globalAlpha = 1;
}

export function drawPaving(city) {
  const { W, H, paving } = city;
  const [cv, ctx] = makeCanvas(W * T, H * T);
  if (!paving) return cv;
  for (const c of paving.crossings) {
    const col = PAVING[c.district]; if (!col) continue;
    for (let y = c.y0; y <= c.y1; y++) for (let x = c.x0; x <= c.x1; x++) setts(ctx, x * T, y * T, col, 0.9);
    // an edge line either side, in the district's accent, so the crossing reads as a way in
    ctx.fillStyle = col[2];
    ctx.fillRect(c.x0 * T, c.y0 * T, 1, (c.y1 - c.y0 + 1) * T); ctx.fillRect((c.x1 + 1) * T - 1, c.y0 * T, 1, (c.y1 - c.y0 + 1) * T);
  }
  for (const f of paving.frontages) {
    const col = PAVING[f.district]; if (!col) continue;
    for (let x = f.x0; x <= f.x1; x++) setts(ctx, x * T, f.y * T, col, 0.55);
    ctx.globalAlpha = 0.7; ctx.fillStyle = col[2]; ctx.fillRect(f.x0 * T, (f.y + 1) * T - 1, (f.x1 - f.x0 + 1) * T, 1); ctx.globalAlpha = 1;
  }
  return cv;
}
