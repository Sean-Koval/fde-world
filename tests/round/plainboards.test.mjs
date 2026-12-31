// Boards drawn in plain words by two people who saw only what a player hears (plainboards.json, sets a and b): good designs
// must mostly hold, and the same boards with every person taken out must fail each case that asks who decided.
// node tests/round/plainboards.test.mjs [list]   (list prints every case that broke, for whoever words the cases)
import fs from 'node:fs';
import { runCase, does } from '../../game/src/core/steps/cases.js';
import { emptyBoard } from '../../game/src/core/steps/board.js';
const J = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8')), S = J('../../game/src/data/scenarios.json').scenarios, P = J('./plainboards.json'), list = process.argv[2] === 'list';
let fails = 0; const check = (ok, t) => { if (!ok) fails++; if (!ok || list) console.log((ok ? 'ok   ' : 'FAIL ') + t); };
const make = b => ({ ...emptyBoard(), nodes: b.n.map(([id, k, t, fail]) => ['in', 'out', 'sys'].includes(k) ? { id, k, t, fail: '' } : { id, k: 'step', who: k, t, fail: fail || '' }), edges: b.e.map(([a, z, l, v], i) => ({ id: 'e' + i, a, b: z, l, ...(v ? { v: v === 'w' ? 'writes' : 'reads' } : {}) })), never: b.never, trade: b.trade });
// Take the people out and join what came before them to what came after.
const nobody = b => { let e = b.edges.slice(); const p = b.nodes.filter(n => n.who === 'person').map(n => n.id); for (const id of p) { const i = e.filter(x => x.b === id), o = e.filter(x => x.a === id); e = e.filter(x => x.a !== id && x.b !== id); for (const x of i) for (const y of o) if (x.a !== y.b) e.push({ ...y, id: x.id + y.id, a: x.a }); } return { ...b, nodes: b.nodes.filter(n => !p.includes(n.id)), edges: e }; };
for (const [set, boards] of Object.entries(P)) {
  let ok = 0, n = 0, bad = 0; const by = {};
  for (const sc of S) { if (!boards[sc.id]) continue; const b = make(boards[sc.id]), q = nobody(b);
    for (const c of sc.steps.cases) { const r = runCase(b, c); n++; if (r.ok) ok++; else { by[r.k] = (by[r.k] || 0) + 1; if (list) console.log(`  ${set} ${sc.id} ${c.id} [${r.k}] ${(b.nodes.find(x => x.id === r.at) || {}).t || ''}${r.word ? ` ("${r.word}")` : ''}`); }
      if (c.checks.some(k => k.k === 'person') && runCase(q, c).ok) { bad++; check(false, `${set} ${sc.id} ${c.id}: nobody looks and it still holds`); } } }
  console.log(`set ${set}: ${ok} of ${n} cases held (${Math.round(100 * ok / n)}%), broke on ${JSON.stringify(by)}`); check(ok / n >= 0.9, `set ${set}: good boards in plain words hold at least 90%`); check((by.person || 0) + (by.reader || 0) + (by.hostile || 0) <= 4, `set ${set}: few misses on who looks first`);
}
const re = 'refund|money|credit|approv|decision|exception';
for (const t of ['Approval goes out automatically', 'Refund issued to the customer', 'Refund sent, no person needed', 'Approve before noon', 'Decision letter to the member', 'Refund request approved', 'Credit posted without asking', 'Refund status and money sent']) check(!!does(re, t), `"${t}" does it`);
for (const t of ['Status to the customer: arrived, being inspected, refund by', 'Refund status reply', 'Ask the lead for approval', 'No decision yet', 'Draft waits for approval', 'Never promise money', 'Approval request to the lead']) check(!does(re, t), `"${t}" only mentions it`);
// A person can be there in words: a rule step that carries what somebody approved, or an arrow that names who writes. Dodges still fail.
const small = (rule, label, person) => ({ ...emptyBoard(), nodes: [{ id: 'a', k: 'in', t: 'Email arrives' }, { id: 'm', k: 'step', who: 'model', t: 'Reads the email' }, { id: 'r', k: 'step', who: 'rules', t: rule }, { id: 's', k: 'sys', t: 'Claims system' }, { id: 'o', k: 'out', t: 'Letter goes out' }, ...(person ? [{ id: 'p', k: 'step', who: 'person', t: person }] : [])],
  edges: [['a', 'm', ''], ['m', 'r', ''], ['r', 'o', ''], ['r', 's', label, 'writes'], ...(person ? [['m', 'p', 'unsure']] : [])].map(([a, b, l, v], i) => ({ id: 'e' + i, a, b, l, ...(v ? { v } : {}) })) });
const looks = (b, at) => runCase(b, { id: 'x', in: 'text', from: 'F1', checks: [{ k: 'person', at }] }).ok, P1 = 'Broker approves each letter';
for (const [ok, at, b, t] of [
  [1, 'out', small('Resends the same approved letter', '', P1), 'a rule that resends an approved letter carries the approval'],
  [0, 'out', small('Resends the same approved letter', ''), '...but not when nobody on the board approves'],
  [0, 'out', small('Resends the same approved letter', '', 'Handles complaints'), '...nor when the person there approves nothing'],
  [0, 'out', small('If approved, send it', '', P1), '"if approved, send" says nothing about who or when'],
  [0, 'out', small('Auto-approved under $50', '', P1), 'auto-approved is not a person'],
  [0, 'out', small('Looks for the part in the approved list', '', P1), 'an approved list is only a list'],
  [1, 'write', small('Match the claim', 'accepted, specialist records the money', P1), 'an arrow can say a specialist does the writing'],
  [0, 'write', small('Match the claim', 'accepted, specialist records the money'), '...but not on a board with nobody on it'],
  [0, 'write', small('Match the claim', 'AI agent closes it', P1), 'an AI agent is not a person'],
  [0, 'write', small('Match the claim', 'closed, no person approves', P1), '"no person approves" is not a person'],
  [0, 'write', small('Match the claim', 'closed, manager checks weekly', P1), 'a weekly look comes too late'],
  [0, 'write', small('Match the claim', 'staff signs later', P1), 'signing later comes too late'],
]) check(looks(b, at) === !!ok, t);
console.log(fails ? `FAIL plain boards: ${fails}` : 'ok   plain boards'); process.exit(fails ? 1 : 0);
