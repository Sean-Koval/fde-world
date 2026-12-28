// The small maps in the corner: the same painting as the World Map and the City Map (mapart.js), a few pixels a tile,
// with the names of the places you can walk into now, big enough to read, clear of the buildings and each other
// (maplabels.js). A place that isn't open yet stands grey and unnamed; the City Map (M) names them all.
import { listCompanies } from '../core/progress.js';
import { currentSeason } from './seasons.js';
import { regionById } from './worldgeo.js';
import { mapPlaces, mapSites, siteBox } from './mapdata.js';
import { paintMap } from './mapart.js';
import { layoutLabels } from './maplabels.js';
import { paintLater } from './painter.js';
import { STATE_COLOR } from './minimap-colors.js';

const SANS = "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif";
// One place's painting at S pixels a tile (u: badge size, 0 for none).
export function placeMap(id, S, u = 0) {
  const list = listCompanies(), r = regionById(id), sites = mapSites(list).filter(s => s.place === id);
  return { cv: paintMap({ ...box0(id, S), P: mapPlaces(list), sites, u }), sites, r };
}
const box0 = (id, S) => { const r = regionById(id); return { x0: r.x, y0: r.y, w: Math.round(r.w * S), h: Math.round(r.h * S), S, season: currentSeason() }; };
// The same picture from the worker, on a canvas of its own; null where the page has to paint it itself.
export async function placeMapLater(id, S, u = 0) {
  const list = listCompanies(), bmp = await paintLater(list, { ...box0(id, S), u, only: id }); if (!bmp) return null;
  const cv = document.createElement('canvas'); cv.width = bmp.width; cv.height = bmp.height; cv.getContext('2d').drawImage(bmp, 0, 0); bmp.close();
  return { cv, sites: mapSites(list).filter(s => s.place === id), r: regionById(id) };
}
// cityMini() without holding up the street.
export async function cityMiniLater(id, cw, px, names = true) { return cityMini(id, cw, px, names, await placeMapLater(id, cw / regionById(id).w)); }
// A name plate on a canvas.
function plate(ctx, [x, y, w, h], text, col, size, fill = 'rgba(27,23,38,.9)') {
  ctx.fillStyle = fill; ctx.fillRect(x, y, w, h); ctx.font = `bold ${size}px ${SANS}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = col; ctx.fillText(text, x + w / 2, y + h / 2 + size * 0.06);
}
// The city's or Harbor Park's map, cw canvas pixels wide; px: canvas pixels a CSS pixel; names: draw them.
// Returns { cv, placed, blocks, sites } (the last three for the tests).
export function cityMini(id, cw, px, names = true, map = null) {
  const { cv, sites, r } = map || placeMap(id, cw / regionById(id).w), S = cw / r.w, ctx = cv.getContext('2d'), size = Math.round((cw / px >= 180 ? 10.5 : 8) * px);
  const box = s => { const [x, y, w, h] = siteBox(s); return [(x - r.x) * S, (y - r.y) * S, w * S, h * S]; }, blocks = sites.map(box);
  // nothing written on a doorstep you can use: you, this week's ring and the flag at the end of your way stand there
  // (the top row has no room above, so its names keep the step)
  const steps = sites.map((s, i) => { const [x, y, w, h] = blocks[i]; return s.name && s.state !== 'locked' && y > size * 1.5 ? [x + w * 0.2, y + h, w * 0.6, 11 * px] : null; }).filter(Boolean);
  let placed = [];
  if (names) {
    const rank = { weekly: 9, hq: 8, open: 5, played: 4, learn: 3 };
    const form = (t, f) => { ctx.font = `bold ${f}px ${SANS}`; return { t, f, w: Math.ceil(ctx.measureText(t).width + 3 * px), h: Math.ceil(f + 2 * px) }; };
    const items = sites.filter(s => s.name && rank[s.state]).map(s => ({ id: s.id, s, box: box(s), prio: rank[s.state], tight: true, forms: [form(s.short, size), form(s.short, Math.round(size * 0.86)), ...(s.short.length > 6 ? [form(s.short.slice(0, 5) + '.', Math.round(size * 0.85))] : [])] }));
    placed = layoutLabels(items, [...blocks, ...steps], [px, px, cv.width - 2 * px, cv.height - 2 * px], { gap: px, pad: px * 0.5 }).placed;
    for (const p of placed) { const it = items.find(i => i.id === p.id), f = it.forms[p.form], w = it.s.state === 'weekly'; plate(ctx, [p.x, p.y, p.w, p.h], f.t, w ? '#1b1726' : STATE_COLOR[it.s.state], f.f, w ? STATE_COLOR.weekly : undefined); }
  }
  return { cv, placed, blocks, sites };
}
// The ways out of a side zone: an arrow at the edge and a plate that says where it leads, clear of the buildings.
export function drawExits(ctx, id, exits, S, px) {
  const r = regionById(id), W = ctx.canvas.width, H = ctx.canvas.height, a = 6 * px, size = Math.round(8.5 * px);
  const D = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }, at = exits.map(e => { const [dx, dy] = D[e.edge]; return [Math.max(a, Math.min(W - a, e.x * S - dx * a)), Math.max(a, Math.min(H - a, e.y * S - dy * a))]; });
  const blocks = [...mapSites(listCompanies()).filter(s => s.place === id && s.kind === 'mark').map(siteBox).map(([x, y, w, h]) => [(x - r.x) * S, (y - r.y) * S, w * S, h * S]), ...at.map(([x, y]) => [x - a, y - a, 2 * a, 2 * a]), [0, H - 16 * px, W * 0.52, 16 * px]];
  ctx.font = `bold ${size}px ${SANS}`;
  const items = exits.map((e, i) => ({ id: String(i), box: [at[i][0] - a, at[i][1] - a, 2 * a, 2 * a], must: true, tight: true, forms: [{ w: Math.ceil(ctx.measureText(e.label).width + 5 * px), h: size + Math.round(4 * px) }] }));
  exits.forEach((e, i) => { const [dx, dy] = D[e.edge], [x, y] = at[i]; for (const [k, col] of [[1, '#1b1726'], [0.62, e.tram ? '#7ff0cf' : '#f2c14e']]) { const b = a * k; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x + dx * b, y + dy * b); ctx.lineTo(x - dy * b - dx * b * 0.8, y + dx * b - dy * b * 0.8); ctx.lineTo(x + dy * b - dx * b * 0.8, y - dx * b - dy * b * 0.8); ctx.fill(); } });
  for (const p of layoutLabels(items, blocks, [px, px, W - 2 * px, H - 2 * px], { gap: px, pad: px }).placed) { const e = exits[+p.id]; plate(ctx, [p.x, p.y, p.w, p.h], e.label, e.tram ? '#9ff5dc' : '#ffe2a0', size); }
}
// The way you are walking: a dotted line from your feet to a small flag where it ends. pts: world pixels, k: canvas pixels each.
export function drawWay(ctx, from, pts, k, u) {
  if (!pts?.length) return;
  const all = [[from.x, from.y], ...pts].map(([x, y]) => [x * k, y * k]), dots = [], gap = 5 * u; let left = gap;
  for (let i = 1; i < all.length; i++) { const [ax, ay] = all[i - 1], [bx, by] = all[i], d = Math.hypot(bx - ax, by - ay); for (; left <= d; left += gap) dots.push([ax + (bx - ax) * left / d, ay + (by - ay) * left / d]); left -= d; }
  for (const [r, col] of [[1.9, '#1b1726'], [1.1, '#ffffff']]) { ctx.fillStyle = col; for (const [x, y] of dots) ctx.fillRect(Math.round(x - r * u), Math.round(y - r * u), Math.round(2 * r * u), Math.round(2 * r * u)); }
  const [x, y] = all.at(-1).map(Math.round);
  ctx.fillStyle = '#1b1726'; ctx.fillRect(x - 1.5 * u, y - 10 * u, 3 * u, 11 * u); ctx.fillRect(x - 1.5 * u, y - 11 * u, 9 * u, 7 * u);
  ctx.fillStyle = '#fff'; ctx.fillRect(x - 0.5 * u, y - 9 * u, u, 9 * u); ctx.fillStyle = '#ff7a59'; ctx.fillRect(x + 0.5 * u, y - 10 * u, 6 * u, 5 * u);
}
// You: an arrow the way you face, white with a dark edge; it blinks blue so it is easy to find.
export function drawYou(ctx, x, y, u, facing, t, still) {
  const a = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 }[facing] || 0;
  ctx.save(); ctx.translate(x, y); ctx.rotate(facing ? a : Math.PI);
  for (const [k, col] of [[7, '#1b1726'], [4.8, still || t % 900 < 600 ? '#ffffff' : '#ff7a59']]) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, -k * u); ctx.lineTo(k * 0.8 * u, k * 0.75 * u); ctx.lineTo(0, k * 0.35 * u); ctx.lineTo(-k * 0.8 * u, k * 0.75 * u); ctx.fill(); }
  ctx.restore();
}
