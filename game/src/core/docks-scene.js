// The harbour along the top of the Docks' plan: a quay that ends at the sailing day, and the MV First Slice moored there.
// Drawn in small squares on a canvas; the page scales it up. Original art, made here.
const LANE = { us: ['#5fb0c9', '#3d8ba6', '#2b6379'], them: ['#e2a55b', '#c08040', '#8a5626'], wait: ['#a596cf', '#8071ad', '#574a80'] };
const DAY = { sky: ['#8cc3de', '#a5d3e4', '#c3e3e6', '#e3efdc'], hill: '#7ba394', hill2: '#5f8a80', sea: '#3f86a8', sea2: '#357695', foam: '#a9d9e2', cloud: '#eef6ef' };

export function crateArt(g, x, y, lane, s = 7) {
  if (lane === 'big') { s = 15; lane = 'us'; y -= 8; x -= 4; }
  const [a, b, c] = LANE[lane] || LANE.us;
  g.fillStyle = '#1b1722'; g.fillRect(x, y, s, s - 1); g.fillStyle = b; g.fillRect(x + 1, y + 1, s - 2, s - 3);
  g.fillStyle = a; g.fillRect(x + 1, y + 1, s - 2, 1); g.fillStyle = c; g.fillRect(x + 1, y + s - 3, s - 2, 1); g.fillRect(x + (s >> 1), y + 1, 1, s - 3);
}
// o: { line: x of the sailing day, aboard: [lane], quay: [lane] still to load, t: seconds, sail: 0..1, late, flags }
export function paintHarbour(g, W, H, o) {
  const P = DAY, sea = H - 15, R = Math.round, r = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(R(x), R(y), R(w), R(h)); };
  P.sky.forEach((c, i) => r(0, i * sea / 4, W, sea / 4 + 1, c));
  // clouds drift, slowly, in flat steps
  for (let i = 0; i < W / 90 + 1; i++) { const x = ((i * 97 + 20 + (o.t || 0) * 1.2) % (W + 50)) - 30, y = 4 + (i * 7) % 9; r(x, y + 2, 26, 3, P.cloud); r(x + 5, y, 13, 3, P.cloud); r(x + 3, y + 5, 16, 1, '#d3e6e6'); }
  // the far shore, and its lighthouse
  for (let x = 0; x < W; x += 2) { const h = 5 + 3 * Math.sin(x / 23) + 2 * Math.sin(x / 9 + 1); r(x, sea - h, 2, h, P.hill); const k = 2.5 + 2 * Math.sin(x / 15 + 2); r(x, sea - k, 2, k, P.hill2); }
  const lx = R(W * 0.18); r(lx, sea - 17, 5, 15, '#f2ead6'); r(lx, sea - 13, 5, 3, '#c0504d'); r(lx, sea - 7, 5, 3, '#c0504d'); r(lx - 1, sea - 20, 7, 3, '#2b2433'); r(lx + 1, sea - 19, 3, 2, '#ffd97a'); r(lx + 1, sea - 22, 3, 2, '#c0504d');
  // water: rows of short dashes that slide
  r(0, sea, W, H - sea, P.sea); r(0, sea + 8, W, H - sea - 8, P.sea2);
  for (let row = 0; row < 4; row++) { const y = sea + 2 + row * 4, off = ((o.t || 0) * (3 + row) + row * 11) % 24; for (let x = -24; x < W; x += 24) { r(x + off, y, 6, 1, P.foam); r(x + off + 11, y + 1, 3, 1, '#6db0c6'); } }
  // the quay runs up to the sailing day
  const q = o.line - 2; r(0, sea - 3, q, 4, '#b79a72'); r(0, sea - 3, q, 1, '#d8bf95'); r(0, sea + 1, q, 9, '#6b5138'); r(0, sea + 1, q, 1, '#4a3626');
  for (let x = 6; x < q; x += 12) { r(x, sea + 1, 3, 12, '#4a3626'); r(x, sea + 1, 1, 12, '#8a6a49'); }
  for (let x = 14; x < q - 4; x += 36) { r(x, sea - 6, 3, 3, '#2b2433'); r(x - 1, sea - 7, 5, 1, '#565a76'); }
  // crates still standing on the quay, nearest the ship first
  const wait = o.quay || []; wait.slice(0, 14).forEach((l, i) => crateArt(g, R(q - 12 - Math.floor(i / 2) * 8), sea - 9 - (i % 2) * 6, l));
  // the crane, just behind the ship's bow
  const cx = q - 4; r(cx, sea - 27, 3, 24, '#d99a2b'); r(cx, sea - 27, 1, 24, '#f2c14e'); for (let y = sea - 25; y < sea - 4; y += 4) r(cx, y, 3, 1, '#8a5626'); r(cx - 10, sea - 29, 30, 2, '#d99a2b'); r(cx - 10, sea - 29, 30, 1, '#f2c14e'); r(cx - 10, sea - 27, 5, 4, '#565a76'); r(cx - 1, sea - 32, 5, 3, '#c0504d');
  // the ship
  const gone = o.sail || 0, bob = o.calm ? 0 : Math.round(Math.sin((o.t || 0) * 1.6) * 0.8), x0 = R(o.line + 3 + gone * gone * (W - o.line + 90)), y0 = sea - 3 + bob, L = 74;
  const hook = R(x0 + 14 + ((o.t || 0) * 2 % 8)); if (!gone) { r(cx + 18, sea - 27, 1, 9, '#2b2433'); r(cx + 17, sea - 18, 3, 1, '#2b2433'); } void hook;
  if (gone) for (let i = 0; i < 5; i++) r(x0 - 8 - i * 9, sea + 4 + (i % 2), 6, 1, '#e8f5f2');
  r(x0 - 1, y0 - 1, L + 2, 1, '#1b1722');
  for (let i = 0; i < 9; i++) { const inset = i < 3 ? 0 : (i - 2) * 1.2; r(x0 + inset, y0 + i, L - inset * 1.4 + (i < 3 ? 3 - i : 0), 1, i < 2 ? '#f2ead6' : i < 6 ? '#2f5488' : '#b8463a'); }
  r(x0 + 4, y0 + 3, L - 12, 1, '#4b78b5');
  r(x0 + 2, y0 - 14, 15, 13, '#f2ead6'); r(x0 + 2, y0 - 14, 15, 1, '#fffdf6'); r(x0 + 2, y0 - 2, 15, 1, '#cfc4a8'); r(x0 + 4, y0 - 11, 11, 3, '#2b4a63'); r(x0 + 5, y0 - 11, 3, 1, '#8cc3de'); r(x0 + 10, y0 - 11, 3, 1, '#8cc3de'); r(x0 + 4, y0 - 6, 2, 2, '#2b4a63'); r(x0 + 8, y0 - 6, 2, 2, '#2b4a63'); r(x0 + 12, y0 - 6, 2, 2, '#2b4a63');
  r(x0 + 5, y0 - 22, 6, 8, '#c0504d'); r(x0 + 5, y0 - 20, 6, 2, '#f2ead6'); r(x0 + 4, y0 - 23, 8, 1, '#2b2433');
  if (!o.calm) for (let i = 0; i < 3; i++) { const k = ((o.t || 0) * 5 + i * 5) % 15; r(x0 + 6 - k * (gone ? 1.4 : 0.4), y0 - 25 - k * 0.7, 3 + k / 5, 2, i % 2 ? '#dfe7e2' : '#c9d6d2'); }
  r(x0 + L - 8, y0 - 17, 1, 16, '#2b2433'); r(x0 + L - 14, y0 - 17, 6, 4, o.late ? '#c0504d' : '#f2c14e'); r(x0 + L - 14, y0 - 15, 6, 1, o.late ? '#8f3532' : '#d99a2b');
  (o.aboard || []).slice(0, 15).forEach((l, i) => crateArt(g, x0 + 20 + (i % 5) * 8, y0 - 7 - Math.floor(i / 5) * 6, l));
  // late: the weather turns. The sky and the water go dark in steps, rain comes down, the lighthouse is lit.
  const st = Math.round((o.storm || 0) * 4) / 4;
  if (st) {
    r(0, 0, W, H, `rgba(22,28,58,${(0.5 * st).toFixed(2)})`); for (let i = 0; i < W / 34 + 3; i++) { const x = (i * 34 + (o.t || 0) * 5) % (W + 40) - 40; r(x, 0, 38, 4 + (i * 5) % 4, `rgba(52,58,84,${st})`); r(x + 6, 4 + (i * 5) % 4, 24, 2, `rgba(52,58,84,${st})`); }
    r(lx + 1, sea - 19, 3, 2, '#fff0b8'); for (let k = 0; k < 5; k++) r(lx + 5 + k * 7, sea - 20 - k * 0.6, 7, 3 + k, `rgba(255,240,184,${(0.34 - k * 0.06).toFixed(2)})`);
    const n = Math.round(W / 7 * st), f = o.calm ? 0 : (o.t || 0) * 46; for (let i = 0; i < n; i++) { const y = (i * 29 + f) % (sea + 6), x = (i * 53 + 400 - y * 0.35) % W; r(x, y, 1, 4, 'rgba(190,210,232,0.55)'); }
    for (let i = 0; i < W / 26; i++) r((i * 26 + (o.t || 0) * 9) % W, sea + 1 + (i % 3) * 4, 9, 1, `rgba(233,244,248,${(0.5 * st).toFixed(2)})`);
  }
  // gulls
  if (!o.calm && !st) for (let i = 0; i < 2; i++) { const x = (W * (0.35 + i * 0.3) + Math.sin((o.t || 0) * 0.4 + i * 2) * 20), y = 9 + i * 5 + Math.sin((o.t || 0) * 0.9 + i) * 2, f = Math.sin((o.t || 0) * 5 + i) > 0 ? 1 : 0; r(x - 3, y - f, 3, 1, '#fffdf6'); r(x, y, 1, 1, '#fffdf6'); r(x + 1, y - f, 3, 1, '#fffdf6'); }
}
