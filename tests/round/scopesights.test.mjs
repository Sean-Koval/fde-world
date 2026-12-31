// The telescope's sights: the same all day, others tomorrow, right for the hour, the weather and the season, far enough
// apart to come one at a time, each with a picture, and none names a company from the game.
import { readFileSync } from 'node:fs';
import { SIGHTS, SPAN, sightsFor } from '../../game/src/core/scopesights.js';
import { drawn, paintScope, SIZE } from '../../game/src/art/scopeview.js';
let fails = 0, n = 0; const check = (ok, m) => { n++; if (!ok) { fails++; console.error('FAIL', m); } };
const cos = JSON.parse(readFileSync(new URL('../../game/src/data/index.json', import.meta.url))).scenarios.map((s) => s.company.split(' ')[0].toLowerCase());
for (const s of SIGHTS) { check(drawn(s.id), `${s.id} has a picture`); check(s.text.length > 30 && s.text.length < 130, `${s.id}: a line or two`); check(!cos.some((c) => c.length > 3 && s.text.toLowerCase().includes(c)), `${s.id} names no company`); }
const seen = new Set();
for (const season of ['spring', 'summer', 'fall', 'winter']) for (const night of [false, true]) for (const rain of [false, true]) for (let day = 0; day < 40; day++) {
  const now = { season, night, rain }, a = sightsFor(now, day), at = `${season}${night ? ' night' : ''}${rain ? ' rain' : ''} day ${day}`;
  check(a.length >= 3 && new Set(a.map((s) => s.id)).size === a.length, `${at}: three or more, no twins (${a.length})`);
  check(a.every((s, i) => s.x >= 30 && s.x <= SPAN - 30 && (!i || s.x - a[i - 1].x >= 80)), `${at}: well apart (${a.map((s) => s.x)})`);
  check(!a.some((s) => (s.when === 'day' && (night || rain)) || (s.when === 'night' && !night) || (s.when === 'rain' && !rain) || (s.when === 'winter' && season !== 'winter')), `${at}: right for the hour and the weather`);
  check(JSON.stringify(a) === JSON.stringify(sightsFor(now, day)), `${at}: the same all day`); a.forEach((s) => seen.add(s.id));
  if (day < 6) { let k = 0; paintScope({ set fillStyle(v) { if (!v || /NaN|undefined/.test(v)) check(false, `${at}: a bad colour ${v}`); }, fillRect(x, y, w, h) { k++; if (![x, y, w, h].every(Number.isFinite)) check(false, `${at}: a bad box ${[x, y, w, h]}`); } }, { pan: a[day % a.length].x, t: day * 1.7, now, sights: a }); check(k > 60 && k < 9000, `${at}: drawn in ${k} boxes`); }
}
check(seen.size === SIGHTS.length, `every sight comes up some day (${seen.size} of ${SIGHTS.length})`);
check(new Set(Array.from({ length: 10 }, (_, d) => sightsFor({ season: 'summer' }, d).map((s) => s.id).join())).size > 4, 'other days, other sights'); check(SIZE === 192, 'size');
console.log(`${fails ? 'FAIL' : 'ok'} telescope sights: ${n} checks`); process.exit(fails ? 1 : 0);
