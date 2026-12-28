// The joins between steps: one line that says what you just made and what it feeds. DOM-free, so tests can read every one.
// It counts and names your own work. It never says how good that work was, or what the customer was hiding.
import { planParts } from './round-state.js';
import { firstName } from './text.js';
import { workOf } from './steps/work.js';

// The steps in order: [name, the screens in it, what it makes]. The bar at the top and the resume card read the same list.
export const STEPS = [
  ['Brief', ['brief'], 'What they asked for, and your first guess at the real problem.'],
  ['Discovery', ['discovery'], 'Ask the people who do the work what really happens.'],
  ['Problem', ['framing'], 'Agree what is wrong, and the number that says it is fixed.'],
  ['Plan', ['plan'], 'Pick what ships first and the work to get it there.'],
  ['Design', ['design'], 'Draw how it works, and run real cases through it.'],
  ['Evals', ['evals'], 'Say what would prove it works, then read the result.'],
  ['Review', ['review'], 'Sam asks what a careful colleague would ask.'],
  ['Exec', ['exec'], 'Explain it to the person who decides.'],
  ['Go-live', ['golive'], 'Eight weeks in use, and the calls that come with them.'],
  ['Debrief', ['selfgrade', 'judging', 'debrief'], 'Your scores, what you missed, and one thing to change.'],
];
export const stepsFor = live => STEPS.filter(s => s[0] !== 'Go-live' || live);
export const stepName = scr => (STEPS.find(([, l]) => l.includes(scr)) || ['Under way'])[0];
const LAST = { Brief: 'the brief', Problem: 'the problem', Plan: 'the plan', Design: 'the design', Review: "Sam's review", Exec: 'the meeting', 'Go-live': 'the eight weeks' };
export function stepAt(scr, live) { const l = stepsFor(live), i = l.findIndex(s => s[1].includes(scr)); return { n: i + 1, of: l.length, name: i < 0 ? 'Under way' : l[i][0], last: i > 0 ? LAST[l[i - 1][0]] || l[i - 1][0].toLowerCase() : '' }; }

const many = (n, one, more = one + 's') => `${n} ${n === 1 ? one : more}`;
const CALL = { ship: 'to ship it', more: 'to label more first', hold: 'to hold it back' };
// { made, feeds } for the step you are on, or null where nothing came before it.
export function joinFor(sc, R, live = true) {
  if (!sc || !R) return null; const w = workOf(R), exec = firstName(sc.executive.name);
  switch (R.scr) {
    case 'discovery': { const n = (w.brief.flags || []).length; return { made: n ? `You flagged ${many(n, 'line')} of the brief.` : 'You have read the brief.', feeds: 'Find out what really goes wrong before you write anything down.' }; }
    case 'framing': { const n = (R.log || []).filter(l => l.q).length; return { made: n ? `You asked ${many(n, 'question')}.` : 'Discovery is done.', feeds: 'What people told you becomes the problem you all agree on.' }; }
    case 'plan': return { made: 'The problem is agreed.', feeds: 'The plan picks the first piece of work that moves its number.' };
    case 'design': { const n = planParts(R); return { made: n ? `Your plan has a first slice and ${many(n, 'card')}.` : 'Your plan is locked.', feeds: 'Now draw how that slice works.' }; }
    case 'evals': { const n = ((w.board || {}).nodes || []).filter(x => String(x.t || '').trim()).length; return { made: n ? `You drew ${many(n, 'piece')}.` : 'Your design is locked.', feeds: 'Now decide what would prove it works.' }; }
    case 'review': { const c = CALL[(w.evals || {}).call]; return { made: c ? `Your call was ${c}.` : 'Your evals are locked.', feeds: 'Sam looks for the gaps before the customer does.' }; }
    case 'exec': return { made: 'Sam has been through it.', feeds: `${exec} hears the whole story once, in plain words.` };
    case 'golive': return { made: `${exec} has heard you out.`, feeds: 'Now it runs, and what you decided on each card comes back.' };
    case 'selfgrade': return { made: live ? 'The eight weeks are done.' : `${exec} has heard you out.`, feeds: 'Guess your grades before you see them.' };
    case 'debrief': return { made: 'The round is done.', feeds: 'Take one thing from it into your next round.' };
    default: return null;
  }
}
export const joinLine = j => (j ? `${j.made} ${j.feeds}` : '');
