// No habit may beat the go-live weeks. Plays every decision at all 25 companies on five kinds of board and fails when one simple
// rule (an opening word, the longest or shortest button, a position, or always the same kind of move) picks the best one too often.
// node tests/round/golive-choices.test.mjs [list]
import fs from 'node:fs';
import { playLive, MOVES, SIZES } from '../../game/src/core/golive.js';
import { FACTS } from '../../game/src/core/golive-facts.js';
import { newRound } from '../../game/src/core/round-state.js';
import { cleanBoard } from '../../game/src/core/steps/board.js';
import { seededOrder } from '../../game/src/core/shuffle.js';
const S = JSON.parse(fs.readFileSync(new URL('../../game/src/data/scenarios.json', import.meta.url), 'utf8')).scenarios, list = process.argv[2] === 'list';
let fails = 0, n = 0; const ok = (c, t) => { n++; if (!c) { fails++; console.log('FAIL ' + t); } };
const B = (nodes, edges) => cleanBoard({ nodes, edges: edges.map(([a, b]) => ({ a, b })) });
const BOARDS = {
  weak: () => B([{ id: 'i', k: 'in', t: 'Inbox' }, { id: 'm', k: 'step', who: 'model', t: 'Automatically handle everything' }, { id: 'o', k: 'out', t: 'Done' }], [['i', 'm'], ['m', 'o']]),
  watched: () => B([{ id: 'i', k: 'in', t: 'Inbox' }, { id: 'm', k: 'step', who: 'model', t: 'Draft an answer' }, { id: 'p', k: 'step', who: 'person', t: 'Read the draft' }, { id: 'o', k: 'out', t: 'Done' }], [['i', 'm'], ['m', 'p'], ['p', 'o']]),
  own: sc => cleanBoard(sc.steps.board),
  // this company's own board with every note about what to do when a step breaks rubbed out, and with every person taken off it
  bare: sc => { const b = cleanBoard(sc.steps.board); b.nodes.forEach(x => { x.fail = ''; }); b.edges = b.edges.filter(e => !e.f); b.never = []; return b; },
  alone: sc => { const b = cleanBoard(sc.steps.board); b.nodes.forEach(x => { if (x.who === 'person') { x.who = 'model'; x.t = 'Handle it'; } }); return b; },
};
const round = (sc, board, started = 1) => ({ ...newRound(sc), started, work: { board }, curve: 1, curve2: 1 });
// Play to the end. choose(event) returns a position.
function play(sc, R, choose) { const picks = {}, seen = []; let run = playLive(sc, R); for (let g = 0; run.waiting && g < 24; g++) { const e = run.beats.at(-1); seen.push(e); picks[e.key] = choose(e); run = playLive(sc, R, picks); } return { run, seen, picks }; }
const all = [], first = t => t.split(/[\s,]/)[0].toLowerCase();
for (const [kind, make] of Object.entries(BOARDS)) for (const sc of S) {
  const R = round(sc, make(sc)), { seen, run } = play(sc, R, e => e.fit);
  ok(run.ending.tone === 'good' && run.calls.every(c => c.good), `${kind} ${sc.id}: reading the situation wins (${run.ending.title})`);
  for (const e of seen) all.push({ kind, sc, e, order: seededOrder(e.choices.length, `${sc.id}:${R.started}:${e.key}`), size: e.key.startsWith('size.') });
}
// ---- every simple rule, over incidents, offers and both together ----
const LIMIT = 0.36;
for (const [what, D] of [['incidents', all.filter(d => !d.size)], ['offers', all.filter(d => d.size)], ['everything', all]]) {
  const by = {}, win = (rule, d, i) => { if (i >= 0) { const r = by[rule] = by[rule] || { hit: 0, had: 0 }; r.had++; if (i === d.e.fit) r.hit++; } };
  for (const d of D) {
    const t = d.e.choices.map(c => c.text), len = t.map(x => x.length), kinds = d.size ? SIZES : MOVES;
    win('longest', d, len.indexOf(Math.max(...len))); win('shortest', d, len.indexOf(Math.min(...len)));
    d.order.forEach((k, pos) => win(`button ${pos + 1}`, d, k)); kinds.forEach((k, i) => win(`always ${k}`, d, i));
    for (const w of new Set(t.map(first))) win(`starts with "${w}"`, d, t.findIndex(x => first(x) === w));
    for (const w of new Set(t.flatMap(x => x.toLowerCase().match(/[a-z']{4,}/g) || []))) { const at = t.map((x, i) => x.toLowerCase().includes(w) ? i : -1).filter(i => i >= 0); if (at.length === 1) win(`has "${w}"`, d, at[0]); }
  }
  const rows = Object.entries(by).map(([k, r]) => ({ k, share: r.hit / D.length, had: r.had, rate: r.hit / r.had })).sort((a, b) => b.share - a.share); const lim = what === 'offers' ? 0.42 : LIMIT; // an offer has three buttons, so a third is what luck gets
  console.log(`${what}: ${D.length} decisions, best single rule "${rows[0].k}" wins ${Math.round(100 * rows[0].share)}%`); if (list) for (const r of rows.slice(0, 14)) console.log(`   ${r.k.padEnd(26)} ${Math.round(100 * r.share)}% of all, ${Math.round(100 * r.rate)}% of ${r.had}`);
  for (const r of rows) { ok(r.share <= lim, `${what}: "${r.k}" wins ${Math.round(100 * r.share)}% of the decisions`); if (r.had >= 60) ok(r.rate <= 0.5, `${what}: "${r.k}" is right ${Math.round(100 * r.rate)}% of the ${r.had} times it can be used`); }
}
// The same kind of move the whole way through never gets a company past the pilot. Nor does the first button.
for (const sc of S) {
  const R = round(sc, BOARDS.weak()), best = play(sc, R, e => e.fit).run;
  for (let i = 0; i < 4; i++) { const r = play(sc, R, e => Math.min(i, e.choices.length - 1)).run; ok(r.ending.tone !== 'good' && r.kept < best.kept, `${sc.id}: always "${MOVES[i]}" ends as ${r.ending.title} (${r.kept} against ${best.kept})`); }
}
// The fitting move is the best one in the numbers too, and every answer says why.
const texts = new Set(); let better = 0, tried = 0; const worse = [];
for (const sc of S) for (const kind of ['weak', 'watched']) {
  const R = round(sc, BOARDS[kind]()), base = play(sc, R, e => e.fit);
  for (const e of base.seen) for (let i = 0; i < e.choices.length; i++) {
    const c = e.choices[i], f = e.key.startsWith('case.') ? FACTS[sc.id][e.key.slice(5)] : null; ok(c.text.length <= 112 && !/undefined|\[object|\s\s/.test(c.text + c.result), `${sc.id} ${e.key} button: ${c.text} (${c.text.length})`);
    ok(c.result.length > 40 && c.result.length < 330, `${sc.id} ${e.key} answer: ${c.result}`); if (f && kind === 'weak' && i === e.fit) { ok(c.result.includes(f[3]), `${sc.id} ${e.key}: the answer says why`); texts.add(f[2]); }
    if (i === e.fit) continue; tried++; const other = playLive(sc, R, { ...base.picks, [e.key]: i }), miss = other.waiting ? null : other; const back = r => r.weeks.reduce((q, w) => q + w.returned, 0); if (!miss) { better++; continue; } const less = miss.kept - base.run.kept, more = back(miss) - back(base.run); if (less < 0 || more > 0) better++; else if (less > 0 || more < 0) worse.push(`${kind} ${sc.id} ${e.key} fit ${e.fit} chose ${i}: ${less} kept, ${more} back`);
  }
}
for (const w of worse) ok(false, `another move comes out ahead: ${w}`); ok(better / tried > 0.8, `the fitting move is ahead ${better} of ${tried} times`); console.log(`the fitting move is ahead ${better} of ${tried} times and level the rest (the week was stopped already, or time was saved for it)`);
// The board matters: the same incident asks for something else once a person stands behind the step.
let moved = 0; for (const sc of S) { const a = play(sc, round(sc, BOARDS.weak()), e => e.fit).seen, b = play(sc, round(sc, BOARDS.watched()), e => e.fit).seen; for (const e of a) { const f = b.find(x => x.key === e.key); if (f && f.fit !== e.fit) moved++; } } ok(moved >= 20, `the player's board changes the answer (${moved} incidents)`); console.log(`a person on the board changes the answer for ${moved} incidents`);
// The facts themselves: every incident and offer has its own, in plain words, and none of them names the move.
const said = new Set();
for (const sc of S) { const F = FACTS[sc.id]; for (const k of [...sc.steps.cases.map(c => c.id), 'w2', 'w5']) { const f = F && F[k]; ok(!!f, `${sc.id} ${k} has facts`); if (!f) continue; const say = f.at(-2), why = f.at(-1); ok(!said.has(say) && !said.has(why), `${sc.id} ${k} has its own words`); said.add(say); said.add(why); ok(say.split(/\s+/).length <= 46 && why.split(/\s+/).length <= 24, `${sc.id} ${k} is short enough`); ok(!/\b(stop the|pause|hold back|set aside|carry on|keep going|check each)\b/i.test(say), `${sc.id} ${k} gives the move away: ${say}`); ok(!/[—–]/.test(say + why), `${sc.id} ${k} dash`); } }
console.log(fails ? `FAIL golive choices: ${fails} of ${n}` : `ok   golive choices: ${n} checks`); process.exit(fails ? 1 : 0);
