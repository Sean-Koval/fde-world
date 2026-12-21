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
