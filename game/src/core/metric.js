// Is the problem card's metric the outcome this customer needs? The compiled patterns (checks.metric_good_re and
// metric_bad_re) are pairs of words taken from the answer key's own metric, so an honest metric in other words missed
// them, even some the key lists under also_accept. This reads the metric three ways: the compiled pattern, words in
// common with a metric the key accepts, and a baseline the player heard from someone together with what that person was
// talking about. A metric that counts use of the tool, or how much of the ask got done, scores 1.
import { test, gstems, gnums } from './text.js';

// Words a metric in any case uses: sharing these says nothing about this case.
const ANY = gstems('share percent percentage number count rate total average median mean typical time times hours minutes days weeks months month week year quarter business date from with without within after before until under over more less than that they them their this these those have been being gets getting take takes taken half every each still only first last next today never actually really where when which what does done case cases thing things work people person team teams customer customers client clients handled processed resolved completed automatically ' +
  'guardrail guardrails second metric named tracked alongside beside primary measured measure lower toward about target baseline');
const own = t => new Set([...gstems(t)].filter(w => !ANY.has(w)));
const shared = (a, b) => [...a].filter(w => b.has(w)).length;
const sentences = t => String(t || '').split(/(?<=[.!?;])\s+/);

// The metric is about the tool (what it did, who opened it), nobody was involved, or it happened "automatically".
// "Agents" alone are often people, so an agent counts as the tool only when the words say so.
const TOOL = /\b(ai|assistants?|models?|llms?|bots?|chat ?bots?|copilots?|claude|tools?|automation|software|pipeline|(ai|chat|virtual|autonomous) agents?|(by|from|through|via|using|with) (the |an )(\w+ )?agent|the agent (\w+ly )?(handles?|answers?|sends?|decides?|closes?|issues?|runs?|resolves?|\w+ed))\b/i;
const ROLE = '(human|person|people|anyone|anybody|staff|manual|adjuster|engineer|agent|nurse|clinician|doctor|clerk|analyst|teacher|advisor|associate|attorney|lawyer|partner|coordinator|reviewer|broker|classifier|specialist|underwriter|coder|rep|dispatcher|operator)s?';
const NOBODY = new RegExp('\\b(no|zero|without|w\\/?o(ut)?)( an?y?| the)? ' + ROLE + "\\b(?! (having to|ha[sd] to|chas\\w+|wait\\w*|call\\w*|answer\\w*|repl\\w*|response|assigned|available|picks? up))", 'i');
const AUTO = /\b(auto(matically|mated|mation|nomous(ly)?)|auto-\w+|auto-?(approv|pay|paid|resol|clos|den|cod|fil|issu|scor|publish|enrol|decid|releas|send|sent|repl)\w*|hands-?off|end[- ]to[- ]end|touchless|self-?serv\w*|containment|contained|deflect\w*)\b/i;
const USES = /\b(adoption|usage|active users|log-?ins?|clicks?( on)?|clicked|using the \w+ (agent|draft\w*))\b/i;
// The tool named inside a quality measure ("model drafts staff accept without edits") is not counting its use.
const QUALITY = /\b(accept\w*|agree\w*|wrong|errors?|mistakes?|edits?|correct\w*|miss(ed|es)?|overturn\w*|complain\w*|accura\w*|recall|precision)\b/i;
// A plain count of output: no wait, miss, error or share in it.
const COUNT = /^\W*(the )?(total |raw )?(number|count|volume|#|no\.?|how many|total)\b|\b(per|a|each|every) (day|week|month|hour|shift|quarter|person|advisor|agent)\W*$|\/ ?(day|wk|week|mo|month|hr|hour)\W*$/i;
const UNHAPPY = /\b(contacts?|calls?|questions?|complaints?|wait\w*|late|overdue|miss\w*|never|not|without|un\w{4,}|error\w*|wrong|bounc\w*|complain\w*|stall\w*|stuck|lost|lose\w*|denied|denials?|asking|chas\w*|repeat\w*|minutes|mins?|spen[dt]|budget|profit|hours?|hrs?|days?|cost|dollars|backlog|open|old\w*|again|second|delay\w*|fail\w*|hold|wrote|written off|unapp\w*|about|because)\b/i;

// Fits any company: never this case's outcome, whatever number sits beside it.
const VAGUE = /\b(satisfaction|csat|nps|happiness|morale|retention|growth|efficien\w*|productiv\w*|engagement)\b/i;

export function toolMetric(sc, m) {
  const t = String(m || '');
  if (!t.trim()) return false;
  // Every word of it comes from a metric the key accepts ("dollars recovered from model-flagged referrals").
  const w = own(t); if (w.size >= 3 && !NOBODY.test(t) && !AUTO.test(t) && accepted(sc).some(o => shared(w, o) === w.size)) return false;
  const q = QUALITY.test(t);
  if (!q && (TOOL.test(t) || USES.test(t))) return true;
  if (NOBODY.test(t) || (AUTO.test(t) && !q)) return true;
  const ask = own((sc.brief || {}).stated_ask);
  const c = t.replace(/\b(per|a|each|every) (day|week|month|quarter|shift|hour)\W*$/i, '');
  return COUNT.test(t) && !UNHAPPY.test(c) && shared(own(c), ask) >= 1 && !/\$|\bdollars?\b/.test(t);
}
// The part of an accepted metric before its conditions: "..., from 41% to 20%, if abandonment is a guardrail".
const accepted = sc => { const m = ((sc.answer_key || {}).primary_metric) || {}; return [m.name, ...(m.also_accept || []).map(x => String(x).split(/, (?:from|if|to|measured|reported|toward)\b/)[0])].filter(Boolean).map(own); };
// Words of the customer's mistaken belief that no accepted metric uses: a metric about those measures the wrong thing.
export function beliefWords(sc, ok = accepted(sc)) {
  const f = (sc.facts || []).find(x => x.kind === 'misbelief'); if (!f) return new Set();
  return new Set([...own(sentences(f.text)[0])].filter(w => !ok.some(o => o.has(w))));
}
// Returns { score 1-4, kind: 'blank' | 'tool' | 'good' | 'other' }. A right metric needs numbers on both ends for a 4.
export function metricScore(sc, p) {
  const ck = sc.checks || {}, m = String(p.metric || '').trim(), pr = String(p.problem || '').trim(), pt = [p.problem, p.metric].join(' ');
  if (!m && !pr) return { score: 1, kind: 'blank' };
  if (test(ck.metric_bad_re, pt) || toolMetric(sc, m)) return { score: 1, kind: 'tool' };
  const ok = accepted(sc), w = own(m), off = shared(w, beliefWords(sc, ok));
  if (VAGUE.test(m)) return { score: 2, kind: 'other' };
  const num = s => /\d/.test(s || ''), full = num(p.base) && num(p.target) ? 4 : 3;
  // A good metric in the problem sentence counts only when the metric box is blank.
  if (!off && test(ck.metric_good_re, m || pr)) return { score: full, kind: 'good' };
  if (!off && ok.some(o => shared(w, o) >= 2)) return { score: full, kind: 'good' };
  // Heard: the baseline is a figure somebody gave, and the metric is about what they said it for.
  const b = gnums(p.base);
  if (!off && b.size) for (const t of [...(sc.facts || []).filter(f => f.kind !== 'misbelief').map(f => [f.text, f.say].filter(Boolean).join(' ')), ...[].concat((sc.brief || {}).public_numbers || [])]) {
    for (const s of sentences(t)) { const n = gnums(s); if ([...b].some(x => n.has(x)) && shared(w, own(s)) >= 1) return { score: full, kind: 'good' }; }
  }
  return { score: 2, kind: 'other' };
}

// The number somebody wrote and the unit it is in: "5 minutes by week 4" is 5 minutes, and the week is a deadline.
// -> { v: number | null, u: '%' | 'minutes' | 'hours' | 'days' | 'weeks' | 'months' | 'seconds' | '$' | undefined }
const UNITS = [[/^(%|percent)/i, '%'], [/^sec/i, 'seconds'], [/^min/i, 'minutes'], [/^h(ou)?rs?/i, 'hours'], [/^day/i, 'days'], [/^w(ee)?k/i, 'weeks'], [/^mo/i, 'months'], [/^dollar/i, '$']];
const WHEN = /\b(by|within|in|before|after|from|until|over|during|inside|next|first|last|for|every|per)( the)?( (next|first|last))?( about)?\s*$|\b(day|week|month|quarter|year)s?\s*#?$/i;
export function measured(text) {
  const t = String(text || '').replace(/(\d),(?=\d{3})/g, '$1'), all = [];
  for (const m of t.matchAll(/(\$\s*)?(-?\d+(?:\.\d+)?)(\s*[kKmM]\b)?\s*(%|percent\b|sec(?:ond)?s?\b|min(?:ute)?s?\b|h(?:ou)?rs?\b|days?\b|w(?:ee)?ks?\b|months?\b|dollars?\b)?/g)) all.push({ v: +m[2], u: m[1] ? '$' : m[4] ? (UNITS.find(x => x[0].test(m[4])) || [])[1] : undefined, when: WHEN.test(t.slice(0, m.index)) });
  return all.find(x => x.u && !x.when) || all.find(x => !x.when) || all[0] || { v: null, u: undefined };
}
