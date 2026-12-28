// A map you can look round: the painting (mapart.js) with names, buttons, your pin and a route on top, that pans, zooms
// and jumps to a place. The World Map sheet and the City Map (M) are both one of these.
//   new MapView(host, { here, focus, list, onPick, onGround })
// Everything you can press is a button with a label; arrow keys move between them by direction, + and - zoom.
import { uiK, rectOf, pointOf } from '../ui/scale.js';
import '../round/worldmap.css';
import { world } from './state.js';
import { currentSeason } from './seasons.js';
import { REGIONS, regionById, outlineOf, smoothPath } from './worldgeo.js';
import { mapPlaces, mapSites, siteBox, DISTRICT_LIST } from './mapdata.js';
import { paintMap, onIcons, stopSize } from './mapart.js';
import { layoutLabels } from './maplabels.js';
import { STATE_TEXT } from './minimap-colors.js';
import { iconsVersion } from './mapicons.js';
import { paintLater, paintsAway } from './painter.js';
import { planRoute } from './maproute.js';
import { freshIds } from './mapnew.js';

const T = 16, esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const FULL = [4, 1, 202, 160]; // what the whole-world view has to show, in tiles
const NAMES = { city: ['The City'], spire: ['The Spire'], works: ['Blueprint', 'Works'], yard: ['Integration', 'Yard'], docks: ['Decomposition', 'Docks'], park: ['Harbor Park'] };
const COMPASS = [57, 151, 4.6];
const painted = new Map(); // the last few paintings, so opening the map again costs nothing
const keep = (key, c) => { if (painted.size > 7) painted.delete(painted.keys().next().value); painted.set(key, c); return c; };
// The whole world, small: painted in the background once the street is up, it lies under a map that is still being painted.
let backdrop = null;
export async function paintAhead(list) {
  if (!paintsAway()) return;
  const S = 5, season = currentSeason(), x0 = FULL[0] - 24, y0 = FULL[1] - 16, c = await paintLater(list, { x0, y0, w: (FULL[2] + 48) * S, h: (FULL[3] + 32) * S, S, season, u: 1, compass: COMPASS });
  if (c) backdrop = [c, x0, y0, S];
}
const pixelFont = () => { try { return getComputedStyle(document.body).getPropertyValue('--pixel').trim() || 'monospace'; } catch (e) { return 'monospace'; } };
let meas = null;
function textW(t, size, bold = true) { meas = meas || document.createElement('canvas').getContext('2d'); meas.font = `${bold ? 'bold ' : ''}${size}px ${pixelFont()}`; return meas.measureText(t).width; }
// A name broken into lines no wider than max (greedy), at most n of them.
export function wrapName(name, max, size, n = 3) {
  const out = []; let cur = '';
  for (const w of name.split(/\s+/)) { const t = cur ? cur + ' ' + w : w; if (cur && textW(t, size) > max && out.length < n - 1) { out.push(cur); cur = w; } else cur = t; }
  if (cur) out.push(cur); return out;
}
// The ways to write a company's name near a building bw pixels wide: broken to its width, on fewer lines, its first word.
export function nameForms(name, short, bw, size, { padX = 5, padY = 3, full = true } = {}) {
  const forms = [], seen = new Set();
  const add = lines => { const k = lines.join('/'); if (seen.has(k)) return; seen.add(k); forms.push({ lines, w: Math.ceil(Math.max(...lines.map(l => textW(l, size)))) + padX * 2, h: lines.length * (size + 2) + padY * 2 }); };
  if (full) for (const m of [bw * 1.12, bw * 0.8, bw * 1.7, 9999]) add(wrapName(name, m, size));
  add([short]); if (full && forms.length > 1 && short !== name) forms.at(-1).brief = true; return forms;
}
export const siteLabel = s => `${s.name}${s.district ? `, ${s.district}, tier ${s.tier}` : ''}${s.state ? `, ${STATE_TEXT[s.state].toLowerCase()}` : ''}${s.co?.verdict ? `, best result ${s.co.verdict}` : ''}`;

// Where you stand on the shared map, in tiles, and which way you face.
export function whereYouAre(here) {
  const r = regionById(here), z = world.zone, inCity = here === 'city' || here === 'park';
  const sc = inCity ? world.city : z && !z.room && !z.floor ? z : null, p = sc?.player;
  if (p && Number.isFinite(p.x) && Number.isFinite(p.y)) return { x: r.x + Math.max(1, Math.min(r.w - 1, p.x / T)), y: r.y + Math.max(1, Math.min(r.h - 1, p.y / T)), facing: sc.facing || 'down' };
  return { x: r.x + r.w / 2, y: r.y + r.h / 2, facing: 'down' };
}

export class MapView {
  constructor(host, { here = 'city', focus = 'world', list = [], lock = false, zoomTo = null, onPick = null, onGround = null, onHover = null, onGo = null, done = null, title = 'Map' } = {}) {
    Object.assign(this, { host, here, list, lock, onPick, onGround, onHover, onGo, done, fresh: freshIds(list), sel: null, route: null, alive: true });
    this.P = mapPlaces(list); this.sites = mapSites(list); this.season = currentSeason();
    host.classList.add('mv'); host.classList.toggle('mv-still', !!world.reducedMotion);
    host.innerHTML = `<div class="mv-cam"><canvas class="mv-base" aria-hidden="true"></canvas><canvas class="mv-near wm-img" aria-hidden="true"></canvas>
      <svg class="mv-svg wm-svg" aria-hidden="true"><g class="wm-regions"></g><g class="mv-tram"></g><g class="mv-lead"></g><g class="mv-route"></g></svg>
      <div class="mv-layer" role="group" aria-label="${esc(title)}"></div></div>
      <div class="mv-cart" aria-hidden="true"><b>Forward Deployed</b><span>the city and its harbour</span></div>
      <div class="mv-zoom" role="group" aria-label="Zoom"><button type="button" class="ui-btn sm sq" data-z="in" aria-label="Zoom in">+</button><button type="button" class="ui-btn sm sq" data-z="out" aria-label="Zoom out">&minus;</button></div>`;
    const $ = q => host.querySelector(q);
    this.camEl = $('.mv-cam'); this.base = $('.mv-base'); this.near = $('.mv-near'); this.svg = $('.mv-svg'); this.layer = $('.mv-layer'); this.cart = $('.mv-cart');
    this.cam = { x: 105, y: 80, s: 4 }; this.at = { ...this.cam };
    this.focusName = focus;
    if (zoomTo) zoomTo.append($('.mv-zoom'));
    (zoomTo || host).querySelectorAll('[data-z]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); this.zoomBy(b.dataset.z === 'in' ? 1.5 : 1 / 1.5); }));
    this.gestures(); this.keys();
    this.off = onIcons(() => { painted.clear(); if (this.alive) this.settle(); });
    this.ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { if (this.host.clientWidth && (this.host.clientWidth !== this.vw || this.host.clientHeight !== this.vh)) this.focus(this.focusName, true); }) : null;
    this.ro?.observe(host);
    this.focus(focus, true);
  }
  destroy() { this.alive = false; this.off?.(); this.ro?.disconnect(); cancelAnimationFrame(this.anim); clearTimeout(this.wait); }
  // ---------------------------------------------------------------- the camera
  size() { this.vw = this.host.clientWidth || 600; this.vh = this.host.clientHeight || 400; }
  fit([x, y, w, h]) { return { x: x + w / 2, y: y + h / 2, s: Math.min(this.vw / w, this.vh / h) }; }
  boxOf(name) { if (name === 'world') return FULL; const r = regionById(name) || REGIONS[0], top = name === 'park' ? 0 : 1.5; return [r.x - 1.2, r.y - top, r.w + 2.4, r.h + top + (name === 'park' ? -3 : 1)]; }
  get lo() { return this.fit(this.lock ? this.boxOf(this.lock) : FULL).s; }
  get hi() { return Math.max(this.lo * 2.2, 20); }
  bound(c) { // never past the painted land, and never off the place a City Map shows
    const [x, y, w, h] = this.lock ? this.boxOf(this.lock) : FULL; c.s = Math.max(this.lo, Math.min(this.hi, c.s));
    const mx = this.vw / c.s / 2, my = this.vh / c.s / 2;
    c.x = w <= mx * 2 ? x + w / 2 : Math.max(x + mx, Math.min(x + w - mx, c.x)); c.y = h <= my * 2 ? y + h / 2 : Math.max(y + my, Math.min(y + h - my, c.y)); return c;
  }
  focus(name, now = false) { this.size(); this.focusName = name; this.go(this.bound(this.fit(this.boxOf(name))), now); this.onFocus?.(name); }
  lookAt(x, y, s = this.cam.s) { this.size(); this.focusName = null; this.onFocus?.(null); this.go(this.bound({ x, y, s })); }
  middleOf(site) { const [x, y, w, h] = siteBox(site); return [x + w / 2, y + h / 2]; } // a building's middle, in map tiles
  zoomBy(k, px = this.vw / 2, py = this.vh / 2) { const u = this.cam.x + (px - this.vw / 2) / this.cam.s, v = this.cam.y + (py - this.vh / 2) / this.cam.s, s = Math.max(this.lo, Math.min(this.hi, this.cam.s * k)); this.go(this.bound({ s, x: u - (px - this.vw / 2) / s, y: v - (py - this.vh / 2) / s })); this.named(); }
  named() { const c = this.want || this.cam; this.focusName = c.s <= this.lo * 1.02 ? (this.lock || 'world') : null; this.onFocus?.(this.focusName); }
  go(to, now = false) {
    cancelAnimationFrame(this.anim); this.want = to;
    if (now || world.reducedMotion) { this.cam = { ...to }; this.settle(); return; }
    const from = { ...this.cam }, t0 = performance.now();
    const f = t => { const k = Math.min(1, (t - t0) / 240), e = 1 - Math.pow(1 - k, 3); this.cam = { s: from.s * Math.pow(to.s / from.s, e), x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e }; this.slide(); if (k < 1) this.anim = requestAnimationFrame(f); else { this.cam = { ...to }; this.settle(); } };
    this.anim = requestAnimationFrame(f);
  }
  // while it moves, the last painting is stretched; when it stops, the map is painted again at the new size
  slide() { const a = this.at, c = this.cam, k = c.s / a.s; this.camEl.style.transform = `translate(${(this.vw / 2 * (1 - k) + (a.x - c.x) * c.s).toFixed(2)}px, ${(this.vh / 2 * (1 - k) + (a.y - c.y) * c.s).toFixed(2)}px) scale(${k.toFixed(4)})`; }
  soon(ms = 130) { clearTimeout(this.wait); this.wait = setTimeout(() => this.alive && this.settle(), ms); }
  sx(x) { return (x - this.at.x) * this.at.s + this.vw / 2; }
  sy(y) { return (y - this.at.y) * this.at.s + this.vh / 2; }
  settle() {
    clearTimeout(this.wait); this.size(); this.at = { ...this.bound(this.cam) }; this.cam = { ...this.at }; this.camEl.style.transform = '';
    const { x, y, s } = this.at, dpr = Math.max(1, Math.min(3, (window.devicePixelRatio || 1) * uiK())); let k = 1;
    while (this.vw * this.vh * dpr * dpr / k / k > 1.25e6) k++;
    const q = dpr / k, wide = s <= this.lo * 1.02 ? 0 : 0.14, W = Math.ceil(this.vw * (1 + wide * 2) * q), H = Math.ceil(this.vh * (1 + wide * 2) * q), S = s * q;
    const x0 = Math.round((x - W / S / 2) * S) / S, y0 = Math.round((y - H / S / 2) * S) / S;
    const put = (el, c, bx, by, bs) => { const cs = s / bs; if (el.width !== c.width || el.height !== c.height) { el.width = c.width; el.height = c.height; } el.getContext('2d').drawImage(c, 0, 0); Object.assign(el.style, { left: this.sx(bx) + 'px', top: this.sy(by) + 'px', width: c.width * cs + 'px', height: c.height * cs + 'px' }); };
    const paint = (px, py, w, h, S1) => {
      const key = [this.season, iconsVersion.n, px.toFixed(2), py.toFixed(2), w, h, S1.toFixed(3), this.sites.map(b => (b.state || '-')[0] + (b.stars || '')).join('')].join('|');
      if (painted.has(key)) return painted.get(key);
      const o = { x0: px, y0: py, w, h, S: S1, season: this.season, u: Math.max(1, Math.round(q * Math.min(1.4, S1 / q / 9 + 0.55))), compass: COMPASS }, t = performance.now(), done = () => { world.mapPaintMs = Math.round(performance.now() - t); };
      const here = () => { const c = keep(key, paintMap({ ...o, P: this.P, sites: this.sites })); done(); return c; };
      const away = this.coming === key ? this.away : paintLater(this.list, o); if (!away) return here();
      if (this.coming !== key) { this.coming = key; this.away = away; away.then(c => { done(); if (this.coming === key) this.coming = null; if (c) keep(key, c); else if (this.alive) here(); if (this.alive) this.settle(); }); }
      return null;                                          // on its way: settle() runs again when it comes
    };
    const c = paint(x0, y0, W, H, S);
    if (c) { this.last = [c, x0, y0, S]; put(this.near, c, x0, y0, S); } else { if (this.last) put(this.near, ...this.last); if (!this.whole) this.whole = backdrop; }
    if (!wide && c) { this.whole = [c, x0, y0, S]; this.base.style.display = 'none'; } else if (this.whole) { this.base.style.display = ''; put(this.base, ...this.whole); }
    this.q = q; this.draw();
  }
  // ---------------------------------------------------------------- names, buttons, the pin, the route
  get close() { return this.at.s > (this.lock ? 0 : this.fit(FULL).s * 1.45); } // near enough to name every company
  draw() {
    const had = this.layer.contains(document.activeElement) ? document.activeElement.dataset.key : null;
    const s = this.at.s, sx = v => this.sx(v), sy = v => this.sy(v), box = b => [sx(b[0]), sy(b[1]), b[2] * s, b[3] * s], close = this.close, small = this.vw < 520;
    const inView = ([x, y, w, h], m = 0) => x + w > m && y + h > m && x < this.vw - m && y < this.vh - m;
    // the cartouche: a scroll with the map's title, out at sea
    this.cart.className = 'mv-cart' + (small ? ' small' : ''); this.cart.style.display = close ? 'none' : ''; this.cart.style.left = Math.round(sx(small ? 105 : 93)) + 'px';
    const lead = this.lock || (close ? this.focusName && this.focusName !== 'world' ? this.focusName : (REGIONS.find(r => this.at.x >= r.x && this.at.x < r.x + r.w && this.at.y >= r.y && this.at.y < r.y + r.h) || {}).id : null);
    const over = el => { const a = rectOf(el), b = rectOf(this.host); return a.width ? [a.left - b.left - this.host.clientLeft, a.top - b.top - this.host.clientTop, a.width, a.height] : null; };
    const blocks = [over(this.cart), ...[...this.host.querySelectorAll('.mv-zoom')].map(over)].filter(Boolean), sites = [];
    if (!close) blocks.push([sx(COMPASS[0] - 6), sy(COMPASS[1] - 9), 12 * s, 15 * s]);
    for (const st of this.sites) { const b = box(siteBox(st)); if (inView(b)) { blocks.push(b); sites.push([st, b]); } }
    if (close) { const z = stopSize(s * this.q) / this.q + 2; for (const r of REGIONS) for (const t of this.P[r.id].stops) blocks.push([sx(r.x + t.x + 0.5) - z / 2, sy(r.y + t.y + 0.5) - z / 2, z, z]); }
    const z = small && !close ? 0.7 : 1, me = whereYouAre(this.here), pin = [sx(me.x) - 13 * z, sy(me.y) - 31 * z, 26 * z, (me.facing === 'down' ? 47 : 40) * z]; this.me = me;
    if (inView(pin)) blocks.push(pin);
    // what gets a name at this size
    const items = [], fs = small ? 10 : 11, ps = small ? 11 : 15;
    if (inView(pin)) items.push({ id: 'you', box: pin, prio: 130, must: !small || !close, tight: true, forms: [{ lines: ['You are here'], w: Math.ceil(textW('You are here', fs)) + 10, h: fs + 7 }, { lines: ['You'], w: Math.ceil(textW('You', fs)) + 10, h: fs + 7 }] });
    for (const r of REGIONS) {
      const b = box([r.x, r.y, r.w, r.h]); if (this.lock || !inView(b, 20) || (close && r.id === lead)) continue;
      const v = [Math.max(0, b[0]), Math.max(0, b[1])], vis = [...v, Math.min(this.vw, b[0] + b[2]) - v[0], Math.min(this.vh, b[1] + b[3]) - v[1]]; if (close && vis[2] * vis[3] < b[2] * b[3] * 0.4) continue;
      const mk = lines => ({ lines, w: Math.ceil(Math.max(...lines.map(l => textW(l, ps)))) + (small ? 12 : 20), h: lines.length * (ps + 3) + (small ? 6 : 9) });
      items.push({ id: 'r:' + r.id, box: vis, prio: 100, must: true, inside: true, region: r, forms: [mk([NAMES[r.id].join(' ')]), ...(NAMES[r.id].length > 1 ? [mk(NAMES[r.id])] : [])] });
    }
    if (close) {
      for (const d of DISTRICT_LIST) {
        const bs = sites.filter(([st]) => st.district === d.name).map(([, b]) => b); if (!bs.length) continue;
        const x0 = Math.min(...bs.map(b => b[0])), y0 = Math.min(...bs.map(b => b[1])), x1 = Math.max(...bs.map(b => b[0] + b[2])), y1 = Math.max(...bs.map(b => b[1] + b[3])), z = small ? 8 : 10;
        // over, under or on its own block, or out past the edge of town: anywhere else it would name the wrong streets
        const r = regionById(sites.find(([st]) => st.district === d.name)[0].place), mid = (x0 + x1) / 2 - sx(r.x + r.w / 2), out = small ? Infinity : r.w * s * 0.12;
        items.push({ id: 'd:' + d.name, box: [x0, y0, x1 - x0, y1 - y0], prio: 50, must: !small, inside: true, district: d, near: [x0 - (mid < -out ? 120 : 6), y0 - 34, x1 + (mid > out ? 120 : 6), y1 + 34], forms: [{ lines: [d.name.toUpperCase()], w: Math.ceil(textW(d.name.toUpperCase(), z) + d.name.length * 0.8) + 12, h: z + 6 }] });
      }
    }
    // the squares' names, as cut into their stone, where there is room to spare
    if (close && !small) for (const r of REGIONS) for (const q of this.P[r.id].raw?.squares || []) {
      const b = box([r.x + q.x0, r.y + q.y0, q.x1 - q.x0 + 1, q.y1 - q.y0 + 1]); if (!q.name || !inView(b)) continue;
      items.push({ id: 'q:' + q.name, box: b, prio: 10, inside: true, square: true, near: [b[0], b[1], b[0] + b[2], b[1] + b[3]], forms: [q.name, q.name.replace(' ', '\n')].map(t => t.split('\n')).map(lines => ({ lines, w: Math.ceil(Math.max(...lines.map(l => textW(l, 10)))) + 8, h: lines.length * 11 + 3 })) });
    }
    for (const [st, b] of sites) {
      const on = this.sel === st.id; if (!st.name || !(on || (close ? st.kind !== 'mark' || !small : st.state === 'weekly' || st.co?.open))) continue;
      items.push({ id: st.id, box: b, site: st, prio: on ? 120 : st.co?.open ? 115 : st.state === 'weekly' ? 110 : st.state === 'hq' ? 85 : st.state === 'locked' ? 70 : 80, must: true, tight: close, forms: nameForms(st.name, st.short || st.name, b[2], fs, { full: !small || on || st.state === 'weekly' || !!st.co?.open }) });
    }
    const laid = layoutLabels(items, blocks, [3, 3, this.vw - 6, this.vh - 6], { gap: 2, pad: 2, far: !small }), { dropped } = laid, of = Object.fromEntries(items.map(i => [i.id, i]));
    const placed = laid.placed;
    this.labels = placed; this.dropped = dropped.filter(i => !of[i].square); this.blocks = blocks;
    const at = Object.fromEntries(placed.map(p => [p.id, p]));
    const plate = (p, ox, oy, cls, col) => `<span class="mv-name ${cls}" style="left:${p.x - ox}px;top:${p.y - oy}px;width:${p.w}px;height:${p.h}px${col ? `;--c:${col}` : ''}">${of[p.id].forms[p.form].lines.map(l => `<span>${esc(l)}</span>`).join('')}</span>`;
    const px = v => v.toFixed(1), html = [], reach = !close && sites.length && sites.find(([st]) => st.kind === 'company')?.[1][2] >= 28;
    for (const p of placed) if (of[p.id].square) html.push(plate(p, 0, 0, 'sq'));
    for (const p of placed) if (of[p.id].district) html.push(plate(p, 0, 0, 'dist', of[p.id].district.color));
    for (const r of REGIONS) { const p = at['r:' + r.id]; if (p) html.push(`<button type="button" class="wm-place${this.sel === 'r:' + r.id ? ' sel' : ''}${r.id === this.here ? ' here' : ''}" data-key="r:${r.id}" data-region="${r.id}" aria-label="${esc(r.name)}${r.id === this.here ? ', you are here' : ''}: show what's here" style="left:${p.x}px;top:${p.y}px;width:${p.w}px;height:${p.h}px;--fs:${ps}px">${of[p.id].forms[p.form].lines.map(l => `<span>${esc(l)}</span>`).join('')}${this.done?.[r.id] ? `<i class="wm-bar-i" style="--p:${Math.round(100 * this.done[r.id][0] / this.done[r.id][1])}%"></i>` : ''}</button>`); }
    for (const [st, b] of sites) {
      if (st.kind === 'mark') { const p = at[st.id]; if (p) html.push(plate(p, 0, 0, 'mark')); continue; }
      const run = !!st.co?.open, fresh = this.fresh.has(st.id); if (!close && !reach && !run && !fresh && st.state !== 'weekly' && this.sel !== st.id) continue; // too small to press: the place's own button zooms in
      const p = at[st.id];
      html.push(`<button type="button" class="mv-site st-${st.state}${run ? ' run' : ''}${this.sel === st.id ? ' sel' : ''}" data-key="${esc(st.id)}" data-id="${esc(st.id)}" ${close || this.sel === st.id ? '' : 'tabindex="-1"'} aria-label="${esc(siteLabel(st))}${run ? ', your round is open here' : fresh ? ', new' : ''}" style="left:${px(b[0])}px;top:${px(b[1])}px;width:${px(b[2])}px;height:${px(b[3])}px;--fs:${fs}px"><i></i>${run ? '<em class="mv-tag run"></em>' : fresh ? '<em class="mv-tag new">New</em>' : ''}${p ? plate(p, b[0], b[1], `co st-${st.state}${run ? ' run' : ''}`, st.color) : ''}</button>`);
    }
    if (close) { const z = Math.max(22, stopSize(s * this.q) / this.q + 6); for (const r of REGIONS) for (const t of this.P[r.id].stops) { const x = sx(r.x + t.x + 0.5) - z / 2, y = sy(r.y + t.y + 0.5) - z / 2; if ((!this.lock || r.id === this.lock) && inView([x, y, z, z])) html.push(`<button type="button" class="mv-stop${this.sel === 's:' + t.id ? ' sel' : ''}" data-key="s:${t.id}" data-stop="${t.id}" data-region="${r.id}" aria-label="${esc(t.name)}, tram stop" data-tip="${esc(t.name)}, tram stop" style="left:${px(x)}px;top:${px(y)}px;width:${px(z)}px;height:${px(z)}px"></button>`); } }
    if (inView(pin)) html.push(`<div class="wm-pin f-${me.facing}" aria-hidden="true" style="transform:scale(${z});left:${px(sx(me.x))}px;top:${px(sy(me.y))}px"><i class="wm-pulse"></i><i class="dir"></i><b></b></div>${at.you ? plate(at.you, 0, 0, 'you') : ''}`);
    this.layer.innerHTML = html.join(''); this.layer.style.setProperty('--fs', fs + 'px'); this.layer.style.setProperty('--dz', (small ? 8 : 10) + 'px');
    this.svg.setAttribute('viewBox', `0 0 ${this.vw} ${this.vh}`);
    this.svg.querySelector('.wm-regions').innerHTML = this.lock ? '' : REGIONS.map(r => `<path class="wm-region${this.sel === 'r:' + r.id ? ' sel' : ''}${r.id === this.here ? ' here' : ''}${close && r.id === lead ? ' in' : ''}" data-region="${r.id}" d="${smoothPath(outlineOf(r.id))}" transform="translate(${px(sx(0))} ${px(sy(0))}) scale(${s.toFixed(4)})"/>`).join('');
    this.svg.querySelector('.mv-lead').innerHTML = placed.filter(p => p.leader).map(p => { const [a, b, c, d] = p.leader.map(px); return `<path d="M${a} ${b}L${c} ${d}" class="o"/><path d="M${a} ${b}L${c} ${d}"/><circle cx="${c}" cy="${d}" r="2"/>`; }).join('');
    // the tram, running up and down the line between the city and Harbor Park
    if (!this.line) { try { this.line = planRoute(this.P, 'city', [28, 33], { place: 'park' }).legs.find(l => l.by === 'tram').pts; } catch (e) { this.line = []; } }
    const tz = Math.max(4, s * 0.95); this.svg.querySelector('.mv-tram').innerHTML = world.reducedMotion || !this.line.length ? '' : `<g><rect x="${px(-tz)}" y="${px(-tz * 0.6)}" width="${px(tz * 2)}" height="${px(tz * 1.2)}" rx="1.5"/><path d="M${px(-tz * 0.7)} ${px(-tz * 0.1)}h${px(tz * 1.4)}"/><animateMotion dur="26s" repeatCount="indefinite" keyPoints="0;0;1;1;0" keyTimes="0;.06;.5;.56;1" calcMode="linear" path="M${this.line.map(([x, y]) => px(sx(x)) + ' ' + px(sy(y))).join('L')}"/></g>`;
    this.drawRoute();
    if (had) this.layer.querySelector(`[data-key="${CSS.escape(had)}"]`)?.focus({ preventScroll: true });
  }
  setRoute(r) { this.route = r; this.drawRoute(); }
  pointAt(at) { this.spot = at; this.drawRoute(); } // a ring round a spot with no building of its own: a tram stop, a way out
  drawRoute() {
    const g = this.svg.querySelector('.mv-route'), rt = this.route, spot = this.spot ? `<circle class="spot o" cx="${this.sx(this.spot[0]).toFixed(1)}" cy="${this.sy(this.spot[1]).toFixed(1)}" r="13"/><circle class="spot" cx="${this.sx(this.spot[0]).toFixed(1)}" cy="${this.sy(this.spot[1]).toFixed(1)}" r="13"/>` : '';
    if (!rt) { g.innerHTML = spot; return; }
    const d = pts => 'M' + pts.map(([x, y]) => `${this.sx(x).toFixed(1)} ${this.sy(y).toFixed(1)}`).join('L'), end = rt.legs[rt.legs.length - 1].pts.at(-1);
    g.innerHTML = rt.legs.map(l => `<path class="o" d="${d(l.pts)}"/><path class="${l.by}" d="${d(l.pts)}"/>`).join('')
      + (rt.board ? [rt.board, rt.alight].map(b => `<circle class="stop" cx="${this.sx(b.x).toFixed(1)}" cy="${this.sy(b.y).toFixed(1)}" r="${Math.max(5, this.at.s * 0.8).toFixed(1)}"/>`).join('') : '')
      + `<circle class="end" cx="${this.sx(end[0]).toFixed(1)}" cy="${this.sy(end[1]).toFixed(1)}" r="4.5"/>` + spot;
  }
  select(key) { this.sel = key; this.draw(); }
  // ---------------------------------------------------------------- hands
  gestures() {
    const h = this.host, pts = new Map(); let start = null, moved = false;
    const xy = e => { const r = rectOf(h), [x, y] = pointOf(e); return [x - r.left - h.clientLeft, y - r.top - h.clientTop]; };
    h.addEventListener('pointerdown', e => { if (e.target.closest('.mv-zoom')) return; if (e.button > 0) return; cancelAnimationFrame(this.anim); pts.set(e.pointerId, xy(e)); if (pts.size === 1) moved = false; start = { cam: { ...this.cam }, pts: new Map(pts) }; });
    h.addEventListener('pointermove', e => {
      if (!pts.has(e.pointerId)) return; pts.set(e.pointerId, xy(e));
      const ids = [...pts.keys()], a0 = start.pts.get(ids[0]), a1 = pts.get(ids[0]); if (!a0) return;
      if (ids.length >= 2 && start.pts.get(ids[1])) { // pinch: the spot between the fingers stays between them
        const b0 = start.pts.get(ids[1]), b1 = pts.get(ids[1]), k = Math.hypot(a1[0] - b1[0], a1[1] - b1[1]) / Math.max(8, Math.hypot(a0[0] - b0[0], a0[1] - b0[1]));
        const c = start.cam, m0 = [(a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2], m1 = [(a1[0] + b1[0]) / 2, (a1[1] + b1[1]) / 2], s = Math.max(this.lo, Math.min(this.hi, c.s * k));
        this.cam = this.bound({ s, x: c.x + (m0[0] - this.vw / 2) / c.s - (m1[0] - this.vw / 2) / s, y: c.y + (m0[1] - this.vh / 2) / c.s - (m1[1] - this.vh / 2) / s }); moved = true; this.slide(); return;
      }
      const dx = a1[0] - a0[0], dy = a1[1] - a0[1]; if (!moved && Math.hypot(dx, dy) < 7) return;
      if (!moved) { moved = true; try { h.setPointerCapture(e.pointerId); } catch (err) { /* gone */ } h.classList.add('drag'); }
      this.cam = this.bound({ s: start.cam.s, x: start.cam.x - dx / start.cam.s, y: start.cam.y - dy / start.cam.s }); this.slide();
    });
    const up = e => { if (!pts.delete(e.pointerId)) return; h.classList.remove('drag'); if (pts.size) { start = { cam: { ...this.cam }, pts: new Map(pts) }; return; } if (moved) { this.want = null; this.named(); this.settle(); } };
    h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
    h.addEventListener('wheel', e => { e.preventDefault(); const [x, y] = xy(e), k = Math.exp(-Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode ? 24 : 1))) * 0.0024), c = this.cam, s = Math.max(this.lo, Math.min(this.hi, c.s * k)); cancelAnimationFrame(this.anim); this.want = null;
      this.cam = this.bound({ s, x: c.x + (x - this.vw / 2) * (1 / c.s - 1 / s), y: c.y + (y - this.vh / 2) * (1 / c.s - 1 / s) }); this.slide(); this.named(); this.soon(); }, { passive: false });
    h.addEventListener('click', e => {
      if (moved && e.detail) { moved = false; e.stopPropagation(); return; }
      const b = e.target.closest('[data-id], [data-region]'); if (e.target.closest('.mv-zoom')) return;
      if (b && !(b.classList.contains('in') && this.onGround)) { e.stopPropagation(); if (!b.classList.contains('in')) { if (e.detail > 1 && this.onGo) this.onGo(); else this.onPick?.(b.dataset.id ? { id: b.dataset.id } : b.dataset.stop ? { stop: b.dataset.stop, region: b.dataset.region } : { region: b.dataset.region }); } return; }
      if (this.onGround) { const [x, y] = xy(e); this.onGround(this.at.x + (x - this.vw / 2) / this.at.s, this.at.y + (y - this.vh / 2) / this.at.s); }
    });
    const hover = e => { const b = e.target.closest?.('.mv-site'); const id = b ? b.dataset.id : null; if (id !== this.hov) { this.hov = id; this.onHover?.(id); } };
    h.addEventListener('pointerover', e => { if (e.pointerType !== 'touch') hover(e); }); h.addEventListener('focusin', hover); h.addEventListener('pointerleave', () => { this.hov = null; this.onHover?.(null); });
  }
  keys() {
    this.host.addEventListener('keydown', e => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '+' || e.key === '=') { e.preventDefault(); this.zoomBy(1.5); return; } if (e.key === '-') { e.preventDefault(); this.zoomBy(1 / 1.5); return; }
      if (e.key === 'Enter' || e.key === ' ') { e.stopPropagation(); return; } // the button's own click does the rest
      const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!dir) return;
      e.preventDefault(); e.stopPropagation();
      const mid = b => { const r = b.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, a = document.activeElement?.closest?.('.mv-layer button'), all = [...this.layer.querySelectorAll('button')].filter(b => b !== a); if (!all.length) return;
      if (!a) { (this.layer.querySelector('.sel, .here') || all[0]).focus({ preventScroll: true }); return; }
      const [ax, ay] = mid(a); let best = null, bd = Infinity;
      for (const b of all) { const [x, y] = mid(b), along = (x - ax) * dir[0] + (y - ay) * dir[1], off = Math.abs((x - ax) * dir[1]) + Math.abs((y - ay) * dir[0]); if (along < 4) continue; const d = along + off * 2.2; if (d < bd) { bd = d; best = b; } }
      best?.focus({ preventScroll: true });
    });
  }
}
