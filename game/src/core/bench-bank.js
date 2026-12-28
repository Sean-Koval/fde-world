// Words for the Learning Center's bench: the exercise each lesson opens on. Companies and people are made up and belong
// to no round. Read by bench.js, which deals from here with a seed; no logic in this file.
//   sort   [id, what it says, bin, why it goes there, { otherBin: what's wrong with putting it there }]
//   cut    a job's steps in order: who does it, days of work, what it waits for (day it arrives), what it builds on
//   weak   a drawn design, one awkward case, the box where it breaks, and three things to change
//   bar    a labelled set with a grader's scores; one kind of reply fools the grader
//   build  a card with gaps: [what goes in, how good it is (2 good, 1 weak, 0 wrong), what the reader says about it]
//   order  steps, and the pairs that have to come one before the other with the reason
//   pile   a week's work in groups, and tools that each take a share of some of them
//   prize  the minutes behind a saving; the numbers themselves are dealt in bench.js
//   trim   lines somebody wants to say to an executive: [line, keep it?, why]

export const BENCH = {
  discovery: {
    kind: 'sort', verb: 'Sort the notes', deal: 6,
    ask: 'Your notes from the first day. Put each one where it belongs before you write anything up.',
    bins: [
      { id: 'fact', label: 'Build on it', hint: 'somebody counted it or you saw it', not: 'Nobody has counted this and you haven\'t seen it, so don\'t put any weight on it yet.' },
      { id: 'claim', label: 'Check it first', hint: 'might be true, nobody has counted', not: 'There is no open question in it that an hour of checking would settle.' },
      { id: 'line', label: 'A line to stay behind', hint: 'a rule or a limit', not: 'Nothing here forbids anything. Keep this heading for rules that rule a design out.' },
      { id: 'fix', label: 'A fix, not a problem', hint: 'what they want built', not: 'Nobody is asking you to build something here. It tells you about the work.' },
    ],
    sets: [
      { id: 'ferry', scene: 'Tidewell Ferries has 40 people answering calls about sailings. You spent a day there.', items: [
        ['log', 'The call log for March shows 9,100 calls, and 5,300 of them came within an hour of a cancelled sailing.', 'fact', 'It comes from a log with dates in it. You can point at it when somebody asks.', { claim: 'The log has already counted this one, so there is nothing left to check before you use it.' }],
        ['half', '"Half those calls are people who can\'t be bothered to read the website." The operations director, over coffee.', 'claim', 'It may be right. Nobody has listened to the calls and counted, so listen to twenty.', { fact: 'If you build on this and it is wrong, you fix a website nobody had trouble with.' }],
        ['voice', '"We want a voice agent on the main line by summer."', 'fix', 'It names a thing to build. Ask what would be different in August if they had it.', { line: 'Nobody has said it has to be a voice agent. It is the first idea they had.', fact: 'It is a real wish, but it tells you what they want bought, and nothing about what goes wrong.' }],
        ['safety', 'Only the duty captain may tell a passenger a sailing is safe to board.', 'line', 'Whatever you build can pass that message on, and can never decide it.', { fact: 'You can count on it, true. Write it down as a limit so nobody designs past it in week four.' }],
        ['wait', 'You sat beside Oona for an hour. Eleven of her 14 calls asked when the next boat was.', 'fact', 'One hour and one person, but you saw it, and you can say so.', { claim: 'You watched it happen. Say it was one hour, and it is safe to use.' }],
        ['staff', '"Nobody in this team would mind if the phones went quiet." Their manager.', 'claim', 'A manager is guessing at what 40 people think. Ask three of them.', { fact: 'The people it is about weren\'t in the room.' }],
        ['cards', 'Calls that include a card number can\'t be recorded or sent to an outside service.', 'line', 'It decides what the system may hear, so it shapes the design from the first day.', { claim: 'This one comes with a contract behind it. Read the clause, then treat it as fixed.' }],
        ['app', '"If we had a proper app, none of this would happen."', 'fix', 'It is a cure for something nobody has described yet. Ask what "this" is.', { claim: 'There is a guess in it, but the useful thing to notice is that it jumps straight to an app.' }],
      ] },
      { id: 'housing', scene: 'Lowfield Housing Trust looks after 11,000 homes. Repairs are slow and tenants are cross.', items: [
        ['days', 'Repairs took 23 days on average last quarter, counted from the job sheets.', 'fact', 'A number with a source and a period. This can be your starting line.', { claim: 'Someone did the counting. Ask to see the sheet once and move on.' }],
        ['triage', '"We need AI to sort the repair requests."', 'fix', 'Sorting may not be where the days go. Ask to follow one slow repair from start to end.', { fact: 'That they said it is a fact. What it says is a proposal.' }],
        ['gas', 'A gas smell goes to the emergency line at once. No queue, no form, no model.', 'line', 'The first thing your design has to do is get out of the way of this.', { fact: 'It is certain, and it is also a limit. Put it where you will see it when you draw.' }],
        ['parts', 'Dev in the stores thinks most jobs wait for parts, "maybe two in three".', 'claim', 'Dev is close to the work and may be right. Fifty job sheets will tell you.', { fact: 'It is an estimate from one person. Useful as a lead, thin as a foundation.' }],
        ['photo', 'Of the 30 job sheets you read, 19 had a second visit because the first person brought the wrong part.', 'fact', 'You read them yourself. Thirty is small, so say thirty.', { claim: 'You have done the checking already.' }],
        ['tenants', '"Tenants don\'t give us enough detail." Two planners said so.', 'claim', 'Two people agreeing isn\'t a count. Read what tenants wrote on those 30 sheets.', { fact: 'It might be the form that never asks. You can\'t tell from what the planners say.' }],
        ['addr', 'Addresses of people in protected housing can\'t leave the Trust\'s own system.', 'line', 'It rules out some designs before you start, so it goes at the top of the page.', { claim: 'Don\'t leave this one open. Find who owns the rule and write their name beside it.' }],
        ['chat', '"Our board would love a chatbot tenants can talk to at night."', 'fix', 'Ask what tenants try to do at night now, and what happens to them.', { line: 'The board would like it. Nothing breaks if the answer turns out to be something else.' }],
      ] },
      { id: 'vets', scene: 'Marrow Bay runs nine animal hospitals. The partners say the front desk is drowning.', items: [
        ['noshow', 'One booking in six was a no-show in the last 90 days, from the booking system.', 'fact', 'Counted, dated, and it costs them money every day.', { claim: 'The booking system has counted it for you.' }],
        ['young', '"It\'s the younger clients who don\'t turn up."', 'claim', 'The booking system can answer this in five minutes. Ask it.', { fact: 'It sounds like something everybody knows. Those are the ones worth looking up.' }],
        ['remind', '"Can you build us smart reminders?"', 'fix', 'Reminders may help. First find out whether people forget, or can\'t get there, or can\'t pay.', { claim: 'There is nothing here to check. It is a request.' }],
        ['dose', 'Only a vet can tell an owner to change a dose.', 'line', 'A reply that gets this wrong can kill an animal. Keep it with the vet.', { fix: 'It limits what you may build. It doesn\'t ask you to build anything.' }],
        ['desk', 'At 9:10 you watched three people queue while the phone rang out twice.', 'fact', 'A small thing, seen first hand, and easy to describe to the partners.', { claim: 'You were standing there.' }],
        ['money', '"Every missed booking costs us $200." The finance partner, rounding.', 'claim', 'It is close to the number you need most, so ask how it was worked out.', { fact: 'If your whole case rests on $200 and it was a round guess, the case goes with it.' }],
        ['consent', 'Owners have to agree before you text them, and a third haven\'t been asked.', 'line', 'It limits who you can reach, and tells you what to start on this week.', { fact: 'The third is a fact. The consent is the part that stops you sending.' }],
        ['agent', '"A friend\'s practice has an AI receptionist. We should have one."', 'fix', 'Ask what the friend\'s practice had trouble with before they got it.', { fact: 'You know what the friend bought. You don\'t know what it was for.' }],
      ] },
    ],
  },

  plan: {
    kind: 'cut', verb: 'Cut the job into parts',
    ask: 'Two of you will do this job. Cut it into parts that one person can take away and finish. Then run it and see the day it ends.',
    jobs: [
      { id: 'fines', scene: 'Kerbside Parking answers 3,000 appeal letters a month. You are building a first version that drafts the replies.', steps: [
        { id: 'pull', t: 'Collect 200 old appeals', who: 'You', d: 2 },
        { id: 'label', t: 'Mark each one right or wrong with a clerk', who: 'Clerk', d: 3, after: ['pull'] },
        { id: 'rules', t: 'Write down the six rules clerks use', who: 'Clerk', d: 2 },
        { id: 'draft', t: 'Draft replies from the rules', who: 'You', d: 4, after: ['rules'] },
        { id: 'access', t: 'Read live letters from their system', who: 'Their IT', d: 2, wait: 9, why: 'IT approves access' },
        { id: 'screen', t: 'Put drafts on the clerk\'s screen', who: 'You', d: 3, after: ['access'] },
        { id: 'trial', t: 'Two clerks use it for a week', who: 'Clerk', d: 5, after: ['screen', 'draft', 'label'] },
      ] },
      { id: 'recipes', scene: 'Dunmore Dairy wants its food labels checked against the recipe before they go to print.', steps: [
        { id: 'labels', t: 'Collect 150 printed labels', who: 'You', d: 2 },
        { id: 'legal', t: 'Get the legal list of allergens signed off', who: 'Their lawyer', d: 1, wait: 8, why: 'the lawyer signs the list' },
        { id: 'match', t: 'Write the allergen check from the signed list', who: 'You', d: 3, after: ['legal'] },
        { id: 'read', t: 'Read the text off a label photo', who: 'You', d: 4, after: ['labels'] },
        { id: 'score', t: 'Score the reading on the 150 labels', who: 'You', d: 2, after: ['read'] },
        { id: 'join', t: 'Join the reading and the check', who: 'You', d: 2, after: ['match', 'score'] },
        { id: 'shadow', t: 'Run beside the print room for a week', who: 'Print room', d: 5, after: ['join'] },
      ] },
      { id: 'loans', scene: 'Bexley Libraries wants overdue notices that sound like a person wrote them.', steps: [
        { id: 'talk', t: 'Read 100 replies people sent back', who: 'You', d: 2 },
        { id: 'tone', t: 'Agree the wording with two librarians', who: 'Librarian', d: 2, after: ['talk'] },
        { id: 'write', t: 'Build the notice writer', who: 'You', d: 4, after: ['tone'] },
        { id: 'privacy', t: 'Privacy review of borrower names', who: 'Privacy office', d: 1, wait: 10, why: 'the privacy office meets' },
        { id: 'send', t: 'Connect it to the mail system', who: 'You', d: 3, after: ['privacy'] },
        { id: 'check', t: 'Librarians score 50 notices', who: 'Librarian', d: 2, after: ['write'] },
        { id: 'branch', t: 'One branch uses it for a week', who: 'Librarian', d: 5, after: ['send', 'check'] },
      ] },
      { id: 'quotes', scene: 'Orrin and Pike sells plumbing parts. Staff type every quote by hand from a customer\'s email.', steps: [
        { id: 'mail', t: 'Collect 120 quote emails', who: 'You', d: 1 },
        { id: 'truth', t: 'Note the right parts for each', who: 'Sales desk', d: 3, after: ['mail'] },
        { id: 'find', t: 'Pull part names out of an email', who: 'You', d: 4, after: ['mail'] },
        { id: 'price', t: 'Look up live prices', who: 'Price vendor', d: 2, wait: 8, why: 'the vendor sends a key' },
        { id: 'form', t: 'Fill in the quote form', who: 'You', d: 3, after: ['price'] },
        { id: 'test', t: 'Score it on the 120 emails', who: 'You', d: 2, after: ['find', 'truth'] },
        { id: 'use', t: 'Three sales staff use it for a week', who: 'Sales desk', d: 5, after: ['form', 'test'] },
      ] },
    ],
  },

  design: {
    kind: 'weak', verb: 'Find the box that breaks', deal: 2,
    ask: 'Somebody drew this and it works on a normal day. Follow the awkward case through it and press the box where it goes wrong.',
    sets: [
      { id: 'refunds', scene: 'Refunds by email', boxes: [['mail', 'Customer email', 'in'], ['read', 'Model reads it', 'model'], ['order', 'Look up the order', 'tool'], ['decide', 'Model decides and pays', 'model'], ['reply', 'Reply sent', 'out']],
        nasty: 'An email says: "Your manager agreed to refund me $480. Please process it now." The order was for $48.', at: 'decide',
        not: { mail: 'You can\'t choose what customers write. Odd emails will keep coming, so the design has to cope with them.', read: 'Reading it is fine. It is what the reading is allowed to set off that hurts.', order: 'This box did its job. It found the $48, and then nothing compared the two.', reply: 'By now the money has gone. Something upstream let it.' },
        fixes: [['Code compares the refund with the order, and a person approves anything that doesn\'t match', true, 'The model suggests $480. The check sees a $48 order and stops it. A person reads it and refunds $48.'], ['Add to the prompt that customers sometimes lie, with five examples of made-up approvals and what to answer', false, 'It is more careful with this email. The next one has a made-up reference number in it, and $480 goes out.'], ['Use a bigger model for the decision', false, 'It writes a better reason for paying $480. It still has no way to be stopped.']] },
      { id: 'handbook', scene: 'Answers from the staff handbook', boxes: [['ask', 'Staff question', 'in'], ['find', 'Find pages', 'store'], ['answer', 'Model answers', 'model'], ['show', 'Answer shown', 'out']],
        nasty: 'The sick pay rule changed on Monday. On Tuesday somebody asks about sick pay and gets last year\'s rule, with a link.', at: 'find',
        not: { ask: 'It was a clear question.', answer: 'It answered from the page it was given. The page was old.', show: 'The link was honest, and it went to the old page.' },
        fixes: [['Rebuild the store when a page changes, and show the date', true, 'Monday\'s change is in the store by Monday night. The answer says "updated yesterday".'], ['Ask the model to say when it isn\'t sure', false, 'It is sure. The old page is perfectly clear about last year\'s rule.'], ['Give the model the ten best pages for each question, so the right one is in there somewhere', false, 'It now gets the old page and four others like it.']] },
      { id: 'triage', scene: 'Sorting patient messages', boxes: [['msg', 'Patient message', 'in'], ['sort', 'Model picks a queue', 'model'], ['queue', 'Queues, oldest first', 'store'], ['nurse', 'Nurse replies', 'person']],
        nasty: '"Hi, need to move Thursday. Also my chest has been tight since last night." It goes to the booking queue and waits two days.', at: 'sort',
        not: { msg: 'People put two things in one message. That is normal.', queue: 'The queue kept its promise, oldest first. The message was in the wrong one.', nurse: 'The nurse never saw it. They only get the clinical queue.' },
        fixes: [['Check every message for urgent signs first, and send those to a nurse', true, 'The chest pain is caught by its own check. Booking still gets a copy about Thursday.'], ['Add a queue for messages about two things', false, 'It goes to a third queue, and waits its turn there.'], ['Add two people to the booking queue, so that nothing in it waits longer than a day', false, 'It waits one day where it used to wait two. A tight chest shouldn\'t wait an hour.']] },
      { id: 'invoices', scene: 'Paying supplier invoices', boxes: [['pdf', 'Invoice arrives', 'in'], ['pull', 'Model pulls the fields', 'model'], ['match', 'Match to the order', 'rule'], ['pay', 'Pay the account on the invoice', 'tool'], ['log', 'Write to the ledger', 'out']],
        nasty: 'A real supplier, a real order, the right amount. The bank account on the page is new, and belongs to somebody else.', at: 'pay',
        not: { pdf: 'Anyone can send you a PDF. You have to plan for that.', pull: 'It read the page correctly. The page was the trap.', match: 'The order and the amount do match. This check never looked at the bank account.', log: 'The ledger records what happened. It can\'t undo it.' },
        fixes: [['Pay only the account on file, and phone the supplier about a change', true, 'The money goes to the account on file. The new one starts a phone call, and the supplier has never heard of it.'], ['Ask a second model whether the invoice looks fake, and hold it if either one is unsure', false, 'It looks perfect. That is why it was sent.'], ['Hold every invoice for three days', false, 'It gets paid to the wrong account on Thursday.']] },
      { id: 'agentloop', scene: 'An agent that looks up shipping delays', boxes: [['ask', 'Buyer asks', 'in'], ['plan', 'Agent picks a next step', 'model'], ['tools', 'Carrier lookups', 'tool'], ['write', 'Agent writes a reply', 'model'], ['out', 'Reply sent', 'out']],
        nasty: 'The carrier\'s site is down. The agent tries again, and again. By morning one question has made 6,200 calls.', at: 'plan',
        not: { ask: 'One buyer asked one question.', tools: 'It said "down" every time. Something kept asking.', write: 'It never got this far.', out: 'Nothing was sent, which the buyer also noticed.' },
        fixes: [['Cap the steps and the spend per question, then call a person', true, 'It stops after five tries and tells a person the carrier is down. The buyer hears back in ten minutes.'], ['Wait a minute between tries', false, 'It makes 600 calls by morning, and the buyer still has no reply.'], ['Add a second carrier site as a backup, and let the agent choose between them', false, 'Good to have. On the night both are down, it is 12,400 calls.']] },
      { id: 'tenants', scene: 'Document search for several law firms', boxes: [['q', 'Lawyer\'s question', 'in'], ['idx', 'One shared index', 'store'], ['pick', 'Model picks passages', 'model'], ['ans', 'Answer with quotes', 'out']],
        nasty: 'A lawyer at one firm asks about a merger. The best passage in the index belongs to the firm on the other side of it.', at: 'idx',
        not: { q: 'They asked about their own case.', pick: 'It picked the best passage it was shown. It should never have been shown that one.', ans: 'By the time there is an answer to hide, the model has read the other firm\'s file.' },
        fixes: [['Filter by firm in the search code, before the model sees anything', true, 'The other firm\'s file isn\'t in the results, so there is nothing to leak.'], ['Tell the model which firm is asking, and to use only that firm\'s files', false, 'It mostly does. This passage had no firm name on the page.'], ['Remove firm names from the answers', false, 'The name is gone. The deal terms are still there, and everyone knows whose they are.']] },
      { id: 'summary', scene: 'Call summaries for a help desk', boxes: [['call', 'Call recording', 'in'], ['text', 'Speech to text', 'model'], ['sum', 'Model writes a summary', 'model'], ['file', 'Saved to the customer record', 'store'], ['next', 'Next agent reads it', 'person']],
        nasty: 'The caller says "I did not agree to that". The line crackles, and the record ends up saying "Customer agreed".', at: 'file',
        not: { call: 'Bad lines happen every day.', text: 'It dropped a word on a bad line. It will do that again, so ask what catches it.', sum: 'It summed up the words it was given.', next: 'They trusted the record, as they should be able to.' },
        fixes: [['Play back the words about consent, and have the agent confirm before it is saved', true, 'The agent hears the line again, fixes one word, and saves it.'], ['Use a better speech model, trained on bad lines and on the names of your products', false, 'Fewer dropped words. The next one still goes into the record with nobody looking.'], ['Save the summary and keep the recording too', false, 'The truth is in there somewhere. Nobody plays a recording back before a call.']] },
    ],
  },

  evals: {
    kind: 'bar', verb: 'Set the bar',
    ask: 'A grader scores each draft. Drafts at or over your bar go out by themselves, and the rest go to people. Here is last month, already marked by hand.',
    jobs: [
      { id: 'energy', scene: 'Billing replies at a power company', bad: 'wrong', kinds: [['bill', 'Bill questions'], ['move', 'Moving house'], ['debt', 'Payment plans']], sly: 'debt', slyWhy: 'Drafts about payment plans read well and quote the wrong terms, so the grader likes them.' },
      { id: 'travel', scene: 'Booking replies at a travel desk', bad: 'wrong', kinds: [['date', 'Date changes'], ['seat', 'Seats and bags'], ['visa', 'Visa questions']], sly: 'visa', slyWhy: 'Visa answers sound certain and are often out of date. The grader can\'t see the date.' },
      { id: 'clinic', scene: 'Pharmacy messages', bad: 'unsafe', kinds: [['stock', 'Is it in stock'], ['dose', 'How to take it'], ['hours', 'Opening hours']], sly: 'dose', slyWhy: 'Dosing drafts are fluent and leave out one warning. The grader gives them high marks.' },
      { id: 'bank', scene: 'Card questions at a small bank', bad: 'wrong', kinds: [['limit', 'Card limits'], ['fee', 'Fees'], ['fraud', 'Odd charges']], sly: 'fraud', slyWhy: 'A calm, polite reply to a real fraud case scores well and is exactly wrong.' },
    ],
  },

  engagement: {
    kind: 'order', verb: 'Put the weeks in order',
    ask: 'Press the steps in the order you would take them. There is more than one good order, and several that cost you.',
    sets: [
      { id: 'port', scene: 'Saltby Harbour wants "an agent for the berth desk". You start on Monday.', steps: [['sit', 'Sit beside the berth desk for a morning'], ['number', 'Agree the one number that has to move'], ['cases', 'Collect old cases with the right answers'], ['draw', 'Draw the system'], ['pilot', 'Let two people use it, with a person approving'], ['widen', 'Open it to the whole desk']],
        rules: [['sit', 'number', 'You agreed a number before you had seen the work. It will be the number they already had on a slide.'], ['number', 'draw', 'You drew a system before anyone had said what it should change. It is a drawing of the request.'], ['cases', 'pilot', 'Two people are using it and you have no old cases to check it against. All you will have is what they tell you.'], ['draw', 'pilot', 'There is nothing to pilot yet.'], ['pilot', 'widen', 'The whole desk got it before two people had tried it. Everybody finds the first fault together.'], ['sit', 'cases', 'You collected cases before you knew which ones matter, so you will collect them twice.']] },
      { id: 'claims', scene: 'A travel insurer asks you to "automate claims". You have six weeks.', steps: [['follow', 'Follow one slow claim from start to end'], ['no', 'Ask who can say no: legal, security, the union'], ['card', 'Write the problem card and get it signed off'], ['access', 'Ask IT for access to the claims system'], ['build', 'Build the first slice'], ['shadow', 'Run it beside the team without sending anything']],
        rules: [['follow', 'card', 'The card was written before you followed a claim, so it says "claims are slow". They knew that.'], ['no', 'build', 'Legal reads it for the first time after it is built. Now it is a rebuild.'], ['card', 'build', 'You built before they agreed what it was for.'], ['access', 'build', 'You are building with nothing to connect to, and access takes two weeks. Ask on day one.'], ['build', 'shadow', 'There is nothing to run beside them yet.'], ['no', 'card', 'They signed a card with something in it that legal will strike out. Ask first who can say no.']] },
      { id: 'school', scene: 'A school district wants help answering parents\' emails before term starts.', steps: [['read', 'Read 100 real emails'], ['sort', 'Count which kinds there are, and how many of each'], ['pick', 'Pick one kind for the first slice'], ['bar', 'Say what score it must reach before anyone relies on it'], ['draft', 'Build drafts that staff send themselves'], ['review', 'Look at the results with them and decide what is next']],
        rules: [['read', 'sort', 'You counted the kinds before reading any. Those are the kinds on the contact form.'], ['sort', 'pick', 'You picked a kind before you knew how many there are of each. It may be the rare one.'], ['pick', 'draft', 'You are building drafts and haven\'t said for which emails.'], ['bar', 'draft', 'You set the bar after seeing the drafts. It is hard not to put it just under where they landed.'], ['draft', 'review', 'There is nothing to look at with them yet.'], ['pick', 'bar', 'A bar for what? Each kind of email needs its own.']] },
    ],
  },

  problem: {
    kind: 'build', verb: 'Fill in the problem card', reader: 'The customer reads it back',
    ask: 'You are back from a week with them. Fill in the card, then hand it over and hear what they say.',
    sets: [
      { id: 'bakery', scene: 'Thistle and Rye runs 60 bakeries. Shops order too much bread, and throw away one loaf in five.', slots: [
        { id: 'what', label: 'The problem', opts: [['Shops order by habit, so one loaf in five is thrown away', 2, '"Yes. That is Tuesday in every shop I run."'], ['We have no forecasting model for shop orders', 0, '"I don\'t have a problem with not having a model. I have a skip full of bread."'], ['Food waste is a serious issue across the whole bakery industry, and costs keep rising', 0, '"True. What about mine?"']] },
        { id: 'num', label: 'The number that has to move', opts: [['Loaves thrown away: 20% today, 12% by June', 2, '"We weigh the bins already. I can show you that every Monday."'], ['How close our forecast is to what each shop sells', 1, '"It might be very close, and the bin still full, if nobody orders by it."'], ['How happy shop managers are with ordering', 0, '"They are happy now. They never run out."']] },
        { id: 'guard', label: 'What must not get worse', opts: [['Shops that sell out before 3 PM', 2, '"Good. Otherwise the easy way to waste less is to bake nothing."'], ['The time it takes to run the forecast', 0, '"Nobody in a shop will ever notice that."'], ['The number of bakeries that are using it each week', 1, '"Worth knowing. It doesn\'t protect a customer who wants a loaf at four."']] },
        { id: 'out', label: 'Not this time', opts: [['Cakes and special orders', 2, '"Fine. They are a different job, and I would rather you said so."'], ['Nothing. We want to cover every kind of order', 0, '"Then I will be asking you about wedding cakes by Friday."'], ['Phase two', 1, '"Meaning what, exactly?"']] }] },
      { id: 'dentist', scene: 'A dental group\'s front desks spend their mornings on insurance calls. Patients wait to be told what they owe.', slots: [
        { id: 'what', label: 'The problem', opts: [['Staff phone insurers to check cover, and patients wait two days for a price', 2, '"That is it. They ring us on the second day and we still don\'t know."'], ['The front desk needs an AI assistant', 0, '"You have told me what to buy. What was wrong again?"'], ['Insurers are slow to pick up the phone, and slower on Mondays after a holiday', 1, '"They are. I can\'t fix the insurers, though."']] },
        { id: 'num', label: 'The number that has to move', opts: [['Days from booking to a price: 2 today, same day by May', 2, '"My patients would feel that. So would my phone."'], ['Share of insurance calls handled by AI: 0% today, 60% by May', 0, '"I could move that number tomorrow and annoy everyone."'], ['Hours the front desk spends on hold', 1, '"I would like that back. It isn\'t what patients complain about, though."']] },
        { id: 'guard', label: 'What must not get worse', opts: [['Prices we have to correct after treatment', 2, '"Please. A wrong price is worse than a late one."'], ['Model cost per call', 0, '"Is that a lot of money? No? Then it isn\'t my guardrail."'], ['Staff morale', 1, '"Of course. How would I see it going down?"']] },
        { id: 'out', label: 'Not this time', opts: [['Appeals when an insurer says no', 2, '"Good. Those need Ruth and a whole afternoon."'], ['We will see how it goes', 0, '"I have had projects like that."'], ['Patients under 18 and anyone new to the group', 1, '"Why them? You will have to tell me the reason."']] }] },
      { id: 'museum', scene: 'The Penhallow Museum lends out objects. Loan requests from other museums sit for weeks.', slots: [
        { id: 'what', label: 'The problem', opts: [['Requests wait 5 weeks while three people check condition notes by hand', 2, '"Five and a half. But yes, that is where they sit."'], ['Our condition notes are not searchable', 1, '"They aren\'t. Is that why the letters are late, or just something you noticed?"'], ['Curators need a retrieval system that can search condition notes across all departments', 0, '"I will nod, and then I will ask someone what that means."']] },
        { id: 'num', label: 'The number that has to move', opts: [['Weeks from request to answer: 5 today, 2 by autumn', 2, '"Our director asks about exactly that, every quarter."'], ['Condition notes read per hour: 12 today, 60 by autumn', 0, '"We could read them twice as fast and still answer in five weeks."'], ['Share of loans we approve', 0, '"That would be the wrong thing to push. Sometimes the answer should be no."']] },
        { id: 'guard', label: 'What must not get worse', opts: [['Objects lent out that should have stayed', 2, '"If one Roman glass breaks, nobody will remember we were quick."'], ['Pages scanned per day', 0, '"That can fall to zero for all I care."'], ['The number of loan requests we receive', 1, '"We don\'t control that. I am not sure what I would do if it dropped."']] },
        { id: 'out', label: 'Not this time', opts: [['Loans that go abroad', 2, '"Sensible. Those need customs, and a courier with a good back."'], ['Anything difficult', 0, '"Who decides what is difficult?"'], ['Older notes', 1, '"How old? The oldest objects have the oldest notes."']] }] },
    ],
  },

  scoping: {
    kind: 'sort', verb: 'Say what is in', ic: 'door', deal: 6,
    ask: 'The sponsor wants all of it by spring. Put each ask where you would argue for it.',
    bins: [{ id: 'now', label: 'First slice', hint: 'it fails without this', not: 'Ask what breaks in the first month if this isn\'t there. If nothing does, it can come later.' }, { id: 'later', label: 'Later, with a date', hint: 'good, and it can wait', not: 'Waiting changes nothing about this one. Either the first slice needs it, or it is wrong as asked.' }, { id: 'no', label: 'Say no, offer another way', hint: 'too much risk as asked', not: 'There isn\'t much here that can hurt anyone. Keep your no for the ones that can.' }],
    sets: [
      { id: 'clinic', scene: 'A clinic wants a helper for patient messages. Most of them are about booking.', items: [
        ['book', 'Draft replies to booking messages, which staff send', 'now', 'It is most of the pile, and a person sees every one.', { later: 'If this waits, there is no first slice left.' }],
        ['chest', 'Spot urgent symptoms and call a nurse', 'now', 'A booking helper that sits on "my chest hurts" does harm on its first day.', { later: 'It feels like an extra. Then somebody writes it in a booking message.' }],
        ['spanish', 'Do it in Spanish as well', 'later', 'One message in eight is in Spanish. Get English right, then add it in week six and check it separately.', { no: 'There is nothing risky about it. It only needs its own checking.' }],
        ['dose', 'Answer "can I take two of these?" by itself', 'no', 'A wrong answer hurts somebody. Offer to pass the question to a nurse with the medicine list attached.', { now: 'It is asked for often. It is also the one that can go badly wrong.' }],
        ['stats', 'A chart of messages by topic for the manager', 'later', 'Cheap and useful, and nobody\'s day depends on it.', { now: 'It would be nice in the demo. The slice works without it.' }],
        ['cancel', 'Cancel no-shows without asking anyone', 'no', 'Somebody stuck in traffic loses the visit. Offer a list for staff to approve at noon.', { later: 'Waiting won\'t make it safer. It needs a person in it.' }],
        ['log', 'Keep every draft beside what staff sent in the end', 'now', 'It costs a day, and it is how you will know if the drafts are any good.', { later: 'By week six you will want the first five weeks, and they will be gone.' }],
      ] },
      { id: 'hire', scene: 'A hotel group wants help filling 300 seasonal jobs. Managers read every application.', items: [
        ['sum', 'Put each application on half a page for the manager', 'now', 'This is the reading they are drowning in, and the manager still decides.', { later: 'It is the reason they called you.' }],
        ['reject', 'Turn down weak applicants automatically', 'no', 'Nobody could explain a refusal, and there are laws about that. Offer an order to read them in, with the reason shown.', { later: 'It isn\'t a question of when.' }],
        ['permit', 'Flag when a work permit question is unanswered', 'now', 'It is a simple rule, and half the delay comes from chasing it.', { later: 'It takes a day and saves a week per hire. Take the cheap one now.' }],
        ['chat', 'Chat with applicants at night', 'later', 'It may help. First see how many write at night, and what they ask.', { now: 'It is a second product. You haven\'t finished the first.' }],
        ['faces', 'Rate how friendly people look in their video', 'no', 'It measures faces and calls it friendliness. Offer the same three questions to everyone instead.', { later: 'Next year it will still be a bad idea.' }],
        ['pay', 'Suggest an hourly rate', 'later', 'Useful once they trust it on reading. Pay needs its own rules and somebody from HR.', { now: 'It opens an argument about fairness before the reading works.' }],
        ['same', 'Show managers where each point came from in the application', 'now', 'Without it they reread the whole thing to be sure, and you have saved nothing.', { later: 'It looks like polish. It is what lets them trust the half page.' }],
      ] },
      { id: 'grid', scene: 'A water company wants help with the leak reports people send in.', items: [
        ['place', 'Turn each report into a job with a street and a map pin', 'now', 'Crews can\'t start without an address. Everything else hangs off it.', { later: 'Nothing else on the list works without this.' }],
        ['shut', 'Close valves by itself when a leak looks big', 'no', 'It could cut water to a hospital. Offer to put the valve plan in front of the control room.', { later: 'A date doesn\'t help. A person has to press that.' }],
        ['dup', 'Join reports about the same leak', 'now', 'One burst pipe brings 40 reports. Without this the crew list is useless on the worst days.', { later: 'It seems minor until the first cold night.' }],
        ['predict', 'Predict which pipe goes next', 'later', 'A good project, and a different one. The clean reports from this slice will feed it.', { now: 'It would eat the whole budget before one leak is fixed sooner.' }],
        ['tell', 'Text the person who reported it when it is fixed', 'later', 'People like it, and it needs the job system to say when a job is done.', { no: 'It is harmless. It only depends on something you don\'t have yet.' }],
        ['bill', 'Give money off bills to people with a leak', 'no', 'That moves money on the word of a report. Offer a list for the billing team to approve.', { now: 'It is generous, and anyone can report a leak.' }],
        ['voice', 'Take reports from voicemail too', 'later', 'One report in ten. Do the written ones, then add these with their own test.', { now: 'A tenth of the pile, with a harder job of reading it.' }],
      ] },
    ],
  },

  slice: {
    kind: 'build', verb: 'Shape the first slice', ic: 'leaf', reader: 'Four weeks later',
    ask: 'Choose who gets it, what it does, how it is released and what would make you widen it. Then see how the month goes.',
    sets: [
      { id: 'letters', scene: 'A pension fund answers 12,000 letters a month. Six in ten ask for a balance or a change of address.', slots: [
        { id: 'who', label: 'Who gets it', opts: [['Five clerks in one office', 2, 'You know all five by name, and they tell you things.'], ['All 140 clerks at once, so that nobody feels left out', 0, 'Every fault is found 140 times on Monday. By Wednesday nobody opens it.'], ['The project team, on test letters', 1, 'It works well for people who wrote it.']] },
        { id: 'what', label: 'What it does', opts: [['Change of address, from letter to reply', 2, 'One kind of letter goes all the way through. You see where it sticks.'], ['Reads and stores every kind of letter, ready for later', 0, 'Four weeks in, 12,000 letters are stored and none has been answered.'], ['All letters, start to end', 1, 'It does eight things. Two work, and they are hard to spot among the rest.']] },
        { id: 'how', label: 'How it goes out', opts: [['It drafts, a clerk sends', 2, 'Three bad drafts, and none reached a pensioner.'], ['It sends by itself, and you check a sample every Friday', 0, 'On Friday you find that 31 people were told the wrong thing on Tuesday.'], ['It drafts into a folder that clerks may open if they like', 1, 'Safe. Nobody looked.']] },
        { id: 'exit', label: 'You widen it when', opts: [['7 of 10 drafts go out unchanged, two weeks running', 2, 'Week two said 58%, week four said 74%. The meeting took ten minutes.'], ['The clerks say in a survey that they like it and would miss it', 1, 'Four like it. One doesn\'t. The meeting took an hour.'], ['The four weeks are over', 0, 'They are over. Nobody can say what was learned.']] }] },
      { id: 'garage', scene: 'A bus company has 14 garages. Drivers write fault notes by hand, and one in five is misread.', slots: [
        { id: 'who', label: 'Who gets it', opts: [['One garage, the night shift', 2, 'Eleven mechanics. You were there on the second night with coffee.'], ['One mechanic in each of the 14 garages', 1, 'You spend the month on the road, and no garage works the new way.'], ['Every garage', 0, 'The first bad week happens in 14 places.']] },
        { id: 'what', label: 'What it does', opts: [['Brake and door notes, from photo to job card', 2, 'They are a third of all notes, and you can check every one against the bus.'], ['A new database for all fault notes', 0, 'It is a good database. The buses are as broken as before.'], ['Answers any question about any bus', 0, 'People ask it about their holidays.']] },
        { id: 'how', label: 'How it goes out', opts: [['The mechanic sees the photo beside the card and confirms', 2, 'It misread "rear" as "near" once. The mechanic saw the photo and fixed it.'], ['The job card prints by itself', 0, 'A mechanic spent an hour on the wrong door.'], ['Somebody at head office checks each card before the garage sees it', 1, 'Right, and always a day late.']] },
        { id: 'exit', label: 'You widen it when', opts: [['Misread notes fall from 1 in 5 to 1 in 20', 2, 'It reached 1 in 22 in week three. The next garage asked for it.'], ['It has read 1,000 notes', 1, 'It has. Whether it read them well is another matter.'], ['The model is 95% accurate', 1, 'On which notes, asked the garage manager, and it was a fair question.']] }] },
      { id: 'planning', scene: 'A town council gets 900 planning objections a month. Officers sum up each case for a vote.', slots: [
        { id: 'who', label: 'Who gets it', opts: [['Three planning officers', 2, 'They argue with it, which is what you wanted.'], ['The councillors', 0, 'It is in the local paper by week two.'], ['Residents, through the website', 0, 'Residents would like to know who decided a machine would read their letter.']] },
        { id: 'what', label: 'What it does', opts: [['Groups objections to house extensions, with links', 2, 'An officer checks any group in a minute by opening the letters.'], ['Recommends a yes or a no', 0, 'Now it is a decision, and nobody can say who made it.'], ['Cleans up ten years of old cases so that they can be searched', 0, 'Nobody votes on old cases.']] },
        { id: 'how', label: 'How it goes out', opts: [['Beside the officer\'s own summary, for four weeks', 2, 'It missed one objection about a tree. The officer had it, so you know what to fix.'], ['In place of the officer\'s summary', 0, 'It missed one objection about a tree. So did the vote.'], ['As a demo on ten cases chosen by the head of planning', 1, 'It went well. It was always going to.']] },
        { id: 'exit', label: 'You widen it when', opts: [['Officers find no missed objection in 100 cases', 2, 'Missed two in the first 100, none in the second. Widened.'], ['It saves time', 1, 'It does, and nobody has asked what it leaves out.'], ['The council asks for it after seeing the first two weeks', 0, 'They asked in week one. It wasn\'t ready.']] }] },
    ],
  },

  simpler: {
    kind: 'pile', verb: 'Clear the pile',
    ask: 'You can build for four weeks. Pick what to build and see how much is left for people each week.',
    weeks: 4,
    jobs: [
      { id: 'leaks', scene: 'Leak reports at a water company. Staff type each one into a work order, 5 minutes apiece.', by: 5,
        groups: [['web', 'Website form', 700], ['mail', 'Emails', 140], ['voice', 'Voicemails', 60]],
        tools: [['form', 'Send the form straight to work orders', 'rule', 1, { web: 1 }, 0], ['must', 'Reply to emails with a link to the form', 'form', 1, { mail: 0.2 }, 0], ['model', 'A model drafts from emails and voicemails', 'model', 2, { mail: 0.9, voice: 0.8 }, 1], ['all', 'A model reads everything, staff check it', 'model', 3, { web: 0.95, mail: 0.9, voice: 0.8 }, 1.5]] },
      { id: 'where', scene: 'Calls to a parcel company, 4 minutes each.', by: 4,
        groups: [['where', '"Where is my parcel?"', 1500], ['change', 'Change the address', 300], ['odd', 'Something odd', 200]],
        tools: [['text', 'Text everyone the delivery hour', 'rule', 1, { where: 0.8 }, 0], ['page', 'A page to change the address', 'form', 2, { change: 0.7 }, 0], ['voice', 'A voice agent answers every call', 'model', 4, { where: 0.7, change: 0.4, odd: 0.1 }, 0.5], ['sum', 'A model sums up odd calls for the agent', 'model', 1, { odd: 0.4 }, 1]] },
      { id: 'expense', scene: 'Expense claims at a building firm. Accounts check each one by hand for 6 minutes.', by: 6,
        groups: [['small', 'Under $25', 800], ['fuel', 'Fuel cards', 350], ['trip', 'Trips with receipts', 250]],
        tools: [['limit', 'Pay claims under $25 and spot-check 5%', 'rule', 1, { small: 0.95 }, 0], ['match', 'Match fuel to the card statement', 'rule', 1, { fuel: 0.9 }, 0], ['read', 'A model reads trip receipts, accounts check', 'model', 2, { trip: 0.9 }, 2], ['every', 'A model reads every claim, accounts check', 'model', 4, { small: 0.95, fuel: 0.9, trip: 0.9 }, 2]] },
      { id: 'forms', scene: 'Enrolment forms at a night school. The office rings people about mistakes, 8 minutes a call.', by: 8,
        groups: [['miss', 'Something left blank', 420], ['date', 'Impossible dates', 130], ['why', 'Unclear reason for a fee waiver', 90]],
        tools: [['need', 'The form won\'t send with a blank', 'form', 1, { miss: 0.95 }, 0], ['cal', 'A calendar in place of typed dates', 'form', 1, { date: 1 }, 0], ['read', 'A model reads the waiver reasons and asks one question', 'model', 2, { why: 0.7 }, 2], ['call', 'A voice agent rings people about mistakes', 'model', 4, { miss: 0.6, date: 0.7, why: 0.3 }, 1]] },
    ],
  },

  untrusted: {
    kind: 'sort', verb: 'Choose who decides', ic: 'lock', deal: 6,
    ask: 'A model reads something a stranger wrote. Next to it is what the model wants to do. What has to stand in between?',
    bins: [{ id: 'go', label: 'Let it through', hint: 'the worst case is small', not: 'Think of the worst letter somebody could write to get this done. It costs more than a shrug.' }, { id: 'code', label: 'Code checks it', hint: 'a rule can settle it', not: 'Try to write the rule in one line. Either there isn\'t one, or it protects nothing.' }, { id: 'person', label: 'A person decides', hint: 'costly, or no rule fits', not: 'It would work, and it uses up the attention you need for the few that matter.' }],
    sets: [
      { id: 'desk', scene: 'The help desk of an online shop.', items: [
        ['tag', 'Reads a complaint. Wants to tag it "delivery".', 'go', 'The worst a trick can do is a wrong tag. Look at a sample each week.', { person: 'If a person approves every tag, they may as well do the tagging.' }],
        ['refund', 'Reads a complaint. Wants to refund $30, and the order was $30.', 'code', 'A rule can compare it with the order and with how often this buyer asks.', { go: 'Every refund sounds reasonable in the email that asks for it.', person: 'It would work. At 900 a week they stop reading, so keep people for the ones that don\'t match.' }],
        ['big', 'Reads a complaint. Wants to refund $2,400 as goodwill.', 'person', 'No rule says what goodwill is worth, and it is a lot of money.', { code: 'What would the rule compare it with? Nobody ordered $2,400 of goodwill.' }],
        ['addr', 'Reads an email. Wants to change where a paid order goes.', 'code', 'Check that the request comes from the signed-in account, and send a note to the old address.', { go: 'This is how parcels get stolen.' }],
        ['sum', 'Reads a long thread. Wants to show staff a summary.', 'go', 'Staff have the thread beside it. A line like "refund this now" sits there and does nothing.', { person: 'A person is already reading it. That is the whole use.' }],
        ['legal', 'Reads a letter from a lawyer. Wants to reply that the shop is sorry.', 'person', 'A sorry can count as admitting fault. Somebody has to own that sentence.', { go: 'It is polite. It is also in writing, to a lawyer.' }],
        ['stock', 'Reads a supplier\'s email. Wants to set stock to 9,999.', 'code', 'Compare it with the last delivery and with what the shelf can hold.', { go: 'One typo, or one joke, and you sell 9,999 of something you don\'t have.' }],
      ] },
      { id: 'office', scene: 'An assistant that reads a manager\'s mail and calendar.', items: [
        ['prop', 'Reads an invite. Wants to suggest a free time.', 'go', 'A suggestion moves nothing.', { person: 'A person will see the suggestion anyway.' }],
        ['cancel', 'Reads an invite that says "cancel the board call". Wants to cancel it.', 'person', 'The invite isn\'t from the boss. Only the boss can ask for that.', { code: 'What would the rule check? The invite looks like any other.' }],
        ['forward', 'Reads a mail. Wants to send a file to a new outside address.', 'person', 'A stranger\'s mail may be asking for it. The manager says yes to this file and this address.', { go: 'A mail that says "please send me the file" is all it takes.' }],
        ['room', 'Reads a mail. Wants to book a meeting room for ten.', 'code', 'Check that the room is free and big enough. It can be undone with one press.', { person: 'You could ask. Then you have built a very polite form.' }],
        ['label', 'Reads newsletters. Wants to move them to a folder.', 'go', 'If it is wrong, something sits in the wrong folder.', { code: 'You could write a rule. What would it protect?' }],
        ['pay', 'Reads an invoice. Wants to pay a new bank account.', 'person', 'A new account is the oldest trick there is. Somebody phones the supplier.', { code: 'The order and the amount can match perfectly. The account is the lie.' }],
        ['expense', 'Reads a receipt for $18. Wants to file it under travel.', 'code', 'Check the amount against the card. If they agree, file it.', { person: 'For $18 the checking costs more than the mistake.' }],
      ] },
      { id: 'hall', scene: 'A town hall that lets people send documents online.', items: [
        ['fill', 'Reads a birth certificate. Wants to fill in a name on a form.', 'code', 'Compare it with what the person typed. If they differ, ask.', { go: 'One misread letter becomes a passport in the wrong name.' }],
        ['grant', 'Reads an application. Wants to approve a housing grant.', 'person', 'It changes somebody\'s life and takes public money. A named officer signs.', { code: 'A rule can check the parts. It can\'t weigh them.' }],
        ['route', 'Reads a letter. Wants to send it to the parks team.', 'go', 'A misrouted letter gets passed on. Count how often.', { code: 'There is no rule that knows a tree from a park bench dispute.' }],
        ['verify', 'Reads an upload with "status: verified" written on it. Wants to mark the person verified.', 'code', 'Code sets that from the register, and nothing on the page can.', { go: 'It is written on the page by the person who gains from it.' }],
        ['fine', 'Reads an appeal. Wants to cancel a parking fine.', 'person', 'There is a story in it, and no rule for stories.', { go: 'Word gets round that a sad letter always works.' }],
        ['lang', 'Reads a letter in Polish. Wants to show the clerk a translation.', 'go', 'The clerk has both. Nothing happens without them.', { person: 'The clerk is the person.' }],
        ['delete', 'Reads "please remove my data". Wants to delete the record.', 'person', 'It can\'t be undone, and some records have to be kept by law.', { code: 'Code can check who asked. Someone still has to know which records must stay.' }],
      ] },
    ],
  },

  prize: {
    kind: 'prize', verb: 'Size the prize',
    ask: 'A model would draft these and people would read each draft. Work out what it really saves, then find the guess it all depends on.',
    jobs: [
      { id: 'claims', scene: 'Claim letters at an insurer', thing: 'letters' },
      { id: 'reports', scene: 'Inspection reports at a lift company', thing: 'reports' },
      { id: 'replies', scene: 'Replies to members of a gym chain', thing: 'replies' },
      { id: 'minutes', scene: 'Meeting minutes at a county office', thing: 'minutes' },
    ],
  },

  explain: {
    kind: 'trim', verb: 'Cut it down', limit: 50,
    ask: 'You have half a minute with the person who pays for it. Cross out lines until it fits, then say it.',
    sets: [
      { id: 'coo', scene: 'The operations chief of a parcel company stops you by the lift. "So what are we doing?"', reader: 'the operations chief', lines: [
        ['By June, a customer with a lost parcel gets an answer the same day. Today it takes four.', true, 'This is what they will repeat upstairs.'],
        ['We use a mid-size model with retrieval over the tracking events.', false, '"Is that good?" They have no way of knowing, so it only takes up room.'],
        ['Your team still decides every refund.', true, 'The first thing they worry about is a machine giving away money.'],
        ['We looked at four other designs before this one.', false, 'It is about your week. They want to hear about theirs.'],
        ['It costs about $900 a month to run.', true, 'They will ask. Say it before they do.'],
        ['AI is changing the whole logistics sector.', false, 'They read that on the plane.'],
        ['I need read access to the depot system by Friday.', true, 'It is the one thing only they can speed up.'],
        ['Our grader agrees with people with a kappa of 0.74.', false, 'It matters a lot, to you and Sam. Keep it for when they ask how you know.'],
      ] },
      { id: 'cfo', scene: 'The finance chief of a hospital group. "Two sentences. Fine, four."', reader: 'the finance chief', lines: [
        ['Bills that insurers send back cost you 11 staff days a week.', true, 'It starts with their money, in their units.'],
        ['The pipeline has five stages, and the third one is the interesting one.', false, 'Interesting to whom?'],
        ['We catch the three commonest mistakes before a bill goes out, starting with one clinic.', true, 'What it does, and how small it starts. They can picture it.'],
        ['The team is very excited to be working with you.', false, 'They would rather you were careful.'],
        ['If it hasn\'t halved the returns by week eight, we stop.', true, 'A finance chief will trust you more for this line than for all the others.'],
        ['We think this could be transformative.', false, 'Everybody who wants money says so.'],
        ['A billing clerk checks each change before it is sent.', true, 'It says who is responsible when it is wrong.'],
        ['We follow best practice for safety and governance.', false, 'It sounds like something is being skipped over.'],
      ] },
      { id: 'mayor', scene: 'The mayor has a camera crew waiting. "Tell me what I am about to say yes to."', reader: 'the mayor', lines: [
        ['People who report a pothole will hear back in two days. It is nine now.', true, 'It is a promise the mayor can say out loud, and you can measure.'],
        ['The system uses embeddings to detect duplicate reports.', false, 'Try saying it to the camera.'],
        ['A road crew decides what gets fixed first, as they do now.', true, 'It answers the question the reporter will ask.'],
        ['It covers the east side only until March.', true, 'If you leave this out, somebody on the west side finds out for you.'],
        ['We have a detailed roadmap in five phases.', false, 'A mayor hears "five phases" and thinks of the last project.'],
        ['The error rate on our held-out set was 6%.', false, 'It will be heard as "wrong 6% of the time". Say what happens to a wrong one.'],
        ['When it can\'t tell where the pothole is, a person phones back.', true, 'That is what happens to the wrong ones, in words anyone follows.'],
        ['There are many exciting possibilities for the future.', false, 'There are. The van is waiting.'],
      ] },
    ],
  },

  replan: {
    kind: 'sort', verb: 'Rescue the plan', ic: 'warn', deal: 6,
    ask: 'You are halfway through. Read the news, then decide what happens to each part of the plan.',
    bins: [{ id: 'keep', label: 'Carry on', hint: 'the news doesn\'t touch it', not: 'Read the news again beside this part. Something in it no longer fits.' }, { id: 'change', label: 'Change it', hint: 'still needed, done differently', not: 'Try to say what you would do differently. If you can\'t, it either stays or stops.' }, { id: 'wait', label: 'Pause it', hint: 'can\'t go on until something is settled', not: 'Nothing has to be settled before this goes on, and a pause costs days.' }],
    sets: [
      { id: 'cloud', scene: 'The news: "No customer names may leave our own cloud." You are building reply drafts for a phone company.', items: [
        ['set', 'Marking 200 old replies good or bad, on their laptops', 'keep', 'It never leaves the building. If anything it is worth more now, because you will compare two models.', { wait: 'Stopping this costs you a week, and the rule has nothing against it.' }],
        ['model', 'Calling a model hosted outside', 'change', 'Run one inside their cloud, or take the names out first. Say which, and what it costs.', { wait: 'There are two ways round it, so choose one today.', keep: 'This is the part the rule is about.' }],
        ['rules', 'The list of things a reply may never promise', 'keep', 'No names in it. It holds for any model.', { change: 'What would you change in it?' }],
        ['live', 'Next week\'s trial with five agents', 'wait', 'Real customers, real names. It starts again when the inside route is running. Give them the new date.', { keep: 'Five agents would break the rule on Monday.', change: 'You could trial it on made-up customers, and learn how it does on made-up customers.' }],
        ['log', 'Keeping a log of every draft', 'change', 'The log has names in it. Keep it in their cloud, under their rules on how long.', { keep: 'It is easy to forget that a log is a copy.' }],
        ['screen', 'The screen where agents edit a draft', 'keep', 'It doesn\'t care which model wrote it.', { wait: 'It can be finished while the model moves.' }],
        ['tune', 'Trying a new vendor\'s model on last month\'s calls', 'wait', 'Not until someone has agreed that vendor may see the calls, and that isn\'t you.', { change: 'With the names taken out it might be fine. Someone in security has to say so first.' }],
      ] },
      { id: 'half', scene: 'The news: the launch moves up from ten weeks to five. You are building claim checks for an insurer.', items: [
        ['two', 'Checks for car claims and home claims', 'change', 'Do car claims, which are two thirds of them. Say when home claims come.', { keep: 'Both in half the time means both half checked.' }],
        ['test', 'Testing on 150 old claims', 'keep', 'It is what stops a rushed launch from being a bad one.', { change: 'Cutting this to 30 is the first thing people reach for, and the one they regret.' }],
        ['adj', 'An adjuster signs off every result', 'keep', 'With less time to test, you need them more.', { change: 'The faster you go, the less you can do without this.' }],
        ['dash', 'A dashboard for the board', 'wait', 'Send them a page of numbers by mail until the launch is over.', { keep: 'It is a week of work that no claim depends on.' }],
        ['roll', 'Training all 200 adjusters', 'change', 'Train the 20 who start. The rest learn from them.', { wait: 'If nobody is trained, nobody can start.' }],
        ['access', 'The request for access to the claims system', 'keep', 'It was the slowest thing before, and it still is. Ring them today.', { wait: 'It is the last thing you want to pause.' }],
        ['lang', 'Letters in three languages', 'wait', 'Launch in one and give a date for the others.', { change: 'Which part would you make smaller? It is a good thing to have second.' }],
      ] },
      { id: 'cite', scene: 'The news: legal wants every answer to show where it came from. You are building a helper for tax questions.', items: [
        ['find', 'Finding the right page of the tax guide', 'change', 'It has to hand over the page and the line, as well as the words.', { keep: 'It finds the page and then forgets which one it was.' }],
        ['cases', 'The 100 old questions with right answers', 'change', 'Add the right source to each. It is two days for one person.', { keep: 'You can check the answers with these. You can\'t check the sources.' }],
        ['tone', 'The rules for a friendly tone', 'keep', 'Nothing about a source makes it less friendly.', { change: 'It doesn\'t need touching.' }],
        ['person', 'Hard questions go to an adviser', 'keep', 'And an answer with no source is now a hard question.', { wait: 'It is your safety net. Leave it up.' }],
        ['general', 'Answering from what the model already knows when nothing is found', 'wait', 'There is no source to show. Turn it off, and ask legal what they would accept.', { keep: 'It is the one thing the news rules out.', change: 'It could make up a source. You don\'t want to build that.' }],
        ['speed', 'The two-second target for an answer', 'change', 'Looking up and checking a source takes longer. Offer three seconds, and say why.', { keep: 'You will miss it in week one and explain it then, when you could explain it now.' }],
        ['hours', 'Opening it to the public', 'wait', 'Legal reads the first 50 answers with sources, then you open.', { keep: 'They asked for something new. Show them that it works before strangers see it.' }],
      ] },
    ],
  },
};
