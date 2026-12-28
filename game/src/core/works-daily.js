// Today's commission at Blueprint Works: one of the briefs with two things changed since it was written, new every
// calendar day and the same all day. Draw it and run it, no review. A stamp for a drawing that holds;
// a better one when nothing on it is spare; gold when that was the first run. The changes are picked so that the brief's
// own design doesn't pass, and neither does yesterday's. No brief here is saved with the stars. Pure logic, no DOM.
import { rng } from './drills.js';
import { recordDrill } from './career.js';
import { today } from './text.js';
import { BRIEFS, WORKS, saveWorks, briefById, simulate, cleanDesign, refDesign, levelOpen, partById, latencyOf, costOf } from './works.js';

const FLOW = ['gateway', 'queue', 'batch', 'pii', 'guard', 'cache', 'router', 'retriever', 'rules', 'llm', 'review', 'tool'];
const lineUp = ids => cleanDesign({ path: FLOW.filter(id => ids.includes(id)), side: ids.filter(id => partById(id).lane === 'side') });
const partsOf = d => [...d.path, ...d.side].filter(Boolean);

// What can change. who says it, how they say it, and what it does to the brief. fits: whether it is news here.
const r1 = (b, r) => !b.reqs.includes(r), add = (...rs) => b => ({ ...b, reqs: [...b.reqs, ...rs.filter(r => !b.reqs.includes(r))] });
export const CHANGES = [
  { id: 'public', who: 'Marketing', says: 'We\'re putting it on the open web next week. No login, anybody can use it.', fits: b => r1(b, 'public'), put: add('public'), needs: ['gateway'] },
  { id: 'eu', who: 'Legal', says: 'We signed two customers in Spain. Their data can\'t leave the EU.', fits: b => r1(b, 'eu'), put: add('eu'), needs: ['region'] },
  { id: 'audit', who: 'Internal audit', says: 'For every change it makes, we have to be able to show who asked, what it read and what it did.', fits: b => r1(b, 'audit') && b.reqs.includes('write'), put: add('audit'), needs: ['audit'] },
  { id: 'slow', who: 'Operations', says: 'The model provider stalled twice this month. We can\'t sit there when it does it again.', fits: b => r1(b, 'timeout'), put: add('timeout'), needs: ['fallback'] },
  { id: 'spike', who: 'The branch team', says: 'There\'s a big announcement coming. Expect six times the usual requests for an hour.', fits: b => r1(b, 'spike') && !b.ref.path.includes('batch'), put: add('spike'), needs: ['queue'] },
  { id: 'pii', who: 'The privacy officer', says: 'People have started pasting in names, account numbers and health details.', fits: b => r1(b, 'pii'), put: add('pii'), needs: ['pii'] },
  { id: 'untrusted', who: 'Security', says: 'Someone sent us a file with orders for the model hidden in the text. More will come.', fits: b => r1(b, 'untrusted'), put: add('untrusted'), needs: ['guard'] },
  { id: 'proof', who: 'The sponsor', says: 'My board will ask me every month whether it still works. I need something to show them.', fits: b => r1(b, 'prove'), put: add('prove'), needs: ['evals'] },
  { id: 'cap', who: 'Finance', says: c => `The budget came back. It has to run for under ${c} cents a request, everything included.`, fits: b => b.maxCost == null, needs: ['router'],
    put: b => ({ ...b, maxCost: Math.ceil((b.llm.cost * 0.45 + 0.6) * 10) / 10 }) },
  { id: 'live', who: 'The head of the team', says: 'Nobody wants it tomorrow morning. People will sit and wait for each answer, so give me four seconds.', fits: b => b.latency == null && b.ref.path.includes('batch'), needs: [],
    put: b => ({ ...b, latency: 4000, maxCost: 1.4 }) },
];
export const changeById = id => CHANGES.find(c => c.id === id) || null;

// A drawing for a changed brief where every event holds and nothing can come off, or null when the pieces don't allow one.
const holds = (b, d) => !simulate(b, d).weak.length;
export function solve(b, needs = []) {
  const base = new Set([...b.ref.path, ...b.ref.side, ...needs]);
  if (b.latency) base.delete('batch');
  for (const extra of [[], ['router'], ['cache'], ['router', 'cache']]) {
    let ids = [...new Set([...base, ...extra])];
    if (ids.filter(id => partById(id).lane === 'path').length > 8 || ids.filter(id => partById(id).lane === 'side').length > 4 || !holds(b, lineUp(ids))) continue;
    for (const id of ids.slice()) { const less = ids.filter(x => x !== id); if (holds(b, lineUp(less))) ids = less; }
    return lineUp(ids);
  }
  return null;
}
// Parts that could come off a drawing that holds without anything breaking.
export function spareOn(b, d) {
  const c = cleanDesign(d);
  return holds(b, c) ? partsOf(c).filter(id => holds(b, cleanDesign({ path: c.path.filter(x => x !== id), side: c.side.filter(x => x !== id) }))) : [];
}

// A brief with changes folded in. was: the requirement chips it had before, so the new ones can be marked.
export function changedBrief(id, changeIds) {
  let b = briefById(id); if (!b) return null;
  const list = changeIds.map(changeById).filter(Boolean), needs = [];
  const notes = [];
  for (const c of list) { b = c.put(b); needs.push(...c.needs); notes.push({ who: c.who, says: typeof c.says === 'function' ? c.says(b.maxCost.toFixed(1)) : c.says }); }
  return { ...b, curve: null, was: id, changes: list.map(c => c.id), notes, needs };
}
const key = d => partsOf(d).join();
const sig = s => { let h = 2166136261; for (const ch of String(s)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return h >>> 0; };
const nth = day => { const [y, m, d] = day.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };
const step = (day, by) => new Date((nth(day) + by) * 86400000).toISOString().slice(0, 10);
// levels: how far up the briefs may come from (a new player gets the first two levels). The customers take turns, so none
// comes two days running, and each goes through its changes in a shuffled order before one comes back. not: answers this
// one may not share.
const STRIDE = { 6: 5, 9: 4 };   // shares no factor with the number of briefs, so every one comes round
function deal(day, levels, not = []) {
  const pool = BRIEFS.filter(b => b.level <= levels && !b.curve && !b.rules);
  const b = pool[nth(day) * STRIDE[pool.length] % pool.length], fit = CHANGES.filter(c => c.fits(b)), r = rng(sig(b.id)), turn = Math.floor(nth(day) / pool.length), jobs = [];
  fit.forEach((x, i) => fit.slice(i + 1).forEach(y => {
    const job = changedBrief(b.id, [x.id, y.id]), d = solve(job, job.needs);
    if (d && !holds(job, refDesign(b))) jobs.push({ job, d, k: r() });
  }));
  jobs.sort((x, y) => x.k - y.k);
  for (let i = 0; i < jobs.length; i++) { const { job, d } = jobs[(turn + i) % jobs.length]; if (!not.includes(key(d))) return { ...job, answer: d }; }
  return null;
}
export const topLevel = () => (levelOpen(3) ? 3 : 2);
// Every second day steers clear of the answers on either side of it, so yesterday's drawing is never today's.
export function jobFor(day = today(), levels = topLevel()) { const job = deal(day, levels, nth(day) % 2 ? [-1, 1].map(k => key(deal(step(day, k), levels).answer)) : []); return { ...job, day, levels }; }
// Today's job stays the one you opened, even when a new level opens during the day.
// Kept while the day and the level stay the same, since the sign over the easel asks for it as you stand there.
let kept = null;
export function todaysJob(day = today()) {
  const lv = WORKS.days[day]?.lv || topLevel();
  if (!kept || kept.day !== day || kept.levels !== lv) kept = jobFor(day, lv);
  return kept;
}

export const jobOf = (day = today()) => WORKS.days[day] || null;
export const jobsDone = () => WORKS.sealed;
// The last seven days, oldest first: { day, stars, now }.
export function weekOf(day = today()) { const out = []; let d = day; for (let i = 0; i < 7; i++) { out.unshift({ day: d, stars: WORKS.days[d]?.stars || 0, now: !i }); d = step(d, -1); } return out; }

// Run today's drawing and keep the best stamp. 3: held with nothing spare, first run. 2: the same, later. 1: held, with
// something spare on it.
export function finishJob(job, design) {
  const out = simulate(job, design), d = cleanDesign(design), v = WORKS.days[job.day] || (WORKS.days[job.day] = { id: job.was, lv: job.levels, stars: 0, runs: 0 });
  const held = !out.weak.length, spare = held ? spareOn(job, d) : [], had = v.stars;
  v.runs++;
  out.stars = !held ? 0 : spare.length ? 1 : v.runs === 1 ? 3 : 2;
  v.stars = Math.max(had, out.stars);
  if (!had && out.stars) { WORKS.sealed++; recordDrill({ kind: 'works', seed: 100 + BRIEFS.findIndex(b => b.id === job.was) }, out.stars, 3, { misses: [], tag: 'practice' }); }
  const keep = Object.keys(WORKS.days).sort().slice(-35); for (const k of Object.keys(WORKS.days)) if (!keep.includes(k)) delete WORKS.days[k];
  saveWorks();
  out.extra = spare; out.job = { runs: v.runs, held, spare, best: v.stars, fresh: !had && !!out.stars, total: WORKS.sealed };
  out.latency = latencyOf(job, d); out.cost = costOf(job, d);
  return out;
}
