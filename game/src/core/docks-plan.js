// One voyage at the Decomposition Docks: a job and a seed become a set of crates, what the customer told you, a sailing
// day and (sometimes) news at sea. Then the plan is simulated day by day. Pure: no DOM, no saved state.
//
// Three lanes. Your crew does one thing at a time, and so do the customer's people. A request takes your crew one day
// to ask for, and then waits on its own while everybody else carries on. That is why the long waits go first.
//   after  the next crate in a lane stands idle until what it needs is done. If its own lane has to do that first, a day is
//          lost finding out ("snag"). If what it needs isn't aboard at all, the crate is stuck for good.
//   redo   started too early, the work is done twice.
//   harm   started too early, people used something nobody had checked.
// Redo and harm go by your numbers: a crate waits for what it should come after when you put that first, whoever does it.
// Put it behind, and the crate goes ahead without it.
// The big crate (opts.cut, words in docks-cuts.js): the job's own build is too much to sail whole, and the player cuts it. The slice this
// customer needs first takes the crate's usual days. Whole, by layers or the other slice, all of it has to be built before it works.
// The sailing day is the best plan anyone could make (searched below). Level 1 has no days to spare, because the
// chart there shows every wait and the day a plan ends. Where the chart hides the waits there is a day or two of slack.
import { JOBS } from './docks-jobs.js';
import { CUTS } from './docks-cuts.js';
import { rng, shuffled, pick, subSeed, defendSet } from './side.js';

export const BINS = ['now', 'blocked', 'later'];
export const RULES = [null,
  { facts: 2, hidden: 0, asks: 0, crates: 10, slack: 0, change: 0 },   // no days to spare: the chart shows the day a plan ends, so a bad order shows before it costs
  { facts: 3, hidden: 0, asks: 0, crates: 11, slack: 1, change: 0.35 },
  { facts: 3, hidden: 1, asks: 2, crates: 12, slack: 2, change: 1 },
  { facts: 4, hidden: 2, asks: 3, crates: 13, slack: 2, change: 1 },
];
export const jobById = id => JOBS.find(p => p.id === id) || null;
export const factOf = (p, id) => p.facts.find(f => f.id === id) || null;
const copy = c => ({ ...c, after: { ...c.after }, redo: { ...c.redo }, harm: { ...c.harm } });
const flips = f => Object.values(f.set).some(s => s.bin);
export const changeSet = (p, ch) => ch.set || factOf(p, ch.from).set;
// Which changes can land, given the facts that are already true.
const canChange = (p, ch, on) => !(ch.from && on.includes(ch.from)) && !(ch.not || []).some(id => on.includes(id)) && !(ch.needs || []).some(id => !on.includes(id));

/* ---------- one voyage ---------- */
// opts.change: true to force news at sea (a job you have already sailed clean gets it from level 1 on).
export function makeVoyage(jobId, seed, opts = {}) {
  const p = jobById(jobId); if (!p) return null;
  const R = RULES[p.level], r = rng(subSeed(seed, 3));
  const wants = R.change === 1 || !!opts.change || r() < R.change;
  let on = [], change = null;
  for (let tries = 0; tries < 60; tries++) {
    on = [];
    // at least two facts move a crate, so what you know about jobs in general is never enough
    const pool = shuffled(r, p.facts), order = [...pool.filter(flips).slice(0, 2), ...shuffled(r, pool.filter((f, i) => !pool.filter(flips).slice(0, 2).includes(f)))];
    for (const f of order) if (on.length < R.facts && !on.some(id => (f.not || []).includes(id) || (factOf(p, id).not || []).includes(f.id))) on.push(f.id);
    const cs = wants ? p.changes.filter(c => canChange(p, c, on)) : [];
    change = cs.length ? cs[Math.floor(r() * cs.length)] : null;
    if (on.length === R.facts && (!wants || change)) break;
  }
  const hidden = shuffled(r, on).slice(0, R.hidden);
  const all = new Map(p.crates.map(c => [c.id, copy(c)]));
  const apply = set => { for (const [id, s] of Object.entries(set)) { const c = all.get(id); if (s.bin) { c.bin = s.bin; c.text = s.why; c.moved = true; } if (s.days) c.days = s.days; } };
  on.forEach(id => apply(factOf(p, id).set));
  // Leave some spare crates off this voyage, so the dock looks different each time. Never one that matters here, and
  // always at least three that belong ashore.
  const changing = change ? Object.keys(changeSet(p, change)) : [];
  const keep = c => c.bin === 'now' || c.bin === 'opt' || c.moved;
  const spare = shuffled(r, [...all.values()].filter(c => !keep(c)));
  const room = Math.max(3, R.crates - [...all.values()].filter(keep).length);
  const off = new Set(spare.slice(room).map(c => c.id));
  const v = { p, id: p.id, level: p.level, seed, rules: R, facts: on, hidden, change, changed: false, news: null,
    crates: shuffled(r, [...all.values()].filter(c => !off.has(c.id))), extra: [...all.values()].filter(c => off.has(c.id) && changing.includes(c.id)) };
  // Questions: the ones that bring out a hidden fact, one that turns out quiet, and two that never matter.
  if (R.asks) {
    const quiet = shuffled(r, p.facts.filter(f => !on.includes(f.id) && !(change && change.from === f.id))).slice(0, 1);
    v.asks = shuffled(r, [...hidden.map(id => ({ f: id, q: factOf(p, id).q })), ...quiet.map(f => ({ f: f.id, q: f.q, quiet: true })), ...shuffled(r, p.chat).slice(0, 2).map(c => ({ q: c.q, says: c.says, idle: true }))]);
  } else v.asks = [];
  const B = opts.cut && CUTS[p.id];
  if (B) { const rb = rng(subSeed(seed, 23)), need = rb() < 0.5 ? 0 : 1; v.big = { id: B.crate, need, how: 'whole', base: copy(crateIn(v, B.crate)), ways: shuffled(rb, [0, 1, 'layers']), note: { who: B.slices[need].who, says: B.slices[need].says } }; v.crates = cutCrates(v, need);
    // at level 4 nobody tells you which part they need first: one question brings it out, and you may ask one more
    if (p.level >= 4) { v.big.ask = true; v.rules = { ...R, asks: R.asks + 1 }; v.asks.splice(Math.floor(rb() * (v.asks.length + 1)), 0, { q: CUT_Q, cut: true }); } }
  v.best = bestPlan(v).day;
  v.deadline = v.best + R.slack;
  v.newsDay = change ? Math.max(3, Math.round(v.deadline * 0.34)) : null;
  return v.big ? cutVoyage(v, 'whole') : v;
}
/* ---------- the big crate ---------- */
export const REST = 'rest';
export const wayDays = v => { const B = CUTS[v.p.id], d = v.big.base.days; return { slice: d, all: B.days, first: Math.ceil(B.days / 2) }; };
// What each cut makes: [{ short, label, days }], the part that goes first at the front.
export function wayParts(v, how) {
  const B = CUTS[v.p.id], D = wayDays(v), as = ([short, label], days) => ({ short, label, days });
  if (how === 'whole') return [as(B.whole, D.all)];
  if (how === 'layers') return [as(B.layers[0], D.first), as(B.layers[1], D.all - D.first)];
  return [as([B.slices[how].short, B.slices[how].label], D.slice), as(B.rest, D.all - D.slice)];
}
function cutCrates(v, how) {
  const { id, base, need } = v.big, B = CUTS[v.p.id], parts = wayParts(v, how), why = B.slices[need].why, out = [];
  for (const c of v.crates) {
    if (c.id === REST) continue;
    if (c.id !== id) { out.push(c); continue; }
    const core = { ...copy(base), ...parts[how === 'layers' ? 1 : 0], big: true };
    if (how === 'whole') { core.text = `Only a part of it has to work first. ${why}`; out.push(core); continue; }
    const rest = { ...copy(base), id: REST, ...parts[how === 'layers' ? 0 : 1], redo: {}, harm: {}, part: true };
    if (how === 'layers') { core.after[REST] = 'It is only one half. Nobody can use either half without the other.'; rest.text = 'One layer does nothing by itself, so this half has to sail too.'; rest.redo = { ...base.redo }; }
    else if (how === need) { core.text = why; rest.bin = 'later'; rest.text = `The first release works without it. ${why}`; rest.after = { ...base.after, [id]: 'It builds on the slice that goes first.' }; }
    else { core.text = 'Somebody can use it, but it isn\'t the part they need first.'; rest.text = `The part they need first is still in here. ${why}`; }
    out.push(core, rest);
  }
  return out;
}
// Cut the big crate another way: 0 or 1 for a slice, 'layers' or 'whole'. The sailing day doesn't move.
export const cutVoyage = (v, how) => (v.big ? { ...v, crates: cutCrates(v, how), big: { ...v.big, how } } : v);
export const wellCut = v => (v.big ? cutVoyage(v, v.big.need) : v);
export const cutRight = v => !v.big || v.big.how === v.big.need;
export const crateIn = (v, id) => v.crates.find(c => c.id === id) || null;
export const toldFacts = v => v.facts.filter(id => !v.hidden.includes(id)).map(id => factOf(v.p, id));
const CUT_Q = 'If only a part of it could be ready first, whose would it be?';
export function answerTo(v, k) { const a = v.asks[k]; if (!a) return null; if (a.cut) return { ...v.big.note, useful: true }; const f = a.f && factOf(v.p, a.f); return f ? { who: f.who, says: a.quiet ? f.quiet : f.says, useful: !a.quiet } : { who: 'Marlo, dock hand', says: a.says, useful: false }; }
export const binOf = c => c.bin;
export const mustSail = v => v.crates.filter(c => c.bin === 'now').map(c => c.id);
const live = (v, id) => { const c = crateIn(v, id); return !!c && (c.bin === 'now' || c.bin === 'opt'); };
// What a crate really waits for on this voyage: [{ on, why, kind }].
export function depsOf(v, id, aboard = null) {
  const c = crateIn(v, id), out = []; if (!c) return out;
  for (const kind of ['after', 'redo', 'harm']) for (const [on, why] of Object.entries(c[kind])) {
    const d = crateIn(v, on); if (!d) continue;
    if (d.bin === 'now' || (aboard && aboard.includes(on))) out.push({ on, why, kind });
  }
  return out;
}

/* ---------- the days ---------- */
const fresh = () => ({ day: 0, done: {}, items: [], log: [], stuck: [], redo: [], harm: [], snags: 0 });
export const cloneState = s => ({ ...s, done: { ...s.done }, items: s.items.map(x => ({ ...x })), log: s.log.slice(), stuck: s.stuck.slice(), redo: s.redo.slice(), harm: s.harm.slice() });
// Ids that can't move any more: done, or under way (a request that has been asked for is under way).
export const locked = s => [...new Set(s.items.filter(x => x.id).map(x => x.id))];

// Runs the plan (ids in the order you put them) from a state, up to but not including day `until`.
// quick: skip the words, for the search. sight: what the chart may use while you plan. 'aboard' knows only about crates you
// loaded (a missing one is yours to notice), 'none' lays the work end to end as if nothing ever had to wait.
export function sail(v, order, { from = null, until = 400, quick = false, sight = 'all' } = {}) {
  const S = from ? cloneState(from) : fresh(), byId = new Map(v.crates.map(c => [c.id, c]));
  const started = new Set(locked(S)), gone = new Set(S.stuck.map(x => x.id));
  const aboard = [...started, ...order.filter(id => !started.has(id))];
  const pos = new Map(aboard.map((id, i) => [id, i]));
  const q = { us: [], them: [] }, forced = new Set();
  for (const id of order) { const c = byId.get(id); if (c && !started.has(id) && !gone.has(id)) q[c.who === 'them' ? 'them' : 'us'].push(id); }
  const free = { us: 0, them: 0 };
  for (const it of S.items) if (it.lane !== 'wait') free[it.lane] = Math.max(free[it.lane], it.end);
  const say = quick ? () => {} : (e) => S.log.push(e);
  const finished = (id, day) => S.done[id] != null && S.done[id] <= day;
  const idle = quick ? null : { us: null, them: null };
  let t = S.day;
  for (; t < until; t++) {
    if (!quick) for (const it of S.items) if (it.end === t && !it.told && it.last) { it.told = true; say({ day: t, type: 'done', id: it.id }); }
    if (!q.us.length && !q.them.length && S.items.every(it => it.end <= t)) break;
    let moved = false;
    for (const lane of ['us', 'them']) {
      while (free[lane] <= t && q[lane].length) {
        const id = q[lane][0], c = byId.get(id);
        const need = sight === 'none' ? [] : Object.entries(c.after).filter(([on]) => { const d = byId.get(on); return d && (pos.has(on) || (sight === 'all' && d.bin === 'now')); });
        if (sight !== 'none' && !forced.has(id)) for (const k of ['redo', 'harm']) for (const [on, why] of Object.entries(c[k])) if (pos.has(on) && byId.has(on) && pos.get(on) < pos.get(id) && !gone.has(on)) need.push([on, why]);
        const lost = need.find(([on]) => !pos.has(on) || gone.has(on));
        if (lost) { // what it needs never came aboard
          q[lane].shift(); gone.add(id); S.stuck.push({ id, on: lost[0], why: lost[1], day: t });
          S.items.push({ id: null, crate: id, kind: 'stuck', lane, start: t, end: t + 1 }); free[lane] = t + 1; moved = true;
          say({ day: t, type: 'stuck', id, on: lost[0], why: lost[1] }); break;
        }
        const wait = need.find(([on]) => !finished(on, t));
        if (wait) {
          const at = q[lane].indexOf(wait[0]);
          if (at > 0) { // the same people have to do that first
            q[lane].splice(at, 1); q[lane].unshift(wait[0]); S.snags++;
            S.items.push({ id: null, crate: id, on: wait[0], kind: 'snag', lane, start: t, end: t + 1 }); free[lane] = t + 1; moved = true;
            say({ day: t, type: 'snag', id, on: wait[0], why: wait[1] }); break;
          }
          if (idle && (!idle[lane] || idle[lane].id !== id)) { idle[lane] = { id, on: wait[0], why: wait[1], day: t }; say({ day: t, type: 'idle', lane, id, on: wait[0], why: wait[1] }); }
          break;
        }
        // it can start
        q[lane].shift(); moved = true;
        let days = c.days, redo = null, harm = null;
        if (sight === 'all') for (const [on, why] of Object.entries(c.redo)) { const d = byId.get(on); if (d && d.bin === 'now' && aboard.includes(on) && !finished(on, t)) redo = { id, on, why, day: t }; }
        if (sight === 'all') for (const [on, why] of Object.entries(c.harm)) { const d = byId.get(on); if (d && (d.bin === 'now' || aboard.includes(on)) && !finished(on, t)) harm = { id, on, why, day: t }; }
        if (redo) { S.redo.push({ ...redo, days }); days *= 2; }
        if (harm) S.harm.push(harm);
        if (sight === 'all' && c.bin === 'blocked') S.harm.push({ id, on: null, why: c.text, day: t, stop: true });
        if (idle) idle[lane] = null;
        if (c.who === 'wait') {
          S.items.push({ id, kind: 'ask', lane, start: t, end: t + 1 }, { id, kind: 'wait', lane: 'wait', start: t + 1, end: t + 1 + days, last: true });
          free[lane] = t + 1; S.done[id] = t + 1 + days;
        } else { S.items.push({ id, kind: 'work', lane, start: t, end: t + days, last: true, redo: redo ? c.days : 0 }); free[lane] = t + days; S.done[id] = t + days; }
        say({ day: t, type: 'start', id, lane: c.who, days, redo, harm, stop: c.bin === 'blocked' });
      }
    }
    // Everybody waits for everybody: someone finds a crate that can start, and it costs a day.
    if (!moved && (q.us.length || q.them.length) && S.items.every(it => it.end <= t)) {
      let hit = null; const can = (id, on) => !byId.has(on) || !pos.has(on) || gone.has(on) || finished(on, t);
      for (const soft of [true, false]) for (const lane of ['us', 'them']) for (const id of q[lane]) if (!hit) { const c = byId.get(id); if ([...Object.keys(c.after), ...(soft ? [...Object.keys(c.redo), ...Object.keys(c.harm)] : [])].every(on => can(id, on))) { hit = { lane, id }; if (!soft) forced.add(id); } }
      if (!hit) { for (const lane of ['us', 'them']) for (const id of q[lane].splice(0)) { gone.add(id); S.stuck.push({ id, on: null, why: '', day: t }); } continue; }
      const L = q[hit.lane], head = L[0]; L.splice(L.indexOf(hit.id), 1); L.unshift(hit.id); S.snags++;
      S.items.push({ id: null, crate: head, on: hit.id, kind: 'snag', lane: hit.lane, start: t, end: t + 1 }); free[hit.lane] = t + 1;
      say({ day: t, type: 'snag', id: head, on: hit.id, why: '' });
    }
  }
  S.day = t;
  S.over = !q.us.length && !q.them.length && S.items.every(it => it.end <= t);
  S.end = S.items.reduce((m, it) => Math.max(m, it.end), 0);
  return S;
}

/* ---------- the best plan ---------- */
// A search, not a proof: longest-tail order first, then swaps from several starts. Seeded, so a voyage is always the same.
export function bestPlan(v, { from = null, ids = null } = {}) {
  const want = ids || mustSail(v);
  const byId = new Map(v.crates.map(c => [c.id, c])), started = from ? new Set(locked(from)) : new Set();
  const todo = want.filter(id => !started.has(id));
  const pre = id => { const c = byId.get(id); return [...Object.keys(c.after), ...Object.keys(c.redo), ...Object.keys(c.harm)].filter(on => want.includes(on)); };
  const tail = {}; const tailOf = id => { if (tail[id] != null) return tail[id]; tail[id] = 0; const c = byId.get(id); return (tail[id] = c.days + Math.max(0, ...want.filter(x => pre(x).includes(id)).map(tailOf))); };
  todo.forEach(tailOf);
  const topo = (rank) => { const left = todo.slice(), out = []; while (left.length) { const ok = left.filter(id => pre(id).every(on => !left.includes(on))); const pickFrom = ok.length ? ok : left; pickFrom.sort((a, b) => rank(b) - rank(a)); out.push(pickFrom[0]); left.splice(left.indexOf(pickFrom[0]), 1); } return out; };
  const cost = o => { const s = sail(v, o, { from, quick: true }); return s.end + s.redo.length * 40 + s.harm.length * 40 + s.stuck.length * 40 + s.snags * 0.01; };
  const r = rng(subSeed(v.seed, 11));
  let best = topo(id => tail[id]), bc = cost(best);
  for (let start = 0; start < 5; start++) {
    let cur = start ? topo(id => tail[id] + r() * 6) : best.slice(), cc = cost(cur), still = 0;
    while (still < 70) {
      const n = cur.slice(), i = Math.floor(r() * n.length), j = Math.floor(r() * n.length); if (n.length < 2) break;
      const [x] = n.splice(i, 1); n.splice(j, 0, x);
      const c = cost(n); if (c < cc) { cur = n; cc = c; still = 0; } else { if (c === cc) cur = n; still++; }
    }
    if (cc < bc) { best = cur; bc = cc; }
  }
  return { order: best, day: Math.ceil(bc - 0.5) };
}

/* ---------- news at sea ---------- */
// The change lands. Crates already under way keep the place they had when they were loaded. Returns the voyage as it is now, with the
// new sailing day; `ref` is where a good plan would stand, so nobody is punished for news that couldn't be seen.
export function bringNews(v, state) {
  state.day = Math.max(state.day, v.newsDay); // a short plan may have been done already
  const ch = v.change, set = changeSet(v.p, ch), under = new Set(locked(state));
  const G = wellCut(v), order = bestPlan(G).order, ref = sail(G, order, { until: v.newsDay, quick: true });
  const next = { ...v, changed: true, crates: [...v.crates.map(copy), ...v.extra.map(copy).filter(c => set[c.id])], extra: [], added: v.extra.filter(c => set[c.id]).map(c => c.id), touched: [], oldDeadline: v.deadline };
  for (const [id, s] of Object.entries(set)) {
    const c = crateIn(next, id); if (!c) continue;
    if (under.has(id)) { if (s.bin && s.bin !== 'now') continue; }
    if (s.bin) { if (c.bin !== s.bin) next.touched.push(id); c.bin = s.bin; c.text = s.why; c.moved = true; } if (s.days && !under.has(id)) c.days = s.days;
  }
  // the same news for the reference plan, which may have had other crates under way
  const alt = { ...next, crates: next.crates.map(copy) };
  for (const [id, s] of Object.entries(set)) { const c = crateIn(alt, id); if (c && s.bin) c.bin = s.bin; }
  if (!cutRight(v)) { alt.crates = [...G.crates.map(copy), ...v.extra.map(copy).filter(c => set[c.id])]; for (const [id, s] of Object.entries(set)) { const c = crateIn(alt, id); if (c) { if (s.bin) c.bin = s.bin; if (s.days) c.days = s.days; } } }
  // a bad cut is no reason to sail later: the new day is what a good cut could still make
  const a = bestPlan(alt, { from: ref }).day, b = cutRight(v) ? bestPlan(next, { from: state }).day : a;
  next.deadline = Math.max(a, Math.min(b, a + 2)) + v.rules.slack;
  next.news = { who: ch.who, says: ch.says };
  return next;
}

/* ---------- how it went ---------- */
// bins: { id: 'now' | 'blocked' | 'later' } as you left them. early: what was under way before the news, with the place it had then.
export function judge(v, bins, state, early = {}) {
  const wrong = [], lost = [];
  for (const c of v.crates) {
    const got = bins[c.id] || null, want = early[c.id] || c.bin;
    if (want === 'opt') { if (got === 'blocked' || !got) wrong.push({ id: c.id, got, want: 'later', why: c.text }); continue; }
    if (got !== want) { wrong.push({ id: c.id, got, want, why: c.text }); if (want === 'now') lost.push(c.id); }
  }
  const working = !lost.length && !state.stuck.length;
  const cut = v.big ? { how: v.big.how, ok: cutRight(v) } : null;
  const cargo = (!cut || cut.ok) && wrong.length <= 1 && !wrong.some(w => w.got === 'now' && w.want === 'blocked');
  const late = Math.max(0, state.end - v.deadline), clean = !state.redo.length && !state.harm.length;
  const onDay = working && !late && clean;
  return { working, cargo, onDay, late, cut, wrong, lost, stars: [working, cargo, onDay].filter(Boolean).length, end: state.end, deadline: v.deadline,
    redo: state.redo, harm: state.harm, stuck: state.stuck, snags: state.snags, chain: longestChain(v, state) };
}
// Backwards from the crate that finished last: what each one was waiting for. This is what set the sailing day.
export function longestChain(v, state) {
  const items = state.items.filter(x => x.id), byId = id => items.filter(x => x.id === id);
  const last = items.filter(x => x.last).sort((a, b) => b.end - a.end)[0]; if (!last) return [];
  const out = []; let id = last.id, guard = 0;
  while (id && guard++ < 30) {
    out.unshift(id);
    let start = Math.min(...byId(id).map(x => x.start)); const lane = byId(id).find(x => x.kind !== 'wait')?.lane;
    for (let s; (s = state.items.find(x => x.kind === 'snag' && x.lane === lane && x.end === start));) start = s.start; // a lost day belongs to the row too
    if (start === 0) break;
    const deps = depsOf(v, id).filter(d => d.kind === 'after' && state.done[d.on] === start).map(d => d.on);
    const before = items.find(x => x.lane === lane && x.end === start && x.id !== id && !out.includes(x.id));
    id = deps.find(d => !out.includes(d)) || (before && before.id) || null;
  }
  return out;
}

/* ---------- defend it ---------- */
const lower = s => (/^[A-Z][a-z]/.test(s) && !/^(PO|NDA|German|Spanish)/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s);
// Reasons people give that were never a reason here. Same length as the real ones, so length is no help.
const POOR = {
  now: ['It is the part people will notice first, so it shows the project is moving.', 'Every job like this one has it in the first release.', 'It takes so few days that leaving it out would save nothing.'],
  later: ['It is hard to build, and the first release should hold only easy work.', 'Nobody at the customer has ever mentioned it, so it can\'t matter.', 'The crew has no time for it, and time is the only thing that decides.'],
  blocked: ['The crew doesn\'t know how to build it yet, so it has to wait.', 'It would cost too much, and the customer wants to spend less this year.', 'It can start once the pilot is over and everybody has seen the results.'],
};
POOR.cut = ['It is the easiest part to build, so there is progress to show early on.', 'It is the part that every customer with a job like this one starts with.', 'It has the best screens to show at the end of the month, so the sponsor stays happy.'];
const USUAL = { now: 'On most jobs like this one it sails.', later: 'On most jobs like this one it can wait.', blocked: 'On most jobs like this one nobody has agreed to it yet.', opt: 'On most jobs like this one it can go either way.' };
// Questions from this voyage's own facts: every crate that something the customer said has moved.
export function defendItems(v) {
  const r = rng(subSeed(v.seed, 61)), base = id => v.p.crates.find(c => c.id === id), out = [];
  for (const c of v.crates) {
    if (!c.moved || c.bin === 'opt') continue;
    const L = lower(c.label), b = base(c.id);
    const q = c.bin === 'now' ? `Why does "${L}" sail on this voyage?` : c.bin === 'blocked' ? `Why can't "${L}" sail yet?` : `Why did "${L}" stay ashore this time?`;
    // The tempting wrong answer is the usual reason: true at most customers, not at this one.
    const usual = [b.text, ...v.p.facts.map(f => f.set[c.id]?.why)].filter(t => t && t !== c.text);
    const from = [v.changed && v.change, ...v.facts.map(id => v.p.facts.find(f => f.id === id))].find(f => f && (f.set || changeSet(v.p, f))[c.id]?.bin === c.bin);
    out.push({ q, good: c.text, bad: [...new Set([...usual, ...shuffled(r, POOR[c.bin])])].slice(0, 3), why: `${USUAL[b.bin]}${from ? ` The note from "${from.who}" changed that here.` : ''}` });
  }
  if (v.big && cutRight(v)) { const s = crateIn(v, v.big.id); out.push({ q: `You cut the big crate and sent "${s.label}" first. Why that part?`, good: s.text, bad: POOR.cut, why: `The note from "${v.big.note.who}" decides it. Another customer would have needed the other part.` }); }
  return out;
}
// Which crate set the sailing day? Each one is tried a day shorter: only a crate on the longest chain moves the finish.
export function chainItem(v, order) {
  const r = rng(subSeed(v.seed, 62)), end = days => sail({ ...v, crates: v.crates.map(c => (c.id === days ? { ...c, days: c.days - 1 } : c)) }, order, { quick: true }).end;
  const full = sail(v, order, { quick: true }).end, on = [], off = [];
  for (const id of order) if (crateIn(v, id).days > 1) (end(id) < full ? on : off).push(id);
  if (!on.length || off.length < 2) return null;
  const L = id => crateIn(v, id).label, [good] = shuffled(r, on);
  return { q: 'Which of these, done one day faster, would have brought the finish forward?', good: L(good), bad: shuffled(r, off).slice(0, 3).map(L), why: `Everything after "${lower(L(good))}" was waiting for it. The others had days to spare, so finishing them early changes nothing.` };
}
export function defendQs(v, order) {
  const chain = order && !v.changed ? chainItem(v, order) : null;
  const facts = defendSet(v.seed, defendItems(v), chain ? 1 : 2);
  return [...facts, ...(chain ? defendSet(v.seed + 1, [chain], 1) : [])];
}

/* ---------- First Crate: quick calls ---------- */
// One job, one thing the customer said, two crates that both sail: this one first, that one first, or both at once?
export function quickCall(p, r) {
  for (const f of shuffled(r, p.facts.filter(flips))) {
    const v = { p, seed: 1, crates: p.crates.map(copy) };
    for (const [id, s] of Object.entries(f.set)) { const c = crateIn(v, id); if (s.bin) { c.bin = s.bin; c.text = s.why; } if (s.days) c.days = s.days; }
    const must = mustSail(v), up = {};
    const above = id => (up[id] ??= new Set(depsOf(v, id).flatMap(d => [d.on, ...above(d.on)])));
    const near = new Set(Object.keys(f.set)), touch = (a, b) => near.has(a) || near.has(b);
    const deps = must.flatMap(id => depsOf(v, id).map(d => ({ first: d.on, then: id, why: d.why })));
    const free = must.flatMap((a, i) => must.slice(i + 1).filter(b => crateIn(v, a).who !== crateIn(v, b).who && !above(a).has(b) && !above(b).has(a)).map(b => ({ a, b })));
    const both = r() < 0.36, pool = both ? free : deps, close = pool.filter(x => touch(x.first || x.a, x.then || x.b));
    const x = pick(r, close.length && r() < 0.75 ? close : pool); if (!x) continue;
    const who = { us: 'your crew', them: 'the customer\'s people', wait: 'a request that waits on its own' };
    const ids = shuffled(r, x.first ? [x.first, x.then] : [x.a, x.b]), [A, B] = ids.map(id => crateIn(v, id));
    return { kind: x.first ? depsOf(v, x.then).find(d => d.on === x.first).kind : 'both', pid: p.id, company: p.company, job: p.job, who: f.who, says: f.says, ids, labels: [A.label, B.label], lanes: [A.who, B.who], answer: x.first ? ids.indexOf(x.first) : 2, then: x.then || x.a,
      why: x.first ? x.why : `Neither one needs the other. One is ${who[A.who]}, the other is ${who[B.who]}, so they run side by side.` };
  }
  return null;
}
