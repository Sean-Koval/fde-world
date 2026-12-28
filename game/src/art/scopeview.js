// The view through the telescope at the end of the long pier: sky, sea and the day's far-off sights (core/scopesights.js),
// drawn in code, crisp pixels, a few bands of colour. paintScope(ctx, { pan, t, now, sights }) draws one frame, SIZE square.
export const SIZE = 192, HORIZON = 98;
const MOOD = {
  day: { sky: ['#5fa9da', '#7cbfe4', '#9ad2ea', '#bfe5ee', '#e2f3ee'], sea: ['#7fc3d8', '#56a6cf', '#3f8abf', '#3474b0', '#2b5f9e'], far: '#8fb9cc', cloud: '#fbf7ef', cloud2: '#d5e8ee', spark: '#e8fbff', ink: '#1b1726' },
  rain: { sky: ['#5d6880', '#6c7890', '#7f8ba0', '#95a1b2', '#adb7c2'], sea: ['#8496a8', '#667f98', '#4f6c89', '#41607f', '#355474'], far: '#7e8ca0', cloud: '#8a94a8', cloud2: '#747f95', spark: '#c4d3de', ink: '#1b1726' },
  night: { sky: ['#0d1433', '#121c44', '#182654', '#203264', '#2b4274'], sea: ['#2a4478', '#1e3768', '#182e5b', '#13264e', '#0e1d42'], far: '#1a2850', cloud: '#22346a', cloud2: '#1c2c5c', spark: '#9fc0ea', ink: '#0a0c1c' },
};
const h = (a, b = 0) => { let n = Math.imul(a + 71, 374761393) + Math.imul(b + 13, 668265263); n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };

// each sight: R(x, y, w, h, colour) in its own pixels, 0 at its middle and at the horizon, down is nearer
const DRAW = {
  light(R, t, M, night) {
    for (const [x, w, y] of [[-22, 44, 0], [-19, 38, -3], [-14, 27, -6], [-9, 18, -9]]) { R(x, y - 1, w, 4, M.ink); R(x + 1, y - 1, w - 2, 3, night ? '#2e3a5e' : '#767c94'); R(x + 1, y - 1, w >> 1, 1, night ? '#445080' : '#c4c7d3'); }
    R(-5, -43, 10, 34, M.ink); R(-4, -42, 8, 32, night ? '#7c86b0' : '#fbf7ef'); for (const y of [-36, -24, -14]) R(-4, y, 8, 5, night ? '#6e3a56' : '#d25a4a'); R(2, -42, 2, 32, night ? '#4e578a' : '#c9cdd8');
    R(-7, -45, 14, 3, M.ink); R(-4, -52, 8, 7, M.ink); R(-5, -55, 10, 3, M.ink); R(-1, -58, 2, 3, M.ink);
    const on = Math.sin(t * 1.3) > -0.2; R(-3, -51, 6, 5, on ? '#ffe9a0' : '#9a8a5c'); if (on && night) { for (let i = 0; i < 26; i++) { R(8 + i * 2, -49 - (i >> 3), 2, 2 + (i >> 2), 'rgba(255,233,160,' + (0.5 - i * 0.018) + ')'); R(-10 - i * 2, -49 - (i >> 3), 2, 2 + (i >> 2), 'rgba(255,233,160,' + (0.5 - i * 0.018) + ')'); } }
  },
  race(R, t, M) {
    for (const [i, c, k] of [[0, '#fbf7ef', 1], [1, '#f5c85a', 0.8], [2, '#dc6b4e', 0.7]]) {
      const x = Math.round(24 - i * 27 + Math.sin(t * 0.25 + i) * 4), y = i * 4 + 2 + Math.round(Math.sin(t * 1.4 + i * 2)), H = Math.round(27 * k);
      for (let j = 0; j < H; j++) { const w = Math.round(j * 0.44); R(x - w - 1, y - H - 4 + j, w + 1, 1, c); R(x + 1, y - H - 1 + j, Math.round(j * 0.26), 1, i === 0 ? '#d5dbe4' : c); }
      R(x, y - H - 6, 1, H + 6, M.ink); R(x - 10, y - 3, 21, 1, M.ink); R(x - 9, y - 2, 19, 2, i ? '#874f3a' : '#2c4d86'); R(x - 7, y, 15, 1, M.ink); R(x - 14, y + 1, 9, 1, '#e8fbff');
    }
  },
  whale(R, t, M) {
    const c = (t % 9) / 9, up = c < 0.5 ? Math.sin(c * 2 * Math.PI) : 0, n = Math.round(up * 13);
    if (n > 0) { for (let i = 0; i < 48; i++) { const y = Math.round(n * Math.sin(Math.PI * i / 47) ** 0.7); if (y > 0) { R(-24 + i, 10 - y, 1, y, '#2e3d5c'); R(-24 + i, 10 - y, 1, 1, '#7690b4'); } } if (n > 6) { R(8, 10 - n - 3, 6, 4, '#2e3d5c'); R(9, 10 - n - 4, 3, 1, '#7690b4'); }
      if (c > 0.1 && c < 0.36) for (let i = 0; i < 22; i++) { const s = (h(i, 3) - 0.5), a = (c - 0.1) * 4; R(-13 + Math.round(s * 22 * a), 10 - n - 3 - Math.round(h(i, 4) * 22 * Math.min(1, a * 1.8)), 2, 2, '#f4fbff'); } }
    for (let i = 0; i < 9; i++) R(-30 + i * 7 + Math.round(Math.sin(t + i) * 2), 10 + (i % 3), 5, 1, '#e8fbff');
    if (c >= 0.5 && c < 0.66) { const k = Math.round(Math.sin((c - 0.5) / 0.16 * Math.PI) * 15); R(20, 11 - k, 4, k, '#2e3d5c'); if (k > 6) { R(12, 9 - k, 9, 3, '#2e3d5c'); R(23, 9 - k, 9, 3, '#2e3d5c'); R(12, 8 - k, 5, 1, '#7690b4'); } }
  },
  cargo(R, t, M, night) {
    const x = Math.round(((t * 0.9) % 60) - 30); R(x - 42, -9, 84, 1, M.ink); for (let i = 0; i < 8; i++) R(x - 42 + (i >> 1), -8 + i, 82 - i, 1, i > 5 ? '#8c3b3a' : night ? '#27304f' : '#3b4a66');
    for (let i = 0; i < 9; i++) for (let j = 0; j < 1 + Math.floor(h(i, 9) * 3); j++) { const c = ['#c0563f', '#3f8abf', '#d9a43f', '#4f9a6a', '#9da2b6'][Math.floor(h(i, j) * 5)]; R(x - 38 + i * 7, -14 - j * 5, 6, 4, night ? '#38426c' : c); R(x - 38 + i * 7, -14 - j * 5, 6, 1, night ? '#4c588a' : '#ffffff55'); }
    R(x + 27, -26, 11, 17, M.ink); R(x + 28, -25, 9, 16, night ? '#59638e' : '#f4efe4'); for (const y of [-22, -17]) for (let i = 0; i < 3; i++) R(x + 29 + i * 3, y, 2, 2, night ? '#ffd77a' : '#3f6f9e'); R(x + 32, -31, 3, 5, '#d25a4a');
    if (night) { R(x - 41, -14, 2, 2, '#ff7a5c'); R(x + 33, -34, 2, 2, '#8dffb0'); }
  },
  seals(R, t, M) {
    for (const [x, w, y] of [[-32, 64, 4], [-28, 54, 1], [-20, 40, -2]]) { R(x, y, w, 4, M.ink); R(x + 1, y, w - 2, 3, '#a08a80'); R(x + 1, y, w - 14, 1, '#d6c4b2'); }
    const seal = (x, y, c, l, L, up) => { // lying along the rock, chest and head up at the left end
      R(x, y - 5, L, 5, M.ink); R(x + 1, y - 5, L - 1, 4, c); R(x + 2, y - 5, L - 5, 1, l); R(x + L, y - 3, 4, 1, M.ink); R(x + L, y - 5, 3, 1, M.ink); R(x + L, y - 4, 3, 1, c);
      R(x - 4, y - 14 - up, 7, 14 + up, M.ink); R(x - 3, y - 13 - up, 5, 13 + up, c); R(x - 3, y - 13 - up, 1, 10, l); R(x - 6, y - 11 - up, 3, 3, M.ink); R(x - 5, y - 11 - up, 3, 2, c); R(x - 2, y - 12 - up, 1, 1, '#fbf7ef'); R(x + 1, y - 2, 4, 2, M.ink);
    };
    [[-17, -3, '#8d8296', '#c4bccb', 13], [16, 0, '#6f6680', '#a89fb6', 11], [1, -3, '#5d5470', '#978ca8', 15]].forEach(([x, y, c, l, L], i) => seal(x, y, c, l, L, Math.sin(t * 0.9 + i * 2.1) > 0.75 ? 2 : 0));
    for (let i = 0; i < 9; i++) R(-34 + i * 8 + Math.round(Math.sin(t * 1.2 + i) * 2), 8, 5, 1, '#e8fbff');
  },
  arch(R, t, M, night) {
    const a = night ? '#39456e' : '#8a7568', b = night ? '#55629a' : '#c2ab93', d = night ? '#28325a' : '#5f4d49';
    for (let i = -30; i <= 30; i++) { const top = Math.round(40 - (i * i) / 34 + h(i >> 1, 5) * 4), hole = Math.abs(i + 3) < 11 ? Math.round(20 - ((i + 3) * (i + 3)) / 8) : 0; R(i, -top, 1, top - hole + 3, i < -14 ? b : i > 12 ? d : a); if (hole) R(i, -hole, 1, 3, d); if (h(i, 8) > 0.6) R(i, -top + 6 + Math.floor(h(i, 2) * 10), 1, 5, i < 0 ? a : d); R(i, -top - 1, 1, 2, night ? '#2d5058' : '#6aa84f'); }
    for (let i = 0; i < 8; i++) R(-32 + i * 8 + Math.round(Math.sin(t + i) * 2), 3, 5, 1, M.spark);
  },
  balloon(R, t, M) {
    const y = -52 + Math.round(Math.sin(t * 0.5) * 3), x = Math.round(Math.sin(t * 0.13) * 6), C = ['#dc6b4e', '#f5c85a', '#3fae9c', '#f5c85a', '#dc6b4e'];
    for (let j = -16; j <= 14; j++) { const w = Math.round(j < 2 ? Math.sqrt(256 - j * j) : 16 - (j - 2) * 0.95); for (let i = -w; i < w; i++) R(x + i, y + j, 1, 1, i === -w || i === w - 1 ? M.ink : C[Math.min(4, Math.floor((i + w) / (2 * w) * 5))]); }
    R(x - 9, y - 10, 3, 6, '#fff3d0'); for (const k of [-4, 3]) R(x + k, y + 15, 1, 7, M.ink); R(x - 5, y + 22, 10, 6, M.ink); R(x - 4, y + 23, 8, 4, '#b37548'); if (Math.sin(t * 2.2) > 0.6) R(x - 1, y + 16, 2, 4, '#ffd77a');
  },
  fleet(R, t) {
    for (let i = 0; i < 5; i++) { const x = -44 + i * 22 + Math.round(Math.sin(t * 0.3 + i) * 2), y = Math.round(2 + h(i, 6) * 13); R(x - 6, y - 3, 13, 3, '#070a18'); R(x, y - 12, 1, 9, '#070a18'); R(x - 2, y - 14, 5, 4, 'rgba(255,205,110,.35)'); R(x - 1, y - 13, 3, 3, '#ffe2a0'); for (let k = 0; k < 7; k++) if (Math.sin(t * 3 + k * 1.7 + i) > -0.3) R(x - 1 - (k % 2), y + 1 + k * 2, 3, 1, 'rgba(255,205,110,' + (0.7 - k * 0.08) + ')'); }
  },
  comet(R) { for (let i = 0; i < 46; i++) for (let j = 0; j <= i >> 3; j++) if (h(i, j) > i / 60) R(i - 8 + j, -48 - Math.round(i * 0.55) + j, 1, 1, i < 14 ? '#e6f0ff' : i < 30 ? '#9fc0ea' : '#5f7fba'); R(-11, -49, 5, 5, '#9fc0ea'); R(-10, -48, 4, 4, '#ffffff'); },
  storm(R, t) {
    for (let i = -46; i < 46; i++) { const k = Math.sqrt(1 - (i / 46) ** 2); R(i, -58 - Math.round(k * 16 + h(i >> 2, 7) * 5), 1, Math.round(k * 26), '#454e66'); R(i, -50 - Math.round(h(i >> 2, 1) * 4), 1, Math.round(k * 12), '#343b52'); if (h(i, 4) > 0.45) R(i, -40, 1, 40, 'rgba(60,72,98,.5)'); }
    const f = t % 3.4; if (f < 0.16 || (f > 0.26 && f < 0.36)) { let x = 4; for (let y = -40; y < 0; y += 5) { const n = x + Math.round((h(y, Math.floor(t / 3.4)) - 0.5) * 12); R(Math.min(x, n), y, Math.abs(n - x) + 2, 2, '#fff7c8'); R(n, y, 2, 5, '#fff7c8'); x = n; } }
  },
  berg(R, t, M, night) {
    for (let i = -24; i <= 24; i++) { const top = Math.round((i < -4 ? 30 - Math.abs(i + 10) * 1.6 : 20 - Math.abs(i - 9) * 1.1) + h(i >> 1, 3) * 4); if (top > 0) { R(i, -top, 1, top + 2, i < -10 ? (night ? '#a9bbe6' : '#ffffff') : i < 2 ? (night ? '#7a8fc4' : '#d6ebf6') : night ? '#5a6da6' : '#a3cbe2'); R(i, 0, 1, 4 + Math.round(top / 7), night ? '#33508c' : '#7cc6dc'); } }
    R(12, -21, 5, 3, '#fbf7ef'); R(16, -23, 3, 3, '#fbf7ef'); R(19, -22, 1, 1, '#e89a3c'); R(13, -18, 1, 2, '#e89a3c'); for (let i = 0; i < 6; i++) R(-28 + i * 10 + Math.round(Math.sin(t + i) * 2), 5, 5, 1, M.spark);
  },
};
export const drawn = (id) => !!DRAW[id];

export function paintScope(ctx, { pan, t, now, sights }) {
  const M = MOOD[now.rain ? 'rain' : now.night ? 'night' : 'day'], S = SIZE, ox = Math.round(S / 2 - pan), P = (x, y, w, H, c) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, H); };
  // sky in bands, their edges stepped so they don't look ruled
  P(0, 0, S, HORIZON, M.sky[0]);
  M.sky.forEach((c, i) => { if (!i) return; for (let x = 0; x < S; x += 8) { const y = 16 + i * 17 + Math.round(h((x - (ox & ~7)) >> 4, i) * 3); P(x, y, 8, HORIZON - y, c); } });
  if (now.night) { for (let i = 0; i < 150; i++) { const x = Math.floor(h(i, 1) * 960) - 100 + ox, y = Math.floor(h(i, 2) * 78); if (x < 0 || x >= S) continue; P(x, y, h(i, 5) > 0.92 ? 2 : 1, 1, Math.sin(t * 1.5 + i) > 0.85 ? '#5f7fba' : h(i, 4) > 0.6 ? '#ffffff' : '#9fc0ea'); } }
  for (let i = 0; i < 9; i++) { // clouds, slower than the sea is wide
    const x = Math.round(((i * 113 + t * 0.8) % 1000) - 120 + ox * 0.8 + 60), y = 20 + Math.floor(h(i, 3) * 42), w = 26 + Math.floor(h(i, 6) * 34); if (x > S || x + w < -20) continue;
    P(x, y, w, 5, M.cloud2); P(x + 3, y - 3, w - 10, 6, M.cloud); P(x + 9, y - 7, w >> 1, 5, M.cloud); P(x + 4, y + 2, w - 14, 2, M.cloud);
  }
  for (let x = 0; x < S; x += 2) { const k = x - ox, y = Math.max(0, Math.round(Math.sin(k * 0.021) * 6 + Math.sin(k * 0.057 + 2) * 3 - 1)); if (y > 0) P(x, HORIZON - y, 2, y, M.far); } // land beyond the water
  const e = [0, 6, 17, 34, 60, S]; M.sea.forEach((c, i) => P(0, HORIZON + e[i], S, S, c));
  // the sea: short dashes, bigger and quicker the nearer they are
  for (let r = 0; r < 26; r++) { const y = HORIZON + 2 + Math.round(r * r * 0.13 + r * 1.2), L = 3 + Math.round(r * 0.55); if (y >= S) break; for (let c = 0; c < 9; c++) { const o = Math.floor(h(r, c) * 40), k = ((c * 27 + o + Math.round(t * (2 + r * 0.35)) + ox) % 243 + 243) % 243 - 20; if (Math.sin(t * 1.1 + h(c, r) * 9) > 0.1) P(k, y, L, r > 14 ? 2 : 1, h(r, c + 40) > 0.55 ? M.spark : M.sea[Math.max(0, Math.min(4, Math.floor(r / 6)))]); } }
  if (now.night) for (let r = 0; r < 24; r++) if (Math.sin(t * 2 + r * 2.3) > -0.4) { const w = 6 + Math.round(h(r, 1) * 9); P(S / 2 - (w >> 1) + Math.round(Math.sin(t + r) * 3), HORIZON + 3 + r * 4, w, 1, '#6f8fd0'); }
  for (const s of sights) { const x = s.x + ox; if (x > -90 && x < S + 90) DRAW[s.id]?.((a, b, w, H, c) => P(x + a, HORIZON + b, w, H, c), t, M, now.night); }
  if (now.rain) for (let i = 0; i < 46; i++) { const y = ((h(i, 1) * S + t * 210 * (0.8 + h(i, 3) * 0.4)) % (S + 10)) - 8; P(Math.floor(h(i, 2) * S - y * 0.12 + S) % S, Math.floor(y), 1, 6, 'rgba(214,228,240,.5)'); }
}
