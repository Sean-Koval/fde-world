// Progress: tier ladder, round history, the company list for the city. Contract API (docs/ARCHITECTURE.md):
// listCompanies() -> [{id, company, title, vertical, tier, unlocked, verdict|null, weekly, open, sample}], onProgress(fn).
import index from '../data/index.json';
import { store, migrateV1, clearDraft, endRound, openRounds } from './storage.js';
import { SET, reloadSettings } from './settings.js';
import { today } from './text.js';

migrateV1();
reloadSettings();
// The lowest tier with companies of its own. A demotion stops here: below it every door but the sample's would be
// locked, and since replays don't move the tier there would be no way back up.
export const FLOOR = Math.min(...index.scenarios.filter(s => !s.sample).map(s => s.tier));
export const TIERS = ['Guided', 'Practice', 'Interview', 'Senior', 'Staff'];
export let PRO = loadPro();
export function loadPro() { const s = store.get('pro', {}), p = Object.assign({ tier: 2, hist: [], seen: false, up: [], down: 0 }, s && typeof s === 'object' ? s : {}); p.hist = (Array.isArray(p.hist) ? p.hist : []).filter(h => h && typeof h === 'object' && h.sid); if (!Array.isArray(p.up)) p.up = []; if (!(p.tier >= FLOOR)) p.tier = FLOOR; return p; }
export function savePro() { store.set('pro', PRO); _notify(); }
export function resetProgress() { PRO = { tier: 2, hist: [], seen: false, up: [], down: 0 }; store.set('pro', PRO); endRound(...openRounds().map(x => x.id)); clearDraft(); store.del('parked'); _notify(); }
export function _reload() { PRO = loadPro(); _notify(); }

const listeners = new Set();
export function lastPlay(sid) { for (let i = PRO.hist.length - 1; i >= 0; i--) if (PRO.hist[i].sid === sid) return PRO.hist[i]; return null; }
// Your best round at a company: no auto-fail beats an auto-fail, then the higher average, then the later round. The city,
// the town's mood and the company lists read this, so a weaker replay never undoes a business you fixed.
export function bestPlay(sid) {
  let best = null;
  for (const h of PRO.hist) {
    if (!h || h.sid !== sid) continue;
    if (!best || (!h.af && best.af) || (!!h.af === !!best.af && (+h.avg || 0) >= (+best.avg || 0))) best = h;
  }
  return best;
}
// Have you closed a round here before? The debrief shows every fact, the strong question path and a 4's cards, so a
// replay tests memory more than skill: it still counts for your history and practice, but not for the tier.
export const seenBefore = sid => PRO.hist.some(h => h && h.sid === sid);
function isoWeek(d = new Date()) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y0) / 86400000 + 1) / 7); }
// The highest tier whose doors are open: yours, or, once you've been to every company there, the next tier up that has
// one you haven't. Only a first visit can promote you, so there always has to be a new door to walk through.
export function openTier() {
  const t0 = PRO.tier || FLOOR, seen = new Set(PRO.hist.map(h => h && h.sid));
  for (let t = t0; t <= 5; t++) if (index.scenarios.some(s => !s.sample && s.tier === t && !seen.has(s.id))) return t;
  return 5; // been everywhere: nothing left to lock
}
export function isUnlocked(s) { return s.tier <= openTier() || !!s.sample || !!SET.practiceAll; }
// The company of the week: the play-first company until the first round. After that, a lab pick (Anthropic or OpenAI,
// whichever he has played fewer rounds of before this week; ties alternate by week), then within that lab the
// unlocked company played least before this week, longest ago first, ties rotating by week. Only rounds before this
// week's Monday count, so playing this week's company doesn't move the pick until next Monday.
const dayNum = s => { const [y, m, d] = String(s).split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };
export function weekMonday(now = new Date()) { const n = dayNum(today(now)); const dow = (new Date(n * 86400000).getUTCDay() + 6) % 7; return n - dow; }
export function weeklyId(now = new Date()) {
  if (!PRO.hist.length) return index.play_first;
  const open = index.scenarios.filter(s => isUnlocked(s) && !s.sample);
  if (!open.length) return index.play_first;
  const wk = isoWeek(now), mon = weekMonday(now);
  const before = PRO.hist.filter(h => h && h.date && dayNum(h.date) < mon);
  const lab = id => (index.scenarios.find(s => s.id === id) || {}).flavor;
  const nA = before.filter(h => lab(h.sid) === 'anthropic').length, nO = before.filter(h => lab(h.sid) === 'openai').length;
  const want = nA < nO ? 'anthropic' : nO < nA ? 'openai' : (wk % 2 ? 'openai' : 'anthropic');
  const pool = open.filter(s => s.flavor === want);
  const cands = (pool.length ? pool : open).map(s => s.id).sort();
  const plays = id => before.filter(h => h.sid === id).length;
  const lastAt = id => { for (let i = before.length - 1; i >= 0; i--) if (before[i].sid === id) return i; return -1; };
  const rot = id => (cands.indexOf(id) - wk % cands.length + cands.length) % cands.length;
  cands.sort((a, b) => plays(a) - plays(b) || lastAt(a) - lastAt(b) || rot(a) - rot(b));
  return cands[0];
}
export function listCompanies(now) {
  const w = weeklyId(now), under = new Map(openRounds().filter(x => !x.round.guided).map(x => [x.round.sid, x.round.scr]));
  return index.scenarios.map(s => {
    const h = bestPlay(s.id), l = lastPlay(s.id);
    return { id: s.id, company: s.company, title: s.title, vertical: s.vertical, tier: s.tier, unlocked: isUnlocked(s),
      verdict: h ? h.verdict : null, last: l ? l.verdict : null, plays: PRO.hist.filter(x => x && x.sid === s.id).length, weekly: s.id === w, open: under.get(s.id) || null, sample: !!s.sample };
  });
}
export function onProgress(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function _notify() { const l = listCompanies(); for (const fn of listeners) { try { fn(l); } catch (e) { console.error(e); } } }

// Record a closed round and move the tier.
// Up: two rounds of 3.25+ with no auto-fail, on different days, at or above your tier, at companies whose answers you
// hadn't seen yet (your first round there). Down: two rounds below 2.75 in a row at or below your tier, again first
// rounds only. A stretch round above your tier can promote you but never counts toward a demotion, and a replay never
// moves the tier either way. The tier never drops below the lowest one with companies (FLOOR). Eval-statistics evidence comes from the round's evals score, never from the one ship pick.
export function recordRound(sc, R, extra = {}) {
  const r = R.res, d = extra.date || today();
  const awardId = R.awardId;
  if (awardId && PRO.hist.some(h => h?.awardId === awardId)) return 'duplicate';
  const before = { tier: PRO.tier, up: [...PRO.up], down: PRO.down };
  const rep = seenBefore(sc.id);
  const weak = Object.assign({}, r.weak); if (weak.stats == null) delete weak.stats;
  PRO.hist.push(Object.assign({ ...(awardId ? { awardId } : {}), sid: sc.id, name: sc.company, tier: sc.tier, date: d, verdict: r.verdict, avg: r.avg, fin: r.fin,
    weak, self: R.self, take: R.take, af: r.af.length,
    mode: R.mode, judged: r.judged, at: extra.at || Date.now(), dbf: debriefSnapshot(sc, R) }, rep ? { rep: true } : {}));
  let moved = '';
  PRO.up = PRO.up || []; PRO.down = PRO.down || 0;
  if (!rep) {
    if (r.avg >= 3.25 && !r.af.length && sc.tier >= PRO.tier) { if (!PRO.up.includes(d)) PRO.up.push(d); }
    if (r.avg >= 2.75) PRO.down = 0;
    else if (sc.tier <= PRO.tier) PRO.down++;
  }
  if (PRO.up.length >= 2 && PRO.tier < 5) { PRO.tier++; PRO.up = []; PRO.down = 0; moved = 'up'; }
  else if (PRO.down >= 2 && PRO.tier > FLOOR) { PRO.tier--; PRO.up = []; PRO.down = 0; moved = 'down'; }
  // Do not notify badge, wardrobe or team listeners until the history write
  // succeeds. A retry must see the original streak and tier.
  if (!store.set('pro', PRO)) {
    PRO.hist.pop(); Object.assign(PRO, before);
    return 'failed';
  }
  _notify();
  return moved;
}
// What the history screen needs to show a past debrief without the round: gaps, auto-fails, missed facts, cards.
export function debriefSnapshot(sc, R) {
  const r = R.res || {}, cut = (s, n) => String(s || '').slice(0, n);
  const facts = (sc.facts || []);
  return {
    gap: Object.fromEntries(Object.entries(r.gap || {}).map(([k, v]) => [k, cut(v, 400)])),
    afs: (r.af || []).map(x => cut(x, 300)), flags: (r.flags || []).map(x => cut(x, 200)),
    found: facts.filter(f => (R.found || []).includes(f.id)).length, facts: facts.length,
    missed: facts.filter(f => (f.kind === 'critical' || f.kind === 'trap') && !(R.found || []).includes(f.id)).map(f => cut(f.short, 300)).slice(0, 8),
    q: (R.log || []).filter(l => l.q && !l.free).length, curve: !!R.curve,
    ship: R.ship === null || R.ship === undefined || !sc.ship ? null : R.ship === sc.ship.correct,
    problem: cut(R.problem && R.problem.problem, 600), metric: cut(R.problem && R.problem.metric, 300),
    pn: cut(r.problem_note, 400), xn: cut(r.exec_note, 400),
    ...(R.d2 && R.d2.done ? { d2: { k: cut(R.d2.k, 12), b: R.d2.before, a: R.d2.after } } : {}),
  };
}
// A closed round read further: what the player added since goes on the same line. The scores, the tier and the date never move.
export function amendRound(sc, R) {
  const h = R && R.awardId && PRO.hist.find(x => x && x.awardId === R.awardId); if (!h) return false;
  const s = debriefSnapshot(sc, R), was = { take: h.take, dbf: h.dbf };
  h.take = R.take || ''; h.dbf = { ...(h.dbf || s), ship: s.ship, ...(s.d2 ? { d2: s.d2 } : {}) };
  if (store.set('pro', PRO)) return true; Object.assign(h, was); return false;
}
export const selfGradeDue = () => PRO.hist.length % 10 === 0;
