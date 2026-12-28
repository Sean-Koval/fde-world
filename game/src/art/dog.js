// Two dogs of the town, drawn in code at two art pixels a unit: 32 x 27 px a picture, paws on the bottom row but one.
// Side views face right (flip them for left); 'down' and 'up' are seen from the front and from behind.
export const DOG_W = 32, DOG_H = 27;
export const DOGS = {
  // [outline, shade, base, light] for the coat and for the patches
  scruff: { coat: ['#5d5f70', '#b4b6c4', '#dfe0e8', '#fbfaf5'], patch: ['#4a2a1c', '#7d4c2e', '#a76a3e', '#c98d57'], collar: '#b9473f', long: 0, ear: 'flop' },
  bramble: { coat: ['#2f1c14', '#7a4a2a', '#ad6f3c', '#d59a5b'], patch: ['#1d1a24', '#2f2a36', '#46404e', '#625b6c'], collar: '#2c6e66', long: 1, ear: 'up' },
};
export const DOG_FRAMES = ['stand0', 'stand1', 'walk0', 'walk1', 'walk2', 'walk3', 'sit0', 'sit1', 'sniff'];

export function paintDog(data, W, ox, oy, dog, view, frame) {
  const D = DOGS[dog], kind = frame.replace(/\d/, ''), n = +(/\d/.exec(frame)?.[0] || 0);
  const m = new Array(DOG_W * DOG_H).fill(null);
  const dot = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < DOG_W && y < DOG_H) m[y * DOG_W + x] = c; };
  const ell = (cx, cy, rx, ry, ramp, lift = 0) => {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const u = (x - cx) / rx, v = (y - cy) / ry; if (u * u + v * v > 1) continue;
      const l = -0.5 * u - 0.85 * v + lift; dot(x, y, ramp[l > 0.45 ? 3 : l > -0.35 ? 2 : 1]);
    }
  };
  const bar = (x, y, w, h, c) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) dot(x + i, y + j, c); };
  const { coat: C, patch: P } = D, L = D.long, ground = DOG_H - 3, eye = '#1d1a24';
  const wag = kind === 'walk' ? [0, 1, 0, -1][n] : n ? 1 : -1;
  if (view === 'side') {
    const sit = kind === 'sit', bob = kind === 'walk' && n % 2 ? 1 : 0, by = ground - 7 - L + bob;
    if (sit) {
      ell(10, ground - 4, 5, 4.6, C); ell(14.5, ground - 7, 4, 5.4, C); // haunch and an upright chest
      bar(17, ground - 5, 2, 6, C[2]); bar(15, ground - 5, 2, 6, C[1]); bar(8, ground, 6, 1, C[1]);
      for (let i = 0; i < 5; i++) dot(5 - i * 0.8, ground - 2 - i * (0.5 + 0.35 * wag), C[2]), dot(5 - i * 0.8, ground - 1 - i * (0.5 + 0.35 * wag), C[1]);
    } else {
      // far legs first, then the body, then the near legs
      const sw = kind === 'walk' ? [3, 0, -3, 0][n] : 0, up = kind === 'walk' ? [0, 1, 0, 1][n] : 0;
      const leg = (x, s, lift, c) => { for (let j = 0; j < 6 + L; j++) { const k = j / (5 + L); bar(Math.round(x + s * k), by + 2 + j - (k > 0.6 ? lift : 0), 2, 1, c); } };
      leg(9, -sw, up, C[1]); leg(17 + L, sw, 0, C[1]);
      ell(13.5, by, 7.4 + L, 3.6 + L * 0.4, C); ell(18.5 + L, by - 0.4, 3.2, 3.8, C);
      leg(8, sw, 0, C[2]); leg(18 + L, -sw, up, C[2]);
      ell(11, by - 1.2, 3.6 + L, 2.4, P, 0.1);
      const t = kind === 'sniff' ? 0.2 : 0.95 + 0.25 * wag;
      for (let i = 0; i < 6 + L; i++) { const c = i > 3 + L ? C[3] : C[2]; dot(6.6 - L - i * 0.62, by - 2 - i * t, c); dot(6.6 - L - i * 0.62, by - 1 - i * t, C[1]); }
    }
    const hx = sit ? 17.5 : kind === 'sniff' ? 23 + L : 22 + L, hy = sit ? ground - 13 : kind === 'sniff' ? ground - 4 : by - 5;
    ell(hx, hy, 3.8, 3.5, C); ell(hx + 3.8, hy + 1.2, 2.6, 1.7, C);
    bar(hx + 5.4, hy + 0.2, 2, 2, eye); dot(hx + 1.6, hy - 0.8, eye); dot(hx + 1.6, hy + 0.2, eye);
    if (D.ear === 'up') { for (let j = 0; j < 5; j++) bar(hx - 2.6 + j * 0.25, hy - 6 + j, 1 + j * 0.55, 1, P[j < 2 ? 2 : 1]); } else { ell(hx - 1.8, hy + 0.6, 1.7, 3, P); }
    const kx = sit ? 14.5 : hx - 4, ky = sit ? ground - 9 : hy + 3; for (let i = 0; i < 4; i++) dot(kx + i * (sit ? 1.2 : 0.9), ky + (sit ? 0 : i * 0.6), D.collar), dot(kx + i * (sit ? 1.2 : 0.9), ky + 1 + (sit ? 0 : i * 0.6), D.collar);
  } else {
    const front = view === 'down', sit = kind === 'sit', step = kind === 'walk' ? [1, 0, -1, 0][n] : 0, bob = kind === 'walk' && n % 2 ? 1 : 0, cx = 16, by = ground - 7 + bob;
    const tail = () => { for (let i = 0; i < 6; i++) dot(cx + wag * i * 0.7, by - 3 - i, C[i > 3 ? 3 : 2]), dot(cx + 1 + wag * i * 0.7, by - 3 - i, C[1]); };
    if (front && !sit) tail();
    ell(cx, by, 4.4 + L * 0.6, sit ? 5.4 : 4.6, C); if (!front) ell(cx + 0.4, by - 1, 3, 2.6, P, 0.1);
    bar(cx - 4, by + 3 - Math.max(0, step), 3, 5, C[2]); bar(cx + 2, by + 3 - Math.max(0, -step), 3, 5, C[1]);
    if (sit) { ell(cx - 5, ground - 1, 2, 2, C); ell(cx + 5, ground - 1, 2, 2, C, -0.3); }
    const hy = by - (sit ? 8 : 6) + (kind === 'sniff' ? 4 : 0);
    if (front) bar(cx - 3, hy + 4, 7, 2, D.collar);
    ell(cx, hy, 4.2, 3.8, C);
    if (D.ear === 'up') for (const s of [-1, 1]) for (let j = 0; j < 5; j++) bar(cx + s * 3 - (s < 0 ? j * 0.2 : j * 0.3), hy - 7 + j, 1 + j * 0.5, 1, P[j < 2 ? 2 : 1]);
    else { ell(cx - 4.4, hy + 0.2, 1.6, 3, P); ell(cx + 4.4, hy + 0.2, 1.6, 3, P, -0.4); }
    if (front) { ell(cx, hy + 2, 2.2, 1.8, C, 0.5); bar(cx - 1, hy + 1, 2, 1, eye); for (const s of [-2, 2]) { dot(cx + s, hy - 1, eye); dot(cx + s, hy, eye); } if (n && kind !== 'walk') bar(cx - 0.4, hy + 3, 1, 2, '#d9779a'); } else { ell(cx, hy - 0.6, 2.4, 2, P, 0.1); if (!sit) tail(); }
  }
  // its shadow on the ground, thrown a little to the right
  const sh = view === 'side' ? 10 : 7; for (let y = 0; y < 3; y++) for (let x = -sh + y; x <= sh - y; x++) { const px = 16 + x, i = ((oy + ground - 1 + y) * W + ox + px) * 4; if (px >= 0 && px < DOG_W && ground - 1 + y < DOG_H) { data[i] = 29; data[i + 1] = 26; data[i + 2] = 36; data[i + 3] = 62; } }
  // an outline in the coat's own dark, one pixel, round whatever is there
  const at = (x, y) => (x >= 0 && y >= 0 && x < DOG_W && y < DOG_H ? m[y * DOG_W + x] : null), rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
  for (let y = 0; y < DOG_H; y++) for (let x = 0; x < DOG_W; x++) {
    const c = at(x, y) || (at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1) ? C[0] : null); if (!c) continue;
    const i = ((oy + y) * W + ox + x) * 4, [r, g, b] = rgb(c); data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255;
  }
}
