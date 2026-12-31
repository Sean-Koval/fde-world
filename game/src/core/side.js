// What the side areas' games share (the Docks, the Integration Yard, the Spire). Pure: no DOM, no Phaser.
//
// One shape for a round in every area, so they feel like one family:
//   1. A customer situation drawn fresh from a seed. What the customer told you (facts) changes the right answer, so
//      an answer copied from last time fails.
//   2. You make a plan on a picture of it, not in a quiz.
//   3. It runs, and you watch what your choices cause, day by day or record by record.
//   4. Feedback says what each choice caused and why.
//   5. Two short "why" questions about this round's own choices (defendSet). They never touch the stars. A three-star
//      round whose choices you can also defend is marked Defended, the same word Blueprint Works uses.
// Stars stay 0 to 3 a job, and stars earned before this change stay as they were.
import { rng } from './drills.js';
export { rng };

export const shuffled = (r, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
export const pick = (r, a) => a[Math.floor(r() * a.length)];
export const newSeed = () => ((Date.now() ^ (Math.random() * 4294967296)) >>> 0) || 1;
// A second stream from the same seed, so adding a draw in one place doesn't move the others.
export const subSeed = (seed, salt) => { let h = (seed ^ Math.imul(salt + 1, 0x9e3779b1)) >>> 0; h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0; return (h ^ (h >>> 13)) >>> 0 || 1; };
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/* ---------- defend your choices ---------- */
// items: { q, good, bad: [..], why }. Picks `n` questions and up to three wrong answers each, in a seeded order.
export const DEFEND_N = 2;
export function defendSet(seed, items, n = DEFEND_N) {
  const r = rng(subSeed(seed, 77));
  return shuffled(r, items.filter(x => x && x.good && x.bad && x.bad.length >= 2)).slice(0, n).map(x => {
    const options = shuffled(r, [x.good, ...shuffled(r, x.bad.filter(b => b !== x.good)).slice(0, 3)]);
    return { q: x.q, options, answer: options.indexOf(x.good), why: x.why };
  });
}
export const defended = (qs, picks) => qs.length > 0 && qs.every((q, i) => picks[i] === q.answer);

/* ---------- defended rounds in a save ---------- */
// Each area keeps { [id]: best run length of defended rounds, up to 9 } under `dv` in its own saved object.
export function cleanDefended(v, known) {
  const out = {};
  if (v && typeof v === 'object') for (const [k, n] of Object.entries(v)) if (known(k) && n > 0) out[k] = Math.min(9, n | 0);
  return out;
}
