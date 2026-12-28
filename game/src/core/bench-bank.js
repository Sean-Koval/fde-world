// Words for the Learning Center's bench: the exercise each lesson opens on. Companies and people are made up and belong
// to no round. Read by bench.js, which deals from here with a seed; no logic in this file.
//   sort   [id, what it says, bin, why it goes there, { otherBin: what's wrong with putting it there }]
//   cut    a job's steps in order: who does it, days of work, what it waits for (day it arrives), what it builds on
//   weak   a drawn design, one awkward case, the box where it breaks, and three things to change
//   bar    a labelled set with a grader's scores; one kind of reply fools the grader

export const BENCH = {
  discovery: {
    kind: 'sort', verb: 'Sort the notes', deal: 6,
    ask: 'Your notes from the first day. Put each one where it belongs before you write anything up.',
    bins: [
      { id: 'fact', label: 'Build on it', hint: 'somebody counted it or you saw it' },
      { id: 'claim', label: 'Check it first', hint: 'might be true, nobody has counted' },
      { id: 'line', label: 'A line to stay behind', hint: 'a rule or a limit' },
      { id: 'fix', label: 'A fix, not a problem', hint: 'what they want built' },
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
        fixes: [['Code compares the refund with the order, and a person approves anything that doesn\'t match', true, 'The model suggests $480. The check sees a $48 order and stops it. A person reads it and refunds $48.'], ['Tell the model that customers sometimes lie', false, 'It is more careful with this email. The next one has a made-up reference number in it, and $480 goes out.'], ['Use a bigger model for the decision', false, 'It writes a better reason for paying $480. It still has no way to be stopped.']] },
      { id: 'handbook', scene: 'Answers from the staff handbook', boxes: [['ask', 'Staff question', 'in'], ['find', 'Find pages', 'store'], ['answer', 'Model answers', 'model'], ['show', 'Answer shown', 'out']],
        nasty: 'The sick pay rule changed on Monday. On Tuesday somebody asks about sick pay and gets last year\'s rule, with a link.', at: 'find',
        not: { ask: 'It was a clear question.', answer: 'It answered from the page it was given. The page was old.', show: 'The link was honest, and it went to the old page.' },
        fixes: [['Rebuild the page store when a page changes, and show its date on the answer', true, 'Monday\'s change is in the store by Monday night. The answer says "updated yesterday".'], ['Ask the model to say when it isn\'t sure', false, 'It is sure. The old page is perfectly clear about last year\'s rule.'], ['Give the model more pages for each question', false, 'It now gets the old page and four others like it.']] },
      { id: 'triage', scene: 'Sorting patient messages', boxes: [['msg', 'Patient message', 'in'], ['sort', 'Model picks a queue', 'model'], ['queue', 'Queues, oldest first', 'store'], ['nurse', 'Nurse replies', 'person']],
        nasty: '"Hi, need to move Thursday. Also my chest has been tight since last night." It goes to the booking queue and waits two days.', at: 'sort',
        not: { msg: 'People put two things in one message. That is normal.', queue: 'The queue kept its promise, oldest first. The message was in the wrong one.', nurse: 'The nurse never saw it. They only get the clinical queue.' },
        fixes: [['Check every message for urgent signs before anything else, and send those to a nurse now', true, 'The chest pain is caught by its own check. Booking still gets a copy about Thursday.'], ['Add a queue for messages about two things', false, 'It goes to a third queue, and waits its turn there.'], ['Have people work through the booking queue faster', false, 'It waits one day where it used to wait two. A tight chest shouldn\'t wait an hour.']] },
      { id: 'invoices', scene: 'Paying supplier invoices', boxes: [['pdf', 'Invoice arrives', 'in'], ['pull', 'Model pulls the fields', 'model'], ['match', 'Match to the order', 'rule'], ['pay', 'Pay the account on the invoice', 'tool'], ['log', 'Write to the ledger', 'out']],
        nasty: 'A real supplier, a real order, the right amount. The bank account on the page is new, and belongs to somebody else.', at: 'pay',
        not: { pdf: 'Anyone can send you a PDF. You have to plan for that.', pull: 'It read the page correctly. The page was the trap.', match: 'The order and the amount do match. This check never looked at the bank account.', log: 'The ledger records what happened. It can\'t undo it.' },
        fixes: [['Pay only the account already on file, and have someone phone the supplier about a change', true, 'The money goes to the account on file. The new one starts a phone call, and the supplier has never heard of it.'], ['Ask the model whether the invoice looks fake', false, 'It looks perfect. That is why it was sent.'], ['Hold every invoice for three days', false, 'It gets paid to the wrong account on Thursday.']] },
      { id: 'agentloop', scene: 'An agent that looks up shipping delays', boxes: [['ask', 'Buyer asks', 'in'], ['plan', 'Agent picks a next step', 'model'], ['tools', 'Carrier lookups', 'tool'], ['write', 'Agent writes a reply', 'model'], ['out', 'Reply sent', 'out']],
        nasty: 'The carrier\'s site is down. The agent tries again, and again. By morning one question has made 6,200 calls.', at: 'plan',
        not: { ask: 'One buyer asked one question.', tools: 'It said "down" every time. Something kept asking.', write: 'It never got this far.', out: 'Nothing was sent, which the buyer also noticed.' },
        fixes: [['Limit the steps and the spend per question, then hand over to a person', true, 'It stops after five tries and tells a person the carrier is down. The buyer hears back in ten minutes.'], ['Wait a minute between tries', false, 'It makes 600 calls by morning, and the buyer still has no reply.'], ['Add a second carrier site as a backup', false, 'Good to have. On the night both are down, it is 12,400 calls.']] },
      { id: 'tenants', scene: 'Document search for several law firms', boxes: [['q', 'Lawyer\'s question', 'in'], ['idx', 'One shared index', 'store'], ['pick', 'Model picks passages', 'model'], ['ans', 'Answer with quotes', 'out']],
        nasty: 'A lawyer at one firm asks about a merger. The best passage in the index belongs to the firm on the other side of it.', at: 'idx',
        not: { q: 'They asked about their own case.', pick: 'It picked the best passage it was shown. It should never have been shown that one.', ans: 'By the time there is an answer to hide, the model has read the other firm\'s file.' },
        fixes: [['Filter by firm in the search code, before the model sees anything', true, 'The other firm\'s file isn\'t in the results, so there is nothing to leak.'], ['Tell the model to use only this firm\'s files', false, 'It mostly does. This passage had no firm name on the page.'], ['Remove firm names from the answers', false, 'The name is gone. The deal terms are still there, and everyone knows whose they are.']] },
      { id: 'summary', scene: 'Call summaries for a help desk', boxes: [['call', 'Call recording', 'in'], ['text', 'Speech to text', 'model'], ['sum', 'Model writes a summary', 'model'], ['file', 'Saved to the customer record', 'store'], ['next', 'Next agent reads it', 'person']],
        nasty: 'The caller says "I did not agree to that". The line crackles, and the record ends up saying "Customer agreed".', at: 'file',
        not: { call: 'Bad lines happen every day.', text: 'It dropped a word on a bad line. It will do that again, so ask what catches it.', sum: 'It summed up the words it was given.', next: 'They trusted the record, as they should be able to.' },
        fixes: [['The agent on the call confirms the summary before it is saved, with the words about consent played back', true, 'The agent hears the line again, fixes one word, and saves it.'], ['Use a better speech model', false, 'Fewer dropped words. The next one still goes into the record with nobody looking.'], ['Save the summary and keep the recording too', false, 'The truth is in there somewhere. Nobody plays a recording back before a call.']] },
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
};
