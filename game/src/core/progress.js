// Progress: tier ladder, round history, the company list for the city. Contract API (docs/ARCHITECTURE.md):
// listCompanies() -> [{id, company, title, vertical, tier, unlocked, verdict|null, weekly, sample}], onProgress(fn).
import index from '../data/index.json';
import { store, migrateV1 } from './storage.js';
import { SET, reloadSettings } from './settings.js';
import { today } from './text.js';

migrateV1();
reloadSettings();
export const TIERS = ['Guided', 'Practice', 'Interview', 'Senior', 'Staff'];
export let PRO = loadPro();
export function loadPro() { return Object.assign({ tier: 2, hist: [], seen: false, up: [], down: 0 }, store.get('pro', {})); }
export function savePro() { store.set('pro', PRO); _notify(); }
export function resetProgress() { PRO = { tier: 2, hist: [], seen: false, up: [], down: 0 }; store.set('pro', PRO); store.del('round'); _notify(); }
export function _reload() { PRO = loadPro(); _notify(); }

const listeners = new Set();
export function lastPlay(sid) { for (let i = PRO.hist.length - 1; i >= 0; i--) if (PRO.hist[i].sid === sid) return PRO.hist[i]; return null; }
function isoWeek(d = new Date()) { const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); const day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y0) / 86400000 + 1) / 7); }
export function isUnlocked(s) { return s.tier <= (PRO.tier || 2) || !!s.sample || !!SET.practiceAll; }
// The company of the week: the play-first company until the first round, then a weekly rotation over unlocked ones.
export function weeklyId() {
  if (!PRO.hist.length) return index.play_first;
  const open = index.scenarios.filter(isUnlocked).map(s => s.id).sort();
  return open.length ? open[isoWeek() % open.length] : index.play_first;
}
export function listCompanies() {
  const w = weeklyId();
  return index.scenarios.map(s => {
    const h = lastPlay(s.id);
    return { id: s.id, company: s.company, title: s.title, vertical: s.vertical, tier: s.tier, unlocked: isUnlocked(s),
      verdict: h ? h.verdict : null, weekly: s.id === w, sample: !!s.sample };
  });
}
export function onProgress(fn) { listeners.add(fn); return () => listeners.delete(fn); }
export function _notify() { const l = listCompanies(); for (const fn of listeners) { try { fn(l); } catch (e) { console.error(e); } } }

// Record a closed round and move the tier: up after two rounds of 3.25+ with no auto-fail on different days at or
// above the current tier; down after two rounds below 2.75 in a row. Practice rounds (above the tier) still count.
export function recordRound(sc, R, extra = {}) {
  const r = R.res, d = extra.date || today();
  PRO.hist.push({ sid: sc.id, name: sc.company, tier: sc.tier, date: d, verdict: r.verdict, avg: r.avg, fin: r.fin,
    weak: Object.assign({}, r.weak, { stats: R.ship === sc.ship.correct ? 4 : 1 }), self: R.self, take: R.take, af: r.af.length,
    mode: R.mode, judged: r.judged });
  let moved = '';
  PRO.up = PRO.up || []; PRO.down = PRO.down || 0;
  if (r.avg >= 3.25 && !r.af.length && sc.tier >= PRO.tier) { if (!PRO.up.includes(d)) PRO.up.push(d); }
  PRO.down = r.avg < 2.75 ? PRO.down + 1 : 0;
  if (PRO.up.length >= 2 && PRO.tier < 5) { PRO.tier++; PRO.up = []; PRO.down = 0; moved = 'up'; }
  else if (PRO.down >= 2 && PRO.tier > 1) { PRO.tier--; PRO.up = []; PRO.down = 0; moved = 'down'; }
  savePro();
  return moved;
}
export const selfGradeDue = () => PRO.hist.length % 10 === 0;
