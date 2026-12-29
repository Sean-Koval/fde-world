// They have told the player something, and the next question is about it: does it ask for the same thing again, or for what lies
// behind it? Learned from thousands of both (scenarios/asked/_heard.yaml, tools/train_again.mjs). What a question is about differs at
// every company, so its words are read by where they come from: O words of the question that found the answer, A words of the answer,
// D words that only the detail behind it uses, x anything else. What is left ("what happens to the ones that A", "how many O A") is the
// same everywhere. Deterministic, no model calls.
import G from '../data/againwords.js';
import { stems } from './understand.js';
import { nearest } from './asked.js';
const PLAIN = new Set(`a an the and or of to in on at by for with from is are was were be been being do does did done you your i me my we our us it its this that these those there they them their he she his her have has had having can could would will should may might must if as so any some all no not than then too also just only ever never always usually still yet already again back up down out off over under about around after before during until when while where why who whose whom which what how many much more most less long often far soon else other others another same new first last next one ones once every each both few lot lots bit kind sort type really actually exactly roughly about per between because since like get gets got go goes going gone come comes came happen happens happened happening make makes made take takes took keep keeps end ends ended turn turns mean means meant know knows knew sure say says said tell told ask asked think find found see seen show shows look looks looking need needs want wants let lets thing things something anything nothing anybody anyone somebody someone nobody people person part number numbers figure share percent percentage portion proportion fraction average total rate ratio reason reasons cause causes caused behind due result matter matters problem issue case cases time times day days week weeks month months year years today now currently here ok okay so well right sorry please thanks curious wondering interested understand remind repeat instead without within`.split(/\s+/));
const text = q => (String(q || '').slice(0, 600).toLowerCase().replace(/[\u2019']/g, '').match(/\d+%?|[a-z]+/g) || []).slice(0, 40);
const one = w => { const s = stems(w); return s.size ? [...s] : []; };
export const roles = (f, asked) => ({  a: f.say, d: f.follow_up?.say || f.follow_up?.text || '', o: String(asked || ''), O: stems(String(asked || '').toLowerCase()), A: stems(`${f.say} ${f.short || ''}`.toLowerCase()), D: stems(`${f.follow_up?.say || ''} ${f.follow_up?.text || ''}`.toLowerCase()) });
export function againFeats(q, W, lean) {
  const t = text(q).map(w => { if (/^\d/.test(w)) return '#'; if (PLAIN.has(w)) return w; const s = one(w); if (!s.length) return w; for (const k of ['O', 'A', 'D']) if (s.some(x => W[k].has(x))) return k; return 'x'; });
  const f = new Map(), put = (k, v = 1) => f.set(k, v), p = ['^']; for (const w of t) if (!(w === p.at(-1) && w.length === 1)) p.push(w); p.push('$');
  for (let i = 1; i < p.length; i++) { if (i < p.length - 1) put(p[i]); put(p[i - 1] + ' ' + p[i]); if (i > 1) { put(p[i - 2] + ' ' + p[i - 1] + ' ' + p[i]); put(p[i - 2] + ' _ ' + p[i]); } }
  const c = t.filter(w => /^[OADx]$/.test(w)), n = c.length || 1; for (const k of ['O', 'A', 'D', 'x']) put('%' + k, c.filter(w => w === k).length / n);
  const have = new Set(text(q).flatMap(one)); put('%left', W.O.size ? [...W.O].filter(w => !have.has(w)).length / W.O.size : 1); put('%n', Math.min(c.length, 8) / 8);
  const a = nearest(q, W.a), d = nearest(q, W.d), o = nearest(q, W.o); put('%a', a * 2); put('%d', d * 2); put('%o', o * 2); put('%a-d', (a - d) * 3); put('%o-d', (o - d) * 3); put('%ao', Math.max(a, o) * 2);
  put('%lean', Math.max(-6, Math.min(6, lean)) / 2); return f;
}
let weights = null;
// Above 0: more likely the same again. Below: more likely what lies behind it. Every point is about 2.7 times as likely.
export function againScore(q, W, lean) {
  if (!weights) { weights = new Map(); for (const [v, l] of Object.entries(G.w)) for (const k of l.split('|')) weights.set(k, +v); }
  let s = G.base; for (const [k, v] of againFeats(q, W, lean)) s += v * (weights.get(k) || 0); return s / 100;
}
