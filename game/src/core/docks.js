// Decomposition Docks: a harbour south of the city where you split one customer job into crates and load the ship.
// Every company here is fictional. Two games:
//   Load the Ship - a job, what the customer told you about it this time, and a dock full of crates. Every crate goes in one of
//                   three places: now (v1 needs it), blocked (somebody has to say yes first) or later (v1 works without it).
//                   Then you put the "now" crates in order. Your crew, the customer's people and the long waits run side
//                   by side, and the ship leaves on a fixed day. What the customer told you is drawn fresh each voyage, and it moves
//                   crates, so last time's answer is no help. From level 3 some of it only comes out if you ask, and news
//                   arrives at sea. One star each: a working slice sails, the right cargo, on the day.
//   First Crate   - quick calls: two crates, one thing the customer said. Which goes first, or can both start at once?
// The jobs are in docks-jobs.js and one voyage's rules in docks-plan.js. Here: levels, stars and the save. No DOM.
import { store } from './storage.js';
import { recordDrill } from './career.js';
import { rng, shuffled, newSeed, cleanDefended } from './side.js';
import { JOBS } from './docks-jobs.js';
import { quickCall } from './docks-plan.js';

export { newSeed };
export const DRILL_N = 8;
export const PUZZLES = JOBS;
export const LEVELS = [
  { n: 1, name: 'Deckhand', blurb: 'Read what the customer told you, then sort the crates and put them in order. The chart shows who is waiting for what. A job with two stars comes back with a big crate to cut.' },
  { n: 2, name: 'Loader', blurb: 'One crate is too big to sail whole, so you cut it first. Longer waits, and now and then news once you are under way.' },
  { n: 3, name: 'Mate', blurb: 'The chart stops showing who has to wait, some facts only come out if you ask, and plans change at sea.' },
  { n: 4, name: 'Harbour master', blurb: 'More to find out, more to load, and news at sea every time. Nobody tells you which part of the big crate they need first unless you ask.' },
];
export const puzzleById = id => PUZZLES.find(p => p.id === id) || null;
export const levelPuzzles = n => PUZZLES.filter(p => p.level === n);

/* ---------- saved state ---------- */
// dv: how many of a job's three-star voyages you could also defend.
const fresh = () => ({ best: {}, tries: 0, drill: { tries: 0, best: 0 }, dv: {} });
export const DOCKS = fresh();
export function loadDocks() {
  const s = store.get('docks', null);
  Object.assign(DOCKS, fresh());
  if (s && typeof s === 'object') {
    if (s.best && typeof s.best === 'object') for (const [id, v] of Object.entries(s.best)) if (puzzleById(id)) DOCKS.best[id] = Math.max(0, Math.min(3, v | 0));
    DOCKS.tries = Math.max(0, s.tries | 0);
    if (s.drill && typeof s.drill === 'object') DOCKS.drill = { tries: Math.max(0, s.drill.tries | 0), best: Math.max(0, Math.min(DRILL_N, s.drill.best | 0)) };
    DOCKS.dv = cleanDefended(s.dv, id => !!puzzleById(id));
  }
  return DOCKS;
}
const save = () => store.set('docks', DOCKS);
export function resetDocks() { Object.assign(DOCKS, fresh()); store.del('docks'); }
loadDocks();

export const starsFor = id => DOCKS.best[id] || 0;
export const totalStars = () => PUZZLES.reduce((n, p) => n + starsFor(p.id), 0);
export const maxStars = () => PUZZLES.length * 3;
export const clearedCount = () => PUZZLES.filter(p => starsFor(p.id) >= 2).length;
// A level opens once you've cleared (2+ stars) two jobs of the level before it. Level 1 is always open.
export function levelOpen(n) {
  if (n <= 1) return true;
  return levelPuzzles(n - 1).filter(p => starsFor(p.id) >= 2).length >= 2;
}
// The big crate comes with every job from level 2 on, and at level 1 once you have cleared the job without it.
export const hasBigCrate = p => !!p && (p.level >= 2 || starsFor(p.id) >= 2);
export const puzzleOpen = p => !!p && levelOpen(p.level);
export function docksLine() {
  const c = clearedCount();
  return c ? `${c} of ${PUZZLES.length} ships sailed with two stars or more.` : `${PUZZLES.length} customer jobs to load, in ${LEVELS.length} levels.`;
}
// The next job worth playing: the first open one under three stars.
export function nextPuzzle(afterId) {
  const open = PUZZLES.filter(puzzleOpen);
  const from = afterId ? open.findIndex(p => p.id === afterId) + 1 : 0;
  return [...open.slice(from), ...open.slice(0, from)].find(p => starsFor(p.id) < 3 && p.id !== afterId) || null;
}

export const defendedFor = id => DOCKS.dv[id] || 0;

// Record a finished voyage: keeps the best stars, counts toward Decomposition on the skill map. out: docks-plan's judge().
export function finishSail(id, out) {
  const p = puzzleById(id); if (!p) return null;
  const before = starsFor(id), was = LEVELS.map(l => levelOpen(l.n));
  DOCKS.best[id] = Math.max(before, out.stars);
  DOCKS.tries++;
  save();
  const misses = [...(out.cut && !out.cut.ok ? [`cut:${out.cut.how === 'layers' || out.cut.how === 'whole' ? out.cut.how : 'slice'}`] : []), ...out.wrong.map(w => `${w.want === 'now' ? 'missing' : w.got === 'now' ? 'decoy' : 'bin'}:${w.id}`), ...out.redo.map(x => `order:${x.id}`), ...out.harm.map(x => `order:${x.id}`), ...(out.late ? ['late:ship'] : [])];
  recordDrill({ kind: 'decomp', seed: PUZZLES.indexOf(p) + 1 }, out.stars, 3, { misses });
  return { best: out.stars > before, cleared: out.stars >= 2, opened: LEVELS.filter((l, i) => !was[i] && levelOpen(l.n)).map(l => l.n) };
}
// The voyage earned three stars and every "why" question was right.
export function markDefended(id) { if (!puzzleById(id)) return; DOCKS.dv[id] = Math.min(9, defendedFor(id) + 1); save(); }

/* ---------- First Crate ---------- */
// Eight quick calls from eight different jobs, each with its own fact. options: the first crate first, the second first, both at once.
export const BOTH = 'Both at the same time';
export function drillSet(seed) {
  const r = rng(seed), out = [];
  for (const p of shuffled(r, PUZZLES)) { if (out.length >= DRILL_N) break; const q = quickCall(p, r); if (q) out.push({ ...q, options: [...q.labels, BOTH] }); }
  return out;
}
export function finishDrill(seed, picks, secs = 0) {
  const qs = drillSet(seed);
  const res = qs.map((q, i) => ({ ...q, picked: picks[i], ok: picks[i] === q.answer }));
  const right = res.filter(x => x.ok).length;
  const best = right > DOCKS.drill.best;
  DOCKS.drill.tries++; DOCKS.drill.best = Math.max(DOCKS.drill.best, right);
  save();
  recordDrill({ kind: 'decomp', seed }, right, qs.length, { misses: res.filter(x => !x.ok).map(x => `${x.pid}:${x.then}`) });
  return { res, right, total: qs.length, best, secs, fast: secs > 0 && secs < 8 * qs.length };
}
