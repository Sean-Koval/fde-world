// The Learning Center's bench: the exercise each lesson opens on (no UI). A seed picks the words from bench-bank.js, so
// the same seed deals the same exercise. Practice only: what is saved here is "done" and how the last go went, inside the
// learn save. Nothing reaches the record, points, tier or medals.
//   sort   put notes under headings              cut    cut a job into parts, then run the calendar
//   weak   find the box where a design breaks    bar    set a pass mark, then see what slips through next month
//   build  fill the gaps in a card               order  put steps in an order that doesn't cost you
//   pile   clear a week's work with few tools    prize  work out what is saved, then which guess it hangs on
//   trim   cross out lines until the rest fits
import { rng } from './drills.js';
import { BENCH } from './bench-bank.js';

export { BENCH };
export const benchOf = id => BENCH[id] || null;
const mix = (r, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
// In the order to deal them: what the player has never had, in any order, then what they had longest ago. last: newest first.
const queue = (r, list, last) => mix(r, list.filter(s => !last.includes(s.id))).concat(last.slice().reverse().map(id => list.find(s => s.id === id)).filter(Boolean));
const fresh = (r, list, last) => queue(r, list, last)[0];

// Deal the exercise for a lesson. last: the ids it used on earlier visits, newest first (learn.did[id].last).
export function makeBench(id, seed = Date.now(), last = []) {
  const B = BENCH[id]; if (!B) return null;
  const r = rng(seed), out = { id, kind: B.kind, verb: B.verb, ic: B.ic || '', ask: B.ask, seed: Number(seed) >>> 0 };
  if (B.kind === 'sort') {
    const s = fresh(r, B.sets, last);
    // one of every heading first, then others, so no heading is a dead one
    const all = mix(r, s.items), first = B.bins.map(b => all.find(i => i[2] === b.id)).filter(Boolean);
    const items = mix(r, first.concat(all.filter(i => !first.includes(i))).slice(0, B.deal || s.items.length));
    return { ...out, scene: s.scene, bins: B.bins, ids: [s.id], items: items.map(([k, t, bin, why, no]) => ({ id: k, t, bin, why, no: no || {} })) };
  }
  if (B.kind === 'weak') {
    const sets = queue(r, B.sets, last).slice(0, B.deal || 2);
    return { ...out, ids: sets.map(s => s.id), sets: sets.map(s => ({ ...s, boxes: s.boxes.map(([k, t, kind]) => ({ id: k, t, kind })), fixes: mix(r, s.fixes).map(([t, ok, run]) => ({ t, ok, run })) })) };
  }
  if (B.kind === 'build') { const s = fresh(r, B.sets, last); return { ...out, ids: [s.id], scene: s.scene, reader: B.reader, slots: s.slots.map(x => ({ id: x.id, label: x.label, opts: mix(r, x.opts).map(([t, v, say]) => ({ t, v, say })) })) }; }
  if (B.kind === 'order') { const s = fresh(r, B.sets, last); let steps = mix(r, s.steps); while (!orderCheck({ rules: s.rules }, steps.map(x => x[0])).bad.length) steps = mix(r, s.steps); return { ...out, ids: [s.id], scene: s.scene, rules: s.rules, steps: steps.map(([k, t]) => ({ id: k, t })) }; }
  if (B.kind === 'trim') { const s = fresh(r, B.sets, last); return { ...out, ids: [s.id], scene: s.scene, reader: s.reader, limit: B.limit, lines: mix(r, s.lines).map(([t, keep, why], i) => ({ id: 'l' + i, t, keep, why })) }; }
  const job = fresh(r, B.jobs, last);
  if (B.kind === 'pile') return { ...out, ids: [job.id], scene: job.scene, job, weeks: B.weeks };
  if (B.kind === 'prize') return { ...out, ids: [job.id], scene: job.scene, thing: job.thing, ...prizeNumbers(r) };
  if (B.kind === 'cut') return { ...out, ids: [job.id], job, scene: job.scene };
  if (B.kind === 'bar') return { ...out, ids: [job.id], job, scene: job.scene, ...barSetup(job, out.seed) };
  return null;
}

/* ---------- sort ---------- */
// placed: { itemId: binId }. One row per note, with a reason that answers what this player chose.
export function sortCheck(b, placed) {
  const rows = b.items.map(i => { const at = placed[i.id], ok = at === i.bin; return { id: i.id, at, ok, say: ok ? i.why : i.no[at] || b.bins.find(x => x.id === at)?.not || '', why: i.why }; });
  return { rows, right: rows.filter(x => x.ok).length, of: rows.length };
}

/* ---------- cut ---------- */
// cuts: the gaps where the job is cut (gap k sits after step k). Parts are the runs between cuts. Two people work, one
// part each at a time. A part starts when everything any of its steps waits for has arrived, and ends with two days to hand
// it over: that is what makes one big part slow and seven tiny ones slow too.
export const HANDS = 2, HANDOVER = 2;
export function partsOf(job, cuts) {
  const out = [[]]; job.steps.forEach((s, k) => { out[out.length - 1].push(s); if (cuts.includes(k) && k < job.steps.length - 1) out.push([]); });
  return out;
}
export function runCut(job, cuts) {
  const parts = partsOf(job, cuts), home = {}; parts.forEach((p, i) => p.forEach(s => { home[s.id] = i; }));
  const rows = parts.map((p, i) => ({ i, steps: p, wait: Math.max(0, ...p.map(s => s.wait || 0)), needs: [...new Set(p.flatMap(s => s.after || []).map(a => home[a]).filter(k => k !== i))], work: p.reduce((n, s) => n + s.d, 0) + HANDOVER }));
  const free = Array(HANDS).fill(0), left = rows.slice();
  while (left.length) {
    let pick = null, at = Infinity;
    for (const x of left) { if (x.needs.some(k => rows[k].end == null)) continue; const t = Math.max(x.wait, Math.min(...free), ...x.needs.map(k => rows[k].end)); if (t < at) { at = t; pick = x; } }
    const w = free.indexOf(Math.min(...free)); pick.start = at; pick.end = at + pick.work; pick.who = w; free[w] = pick.end; left.splice(left.indexOf(pick), 1);
  }
  // the step inside each part that holds the others back, and how many days of ready work it holds
  for (const x of rows) {
    const from = s => Math.max(s.wait || 0, ...(s.after || []).filter(a => home[a] !== x.i).map(a => rows[home[a]].end), 0);
    const late = x.steps.reduce((m, s) => (from(s) > from(m) ? s : m), x.steps[0]);
    x.holds = x.steps.filter(s => s !== late && from(s) < from(late) && !depends(job, s.id, late.id)); x.by = x.holds.length ? late : null;
    x.idle = x.holds.length ? from(late) - Math.min(...x.holds.map(from)) : 0;
  }
  return { rows, end: Math.max(...rows.map(x => x.end)) };
}
function depends(job, id, on) { const s = job.steps.find(x => x.id === id); return (s.after || []).some(a => a === on || depends(job, a, on)); }
export function bestCut(job) {
  let best = null; const n = job.steps.length - 1;
  for (let m = 0; m < 1 << n; m++) { const cuts = []; for (let k = 0; k < n; k++) if (m >> k & 1) cuts.push(k); const end = runCut(job, cuts).end; if (!best || end < best.end || (end === best.end && cuts.length < best.cuts.length)) best = { end, cuts }; }
  return best;
}
// What to say about this player's own cuts: the part that wastes the most days, or too many parts.
export function cutTalk(job, cuts) {
  const run = runCut(job, cuts), best = bestCut(job), lost = run.end - best.end, say = [];
  if (!cuts.length) say.push(`One part means one person does everything in a line, and the other watches. It also waits for day ${Math.max(...run.rows.map(x => x.start))} to begin.`);
  else for (const x of run.rows.filter(x => x.idle > 0).sort((a, b) => b.idle - a.idle).slice(0, 2)) say.push(`Part ${x.i + 1} can't start until day ${x.start}, because "${x.by.t}" waits for something. ${x.holds.map(s => `"${s.t}"`).slice(0, 2).join(' and ')} could have begun earlier in a part of ${x.holds.length > 1 ? 'their' : 'its'} own.`);
  if (cuts.length === job.steps.length - 1) say.push(`Every step is its own part, so ${run.rows.length * HANDOVER} days go on handing things over. Join steps that the same person does one after the other.`);
  else if (lost > 1 && !say.length) say.push('Nothing is stuck behind a wait, but the days don\'t pack well. Look for a day when only one of you is busy, and move a cut near it.');
  if (lost === 0) say.push(`No other way of cutting it ends sooner.${run.rows.some(x => x.idle) ? '' : ' Nothing that was ready had to sit behind something that wasn\'t.'}`);
  else if (lost === 1) say.push('One day off the best there is. Good enough to start on Monday.');
  return { run, best, lost, say };
}

/* ---------- weak ---------- */
export const weakSay = (s, boxId) => (boxId === s.at ? null : s.not[boxId] || 'That box did its job. Follow the case one step further.');

/* ---------- bar ---------- */
export const BAR_N = 60;
// A month of drafts: { k: kind, s: grader's score, bad }. Most bad ones score low. The sly kind's bad ones score high.
function month(job, seed) {
  const r = rng(seed), out = [], bell = (m, w) => Math.max(41, Math.min(99, Math.round(m + (r() + r() + r() - 1.5) * w)));
  for (let i = 0; i < BAR_N; i++) {
    const k = job.kinds.map(x => x[0]), sly = i % 6 === 5, kind = sly ? job.sly : k.filter(x => x !== job.sly)[i % 2];
    const bad = sly ? i % 12 === 5 || (i % 12 === 11 && r() < 0.35) : i % 10 === 3 || i % 15 === 7;
    out.push({ i, k: kind, bad, s: bad ? (sly ? bell(90, 8) : bell(60, 15)) : bell(85, 22) });
  }
  return out;
}
function barSetup(job, seed) { return { past: month(job, (seed ^ 0x9e37) >>> 0), cap: 28 }; }
export const nextMonth = (b, turn) => month(b.job, (b.seed + 7919 * (turn + 1)) >>> 0);
// set: { bar, read: [kinds that people always read] }
export function barRun(rows, set, cap) {
  const people = x => x.s < set.bar || set.read.includes(x.k);
  const held = rows.filter(people), out = rows.filter(x => !people(x)), slipped = out.filter(x => x.bad);
  return { held: held.length, out: out.length, slipped, caught: held.filter(x => x.bad).length, over: Math.max(0, held.length - cap), spare: held.filter(x => !x.bad).length };
}
export function barTalk(b, set, res) {
  const say = [], sly = res.slipped.filter(x => x.k === b.job.sly), low = res.slipped.length - sly.length;
  const name = (b.job.kinds.find(k => k[0] === b.job.sly) || [])[1];
  if (sly.length) say.push(`${sly.length === 1 ? 'One' : sly.length} of the ${b.job.bad} ones ${sly.length === 1 ? 'was' : 'were'} about ${name.toLowerCase()}, scored ${sly.map(x => x.s).join(', ')}. ${b.job.slyWhy} No bar catches that, so have people read them all.`);
  if (low > 0) say.push(`${low === 1 ? 'Another one' : low + ' others'} slipped just over ${set.bar}. ${low > 1 ? 'The bar is too low for the rest of the pile.' : 'One near the line is luck as much as anything. A point or two higher would tell you.'}`);
  if (res.over) say.push(`People got ${res.held} to read and had time for ${b.cap}. The other ${res.over} waited, and after a week like that somebody starts pressing approve without reading.`);
  if (!res.slipped.length && !res.over) say.push('Nothing bad went out, and people had time to read what they got. You drew the line in two places: a score for most of it, and a person for the kind the score can\'t judge.');
  else if (res.slipped.length <= 1 && !sly.length && !res.over) say.push('That is a rule you could defend to the customer, as long as you tell them one a month may get through and who will notice.');
  return say;
}
export const barGood = (b, res) => !res.over && res.slipped.length <= 1 && !res.slipped.some(x => x.k === b.job.sly);

/* ---------- build ---------- */
// pick: { slotId: index of the option }. Every choice gets its reader's own reply.
export function buildCheck(b, pick) {
  const rows = b.slots.map(s => { const o = s.opts[pick[s.id]]; return { id: s.id, v: o ? o.v : 0, say: o ? o.say : '' }; });
  return { rows, right: rows.filter(r => r.v === 2).length, of: rows.length };
}

/* ---------- order ---------- */
export function orderCheck(b, seq) {
  const bad = b.rules.filter(([x, y]) => seq.includes(x) && seq.includes(y) && seq.indexOf(x) > seq.indexOf(y)).map(([x, y, why]) => ({ before: x, after: y, why, at: seq.indexOf(y) }));
  return { bad: bad.sort((p, q) => p.at - q.at), ok: !bad.length };
}

/* ---------- pile ---------- */
// Tools run plain things first, whatever order they were picked in, so a model only sees what a rule or a form left.
const PLAIN = { form: 0, rule: 0, model: 1 };
export function pileRun(job, ids) {
  const tools = job.tools.filter(t => ids.includes(t[0])).sort((a, b) => PLAIN[a[2]] - PLAIN[b[2]]);
  let read = 0; const groups = job.groups.map(([k, label, n]) => {
    let left = n; const by = [];
    for (const t of tools) { const took = Math.round(left * (t[4][k] || 0)); if (took) { by.push({ id: t[0], kind: t[2], n: took }); read += took * t[5]; left -= took; } }
    return { k, label, n, left, by };
  });
  const left = groups.reduce((s, g) => s + g.left, 0), total = job.groups.reduce((s, g) => s + g[2], 0);
  return { groups, left, total, weeks: tools.reduce((s, t) => s + t[3], 0), read: Math.round(read / 60), hands: Math.round(left * job.by / 60), hours: Math.round((left * job.by + read) / 60), was: Math.round(total * job.by / 60) };
}
export function bestPile(b) {
  let best = null; const T = b.job.tools;
  for (let m = 0; m < 1 << T.length; m++) { const ids = T.filter((_, k) => m >> k & 1).map(t => t[0]), r = pileRun(b.job, ids); if (r.weeks <= b.weeks && (!best || r.hours < best.r.hours)) best = { ids, r }; }
  return best;
}
export function pileTalk(b, ids) {
  const r = pileRun(b.job, ids), best = bestPile(b), T = b.job.tools, say = [], good = r.hours <= best.r.hours * 1.05 + 1;
  if (!ids.length) say.push('You built nothing, so the week looks the way it did.');
  const model = T.find(t => ids.includes(t[0]) && t[2] === 'model' && r.groups.some(g => g.by.some(x => x.id === t[0])));
  const plain = T.filter(t => t[2] !== 'model' && !ids.includes(t[0]) && best.ids.includes(t[0]));
  if (r.read >= 8 && model && !good) say.push(`People spend ${r.read} hours a week checking what the model did. Much of that is work nobody had to read at all.`);
  if (plain.length && !good) say.push(`"${plain[0][1]}" takes ${plain[0][3]} week${plain[0][3] === 1 ? '' : 's'} to build and nobody has to check it. You left it out.`);
  if (!good && !plain.length) { const g = r.groups.slice().sort((x, y) => y.left - x.left)[0]; say.push(`${g.left} a week are still done by hand, and most of them are "${g.label.replace(/"/g, '')}". Is there something in the list for those?`); }
  if (good) say.push(`${r.was} hours of work a week became ${r.hours}.${ids.some(k => T.find(t => t[0] === k)[2] === 'model') ? ' The plain things went first, and the model got the part somebody has to read.' : ' And there is no model in it. That is a fine thing to tell a customer.'}`);
  return { r, best, good, say };
}

/* ---------- prize ---------- */
export const saved = q => Math.round(q.n * (q.old - q.read - (1 - q.ok) * q.fix) / 60);
export const GUESSES = [
  { id: 'read', t: 'Reading a draft takes half as long again', turn: q => ({ ...q, read: q.read * 1.5 }) },
  { id: 'ok', t: '20 in 100 fewer drafts are right first time', turn: q => ({ ...q, ok: q.ok - 0.2 }) },
  { id: 'n', t: 'There are a tenth fewer of them', turn: q => ({ ...q, n: q.n * 0.9 }) },
];
export const worse = q => GUESSES.map(g => ({ id: g.id, t: g.t, h: saved(g.turn(q)) })).sort((a, b) => a.h - b.h);
// Numbers a person could have said out loud, with one guess that clearly matters most and a saving worth having.
function prizeNumbers(r) {
  const from = a => a[Math.floor(r() * a.length)];
  for (let i = 0; i < 400; i++) {
    const q = { n: from([1500, 2000, 2400, 3000, 3600, 4000, 5000]), old: from([10, 12, 15, 18, 20]), read: from([3, 4, 5, 6, 8]), ok: from([0.6, 0.7, 0.75, 0.8]), fix: from([6, 8, 10, 12, 15]) };
    const s = saved(q), w = worse(q); if (s >= q.n * q.old / 60 * 0.2 && w[1].h - w[0].h >= 12 && w[0].id !== 'n') return { q };
  }
  return { q: { n: 3000, old: 15, read: 6, ok: 0.75, fix: 10 } };
}
export function prizeTalk(b, told) {
  const q = b.q, s = saved(q), all = Math.round(q.n * q.old / 60), off = Math.abs(told - s) / s;
  const say = off <= 0.12 ? 'Close enough to say in a meeting.' : told > all * 0.9 ? `That is every hour they spend today. Somebody still has to read ${q.n.toLocaleString('en-US')} drafts.` : told > s && Math.abs(told - q.n * (q.old - q.read) / 60) / told < 0.1 ? 'You took off the reading, and not the drafts that need fixing.' : told > s ? 'More than it will be. Take off the reading, then the fixing for the drafts that come out wrong.' : 'Less than it will be. It is safer than promising too much, and it may lose you the project.';
  return { s, all, ok: off <= 0.12, read: Math.round(q.n * q.read / 60), fix: Math.round(q.n * (1 - q.ok) * q.fix / 60), say };
}

/* ---------- trim ---------- */
export const wordsIn = t => t.trim().split(/\s+/).length;
export function trimCheck(b, out) {
  const kept = b.lines.filter(l => !out.includes(l.id)), words = kept.reduce((n, l) => n + wordsIn(l.t), 0);
  const rows = b.lines.filter(l => l.keep === out.includes(l.id)).map(l => ({ id: l.id, t: l.t, cut: l.keep, why: l.why }));
  return { words, fits: words <= b.limit, rows, right: b.lines.length - rows.length, of: b.lines.length, ok: !rows.length };
}
