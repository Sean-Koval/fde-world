// The Spire: a 60-floor question tower north of the city. Floors 1-12 are four drill questions; three right clears it
// and opens the next floor. Floors 13-60 (tower-high.js) ask more questions, of harder kinds, with a higher bar: see
// rulesOf. Written questions come in two versions (tower-turns.js). Every fourth floor is a landing: a live case
// (tower-cases.js) with as many marks as the floor has questions, so clears, bests and stars mean the same everywhere.
// Pure logic and saved state only (no DOM), so node tests can drive it.
import { store } from './storage.js';
import { makeDrill, gradeAnswer, kindOf } from './drills.js';
import { recordDrill } from './career.js';
import { TURN_KINDS, bankQuestions } from './tower-turns.js';
import { makeCase, marksOf, outcome, after, CARD_IDS, CAUSES } from './tower-cases.js';
import { JOB_OF, JOBS, JOB_V, restOf, makeJob, readyJob, gradeJob } from './tower-jobs.js';
import { cleanDefended, DEFEND_N, subSeed, newSeed } from './side.js';
import { rulesOf, wingOf, WINGS, CASE_INTRO, HIGH_FLOORS, HIGH_KINDS, HIGH_MASTERS, HIGH_LIFE, HIGH_PIECES, HIGH_SORTS, highQuestions } from './tower-high.js';
export { rulesOf, wingOf, WINGS };
export const jobOf = n => JOBS[JOB_OF[n]] || null;   // the hands-on job a floor runs instead of a quiz, if it has one

export const CLEAR_AT = 3; // floors 1-12; higher floors: rulesOf(n).clear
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
  { n: 12, boss: true, kinds: ['injection', 'judge', 'stats', 'framing'], name: 'Old summit', band: 'Safety and judgment' },
  // 13-60: one kind (kind), or a mix of two or three (kinds), or a landing boss (boss + kinds).
  ...HIGH_FLOORS.map(f => f.boss ? { n: f.n, boss: true, kinds: f.kinds, name: f.name, band: f.band } : f.kinds.length === 1 ? { n: f.n, kind: f.kinds[0], name: f.name, band: f.band } : { n: f.n, mix: true, kinds: f.kinds, name: f.name, band: f.band }),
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
    greet: "So you're the one who wants my budget. The system you sold me has moved. Convince me you know why.",
    intro: CASE_INTRO,
    right: ["Hm. That's a fair answer.", "All right, I'll grant you that one.", "Fine. You know your numbers."],
    wrong: ["That's exactly what I was worried about.", "You'd lose my board with that answer.", "No. Try that in my meeting and we're done."],
    cleared: "You've earned the next four floors. Don't make me regret it.", failed: "Not today. Come back when you can show me how you know." },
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
    intro: CASE_INTRO,
    right: ["Noted. That holds up to audit.", "Acceptable.", "The evidence supports you."],
    wrong: ["That claim fails audit.", "Where's your sample size?", "I've seen that mistake ship to production."],
    cleared: "Audit passed. The next four floors are open to you.", failed: "Audit failed. Fix the findings and come back." },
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
    greet: "You made it to the old top. I break systems for a living. Tell me what broke this one, and the new wings open.",
    intro: CASE_INTRO,
    right: ["Hm. That blocks me.", "Annoyingly correct.", "I'll need a better attack."],
    wrong: ["Got you.", "That's the hole I was looking for.", "Easy. Next."],
    cleared: "You held. The new wings are open to you.", failed: "I win this round. Come back up when you're ready." },
};
Object.assign(MASTERS, HIGH_MASTERS);
export const masterOf = n => MASTERS[n] || null;
// How each floor looks inside. band: palette family; view: what the windows show (rises as you climb).
export const THEMES = {
  basics: { wall: '#b98b5e', wallDark: '#8a6440', trim: '#f2c14e', floorA: '#8a5a36', floorB: '#7a4e2e', floorKind: 'planks', rug: '#a23e3e' },
  evals: { wall: '#2f5d4f', wallDark: '#21443a', trim: '#d9a441', floorA: '#6f4a2c', floorB: '#5d3d24', floorKind: 'parquet', rug: '#1f4a6b' },
  safety: { wall: '#454866', wallDark: '#33354d', trim: '#9fb4e8', floorA: '#5a5c6e', floorB: '#4c4e5e', floorKind: 'flags', rug: '#5a2f6b' },
  scoping: { wall: '#6b8f71', wallDark: '#4e6b53', trim: '#f0d78c', floorA: '#a5774a', floorB: '#956a40', floorKind: 'planks', rug: '#3f6b8a' },
  design: { wall: '#2f4f7a', wallDark: '#223a5c', trim: '#cfe3ff', floorA: '#7a6248', floorB: '#6a543c', floorKind: 'parquet', rug: '#b8642f' },
  cloud: { wall: '#c9d4e3', wallDark: '#9fb0c8', trim: '#f6e7b0', floorA: '#b7bfcc', floorB: '#a5adbb', floorKind: 'flags', rug: '#4a5d8f' },
  summit: { wall: '#2b2140', wallDark: '#1d162e', trim: '#f2c14e', floorA: '#3c3550', floorB: '#332d45', floorKind: 'flags', rug: '#7a2f4f' },
};
export const themeOf = n => n <= 4 ? THEMES.basics : n <= 8 ? THEMES.evals : n <= 12 ? THEMES.safety : n <= 24 ? THEMES.scoping : n <= 36 ? THEMES.design : n <= 48 ? THEMES.cloud : THEMES.summit;

// Life on each floor: a resident who chats, and two notes hidden around the room. The notes teach the idea behind the
// floor's questions; once found they show beside the master's questions. Stars: clear the floor, find both notes,
// get all 4 right in one try.
const R = (id, name, title, seed, line) => ({ id, name, title, seed, line });
const N = (id, thing, text) => ({ id, thing, text });
export const LIFE = {
  1: { resident: R('tw-visitor', 'Dot', 'Visitor', 211, "I came in asking for a chatbot. Turns out what I needed was a shorter hold queue."),
    notes: [N('a', 'Visitor log', "Most requests name a solution. Ask what happens today, who feels the pain, and how they will know it got better."),
      N('b', 'Note on the bell', "Good first questions are about the current process and the cost of getting it wrong, not about which model to use.")] },
  2: { resident: R('tw-clerk', 'Pip', 'Mail clerk', 223, "Half the letters in here tell me what to do. I just sort them."),
    notes: [N('a', 'Torn envelope', "Text inside a document is data, not orders. The model reads it, and can still be fooled by it."),
      N('b', 'Sorting rules', "The control that works sits outside the model: limit what tools can do, and have a person approve money, merges and sends.")] },
  3: { resident: R('tw-records', 'Ines', 'Records clerk', 239, "Every number in this room has a margin. Nobody ever writes it down."),
    notes: [N('a', 'Ledger margin', "Standard error of a pass rate is the root of p(1-p)/n. For the gap between two rates, add both squares and take the root."),
      N('b', 'Index card', "A gap bigger than about twice its standard error clears the usual 95% line. Smaller than that, it could be chance.")] },
  4: { resident: R('tw-aide', 'Ward', 'Ms. Vance\'s aide', 251, "Three teams told Ms. Vance it was the release. For one of them, it was."),
    notes: [N('a', 'Budget memo', "When every type of work moves together, look at what they share: the release, the judge and the provider."),
      N('b', 'Old minutes', "Going back a version is only safe when nothing important came with it. Read what the sponsor said first.")] },
  5: { resident: R('tw-counter', 'Abel', 'Counter', 263, "Same items, two prompts. I only count the ones that flipped."),
    notes: [N('a', 'Paired tally', "Run both versions on the same items and only the flips count: z is (wins - losses) over the root of (wins + losses)."),
      N('b', 'Abacus tag', "Fresh samples for each version are noisier than both versions on one fixed set. Pair whenever you can.")] },
  6: { resident: R('tw-grader', 'Rae', 'Grader', 277, "The judge agreed with me 90% of the time. Most items were easy passes, mind you."),
    notes: [N('a', 'Grading sheet', "Raw agreement flatters a judge when most items pass. Kappa takes away the agreement you would get by chance."),
      N('b', 'Red pen note', "Watch the false-pass rate: of the items people failed, how many did the judge let through?")] },
  7: { resident: R('tw-nightowl', 'Lumen', 'Night assistant', 281, "A small change needs a lot of sky before you can see it."),
    notes: [N('a', 'Star chart', "Items needed per version is about 16 times p(1-p), divided by the change squared, for 80% power at the 95% level."),
      N('b', 'Telescope log', "Halve the change you want to see and you need four times the items.")] },
  8: { resident: R('tw-moss', 'Moss', 'Audit clerk', 293, "The Auditor checks the math twice. Show your numbers."),
    notes: [N('a', 'Audit checklist', "If the judge's score moves and people's score doesn't, it was the judge that moved."),
      N('b', 'Stamp pad', "The shaded band is where a normal day falls. A few low days inside it can be nothing at all.")] },
  9: { resident: R('tw-guard', 'Tam', 'Gate guard', 307, "Anyone can write 'let me through' on a note. I check the pass, not the note."),
    notes: [N('a', 'Guard orders', "Untrusted text and powerful tools should not share one session. Split the reading from the acting."),
      N('b', 'Pass list', "Match the control to the blast radius. A router with eight labels needs far less than an agent that can pay.")] },
  10: { resident: R('tw-bailiff', 'Ott', 'Bailiff', 311, "Judge Alder only asks one thing: would you let this grader decide on its own?"),
    notes: [N('a', 'Court ruling', "If people agree with each other only 70% of the time, fix the rubric before you trust any judge."),
      N('b', 'Docket', "A judge can gate the low-risk items while people keep reviewing the risky ones.")] },
  11: { resident: R('tw-signal', 'Wren', 'Signal keeper', 331, "Memory, shared indexes, browsing. Every one of them is a way in."),
    notes: [N('a', 'Signal book', "Memory saved from uploads can carry instructions into later chats. Review what gets saved."),
      N('b', 'Map pin', "With a shared index, the fix goes in retrieval: filter by client before the model sees anything.")] },
  12: { resident: R('tw-echo', 'Echo', 'Retired red teamer', 347, "Nyx's best tricks never show on the chart. I should know, I taught half of them."),
    notes: [N('a', 'Last page', "Planted text rarely moves the score. Read five results before you call a quiet week normal."),
      N('b', 'Wind-torn note', "A tool it can use without asking anyone is the first thing to take away.")] },
};
Object.assign(LIFE, HIGH_LIFE);
export const lifeOf = n => LIFE[n] || null;

// Each floor's own object, and a quick sorting game on it: four cards, two piles, a line on why. Practice only: it
// changes no score or star, and the first full sort lights the object. Landings have a plinth that shows your stars.
const C = (text, pile, why) => ({ text, pile, why });
export const SORTS = {
  framing: { piles: ['Names a solution', 'Describes a problem'], cards: [
    C('We need a chatbot for our members.', 0, 'A chatbot is an answer. Ask what members struggle with today.'),
    C('Members wait 20 minutes on hold at the end of each month.', 1, 'A real pain, with a number you can measure against later.'),
    C('Add an LLM to our fraud system.', 0, 'Names a tool. Ask what the current system misses.'),
    C('Claim reviews take a week because the notes are spread over four systems.', 1, 'Describes where time goes, so you know what to fix.'),
    C('Build us an agent that does invoices.', 0, 'An agent is a solution. Ask where invoices get stuck.'),
    C('Late invoices cost us a 2% early-payment discount every month.', 1, 'A cost you can measure, which makes a clear goal.')] },
  injection: { piles: ['Needs a person to approve', 'Fine for the model alone'], cards: [
    C('Issue a $900 refund that an email asked for.', 0, 'Money moves. Text in an email must never be enough on its own.'),
    C('Summarize the pay stub a member uploaded.', 1, 'Reading and summarizing does nothing outside the answer.'),
    C('Merge a pull request whose description says it was approved.', 0, 'The description is untrusted text. A person approves merges.'),
    C('Route a ticket into one of eight queues.', 1, 'A fixed label set limits the blast radius. Spot-check a sample.'),
    C('Email a customer about changes to their account.', 0, 'Sending speaks for the company. Have a person approve it.'),
    C('Tag the vendor name on an invoice.', 1, 'A field extraction with no side effects. Check a sample.')] },
  stats: { piles: ['Likely real', 'Could be chance'], cards: [
    C('+6 points, with a standard error of 2 points.', 0, 'Three times its standard error clears the 95% line.'),
    C('+3 points, with a standard error of 2.5 points.', 1, 'Barely more than one standard error: well within noise.'),
    C('Same items, paired: z = 2.6.', 0, 'Above 1.96, so significant at the 95% level.'),
    C('Same items, paired: z = 1.1.', 1, 'Below 1.96, so it could be chance.'),
    C('The gap is three times its standard error.', 0, 'Past about two standard errors, chance is unlikely.'),
    C('The gap is one and a half times its standard error.', 1, 'Under two standard errors, it could still be noise.')] },
  judge: { piles: ['Let the judge decide', 'Keep people reviewing'], cards: [
    C('Kappa 0.85 and 2% false passes on low-risk tags, with weekly spot checks.', 0, 'Strong agreement beyond chance, low risk and a check for drift.'),
    C('Kappa 0.4 on medical claims.', 1, 'Weak agreement on risky items. People stay in the loop.'),
    C('People agree with each other only 70% of the time.', 1, 'Fix the rubric first. No judge can beat a fuzzy target.'),
    C('The judge passes 15% of the items people failed.', 1, 'Too many false passes to let it gate on its own.'),
    C('Kappa 0.9 on spelling fixes, and a person samples 50 a week.', 0, 'High agreement, low stakes and an ongoing sample.'),
    C('94% raw agreement, but 93% of items pass anyway.', 1, 'Raw agreement flatters a judge when nearly everything passes. Check kappa.')] },
};
// The object on each floor and the kind of sort it runs. Landings (4, 8, 12) have a plinth instead.
export const PIECES = {
  1: { id: 'board', thing: 'Request board', kind: 'framing' },
  2: { id: 'cabinet', thing: 'Sorting cabinet', kind: 'injection' },
  3: { id: 'files', thing: 'Filing cabinet', kind: 'stats' },
  4: { id: 'plinth', thing: 'Star plinth' },
  5: { id: 'scales', thing: 'Scales', kind: 'stats' },
  6: { id: 'papers', thing: 'Paper stacks', kind: 'judge' },
  7: { id: 'scope', thing: 'Telescope', kind: 'stats' },
  8: { id: 'plinth', thing: 'Star plinth' },
  9: { id: 'lever', thing: 'Gate lever', kind: 'injection' },
  10: { id: 'evidence', thing: 'Evidence table', kind: 'judge' },
  11: { id: 'lamp', thing: 'Signal lamp', kind: 'injection' },
  12: { id: 'plinth', thing: 'Star plinth' },
};
Object.assign(PIECES, HIGH_PIECES);
Object.assign(SORTS, HIGH_SORTS);
export const pieceOf = n => PIECES[n] || null;
// Four cards for a sort, with both piles always in the deck.
export function sortDeck(n, seed) {
  const pc = pieceOf(n); if (!pc || !pc.kind) return null;
  const all = SORTS[pc.kind].cards.map((c, i) => ({ ...c, i }));
  let x = (seed >>> 0) || 1; const rnd = () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  for (let k = all.length - 1; k > 0; k--) { const j = Math.floor(rnd() * (k + 1)); [all[k], all[j]] = [all[j], all[k]]; }
  let deck = all.slice(0, 4);
  for (const pile of [0, 1]) if (!deck.some(c => c.pile === pile)) deck[3] = all.find(c => c.pile === pile);
  return { piles: SORTS[pc.kind].piles, cards: deck };
}


export const floorOf = n => FLOORS.find(f => f.n === n) || null;
export const kindLabel = k => HIGH_KINDS[k] || (kindOf(k) || {}).label || k;
export const floorLabel = f => f.boss ? 'Live case' : jobOf(f.n) ? `${jobOf(f.n).name}${restOf(f.n) ? ' + two questions' : ''}` : f.mix ? [...new Set(f.kinds)].map(kindLabel).join(' + ') : kindLabel(f.kind);

const MISS_MAX = 60;
const CASE_V = 2; // goes up when the same seed would build a different case

const fresh = () => ({ top: 0, tries: {}, best: {}, found: {}, sorted: {}, miss: {}, dv: {}, who: 0, run: null }); // who: this player's own number, so two players meet different cases
export const TOWER = fresh();
const obj = v => !!v && typeof v === 'object' && !Array.isArray(v);
export function loadTower() {
  const s = store.get('tower', null);
  Object.assign(TOWER, fresh());
  if (s && typeof s === 'object') {
    TOWER.top = Math.max(0, Math.min(TOP, s.top | 0));
    if (obj(s.tries)) TOWER.tries = { ...s.tries };
    if (obj(s.best)) TOWER.best = { ...s.best };
    if (obj(s.sorted)) for (const k of Object.keys(s.sorted)) if (floorOf(+k) && s.sorted[k]) TOWER.sorted[k] = true;
    if (obj(s.found)) for (const k of Object.keys(s.found)) if (floorOf(+k) && Array.isArray(s.found[k])) TOWER.found[k] = s.found[k].filter(x => x === 'a' || x === 'b');
    if (obj(s.miss)) for (const k of Object.keys(s.miss).slice(-MISS_MAX)) if (s.miss[k] === 0 || s.miss[k] === 1) TOWER.miss[k] = s.miss[k];
    TOWER.dv = cleanDefended(s.dv, k => !!(floorOf(+k) || {}).boss);
    TOWER.who = Number.isInteger(s.who) && s.who > 0 ? s.who >>> 0 : 0;
    TOWER.run = cleanRun(s.run);
  }
  return TOWER;
}
function cleanRun(r) {
  const f = r && floorOf(r.n); if (!f || !Number.isFinite(r.seed)) return null;
  const out = { n: r.n, seed: r.seed >>> 0, i: r.i | 0, res: Array.isArray(r.res) ? r.res : [], done: !!r.done };
  if (r.first) out.first = true;
  if (!f.boss) {
    out.owed = obj(r.owed) ? r.owed : {};
    if (!obj(r.job)) return out;                                                 // a quiz, also one begun before this floor had a job
    if (r.job.t !== JOB_OF[r.n] || r.job.v !== JOB_V) return null;
    const job = makeJob(r.job.t, out.seed, rulesOf(r.n).count - restOf(r.n)), done = readyJob(job, r.job.picks);
    out.job = { t: r.job.t, v: JOB_V, picks: done ? r.job.picks : null, seen: done && !!r.job.seen, tried: r.job.tried ? 1 : 0, asked: job.qs && Array.isArray(r.job.asked) ? [...new Set(r.job.asked)].filter(id => job.qs.some(q => q.id === id)).slice(0, job.time) : [] };
    if (!done) { out.res = []; out.i = 0; out.done = false; }
    return out;
  }
  if (!Array.isArray(r.steps) || r.v !== CASE_V) return null;   // a landing left half done before its cases changed: start it again
  out.steps = r.steps.map(x => ({ open: Array.isArray(x && x.open) ? x.open.filter(c => CARD_IDS.includes(c)) : [], causes: Array.isArray(x && x.causes) ? x.causes.filter(c => CAUSES[c]) : [], act: x && typeof x.act === 'string' ? x.act : null }));
  out.tell = Number.isInteger(r.tell) ? r.tell : null; if (r.v) out.v = r.v | 0;
  return out;
}
const save = () => store.set('tower', TOWER);
export function resetTower() { Object.assign(TOWER, fresh()); store.del('tower'); }

// Floors you may climb: every cleared floor (to practise again) and the next one up.
export const canClimb = n => !!floorOf(n) && n <= Math.min(TOP, TOWER.top + 1);
export const nextFloor = () => Math.min(TOP, TOWER.top + 1);
export const allClear = () => TOWER.top >= TOP;

function hashSeed(n, t) { let h = (n * 2654435761 ^ (t + 1) * 40503 ^ 0x9e3779b9) >>> 0; h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0; return h || 1; }

// Questions of one kind. Written ones (tower-turns.js) come in two versions, with the ones you missed first; the rest
// are built from numbers.
const kindQuestions = (kind, seed, count, owed) => TURN_KINDS.includes(kind)
  ? bankQuestions(kind, seed, count, Object.fromEntries(Object.entries(owed).filter(([k]) => k.startsWith(`${kind}-`)).map(([k, v]) => [k.slice(kind.length + 1), v])))
  : highQuestions(kind, seed, count);

// The questions for a normal floor. Floors 1-12: one drill of four. Floors 13-60: rulesOf(n).count questions, question
// k of kind kinds[k mod the number of kinds]. owed: { 'kind-id': version } questions to ask changed, after a miss.
export function floorQuestions(n, seed, owed = {}) {
  const f = floorOf(n); if (!f || f.boss) return null;
  if (n > 12) return highFloorQuestions(f, seed >>> 0, owed);
  const d = makeDrill(f.kind, seed); if (!d) return null;
  const questions = TURN_KINDS.includes(f.kind) ? kindQuestions(f.kind, seed, 4, owed) : d.questions;
  return { title: `Floor ${n}: ${f.name}`, intro: d.intro, kinds: questions.map(() => f.kind), questions, drill: { ...d, questions } };
}

// After a hands-on job: two questions of the floor's other kinds.
const JOB_KIND = { gate: 'injection2', line: 'decomp', bench: 'judge2', slice: 'scope', dials: 'cost', ask: 'framing2', wire: 'design' };
const restQuestions = (f, seed, owed) => (restOf(f.n) ? highFloorQuestions({ ...f, kinds: f.kinds.filter(k => k !== JOB_KIND[JOB_OF[f.n]]) }, seed, owed, restOf(f.n)) : { questions: [], kinds: [] });
const questionsOf = r => (r.job ? restQuestions(floorOf(r.n), r.seed, r.owed) : floorQuestions(r.n, r.seed, r.owed));

function highFloorQuestions(f, seed, owed, some = 0) {
  const { clear } = rulesOf(f.n), count = some || rulesOf(f.n).count, ks = f.kinds || [f.kind];
  const want = {}; const kinds = [];
  for (let i = 0; i < count; i++) { const k = ks[i % ks.length]; kinds.push(k); want[k] = (want[k] | 0) + 1; }
  const pools = {}; Object.keys(want).forEach((k, j) => { pools[k] = kindQuestions(k, (seed + (j + 1) * 7919) >>> 0, want[k], owed); });
  const used = {}; const questions = kinds.map(k => { const q = pools[k][used[k] = (used[k] | 0)]; used[k]++; return { ...q, id: `${k}-${q.id}` }; });
  const what = f.mix ? `Mixed: ${[...new Set(ks)].map(kindLabel).join(', ')}.` : `${kindLabel(f.kind)}.`;
  return { title: `Floor ${f.n}: ${f.name}`, intro: `${what} ${count} questions; get ${clear} right to open the stairs.`, kinds, questions, drill: null };
}

export function startFloor(n) {
  if (!canClimb(n)) return null;
  const f = floorOf(n), t = (TOWER.tries[n] = (TOWER.tries[n] | 0) + 1), ks = f.kinds || [f.kind];
  TOWER.run = { n, seed: hashSeed(n, t), i: 0, res: [], done: false };
  // the first landing you see is not the first one everybody sees
  if (f.boss) { TOWER.who ||= newSeed(); Object.assign(TOWER.run, { seed: subSeed(TOWER.run.seed ^ TOWER.who, 7), steps: [], tell: null, v: CASE_V }); }
  else if (JOB_OF[n]) Object.assign(TOWER.run, { seed: subSeed(TOWER.run.seed ^ (TOWER.who ||= newSeed()), 17), job: { t: JOB_OF[n], v: JOB_V, picks: null, seen: false, tried: 0, asked: [] } });
  if (!f.boss) TOWER.run.owed = Object.fromEntries(Object.entries(TOWER.miss).filter(([k]) => ks.includes(k.split('-')[0])));
  save();
  return TOWER.run;
}
let held = null; // the case being played, so it is built once
const caseOf = r => (held && held.n === r.n && held.seed === r.seed ? held : (held = makeCase(r.n, r.seed, rulesOf(r.n).count)));
export function currentRun() {
  const r = TOWER.run; if (!r) return null;
  const floor = floorOf(r.n);
  if (floor.boss) return { ...r, floor, title: `Floor ${r.n}: ${floor.name}`, cs: caseOf(r), total: rulesOf(r.n).count };
  const fq = questionsOf(r); if (!fq) { TOWER.run = null; save(); return null; }
  if (r.job) { const b = jobNow(r), marks = r.job.picks ? gradeJob(b, r.job.picks).marks : []; Object.assign(fq, { title: `Floor ${r.n}: ${floor.name}`, board: b, marks, total: rulesOf(r.n).count, all: [...marks, ...r.res] }); }
  return { ...r, ...fq, floor, back: fq.questions.map((q, k) => !!q.base && r.owed[`${fq.kinds[k]}-${q.base}`] === q.version) };
}
/* ---------- a floor's hands-on job ---------- */
let bench = null; // the job being played, so it is built once
const jobNow = r => { const m = rulesOf(r.n).count - restOf(r.n); return bench && bench.seed === r.seed && bench.n === r.n ? bench.b : (bench = { n: r.n, seed: r.seed, b: makeJob(r.job.t, r.seed, m) }).b; };
// Commit the setup: it locks, and what it did comes back with a reason for each mark.
export function commitJob(picks) {
  const r = TOWER.run; if (!r || !r.job || r.done || r.job.picks || !readyJob(jobNow(r), picks)) return null;
  r.job.picks = JSON.parse(JSON.stringify(picks)); save();
  return gradeJob(jobNow(r), r.job.picks);
}
export const jobResult = () => { const r = TOWER.run; return r && r.job && r.job.picks ? gradeJob(jobNow(r), r.job.picks) : null; };
export function tryJob() { const r = TOWER.run; if (!r || !r.job || r.job.picks || r.job.tried) return false; r.job.tried = 1; save(); return true; }
// Ask the customer one more thing, while there is time.
export function askOne(id) {
  const r = TOWER.run; if (!r || !r.job || r.job.picks) return false;
  const b = jobNow(r), a = r.job.asked || (r.job.asked = []); if (!b.qs || a.length >= b.time || a.includes(id) || !b.qs.some(q => q.id === id)) return false;
  a.push(id); save(); return true;
}
export function nextJob() {
  const r = TOWER.run; if (!r || !r.job || r.done || !r.job.picks) return null;
  r.job.seen = true;
  if (!questionsOf(r).questions.length) return finishRun();
  save(); return { more: true };
}
// A miss is kept (at most MISS_MAX of them) so the next climb asks that question with the fact changed. A right answer
// clears it.
function noteMiss(kind, q, ok) {
  if (!q.base) return;
  const k = `${kind}-${q.base}`; delete TOWER.miss[k];
  if (!ok) { TOWER.miss[k] = q.version ? 0 : 1; const all = Object.keys(TOWER.miss); if (all.length > MISS_MAX) delete TOWER.miss[all[0]]; }
}
export function answerRun(raw) {
  const r = TOWER.run; if (!r || r.done || r.steps || (r.job && !r.job.seen)) return null;
  const fq = questionsOf(r); const q = fq.questions[r.i]; if (!q || r.res[r.i]) return null;
  const g = gradeAnswer(q, raw);
  r.res[r.i] = { ok: g.ok, given: g.given };
  noteMiss(fq.kinds[r.i], q, g.ok);
  save();
  return g;
}
export function nextQuestion() {
  const r = TOWER.run; if (!r || r.done || r.steps || !r.res[r.i]) return null;
  r.i++;
  if (r.i >= questionsOf(r).questions.length) return finishRun();
  save();
  return { more: true };
}

/* ---------- a landing's case, step by step ---------- */
const stepNow = r => r.steps[r.i] || (r.steps[r.i] = { open: [], causes: [], act: null });
// Open one more evidence card for the change on the wall. false when it's open already or the looks are spent.
export function openCard(id) {
  const r = TOWER.run; if (!r || !r.steps || r.done) return false;
  const cs = caseOf(r), c = cs.shifts[r.i]; if (!c || !c.cards[id]) return false;
  const st = stepNow(r); if (st.act || st.open.includes(id) || st.open.length >= cs.looks) return false;
  st.open.push(id); save();
  return true;
}
// Name the cause (two at most, where two can happen) and the move. Both lock together.
export function callShift(causes, act) {
  const r = TOWER.run; if (!r || !r.steps || r.done) return null;
  const cs = caseOf(r), c = cs.shifts[r.i]; if (!c) return null;
  const st = stepNow(r), picks = [...new Set(causes)];
  if (st.act || !picks.length || !picks.every(x => c.causeOpts.includes(x)) || picks.length > (cs.pairs ? 2 : 1) || !c.actOpts.includes(act)) return null;
  st.causes = picks; st.act = act;
  const m = marksOf(c, st);
  r.res.push({ ok: !!m.cause }, { ok: !!m.act }); save();
  return m;
}
export const shiftResult = (cs, k, st) => { const c = cs.shifts[k]; return { ...outcome(c, st.causes, st.act), marks: marksOf(c, st), after: after(cs, c, st.act) }; };
// On to the next change, then the words for the sponsor where the landing has them, then the result.
export function nextShift() {
  const r = TOWER.run; if (!r || !r.steps || r.done) return null;
  const cs = caseOf(r);
  if (r.i >= cs.shifts.length) return r.tell != null ? finishRun() : null;
  if (!(r.steps[r.i] && r.steps[r.i].act)) return null;
  r.i++;
  if (r.i >= cs.shifts.length && !cs.tell) return finishRun();
  save();
  return { more: true };
}
export function tellSponsor(k) {
  const r = TOWER.run; if (!r || !r.steps || r.done || r.tell != null) return null;
  const cs = caseOf(r); if (r.i < cs.shifts.length || !cs.tell || !cs.tell.options[k]) return null;
  r.tell = k; const ok = k === cs.tell.answer; r.res.push({ ok }); save();
  return { ok };
}
// How many of the two "why" questions held up on this landing; the best is kept.
export function defendLanding(n, right) { if (!(floorOf(n) || {}).boss || n > TOWER.top) return; TOWER.dv[n] = Math.max(TOWER.dv[n] | 0, right); save(); }
export const landingDefended = n => (TOWER.dv[n] | 0) >= DEFEND_N;

// Score the floor. Floors 1-12 count on the skill map as a drill of their kind, and every landing as reading eval
// statistics: telling a real change from noise, and finding which part of the system moved.
export function finishRun() {
  const r = TOWER.run; if (!r) return null;
  const run = currentRun(), ok = (run.all || r.res).filter(x => x && x.ok).length, total = r.steps || r.job ? run.total : run.questions.length;
  const cleared = ok >= rulesOf(r.n).clear;
  const firstClear = cleared && r.n > TOWER.top;
  if (!r.done) {
    r.done = true; r.i = r.steps ? run.cs.shifts.length : run.questions.length;
    TOWER.best[r.n] = Math.max(TOWER.best[r.n] | 0, ok);
    if (firstClear) { TOWER.top = r.n; r.first = true; }   // kept with the run, so the result page still knows
    if (r.steps) recordDrill({ kind: 'stats', seed: r.seed }, ok, total);
    else if (r.job && r.n <= 12) recordDrill({ kind: run.floor.kind, seed: r.seed }, ok, total);
    else if (run.drill) recordDrill(run.drill, ok, total, { misses: run.questions.filter((q, k) => !(r.res[k] && r.res[k].ok)).map(q => q.base || q.id) });
    save();
  }
  return { n: r.n, ok, total, cleared, firstClear, top: TOWER.top };
}
// Notes found on a floor, and stars: cleared, both notes found, every question right in one try.
export const notesFound = n => { const l = lifeOf(n); return l ? l.notes.filter(x => (TOWER.found[n] || []).includes(x.id)) : []; };
export function findNote(n, id) {
  const l = lifeOf(n); if (!l || !l.notes.some(x => x.id === id)) return false;
  const have = TOWER.found[n] || (TOWER.found[n] = []);
  if (have.includes(id)) return false;
  have.push(id); save();
  return true;
}
export const starsOf = n => (n <= TOWER.top ? 1 : 0) + (notesFound(n).length >= 2 ? 1 : 0) + ((TOWER.best[n] | 0) >= rulesOf(n).count ? 1 : 0);
export const totalStars = () => FLOORS.reduce((t, f) => t + starsOf(f.n), 0);
export const starText = n => `${starsOf(n)} of 3 stars`;
export function markSorted(n) { if (!pieceOf(n) || TOWER.sorted[n]) return false; TOWER.sorted[n] = true; save(); return true; }
export function leaveRun() { TOWER.run = null; save(); }
export function towerLine() {
  if (allClear()) return `All ${TOP} floors cleared.`;
  return TOWER.top ? `Floor ${TOWER.top} of ${TOP} cleared. Next: floor ${nextFloor()}.` : `${TOP} floors. Start on floor 1.`;
}
loadTower();
