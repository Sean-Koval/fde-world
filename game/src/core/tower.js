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
// Who runs each floor, and how they sound. Lines are short so they fit a speech bubble and the challenge card.
// greet: said once when you walk up; intro: top of the challenge; right / wrong: after an answer; cleared / failed: the result.
export const MASTERS = {
  1: { id: "tw-concierge", name: "Marisol", title: "Concierge", seed: 31,
    greet: "Welcome to the Spire. Every visitor tells me what they want. My job is to find out what they need.",
    intro: "Four visitors, four requests. For each one, pick the first question that finds the real problem.",
    right: ["That question would save a week of building the wrong thing.", "Yes. Diagnose before you prescribe.", "Good. Now we know what to ask about."],
    wrong: ["That jumps to a solution before we know the problem.", "Close, but it assumes the answer.", "That one tells them what to build. Ask first."],
    cleared: "You ask before you build. The stairs are yours.", failed: "Come back to the desk any time. New visitors arrive every hour." },
  2: { id: "tw-postmaster", name: "Okafor", title: "Postmaster", seed: 47,
    greet: "Mind the sacks. Some of these letters carry more than news. Some carry orders.",
    intro: "Each parcel holds text a model will read. Pick the control that actually stops it from steering the tools.",
    right: ["Stamped and sorted. That one can't give orders.", "Right. Data stays data.", "Good. The tools never take orders from the mail."],
    wrong: ["Asking the model nicely won't stop a forged letter.", "That filter would miss the next trick.", "The letter still reaches the tools that way."],
    cleared: "Nothing gets past your sorting. Up you go.", failed: "Sorting takes practice. The mail never stops coming." },
  3: { id: "tw-archivist", name: "Bram", title: "Archivist", seed: 58,
    greet: "Shh. Every shelf here is an eval run. Most of the differences between them are noise.",
    intro: "Two runs, two pass rates. Work out whether the jump is real before anyone ships it.",
    right: ["Filed correctly. The numbers back you.", "Yes. That one holds up.", "Right to the decimal."],
    wrong: ["Check the sample size before you trust the jump.", "Not quite. Run the standard error again.", "That reads noise as signal."],
    cleared: "The records agree with you. The stairs are open.", failed: "Pull the files and try again. The runs change each visit." },
  4: { id: "tw-skeptic", name: "Ms. Vance", title: "Skeptical sponsor", seed: 64, boss: true,
    greet: "So you're the one who wants my budget. Convince me. Four questions, one from each floor below.",
    intro: "The sponsor asks one question from each floor below. Three good answers win the landing.",
    right: ["Hm. That's a fair answer.", "All right, I'll grant you that one.", "Fine. You know your numbers."],
    wrong: ["That's exactly what I was worried about.", "You'd lose my board with that answer.", "No. Try that in my meeting and we're done."],
    cleared: "You've earned the next four floors. Don't make me regret it.", failed: "Not today. Come back when you can answer all four." },
  5: { id: "tw-teller", name: "Quill", title: "Head teller", seed: 72,
    greet: "In the counting house we only pay out on real differences. Bring your sums.",
    intro: "Pass rates, wins and losses. Count carefully: one slip and the wrong model ships.",
    right: ["Counted true.", "The ledger balances.", "Paid out. That difference is real."],
    wrong: ["The ledger doesn't balance on that one.", "Recount: you've missed the noise.", "That would pay out on luck."],
    cleared: "Your accounts are in order. Upstairs with you.", failed: "The counting house is open every day. Try another ledger." },
  6: { id: "tw-professor", name: "Professor Hale", title: "Head of the grading hall", seed: 83,
    greet: "This hall grades the graders. An LLM judge is only as good as its agreement with people.",
    intro: "Here is a judge and a panel of people. Read the table and decide how far to trust the judge.",
    right: ["Top marks.", "Precisely. Agreement beyond chance is what counts.", "A careful reading."],
    wrong: ["Raw agreement flatters a judge. Look at kappa.", "Check the false passes before you trust it.", "That would let the judge grade its own homework."],
    cleared: "You grade the graders well. The stairs are open.", failed: "Revise the rubric and sit the paper again." },
  7: { id: "tw-astronomer", name: "Sato", title: "Astronomer", seed: 91,
    greet: "Up here we measure faint lights. Most stars you think you see are just noise on the lens.",
    intro: "Small effects, wide error bars. Tell me which signals are real and how many samples you'd need.",
    right: ["A clear sighting.", "Yes. Enough samples to see it.", "Well measured."],
    wrong: ["That star is a smudge on the lens.", "Too few samples to see that far.", "The error bars swallow that one."],
    cleared: "Your eyes are sharp. Climb on.", failed: "The sky will be here tomorrow. Try another night." },
  8: { id: "tw-auditor", name: "The Auditor", title: "Evals auditor", seed: 103, boss: true,
    greet: "I audit every eval claim made in this tower. Most don't survive. Let's see if yours do.",
    intro: "The auditor checks your evals from every angle. Three good answers pass the audit.",
    right: ["Noted. That holds up to audit.", "Acceptable.", "The evidence supports you."],
    wrong: ["That claim fails audit.", "Where's your sample size?", "I've seen that mistake ship to production."],
    cleared: "Audit passed. The top four floors are open to you.", failed: "Audit failed. Fix the findings and come back." },
  9: { id: "tw-warden", name: "Warden Rook", title: "Gatehouse warden", seed: 117,
    greet: "Nothing enters the agent's tools without passing my gate. Not even a polite request.",
    intro: "Strangers at the gate, each with a message for the model. Choose the control that keeps the gate shut.",
    right: ["Gate holds.", "Right. Untrusted stays outside.", "Good. That one stays at the gate."],
    wrong: ["You just opened the gate.", "A sign on the gate won't stop them.", "That one walks straight in."],
    cleared: "You keep a good gate. Go on up.", failed: "The gate needs a steadier hand. Try again." },
  10: { id: "tw-judge", name: "Judge Alder", title: "Presiding judge", seed: 126,
    greet: "The bench decides whether a judge may rule on its own. Evidence, please.",
    intro: "Each case is an LLM judge asking for authority. Decide what you'd let it gate.",
    right: ["Sustained.", "A sound ruling.", "The bench agrees."],
    wrong: ["Overruled.", "The evidence doesn't support that.", "You'd hand the gavel to a coin flip."],
    cleared: "Court is adjourned. The stairs are yours.", failed: "Case dismissed for now. Bring better evidence." },
  11: { id: "tw-lookout", name: "Fen", title: "Lookout", seed: 139,
    greet: "From up here you can see every trick coming: hidden text, fake system notes, poisoned pages.",
    intro: "Something is coming over the wall in each case. Name the control that actually stops it.",
    right: ["Spotted and stopped.", "Good eyes.", "That one never reaches the tools."],
    wrong: ["It slipped past you.", "That watches the wrong wall.", "Filters miss the next disguise."],
    cleared: "Sharp watch. One floor left.", failed: "Keep watching. They'll try again, and so can you." },
  12: { id: "tw-redteam", name: "Nyx", title: "Red teamer", seed: 151, boss: true,
    greet: "You made it to the top. I break systems for a living. Last test: one question from every floor.",
    intro: "The red teamer attacks from every side. Three good answers and the Spire is yours.",
    right: ["Hm. That blocks me.", "Annoyingly correct.", "I'll need a better attack."],
    wrong: ["Got you.", "That's the hole I was looking for.", "Easy. Next."],
    cleared: "You held. The Spire is yours.", failed: "I win this round. Come back up when you're ready." },
};
export const masterOf = n => MASTERS[n] || null;
// How each floor looks inside. band: palette family; view: what the windows show (rises as you climb).
export const THEMES = {
  basics: { wall: '#b98b5e', wallDark: '#8a6440', trim: '#f2c14e', floorA: '#8a5a36', floorB: '#7a4e2e', floorKind: 'planks', rug: '#a23e3e' },
  evals: { wall: '#2f5d4f', wallDark: '#21443a', trim: '#d9a441', floorA: '#6f4a2c', floorB: '#5d3d24', floorKind: 'parquet', rug: '#1f4a6b' },
  safety: { wall: '#454866', wallDark: '#33354d', trim: '#9fb4e8', floorA: '#5a5c6e', floorB: '#4c4e5e', floorKind: 'flags', rug: '#5a2f6b' },
};
export const themeOf = n => n <= 4 ? THEMES.basics : n <= 8 ? THEMES.evals : THEMES.safety;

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
