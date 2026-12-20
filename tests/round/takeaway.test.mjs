// Takeaways that come back: the next brief quotes the last one, and the debrief says whether that part of the work moved.
import { takeDim, lastTakeaway, samLine, keptLine, returnLine } from '../../game/src/core/takeaway.js';
let bad = 0, n = 0; const check = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } };

check(takeDim('Ask every stakeholder one question at a time') === 'discovery', 'discovery');
check(takeDim('Give the metric a baseline and a target') === 'problem', 'problem');
check(takeDim('Put numeric exit criteria on the first slice') === 'plan', 'plan');
check(takeDim('Keep untrusted input away from the write tools') === 'design', 'design');
check(takeDim('Check the judge against labels: kappa and false-pass rate') === 'evals', 'evals');
check(takeDim('No jargon for the executive, one number') === 'exec', 'exec');
check(takeDim('Be better') === null, 'no match');
const H = [{ sid: 'a', name: 'Meridian', date: '2026-12-01', verdict: 'Lean no', take: 'Give the metric a baseline', fin: { problem: 2.25 } },
  { sid: 'b', name: 'Larchmont', date: '2026-12-02', verdict: 'Hire', take: '', fin: { problem: 3 } }];
const p = lastTakeaway(H);
check(p && p.name === 'Meridian' && p.dim === 'problem' && p.was === 2.25, 'last round with a takeaway, skipping one without');
check(lastTakeaway([]) === null && samLine(null) === '' && keptLine(null, {}) === '', 'nothing to say with no history');
check(/Meridian/.test(samLine(p)) && /baseline/.test(samLine(p)), 'Sam quotes it');
check(/so it showed/.test(keptLine(p, { problem: 3 })), 'improvement named');
check(/about the same/.test(keptLine(p, { problem: 2.25 })), 'flat named');
check(/lower this time/.test(keptLine(p, { problem: 1.5 })), 'drop named honestly');
check(/Check it against/.test(keptLine(lastTakeaway([{ sid: 'c', name: 'X', take: 'Be better', fin: {} }]), { problem: 3 })), 'unclassified takeaway just quoted');
check(!/\b(missed you|away|a while|been a)\b/i.test(samLine(p) + keptLine(p, { problem: 3 })), 'never comments on time away');
check(/2026-12-01/.test(returnLine(H, 'a')) && returnLine(H, 'zz') === '', 'return line only where you have been');
console.log(bad ? `takeaway: ${bad} of ${n} checks failed` : `takeaway: ok (${n} checks)`);
process.exit(bad ? 1 : 0);
