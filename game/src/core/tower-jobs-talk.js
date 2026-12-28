// Two more hands-on jobs for the Spire, both about listening first (tower-jobs.js holds the rest and the shared rules).
//   ask   interview booth: a customer who opens with a solution, more questions than time. Then say what the problem is.
//   wire  design table: what they need, and one part to choose at each place in the system. The same place needs a
//         different part when the need is different, so there is nothing to learn by heart.
const pick = (r, a) => a[Math.floor(r() * a.length)];
function shuffle(r, a) { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ---------- ask ---------- */
// need: the lines of the problem statement. q: the question that finds it; two versions of what they say and what it
// comes to; not: a third line that nobody said. idle: questions that use up time.
const N = (id, name, q, a0, s0, a1, s1, not, why) => ({ id, name, q, v: [[a0, s0], [a1, s1]], not, why });
const ASK = [
  { who: 'Helen, head of claims at Garrow Mutual', open: '"We need a chatbot on the website. Everyone has one now."', need: [
    N('pain', 'Who has the problem', 'Walk me through the last claim that went badly. Who was involved?',
      'A roofer rang six times in two weeks to ask where his claim was. Our phone team had no idea either: it sat with an adjuster who was waiting on a photo.', 'People with a claim open who can\'t find out where it stands',
      'A new handler paid the wrong cover. She\'d looked in three handbooks and they didn\'t agree. She was in tears.', 'New handlers who can\'t find the right rule',
      'Website visitors who want a quote at night', 'She asked for a chatbot. The story of one bad claim shows who it hurts.'),
    N('now', 'What happens today', 'How often does that happen, and how do you know?',
      'We count it. Of 900 calls a day, about 400 are that. The rest are new claims.', 'About 400 of 900 calls a day',
      'Quality samples 50 files a week. Around 10 have it.', 'About 1 file in 5 of those sampled',
      'Nobody has ever counted it', 'A baseline, and where it comes from. Without it you can\'t show that anything got better.'),
    N('cost', 'What a mistake would cost', 'If a new system got one of these wrong, what is the worst that follows?',
      'If it tells someone they\'re covered and they\'re not, we have to honor it. That happened once. $70,000.', 'A wrong promise the company has to keep',
      'If it shows one person another person\'s claim, that\'s the regulator, and my job.', 'One customer seeing another\'s claim',
      'A slow answer that annoys people', 'The worst mistake decides what the system may never do alone.'),
    N('good', 'What good looks like', 'It is three months from now and you are pleased. What number moved?',
      'Repeat calls. If I can get those under 150 a day I can stop hiring.', 'Fewer repeat calls, under 150 a day',
      'Time to train. Eight weeks today. Four, and I\'d buy you lunch.', 'New handlers trained in four weeks, down from eight',
      'More visits to the website', 'A number she already cares about is a goal that won\'t be argued with later.'),
    N('block', 'What could stop it', 'Whose yes do we need before anything touches real claims?',
      'Oh. IT security. They take six weeks and they said no to the last two vendors.', 'IT security, six weeks, and two earlier refusals',
      'The union rep. Nothing that scores handlers goes in without her, and she hasn\'t heard about this.', 'The union rep, who hasn\'t been told yet',
      'Nobody: she can sign it off alone', 'Access and consent take longer than code. Learn it on day one.'),
  ], idle: [['Which chatbots have you seen that you liked?', 'My bank has one. It\'s blue. I don\'t think I\'ve ever used it.'], ['Would you like it to work in Spanish as well?', 'Sure! And French. Could it do French?'], ['Do you want it live by the summer?', 'Yes. Is that realistic? You tell me.'], ['Do you have a budget in mind for the chatbot?', 'I was hoping you\'d tell me what they cost.']] },
  { who: 'Marcus, operations at Tavell Logistics', open: '"I want an AI agent that plans our routes. How soon can you start?"', need: [
    N('pain', 'Who has the problem', 'Tell me about yesterday. Where did the plan fall apart?',
      'By nine the plan was fine. Then a customer moved a delivery, and Joy on dispatch re-did 14 routes by hand until lunch.', 'The dispatcher, when a delivery moves after the plan is made',
      'The routes were fine. Drivers sat 50 minutes at the depot gate because nobody knew which dock was free.', 'Drivers waiting at the depot for a free dock',
      'Planners who build tomorrow\'s routes at night', 'He asked for route planning. Yesterday shows that the routes were fine until something else happened.'),
    N('now', 'What happens today', 'How much time does that take in a normal week?',
      'I timed it for the board: 11 hours a week, all of it Joy.', '11 hours a week for one person',
      'The gate log has it. 40 drivers, close to an hour each, most days.', 'Close to an hour a day for each of 40 drivers',
      'About a minute per route', 'Now you know the size of the prize, and it came from a log, not from a feeling.'),
    N('cost', 'What a mistake would cost', 'What is the most expensive way this could go wrong?',
      'We carry insulin. Late by two hours and it\'s waste, and somebody goes without.', 'A cold delivery that arrives too late to use',
      'A driver over his legal hours. They\'d ground the whole fleet.', 'A driver sent past his legal hours',
      'A route that is three miles too long', 'That is a hard limit in code, whatever the model suggests.'),
    N('good', 'What good looks like', 'What would make you say, "that was worth it"?',
      'Joy home by five. I mean it: she\'s the third dispatcher in two years.', 'Changes handled inside the dispatcher\'s normal day',
      'Two more drops per truck per day. That\'s the whole margin.', 'Two more drops per truck per day',
      'A smarter map on the wall', 'His own words for worth it are your success measure.'),
    N('block', 'What could stop it', 'Where does the information live, and who can let us in?',
      'In Joy\'s head, mostly, and a spreadsheet. She\'s on leave from the 1st.', 'It sits with one person, who is about to go on leave',
      'In the depot\'s system. A contractor runs that, and we\'re in a dispute with them.', 'A contractor runs the system, and they are in a dispute',
      'In a clean database that anyone can read', 'Data you can\'t reach is the most common hidden delay.'),
  ], idle: [['Which maps provider do you use today?', 'The free one. Does it matter?'], ['Should the agent learn from each driver\'s habits?', 'Ooh. Could it? Put that in.'], ['How many trucks would you want to start with?', 'All of them, if it works.'], ['Would the drivers like an app?', 'They\'d like fewer apps.']] },
  { who: 'Dr. Lindqvist, who runs a group of clinics', open: '"Can you make something that writes our notes? The doctors want it by Christmas."', need: [
    N('pain', 'Who has the problem', 'Could you describe the end of a doctor\'s day last week?',
      'I was typing until eight. I remember the patient, and I can\'t remember which knee. So I ring them. It\'s embarrassing.', 'Doctors writing up hours later, when they have forgotten details',
      'The notes get done. Then the billing clerk sends half of them back, because one line is missing.', 'Billing, who send back notes with a line missing',
      'Patients who can\'t read their notes', 'The end of the day shows the real moment that hurts. "Writes our notes" could have meant either.'),
    N('now', 'What happens today', 'Do you have a count for that, even a rough one?',
      'The system logs it: 74 minutes a doctor, after the last patient.', '74 minutes a doctor each evening, from the system\'s log',
      'Rosa keeps a tally on paper. 31 last week, of about 60.', 'About half of notes sent back, from a paper tally',
      'No count, only complaints', 'Rough is fine, as long as you know who counted and how.'),
    N('cost', 'What a mistake would cost', 'If a note were wrong and nobody noticed, what might happen?',
      'The next doctor reads "no allergies" and believes it. I don\'t want to think about it.', 'A wrong fact that the next doctor trusts',
      'If it writes that we did something we didn\'t, that is fraud. Even by accident.', 'A note that claims care which never happened',
      'A note with a spelling mistake', 'So a doctor reads and signs every note, and the risky lines stand out.'),
    N('good', 'What good looks like', 'How will you decide, in spring, whether to keep it?',
      'If the lights are off by six thirty. And if they don\'t turn the thing off themselves.', 'Doctors finish by 6:30 and choose to keep using it',
      'If Rosa\'s pile is under five a week.', 'Fewer than five notes a week sent back',
      'If the notes get longer and more detailed', 'A decision rule, agreed before the pilot, that both sides can check.'),
    N('block', 'What could stop it', 'What has to be true before a real patient\'s words can be used?',
      'Consent. And we\'ve never asked patients to be recorded. The board would have to agree the wording.', 'Patients\' consent to be recorded, which the board must agree',
      'It can\'t leave our own systems. That\'s in the contract with the health authority.', 'Patient data may not leave their own systems',
      'A quicker laptop in every room', 'In health work the first blocker is permission, and it shapes the whole design.'),
  ], idle: [['Which model were you hoping to use?', 'My nephew says the big one. Is there a big one?'], ['Should the notes sound formal or friendly?', 'I hadn\'t thought about it. Formal?'], ['How many doctors have asked for this?', 'All of them ask for everything.'], ['Would they like it on their phones?', 'I\'m sure some would.']] },
  { who: 'Ruth, who runs admissions at Averill College', open: '"I need something that reads application essays and scores them. We get twelve thousand."', need: [
    N('pain', 'Who has the problem', 'Tell me about the last week of the season. What was the worst hour?',
      'Two readers gave one essay a 9 and a 3. We argued until midnight, and it wasn\'t the only one.', 'Readers who score the same essay very differently',
      'Reading was fine. It was the phones: 300 families a day asking whether a transcript had arrived.', 'Families who can\'t tell whether their papers arrived',
      'Applicants who write weak essays', 'She asked for scoring. The worst hour of the season tells you what is really going wrong.'),
    N('now', 'What happens today', 'Is there a record of how often that happened this year?',
      'Every essay gets two scores. I looked: they\'re three points apart or more on one in five.', 'Two scores differ by 3 or more on 1 essay in 5',
      'The phone system says 6,100 calls in five weeks. Nearly all the same question.', '6,100 calls in five weeks, nearly all one question',
      'It feels like more every year', 'A count from a system that already exists is the cheapest baseline there is.'),
    N('cost', 'What a mistake would cost', 'Which mistake would you have to explain to the president?',
      'If it marked down kids from one kind of school. We\'d be in the papers, and we\'d deserve it.', 'A score that treats one group of applicants unfairly',
      'If it told a family "all received" and we then turned the student down for a missing page.', 'Telling a family that all is well when a page is missing',
      'A reply that sounds a bit stiff', 'Ask who gets hurt, and you learn where a person has to stay.'),
    N('good', 'What good looks like', 'What would you want to say about this at next year\'s kickoff?',
      'That second readings settled it, instead of a third and a fourth.', 'Fewer essays that need a third reader',
      'That the phones were quiet enough to hear ourselves read.', 'Far fewer "did it arrive?" calls',
      'That essays were scored in seconds', 'She just wrote your success measure. Put a number on it together.'),
    N('block', 'What could stop it', 'Has anyone here already said no to something like this?',
      'The faculty senate. They voted last spring: no machine scores a student. I was hoping you had a way round it.', 'A faculty vote against machine scores',
      'Our records office. Nothing connects to their system in admissions season, and that starts in three weeks.', 'No new connections once the season starts, in three weeks',
      'No, everyone is keen', 'A no that already exists is a design rule, not an obstacle to sell past.'),
  ], idle: [['How long is a typical essay?', 'Six hundred words. They all start with a grandmother.'], ['Would a score out of ten or a letter grade work better?', 'Ten? Letters? I hadn\'t got that far.'], ['Which AI tools do your readers use at home?', 'I\'d rather not know.'], ['Would you want it to give applicants feedback too?', 'Oh, that would be nice.']] },
  { who: 'Tomas, plant manager at Ferrow Glass', open: '"Put an AI camera on the line. My boss saw one at a trade show."', need: [
    N('pain', 'Who has the problem', 'What was the last thing that got you called in at night?',
      'A cracked batch got as far as the truck. The inspector had logged it. In a notebook. In his jacket.', 'The next shift, who never see what the last one wrote down',
      'The oven stopped, and the one man who knows it was on a boat. We lost nine hours looking for page 40 of a manual.', 'Night staff who can\'t find how to fix the oven',
      'Buyers who want thinner glass', 'The camera answers a trade show. The night call answers what hurts.'),
    N('now', 'What happens today', 'How would I see that in your numbers?',
      'Returns. 41 pallets last quarter, and 30 of those were in somebody\'s notebook first.', '30 of 41 returned pallets had already been noted',
      'The stop log. Six stops, 38 hours, and about half of it is people looking things up.', 'About half of 38 lost hours went on looking things up',
      'You wouldn\'t, it is a feeling', 'It is in a log he already has. Go and read it before you promise anything.'),
    N('cost', 'What a mistake would cost', 'If it gave bad advice at 3 AM, what could go wrong?',
      'Somebody reaches into the cutter because it said it was off. It happened at our sister plant.', 'Someone hurt because they trusted what it said',
      'It says "all clear" and we ship glass that breaks in a school window.', 'Bad glass sent out with an all clear',
      'A shift report with a typo in it', 'That tells you which answers must come with a lock-off step or a person.'),
    N('good', 'What good looks like', 'What would your boss have to see to stop talking about the camera?',
      'Returns under ten a quarter. He\'d frame it.', 'Fewer than ten returned pallets a quarter',
      'Stops that last one hour, not six.', 'Stops that last about an hour',
      'A camera on every line', 'You have swapped a gadget for a goal, in his own words.'),
    N('block', 'What could stop it', 'What is it like to get anything onto the plant floor?',
      'There\'s no signal past the ovens. None. We use radios.', 'No network on the part of the floor that matters',
      'Half my night crew read Polish, and the manuals are in German.', 'The crew and the manuals don\'t share a language',
      'Easy, everyone has a laptop', 'You only learn this by asking about the place, or by standing in it.'),
  ], idle: [['Which camera did your boss see?', 'Silver one. It had a light on it.'], ['Would you like alerts by text or by email?', 'Whatever is normal.'], ['How many lines would it need to cover?', 'We\'ve got five. Start with five?'], ['Do you want it to predict faults as well?', 'If it can, why not?']] },
];
export function askJob(r, m) {
  const s = pick(r, ASK), drop = m < 5 ? 1 + Math.floor(r() * 4) : -1, story = r() < 0.5 ? 0 : 1;   // who hurts, how much and what good looks like belong to one story
  const need = s.need.filter((_, i) => i !== drop).map(n => { const v = /pain|now|good/.test(n.id) ? story : r() < 0.5 ? 0 : 1; return { id: n.id, name: n.name, q: n.q, said: n.v[v][0], right: n.v[v][1], opts: shuffle(r, [n.v[0][1], n.v[1][1], n.not]), why: n.why }; });
  const qs = shuffle(r, [...need.map(n => ({ id: n.id, q: n.q, a: n.said })), ...s.idle.map(([q, a], i) => ({ id: `i${i}`, q, a }))]);
  return { t: 'ask', m, who: s.who, job: s.open, need, qs, time: m + 1 };
}
export function gradeAsk(job, p) {
  const marks = job.need.map((n, k) => ({ ok: n.opts[p[k]] === n.right, t: n.name, you: n.opts[p[k]], right: n.right, say: n.opts[p[k]] === n.right ? `${n.right}.` : `You wrote "${n.opts[p[k]]}". It was "${n.right}".`, why: `"${n.q}" finds it. ${n.why}` }));
  return { marks, end: marks.every(x => x.ok) ? 'They read it and say, "Yes. That\'s it." Nobody has mentioned the thing they first asked for.' : 'They read it and frown. A line that is wrong here is wrong in everything you build on it.' };
}

/* ---------- wire ---------- */
// One place in the system: its name, three parts, and two needs. Each need has the right part, what each part does
// when it runs, and why.
const W = (id, name, opts, ...v) => ({ id, name, opts, v });
const V = (note, a, ran, why) => ({ note, a, ran, why });
const WIRE = [
  W('know', 'Where it finds the facts', ['Search an index', 'Put it all in the prompt', 'Train it into a model'],
    V('The rules run to 3,000 pages, and some change every week.', 0, ['It quotes this week\'s rule, with the page.', 'They don\'t fit. The end is cut off, and nobody notices for a month.', 'It knows last quarter\'s rules by heart.'], 'Large and changing: look it up when asked, and show where it came from.'),
    V('All the rules fit on four pages, and change once a year.', 1, ['The search misses the right paragraph 1 time in 12.', 'Every rule is in front of it, every time.', 'Six weeks of work, for four pages.'], 'Four pages fit in the prompt. An index is one more thing that can miss.')),
  W('when', 'When it runs', ['Live, on request', 'Overnight, in a batch', 'On every change, from a queue'],
    V('A person is waiting on the phone for the answer.', 0, ['Two seconds, and the talk goes on.', '"We\'ll have that for you tomorrow."', 'It answers when something changes, and nothing has.'], 'Someone is waiting, so it runs when they ask.'),
    V('40,000 files arrive by midnight. People read the results at 8 AM.', 1, ['Someone would have to press the button 40,000 times.', 'Done by 3 AM, at half the price.', '40,000 small runs, each at full price.'], 'Nobody is waiting. A batch is cheaper and easy to run again.')),
  W('shape', 'What it hands on', ['Fields checked against a schema', 'A written answer with sources', 'A score from 1 to 10'],
    V('Its output goes straight into the payment system.', 0, ['A bad amount is refused before it gets in.', 'The payment system can\'t read a letter.', 'The payment system asks: 7 what?'], 'A machine reads it, so it needs a contract and a check in code.'),
    V('A lawyer reads its output and has to stand behind it.', 1, ['Eleven boxes. The lawyer reads the file again anyway.', 'She clicks each source and signs.', '"8 out of 10" is no defense in court.'], 'A person has to trust it, so show the words and where they came from.')),
  W('who', 'Who has the last word', ['A person approves each one', 'It acts, and a person samples', 'A second model approves'],
    V('It writes letters that cut off a family\'s benefits. About 30 a day.', 0, ['30 letters, read with care, by someone whose name is on them.', 'The sample finds the mistake a week after the family did.', 'Two models agree, and both are wrong.'], 'Rare, serious and hard to undo: a person decides each time.'),
    V('It puts tags on photos of stock. 9,000 a day, and any tag can be changed.', 1, ['The approver gives up on Tuesday.', 'A sample of 100 shows 97 right. Good.', 'Twice the cost, to be a little surer of a tag.'], 'Many, small and easy to undo: let it run and watch the rate.')),
  W('fail', 'When the model is down', ['Wait in a queue, then try again', 'Hand over to a person', 'Use a simple rule instead'],
    V('Reports are due by Friday. It is Tuesday.', 0, ['They are 40 minutes late, on Tuesday.', 'Someone types reports that could have waited an hour.', 'Forty reports that all say the same thing.'], 'Nothing is urgent, so waiting safely is the cheapest answer.'),
    V('It listens for people who write that they are in danger.', 1, ['The message waits its turn in the queue.', 'A trained person reads it within the minute.', 'The rule looks for three words. They used others.'], 'When a delay can hurt someone, a person takes over at once.')),
  W('split', 'How the work is split', ['One call does it', 'Fixed steps, in order', 'An agent picks its steps'],
    V('Each case takes the same four steps, and they have to show an auditor each one.', 1, ['The auditor asks how it got there. Nobody can say.', 'Four steps, four records, one happy auditor.', 'It took nine steps on Monday and three on Tuesday.'], 'The path is known and has to be shown. Fixed steps are easier to test.'),
    V('No two faults are alike. An engineer never knows the next test until the last one is back.', 2, ['One guess, with no tests run.', 'It runs all eleven tests every time, in the wrong order.', 'It tests, reads the result and picks the next. It stops at twelve.'], 'The next step depends on the last result. That is what an agent is for, with a limit.')),
  W('see', 'What it is allowed to see', ['Only this customer\'s records', 'Everything, with a warning in the prompt', 'Records with the names taken out'],
    V('Customers ask it about their own orders.', 0, ['Your order, and nobody else\'s.', 'Someone asks nicely for the neighbor\'s order, and gets it.', 'It can\'t find your order without your name.'], 'Filter before the model sees anything. A warning isn\'t a wall.'),
    V('Analysts ask it for trends over ten years of patients.', 2, ['One patient isn\'t a trend.', 'A name turns up in a slide for the board.', 'Good trends, and nobody to recognize.'], 'They need the pattern, not the person. Take the names out before it reads.')),
  W('watch', 'How you know it still works', ['Label a sample each week', 'Compare with what people changed', 'Run the launch test again'],
    V('Its answers go straight to customers. Nobody corrects them.', 0, ['Week six: the score slips on one topic, and you see it first.', 'Nobody changes anything, so there is nothing to compare.', 'Still 94%, on last spring\'s questions.'], 'No one corrects it, so you have to look. A small sample each week is enough.'),
    V('Editors fix every draft before it goes out, and the system keeps both versions.', 1, ['You pay for labels you already have.', 'The edits show that they rewrite every opening line.', 'Still 94%, on last spring\'s drafts.'], 'Their edits are free labels, on today\'s work.')),
];
const TABLES = [['Pemberton Group', 'They want one assistant for a messy, real process. These are the lines you underlined.'], ['Westerby Council', 'Three meetings, forty pages of notes. This is what matters in them.'], ['Quarrie & Finch', 'Their last design was one big box marked "AI". Yours has places in it.']];
export function wireJob(r, m) {
  const [who, job] = pick(r, TABLES), ids = shuffle(r, WIRE.map((_, i) => i)).slice(0, m).sort((a, b) => a - b);
  return { t: 'wire', m, who, job, spots: ids.map(i => { const w = WIRE[i], v = pick(r, w.v), o = shuffle(r, [0, 1, 2]); return { name: w.name, note: v.note, opts: o.map(k => w.opts[k]), ran: o.map(k => v.ran[k]), a: o.indexOf(v.a), why: v.why }; }) };
}
export function gradeWire(job, p) {
  const marks = job.spots.map((s, k) => ({ ok: p[k] === s.a, t: s.name, you: s.opts[p[k]], right: s.opts[s.a], say: s.ran[p[k]], why: s.why })), n = marks.filter(x => x.ok).length;
  return { marks, end: n === marks.length ? 'Every part is there because of a line they said. You could defend this one at a whiteboard.' : 'Read the note beside each place again: the part follows from the need, not from habit.' };
}
