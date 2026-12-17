// Reactions (core/reactions.js): for every scenario, a strong round draws 'good' or 'mixed' from each speaker and a
// weak round 'weak' or 'mixed'; no line ever carries answer-key or fact text; reactions never change the score.
// Usage: node tests/round/reactions.test.mjs
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { cardReaction, samReaction, samReactions, execReaction, allLines, sponsorOf, deliveryOf } from '../../game/src/core/reactions.js';
import { score, blend } from '../../game/src/core/scoring.js';
import { judgeSamples, judgeCard } from '../../game/src/core/evals.js';
import { playStrong, playWeak } from './core-sim.test.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const data = JSON.parse(fs.readFileSync(path.join(ROOT, 'game/src/data/scenarios.json'), 'utf8'));
let bad = 0;
const check = (ok, msg) => { if (!ok) { bad++; console.log('FAIL ' + msg); } };

// Text a line must never repeat: every string under the facts and the answer key.
function keyStrings(sc) {
  const out = [];
  const walk = v => { if (typeof v === 'string') out.push(v); else if (Array.isArray(v)) v.forEach(walk); else if (v && typeof v === 'object') Object.values(v).forEach(walk); };
  walk(sc.facts); walk(sc.answer_key); walk(sc.samples); if (sc.curveball) { walk(sc.curveball.good_recovery); walk(sc.curveball.ripple); } if (sc.curveball2) walk(sc.curveball2.good_recovery);
  return out;
}
const norm = s => ' ' + String(s).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim() + ' ';
function leaks(line, keys) {
  const nl = norm(line), w = nl.trim().split(' ');
  for (const k of keys) {
    const nk = norm(k);
    if (nk.trim().length >= 16 && nl.includes(nk)) return k;
    for (let i = 0; i + 5 <= w.length; i++) { const g = ' ' + w.slice(i, i + 5).join(' ') + ' '; if (nk.includes(g)) return `"${g.trim()}" in "${k.slice(0, 80)}"`; }
  }
  return null;
}

const TONES = ['good', 'mixed', 'weak'], MOODS = ['happy', 'think', 'worried'];
const shape = r => r && TONES.includes(r.tone) && MOODS.includes(r.mood) && typeof r.line === 'string' && r.line.length > 0 && r.line.length < 140 && !/[{}]/.test(r.line);

for (const sc of data.scenarios) {
  const S = playStrong(sc), W = playWeak(sc);
  // Probe answers like the UI play-through: a strong player names a control and a calibration; a weak one deflects.
  S.probeAns = [String((sc.answer_key.design || {}).safety_controls || 'Rules check every field.'), 'We compare the grader with two reviewers on 100 labelled cases first.'].slice(0, S.probes.length);
  W.probeAns = W.probes.map(() => 'We will handle it.');
  if (judgeCard(sc)) { S.judgeCall = judgeSamples(sc).strong; W.judgeCall = judgeSamples(sc).weak; }
  const before = [JSON.stringify(blend(score(sc, S), null)), JSON.stringify(blend(score(sc, W), null))];
  const rows = [];
  for (const [kind, R, ok] of [['strong', S, ['good', 'mixed']], ['weak', W, ['weak', 'mixed']]]) {
    const rs = ['problem', 'plan', 'design'].map(c => [c, cardReaction(sc, R, c)]);
    const sam = samReactions(sc, R);
    sam.lines.forEach((r, i) => rs.push(['sam' + i, r]));
    if (sam.judge) rs.push(['judge', sam.judge]);
    rs.push(['exec', execReaction(sc, R)]);
    for (const [k, r] of rs) {
      check(shape(r), `${sc.id} ${kind} ${k}: well-formed ${JSON.stringify(r)}`);
      check(ok.includes(r.tone), `${sc.id} ${kind} ${k}: tone ${r.tone} (want ${ok.join('/')}) "${r.line}"`);
    }
    rows.push(`${kind} ${rs.map(([k, r]) => k + ':' + r.tone[0]).join(' ')}`);
  }
  check(samReaction(sc, W, 0).tone === 'weak', `${sc.id}: "We will handle it." gets a weak reply from Sam`);
  // A long, specific answer to a different question is not "the answer".
  const off = { ...S, probeAns: S.probes.map(() => 'We will ship on Tuesday with 3 people from the finance team because the room is booked.') };
  S.probes.forEach((q, i) => check(samReaction(sc, off, i).tone !== 'good', `${sc.id}: an off-topic answer to "${q}" is not praised`));
  // Speakers: the sponsor, the delivery owner, Sam, the executive.
  const [p, pl, d] = ['problem', 'plan', 'design'].map(c => cardReaction(sc, S, c).speakerId);
  check(p === sponsorOf(sc) && sc.cast.some(c => c.id === p), `${sc.id}: sponsor speaks for the problem card`);
  check(pl === deliveryOf(sc) && sc.cast.some(c => c.id === pl), `${sc.id}: delivery owner speaks for the plan`);
  check(d === 'teammate' && execReaction(sc, S).speakerId === 'exec', `${sc.id}: Sam on the design, the executive on the explain-back`);
  // Feedback only: reacting must not change the score.
  check(JSON.stringify(blend(score(sc, S), null)) === before[0] && JSON.stringify(blend(score(sc, W), null)) === before[1], `${sc.id}: scores unchanged by reactions`);
  // No line, in any tone or gap, repeats the answer key or a fact.
  const keys = keyStrings(sc);
  for (const line of allLines(sc)) { const l = leaks(line, keys); check(!l, `${sc.id}: line leaks answer-key text: "${line}" <- ${l}`); }
  console.log(`${sc.id.padEnd(16)} ${rows.join(' | ')}`);
}
if (bad) { console.error(`reactions: ${bad} check(s) failed`); process.exit(1); }
console.log('reactions: ok');
