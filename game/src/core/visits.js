// The small problems people in Harbor Park's shops have for you (scenes/room-shops.js, round/visit.js). Practice only: nothing
// here is scored, saved to a round or shown to your team. Solve one and the shop gives you a keepsake for your shelf at home.
//   ask    somebody brings a fix, not a problem. Hear two answers, then say what is really going on.
//   count  something changed. Pick the number that shows whether it worked, then say what to do about it.
//   cut    one job, six pieces, not much time. This week, after that, or not at all.
//   trade  the job grows while you are on it. Pick what to say.
// Pure, no page: tests/world/houses.test.mjs.
import { store } from './storage.js';

export const VISITS = {
  shop_cafe: { place: 'The Point Cafe', kind: 'ask', skill: 'Asking a good question', keep: { id: 'mug', name: 'a blue mug' },
    who: { id: 'cafe-wim', name: 'Wim Dekkers', role: 'Barista', seed: 18 },
    thanks: 'On the house from now on. Well, the first one. Take the mug home.',
    cases: [
      { id: 'machine', says: 'Mornings are a mess. I think I need a second coffee machine. What do you say?',
        qs: [
          { q: 'Which machine did you have in mind?', a: 'The brass one with two handles. It costs more than my van.' },
          { q: 'Walk me through a bad morning, from the door to the cup.', a: 'In they come, they order, and then they stand there to pay. The cups are lined up waiting for them.', key: 1 },
          { q: 'Wouldn\'t an app be quicker?', a: 'Maybe? Half my regulars are over eighty.' },
          { q: 'How long does each part take when it\'s busy?', a: 'A drink is one minute. Paying is three. That card reader has to think about it.', key: 1 }],
        names: ['The coffee machine is too slow for a crowd this size', 'Too many people turn up in the same half hour', 'The line is stuck at paying'], real: 2,
        why: 'A second machine would put more finished cups on a counter where cups already wait. The slow part is paying.',
        rule: 'When someone brings you a fix, ask to see the bad day. The fix is their guess. The day is what happened.' },
      { id: 'soup', says: 'Nobody orders the soup any more. Help me make a better sign for it.',
        qs: [
          { q: 'When did it last sell well, and what has changed since?', a: 'Up to October. Then the kitchen got a later start, so it goes on the stove at noon now.', key: 1 },
          { q: 'How big should the sign be?', a: 'Big! With steam on it. Can you draw steam?' },
          { q: 'What do people say when they don\'t order it?', a: 'They ask if it\'s ready. I say twenty minutes. They have a sandwich.', key: 1 },
          { q: 'Is it a good soup?', a: 'It\'s my mother\'s. Be careful.' }],
        names: ['The soup is ready too late for lunch', 'From the door, people can\'t see that there is soup', 'After all these years, people are tired of the recipe'], real: 0,
        why: 'They ask for it, so they know about it. It just isn\'t there yet when they\'re hungry. No sign fixes that.',
        rule: 'Ask what changed, and ask what people do. Both answers are about things that happened, so they\'re hard to get wrong.' },
      { id: 'everything', says: 'I want to know everything about every customer. Can you build me that?',
        qs: [
          { q: 'Would you like names, emails and birthdays?', a: 'Ooh. Yes. All of it. Shoe size?' },
          { q: 'How many customers do you have?', a: 'Forty regulars. The rest come off the tram and never come back.' },
          { q: 'If you had it tomorrow, what would you do first?', a: 'Get the regulars\' orders right on Tuesdays. That\'s my day off, and my cousin guesses.', key: 1 },
          { q: 'How do you keep track of it today?', a: 'In my head. And my head doesn\'t come in on Tuesdays.', key: 1 }],
        names: ['The cafe has never kept proper customer records', 'Forty orders live in one person\'s head', 'The cousin isn\'t careful enough'], real: 1,
        why: 'The big ask shrinks to a card with forty usual orders next to the till. You could try it this Tuesday.',
        rule: '"What would you do first if you had it tomorrow?" turns a wish into a job you can finish.' }],
  },
  shop_bakery: { place: 'The Hill Bakery', kind: 'count', skill: 'Counting the right thing', keep: { id: 'loaf', name: 'a loaf tin with a loaf in it' },
    who: { id: 'bakery-odile', name: 'Odile Marsh', role: 'Baker', seed: 42 },
    thanks: 'Here. The tin has a dent in it, so it bakes a loaf with a dent in it. Yours now.',
    cases: [
      { id: 'rye', says: 'I bake the rye an hour later now, so it\'s warm at lunch and I throw less of it out. Is it working?',
        rows: [
          { n: 'People through the door on a weekday', b: '210 a day', a: '265 a day', no: 'The market was in town that week. More people came for that, and the rye had nothing to do with it.' },
          { n: 'Rye left at closing, out of 40', b: '14', a: '5', yes: 1 },
          { n: 'Rye loaves baked', b: '40 a day', a: '40 a day', no: 'You decide how many go in the oven. It says what you did, not what came of it.' },
          { n: 'Customers who said something nice', b: '3 a week', a: '9 a week', no: 'Lovely to hear. But people say nice things about warm bread and then leave without any.' }],
        why: 'The point was to throw less out, so count what gets thrown out. And count it out of 40, so that a small batch can\'t make it look better.',
        next: ['Keep it', 'Change it back', 'Can\'t tell yet'], act: 0, actWhy: '14 left became 5 left, out of the same 40. That\'s what you were after.',
        rule: 'Start from what they wanted to change. The number that moves only when that moves is the one to watch.' },
      { id: 'sorter', says: 'My nephew built a thing that reads the order slips and sorts them by itself. It tells me it\'s 95% sure. Should I leave it alone with them?',
        rows: [
          { n: 'Slips sorted in an hour', b: '40', a: '400', no: 'Fast is good, if they\'re right. It can be wrong four hundred times an hour, too.' },
          { n: 'How sure it says it is, averaged over all the slips', b: 'none', a: '95%', no: 'That\'s its own opinion of itself. Nobody has checked it against a single order.' },
          { n: 'Slips nobody had to touch', b: '0', a: '300 a day', no: 'It handled them. Whether it handled them well is the thing you want to know.' },
          { n: 'Wrong orders a customer got, per 300', b: '4', a: '15', yes: 1 }],
        why: 'Being sure and being right are two things. Only what reached the customer tells you which one you have.',
        next: ['Leave it alone with them', 'Have a person look before it goes out', 'Ask it to be more sure'], act: 1, actWhy: 'It\'s quick and it\'s wrong more often than you were. Let it sort, and let a person look before a slip goes out.',
        rule: 'Never let a system mark its own work. Check it against real cases that somebody has looked at.' },
      { id: 'samples', says: 'I gave out cheese twist samples all week, to sell more twists. Should I go on with it?',
        rows: [
          { n: 'Twists sold a day, without and with', b: '46', a: '47', yes: 1 },
          { n: 'Samples eaten', b: '0', a: '180 a day', no: 'People like free cheese. That was never in doubt.' },
          { n: 'Twists sold in the best hour of the best day', b: '9', a: '17', no: 'That\'s your best hour, picked afterwards. The other hours must have been slower, or the day would be up as well.' },
          { n: 'People who said they\'d buy one', b: 'none', a: '9 in 10', no: 'They had a mouth full of cheese at the time. What people say they\'ll do and what they do are two numbers.' }],
        why: 'You wanted to sell more twists. Whole days, with and without, is the fair way to look at that.',
        next: ['Go on with it', 'Give out twice as many', 'Stop it and try something else'], act: 2, actWhy: '46 and 47 are the same number. A hundred and eighty samples a day bought you one twist.',
        rule: 'Say what would make you stop before you start. Afterwards there is always one number that looks good.' }],
  },
  shop_books: { place: 'Second Edition', kind: 'cut', skill: 'Cutting a job into parts', keep: { id: 'book', name: 'a book with a good first half' },
    who: { id: 'books-casimir', name: 'Casimir Thorne', role: 'Bookseller', seed: 57 },
    thanks: 'Take this one. The first half is very good. Nobody knows about the second.',
    cases: [
      { id: 'fair', room: 3, says: 'An author reads here on Saturday, for forty people. Today is Monday, there\'s a puddle by the back shelf, and I have a list.', goal: 'Forty people hear the reading on Saturday, and stay dry.',
        parts: [
          { t: 'Put an oak floor down', to: ['later'], y: 'A lovely floor. It can wait until the forty people have gone home.' },
          { t: 'Find out where the water comes in', to: ['week'], y: 'Everything else depends on it. If the answer is the roof, you want to know today.' },
          { t: 'Count the chairs and borrow the missing ones', to: ['week'], y: 'Borrowing means waiting for somebody else, so ask early.' },
          { t: 'Make an app with a map of the shelves', to: ['no'], y: 'The shop is one room. You can see all of it from the door.' },
          { t: 'Lift the bottom shelf off the floor', to: ['week'], y: 'It keeps the stock safe if the puddle comes back before Saturday.' },
          { t: 'Sort the shelves by mood', to: ['later', 'no'], y: 'Fun, and nobody at the reading would notice.' }],
        rule: 'Hold every piece against the day itself. If Saturday works without it, it isn\'t this week\'s.' },
      { id: 'boxes', room: 3, says: 'Thirty boxes from an old library. I have no idea what\'s in them. I\'d like the first one sold by Friday.', goal: 'One box priced and for sale by Friday.',
        parts: [
          { t: 'Ask the library if any are promised back', to: ['week'], y: 'It costs one phone call, and it would be awkward to find out after you\'ve sold them.' },
          { t: 'Price all thirty boxes', to: ['later'], y: 'After the first box you\'ll know how long one takes, and whether anyone wants them.' },
          { t: 'Open three boxes and see what\'s in there', to: ['week'], y: 'You can\'t plan for thirty boxes you haven\'t looked into. Three will tell you most of it.' },
          { t: 'Write the history of the library', to: ['no', 'later'], y: 'A good winter project. It doesn\'t sell a box by Friday.' },
          { t: 'Price one box and put it by the door', to: ['week'], y: 'The whole job in small: open, price, sell. Now you know that it works.' },
          { t: 'Buy a machine that scans spines', to: ['no'], y: 'For thirty boxes, once? You have hands and a pencil.' }],
        rule: 'Take one all the way through before you do them all a little. One box sold teaches you more than thirty opened.' },
      { id: 'post', room: 3, says: 'People keep asking me to send them books. I want to sell by post, to the whole world!', goal: 'One customer, one book, in the post by Friday.',
        parts: [
          { t: 'A web page with all 4,000 books on it', to: ['later'], y: 'It will be worth it once you know people order, and what they ask for.' },
          { t: 'Find out what it costs to send one book', to: ['week'], y: 'If postage costs more than the book, you want to know that before anything else.' },
          { t: 'Take one order by letter and send it yourself', to: ['week'], y: 'A whole order, end to end, by hand. It\'s small, and it\'s real.' },
          { t: 'Same-day delivery by kite', to: ['no'], y: 'The Hill is windy enough. The world is not.' },
          { t: 'Write down every step that order took', to: ['week'], y: 'That list is your plan for the page. You\'ll see which step hurts.' },
          { t: 'Tie the till to the web page', to: ['later'], y: 'It saves work once there are many orders. Right now there is one.' }],
        rule: 'Do it once by hand. What you automate after that is something you\'ve seen, not something you\'ve imagined.' }],
  },
  shop_flowers: { place: 'Pond Street Flowers', kind: 'trade', skill: 'Holding the line, kindly', keep: { id: 'stem', name: 'one yellow stem in a bottle' },
    who: { id: 'flowers-june', name: 'June Arkady', role: 'Florist', seed: 73 },
    thanks: 'For the shelf. It wants water on Fridays and no advice.',
    cases: [
      { id: 'wedding', says: 'Twelve tables for tomorrow\'s wedding, and I\'m halfway. Now the couple would like flowers at the church as well. What do I tell them?',
        say: [
          { t: 'Of course! We\'ll fit it in.', r: 'They\'re delighted. At midnight you have eight good tables, four sad ones and a bare church.' },
          { t: 'Sorry, we agreed on twelve tables, and it\'s too late to change that now.', r: 'True, and they go quiet. They never hear that there was a way to do it.' },
          { t: 'Yes to the church, if we do nine tables. Which matters more?', r: 'They look at each other. "The door," they say, both at once. You finish at six.', yes: 1 }],
        why: 'The hours are the same. You put the trade on the table, and the people whose day it is get to pick.',
        rule: 'Not "yes" and not "no": "yes, if". Name what comes out, and let them choose.' },
      { id: 'cafe', says: 'Wim wants fresh flowers on every cafe table. One vase to start with, we said. Now he asks for a plant wall too, before the first vase has arrived.',
        say: [
          { t: 'Vases on Monday, as we said. If people like them, let\'s draw your wall on Friday.', r: '"Friday," says Wim, and writes it on his hand. On Monday he moves the vase three times. Now you know where a wall would go.', yes: 1 },
          { t: 'I\'ll start on the wall today, and bring the vases with it, so that you get it all at once.', r: 'Three weeks later there is a frame, a hose and no flowers. Wim has bought a plastic fern.' },
          { t: 'A plant wall is a bad idea. You\'d never water it.', r: 'You may be right. Wim now wants a plant wall more than ever.' }],
        why: 'The first vase still arrives on the day you promised, and the wall gets its own day to be talked about.',
        rule: 'Give the new idea a date, not a place in today\'s work. Then keep today\'s promise.' },
      { id: 'hotel', says: 'The hotel rang. The order is due at noon: thirty bunches. The manager says, "While you\'re at it, make them all blue." They\'re cut, and they\'re yellow.',
        say: [
          { t: 'Blue it is. I\'ll start again right now, and they\'ll only be a little late.', r: '"How little?" You don\'t know. At noon there is a wedding party in an empty lobby.' },
          { t: 'Yellow at noon as ordered, or blue tomorrow at ten. What is it for?', r: '"Oh, it\'s only for the lobby. Yellow is fine." It was a wish, not a need.', yes: 1 },
          { t: 'You should have told me that yesterday.', r: 'It\'s a fair point, and nobody has ever sent more flowers because of one.' }],
        why: 'Two real choices, each with a time on it, and one question. That\'s often enough to find out whether it matters.',
        rule: 'Put a time on each choice and ask what it\'s for. Half of the late changes go away by themselves.' }],
  },
};
export const VISIT_IDS = Object.keys(VISITS);
export const BUCKETS = [['week', 'This week'], ['later', 'After that'], ['no', 'Leave out']];
export const ASKS = 2;                                   // how many questions you get in a cafe

/* ---------- was it right? ---------- */
// ask: { asked: [indexes], name } ; count: { row, act } ; cut: { put: [bucket, ...] } ; trade: { say }
export function judge(id, c, p) {
  const k = VISITS[id].kind;
  if (k === 'ask') { const right = p.name === c.real, seen = (p.asked || []).filter(i => c.qs[i]?.key).length; return { ok: right && seen > 0, right, seen, of: ASKS }; }
  if (k === 'count') { const right = !!c.rows[p.row]?.yes, act = p.act === c.act; return { ok: right && act, right, act }; }
  if (k === 'cut') { const put = p.put || [], wrong = c.parts.map((q, i) => (q.to.includes(put[i]) ? -1 : i)).filter(i => i >= 0); return { ok: put.length === c.parts.length && !wrong.length, wrong }; }
  return { ok: !!c.say[p.say]?.yes };
}

/* ---------- what you have done, on this device: { done: { shop: [case ids] } } ---------- */
const KEY = 'houses';
export function loadVisits() {
  const v = store.get(KEY, null), out = {}, d = v && typeof v === 'object' && v.done && typeof v.done === 'object' ? v.done : {};
  for (const id of VISIT_IDS) { const known = VISITS[id].cases.map(c => c.id); out[id] = Array.isArray(d[id]) ? known.filter(k => d[id].includes(k)) : []; }
  return out;
}
export function solved(id, caseId) {                     // -> { first: a keepsake is yours, all: that was the last one }
  const done = loadVisits(); if (!VISITS[id] || !VISITS[id].cases.some(c => c.id === caseId)) return { first: false, all: false };
  const had = done[id].length; if (!done[id].includes(caseId)) done[id].push(caseId);
  store.set(KEY, { done }); return { first: !had, all: had < done[id].length && done[id].length === VISITS[id].cases.length };
}
// The next one you haven't solved; when all are solved they come round again.
export function nextCase(id, after = null) {
  const cs = VISITS[id].cases, done = loadVisits()[id], from = after == null ? 0 : cs.findIndex(c => c.id === after) + 1, round = cs.map((_, i) => cs[(from + i) % cs.length]);
  return round.find(c => !done.includes(c.id)) || round[0];
}
// Your shelf at home: one place for each shop, filled once you've helped there.
export const keepsakes = (done = loadVisits()) => VISIT_IDS.map(id => ({ id, ...VISITS[id].keep, from: VISITS[id].place, who: VISITS[id].who.name, got: done[id].length > 0, gold: done[id].length === VISITS[id].cases.length }));
