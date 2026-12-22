// The way across a side zone (world/zoneway.js): straight when it can be, round what is in between when it can't.
import { zoneGrid, wayTo } from '../../game/src/world/zoneway.js';
let fails = 0; const check = (ok, m) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${m}`); if (!ok) fails++; };
const house = [{ x: 100, y: 60, w: 120, h: 60 }], fence = [{ x: 0, y: 200, w: 300, h: 4 }], g = zoneGrid([...house, ...fence], 24, 18), t = (x, y) => ({ x, y });
const clear = (x, y, pts) => { let ax = x, ay = y; for (const p of pts) { const n = Math.ceil(Math.hypot(p.x - ax, p.y - ay)); for (let i = 1; i <= n; i++) if (g.index.hits(ax + (p.x - ax) * i / n - 4, ay + (p.y - ay) * i / n - 6, 8, 4)) return false; ax = p.x; ay = p.y; } return true; };
let w = wayTo(g, 40, 160, t(300, 170)); check(w.length === 1 && w[0].x === 300, 'nothing in the way: straight there');
w = wayTo(g, 160, 40, t(160, 150)); check(w.length > 1 && w.at(-1).x === 160 && w.at(-1).y === 150 && clear(160, 40, w), `round a house, to the very spot (${w.length} legs)`);
w = wayTo(g, 40, 160, t(160, 90)); check(w.at(-1).y > 120 && w.at(-1).y < 145 && Math.abs(w.at(-1).x - 160) < 16, 'a tap on a house walks to the ground in front of it');
w = wayTo(g, 40, 160, t(60, 250)); check(w.length > 1 && w.some(p => p.x > 300) && clear(40, 160, w), 'round the end of a fence thinner than a tile');
w = wayTo(g, 40, 160, t(40, 400)); check(w.length === 1, 'off the map (a way out): straight on');
const shut = zoneGrid([{ x: 0, y: 200, w: 384, h: 4 }], 24, 18); w = wayTo(shut, 40, 160, t(60, 250)); check(w.length === 1, 'no way at all: as far as it goes');
console.log(fails ? `${fails} failed` : 'all ok'); process.exit(fails ? 1 : 0);
