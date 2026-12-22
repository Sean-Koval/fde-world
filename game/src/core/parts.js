// Does a plan cover the parts a strong plan has, and does a re-plan answer the news? The plain word check (covers in
// text.js) needs the answer key's own words, so "work out who's writing and what they're allowed to change" missed
// "triage by request type and sender authority". This also reads the job a part does (sort, draft, check with a person,
// measure...), so everyday words count, but a job alone is never enough: a word about this case has to match too.
import { covers, gstems } from './text.js';

// One job per line. A word can name more than one.
const JOBS = {
  sort: /\b(sort\w*|triag\w*|classif\w*|categor\w*|split\w*|bucket\w*|separate|pick out|work out (what|who|which)|figure out (what|who|which)|tell apart|group\w*|label (each|every)|types?|route\w*|routing)\b/i,
  rank: /\b(rank\w*|priorit\w*|queue\w*|order(ed)? by|(sort|order)\w* by|first in line|jump\w*|top of|worst first|riskiest|most urgent)\b/i,
  extract: /\b(extract\w*|captur\w*|pull(s|ing|ed)?|reads?|reading|fields?|key(s|ed)? in|re-?key\w*|transcri\w*|structured|scan\w*|intake|parse\w*|turns? \w+( \w+)? into|digiti[sz]e\w*|typed)\b/i,
  draft: /\b(draft\w*|writ(e|es|ing|ten)|prep\w*|suggest\w*|propos\w*|recommend\w*|redlin\w*|assembl\w*|build(s|ing)? the|put together|packet|package|pack)\b/i,
  tell: /\b(tell(s|ing)?|told|messag\w*|notif\w*|notice\w*|text(s|ed)?|e-?mails?|letters?|repl(y|ies)|answers?|warn\w*|alert\w*|ask(s|ing)?|requests?|chas(e|es|ing)|remind\w*|nudg\w*|outreach|contact\w*|call(s|ing)?|let \w+ know|explain\w*|updates?|status)\b/i,
  person: /\b(approv\w*|sign(s|ed|ing)?[- ]?(off)?|signature|decid\w*|decisions?|confirm\w*|review\w*|edits?|human|by hand|final say|has the last word|accepts? or rejects?|reject\w*|second (person|pair)|stays? with|hand(s|ed)?[- ]?(off|over|to)|handoff|escalat\w*|goes to|go to|sent to|routed? to|page(s|d)?|never by|can'?t (send|approve|pay|decide|release|deny|submit))\b/i,
  gap: /\b(missing|incomplete|complete\w*|unreadable|legib\w*|blurr?y|readable|not there|left out|expired|gaps?|unclear|vague|bad|wrong[- ]\w+)\b/i,
  clock: /\b(deadlines?|clocks?|timers?|due|overdue|sla|time limits?|cut-?offs?|within (a |an |the )?(\w+ )?(minutes?|hours?|days?)|in minutes|same[- ]day|day[- ]\d+|\d+[- ]?(min|hr|hour|day)s?|statutes?|expir\w*|urgent\w*)\b/i,
  who: /\b(identit\w*|verif\w*|log-?in|logged in|log in|one[- ]time code|who'?s (writing|asking|calling)|authenticat\w*|authority|authori[sz]\w*|allowed to|consent\w*)\b/i,
  danger: /\b(red flags?|hazard\w*|emergenc\w*|danger\w*|self[- ]harm|threats?|abuse|sparking|disclosure|safety|fraud\w*|risk\w*|medical)\b/i,
  lookup: /\b(look\w*[- ]?up|quer(y|ies)|database|db|read[- ]only|api|straight from|source of truth|official|system|on file|by rules?|rules?|check\w* against|match\w*|cross-?check\w*)\b/i,
  proof: /\b(cit(e|es|ed|ing|ation)|quot\w*|evidence|sources?|proof|supports?|reasons?|page number|with the (line|section|rule))\b/i,
  measure: /\b(measur\w*|track\w*|eval\w*|audit\w*|validat\w*|sampl\w*|score (it )?(against|vs)|check(s|ed)? (quality|against|vs|every)|re-?check a|vs|versus|compare\w*|count(s|ing)?|recall|hold-?out|test (it |for |on |against )|log(s|ged)? (who|every|all|each)|labell?ed|hand[- ]check\w*|metrics?|analytics|baseline|weekly report on|spot[- ]check\w*|qc)\b/i,
};
const jobsOf = t => new Set(Object.keys(JOBS).filter(k => JOBS[k].test(t)));
// The part hands a decision to the machine. It can't cover a part whose point is that a person decides.
const AUTO = /\b(auto(matic(ally)?|mat\w+)?[- ]?(approv\w*|pay\w*|clos\w*|send\w*|post\w*|den(y|ies)|issu\w*|releas\w*|quot\w*)?|instant(ly)?|by itself|on its own|without (a |any )?(human|person|review\w*|approval|waiting)|no (human|person|one) (in|needed)|straight to)\b/i;
const HELD = /\b(never|not|can'?t|cannot|no|nothing|only|suggest\w*|draft\w*|until|unless|person|human|staff|by rules?)\b/i;
// Words any case uses: sharing one says nothing about this case.
const ANY = gstems('with from into their them then each every that this when what which where before after over under only also first last same next work works working team teams people person staff human tool tools model system data case cases customer customers client clients time times days hours minutes week weeks month type types make makes done need needs check checks review reviews approve approves draft drafts reply replies message messages send sends answer answers status track tracks measure measures record records file files document documents documentation request requests evidence queue notice notices update updates quality');
const own = t => new Set([...gstems(t)].filter(w => !ANY.has(w)));
const shared = (a, b) => { let n = 0; for (const w of a) if (b.has(w)) n++; return n; };

const head = r => String(r).split(/[:(]|\s[-\u2013\u2014]\s/)[0];
const MEASURES = /\b(measure\w*|evals?|audit\w*|validation|analytics)\b/i;

// caseWords: stems that belong to this case, so "track accuracy and report" does not pass for measuring it.
export function partCovers(ref, part, caseWords) {
  const p = String(part || ''); if (!p.trim()) return false;
  const rj = jobsOf(ref), pj = jobsOf(p), handsOver = AUTO.test(p) && !HELD.test(p);
  if (handsOver && rj.has('person')) return false;
  if (covers(ref, p)) return true;
  if (handsOver) return false;
  const words = own(p), both = shared(own(ref), words);
  // Measuring: any part that measures something from this case.
  if (MEASURES.test(head(ref))) return pj.has('measure') && (both >= 1 || shared(caseWords || new Set(), words) >= 1);
  const jobs = shared(rj, pj);
  return both >= 1 && jobs >= 1 ? true : jobs >= 3 && shared(caseWords || new Set(), words) >= 1;
}
const WORDS = new WeakMap();
export function caseWordsOf(sc) {
  if (!WORDS.has(sc)) WORDS.set(sc, own([...(sc.facts || []).filter(f => f.kind !== 'misbelief').map(f => f.text), ((sc.answer_key || {}).primary_metric || {}).name].join(' ')));
  return WORDS.get(sc);
}
// Reference parts no plan part covers. One plan part can stand for two of them, not more: "read the claim email and pay
// it" shares words with half a decomposition without splitting anything.
const PER_PART = 2;
export function missingParts(sc, parts) {
  const cw = caseWordsOf(sc), ps = (parts || []).filter(x => String(x || '').trim());
  const ref = ((sc.answer_key || {}).reference_decomposition) || [], holds = ps.map(() => []);
  const place = (i, seen) => {
    for (let k = 0; k < ps.length; k++) {
      if (seen.has(k) || !partCovers(ref[i], ps[k], cw)) continue;
      seen.add(k);
      if (holds[k].length < PER_PART) { holds[k].push(i); return true; }
      for (let j = 0; j < holds[k].length; j++) if (place(holds[k][j], seen)) { holds[k][j] = i; return true; }
    }
    return false;
  };
  return ref.filter((r, i) => !place(i, new Set()));
}
// A person who decides, and a way to tell whether it works. A plan with neither stops at NO_CHECKS, unless every part is covered.
const CONTROL = /\b(approv\w*|decisions? (by|with|stay)|to (a |the )?(clinician|specialist|examiner|analyst|coordinator)s?|for (the |an? )?(analyst|reviewer|examiner|compliance)s?|compliance queue|sign(s|ed)?( |-)?(off)?|signature|decid\w*|confirm\w*|review\w*|edits?|human|person|people|by hand|hand(s|ed)?[- ]?(off|over)|escalat\w*|never|can'?t|cannot|only|call-?backs?|calls? back)\b/i;
const NO_CHECKS = 2.5;
export const hasChecks = parts => (parts || []).some(x => (CONTROL.test(x) && !(AUTO.test(x) && !HELD.test(x)) && !/\b(drop|cut|skip|remove|without|no|fewer|less) (the |a |any )?(\w+ )?(review\w*|approv\w*|human|person|sign-?off)|^approve anything/i.test(x)) || JOBS.measure.test(x));
// 1 to 4. A strong plan may leave one reference part out: the debrief already says nothing about a single gap.
export function partsScore(sc, missing, parts) {
  const n = (((sc.answer_key || {}).reference_decomposition) || []).length;
  const v = Math.max(1, Math.min(4, 1 + 3 * (n - missing.length) / Math.max(1, n - 1)));
  return parts && missing.length && !hasChecks(parts) ? Math.min(v, NO_CHECKS) : v;
}
// Does the re-plan answer the news? True when what it does now shares enough of the key's own recovery, beyond the words
// of the news itself, and at least one of those words is new since the first plan. An untouched plan never counts.
export function answersNews(sc, now, before) {
  const c = sc.curveball || {}, base = gstems([c.text, (sc.brief || {}).stated_ask].join(' '));
  const good = [...gstems(c.good_recovery)].filter(w => !base.has(w) && !ANY.has(w)); if (good.length < 4) return false;
  const t = gstems(now), was = gstems(before), hit = good.filter(w => t.has(w));
  return hit.length >= 3 && hit.length / good.length >= 0.15 && hit.some(w => !was.has(w));
}
// The other way to answer it: rewrite the plan around the news. Enough of the whole plan is new since the first one, and
// some of the new words are the news's own ("sign-off", "warehouse"). Swapping a word or two, or the news alone, is not.
export function rewrittenForNews(sc, all, before) {
  const news = gstems((sc.curveball || {}).text), was = gstems(before), fresh = [...gstems(all)].filter(w => !was.has(w) && !ANY.has(w));
  return fresh.length >= 15 && fresh.filter(w => news.has(w)).length >= 3;
}
