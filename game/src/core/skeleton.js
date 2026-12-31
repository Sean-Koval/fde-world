// Walking skeleton: a strong first slice is a thin path from real input to someone who uses (or checks) the output.
// A "foundations first" slice (a pipeline, a platform, requirements, synthetic data, everything at once) that never
// reaches a real person or a real outcome is not a first slice yet. Used by the plan card's slice sub-score.
const FOUNDATION = /\b(synthetic|mock(ed)?|fake|dummy|toy|made-?up|requirements?|workshops?|infrastructure|platform|pipeline|data lake|warehouse|set ?up|foundations?|groundwork|fine-?tun\w*|train(ing)? (a|the|our) model|proof of concept|poc|demo|prototype|everything|all at once|full (solution|system|rollout|build)|end state|whole (system|thing)|integrat\w+ with (all|every)|stand(ing)? up|ingest\w* (all|every)|vector (db|database|store|index)|embed\w* (all|every))\b/i;
const REACHES = /\b(shadow|suggest\w*|draft\w*|review\w*|staff|agents?|advisors?|nurses?|engineers?|coordinators?|adjusters?|specialists?|brokers?|clerks?|teachers?|students?|members?|customers?|patients?|underwriters?|associates?|attorneys?|desk|queue|one team|pilot team|users?|compar\w*|against|back-?test\w*|replay\w*|live|pilot|real|past|closed|last \d|\d+ (weeks?|days?|months?) of)\b/i;
export function skeletonCheck(slice) {
  const t = String(slice || '').trim();
  if (!t) return { ok: true, foundation: false };
  const foundation = FOUNDATION.test(t), reaches = REACHES.test(t);
  return { ok: !(foundation && !reaches), foundation, reaches };
}
export const SKELETON_GAP = 'Your first slice builds groundwork nobody uses yet. Make it a thin path from real input to a person who checks the output, like a shadow run on two weeks of real cases, then add parts.';
// A slice that takes on everything at once isn't a first slice, whatever numbers sit beside it: the full launch, every
// site, everyone, "the scope stays the same". Naming a few of something (one plant, 12 advisors) makes it a slice again.
const EVERYTHING = /\b(full|complete|entire|whole|end-to-end|same full) (\w+ ){0,2}(launch|agent|assistant|chatbot|automation|rollout|roll-out|scope|system|copilot|release)\b|\bfull automation\b|\b(scope (stays|is) the same|same scope|approach is unchanged|goes ahead (as planned|for everyone))\b|\ball \d[\d,]* (\w+ ){0,2}(members|messages|sites|toys|items|documents|terminals|clinics|states|stores|trials|findings)\b|\b(in|at|to|for|across) all (of )?(the |our |its )?(\w+ )?(clinics|plants|schools|terminals|members|students|patients|customers|teams|states|sites|brokers|advisors|regions|carriers)\b|\bfor (everyone|every \w+)\b|\bbulk[- ]approv\w*|\bin bulk\b/i;
const A_FEW = /\b(one|two|three|four|five|a single|a few|\d{1,2}) (\w+ ){0,3}(plants?|teams?|offices?|clinics?|terminals?|regions?|states?|advisors?|teachers?|schools?|brokers?|hospitals?|analysts?|reviewers?|nurses?|programs?|trials?|importers?|clients?|counties|districts?|reps?|specialists?|categor\w+|services?|units?|weeks? of)\b|\b(only|just) (the |one |for |on )/i;
export const takesEverything = slice => { const t = String(slice || ''); return EVERYTHING.test(t) && !A_FEW.test(t); };
export const BIG_GAP = 'Your first slice takes on everything at once. Pick one team, one site or one kind of case, and say who checks the output there first.';
// Exit criteria that count use or automation ("90% of advisors use it", "80% handled without a person") say it shipped,
// not that it works.
const USE = /\b(us(e|es|ed|ing) (it|the \w+|their|this)|adopt\w*|containment|automat\w*|logging in|log in|on schedule|without (a person|an? \w+|staff|individual)|satisfaction|feature complete|(is |go(es)? |gone )?live\b|launched|published|processed|(have|has) been sent|handled by)\b/i;
const WORKS = /\b(wrong|errors?|miss(ed|es|ing)?|catch|caught|agree\w*|match\w*|right|correct|accura\w*|recall|precision|found|zero|none|no more than|at least \d+ ?% of (the )?(known|past)|drop\w*|falls?|fewer|from \d|down|under|below|less than|edits?|checked|labell?ed|stops?)\b/i;
export const countsUse = exit => USE.test(exit || '') && !WORKS.test(exit || '');
export const USE_GAP = 'Your exit criteria say it got used, not that it works. Add how often it is right, what it must never miss, and who checked.';
