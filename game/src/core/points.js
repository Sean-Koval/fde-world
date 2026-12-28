// Team board points (no UI). Points reward the quality of a round, not how many rounds or how fast:
// - Each company counts once: your best round there. A worse replay never lowers it; a better one replaces it.
// - Round points = 100 x q^2 x tier weight, where q = (average - 1) / 3 on the 1-4 debrief scale. Squaring makes the
//   top of the scale worth far more: 4.0 -> 100, 3.5 -> 69, 3.25 -> 56 (Hire), 2.75 -> 34, 2.0 -> 11 (tier 3 weights).
// - Tier weights: T1 0.6, T2 0.8, T3 1.0, T4 1.25, T5 1.5. A round with an auto-fail scores half.
// - Drills: for each of the four kinds, the mean of your last three drills, 0 to 25 points (a 1-4 score mapped
//   linearly). Doing more drills never adds more than 25 a kind; only getting them right does.
// - Rounds and drills loaded from an imported save file don't score: only play on a device counts.
// - Ties: the higher average over your counted rounds ranks first, then whoever reached the total first.
// - This week: the same rules over rounds and drills dated this week (Monday to Sunday).
import index from '../data/index.json';
import { today } from './text.js';
import { cleanName, cleanLook } from './profile.js';
import { DRILL_KINDS } from './drills.js';
import { listCompanies } from './progress.js';

export const TIER_W = [0, 0.6, 0.8, 1, 1.25, 1.5];
export const DRILL_MAX = 25;
export const DRILL_IDS = ['judge', 'stats', 'injection', 'framing'];
const clamp = (v, lo, hi, d = lo) => { v = Number(v); return Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : d; };
const tierOf = sid => { const s = index.scenarios.find(x => x.id === sid); return s ? s.tier : null; };

export function quality(avg) { const q = clamp((Number(avg) - 1) / 3, 0, 1, 0); return q * q; }
export function roundPoints(h) {
  if (!h || !Number.isFinite(+h.avg)) return 0;
  const t = clamp(tierOf(h.sid) || h.tier, 1, 5, 2) | 0;
  let p = 100 * quality(h.avg) * TIER_W[t];
  if (+h.af > 0) p *= 0.5;
  return Math.round(p);
}
export function drillPoints(list) {
  const last = (list || []).slice(-3); if (!last.length) return 0;
  const mean = last.reduce((s, d) => s + clamp(d.score, 1, 4, 1), 0) / last.length;
  return Math.round(DRILL_MAX * (mean - 1) / 3);
}
// Monday of the week a YYYY-MM-DD date falls in, as YYYY-MM-DD.
export function weekKey(d = today()) {
  const [y, m, dd] = String(d).split('-').map(Number); const t = Date.UTC(y, m - 1, dd);
  if (!Number.isFinite(t)) return '';
  const dow = (new Date(t).getUTCDay() + 6) % 7;
  return new Date(t - dow * 86400000).toISOString().slice(0, 10);
}

function bestByCompany(hist) {
  const best = new Map();
  for (const h of hist) {
    if (!h || h.imp || typeof h.sid !== 'string') continue;
    const pts = roundPoints(h), cur = best.get(h.sid);
    if (!cur || pts > cur.pts || (pts === cur.pts && +h.avg > cur.avg)) best.set(h.sid, { sid: h.sid, name: String(h.name || '').slice(0, 80), tier: clamp(tierOf(h.sid) || h.tier, 1, 5, 2) | 0, pts, avg: Math.round(clamp(h.avg, 0, 4, 0) * 100) / 100, verdict: String(h.verdict || '').slice(0, 30), af: +h.af > 0, at: clamp(h.at, 0, 1e15, 0) });
  }
  return best;
}
function drillsByKind(drills) {
  const out = {};
  for (const k of DRILL_IDS) out[k] = drillPoints((drills || []).filter(d => d && !d.imp && d.kind === k));
  return out;
}
const sum = o => Object.values(o).reduce((s, v) => s + v, 0);

// The board summary for this player. prev = their row as the board last had it (from another device, say): the best
// round per company and the best drill points per kind are kept from it when higher, so moving devices loses nothing.
export function computeBoard(hist = [], drills = [], now = today(), prev = null) {
  const best = bestByCompany(hist);
  const pr = prev ? cleanRow(prev) : null;
  if (pr) for (const b of pr.best) { const cur = best.get(b.sid); if (!cur || b.pts > cur.pts) best.set(b.sid, b); }
  const dr = drillsByKind(drills);
  if (pr) for (const k of DRILL_IDS) dr[k] = Math.max(dr[k], pr.dr[k] || 0);
  const list = [...best.values()].sort((a, b) => b.pts - a.pts || a.sid.localeCompare(b.sid));
  const rounds = list.reduce((s, b) => s + b.pts, 0), dpts = sum(dr);
  const qual = list.length ? Math.round(list.reduce((s, b) => s + b.avg, 0) / list.length * 100) / 100 : 0;
  const reachedAt = list.reduce((m, b) => Math.max(m, b.at || 0), 0);
  // this week
  const wk = weekKey(now), inWeek = d => d && weekKey(d) === wk;
  const wbest = bestByCompany(hist.filter(h => inWeek(h.date)));
  const wdr = drillsByKind((drills || []).filter(d => inWeek(d.date)));
  let week = [...wbest.values()].reduce((s, b) => s + b.pts, 0) + sum(wdr);
  const wq = wbest.size ? [...wbest.values()].reduce((s, b) => s + b.avg, 0) / wbest.size : 0;
  let wqual = Math.round(wq * 100) / 100;
  if (pr && pr.weekKey === wk && pr.week > week) { week = pr.week; wqual = pr.wqual; }
  return {
    total: rounds + dpts, rounds, drills: dpts, dr, best: list, qual, reachedAt, week, wqual, weekKey: wk,
    n: { companies: list.length, rounds: hist.filter(h => h && !h.imp).length, drills: (drills || []).filter(d => d && !d.imp).length },
  };
}

// What would add the most to your points: a Hire at a company that is open to you, or a drill kind done well. Each says what it
// takes, and how much it adds over what that company or drill has already given.
export function nextGains(board, open = listCompanies().filter(c => c.unlocked && !c.sample), max = 3) {
  const best = new Map(board.best.map(b => [b.sid, b])), out = [];
  for (const c of open) {
    const had = best.get(c.id), add = roundPoints({ sid: c.id, avg: 3.25, tier: c.tier }) - (had ? had.pts : 0);
    if (add > 0) out.push({ kind: 'company', id: c.id, label: c.company, add, fresh: !had, why: `A Hire here, 3.25 of 4, at tier ${c.tier}. ${had ? `Your best so far is ${had.avg.toFixed(2)}.` : "You haven't been here yet."}` });
  }
  out.sort((a, b) => b.add - a.add || b.fresh - a.fresh || a.id.localeCompare(b.id));
  const dr = DRILL_KINDS.filter(k => DRILL_IDS.includes(k.id)).map(k => ({ k, add: DRILL_MAX - (board.dr[k.id] || 0) })).filter(x => x.add > 0).sort((a, b) => b.add - a.add)[0];
  const list = out.slice(0, dr ? max - 1 : max); if (dr) list.push({ kind: 'drill', id: dr.k.id, label: `Drill: ${dr.k.label}`, add: dr.add, why: 'Three clean tries. Five minutes each.' });
  return list;
}

// A board row as stored (players/<id>). Shared data is untrusted: every field is re-checked when read.
export function cleanRow(d) {
  const o = d && typeof d === 'object' ? d : {};
  const best = (Array.isArray(o.best) ? o.best : []).slice(0, 20).map(b => b && typeof b === 'object' && typeof b.sid === 'string' ? {
    sid: b.sid.slice(0, 60), name: String(b.name || '').slice(0, 80), tier: clamp(b.tier, 1, 5, 2) | 0, pts: clamp(b.pts, 0, 150, 0) | 0,
    avg: clamp(b.avg, 0, 4, 0), verdict: String(b.verdict || '').slice(0, 30), af: !!b.af, at: clamp(b.at, 0, 1e15, 0),
  } : null).filter(Boolean);
  const dr = {}; for (const k of DRILL_IDS) dr[k] = clamp(o.dr && o.dr[k], 0, DRILL_MAX, 0) | 0;
  const rounds = best.reduce((s, b) => s + b.pts, 0);
  return {
    name: cleanName(o.name) || 'FDE', look: cleanLook(o.look), title: String(o.title || '').slice(0, 30), tier: clamp(o.tier, 1, 5, 2) | 0,
    best, dr, total: rounds + sum(dr), rounds, drills: sum(dr), qual: clamp(o.qual, 0, 4, 0), reachedAt: clamp(o.reachedAt, 0, 1e15, 0),
    week: clamp(o.week, 0, 5000, 0) | 0, wqual: clamp(o.wqual, 0, 4, 0), weekKey: /^\d{4}-\d{2}-\d{2}$/.test(o.weekKey) ? o.weekKey : '',
    n: { companies: best.length, rounds: clamp(o.n && o.n.rounds, 0, 9999, 0) | 0, drills: clamp(o.n && o.n.drills, 0, 9999, 0) | 0 },
    at: clamp(o.at, 0, 1e15, 0),
  };
}
// The document this player writes: what the board needs and nothing else.
export function rowFor(profile, board, extra = {}) {
  return { v: 1, name: profile.name, look: cleanLook(profile.look), title: extra.title || '', tier: extra.tier || 2,
    best: board.best.map(b => ({ sid: b.sid, name: b.name, tier: b.tier, pts: b.pts, avg: b.avg, verdict: b.verdict, af: b.af, at: b.at })),
    dr: board.dr, qual: board.qual, reachedAt: board.reachedAt, week: board.week, wqual: board.wqual, weekKey: board.weekKey,
    n: { rounds: board.n.rounds, drills: board.n.drills } };
}

// Rank rows (already cleaned, each with an id). mode 'all' or 'week'. Equal points and equal average share a rank.
export function rankRows(rows, mode = 'all', now = today()) {
  const wk = weekKey(now);
  const pts = r => mode === 'week' ? (r.weekKey === wk ? r.week : 0) : r.total;
  const q = r => mode === 'week' ? (r.weekKey === wk ? r.wqual : 0) : r.qual;
  const list = rows.map(r => Object.assign({}, r, { pts: pts(r), q: q(r) }))
    .filter(r => mode === 'all' || r.pts > 0)
    .sort((a, b) => b.pts - a.pts || b.q - a.q || (a.reachedAt || 9e15) - (b.reachedAt || 9e15) || a.name.localeCompare(b.name));
  let rank = 0, prev = null;
  list.forEach((r, i) => { if (!prev || r.pts !== prev.pts || r.q !== prev.q) rank = i + 1; r.rank = rank; prev = r; });
  return list;
}
