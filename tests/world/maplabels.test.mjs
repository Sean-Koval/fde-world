// Names on the maps (game/src/world/maplabels.js) and the way to a place (game/src/world/maproute.js), with no browser:
// at every window size the names never cover each other, a building or the edge, and a route is one unbroken line on
// real ground, by tram where the way needs it.
//   node tests/world/maplabels.test.mjs
import { readFileSync } from 'node:fs';
import { layoutLabels, hits, crosses } from '../../game/src/world/maplabels.js';
import { planRoute, routeLength, doorTile } from '../../game/src/world/maproute.js';
import { buildCity, BUILDING_META } from '../../game/src/world/citymap.js';
import { buildPark } from '../../game/src/world/parkmap.js';
import { docksRails } from '../../game/src/world/docksline.js';
import { yardTile } from '../../game/src/world/yardmap.js';
import { worksTile } from '../../game/src/world/worksmap.js';
import { REGIONS, regionById, ZW, ZH, coastRow } from '../../game/src/world/worldgeo.js';

let fails = 0;
const check = (ok, msg) => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${msg}`); if (!ok) fails++; };
const companies = JSON.parse(readFileSync(new URL('../../game/src/data/index.json', import.meta.url))).scenarios;
const city = buildCity(companies), park = buildPark(companies);

// ---- names
const wide = (t, f) => t.length * f * 0.61; // the pixel font is monospace
const wrap = (name, max, f) => { const out = []; let cur = ''; for (const w of name.split(' ')) { const t = cur ? cur + ' ' + w : w; if (cur && wide(t, f) > max) { out.push(cur); cur = w; } else cur = t; } return [...out, cur]; };
const form = (lines, f) => ({ w: Math.ceil(Math.max(...lines.map(l => wide(l, f)))) + 10, h: lines.length * (f + 2) + 6 });
let sizes = 0, bad = 0, unnamed = 0;
for (const [who, P, r] of [['the city', city, regionById('city')], ['Harbor Park', park, regionById('park')]]) {
  for (const [name, W, H, f] of [['desktop', 904, 640, 11], ['a wide window', 1400, 900, 11], ['a short window', 724, 440, 11], ['a phone', 350, 330, 10], ['a narrow phone', 320, 300, 10], ['a tablet', 640, 700, 11]]) {
    const s = Math.min(W / (r.w + 2.4), H / (r.h + 2.5)), ox = (W - r.w * s) / 2, oy = (H - r.h * s) / 2;
    const items = P.lots.filter(l => l.kind !== 'decor' && l.kind !== 'home').map(l => { const m = BUILDING_META[l.style] || { w: 112, h: 112 }, w = m.w / 16 * s * 1.06, h = m.h / 16 * s * 1.06, n = l.company?.company || (l.kind === 'hq' ? 'Forward Deployed HQ' : 'Learning Center');
      return { id: l.id || l.kind, box: [ox + l.cx / 16 * s - w / 2, oy + l.bottom / 16 * s - h, w, h], must: true, tight: true, prio: 5, forms: [...(W < 520 ? [] : [form(wrap(n, w * 1.12, f), f), form([n], f)]), form([n.split(' ')[0]], f)] }; });
    const blocks = [...items.map(i => i.box), [W / 2 - 13, H / 2 - 40, 26, 40]], out = layoutLabels(items, blocks, [3, 3, W - 6, H - 6], { gap: 2, pad: 2, far: W >= 520 });
    const R = out.placed.map(p => [p.x, p.y, p.w, p.h]); sizes++;
    const n = R.filter((a, i) => R.some((b, j) => j > i && hits(a, b)) || blocks.some(b => hits(a, b)) || a[0] < 0 || a[1] < 0 || a[0] + a[2] > W || a[1] + a[3] > H).length;
    const lines = out.placed.filter(p => p.leader && out.placed.some(q => q !== p && crosses(p.leader, [q.x, q.y, q.w, q.h]))).length;
    if (n || lines) { bad++; console.log(`     ${who}, ${name}: ${n} names covered, ${lines} lines across a name`); }
    unnamed += out.dropped.length; if (out.dropped.length) console.log(`     ${who}, ${name}: no room for ${out.dropped.join(', ')}`);
  }
}
check(bad === 0, `no name covers another, a building, the pin or the edge, at ${sizes} sizes`);
check(unnamed === 0, 'every company gets a name at every size');
{ const o = layoutLabels([{ id: 'a', box: [10, 10, 10, 10], must: true, forms: [{ w: 200, h: 20 }] }], [], [0, 0, 50, 50]); check(!o.placed.length && o.dropped[0] === 'a', 'a name with no room at all is left out, never squeezed in'); }
{ // a whole name beats a first word, even where another name has to move for it; and a street name keeps to its street
  const its = [{ id: 'hall', box: [100, 20, 90, 60], must: true, tight: true, prio: 5, forms: [{ w: 80, h: 18 }, { w: 30, h: 18, brief: true }] }, { id: 'row', box: [100, 20, 90, 60], must: true, inside: true, prio: 9, near: [94, 0, 196, 124], forms: [{ w: 84, h: 16 }] }];
  const o = layoutLabels(its, [[100, 20, 90, 60], [0, 20, 96, 60], [194, 20, 96, 60]], [0, 18, 290, 200], { gap: 2, pad: 2 }), p = Object.fromEntries(o.placed.map(p => [p.id, p]));
  check(p.hall?.form === 0 && p.row && p.row.x + 42 >= 94 && p.row.x + 42 <= 196 && p.row.y + 8 <= 124 && !p.row.leader, `a name is cut to its first word only when nothing else works (${JSON.stringify(p)})`); }
check(crosses([0, 0, 10, 10], [4, 4, 2, 2]) && !crosses([0, 0, 10, 0], [4, 4, 2, 2]), 'the line-crosses-box test');

// ---- routes
const zone = f => ({ ground: Array.from({ length: ZH }, (_, y) => Array.from({ length: ZW }, (_, x) => f(x, y))), rails: [], stops: [], props: [], lots: [] });
const P = { city: { ground: city.ground, rails: city.tram.rails, stops: city.tramStops, lots: city.lots }, park: { ground: park.ground, rails: park.tram.rails, stops: park.tramStops, lots: park.lots },
  spire: zone(() => 'grass'), docks: { ...zone((x, y) => (y >= 18 ? 'water' : 'grass')), rails: docksRails(ZW) }, yard: zone(yardTile), works: zone(worksTile) };
const at = { city: [32, 27], park: [30, 28], spire: [20, 14], docks: [20, 12], yard: [5, 14], works: [30, 14] };
let gaps = 0, wet = 0, n = 0, wrong = 0;
for (const a of REGIONS) for (const to of [...REGIONS.filter(r => r !== a).map(r => ({ place: r.id })), ...['city', 'park'].flatMap(p => P[p].lots.map(lot => ({ place: p, lot })))]) {
  const rt = planRoute(P, a.id, at[a.id], to); n++; if (!rt) { gaps++; continue; }
  const pts = rt.legs.flatMap(l => l.pts);
  for (let i = 1; i < pts.length; i++) if (Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) > 72) gaps++;
  if (pts.some(([x, y]) => y > coastRow(Math.floor(x)) + 3)) wet++;
  const tram = rt.legs.some(l => l.by === 'tram'), needs = (a.id === 'park') !== (to.place === 'park') && a.id !== 'docks' && to.place !== 'docks'; if (tram !== needs) wrong++;
  if (to.lot) { const [dx, dy] = doorTile(to.lot), r = regionById(to.place), e = pts.at(-1); if (Math.hypot(e[0] - r.x - dx, e[1] - r.y - dy) > 4) { wrong++; console.log('     ends away from the door:', a.id, to.lot.id); } }
}
check(gaps === 0, `a route from every place to every place and every door (${n})`);
check(wet === 0, 'no route goes out to sea');
check(wrong === 0, 'it rides the tram when the way needs it, and only then, and ends at the door');
const rt = planRoute(P, 'city', at.city, { place: 'park', lot: park.lots[0] });
check(rt.legs.map(l => l.by).join() === 'walk,tram,walk' && rt.board.place === 'city' && rt.alight.place === 'park', 'city to a Harbor Park company: walk to a stop, ride, walk to the door');
check(routeLength(planRoute(P, 'city', at.city, { place: 'city', lot: city.lots[0] })) < 90, 'a walk in the city takes no great detour');

console.log(fails ? `\n${fails} failed` : '\nall ok');
process.exit(fails ? 1 : 0);
