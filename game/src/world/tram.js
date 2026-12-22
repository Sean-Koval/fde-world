// The tram: a two-car tram that runs round its loop of rails (citymap.js buildCity -> city.tram), stops at each
// stop for a few seconds and rings a soft bell. It never traps or blocks you: the rails are ordinary paving you
// can walk on, the tram is not solid, it waits while you stand on the rails in front of it (and never moves while
// you are inside its outline, where it turns see-through), and it rings now and then if you keep it waiting.
// When you ride to the other place it leaves the loop at the junction and runs out along the Harbor Park line
// (city.tram.branch) past the map's edge; in the other place it comes in along that place's end of the line.
// Also here: the street art that lies on the paving (rails, the squares' paving, the platforms' edges).
import { makeCanvas } from './util.js';
import { addArt } from './density.js';
import { doorPhase } from './street-detail.js';
import { world } from './state.js';
import { sfx } from '../audio/audio.js';

const T = 16;
const CAR = 32, GAP = 2;          // car length along the rails and the gap between the two cars (px)
const VMAX = 38, ACC = 16, DEC = 34; // px/s, px/s^2
const DWELL = 4.2;                // seconds at a stop
const BODY = CAR * 2 + GAP;       // the whole tram, front to back
const LATERAL = 12;               // how close to the rails' middle counts as "on the rails" (px)

// ------------------------------------------------------------------ art
const C = {
  body: '#efe6cf', bodyD: '#d6c9a8', band: '#2f6f5a', bandL: '#4f9a7e', skirt: '#3b3d4c', roof: '#c9c7d2', roofD: '#9c99a8',
  glass: '#5d93b2', glassL: '#9fd0ea', ink: '#1d1a24', lit: '#ffd77a', steel: '#5f5b66',
};
const rect = (ctx, x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
function outline(ctx, w, h) {
  const img = ctx.getImageData(0, 0, w, h), d = img.data, out = new Uint8ClampedArray(d);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = (y * w + x) * 4; if (d[i + 3] > 0) continue;
    const n = (a, b) => a >= 0 && b >= 0 && a < w && b < h && d[(b * w + a) * 4 + 3] > 128;
    if (n(x - 1, y) || n(x + 1, y) || n(x, y - 1) || n(x, y + 1)) { out[i] = 0x1d; out[i + 1] = 0x1a; out[i + 2] = 0x24; out[i + 3] = 255; }
  }
  ctx.putImageData(new ImageData(out, w, h), 0, 0);
}
const pantograph = (ctx, x, y) => { // a little diamond frame on the roof, touching the (unseen) wire
  rect(ctx, x - 1, y + 5, 3, 1, C.skirt);
  ctx.fillStyle = C.skirt;
  for (let k = 0; k < 4; k++) { ctx.fillRect(x - k, y + 4 - k, 1, 1); ctx.fillRect(x + k, y + 4 - k, 1, 1); }
  rect(ctx, x - 4, y, 9, 1, C.skirt);
};
// Side view, facing right (east). 32 x 26; the bottom row is where it meets the ground.
function drawH(ctx, front, lit) {
  const w = 32, h = 26;
  if (lit) { for (let x = 4; x < 27; x += 6) rect(ctx, x, 11, 4, 4, C.lit); rect(ctx, 28, 11, 2, 4, C.lit); return; }
  ctx.globalAlpha = 0.28; rect(ctx, 2, 23, 28, 3, '#141020'); ctx.globalAlpha = 1;
  rect(ctx, 1, 6, 30, 3, C.roof); rect(ctx, 1, 6, 30, 1, '#e3e1ea'); rect(ctx, 1, 8, 30, 1, C.roofD); // roof
  rect(ctx, 1, 9, 30, 12, C.body); rect(ctx, 1, 9, 30, 1, '#fbf6e8');
  for (let x = 4; x < 27; x += 6) { rect(ctx, x, 11, 4, 4, C.glass); rect(ctx, x, 11, 1, 2, C.glassL); } // windows
  rect(ctx, 28, 10, 3, 6, C.glass); rect(ctx, 29, 10, 1, 2, C.glassL); // the cab's windscreen
  rect(ctx, 1, 16, 30, 3, C.band); rect(ctx, 1, 16, 30, 1, C.bandL);
  rect(ctx, 14, 10, 4, 10, C.bodyD); rect(ctx, 15, 11, 2, 4, C.glass); // door
  rect(ctx, 1, 19, 30, 2, C.skirt);
  rect(ctx, 4, 21, 7, 2, C.ink); rect(ctx, 21, 21, 7, 2, C.ink); // bogies
  rect(ctx, 30, 17, 1, 1, front ? '#fff2c4' : '#d8434a');
  if (front) pantograph(ctx, 15, 0);
  outline(ctx, w, h);
}
// Seen from behind and above, facing down (south): roof on top, the cab's face at the bottom. 20 x 40.
function drawV(ctx, front, lit) {
  const w = 20, h = 40;
  if (lit) { for (let y = 10; y < 28; y += 6) { rect(ctx, 2, y, 1, 4, C.lit); rect(ctx, 17, y, 1, 4, C.lit); } rect(ctx, 5, 31, 10, 3, C.lit); return; }
  ctx.globalAlpha = 0.28; rect(ctx, 2, 36, 16, 3, '#141020'); ctx.globalAlpha = 1;
  rect(ctx, 2, 6, 16, 24, C.body); // sides
  for (let y = 10; y < 28; y += 6) { rect(ctx, 2, y, 1, 4, C.glass); rect(ctx, 17, y, 1, 4, C.glass); }
  rect(ctx, 4, 4, 12, 26, C.roof); rect(ctx, 4, 4, 12, 1, '#e3e1ea'); rect(ctx, 4, 4, 1, 26, '#e3e1ea'); rect(ctx, 15, 4, 1, 26, C.roofD); // roof
  rect(ctx, 2, 30, 16, 8, C.body); rect(ctx, 5, 31, 10, 3, C.glass); rect(ctx, 5, 31, 3, 1, C.glassL); // the cab's face
  rect(ctx, 2, 35, 16, 2, C.band); rect(ctx, 2, 37, 16, 1, C.skirt);
  rect(ctx, 3, 36, 1, 1, front ? '#fff2c4' : '#d8434a'); rect(ctx, 16, 36, 1, 1, front ? '#fff2c4' : '#d8434a');
  if (front) { pantograph(ctx, 10, 9); }
  outline(ctx, w, h);
}
// Draw the tram insets at half-unit resolution over the silhouette. The three
// frames share an origin so doors can slide without moving the carriage.
function carriage(ctx,axis,front,phase) {
  const r=(...args)=>rect(ctx,...args);
  if (axis==='h') {
    for(const x of [4,10,20,25]) {
      r(x,10.5,3,5,'#123748');r(x+.5,11,2,3.5,'#528898');r(x+.5,11,.5,3,'#b2dad5');
    }
    for(const x of [5,9,22,26]) {
      r(x-1,21,2,2.5,'#111d2c');r(x-.5,21.5,1,1,'#a8a8a0');
    }
    r(1,18.5,30,.5,'#f3b847'); r(4,6.5,7,1,'#719097');r(20,6.5,7,1,'#719097');
    r(13,10,6,11,'#142b3b');
    for(const side of [-1,1]) {
      const x=(side===-1?13:16)+side*phase;
      r(x,10,2.5,10,'#18736e');r(x+.5,11,1.5,4,'#89bfc2');r(x+.5,16,1.5,.5,'#ecc171');
    }
    if(phase) {r(14,20,4,1,'#ffd35b');r(14,21,4,.5,'#ffeab6');}
    if(front) {r(22,8,8,2,'#102732');r(23,8.5,1,1,'#edb544');r(25,8.5,4,.5,'#ffdb81');}
  } else {
    for(const x of [2,17]) {
      r(x,15,1,6,'#1f6565');r(x,18-phase,1,phase*2,'#192834');
      if(phase) r(x===2?1:18,16,1,4,'#ffd35b');
    }
    for(const yy of [7,21]) {
      r(7,yy,6,5,'#64757d');r(7,yy,6,.5,'#fbf3d9');
      for(let j=1;j<=4;j++)r(8,yy+j,4,.5,'#a8b7b3');
    }
    r(4,29,12,2,'#173441');r(5,29.5,2,1,'#f2b63d');r(8,29.5,6,.5,'#ffe799');
    r(9.5,31,1,3,'#223448');
  }
}
export function makeTramTextures(scene) {
  const TX = scene.textures;
  for (const [axis, draw, w, h] of [['h', drawH, 32, 26], ['v', drawV, 20, 40]]) for (const front of [true, false]) for (const lit of [false, true]) {
    const key = `tram_${axis}_${front ? 'front' : 'rear'}${lit ? '_lit' : ''}`;
    if (TX.exists(key)) continue;
    const [base, b] = makeCanvas(w,h);
    draw(b, front, lit);
    if (lit) { TX.addCanvas(key,base); continue; }
    const [c,ctx] = makeCanvas(w*6,h*2);
    ctx.scale(2,2);
    for(let i=0;i<3;i++) {
      ctx.drawImage(base,0,0); carriage(ctx,axis,front,i); ctx.translate(w,0);
    }
    const tex=addArt(TX,key,c,2);
    for(let i=0;i<3;i++) tex.add(i,0,i*w,0,w,h);
  }
}

// The paving details: rails (with the curve at each corner), the squares' paving rings and mosaics, and the
// tactile edge of each tram platform. One canvas, laid just above the ground tiles.
export function drawStreetArt(city) {
  const { W, H } = city;
  const [cv, ctx] = makeCanvas(W * T, H * T);
  const railSet = new Set(city.tram.rails.map(([x, y]) => y * W + x));
  const isRail = (x, y) => railSet.has(y * W + x);
  // squares: a ring of granite setts round the middle, and the feature's own paving
  for (const s of city.squares) {
    const cx = (s.fx + 0.5) * T, cy = (s.fy + 0.5) * T;
    const x0 = s.c * T, y0 = s.r * T, sz = 3 * T;
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, sz, sz); ctx.clip();
    if (s.feature === 'mosaic') {
      const cols = ['#c86b3c', '#e9dcb8', '#2f6f5a', '#e9dcb8'];
      for (let k = 0; k < 16; k++) { // a compass rose
        const a0 = (k / 16) * Math.PI * 2, a1 = ((k + 1) / 16) * Math.PI * 2, rr = k % 2 ? 13 : 19;
        ctx.fillStyle = cols[k % 4]; ctx.globalAlpha = 0.85;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a0) * rr, cy + Math.sin(a0) * rr); ctx.lineTo(cx + Math.cos(a1) * rr, cy + Math.sin(a1) * rr); ctx.closePath(); ctx.fill();
      }
      ctx.globalAlpha = 1; ctx.strokeStyle = '#8a7656'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 21, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = '#f2c14e'; ctx.fillRect(cx - 1, cy - 1, 3, 3);
    } else {
      const r = s.feature === 'fountain' ? 23 : 15;
      // a round seat under the tree is seen from the side, so its gravel bed is an oval of the seat's own shape
      // (a round bed would show round the seat as a ring floating on the paving); a lone tree keeps the round bed
      const seat = s.feature === 'tree_ring' && (city.props || []).some(p => p.name === 'tree_seat' && Math.abs(p.x - cx) < 12 && Math.abs(p.y - 8 - cy) < 12);
      if (seat) {
        ctx.globalAlpha = 0.5; ctx.fillStyle = '#a88e66'; ctx.beginPath(); ctx.ellipse(cx, cy + 1, 24, 10, 0, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 1;
      } else {
        ctx.globalAlpha = 0.55; ctx.fillStyle = '#a88e66'; ctx.beginPath(); ctx.arc(cx, cy, r + 3, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.9; ctx.fillStyle = '#c9b38a'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
        ctx.globalAlpha = 0.5; ctx.strokeStyle = '#8a7656'; ctx.lineWidth = 1;
        for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6)); ctx.lineTo(cx + Math.cos(a) * (r + 3), cy + Math.sin(a) * (r + 3)); ctx.stroke(); }
        ctx.globalAlpha = 1;
        if (s.feature === 'tree_ring') { ctx.fillStyle = '#5a3c2a'; ctx.beginPath(); ctx.arc(cx, cy + 4, 7, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#4f9446'; ctx.beginPath(); ctx.arc(cx, cy + 4, 5, 0, Math.PI * 2); ctx.fill(); }
      }
    }
    ctx.restore();
    // a granite edge round the square's middle
    ctx.fillStyle = 'rgba(120,104,84,0.45)';
    ctx.fillRect(x0, y0, sz, 1); ctx.fillRect(x0, y0 + sz - 1, sz, 1); ctx.fillRect(x0, y0, 1, sz); ctx.fillRect(x0 + sz - 1, y0, 1, sz);
  }
  // platforms: a pale edge with a yellow tactile strip on the rails' side
  for (const s of city.tramStops) {
    const p = s.platform;
    for (let y = p.y0; y <= p.y1; y++) for (let x = p.x0; x <= p.x1; x++) {
      ctx.fillStyle = 'rgba(244,241,232,0.35)'; ctx.fillRect(x * T, y * T, T, T);
      ctx.fillStyle = '#e8c45a';
      if (s.axis === 'h') { const yy = s.side > 0 ? y * T + 13 : y * T + 1; for (let k = 1; k < T; k += 3) ctx.fillRect(x * T + k, yy, 2, 2); }
      else { const xx = s.side > 0 ? x * T + 13 : x * T + 1; for (let k = 1; k < T; k += 3) ctx.fillRect(xx, y * T + k, 2, 2); }
    }
  }
  // the tram's own cutting at a map's edge (world/edges.js): yellow hatching on the setts and a low fence either
  // side, so it reads as no way through on foot
  for (const [x, y] of city.tram.cut || []) {
    const px = x * T, py = y * T, vert = isRail(x, y - 1) || isRail(x, y + 1);
    ctx.save(); ctx.beginPath(); ctx.rect(px, py, T, T); ctx.clip();
    ctx.fillStyle = 'rgba(232,196,90,0.55)';
    for (let k = -T; k < T * 2; k += 6) { ctx.beginPath(); ctx.moveTo(px + k, py); ctx.lineTo(px + k + 3, py); ctx.lineTo(px + k + 3 - T, py + T); ctx.lineTo(px + k - T, py + T); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    ctx.fillStyle = '#3b3d4c';
    if (vert) { ctx.fillRect(px, py, 2, T); ctx.fillRect(px + T - 2, py, 2, T); ctx.fillStyle = '#c9c6d2'; ctx.fillRect(px, py + 2, 2, 2); ctx.fillRect(px + T - 2, py + 2, 2, 2); }
    else { ctx.fillRect(px, py, T, 2); ctx.fillRect(px, py + T - 2, T, 2); ctx.fillStyle = '#c9c6d2'; ctx.fillRect(px + 2, py, 2, 2); ctx.fillRect(px + 2, py + T - 2, 2, 2); }
  }
  // rails: a darker bed of setts with two grooved rails; corners curve
  for (const [x, y] of city.tram.rails) {
    const n = isRail(x, y - 1), s = isRail(x, y + 1), e = isRail(x + 1, y), w = isRail(x - 1, y);
    const px = x * T, py = y * T;
    ctx.fillStyle = 'rgba(70,62,78,0.16)';
    const vert = (n || s) && !(e || w), hor = (e || w) && !(n || s);
    if (hor) ctx.fillRect(px, py + 2, T, 12); else if (vert) ctx.fillRect(px + 2, py, 12, T); else ctx.fillRect(px + 2, py + 2, 12, 12);
    const line = (x0, y0, x1, y1) => { ctx.fillStyle = '#5f5b66'; ctx.fillRect(x0, y0, x1 - x0 || 2, y1 - y0 || 2); };
    if (hor) { for (const o of [4, 10]) { ctx.fillStyle = '#5f5b66'; ctx.fillRect(px, py + o, T, 2); ctx.fillStyle = '#c9c6d2'; ctx.fillRect(px, py + o, T, 1); } }
    else if (vert) { for (const o of [4, 10]) { ctx.fillStyle = '#5f5b66'; ctx.fillRect(px + o, py, 2, T); ctx.fillStyle = '#c9c6d2'; ctx.fillRect(px + o, py, 1, T); } }
    else {
      // A corner: arcs centred on the tile corner between the two directions the rails leave by. At a junction
      // (three ways out) the straight runs right through and a curve joins it to each side branch.
      if (n && s) for (const o of [4, 10]) { ctx.fillStyle = '#5f5b66'; ctx.fillRect(px + o, py, 2, T); ctx.fillStyle = '#c9c6d2'; ctx.fillRect(px + o, py, 1, T); }
      if (e && w) for (const o of [4, 10]) { ctx.fillStyle = '#5f5b66'; ctx.fillRect(px, py + o, T, 2); ctx.fillStyle = '#c9c6d2'; ctx.fillRect(px, py + o, T, 1); }
      for (const [ve, vs] of [[true, true], [true, false], [false, true], [false, false]]) {
        const hasH = ve ? e : w, hasV = vs ? s : n;
        if (!hasH || !hasV) continue;
        const ax = px + (ve ? T : 0), ay = py + (vs ? T : 0);
        const a0 = Math.atan2(py + T / 2 - ay, px + T / 2 - ax);
        for (const rr of [12, 5]) { ctx.strokeStyle = '#5f5b66'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ax, ay, rr, a0 - Math.PI / 4, a0 + Math.PI / 4); ctx.stroke(); }
      }
      void line;
    }
  }
  return cv;
}

// ------------------------------------------------------------------ the tram itself
// An open line of corner points (px) as segments, and the point `u` px along it (clamped to its ends).
function makePoly(pts) {
  const segs = []; let L = 0;
  for (let i = 0; i + 1 < pts.length; i++) {
    const a = pts[i], b = pts[i + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.01) continue;
    segs.push({ a, b, len, s0: L, axis: Math.abs(b[1] - a[1]) < 0.01 ? 'h' : 'v', dx: Math.sign(b[0] - a[0]), dy: Math.sign(b[1] - a[1]) });
    L += len;
  }
  return { segs, L };
}
function polyAt(r, u) {
  const segs = r.segs; if (!segs.length) return { x: 0, y: 0, seg: { axis: 'h', dx: 1, dy: 0 } };
  if (u <= 0) { const g = segs[0]; return { x: g.a[0] + g.dx * u, y: g.a[1] + g.dy * u, seg: g }; }
  for (const g of segs) if (u <= g.s0 + g.len) { const t = u - g.s0; return { x: g.a[0] + g.dx * t, y: g.a[1] + g.dy * t, seg: g }; }
  const g = segs[segs.length - 1], t = u - g.s0; return { x: g.a[0] + g.dx * t, y: g.a[1] + g.dy * t, seg: g };
}
export class Tram {
  constructor(scene, city, { nightDepth = 9000 } = {}) {
    this.scene = scene; this.city = city;
    makeTramTextures(scene);
    const pts = city.tram.path;
    this.segs = []; let L = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      this.segs.push({ a, b, len, s0: L, axis: a[1] === b[1] ? 'h' : 'v', dx: Math.sign(b[0] - a[0]), dy: Math.sign(b[1] - a[1]) });
      L += len;
    }
    this.L = L;
    this.stops = city.tram.stops.map(st => ({ ...st, s: this.project(st.rail.x, st.rail.y).s }));
    this.stops.sort((a, b) => a.s - b.s);
    // start standing at the first stop
    this.next = 0; this.s = this.wrap(this.stops[0].s + BODY / 2); this.v = 0; this.dwell = 1.5; this.stopped = this.stops[0].id;
    this.cars = [true, false].map(front => {
      const s = scene.add.image(0, 0, 'tram_h_front');
      const lit = scene.add.image(0, 0, 'tram_h_front_lit').setBlendMode('ADD').setDepth(nightDepth + 1).setAlpha(0);
      return { front, s, lit };
    });
    this.glow = scene.add.image(0, 0, 'fx_glow').setBlendMode('ADD').setScale(0.45).setAlpha(0).setDepth(nightDepth + 1);
    this.heldFor = 0; this.bellCool = 0; this.pedWait = 0; this.pedIgnore = 0; this.laps = 0; this.visits = [];
    this.place();
  }
  wrap(s) { return ((s % this.L) + this.L) % this.L; }
  pointAt(s) {
    s = this.wrap(s);
    for (const g of this.segs) if (s <= g.s0 + g.len) { const t = s - g.s0; return { x: g.a[0] + g.dx * t, y: g.a[1] + g.dy * t, seg: g }; }
    const g = this.segs[0]; return { x: g.a[0], y: g.a[1], seg: g };
  }
  // the nearest point on the loop to (x, y): its distance along the loop and how far off to the side it is
  project(x, y) {
    let best = null;
    for (const g of this.segs) {
      const t = Math.max(0, Math.min(g.len, (x - g.a[0]) * g.dx + (y - g.a[1]) * g.dy));
      const px = g.a[0] + g.dx * t, py = g.a[1] + g.dy * t, d = Math.hypot(x - px, y - py);
      if (!best || d < best.d) best = { s: g.s0 + t, d };
    }
    return best;
  }
  // where something at (x, y) is relative to the tram's front: > 0 ahead, < 0 behind; null when off the rails
  relative(x, y) {
    const p = this.project(x, y); if (p.d > LATERAL) return null;
    let r = this.wrap(p.s - this.s); if (r > this.L / 2) r -= this.L;
    return r;
  }
  // A point `back` px behind the tram's leading end: on the loop, or on the line while it runs off or on it.
  at(back) { return this.run ? polyAt(this.run, this.run.u - back) : this.pointAt(this.s - back); }
  place() {
    const dark = world.darkness || 0;
    this.cars.forEach((c, i) => {
      const at = this.at(CAR / 2 + i * (CAR + GAP)), g = at.seg;
      const key = `tram_${g.axis}_${c.front ? 'front' : 'rear'}`;
      if (c.s.texture.key !== key) { c.s.setTexture(key); c.lit.setTexture(key + '_lit'); }
      const phase=doorPhase(this.stopped,this.dwell);
      if(c.s.frame.name!==phase) c.s.setFrame(phase);
      if (g.axis === 'h') { c.s.setOrigin(0.5, 1).setPosition(Math.round(at.x), Math.round(at.y + 6)).setFlip(g.dx < 0, false); }
      else { c.s.setOrigin(0.5, 0.6).setPosition(Math.round(at.x), Math.round(at.y)).setFlip(false, g.dy < 0); }
      c.lit.setOrigin(c.s.originX, c.s.originY).setPosition(c.s.x, c.s.y).setFlip(c.s.flipX, c.s.flipY).setAlpha(dark > 0.25 ? Math.min(0.9, dark * 1.15) : 0);
      c.s.setDepth(g.axis === 'h' ? at.y + 6 : at.y + 14);
    });
    const f = this.at(0), g = f.seg;
    if (dark > 0.3) this.glow.setVisible(true).setPosition(f.x + g.dx * 3, f.y + g.dy * 8 - (g.axis === 'h' ? 2 : 0)).setAlpha(Math.min(0.8, dark));
    else this.glow.setVisible(false);
  }
  bell(player, vol = 1) {
    const d = Math.hypot(player.x - this.pointAt(this.s - BODY / 2).x, player.y - this.pointAt(this.s - BODY / 2).y);
    if (d < 360) sfx('bell', { vol: vol * (1 - d / 420) });
  }
  // Stand at a stop, doors open, for a while (arriving somewhere by tram).
  standAt(id, dwell = DWELL) {
    const i = this.stops.findIndex(st => st.id === id); if (i < 0) return;
    this.next = i; this.s = this.wrap(this.stops[i].s + BODY / 2); this.v = 0; this.dwell = dwell; this.stopped = id; this.glide = null;
    this.place();
  }
  // The ride: the tram pulls into a stop over ms milliseconds (slowing as it comes in), then stands there.
  // Settles when it has stopped; skip() lands it at once. Already standing there: settles straight away.
  glideTo(id, ms = 700) {
    const i = this.stops.findIndex(st => st.id === id); if (i < 0) return Promise.resolve();
    const to = this.wrap(this.stops[i].s + BODY / 2);
    if (this.stopped === id && this.dwell > 0) { this.dwell = Math.max(this.dwell, 3); return Promise.resolve(); }
    return new Promise((res) => {
      const from = to - Math.min(110, this.L / 3);
      this.glide = { from, to, t: 0, ms, i, id, res };
      this.s = this.wrap(from);
    });
  }
  skipGlide() { if (this.glide) this.glide.t = this.glide.ms; if (this.run) this.run.t = this.run.ms; }

  // ---------------- the Harbor Park line (city.tram.branch): one network with the other place's loop
  // The loop from distance a to distance b, forwards (dir 1) or backwards (-1), as points with its corners.
  loopPoints(a, b, dir) {
    const d = dir > 0 ? this.wrap(b - a) : this.wrap(a - b);
    const corners = this.segs.map(g => ({ c: g.s0, k: dir > 0 ? this.wrap(g.s0 - a) : this.wrap(a - g.s0) }))
      .filter(o => o.k > 0.5 && o.k < d - 0.5).sort((u, v) => u.k - v.k);
    return [a, ...corners.map(o => o.c), b].map(v => { const p = this.pointAt(v); return [p.x, p.y]; });
  }
  // The way off the loop: from just behind the tram, the short way round to the junction, then out along the
  // branch past the map's edge. Its leading end starts `lead` px along the line.
  lineOut() {
    const b = this.city.tram.branch; if (!b) return null;
    const sj = this.project(...b.junction).s;
    const fwd = this.wrap(sj - this.s), back = this.wrap(this.s - BODY - sj);
    const pts = fwd <= back ? this.loopPoints(this.s - BODY - 8, sj, 1) : this.loopPoints(this.s + 8, sj, -1);
    pts.push(b.edge);
    return { pts, lead: BODY + 8 };
  }
  // The way on: in from past the map's edge along the branch to the junction, then the short way round the loop
  // until the middle of the tram stands at the stop. Its leading end finishes at the line's last point.
  lineIn(id) {
    const b = this.city.tram.branch, st = this.stops.find(x => x.id === id); if (!b || !st) return null;
    const sj = this.project(...b.junction).s;
    const dir = this.wrap(st.s - sj) <= this.wrap(sj - st.s) ? 1 : -1;
    return { pts: [b.edge, ...this.loopPoints(sj, st.s + dir * BODY / 2, dir)] };
  }
  // Run along a line (from lineOut or lineIn) over ms milliseconds of real time; settles at the end.
  // out: leaving (it speeds up and runs off the map); else arriving (it slows into the stop, then stands there).
  runLine(line, { ms = 650, out = true, stop = null } = {}) {
    if (!line) return Promise.resolve();
    ms *= world.tramSlow || 1; // tests slow it down to take pictures of the ride
    return new Promise((res) => {
      const r = makePoly(line.pts);
      r.u0 = out ? line.lead : BODY + 4; r.u1 = out ? r.L + BODY + 24 : r.L;
      Object.assign(r, { u: r.u0, t: 0, ms, out, stop, res });
      this.glide = null; this.v = 0; this.run = r;
      this.cars.forEach(c => c.s.setAlpha(1).setVisible(true));
      this.place();
    });
  }
  update(dt, player, peds) {
    dt = Math.min(dt, 1 / 20);
    if (this.run) {
      if (this.run.done) return; // ran off the map: it stays gone until this place is built again
      const r = this.run, now = performance.now(); r.t = Math.max(r.t, now - (r.t0 ??= now));
      const k = Math.min(1, r.t / r.ms), e = r.out ? k * k : 1 - (1 - k) * (1 - k);
      r.u = r.u0 + (r.u1 - r.u0) * e; this.v = VMAX * (r.out ? 1 + k : 1 - k);
      this.place();
      if (k >= 1) { if (r.out) r.done = true; else { this.run = null; if (r.stop) this.standAt(r.stop, 3); } r.res(); }
      return;
    }
    if (this.glide) {
      const g = this.glide, now = performance.now(); g.t = Math.max(g.t, now - (g.t0 ??= now)); // real time: a slow frame never drags the ride out
      const k = Math.min(1, g.t / g.ms), e = 1 - (1 - k) * (1 - k);
      this.s = this.wrap(g.from + (g.to - g.from) * e); this.v = k < 1 ? VMAX * (1 - k) : 0;
      this.cars.forEach(c => c.s.setAlpha(1));
      if (k >= 1) { this.glide = null; this.next = g.i; this.dwell = 3; this.stopped = g.id; g.res(); }
      this.place();
      return;
    }
    this.bellCool = Math.max(0, this.bellCool - dt);
    const fx = player.x, fy = player.y - 3;
    // the player: inside the tram's outline it never moves; on the rails ahead it stops short and waits
    const rp = this.relative(fx, fy);
    const inside = rp !== null && rp > -BODY - 6 && rp < 8;
    const ahead = rp !== null && rp >= 8 ? rp : null;
    this.cars.forEach(c => c.s.setAlpha(inside ? 0.55 : 1));
    // people on the street: the tram waits for them a moment too, then edges on (they always step off)
    let pedAhead = null;
    if (this.pedIgnore > 0) this.pedIgnore -= dt;
    else for (const p of peds?.list || []) { if (p.away) continue; const r = this.relative(p.s.x, p.s.y - 4); if (r !== null && r > -4 && (pedAhead === null || r < pedAhead)) pedAhead = r; }
    let target = VMAX;
    if (this.dwell > 0) {
      this.dwell -= dt; target = 0;
      if (this.dwell <= 0) { this.next = (this.next + 1) % this.stops.length; this.stopped = null; }
    } else {
      const st = this.stops[this.next];
      const toStop = this.wrap(st.s + BODY / 2 - this.s);
      target = Math.min(target, Math.sqrt(2 * DEC * Math.max(0, toStop)) + 2);
      if (toStop < 1.5 || (toStop > this.L - 4)) {
        this.s = this.wrap(st.s + BODY / 2); this.v = 0; this.dwell = DWELL; this.stopped = st.id;
        this.visits.push(st.id); if (st.id === this.stops[0].id) this.laps++;
        this.bell(player, 0.8);
      }
    }
    const room = (r) => Math.max(0, r - 14);
    let byPlayer = false;
    if (inside) { target = 0; this.v = 0; byPlayer = true; }
    else if (ahead !== null && ahead < 90) { const lim = Math.sqrt(2 * DEC * room(ahead)); if (lim < target) { target = lim < 3 ? 0 : lim; byPlayer = target === 0; } }
    if (pedAhead !== null && pedAhead < 60) {
      const lim = Math.sqrt(2 * DEC * room(pedAhead));
      if (lim < target) { target = lim < 3 ? 0 : lim; this.pedWait += dt; if (this.pedWait > 2.5) { this.pedIgnore = 2; this.pedWait = 0; } }
    } else this.pedWait = 0;
    // kept waiting by the player: a soft ring now and then
    if (byPlayer && this.dwell <= 0) { this.heldFor += dt; if (this.heldFor > 2.5 && this.bellCool <= 0) { this.bell(player, 1); this.bellCool = 6; } }
    else this.heldFor = 0;
    if (target < this.v) this.v = Math.max(target, this.v - DEC * 1.6 * dt); else this.v = Math.min(target, this.v + ACC * dt);
    if (inside) this.v = 0;
    this.s = this.wrap(this.s + this.v * dt);
    this.place();
  }
  // every sprite the tram draws (for tests that hide moving things)
  parts() { return [...this.cars.flatMap(c => [c.s, c.lit]), this.glow]; }
}

// ------------------------------------------------------------------ a tram passing through a zone
// The Harbor Park line where it crosses a zone (the Docks: world/docksline.js) is an open line, not a loop. Every
// so often a tram runs its length, one way and then the other, ringing as it comes in. Like the loop's tram it is
// not solid: it stops short and waits while the player stands on the rails ahead, and never moves while the player
// is inside its outline (where it turns see-through).
export class PassingTram {
  constructor(scene, pts, { nightDepth = 9000, every = 22, first = 3 } = {}) {
    makeTramTextures(scene);
    this.scene = scene; this.lines = [makePoly(pts), makePoly([...pts].reverse())];
    this.every = every; this.wait = first; this.run = null; this.next = 0; this.u = 0; this.v = 0; this.passes = 0; this.heldFor = 0;
    this.cars = [true, false].map(front => ({
      front,
      s: scene.add.image(-999, -999, 'tram_h_front').setVisible(false),
      lit: scene.add.image(-999, -999, 'tram_h_front_lit').setBlendMode('ADD').setDepth(nightDepth + 1).setAlpha(0).setVisible(false),
    }));
  }
  at(back) { return polyAt(this.run, this.u - back); }
  // where (x, y) is along the running line, if it is on the rails: px from the line's start, else null
  along(x, y) {
    let best = null;
    for (const g of this.run.segs) {
      const t = Math.max(0, Math.min(g.len, (x - g.a[0]) * g.dx + (y - g.a[1]) * g.dy));
      const d = Math.hypot(x - (g.a[0] + g.dx * t), y - (g.a[1] + g.dy * t));
      if (!best || d < best.d) best = { s: g.s0 + t, d };
    }
    return best && best.d <= LATERAL ? best.s : null;
  }
  show(on) { this.cars.forEach(c => { c.s.setVisible(on); c.lit.setVisible(on); }); }
  place() {
    const dark = world.darkness || 0;
    this.cars.forEach((c, i) => {
      const at = this.at(CAR / 2 + i * (CAR + GAP)), g = at.seg;
      const key = `tram_${g.axis}_${c.front ? 'front' : 'rear'}`;
      if (c.s.texture.key !== key) { c.s.setTexture(key); c.lit.setTexture(key + '_lit'); }
      if (g.axis === 'h') c.s.setOrigin(0.5, 1).setPosition(Math.round(at.x), Math.round(at.y + 6)).setFlip(g.dx < 0, false);
      else c.s.setOrigin(0.5, 0.6).setPosition(Math.round(at.x), Math.round(at.y)).setFlip(false, g.dy < 0);
      c.lit.setOrigin(c.s.originX, c.s.originY).setPosition(c.s.x, c.s.y).setFlip(c.s.flipX, c.s.flipY).setAlpha(dark > 0.25 ? Math.min(0.9, dark * 1.15) : 0);
      c.s.setDepth(g.axis === 'h' ? at.y + 6 : at.y + 14);
    });
  }
  start() {
    this.run = this.lines[this.next]; this.next = 1 - this.next; this.u = 0; this.v = VMAX; this.heldFor = 0;
    this.show(true); this.place();
  }
  update(dt, player) {
    dt = Math.min(dt, 1 / 20);
    if (!this.run) { this.wait -= dt; if (this.wait <= 0) this.start(); return; }
    let target = VMAX * 1.3;
    const r = player ? this.along(player.x, player.y - 3) : null, rel = r === null ? null : r - this.u;
    const inside = rel !== null && rel > -BODY - 6 && rel < 8;
    this.cars.forEach(c => c.s.setAlpha(inside ? 0.55 : 1));
    if (inside) target = 0;
    else if (rel !== null && rel >= 8 && rel < 90) { const lim = Math.sqrt(2 * DEC * Math.max(0, rel - 14)); if (lim < target) target = lim < 3 ? 0 : lim; }
    if (target === 0) { this.heldFor += dt; if (this.heldFor > 2.5 && player) { const f = this.at(0); if (Math.hypot(player.x - f.x, player.y - f.y) < 300) sfx('bell', { vol: 0.6 }); this.heldFor = -3.5; } }
    else this.heldFor = 0;
    if (target < this.v) this.v = Math.max(target, this.v - DEC * 1.6 * dt); else this.v = Math.min(target, this.v + ACC * dt);
    if (inside) this.v = 0;
    const was = this.u;
    this.u += this.v * dt;
    if (was < BODY + 40 && this.u >= BODY + 40 && player) { const f = this.at(0); if (Math.hypot(player.x - f.x, player.y - f.y) < 360) sfx('bell', { vol: 0.5 }); }
    if (this.u - BODY > this.run.L) { this.run = null; this.show(false); this.wait = this.every; this.passes++; return; }
    this.place();
  }
  parts() { return this.cars.flatMap(c => [c.s, c.lit]); }
}
