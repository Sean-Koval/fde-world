// The town's mood and what townspeople say about each business. Pure (no Phaser, no DOM) so tests can run it.
// A business is troubled until you finish an engagement there. A weak finish (Lean no or Strong no) helps a little;
// Lean hire or better fixes it. The mood is how much of the town you have helped, as a score from 0 to 100.
// Lines live in data/townsfolk.json, keyed by scenario id, with fallbacks by vertical and a default, so a new
// business works before anyone writes its lines.
import TOWN from '../data/townsfolk.json';

const GOOD = new Set(['Lean hire', 'Hire', 'Strong hire']);
export const MOODS = [
  [0, 'Grumpy'], [20, 'Restless'], [40, 'Hopeful'], [60, 'Cheerful'], [80, 'Thriving'],
];

// 'troubled' | 'mixed' | 'fixed' for one company row from listCompanies().
export function businessState(c) {
  if (!c || !c.verdict) return 'troubled';
  return GOOD.has(c.verdict) ? 'fixed' : 'mixed';
}

export function moodLabel(score) {
  let label = MOODS[0][1];
  for (const [at, name] of MOODS) if (score >= at) label = name;
  return label;
}

// companies: rows from listCompanies(). Sample rounds count like any other business in the city.
export function townMood(companies) {
  const list = (companies || []).filter(Boolean);
  let pts = 0, fixed = 0, mixed = 0;
  for (const c of list) {
    const st = businessState(c);
    if (st === 'fixed') { pts += 1; fixed++; } else if (st === 'mixed') { pts += 0.5; mixed++; }
  }
  const score = list.length ? Math.round(10 + 90 * pts / list.length) : 10;
  return { score, label: moodLabel(score), fixed, mixed, helped: fixed + mixed, total: list.length };
}

function linesFor(c) {
  const own = (TOWN.companies || {})[c.id];
  const vert = (TOWN.vertical || {})[c.vertical];
  const base = TOWN.default;
  return { own, vert, base };
}

// One line a visitor says on the way out of company c. rnd: () => [0, 1). Returns { who, text, tone, state }.
export function visitLine(c, rnd = Math.random) {
  const st = businessState(c);
  const { own, vert, base } = linesFor(c);
  const pick = (k) => (own && own[k]?.length ? own[k] : vert && vert[k]?.length ? vert[k] : base[k]);
  const arr = pick(st === 'troubled' ? 'before' : st === 'mixed' ? 'mixed' : 'after');
  const raw = arr[Math.floor(rnd() * arr.length) % arr.length];
  const who = (own && own.who) || (vert && vert.who) || base.who;
  const text = raw.replace(/\{company\}/g, c.company || 'this place');
  return { who, text, tone: st === 'troubled' ? 'weak' : st === 'mixed' ? 'mixed' : 'good', state: st };
}

export const TOWNSFOLK = TOWN;

// What a passer-by says as you walk past: about the town's mood, or about one business (a fixed one when you have
// fixed any, half the time). companies: rows from listCompanies(). Returns { text, tone }.
export function gossipLine(companies, rnd = Math.random) {
  const G = TOWN.gossip || {};
  const list = (companies || []).filter(Boolean);
  const m = townMood(list);
  const pick = (arr) => arr[Math.floor(rnd() * arr.length) % arr.length];
  const fixed = list.filter(c => businessState(c) === 'fixed'), bad = list.filter(c => businessState(c) === 'troubled');
  const r = rnd();
  if (r < 0.5 && fixed.length && G.fixed?.length) return { text: pick(G.fixed).replace(/\{company\}/g, pick(fixed).company), tone: 'good' };
  if (r < 0.75 && bad.length && G.troubled?.length) return { text: pick(G.troubled).replace(/\{company\}/g, pick(bad).company), tone: 'weak' };
  const moodLines = (G.mood || {})[m.label] || [];
  if (moodLines.length) return { text: pick(moodLines), tone: m.score >= 60 ? 'good' : m.score >= 40 ? '' : 'weak' };
  return { text: 'Busy day in town.', tone: '' };
}
