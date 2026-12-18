// How fast each case has to finish, on the design card's "Cost and speed" line. Real FDE design rounds ask for a
// latency target next to the cost: a chat where someone waits needs seconds, an alarm needs minutes, a back-office
// queue can run in hours or an overnight batch (which halves the price). The scenario's answer key says which
// (answer_key.design.speed: need live | minutes | hours | batch, and a one-line target); the compiler copies it to
// sc.speed. Shared by scoring (a design sub-score and a debrief line) and Sam's review question.

const SECS = /\b\d+(\.\d+)?\s*(ms|milliseconds?|s|secs?|seconds?)\b|real[- ]?time|\bp9[059]\b|latency|while (they|he|she|the \w+|an? \w+) (waits?|is on|are on)|stream(s|ing)?\b|instant(ly)?\b/i;
const MINS = /\b\d+\s*(min|mins|minutes?)\b|within (a|one|\d+) minutes?|event[- ]driven|as (it|they|each \w+) arrives?|on arrival|within (an|one|\d+) hours?/i;
const HOURS = /\b\d+\s*(hours?|hrs?|business days?|days?)\b|\b(a few|within) (hours|days)\b|\bbusiness days?\b|same[- ]day|within (a|one) (business )?day|next (morning|business day)/i;
const BATCH = /\bbatch|overnight|nightly|next morning|off[- ]peak/i;

// Does the player's text say how fast anything has to run?
export const saysSpeed = t => [SECS, MINS, HOURS, BATCH].some(r => r.test(t || ''));
export const speedOf = sc => (sc && sc.speed && sc.speed.need) ? sc.speed : null;

// 1 to 4, or null when the scenario has no speed line. Silence is a 2; a speed that fits is a 4; a speed for the
// wrong kind of job (overnight where someone waits, seconds where nobody does) is in between.
export function speedScore(sc, text) {
  const s = speedOf(sc); if (!s) return null;
  const t = String(text || ''), sec = SECS.test(t), min = MINS.test(t), hr = HOURS.test(t), bat = BATCH.test(t);
  if (!(sec || min || hr || bat)) return 2;
  switch (s.need) {
    case 'live': return sec ? 4 : min ? 3 : 2;
    case 'minutes': return (min || sec) ? 4 : hr ? 3 : 2;
    case 'hours': return (hr || min || bat) ? 4 : 3;
    default: return (bat || hr) ? 4 : 3; // batch
  }
}

const WHO = { live: 'Someone is waiting on each answer', minutes: 'This has to move within minutes', hours: 'Nobody waits on the screen, but there is a deadline', batch: 'Nobody waits on this' };
// One debrief line when speed costs points, or ''. The debrief comes after the round, so it can quote the target.
export function speedGap(sc, text) {
  const s = speedOf(sc), v = speedScore(sc, text); if (!s || v === null || v >= 4) return '';
  if (!saysSpeed(text)) return `Say how fast each case has to finish, next to the cost. ${WHO[s.need]}: ${s.target}`;
  if (s.need === 'live' || s.need === 'minutes') return `Your design runs slower than the job allows. ${WHO[s.need]}: ${s.target}`;
  return `${WHO[s.need]}, so it doesn't need seconds. ${s.target}`;
}

// Sam's question when the design never says how fast it runs, or null.
export function speedProbe(sc, text) {
  return speedOf(sc) && !saysSpeed(text) ? 'How fast does each case need to finish, and which step in your flow is the slowest?' : null;
}
