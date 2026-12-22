// Go-live: once the executive says yes, the player's own design runs for eight simulated weeks. What they wrote (or left
// out) decides what happens: each week plays the first beat whose conditions match, quotes the line of theirs that caused
// it, and sometimes asks what they do next. It never changes a score. DOM-free and deterministic: the same cards and the
// same choices always give the same eight weeks, so a resumed round replays to where it was.
//
// The content is scenarios/<id>.yaml `hidden.go_live`, checked by build_go_live in tools/compile_scenarios.py:
//   levers   what the design either holds or doesn't, each read from the player's text one way
//   weeks    beats in order; `when: [logs, '!people']` means the logs lever holds and the people lever doesn't
//   endings  the first that matches
// A choice (or a beat) can fix or break levers, pause the rollout, move the number, and change how people feel.
import { test, words } from './text.js';
import { cleanRound } from './sense.js';
import { flagHits } from './scoring.js';
import { scoreEvals } from './evals.js';
import { shiftHandled, designText } from './round-state.js';

export const goLiveOn = sc => !!(sc && sc.go_live && sc.checks);
export const WEEKS = 8;
const CARD = { problem: 'problem card', plan: 'plan', design: 'design card', evals: 'eval plan', sam: 'answer to Sam', exec: 'explanation' };

// Everything the player wrote, field by field, so a consequence can quote it. Plan parts marked Later haven't shipped.
function fields(R) {
  const p = R.problem || {}, pl = R.plan || {}, d = R.design || {}, out = [];
  const add = (card, v) => { if (typeof v === 'string' && v.trim()) out.push({ card, text: v.trim() }); };
  for (const k of ['problem', 'metric', 'base', 'target', 'how', 'g1', 'g2', 'assume', 'ins', 'outs']) add('problem', p[k]);
  (pl.parts || []).forEach((x, i) => { if ((pl.st || [])[i] !== 'Later') add('plan', x); });
  add('plan', pl.slice); add('plan', pl.exit);
  for (const k of ['safety', 'flow', 'tools', 'cost']) add('design', d[k]);
  add('evals', d.evals); add('evals', R.judgeCall);
  (R.probeAns || []).forEach(x => add('sam', x));
  add('exec', R.exec);
  return out;
}
const PCT = /\d\s?(%|percent)/i;
const sentences = t => String(t || '').split(/(?<=[.!?;])\s+|\n+/).map(x => x.trim()).filter(Boolean);
const clip = t => { const w = t.split(/\s+/); return w.length > 34 ? w.slice(0, 34).join(' ') + '...' : t; };
// The player's first sentence that passes, as { card, quote }, or null.
function find(fs, cards, ok) {
  for (const f of fs) if (cards.includes(f.card)) for (const s of sentences(f.text)) if (ok(s)) return { card: CARD[f.card], quote: clip(s) };
  return null;
}

// Which levers the design holds, and why: { [id]: { ok, cause } }. A cause is the player's own sentence, or what's missing.
export function readLevers(sc, R0) {
  const R = cleanRound(sc, R0), fs = fields(R), ck = sc.checks, out = {};
  const D = ['design', 'evals', 'sam'], ALL = ['problem', 'plan', 'design', 'evals', 'sam'];
  const join = cards => fs.filter(f => cards.includes(f.card)).map(f => f.text).join('. ');
  const byText = (re, cards) => {
    const ok = test(re, join(cards));
    return { ok, cause: ok ? find(fs, cards, s => test(re, s)) : null };
  };
  const pl = R.plan || {}, now = [...(pl.parts || []).filter((x, i) => (pl.st || [])[i] === 'Now'), pl.slice].filter(Boolean).join('. ');
  for (const l of sc.go_live.levers) {
    let r;
    if (l.start) r = { ok: true };
    else if (l.curve_blocked) {
      const re = sc.curveball.blocked_re, hit = !!R.curve && test(re, now);
      r = { ok: !hit, cause: hit ? find(fs, ['plan'], s => test(re, s)) : null };
    } else if (l.flag) {
      const flags = ck.red_flags.filter(f => f.label === l.flag), raised = s => flagHits(flags, s, 'design').length > 0;
      const hit = raised(designText(R.design || {})) || raised(now);
      r = { ok: !hit, cause: hit ? find(fs, ['design', 'plan'], raised) : null };
    } else if (l.evals) {
      // The number to pass can sit in the plan's exit criteria as well as on the eval plan.
      const parts = scoreEvals(sc, R).parts, ok = l.evals.every(k => (parts.find(p => p.k === k) || {}).ok || (k === 'ship' && PCT.test(pl.exit || '')));
      r = { ok, cause: ok ? find(fs, ['evals', 'plan'], s => PCT.test(s) && /\b(ship|launch|go.?live|gate|bar|at least|catch\w*)\b/i.test(s)) || find(fs, ['evals', 'plan'], s => PCT.test(s)) : null };
    } else if (l.check) r = byText(ck[l.check], D);
    else if (l.must) r = byText((ck.must_haves.find(m => m.label === l.must) || {}).re, ALL);
    else if (l.shift) {
      const x = sc.shifts.find(s => s.id === l.shift), txt = join(l.where);
      const ok = shiftHandled(sc, R, x, txt, txt);
      r = { ok, cause: ok ? find(fs, l.where, s => test(x.check_re, s)) : null };
    } else if (l.metric) {
      const p = R.problem || {}, own = [p.metric, p.problem].filter(Boolean).join('. ');
      const badM = test(ck.metric_bad_re, own), ok = !badM && test(ck.metric_good_re, own);
      r = { ok, cause: find(fs, ['problem'], s => test(badM ? ck.metric_bad_re : ck.metric_good_re, s)) };
      if (!ok && !badM) r.cause = null;
    } else r = byText(l.good_re, (l.where || ALL).flatMap(c => c === 'design' ? D : [c]));
    // A gap the player wrote down themselves ("log everything to the analytics vendor") is quoted; otherwise say what's missing.
    if (!r.ok && l.worse) { const w = ck.red_flags.filter(f => f.label === l.worse); r.cause = find(fs, ['design', 'plan'], s => flagHits(w, s, 'design').length > 0); }
    if (!r.ok && !r.cause && l.missing) r.cause = { card: CARD[l.card], missing: l.missing };
    out[l.id] = { ok: !!r.ok, cause: r.cause || null };
  }
  return out;
}

// Did someone tell the player this in discovery? 'told', 'missed', or '' when the lever rests on no fact.
export function heard(sc, R, lever) {
  const l = sc.go_live.levers.find(x => x.id === lever), id = l && (l.fact || l.shift); if (!id) return null;
  const src = l.shift ? sc.shifts.find(s => s.id === id) : sc.facts.find(f => f.id === String(id).replace('+', ''));
  return src ? { who: src.holder, told: (R.found || []).includes(id) } : null;
}

const round1 = v => Math.round(v * 10) / 10;

// Play the weeks. picks: { [beat key]: choice index }. Stops at the first beat still waiting for a choice.
//   beats   what has happened, in order: { key, week, beat, cause, heard, pick }
//   weeks   the numbers for each week finished: { week, apps, drop, kept }
//   waiting the key of the beat that needs a choice, or null
//   ending  set once all eight weeks are done
export function playLive(sc, R, picks = {}) {
  const G = sc.go_live, M = G.measure;
  if (words(designText(Object.assign({}, cleanRound(sc, R).design, { shape: '' }))) < 5) {
    return { none: true, beats: [], weeks: [], waiting: null, mood: { exec: -2 }, kept: 0, keptLabel: G.measure.kept, held: {}, start: {},
      ending: { tone: 'bad', title: 'Nothing to launch', text: G.nothing } };
  }
  const read = readLevers(sc, R), held = {}, start = {}, drag = {}, mood = { exec: 0 };
  for (const l of G.levers) { held[l.id] = start[l.id] = read[l.id].ok; if (l.drag) drag[l.id] = l.drag; }
  for (const c of sc.cast) mood[c.id] = 0;
  const set = new Set(), beats = [], weeks = [], fixed = {}; let paused = 0, adds = 0;
  const is = c => { const no = c[0] === '!', k = no ? c.slice(1) : c, v = k in held ? held[k] : set.has(k); return no ? !v : v; };
  const all = w => (w || []).every(is);
  const apply = (e, week) => {
    // Adding a missing piece takes the rest of that week, so a gap still costs the week it's found in.
    (e.fix || []).forEach(k => { if (!held[k]) fixed[k] = week; held[k] = true; }); (e.break || []).forEach(k => { held[k] = false; });
    if (e.set) set.add(e.set);
    if (e.pause) paused = Math.max(paused, week + e.pause - 1);
    if (e.adds) adds += e.adds;
    for (const [k, v] of Object.entries(e.mood || {})) mood[k] = Math.max(-2, Math.min(2, mood[k] + v));
  };
  const rate = week => {
    if (paused >= week) return M.base;
    const on = k => held[k] && fixed[k] !== week;
    if (M.hype && !held[M.hype.if_not]) return M.hype.rates[week - 1];
    let v = M.base - (M.base - M.best) * M.ramp[week - 1] * Object.entries(drag).reduce((a, [k, d]) => on(k) ? a : a * d, 1);
    if (M.surge && week >= M.surge.week && !on(M.surge.if_not)) v += M.surge.adds;
    return Math.max(M.best - 1.5, v + adds);
  };
  const vars = () => { const w = weeks[weeks.length - 1]; const d = w ? w.drop : M.base; return { drop: d.toFixed(1), base: M.base.toFixed(1) }; };
  const fill = t => String(t || '').replace(/\{(\w+)\}/g, (m, k) => vars()[k] ?? m);
  let waiting = null;
  for (let week = 1; week <= WEEKS && !waiting; week++) {
    for (let i = 0; i < G.weeks.length && !waiting; i++) {
      if (G.weeks[i].week !== week) continue;
      const k = G.weeks[i].beats.findIndex(b => all(b.when)); if (k < 0) continue;
      const b = G.weeks[i].beats[k], key = `${i}.${k}`;
      // A lever the player's later choice changed no longer rests on what they wrote.
      const same = b.lever && held[b.lever] === start[b.lever];
      const e = { key, week, beat: b, text: fill(b.text), cause: same ? read[b.lever].cause : null, pick: null,
        heard: same && !held[b.lever] ? heard(sc, R, b.lever) : null, choices: (b.choices || []).map(c => Object.assign({}, c, { text: fill(c.text) })) };
      apply(b, week); e.mood = { ...mood }; beats.push(e);
      if (!e.choices.length) continue;
      const n = picks[key];
      if (!Number.isInteger(n) || !e.choices[n]) { waiting = key; break; }
      e.pick = n; apply(e.choices[n], week); e.mood = { ...mood };
    }
    if (waiting) break;
    const apps = M.weekly * (M.surge && week >= M.surge.week ? M.surge.times : 1), drop = round1(rate(week));
    set[M.base - drop >= 1.5 ? 'add' : 'delete']('moved');
    weeks.push({ week, apps, drop, kept: Math.max(0, Math.round(apps * (M.base - drop) / 100)) });
  }
  let ending = null;
  if (!waiting) {
    const last = weeks[weeks.length - 1].drop;
    const e = G.endings.find(x => all(x.when) && (!x.drop_over || last > x.drop_over));
    ending = { tone: e.tone, title: e.title, headline: e.headline || '', text: fill(e.text) };
  }
  return { none: false, beats, weeks, waiting, mood, held, start, ending,
    kept: weeks.reduce((a, w) => a + w.kept, 0), keptLabel: M.undone && is(M.undone.if) ? M.undone.label : M.kept };
}

export const moodOf = v => v >= 1 ? { face: 'happy', label: v >= 2 ? 'Would hire you again' : 'Pleased' } : v <= -1 ? { face: 'worried', label: v <= -2 ? 'Has lost patience' : 'Uneasy' } : { face: 'neutral', label: 'Waiting to see' };
