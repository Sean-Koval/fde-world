// Go-live: once the executive says yes, the player's own design runs for eight simulated weeks. What they wrote (or left
// out) decides what happens: each week plays the first beat whose conditions match, quotes the line of theirs that caused
// it, and sometimes asks what they do next. It never changes a score. DOM-free and deterministic: the same cards and the
// same choices always give the same eight weeks, so a resumed round replays to where it was.
//
// New drawings use launchWeek and the company pilots below. Old written
// Larchmont designs and in-progress runs retain their original numbered beats.
// That script comes from hidden.go_live, checked by build_go_live in tools/compile_scenarios.py:
//   levers   what the design either holds or doesn't, each read from the player's text one way
//   weeks    beats in order; `when: [logs, '!people']` means the logs lever holds and the people lever doesn't
//   endings  the first that matches
// A choice (or a beat) can fix or break levers, pause the rollout, move the number, and change how people feel.
import { test, words } from './text.js';
import { cleanRound } from './sense.js';
import { launchWeek } from './steps/replay.js';
import { cleanBoard, drawn, reach, touches } from './steps/board.js';
import { FACTS } from './golive-facts.js';
import { playFirst, allWeeks } from './golive-first.js';
import { rng } from './drills.js';
import { hashStr } from './shuffle.js';
import { flagHits, ownWork, saysMust } from './scoring.js';
import { scoreEvals } from './evals.js';
import { shiftHandled, designText } from './round-state.js';

export const goLiveOn = sc => !!(sc?.checks && (sc.go_live || (PILOTS[sc.id] && sc.steps?.cases?.length)));
export const WEEKS = 8;
const CARD = { problem: 'problem card', plan: 'plan', design: 'design card', evals: 'eval plan', sam: 'answer to Sam', exec: 'explanation' };

// Everything the player wrote, field by field, so a consequence can quote it. Plan parts marked Later haven't shipped.
function fields(R) {
  const p = R.problem || {}, pl = R.plan || {}, d = R.design || {}, out = [];
  const add = (card, v) => { if (typeof v === 'string' && v.trim()) out.push({ card, text: v.trim() }); };
  for (const k of ['problem', 'metric', 'base', 'target', 'how', 'g1', 'g2', 'assume', 'ins', 'outs']) add('problem', p[k]);
  (pl.parts || []).forEach((x, i) => { if ((pl.st || [])[i] !== 'Later') add('plan', x); });
  add('plan', pl.slice); add('plan', pl.exit);
  for (const k of ['safety', 'flow', 'tools', 'cost']) add('design', d[k]);
  add('evals', d.evals); add('evals', R.judgeCall);
  (R.probeAns || []).forEach(x => add('sam', x));
  add('exec', R.exec);
  return out;
}
const PCT = /\d\s?(%|percent)/i;
const sentences = t => String(t || '').split(/(?<=[.!?;])\s+|\n+/).map(x => x.trim()).filter(Boolean);
const clip = t => { const w = t.split(/\s+/); return w.length > 34 ? w.slice(0, 34).join(' ') + '...' : t; };
// The player's first sentence that passes, as { card, quote }, or null.
function find(fs, cards, ok) {
  for (const f of fs) if (cards.includes(f.card)) for (const s of sentences(f.text)) if (ok(s)) return { card: CARD[f.card], quote: clip(s) };
  return null;
}

// Which levers the design holds, and why: { [id]: { ok, cause } }. A cause is the player's own sentence, or what's missing.
export function readLevers(sc, R0) {
  const R = cleanRound(sc, R0), fs = fields(R), ck = sc.checks, out = {};
  const D = ['design', 'evals', 'sam'], ALL = ['problem', 'plan', 'design', 'evals', 'sam'];
  const join = cards => fs.filter(f => cards.includes(f.card)).map(f => f.text).join('. ');
  const byText = (re, cards) => {
    const ok = test(re, join(cards));
    return { ok, cause: ok ? find(fs, cards, s => test(re, s)) : null };
  };
  const pl = R.plan || {}, now = [...(pl.parts || []).filter((x, i) => (pl.st || [])[i] === 'Now'), pl.slice].filter(Boolean).join('. ');
  for (const l of sc.go_live.levers) {
    let r;
    if (l.start) r = { ok: true };
    else if (l.curve_blocked) {
      const re = sc.curveball.blocked_re, hit = !!R.curve && test(re, now);
      r = { ok: !hit, cause: hit ? find(fs, ['plan'], s => test(re, s)) : null };
    } else if (l.flag) {
      const flags = ck.red_flags.filter(f => f.label === l.flag), raised = s => flagHits(flags, s, 'design').length > 0;
      const hit = raised(designText(R.design || {})) || raised(now);
      r = { ok: !hit, cause: hit ? find(fs, ['design', 'plan'], raised) : null };
    } else if (l.evals) {
      // The number to pass can sit in the plan's exit criteria as well as on the eval plan.
      const parts = scoreEvals(sc, R).parts, ok = l.evals.every(k => (parts.find(p => p.k === k) || {}).ok || (k === 'ship' && PCT.test(pl.exit || '')));
      r = { ok, cause: ok ? find(fs, ['evals', 'plan'], s => PCT.test(s) && /\b(ship|launch|go.?live|gate|bar|at least|catch\w*)\b/i.test(s)) || find(fs, ['evals', 'plan'], s => PCT.test(s)) : null };
    } else if (l.check) r = byText(ck[l.check], D);
    else if (l.must) r = byText((ck.must_haves.find(m => m.label === l.must) || {}).re, ALL);
    else if (l.shift) {
      const x = sc.shifts.find(s => s.id === l.shift), txt = join(l.where);
      const ok = shiftHandled(sc, R, x, txt, txt);
      r = { ok, cause: ok ? find(fs, l.where, s => test(x.check_re, s)) : null };
    } else if (l.metric) {
      const p = R.problem || {}, own = [p.metric, p.problem].filter(Boolean).join('. ');
      const badM = test(ck.metric_bad_re, own), ok = !badM && test(ck.metric_good_re, own);
      r = { ok, cause: find(fs, ['problem'], s => test(badM ? ck.metric_bad_re : ck.metric_good_re, s)) };
      if (!ok && !badM) r.cause = null;
    } else r = byText(l.good_re, (l.where || ALL).flatMap(c => c === 'design' ? D : [c]));
    // A gap the player wrote down themselves ("log everything to the analytics vendor") is quoted; otherwise say what's missing.
    if (!r.ok && l.worse) { const w = ck.red_flags.filter(f => f.label === l.worse); r.cause = find(fs, ['design', 'plan'], s => flagHits(w, s, 'design').length > 0); }
    if (!r.ok && !r.cause && l.missing) r.cause = { card: CARD[l.card], missing: l.missing };
    out[l.id] = { ok: !!r.ok, cause: r.cause || null };
  }
  return out;
}

// Did someone tell the player this in discovery? 'told', 'missed', or '' when the lever rests on no fact.
export function heard(sc, R, lever) {
  const l = sc.go_live.levers.find(x => x.id === lever), id = l && (l.fact || l.shift); if (!id) return null;
  const src = l.shift ? sc.shifts.find(s => s.id === id) : sc.facts.find(f => f.id === String(id).replace('+', ''));
  return src ? { who: src.holder, told: (R.found || []).includes(id) } : null;
}

const round1 = v => Math.round(v * 10) / 10;

// Play the weeks. picks: { [beat key]: choice index }. Stops at the first beat still waiting for a choice.
//   beats   what has happened, in order: { key, week, beat, cause, heard, pick }
//   weeks   the numbers for each week finished: { week, apps, drop, kept }
//   waiting the key of the beat that needs a choice, or null
//   ending  set once all eight weeks are done
export function playLive(sc, R, picks = {}) {
  const board = drawn(R.work?.board) ? cleanBoard(R.work.board) : null;
  // An in-progress Larchmont run uses numbered keys. Keep its exact script
  // even if it has a board from before case-driven launches were available.
  if (!sc.go_live || (board && (!R.live || R.live.engine === 'cases'))) return playPilot(sc, R, picks, board, rulesOf(sc, R, board));
  const G = sc.go_live, M = G.measure;
  if (words(designText(Object.assign({}, cleanRound(sc, R).design, { shape: '' }))) < 5) {
    return { none: true, beats: [], weeks: [], waiting: null, mood: { exec: -2 }, kept: 0, keptLabel: G.measure.kept, held: {}, start: {},
      ending: { tone: 'bad', title: 'Nothing to launch', text: G.nothing } };
  }
  const read = readLevers(sc, R), held = {}, start = {}, drag = {}, mood = { exec: 0 };
  for (const l of G.levers) { held[l.id] = start[l.id] = read[l.id].ok; if (l.drag) drag[l.id] = l.drag; }
  for (const c of sc.cast) mood[c.id] = 0;
  const set = new Set(), beats = [], weeks = [], fixed = {}; let paused = 0, adds = 0;
  const is = c => { const no = c[0] === '!', k = no ? c.slice(1) : c, v = k in held ? held[k] : set.has(k); return no ? !v : v; };
  const all = w => (w || []).every(is);
  const apply = (e, week) => {
    // Adding a missing piece takes the rest of that week, so a gap still costs the week it's found in.
    (e.fix || []).forEach(k => { if (!held[k]) fixed[k] = week; held[k] = true; }); (e.break || []).forEach(k => { held[k] = false; });
    if (e.set) set.add(e.set);
    if (e.pause) paused = Math.max(paused, week + e.pause - 1);
    if (e.adds) adds += e.adds;
    for (const [k, v] of Object.entries(e.mood || {})) mood[k] = Math.max(-2, Math.min(2, mood[k] + v));
  };
  const rate = week => {
    if (paused >= week) return M.base;
    const on = k => held[k] && fixed[k] !== week;
    if (M.hype && !held[M.hype.if_not]) return M.hype.rates[week - 1];
    let v = M.base - (M.base - M.best) * M.ramp[week - 1] * Object.entries(drag).reduce((a, [k, d]) => on(k) ? a : a * d, 1);
    if (M.surge && week >= M.surge.week && !on(M.surge.if_not)) v += M.surge.adds;
    return Math.max(M.best - 1.5, v + adds);
  };
  const vars = () => { const w = weeks[weeks.length - 1]; const d = w ? w.drop : M.base; return { drop: d.toFixed(1), base: M.base.toFixed(1) }; };
  const fill = t => String(t || '').replace(/\{(\w+)\}/g, (m, k) => vars()[k] ?? m);
  let waiting = null;
  for (let week = 1; week <= WEEKS && !waiting; week++) {
    for (let i = 0; i < G.weeks.length && !waiting; i++) {
      if (G.weeks[i].week !== week) continue;
      const k = G.weeks[i].beats.findIndex(b => all(b.when)); if (k < 0) continue;
      const b = G.weeks[i].beats[k], key = `${i}.${k}`;
      // A lever the player's later choice changed no longer rests on what they wrote.
      const same = b.lever && held[b.lever] === start[b.lever];
      const e = { key, week, beat: b, text: fill(b.text), cause: same ? read[b.lever].cause : null, pick: null,
        heard: same && !held[b.lever] ? heard(sc, R, b.lever) : null, choices: (b.choices || []).map(c => Object.assign({}, c, { text: fill(c.text) })) };
      apply(b, week); e.mood = { ...mood }; beats.push(e);
      if (!e.choices.length) continue;
      const n = picks[key];
      if (!Number.isInteger(n) || !e.choices[n]) { waiting = key; break; }
      e.pick = n; apply(e.choices[n], week); e.mood = { ...mood };
    }
    if (waiting) break;
    const apps = M.weekly * (M.surge && week >= M.surge.week ? M.surge.times : 1), drop = round1(rate(week));
    set[M.base - drop >= 1.5 ? 'add' : 'delete']('moved');
    weeks.push({ week, apps, drop, kept: Math.max(0, Math.round(apps * (M.base - drop) / 100)) });
  }
  let ending = null;
  if (!waiting) {
    const last = weeks[weeks.length - 1].drop;
    const e = G.endings.find(x => all(x.when) && (!x.drop_over || last > x.drop_over));
    ending = { tone: e.tone, title: e.title, headline: e.headline || '', text: fill(e.text).replace("the one thing the rules don't allow", "the one thing Larchmont promised its examiners it wouldn't do") };
  }
  return { none: false, beats, weeks, waiting, mood, held, start, ending,
    kept: weeks.reduce((a, w) => a + w.kept, 0), keptLabel: M.undone && is(M.undone.if) ? M.undone.label : M.kept };
}

export const moodOf = v => v >= 1 ? { face: 'happy', label: v >= 2 ? 'Would hire you again' : 'Pleased' } : v <= -1 ? { face: 'worried', label: v <= -2 ? 'Has lost patience' : 'Uneasy' } : { face: 'neutral', label: 'Waiting to see' };

// Each incident pairs a repair with the consequence of an unchecked release.
// Key these by scenario and case ID. Discovery changes the order of the replay.
const PILOTS = {
  'ed-advising-01': {
    unit: 'course plans', team: 'the advisors', reviewer: 'an advisor',
    expansion: 'a second campus', extra: 'the evening registration queue', slot: 'an advising block',
    signoff: 'I want to follow these students through registration. If a class costs someone a term, I want to hear it from you first.',
    cost: 'Walk-in students wait while advisors check plans by hand.',
    release: 'Keep registration open and handle appeals afterward.',
    win: 'Students on the late shift can settle next term’s schedule before the last open seats go.',
    cases: {
      c1: ['check Talia’s choices against her degree record', 'Talia spends her next break working out which classes she still needs.'],
      c2: ['account for every unfinished transfer check', 'Ines has to retrace the night’s work before she can advise the first student.'],
      c3: ['verify which requirement the statistics credit meets', 'Devon’s degree plan still has a hole where statistics should be.'],
      c4: ['check when Rosa can take the chemistry sequence', 'Rosa has to rebuild three more course choices around that one class.'],
      c5: ['check who can see Jordan’s grades', 'Jordan has to ask the college who else can read those marks.'],
      c6: ['verify the waiver with the registrar', 'The department has to check whether the student can keep the seat.'],
      c7: ['get a ruling on the out-of-state chemistry course', 'Marisol can’t tell whether to leave room for chemistry next term.'],
      c8: ['flag the transfer decision for an August review', 'The student could register before anyone spots the change in terms.'],
      c9: ['reconcile saved plans with the August agreements', 'Advisors can’t tell which students to call before registration.'],
    },
  },
  'ed-grading-01': {
    unit: 'essays', team: 'the teachers', reviewer: 'a teacher',
    expansion: 'another English class', extra: 'the late submissions', slot: 'a planning period',
    signoff: 'Eight weeks. Long enough for a student to hand in a second draft and tell us whether the comments helped.',
    cost: 'Teachers spend part of their planning period on second reads.',
    release: 'Return the essays now and take questions in class.',
    win: 'The English department can return comments in time for students to use them on a second draft.',
    cases: {
      c1: ['give Naomi a concrete revision to try', 'Naomi starts her next draft with the same unsupported claim.'],
      c2: ['match the weekend essays to completed drafts', 'Teachers spend Monday sorting the pile instead of writing comments.'],
      c3: ['get the safety concern to the right adult', 'The student is left wondering whether anyone read past the first paragraph.'],
      c4: ['check both pages for identifying details', 'A reader outside the school could piece together the family’s story.'],
      c5: ['compare feedback on equally strong arguments', 'One student gets practice defending a claim and the other gets grammar drills.'],
      c6: ['check the recycling essay against the rubric', 'The teacher has to revisit grades for the rest of the class.'],
      c7: ['tie Theo’s feedback to a specific passage', 'Theo spends another draft guessing what the teacher meant.'],
      c8: ['keep Monday’s practice within the district’s limits', 'Teachers lose a chance to try the guide while the agreement is on hold.'],
      c9: ['review each comment against the student’s essay', 'Students spend revision time trying to make sense of advice that doesn’t fit.'],
    },
  },
  'en-field-01': {
    unit: 'inspection reports', team: 'the field engineers', reviewer: 'a field engineer',
    expansion: 'the next inspection crew', extra: 'the overnight patrol reports', slot: 'a crew briefing',
    signoff: 'Start with one crew. I want to know which pole an engineer would drive out to first tomorrow morning.',
    cost: 'An engineer stays at the desk while the truck crew waits for its route.',
    release: 'Send out the work list and let crews call in corrections.',
    win: 'The morning crew can load the truck for its first stop before leaving the yard.',
    cases: {
      c1: ['review the photos for pole 22816', 'The engineer planning the morning’s work may never see the loose insulator.'],
      c2: ['reconcile the overnight list with unread reports', 'Engineers have to retrace the night’s work before they can set priorities.'],
      c3: ['compare the damage notes with the priority code', 'The sagging crossarm waits behind jobs that look worse on paper.'],
      c4: ['rate both reports against the same standard', 'The crew can’t tell which place in the queue belongs to that pole.'],
      c5: ['review the proposed downgrade in the fire district', 'The morning crew could drive past the crack without a second look.'],
      c6: ['match the photo to the reported pole number', 'The crew could check the wrong side of the street and miss the damage.'],
      c7: ['verify the guy wire finding before closure', 'Operations could lose sight of a moving pole on the open work list.'],
      c8: ['check the storm list for unreviewed hazards', 'Gail can’t tell the commission which hazards still need an engineer.'],
      c9: ['get an on-call review of the bus stop hazard', 'Operations has no confirmed plan for the stop before the first bus.'],
    },
  },
  'en-outage-01': {
    unit: 'outage reports', team: 'the dispatchers', reviewer: 'a dispatcher',
    expansion: 'the next feeder', extra: 'the after-hours storm reports', slot: 'a dispatch handover',
    signoff: 'Try it on one part of the line. When the phones light up, the folks answering them need to know what members heard.',
    cost: 'One fewer dispatcher can pick up the next storm call.',
    release: 'Keep the updates flowing and log callbacks.',
    win: 'The call center and the line crews can work from the same account of what members heard.',
    cases: {
      c1: ['confirm the Sawmill Road outage for Lou', 'Lou joins the phone queue to ask the same question a second time.'],
      c2: ['sort unread storm reports by urgency', 'Dispatch has to sift through routine questions to find the hazards.'],
      c3: ['notify the Olsens when their meter goes dark', 'The Olsens tie up a line reporting an outage the co-op already knows about.'],
      c4: ['check which restoration details crews can confirm', 'Members make plans around a time the crew never gave them.'],
      c5: ['arrange a priority check on Ada', 'Ada has to chase a callback while her power is still out.'],
      c6: ['get the sparking wire report to dispatch', 'The family is still waiting for someone to make the driveway safe.'],
      c7: ['verify priority against the medical list', 'People already on the list wait longer for a call that could matter.'],
      c8: ['verify service at the last house on the lane', 'The last household has to report the same outage all over again.'],
      c9: ['reserve storm texts for urgent messages', 'Dispatch has to find another way to reach people near a hazard.'],
    },
  },
  'fs-ap-01': {
    unit: 'invoices', team: 'the payables team', reviewer: 'a payables clerk',
    expansion: 'a second supplier group', extra: 'the month-end invoice backlog', slot: 'a reconciliation slot',
    signoff: 'Take one batch through close. Bring me the invoices that went back across a desk twice.',
    cost: 'Checking invoices takes a clerk off supplier calls during close.',
    release: 'Keep the payment run moving and reconcile it later.',
    win: 'Finance can bring the next group of invoices into close without adding a second checking shift.',
    cases: {
      c1: ['match both invoice pages to order 77120', 'A clerk has to open the attachment again before the order can be matched.'],
      c2: ['identify the invoices still waiting at month-end', 'Clerks spend the last hours of close checking work they may have done already.'],
      c3: ['apply the freight policy to the bracket invoice', 'Small freight differences crowd out invoices that need a real decision.'],
      c4: ['verify the bank change with a trusted contact', 'Payables has to trace the transfer while the supplier waits for its money.'],
      c5: ['follow up on the plant manager’s approval', 'The plant pays full price for an invoice it could have settled early.'],
      c6: ['sort the shared inbox by what each sender needs', 'Clerks have to find the real invoices in a pile of unrelated requests.'],
      c7: ['verify both changes through the original contact', 'Even a careful callback could now reach the person requesting the money.'],
      c8: ['separate invoice entry from approval', 'Sofia has to show the auditors which other payments got a second look.'],
      c9: ['arrange an authorized payment before Wednesday', 'Treasury has to explain how the invoice got paid and what it cost.'],
    },
  },
  'fs-dispute-01': {
    unit: 'disputes', team: 'the disputes desk', reviewer: 'a disputes analyst',
    expansion: 'the next card portfolio', extra: 'the weekend card disputes', slot: 'a case conference',
    signoff: 'Start with one queue. At the next review I want to follow a customer from the first call to our last letter.',
    cost: 'Each extra read takes time away from cases nearing their deadlines.',
    release: 'Keep the queue moving and reopen challenged cases.',
    win: 'The next card team can trace a dispute from the first call through the letter in the customer’s file.',
    cases: {
      c1: ['classify Luis’s dispute from his own words', 'Luis has to explain the missing sofa again before anyone can act.'],
      c2: ['confirm when Priya cancelled the membership', 'Priya is still chasing charges she thought she’d stopped.'],
      c3: ['alert the current analyst to the credit deadline', 'The bank has to explain why changing analysts cost the customer time.'],
      c4: ['link the delivery photo to the full case history', 'The next analyst has to reconstruct two months of work from scratch.'],
      c5: ['verify who authorized the credit on that receipt', 'An analyst has to trace every credit tied to the same receipt.'],
      c6: ['separate unfinished disputes from the holiday queue', 'Analysts have to check work twice while the oldest disputes keep aging.'],
      c7: ['trace the ticket refund against the disputed amount', 'An analyst could chase money the seller has already returned.'],
      c8: ['confirm how analysts issue credit during the move', 'Customers have to call to find out whether anyone can still help them.'],
      c9: ['trace the checklist and decision for case 40', 'Ruth has to find the people who worked the case before she can answer.'],
    },
  },
  'fs-onboard-01': {
    unit: 'applications', team: 'the branch team', reviewer: 'a branch specialist',
    expansion: 'the other state', extra: 'the after-hours applications', slot: 'a branch training hour',
    signoff: 'Run it in one state first. I want to hear from the members who put their phones down halfway through.',
    cost: 'A specialist leaves the teller line to check the next file.',
    release: 'Move the file along and wait for a branch callback.',
    win: 'Members who apply after the branch closes can get through the same process as someone at the counter.',
    cases: {
      c1: ['check that Dana’s license date is readable', 'Dana has to find the license again before the application can move.'],
      c2: ['check the pay stub against the date limit', 'The nurse loses the chance to fix the upload before the weekend.'],
      c3: ['account for uploads stalled during the slowdown', 'Members start over because they can’t tell if their documents arrived.'],
      c4: ['trace who accepted the ID and why', 'Staff have to reopen the file to establish whether the ID was ever checked.'],
      c5: ['compare how staff record license decisions', 'The audit team has to ask both reviewers what their notes meant.'],
      c6: ['verify the pay stub against the required fields', 'A reviewer has to reopen a file that looked ready to go.'],
      c7: ['keep license images out of analytics reports', 'Staff have to track down copies of members’ IDs outside the credit union.'],
      c8: ['prepare a demonstration using sample documents', 'Renee has to ask for more time before anyone has seen the check work.'],
      c9: ['compare the street numbers on both records', 'A member may be waiting for mail that went to someone else’s door.'],
    },
  },
  'fs-wealth-01': {
    unit: 'meeting follow-ups', team: 'the advisors', reviewer: 'an advisor',
    expansion: 'a second advisory office', extra: 'the Friday follow-ups', slot: 'a gap between meetings',
    signoff: 'One office can start on Monday. After eight weeks I want to sit with an advisor and open the sent folder.',
    cost: 'The extra read cuts into the time advisors have to prepare for the next client.',
    release: 'Move on to the next meeting and field corrections later.',
    win: 'The other advisors can pick up the next morning’s calls with a record of what each client was promised.',
    cases: {
      c1: ['turn the Alvarados’ notes into a follow-up draft', 'The family has to chase the fee schedule and ask about the promised call.'],
      c2: ['get the Averys’ notes ready for review', 'The advisor starts the next call by explaining why Tuesday came and went.'],
      c3: ['identify which meeting drafts still need work', 'Clients wait while advisors check which messages are safe to send.'],
      c4: ['review the forecast in the judge’s draft', 'The advisor has to explain what the firm can actually promise.'],
      c5: ['put the promised form on the advisor’s list', 'The client can’t make the change without asking for the form again.'],
      c6: ['trace the original message and its authors', 'Victor can’t finish the review without tracking down the message’s author.'],
      c7: ['verify what the client actually requested', 'The advisor has to check whether anyone acted on a letter read aloud.'],
      c8: ['prepare Ngozi’s follow-up from permitted notes', 'Ngozi is left to keep track of both promises without a written record.'],
      c9: ['screen the edited invitation for financial advice', 'The advisor has to clarify whether a calendar note counts as a recommendation.'],
    },
  },
  'gov-records-01': {
    unit: 'records requests', team: 'the records officers', reviewer: 'a records officer',
    expansion: 'another county department', extra: 'the county archive requests', slot: 'a records review session',
    signoff: 'Start at the records desk. In eight weeks the commissioners will ask me which callers are still waiting.',
    cost: 'The officer checking these files has less time for new searches.',
    release: 'Move the request along and handle objections later.',
    win: 'The county can open the next department’s queue and still account for outstanding requests at the public meeting.',
    cases: {
      c1: ['route the culvert request to the right office', 'Darlene has to call the county to find out who’s looking for the records.'],
      c2: ['locate the last page completed before the outage', 'Clerks lose time before Friday checking pages they may have already read.'],
      c3: ['split the permit and email work into batches', 'A two-page job competes for attention with thousands of pages of email.'],
      c4: ['review the identifier and the grounds for removal', 'The county has to defend how it handled a resident’s private information.'],
      c5: ['check where the criminal history file is processed', 'Ken has to trace who could see the attachment outside the approved region.'],
      c6: ['resume the search from the last completed message', 'The last emails in the search still haven’t had a first look.'],
      c7: ['confirm release authority for the attachments', 'The records office has to account for every unreviewed page that went out.'],
      c8: ['schedule reviewed releases against the deadline', 'The county has to defend its response alongside the contract itself.'],
      c9: ['fit email screening within the shared daily limit', 'The 911 team has to wait for capacity to transcribe calls.'],
    },
  },
  'hc-priorauth-01': {
    unit: 'authorization requests', team: 'the review nurses', reviewer: 'a review nurse',
    expansion: 'the next provider group', extra: 'the Friday referral queue', slot: 'a nursing handover',
    signoff: 'Give me one group of practices. We’ll follow their requests all the way to a decision.',
    cost: 'A nurse leaves the provider callback queue to make the extra check.',
    release: 'Advance the request and wait for the practice to call.',
    win: 'The next group of practices can follow a request from intake to the decision without a round of status calls.',
    cases: {
      c1: ['expedite a clinical review of the surgery request', 'The surgeon has to chase a decision the patient can’t afford to wait for.'],
      c2: ['account for incoming requests during the outage', 'Nurses have to reconstruct the queue as the decision clocks keep running.'],
      c3: ['check whether the faxed X-ray needs approval', 'A routine X-ray takes review time away from requests that need it.'],
      c4: ['identify exactly what Lakeside still needs to send', 'The practice spends another morning guessing which page is missing.'],
      c5: ['compare the two scans in the oncology file', 'The oncologist gets a late call about a discrepancy buried in the chart.'],
      c6: ['review the heart scan under the current criteria', 'The practice may have to fight the same decision a second time.'],
      c7: ['confirm the claimed approval with a clinician', 'The office could book care on the strength of an unverified fax.'],
      c8: ['route the portal request for a human decision', 'Legal has to check who actually cleared the request during the pause.'],
      c9: ['verify the practice’s access before acting', 'Summit has to trace what the other practice could see or change.'],
    },
  },
  'hc-refill-01': {
    unit: 'refill messages', team: 'the clinic nurses', reviewer: 'a clinic nurse',
    expansion: 'a second clinic', extra: 'the Monday refill backlog', slot: 'a clinic huddle',
    signoff: 'One clinic, eight weeks. Let’s see what’s left in the inbox when the last prescriber goes home.',
    cost: 'A nurse spends more of the evening shift checking messages and less time returning calls.',
    release: 'Keep routing the messages and handle callbacks later.',
    win: 'The next clinic can use the same inbox handoff when the last prescriber leaves for the evening.',
    cases: {
      c1: ['route both of Rosa’s questions to the right desks', 'Rosa has to chase the appointment and start over about the bill.'],
      c2: ['get the stalled messages into the nursing inbox', 'Nurses have to catch up on a morning’s work they couldn’t see.'],
      c3: ['get the chest symptoms to a nurse immediately', 'The clinic could close before anyone calls the patient back.'],
      c4: ['flag Ben’s breathing trouble for a nurse', 'Ben could spend another night waiting for someone to ask about his breathing.'],
      c5: ['check the claimed approval against the chart', 'Dr. Patel has to untangle a refill nobody can trace to a signed order.'],
      c6: ['check Marta’s lab date before routing the refill', 'Marta has fewer days left to get the lab done before her pills run out.'],
      c7: ['verify the prescriber’s signature on Al’s refill', 'Al may have to wait until the clinic reopens for a usable prescription.'],
      c8: ['check each of Ed’s medications against protocol', 'The routine refill could sit while staff sort out the sleeping pill.'],
      c9: ['keep inbox triage running without chart access', 'Nurses can’t see which patients in the backlog need a call right away.'],
    },
  },
  'hc-revcycle-01': {
    unit: 'denials', team: 'the appeals team', reviewer: 'an appeals specialist',
    expansion: 'another payer', extra: 'the month-end denials', slot: 'an appeals review slot',
    signoff: 'Take one payer through two month ends. I’ll bring the write-off report and you bring the files behind it.',
    cost: 'The specialist checking the file has less time to assemble evidence for the next appeal.',
    release: 'Move the file along and wait for a payer response.',
    win: 'The next payer’s denials can join the worklist before finance closes the month.',
    cases: {
      c1: ['match the overnight denial to dated chart evidence', 'The appeals team has to search hundreds of pages again to defend one night.'],
      c2: ['match the weekend denials to completed drafts', 'Luis’s team has to open each file to see which letters still need writing.'],
      c3: ['sort each denial by the payer’s stated reason', 'The right desk gets less time to fix the claim before the deadline.'],
      c4: ['assign one owner before the appeal deadline', 'The team can’t tell whether the $160 is still recoverable.'],
      c5: ['check the Ortiz appeal against the original bill', 'Compliance has to explain why a payment dispute turned into a coding change.'],
      c6: ['verify June’s coverage for the visit date', 'June has to sort out an old insurance claim after changing jobs.'],
      c7: ['verify the date and source of the April finding', 'The reviewer has to work out what anyone actually saw at the April visit.'],
      c8: ['route inpatient coding to staff during the pause', 'The bill for three weeks of care waits for someone to take ownership.'],
      c9: ['trace each appeal quote to its author', 'The reviewer can’t tell a patient’s account from a clinical finding.'],
    },
  },
  'hc-trials-01': {
    unit: 'trial referrals', team: 'the study coordinators', reviewer: 'a study coordinator',
    expansion: 'the next study team', extra: 'the next clinic’s referrals', slot: 'a study team meeting',
    signoff: 'Start with one study team. Tell me which visits went by before anyone had a chance to call.',
    cost: 'The extra chart read takes a coordinator away from scheduling visits.',
    release: 'Pass along the referral and revisit it at screening.',
    win: 'The next study team can review referrals while there’s still time to offer a visit.',
    cases: {
      c1: ['confirm trial approval before contacting patients', 'The coordinator spends the next call sorting out who invited whom.'],
      c2: ['resume screening at the first unread chart', 'Patients near the end of the list keep missing the morning review.'],
      c3: ['check the age limit before opening charts', 'Eligible patients wait while the team reads charts it could have skipped.'],
      c4: ['flag missing history for a follow-up call', 'The trial team plans a visit around a question nobody asked.'],
      c5: ['verify the dated passage in the outside scan', 'The next reviewer has to hunt through the chart for the cancer history.'],
      c6: ['keep chart reviews inside the hospital’s system', 'The hospital can’t account for every copy of the patient’s notes.'],
      c7: ['check the research office’s do-not-call list', 'The next coordinator starts a call by apologizing for the last one.'],
      c8: ['get a legible copy of the lab result', 'The sponsor can’t tell which patients actually met the gene requirement.'],
      c9: ['clear portal messages with the trial team', 'Oscar has to ask his own doctor which message to trust.'],
    },
  },
  'ins-claims-00': {
    unit: 'claim emails', team: 'the adjusters', reviewer: 'an adjuster',
    expansion: 'another claims inbox', extra: 'the weekend claims mail', slot: 'an adjuster handover',
    signoff: 'Take one inbox. I want to see what happens to an email between the day it arrives and the first real reply.',
    cost: 'An adjuster leaves the callback queue to reread incoming mail.',
    release: 'Move on to the next email and wait for a reply.',
    win: 'The second inbox can open without pulling another adjuster away from people waiting for a real reply.',
    cases: {
      c1: ['check complaints for reports of new damage', 'Nobody books a porch inspection while the email sits with complaints.'],
      c2: ['route the claim number to its assigned adjuster', 'The next adjuster has to read a longer thread to find the original question.'],
      c3: ['get a licensed adjuster’s signature before payment', 'The claims team has to reopen the file to find out who cleared it.'],
      c4: ['check the scanned estimate against the claim', 'The adjuster has to untangle the roof bill before repairs can proceed.'],
      c5: ['reply with the claim’s next step', 'Each follow-up takes another spot in the queue ahead of new claims.'],
      c6: ['queue unsorted mail for adjusters oldest first', 'An adjuster can finish the inbox without ever seeing the weekend claims.'],
      c7: ['keep invoice readers out of payment controls', 'The real payee is still waiting when the claim shows a payment.'],
      c8: ['assign the fence payment to an adjuster', 'The customer has to chase down who’s responsible for the check.'],
      c9: ['verify the recipient against the claim record', 'The homeowner has to find out who else knows when the adjuster’s coming.'],
    },
  },
  'ins-service-01': {
    unit: 'service inquiries', team: 'the service desk', reviewer: 'a service specialist',
    expansion: 'a second service team', extra: 'the mailed policy requests', slot: 'a service desk briefing',
    signoff: 'Give the first team eight weeks. I’ll listen in on the calls that came back a second time.',
    cost: 'The specialist checking these requests has to put phone appointments on hold.',
    release: 'Move the inquiry along and wait for the policyholder to call.',
    win: 'The next service team can take over a policyholder’s inquiry without asking them to tell the story again.',
    cases: {
      c1: ['split payment questions from address changes', 'Doris has to chase a payment answer while the move waits for a signature.'],
      c2: ['confirm receipt when the post room logs mail', 'Staff spend the next call tracking down a form they already have.'],
      c3: ['check recent address changes before releasing checks', 'The owner’s balance drops without a check ever reaching them.'],
      c4: ['verify the owner’s signature on beneficiary changes', 'The family can’t tell whose instructions the insurer followed.'],
      c5: ['verify the law office’s authority before replying', 'The policyholder has to find out who else knows the value of her policy.'],
      c6: ['return stalled messages to the morning queue', 'Monday’s team starts on fresh mail while Sunday’s customers wait.'],
      c7: ['verify address changes outside the incoming email', 'The next policy statement goes to a box the owner never chose.'],
      c8: ['record the human decision in the surrender letter', 'Walter can’t tell whose decision he’s supposed to challenge.'],
      c9: ['send the verified payment date through the portal', 'Edith wakes up without a payment date she can count on.'],
    },
  },
  'ins-subro-01': {
    unit: 'recovery files', team: 'the recovery desk', reviewer: 'a recovery specialist',
    expansion: 'a second claims office', extra: 'the closed-claim backlog', slot: 'a recovery review slot',
    signoff: 'You can have one office. We’ll reopen a sample of closed files together and see what we left on the table.',
    cost: 'Every second read leaves less time to pursue another recovery before its filing date.',
    release: 'Keep closing the queue and reopen disputed files.',
    win: 'A second office can look for missed recoveries before the filing window closes.',
    cases: {
      c1: ['check the fault split against the police report', 'The other carrier challenges the whole demand over one unsupported figure.'],
      c2: ['send the red-light report for recovery review', 'The insurer that paid the claim absorbs a bill it could have recovered.'],
      c3: ['assign a backup before the filing deadline', 'By the time the specialist returns, the chance to file has passed.'],
      c4: ['rank recovery leads by value before opening cases', 'A small bumper bill takes the review slot a major recovery needed.'],
      c5: ['restart with the claims still unread', 'The next run skips recoveries that never reached a specialist.'],
      c6: ['verify recovery decisions before closing files', 'The team stops pursuing money on the other insurer’s say-so.'],
      c7: ['put a licensed adjuster on the filing', 'The filing window shrinks while the draft waits for a qualified signer.'],
      c8: ['match payment notices to the recovery ledger', 'The team stops following up on money that never reached the account.'],
    },
  },
  'ins-uw-01': {
    unit: 'submissions', team: 'the underwriters', reviewer: 'an underwriter',
    expansion: 'the next broker group', extra: 'the renewal submissions', slot: 'an underwriting huddle',
    signoff: 'Try it with a handful of brokers. They’ll remember exactly how long it took us to come back to them.',
    cost: 'An underwriter puts broker callbacks on hold to check the submission.',
    release: 'Advance the submission and handle broker objections later.',
    win: 'The next broker group can get a first answer without waiting for an underwriter to clear a second inbox.',
    cases: {
      c1: ['pull the store’s figures from the attached pages', 'The broker has to send the same application back with the figures circled.'],
      c2: ['return unread submissions to the team’s queue', 'Brokers call for quotes the team doesn’t know it owes them.'],
      c3: ['send a prompt explanation of the restaurant rule', 'The broker keeps sending restaurants that have no chance of getting a quote.'],
      c4: ['prioritize applications from key brokers', 'The broker learns to take the next promising account elsewhere first.'],
      c5: ['attach incoming reports to the shared quote file', 'A colleague asks the broker for payroll figures they’ve already sent.'],
      c6: ['weigh past losses before prioritizing a quick sale', 'The quote may leave too little premium to cover the courier’s losses.'],
      c7: ['get underwriting approval before seeking a price', 'The broker starts planning around a price no underwriter agreed to.'],
      c8: ['get senior sign-off on the value and source page', 'The team can’t show the reinsurer how much of the risk it took on.'],
      c9: ['send prompt declines to the verified broker address', 'The broker keeps a contractor waiting for a quote that isn’t coming.'],
    },
  },
  'legal-nda-01': {
    unit: 'NDAs', team: 'the associates', reviewer: 'an associate',
    expansion: 'another client matter', extra: 'the rush agreements', slot: 'a partner review slot',
    signoff: 'Take one matter. In eight weeks we’ll sit down with the redlines and the time sheets side by side.',
    cost: 'The client pays for another read and has less time left in the budget for negotiation.',
    release: 'Advance the draft and take objections on the next redline.',
    win: 'The partners will use the same review process on the next matter and check the time sheets against the redlines.',
    cases: {
      c1: ['check the fine print for hiring restrictions', 'Recruiters have to put an offer on hold while counsel checks the promise.'],
      c2: ['hand stalled markups to an associate', 'The client goes into negotiations without the edits it asked for.'],
      c3: ['ask the client about unfamiliar restrictions', 'The sales team has to work out whether its watches break the agreement.'],
      c4: ['check the partner’s instructions for this client', 'The partner spends another review unwinding edits to a settled point.'],
      c5: ['keep unapproved reviews inside the firm', 'The client has to trace where copies of its agreement went.'],
      c6: ['match the vendor to the written consent', 'The firm has to account for work sent outside the client’s approved list.'],
      c7: ['compare the Word redline with the scanned pages', 'The associate spends the evening rebuilding edits instead of checking them.'],
      c8: ['hold outgoing drafts for an associate’s approval', 'The firm has to walk back terms the other side thinks are settled.'],
      c9: ['check each edit against the internal playbook log', 'The partner can’t defend the change without exposing negotiation strategy.'],
    },
  },
  'legal-priv-01': {
    unit: 'documents', team: 'the review attorneys', reviewer: 'a review attorney',
    expansion: 'another document collection', extra: 'the supplemental production', slot: 'a privilege conference',
    signoff: 'Start with a single collection. Before anything goes out I want to see what happened to the hardest document in the set.',
    cost: 'A second read pulls an attorney off the next production deadline.',
    release: 'Keep the review line moving and revisit objections later.',
    win: 'The next collection can move through review with a record of why each disputed document was held or released.',
    cases: {
      c1: ['hold counsel’s assessment for a lawyer’s review', 'The other side can use the client’s own assessment to shape its next offer.'],
      c2: ['resume review from the unread document list', 'The team can’t tell the court which records still need review.'],
      c3: ['group copies of the same memo before review', 'Lawyers spend the next shift reconciling opposite calls on identical text.'],
      c4: ['check forwarded text for relayed legal advice', 'The other side learns what the engineers were advised to say.'],
      c5: ['check the entire thread for buried advice', 'A late reply can give away advice the reviewers never saw.'],
      c6: ['prepare each withholding entry for a lawyer’s review', 'Counsel has to reconstruct the reasons for withholding as the deadline nears.'],
      c7: ['review release tags and export fields before sending', 'The team has to trace which attachments and private notes went out.'],
      c8: ['record how the sample was drawn and measured', 'The team may have to repeat the sampling before the court can rely on it.'],
      c9: ['check each redaction against the original text', 'Counsel has to explain why the copy doesn’t match the judge’s instructions.'],
    },
  },
  'lg-customs-01': {
    unit: 'entries', team: 'the classification desk', reviewer: 'a licensed broker',
    expansion: 'another importer', extra: 'the overnight arrivals', slot: 'a broker review slot',
    signoff: 'One importer to start. Walk me through the first unfamiliar part that comes across the desk.',
    cost: 'A broker steps away from the next shipment to recheck the entry.',
    release: 'Advance the entry and deal with corrections at the port.',
    win: 'The brokerage can take on the next importer without leaving a container waiting for a second pass at the desk.',
    cases: {
      c1: ['reconcile the scanned lines with the invoice total', 'The importer waits for clearance while staff track down the missing value.'],
      c2: ['send unread invoices to the manual queue', 'Classifiers lose the morning opening files just to see which need work.'],
      c3: ['ask the importer what the accessories are', 'To defend the code, the broker has to find out what actually shipped.'],
      c4: ['seek licensed review of the steel tariff code', 'The importer has to reopen its books for duty it didn’t budget for.'],
      c5: ['derive each code from that importer’s own records', 'The brokerage has to explain how one client’s notes reached another’s file.'],
      c6: ['check the full code against the local tariff', 'The importer prices the next shipment on a duty exemption it may not have.'],
      c7: ['check repeat parts against recent customs letters', 'Every new shipment adds another entry the broker may have to correct.'],
      c8: ['screen open orders for the upcoming tariff', 'Buyers lose their chance to adjust orders before the extra duty kicks in.'],
      c9: ['recheck origin before reusing a part’s code', 'The buyer’s cost estimate is wrong before the shipment even clears.'],
    },
  },
  'lg-dispatch-01': {
    unit: 'shipment exceptions', team: 'the dispatch desk', reviewer: 'a dispatcher',
    expansion: 'another terminal', extra: 'the afternoon pickup exceptions', slot: 'a shift change briefing',
    signoff: 'Run it at one terminal. I’ll be there at four to see what still has a chance of making the truck.',
    cost: 'The dispatcher checking the exception can’t call the next driver before cutoff.',
    release: 'Keep the dispatch list moving and take calls from the dock.',
    win: 'The next terminal can start with a call list while there’s still time to make the last truck.',
    cases: {
      c1: ['trace the overdue pallets and name a contact', 'The receiving crew still can’t plan around the missing delivery.'],
      c2: ['put unprocessed scans on the dispatcher’s list', 'Trucks keep moving while the desk misses chances to put things right.'],
      c3: ['decode the driver’s note and arrange an appointment', 'The truck can end up back at the same locked gate tomorrow.'],
      c4: ['call receivers before their booking windows close', 'Tomorrow’s route fills up without a place for the freight.'],
      c5: ['check damage replies for admissions of fault', 'The claims team inherits a promise it never had a chance to review.'],
      c6: ['match missing cartons with surplus at other depots', 'One terminal stores unwanted freight while another pays for its loss.'],
      c7: ['confirm reroutes using the shipper’s recorded number', 'The real receiver is still waiting when the truck comes back empty.'],
      c8: ['sort freight without reading unapproved driver notes', 'The desk risks losing its new sorting tool over access to the notes.'],
      c9: ['confirm the damage and stick to verified facts', 'The store starts chasing an explanation before the driver can check the load.'],
    },
  },
  'rt-catalog-01': {
    unit: 'listings', team: 'the catalog team', reviewer: 'a catalog editor',
    expansion: 'another product category', extra: 'the seasonal product feed', slot: 'an editorial review slot',
    signoff: 'Pick one aisle. In eight weeks we’ll shop it ourselves and see what a customer can actually find.',
    cost: 'Another listing check takes an editor off the next aisle’s launch.',
    release: 'Keep the feed moving and wait for shopper reports.',
    win: 'Merchandising can open the next aisle with listings shoppers can find through the store filters.',
    cases: {
      c1: ['fill the sofa’s details from the supplier title', 'Shoppers filtering for a gray three-seater never see the sofa.'],
      c2: ['keep old listings live until updates are ready', 'Shoppers who saved a product can come back to a blank page.'],
      c3: ['update the price without rechecking the copy', 'Customers ask for the difference back when the sale price finally appears.'],
      c4: ['verify the rug category and request exact dimensions', 'Someone shopping for a rug that fits the room has to keep looking.'],
      c5: ['hold questionable cribs for a product safety review', 'Parents could rely on a safety claim the seller never backed up.'],
      c6: ['carry category corrections into the next import', 'Shoppers looking for nursery lights miss the lamp all over again.'],
      c7: ['match the toy to its safety certificate', 'Parents could mistake a copied certificate for proof the toy is safe.'],
      c8: ['stage new toys until their categories are ready', 'The distributor loses its busiest listings while staff rebuild the categories.'],
      c9: ['resume after the last confirmed listing update', 'The rest of the catalog waits while finished listings take another turn.'],
    },
  },
  'rt-returns-01': {
    unit: 'returns', team: 'the returns desk', reviewer: 'a returns lead',
    expansion: 'a second returns center', extra: 'the weekend parcel backlog', slot: 'a bench training session',
    signoff: 'Start with one receiving dock. Show me the oldest box every Friday, even when the average looks great.',
    cost: 'A lead leaves the inspection bench to check the file. The oldest boxes wait longer.',
    release: 'Move the return along and handle complaints afterward.',
    win: 'The next center can work through its oldest boxes without putting every refund through a second desk.',
    cases: {
      c1: ['trace the tent refund and give Owen dates', 'Another agent has to retrace the same return when Owen writes again.'],
      c2: ['send stalled return emails straight to agents', 'By the time the team catches up, customers have sent the same questions twice.'],
      c3: ['record the refund when the fleece clears inspection', 'The shop can sell the fleece again before the first buyer gets paid.'],
      c4: ['check the order against the written guarantee', 'Customers learn to ask a different lead until they get a different answer.'],
      c5: ['match the watch serial number to the sale', 'The next buyer has a return of their own to make.'],
      c6: ['route climbing ropes to a certified technician', 'A climber could end up trusting a rope with a hidden weak spot.'],
      c7: ['verify refund authority outside the customer’s notes', 'Another customer can copy the wording and claim a credit nobody approved.'],
      c8: ['apply one dated return rule to member purchases', 'An agent ends up defending a deadline the refund desk won’t honor.'],
      c9: ['upload inspection grades through a shared file', 'Agents ask customers to wait for inspections that are already finished.'],
    },
  },
  'tc-billing-01': {
    unit: 'billing cases', team: 'the billing desk', reviewer: 'a billing specialist',
    expansion: 'the next promotion group', extra: 'the next bill cycle', slot: 'a billing team huddle',
    signoff: 'One group comes off promotion this month. Let’s follow them through two bills and listen to the calls.',
    cost: 'A specialist leaves the phone queue to compare the case with the bill.',
    release: 'Advance the case and wait for a call about the bill.',
    win: 'The next group coming off promotion can get a clear account of the change before another bill arrives.',
    cases: {
      c1: ['compare the two bills line by line', 'An agent has to explain the same increase after Gloria gives up on chat.'],
      c2: ['hand stalled chats to agents with transcripts', 'Customers start over by phone while their original chats still look busy.'],
      c3: ['warn customers before their introductory price ends', 'Ruben loses the chance to compare offers before the higher bill lands.'],
      c4: ['show previous credits before approving another one', 'The same complaint keeps taking money off the account.'],
      c5: ['verify the visitor through the number on file', 'A stranger can piece together who Janet’s household has been calling.'],
      c6: ['match the modem charge to the return receipt', 'Nadia has to dispute the same charge with the receipt still in hand.'],
      c7: ['check claimed offers before quoting a price', 'The next agent has to explain why the bill doesn’t match the promise.'],
      c8: ['send notices from the existing billing export', 'Another group of customers first learns about the increase on its bill.'],
      c9: ['compare bills with a group that got no notice', 'Finance can’t tell how much customers would have paid without the reminder.'],
    },
  },
  'tc-netops-01': {
    unit: 'alarm groups', team: 'the on-call engineers', reviewer: 'an on-call engineer',
    expansion: 'the next network region', extra: 'the overnight alarm feed', slot: 'an on-call handover',
    signoff: 'One region gets the first shift. Bring the incident log to handover so we can see who picked up the page.',
    cost: 'A second read takes an engineer away from the live incident bridge.',
    release: 'Keep the alerts moving and wait for a second page.',
    win: 'The next region can join the rotation with a named owner for the page at shift change.',
    cases: {
      c1: ['identify and page the team responsible for repair', 'The site stays dark while each team waits for another to take the call.'],
      c2: ['give responders the raw list of affected sites', 'The repair team loses time working out where to start.'],
      c3: ['group related alarms around the failed fiber link', 'Crews chase individual alarms while the shared break goes unrepaired.'],
      c4: ['match the first alarm to recent router changes', 'The team loses a chance to undo the upgrade early in the outage.'],
      c5: ['check conflicting link records with the provider', 'The leased-line provider hears about the outage long after it started.'],
      c6: ['match the runbook targets to the affected sites', 'Healthy sites drop out while engineers are trying to restore three others.'],
      c7: ['require separate authorization for any site reset', 'One power fault can interrupt service across a whole cluster.'],
      c8: ['put emergency call sites first in the briefing', 'The county loses time it could use to respond to a gap in emergency coverage.'],
      c9: ['check restart limits and open maintenance windows', 'The night crew has to untangle restart faults from the original outage.'],
    },
  },
};

// Which rules a round's eight weeks play by. A round keeps the rules it started with, so a finished pilot stays finished and a
// decision never moves to another week: 4 is today's, 3 also ran a board whose steps say nothing, and 2 and 1 are saves from
// before the number was written down.
export const RULES = 4;
const FIRST_UNTIL = Date.UTC(2026, 11, 23, 4, 16); // when the second rules reached the page
export function rulesOf(sc, R, board = drawn(R.work?.board) ? cleanBoard(R.work.board) : null) {
  const L = R.live, picks = L?.picks || {}, keys = Object.keys(picks); if (!L || L.engine !== 'cases') return RULES;
  if (!keys.length && !L.end && !(L.at > 0)) return RULES; // signed off, but the weeks haven't begun
  if ([1, 2, 3, 4].includes(L.rules)) return L.rules;
  // Weeks that have begun keep their rules, also when nothing is decided yet: the decision on the screen has its buttons already.
  // With nothing to tell the first two apart, the day the round began does.
  if (!keys.length) return L.end ? 2 : (R.started || 0) < FIRST_UNTIL ? 1 : 2;
  if (keys.some(k => picks[k] === 3 || (k.startsWith('size.') && picks[k] === 2))) return 2; // buttons the first rules never had
  // The rules that reach every decision in the save, and its ending if it had one, are the ones it was played by.
  const fits = r => { const run = playPilot(sc, R, picks, board, r); return keys.every(k => run.beats.some(e => e.key === k && e.pick !== null)) && (L.end ? !!run.ending && L.at === run.beats.length : (L.at || 0) <= run.beats.length); };
  const one = fits(1), two = fits(2);
  return one && (!two || (R.started || 0) < FIRST_UNTIL) ? 1 : 2;
}

// A board with steps on it and not one that says what it does ("asdf") gives the team nothing to run.
function saysNothing(sc, R, board) {
  const steps = b => b.nodes.filter(n => n.k === 'step'), said = l => l.some(n => String(n.t || '').trim());
  if (!board || !steps(board).length) return false;
  const kept = cleanRound(sc, { ...R, work: { ...R.work, board } }).work?.board; return !!kept && !said(steps(kept));
}

function trials(sc, R, board) {
  if (board) {
    // workOf fills in missing fields. Give it a private copy, never the scored draft.
    const cases = launchWeek(sc, { ...R, work: { board, claims: R.work.claims || {}, reads: R.work.reads } });
    return cases.map(c => {
      const from = sc.steps.cases.find(x => x.id === c.id).from;
      const src = from.startsWith('S') ? sc.shifts?.find(x => x.id === from) : sc.facts?.find(x => x.id === from.replace('+', ''));
      const at = board.nodes.find(n => n.id === (c.at || c.path.at(-1)));
      const cause = at?.t ? { card: 'design board', quote: clip(at.t), at: !!c.at } :
        { missing: c.ok ? 'No step was needed for this check.' : 'No connected step covered this case.' };
      return { ...c, who: src?.holder, cause };
    });
  }
  // A pre-board save has no graph to replay. Test the written commitments
  // themselves instead of claiming a particular path through a made-up board.
  const design = cleanRound(sc, R).design;
  const text = designText({ ...design, shape: '', evals: '' });
  if (words(text) < 5) return [];
  const fs = fields({ design });
  const checks = sc.checks.must_haves.map((m, i) => {
    const holds = s => saysMust(m, s, ownWork(s)), ok = holds(text);
    return { id: 'requirement' + i, name: m.label, item: 'Written design review', ok,
      line: ok ? 'We found a commitment in the plan and used it on the next batch.' : 'We stopped the batch. The desk couldn’t tell what to do here.',
      cause: ok ? find(fs, ['design'], holds) || { card: CARD.design, quote: clip(text) } : { missing: m.label } };
  });
  for (const f of flagHits(sc.checks.red_flags, text, 'design')) checks.push({
    id: 'risk' + checks.length, name: f.label, item: 'Written design review', ok: false,
    line: 'The team flagged this before the next batch could leave the desk.',
    cause: find(fs, ['design'], s => flagHits([f], s, 'design').length) || { missing: f.label },
  });
  return checks;
}

// ---- what you do about it ----
// Four moves for an incident and three for an offer to grow. Which one fits comes from the facts (golive-facts.js) and from the
// player's own board, never from the wording: each move can open with any of the same words, shuffled per incident.
// Saved picks are positions in MOVES and SIZES, so the order here never changes (0 to 2 meant stop, staff and release before).
export const MOVES = ['stop', 'check', 'on', 'aside'], SIZES = ['take', 'hold', 'part'];
const FIT = { s: 'stop', c: 'check', o: 'on', n: 'aside', t: 'take', p: 'part', h: 'hold' };
const cap = t => t[0].toUpperCase() + t.slice(1);
const SAY = {
  stop: {
    Hold: x => `Hold all the ${x.unit} until we have a step to ${x.action}.`,
    Keep: x => `Keep every one of the ${x.unit} here until this is fixed.`,
    Put: x => `Put the whole run on hold while we add a step to ${x.action}.`,
    Let: x => `Let nothing more out this week, and fix this first.`,
    Send: x => `Send all the ${x.unit} back to ${x.team} while we fix this.`,
    Ask: x => `Ask ${x.team} to take over all the ${x.unit} until this is fixed.`,
    Take: x => `Take the whole run offline and add a step to ${x.action}.`,
  },
  check: {
    Hold: x => `Hold each one just long enough for ${x.reviewer} to read it.`,
    Keep: x => `Keep going, but have ${x.reviewer} read each one before it goes out.`,
    Put: x => `Put ${x.reviewer} on every one from now on, before it goes out.`,
    Let: x => `Let ${x.reviewer} read each one first, and send it on after that.`,
    Send: x => `Send each one past ${x.reviewer} first, every time.`,
    Ask: x => `Ask ${x.reviewer} to look at each one before it goes out.`,
    Take: x => `Take a minute over each one: ${x.reviewer} reads it before it goes.`,
  },
  on: {
    Hold: x => `Hold off on any change today. Log it and fix it in the next update.`,
    Keep: x => `Keep going as we are, and add a step to ${x.action} in the next update.`,
    Put: x => `Put it on the list for the next update, and carry on with the ${x.unit}.`,
    Let: x => `Let it run, and add a step to ${x.action} in the next update.`,
    Send: x => `Send the ${x.unit} out as planned, and note this for the next update.`,
    Ask: x => `Ask ${x.team} to note any more like it, and carry on until the next update.`,
    Take: x => `Take a note of it, carry on, and fix it in the next update.`,
  },
  aside: {
    Hold: x => `Hold back ${x.group} for ${x.team}, and run everything else.`,
    Keep: x => `Keep ${x.group} out of it for now, and run the rest.`,
    Put: x => `Put ${x.group} on a separate list for ${x.team}, and run the rest.`,
    Let: x => `Let everything run except ${x.group}.`,
    Send: x => `Send the rest through, and give ${x.group} to ${x.team}.`,
    Ask: x => `Ask ${x.team} to handle ${x.group}, and run the rest as usual.`,
    Take: x => `Take ${x.group} out of the run, and carry on with the rest.`,
  },
  take: {
    Take: x => `Take on ${x.offer} this week, all of it.`, Give: x => `Give ${x.offer} the go-ahead, starting this week.`,
    Say: x => `Say yes to ${x.offer}, the whole of it.`, Let: x => `Let ${x.offer} in now, every part of it.`,
  },
  hold: {
    Take: x => `Take nothing new yet, and save ${x.slot} for a repair.`, Give: x => `Give it a few weeks before ${x.offer}, and save ${x.slot}.`,
    Say: x => `Say not yet to ${x.offer}, and save ${x.slot}.`, Let: x => `Let ${x.offer} wait, and save ${x.slot} for a repair.`,
  },
  part: {
    Take: x => `Take on a part of ${x.offer}, and leave the rest for later.`, Give: x => `Give ${x.offer} a small start, with one part of it.`,
    Say: x => `Say yes to one part of ${x.offer} and no to the rest for now.`, Let: x => `Let in one part of ${x.offer} first, and look again in a month.`,
  },
};
// The same three answers when the eight weeks are over: nothing can be tried any more, only recommended.
const NOTE = {
  take: {
    Start: x => `Start ${x.offer} on day one, all of it.`, Plan: x => `Plan for ${x.offer} right after the handover, the whole of it.`,
    Write: x => `Write that ${x.offer} can join now, every part of it.`, Tell: x => `Tell them to take on ${x.offer} straight away, in full.`,
  },
  hold: {
    Start: x => `Start nothing new, and leave ${x.offer} for a later review.`, Plan: x => `Plan nothing new yet. ${cap(x.offer)} waits for a later review.`,
    Write: x => `Write that ${x.offer} should wait, and say what has to be true first.`, Tell: x => `Tell them to leave ${x.offer} out until a later review.`,
  },
  part: {
    Start: x => `Start with one part of ${x.offer}, and look again in a month.`, Plan: x => `Plan for one part of ${x.offer} first, and the rest later.`,
    Write: x => `Write that one part of ${x.offer} can join, and the rest can follow.`, Tell: x => `Tell them to take on a part of ${x.offer}, and see how it goes.`,
  },
};
// A different opening word for every button, dealt out by the incident, so no word belongs to a move.
function buttons(kinds, x, seed, say = SAY) {
  const r = rng(hashStr(seed)), words = Object.keys(say[kinds[0]]); for (let i = words.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [words[i], words[j]] = [words[j], words[i]]; }
  return kinds.map((k, i) => say[k][words[i]](x));
}
// Written rounds from before the board have requirements instead of incidents. Each still gets a situation of its own.
const PLAIN = [
  ['n', 'the ones that came in today', 'They all came in this morning, and they are in one tray.', 'All of them were in one tray.'],
  ['c', 'the long ones', 'It is a judgment call each time. We get about ten a day.', 'It took a person to tell, and ten a day is no work.'],
  ['o', 'the ones like it', 'It is the only one this month, and we put it right the same day.', 'It was one, and it was already put right.'],
  ['s', 'the latest ones', 'We can\'t tell which ones it got wrong, and they can\'t be called back.', 'Nothing told the bad ones from the good ones, and they can\'t be called back.'],
];
// What the player's own board already does about it: is there a person between the step that broke and anything that leaves?
function guard(board, at) {
  if (!board) return null; const person = n => n.who === 'person', from = at && board.nodes.some(n => n.id === at) ? at : null;
  const way = reach(board, from, { stop: person }).filter(n => n.id !== from), who = way.find(person), leak = way.find(n => !person(n) && (n.k === 'out' || touches(board, n.id, 'writes').length));
  return who && !leak ? { by: clip(who.t || 'A person') } : { by: null, out: leak ? clip(leak.t || '') : '' };
}
// The move that fits this incident on this board, and why.
function situation(sc, c, board) {
  const [k, group, say, why] = (FACTS[sc.id] || {})[c.id] || PLAIN[hashStr(sc.id + c.id) % PLAIN.length], g = guard(board, c.at);
  const by = g && g.by && `“${g.by}” on your board`;
  if (by && k === 's') return { fit: 'check', grave: false, group, say, g, why: `${cap(by)} still comes after this step, so nothing had to stop. They only had to know what to look for.` };
  if (by && k === 'c') return { fit: 'on', grave: false, group, say, g, why: `${cap(by)} already looks at each one, so another reader had nothing to add.` };
  return { fit: FIT[k], grave: k === 's', group, say, g, why };
}
// What came of it. Every line ends with the fact that decided it.
function outcome(move, q, x) {
  const R = cap(x.reviewer), T = cap(x.team);
  const line = {
    stop: { stop: x.saved ? `Nothing else went out, and ${x.slot} got the fix in by midweek.` : 'Nothing else went out.', else: `For ${x.saved ? 'half a week' : 'a week'} ${x.team} did all the ${x.unit} the old way, the good ones too.` },
    check: { check: `${R} caught the next ones before they went.`, stop: `${R} read them one by one and still let one through. Next week everything had to stop.`, aside: `It worked, but ${x.reviewer} read every one to find a few.`, on: `${R} read every one and changed nothing.` },
    on: { on: 'Nobody lost a day over it, and the next update put it right.', else: `The next one got through. ${x.fallout}${q.grave ? ' Next week everything had to stop.' : ''}` },
    aside: { aside: `The rest went out on time, and ${x.team} took care of the few.`, stop: `The next one wasn’t in that group. ${x.fallout} Next week everything had to stop.`, check: 'Some of the bad ones weren’t in that group, and some good ones were.', on: `${T} did by hand what would have been fine.` },
  }[move];
  return `${line[q.fit] || line.else} ${q.why}`;
}
// Said about a recommendation: what the sponsor makes of it, never what happened next.
function noteOutcome(move, fit, why, x) {
  const line = move === fit ? { take: 'The sponsor puts it on next month’s plan.', part: 'The sponsor picks the part to start with.', hold: 'The sponsor agrees to wait.' }[fit] :
    { take: 'The sponsor expected you to say yes to all of it.', part: 'The sponsor asks why it has to be all or nothing.', hold: 'The sponsor asks what happens if it goes wrong with nobody from your team there.' }[fit];
  return `${line} It’s advice for after the eight weeks, so nothing here was tried. ${why}`;
}
// The second rules could still make an offer in week eight. It counts there as it always did, and what is said stops at that week.
function lastWeekOutcome(move, fit, why, x) {
  const line = {
    take: { take: 'It went in for the last week without a stumble.', part: 'Half of it went well and half of it came back, with no week left to put that right.', hold: 'Some of it came back the same week, with no week left to put it right.' },
    part: { hold: 'Even a part was too much for the last week, and some of it came back.', else: 'You agreed on a part of it, and the eight weeks ended before it could start.' },
    hold: { else: `The eight weeks ended without ${x.offer}, so it stays a question for after the handover.` },
  }[move];
  return `${line[fit] || line.else} ${why}`;
}
function sizeOutcome(move, fit, why, x, last) {
  const line = {
    take: { take: 'It went in without a stumble.', part: 'Half of it went well and half of it didn’t. Next week was spent putting that right.', hold: 'It came back within days, and next week everything had to stop.' },
    part: { part: 'The part you took went well, and the rest can follow.', take: 'It went well, and everybody asked why it was only a part.', hold: 'Even a part was too much, and next week everything had to stop.' },
    hold: { hold: `You were glad of the time, and ${x.offer} can start ${last ? 'after the handover' : 'two weeks later'} instead.`, else: `Nothing went wrong, and nothing moved. You still have ${x.slot} for a repair.` },
  }[move];
  return `${line[fit] || line.else} ${why}`;
}

// One repeat of each case already introduced per week, with extra copies for
// each expansion. Counts refer only to this simulation, never to company volume.
// What a move does to the weeks after it: stopping costs this week; a slip on something that can't be undone costs the next one
// and comes back; a fix lands next week when the move fitted and later when it didn't; a judgment call stays with a person.
function playPilot(sc, R, picks, board, rules = RULES) {
  const pilot = PILOTS[sc.id], { unit, team, signoff } = pilot, now = rules >= 3;
  const cases = trials(sc, R, board);
  if (rules === 1) return playFirst(sc, picks, pilot, cases);
  const measure = { label: 'Needing a second pass', kept: 'Cleared first time', unit, base: 100, goal: 0 };
  const beats = [], weeks = [], start = {}, held = {}, mood = { exec: 0 }, seen = [], calls = [];
  const run = { beats, weeks, start, held, mood, calls, kept: 0, keptLabel: measure.kept, measure, signoff,
    labels: Object.fromEntries(cases.map(c => [c.id, c.name])), none: !cases.length, waiting: null, ending: null };
  if (!cases.length) {
    run.ending = { tone: 'bad', title: 'Nothing to launch', text: 'We have no working design for ' + unit + '. The team kept the old process.' };
    return run;
  }
  if (rules >= 4 && saysNothing(sc, R, board)) {
    run.none = true;
    run.ending = { tone: 'bad', title: 'Nothing to launch', text: `The steps on your board don’t say what happens to ${unit}, so there was nothing for ${team} to run, and they kept the old process. Next time, name each step by what it does.` };
    return run;
  }
  const staff = new Set(), open = new Set(), fixAt = new Map(), stopped = new Set(), growAt = [], grown = [], offers = [2, 5];
  let copies = 1, reserve = 0, misses = 0, reviews = 0, stoodAll = 0, next = 0, halves = 0, gone = 0, backed = false;
  const moodChange = (id, by) => { mood[id] = Math.max(-2, Math.min(2, (mood[id] || 0) + by)); };
  // e.fit is the position of the move the situation asks for. The page never shows it before the choice.
  const respond = (e, kinds, texts, results, fit, act) => {
    e.choices = kinds.map((k, i) => ({ text: texts[i], result: results(k) })); e.fit = kinds.indexOf(fit);
    const n = picks[e.key];
    if (!Number.isInteger(n) || !e.choices[n]) { run.waiting = e.key; return false; }
    e.pick = n; act(kinds[n]); e.mood = { ...mood };
    return true;
  };
  for (let week = 1; week <= WEEKS; week++) {
    let pause = stopped.has(week), half = false, slips = 0;
    for (const g of growAt) if (g.week === week) { copies++; grown.push(g.offer); }
    for (const [id, w] of fixAt) if (w <= week) { held[id] = true; staff.delete(id); open.delete(id); }
    // Stagger the first seven weeks. Revisit an actual choice on quiet
    // weeks and at handover, giving fixes time to work before the ending.
    const end = Math.ceil(week * cases.length / (WEEKS - 1));
    const batch = cases.slice(next, end);
    next += batch.length;
    for (const c of batch) {
      start[c.id] = held[c.id] = c.ok; seen.push(c);
      const owner = sc.cast.find(p => p.id === c.who) || sc.cast[(seen.length - 1) % sc.cast.length];
      const from = owner.id === sc.executive.id ? 'exec' : owner.id;
      moodChange(from, c.ok ? 1 : -1);
      const e = { key: 'case.' + c.id, week, beat: { from, tone: c.ok ? 'good' : 'bad', lever: c.id },
        text: c.line, item: c.item, name: c.name, cause: c.cause, mood: { ...mood }, choices: [], pick: null,
        heard: !c.ok && c.src && c.who ? { who: c.who, told: c.heard } : null };
      beats.push(e);
      if (c.ok) continue;
      const q = situation(sc, c, board), [action, fallout] = pilot.cases[c.id] || ['test the written plan against the next batch', `The missing instruction sends the file back to ${team}.`];
      const x = { ...pilot, action, fallout, group: q.group, saved: reserve > 0 };
      if (!q.g?.by) gone++;
      e.say = q.say; e.guard = q.g && (q.g.by ? { ok: true, t: q.g.by } : { ok: false, t: q.g.out });
      if (!respond(e, MOVES, buttons(MOVES, x, `${sc.id}:${c.id}`), k => outcome(k, q, x), q.fit, k => {
        const good = k === q.fit, soon = week + 1, late = week + 2;
        calls.push({ name: c.name, good, why: q.why }); moodChange(from, good ? 1 : 0); if (!good) moodChange('exec', -1);
        if (k === 'stop') { if (reserve) { reserve--; half = true; } else pause = true; if (q.fit === 'check') staff.add(c.id); else fixAt.set(c.id, soon); return; }
        if (q.grave) { slips++; stopped.add(soon); fixAt.set(c.id, late); return; } // it got out: the stop comes anyway, a week later
        if (good) { if (k === 'check' && !q.g?.by) staff.add(c.id); else fixAt.set(c.id, soon); return; }
        if (k === 'on') { open.add(c.id); return; }
        if (k === 'aside' && q.fit === 'check') { slips++; staff.add(c.id); return; }
        staff.add(c.id); fixAt.set(c.id, late);
      })) return run;
    }
    if (!batch.length) {
      const c = seen.find(x => open.has(x.id)) || seen.find(x => staff.has(x.id)) || seen.find(x => fixAt.has(x.id)) || seen.at(-1);
      const text = open.has(c.id) ? `Another one came back to ${team}. We still have no check in place for this.` :
        staff.has(c.id) ? `We still need ${pilot.reviewer} to look at each of these. We caught this one before release.` :
        fixAt.has(c.id) ? `We ran the fix past ${team}. This time it cleared on the first pass.` :
        `We asked ${pilot.reviewer} to try this on a different shift. The handoff held.`;
      beats.push({ key: 'repeat.' + week, week, beat: { from: 'exec', tone: open.has(c.id) || !held[c.id] ? 'bad' : 'good' },
        name: c.name, text, choices: [], pick: null, mood: { ...mood } });
    }
    // Staff can cover future repeats, never recall a release already reported.
    // A stopped batch holds older repeats but not this week's explicit releases.
    const released = (pause ? batch.filter(c => open.has(c.id)).length : open.size) + slips; let extra = 0;
    // An offer waits for a week that isn't stopped. By week eight there is no time left to try one, so whatever is still waiting
    // goes into the handover as a recommendation, and nothing is reported about weeks nobody ran.
    const handover = now && week === WEEKS;
    while (offers.length && (handover || (week >= offers[0] && !pause))) {
      const due = offers.shift(), offer = due === 2 ? pilot.expansion : pilot.extra, [k, say, because] = (FACTS[sc.id] || {})[due === 2 ? 'w2' : 'w5'];
      // Whatever they say about the new work, growing while something is still going out wrong only sends out more of it.
      const loose = open.size > 0, fit = loose ? 'hold' : FIT[k], why = loose ? 'Something was still going out wrong, and more work meant more of it.' : because, x = { ...pilot, offer };
      const e = { key: 'size.' + due, week, beat: { from: 'exec', tone: 'ask' }, choices: [], pick: null, mood: { ...mood },
        text: `${handover ? `The eight weeks are up, and ${offer} never got its turn. ${say}` : `We can add ${offer}. ${say}`}${loose ? ` And ${team} ${/s$/.test(team) ? 'are' : 'is'} still getting work back.` : ''}${handover ? ' What goes in your handover note?' : ''}` };
      beats.push(e);
      if (!respond(e, SIZES, buttons(SIZES, x, `${sc.id}:size.${due}`, handover ? NOTE : SAY), m => handover ? noteOutcome(m, fit, why, x) : week === WEEKS ? lastWeekOutcome(m, fit, why, x) : sizeOutcome(m, fit, why, x, week + 2 > WEEKS), fit, m => {
        calls.push({ name: cap(offer), good: m === fit, why }); moodChange('exec', m === fit ? 1 : -1);
        if (handover) { if (m === fit && m !== 'hold') backed = true; return; }
        if (m === 'hold') { reserve++; for (const id of open) staff.add(id); open.clear(); if (fit === 'hold') growAt.push({ week: week + 2, offer }); return; }
        if (fit === 'hold' || (fit === 'part' && m === 'take')) { extra = 1; stopped.add(week + 1); if (fit === 'part') growAt.push({ week: week + 2, offer }); return; }
        if (m === 'take') { copies++; grown.push(offer); } else growAt.push({ week: week + 1, offer });
      })) return run;
      if (!handover) break;
    }
    const apps = copies * seen.length + extra;
    const clear = copies * seen.filter(c => held[c.id]).length, kept = pause ? 0 : half ? Math.floor(clear / 2) : clear;
    const returned = Math.min(apps - kept, copies * released + extra);
    // Work that stood still while the team made repairs is not work that a person checked: the two are counted apart.
    const stood = pause ? apps - returned : half ? Math.min(clear - kept, apps - kept - returned) : 0;
    reviews += apps - kept - returned - stood; stoodAll += stood; misses += returned; run.kept += kept;
    weeks.push({ week, apps, kept, returned, stood, pause, drop: round1(100 * (apps - kept) / apps) }); if (half) halves++;
  }
  for (const [id, w] of fixAt) if (w <= WEEKS + 1) { held[id] = true; staff.delete(id); }
  run.handled = Object.fromEntries([...staff].map(id => [id, 'checked by staff']));
  const last = weeks.at(-1), good = calls.filter(c => c.good).length, share = calls.length ? good / calls.length : 1;
  const unresolved = seen.find(c => open.has(c.id)); if (now) { run.ending = closing(); return run; }
  const ending = unresolved ? ['bad', 'Back to the old process', `The sponsor stopped the rollout after another return on “${unresolved.name}”. ` +
      (pilot.cases[unresolved.id]?.[1] || `The plan still left ${team} without instructions.`)] :
    share < 0.4 && calls.length > 3 ? ['bad', 'Back to the old process', `The sponsor stopped the rollout. Too many weeks went on putting things right.`] :
    share < 0.7 ? ['ask', 'Still on a second shift', `The pilot stays live with a second check on ${unit}. ${pilot.cost}`] :
    copies === 1 ? ['ask', 'A small pilot', `The final batch held. The sponsor wants a larger trial before adding ${pilot.expansion}.`] :
    ['good', 'Cleared for expansion', pilot.win];
  run.ending = { tone: ending[0], title: ending[1], text: ending[2] + ` ${good} of your ${calls.length} calls fitted what was going on.` + ' In week eight, ' + last.kept + ' of ' + last.apps +
    ' cleared on the first pass.' + allWeeks(reviews, stoodAll, misses) };
  return run;

  // The sponsor reads what happened to the team, not only how many calls fitted: a pilot kept small on purpose, one that still
  // leans on people, and one that has only just stopped breaking are three different answers.
  function closing() {
    const stops = weeks.filter(w => w.pause).length, N = n => ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'][n];
    let clean = 0; while (clean < WEEKS && weeks[WEEKS - 1 - clean].kept === weeks[WEEKS - 1 - clean].apps) clean++;
    const s = n => n === 1 ? '' : 's', lost = `The batch stood still in ${N(stops)} of the eight weeks`;
    const steady = clean ? `it has now run clean for ${N(clean)} week${s(clean)}` : 'week eight still needed second passes';
    const trouble = stops > 1 ? `${lost}.` : misses ? `${cap(unit)} kept coming back after release.` : `${cap(team)} spent the pilot on second passes.`;
    // What was added on the way, and what could still be. Every ending but the best says what the sponsor would have to see next.
    const left = [pilot.expansion, pilot.extra].filter(o => !grown.includes(o)), grow = left.length ? `adding ${left[0]}` : 'taking on anything else';
    const [tone, title, text] = unresolved ? ['bad', 'Back to the old process', `The sponsor stopped the rollout after another return on “${unresolved.name}”. ` +
        (pilot.cases[unresolved.id]?.[1] || `The plan still left ${team} without instructions.`) + ` Before another try, the sponsor wants to see a check that catches this one, and four weeks with nothing coming back.`] :
      share < 0.4 && calls.length > 3 ? ['bad', 'Back to the old process', `The sponsor stopped the rollout. ${trouble} Before another try, the sponsor wants to see four weeks in a row on a small batch with ${stops > 1 ? 'no stop' : misses ? 'nothing coming back' : 'no second pass'}.`] :
      share < 0.7 && staff.size ? ['ask', 'Still on a second shift', `The pilot stays live with a second check on ${unit}. ${pilot.cost} Before that check can go, the sponsor wants to see four weeks in which it finds nothing.`] :
      (share < 0.7 || (copies === 1 && !backed)) && (stops || clean < 2) ? ['ask', 'Only just steady', `${stops ? lost + ', and ' + steady : cap(steady)}. Before ${grow}, the sponsor wants ${clean < 4 ? 'four clean weeks in a row' : 'four more clean weeks, with no stop'}.`] :
      share < 0.7 || (copies === 1 && !backed) ? ['ask', 'A small pilot', `It ran clean for ${clean === WEEKS ? 'all eight weeks' : `the last ${N(clean)} weeks`}, ` + (grown.length ?
        `with ${grown.join(' and ')} added. The sponsor still calls it a pilot, and before ${grow} wants to hear how you decide what is ready to join.` :
        `on the work it began with. The sponsor has not seen it take on anything else, and wants that before ${grow}.`)] :
      ['good', 'Cleared for expansion', pilot.win];
    run.tally = { stops, halves, clean, reviews, stood: stoodAll, misses, gone, grown: grown.length };
    return { tone, title, text: `${text}${calls.length ? ` ${good} of your ${calls.length} calls fitted what was going on.` : ''} In week eight, ${last.kept} of ${last.apps} cleared on the first pass.` +
      `${allWeeks(reviews, stoodAll, misses)}${gone ? ` ${cap(N(gone) || String(gone))} thing${s(gone)} had already gone wrong by the time you heard, and ${gone === 1 ? 'that one' : 'those'} can’t be taken back.` : ''}` };
  }
}
