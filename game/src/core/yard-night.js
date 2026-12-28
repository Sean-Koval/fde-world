// Night Run (the Integration Yard). A job has to move a customer's records overnight, with nobody watching. Before you
// go home you set how it behaves when things go wrong: how fast it goes, what it does when the system says slow down,
// what it does with a write that timed out, with a record it can't read, with a run that breaks off, with a load that
// is late, and who gets woken. Then the night runs, minute by minute, with some of the trouble this customer has had
// before. What is right depends on the job: a payment batch that must balance, notes that each stand alone, a screen
// that refreshes every ten minutes. No one setting is right for all of them.
// The same simulator writes Log Detective's logs: a run with one setting wrong. Pure: no DOM.
import { rng, shuffled, pick, subSeed, plural } from './side.js';

export const DIALS = [
  { id: 'speed', name: 'Speed', tiny: 'Speed', ask: 'How fast does it go?', opts: [
    { id: 'easy', short: '1,000 an hour', say: 'Easy going: 1,000 an hour', rate: 1000 }, { id: 'steady', short: '4,000 an hour', say: 'Steady: 4,000 an hour', rate: 4000 }, { id: 'full', short: '12,000 an hour', say: 'Flat out: 12,000 an hour', rate: 12000 }] },
  { id: 'slow', name: 'Slow signal', tiny: 'Slow', ask: 'The system says slow down, or stops answering', opts: [
    { id: 'wait', short: 'Wait, then go on', say: 'Wait as long as it asks, then go on' }, { id: 'hammer', short: 'Try again at once', say: 'Try the same record again straight away' }, { id: 'skip', short: 'Leave it, move on', say: 'Leave that record and take the next one' }] },
  { id: 'twice', name: 'No reply', tiny: 'Reply', ask: 'A write times out, and you can\'t tell if it went through', opts: [
    { id: 'key', short: 'Resend, same ID', say: 'Send it again with the same request ID' }, { id: 'look', short: 'Look first', say: 'Look whether it\'s there before writing again (a third slower)' }, { id: 'send', short: 'Send it again', say: 'Send it again as a new write' }] },
  { id: 'bad', name: 'Odd record', tiny: 'Odd', ask: 'A record makes no sense', opts: [
    { id: 'park', short: 'Set it aside', say: 'Put it in a list for a person and go on' }, { id: 'halt', short: 'Stop the run', say: 'Stop the whole run until a person has looked' }, { id: 'blank', short: 'Leave it blank', say: 'Leave the odd field empty and go on' }] },
  { id: 'save', name: 'Break in the run', tiny: 'Break', ask: 'The run breaks off halfway', opts: [
    { id: 'place', short: 'Go on from there', say: 'Go on from the last record that went through' }, { id: 'whole', short: 'Undo, start over', say: 'Undo all of it, then start over: all or nothing' }, { id: 'top', short: 'Start over', say: 'Start again from the first record' }] },
  { id: 'load', name: 'Late data', tiny: 'Late', ask: 'Tonight\'s data isn\'t in yet', opts: [
    { id: 'asof', short: 'Use old, say so', say: 'Use yesterday\'s and put its date on it' }, { id: 'wait', short: 'Wait for it', say: 'Don\'t start until it has arrived' }, { id: 'go', short: 'Run on time', say: 'Run on time with whatever is there' }] },
  { id: 'tell', name: 'Alarm', tiny: 'Alarm', ask: 'When does it wake someone?', opts: [
    { id: 'any', short: 'Any failure', say: 'Wake someone at the first failure' }, { id: 'many', short: 'More than 1 in 20', say: 'Wake someone if over 1 in 20 fail, and report the rest in the morning' }, { id: 'quiet', short: 'Never', say: 'Write it to the log and let people sleep' }] },
];
export const dialById = id => DIALS.find(d => d.id === id);
export const optOf = (dial, id) => dialById(dial).opts.find(o => o.id === id);
export const jobDials = job => DIALS.filter(d => d.id !== 'load' || job.load);

/* ---------- the jobs ---------- */
// shape: ledger (has to balance), each (every record stands alone), tags (an empty one is fine), live (a reading that
// the next one replaces). The shape sets what is right for odd records, breaks and alarms. A job can be one of two
// shapes, and the customer's words say which it is tonight: knowing the job by name isn't enough.
const J = (sys, id, shapes, what, unit, who, same = false) => ({ sys, id, shapes, what, unit, who, same });
export const JOBS = [
  J('paperline', 'summaries', ['each', 'tags'], 'Write a weekly summary into each account\'s doc', 'summaries', 'Rep team lead'),
  J('paperline', 'cleanup', ['tags', 'each'], 'Mark old copies in the shared folders', 'files', 'Rep team lead', true),
  J('ticketdesk', 'tagging', ['tags', 'each'], 'Add a topic to last month\'s tickets', 'tickets', 'Support manager', true),
  J('ticketdesk', 'credits', ['ledger', 'each'], 'Post the refunds that support approved', 'refunds', 'Support manager'),
  J('relaydesk', 'notes', ['each', 'tags'], 'Add a note to each customer record', 'notes', 'CRM admin'),
  J('relaydesk', 'commission', ['ledger', 'each'], 'Book the reps\' commissions for the month', 'bookings', 'CRM admin'),
  J('quarry', 'report', ['ledger', 'each'], 'Load the order lines for the morning report', 'order lines', 'Data lead'),
  J('quarry', 'stock', ['live', 'tags'], 'Refresh the stock counts on the warehouse screens', 'counts', 'Data lead', true),
  J('gatekeeper', 'leavers', ['each', 'each'], 'Close the accounts of people who left', 'accounts', 'IT security', true),
  J('gatekeeper', 'badges', ['live', 'tags'], 'Send door badge status to the front desks', 'badges', 'IT security', true),
  J('vaultline', 'index', ['each', 'tags'], 'Index the signed contracts for search', 'contracts', 'Legal ops', true),
  J('vaultline', 'labels', ['tags', 'each'], 'Label contracts by type', 'contracts', 'Legal ops', true),
  J('chartbridge', 'visits', ['each', 'tags'], 'Prepare the visit summaries for tomorrow', 'summaries', 'Clinic manager'),
  J('chartbridge', 'doses', ['ledger', 'each'], 'Load tomorrow\'s medication list', 'doses', 'Clinic manager'),
  J('policycore', 'payments', ['ledger', 'each'], 'Post the day\'s premium payments', 'payments', 'Call centre lead'),
  J('policycore', 'reminders', ['each', 'tags'], 'Queue the renewal reminders', 'reminders', 'Call centre lead'),
  J('clientmcp', 'status', ['live', 'tags'], 'Push parcel positions to the tracking page', 'positions', 'Client engineer', true),
  J('clientmcp', 'settle', ['ledger', 'each'], 'Settle yesterday\'s orders with the bank', 'orders', 'Client engineer'),
];
export const jobsOf = sys => JOBS.filter(j => j.sys === sys);
// How they put it. Each line carries what an odd record and a half-finished run mean for this job.
const SAYS = {
  ledger: ['It has to add up. If one is off, or only half are in, the whole batch gets thrown out.', 'We take the complete set or nothing. With one line missing, it comes straight back.', 'One gap or half a batch, and nobody can trust any of it.',
    'At 9 I compare the total with theirs. If it\'s a cent out, I send the lot back.', 'There\'s one signature under all of it. I can\'t sign for most of a batch.', 'Last spring one record was left out. It took us two weeks to undo the rest.',
    'Think of it as one long sum. Skip a number and the answer is wrong.', 'It all goes in, or none of it does. There\'s no such thing as nearly done here.'],
  each: ['Every one that\'s there in the morning helps. I go through the odd ones at 8.', 'They have nothing to do with each other. I read the strange ones myself, over coffee.', 'Whatever gets through is already useful. Don\'t guess at the ones you can\'t read. Show me.',
    'Give me what\'s ready at 8 and I can start. Leave me a note about the strange ones.', 'Don\'t hold up the good ones for a strange one. I\'ll sort that one out myself.', 'Each one is for somebody different. If one is a mess, put it on my desk and do the next.',
    'Please never fill in something you aren\'t sure of. I have half an hour at 8 for exactly those.', 'What\'s done is done, and people start using it right away. The puzzles can come to me.'],
  tags: ['An empty one does no harm. A pile to sort by hand does, because nobody will.', 'Some have been blank for years and nobody noticed. Just don\'t give us homework.', 'If it can\'t tell, so be it. Nobody here has time to go through a list.',
    'It\'s a nice extra. Where it\'s missing, people simply scroll on.', 'We had a list of doubtful ones once. It reached four thousand and we threw it away.', 'No label is fine by me. A meeting about labels isn\'t.',
    'Whatever you manage is more than we have today. The rest can stay empty.', 'People use it to filter now and then. If one has nothing in it, they won\'t miss it.'],
  live: ['There\'s a new one every ten minutes. An hour-old one is no use to anyone.', 'The next one replaces it anyway. Where it stood an hour ago is history.', 'People look at it all night, and only the latest one counts. A gap closes by itself.',
    'Nobody asks what it said at midnight. They ask what it says now.', 'If one doesn\'t make it, never mind. Its replacement is already on the way.', 'We once showed everything from an hour before, neatly in order. That was worse than a gap.',
    'It\'s like a clock on the wall. A minute missing is fine, running behind isn\'t.', 'By the time you\'ve sent an old one again, two newer ones have come in.'],
};
const ALARM = {
  any: ['If even one fails, somebody pays for it before morning. There\'s a duty phone.', 'One failure is one too many here. Someone is on duty all night.', 'I\'d rather be up at 3 than find out at 9, even for a single one.',
    'Call me for the first one. I mean it, I sleep next to the phone.', 'If a single one goes wrong, a person is stuck with it at 6 AM. Ring us.', 'We pay someone to sit up at night for this. Use them, even for one.', 'The first failure is the cheap one to fix. Don\'t save them up for the morning.'],
  many: ['Please don\'t get anyone up for three broken ones. If it all falls apart, do.', 'A handful can wait until we open. A night where nothing works can\'t.', 'We have one engineer. Let them sleep, unless it\'s going wrong across the board.',
    'Last month the phone rang nine times for nothing. Now nobody answers it. Only ring when it\'s big.', 'A few always fail. I want a call when it stops being a few.', 'Tell me about the odd one at 8. Tell me at once if they\'re all odd.', 'Two or three can go in the morning report. If the whole run is in trouble, wake me.'],
};
const TWICE = {
  same: ['Writing the same thing twice changes nothing on our side.', 'Send one a second time and it lands on top of the first. You won\'t see a difference.', 'We keep one of each. A repeat just overwrites itself.'],
  keys: ['We read the request ID. If we\'ve seen it before, we ignore the repeat.', 'Put the same ID on it and you can send it ten times. We only count it once.', 'Every request has an ID, and we remember them for a week. A second one with the same ID is dropped.'],
  none: ['You can send a request ID, but we don\'t look at it. Every write counts as new.', 'What comes in gets written. If it comes in twice, it\'s in there twice, ID or no ID.', 'We never built anything for repeats. The ID field is there, and nothing reads it.'],
};
const LATE = {
  asof: [t => `Yesterday's numbers by ${t} beat today's at noon, as long as people can see which they've got.`, t => `At ${t} people need something in front of them. Old is fine if it says it's old.`, t => `If today's aren't in, show the last ones with their date. Just don't leave the page empty at ${t}.`],
  wait: [() => 'If tonight\'s file isn\'t in, yesterday\'s is no good to us. Old numbers have burned us before.', () => 'Hold it until the new file is there. We once paid people from the day before\'s list.', () => 'Late is a nuisance. Yesterday\'s data with today\'s date on the page is a disaster.'],
};

const WANT = { ledger: { bad: 'halt', save: 'whole', tell: 'any' }, each: { bad: 'park', save: 'place', tell: 'many' }, tags: { bad: 'blank', save: 'place', tell: 'many' }, live: { bad: 'blank', save: 'place', tell: 'many' } };
export const RISKS = {
  odd: 'A few records came in damaged', busy: 'Another job ran at the same time, and they halved our limit for two hours', timeout: 'Some writes timed out, though they had gone through',
  token: 'Our login ran out in the middle of the run', schema: 'Someone renamed a field while we were running', outage: 'The system was down for an hour', late: 'The nightly load came in hours late',
};
// The same, short: for a phone, where the levers need the room.
export const RISKS_SHORT = { odd: 'damaged records', busy: 'a halved limit', timeout: 'writes that timed out', token: 'an expired login', schema: 'a renamed field', outage: 'an hour offline', late: 'late data' };
const NIGHTS = [{ risks: 4, hits: 3 }, { risks: 4, hits: 3 }, { risks: 5, hits: 4 }, { risks: 5, hits: 4 }, { risks: 6, hits: 5 }];
export const START = 23 * 60, END = START + 11 * 60;       // 11 PM to 10 AM
export const clock = m => { const h = Math.floor(m / 60) % 24, mm = m % 60; return `${h % 12 || 12}:${String(mm).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`; };
export const count = n => Math.round(n).toLocaleString('en-US');

export function nightJob(sysId, seed, lv = 0, jobId = null) {
  for (let t = 0; t < 400; t++) {
    const r = rng(subSeed(seed, 300 + t)), raw = jobId ? JOBS.find(j => j.id === jobId) : pick(r, jobsOf(sysId)), shape = r() < 0.68 ? raw.shapes[0] : raw.shapes[1], base = { ...raw, shape, urgent: shape === 'ledger' || (shape === 'each' && r() < 0.35), rewrite: raw.same || shape === 'live', load: shape === 'live' || r() < 0.45 ? '' : shape === 'ledger' ? 'wait' : r() < 0.7 ? 'asof' : 'wait' }, rule = NIGHTS[Math.max(0, Math.min(4, lv | 0))];
    const keys = !base.rewrite && r() < 0.5, due = START + 60 * (base.load === 'wait' ? 10 : 7 + Math.floor(r() * 2));
    const aim = pick(r, ['easy', 'steady', 'full']), rate = optOf('speed', aim).rate, hours = (due - START) / 60;
    // the limit sits over the speed this job needs, and under the next one up
    const limit = Math.round((aim === 'easy' ? 1300 + r() * 1500 : aim === 'steady' ? 4600 + r() * 4000 : 13000 + r() * 6000) / 100) * 100;
    const fill = base.shape === 'ledger' ? 0.3 + r() * 0.08 : 0.46 + r() * 0.14;
    const n = Math.round(rate * hours * fill / 10) * 10;
    const pool = shuffled(r, ['busy', 'timeout', 'token', 'schema', 'outage', ...(base.load ? ['late'] : [])]).filter(k => !(base.shape === 'live' && k === 'timeout'));
    const risks = ['odd', ...pool.slice(0, rule.risks - 1)], hits = ['odd', ...shuffled(r, risks.slice(1)).slice(0, rule.hits - 1)];
    // when each thing would hit, whether or not it does tonight
    const span = Math.max(60, n / rate * 60), at = k => START + 10 * Math.round((k * span + r() * 25) / 10);
    const when = { odd: at(0.3), busy: at(0.12), timeout: at(0.4), token: at(0.74), schema: at(0.55), outage: at(0.72), late: START };
    const job = { ...base, seed, level: lv, keys, due, limit, n, aim, risks: shuffled(r, risks), hits, when, oddN: 3 + Math.floor(r() * 9), dupN: 8 + Math.floor(r() * 40), lateBy: 60 * (2 + Math.floor(r() * 2)), want: { ...WANT[base.shape], ...(base.urgent ? { tell: 'any' } : {}) } };
    const best = bestPlan(job);
    if (best) { job.best = best; job.facts = factsOf(job); return job; }
  }
  throw new Error(`no fair night for ${sysId}`);
}
function factsOf(job) {
  const r = rng(subSeed(job.seed, 881)), out = [{ who: job.who, says: pick(r, SAYS[job.shape]) }, { who: job.who, says: pick(r, ALARM[job.want.tell]) }];
  out.push({ who: 'Their engineer', says: pick(r, TWICE[job.rewrite ? 'same' : job.keys ? 'keys' : 'none']) });
  if (job.load) out.push({ who: 'Their data team', says: pick(r, LATE[job.load])(clock(job.due)) });
  return out;
}
// The settings a careful person would pick, checked against the worst night this customer has had and against tonight.
export function carefulPlan(job, speed) { return { speed, slow: job.shape === 'live' ? 'skip' : 'wait', twice: job.rewrite || job.keys ? 'key' : 'look', bad: job.want.bad, save: job.want.save, load: job.load || 'asof', tell: job.want.tell }; }
function bestPlan(job) {
  for (const sp of [job.aim]) { const p = carefulPlan(job, sp); if (runNight(job, p, job.risks).stars === 3 && runNight(job, p).stars === 3) return p; }
  return null;
}

/* ---------- the night ---------- */
const STEP = 10;
export function runNight(job, plan, hits = job.hits) {
  const H = new Set(hits), W = job.when, feed = [], log = [], curve = [], live = job.shape === 'live';
  const say = (m, text, tone = '') => feed.push({ m, t: clock(m), text, tone }), put = (m, role, dial, d) => log.push({ m, role, dial, ...d });
  const rate = optOf('speed', plan.speed).rate * (plan.twice === 'look' ? 0.67 : 1);
  let done = 0, ptr = 0, dup = 0, blank = 0, parked = 0, lost = 0, odd = false, half = false, stale = false, behind = false, woke = 0, needed = 0, told = true, stopped = 0, locked = 0, finish = null, redo = 0, hot = false, dark = 0;
  let schemaOn = false, fixAt = 0, waitLoad = 0, downSeen = false, lockSaid = false, halted = false, undone = 0, over = false;
  const person = (m, small) => { // someone hears about it: when are they on it?
    if (plan.tell === 'any' || (plan.tell === 'many' && !small)) { if (small && job.want.tell !== 'any') { woke++; say(m, 'The alarm wakes the engineer for a handful of records.', 'warn'); } return m + 40; }
    if (small && job.want.tell === 'any') told = false;
    if (!small) told = false;
    return 0;
  };
    if (H.has('late') && job.load) {
    if (plan.load === 'wait') { waitLoad = START + job.lateBy; say(START, 'Tonight\'s data isn\'t in. The job waits for it.'); put(START, 'event', 'load', { k: 'late', good: true }); }
    else if (plan.load === 'asof') { say(START, 'Tonight\'s data isn\'t in. The job uses yesterday\'s and puts the date on it.', job.load === 'asof' ? '' : 'bad'); stale = job.load !== 'asof'; put(START, 'event', 'load', { k: 'late', good: true }); if (stale) put(START, 'flaw', 'load', { k: 'asof' }); }
    else { say(START, 'The job starts on time. Nobody notices that tonight\'s data isn\'t in, so it runs on yesterday\'s.', 'bad'); stale = true; put(START, 'event', 'load', { k: 'late' }); put(START, 'flaw', 'load', { k: 'go' }); }
  }
  say(START, `${count(job.n)} ${job.unit} to go.`);
  put(START, 'start', '', { n: job.n });
  for (let m = START; m < END; m += STEP) {
    curve.push(done);
    if (finish != null) continue;
    if (m < waitLoad) continue;
    if (waitLoad && m === waitLoad) { say(m, 'The data arrives, and the job starts.', 'ok'); put(m, 'ok', 'load', { k: 'loaded' }); waitLoad = 0; }
    const down = H.has('outage') && m >= W.outage && m < W.outage + 60, limit = job.limit * (H.has('busy') && m >= W.busy && m < W.busy + 120 ? 0.5 : 1) / 6;
    if (stopped > m) continue;
    if (stopped && stopped <= m) { stopped = 0; say(m, plan.save === 'whole' ? 'Someone has fixed it. The batch starts over, clean.' : 'Someone has fixed it. The run goes on.', 'ok'); schemaOn = false; put(m, 'ok', 'bad', { k: 'fixed' }); if (plan.save === 'whole') { ptr = 0; done = 0; } else if (plan.save === 'top') { if (!safeRepeat()) dup += ptr; ptr = 0; done = 0; } }
    if (locked > m) continue;
    if (locked) { locked = 0; }
    // the login runs out
    if (H.has('token') && m >= W.token && !redo && ptr > 0) {
      redo = 1; put(m, 'event', 'save', { k: 'token', good: plan.save === job.want.save, at: ptr });
      if (plan.save === 'place') { if (job.shape === 'ledger') { half = true; say(m, `The login runs out with half the batch in. The ledger sees ${count(done)} of ${count(job.n)} and it doesn't add up.`, 'bad'); put(m, 'flaw', 'save', { k: 'place', at: ptr, n: job.n }); } else say(m, `The login runs out. The job signs in again and goes on from record ${count(ptr)}.`, 'ok'); }
      else if (plan.save === 'whole') { say(m, `The login runs out. The job undoes ${count(done)} ${job.unit} and starts over.`, job.shape === 'ledger' ? 'ok' : 'warn'); if (job.shape !== 'ledger') { put(m, 'flaw', 'save', { k: 'whole', at: ptr }); undone = Math.round(done); } ptr = 0; done = 0; }
      else { const again = !safeRepeat(); say(m, `The login runs out. The job starts again from the first record${again ? `, and writes ${count(done)} of them a second time` : ''}.`, again ? 'bad' : 'warn'); put(m, 'flaw', 'save', { k: 'top', at: ptr }); if (again) dup += done; else if (job.shape !== 'ledger') undone = Math.round(done); if (job.shape === 'ledger') half = true; ptr = 0; done = 0; }
      continue;
    }
    if (H.has('schema') && m >= W.schema && !schemaOn && !fixAt && m > START && ptr > 0) {
      schemaOn = true; fixAt = -1; put(m, 'event', 'bad', { k: 'schema', good: plan.bad !== 'blank' });
      const on = plan.bad === 'halt' ? (plan.tell === 'any' ? m + 40 : plan.tell === 'many' ? m + 40 : 0) : person(m, false);
      if (plan.bad === 'halt') { if (!on) { told = false; stopped = END; say(m, 'Someone renames a field on their side. The run stops at the first record, and nobody hears about it.', 'bad'); put(m, 'flaw', 'tell', { k: 'quiet' }); } else { stopped = on; half = half || (job.shape === 'ledger' && plan.save !== 'whole'); say(m, `Someone renames a field on their side. The run stops at the first record and calls for help.${job.shape === 'ledger' && plan.save !== 'whole' ? ' Half the batch is already in.' : ''}`, 'warn'); } continue; }
      if (on) { fixAt = on + 10; say(m, `Someone renames a field on their side. Every record is odd now, so the alarm goes off.`, 'warn'); }
      else { say(m, 'Someone renames a field on their side. Every record is odd now, and nobody hears about it.', 'bad'); put(m, 'flaw', 'tell', { k: 'quiet' }); }
    }
    if (schemaOn && fixAt > 0 && m >= fixAt) { schemaOn = false; say(m, `The field is mapped again. ${hot ? `The ${count(hot)} odd ones are run once more.` : ''}`.trim(), 'ok'); put(m, 'ok', 'bad', { k: 'fixed' }); done += hot; if (plan.bad === 'park') parked -= hot; else blank -= hot; hot = 0; }
    // a handful of damaged records
    if (H.has('odd') && m >= W.odd && !odd && ptr > 0) {
      odd = true; const on = person(m, true); put(m, 'event', 'bad', { k: 'odd', good: plan.bad === job.want.bad, n: job.oddN });
      if (plan.bad === 'park') { parked += job.oddN; if (job.shape === 'ledger') { half = true; say(m, `${job.oddN} damaged ${job.unit} are set aside. The batch goes on without them, and now it can't add up.`, 'bad'); put(m, 'flaw', 'bad', { k: 'park', n: job.oddN }); } else if (job.want.bad === 'blank') { say(m, `${job.oddN} damaged ones go on a list. Nobody reads that list.`, 'warn'); put(m, 'flaw', 'bad', { k: 'pile', n: job.oddN }); } else say(m, `${job.oddN} damaged ${job.unit} are set aside for the morning.`, 'ok'); }
      else if (plan.bad === 'blank') { blank += job.oddN; say(m, job.want.bad === 'blank' ? `${job.oddN} damaged ones go through with the field left empty.` : `${job.oddN} damaged ${job.unit} go through with a hole in them. Nobody is told which.`, job.want.bad === 'blank' ? 'ok' : 'bad'); if (job.want.bad !== 'blank') put(m, 'flaw', 'bad', { k: 'blank', n: job.oddN }); }
      else { stopped = on || END; half = half || (job.shape === 'ledger' && plan.save !== 'whole'); say(m, on ? 'A damaged record stops the run. Someone is called to look at it.' : 'A damaged record stops the run. Nobody is called, so it stands still until morning.', on ? 'warn' : 'bad'); halted = true; if (job.want.bad !== 'halt') put(m, 'flaw', 'bad', { k: 'halt' }); else if (!on) put(m, 'flaw', 'tell', { k: 'sat' }); continue; }
      if (job.want.tell === 'any' && !on) { say(m, 'Nobody is called, and this was a job where one failure matters.', 'bad'); put(m, 'flaw', 'tell', { k: 'few' }); }
    }
    // writes that went through without an answer
    if (H.has('timeout') && m >= W.timeout && !H.usedT && ptr > 0) {
      H.usedT = true; const ok = job.rewrite || plan.twice === 'look' || (plan.twice === 'key' && job.keys); put(m, 'event', 'twice', { k: 'timeout', good: ok, n: job.dupN });
      if (ok) say(m, `${job.dupN} writes time out. ${plan.twice === 'look' ? 'The job looks first and finds them already there.' : job.rewrite ? 'They are sent again, which changes nothing.' : 'They go out again with the same ID, and the repeats are ignored.'}`, 'ok');
      else { dup += job.dupN; say(m, `${job.dupN} writes time out, though they had gone through. They're sent again${plan.twice === 'key' ? ' with the same ID, which this system ignores' : ''}, so now there are two of each.`, 'bad'); put(m, 'flaw', 'twice', { k: plan.twice, n: job.dupN }); }
    }
    let go = rate / 6;
    if (down) {
      if (!downSeen) { downSeen = true; put(m, 'event', 'slow', { k: 'outage', good: plan.slow === 'wait' || (live && plan.slow === 'skip') }); say(m, `The system goes down.${plan.slow === 'wait' ? ' The job waits.' : plan.slow === 'skip' ? live ? ' Those readings are gone, and new ones will replace them.' : ' The job leaves each record behind and takes the next.' : ' The job keeps knocking.'}`, plan.slow === 'wait' ? (live ? 'warn' : '') : live && plan.slow === 'skip' ? '' : 'bad'); if (!live && plan.slow === 'skip') put(m, 'flaw', 'slow', { k: 'skip' }); }
      if (plan.slow === 'skip') { const k = Math.min(go, job.n - ptr); ptr += k; if (live) done += k; else lost += k; if (!live && plan.tell !== 'quiet') needed = 1; }
      else if (plan.slow === 'hammer') { if (m + STEP >= W.outage + 60) { locked = m + 130; lockSaid = true; say(m + STEP, 'It\'s back, but it has locked us out for two hours for asking so often.', 'bad'); put(m, 'flaw', 'slow', { k: 'hammer' }); } }
      else if (live) behind = true;
      if (ptr >= job.n) finish = m + STEP;
      continue;
    }
    if (go > limit * 1.02) {
      if (rate / 6 > job.limit / 6 * 1.02) over = true;
      if (!dark) { dark = 1; const good = plan.slow === 'wait' && !live || (live && plan.slow === 'skip'); put(m, 'event', 'slow', { k: '429', good, lim: limit * 6 }); say(m, `Too fast: the system takes ${count(limit * 6)} an hour. ${plan.slow === 'wait' ? 'The job stops and starts, and gets less done than that.' : plan.slow === 'skip' ? live ? 'It drops the readings that don\'t fit.' : 'It leaves behind what doesn\'t fit.' : 'The job tries again at once.'}`, good ? 'warn' : 'bad'); if (!live && plan.slow === 'skip') put(m, 'flaw', 'slow', { k: 'skip' }); }
      if (plan.slow === 'hammer') { locked = m + 90; if (!lockSaid) { lockSaid = true; say(m, 'That\'s too many tries. It locks us out for an hour and a half.', 'bad'); put(m, 'flaw', 'slow', { k: 'hammer' }); } continue; }
      if (plan.slow === 'skip') { const k = Math.min(go, job.n - ptr), kept = Math.min(k, limit); ptr += k; done += kept; if (!live) lost += k - kept; if (ptr >= job.n) finish = m + STEP; continue; }
      if (live) behind = true;
      go = limit * (H.has('busy') && m >= W.busy && m < W.busy + 120 ? 0.6 : 0.35);
    } else if (dark === 1 && H.has('busy') && m >= W.busy + 120) dark = 2;
    const k = Math.min(go, job.n - ptr); ptr += k;
    if (schemaOn) { if (plan.bad === 'park') parked += k; else blank += k; hot += k; } else done += k;
    if (ptr >= job.n - 0.01) finish = m + STEP;
  }
  function safeRepeat() { return job.rewrite || plan.twice === 'look' || (plan.twice === 'key' && job.keys); }
  done = Math.max(0, Math.round(done)); lost = Math.round(lost); parked = Math.round(parked); blank = Math.round(blank); dup = Math.round(dup);
  const part = done / job.n, enough = part >= (live ? 0.75 : 0.93), inTime = finish != null && finish <= job.due;
  if (finish != null) say(finish, `Finished at ${clock(finish)}${finish <= job.due ? '' : `, after ${clock(job.due)}`}.`, inTime ? 'ok' : 'bad'); else say(END, `Morning. ${count(Math.max(0, job.n - ptr))} ${job.unit} never got their turn.`, 'bad');
  // what people find in the morning: each of these costs a star
  const faults = [], bad = (dial, text) => faults.push({ dial, text }), slowed = lockSaid ? 'slow' : redo && plan.save !== 'place' && job.want.save === 'place' ? 'save' : (stopped || plan.bad === 'halt') && job.want.bad !== 'halt' ? 'bad' : waitLoad || (plan.load === 'wait' && job.load === 'asof' && H.has('late')) ? 'load' : 'speed';
  if (!inTime) bad(slowed, finish == null ? `It never finished: ${count(Math.min(done, job.n))} of ${count(job.n)} were done by ${clock(END)}.` : `It was done at ${clock(finish)}, and people needed it by ${clock(job.due)}.`);
  else if (!enough && !half && !blank && !parked) bad(live || lost ? 'speed' : 'slow', live ? `Only ${Math.round(part * 100)}% of the readings got through, so the screens had holes in them all night.` : `Only ${count(done)} of ${count(job.n)} came through.`);
  if (over && inTime && enough) bad('speed', 'It ran over their limit all night, and everything else on that system crawled.');
  if (live && behind) bad('slow', 'It waited its turn, so for a while the screens showed readings from an hour before.');
  if (lockSaid) bad('slow', 'The system locked us out, and someone on their side had to explain why to their boss.');
  if (dup) bad(H.usedT && !job.rewrite && plan.twice !== 'look' && !(plan.twice === 'key' && job.keys) && dup <= job.dupN ? 'twice' : 'save', `${count(dup)} ${job.unit} are in there twice.`);
  if (half) bad(plan.bad === 'park' ? 'bad' : 'save', 'The batch doesn\'t add up, so all of it gets thrown out.');
  if (blank && job.want.bad !== 'blank') bad('bad', `${count(blank)} ${job.unit} went through with a hole in them, and nothing says which.`);
  else if (blank > job.n * 0.05) bad('tell', `${count(blank)} ${job.unit} went through empty before anyone noticed.`);
  if (job.want.bad !== 'halt' && halted) bad('bad', `Everything stood still over ${job.oddN} odd ${job.oddN === 1 ? 'one' : 'ones'}, though the rest could have gone on.`);
  if (undone) bad('save', `${count(undone)} finished ${job.unit} were thrown away and done again for nothing.`);
  if (stale) bad('load', plan.load === 'go' ? 'It ran on yesterday\'s numbers without a word about it.' : 'It ran on yesterday\'s numbers, and this customer can\'t use those.');
  if (lost) bad('slow', `${count(lost)} ${job.unit} were left behind, and nothing says so.`);
  if (parked > 0 && job.want.bad === 'blank') bad('bad', `${count(parked)} records wait on a list that nobody has time to read.`);
  if (!told) bad('tell', 'Something failed that people needed to hear about, and nobody told them.');
  if (woke) bad('tell', 'Someone was woken at night for a handful of records that could wait.');
  feed.sort((a, b) => a.m - b.m);
  return { feed, log, curve, finish, done, dup, lost, parked, blank, half, stale, woke, told, faults, stars: Math.max(0, 3 - faults.length) };
}

/* ---------- why you set it that way ---------- */
const WHY = {
  bad: { halt: 'A batch that has to add up is worthless with one line missing.', park: 'Each record stands alone, and someone reads the odd ones in the morning.', blank: 'An empty one does no harm here, and nobody has time for a list.' },
  save: { whole: 'Half of this is worse than none of it, so it goes in complete or not at all.', place: 'What got through is already useful, so there\'s no reason to do it again.' },
  tell: { any: 'On this job a single failure hurts someone before the morning.', many: 'A handful can wait for the morning, but a run that falls apart can\'t.' },
  twice: { key: 'Their side reads the request ID and ignores anything it has seen.', look: 'Their side counts every write as new, so only looking first is safe.', any: 'Writing the same thing twice changes nothing on their side.' },
  slow: { wait: 'Every record counts, and the system says itself when to go on.', skip: 'The next reading replaces this one, so a late one is worth nothing.' },
  load: { asof: 'They need something on time, as long as it says how old it is.', wait: 'Old numbers have burned them, so late is better than yesterday\'s.' },
  speed: { easy: 'It\'s the fastest speed the system will take, and it still makes the deadline.', steady: 'Slower misses the deadline, and faster runs into the system\'s limit.', full: 'There are too many records for anything slower, and the limit allows it.' },
};
// Why this setting fits this job, for the result screen.
export const nightWhy = (job, dial) => WHY[dial][dial === 'twice' && job.rewrite ? 'any' : job.best[dial]];
// The one thing to take from this night: about the lever that hurt first, or, on a clean night, the one the customer's own
// words settled. It names the question to ask next time and what the answer was here.
const ASK = {
  bad: ['Before you decide what happens to an odd record, ask what one missing record does to all the others.', { halt: 'Here it sinks the whole batch, so the run stops for it.', park: 'Here nothing happens to the others, and somebody reads the odd ones at 8.', blank: 'Here nothing does, and nobody will read a list.' }],
  save: ['Before you decide what happens when a run breaks off, ask what half the work is worth.', { whole: 'Here it is worth nothing, so it goes in complete or not at all.', place: 'Here every finished record counts, so the run goes on from where it was.' }],
  tell: ['Before you set an alarm, ask who gets hurt before the morning if one record fails.', { any: 'Here somebody does, so the first failure wakes a person.', many: 'Here nobody does, so only a run that falls apart wakes a person.' }],
  twice: ['Before you send a write again, ask what their side does with the same one twice.', { any: 'Here nothing changes, so sending again is safe.', key: 'Here they drop a repeat that has the same request ID.', look: 'Here they keep both, so the job has to look before it writes.' }],
  slow: ['Before you decide what to do when they say slow down, ask what a late record is worth.', { wait: 'Here a late one is as good as any, so the job waits its turn.', skip: 'Here a late one is worth nothing, because the next replaces it.' }],
  load: ['Before you pick a rule for late data, ask what they would do with yesterday\'s.', { asof: 'Here they can use it, as long as it says how old it is.', wait: 'Here they can\'t, so the run waits for the new file.' }],
  speed: ['Before you pick a speed, divide what has to move by the hours you have, and check it against their limit.', { easy: 'Here the slowest speed made it, and anything faster ran into the limit.', steady: 'Here only the middle one was fast enough and still under the limit.', full: 'Here there was too much for anything but the top speed, and the limit allowed it.' }],
};
export function nightPattern(job, faults = []) {
  const hurt = faults.find(f => ASK[f.dial] && jobDials(job).some(d => d.id === f.dial)), dial = hurt ? hurt.dial : pick(rng(subSeed(job.seed, 883)), ['bad', 'save', 'twice', 'tell', ...(job.load ? ['load'] : [])]);
  const [ask, here] = ASK[dial]; return { dial, text: `${ask} ${here[dial === 'twice' && job.rewrite ? 'any' : job.best[dial]]}` };
}
export function nightDefence(job) {
  const b = job.best, items = [], add = (dial, key, extra = []) => { const all = Object.values(WHY[dial]), good = WHY[dial][key], pool = [...all.filter(x => x !== good), ...extra]; items.push({ q: `${dialById(dial).ask.replace(/\?$/, '')}${dial === 'tell' ? '?' : '.'} Why "${optOf(dial, b[dial]).short.toLowerCase()}" on this job?`, dial, good, bad: pool, why: `${good} That's true for this job, and it may not be for the next one.` }); };
  add('bad', b.bad); add('twice', job.rewrite ? 'any' : b.twice);
  add('save', b.save, ['Starting over is simpler, and simple is what you want at night.', 'It only matters if the run breaks off, and it hardly ever does.']);
  add('tell', b.tell, ['Alarms at night only make people switch them off, so there should be none.', 'More alarms are always safer, whoever has to get up for them.']);
  add('slow', b.slow, ['Asking again at once shows the system that the job is urgent.', 'Limits are only a suggestion, so it makes little difference.']);
  if (job.load) add('load', b.load, ['The data is nearly always on time, so it isn\'t worth planning for.', 'The job can\'t know that its data is old, so there\'s nothing to set.']);
  return items;
}

/* ---------- logs for Log Detective ---------- */
// A run of the same night with one setting wrong, as the log would show it. The first bad line is what the job did,
// not what it met; the loudest line comes later.
const n0 = x => count(Math.max(1, x));
const LOGS = {
  'slow.skip': { card: 'A slow-down signal is a pause, not a failure. Wait, then send the same record.', hit: 'busy', shapes: ['each', 'ledger', 'tags'],
    ev: (j, c) => pick(c.r, [`429 Too Many Requests, retry-after=${c.wait}`, `429 slow down: limit now ${n0(j.limit / 2)}/h, retry-after=${c.wait}`]), bad: (j, c) => pick(c.r, [`record ${c.rec} skipped, taking ${c.rec2}`, `${c.rec} not written, moving on to ${c.rec2}`]),
    after: (j, c) => [`written ${n0(c.done)} of ${n0(j.n)}`, 'job status=success'], end: (j, c) => `morning check: ERROR ${n0(j.n - c.done)} ${j.unit} missing`,
    why: 'The system asked for a pause. The job heard a no and left the record behind, and thousands after it.', trapWhy: 'The missing records only show up here. They went missing hours earlier, when the job stopped waiting for its turn.',
    fix: 'When it says slow down, wait as long as it asks, then send that same record.', no: ['Run ten workers side by side, so that the whole job is done long before the morning.', 'Turn down the speed for good, and leave the rest of the job as it is.'] },
  'slow.hammer': { card: 'The answer says how long to wait. Read it before you try again.', hit: 'busy', shapes: ['each', 'ledger', 'tags'],
    ev: (j, c) => `429 Too Many Requests, retry-after=${c.wait}`, bad: (j, c) => pick(c.r, [`record ${c.rec}: sent again after 0s (try 2, 3, 4 ... 60)`, `record ${c.rec}: 60 tries in 2s`]),
    after: (j, c) => [`written ${n0(c.done * 0.4)} of ${n0(j.n)}`], end: () => 'ERROR 403 client locked for 2h, too many requests',
    why: 'It was told how long to wait, and asked again at once. That turned a short pause into a two-hour lock.', trapWhy: 'The lock is the answer to what the job did just before: sixty tries in two seconds.',
    fix: 'When it says slow down, wait as long as it asks, then send that same record.', no: ['Sign in under a second account whenever the first one has been locked by the system.', 'Ask them for an earlier warning, so that someone can step in before it locks us out.'] },
  'twice.send': { card: 'No answer means unknown, not failed. Make a write safe to repeat before you repeat it.', hit: 'timeout', shapes: ['each', 'ledger'], plain: true,
    ev: (j, c) => pick(c.r, [`${j.dupN} writes: no answer after 30s`, `gateway timeout on ${j.dupN} writes, result unknown`]), bad: (j, c) => pick(c.r, [`${j.dupN} writes sent again, new request IDs`, `resent ${j.dupN} as new writes`]),
    after: (j, c) => [`written ${n0(j.n + j.dupN)}, errors 0`], end: (j, c) => `morning check: ERROR ${n0(j.n + j.dupN)} ${j.unit}, expected ${n0(j.n)}`,
    why: 'No answer doesn\'t mean that nothing happened. The writes had gone through, and it wrote them again as new ones.', trapWhy: 'The count is right about what\'s there. The extra ones were written hours earlier.',
    fix: 'Send it again with the same request ID, or look first where they ignore IDs.', no: ['Raise the timeout to two minutes, so that a slow answer no longer counts as a lost one.', 'Run a clean-up each morning that deletes whatever is in there twice.'] },
  'bad.blank': { card: 'A made-up value looks like a real one by morning. Stop it, or put it where someone will look.', hit: 'odd', shapes: ['each', 'ledger'],
    ev: (j, c) => pick(c.r, [`record ${c.rec}: value "${c.junk}" can't be read`, `record ${c.rec}: expected a number, got "${c.junk}"`]), bad: (j, c) => pick(c.r, [`record ${c.rec} written with value=0`, `value left empty, ${c.rec} written`]),
    after: (j, c) => [`written ${n0(j.n)} of ${n0(j.n)}, errors 0`], end: (j, c) => pick(c.r, [`${j.who}: "why is ${c.rec} zero?"`, `morning check: ERROR ${j.oddN} ${j.unit} with no value`]),
    why: 'It met a value it couldn\'t read and wrote the record anyway. From then on it looks like real data.', trapWhy: 'Someone noticing the zero is good luck. The zero was written in the night, and the log called it a success.',
    fix: j => j.shape === 'ledger' ? 'Stop at a record like this, and have a person look before the batch goes on.' : 'Put a record like this on a list for a person, and carry on with the rest.', no: ['Fill in the average of the other records, so that nobody runs into a zero.', 'Count the records again after the run, to be sure that none is missing.'] },
  'bad.park': { card: 'Whether you can go on without a record depends on whether the total has to add up.', hit: 'odd', shapes: ['ledger'],
    ev: (j, c) => `record ${c.rec}: value "${c.junk}" can't be read`, bad: (j, c) => pick(c.r, [`${c.rec} set aside for review, batch goes on`, `${c.rec} moved to review list, next ${c.rec2}`]),
    after: (j, c) => [`batch closed: ${n0(j.n - j.oddN)} of ${n0(j.n)}`], end: () => 'ERROR batch rejected: total doesn\'t match',
    why: 'Setting a record aside is right for most jobs. This one has to add up, so going on without it sank the batch.', trapWhy: 'The rejection is their side doing its job. The batch was lost when it went on with a record missing.',
    fix: 'Stop at a record like this, and have a person look before the batch goes on.', no: ['Send the same batch again an hour later, and keep trying until their side takes it.', 'Lower the total on the cover sheet, so that it matches what was sent.'] },
  'save.top': { card: 'A long run will break off one night. Know where it was, or make starting over harmless.', hit: 'token', shapes: ['each'], plain: true,
    ev: (j, c) => pick(c.r, ['401 login expired', '401 token no longer valid']), bad: (j, c) => pick(c.r, ['signed in again, starting at record 1', 'new login ok, run restarted from the top']),
    after: (j, c) => [`written ${n0(j.n)}, errors 0`], end: (j, c) => `morning check: ERROR ${n0(c.at)} ${j.unit} in there twice`,
    why: 'The login ran out, which happens. Then the job forgot how far it had come, and wrote everything again.', trapWhy: 'The doubles were made hours earlier, when the job started over from the first record.',
    fix: 'Keep track of the last record that went through, and go on from there.', no: ['Ask them for a login that never runs out, so that the run can\'t break off.', 'Start the job an hour earlier, so that there\'s time to do it all twice.'] },
  'save.place': { card: 'All or nothing jobs need one step that can be undone as a whole.', hit: 'token', shapes: ['ledger'],
    ev: () => '401 login expired', bad: (j, c) => pick(c.r, [`first ${n0(c.at)} already booked, going on from there`, `part 1 booked (${n0(c.at)}), rest goes in as part 2`]),
    after: (j, c) => [`part 2 booked: ${n0(j.n - c.at)}`], end: () => 'ERROR both parts rejected: neither one adds up',
    why: 'Going on from the last record is right for most jobs. Here half a batch can\'t stand on its own.', trapWhy: 'They refuse any part that doesn\'t add up. The mistake was booking half a batch in the first place.',
    fix: 'Undo the whole batch when it breaks off, and book it in one piece.', no: ['Mark the second part as "part 2 of 2", so that they can see where it belongs.', 'Split the batch into smaller parts, so that each one is done sooner.'] },
  'load.go': { card: 'A source can be up, full and a day old. Check when it was loaded, not only that it\'s there.', hit: 'late', shapes: ['each', 'ledger'], load: true,
    ev: () => 'source check: last load 25h ago', bad: (j, c) => pick(c.r, ['source ok, starting', 'table found, reading rows']),
    after: (j, c) => [`written ${n0(j.n)} of ${n0(j.n)}, errors 0`], end: (j, c) => `${j.who}: "these are yesterday's numbers"`,
    why: 'The check showed that the data was a day old, and the job called it ok and started.', trapWhy: 'The complaint is right, and hours late. The job could have known before it wrote a single record.',
    fix: j => j.load === 'wait' ? 'Compare the load time with today\'s date, and don\'t start on old data.' : 'Compare the load time with today\'s date, and print it at the top.', no: ['Run the job a second time at noon, in case the first run was working on old data.', 'Check that the table has as many rows as it had the day before.'] },
  'tell.quiet': { card: 'A log nobody reads is not an alarm. Decide beforehand what\'s worth waking someone for.', hit: 'schema', shapes: ['each', 'tags'],
    ev: (j, c) => pick(c.r, [`field "${c.field}" not found in answer`, `answer has "${c.field}_v2", expected "${c.field}"`]), bad: (j, c) => pick(c.r, ['failing: 100% of records. logged, no page sent', 'error rate 100%, noted for the weekly report']),
    after: (j, c) => [`run over: ${n0(c.at)} ok, ${n0(j.n - c.at)} failed`], end: (j, c) => `${j.who}: "is anyone looking at this?"`,
    why: 'Fields get renamed. What went wrong is that every record failed and the job kept it to itself.', trapWhy: 'By now it\'s morning. Someone could have fixed it in ten minutes, had they known when it started.',
    fix: 'Wake someone as soon as more than one record in twenty starts to fail.', no: ['Try each failed record five more times before it counts as a failure.', 'Write the errors to a file of their own, so that they\'re easier to find next time.'] },
};
const NOISE = ['heartbeat ok', 'connection pool 8/8', 'cache warmed in 1.2s', 'WARN clock 2s ahead of theirs, corrected', 'WARN answer has unknown field "fax", ignored', 'WARN 1 slow answer (4.1s), ok', 'config read, 0 changes', 'disk 41% used', 'WARN certificate expires in 60 days'];
const HANDLED = [
  ['slow', c => '429 slow down, retry-after=45', c => 'waited 45s, same record written'],
  ['twice', c => '4 writes: no answer after 30s', c => 'looked them up: all 4 there, going on'],
  ['save', c => 'connection reset by their side', c => 'connected again, nothing in flight, going on'],
];
const LEN = [7, 9, 10, 11, 12];
export const LOG_KINDS = Object.keys(LOGS);
export function nightLog(sysId, seed, lv = 0, avoid = []) {
  const r0 = rng(subSeed(seed, 77)), kinds = shuffled(r0, LOG_KINDS.filter(k => !avoid.includes(k)));
  for (const kind of [...kinds, ...LOG_KINDS]) for (let t = 0; t < 12; t++) {
    const K = LOGS[kind], job = nightJob(sysId, subSeed(seed, 500 + t), 3), [dial, val] = kind.split('.');
    if (!K.shapes.includes(job.shape) || (K.plain && job.rewrite) || (K.load && !job.load) || (dial === 'tell' && job.want.tell === 'any')) continue;
    const run = runNight(job, { ...job.best, [dial]: val, ...(dial === 'tell' ? { bad: 'park' } : {}) }, [K.hit]), hit = run.log.find(l => l.role === 'event' && l.dial === (dial === 'tell' ? 'bad' : dial)), flaw = run.log.find(l => l.role === 'flaw' && l.dial === dial);
    if (!hit || !flaw) continue;
    const r = rng(subSeed(seed, 600)), rec0 = 1000 + Math.floor(r() * 8000), pre = pick(r, ['ac', 'rx', 'id', 'no', 'k']), at = Math.round((flaw.at || job.n * (0.3 + r() * 0.3)));
    const c = { r, wait: pick(r, [30, 60, 90, 120]), rec: `${pre}-${rec0}`, rec2: `${pre}-${rec0 + 1}`, done: Math.max(1, Math.min(run.done, job.n * 0.9)), at, junk: pick(r, ['#REF!', 'n/a?', '1O4,5', '--', '4..20']), field: pick(r, ['cust_id', 'total', 'due_date', 'status']) };
    const L = [], add = (m, text, tag = '') => L.push({ m, text, tag }), noise = shuffled(r, NOISE), late = Math.max(hit.m + 90, Math.min(run.finish || job.due, job.due));
    if (kind === 'load.go') { add(START, `run start, ${n0(job.n)} ${job.unit}`); add(START, K.ev(job, c), 'event'); add(START + 0.05 + r() * 0.3, K.bad(job, c), 'bad'); add(START + 40, `written ${n0(job.n * 0.2)}`); }
    else {
      add(START, `run start, ${n0(job.n)} ${job.unit}`); const back = Math.max(1, Math.round((hit.m - START) / STEP) - 1 - Math.floor(r() * 2)), so = run.curve[back]; if (so > 0) add(START + back * STEP, `written ${n0(so)}, errors 0`); const sec = r() * 0.5; add(hit.m + sec, K.ev(job, c), 'event'); add(hit.m + sec + 0.03 + r() * 0.4, K.bad(job, c), 'bad');
    }
    K.after(job, c).forEach((x, k) => add(kind === 'slow.hammer' ? hit.m + 70 : late + k * 0.1, x)); add(kind === 'slow.hammer' ? hit.m + 1.1 + r() * 0.3 : Math.max(job.due + 20, late + 20), K.end(job, c), 'trap');
    // trouble that the job handled well: the same kind of loud line, with the right next step under it
    const okay = HANDLED.filter(h => h[0] !== dial), fine = pick(r, okay), fm = kind !== 'load.go' && r() < 0.5 && hit.m - START >= 30 ? START + 6 + r() * (hit.m - START - 20) : hit.m + 15 + r() * Math.max(5, late - hit.m - 30);
    if (lv > 0 || r() < 0.6) { add(fm, fine[1](c)); add(fm + 0.6 + r() * 1.5, fine[2](c)); }
    // from Yard lead on, a second one of those
    if (lv >= 3) { const more = okay.find(h => h !== fine), m2 = fm > hit.m ? START + 4 + r() * Math.max(1, hit.m - START - 12) : hit.m + 12 + r() * Math.max(5, late - hit.m - 26); if (kind !== 'load.go' && Math.abs(m2 - hit.m) > 4) { add(m2, more[1](c)); add(m2 + 0.6 + r() * 1.5, more[2](c)); } }
    // the rest of the page: harmless lines, some of them loud
    const want = LEN[Math.max(0, Math.min(4, lv | 0))]; let q = 0;
    while (L.length < want && q < noise.length) { const m = START + 2 + r() * (late - START - 4); if (Math.abs(m - hit.m) > 1) add(m, noise[q]); q++; }
    L.sort((a, b) => a.m - b.m);
    const fmt = x => { const h = Math.floor(x.m / 60) % 24, mm = Math.floor(x.m % 60), ss = Math.floor((x.m % 1) * 60 + 1e-6); return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')} ${x.text}`; };
    const facts = factsOf(job), note = dial === 'tell' ? facts[1] : dial === 'load' ? facts[3] : dial === 'twice' ? facts[2] : facts[0];
    const right = typeof K.fix === 'function' ? K.fix(job) : K.fix;
    return { kind, job: job.what, note, lines: L.map(fmt), culprit: L.findIndex(x => x.tag === 'bad'), event: L.findIndex(x => x.tag === 'event'), trap: L.findIndex(x => x.tag === 'trap'), fixes: [right, ...K.no], why: K.why, trapWhy: K.trapWhy, card: K.card };
  }
  return null;
}
// The same behaviour is right on another job. Two of tonight's logs come back with that question.
const FLIP = {
  live: 'One where the next reading replaces this one within a few minutes.', each: 'One where every record stands alone and someone reads the odd ones.', ledger: 'One where the whole batch has to add up, or all of it is refused.',
  tags: 'One where an empty field does no harm and nobody reads a list.', same: 'One where writing the same thing twice changes nothing for them.',
};
const FLIPS = {
  'slow.skip': ['leaving a record behind when they say slow down', 'live', []], 'bad.blank': ['writing the odd record anyway, with the field empty', 'tags', ['live']], 'bad.park': ['setting the odd record aside and going on', 'each', ['tags']],
};
const FLIPPED = {
  'twice.send': ['When is it fine to send a write again without an ID or a look?', 'When writing the same thing twice changes nothing on their side.', ['When only a handful of writes timed out in the whole night.', 'When the timeout is so long that they must have failed.']],
  'save.top': ['When is it fine to start over from the first record?', 'When writing the same thing twice changes nothing on their side.', ['When the run broke off early, with only a few hundred done.', 'When there\'s enough of the night left to do all of it twice.']],
  'save.place': ['When is it fine to leave the first half in and go on from there?', 'When every record is useful by itself, with or without the rest.', ['When the second half is certain to follow within the hour.', 'When both of the halves carry the same batch number on them.']],
  'slow.hammer': ['When is it fine to try again straight away?', 'When a connection dropped once and nobody asked us to slow down.', ['When the job is running late and every single minute counts.', 'When we know that the limit goes back up again in an hour.']],
  'load.go': ['When is it fine to run on yesterday\'s data?', 'When they need it on time and can see how old it is.', ['When the table has as many rows in it as it did yesterday.', 'When the run before this one finished without any errors.']],
  'tell.quiet': ['When is it fine to let everybody sleep?', 'When a handful out of thousands failed and someone reads the report.', ['When all of the errors are the same, so it\'s really one problem.', 'When the job tries every failed record again the next night.']],
};
export function logDefence(kind) {
  const g = FLIPS[kind], x = FLIPPED[kind];
  if (x) return { q: x[0], good: x[1], bad: x[2], why: 'The rule isn\'t wrong everywhere. It was wrong for this job.' };
  return { q: `On what kind of job would ${g[0]} have been fine?`, good: FLIP[g[1]], bad: Object.keys(FLIP).filter(k => k !== g[1] && !g[2].includes(k)).map(k => FLIP[k]), why: 'The setting isn\'t wrong everywhere. It was wrong for this job.' };
}
