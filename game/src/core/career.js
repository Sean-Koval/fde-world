// Career layer over progress.js (no UI): drill history, the skill map, career titles, streaks, badges, unlocks and the
// save file (export / import JSON). Everything persists under fdeg2.* in localStorage via store.
import index from '../data/index.json';
import { store, openRounds, parked, roundId } from './storage.js';
import { SET, saveSettings } from './settings.js';
import { PRO, TIERS, savePro, _reload, isUnlocked } from './progress.js';
import { today } from './text.js';
import { DRILL_KINDS, PRACTICE_KINDS, drillScore } from './drills.js';
import { PROFILE, saveProfile, cleanName, cleanLook } from './profile.js';
import { exportSide, parseSide, importSide } from './sidesave.js';
import { keptBadges, before } from './badge-keep.js';

export const TITLES = ['Associate FDE', 'FDE', 'Senior FDE', 'Staff FDE', 'Principal FDE'];
export const titleOf = tier => TITLES[Math.max(1, Math.min(5, tier || 2)) - 1];

/* ---------- drill history ---------- */
export const DRILLS = { hist: store.get('drills', []) };
export function loadDrills() { const v = store.get('drills', []); DRILLS.hist = Array.isArray(v) ? v : []; return DRILLS.hist; }
// Blueprint Works marks its results: 'practice' never counts as skill evidence, and of 'review' results only the latest
// for each brief does. Results from before the marks count as they always did.
export const DRILL_TAGS = ['practice', 'review'];
export function recordDrill(d, correct, total, extra = {}) {
  const e = { kind: d.kind, seed: d.seed, date: extra.date || today(), at: extra.at || Date.now(), correct, total, score: drillScore(correct, total),
    misses: (extra.misses || []).slice(0, 4) };
  if (DRILL_TAGS.includes(extra.tag)) e.tag = extra.tag;
  DRILLS.hist.push(e);
  if (DRILLS.hist.length > 400) DRILLS.hist.splice(0, DRILLS.hist.length - 400);
  store.set('drills', DRILLS.hist);
  return e;
}

const dayN = s => { const [y, m, d] = String(s).split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };

/* ---------- skill map ---------- */
// Each skill takes evidence (1-4) from round phase scores, the round's weak-area checks, and drills.
export const SKILLS = [
  { id: 'discovery', label: 'Discovery', area: 'Scoping', fin: 'discovery', hint: 'Ask one-topic questions, reach every stakeholder, find the trap fact.' },
  { id: 'framing', label: 'Framing the real problem', area: 'Scoping', fin: 'problem', weak: 'framing', drill: 'framing', hint: 'Diagnose before you propose. Metric with a baseline, target and two guardrails.' },
  { id: 'decomp', label: 'Decomposition and first slice', area: 'Decomposition', fin: 'plan', drill: 'decomp', docks: true, hint: 'Cover the reference parts; give the first slice numeric exit criteria.' },
  { id: 'constraint', label: 'Re-planning under a new constraint', area: 'Decomposition', weak: 'constraint', hint: 'When the curveball lands, take the blocked work out of Now within two minutes.' },
  { id: 'design', label: 'System design', area: 'System design', fin: 'design', drill: 'works', works: true, hint: 'Fixed workflow before agent; must-haves; cost per month with the dominant line.' },
  { id: 'injection', label: 'Untrusted input and tools', area: 'System design', weak: 'injection', drill: 'injection', hint: 'Say what text from uploads can never do: fields checked by code, writes behind people.' },
  { id: 'evaldesign', label: 'Eval design', area: 'Evals', fin: 'evals', hint: 'Labeled set with a size, slices for hard cases and attacks, intervals not one number, a ship bar, checks after launch.' },
  { id: 'judge', label: 'Trusting an LLM judge', area: 'Evals', weak: 'judge', drill: 'judge', hint: 'Labeled set of 100+, kappa and false-pass rate against people before the judge gates anything.' },
  { id: 'stats', label: 'Reading eval statistics', area: 'Evals', weak: 'stats', drill: 'stats', hint: 'Standard error, paired comparisons, and enough items to see the change you care about.' },
  { id: 'integration', label: 'Integrating with customer systems', area: 'Integration', drill: 'integration', yard: true, hint: 'Find each system\'s quirk before it bites: freshness, access, limits under load, what a field really holds.' },
  { id: 'exec', label: 'Explaining to executives', area: 'Communication', fin: 'exec', hint: 'One number they care about, who stays in charge, no jargon, under 120 words.' },
];
// What each skill is, in a line, for someone who hasn't shown it yet.
export const SKILL_WHAT = {
  discovery: 'Finding out what is really going on: who to ask, what to ask, and when you know enough.', framing: 'Turning a request into the problem behind it, with a number that says when it is solved.',
  decomp: 'Splitting the work into parts, in order, with a first piece small enough to prove something.', constraint: 'Changing the plan fast when a rule, a date or a system changes under you.',
  design: 'Choosing how the parts fit: what the model does, what plain code does, who checks, what it costs.', injection: 'Keeping text from outside away from anything that can act on it.',
  evaldesign: 'Building the test that says whether it works, before launch and after.', judge: 'Knowing when a model can grade another model, and proving it agrees with people.',
  stats: 'Telling a real improvement from luck.', integration: 'Working with the systems a customer already has, and the surprises inside them.', exec: 'Saying it to someone with two minutes and a budget.',
};
export const LEVELS = ['Not yet seen', 'Beginner', 'Developing', 'Competent', 'Strong', 'Interview-ready'];

export function evidence(skill, hist = PRO.hist, drills = DRILLS.hist) {
  const ev = [];
  (hist || []).forEach((h, i) => {
    const t = h.at || Date.parse(h.date) || i;
    const rw = h.rep ? REPLAY_W : 1; // a replay after reading the answers is mostly memory
    if (skill.fin && h.fin && h.fin[skill.fin] != null) ev.push({ v: +h.fin[skill.fin], t, w: rw, src: 'round', name: h.name, date: h.date, rep: !!h.rep });
    if (skill.weak && h.weak && h.weak[skill.weak] != null) ev.push({ v: +h.weak[skill.weak], t: t + 0.1, w: (skill.fin ? 0.5 : 1) * rw, src: 'round', name: h.name, date: h.date, rep: !!h.rep });
  });
  const later = d => d.tag === 'review' && (drills || []).some(x => x !== d && x.kind === d.kind && x.tag === 'review' && x.seed === d.seed && (x.at || 0) > (d.at || 0));
  if (skill.drill) (drills || []).filter(d => d.kind === skill.drill && d.tag !== 'practice' && !later(d)).forEach((d, i) => ev.push({ v: +d.score, t: d.at || Date.parse(d.date) || i, w: 0.7, src: 'drill', date: d.date }));
  return ev.filter(e => Number.isFinite(e.v)).sort((a, b) => a.t - b.t);
}
export const REPLAY_W = 0.3, RUSTY_DAYS = 30;
// Recency-weighted mean of the last 8 pieces of evidence (each step back counts 0.8x). Level 5 (Interview-ready) needs
// 3.5+ on 3+ pieces, at least 2 of them from first rounds or drills (not replays), spread over at least 2 days.
export function skillLevel(ev) {
  if (!ev.length) return { level: 0, mean: null, n: 0, trend: 0 };
  const last = ev.slice(-8); let sw = 0, s = 0;
  last.forEach((e, k) => { const w = e.w * Math.pow(0.8, last.length - 1 - k); sw += w; s += w * e.v; });
  const mean = s / sw;
  let level = mean < 1.75 ? 1 : mean < 2.5 ? 2 : mean < 3 ? 3 : mean < 3.5 ? 4 : 5;
  if (level === 5) {
    const fresh = ev.filter(e => !e.rep), days = new Set(fresh.map(e => e.date || e.t));
    if (ev.length < 3 || fresh.length < 2 || days.size < 2) level = 4;
  }
  const half = Math.floor(ev.length / 2);
  const avg = a => a.reduce((x, e) => x + e.v, 0) / a.length;
  const trend = ev.length >= 4 ? Math.round((avg(ev.slice(half)) - avg(ev.slice(0, half))) * 100) / 100 : 0;
  return { level, mean: Math.round(mean * 100) / 100, n: ev.length, trend };
}
// A skill you haven't practised for 30 days shows as rusty (its level stays; the label says it needs a refresh).
export function skillMap(hist = PRO.hist, drills = DRILLS.hist, now = today()) {
  return SKILLS.map(s => {
    const ev = evidence(s, hist, drills), last = ev[ev.length - 1] || null;
    const rusty = !!(last && last.date && dayN(now) - dayN(last.date) >= RUSTY_DAYS);
    return Object.assign({}, s, skillLevel(ev), { last, rusty });
  });
}
// The drill to do next: the drillable skill with the lowest level, ties broken by fewest drills done.
export function suggestDrill(map = skillMap()) {
  const done = k => DRILLS.hist.filter(d => d.kind === k).length;
  const c = DRILL_KINDS.map(k => ({ k, s: map.find(m => m.id === k.skill) })).filter(x => x.s);
  c.sort((a, b) => (a.s.level || 0) - (b.s.level || 0) || (a.s.mean ?? 0) - (b.s.mean ?? 0) || done(a.k.id) - done(b.k.id)
    || (b.k.id === 'framing') - (a.k.id === 'framing')); // nothing to go by: finding the real problem comes first in the work too
  return c.length ? c[0].k : DRILL_KINDS[0];
}

/* ---------- streaks, week, unlocks ---------- */
export function activeDays(hist = PRO.hist, drills = DRILLS.hist) { return [...new Set([...(hist || []).map(h => h.date), ...(drills || []).map(d => d.date)].filter(Boolean))].sort(); }
export function streak(now = today(), hist = PRO.hist, drills = DRILLS.hist) {
  const days = new Set(activeDays(hist, drills).map(dayN)); let n = 0, d = dayN(now);
  if (!days.has(d)) d--; // today not done yet: the streak still stands from yesterday
  while (days.has(d)) { n++; d--; }
  return n;
}
// Practice days without a chain to break: how many different days you practised in the last `span` days, and the
// most you have fitted into any `span`-day window. The old seven-day badge asked for 7 days within any 14.
export function practiceDays(now = today(), span = 14, hist = PRO.hist, drills = DRILLS.hist) {
  const days = activeDays(hist, drills).map(dayN), n = dayN(now);
  const recent = days.filter(d => d > n - span && d <= n).length;
  let best = 0, i = 0;
  for (let j = 0; j < days.length; j++) { while (days[j] - days[i] >= span) i++; best = Math.max(best, j - i + 1); }
  return { recent, best, span };
}
function weekStart(s) { const n = dayN(s); const dow = (new Date(n * 86400000).getUTCDay() + 6) % 7; return n - dow; }
export function thisWeek(now = today(), hist = PRO.hist, drills = DRILLS.hist) {
  const w = weekStart(now), inW = d => d && dayN(d) >= w && dayN(d) < w + 7;
  return { rounds: (hist || []).filter(h => inW(h.date)).length, drills: (drills || []).filter(d => inW(d.date)).length };
}
export function companiesAt(tier) { return index.scenarios.filter(s => s.tier === tier && !s.sample); }
export function nextUnlock() {
  if (PRO.tier >= 5) return null;
  const t = PRO.tier + 1;
  return { tier: t, name: TIERS[t - 1], title: titleOf(t), companies: companiesAt(t).map(s => s.company), have: (PRO.up || []).length, need: 2 };
}
export const unlockedIds = () => index.scenarios.filter(isUnlocked).map(s => s.id);

/* ---------- badges ---------- */
// Each asks for work done well. was: the rule before Dec 28 2026, for the ones that used to count how much you played.
const industries = h => new Set(h.map(x => (index.scenarios.find(s => s.id === x.sid) || {}).vertical).filter(Boolean)).size;
const wellDrilled = x => x.total > 0 && x.correct / x.total >= 0.75;
export const BADGES = [
  { id: 'first', label: 'First engagement', how: 'Close a round with at least one part at 3 or more.', test: (h) => h.some(x => x.fin && Object.values(x.fin).some(v => v >= 3)), was: (h) => h.length >= 1 },
  { id: 'hire', label: 'Hire', how: 'Get a Hire verdict or better.', test: (h) => h.some(x => x.avg >= 3.25 && !x.af) },
  { id: 'strong', label: 'Strong hire', how: 'Get a Strong hire verdict.', test: (h) => h.some(x => x.avg >= 3.75 && !x.af) },
  { id: 'clean3', label: 'Three safe rounds', how: 'Three rounds in a row at Lean hire or better with no auto-fail.', test: (h) => h.some((x, i) => i > 1 && h.slice(i - 2, i + 1).every(q => !q.af && q.avg >= 2.75)), was: (h) => h.length >= 3 && h.slice(-3).every(x => !x.af) },
  { id: 'curve', label: 'Calm under curveballs', how: 'Recover from a curveball cleanly (re-plan score 3.5+).', test: (h) => h.some(x => x.weak && x.weak.constraint >= 3.5) },
  { id: 'judged', label: 'Judge checked', how: 'Back an LLM judge with agreement numbers in a design.', test: (h) => h.some(x => x.weak && x.weak.judge >= 3) },
  { id: 'inject', label: 'Injection named', how: 'Name and control untrusted input in a design.', test: (h) => h.some(x => x.weak && x.weak.injection >= 3.5) },
  { id: 'verticals', label: 'Three industries', how: 'Get a Lean hire or better in three different industries.', test: (h) => industries(h.filter(x => x.avg >= 2.75 && !x.af)) >= 3, was: (h) => industries(h) >= 3 },
  { id: 'drill5', label: 'Five drills', how: 'Get three in four right, or better, in five drills.', test: (h, d) => d.filter(wellDrilled).length >= 5, was: (h, d) => d.length >= 5 },
  { id: 'perfect', label: 'Perfect drill', how: 'Get every question in a drill right.', test: (h, d) => d.some(x => x.correct === x.total && x.total) },
  { id: 'alldrills', label: 'All four drills', how: 'Get three in four right, or better, in every kind of drill.', test: (h, d) => DRILL_KINDS.every(k => d.some(x => x.kind === k.id && wellDrilled(x))), was: (h, d) => DRILL_KINDS.every(k => d.some(x => x.kind === k.id)) },
  { id: 'streak7', label: 'Better second draft', how: 'Rewrite your weakest card after a round: lift it a full point, to 3 or more.', test: (h) => h.some(x => x.dbf && x.dbf.d2 && x.dbf.d2.a >= 3 && x.dbf.d2.a - x.dbf.d2.b >= 1), was: (h, d) => practiceDays(today(), 14, h, d).best >= 7 },
];
export function badges(hist = PRO.hist, drills = DRILLS.hist) {
  const h = hist || [], d = drills || [], h0 = before(h), d0 = before(d), old = (b, x, y) => !!b.was && !!b.was(x, y);
  const kept = h === PRO.hist && d === DRILLS.hist ? keptBadges(() => BADGES.filter(b => old(b, h, d)).map(b => b.id), !h.length && !d.length) : [];
  return BADGES.map(b => ({ id: b.id, label: b.label, how: b.how, got: !!b.test(h, d) || kept.includes(b.id) || old(b, h0, d0) }));
}
export const earnedIds = () => badges().filter(b => b.got).map(b => b.id);

/* ---------- save file ---------- */
export const SAVE_APP = 'fde-world';
// Every engagement under way goes in the file, so another device can carry on with it. A round the team server referees
// stays with that server.
export function exportSave(round = store.get('round', null)) {
  const all = [...(round && round.sid ? [round] : []), ...openRounds().map(x => x.round)], ids = new Set();
  const open = all.filter(r => { const id = roundId(r); if (r.srv || ids.has(id)) return false; ids.add(id); return true; }).slice(0, 12);
  return { app: SAVE_APP, v: 1, exported: new Date().toISOString(), pro: JSON.parse(JSON.stringify(PRO)), drills: DRILLS.hist.slice(),
    settings: Object.assign({}, SET), round, open, profile: PROFILE.p ? { name: PROFILE.p.name, look: PROFILE.p.look, board: PROFILE.p.board } : null, side: exportSide() };
}
export const exportText = round => JSON.stringify(exportSave(round), null, 1);
const num = (v, d, lo, hi) => { v = Number(v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
const str = (v, n = 400) => typeof v === 'string' ? v.slice(0, n) : '';
// A round from a file: plain values only, no markup, bounded in depth and size. Text you wrote keeps its words.
const plainText = s => s.slice(0, 6000).replace(/<(?=[a-z!/?])/gi, '< ').replace(/"/g, '\u201d');
function plainValue(v, depth) {
  if (v === null || typeof v === 'boolean') return v; if (typeof v === 'number') return Number.isFinite(v) ? v : undefined; if (typeof v === 'string') return plainText(v);
  if (typeof v !== 'object' || depth <= 0) return undefined; if (Array.isArray(v)) return v.slice(0, 400).map(x => plainValue(x, depth - 1)).filter(x => x !== undefined);
  const out = {}; for (const k of Object.keys(v).slice(0, 200)) { if (!/^[\w .:-]{1,60}$/.test(k) || ['__proto__', 'constructor', 'prototype'].includes(k)) continue; const x = plainValue(v[k], depth - 1); if (x !== undefined) out[k] = x; } return out;
}
export function cleanRound(r) {
  if (!r || typeof r !== 'object' || Array.isArray(r) || r.srv || !index.scenarios.some(s => s.id === r.sid)) return null;
  const o = plainValue(r, 9); if (!Array.isArray(o.log) || !Array.isArray(o.found) || typeof o.scr !== 'string' || !o.plan || typeof o.plan !== 'object' || !(+o.started > 0)) return null;
  o.awardId = roundId(o); if (!/^[\w .:-]{1,128}$/.test(o.awardId)) return null; o.imp = true; return o;
}
const DATE = /^\d{4}-\d{2}-\d{2}$/;
function cleanScores(o, keys) { const out = {}; if (o && typeof o === 'object') for (const k of keys) if (o[k] != null && Number.isFinite(+o[k])) out[k] = num(o[k], 1, 0, 4); return out; }
const DIMK = ['discovery', 'problem', 'plan', 'design', 'evals', 'exec'], WEAKK = ['framing', 'injection', 'judge', 'stats', 'constraint'];
function cleanHist(h) {
  if (!h || typeof h !== 'object' || typeof h.sid !== 'string' || !DATE.test(h.date)) return null;
  const e = { sid: str(h.sid, 60), name: str(h.name, 120), tier: num(h.tier, 2, 1, 5), date: h.date, verdict: str(h.verdict, 30), avg: num(h.avg, 1, 0, 4),
    fin: cleanScores(h.fin, DIMK), weak: cleanScores(h.weak, WEAKK), af: num(h.af, 0, 0, 20), mode: h.mode === 'claude' ? 'claude' : 'scripted', judged: !!h.judged, take: str(h.take, 600) };
  if (h.self && typeof h.self === 'object') e.self = cleanScores(h.self, DIMK);
  if (Number.isFinite(+h.at)) e.at = +h.at;
  if (h.rep) e.rep = true;
  if (typeof h.awardId === 'string') e.awardId = str(h.awardId, 128);
  e.imp = true; // loaded from a save file: kept for your history, but it doesn't score on the team board
  if (h.dbf && typeof h.dbf === 'object') {
    const g = {}; if (h.dbf.gap && typeof h.dbf.gap === 'object') DIMK.forEach(k => { if (typeof h.dbf.gap[k] === 'string') g[k] = str(h.dbf.gap[k], 400); });
    e.dbf = { gap: g, afs: Array.isArray(h.dbf.afs) ? h.dbf.afs.map(x => str(x, 300)).slice(0, 6) : [], flags: Array.isArray(h.dbf.flags) ? h.dbf.flags.map(x => str(x, 200)).slice(0, 8) : [],
      found: num(h.dbf.found, 0, 0, 99), facts: num(h.dbf.facts, 0, 0, 99), missed: Array.isArray(h.dbf.missed) ? h.dbf.missed.map(x => str(x, 300)).slice(0, 8) : [],
      q: num(h.dbf.q, 0, 0, 999), curve: !!h.dbf.curve, ship: h.dbf.ship === true ? true : h.dbf.ship === false ? false : null, problem: str(h.dbf.problem, 600), metric: str(h.dbf.metric, 300),
      pn: str(h.dbf.pn, 400), xn: str(h.dbf.xn, 400) };
    const d2 = h.dbf.d2; // the second draft: which card, and the scripted checks before and after
    if (d2 && typeof d2 === 'object' && DIMK.includes(d2.k) && [d2.b, d2.a].every(v => typeof v === 'number' && Number.isFinite(v))) e.dbf.d2 = { k: d2.k, b: num(d2.b, 1, 0, 4), a: num(d2.a, 1, 0, 4) };
  }
  return e;
}
function cleanDrill(d) {
  if (!d || typeof d !== 'object' || ![...DRILL_KINDS, ...PRACTICE_KINDS].some(k => k.id === d.kind) || !DATE.test(d.date)) return null;
  const total = num(d.total, 0, 0, 20), correct = num(d.correct, 0, 0, total);
  return { kind: d.kind, seed: num(d.seed, 1, 0, 4294967295), date: d.date, at: num(d.at, 0, 0, 1e15), correct, total, score: drillScore(correct, total),
    misses: Array.isArray(d.misses) ? d.misses.map(x => str(x, 40)).slice(0, 4) : [], ...(DRILL_TAGS.includes(d.tag) ? { tag: d.tag } : {}), imp: true };
}
// Parse and validate a save file. Returns {ok, error?, data?, summary?}. Does not write anything.
export function parseSave(text) {
  let o; try { o = typeof text === 'string' ? JSON.parse(text) : text; } catch (e) { return { ok: false, error: 'That isn\'t valid JSON. Paste the whole save file.' }; }
  if (!o || typeof o !== 'object' || o.app !== SAVE_APP || !o.pro) return { ok: false, error: 'That isn\'t an FDE game save file.' };
  const p = o.pro, hist = (Array.isArray(p.hist) ? p.hist : []).map(cleanHist).filter(Boolean).slice(-500);
  const pro = { tier: num(p.tier, 2, 1, 5) | 0, hist, seen: !!p.seen, up: (Array.isArray(p.up) ? p.up : []).filter(d => DATE.test(d)).slice(0, 2), down: num(p.down, 0, 0, 5) | 0 };
  const drills = (Array.isArray(o.drills) ? o.drills : []).map(cleanDrill).filter(Boolean).slice(-400);
  const settings = {}; const s = o.settings || {};
  if (s.look === 'pixel' || s.look === 'calm') settings.look = s.look;
  if (s.mode === 'claude' || s.mode === 'scripted') settings.mode = s.mode;
  for (const k of ['sound', 'reducedMotion', 'fast', 'testing', 'curveT2', 'practiceAll']) if (typeof s[k] === 'boolean') settings[k] = s[k];
  const pf = o.profile && typeof o.profile === 'object' && cleanName(o.profile.name) ? { name: cleanName(o.profile.name), look: cleanLook(o.profile.look), board: o.profile.board !== false } : null;
  const side = parseSide(o.side), had = new Set(hist.map(h => h.awardId).filter(Boolean)), ids = new Set();
  const open = [o.round, ...(Array.isArray(o.open) ? o.open : [])].map(cleanRound).filter(r => { if (!r || had.has(r.awardId) || ids.has(r.awardId)) return false; ids.add(r.awardId); return true; }).slice(0, 12);
  return { ok: true, data: { pro, drills, settings, profile: pf, side, open }, summary: { open: open.map(r => index.scenarios.find(s => s.id === r.sid).company), tier: pro.tier, rounds: hist.length, drills: drills.length, side: Object.keys(side), exported: str(o.exported, 40) } };
}
// Replace progress, drills, settings and the side games the file has with a parsed save. Engagements under way here are
// left alone, and the file's join them. The page reloads the side games' own state after this (round/career.js).
export function importSave(text) {
  const r = parseSave(text); if (!r.ok) return r;
  store.set('pro', r.data.pro); store.set('drills', r.data.drills);
  Object.assign(SET, r.data.settings); saveSettings();
  if (r.data.profile && !PROFILE.p) saveProfile(r.data.profile);
  importSide(r.data.side);
  { const here = new Set(openRounds().map(x => x.id)), add = r.data.open.filter(x => !here.has(x.awardId)); if (add.length) store.set('parked', [...parked(), ...add.map(x => ({ id: x.awardId, round: x }))].slice(0, 12)); }
  loadDrills(); _reload();
  return r;
}
// Keep progress honest when other code changed PRO directly.
export function touch() { savePro(); }
