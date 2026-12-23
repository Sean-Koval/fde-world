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
import { cleanBoard, drawn } from './steps/board.js';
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
  if (!sc.go_live || (board && (!R.live || R.live.engine === 'cases'))) return playPilot(sc, R, picks, board);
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

// Each sponsor offers a particular expansion. The incident, its owner, the point of
// failure and the outcome come from this round, never from a preferred design shape.
const PILOTS = {
  'ed-advising-01': ['course plans', 'the advisors', 'a second campus', 'I want to follow these students through registration. If a class costs someone a term, I want to hear it from you first.'],
  'ed-grading-01': ['essays', 'the teachers', 'another English class', 'Eight weeks. Long enough for a student to hand in a second draft and tell us whether the comments helped.'],
  'en-field-01': ['inspection reports', 'the field engineers', 'the next inspection crew', 'Start with one crew. I want to know which pole an engineer would drive out to first tomorrow morning.'],
  'en-outage-01': ['outage reports', 'the dispatchers', 'the next feeder', 'Try it on one part of the line. When the phones light up, the folks answering them need to know what members heard.'],
  'fs-ap-01': ['invoices', 'the payables team', 'a second supplier group', 'Take one batch through close. Bring me the invoices that went back across a desk twice.'],
  'fs-dispute-01': ['disputes', 'the disputes desk', 'the next card portfolio', 'Start with one queue. At the next review I want to follow a customer from the first call to our last letter.'],
  'fs-onboard-01': ['applications', 'the branch team', 'the other state', 'Run it in one state first. I want to hear from the members who put their phones down halfway through.'],
  'fs-wealth-01': ['meeting follow-ups', 'the advisors', 'a second advisory office', 'One office can start on Monday. After eight weeks I want to sit with an advisor and open the sent folder.'],
  'gov-records-01': ['records requests', 'the records officers', 'another county department', 'Start at the records desk. In eight weeks the commissioners will ask me which callers are still waiting.'],
  'hc-priorauth-01': ['authorization requests', 'the review nurses', 'the next provider group', 'Give me one group of practices. We’ll follow their requests all the way to a decision.'],
  'hc-refill-01': ['refill messages', 'the clinic nurses', 'a second clinic', 'One clinic, eight weeks. Let’s see what’s left in the inbox when the last prescriber goes home.'],
  'hc-revcycle-01': ['denials', 'the appeals team', 'another payer', 'Take one payer through two month ends. I’ll bring the write-off report and you bring the files behind it.'],
  'hc-trials-01': ['trial referrals', 'the study coordinators', 'the next study team', 'Start with one study team. Tell me which visits went by before anyone had a chance to call.'],
  'ins-claims-00': ['claim emails', 'the adjusters', 'another claims inbox', 'Take one inbox. I want to see what happens to an email between the day it arrives and the first real reply.'],
  'ins-service-01': ['service inquiries', 'the service desk', 'a second service team', 'Give the first team eight weeks. I’ll listen in on the calls that came back a second time.'],
  'ins-subro-01': ['recovery files', 'the recovery desk', 'a second claims office', 'You can have one office. We’ll reopen a sample of closed files together and see what we left on the table.'],
  'ins-uw-01': ['submissions', 'the underwriters', 'the next broker group', 'Try it with a handful of brokers. They’ll remember exactly how long it took us to come back to them.'],
  'legal-nda-01': ['NDAs', 'the associates', 'another client matter', 'Take one matter. In eight weeks we’ll sit down with the redlines and the time sheets side by side.'],
  'legal-priv-01': ['documents', 'the review attorneys', 'another document collection', 'Start with a single collection. Before anything goes out I want to see what happened to the hardest document in the set.'],
  'lg-customs-01': ['entries', 'the classification desk', 'another importer', 'One importer to start. Walk me through the first unfamiliar part that comes across the desk.'],
  'lg-dispatch-01': ['shipment exceptions', 'the dispatch desk', 'another terminal', 'Run it at one terminal. I’ll be there at four to see what still has a chance of making the truck.'],
  'rt-catalog-01': ['listings', 'the catalog team', 'another product category', 'Pick one aisle. In eight weeks we’ll shop it ourselves and see what a customer can actually find.'],
  'rt-returns-01': ['returns', 'the returns desk', 'a second returns center', 'Start with one receiving dock. Show me the oldest box every Friday, even when the average looks great.'],
  'tc-billing-01': ['billing cases', 'the billing desk', 'the next promotion group', 'One group comes off promotion this month. Let’s follow them through two bills and listen to the calls.'],
  'tc-netops-01': ['alarm groups', 'the on-call engineers', 'the next network region', 'One region gets the first shift. Bring the incident log to handover so we can see who picked up the page.'],
};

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

// One repeat of each case already introduced per week, with extra copies for
// each expansion. Counts refer only to this simulation, never to company volume.
function playPilot(sc, R, picks, board) {
  const [unit, team, expansion, signoff] = PILOTS[sc.id];
  const cases = trials(sc, R, board);
  const measure = { label: 'Needing a second pass', kept: 'Cleared first time', unit, base: 100, goal: 0 };
  const beats = [], weeks = [], start = {}, held = {}, mood = { exec: 0 }, seen = [];
  const run = { beats, weeks, start, held, mood, kept: 0, keptLabel: measure.kept, measure, signoff,
    labels: Object.fromEntries(cases.map(c => [c.id, c.name])), none: !cases.length, waiting: null, ending: null };
  if (!cases.length) {
    run.ending = { tone: 'bad', title: 'Nothing to launch', text: 'We have no working design for ' + unit + '. The team kept the old process.' };
    return run;
  }
  const staff = new Set(), ignored = new Set(), repaired = new Set();
  let copies = 1, reserve = 0, misses = 0, reviews = 0, next = 0;
  const moodChange = (id, by) => { mood[id] = Math.max(-2, Math.min(2, (mood[id] || 0) + by)); };
  const respond = (e, choices, actions) => {
    e.choices = choices.map(([text, result]) => ({ text, result }));
    const n = picks[e.key];
    if (!Number.isInteger(n) || !actions[n]) { run.waiting = e.key; return false; }
    e.pick = n; actions[n](); e.mood = { ...mood };
    return true;
  };
  for (let week = 1; week <= WEEKS; week++) {
    let pause = false;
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
      if (!c.ok && !respond(e, [
        reserve
          ? ['Use the reserved time to fix this case.', 'The team tested the repair while the rest of the batch kept moving. It takes effect next week.']
          : ['Stop this week’s batch and fix this case.', 'The batch goes back to ' + team + '. A repeat of this case has to pass before the next batch starts.'],
        ['Put ' + team + ' on every repeat.', 'They catch it before release. It takes a second pass every time it comes in.'],
        ['Keep moving and take returns as they come.', 'The first one comes straight back. The same gap is open for the next batch.'],
      ], [
        () => { if (reserve) reserve--; else pause = true; repaired.add(c.id); },
        () => { staff.add(c.id); moodChange(from, -1); },
        () => { ignored.add(c.id); moodChange('exec', -1); },
      ])) return run;
    }
    if (!batch.length) {
      const c = seen.find(x => ignored.has(x.id)) || seen.find(x => staff.has(x.id)) || seen.find(x => repaired.has(x.id)) || seen.at(-1);
      const text = ignored.has(c.id) ? 'The same case came back. It still gets through unchecked.' :
        staff.has(c.id) ? 'The desk caught it again. Someone still has to make that extra pass.' :
        repaired.has(c.id) ? 'We ran it again after the fix. This time it cleared on the first pass.' :
        'The team ran this again on a different shift. The handoff held.';
      beats.push({ key: 'repeat.' + week, week, beat: { from: 'exec', tone: held[c.id] ? 'good' : 'bad' },
        name: c.name, text, choices: [], pick: null, mood: { ...mood } });
    }
    // Staff can cover future repeats, never recall a release already reported.
    // A stopped batch holds older repeats but not this week's explicit releases.
    const released = pause ? batch.filter(c => ignored.has(c.id)).length : ignored.size;
    if ((week === 2 || week === 5) && !pause) {
      const ready = !staff.size && !ignored.size;
      const e = { key: 'size.' + week, week, beat: { from: 'exec', tone: 'ask' }, choices: [], pick: null, mood: { ...mood },
        text: (week === 2 ? 'We can add ' + expansion + '.' : 'We have room for another batch of ' + unit + ' each week.') +
          (ready ? ' Do we take it on now or keep some time free for repairs?' : ' We’re still doing second passes. How do we cover the extra work?') };
      beats.push(e);
      if (!respond(e, [
        ['Add a batch this week.', 'One more copy of every case now comes through. Anything that breaks comes back at the new volume.'],
        ['Keep the current volume and set aside time for one repair.', 'The next repair won’t stop a whole batch.' +
          (ignored.size ? ' The desk will also check each open exception before release.' : '')],
      ], [
        () => { copies++; moodChange('exec', ready ? 1 : -1); },
        () => { reserve++; for (const id of ignored) staff.add(id); ignored.clear(); },
      ])) return run;
    }
    const apps = copies * seen.length;
    const kept = pause ? 0 : copies * seen.filter(c => held[c.id]).length;
    const returned = copies * released;
    reviews += apps - kept - returned; misses += returned; run.kept += kept;
    weeks.push({ week, apps, kept, returned, pause, drop: round1(100 * (apps - kept) / apps) });
    for (const id of repaired) held[id] = true;
  }
  run.handled = Object.fromEntries([...staff].map(id => [id, 'checked by staff']));
  const last = weeks.at(-1);
  const ending = ignored.size ? ['bad', 'Back to the old process', 'The same exceptions kept coming back to ' + team + '. The sponsor pulled the rollout.'] :
    staff.size ? ['ask', 'Still on a second shift', 'The work stays live, but ' + team + ' still have to catch the exceptions before release.'] :
    copies === 1 ? ['ask', 'A small pilot', 'The final batch held. The sponsor wants to see it work at a larger volume.'] :
    ['good', 'Cleared for expansion', 'The sponsor approved a wider rollout for ' + unit + '.'];
  run.ending = { tone: ending[0], title: ending[1], text: ending[2] + ' In week eight, ' + last.kept + ' of ' + last.apps +
    ' cleared on the first pass. Across the eight weeks, ' + reviews + ' needed extra review and ' + misses + ' came back after release.' };
  return run;
}
