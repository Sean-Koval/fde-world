// What a voyage at the Docks says in words: the log while it runs, and what each choice came to at the end. Pure text.
import { plural } from './side.js';
import { crateIn, sail, cutRight, wellCut, wayDays, REST } from './docks-plan.js';

const LANE = { us: 'Your crew', them: 'Their people' };
export const day = n => `Day ${n}`;
const and = a => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);

// One line for the log, or null when nothing worth saying happened. e: an entry of sail().log.
export function tell(v, e) {
  const c = crateIn(v, e.id), n = c.short, on = e.on && crateIn(v, e.on)?.short, t = day(e.day + 1);
  const big = v.big && !cutRight(v) && e.type === 'done' ? v.big : null, D = big && wayDays(v);
  if (big && big.how === 'whole' && c.id === big.id) return { t: day(e.day), text: `"${n}" is finished at last, after ${D.all} days. The part they needed first takes ${D.slice}.`, tone: 'bad', hold: 1500 };
  if (big && big.how === 'layers' && c.id === REST) return { t: day(e.day), text: `Done: "${n}". Nobody can use it yet, because the other half isn't built.`, tone: 'bad', hold: 1500 };
  if (big && typeof big.how === 'number' && c.id === big.id) return { t: day(e.day), text: `Done: "${n}". It works, but it isn't the part they were waiting for.`, tone: 'bad', hold: 1500 };
  if (e.type === 'done') return { t: day(e.day), text: c.who === 'wait' ? `The answer came back: "${n}".` : `Done: "${n}".`, tone: 'ok' };
  if (e.type === 'idle') return { t, text: `${LANE[e.lane]} can't start "${n}" before "${on}" is done. ${e.why}`, tone: 'warn' };
  if (e.type === 'snag') return { t, text: `${LANE[c.who === 'them' ? 'them' : 'us']} went to start "${n}" and found "${on}" has to come first. That cost a day. ${e.why}`.trim(), tone: 'warn', hold: 1100 };
  if (e.type === 'stuck') return { t, text: `"${n}" can't be done at all, because "${on}" isn't on board. ${e.why}`, tone: 'bad', hold: 1500 };
  if (e.type === 'start') {
    if (e.stop) return { t, text: `"${n}" was stopped. ${c.text}`, tone: 'bad', hold: 1500 };
    if (e.harm) return { t, text: `"${n}" went ahead before "${crateIn(v, e.harm.on)?.short}" was done. ${e.harm.why}`, tone: 'bad', hold: 1600 };
    if (e.redo) return { t, text: `"${n}" went ahead before "${crateIn(v, e.redo.on)?.short}" was done, so it takes ${e.days} days and not ${e.days / 2}. ${e.redo.why}`, tone: 'bad', hold: 1600 };
    if (c.who === 'wait') return { t, text: `You asked for "${n}". The answer takes ${plural(c.days, 'day')}.`, tone: '' };
  }
  return null;
}
export const lastWord = (v, o) => ({ t: day(o.end), tone: o.late || o.lost.length || o.stuck.length ? 'bad' : 'ok', hold: 900,
  text: o.late ? `The last crate is finished, ${plural(o.late, 'day')} after she should have sailed.` : `The last crate is finished. She sails on day ${o.deadline}.` });

/* ---------- at the end ---------- */
const names = (v, ids) => and(ids.map(id => `"${crateIn(v, id)?.label}"`));
export function verdict(o) { return o.stars === 3 ? 'A voyage to be proud of' : o.stars === 2 ? 'She sailed, with one thing to put right' : o.stars === 1 ? 'She sailed, but not the way they needed' : 'This one didn\'t work out'; }
export function starLines(v, o) {
  const one = o.wrong.length === 1, stopped = o.harm.filter(x => x.stop).map(x => x.id), early = [...new Set(o.harm.map(x => x.id))].filter(id => !stopped.includes(id));
  const slice = o.working ? 'Everything the first release needs was on board and got finished.'
    : o.lost.length ? `${names(v, o.lost.slice(0, 2))} ${o.lost.length > 1 ? 'were' : 'was'} left behind${o.lost.length > 2 ? `, and ${plural(o.lost.length - 2, 'more crate')} too` : ''}, so what sailed doesn't work yet.`
      : `${names(v, o.stuck.slice(0, 2).map(x => x.id))} could never be finished.`;
  const blockedAboard = o.wrong.find(w => w.got === 'now' && w.want === 'blocked');
  const cutWhy = !o.cut || o.cut.ok ? '' : o.cut.how === 'whole' ? 'You sailed the big crate whole, when a part of it was enough.' : o.cut.how === 'layers' ? 'You cut the big crate into layers, and one layer is no use without the other.' : `You cut the big crate, but the first part should have been "${crateIn(wellCut(v), v.big.id).label}".`;
  const cargo = cutWhy ? `${cutWhy}${o.wrong.length > 1 ? ` ${o.wrong.length} crates were in the wrong place too.` : ''}` : o.cargo ? (one ? `One crate was in the wrong place: ${names(v, [o.wrong[0].id])}. One is allowed.` : 'Every crate was in the right place.')
    : blockedAboard && one ? `${names(v, [blockedAboard.id])} sailed before anybody said yes to it.` : `${o.wrong.length} crates were in the wrong place. One is allowed.`;
  const on = o.onDay ? `Finished on day ${o.end}, and she sails on day ${o.deadline}. Nothing had to be done twice.`
    : !o.working ? 'She can\'t be on time while part of the first release is missing.'
      : [o.late ? `Finished on day ${o.end}, ${plural(o.late, 'day')} late.` : '', o.redo.length ? `${names(v, o.redo.map(x => x.id))} had to be done twice.` : '', early.length ? `${names(v, early)} went ahead too early.` : '', stopped.length ? `${names(v, stopped)} had nobody's yes and ${stopped.length > 1 ? 'were' : 'was'} stopped.` : ''].filter(Boolean).join(' ');
  return [{ on: o.working, label: 'A working first release.', why: slice }, { on: o.cargo, label: 'The right cargo.', why: cargo }, { on: o.onDay, label: 'On the day.', why: on }];
}
const PLACE = { now: 'on this voyage', later: 'for later', blocked: 'as blocked' };
export const wrongLine = (v, w) => ({ label: crateIn(v, w.id).label, you: w.got === 'now' ? 'You took it along.' : w.got ? `You left it ${PLACE[w.got]}.` : 'You left it on the dock.',
  best: w.want === 'now' ? 'This voyage needed it.' : w.want === 'blocked' ? 'It has to wait for somebody\'s yes.' : 'It could wait.', why: w.why });
export function chainLine(v, o, order) {
  const c = o.chain, short = c.map(id => crateIn(v, id).short); if (c.length < 2) return null;
  // Only say a day saved here is a day saved at the end when it's so: two chains of the same length would make it false.
  const end = id => sail({ ...v, crates: v.crates.map(x => (x.id === id ? { ...x, days: x.days - 1 } : x)) }, order, { quick: true }).end;
  const key = v.changed ? [] : c.filter(id => crateIn(v, id).days > 1 && end(id) < o.end);
  return { steps: short, text: key.length ? `Each of these had to wait for the one before it. A day saved on "${crateIn(v, key.sort((a, b) => crateIn(v, b).days - crateIn(v, a).days)[0]).short}" is a day saved at the end. The crates that aren't in this row had days to spare.`
    : 'Each of these had to wait for the one before it. That row, not the number of crates, decided the last day.' };
}
