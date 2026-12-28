// What a cable carries, in motion: small wagons run from the export to their screen. Where the connection is wrong they
// turn red at the treatment box, tip over at the port and pile up under it. Plain SVG on the cables that yard-map.js
// draws; one loop for all of them, and nothing at all with calm motion on (then only the pile is drawn).
import { still } from './side.js';

const NS = 'http://www.w3.org/2000/svg', RUN = 1150, FALL = 520, EVERY = 460, MAX = 6;
// where the k-th tipped wagon comes to rest, seen from the port
const rest = k => (k < 3 ? [-17 - k * 13, 32, 8 - k * 11] : k < 5 ? [-23 - (k - 3) * 13, 24, -14 + k * 5] : [-30, 16, 12]);
const WAGON = '<rect class="bx" x="-6" y="-5" width="12" height="7"/><rect class="wh" x="-5" y="2" width="3" height="3"/><rect class="wh" x="2" y="2" width="3" height="3"/>';
// The pile under a port, for the board after a run.
export const heapSVG = ([x, y], n) => Array.from({ length: Math.min(MAX, n) }, (_, k) => { const [dx, dy, a] = rest(k); return `<g class="car bad" transform="translate(${x + dx} ${y + dy}) rotate(${a})">${WAGON}</g>`; }).join('');
// How many wagons lie there for this share of wrong records: one at the least.
export const heapOf = share => Math.max(1, Math.min(MAX, Math.ceil(share * MAX)));

// cables: [{ el: the cable's <g>, top: the <g> its wagons go in, port: [x, y], share: 0..1 }]. Returns { brake(k), stop() }: brake(k) is the moment the
// k-th cable first gives way; from then on `share` of its wagons are wrong ones.
export function runWagons(cables) {
  if (still()) return { brake() { /* the pile is drawn at the end */ }, stop() {} };
  const T = cables.map(c => {
    const path = c.el.querySelector('.cb'), len = path.getTotalLength(), pts = [];
    for (let i = 0; i <= 40; i++) { const p = path.getPointAtLength(len * i / 40); pts.push([p.x, p.y]); }
    return { ...c, pts, g: c.top, cars: [], wait: 0, sent: 0, fell: 0, broken: false, owed: 0 };
  });
  const free = [];
  const make = t => { const el = free.pop() || document.createElementNS(NS, 'g'); if (!el.firstChild) el.innerHTML = WAGON; el.setAttribute('class', 'car'); t.g.append(el); return el; };
  const at = (pts, u) => { const f = Math.max(0, Math.min(39.999, u * 40)), i = f | 0, k = f - i, a = pts[i], b = pts[i + 1]; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, Math.atan2(b[1] - a[1], b[0] - a[0]) * 57.3]; };
  let raf = 0, was = performance.now(), on = true;
  const put = (el, x, y, a) => el.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${a.toFixed(0)})`);
  const tick = now => {
    if (!on || !T[0]?.el.isConnected) return;
    const dt = Math.min(60, now - was); was = now;
    T.forEach((t, n) => {
      if ((t.wait -= dt) <= 0) {
        t.wait += EVERY; if (!t.sent) t.wait += n * 70;
        t.owed += t.broken ? t.share : 0; const bad = t.broken && (t.owed >= 1 || !t.fell && !t.cars.some(c => c.bad)); if (bad) t.owed = Math.max(0, t.owed - 1);
        t.sent++; t.cars.push({ el: make(t), u: 0, bad, f: -1 });
      }
      for (const c of t.cars) {
        if (c.f < 0) { c.u += dt / RUN; if (c.bad && c.u > 0.68 && !c.red) { c.red = true; c.el.setAttribute('class', 'car bad'); } if (c.u < (c.bad ? 0.93 : 1)) { put(c.el, ...at(t.pts, c.u)); continue; } if (!c.bad) { c.gone = true; continue; } c.f = 0; c.k = t.fell++ % MAX; c.from = at(t.pts, 0.93); c.over = t.fell > MAX; }
        c.f += dt / FALL; const k = Math.min(1, c.f), [dx, dy, a] = rest(c.k), x1 = t.port[0] + dx, y1 = t.port[1] + dy, hop = Math.sin(k * Math.PI) * 9;
        put(c.el, c.from[0] + (x1 - c.from[0]) * k, c.from[1] + (y1 - c.from[1]) * k * k - hop, c.from[2] + (a - 360 - c.from[2]) * k);
        if (k >= 1 && c.over) c.gone = true;           // the pile is full: later ones land on it and are swept away
        else if (k >= 1) c.done = true;
      }
      for (const c of t.cars) if (c.gone) { c.el.remove(); free.push(c.el); }
      t.cars = t.cars.filter(c => !c.gone && !c.done);
    });
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);
  return { brake(k) { const t = T[k]; if (t) t.broken = true; }, stop() { on = false; cancelAnimationFrame(raf); } };
}
