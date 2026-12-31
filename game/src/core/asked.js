// Which of the things a person can talk about a question is after, learned from tens of thousands of ways of asking
// (scenarios/asked/<id>.yaml, tools/train_asked.py). Every word and word pair has a small vector and so has every topic: a
// fact, a follow-up, a side issue, a small answer. The question is the sum of its words, and the topic it points at most is
// what it's after. Deterministic, no model calls.
import W from '../data/wordvecs.js';
const STOP = new Set(`a an the and or of to in on at by for with is are was were be been do does did you your i me my we our us it its this that there they them their have has had would could can will if from as so any u ur`.split(' '));
const SUFFIX = ['ations', 'ation', 'ments', 'ment', 'ings', 'ing', 'ions', 'ion', 'ers', 'ies', 'ied', 'able', 'es', 'ed', 'er', 'ly', 's'];
const stem = w => { for (const x of SUFFIX) if (w.endsWith(x) && w.length - x.length >= 3) { w = w.slice(0, -x.length); break; } return w.slice(0, 6); };
// "Can you tell me about the pile?" asks what "the pile?" asks: the way in says nothing about the subject.
const LEAD = /^\s*(?:(?:hi|hey|hello|ok|okay|so|and|well|sorry|quick one|quick question)\b[ ,:!.]*)*(?:(?:can|could|would|will) (?:you|u) (?:please )?|please |i'?d like to (?:know|hear|understand) |i want to (?:know|understand) )?(?:(?:tell|walk|show|talk) (?:me|us) (?:a (?:bit|little) (?:more )?|more )?(?:about|through)? ?|(?:describe|explain)(?: to me)? )?/;
const PAIR = 0.5, MOST = 24;
export function feats(q) {
  const raw = String(q).toLowerCase().replace(LEAD, '').replace(/['\u2019]/g, '').match(/[a-z0-9]+/g) || [], t = raw.map(stem), f = new Map();
  t.forEach((s, i) => { if (!STOP.has(raw[i])) f.set(s, 1); if (i && !f.has(t[i - 1] + '_' + s)) f.set(t[i - 1] + '_' + s, PAIR); });
  return f;
}
const bytes = b64 => { const s = atob(b64), a = new Int8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = (s.charCodeAt(i) << 24) >> 24; return a; };
let words = null;
const load = () => { if (!words) { const at = new Map(); W.words.split(' ').forEach((w, i) => at.set(w, i)); words = { at, v: bytes(W.v), none: bytes(W.none.v) }; } return words; };
// The questions a scenario itself gives for a topic (sample questions, triggers): asked word for word, they mean that topic.
const plain = q => (String(q).toLowerCase().replace(LEAD, '').match(/[a-z0-9]+/g) || []).join(' ');
const OWN = new WeakMap();
export function ownQuestion(sc, q, who) {
  if (!OWN.has(sc)) {
    const m = new Map(), add = (w, id, qs) => (qs || []).forEach(x => { const k = w + '|' + plain(x); if (!m.has(k)) m.set(k, id); });
    for (const f of sc.facts) add(f.holder, f.id, [...(f.sample_questions || []), ...(f.triggers || [])]);
    for (const f of sc.facts) if (f.follow_up) add(f.holder, f.id + '+', [...(f.follow_up.sample_questions || []), ...(f.follow_up.triggers || [])]);
    for (const c of sc.cast) for (const k of c.knows || []) add(c.id, k.id, k.sample_questions);
    OWN.set(sc, m);
  }
  return OWN.get(sc).get(who + '|' + plain(q)) || null;
}
const CACHE = new WeakMap();
const FACT = /^[A-QS-Z]\d+[a-z]?$/;
function index(sc) {
  if (CACHE.has(sc)) return CACHE.get(sc);
  const who = {};
  for (const f of sc.facts) who[f.id] = who[f.id + '+'] = f.holder;
  for (const d of sc.delivery || []) who[d.id] = d.holder;
  for (const c of sc.cast) {
    for (const r of c.red_herrings || []) who[r.id] = c.id;
    for (const k of c.knows || []) who[k.id] = c.id;
    for (const k of Object.keys(c.asides || {})) who[`A_${c.id}_${k}`] = c.id;
  }
  const v = bytes(sc.asked.v), idx = { v, topics: sc.asked.topics.map((id, i) => ({ id, i, who: who[id], fact: FACT.test(id) })).filter(t => t.who) };
  // A finding with something behind it has a second vector for either, used once somebody has told the player (tools/train_heard.py).
  const h = sc.asked.heard; if (h) { const hv = bytes(h.v), D = W.dim, k = h.unit / sc.asked.unit; idx.again = new Map(h.topics.map((id, i) => [id, Float32Array.from(hv.subarray(i * D, (i + 1) * D), x => x * k)])); }
  CACHE.set(sc, idx); return idx;
}
// What this person could be asked about here (their own topics, and the facts their colleagues hold), best first:
// [{ id, who, p }], p from 0 to 1 and adding up to 1. `known`: how much of the question is made of words seen before.
// `heard`: read it as a question to somebody who has already told the player something.
export function rankAsked(sc, q, who, heard = false) {
  const { at, v, none } = load(), idx = index(sc), D = W.dim, h = new Float32Array(D); let n = 0, seen = 0, all = 0;
  for (const [k, z] of feats(q)) {
    const word = !k.includes('_'), has = at.has(k); if (word) { all++; if (has) seen++; }
    if ((!has && !word) || n >= MOST) continue; // a word never seen counts as an odd one ("?")
    const i = has ? at.get(k) : at.get('?'); n++;
    for (let d = 0; d < D; d++) h[d] += z * v[i * D + d];
  }
  let m = 0; for (const x of h) m += x * x; m = Math.sqrt(m);
  const known = all ? seen / all : 0; if (!m) return { known, list: [], wide: [] };
  const room = idx.topics.map(t => { const v = heard && idx.again?.get(t.id); let s = 0; for (let d = 0; d < D; d++) s += h[d] * (v ? v[d] : idx.v[t.i * D + d]); return { id: t.id, who: t.who, fact: t.fact, p: s / m * sc.asked.unit * W.scale }; });
  let e = 0; for (let d = 0; d < D; d++) e += h[d] * none[d]; const nothing = { id: 'NONE', who, p: e / m * W.none.unit * W.scale }; // nothing they could answer
  const soft = ts => { const hi = Math.max(...ts.map(t => t.p)), out = ts.map(t => ({ id: t.id, who: t.who, p: Math.exp(t.p - hi) })), sum = out.reduce((a, t) => a + t.p, 0); for (const t of out) t.p /= sum; return out.sort((a, b) => b.p - a.p); };
  // `wide`: the same question against everything anybody here can talk about, so a person can tell that it's a colleague's.
  return { known, list: soft([...room.filter(t => t.who === who || t.fact), nothing]), wide: soft([...room, nothing]) };
}

// How near two pieces of text are in what they are about, -1 to 1, by the same word vectors.
const SENT = new Map();
function sumOf(text) {
  if (SENT.has(text)) return SENT.get(text);
  const { at, v } = load(), D = W.dim, h = new Float32Array(D); let m = 0;
  for (const [k, z] of feats(text)) { const i = at.get(k); if (i !== undefined) for (let d = 0; d < D; d++) h[d] += z * v[i * D + d]; }
  for (const x of h) m += x * x; m = Math.sqrt(m) || 1; for (let d = 0; d < D; d++) h[d] /= m; if (SENT.size > 4000) SENT.clear(); SENT.set(text, h); return h;
}
const sentences = t => String(t || '').split(/(?<=[.!?])\s+/).filter(x => /[a-z]/i.test(x));
export function nearest(q, text) { const a = sumOf(q); let best = -1; const S = sentences(text); S.forEach((s, i) => { for (const x of i + 1 < S.length ? [s, s + ' ' + S[i + 1]] : [s]) { const b = sumOf(x); let c = 0; for (let d = 0; d < a.length; d++) c += a[d] * b[d]; if (c > best) best = c; } }); return best; }
