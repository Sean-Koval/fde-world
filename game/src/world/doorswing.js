// A building's front door opening and closing. The leaves are the door as the building's own picture has it, cut out and
// swung back on their hinges over the lit room behind: two leaves where the picture has a pair, one where it has one.
//   const d = doorSwing(scene, lot)     once per lot, the first time its door moves
//   d.open(ms) / d.close(ms, delay)     from wherever the leaves are now
import { BLD } from './bld3d-meta.js';
import { ART } from './bld3d.js';
import { artCanvas, addArt } from './density.js';
import { world } from './state.js';

const ONE_LEAF = new Set(['co_northfield']); // one wide glass door, much the same from both sides
const AJAR = 0.14; // how wide a leaf still looks when it stands open, edge on

// The same colour, in the sun or in an awning's shade?
const alike = (d, a, b) => {
  const u = d[a] + d[a + 1] + d[a + 2] + 30, v = d[b] + d[b + 1] + d[b + 2] + 30;
  return Math.abs(d[a] / u - d[b] / v) + Math.abs(d[a + 1] / u - d[b + 1] / v) + Math.abs(d[a + 2] / u - d[b + 2] / v) < 0.16;
};
// Is the picture of a door (art px) the same from the left as from the right? Then it is a pair of leaves.
export function isPair(data, w, h) {
  let same = 0, n = 0;
  for (let y = 2; y < h - 2; y += 2) for (let x = 1; x < w >> 1; x++) { n++; if (alike(data, (y * w + x) * 4, (y * w + w - 1 - x) * 4)) same++; }
  return n > 0 && same / n > 0.6;
}
// How many rows (art px) at the top of a doorway's picture are not the door: an awning or a lintel hangs over it there.
// A row belongs to the door when most of it matches the same columns half way down.
export function coveredRows(data, w, h) {
  let top = 0;
  for (let y = 0; y < h * 0.45; y++) { let n = 0; for (let x = 0; x < w; x++) for (let k = 0.5; k < 0.75; k += 0.08) if (alike(data, (y * w + x) * 4, (Math.floor(h * k) * w + x) * 4)) { n++; break; } if (n < w * 0.55) top = y + 1; }
  return top + (top & 1);
}
function pictures(scene, lot) {
  const T = scene.textures, id = `door_${lot.art}`, op = lot.opening, w = Math.round(op.w); let h = Math.round(op.h); const h0 = h;
  if (!T.exists(id + '_in')) {
    const m = BLD[lot.art], f = m?.frames['day:main']; if (!f) return null;
    const src = T.get('bld_' + m.atlas), pic = src.customData.big || src.getSourceImage();
    const [c, ctx] = artCanvas(w, h); ctx.drawImage(pic, f[0] - f[4] + (op.x - lot.left) * ART, f[1] - f[5] + (op.y - lot.top) * ART, w * ART, h * ART, 0, 0, w * ART, h * ART);
    const up = coveredRows(ctx.getImageData(0, 0, w * ART, h * ART).data, w * ART, h * ART); { const [k, kx] = artCanvas(w, h - up / ART); kx.drawImage(c, 0, -up); ctx.canvas.width = k.width; ctx.canvas.height = k.height; ctx.drawImage(k, 0, 0); h -= up / ART; }
    const pair = !ONE_LEAF.has(lot.art) && isPair(ctx.getImageData(0, 0, w * ART, h * ART).data, w * ART, h * ART), half = w / 2;
    for (const [k, x, lw] of pair ? [['l', 0, half], ['r', half, half]] : [['l', 0, w]]) {
      const [lc, lx] = artCanvas(lw, h); lx.drawImage(c, x * ART, 0, lw * ART, h * ART, 0, 0, lw * ART, h * ART); addArt(T, `${id}_${k}`, lc);
    }
    // the room behind: warm light, brightest low down in the middle, a strip of floor, the frame's shade round it
    const [r, g] = artCanvas(w, h), W = w * ART, H = h * ART, P = (col, a, x, y, pw, ph) => { g.globalAlpha = a; g.fillStyle = col; g.fillRect(x, y, pw, ph); };
    P('#2b2030', 1, 0, 0, W, H); P('#4a3238', 1, 4, 4, W - 8, H - 8);                                  // the hall, darker toward the frame
    for (const [a, x, y] of [['#8a5a3e', 7, 12], ['#c08450', 9, 20], ['#e8b06c', 11, 28]]) if (W - x * 2 > 3 && H - y > 8) P(a, 0.75, x, y, W - x * 2, H - y - 7);   // light from further in
    P('#ffe0a0', 1, W / 2 - 3, 7, 6, 2); P('#ffcf80', 0.35, W / 2 - 5, 5, 10, 7);                          // a lamp on the ceiling
    for (let y = 0; y < 7; y++) P(y < 2 ? '#8a5c40' : y < 5 ? '#b07a50' : '#d09a64', 1, Math.max(0, 5 - y), H - 7 + y, W - 2 * Math.max(0, 5 - y), 1);  // the floor running in
    P('#120c18', 0.6, 0, 0, W, 2); P('#120c18', 0.45, 0, 0, 2, H - 2);
    addArt(T, id + '_in', r);
  }
  return { id, pair: T.exists(id + '_r'), drop: h0 - T.get(id + '_in').source[0].height };
}
export function doorSwing(scene, lot) {
  if (lot.swing) return lot.swing;
  const p = lot.vol ? pictures(scene, lot) : null, op = lot.opening, room = lot.doorFx, leaves = [], y0 = op.y + (p ? p.drop : 0);
  // over every strip of wall the doorway spans (a planter beside a door brings its strip forward), under whoever goes through
  const front = scene.fronts?.find(f => f.x0 === lot.left && f.y0 === lot.top);
  if (front) room.setDepth(Math.max(room.depth, ...front.strips.filter(q => q.x0 < op.x + op.w && q.x1 > op.x).map(q => q.depth + 0.1)));
  if (p) {
    room.setTexture(p.id + '_in').setScale(1).setOrigin(0, 0).setPosition(op.x, y0);
    const leaf = (k, x, o) => leaves.push(scene.add.image(x, y0, `${p.id}_${k}`).setOrigin(o, 0).setDepth(room.depth + 0.01).setVisible(false));
    leaf('l', op.x, 0); if (p.pair) leaf('r', op.x + op.w, 1);
  }
  const s = { k: 0 }; let tween = null;                  // k: 0 shut, 1 open
  const pose = () => {
    const on = s.k > 0.001; room.setVisible(on).setAlpha(leaves.length ? 1 : s.k);
    const c = Math.round(255 - 70 * s.k), tint = (c << 16) | (c << 8) | c; // turned from the light as it swings
    for (const l of leaves) l.setVisible(on).setScale(1 - (1 - AJAR) * s.k, 1).setTint(tint);
  };
  const to = (k, ms, delay, ease) => { tween?.remove(); tween = null; if (world.reducedMotion || !ms) { s.k = k; pose(); return; } tween = scene.tweens.add({ targets: s, k, duration: ms, delay, ease, onUpdate: pose, onComplete: pose }); };
  lot.swing = { leaves, pair: !!p?.pair, get k() { return s.k; },
    open: (ms = 180) => to(1, ms, 0, 'Sine.easeOut'), close: (ms = 280, delay = 0) => to(0, ms, delay, 'Sine.easeInOut'), set: k => { tween?.remove(); s.k = k; pose(); },
    // someone else going through: open, let them pass, shut
    pass: (hold = 420) => { to(1, 200, 0, 'Sine.easeOut'); scene.time.delayedCall(200 + hold, () => { if (scene.state === 'city') to(0, 300, 0, 'Sine.easeInOut'); }); } };
  return lot.swing;
}
