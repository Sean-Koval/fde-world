// The whole of a question they have answered, with something around it. "Remind me, ..." gets the same answer, free, and never the
// detail behind it. "..., and who deals with those?" is a new question: it gets the detail (or what it asks about) and costs one.
// The wordings (asked_frames.json) were written by somebody who never saw how the game reads a question; {q} is the first question.
//   node tests/round/oncemore.test.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { scriptedRef, refText, isFree } from '../../game/src/core/referee.js';
import { newRound } from '../../game/src/core/round-state.js';
import { onceMore } from '../../game/src/core/oncemore.js';
const read = p => JSON.parse(readFileSync(new URL(p, import.meta.url), 'utf8')), S = read('../../game/src/data/scenarios.json').scenarios, F = read('./asked_frames.json');
const ask = (sc, R, who, q) => { const r = scriptedRef(sc, R, q, who), free = isFree(sc, R, r), got = r.hits.filter(h => !R.found.includes(h)); R.log.push({ i: R.log.length, to: who, q, a: refText(sc, R, r, who), hits: r.hits, kind: r.kind, id: r.id, ...(free ? { free: true } : {}) }); R.found.push(...got); return { ...r, free, got }; };
const C = { repeat: [0, 0], more: [0, 0], reworded_new: [0, 0] }; let gift = 0, all = 0;
for (const [k, list] of Object.entries(F)) list.forEach((frame, i) => { let j = 0;
  for (const sc of S) for (const f of sc.facts.filter(f => f.follow_up)) { if (j++ % 4 !== i % 4) continue;
    const q = f.sample_questions[0], R = newRound(sc); R.found = [...(f.requires || [])]; if (ask(sc, R, f.holder, q).id !== f.id) continue;
    const t = q.replace(/\?$/, ''), r = ask(sc, R, f.holder, frame.replace('{q}', t[0].toLowerCase() + t.slice(1))); C[k][1]++; all++;
    if (r.free && r.got.length) gift++;
    if (k === 'repeat' ? r.free && !r.got.length : !r.free && r.got.length) C[k][0]++; } });
const pct = ([a, b]) => 100 * a / b;
for (const [k, c] of Object.entries(C)) console.log(`${k}: ${c[0]} of ${c[1]} (${pct(c).toFixed(1)}%)`);
console.log(`something new for free: ${gift} of ${all}`);
assert.ok(pct(C.repeat) >= 98 && pct(C.more) >= 97 && pct(C.reworded_new) >= 90, 'repeats are free, new questions are answered and cost one'); assert.ok(gift / all < 0.01, 'nothing new comes free');
assert.equal(onceMore('How long does it take?', 'What is the 70% a share of?'), null); assert.equal(onceMore('Remind me, what is the 70% a share of?', 'What is the 70% a share of?').kind, 'same');
