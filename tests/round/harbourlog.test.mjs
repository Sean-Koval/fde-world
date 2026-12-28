// What bites at the end of the long pier and the log that keeps it (core/harbourlog.js): seasons, dark and rain, fair
// picking, every find reachable, a log from anywhere cleaned, no company's name in a note, and nothing that scores.
//   node tests/round/harbourlog.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const mem = new Map(); globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k), clear: () => mem.clear() };
const { FINDS, NOTES, TOTAL, WAIT, biting, waitOf, pick, cleanLog, loadLog, keep, found, catchById } = await import('../../game/src/core/harbourlog.js');
const { SIDE_KEYS, exportSide, importSide, parseSide } = await import('../../game/src/core/sidesave.js');
let n = 0; const ok = (v, m) => { n++; assert.ok(v, m); }, eq = (a, b, m) => { n++; assert.deepEqual(a, b, m); };
let seed = 7; const rand = () => { seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff; return (seed >>> 8) / 8388608; };

eq(TOTAL, 26, 'twenty-six things to find'); eq(new Set([...FINDS, ...NOTES].map(x => x.id)).size, TOTAL, 'no id twice');
const day = { season: 'summer', night: false, rain: false }, ids = now => biting(now).map(f => f.id);
ok(!ids(day).includes('smelt') && ids({ ...day, season: 'winter' }).includes('smelt'), 'the winter fish keeps to winter');
ok(!ids(day).includes('goby') && ids({ ...day, night: true }).includes('goby'), 'one comes only after dark');
ok(!ids(day).includes('ray') && ids({ ...day, rain: true }).includes('ray'), 'one comes only in the rain');
for (const season of ['spring', 'summer', 'fall', 'winter']) eq(biting({ season }).filter(f => f.when).length, 1, `${season} has one of its own`);
for (let i = 0; i < 400; i++) { const w = waitOf(rand); if (w < WAIT[0] || w > WAIT[1]) assert.fail('wait ' + w); } n++;

// casting on through a year of days and nights finds everything, notes never repeat while one is unread, nothing out of season
let log = { got: {} }, casts = 0; const seen = [];
while (Object.keys(log.got).length < TOTAL && casts < 2000) {
  const now = { season: ['spring', 'summer', 'fall', 'winter'][Math.floor(casts / 12) % 4], night: casts % 3 === 0, rain: casts % 5 === 0 }, c = pick(log, now, rand); casts++;
  if (c.kind === 'find') assert.ok(biting(now).some(f => f.id === c.id), c.id + ' out of season'); else if (seen.length < NOTES.length) { assert.ok(!seen.includes(c.id), 'a note twice'); seen.push(c.id); }
  log.got[c.id] = (log.got[c.id] || 0) + 1;
}
ok(casts < 400, `the whole log fills in a fair number of casts (${casts})`); ok(pick(log, day, () => 0.999999) && pick(log, day, () => 0), 'and it still bites when the log is full');

// the log: kept, counted, cleaned
eq(loadLog(), { got: {} }, 'a save from before the pier opened has an empty log');
eq(keep('dab').first, true, 'the first one is new'); eq(keep('dab').first, false, 'the second is not'); eq(loadLog().got, { dab: 2 }, 'both are counted');
keep('n3'); eq(found(loadLog()), 2, 'fish and notes count alike'); eq(keep('shark').first, false, 'nothing unknown gets in');
eq(cleanLog({ got: { dab: 'x', n1: 2.7, eel: -1, shark: 3, brinkle: 1e12 } }).got, { n1: 2, brinkle: 9999 }, 'odd values are dropped');
for (const bad of [null, 3, 'x', [], { got: [] }, { got: null }]) eq(cleanLog(bad), { got: {} }, 'a broken log starts over');
ok(SIDE_KEYS.includes('harbour'), 'the save file carries it');
const file = JSON.parse(JSON.stringify(exportSide())); mem.clear(); importSide(parseSide(file)); eq(loadLog().got, { dab: 2, n3: 1 }, 'and it survives the trip to another computer');

// general lessons only: no company, contact or product from the game
const index = JSON.parse(readFileSync(new URL('../../game/src/data/index.json', import.meta.url), 'utf8')), text = [...FINDS, ...NOTES].map(x => `${x.name || ''} ${x.text}`).join('\n').toLowerCase();
for (const s of index.scenarios) for (const w of s.company.split(/\s+/)) if (w.length > 5 && !/^(health|family|college|school|district|electric|mutual|partners|community|research|customs|freight|commercial|insurance|credit|clinics|system|digital|mobile|unified|valley|cooperative|broadband|brokerage|outfitters|industrial|county|wealth)$/i.test(w)) ok(!text.includes(w.toLowerCase()), `no word of ${s.company}`);
for (const x of NOTES) ok(x.text.length > 50 && x.text.length < 150, `${x.id} fits the card (${x.text.length})`);
ok(!/[—–]/.test([...FINDS, ...NOTES].map(x => x.text).join('')), 'no dashes');
// nothing here scores
const src = ['core/harbourlog.js', 'world/pierline.js', 'round/harbourcard.js'].map(f => readFileSync(new URL('../../game/src/' + f, import.meta.url), 'utf8')).join('\n');
ok(!/from '[^']*(points|medals|career|scoring|cosmetics|progress)/.test(src), 'no points, badges or grades are wired to it');
ok(catchById('n1').kind === 'note' && catchById('eel').kind === 'find' && !catchById('x'), 'looked up by id');
console.log(`harbour log: ok (${n} checks)`);
