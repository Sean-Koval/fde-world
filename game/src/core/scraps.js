// Real words that still say nothing: work words dropped in at random ("claims speed model"), a word in each box, or bits of
// the case text cut out and pasted in. Every box passes the sense check on its own, so this looks at a whole card. It asks
// how people write, not whether they are right: sentences and notes hold together with small words (the, to, of, when),
// about four in ten of them; random words don't. A card that is only scraps is capped (scoring.js), never emptied.
// Calibrated in tests/round/nonsense.test.mjs on rounds by people who saw only the case facts: no strong, middling, casual,
// terse or plain-worded card is called scraps. Pure logic, no DOM.
export const SCRAP_CAP = 1.75;
const tok = t => (typeof t === 'string' ? t.toLowerCase().replace(/[’']/g, '').match(/[a-z]+|\d[\d,.]*%?/g) || [] : []);
// The case as the player read or heard it.
const TOLD = new WeakMap();
function told(sc) {
  let t = TOLD.get(sc); if (t) return t; const b = sc.brief || {};
  t = ' ' + [b.situation, b.stated_ask, ...[].concat(b.public_numbers || []), ...(sc.facts || []).flatMap(f => [f.say, f.follow_up && f.follow_up.text])].flatMap(tok).join(' ') + ' '; TOLD.set(sc, t); return t;
}
const HANG = new Set('the a an of and or but than because while our their your its into every each when if my who'.split(' '));
// boxes: the card's words, box by box. Returns { why, held }: why is 'cut' (copied out of the case), 'loose' (words with
// nothing joining them), 'few' (no box says a whole thing) or ''; held is how many boxes do.
export function scraps(sc, boxes, join, { low = 0.26 } = {}) {
  const b = boxes.map(tok).filter(w => w.length), three = b.filter(w => w.length >= 3), ties = w => w.filter(x => join.has(x) || /\d/.test(x)).length;
  if (!b.length) return { why: '', held: 0 };
  const T = told(sc), cut = three.filter(w => T.includes(` ${w.join(' ')} `)), own = three.filter(w => !cut.includes(w)), held = own.filter(w => ties(w)).length;
  if (three.length >= 2 && cut.length * 2 >= three.length) return { why: 'cut', held };
  const long = own.filter(w => w.length >= 4), n = long.reduce((a, w) => a + w.length, 0);
  // Fewer small words than anybody writes with; or few of them, and one box in ten or more stops on one ("claims review the").
  const rate = n ? long.reduce((a, w) => a + ties(w), 0) / n : 1, hang = own.filter(w => HANG.has(w[w.length - 1])).length;
  if (long.length >= 3 && (rate < low || (rate < 0.36 && hang * 10 >= own.length && hang))) return { why: 'loose', held };
  return { why: held ? '' : 'few', held, rate };
}
const PEOPLE = /\b(team|teams|staff|people|person|someone|humans?|nurses?|doctors?|clinicians?|coders?|clerks?|agents?|advis[oe]rs?|teachers?|faculty|engineers?|technicians?|techs?|inspectors?|adjusters?|underwriters?|attorneys?|lawyers?|partners?|associates?|paralegals?|analysts?|examiners?|reviewers?|specialists?|coordinators?|dispatchers?|supervisors?|managers?|leads?|chiefs?|directors?|operators?|brokers?|buyers?|merchandisers?|pharmacists?|counselors?|graders?|experts?|officers?|reps?|us|we|me|them|they)\b/i;
const OFTEN = /\b(\d+|daily|weekly|monthly|quarterly|nightly|every|each|per|a (day|week|month|quarter)|always|ongoing|first (week|month)|sample\w*|spot.?check\w*)\b/i;
// An eval set can be true in very few words ("Expired scans", "Dana", "weekly"), so there the boxes are read by what they
// are for: who marks the answers, who looks again and how often, and where the player stands on the judge.
// (Only asked where few boxes say a whole thing, or where the words hardly hold together.)
export function thinSet(sc, e, judge) {
  const names = new Set((sc.cast || []).flatMap(c => tok(c.name))), who = t => PEOPLE.test(t || '') || tok(t).some(w => names.has(w));
  return [who(e.from), who(e.after) || OFTEN.test(e.after || ''), /^\W*(no|nope|nah|not|never|yes|yeah|only|maybe)\b/i.test(judge || '')].filter(Boolean).length < 2;
}
