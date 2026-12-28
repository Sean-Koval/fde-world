// After a voyage at the Docks: which days bought nothing, and what a stronger split would have changed. Every number here comes from
// sailing the same voyage again with one more thing put right, so it is true for the plan the player made. Pure: no DOM, no save.
import { plural } from './side.js';
import { sail, judge, locked, bestPlan, crateIn, cutVoyage, cutRight, wayDays, REST } from './docks-plan.js';

/* ---------- days that bought nothing ---------- */
// Up to day `until`: { snag, twice, cut, extra, total }. early: crates that were right when they set off, before the news.
export function lostDays(v, S, until = 1e9, early = {}) {
  const out = { snag: 0, twice: 0, cut: 0, extra: 0 }, D = v.big && !cutRight(v) ? wayDays(v) : null;
  for (const it of S.items) {
    const n = Math.min(it.end, until) - it.start; if (n <= 0 || it.lane === 'wait') continue;
    if (!it.id) { out.snag += n; continue; }
    const c = crateIn(v, it.id), once = it.redo ? Math.min(n, it.redo) : n; if (!c) continue;
    out.twice += n - once;
    if (D && c.id === (v.big.how === 'whole' ? v.big.id : REST)) out.cut += v.big.how === 'whole' ? Math.max(0, once - D.slice) : Math.min(once, D.all - D.slice);
    else if (!['now', 'opt'].includes(early[c.id] || c.bin)) out.extra += once;
  }
  return { ...out, total: out.snag + out.twice + out.cut + out.extra };
}
export const LOST = { cut: 'cut too big', extra: 'not needed yet', twice: 'done twice', snag: 'found out too late' };
export const lostLine = l => Object.keys(LOST).filter(k => l[k]).map(k => ({ k, n: l[k], text: LOST[k] }));

/* ---------- a stronger split, one change at a time ---------- */
const weigh = o => o.end + 40 * (o.redo.length + o.harm.length + o.stuck.length) + 0.1 * o.snags;
// run: { v, bins, order, at, early }. Returns [{ you, better, from, to, stars }], each step on top of the one before it.
export function stronger(run, max = 5) {
  const { at = null, early = {} } = run, fixed = at ? locked(at) : [], n = fixed.length;
  const go = x => judge(x.v, x.bins, sail(x.v, x.order, { from: at }), early);
  let cur = { v: run.v, bins: { ...run.bins }, order: run.order.slice() }, o = go(cur), last = o.end; const steps = [];
  const take = (x, you, better) => { const w = go(x); steps.push({ you, better, from: last, to: w.end, stars: w.stars, works: w.working, mends: w.working && !o.working }); cur = x; o = w; last = w.end; };
  const L = id => crateIn(cur.v, id).label, without = (a, id) => a.filter(x => x !== id);
  const spots = (order, id) => { const rest = without(order, id), out = []; for (let k = n; k <= rest.length; k++) out.push([...rest.slice(0, k), id, ...rest.slice(k)]); return out; };
  const bestOf = (x, orders) => orders.map(order => ({ ...x, order })).map(y => ({ y, w: weigh(go(y)) })).sort((a, b) => a.w - b.w)[0];
  // 1. the cut
  if (cur.v.big && !cutRight(cur.v) && ![cur.v.big.id, REST].some(id => fixed.includes(id))) {
    const how = cur.v.big.how, v = cutVoyage(cur.v, cur.v.big.need), D = wayDays(v), id = v.big.id, bins = { ...cur.bins, [REST]: 'later' }; let order = without(cur.order, REST);
    if (bins[id] === 'now') take({ v, bins, order }, how === 'whole' ? `You sailed "${L(id)}" as one crate, ${plural(D.all, 'day')} of work.` : how === 'layers' ? `You cut "${crateIn(cutVoyage(v, 'whole'), id).label}" into layers, so both halves had to be built first.` : `You sent "${L(id)}" first.`,
      `Cut out "${crateIn(v, id).label}", ${plural(D.slice, 'day')}, and leave the rest ashore. ${crateIn(v, id).text}`);
    else { cur = { v, bins, order }; o = go(cur); }
  }
  // 2. what the release can't work without
  for (const w of o.wrong.filter(x => x.want === 'now' && !fixed.includes(x.id))) {
    const x = { ...cur, bins: { ...cur.bins, [w.id]: 'now' } }, b = bestOf(x, spots(cur.order, w.id));
    take(b.y, `You left "${L(w.id)}" ${w.got === 'blocked' ? 'as blocked' : 'for later'}.`, `Take it along, as number ${b.y.order.indexOf(w.id) + 1}. ${w.why}`);
  }
  // 3. what it works without, the dearest first
  const spare = o.wrong.filter(x => x.got === 'now' && !fixed.includes(x.id)).map(w => ({ w, end: weigh(go({ ...cur, order: without(cur.order, w.id) })) })).sort((a, b) => a.end - b.end);
  for (const { w } of spare) take({ ...cur, bins: { ...cur.bins, [w.id]: w.want }, order: without(cur.order, w.id) }, `You took "${L(w.id)}" along, ${plural(crateIn(cur.v, w.id).days, 'day')}.`, `${w.want === 'blocked' ? 'Leave it until somebody says yes.' : 'Leave it for later.'} ${w.why}`);
  // 4. the order: the one move that helps most, then the next
  for (let k = 0; k < 6 && o.stars < 3; k++) {
    const was = weigh(o), all = cur.order.slice(n).map(id => ({ id, ...bestOf(cur, spots(cur.order, id)) })).sort((a, b) => a.w - b.w)[0];
    if (!all || all.w > was - 0.05) break;
    const i = cur.order.indexOf(all.id), j = all.y.order.indexOf(all.id), c = crateIn(cur.v, all.id), s = go(all.y), left = new Set([...s.redo, ...s.harm].map(x => x.id + x.on)), gone = [...o.redo, ...o.harm].filter(x => !left.has(x.id + x.on)), hit = gone.find(x => x.id === all.id || x.on === all.id);
    if (!gone.length && s.end === o.end) { cur = all.y; o = s; continue; }   // it only clears the way for the next move
    take(all.y, `You put "${c.label}" at number ${i + 1}.`, `Make it number ${j + 1}. ${hit ? hit.why : j < i ? (c.who === 'wait' ? 'The wait runs by itself while your crew works, so ask on the first days.' : 'Other crates were standing still until it was done.') : 'It had days to spare, and others were waiting behind it.'}`);
  }
  // moving one crate at a time isn't always enough: then the whole row, in an order that works
  if (o.stars < 3 && o.working) {
    const order = [...cur.order.slice(0, n), ...bestPlan(cur.v, { from: at, ids: cur.order }).order.filter(id => !fixed.includes(id))], x = { ...cur, order };
    if (weigh(go(x)) < weigh(o) - 0.05) take(x, 'The order still had crates waiting for one another.', `This row works: ${order.map(id => crateIn(cur.v, id).short).join(', ')}.`);
  }
  return { steps: steps.slice(0, max), more: Math.max(0, steps.length - max), end: o.end, stars: o.stars };
}
