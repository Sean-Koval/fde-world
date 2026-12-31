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
// Which cards a surprise really stops, against the ones the player stamped. Two rules read them: steps.news names the
// kind of card this news stops (and what spares one), and curveball.blocked_re names a way round the news that it rules
// out. Both go by wording, so only a card they surely know is held against the player: a stamp on any other card may
// well be right, and nothing says otherwise. Stamping every card there is says nothing about which one, so it earns 0.6. Some news stops no card at all, it only adds work.
export function stopsCard(sc, t) {
  const s = String(t || '').trim(), n = (sc.steps && sc.steps.news) || {}, b = (sc.curveball || {}).blocked_re;
  return !!s && ((!!n.stops_re && rx(n.stops_re).test(s) && !(n.spare_re && rx(n.spare_re).test(s))) || (!!b && rx(b).test(s)));
}
export function readHit(sc, R, w) {
  if (!R.curve || !sc.curveball) return null;
  const was = (R.planBefore || R.plan).parts, cards = was.map((t, k) => (String(t || '').trim() ? k : -1)).filter(k => k >= 0), real = cards.filter(k => stopsCard(sc, was[k])), hit = w.plan.hit || [], b = sc.curveball.blocked_re;
  const now = b ? R.plan.parts.filter((t, k) => R.plan.st[k] === 'Now' && String(t || '').trim() && rx(b).test(t)).length : 0;
  const all = cards.length > 1 && cards.every(k => hit.includes(k)), right = all && real.length < cards.length ? 0.6 : real.length ? real.filter(k => hit.includes(k)).length / real.length : 1;
  const moved = JSON.stringify([R.plan.parts, R.plan.st, R.plan.slice]) !== JSON.stringify([(R.planBefore || {}).parts, (R.planBefore || {}).st, (R.planBefore || {}).slice]);
  return { real, all: all && real.length < cards.length, right, still: now, moved, score: now ? 0 : 0.5 * right + 0.5 * (moved || !real.length ? 1 : 0.2) };
}
