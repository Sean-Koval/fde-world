// Players made of rules, for the tests: do you have to read what the customer told you to win a voyage? A careful reader should
// come home with three stars; every shortcut should come home with one, or none. Not used by the game itself.
import { makeVoyage, bestPlan, bringNews, sail, judge, locked, crateIn, mustSail, cutVoyage } from './docks-plan.js';
import { rng, shuffled, subSeed } from './side.js';

const FANCY = /model|agent|assistant|automat|dashboard|portal|chat|voice|fine-tun|train|every |all |live |app\b|predict/i;
// Long chains first, what each crate needs before it. What a careful person does with a pencil, not a search.
export function byChain(v, ids) {
  const has = id => ids.includes(id), c = id => crateIn(v, id), pre = id => ['after', 'redo', 'harm'].flatMap(k => Object.keys(c(id)[k])).filter(has);
  const memo = {}, tail = id => memo[id] ??= c(id).days + Math.max(0, ...ids.filter(x => pre(x).includes(id)).map(tail));
  const left = ids.slice(), out = [];
  while (left.length) { const ok = left.filter(id => pre(id).every(x => !left.includes(x))); const [n] = (ok.length ? ok : left).sort((a, b) => tail(b) - tail(a) || (c(a).who === 'wait' ? -1 : 0)); out.push(n); left.splice(left.indexOf(n), 1); }
  return out;
}
const truth = v => Object.fromEntries(v.crates.map(c => [c.id, c.bin === 'opt' ? 'later' : c.bin]));
const base = v => Object.fromEntries(v.crates.map(c => { const b = v.p.crates.find(x => x.id === c.id)?.bin || 'later'; return [c.id, b === 'opt' ? 'later' : b]; }));
const nows = b => Object.keys(b).filter(id => b[id] === 'now');

export const BOTS = {
  // reads the notes, asks the questions that matter, orders by the longest chain, plans again when the news comes
  strong: { plan: v => { const bins = truth(v); return { bins, order: byChain(v, nows(bins)) }; }, news: (v, state, was) => {
    const under = locked(state), bins = truth(v); for (const id of under) bins[id] = 'now';
    return { bins, order: [...under, ...byChain(v, nows(bins)).filter(id => !under.includes(id))] }; } },
  // sorts every crate right, then ships them in whatever order they stood on the dock
  sorter: { plan: v => { const bins = truth(v); return { bins, order: v.crates.map(c => c.id).filter(id => bins[id] === 'now') }; } },
  // sorts every crate right and respects what comes first, but leaves the slow waits until they are needed
  latewaits: { plan: v => { const bins = truth(v), ids = nows(bins), left = ids.slice(), out = []; const pre = id => ['after', 'redo', 'harm'].flatMap(k => Object.keys(crateIn(v, id)[k])).filter(x => ids.includes(x));
    while (left.length) { const ok = left.filter(id => pre(id).every(x => !left.includes(x))); const n = ok.sort((a, b) => (crateIn(v, a).who === 'wait') - (crateIn(v, b).who === 'wait'))[0] || left[0]; out.push(n); left.splice(left.indexOf(n), 1); } return { bins, order: out }; } },
  // plays the same job again exactly as the last round's answer said
  copier: { plan: (v, r) => { const old = makeVoyage(v.id, Math.floor(r() * 1e9)); const t = truth(old), bins = Object.fromEntries(v.crates.map(c => [c.id, t[c.id] || 'later'])); return { bins, order: bestPlan(old).order.filter(id => bins[id] === 'now') }; } },
  // loads what comes first until the ship looks full
  tapper: { plan: v => { const ids = v.crates.map(c => c.id), n = mustSail(v).length; return { bins: Object.fromEntries(ids.map((id, i) => [id, i < n ? 'now' : 'later'])), order: ids.slice(0, n) }; } },
  everything: { plan: v => { const ids = v.crates.map(c => c.id); return { bins: Object.fromEntries(ids.map(id => [id, 'now'])), order: ids }; } },
  random: { plan: (v, r) => { const bins = Object.fromEntries(v.crates.map(c => [c.id, ['now', 'later', 'blocked'][Math.floor(r() * 3)]])); return { bins, order: shuffled(r, nows(bins)) }; } },
  // leaves behind whatever sounds clever
  plain: { plan: v => { const bins = Object.fromEntries(v.crates.map(c => [c.id, FANCY.test(c.label) ? 'later' : 'now'])); return { bins, order: nows(bins) }; } },
  // knows these jobs well and never reads the customer's notes
  veteran: { plan: v => { const bins = base(v); return { bins, order: byChain(v, nows(bins)) }; } },
};
export function playBot(name, jobId, seed, opts) {
  const bot = BOTS[name], r = rng(subSeed(seed, 41)); let v = makeVoyage(jobId, seed, opts);
  // the big crate: read the note, or guess, or cut it as last time, or never. how: 'need' | 'guess' | 'last' | 'layers' | 'whole'
  if (v.big) { const h = opts.how ?? 'need', k = h === 'need' ? v.big.need : h === 'guess' ? (r() < 0.5 ? 0 : 1) : h === 'last' ? makeVoyage(jobId, Math.floor(r() * 1e9), opts).big.need : h; v = cutVoyage(v, k); }
  let { bins, order } = bot.plan(v, r), early = {};
  if (opts?.lazy && bins.rest === 'now') { bins.rest = 'later'; order = order.filter(id => id !== 'rest'); }   // believes the cut was right
  if (!v.change) return judge(v, bins, sail(v, order));
  const at = sail(v, order, { until: v.newsDay });
  for (const id of locked(at)) early[id] = crateIn(v, id).bin;
  v = bringNews(v, at);
  if (bot.news) ({ bins, order } = bot.news(v, at, bins));
  else for (const c of v.crates) if (!bins[c.id]) bins[c.id] = 'later';
  return judge(v, bins, sail(v, order, { from: at }), early);
}
