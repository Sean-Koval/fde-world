// What a plan on the board means: does the first slice fit, what is it waiting for, where does it sit in the customer's
// work, and which cards did the surprise stop. Plain arithmetic on the player's own choices. No DOM.
import { rx } from '../text.js';

export const ROOM = 10; // days of work two people get done in the first two weeks, meetings and all
export const SIZES = [[1, 'S', 'A day'], [3, 'M', 'About three days'], [5, 'L', 'A week']];
export const todayOf = sc => (sc.steps && sc.steps.today) || [];
// The customer's work as the player can see it: a hidden step is a gap, a note shows once they found out.
export const todaySeen = (sc, R) => todayOf(sc).map(t => { const known = !t.fact || (R.found || []).includes(t.fact) || (R.found || []).includes(t.fact + '+'); return { id: t.id, who: t.who, t: t.hide && !known ? '' : t.t, note: known && t.note ? t.note : '' }; });
export function planLoad(R, w) {
  const pl = R.plan, on = pl.parts.map((t, k) => ({ k, t: String(t || '').trim(), st: pl.st[k], size: w.plan.size[k] || null, wait: w.plan.wait[k] || '' })).filter(x => x.t), now = on.filter(x => x.st === 'Now');
  const days = now.reduce((a, x) => a + (x.size || 0), 0), unsized = now.filter(x => !x.size).length;
  const stuck = now.filter(x => /^part:/.test(x.wait)).map(x => ({ k: x.k, on: +x.wait.slice(5) })).filter(x => { const o = on.find(y => y.k === x.on); return !o || o.st !== 'Now'; });
  const people = [...new Set(now.map(x => x.wait).filter(x => x && !/^part:/.test(x)))];
  return { on, now, days, unsized, over: Math.max(0, days - ROOM), stuck, people, week: days ? Math.max(1, Math.ceil(days / (ROOM / 2))) : null };
}
// The span of the customer's work the first slice covers: [ids] from from to to.
export function span(sc, w) { const T = todayOf(sc).map(t => t.id), a = T.indexOf(w.plan.from), b = T.indexOf(w.plan.to); return a < 0 || b < 0 ? [] : T.slice(Math.min(a, b), Math.max(a, b) + 1); }
export function readSlice(sc, w) {
  const s = span(sc, w), k = sc.steps && sc.steps.slice; if (!k || !s.length) return null;
  const core = k.core.filter(x => s.includes(x)).length / k.core.length, out = s.filter(x => !k.core.includes(x) && !(k.ok || []).includes(x)).length;
  return Math.max(0, core - 0.35 * out);
}
// Which cards a surprise really stops, by the scenario's own rule, against the ones the player stamped.
export function readHit(sc, R, w) {
  if (!R.curve || !sc.curveball || !sc.curveball.blocked_re) return null;
  const was = (R.planBefore || R.plan).parts, re = rx(sc.curveball.blocked_re), real = was.map((t, k) => (String(t || '').trim() && re.test(t) ? k : -1)).filter(k => k >= 0), hit = w.plan.hit || [];
  const now = R.plan.parts.filter((t, k) => R.plan.st[k] === 'Now' && String(t || '').trim() && re.test(t)).length;
  const right = real.length ? real.filter(k => hit.includes(k)).length / real.length : hit.length ? 0.6 : 1; // nothing on this plan was stopped: saying so is right
  const moved = JSON.stringify([R.plan.parts, R.plan.st, R.plan.slice]) !== JSON.stringify([(R.planBefore || {}).parts, (R.planBefore || {}).st, (R.planBefore || {}).slice]);
  return { real, right, still: now, moved, score: now ? 0 : 0.5 * right + 0.5 * (moved || !real.length ? 1 : 0.2) };
}
