// Where names go on a map, so none covers another, a building, the pin or the edge at any size. Pure: no DOM, so the
// tests can run it at every window size.
//
// items: [{ id, box: [x, y, w, h] what it names, forms: [{ w, h, ... }] the ways to write it, best first, prio (higher
//          goes first), must (a leader line may carry it further away), inside (it may lie in its own box),
//          near: [x0, y0, x1, y1] where the middle of the name has to stay, so it needs no line }]. A form marked brief (a first word for a whole
//          name) is a last resort: the order is tried again with that name first.
// blocks: boxes nothing may cover (buildings, the pin, the buttons on the map). bounds: [x, y, w, h].
// far: a longer way to write a name may use a short leader line too, before the shorter ways are tried.
// Returns { placed: [{ id, form (index), x, y, w, h, leader: [x0, y0, x1, y1] | null }], dropped: [id] }.
export const hits = (a, b, pad = 0) => a[0] < b[0] + b[2] + pad && a[0] + a[2] + pad > b[0] && a[1] < b[1] + b[3] + pad && a[1] + a[3] + pad > b[1];
// Does the straight line cross the box?
export function crosses([x0, y0, x1, y1], [bx, by, bw, bh]) {
  let a = 0, b = 1; const dx = x1 - x0, dy = y1 - y0;
  for (const [p, q] of [[-dx, x0 - bx], [dx, bx + bw - x0], [-dy, y0 - by], [dy, by + bh - y0]]) {
    if (p === 0) { if (q <= 0) return false; continue; }
    const r = q / p; if (p < 0) { if (r > b) return false; if (r > a) a = r; } else { if (r < a) return false; if (r < b) b = r; }
  }
  return a < b;
}
// Spots for a w x h name round the box, nearest and most natural first: under, over, beside, then further off.
function spots([x, y, w, h], W, H, gap, reach, inside) {
  const cx = x + w / 2 - W / 2, out = [], add = (a, b, far) => out.push([a, b, far]);
  if (inside) for (const v of [0.98, 0.02]) add(cx, y + (h - H) * v);
  const slide = [0, -0.25, 0.25, -0.5, 0.5].map(k => cx + k * Math.abs(w - W)).concat([cx - W * 0.3, cx + W * 0.3]);
  for (const a of slide) add(a, y + h + gap);
  for (const a of slide) add(a, y - H - gap);
  for (const v of [0.8, 0.5, 0.2]) { add(x + w + gap, y + (h - H) * v); add(x - W - gap, y + (h - H) * v); }
  if (inside) for (const v of [0.02, 0.98, 0.25, 0.75, 0.5]) for (const u of [0.1, 0.9, 0.5]) add(x + (w - W) * u, y + (h - H) * v);
  for (let r = 1; r <= reach; r++) {
    const d = r * Math.max(10, H * 0.7);
    for (const k of [0, -0.5, 0.5, -1, 1, -1.6, 1.6]) { add(cx + k * W * 0.6, y + h + gap + d, d); add(cx + k * W * 0.6, y - H - gap - d, d); }
    for (const v of [0.5, 0, 1]) { add(x + w + gap + d, y + (h - H) * v, d); add(x - W - gap - d, y + (h - H) * v, d); }
  }
  return out;
}
export function layoutLabels(items, blocks, bounds, { gap = 3, pad = 2, reach = 7, tries = 14, far: loose = true } = {}) {
  const [bx, by, bw, bh] = bounds;
  const attempt = (order) => {
    const placed = [], failed = [];
    for (const it of order) {
      let got = null;
      for (let f = 0; f < it.forms.length && !got; f++) {
        const { w, h } = it.forms[f], last = f === it.forms.length - 1;
        for (const [x0, y0, far] of spots(it.box, w, h, gap, it.must ? (last ? reach : loose ? 1 : 0) : 0, it.inside)) {
          const x = Math.round(Math.max(bx, Math.min(bx + bw - w, x0))), y = Math.round(y0), r = [x, y, w, h];
          if (y < by || y + h > by + bh || x < bx || x + w > bx + bw) continue;
          if (!far && Math.abs(x - x0) > w * 0.5) continue;
          if (it.near && (x + w / 2 < it.near[0] || x + w / 2 > it.near[2] || y + h / 2 < it.near[1] || y + h / 2 > it.near[3])) continue;
          if (blocks.some(b => hits(r, b, it.tight ? 0 : 1)) || placed.some(p => hits(r, [p.x, p.y, p.w, p.h], pad))) continue;
          let leader = null;
          if (far && !it.near) { // a line from the name to what it names, clear of every other name
            const [ax, ay, aw, ah] = it.box, tx = ax + aw / 2, ty = y > ay + ah ? ay + ah : y + h < ay ? ay : ay + ah / 2;
            const ex = Math.max(x + 4, Math.min(x + w - 4, tx)), ey = y > ay + ah ? y : y + h < ay ? y + h : y + h / 2;
            leader = [ey === y + h / 2 ? (x > tx ? x : x + w) : ex, ey, ey === y + h / 2 ? (x > tx ? ax + aw : ax) : tx, ty];
            if (placed.some(p => crosses(leader, [p.x, p.y, p.w, p.h])) || blocks.some(b => !hits(b, it.box, -2) && crosses(leader, b))) continue;
          }
          if (placed.some(p => p.leader && crosses(p.leader, r))) continue;
          got = { id: it.id, form: f, x, y, w, h, leader }; break;
        }
      }
      if (got) placed.push(got); else failed.push(it);
    }
    return { placed, failed };
  };
  const brief = r => r.placed.filter(p => byId[p.id].forms[p.form].brief).map(p => p.id), byId = Object.fromEntries(items.map(i => [i.id, i]));
  let order = items.slice().sort((a, b) => (b.prio || 0) - (a.prio || 0)), best = null;
  const score = r => r.placed.reduce((s, p) => s + 10 - p.form * 1.5 - (p.leader ? 2 : 0), 0) - brief(r).length * 12 - r.failed.reduce((s, i) => s + (i.prio || 0) + (i.must ? 60 : 0), 0);
  for (let n = 0; n < tries; n++) { // whoever must have a name and found no room goes to the front of the queue, and we try again
    const r = attempt(order); if (!best || score(r) > score(best)) best = r;
    const lost = r.failed.filter(i => i.must).map(i => i.id), up = new Set(lost.length ? lost : n < 4 ? brief(r) : []); if (!up.size) break;
    order = [...order.filter(i => up.has(i.id)), ...order.filter(i => !up.has(i.id))];
  }
  return { placed: best.placed, dropped: best.failed.map(i => i.id) };
}
