// What the customer says while you draw. They never say what's wrong: they ask what somebody watching would ask when a
// piece doesn't explain itself. Each kind once a round, and never more than one at a time. No DOM.
import { outs, touches } from './board.js';
import { firstName, words } from '../text.js';

const VAGUE = /^(the )?(ai|model|llm|system|process(es|ing)?|step \d*|handle(s)? (it|this)|do(es)? (it|the work|stuff)|review|check|validate|agent|magic|logic|output|input|human( in the loop)?|person|user|staff|rules?|code)( (it|step|handles? it))?\.?$/i;
export function remark(sc, b, seen = [], { easy = false } = {}) {
  const say = (k, at, t) => (seen.includes(k) ? null : { k, at, t }), n = b.nodes, st = n.filter(x => x.k === 'step'), typed = x => String(x.t || '').trim();
  const who = sc.cast[seen.length % sc.cast.length], names = sc.cast.map(c => firstName(c.name).toLowerCase()), l = [];
  const vague = st.find(x => typed(x) && VAGUE.test(typed(x))); if (vague) l.push(say('vague', vague.id, `"${typed(vague)}". If I told my team that's the plan, what would they say it does?`));
  if (n.length >= 3 && !n.some(x => x.k === 'in')) l.push(say('start', n[0].id, 'I\'m lost already. What lands on our side first?'));
  const q = b.edges.find(e => !e.v && (n.find(x => x.id === e.b) || {}).k === 'sys'); if (q) l.push(say('touch', q.b, 'Is that one only looking at our system, or changing it?'));
  const per = st.find(x => x.who === 'person' && typed(x) && words(x.t) <= 3 && !names.some(m => x.t.toLowerCase().includes(m))); if (per) l.push(say('who', per.id, 'Which of us is that, exactly?'));
  const lone = n.length >= 5 && n.find(x => typed(x) && !b.edges.some(e => e.a === x.id || e.b === x.id)); if (lone) l.push(say('lone', lone.id, 'What does this one have to do with the rest?'));
  const end = n.length >= 5 && st.find(x => !outs(b, x.id).length && !touches(b, x.id).length && x.who !== 'person' && b.edges.some(e => e.b === x.id)); if (end) l.push(say('end', end.id, 'And then what? It looks like it stops there.'));
  const m = st.filter(x => x.who === 'model'); if (easy && n.length >= 6 && m.length && m.every(x => !String(x.fail || '').trim())) l.push(say('down', m[0].id, 'We had an outage in March. What does my team do when this part doesn\'t answer?'));
  const pick = l.find(Boolean); return pick ? { ...pick, who: who.id } : null;
}
// Something to say as the drawing starts, when it holds, and when it breaks in front of them.
export const OPEN = ['Go ahead. Start with what lands on our desk and I\'ll tell you when I\'m lost.', 'I brought coffee. Walk me through it from the top.', 'I\'ve sat through a lot of diagrams. Show me one real case going through it.'];
export const after = (held, of) => held === of ? 'That one I could explain to my own team.' : held === 0 ? 'So none of those would have made it.' : of - held === 1 ? 'That last one worries me. We get those.' : `${of - held} of those went wrong, and I recognize every one of them.`;
