// Where you stand: what you're good at, what to work on next, and why. Worked out from the same evidence as the skill map
// (core/career.js), said in a sentence, with one thing to do about it. No DOM. Never says what a company's answer is.
import index from '../data/index.json';
import { PRO, FLOOR, isUnlocked, openTier, seenBefore, weeklyId } from './progress.js';
import { DRILLS, SKILLS, LEVELS, evidence, skillMap, nextUnlock, titleOf } from './career.js';
import { DRILL_KINDS } from './drills.js';
import { openRounds } from './storage.js';
import { getScenario } from './scenarios.js';
import { shortDate as day } from './text.js';
import { scoreline } from './scoreline.js';

const f1 = x => (Math.round(x * 10) / 10).toFixed(1), co = id => index.scenarios.find(s => s.id === id);
const at = e => (e.src === 'drill' ? 'in a drill' : `at ${e.name}`) + (day(e.date) ? ` on ${day(e.date)}` : '');
// Which skills an interview leans on most, so equal gaps go to the one that matters more.
const WEIGHT = { decomp: 1.25, framing: 1.2, design: 1.2, discovery: 1.15, constraint: 1.1, evaldesign: 1.05 };
// Phase scores exist in every round; these only come up at some companies.
const TAG = { constraint: 'decomposition_under_constraint', injection: 'injection', judge: 'judge_trust', stats: 'eval_stats', framing: 'framing' };
const ZONE = { yard: ['Integration Yard', 'east'], works: ['Blueprint Works', 'west'], docks: ['Decomposition Docks', 'south'] };

// A replay says more about memory than skill, so the sentences leave replays out when there is a first visit or a drill to go by.
const fair = ev => { const first = ev.filter(e => !e.rep); return first.length ? first : ev; };
export function whyOf(s, all) {
  const ev = fair(all), last = ev.slice(-3), m = last.reduce((a, e) => a + e.v, 0) / Math.max(1, last.length), latest = ev[ev.length - 1];
  if (!ev.length) return 'No round or drill has shown this one yet.';
  if (ev.length === 1) return `One score so far: ${f1(latest.v)} of 4 ${at(latest)}.`;
  const how = s.trend < -0.2 ? ', and slipping' : s.trend > 0.2 ? ', and rising' : '';
  return `Your last ${last.length} scores average ${f1(m)} of 4${how}. The latest was ${f1(latest.v)} ${at(latest)}.`;
}
const fits = (id, tag) => { const w = tag && getScenario(id)?.weak_areas; return !w ? 2 : w.includes(tag) ? 4 : 0; }; // the public page doesn't know: 2
// The company to go to for a skill: open to you, somewhere you haven't been, where the skill comes up; this week's first.
export function companyFor(skill, hist = PRO.hist, not = []) {
  const tag = TAG[skill], wk = weeklyId(), lab = {}; for (const h of hist) { const f = co(h.sid)?.flavor; if (f) lab[f] = (lab[f] || 0) + 1; }
  const open = index.scenarios.filter(s => !s.sample && isUnlocked(s) && s.tier <= openTier()), fresh = open.filter(s => !seenBefore(s.id)), some = (fresh.length ? fresh : open), left = some.filter(s => !not.includes(s.id)), pool = left.length ? left : some;
  const score = s => fits(s.id, tag) + (s.id === wk ? 2 : 0) + (s.tier >= PRO.tier ? 1.5 : 0) - (lab[s.flavor] || 0) * 0.1;
  return pool.slice().sort((a, b) => score(b) - score(a) || a.tier - b.tier || a.id.localeCompare(b.id))[0] || null;
}
export function standing(hist = PRO.hist, drills = DRILLS.hist) {
  const map = skillMap(hist, drills).map(s => ({ ...s, ev: evidence(SKILLS.find(k => k.id === s.id), hist, drills) })), rounds = hist.length, seen = map.filter(s => s.level);
  const strong = seen.filter(s => s.mean >= 2.75).sort((a, b) => b.mean - a.mean || b.n - a.n).slice(0, 3).map(s => {
    const ev = fair(s.ev), best = ev.reduce((a, e) => (e.v >= a.v ? e : a), ev[0]); return { id: s.id, label: s.label, level: s.level, levelName: LEVELS[s.level], why: `Best ${f1(best.v)} of 4 ${at(best)}${s.rusty ? '. Not practiced for a month' : ''}.` };
  });
  // how much each skill wants work: low scores, a slide, rust, or (once you've played a little) nothing to show for it
  const want = s => { const w = WEIGHT[s.id] || 1; if (!s.level) return rounds >= 2 ? 1.1 * w : 0.4 * w; return ((4 - s.mean) + (s.trend < -0.2 ? 0.5 : 0) + (s.rusty ? 0.6 : 0)) * w; };
  // The weakest of the five graded skills leads, by its recent round scores, the same as on the chart (core/scoreline.js). Once
  // all five are at Hire level, the rest of the map decides.
  const line5 = scoreline(hist), lead = line5.weak ? line5.weakest : null; if (lead) { const i = strong.findIndex(s => s.id === lead.skill); if (i >= 0) strong.splice(i, 1); }
  const line = map.filter(s => !strong.some(q => q.id === s.id) || s.trend < -0.2).sort((a, b) => (lead ? (b.id === lead.skill) - (a.id === lead.skill) : 0) || want(b) - want(a)), todo = [];
  for (const s of line.slice(0, 3)) {
    const zone = s.yard ? 'yard' : s.works ? 'works' : s.docks ? 'docks' : null, d = DRILL_KINDS.find(k => k.id === s.drill), c = s.yard ? null : companyFor(s.id, hist, todo.flatMap(t => t.go.map(g => g.id))), go = [];
    if (d) go.push({ kind: 'drill', id: d.id, label: `Drill: ${d.label}`, why: 'Five minutes.' });
    if (zone) go.push({ kind: 'zone', id: zone, label: ZONE[zone][0], why: `Walk off the ${ZONE[zone][1]} edge of the city.` });
    if (c) go.push({ kind: 'company', id: c.id, label: c.company, why: seenBefore(c.id) ? 'You know this one, so it counts less.' : c.tier >= PRO.tier && PRO.tier < 5 ? `First visit: a Hire here counts toward tier ${PRO.tier + 1}.` : 'You haven\'t been here yet.' });
    todo.push({ id: s.id, label: s.label, level: s.level, why: whyOf(s, s.ev), tip: s.hint, go });
  }
  const nu = nextUnlock(), left = nu ? nu.need - nu.have : 0, mine = openRounds().filter(o => !o.round.guided && co(o.round.sid));
  const gate = nu ? { tier: nu.tier, title: nu.title, have: nu.have, need: nu.need, line: `${left === 1 ? 'One more Hire' : `${left} Hires`} on ${nu.have ? 'another day' : 'different days'}, at tier ${PRO.tier} or above, make${left === 1 ? 's' : ''} you ${/^[AEIOU]/.test(nu.title) ? 'an' : 'a'} ${nu.title}.` } : null;
  // Titles go down too: say so before the round that would do it, not after.
  const risk = PRO.down === 1 && PRO.tier > FLOOR ? `One first visit under 2.75 is on your record. A second at tier ${PRO.tier} or below, before you score 2.75 or better somewhere new, takes you back to ${titleOf(PRO.tier - 1)}.` : '';
  // the one thing to do now
  let now;
  if (mine.length) { const s = co(mine[0].round.sid); now = { kind: 'round', id: s.id, label: `Finish at ${s.company}`, why: mine.length > 1 ? `You have ${mine.length} visits open. Nothing is graded until you finish one.` : 'You left this visit open. Nothing is graded until you finish it.' }; }
  else if (!rounds) { const c = companyFor('framing', hist); now = { kind: 'company', id: c.id, label: c.company, why: 'Your first round shows where you stand on eight of the eleven skills.' }; }
  else { const t = todo[0], g = t.go.find(x => x.kind === 'company') && (gate || !t.go.some(x => x.kind === 'drill')) ? t.go.find(x => x.kind === 'company') : t.go[0]; const why = lead ? `${lead.label} is your weakest skill, at ${f1(lead.now)} of 4 lately.` : t.level ? `All five graded skills are at Hire level. ${t.label} has the most room left.` : `${t.label}: nothing you've done has shown this one yet.`;
    now = { ...g, skill: t.id, why: `${why} ${g.why}`, ...(lead ? { lesson: lead.lesson } : {}) }; }
  return { rounds, strong, todo, gate, risk, now };
}
