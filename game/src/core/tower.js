// The Spire: a 12-floor question tower north of the city. Each floor is four drill questions; three right clears it
// and opens the next floor. Every fourth floor is a mixed boss floor with one question from each drill kind.
// Pure logic and saved state only (no DOM), so node tests can drive it.
import { store } from './storage.js';
import { makeDrill, gradeAnswer, kindOf } from './drills.js';
import { recordDrill } from './career.js';

export const CLEAR_AT = 3;
export const FLOORS = [
  { n: 1, kind: 'framing', name: 'Lobby', band: 'Basics' },
  { n: 2, kind: 'injection', name: 'Mail room', band: 'Basics' },
  { n: 3, kind: 'stats', name: 'Records', band: 'Basics' },
  { n: 4, boss: true, kinds: ['framing', 'injection', 'stats', 'judge'], name: 'First landing', band: 'Basics' },
  { n: 5, kind: 'stats', name: 'Counting house', band: 'Evals and stats' },
  { n: 6, kind: 'judge', name: 'Grading hall', band: 'Evals and stats' },
  { n: 7, kind: 'stats', name: 'Observatory', band: 'Evals and stats' },
  { n: 8, boss: true, kinds: ['stats', 'judge', 'framing', 'stats'], name: 'Second landing', band: 'Evals and stats' },
  { n: 9, kind: 'injection', name: 'Gatehouse', band: 'Safety and judgment' },
  { n: 10, kind: 'judge', name: 'Bench', band: 'Safety and judgment' },
  { n: 11, kind: 'injection', name: 'Watchtower', band: 'Safety and judgment' },
  { n: 12, boss: true, kinds: ['injection', 'judge', 'stats', 'framing'], name: 'The top', band: 'Safety and judgment' },
];
export const TOP = FLOORS.length;
export const floorOf = n => FLOORS.find(f => f.n === n) || null;
export const floorLabel = f => f.boss ? 'Mixed boss floor' : (kindOf(f.kind) || {}).label || f.kind;

const fresh = () => ({ top: 0, tries: {}, best: {}, run: null });
export const TOWER = fresh();
export function loadTower() {
  const s = store.get('tower', null);
  Object.assign(TOWER, fresh());
  if (s && typeof s === 'object') {
    TOWER.top = Math.max(0, Math.min(TOP, s.top | 0));
    if (s.tries && typeof s.tries === 'object') TOWER.tries = { ...s.tries };
    if (s.best && typeof s.best === 'object') TOWER.best = { ...s.best };
    if (s.run && floorOf(s.run.n) && Number.isFinite(s.run.seed)) TOWER.run = { n: s.run.n, seed: s.run.seed >>> 0, i: s.run.i | 0, res: Array.isArray(s.run.res) ? s.run.res : [], done: !!s.run.done };
  }
  return TOWER;
}
const save = () => store.set('tower', TOWER);
export function resetTower() { Object.assign(TOWER, fresh()); store.del('tower'); }
loadTower();

// Floors you may climb: every cleared floor (to practise again) and the next one up.
export const canClimb = n => !!floorOf(n) && n <= Math.min(TOP, TOWER.top + 1);
export const nextFloor = () => Math.min(TOP, TOWER.top + 1);
export const allClear = () => TOWER.top >= TOP;

function hashSeed(n, t) { let h = (n * 2654435761 ^ (t + 1) * 40503 ^ 0x9e3779b9) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0; return h || 1; }

// The four questions for a floor. A normal floor is one drill; a boss floor takes question k from a drill of kinds[k].
export function floorQuestions(n, seed) {
  const f = floorOf(n); if (!f) return null;
  if (!f.boss) { const d = makeDrill(f.kind, seed); return d ? { title: `Floor ${n}: ${f.name}`, intro: d.intro, kinds: d.questions.map(() => f.kind), questions: d.questions, drill: d } : null; }
  const qs = [], kinds = [];
  f.kinds.forEach((k, i) => { const d = makeDrill(k, (seed + i * 7919) >>> 0); const q = d && d.questions[i % d.questions.length]; if (q) { qs.push({ ...q, prompt: String(q.prompt).replace(/^Same table\.\s*/, 'From the table: ') }); kinds.push(k); } });
  return { title: `Floor ${n}: ${f.name}`, intro: 'One question from each kind of drill. Three right and you reach the landing.', kinds, questions: qs, drill: null };
}

export function startFloor(n) {
  if (!canClimb(n)) return null;
  const t = (TOWER.tries[n] = (TOWER.tries[n] | 0) + 1);
  TOWER.run = { n, seed: hashSeed(n, t), i: 0, res: [], done: false };
  save();
  return TOWER.run;
}
export function currentRun() {
  const r = TOWER.run; if (!r) return null;
  const fq = floorQuestions(r.n, r.seed); if (!fq) { TOWER.run = null; save(); return null; }
  return { ...r, ...fq, floor: floorOf(r.n) };
}
export function answerRun(raw) {
  const r = TOWER.run; if (!r || r.done) return null;
  const fq = floorQuestions(r.n, r.seed); const q = fq.questions[r.i]; if (!q || r.res[r.i]) return null;
  const g = gradeAnswer(q, raw);
  r.res[r.i] = { ok: g.ok, given: g.given };
  save();
  return g;
}
export function nextQuestion() {
  const r = TOWER.run; if (!r || r.done || !r.res[r.i]) return null;
  r.i++;
  const fq = floorQuestions(r.n, r.seed);
  if (r.i >= fq.questions.length) return finishRun();
  save();
  return { more: true };
}
// Score the floor. Normal floors also count as a drill on the skill map; boss floors don't (they mix skills).
export function finishRun() {
  const r = TOWER.run; if (!r) return null;
  const fq = floorQuestions(r.n, r.seed);
  const ok = r.res.filter(x => x && x.ok).length, total = fq.questions.length;
  const cleared = ok >= CLEAR_AT;
  const firstClear = cleared && r.n > TOWER.top;
  if (!r.done) {
    r.done = true; r.i = total;
    TOWER.best[r.n] = Math.max(TOWER.best[r.n] | 0, ok);
    if (cleared && r.n > TOWER.top) TOWER.top = r.n;
    if (fq.drill) recordDrill(fq.drill, ok, total, { misses: fq.questions.filter((q, k) => !(r.res[k] && r.res[k].ok)).map(q => q.id) });
    save();
  }
  return { n: r.n, ok, total, cleared, firstClear, top: TOWER.top };
}
export function leaveRun() { TOWER.run = null; save(); }
export function towerLine() {
  if (allClear()) return 'All 12 floors cleared.';
  return TOWER.top ? `Floor ${TOWER.top} of ${TOP} cleared. Next: floor ${nextFloor()}.` : `12 floors. Start on floor 1.`;
}
