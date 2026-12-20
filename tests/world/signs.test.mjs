// Business signs fit the plate the building art leaves for them: one line, whole words, never wider than the
// plate except a one-word brand a few pixels longer (then the board grows, the word is never clipped).
//   node tests/world/signs.test.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { signName, textWidth } from '../../game/src/world/pixelfont.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const json = (p) => JSON.parse(readFileSync(path.join(ROOT, p), 'utf8'));
const BF = json('game/src/assets/buildings.json').frames;
const index = json('game/src/data/index.json');
import { COMPANY_BUILDING } from '../../game/src/world/citymap.js';
const STYLE = { 'financial services': 'bank', healthcare: 'clinic', insurance: 'insurer', legal: 'lawfirm', 'public sector': 'bank' };
let fails = 0;
const check = (ok, msg) => { if (!ok) { fails++; console.error('FAIL', msg); } };
// each company's sign on its own building, and on its vertical's shared building (the fallback for new companies)
const names = index.scenarios.flatMap(s => [[s.company, STYLE[s.vertical] || 'bank'], ...(COMPANY_BUILDING[s.id] ? [[s.company, COMPANY_BUILDING[s.id], '']] : [])])
  .concat([['Forward Deployed', 'hq'], ['Learning Center', 'hq']]);
for (const [name, style, only] of names) {
  for (const v of only === undefined ? ['a', 'b'] : [only]) {
    const frame = v ? `${style}_${v}` : style;
    const plate = BF[frame]?.sign; check(plate && plate.w > 0, `${frame} has a sign plate`); if (!plate) continue;
    let label = signName(name, plate.w - 2);
    const words = name.split(/\s+/), first = words[0];
    const widened = label.length < first.length && first.startsWith(label);
    if (widened) label = first; // the game widens the board rather than clip the word (City.makeSign)
    check(label.split(' ').every(w => words.includes(w)), `${name}: "${label}" is made of whole words of the name`);
    const w = textWidth(label);
    if (widened) check(w + 4 <= plate.w + 10, `${name}: first word too long even for a widened board`);
    else check(w <= plate.w - 2, `${name}: "${label}" (${w}px) fits the ${plate.w}px plate`);
    check(!/(&| of| and)$/i.test(label), `${name}: "${label}" does not end on a joining word`);
  }
}
console.log(fails ? `${fails} sign check(s) failed` : `signs ok (${names.length} names)`);
process.exit(fails ? 1 : 0);
