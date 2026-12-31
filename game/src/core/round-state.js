// Round state: plain JSON so it can be saved and resumed.
import { test } from './text.js';
export const PH = { brief: 0, discovery: 1, framing: 2, plan: 3, design: 4, evals: 4, review: 4, exec: 4, golive: 5, selfgrade: 5, judging: 5, debrief: 5 };
export const PHNAME = ['Brief', 'Discovery', 'Problem', 'Plan', 'Design', 'Debrief'];
export const PHMIN = { discovery: 15, framing: 5, plan: 10, design: 15 };
export const PHASES = ['brief', 'discovery', 'framing', 'plan', 'design', 'evals', 'review', 'exec', 'golive', 'selfgrade', 'judging', 'debrief'];

export function newRound(sc, opts = {}) {
  return {
    v: 2, sid: sc.id, scr: 'brief', act: 0, phase0: 0, budget: sc.brief.question_budget, max: sc.brief.question_budget,
    log: [], found: [], pins: [], pitches: [], with: null, greeted: [], hintUsed: false, hints: [], errs: 0, draft: '',
    problem: {}, problemAtLock: null, cardEdits: 0, refusals: 0, plan: { parts: ['', '', '', '', ''], st: ['Now', 'Now', 'Now', 'Now', 'Now'], slice: '', exit: '' },
    planBefore: null, curve: 0, curveAt: 0, replanStart: 0, replanSecs: null, design: {}, probes: [], probeAns: [],
    curve2: 0, curve2At: 0, redesignStart: 0, redesignSecs: null, designBefore: null, judgeCall: '', push: null, bad: null, live: null,
    exec: '', self: null, res: null, ship: null, shipOrder: null, take: '', started: Date.now(), locks: {}, shiftAt: {}, rev: 0,
    mode: opts.mode || 'scripted', practice: !!opts.practice,
  };
}
// Accept a v1 saved round (from migration) by filling any missing v2 fields.
export function upgradeRound(R, sc) {
  if (!R || !sc) return null;
  const base = newRound(sc, { mode: R.mode });
  const out = Object.assign(base, R, { v: 2 });
  // a save that lost its shape somewhere: whatever isn't the kind of thing it should be starts fresh, the rest is kept
  const kind = v => Array.isArray(v) ? 'list' : v === null ? 'null' : typeof v;
  for (const k of Object.keys(base)) if (kind(base[k]) !== 'null' && kind(out[k]) !== kind(base[k])) out[k] = base[k];
  out.log = out.log.filter(l => l && typeof l === 'object'); out.probes = out.probes.filter(Boolean);
  if (out.scr === 'self') out.scr = 'selfgrade';
  if (!out.plan || !Array.isArray(out.plan.parts)) out.plan = base.plan;
  return out;
}
export const curveOn = (sc, SET) => !!sc && (sc.tier >= 3 || SET.curveT2);
// The second requirement lands on the design card (tier 3+, or tier 2 with the curveball setting) once two
// design fields have text, or after four minutes on the design card.
export const curve2On = (sc, SET) => !!sc && !!sc.curveball2 && curveOn(sc, SET);
export const designParts = R => ['flow', 'tools', 'safety', 'evals', 'cost'].filter(k => String((R.design || {})[k] || '').trim()).length;
export const planParts = R => R.plan.parts.filter(p => String(p || '').trim()).length;

// Discovery news fires after the Nth question, when the holder is the person being asked. A question about the everyday
// things around the work costs nothing but is still a question asked, so it brings the news closer.
export function discoveryShift(sc, R, who) {
  return (sc.shifts || []).find(x => x.phase === 'discovery' && x.holder === who && x.after_q != null && R.log.filter(l => !l.free || l.kind === 'aside' || l.kind === 'redirect').length > x.after_q - 1 && !R.found.includes(x.id)) || null;
}
// Phase news: 'framing' fires when the problem card locks, 'decomposition' when the plan locks, 'design' on the design screen.
export function fireShifts(sc, R, phase) {
  const out = [];
  for (const x of sc.shifts || []) {
    if (x.phase === phase && !R.found.includes(x.id)) { R.found.push(x.id); R.shiftAt[x.id] = R.act; out.push(x); }
  }
  return out;
}
// The problem card as it locked, and what changed on it since (news after the lock can be answered by reopening the card).
// Returns the changed fields' new text, '' when nothing changed, or null for a round saved before the lock was recorded.
export function cardEdits(R) {
  if (!R || !R.problemAtLock) return null;
  const now = R.problem || {}, was = R.problemAtLock;
  return Object.keys(now).filter(k => typeof now[k] === 'string' && String(now[k]).trim() !== String(was[k] || '').trim()).map(k => now[k]).join('. ');
}
// News after the problem card locks: answered on the card (adjust_on card, the default for framing) or anywhere written after it.
export function shiftHandled(sc, R, x, later, postNews) {
  if (x.phase !== 'framing') return test(x.check_re, later);
  const edits = cardEdits(R);
  if (edits === null) return test(x.check_re, later);
  if ((x.adjust_on || 'card') === 'card') return !!edits && test(x.card_re || x.check_re, edits);
  return test(x.card_re || x.check_re, [postNews, edits].join('. '));
}
export const shiftsFor = (sc, R, phases) => (sc.shifts || []).filter(x => phases.includes(x.phase) && R.found.includes(x.id));
export function designText(d) { return [d.shape, d.flow, d.tools, d.safety, d.evals, d.cost].filter(Boolean).join('. '); }
export function factOf(sc, id) { return sc.facts.find(f => f.id === String(id).replace('+', '')) || null; }
export function person(sc, id) {
  if (id === 'me') return { id: 'me', name: 'You', role: 'Forward deployed engineer' };
  if (id === 'teammate') return { id: 'teammate', name: 'Sam Reyes', role: 'Your teammate, senior FDE' };
  if (id === 'exec' || (sc && sc.executive && id === sc.executive.id)) {
    const c = sc && sc.cast.find(c => c.id === sc.executive.id);
    return { id: sc.executive.id || 'exec', name: sc.executive.name, role: sc.executive.role, cast: !!c };
  }
  if (id === 'curve' && sc) { const f = sc.curveball.from, c = f.id && sc.cast.find(c => c.id === f.id); return c ? { id: c.id, name: c.name, role: c.role, place: c.place } : { id: 'curve', name: f.name, role: f.role }; }
  if (id === 'curve2' && sc && sc.curveball2) { const f = sc.curveball2.from, c = f.id && sc.cast.find(c => c.id === f.id); return c ? { id: c.id, name: c.name, role: c.role, place: c.place } : { id: 'curve2', name: f.name, role: f.role }; }
  const c = sc && sc.cast.find(c => c.id === id);
  return c ? { id: c.id, name: c.name, role: c.role, place: c.place } : { id, name: id, role: '' };
}
// Which log entry first turned up each finding: { logIndex: [{ id, kind: 'finding'|'follow-up'|'news', topic }] }.
// Worked out from the log itself, so rounds saved before this existed get tags too.
export function discoveries(sc, R) {
  const seen = new Set(), out = {};
  (R.log || []).forEach((l, i) => {
    for (const h of l.hits || []) {
      if (seen.has(h)) continue; seen.add(h);
      let tag = null;
      if (String(h).startsWith('S')) { const x = (sc.shifts || []).find(x => x.id === h); if (x) tag = { id: h, kind: 'news', topic: 'plans changed' }; }
      else { const f = factOf(sc, String(h).replace(/\+$/, '')); if (f) tag = String(h).endsWith('+') ? { id: h, kind: 'follow-up', topic: (f.follow_up.triggers || [])[0] || '' } : { id: h, kind: 'finding', topic: (f.triggers || [])[0] || '' }; }
      if (tag) (out[l.i ?? i] = out[l.i ?? i] || []).push(tag);
    }
  });
  return out;
}
export function noteOf(sc, id) {
  if (String(id).startsWith('S')) { const x = (sc.shifts || []).find(x => x.id === id); if (x) return { who: x.holder, short: x.short, kind: 'change' }; }
  const f = factOf(sc, id); if (!f) return null;
  return String(id).endsWith('+') ? { who: f.holder, short: f.follow_up.short || f.follow_up.text, kind: 'follow-up' } : { who: f.holder, short: f.short, kind: f.kind };
}
