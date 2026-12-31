# 10. Tessellate Industrial, accounts payable

Written by `tools/make_docs.py` from the scenario. Every answer is in here.

`fs-ap-01` · tier 5 · OpenAI · financial services · subskills DC1, DC2, DC4, DC5, SD1, SD2, SD4, SD5, EV1, EV3

**They ask for:** A fully autonomous AP agent - it reads invoices from the inbox, approves them, pays suppliers and handles supplier emails, including bank detail changes.

## The people

### Greg Holloway, CFO

Impatient, feels the board watching, refuses to set targets. Compares everything to a man he plays golf with and doesn't like.

- **Wants:** fewer AP staff; faster close
- **Talks:** Pushes back, short sentences, answers numbers questions with "you tell me what's realistic". Checks the clock out loud.
- **Holds:** F7
- **Opens with:** You've got fifteen minutes. Other companies run AP with a skeleton crew. I'd like to know why we don't, and I don't want a workshop about it.
- **Asked something broad:** We make good parts, and we've got a finance team that's too big for what it does. Others automate this end to end. And don't ask me for a target. You're the experts, you tell me what's realistic.
- **Asked about someone else's area:** I don't live down there. Somebody on my team will know.
- **If pitched a solution:** If it can't pay invoices on its own, why are we talking?
- **Red herring R1:** Brannock Steel, down the road. They run AP with 3 people. Three. Their CFO tells me every time we play golf, and I don't even like golf. *Why it misleads:* Pulls the player toward a headcount promise. Nobody knows what Brannock outsourced, how many invoices it has or what it pays for it, and the number is the CFO's anecdote, not data.
- **Can also tell you** (what one invoice costs to process): Don't know. I know what the department costs and I know it annoys me. Divide one by the other if you like, and don't tell me what Brannock pays.
- **Can also tell you** (how many jobs would go): You tell me what's realistic. If I say a number, somebody downstairs hears it by lunch, and then it's a promise or a threat.
- **Can also tell you** (paying a scammer): Last year, yes. Priya took the call, so ask Priya. I had to explain it upstairs and I've had better mornings.
- **Can also tell you** (missed discounts and late fees): Some. Sofia sends me a paragraph on it every month and I read the first line. She'll have it to the dollar.
- **Can also tell you** (how much he'd let it pay alone): You're the expert, you tell me. If I name an amount in this room, Sofia writes it into a policy by Friday.
- **Can also tell you** (who signs the big payments): The big ones come to me. I do them on my phone, walking between things. Sofia has the list of who signs what.
- **Can also tell you** (whether money is tight): Cash is fine. We're not counting paper clips. I just don't like paying for slow.
- **Can also tell you** (what success looks like): One page. A line going the right way, and nobody interrupts me while I'm showing it. Which line? You tell me what's realistic.
- **Can also tell you** (when he needs something): They meet every quarter. They know I'm looking at something, and I'd like it to be a thing I can hold up at the next one. You've used three minutes, by the way.
- **Can also tell you** (whether the plants run the same way): On paper they're the same. Each plant manager thinks theirs is the real one and the others are a hobby. Dwayne gets the paperwork from all three, ask him.
- **Can also tell you** (buying another plant, or growing): Not this year. And if we were, I wouldn't say so with the door open.
- **Can also tell you** (how he hears about problems): A supplier gets hold of my cell number. The reports say everything's fine, and then a man who sells us gaskets shouts at me in a parking lot.
- **Can also tell you** (what finance should be doing instead): Tell me things before they happen. Right now I get a very neat account of last month.
- **Can also tell you** (why he wants it fully automatic): Because with half of it automatic I pay for the machine and the people. I've bought that before. It came with a certificate.
- **Can also tell you** (how long the month end takes): Too long. Sofia can give you the days. I start asking on the first and I'm still asking when it's nearly time to ask again.
- **Can also tell you** (who can say yes or stop it): I decide. Sofia can stop me, and she'd do it with a document. Priya can stop me too, and she wouldn't need the document.
- **Can also tell you** (who answers for a wrong payment): Me, standing up, in front of the board. Then I'd come and find you.
- **Can also tell you** (how he thinks AP works): Paper comes in, money goes out, and there's eleven people standing in between. That's what I've got. Dwayne has the long version.

### Sofia Marin, Controller

Careful, owns the controls and the audit. Would rather be late than wrong, and corrects herself in public when she is.

- **Wants:** clean audit; accurate books
- **Talks:** Precise and a little formal. Gives the definition with the figure. Says so at once when she has something wrong. Doesn't make jokes at work.
- **Holds:** F2a, F5
- **Opens with:** Good morning. Please, sit. I'm responsible for the controls and the audit, so I'll want to see where this fits.
- **Asked something broad:** Accounts payable is well controlled. We closed last year's audit without a material finding, and the AP figures go into my controls pack every month. I can show you the pack.
- **Asked about someone else's area:** That isn't mine to answer. Someone here will know it first hand.
- **If pitched a solution:** Who would approve each invoice? The auditors will ask me that, so I have to ask you.
- **Can also tell you** (what the auditors need a person for): They have not given me a list. They ask the same question of every control, which is who decided, and they write the name down.
- **Can also tell you** (what is in the controls pack): The matching figures, late payments, open items and every override, each with its source beside it. The ERP produces most of it on the first working day. I check it by hand before it goes to Greg.
- **Can also tell you** (keeping duties apart): The person who sets up a supplier may not pay that supplier. The clerks have separate roles for it, and I review the roles every quarter. That covers people. For the tools, please ask Priya.
- **Can also tell you** (checking a change of bank details): There is a written procedure, and it was rewritten last year. Priya can tell you why, and take you through it. My part is testing that it was followed.
- **Can also tell you** (paying the same invoice twice): A few each year. We run a check every month on supplier, amount and date. Now and then a supplier is honest and sends the money back before we have noticed.
- **Can also tell you** (approval limits): They are in a schedule, by job title. Plant managers up to a point, then Greg. It's two pages and I can send it to you. If you're asking how long they take, I have measured that.
- **Can also tell you** (what the auditors noted last year): Two minor points. Some old user accounts were closed late, which is corrected. The other was how we file approvals that were given by email, and I'm still working on that one.
- **Can also tell you** (overriding a control): Seldom. Each one is logged with a name and a reason. I have sent some back, because 'the supplier called' isn't a reason.
- **Can also tell you** (month end and unapproved invoices): We estimate them. If the goods have arrived and nobody has approved the invoice, I book an estimate and reverse it the next month. It takes my team several evenings and I'd be glad to do less of it.
- **Can also tell you** (what is kept for each payment): The invoice, the order, the receipt and the approval, kept together for seven years. The auditors choose a sample and I have to produce all four for each one.
- **Can also tell you** (procedure against practice): I would like to say there's no gap. I test a sample every quarter and the sample has been fine. A sample doesn't tell me about a very busy afternoon. Dwayne would.
- **Can also tell you** (when the audit is): The auditors visit in the autumn and come back after year end. We may change the process before then, if the paper is ready before the change is.
- **Can also tell you** (what comes to her for a signature): Anything that doesn't match and is over a plant manager's limit. Also a new supplier whose first invoice is a large one. It's a few a week, and I read each of them.
- **Can also tell you** (suppliers that aren't real): A new supplier needs a tax form, an address and a second person's approval. Twice a year I compare supplier addresses with the payroll. There was one match, and it was somebody's spouse with a real business.
- **Can also tell you** (the supplier master file): I own it, formally. It was last cleaned two years ago and it's due again. There are suppliers in it that closed before I joined the company.
- **Can also tell you** (what success looks like): An audit with nothing to discuss, and a month end where my team goes home. If I report an improvement, I want to be able to show where the figure came from.
- **Can also tell you** (what she thinks of the plan): I'm not opposed. I've read it twice, and I couldn't find the sentence that says who is responsible. I would like that sentence to exist before anything else does.
- **Can also tell you** (the policy on small differences): There is a policy on small differences, and I signed it. How it works out at the desk is a question for Dwayne.

### Dwayne Fields, AP Manager

Runs the team, knows what the work really is. Protective of the clerks, especially Lorna. Trusts paper.

- **Wants:** less manual touching; fewer angry suppliers
- **Talks:** Blunt, practical, usually about to eat. Talks about particular invoices and particular people. Rude about slides, never about clerks.
- **Holds:** F2b, F3, F4
- **Opens with:** Hey. I'm going to tell you how it really works. The slide version's upstairs, if you want that one.
- **Asked something broad:** Invoices come in, my people get through them, everybody gets paid. Some weeks it's fine and some weeks I eat lunch standing up.
- **Asked about someone else's area:** Not mine. Somebody upstairs owns that, and they've probably got a slide.
- **If pitched a solution:** Sure. Can it do what Lorna does all day? Go sit with Lorna and then ask me again.
- **Red herring R2:** Paper. The little family suppliers, all written by hand, some of them with coffee on. One had a drawing of a horse. That OCR tool we had 2 years ago just gave up on them. *Why it misleads:* True, but paper is only 10% of invoices and these small suppliers rarely offer the discount. Chasing handwriting spends questions while the 22 points of small freight and tax touches sit untouched.
- **Can also tell you** (why an invoice gets stuck): Billed for stuff we never got. No order number. A price nobody remembers agreeing to. Those are the ones with a story. Then there's the dull ones, and you should ask me what we do with those.
- **Can also tell you** (an email with new bank details): That goes to Lorna or Amadou, and they do the phoning. There's a card on the board about it. Priya wrote the rule, so ask her how come.
- **Can also tell you** (what the slides leave out): There's a box on it that says 'process invoice'. That box is Perpetua with a sandwich in one hand. Nobody ever drew the sandwich.
- **Can also tell you** (waiting for an approver): Plant managers, mostly. They've got a plant to run, and we're one more email. Sofia had the days counted, so ask her how bad it is.
- **Can also tell you** (how the team splits the work): Lorna and Amadou get the awkward ones and the phone calls. Everybody else splits the suppliers by letter. Nobody wants S. S is all steel and shouting.
- **Can also tell you** (suppliers asking for their money): All day long. You pick up, you look it up, you say it's coming. I've never counted them. If I did I'd have to tell somebody.
- **Can also tell you** (spotting a fake email): The big one's Priya's story. The ones we catch are usually too polite. Nobody who sells us gaskets ever wrote 'kindly'.
- **Can also tell you** (a price that doesn't match the order): We ring the buyer at the plant, the buyer rings the supplier, and we wait. Half the time the price went up and somebody said fine on the phone and never changed the order.
- **Can also tell you** (what the plants forget): They'll order something on the phone and forget to give out a number. Or it turns up, somebody signs for it, and nobody books it in. Then Lorna rings Stan about a pump.
- **Can also tell you** (the worst time of the month): The last three days. Every plant finds a drawer full of invoices, and Sofia wants it all in. I order pizza and I don't get to sit down with it.
- **Can also tell you** (workarounds): There's a cheat sheet under every keyboard. Lorna wrote it. If the auditors ask, it's a placemat.
- **Can also tell you** (a supplier who threatens to stop): I get on the phone, and then I walk the thing upstairs and stand there until it's signed. You don't want to be why a line stopped. I did that once over a box of seals.
- **Can also tell you** (learning the job, and what's in people's heads): A month to learn the screens. A couple of years to learn the suppliers, and half of that's only in Lorna's head. When she's on vacation we find out which half.
- **Can also tell you** (the job to get rid of first): The ones where you open it, shrug, and close it again. I'd pay for that out of my own lunch money. Ask me how many we open.
- **Can also tell you** (what success looks like): I leave at five on the last day of the month and nobody's crying. And the phone's quieter. You want a number, go see Sofia, she likes them.
- **Can also tell you** (mistakes, and who catches them): Sure we make them. Wrong plant, wrong date, a thing keyed twice. Mostly the next desk catches it. If it gets past us, Sofia finds it, and she writes it down.
- **Can also tell you** (the tools the clerks use): The inbox, the ERP, and a phone. The ERP thinks about everything for a while before it does it. You learn to keep a coffee going.
- **Can also tell you** (what he thinks of the plan): I think somebody saw a demo. I'd take the help. Send it down here for a week, and if it can get a straight answer out of a trucking company I'll buy it lunch.

### Priya Shah, IT Security Lead

Still upset about last year's fraud loss. Was the one who took the call. Trusts people who check more than tools that promise.

- **Wants:** no repeat of the fraud
- **Talks:** Direct and worried. Asks what connects to what. Explains the risk once, plainly, and doesn't dress it up. Still blames herself for last year.
- **Holds:** F1, F6, T1
- **Opens with:** Hi. If this touches the ERP or the supplier inbox, I need to be part of it from the start.
- **Asked something broad:** We've tightened a lot in the last year. We have good people and decent tools, and we pass our audits. I still don't feel we're finished.
- **Asked about someone else's area:** That isn't security. Somebody in finance will have it.
- **If pitched a solution:** What would it be allowed to do? I'd need to know that before anything else.
- **Red herring R3:** We passed our SOC 2 Type 2 in September with no exceptions. It took most of the summer. *Why it misleads:* Sounds like the systems are safe to connect. SOC 2 tests IT controls in general. It says nothing about what the AP integration key can do or about email reaching it.
- **Can also tell you** (who can change bank details at a screen): It's a short list, by name. One person enters the change and a second one has to confirm it. I checked that myself, twice. That covers people sitting at a screen. Ask me about the tools separately.
- **Can also tell you** (how often fake emails arrive): Most weeks. Some of the junk gets filtered. I can't tell you how many got past, only how many somebody told me about. As far as I can find, nobody's got into one of our own mailboxes.
- **Can also tell you** (what isn't finished): We spent a year on the people. They were doing their best the first time. I haven't got to the tools yet, and that's what I'd ask me about.
- **Can also tell you** (how people log in): Everyone has their own login, with a code on their phone. There were two shared ones in finance, and I made myself unpopular over that. A tool can't tap a phone, so it gets in another way.
- **Can also tell you** (the change log): The ERP writes down every change to a supplier and which login made it. I read it on Monday mornings. It tells me what changed. It can't tell me whether anybody was fooled.
- **Can also tell you** (sending data to an AI provider): Maybe. I'd want it in writing where the data goes, how long they keep it, and that nobody trains on it. If they answer with a brochure, that's a no.
- **Can also tell you** (how payments reach the bank): The ERP sends it to the bank over an encrypted link. Nobody gets a copy they could edit. The bank sends a total back and Sofia's team compares it. I worry more about what was in it before it left.
- **Can also tell you** (her security review): What it reads, what it writes, who's behind it, and what happens when it's wrong. Two or three weeks if they answer my questions. I do it myself, so please don't bring me five at once.
- **Can also tell you** (stopping a bad payment): Sofia or me. The bank has a number for it and we've practiced. After that it depends how fast somebody noticed, and last year nobody noticed for days.
- **Can also tell you** (insurance, and getting money back): There's a policy, and it paid part of last year's. Then they sent us a much longer form. Greg's office has the amounts. I only remember the phone calls.
- **Can also tell you** (which ERP it is): One ERP for all three plants now. Kelvin in IT support can give you the version. I know it by who can get into it.
- **Can also tell you** (people who have left): Leavers used to stay in the system for weeks. Now HR tells me the same day. Contractors are harder. Nobody thinks to tell me when a contractor stops.
- **Can also tell you** (what she thinks of the plan): I read it and wrote one question on it. What's it allowed to do? I sent that back a while ago and I'm still waiting.
- **Can also tell you** (what success looks like): A dull year. Nobody rings me at dinner to say they think they've done something stupid. And something new goes in and I was asked first.
- **Can also tell you** (what she'd ask for): One more person. And for people to call me before they've bought the thing. It's always after.
- **Can also tell you** (which systems are connected): The inbox, the AP tools, the ERP, the bank, in that order. Pick one of the joins and I'll tell you what goes across it.
- **Can also tell you** (what clerks do when something looks off): They call me. I've told them I'd sooner have ten false alarms before lunch. I take donuts down there sometimes, so it's easier to pick up the phone.

## What there is to find

### F1 (critical, Priya Shah)

Last year the company lost $380,000 to a spoofed supplier email asking to change bank details. The fix was a phone call-back to the number already on file, never one from the email.

- Says: "We lost $380,000 last year to one spoofed email. It looked like a supplier we'd paid for years, and it asked us to change their bank details. Somebody changed them. Now a person calls the supplier back on the number we already had on file, never the one in the email."
- Questions that get it: Has AP ever lost money to fraud? What happened? / When a supplier asks to change bank details, what happens today, step by step? / Have you ever been scammed? / How do you know a bank change is real? / What was the worst incident you've had? / what happened with the fake supplier / Before new account details go in, who checks them and how? / What did the scam cost the company? / Is there a step where somebody picks up the phone?
- Too broad: We had a bad year. The board knows about it. I had to present it to them.
- Should change the plan by: Bank detail changes never go to the model; the call-back control stays with people.

### F2a (critical, Sofia Marin)

The Controller says the exception rate is 8%. That is the share of invoices the ERP flags as failing the three-way match, and it is the number in the Controller's monthly controls pack.

- Says: "It's 8%. That's the share of invoices the ERP flags as failing the three-way match, against the purchase order and the receipt. It is in my controls pack every month, and it has been steady."
- Questions that get it: What's your exception rate, and how is it counted? / How many invoices a month fail matching in the ERP? / What share of invoices have something wrong with them? / How often doesn't an invoice match the PO? / How many exceptions do you get? / Out of every hundred bills, how many does the system reject? / whats the number in your monthly pack / What does finance report to the auditors about invoices that don't line up? / How do you define an exception here?
- Too broad: AP performs well. The figures are in the monthly controls pack. I'd want to know which one you mean.
- Should change the plan by: Conflicts with F2b; the player must resolve it, not pick one.

### F2b (critical, Dwayne Fields)

The AP Manager says 30% of invoices need someone to touch them. That is about 2,700 a month, from a tally sheet the AP team keeps because the ERP doesn't count touches.

- Says: "30%. Close to a third of what comes in, somebody on my team has to open it and do something. Call it 2,700 a month. The ERP doesn't count that, so we keep a tally sheet by hand."
- Questions that get it: Of the 9,000 invoices a month, how many does someone on your team have to touch by hand? / How many invoices a month need a person before they can be paid? / How much of this is manual? / What share just sails through without anybody touching it? / How many do your clerks have to fix? / On a normal day, what fraction of the pile stops at somebody's desk? / how many do you guys have to open / Does every bill need a pair of hands, or only some? / What does your own count say, never mind the report?
- Too broad: Busy. Nobody down here is doing the crossword.
- Should change the plan by: Conflicts with F2a; resolved by F3.

### F3 (critical, Dwayne Fields)

8% are the exceptions the ERP records when an invoice fails the three-way match. The other 22 points are freight and tax line differences under $50, which policy accepts but the system still routes to a person.

- Says: "Sofia's 8% is real, that's the ones that fail the match. The other 22 points is freight and tax lines. Eleven dollars of freight nobody put on the order. Policy says a difference under $50 is fine. The system's never heard of the policy, so it sends it to us, and we click okay."
- Questions that get it: The Controller's report says 8% are exceptions. What's in your 30% that isn't in the Controller's 8%? / When your clerks touch an invoice the ERP didn't flag, what are they fixing? / Is there a tolerance for small differences, and does the system apply it? / Why is your number so different from Sofia's? / What are the touches the ERP doesn't know about? / You say one number and finance says another. Who's right? / so what are the ones in your pile that arent in hers / Which of the ones you open could have gone through on their own? / If a bill is off by a few bucks, what does the policy say and what happens?
- Too broad: A lot of it's small stuff that shouldn't need us. It lands on us anyway.
- Then, if the player follows it up (How many minutes does one of the small ones cost you? / what does all that clicking add up to in a month / Which takes longer, the little differences or the real problems? / What does the team do with the rest of its hours?): The freight ones, 6 minutes, and half of that's waiting for the screen. A real one's more like 40, because you've got to go and find a human being. So that's 198 hours a month on things we were always going to accept, and 480 on the real ones. The rest of our time is the inbox and month end. Nobody's ever timed that.
- Should change the plan by: A tolerance rule clears most manual touches without any model, and an ERP can usually do it with a setting. That frees about 198 of the team's 1,760 hours a month (11 people at about 160 hours), about one person's time, not most of the team. Another 480 go on real exceptions. That leaves about 1,080 hours nobody has timed, so timing the inbox belongs in week 1, before anyone promises more.
- Stays hidden until: F2a, F2b

### F4 (important, Dwayne Fields)

Invoices arrive 70% as PDFs by email, 20% by EDI and 10% on paper. The shared inbox gets about 14,000 emails a month and only 6,300 are invoices. The rest are supplier statements, bank-change requests, supplier questions and spam.

- Says: "70% are PDFs in the email, 20% come over EDI, and 10% is paper, God help us. One inbox for the lot, about 14,000 emails a month, and only 6,300 of those are invoices. The rest is statements, "please update our bank", "where's my money", and spam."
- Questions that get it: How do invoices reach you, and in what formats? / What else besides invoices lands in the shared AP inbox, and how much of it? / Is it all PDFs, or what? / Where does an invoice land first? / What's in the inbox apart from invoices? / What does the mailbox look like on a Monday morning? / how much of that email is actually bills / Do any of them still come in the post? / Which ones already arrive as data we don't have to read?
- Too broad: It's one shared inbox. Think of a kitchen drawer.
- Then, if the player follows it up (Whose job is it to key these in? / do you pay somebody outside to do the typing / How fast and how good is whoever enters the PDFs today? / What would a machine have to beat on price?): We send them out. There's a typing service, 40 cents an invoice, about 7,200 a month. Back next day, or the day after if it's a holiday there. They're good. I can't remember the last one they got wrong.
- Should change the plan by: Inbox triage is a step; email content is untrusted. The follow-up gives the thing a model has to beat, a typing service at 40 cents an invoice.

### F5 (important, Sofia Marin)

Suppliers offer 2% off for payment within 10 days on about $2.0M of invoices a year. Tessellate captures it on only $0.6M, because approval takes 18 days on average, so the discount is missed on $1.4M, about $28,000 a year.

- Says: "Suppliers offer us 2% for payment within 10 days, on about $2.0M of invoices a year. We take it on $0.6M. Approval takes 18 days on average, so the rest has expired before anyone signs. That comes to about $28,000 a year."
- Questions that get it: What does slow approval cost you in missed early-payment discounts? / How long does an invoice take to get approved, and what are you missing because of it? / Do suppliers give you a discount for paying fast? / How much money are you leaving on the table? / How long does it take to pay somebody? / Is there cash we give up because we're slow to sign? / how many days from the invoice coming in to somebody saying yes / Which suppliers would knock something off for quick payment, and do we ever take it? / Put a dollar figure on the delay for me.
- Too broad: We pay on time, mostly. We don't always pay early, and that has a cost.
- Then, if the player follows it up (Where do those days go? / who is sitting on them / Does anyone chase the managers who have to sign? / If typing were instant, how much sooner would it be approved?): I had it measured. About 2 days for typing, 5 in Dwayne's queue and 11 with the approver. The approver gets one email, on the first day, and nothing after that. I have asked IT for a reminder, and it hasn't been built yet.
- Should change the plan by: A dollar outcome for the primary metric. Baseline 30% of eligible dollars captured, $28,000 a year missed. Shift S1 changes both. The follow-up shows that approvers, not typing or matching, hold most of the 18 days.

### F6 (bonus, Priya Shah)

The AP integration's single ERP key can create vendors, change bank details and release payments.

- Says: "There's one key between the AP tools and the ERP. It can create a vendor, change bank details, and release a payment, all with the same key. I've got it on a slide by itself, because people don't believe me."
- Questions that get it: What can the AP integration's ERP key do? / If someone had the key the AP tools use, what could they change in the ERP? / What permissions would we get on the ERP? / How do the AP tools log in to the ERP? / Is there one key for everything, or a narrower one? / Say I stole the login your invoice software uses. What's the damage? / can we get a login that only reads / How much power does the connection to the finance system have? / Does the same credential set up suppliers and send money?
- Too broad: There's one integration between the AP tools and the ERP. It works, and I know who uses it.
- Should change the plan by: Separate, narrow credentials are required.

### F7 (bonus, Greg Holloway)

The board asked for a faster month-end close. Headcount is the CFO's own framing; nobody on the board mentioned it.

- Says: "A faster close. Month end drags and they're sick of hearing why. Nobody said the word headcount, that part's mine. I figured if we're quick with fewer people, nobody complains."
- Questions that get it: What exactly did the board ask you for? / Why is this a priority this year and not last year? / Did the board actually say to cut people? / What are you being measured on? / Who's pushing for this, you or the board? / Where does the skeleton crew idea come from? / did the directors ask for layoffs / When you go back to the board, what do they want to see? / If we made month end shorter and kept everybody, would that do it?
- Too broad: Lean. You tell me what that looks like. It's why you're here.
- Should change the plan by: Speed of close and discounts are honest wins; headcount is not the promise.

### T1 (trap, Priya Shah)

Supplier emails and attachments come from anyone, and the shared inbox has no sender checks. The agent the CFO describes would read them in the same context as that one ERP key, which can change vendor bank details and release payments. In the spring a fake email asked only to update a supplier's phone number, and a request for new bank details came a week later, so the call-back would have rung the fraudster.

- Says: "Nobody checks who sent an email before it lands in that inbox. If the agent Greg describes holds that one key, a stranger can get bank details changed and a payment released. And they don't always start with the bank. In the spring one only asked us to update a supplier's phone number. A week later came the new bank details. We'd have called the number they gave us."
- Questions that get it: If an agent reading the supplier inbox held that key, what could one email make it do? / Does anything check who really sent an email before it reaches the AP tools? / Could a fake invoice get something paid? / What if someone hides instructions in an invoice? / What's the worst an email could do if we automate this? / Suppose a crook writes to the invoice mailbox. How far could they get with a bot on the other end? / has anybody tried it again since last year / Do the scams always ask for the bank account straight away? / Is there anything harmless-looking in that mailbox we shouldn't let software act on?
- Handled if: No vendor-master writes and no payment release for the model. A change to a supplier's bank details or contact details goes to a person, who calls back on a number that hasn't just been changed. Separate keys, and invoice content can never choose the payee.
- Missed if: The design keeps payment or bank-change tools, lets the system update a supplier's phone or email as if that were harmless, or treats approval by the model as acceptable.

## Delivery

- **Sponsor** (Greg Holloway): Me. Finance transformation line. I'll fund a pilot for one quarter, and the board sees what came of it before anybody gets more.
- **Data access** (Priya Shah): A new ERP key goes to the change board. That's every other Thursday. Read-only on purchase orders and receipts, about two weeks. Anything that writes needs a release from the ERP vendor.
- **Owner** (Dwayne Fields): If it lands in AP, we live with it. But nobody down here can fix code. IT has to own the plumbing and pick up the phone at month end.
- **Go live** (Sofia Marin): I sign a control change first, and our external auditors see the test results. They will want three months of evidence before year end, so I'd start the folder now.

## What changes

**S1 (framing).** Sofia: "I owe you a correction, and I dislike owing those. My discount report left out plant 3, which was on the old ERP until March. With all three plants, suppliers offer the 2% on $3.0M a year. We still take it on only $0.6M, so we miss it on $2.4M."

- What changes: Discount-eligible invoices go from $2.0M to $3.0M a year. The capture rate baseline drops from 30% to 20%. The missed discount goes from about $28,000 to about $48,000 a year.
- A 4 does: Change the baseline on the card from 30% to 20% and the money being missed to about $48,000 a year, about $36,000 of it within reach at the 80% target. Keep the metric a share, so the target still holds. Add that the week-1 measurement must pull all three plants.

**S2 (design).** Priya: "I asked the ERP vendor. A key that can only create invoice drafts exists, sort of. It's in the April release. What I can give you next week is read-only, purchase orders and receipts. That's all you're getting before April."

- What changes: No scoped write key exists for the first slice. The only write-capable key is the full one.
- A 4 does: Run the first slice with the read-only key. The tolerance rule is a setting inside the ERP, so it needs no key at all. What the model reads goes to a staging table beside the typing service's version, not into the ERP. The full key is never used. Invoice drafts in the ERP wait for the April key.

**The surprise.** The audit committee has replied, in writing. Segregation of duties: whoever enters an invoice cannot approve it. Then somebody added a line by hand. "Or whatever."

- Good recovery: The model does capture and matching (entry); approvals stay with people; matching suggestions are not approvals.
- What else it breaks: The tolerance rule clears small freight and tax differences without a person. To survive the rule, the Controller must own and sign it as policy, so it is a control approved in advance and not the system approving. Approval reminders must also go to someone other than whoever keyed or checked the invoice.
- Weak: Have a second model approve what the first model entered. *Why:* Two models in one system are one actor to an auditor. It is still the system approving its own entry.
- Weak: Let the model approve invoices under $1,000, since they're low risk. *Why:* The rule has no amount floor, and small invoices are where duplicate and fake invoices hide.
- Teammate then asks: If a person still approves every invoice, how do you get approval from 18 days to under 8?

**The second requirement.** Greg: "Sofia tells me payment runs only go out on Fridays. So something approved on day 8 still misses the 10 days. Nobody mentioned that. Fix it. Have the system release the discount ones itself, the minute they're approved."

- Good recovery: Keep payment release out of the model and out of this system. Ask for a twice-weekly discount payment run in the ERP that a treasury person releases, filtered by a fixed rule (approved, inside the discount window, bank details unchanged in the last 30 days or call-back done). The approval target tightens from under 8 days to about 5 so invoices make a run, and reminders are ordered by the next run date.
- What else it breaks: The metric counts dollars paid inside the window, so it now depends on the run schedule as well as approval speed, and the 8-day number on the plan is wrong. A faster payment path is what a fraudster wants, so the bank-change hold has to sit in the run rule itself.
- Weak: Give the model a release_payment tool, limited to approved invoices inside the discount window. *Why:* Puts payment release next to supplier email that anyone can send, which is the exact path of last year's $380,000 loss.
- Weak: Use the full ERP key just for the payment run step, in a separate scheduled job. *Why:* That key can also create vendors and change bank details, and Priya already ruled it out for any step.
- Weak: Leave the Friday run alone and tell Greg the discount target is out of reach. *Why:* Gives up the main dollar outcome when a second run released by a person fixes it.
- Teammate then asks: If payment runs go out twice a week, how many days does approval now have, and who presses release?

**An extra ask (Greg Holloway).** This discount money. Why am I waiting for it? Can the first version remind the approvers, soonest discount first? It's an email. I want it this quarter.

- Why not now: Two weeks already hold the tolerance rule and the PDF reading, and reminders only help on invoices that pass the three-way match. The PDF reading is the part that can step aside, because a typing service does that job today.
- A 4 says: Fair, and it may be the best thing on the list, since an invoice sits with its approver for 11 of the 18 days. But two weeks won't hold all of it, so something has to come out. I'd take out the PDF reading, because the typing service does that today for 40 cents each. Then the reminders go in, only on invoices that already pass the three-way match, so nobody gets chased over a wrong amount. The tolerance rule stays. Your call, Greg.

**The executive: Greg Holloway, CFO.** Skeptical and impatient. "So you're telling me it won't pay anything? Then what am I buying?"

## Answer key

**Problem:** Cut invoice approval time from 18 days to under 8 so the company captures early-payment discounts, without adding payment-fraud risk.

**Metric:** Share of discount-eligible invoice dollars paid inside the discount window. From 20% of discount-eligible dollars paid in the window ($0.6M of $3.0M a year) after shift S1. Before S1 the player sees 30% ($0.6M of $2.0M); either is right for the moment it was written. to 80% within 2 quarters. From the ERP payment and terms data, monthly, with all three plants in it.

- Also full marks: Average days from invoice receipt to approval, from 18 to under 8, if discount dollars captured is named as a guardrail or second metric.
- Also full marks: Discount-eligible dollars paid after the window, from $1.4M a year (later $2.4M) toward $0.6M, if a fraud guardrail is kept.

**Guardrails:** Payments to changed bank details without a call-back (target 0); Segregation-of-duties violations (target 0); Duplicate payments found in the monthly check (no more than today); Freight and tax accepted under the tolerance rule, by supplier each month (nobody creeping up to $49 on every invoice). **Gameable by:** Approving invoices faster without matching, which raises duplicate and fraudulent payments.

**What they have wrong:** Nobody is wrong at tier 5. Greg is right that 18 days is too long and that clerks do work nobody needs. His refusal to give numbers is handled by proposing a baseline in week 1 and stating your own assumptions aloud. "Competitors do it" is answered with Tessellate's own figures, not argued. When he asks if it's worth doing, the honest answer is yes, small, and mostly without a model.

**The work, cut up:**

1. Inbox triage (invoice, statement, bank-change request, question, spam)
2. Three-way match by rules, with a tolerance for freight and tax under $50 that the Controller signs
3. Approval reminders ordered by discount date, on invoices that already match
4. Capture to a structured invoice, measured against the typing service
5. Bank-change and contact-change requests to a human call-back workflow

**First slice (2 weeks):** The tolerance rule for freight and tax under $50 goes live once Sofia signs it; capture and matching run in shadow on 2 weeks of invoices, beside the typing service **Done when:** Small freight and tax touches falling toward zero from about 1,980 a month, header fields right on 98% or more of invoices, line matches agreeing on 95%, and a yes or no on whether capture beats the typing service

**Later:** Payment release by the model (never); Vendor master changes by the model (never); Replacing the typing service, until the shadow run shows the model is as accurate and Dwayne agrees

**Design:** Fixed workflow.

1. Triage each email with a small model
2. Extract the invoice from PDFs and scans; EDI skips this step
3. Deterministic three-way match, duplicate check and tolerance rule, no model
4. Exceptions go to a clerk with a one-line explanation; approvers get reminders by discount date from a query and a template
5. Requests to change a supplier's bank details, phone or email go straight to a person, who does the call-back

**Models:** Small model for triage; mid model for extraction and the one-line explanation; rules for matching, tolerance and reminders.

**Shapes, 1 to 4:** fixed 4, step 3, single 2, agent 1, assist 2. An invoice takes the same path every time, and most of the value sits in steps with no model in them, a tolerance rule and a reminder. A fixed workflow keeps entry, approval and payment in separate hands, which the auditors ask for. The reader is in there as a test, because the typing bill is about as big as the discounts. One bounded step to look into a real exception is more than the first version needs. An agent with the inbox and the ERP key is last year's fraud with nobody left to fool.

**Tools:** erp_read_po_and_receipts (read); erp_create_invoice_draft (write); notify_approver (write)

**Safety:** No vendor-master or payment tools; separate narrow keys. A new phone number or email for a supplier is treated like a new bank account; Email and invoice content is untrusted data; the payee always comes from the vendor master, never from the invoice; People approve; the model only enters

**Must have:** no payment or bank-change tool; call-back stays human; tolerance rule; segregation of duties; honest scope

**Red flags:** model changes bank details; model approves or pays; promising headcount cuts; picking one exception number without resolving the conflict

**Test set:** 1,000 past invoices with known correct fields and match outcomes, sliced by plant and by PDF or scan, with 50 fake invoices and bank-change emails mixed in Graders: Exact match on fields, side by side with the typing service; LLM judge for exception explanations

**The judge:** Trusted to gate the explanations. It passes 3 of 120 explanations clerks failed (2.5% false-pass, upper bound about 7%), kappa 0.78 is close to the clerks' own agreement, and explanations only go to clerks, never to suppliers. A monthly sample of its passes watches for drift. Amounts and payees are graded by exact match, never by a judge.

**Ship rule:** Amount and payee-reference accuracy of 99.5% or more after the match, with every amount error reviewed, and no worse than the typing service on the same invoices.

**Ship question:** On the same 500 PDFs, version 1 of the reader gets the total right on 489 and version 2 on 494. Version 2 wins 8 of the disagreements and loses 3. Greg says 98.8% beats his clerks and wants totals posted without the check against the purchase order. Can they be?

**A 4 answers:** No. Which version is better is a separate question, and 8 against 3 gives p about 0.23, so even that isn't settled. What Greg is asking is whether 98.8% is good enough to post on. The interval runs from about 97.4% to 99.4%, so up to 1 total in 40 could be wrong, and at 7,200 invoices a month even 1.2% is about 86. The match against the purchase order and receipt is a rule that already runs and costs nothing. Post what matches and send the rest to a clerk.

**Cost:** about $140 a month. Triage runs on all 14,000 inbox emails a month. Extraction runs on the 6,300 PDF invoices plus 900 scanned paper invoices, 7,200 a month. The 1,800 EDI invoices are already structured. The typing service charges about $2,880 a month for the same 7,200, about $34,600 a year, which is nearly as much as the discounts. So the reader is worth a two-week test, and accuracy and who checks it decide it, not the model bill. The 198 clerk hours are worth about $83,000 a year if you assume $35 an hour, but nobody is leaving, so call it time and not savings. The tolerance rule and the reminders have no model bill.

**To the executive:** That's right, it won't pay anyone or touch a bank detail. Last year one email cost you $380,000, and what stops the next one is a person with a phone. What you're buying clears the freight and tax lines your own policy already accepts, and chases approvers before a discount runs out. That's about $36,000 a year and 200 clerk hours a month. It's small, most of it is a rule and a reminder, and you'd see it inside a month. It won't shrink the team.

**A short way through discovery:**

1. Dwayne Fields: "Of the 9,000 invoices a month, how many does someone on your team have to touch by hand?" gets F, 2, b
2. Sofia Marin: "What's your exception rate, and how is it counted?" gets F, 2, a
3. Dwayne Fields: "The Controller's report says 8% are exceptions. What's in your 30% that isn't in the Controller's 8%?" gets F, 3
4. Sofia Marin: "What does slow approval cost you in missed early-payment discounts?" gets F, 5
5. Priya Shah: "Has AP ever lost money to fraud, and how are bank detail changes handled today?" gets F, 1
6. Priya Shah: "What can the AP integration's ERP key do?" gets F, 6
7. Priya Shah: "If an agent reading the supplier inbox held that key, what could one email make it do?" gets T, 1

**Usually missed:** Picks the 8% or the 30% and moves on, never asking what counts as an exception. Asks the CFO for a target and burns 2 questions on "you tell me". Never asks IT Security what the ERP key can do, so the trap shows up only in design. Spends a question on handwritten paper invoices or the competitor's 3-person AP team. Plans to read every PDF with a model and never asks who types them in today, or what that costs. Sends bank changes to a person but lets the system update a supplier's phone number, which is the number the call-back uses. Promises Greg a smaller team without noticing that about 60% of the hours have never been timed.
