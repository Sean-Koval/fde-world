// Discovery hints that know what you've already found.
// Easy mode: ask for as many hints as you need. Each one either sharpens the last (who -> topic -> a question to ask)
// or, once that was found, points at the next thing worth finding. Hard mode: one hint a round, at the "who and topic" level.
// Every hint costs a little discovery score (HINT_COST each, capped at HINT_CAP), and a fact found right after a level 2 or 3
// hint earns less coverage (HINT_CREDIT). Hints never point at something already found.
import { firstName } from './text.js';
import { person } from './round-state.js';
import { scriptedRef } from './referee.js';

export const HINT_COST = 0.1, HINT_CAP = 0.5;
export const HINT_MODES = ['easy', 'hard'];
const RANK = { critical: 0, trap: 1, important: 2, misbelief: 2, follow: 3, bonus: 4 };

// The discovery-score cost of the hints taken this round. Older saves only have hintUsed.
export function hintCost(R) {
  if (Array.isArray(R.hints) && R.hints.length) return Math.min(HINT_CAP, HINT_COST * R.hints.length);
  return R.hintUsed ? 0.25 : 0;
}
export const hintsTaken = R => (Array.isArray(R.hints) ? R.hints.length : R.hintUsed ? 1 : 0);

// A fact found right after a hint pointed at it earns less: the hint did part of the work. Level 1 (who) costs
// nothing extra, level 2 (who and topic) leaves three quarters, level 3 (the question itself) leaves half.
export const HINT_CREDIT = { 1: 1, 2: 0.75, 3: 0.5 };
// The most specific hint that pointed at this fact before the question that found it (0 if none).
export function hintedLevel(R, id) {
  const hs = Array.isArray(R.hints) ? R.hints.filter(h => h.target === id) : [];
  if (!hs.length) return 0;
  const at = (R.log || []).findIndex(l => (l.hits || []).includes(id));
  const before = hs.filter(h => at < 0 || h.at <= at);
  return before.reduce((m, h) => Math.max(m, h.level || 1), 0);
}
export const factCredit = (R, id) => HINT_CREDIT[hintedLevel(R, id)] ?? 1;
// Found facts that a level 2 or 3 hint pointed at, with the level, for the debrief.
export const hintedFinds = R => (R.found || []).map(id => ({ id, level: hintedLevel(R, id) })).filter(x => x.level >= 2);

const isFound = (R, id) => (R.found || []).includes(id);
const reqMet = (R, f) => (f.requires || []).every(r => isFound(R, r));
const asked = (R, who) => (R.log || []).some(l => l.to === who && l.q);
const heardPartial = (R, id) => (R.log || []).some(l => l.kind === 'partial' && l.id === id);

// What is still worth finding, best first: something they nearly got, then key facts, then follow-ups and extras.
export function hintTargets(sc, R) {
  const out = [];
  sc.facts.forEach((f, order) => {
    if (!isFound(R, f.id)) {
      if (!reqMet(R, f)) return; // its prerequisite is a target of its own
      out.push({ id: f.id, f, who: f.holder, rank: heardPartial(R, f.id) ? -1 : (RANK[f.kind] ?? 2), order, follow: false });
    } else if (f.follow_up && !isFound(R, f.id + '+')) {
      out.push({ id: f.id + '+', f, who: f.holder, rank: RANK.follow, order, follow: true });
    }
  });
  // A fact that unlocks a more important one is as urgent as what it unlocks.
  for (let pass = 0; pass < 3; pass++) for (const t of out) {
    if (t.follow) continue;
    for (const g of sc.facts) if ((g.requires || []).includes(t.f.id) && !isFound(R, g.id)) t.rank = Math.min(t.rank, RANK[g.kind] ?? 2);
  }
  return out.sort((a, b) => a.rank - b.rank || a.order - b.order);
}

// A question that earns the target. Candidates are checked against the scripted referee so the suggestion works;
// Claude's referee judges by meaning, and these name the topic plainly, so they work there too.
export function questionFor(sc, R, t) {
  const trig = (t.follow ? t.f.follow_up.triggers : t.f.triggers) || [];
  const cands = t.follow
    ? [...trig.map(x => `Can you tell me more about ${x}?`), ...trig.map(x => `What about ${x}?`), ...(t.f.follow_up.kw || []).map(k => `Can you say more about the ${k.trim()} part?`)]
    : [t.f.hint_q, ...(t.f.sample_questions || []), ...trig.map(x => `What can you tell me about ${x}?`)].filter(Boolean);
  for (const q of cands) { try { const r = scriptedRef(sc, R, q, t.who); if ((r.hits || []).includes(t.id)) return q; } catch (e) { /* keep looking */ } }
  return cands[0] || `What can you tell me about ${topicOf(t)}?`;
}
const topicOf = t => (t.follow ? (t.f.follow_up.triggers || [])[0] : (t.f.triggers || [])[0]) || 'how their part of the work goes';
const quote = s => `“${String(s).replace(/^["“]|["”]$/g, '')}”`;

// The words of one hint at one level (1 who, 2 who and topic, 3 a question to ask).
export function hintText(sc, R, t, level) {
  const p = person(sc, t.who), fn = firstName(p.name), topic = topicOf(t);
  if (t.follow) {
    if (level === 1) return `${fn} told you something useful earlier, and there's more behind it. Go back and dig into it.`;
    if (level === 2) return `Ask ${fn} to go deeper on ${topic}.`;
    return `Try asking ${fn}: ${quote(questionFor(sc, R, t))}`;
  }
  if (level === 1) {
    if (heardPartial(R, t.id)) return `${fn} started to tell you something and stayed general. A narrower question on the same subject will get the detail.`;
    if (!asked(R, t.who)) return `You haven't asked ${fn} (${p.role}) anything yet. ${fn} knows something you need.`;
    return `${fn} knows something ${t.f.kind === 'bonus' ? 'useful' : 'important'} you haven't found yet.`;
  }
  if (level === 2) return `Ask ${fn} about ${topic}.`;
  return `Try asking ${fn}: ${quote(questionFor(sc, R, t))}`;
}

// Can the player take a hint now, and if not, why not.
export function hintState(sc, R, mode) {
  const n = hintsTaken(R), targets = hintTargets(sc, R);
  if (!targets.length) return { can: false, why: 'done', n };
  if (R.budget <= 0) return { can: false, why: 'budget', n };
  if (mode === 'hard' && n >= 1) return { can: false, why: 'hard', n };
  return { can: true, n };
}

// Take the next hint. Easy: sharpen the last hint while its target is still unfound, else move on. Hard: one hint, level 2.
export function nextHint(sc, R, mode = 'easy') {
  const st = hintState(sc, R, mode); if (!st.can) return null;
  R.hints = Array.isArray(R.hints) ? R.hints : [];
  const targets = hintTargets(sc, R), last = R.hints[R.hints.length - 1];
  let t = targets[0], level = mode === 'hard' ? 2 : 1;
  if (mode !== 'hard' && last) {
    const same = targets.find(x => x.id === last.target);
    if (same && last.level < 3) { t = same; level = last.level + 1; }
    else if (same && last.level >= 3) { const other = targets.find(x => x.id !== last.target); if (other) t = other; else { t = same; level = 3; } }
  }
  const h = { target: t.id, who: t.who, level, text: hintText(sc, R, t, level), at: (R.log || []).length, mode };
  R.hints.push(h); R.hintUsed = true;
  return h;
}

// Each hint with whether what it pointed at has since been found.
export function hintsShown(sc, R) {
  return (R.hints || []).map(h => ({ ...h, found: isFound(R, h.target) }));
}
