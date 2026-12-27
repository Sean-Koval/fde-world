// Is this question an introduction (who are you, what's your job, title or remit, and nothing else) or about the work ("what's your
// role in approvals?")? Learned from some 2,500 ways of asking (scenarios/asked/_intro.yaml, tools/train_intro.py): every word, pair
// and triple has a weight, and they add up. Deterministic, no model calls.
import I from '../data/introwords.js';
const SAME = { u: 'you', ur: 'your', r: 'are', pls: 'please', plz: 'please' };
const esc = w => w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
let weights = null, usual = null;
const load = () => { if (!weights) { weights = new Map(); for (const [v, l] of Object.entries(I.w)) for (const k of l.split('|')) weights.set(k, +v); usual = new Set(I.usual.split(' ')); } return weights; };
// Whoever is asked and wherever they work, it is the same question.
export function introTokens(q, sc = null) {
  let t = String(q).slice(0, 600).toLowerCase().replace(/\u2019/g, "'");
  if (sc) {
    t = t.replace(new RegExp(`(?<![a-z])${esc(sc.company)}(?![a-z])`, 'g'), 'ourplace');
    for (const c of sc.cast) { const n = c.name.split(/\s+/).filter(w => !/\./.test(w)).map(esc); t = t.replace(new RegExp(`(?<![a-z])(?:(?:dr|mr|ms|mrs)\\.? )?(?:${n.join(' ')}|${n.join('|')})(?![a-z])`, 'g'), 'someone');
      const role = String(c.role || '').replace(/\s*\([^)]*\)\s*$/, ''); if (role) t = t.replace(new RegExp(`(?<![a-z])${esc(role)}(?![a-z])`, 'g'), 'theirjob'); }
  }
  t = t.replace(/\b(what|who|where|how|that|it|there)'s\b/g, '$1 is').replace(/\b(what|who|where)s\b/g, '$1 is').replace(/\b(you|they|we)'re\b/g, '$1 are').replace(/\bi'm\b/g, 'i am').replace(/\bi'd\b/g, 'i would');
  return (t.replace(/'/g, '').match(/[a-z0-9]+/g) || []).map(w => (Object.hasOwn(SAME, w) ? SAME[w] : w)).slice(0, 40);
}
// Above 0 it is more likely an introduction than not; every point is about 2.7 times as likely.
export function introScore(q, sc = null) {
  const w = load(), t = ['^', ...introTokens(q, sc), '$'], seen = new Set(); if (t.length < 3) return -9;
  for (let i = 0; i < t.length; i++) { if (i && i < t.length - 1) seen.add(t[i]); if (i) seen.add(t[i - 1] + ' ' + t[i]); if (i > 1) seen.add(t[i - 2] + ' ' + t[i - 1] + ' ' + t[i]); }
  // Words nobody uses to ask who somebody is ("refills", "approvals") say what the question is really about.
  const odd = t.slice(1, -1).filter(x => !usual.has(x)).length; for (let i = 1; i <= Math.min(odd, 4); i++) seen.add('?' + i);
  let s = I.base; for (const k of seen) s += w.get(k) || 0;
  return s / 100;
}
