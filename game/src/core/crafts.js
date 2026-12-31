// The six craft badges (no UI): one for each part of an engagement, in bronze, silver and gold. They read the parts'
// scores from rounds you closed, so only good answers move them: a replay, a round with an unsafe call and a busy week
// all count for nothing. Each company counts once, by your best there.
export const CRAFT_AT = [0, 3, 3.5, 3.5], CRAFT_NEED = [0, 1, 3, 6], HARD_TIER = 4;
export const LEVEL_WORD = ['', 'bronze', 'silver', 'gold'];
export const CRAFTS = [
  { id: 'c_discovery', dim: 'discovery', label: 'Sharp discovery', part: 'discovery', for: 'You ask the question that matters, and people tell you the rest.' },
  { id: 'c_framing', dim: 'problem', label: 'Right problem', part: 'the problem', for: 'You solve what is really costing them, not the thing they asked for first.' },
  { id: 'c_plan', dim: 'plan', label: 'Well-cut plan', part: 'the plan', for: 'You cut big work into pieces that ship, and the first one is small enough.' },
  { id: 'c_design', dim: 'design', label: 'Sound design', part: 'the design', for: 'Your systems are simple, safe and hold up when they are pushed.' },
  { id: 'c_evals', dim: 'evals', label: 'Honest evals', part: 'evals', for: 'You know whether it works before anyone has to take your word for it.' },
  { id: 'c_exec', dim: 'exec', label: 'Plain speaking', part: 'the executive talk', for: 'Busy people understand you, and can decide on what you say.' },
];
// Four more with the same three levels, for the side areas. Only results move them: three-star work, systems you get
// right, floors you clear. at: how many each level takes; unit: what is counted.
export const SIDES = [
  { id: 's_works', x: 'stars3', at: [0, 1, 5, 10], label: 'Load tested', unit: 'three-star briefs', how: n => `three stars on ${n === 1 ? 'a Blueprint Works brief' : `${n} Blueprint Works briefs`}`, for: 'What you build at Blueprint Works stands up to a bad day.' },
  { id: 's_docks', x: 'sails', at: [0, 1, 4, 8], label: 'Shipshape', unit: 'three-star voyages', how: n => `three stars on ${n === 1 ? 'a voyage' : `${n} voyages`} at the Decomposition Docks`, for: 'The right crates first, in the right order, and nobody left waiting.' },
  { id: 's_yard', x: 'known', at: [0, 1, 4, 9], label: 'Knows the lines', unit: 'systems known', how: n => `know ${n === 1 ? 'one system' : `${n} systems`} at the Integration Yard, three right answers each`, for: 'You know where each system bites before it does.' },
  { id: 's_spire', x: 'spire', at: [0, 3, 8, 12], label: 'High climber', unit: 'floors', how: n => `clear floor ${n} of the Spire`, for: 'Question after question, floor after floor, and still thinking.' },
];
export const isLevelled = id => typeof id === 'string' && /^[cs]_/.test(id);
export function sideState(d, x = {}, floor = 0) {
  const n = Math.max(0, x[d.x] | 0); let lv = Math.max(0, Math.min(3, floor)); while (lv < 3 && n >= d.at[lv + 1]) lv++;
  const need = d.at[Math.min(3, lv + 1)]; return { lv, have: Math.min(n, need), need, got: lv ? true : null };
}
export const sideHow = (d, lv) => { const n = Math.min(3, lv + 1), s = d.how(d.at[n]); return `${['', 'Bronze', 'Silver', 'Gold'][n]}: ${s}.`; };

// Where a craft stands: { lv, from: the round that reached it, have, need, best, at,
// at the next level's mark: in (company ids that count) and short (the nearest that doesn't yet, { sid, v }) }. floor: a level already written
// down, kept whatever happens to the rounds behind it.
export function craftState(dim, hist, floor = 0) {
  const best = new Map(); let lv = 0, from = null, top = 0;
  const count = min => { let n = 0; for (const b of best.values()) if (b.v >= min) n++; return n; };
  const hard = () => [...best.values()].some(b => b.v >= CRAFT_AT[3] && b.tier >= HARD_TIER);
  const reached = l => count(CRAFT_AT[l]) >= CRAFT_NEED[l] && (l < 3 || hard());
  for (const h of hist) {
    const v = h && h.fin && Number.isFinite(h.fin[dim]) ? h.fin[dim] : -1; if (v < 0 || h.rep || h.af) continue;
    top = Math.max(top, v); const b = best.get(h.sid); if (!b || v > b.v) best.set(h.sid, { v, tier: h.tier | 0 });
    while (lv < 3 && reached(lv + 1)) { lv++; from = h; }
  }
  if (floor > lv) { lv = Math.min(3, floor); from = null; }
  const by = [...best].sort((a, b) => b[1].v - a[1].v), miss = by.find(([, b]) => b.v < CRAFT_AT[Math.min(3, lv + 1)]);
  const n = Math.min(3, lv + 1), all = count(CRAFT_AT[n]), need = CRAFT_NEED[n];
  return { lv, from, have: lv === 3 ? need : Math.min(all, n === 3 && !hard() ? need - 1 : need), need, best: top, at: CRAFT_AT[n], in: by.filter(([, b]) => b.v >= CRAFT_AT[n]).map(([sid]) => sid), short: miss ? { sid: miss[0], v: miss[1].v } : null };
}
// What the next level asks for, in one sentence.
export function craftHow(part, lv, at = lv + 1) {
  const n = Math.min(3, at);
  if (n === 1) return `Bronze: score ${CRAFT_AT[1]} or more on ${part}, once.`;
  if (n === 2) return `Silver: score ${CRAFT_AT[2]} or more on ${part} at three different companies.`;
  return `Gold: score ${CRAFT_AT[3]} or more on ${part} at six different companies, one of them tier ${HARD_TIER} or 5.`;
}
