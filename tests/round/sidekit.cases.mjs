// Your kit: what the side areas carry into client work. Run by sidekit.test.mjs.
import { KIT, kitCards, kitFor, practiceFor, practisedParts, defendedCounts, kitLine } from '../../game/src/core/sidekit.js';
import { DOCKS, PUZZLES, markDefended, resetDocks } from '../../game/src/core/docks.js';
import { YARD, SYSTEMS, setDefended, resetYard } from '../../game/src/core/yard.js';
import DATA from '../../game/src/data/scenarios.json';

export async function run() {
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL ' + m); } };
resetDocks(); resetYard();
ok(!kitCards().length && ['plan', 'curve', 'design', 'evals'].every(s => !kitFor(s, 'x')), 'a new player has no cards and sees none');
ok(/^Empty/.test(kitLine()), 'the kit says it is empty and how to fill it');
// a card comes with a defended round, not with a played one, and it survives a reload
DOCKS.best[PUZZLES[0].id] = 3; ok(!kitCards().length, 'three stars alone earn no card');
markDefended(PUZZLES[0].id);
ok(kitCards().length === 1 && kitCards()[0].area === 'docks', 'one defended voyage puts one card in the kit');
ok(kitFor('plan', 'a') && !kitFor('design', 'a') && !kitFor('evals', 'a'), 'it shows on its own step only');
markDefended(PUZZLES[0].id); ok(kitCards().length === 1, 'the same job twice is still one round of proof');
PUZZLES.slice(1, 4).forEach(p => markDefended(p.id)); SYSTEMS.slice(0, 4).forEach(s => setDefended(s.id));
const c = defendedCounts(); ok(c.docks === 4 && c.yard === 4 && c.spire === 0, `counts by area (${JSON.stringify(c)})`);
ok(kitFor('design', 'round-1') === kitFor('design', 'round-1'), 'a round shows the same card each time');
ok(new Set(Array.from({ length: 40 }, (_, i) => kitFor('design', `r${i}`).id)).size > 1, 'different rounds bring out different cards');
const all = { docks: 9, yard: 9, spire: 9 }; ok(kitCards(all).length === KIT.length, 'every card can be earned');
ok(['plan', 'curve', 'design', 'evals'].every(s => kitFor(s, 'k', all)), 'every step has a card');
// a card is a habit: it holds no company, number, or phrase from any answer key
const words = s => String(s).toLowerCase().match(/[a-z']+/g) || [];
const grams = (t, k) => { const w = words(t), o = new Set(); for (let i = 0; i + k <= w.length; i++) o.add(w.slice(i, i + k).join(' ')); return o; };
const cards = KIT.map(k => [k.id, grams(k.line, 5)]);
for (const sc of DATA.scenarios) { const key = grams(JSON.stringify(sc), 5); for (const [id, g] of cards) { const hit = [...g].find(x => key.has(x)); ok(!hit, `card ${id} repeats ${sc.id}: "${hit}"`); } }
ok(KIT.every(k => k.line.length <= 150 && !/\d|—/.test(k.line)), 'cards are short and hold no figures');
// after a debrief
ok(!practiceFor(null) && !practiceFor({ plan: 3.4, design: 3.1, evals: 3 }), 'a good round is sent nowhere');
ok(practiceFor({ plan: 1.5, design: 2, evals: 2.5 }).area === 'docks' && practiceFor({ plan: 3, design: 3, evals: 2 }).area === 'spire', 'the lowest part picks the area');
ok(['yard', 'works'].includes(practiceFor({ plan: 4, design: 2, evals: 4 }, 'q').area), 'design goes to the Yard or the Works');
ok(!practiceFor({ discovery: 1, exec: 1 }), 'parts no area teaches send you nowhere'); ok(practisedParts.length === 3, 'three parts have an area');
resetDocks(); resetYard(); void YARD;
if (bad) console.log(`sidekit: ${bad} of ${n} FAILED`); if (bad) process.exit(1);
return n; }
