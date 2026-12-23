// Which of a contact's facts a question is really about, when the keyword lists don't settle it. Every fact carries
// questions people have asked for it (triggers, hint_q, sample_questions) and its own words; the question is compared
// with all of them, rare words counting more. Deterministic, no model calls. On 660 questions written by someone who
// never saw the keyword lists (tests/round/natural.json) this lifts the share that reach the right fact from 57% to
// over 75%. tests/round/content.test.mjs holds that floor.
import { stems } from './understand.js';

const CACHE = new WeakMap();
const list = x => (Array.isArray(x) ? x : x ? [x] : []);
function index(sc) {
  if (CACHE.has(sc)) return CACHE.get(sc);
  const units = [];
  const add = (id, f, asks, body) => { const ex = asks.map(stems).filter(s => s.size); units.push({ id, fact: f, who: f.holder, ex, all: new Set(ex.flatMap(s => [...s])), body: stems(body.filter(Boolean).join(' ')) }); };
  for (const f of sc.facts) {
    add(f.id, f, [...list(f.triggers), f.hint_q, ...list(f.sample_questions)].filter(Boolean), [f.short, f.say, f.text]);
    if (f.follow_up) add(f.id + '+', f, [...list(f.follow_up.triggers), ...list(f.follow_up.sample_questions)], [f.follow_up.say, f.follow_up.text]);
  }
  // Small answers (YAML `knows`) sit in the same index, so a question is weighed against them and the facts alike.
  for (const c of sc.cast || []) for (const k of c.knows || []) { const ex = [k.about, ...k.sample_questions].map(stems).filter(s => s.size); units.push({ id: k.id, know: k, who: c.id, ex, all: new Set(ex.flatMap(s => [...s])), body: stems(k.say) }); }
  const df = new Map(); for (const u of units) u.all.forEach(s => df.set(s, (df.get(s) || 0) + 1));
  const n = units.length, w = s => Math.log(1 + n / (0.5 + (df.get(s) || 0)));
  const idx = { units, w }; CACHE.set(sc, idx); return idx;
}
// Facts ranked by how close the question comes to them, best first: [{ id, who, fact, score }]. A follow-up is a
// candidate only once its fact is found, and a fact waiting on another one is left out.
export const rankFacts = (sc, q, found = []) => rank(sc, q, found, u => !u.know);
// The same for the small answers this person can give: [{ id, who, know, score }].
export const rankKnows = (sc, q, who) => rank(sc, q, [], u => u.know && u.who === who);
function rank(sc, q, found, keep) {
  const { units, w } = index(sc), qs = stems(q); let Q = 0; qs.forEach(s => { Q += w(s); }); if (!Q) return [];
  const near = set => { let h = 0, e = 0; set.forEach(s => { const v = w(s); e += v; if (qs.has(s)) h += v; }); return e ? h / Math.sqrt(Q * e) : 0; };
  const cover = set => { let h = 0; qs.forEach(s => { if (set.has(s)) h += w(s); }); return h / Q; };
  return units.filter(u => keep(u) && (u.know || (u.id.endsWith('+') ? found.includes(u.fact.id) : (u.fact.requires || []).every(r => found.includes(r)))))
    .map(u => ({ id: u.id, who: u.who, fact: u.fact, know: u.know, score: Math.max(0, ...u.ex.map(near)) + 0.6 * cover(u.all) + 0.35 * cover(u.body) }))
    .sort((a, b) => b.score - a.score);
}
