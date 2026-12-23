// Which of the things a person can talk about a question is after, learned from how people really ask. A scenario may
// carry `asked` (scenarios/asked/<id>.yaml): a few dozen differently worded questions for every fact, follow-up, side
// issue and small answer. The question is compared with all of them, on word stems and word pairs, rare ones counting
// more, and scored by its five closest examples and by the topic as a whole. Deterministic, no model calls.
const STOP = new Set(`a an the and or of to in on at by for with is are was were be been do does did you your i me my we our us it its this that there they them their have has had would could can will if from as so any u ur`.split(' '));
const SUFFIX = ['ations', 'ation', 'ments', 'ment', 'ings', 'ing', 'ions', 'ion', 'ers', 'ies', 'ied', 'able', 'es', 'ed', 'er', 'ly', 's'];
const stem = w => { for (const x of SUFFIX) if (w.endsWith(x) && w.length - x.length >= 3) { w = w.slice(0, -x.length); break; } return w.slice(0, 6); };
const PAIR = 0.5, NEAR = 5, WHOLE = 0.5;
function feats(q) {
  const raw = String(q).toLowerCase().replace(/['\u2019]/g, '').match(/[a-z0-9]+/g) || [], t = raw.map(stem), f = new Map();
  t.forEach((s, i) => { if (!STOP.has(raw[i])) f.set(s, 1); if (i) f.set(t[i - 1] + '_' + s, PAIR); });
  return f;
}
const unit = v => { let m = 0; v.forEach(z => { m += z * z; }); m = Math.sqrt(m) || 1; v.forEach((z, k) => v.set(k, z / m)); return v; };
const dot = (a, b) => { let d = 0; a.forEach((z, k) => { const y = b.get(k); if (y) d += z * y; }); return d; };
const CACHE = new WeakMap();
function index(sc) {
  if (CACHE.has(sc)) return CACHE.get(sc);
  const who = {}, extra = {};
  for (const f of sc.facts) {
    who[f.id] = who[f.id + '+'] = f.holder; extra[f.id] = [...(f.triggers || []), ...(f.sample_questions || [])];
    if (f.follow_up) extra[f.id + '+'] = [...(f.follow_up.triggers || []), ...(f.follow_up.sample_questions || [])];
  }
  for (const c of sc.cast) {
    for (const r of c.red_herrings || []) { who[r.id] = c.id; extra[r.id] = r.triggers || []; }
    for (const k of c.knows || []) { who[k.id] = c.id; extra[k.id] = [k.about, ...k.sample_questions]; }
  }
  for (const d of sc.delivery || []) { who[d.id] = d.holder; extra[d.id] = d.triggers || []; }
  for (const c of sc.cast) for (const k of Object.keys(c.asides || {})) who[`A_${c.id}_${k}`] = c.id;
  const topics = Object.entries(sc.asked).map(([id, qs]) => ({ id, who: who[id], qs: [...new Set([...qs, ...(extra[id] || [])])] }));
  const df = new Map(); let n = 0;
  for (const t of topics) { t.f = t.qs.map(feats); n += t.f.length; t.f.forEach(f => f.forEach((_, k) => df.set(k, (df.get(k) || 0) + 1))); }
  const vec = f => { const v = new Map(); f.forEach((z, k) => v.set(k, z * Math.log(1 + n / (0.5 + (df.get(k) || 0))))); return unit(v); };
  for (const t of topics) {
    t.v = t.f.map(vec); const c = new Map(); t.v.forEach(v => v.forEach((z, k) => c.set(k, (c.get(k) || 0) + z)));
    c.forEach((z, k) => c.set(k, Math.sqrt(z))); t.c = unit(c);
  }
  const idx = { topics, vec }; CACHE.set(sc, idx); return idx;
}
// Topics ranked by how close the question comes, best first: [{ id, who, score }]. `not` leaves out an example that is
// the question itself (tests measure with it, so a question never vouches for itself).
export function rankAsked(sc, q, not = false) {
  const { topics, vec } = index(sc), v = vec(feats(q));
  return topics.map(t => {
    const d = t.v.map((x, i) => (not && t.qs[i] === q ? 0 : dot(v, x))).sort((a, b) => b - a), k = Math.min(NEAR, d.length);
    let whole = dot(v, t.c); if (not && t.qs.includes(q)) whole -= whole / Math.sqrt(t.qs.length);
    return { id: t.id, who: t.who, score: WHOLE * whole + (1 - WHOLE) * d.slice(0, k).reduce((a, b) => a + b, 0) / k };
  }).sort((a, b) => b.score - a.score);
}
