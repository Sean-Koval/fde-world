// Map the Fields (the Integration Yard). One customer system's records on the left, the table they have to end up in
// on the right. You connect each target field to a source field and say how to treat it, looking at a few sample
// records. Then the whole export runs through your wiring, and the rare records turn up.
//
// Fresh every time: each target field is one kind of trap (an ID, money, a date, a code list...), and the seed picks
// which way it bites today. The same field of the same system is in cents one day and in dollars the next, so what
// was right last time is no guide. The evidence is always there: in the customer's note, in the sample records, in
// more records you can pull, or in what the customer says when you ask about a field. Pure: no DOM.
import { rng, shuffled, pick, subSeed } from './side.js';

export const BIG = 400;                 // records in the full export
export const LEVELS = [                 // by Yard rank
  { fields: 4, looks: 3, letter: 2 }, { fields: 5, looks: 3, letter: 2 }, { fields: 5, looks: 3, letter: 1 },
  { fields: 6, looks: 3, letter: 1 }, { fields: 6, looks: 2, letter: 1 }];
export const HOLDS = 0.995;             // a line holds when this share of the export comes out right

/* ---------- treatments: what you can do to a value on the way across ---------- */
// `tag`: the same in a few letters, for the box on the cable.
const HELD = 'held for a person', pad = (n, w = 2) => String(n).padStart(w, '0');
const ymd = d => `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
const slash = (s, a, b) => { const m = /^(\d\d)\/(\d\d)\/(\d{4})$/.exec(s); if (!m) return s === '' ? '' : 'not a date'; const mo = +m[a], d = +m[b]; return mo < 1 || mo > 12 || d > 31 ? 'not a date' : `${m[3]}-${pad(mo)}-${pad(d)}`; };
const num = s => { const v = Number(String(s).replace(/[$,\s]/g, '')); return s !== '' && Number.isFinite(v) ? v : null; };
export const TREATS = {
  asis: { tag: 'as is', label: 'As it is', fn: c => c },
  tidy: { tag: 'TRIM', label: 'Trim spaces, use capitals', fn: c => c.trim().toUpperCase() },
  prefix: { tag: 'AB-', label: 'Put the letter prefix in front', fn: (c, row, f) => (c === '' ? '' : f.prefix + c.trim()) },
  byname: { tag: 'NAME', label: 'Look it up by name', fn: (c, row) => row._byname },
  cents: { tag: '÷100', label: 'Divide by 100', fn: c => (num(c) == null ? c : (num(c) / 100).toFixed(2)) },
  number: { tag: 'no $', label: 'Drop the $ and commas', fn: c => (num(c) == null ? c : num(c).toFixed(2)) },
  dmy: { tag: 'D/M/Y', label: 'Read as day/month/year', fn: c => slash(c, 2, 1) },
  mdy: { tag: 'M/D/Y', label: 'Read as month/day/year', fn: c => slash(c, 1, 2) },
  epoch: { tag: '1970+', label: 'Count seconds from 1970', fn: c => (/^\d{9,11}$/.test(c) ? ymd(new Date(+c * 1000)) : 'not a date') },
  cut: { tag: 'DAY', label: 'Take the day as written', fn: c => (/^\d{4}-\d\d-\d\d/.test(c) ? c.slice(0, 10) : 'not a date') },
  utcny: { tag: '-5 h', label: 'Shift from UTC to New York', fn: c => { const m = /^(\d{4}-\d\d-\d\d)[T ](\d\d:\d\d)/.exec(c); return m ? ymd(new Date(Date.parse(`${m[1]}T${m[2]}:00Z`) - 5 * 3600e3)) : 'not a date'; } },
  codepark: { tag: 'hold ?', label: 'Use their code list, hold unknown codes', fn: (c, row, f) => f.map?.[c] ?? HELD },
  codeother: { tag: 'list', label: 'Use their code list, unknown is the last one', fn: (c, row, f) => f.map?.[c] ?? f.last },
  zero: { tag: '0', label: 'Blank means 0', fn: c => (c === '' ? '0' : c) },
  minus: { tag: '-1 ×', label: '-1 means unknown, leave it empty', fn: c => (c === '-1' ? '' : c) },
  join: { tag: '1 + 2', label: 'Add the second field after it', fn: (c, row, f) => [c, row[f.second]].filter(Boolean).join(' ') },
  over: { tag: '2nd', label: 'Second field wins when it\'s filled', fn: (c, row, f) => row[f.second] || c },
  flip: { tag: 'Y/N', label: 'Swap yes and no', fn: c => (c === 'Y' ? 'N' : c === 'N' ? 'Y' : c) },
  div60: { tag: '÷60', label: 'Divide by 60', fn: c => (num(c) == null ? c : String(Math.round(num(c) / 60))) },
  hhmm: { tag: 'h:mm', label: 'Read as hours:minutes', fn: c => { const m = /^(\d+):(\d\d)$/.exec(c); return m ? String(+m[1] * 60 + +m[2]) : c; } },
  ocr: { tag: 'OCR', label: 'Send blank ones to be read by OCR', fn: c => (c === '' ? 'sent to OCR' : c) },
  // the row rule: one line of output per value of the source field
  newest: { tag: 'LAST', label: 'One row each, keep the newest', rows: true }, first: { tag: '1ST', label: 'One row each, keep the first', rows: true }, all: { tag: 'ALL', label: 'Keep every row', rows: true },
};

/* ---------- the kinds of trap ---------- */
// Each returns today's version: { want, cols: [{ name, gen(x), about }], src, treat, treats, truth(x), note, why, tells }
// x is one record: { r, i, tell, rare } plus values the kinds share. `tell`: this record gives the trap away.
// `note` is what the customer says about it; `about` what they say about any one field. `see`: records can show it.
const dayOf = (x, tell) => { const mo = 1 + Math.floor(x.r() * 12), d = tell ? 13 + Math.floor(x.r() * 15) : 1 + Math.floor(x.r() * 12); return { mo, d, y: 2026 }; };
const an = w => `${/^[aeiou]/i.test(w) ? 'an' : 'a'} ${w}`, An = w => an(w).replace(/^a/, 'A');
const V = (r, list, fixed) => { const v = fixed != null ? fixed % list.length : Math.floor(r() * list.length); return { ...list[v], v }; };
const KINDS = {
  key(p, r, v) {
    const n4 = x => String(1000 + ((x.ent * 37) % 9000)), own = x => String(80000 + x.ent * 13), px = p.prefix;
    const base = { prefix: px, want: `The ${p.of} number the rest of the business uses, like ${px}1042`, treats: ['asis', 'prefix', 'tidy', 'byname'], see: true, truth: x => px + n4(x) };
    return { ...base, ...V(r, [
      { src: p.ref, treat: 'asis', cols: [{ name: p.own, gen: own, about: `That's our own row number. Nobody outside this system knows it.` }, { name: p.ref, gen: x => px + n4(x), about: `That's the ${p.of} number everyone uses.` }],
        note: `The ${p.of} number people know is in ${p.ref}. ${p.own} is only our own counter.`, why: `${p.own} has the right name and the wrong number: it's this system's own counter. The shared number was in ${p.ref}.` },
      { src: p.ref, treat: 'prefix', cols: [{ name: p.own, gen: own, about: `Our own row number. It means nothing to other teams.` }, { name: p.ref, gen: n4, about: `The ${p.of} number, typed without the ${px} in front.` }],
        note: `We leave the ${px} off in ${p.ref}. Everyone here knows it's there.`, why: `${p.ref} held the shared number without its ${px}, so nothing matched until you put it back.` },
      { src: p.ref, treat: 'tidy', cols: [{ name: p.own, gen: own, about: `Our own row number.` }, { name: p.ref, gen: x => (x.tell ? `${px.toLowerCase()}${n4(x)} ` : px + n4(x)), about: `The ${p.of} number. People type it by hand, so it comes in all sorts.` }],
        note: `${p.ref} is typed by hand, so expect some small letters and stray spaces.`, why: `Some were typed as "${px.toLowerCase()}1042 ". They look the same to you and match nothing until they're trimmed and in capitals.` },
      { src: p.own, treat: 'asis', cols: [{ name: p.own, gen: x => px + n4(x), about: `The current ${p.of} number.` }, { name: p.ref, gen: x => px + String(1000 + ((x.ent * 53 + 411) % 9000)), about: `The number from before the merger. We keep it for old paperwork.` }],
        note: `${p.ref} is from before the merger. Those numbers now belong to other people.`, see: false, why: `${p.ref} looked just as good, but it holds the numbers from before the merger, and those were given out again.` },
    ], v) };
  },
  money(p, r, v) {
    const amt = x => 20 + ((x.ent * 7919) % 88000) / 100, big = x => amt(x) + (x.tell ? 1100 : 0), S = `The ${p.of}, in dollars`;
    const alt = (x, k) => (amt(x) * k).toFixed(2);
    return { treats: ['asis', 'cents', 'number'], ...V(r, [
      { want: `${S}, mostly $20 to $900`, src: p.amt, treat: 'cents', see: true, cols: [{ name: p.amt, gen: x => String(Math.round(amt(x) * 100)), about: `In cents. The old system had no decimals.` }, { name: p.alt, gen: x => alt(x, 0.92), about: p.altIs }],
        truth: x => amt(x).toFixed(2), note: `${p.amt} is in cents. It has been since the old system.`, why: `${p.amt} is in cents. A $412.50 line read as dollars becomes $41,250.` },
      { want: `${S}, as a plain number like 412.50`, src: p.amt, treat: 'number', see: true, cols: [{ name: p.amt, gen: x => (x.tell ? '$' : x.r() < 0.5 ? '$' : '') + big(x).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), about: `Copied from the printed page, dollar signs and all.` }, { name: p.alt, gen: x => (big(x) * 0.92).toFixed(2), about: p.altIs }],
        truth: x => big(x).toFixed(2), note: `${p.amt} is copied off the printed page, so it comes with dollar signs and commas.`, why: `"$1,240.50" is text. It has to lose the $ and the comma before anything can add it up.` },
      { want: `${S}, what was really charged`, src: p.alt, treat: 'asis', see: false, cols: [{ name: p.amt, gen: x => amt(x).toFixed(2), about: `The list price, before discounts.` }, { name: p.alt, gen: x => (x.tell || x.r() < 0.4 ? alt(x, 0.85) : alt(x, 1)), about: `What they were charged in the end, in dollars.` }],
        fromCell: true, note: `${p.amt} is the list price. Discounts only show in ${p.alt}.`, why: `${p.amt} is the list price. It matches ${p.alt} until someone has a discount, and then it's too high.` },
      { want: `${S}, mostly $20 to $900`, src: p.amt, treat: 'asis', see: true, cols: [{ name: p.amt, gen: x => amt(x).toFixed(2), about: `Dollars and cents, as you'd expect.` }, { name: p.alt, gen: x => String(Math.round(amt(x) * 92)), about: `${p.altIs} That one's in cents.` }],
        truth: x => amt(x).toFixed(2), note: `${p.amt} is already in dollars. We fixed that in spring.`, why: `${p.amt} was already in dollars. Dividing it again would have made every line a hundred times too small.` },
    ], v) };
  },
  date(p, r, v) {
    const out = d => `${d.y}-${pad(d.mo)}-${pad(d.d)}`, D = x => x._d[p.when] ??= dayOf(x, x.tell), O = x => x._d[p.other] ??= dayOf(x, x.tell);
    const base = { want: `The day ${p.of}, written like 2026-11-25`, treats: ['asis', 'dmy', 'mdy', 'epoch'], truth: x => out(D(x)), see: true };
    const f = { dmy: d => `${pad(d.d)}/${pad(d.mo)}/${d.y}`, mdy: d => `${pad(d.mo)}/${pad(d.d)}/${d.y}`, epoch: d => String(Date.UTC(d.y, d.mo - 1, d.d, 15) / 1000), asis: out };
    const c = (w, o) => [{ name: p.when, gen: x => f[w](D(x)), about: `The day ${p.of}.${w === 'dmy' ? ' Day first, the way our London office writes it.' : w === 'mdy' ? ' Month first.' : w === 'epoch' ? ' The computer counts in seconds.' : ''}` }, { name: p.other, gen: x => f[o](O(x)), about: `When someone last edited the record. It changes all the time.` }];
    return { ...base, ...V(r, [
      { src: p.when, treat: 'dmy', cols: c('dmy', 'dmy'), note: `Dates here are day first. The system was set up in London.`, why: `The day comes first. 03/04 reads fine either way, so nothing breaks until the 13th, and by then the early ones are wrong too.` },
      { src: p.when, treat: 'mdy', cols: c('mdy', 'asis'), note: `${p.when} is month first.`, why: `The month comes first. Read the other way round, the first twelve days of every month land in the wrong month without an error.` },
      { src: p.when, treat: 'epoch', cols: c('epoch', 'asis'), note: `${p.when} is a computer time, a count of seconds.`, why: `A ten-digit number like 1795618800 is a count of seconds since 1970.` },
      { src: p.when, treat: 'asis', cols: c('asis', 'mdy'), note: `${p.when} is already the way you want it. ${p.other} is only when the record was edited.`, why: `${p.when} already had the right shape, so the job was to leave it alone.` },
    ], v) };
  },
  zone(p, r, v) {
    const T = x => x._t[p.when] ??= Date.UTC(2026, 9 + Math.floor(x.r() * 2), 2 + Math.floor(x.r() * 26), x.tell || x.r() < 0.2 ? Math.floor(x.r() * 5) : 13 + Math.floor(x.r() * 9), Math.floor(x.r() * 60));
    const iso = t => new Date(t).toISOString().slice(0, 16), base = { want: `The day ${p.of}, by the clock in New York`, treats: ['cut', 'utcny', 'epoch'] };
    const other = { name: p.other, gen: x => iso(T(x) + (x.ent % 5) * 7200e3 + 36e5), about: `When our copy was refreshed. Not when it happened.` };
    return { ...base, ...V(r, [
      { src: p.when, treat: 'utcny', see: true, cols: [{ name: p.when, gen: x => `${iso(T(x))}Z`, about: `The Z means UTC, five hours ahead of New York.` }, other], truth: x => ymd(new Date(T(x) - 5 * 3600e3)),
        note: `${p.when} is stamped in UTC. The Z at the end says so.`, why: `The Z means UTC. Anything between midnight and 5 AM there is still yesterday evening in New York, so one line in five lands on the wrong day.` },
      { src: p.when, treat: 'cut', see: true, cols: [{ name: p.when, gen: x => `${iso(T(x))}-05:00`, about: `Already New York time. The -05:00 says so.` }, other], truth: x => iso(T(x)).slice(0, 10),
        note: `${p.when} is already New York time.`, why: `The -05:00 says it's already New York time. Shifting it again moves the small hours to the day before.` },
      { src: p.when, treat: 'utcny', see: false, cols: [{ name: p.when, gen: x => iso(T(x)).replace('T', ' '), about: `The server runs on UTC, so that's UTC. It doesn't say so anywhere.` }, other], truth: x => ymd(new Date(T(x) - 5 * 3600e3)),
        note: `The server keeps UTC, whatever ${p.when} looks like.`, why: `Nothing in the value says which clock it is. It was UTC, so late evenings landed on the next day.` },
      { src: p.when, treat: 'cut', see: false, cols: [{ name: p.when, gen: x => iso(T(x)).replace('T', ' '), about: `Whatever the wall clock said in our New York office.` }, other], truth: x => iso(T(x)).slice(0, 10),
        note: `${p.when} is the wall clock in our New York office.`, why: `Nothing in the value says which clock it is. It was already New York time, so the day was right as written.` },
    ], v) };
  },
  code(p, r, v) {
    const ks = Object.keys(p.map), last = p.map[ks[ks.length - 1]], odd = p.odd;
    const C = x => x._c[p.col] ??= x.rare ? odd : ks[Math.floor(x.r() * ks.length)], list = ks.map(k => `${k} is ${p.map[k].toLowerCase()}`).join(', ');
    const base = { map: p.map, last, want: `The ${p.of}, one of: ${ks.map(k => p.map[k]).join(', ')}`, treats: ['asis', 'codepark', 'codeother'], list };
    const word = { name: p.word, gen: x => pick(x.r, Object.values(p.map)), about: `Someone's guess from the first call. Nobody keeps it up to date.` };
    return { ...base, ...V(r, [
      { src: p.col, treat: 'codepark', see: false, cols: [{ name: p.col, gen: C, about: `${list}. If you see anything else, ask us. It has meant different things over the years.` }, word], truth: x => p.map[C(x)] ?? HELD,
        note: `${list}. There are a few old codes too. Ask us about those, please.`, why: `A code nobody had listed (${odd}) turned up at volume. Holding those for a person beats filing them under ${last.toLowerCase()}.` },
      { src: p.col, treat: 'codeother', see: false, cols: [{ name: p.col, gen: C, about: `${list}. Anything else is ${last.toLowerCase()} too, we just never cleaned it up.` }, word], truth: x => p.map[C(x)] ?? last,
        note: `${list}. Whatever isn't on that list is ${last.toLowerCase()} as well.`, why: `The customer had said what the odd codes mean: ${last.toLowerCase()}. Holding them would have left a pile of work for an answer you already had.` },
      { src: p.word, treat: 'asis', see: false, cols: [{ name: p.col, gen: x => (C(x) === odd ? ks[0] : ks[(ks.indexOf(C(x)) + (x.ent % 3 === 0 ? 1 : 0)) % ks.length]), about: `The code from the old system. We stopped updating it in March.` }, { name: p.word, gen: x => p.map[C(x)] ?? last, about: `That's the one we keep up to date, in plain words.` }], truth: x => p.map[C(x)] ?? last,
        note: `We stopped using ${p.col} in March. ${p.word} is the live one.`, why: `${p.col} was abandoned in March. The codes still translate, but a third of them are out of date.` },
    ], v) };
  },
  blank(p, r, v) {
    const N = x => String((p.min || 1) + (x.ent * 31) % (p.max - (p.min || 0))), gap = x => x.tell || x.r() < 0.12;
    const G = x => x._g[p.col] ??= gap(x), base = { want: `${p.of}. Empty when nobody knows`, treats: ['asis', 'zero', 'minus'] };
    const other = { name: p.other, gen: x => String((p.min || 0) + (x.ent * 17) % (p.max - (p.min || 0))), about: p.otherIs };
    return { ...base, ...V(r, [
      { src: p.col, treat: 'zero', see: false, cols: [{ name: p.col, gen: x => (G(x) ? '' : N(x)), about: `If it's empty, there were none.` }, other], truth: x => (G(x) ? '0' : N(x)),
        note: `When ${p.col} is empty it means none. The screen just doesn't print the zero.`, why: `Here an empty box means none. Leaving it empty tells people you don't know, when you do.` },
      { src: p.col, treat: 'asis', see: false, cols: [{ name: p.col, gen: x => (G(x) ? '' : N(x)), about: `If it's empty, it hasn't come in yet. It could be anything.` }, other], truth: x => (G(x) ? '' : N(x)),
        note: `When ${p.col} is empty, the figure hasn't come in yet.`, why: `Here an empty box means the figure hasn't arrived. A zero would have been made up, and people would have believed it.` },
      { src: p.col, treat: 'minus', see: true, cols: [{ name: p.col, gen: x => (G(x) ? '-1' : N(x)), about: `-1 is what the machine writes when it couldn't get a reading.` }, other], truth: x => (G(x) ? '' : N(x)),
        note: `The machine writes -1 when it couldn't get a reading.`, why: `-1 was the machine's way of saying "no reading". Left in, it drags every average down.` },
    ], p.min ? 1 + Math.floor(r() * 2) : v) };   // a figure with a lowest value, like a pulse, can't mean none when it's empty

  },
  second(p, r, v) {
    const A = x => p.says[x.ent % p.says.length], B = x => (x.tell || x.r() < 0.3 ? p.adds[x.ent % p.adds.length] : ''), S = x => x._s[p.second] ??= B(x);
    const base = { second: p.second, want: `${p.of}, complete`, treats: ['asis', 'join', 'over'] };
    return { ...base, ...V(r, [
      { src: p.main, treat: 'join', see: false, cols: [{ name: p.main, gen: A, about: `Written at the time. Nobody edits it afterwards.` }, { name: p.second, gen: S, about: `Anything we learn later goes there, on top of the first note.` }], truth: x => [A(x), S(x)].filter(Boolean).join(' '),
        note: `Nobody edits ${p.main} afterwards. What we learn later goes in ${p.second}.`, why: `What came in later sits in ${p.second}. Reading ${p.main} alone drops exactly the part that changed.` },
      { src: p.main, treat: 'over', see: false, cols: [{ name: p.main, gen: A, about: `The first version. It's wrong if there's a correction.` }, { name: p.second, gen: S, about: `The corrected version. It replaces the first one.` }], truth: x => S(x) || A(x),
        note: `If ${p.second} is filled in, the first version was wrong. Use only the second.`, why: `${p.second} replaces the first text. Joining them hands people the mistake and its correction side by side.` },
      { src: p.main, treat: 'asis', see: false, cols: [{ name: p.main, gen: A, about: `The approved text.` }, { name: p.second, gen: S, about: `Someone's draft. It hasn't been approved, and half of it never is.` }], truth: A,
        note: `${p.second} is for drafts. Please don't show those to anyone.`, why: `${p.second} held drafts nobody had approved. More text isn't more truth.` },
    ], v) };
  },
  flag(p, r, v) {
    const Y = x => (x._f[p.yes] ??= x.tell ? 'N' : x.r() < 0.72 ? 'Y' : 'N'), no = y => (y === 'Y' ? 'N' : 'Y'), base = { want: `Y or N: ${p.of}`, treats: ['asis', 'flip'] };
    return { ...base, ...V(r, [
      { src: p.no, treat: 'flip', see: false, cols: [{ name: p.no, gen: x => no(Y(x)), about: p.noIs }, { name: p.yes, gen: x => (x.ent % 4 ? 'Y' : 'N'), about: `Nobody has touched that since the form changed.` }], truth: Y,
        note: `${p.no} is the live one. ${p.yes} has been dead since the form changed.`, why: `${p.no} says the opposite of what you need. Copied straight across, every yes becomes a no, and nothing looks broken.` },
      { src: p.yes, treat: 'asis', see: false, cols: [{ name: p.no, gen: x => (x.ent % 5 ? 'N' : 'Y'), about: `Left over from the old form. Don't rely on it.` }, { name: p.yes, gen: Y, about: p.yesIs }], truth: Y,
        note: `${p.yes} is the one we keep up to date.`, why: `${p.yes} already said it the right way round.` },
      { src: p.no, treat: 'asis', see: false, cols: [{ name: p.no, gen: Y, about: `Confusing name, sorry. Y there means ${p.of}.` }, { name: p.yes, gen: x => (x.ent % 4 ? 'Y' : 'N'), about: `Nobody has touched that since the form changed.` }], truth: Y,
        note: `${p.no} is named badly. Y there means ${p.of}.`, why: `The name pointed one way and the data the other. The customer had said what Y means.` },
    ], v) };
  },
  span(p, r, v) {
    const M = x => 2 + (x.ent * 29) % p.max, base = { want: `${p.of}, in minutes, usually under ${p.max}`, treats: ['asis', 'div60', 'hhmm'], see: true, truth: x => String(M(x)) };
    const other = { name: p.other, gen: x => String(3 + (x.ent * 11) % p.max), about: p.otherIs };
    return { ...base, ...V(r, [
      { src: p.col, treat: 'div60', cols: [{ name: p.col, gen: x => String(M(x) * 60), about: `Seconds. The clock software counts that way.` }, other], note: `${p.col} counts seconds.`, why: `${p.col} was in seconds. An eleven-minute wait read as 660 minutes looks like a lost day.` },
      { src: p.col, treat: 'hhmm', cols: [{ name: p.col, gen: x => `${Math.floor(M(x) / 60)}:${pad(M(x) % 60)}`, about: `Hours and minutes, like on a clock.` }, other], note: `${p.col} is hours and minutes.`, why: `"1:25" is an hour and 25 minutes, 85 in all. It has to be read, not copied.` },
      { src: p.col, treat: 'asis', cols: [{ name: p.col, gen: x => String(M(x)), about: `Minutes already.` }, other], note: `${p.col} is in minutes already.`, why: `${p.col} was in minutes already, so the job was to leave it alone.` },
    ], v) };
  },
  scan(p, r, v) {
    const Z = x => x._g[p.col] ??= x.tell || x.r() < 0.16, txt = x => p.says[x.ent % p.says.length], base = { want: `The words on the page, so people can search them`, treats: ['asis', 'ocr'] };
    return { ...base, ...V(r, [
      { src: p.col, treat: 'ocr', see: true, cols: [{ name: p.col, gen: x => (Z(x) ? '' : txt(x)), about: `Whatever the file gives back. The old ones were signed on paper and scanned.` }, { name: p.pages, gen: x => String(3 + x.ent % 28), about: `How many pages the file has.` }], truth: x => (Z(x) ? 'sent to OCR' : txt(x)),
        note: `The older contracts were signed on paper and scanned in. They're PDFs too.`, why: `A 22-page file with no words in it is a picture of a contract. It has to be read by OCR, or the search says the clause doesn't exist.` },
      { src: p.col, treat: 'asis', see: true, cols: [{ name: p.col, gen: x => (Z(x) ? '' : txt(x)), about: `The words in the file. Empty means the slot is reserved and nothing is signed yet.` }, { name: p.pages, gen: x => (Z(x) ? '0' : String(3 + x.ent % 28)), about: `How many pages the file has.` }], truth: x => (Z(x) ? '' : txt(x)),
        note: `An empty one with 0 pages is only a reserved slot. There's nothing in it to read.`, why: `The empty ones had 0 pages: reserved slots with nothing signed. There was nothing to send to OCR.` },
    ], v) };
  },
  rows(p, r, v) {
    const base = { rows: true, want: `One row for each ${p.of}`, treats: ['newest', 'first', 'all'], see: false };
    const id = { name: p.id, gen: x => p.tag + (2000 + x.ent), about: `Each ${p.of} has its own.` }, soft = { name: p.soft, gen: x => p.names[x.ent % p.names.length], about: p.softIs };
    return { ...base, ...V(r, [
      { src: p.id, treat: 'newest', cols: [id, { ...soft }], mode: 'newest', note: `The same ${p.of} is in there more than once. The last one saved is the live one.`, why: `The same ${p.of} was saved again and again, and the last one is live. ${p.soft} repeats across different ones, so it can't tell them apart.` },
      { src: p.id, treat: 'first', cols: [id, { ...soft }], mode: 'first', note: `If ${an(p.of)} is in there twice, the first is the signed one. Later copies are for reading only.`, why: `The first one was the signed one. The later copies looked fresher and counted for nothing.` },
      { src: p.id, treat: 'all', cols: [{ ...id, about: `Repeats on purpose: ${an(p.of)} can come in several parts.` }, { ...soft }], mode: 'all', note: `${An(p.of)} can come in parts, one line each. We need every line.`, why: `The repeats were real: one ${p.of}, several parts. Merging them threw work away.` },
    ], v) };
  },
};

/* ---------- what each system's records look like ---------- */
const F = (target, kind, p) => ({ target, kind, p });
const PEOPLE = ['Dana Kerr', 'Luis Ortega', 'Mei Tan', 'Omar Haddad', 'Dana Kerr', 'Ruth Bell'];
export const EXPORTS = {
  paperline: { to: 'Weekly summary', what: 'sheets in the reps\' folder', fields: [
    F('one_row_per', 'rows', { of: 'sheet', id: 'file_id', soft: 'title', tag: 'pl-', names: ['Pipeline FINAL', 'Pipeline FINAL', 'Q4 plan', 'Pipeline FINAL (2)'], softIs: 'People call everything FINAL.' }),
    F('rep_id', 'key', { of: 'rep', prefix: 'R-', own: 'rep_id', ref: 'staff_no' }),
    F('pipeline', 'money', { of: 'open pipeline', amt: 'pipeline', alt: 'weighted', altIs: 'Our own discount for luck.' }),
    F('review_day', 'date', { of: 'the account is reviewed', when: 'review_day', other: 'edited' }),
    F('summary', 'second', { of: 'What the rep wrote about the account', main: 'summary', second: 'comments', says: ['Renewal likely.', 'Waiting on legal.', 'Budget is frozen.'], adds: ['Renewed on Friday.', 'Legal said yes.', 'Lost to a rival.'] }),
    F('open_seats', 'blank', { of: 'Seats still for sale', col: 'open_seats', other: 'seats_2025', otherIs: 'Last year\'s figure.', max: 90 }) ] },
  ticketdesk: { to: 'Routing queue', what: 'tickets from three teams', fields: [
    F('urgency', 'code', { of: 'urgency', col: 'prio', word: 'urgency', map: { A: 'Outage', B: 'Refund', C: 'Question' }, odd: 'Z' }),
    F('customer_id', 'key', { of: 'customer', prefix: 'C-', own: 'customer_id', ref: 'account' }),
    F('opened_on', 'zone', { of: 'the ticket was opened', when: 'opened', other: 'synced' }),
    F('waited', 'span', { of: 'How long the customer waited', col: 'wait', other: 'talk_time', otherIs: 'Minutes on the phone, not waiting.', max: 180 }),
    F('may_close', 'flag', { of: 'the ticket may be closed', no: 'on_hold', yes: 'may_close', noIs: 'Y means leave it open, someone is still on it.', yesIs: 'Y means it can be closed.' }),
    F('problem', 'second', { of: 'What the customer said', main: 'message', second: 'follow_up', says: ['Can\'t log in.', 'Charged twice.', 'Export is empty.'], adds: ['Works now.', 'It was three times.', 'Only in Chrome.'] }) ] },
  relaydesk: { to: 'Outreach list', what: 'customer records', fields: [
    F('customer_id', 'key', { of: 'customer', prefix: 'C-', own: 'customer_id', ref: 'billing_ref' }),
    F('may_email', 'flag', { of: 'we may email them', no: 'opt_out', yes: 'may_email', noIs: 'Y means they asked us to stop.', yesIs: 'Y means they said yes to email.' }),
    F('yearly_value', 'money', { of: 'yearly value', amt: 'yearly_value', alt: 'net_value', altIs: 'After partner fees.' }),
    F('plan', 'code', { of: 'plan', col: 'tier', word: 'plan', map: { 1: 'Basic', 2: 'Plus', 3: 'Closed' }, odd: '7' }),
    F('last_call', 'date', { of: 'we last called', when: 'last_call', other: 'updated' }),
    F('one_row_per', 'rows', { of: 'customer', id: 'record_no', soft: 'email', tag: 'ac-', names: ['info@pell.example', 'info@pell.example', 'dana@kerr.example', 'office@corran.example'], softIs: 'Whole offices share one address.' }) ] },
  quarry: { to: 'Daily orders report', what: 'orders in last night\'s load', fields: [
    F('shipped_on', 'zone', { of: 'the order shipped', when: 'shipped', other: 'loaded' }),
    F('order_total', 'money', { of: 'order total', amt: 'order_total', alt: 'charged', altIs: 'Before shipping.' }),
    F('pack_time', 'span', { of: 'Time to pack it', col: 'pack_time', other: 'shelf_time', otherIs: 'Minutes it sat on the shelf.', max: 95 }),
    F('returned', 'blank', { of: 'Items sent back', col: 'returned', other: 'items', otherIs: 'How many were ordered.', max: 12 }),
    F('carrier', 'code', { of: 'carrier', col: 'carr', word: 'carrier', map: { N: 'Northgate', K: 'Kestrel', P: 'Pickup' }, odd: 'Q' }),
    F('one_row_per', 'rows', { of: 'order', id: 'order_no', soft: 'buyer', tag: 'or-', names: PEOPLE, softIs: 'People order more than once.' }) ] },
  gatekeeper: { to: 'Access review', what: 'accounts in the sign-in system', fields: [
    F('staff_id', 'key', { of: 'staff', prefix: 'S-', own: 'staff_id', ref: 'badge' }),
    F('is_active', 'flag', { of: 'the person still works here', no: 'disabled', yes: 'is_active', noIs: 'Y means they\'ve left.', yesIs: 'Y means they still work here.' }),
    F('role', 'code', { of: 'role', col: 'grp', word: 'role', map: { adm: 'Admin', std: 'Staff', ext: 'Guest' }, odd: 'svc' }),
    F('last_seen', 'zone', { of: 'they last signed in', when: 'last_login', other: 'checked' }),
    F('review_due', 'date', { of: 'their access runs out', when: 'review_due', other: 'changed' }),
    F('failed_tries', 'blank', { of: 'Failed sign-ins this week', col: 'failed', other: 'sign_ins', otherIs: 'Sign-ins that worked.', max: 9 }) ] },
  vaultline: { to: 'Contract search', what: 'signed contracts', fields: [
    F('full_text', 'scan', { col: 'text', pages: 'pages', says: ['Either side may end this with 60 days\' notice.', 'Fees are due in 30 days.', 'Renews each March.'] }),
    F('signed_on', 'date', { of: 'it was signed', when: 'signed', other: 'uploaded' }),
    F('contract_value', 'money', { of: 'contract value', amt: 'contract_value', alt: 'agreed', altIs: 'Without expenses.' }),
    F('supplier_id', 'key', { of: 'supplier', prefix: 'V-', own: 'supplier_id', ref: 'vendor' }),
    F('one_row_per', 'rows', { of: 'contract', id: 'contract_no', soft: 'file_name', tag: 'vl-', names: ['MSA signed.pdf', 'MSA signed.pdf', 'NDA.pdf', 'Lease final.pdf'], softIs: 'Everyone names them the same.' }),
    F('state', 'code', { of: 'state', col: 'st', word: 'state', map: { L: 'Live', E: 'Ended', D: 'Draft' }, odd: 'R' }) ] },
  chartbridge: { to: 'Nurse\'s visit summary', what: 'clinic visits', fields: [
    F('visit_note', 'second', { of: 'What was found', main: 'note', second: 'addendum', says: ['Stable. Back in 3 months.', 'Blood pressure up.', 'No changes.'], adds: ['Stopped the blood thinner.', 'New penicillin allergy.', 'Dose is 5 mg, not 50.'] }),
    F('patient_no', 'key', { of: 'patient', prefix: 'P-', own: 'patient_no', ref: 'chart_ref' }),
    F('seen_on', 'zone', { of: 'the patient was seen', when: 'visit', other: 'filed' }),
    F('visit_length', 'span', { of: 'Time with the nurse', col: 'visit_length', other: 'waiting', otherIs: 'Minutes in the waiting room.', max: 75 }),
    F('pulse', 'blank', { of: 'Heart rate at the visit', col: 'pulse', other: 'pulse_prev', otherIs: 'From the visit before.', max: 110, min: 52 }),
    F('visit_type', 'code', { of: 'visit type', col: 'vt', word: 'visit_type', map: { N: 'New', F: 'Follow-up', T: 'Phone' }, odd: 'W' }) ] },
  policycore: { to: 'Call centre screen', what: 'policies in the nightly file', fields: [
    F('balance', 'money', { of: 'balance', amt: 'balance', alt: 'due', altIs: 'Leaves out late fees.' }),
    F('policy_no', 'key', { of: 'policy', prefix: 'POL-', own: 'policy_no', ref: 'pol_key' }),
    F('paid_on', 'date', { of: 'they last paid', when: 'paid_on', other: 'exported' }),
    F('late_payments', 'blank', { of: 'Late payments this year', col: 'late', other: 'payments', otherIs: 'All payments, late or not.', max: 8 }),
    F('status', 'code', { of: 'status', col: 'stat', word: 'status', map: { 10: 'In force', 20: 'Lapsed', 30: 'Cancelled' }, odd: '15' }),
    F('one_row_per', 'rows', { of: 'policy', id: 'policy_ref', soft: 'holder', tag: 'pr-', names: PEOPLE, softIs: 'Families share names, and people hold several.' }) ] },
  clientmcp: { to: 'Order helper', what: 'orders from the client\'s own tools', fields: [
    F('order_status', 'code', { of: 'order status', col: 'sts', word: 'order_status', map: { 0: 'Packing', 1: 'On its way', 2: 'Delivered' }, odd: '9' }),
    F('paid', 'money', { of: 'amount paid', amt: 'paid', alt: 'settled', altIs: 'Before the card fee.' }),
    F('ordered_on', 'zone', { of: 'they ordered', when: 'ordered', other: 'cached' }),
    F('customer_id', 'key', { of: 'customer', prefix: 'C-', own: 'customer_id', ref: 'shop_acct' }),
    F('one_row_per', 'rows', { of: 'order', id: 'order_no', soft: 'email', tag: 'o-', names: ['dana@kerr.example', 'dana@kerr.example', 'mei@tan.example'], softIs: 'One person, many orders.' }),
    F('can_change', 'flag', { of: 'the order can still be changed', no: 'locked', yes: 'can_change', noIs: 'Y means the warehouse has it already.', yesIs: 'Y means there\'s still time.' }) ] },
};
export const PLAIN = 'region'; // a field that is only there because every export has one

/* ---------- one board ---------- */
// The records: `ent` is the thing a record is about. A few appear twice when the board has a row rule.
function record(seed, i, B, opt) {
  const r = rng(subSeed(seed, 900 + i)), x = { r, i, ent: opt.ent, tell: !!opt.tell, rare: !!opt.rare, stamp: opt.stamp, _d: {}, _t: {}, _c: {}, _g: {}, _s: {}, _f: {} };
  const cells = {}, truth = {};
  for (const f of B.fields) {
    x.tell = !!(opt.tells ? opt.tells.includes(f.target) : opt.tell && r() < 0.6); x.rare = !!opt.rare && f.kind === 'code' && r() < 0.5;
    for (const c of f.cols) cells[c.name] = String(c.gen(x));
    truth[f.target] = f.rows ? null : f.fromCell ? cells[f.src] : f.truth(x);
  }
  cells[PLAIN] = pick(r, ['East', 'West', 'North']);
  cells._byname = (B.prefix || 'C-') + String(1000 + ((opt.ent * 37 + (opt.ent % 3 ? 0 : 1184)) % 9000));
  return { i, ent: opt.ent, stamp: opt.stamp, cells, truth };
}

// From Yard lead on, one line of the customer's note is out of date. Which older version of a field its first records plainly
// rule out: a price with cents in it isn't in cents, a time that ends in Z isn't New York's.
export const STALE_FROM = 3;
export const STALE = { key: { 0: 1, 2: 1 }, money: { 0: 3, 1: 0, 3: 0 }, date: { 0: 1, 1: 0, 2: 3, 3: 1 }, zone: { 0: 1, 1: 0 }, span: { 0: 2, 1: 0 } };
export const levelRule = lv => LEVELS[Math.max(0, Math.min(LEVELS.length - 1, lv | 0))];
export function mapBoard(sysId, seed, lv = 0) {
  const E = EXPORTS[sysId], rule = levelRule(lv), r = rng(subSeed(seed, 1));
  let fields;
  for (let tries = 0; ; tries++) {
    // No target twice, no field name shared between two targets.
    const pickF = shuffled(r, E.fields).slice(0, rule.fields), names = new Set([PLAIN]); let clash = false;
    fields = pickF.map(f => { const k = KINDS[f.kind](f.p, r); for (const c of k.cols) { if (names.has(c.name)) clash = true; names.add(c.name); } return { target: f.target, kind: f.kind, p: f.p, ...k }; });
    const easy = fields.filter(f => sameName(f.target, f.cols) === f.src && f.treat === f.treats[0]).length;
    if (!clash && (easy <= 1 || tries > 40)) break;
  }
  const B = { id: sysId, seed, level: lv, to: E.to, what: E.what, prefix: fields.find(f => f.prefix)?.prefix, fields };
  // Where each trap can be seen: the customer's letter, the first records, more records, or by asking.
  const order = shuffled(r, fields.map((_, k) => k)); let letters = rule.letter, asks = 0;
  const can = Math.max(1, rule.looks - 1);
  for (const k of order) {
    const f = fields[k];
    if (!f.see && letters > 0) { f.by = 'letter'; letters--; } else if (!f.see && asks < can) { f.by = 'ask'; asks++; } else if (!f.see) f.by = 'letter'; else f.by = lv >= 2 && r() < 0.6 ? 'more' : 'sample';
  }
  if (letters > 0) { const s = order.map(k => fields[k]).filter(f => f.by === 'sample'); for (const f of s.slice(0, letters)) f.by = 'letter'; }
  B.facts = fields.filter(f => f.by === 'letter').map(f => f.note);
  if (lv >= STALE_FROM) {
    // One line of the note was true once: it says how another version of this field worked. The first records contradict it.
    const old = shuffled(r, fields.filter(f => f.by === 'sample' && STALE[f.kind]?.[f.v] != null))[0];
    if (old) { old.stale = KINDS[old.kind](old.p, r, STALE[old.kind][old.v]).note; B.facts.splice(Math.floor(r() * (B.facts.length + 1)), 0, old.stale); B.stale = old.target; }
  }
  B.looks = rule.looks;
  B.columns = shuffled(r, [...fields.flatMap(f => f.cols), { name: PLAIN, about: 'Which office it came from. Not much use to you.' }]);
  const by = w => fields.filter(f => f.by === w).map(f => f.target), base = 1 + Math.floor(r() * 5000);
  // 10 records you can look at: 4 to start with, two pulls of 3
  B.sample = [...Array(10).keys()].map(i => record(seed, i, B, { ent: base + i, stamp: i, tells: i === 1 || i === 3 ? by('sample') : i === 4 || i === 6 ? [...by('more'), ...by('sample')] : i === 8 ? fields.map(f => f.target) : [] }));
  return B;
}
export const START_ROWS = 4, PULL = 3;
// The field with the most alike name: what someone in a hurry would pick.
export function sameName(target, cols) {
  const t = target.split('_'), score = n => (n === target ? 10 : 0) + n.split('_').filter(w => t.includes(w)).length * 2 + (t.some(w => w.startsWith(n) || n.startsWith(w)) ? 1 : 0);
  return cols.map(c => c.name).reduce((b, n) => (score(n) > score(b) ? n : b));
}

/* ---------- applying a wiring ---------- */
// wires: { [target]: { src, treat } }
export function applyOne(B, target, wire, rec) {
  const f = B.fields.find(x => x.target === target), t = wire && TREATS[wire.treat];
  if (!f || !wire || !wire.src || !t || t.rows || f.rows) return null;
  return t.fn(rec.cells[wire.src] ?? '', rec.cells, f);
}
// The whole export: 400 records, with the rare ones in it, and repeats when there is a row rule.
export function bigExport(B) {
  const r = rng(subSeed(B.seed, 5)), out = []; let stamp = 0;
  const rowRule = B.fields.find(f => f.rows);
  for (let k = 0; out.length < BIG; k++) {
    const ent = 6000 + k, times = rowRule && r() < 0.12 ? 2 : 1;
    for (let j = 0; j < times; j++) out.push(record(B.seed, 100 + out.length, B, { ent, stamp: stamp++, tell: true, rare: r() < 0.06 }));
  }
  return out;
}
const rowsOut = (recs, src, treat) => {
  if (treat === 'all') return recs.slice();
  const m = new Map(); for (const x of recs) { const k = x.cells[src]; if (!m.has(k) || treat === 'newest') m.set(k, x); } return [...m.values()];
};
// Run a wiring. Each line comes back with how many records it got wrong and the first few, in plain words.
export function runMap(B, wires) {
  const recs = bigExport(B);
  const lines = B.fields.map(f => {
    const w = wires[f.target] || {}, bad = [];
    if (!w.src || !w.treat) return { target: f.target, ok: false, wrong: recs.length, of: recs.length, empty: true, bad: [] };
    if (f.rows) {
      const want = rowsOut(recs, f.src, f.mode), got = rowsOut(recs, w.src, w.treat), A = new Set(want.map(x => x.i)), G = new Set(got.map(x => x.i));
      const lost = want.filter(x => !G.has(x.i)), extra = got.filter(x => !A.has(x.i));
      for (const x of extra.slice(0, 2)) bad.push({ i: x.i, text: f.mode === 'all' ? '' : `${x.cells[f.src]} came through twice, or in the wrong copy.` });
      for (const x of lost.slice(0, 2)) bad.push({ i: x.i, text: `${x.cells[f.src]} is missing. It was merged into another record.` });
      const wrong = lost.length + extra.length;
      return { target: f.target, ok: wrong / recs.length <= 1 - HOLDS, wrong, of: recs.length, first: Math.min(...[...lost, ...extra].map(x => recs.indexOf(x)), BIG), bad: bad.filter(b => b.text) };
    }
    let wrong = 0, first = BIG;
    recs.forEach((x, k) => {
      const got = applyOne(B, f.target, w, x), want = x.truth[f.target];
      if (got === want) return;
      wrong++; first = Math.min(first, k);
      if (bad.length < 3 && !bad.some(b => b.cell === x.cells[w.src])) bad.push({ i: x.i, at: k, cell: x.cells[w.src], got, want, text: `${w.src} was ${show(x.cells[w.src])}. It came out as ${show(got)}, and it should be ${show(want)}.`.replace(/([.?!])"\./g, '$1"').replace(/([.?!])",/g, '$1"') });
    });
    return { target: f.target, ok: wrong / recs.length <= 1 - HOLDS, wrong, of: recs.length, first, bad };
  });
  const broken = lines.filter(l => !l.ok).length;
  return { lines, broken, stars: broken === 0 ? 3 : broken === 1 ? 2 : broken === 2 ? 1 : 0, records: recs.length };
}
// The dry run: what a connection does to the records you have seen so far. `ok` is for the feedback, not for the bench.
export function dryRun(B, target, wire, rows = START_ROWS) {
  const f = B.fields.find(x => x.target === target); if (!f || f.rows || !wire?.src || !TREATS[wire.treat]) return [];
  return B.sample.slice(0, rows).map((rec, k) => { const out = applyOne(B, target, wire, rec); return { k, in: rec.cells[wire.src] ?? '', out, ok: out === rec.truth[target] }; });
}
// Was the trouble already there in the records you had looked at? The first one that shows it, or -1.
export const seenBefore = (B, target, wire, rows) => dryRun(B, target, wire, rows).findIndex(x => !x.ok);
export const show = v => (v === '' ? 'empty' : `"${v}"`);
export const rightWires = B => Object.fromEntries(B.fields.map(f => [f.target, { src: f.src, treat: f.treat }]));

/* ---------- why you wired it that way ---------- */
// Every version of a trap has one line. The right one says what was true today; the wrong ones were true for some other
// customer, so they can't be told apart without having looked at this one.
const SAY = {
  key: p => [`${p.ref} holds the number everyone shares. ${p.own} is only this system's counter.`, `${p.ref} is the shared number, typed without the ${p.prefix} in front of it.`, `${p.ref} is typed by hand, with small letters and stray spaces in some.`, `${p.ref} is from before the merger, so ${p.own} is the current number.`],
  money: p => [`${p.amt} is kept in cents, and the target wants dollars.`, `${p.amt} is text off a printed page, with dollar signs and commas.`, `${p.amt} is the list price. Only ${p.alt} shows the discounts.`, `${p.amt} is in dollars already, and ${p.alt} is the one in cents.`],
  date: p => [`${p.when} puts the day first, the way London writes it.`, `${p.when} puts the month first, so 03/04 is in March.`, `${p.when} is a count of seconds, not a written date.`, `${p.when} is already in the right shape, so there's nothing to do.`],
  zone: p => [`${p.when} ends in Z, so it's UTC, five hours ahead.`, `${p.when} ends in -05:00, so it's New York time already.`, `The customer said the server keeps UTC. ${p.when} doesn't show it.`, `The customer said ${p.when} is the wall clock in New York.`],
  code: p => [`They asked us to check with them on any code that isn't listed.`, `They said every code that isn't on the list means the same thing.`, `They stopped keeping ${p.col} up to date in March.`],
  blank: p => [`They said an empty ${p.col} means there were none.`, `They said an empty ${p.col} means it hasn't come in yet.`, `${p.col} says -1 when the machine couldn't get a reading.`],
  second: p => [`What they learn later is added in ${p.second}, on top of the first note.`, `${p.second} is a correction, and it replaces what ${p.main} says.`, `${p.second} is for drafts that nobody has approved yet.`],
  flag: p => [`${p.no} is the live field, and it says the opposite of what we need.`, `${p.yes} is the one they keep up to date, and it reads the right way.`, `${p.no} has a misleading name. Y there already means yes for us.`],
  span: p => [`${p.col} counts seconds, and the target wants minutes.`, `${p.col} is hours and minutes, so 1:25 means 85.`, `${p.col} is in minutes already, so there's nothing to do.`],
  scan: p => [`The empty ones have pages, so they're scans with no words inside.`, `The empty ones have 0 pages, so they're slots with nothing signed.`, `The empty ones are damaged files, so the customer will send them again.`],
  rows: p => [`The same ${p.of} is saved again and again, and the last one is live.`, `The first copy is the signed one, and later copies don't count.`, `One ${p.of} can come in several parts, and they need every line.`],
};
export function mapDefence(B) {
  return B.fields.map(f => {
    const all = SAY[f.kind](f.p), good = all[f.v];
    return { target: f.target, q: f.rows ? `Why "${TREATS[f.treat].label.replace(/^[A-Z](?![A-Z])/, c => c.toLowerCase())}" for each ${f.p.of}?` : `Why ${f.treat === 'asis' ? `copy ${f.src} into ${f.target} as it is` : `"${TREATS[f.treat].label.replace(/^[A-Z](?![A-Z])/, c => c.toLowerCase())}" on ${f.src}${f.src === f.target ? '' : ` for ${f.target}`}`}?`, good, bad: all.filter(x => x !== good), why: f.why };
  });
}

/* ---------- what to take from this board ---------- */
// The habit behind each kind of trap, and what it was here. Named after the field that broke first, or the one whose
// name pointed the wrong way, so the line is about this export and not about systems in general.
const HABIT = {
  key: 'Ask which number the rest of the business uses, and match on that one.', money: 'Ask what unit an amount is in before you add anything up.', date: 'Find a date after the 12th before you decide which part is the month.',
  zone: 'Ask which clock wrote a time before you turn it into a day.', code: 'Ask what a code means, and what to do with one that isn\'t on the list.', blank: 'Ask what an empty box means. "None" and "nobody knows" look the same.',
  second: 'When two fields hold the same story, ask which one wins.', flag: 'Ask what Y means before you copy a yes.', span: 'Ask what a length of time is counted in.',
  scan: 'When a file has no words, look at how many pages it has.', rows: 'When something is in there twice, ask why before you merge it.',
};
export function mapPattern(B, lines = []) {
  const broke = lines.filter(l => !l.ok).sort((a, b) => a.first - b.first)[0], tricky = B.fields.filter(f => sameName(f.target, f.cols) !== f.src || f.treat !== f.treats[0]);
  const f = (broke && B.fields.find(x => x.target === broke.target)) || pick(rng(subSeed(B.seed, 9)), tricky.length ? tricky : B.fields);
  return { target: f.target, text: `${HABIT[f.kind]} ${/^Here /.test(f.why) ? '' : 'This time: '}${f.why}` };
}
