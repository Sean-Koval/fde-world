// The hands on the two boards: a case travels through the piece it breaks on, the board's next line only names what is
// unfinished, pieces settle where you can see them, and sorting plan cards never changes a score or loses an old save.
import fs from 'node:fs';
import { runCase } from '../../game/src/core/steps/cases.js';
import { emptyBoard, cleanBoard, addNode, addEdge, routes, boardText, NW, NH } from '../../game/src/core/steps/board.js';
import { boardNext, settleAt, clearSpot, linkNew, splitEdge, makeRoom, cardOrder, placeCard, planNext, pastedCards } from '../../game/src/core/steps/boardedit.js';
import { planLoad } from '../../game/src/core/steps/planread.js';
import { newWork, cleanWork, workOf } from '../../game/src/core/steps/work.js';
import { stepScores } from '../../game/src/core/steps/score.js';
const J = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8')), S = J('../../game/src/data/scenarios.json').scenarios, P = J('./plainboards.json');
let fails = 0, n = 0; const check = (ok, t) => { n++; if (!ok) { fails++; console.log('FAIL ' + t); } };
const make = b => ({ ...emptyBoard(), nodes: b.n.map(([id, k, t, fail]) => (['in', 'out', 'sys'].includes(k) ? { id, k, t, fail: '' } : { id, k: 'step', who: k, t, fail: fail || '' })), edges: b.e.map(([a, z, l, v, f], i) => ({ id: 'e' + i, a, b: z, l: l || '', v: v ? (v === 'w' ? 'writes' : 'reads') : null, f: !!f })) });

/* a case travels along arrows that are there, and through the piece it turned on */
let broke = 0, held = 0;
for (const boards of Object.values(P)) for (const sc of S) if (boards[sc.id]) {
  const b = make(boards[sc.id]), all = routes(b, { fails: true }).map(r => r.map(x => x.id));
  for (const c of sc.steps.cases) {
    const r = runCase(b, c); r.ok ? held++ : broke++;
    check(r.path.every((id, i) => !i || b.edges.some(e => e.a === r.path[i - 1] && e.b === id)), `${sc.id} ${c.id}: every hop follows an arrow`);
    if (r.at && all.some(p => p.includes(r.at))) { check(r.path.includes(r.at), `${sc.id} ${c.id}: the way shown passes the piece it turned on`); if (!r.ok) check(r.path[r.path.length - 1] === r.at, `${sc.id} ${c.id}: a broken case stops where it broke`); }
  }
}
check(broke > 5 && held > 300, `both kinds were tried (${broke}, ${held})`);
{ // two ways on, and a way out when the model hangs
  const b = emptyBoard(), a = addNode(b, 'in', { t: 'Mail' }), m = addNode(b, 'step', { who: 'model', t: 'Reads it' }), p = addNode(b, 'step', { who: 'person', t: 'Looks' }), o = addNode(b, 'out', { t: 'Reply' }), q = addNode(b, 'step', { who: 'person', t: 'Takes it by hand' });
  addEdge(b, a.id, m.id); addEdge(b, m.id, p.id); addEdge(b, p.id, o.id); addEdge(b, m.id, q.id, { f: true, l: '' });
  const r = runCase(b, { id: 'x', in: 'text', checks: [{ k: 'fallback' }] }); check(r.ok && r.path.join() === [a.id, m.id, q.id].join() && r.fell === m.id, 'an outage leaves by the arrow drawn for it');
  const s = runCase(b, { id: 'x', in: 'text', checks: [{ k: 'reach' }] }); check(s.path.includes(p.id) && !s.fell, 'an ordinary one goes the ordinary way');
}

/* the next line */
{
  const b = emptyBoard(), k = () => (boardNext(b) || {}).k; check(k() === 'start', 'an empty board asks for a start');
  const a = addNode(b, 'in'); check(k() === 'words' && boardNext(b).at === a.id, 'a blank piece is named'); a.t = 'Mail'; check(k() === 'step', 'then what happens to it');
  const s = addNode(b, 'step', { who: 'rules', t: 'Sort' }); check(k() === 'loose' && boardNext(b).at === s.id, 'a loose piece is named'); addEdge(b, a.id, s.id); check(k() === 'stop', 'a step that leads nowhere is named');
  const y = addNode(b, 'sys', { t: 'CRM' }); check(k() === 'loose', 'a system nobody uses'); const e = addEdge(b, s.id, y.id); check(k() === 'ask' && boardNext(b).at === e.id, 'reads or changes'); e.v = 'writes'; check(!boardNext(b), 'nothing left to say');
  for (const boards of Object.values(P)) for (const sc of S) if (boards[sc.id]) { const x = boardNext(make(boards[sc.id])); check(!x || ['loose', 'stop', 'ask'].includes(x.k), `${sc.id}: a finished board is never told to start`); }
}

/* where pieces go */
{
  const b = emptyBoard(), a = addNode(b, 'in', { x: 100, y: 100, t: 'a' }), c = addNode(b, 'step', { x: 400, y: 300, who: 'rules', t: 'c' });
  const s = settleAt(b, c.id, 395, 106); check(s.y === 100 && s.gy === 100 + NH / 2 && s.gx === null, 'a piece lines up with the one beside it'); check(settleAt(b, c.id, 395, 106, { free: true }).y === 106, 'Alt puts it exactly there');
  const p = clearSpot(b, c.id, 104, 104); check(Math.abs(p.x - 100) >= NW * 0.7 || Math.abs(p.y - 100) >= NH + 6, 'a piece dropped on another moves clear of it'); check(clearSpot(b, c.id, 700, 300).x === 700, 'a clear spot is kept');
  const e = addEdge(b, a.id, c.id); e.l = 'if late'; const m = addNode(b, 'step', { who: 'person', t: 'm', x: 250, y: 200 }); check(splitEdge(b, e.id, m.id) && b.edges.length === 2 && b.edges.some(q => q.a === m.id && q.b === c.id) && b.edges[0].l === 'if late', 'a piece dropped on an arrow goes between');
  const o = linkNew(b, c.id, 'out', null, { x: 700, y: 300 }); check(o && b.edges.some(q => q.a === c.id && q.b === o.id), 'a link let go on an empty spot makes the piece and the arrow'); check(!linkNew(b, o.id, 'step', 'rules', {}), 'nothing follows a way out'); check(!linkNew(b, c.id, 'in', null, {}), 'nothing leads to a way in');
}

{ // room is made between two close pieces, and a full row is laid out again; nothing ever lies on anything
  const apart = b => b.nodes.every(p => b.nodes.every(q => p === q || Math.abs(p.x - q.x) >= NW || Math.abs(p.y - q.y) >= NH));
  for (const len of [2, 3, 4, 5, 9]) { const b = emptyBoard(); let was = null; for (let i = 0; i < len; i++) { const q = addNode(b, i ? 'step' : 'in', { after: was, t: 'p' + i, ...(i ? { who: 'rules' } : {}) }); if (was) addEdge(b, was, q.id); was = q.id; }
    const e = b.edges[0], m = addNode(b, 'step', { who: 'person', t: 'new', x: 200, y: 50 }); splitEdge(b, e.id, m.id); makeRoom(b, m.id); check(apart(b) && b.nodes.every(q => q.x >= 0 && q.x <= 1240 - NW && q.y >= 0 && q.y <= 640 - NH), `${len} in a row: a piece between the first two has room`); }
}
/* cards: an order for the eye, never for the score */
check(cardOrder([3, 3, 9, 1], 4).join() === '3,1,0,2', 'a broken order is mended'); check(cardOrder(undefined, 3).join() === '0,1,2', 'an old save has none');
check(placeCard([0, 1, 2], 3, 2, 0).join() === '2,0,1' && placeCard([2, 0, 1], 3, 2).join() === '0,1,2' && placeCard(null, 3, 1, 1).join() === '0,2,1', 'a card goes before another, or to the end');
check(pastedCards('1. Pull ten files\n- Ask Dana for access\n\n  * Show it on Friday ').join('|') === 'Pull ten files|Ask Dana for access|Show it on Friday', 'pasted lines lose their bullets'); check(pastedCards('3 people check 10 files').join() === '3 people check 10 files', 'a number that is part of the words stays');
for (const sc of S) {
  const s = sc.samples.plan, R = { started: 1, found: [], problem: {}, sense: null, plan: { parts: [...s.parts], st: [...s.st], slice: s.slice, exit: s.exit }, work: newWork(), curve: 0 }, w = workOf(R); w.done.plan = true; w.plan.size = s.parts.map((p, i) => (s.st[i] === 'Now' ? 3 : null));
  const core = sc.steps && sc.steps.slice && sc.steps.slice.core; if (core) { w.plan.from = core[0]; w.plan.to = core[core.length - 1]; }
  const a = JSON.stringify(stepScores(sc, R).plan); w.plan.order = cardOrder([4, 2, 0], R.plan.parts.length); check(JSON.stringify(stepScores(sc, R).plan) === a, `${sc.id}: sorting cards leaves the score alone`);
  // The same plan typed in one go, or built card by card in another order: same words, columns, sizes and stretch of work.
  const Q = JSON.parse(JSON.stringify(R)), rev = [...R.plan.parts.keys()].reverse(); Q.plan.parts = rev.map(k => R.plan.parts[k]); Q.plan.st = rev.map(k => R.plan.st[k]); Q.work.plan.size = rev.map(k => R.work.plan.size[k] ?? null); delete Q.work.plan.order;
  check(stepScores(sc, Q).plan.score === stepScores(sc, R).plan.score, `${sc.id}: the same plan built in another order scores the same`);
  const x = planNext(R, w, planLoad(R, w), [0, 1]); check(!x || ['wait', 'size'].includes(x.k), `${sc.id}: a full plan is asked only for what it lacks`);
}
{ const w = newWork(); w.plan.order = [2, 0, 1, 'x', 77]; const c = cleanWork(JSON.parse(JSON.stringify(w))); check(cardOrder(c.plan.order, 5).join() === '2,0,1,3,4', 'an uploaded save keeps its order and nothing odd'); delete w.plan.order; check(cardOrder(cleanWork(w).plan.order, 3).join() === '0,1,2', 'one from before has the plain order'); }
{ const b = cleanBoard({ nodes: [{ id: 'n1', k: 'in', t: 'a' }, { id: 'n2', k: 'step', who: 'rules', t: 'b' }], edges: [{ a: 'n1', b: 'n2' }] }); check(b.edges.length === 1 && /b/.test(boardText(b).flow), 'an old drawing still loads'); }
console.log(fails ? `FAIL board hands: ${fails} of ${n}` : `ok   board hands (${n} checks, ${broke} broken cases shown)`); process.exit(fails ? 1 : 0);
