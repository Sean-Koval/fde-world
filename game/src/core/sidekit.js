// What the side areas give you for real client work: your kit. No DOM.
//
// A card goes in your kit when you have defended a round (won it clean and said why) at the Docks, the Integration Yard or
// a Spire landing. On the matching step of an engagement one card comes out: the person who taught it to you asks the
// question a good FDE asks there. A card is a habit, the same at every company. It never knows the company, a fact or the
// answer key, so nobody misses anything by not having one, and it can't give a round away. It scores nothing.
//
// The other way round, after a debrief: which area practises the part of the round that came out lowest.
import { DOCKS } from './docks.js';
import { YARD } from './yard.js';
import { TOWER, floorOf } from './tower.js';

const MARLO = { id: 'docks-marlo', role: 'Dock hand', seed: 47, name: 'Marlo' };
const VALE = { id: 'docks-master', role: 'Harbour master', seed: 61, name: 'Captain Vale' };
const DEX = { id: 'yard-dex', role: 'Integration engineer', seed: 31, name: 'Dex' };
const JUNO = { id: 'yard-operator', role: 'Switch operator', seed: 83, name: 'Juno' };
const KEEPER = { id: 'spire-keeper', role: 'Tower keeper', seed: 12, name: 'The keeper' };
export const PLACE = { docks: 'Decomposition Docks', yard: 'Integration Yard', spire: 'The Spire', works: 'Blueprint Works' };

// step: plan | curve (the plan again, after news) | design | evals. need: defended rounds in that area before you own it.
export const KIT = [
  { id: 'wait', area: 'docks', step: 'plan', need: 1, who: MARLO, line: 'Which of these is waiting on somebody else? Asking takes a day, and the waiting costs you nothing if it starts first.' },
  { id: 'aboard', area: 'docks', step: 'plan', need: 3, who: VALE, line: 'Take each card and say what breaks if it stays ashore. If you can\'t name it, it isn\'t in the first sailing.' },
  { id: 'news', area: 'docks', step: 'curve', need: 2, who: MARLO, line: 'Put your finger on the card the news hits. Move that one and what leans on it. Leave the rest where it was.' },
  { id: 'values', area: 'yard', step: 'design', need: 1, who: DEX, line: 'A name on a drawing is a claim. Open three of their real records and see.' },
  { id: 'twice', area: 'yard', step: 'design', need: 2, who: JUNO, line: 'Walk one item through, then send the same one again. What does the second one do?' },
  { id: 'quiet', area: 'yard', step: 'design', need: 3, who: JUNO, line: 'One night something on your drawing stops answering. Who finds out, and from what?' },
  { id: 'moved', area: 'spire', step: 'evals', need: 1, who: KEEPER, line: 'Say what you would do if the number dropped five points next week. If you can\'t, it isn\'t the number to watch.' },
  { id: 'group', area: 'spire', step: 'evals', need: 2, who: KEEPER, line: 'An average hides the people it fails. Which kind of customer deserves a line of their own?' },
];

// Defended rounds in each area, from the saves as they were loaded (each area loads its own).
export function defendedCounts() {
  return { docks: Object.keys(DOCKS.dv).length, yard: Object.keys(YARD.dv).length, spire: Object.keys(TOWER.dv).filter(n => (floorOf(+n) || {}).boss).length };
}
export const kitCards = (have = defendedCounts()) => KIT.filter(k => (have[k.area] || 0) >= k.need);
const hash = s => { let h = 7; for (const c of String(s)) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0; return h; };
// The one card for this step of this round, or null. The same round always shows the same card.
export function kitFor(step, key = '', have) {
  const own = kitCards(have).filter(k => k.step === step);
  return own.length ? own[hash(`${key}|${step}`) % own.length] : null;
}

/* ---------- after a round ---------- */
const TEACHES = {
  plan: [['docks', 'Load the Ship at the Decomposition Docks is this skill on its own: what goes first, who it waits for, and what news really changes.']],
  design: [['yard', 'Night Run at the Integration Yard shows what a design does when a system goes quiet or says the same thing twice.'], ['works', 'Blueprint Works has you draw one system for one brief and defend it.']],
  evals: [['spire', 'The Spire\'s landings are this skill on its own: a score moves, and you find out why before you touch anything.']],
};
export const practisedParts = Object.keys(TEACHES);
// Which area to visit for the lowest of the parts it teaches. fin: the round's scores by part. Null when none is under 3.
export function practiceFor(fin, key = '') {
  if (!fin) return null;
  const low = practisedParts.filter(d => typeof fin[d] === 'number').sort((a, b) => fin[a] - fin[b])[0];
  if (!low || fin[low] >= 3) return null;
  const list = TEACHES[low], [area, line] = list[hash(key) % list.length];
  return { dim: low, area, place: PLACE[area], line };
}

// One line for the career page and the notebook.
export function kitLine() {
  const n = kitCards().length;
  return n ? `${n} of ${KIT.length} cards in your kit, from rounds you could defend.` : 'Empty so far. Defend a round at the Docks, the Yard or a Spire landing and its card comes with you to clients.';
}
