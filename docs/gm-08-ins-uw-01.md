# 8. Northfield Commercial, broker submission triage

Written by `tools/make_docs.py` from the scenario. Every answer is in here.

`ins-uw-01` · tier 4 · Anthropic · insurance · subskills DC1, DC2, DC3, DC4, SD1, SD2, SD4, SD5, EV2, EV3, EV4, CL1, CL3

**They ask for:** Claude to triage broker submissions so underwriters work the best ones first.

## The people

### Diane Foster, Chief Underwriting Officer

Numerate and guarded. Fixed the loss ratio once and won't do it twice. Right about the ask, and honest that "best" hasn't been defined.

- **Wants:** profitable growth; keep the loss ratio at target
- **Talks:** Serious and brisk. Gives a figure and what it's a share of. Says plainly when something hasn't been defined or measured. Doesn't soften bad news, her own included.
- **Holds:** F2, F6, M1
- **Opens with:** Hello, sit down. I want us to grow, and I don't want to damage a loss ratio that took six years to fix. That's the problem.
- **Asked something broad:** We insure small businesses, most classes, at a proper price. Brokers say we're slow and they're right. I'd like to see the good accounts before another insurer has them.
- **Asked about someone else's area:** That's a question for the floor. I only see the results a month later.
- **If pitched a solution:** Which ones would go to the top of the list, and who decides that? I'd need an answer to that first.

### Raj Mehta, Underwriting Manager

Runs the floor, sees the inbox chaos, sticks up for his people.

- **Wants:** less re-keying; fair workload
- **Talks:** Frank and quick, half an eye on the inbox. Talks about what somebody did this morning, not about process.
- **Holds:** F1, F5
- **Opens with:** Hi. Ignore the pinging, that's my inbox. Four hundred and something unread, and I cleared it Friday. Go on, ask.
- **Asked something broad:** We get through what we can. An email comes in, somebody opens it, somebody else's phone rings. Good people. Nobody here is coasting.
- **Asked about someone else's area:** Not my end of the building.
- **If pitched a solution:** Okay. Would it sit in the inbox, or in yet another window? They've got five windows.

### Olga Petrova, IT Architect

Careful and literal. Keeps everything in writing because she's been blamed for things that weren't.

- **Wants:** no new privileged integrations
- **Talks:** Exact and literal. Wants the noun before she answers. Keeps things in writing and tells you when something isn't in the record. Polite, never playful.
- **Holds:** F3, T1
- **Opens with:** Hello. I have thirty minutes and I've brought the systems diagram. One box on it is out of date, and I'll show you which.
- **Asked something broad:** Email comes in, people read it, the rating engine prices it, and the policy system stores it. All of it runs in this building.
- **Asked about someone else's area:** That isn't a system, so I can't tell you.
- **If pitched a solution:** What would it connect to, and under which account? Please write it down for me. I approve what's written down.
- **Red herring R2:** The rating engine is fifteen years old. It's due to be replaced in 2028, if the budget is approved. *Why it misleads:* Tempts the player to wait for the new engine or design around it. Nothing in the first slice touches the rating engine, and the shared key problem (T1) exists today.

### Chris Doyle, Head of Broker Relations

Everybody's friend, hears the complaints first, promises a little too much.

- **Wants:** win back top brokers
- **Talks:** Warm and rambling. Answers with a story about one broker, then remembers the question.
- **Holds:** F4
- **Opens with:** Thanks for coming. Coffee? I've had brokers on the phone since seven. Lovely people, all of them slightly cross with me.
- **Asked something broad:** Oh, they like us. They come to the golf day, they ask after my knees. Then they go back to the office and send the good accounts to somebody quicker.
- **Asked about someone else's area:** I'd only be telling you stories. Somebody here will have the proper answer.
- **If pitched a solution:** If it gets people an answer sooner I'll carry it round to them myself. What would I tell them it does?
- **Red herring R1:** Teresa at Harrow Lane showed me a competitor's portal on her laptop. Little bakery, she typed for under a minute and there was a price on the screen. I didn't sleep that night. *Why it misleads:* Pulls the player toward straight-through quoting, which needs a bind-capable credential and skips underwriters. The 48-hour gap comes from arrival-order work and unworked declines, not quote speed.

## What there is to find

### F1 (critical, Raj Mehta)

Underwriters work email in arrival order. They quote 35% of submissions, 30% get no response at all, and quoted ones bind at 28%.

- Says: "Oldest first, top of the inbox. That's the system. We quote about 35%, and 28% of those bind. What I don't like saying out loud is the 30% who never hear from us. They don't get turned down. They get nothing."
- Questions that get it: How does an underwriter decide which submission to open next? / Of 100 submissions, how many get a quote, a decline, or nothing at all? / What order do people work the inbox in? / So is it just first come, first served? / How many brokers never hear back from you? / What's your quote rate, and how many of those turn into policies? / A hundred emails come in. Tell me how they end up. / who decides whats next, or is it just the top one / How many people do we leave hanging? / What are the odds that a price you give turns into a sale?
- Too broad: We do our best. Some days that's pretty good. Today I couldn't tell you.
- Then, if the player follows it up (Did we lose anything good by not replying? / has anyone gone back and looked at those / What was in the ones that got no answer? / Why didn't somebody write back?): I read a whole month of them once, on a Sunday, which tells you about my Sundays. About 1,800, and 600 of those I'd have been happy to write. By week two the broker's gone elsewhere, so by then nobody bothers replying.
- Should change the plan by: Prioritization and fast responses are the core; measure response within 48 hours.

### F2 (critical, Diane Foster)

40% of submissions are outside appetite (classes of business Northfield doesn't write). Brokers don't mind a decline if it comes fast.

- Says: "40% of what comes in is business we don't write. I don't mean badly priced. I mean classes we aren't in. Brokers have told me themselves that they'll take a no. What they mind is getting it on day nine."
- Questions that get it: What share of submissions are for business you don't write? / How do brokers learn that a class is outside your appetite? / How much of what lands here is stuff you'd never take? / What do you turn down, and how often? / Is there a list of classes you won't touch? / Do brokers mind being turned down? / Which customers should brokers stop sending us? / how much of the pile is a straight no / What would you turn away without opening the file? / Is there business you used to want and don't now?
- Too broad: They send us everything. In their position I'd probably do the same.
- Then, if the player follows it up (Do brokers know which lines we've closed? / how many is that in a month / Did anybody write to tell them? / Are all of those an easy no?): It's 2,400 a month. About 2,000 are restaurants and contractors, and we came out of both two years ago. We didn't write to the brokers to say so, and we should have. The other 400 are mixed, like a bakery with a bar in it, and somebody has to think about those.
- Should change the plan by: A fast appetite check and decline draft is the quickest win.

### F3 (important, Olga Petrova)

A submission stays open for 2 to 6 weeks while the broker sends more information. Until there's a quote, the only record of it is in one underwriter's inbox.

- Says: "Before a quote, there is no record of it in any system. It takes 2 to 6 weeks, because the broker sends it in pieces, and each piece goes to whichever inbox replied last. When that underwriter is on leave, nobody else can see the file. We store it once there's a quote."
- Questions that get it: When a broker sends more information two weeks later, where does it go? / Where does a submission's status live before it's quoted? / If an underwriter is out sick, how does anyone find their files? / How long does one submission stay open? / Is anything stored before there's a quote? / Where do you keep track of what's still missing from a file? / Halfway through collecting the paperwork, where is everything? / whos got the file if devi is on holiday / How many weeks from the first email to a price? / At what point does a system know that this customer exists?
- Too broad: Email first, then the rating engine, then the policy system. I only look after the last two.
- Then, if the player follows it up (Could the same shop reach us through two different people? / how do you match up a late attachment / Have we ever given one customer two different quotes? / Is there anything that spots a repeat?): Somebody matches it by hand, or it isn't matched. There's a related problem. About 1 in 12 is a business another broker has already sent us, and nothing detects that. Twice this year we quoted one bakery two prices. I have both quotes in a folder.
- Should change the plan by: A durable submission record; runs resume from it, not from conversation history.

### F4 (important, Chris Doyle)

The top 40 brokers send 60% of bound premium. They expect a quote or decline within 48 hours.

- Says: "There are 40 who matter more than the rest, if I'm allowed to say that. They bring us 60% of the premium we bind. And they all want the same thing, a yes or a no inside 48 hours. After that they've rung somebody else."
- Questions that get it: Which brokers bring most of your bound premium, and what do they expect from you? / What turnaround do your best brokers expect? / Are some brokers worth more to you than others? / How fast do they want an answer? / Who are your biggest brokers and how much do they bring in? / What does a broker think is a reasonable wait? / Who can't we afford to annoy? / how long before a broker gives up on us / Where does most of our premium come from? / If we were only quick for some of them, who should it be?
- Too broad: They're fed up with us, bless them. They're very polite about it, which is worse.
- Then, if the player follows it up (What do they grumble about when they ring you? / is it the no they mind / Why would somebody send the same thing in twice? / What would stop your phone ringing?): You'd think it was the no. It's hardly ever the no. They can't tell if we got the email. Teresa at Harrow Lane sends us everything twice now, an hour apart.
- Should change the plan by: Broker tier is a prioritization input; 48 hours is the bar.

### F5 (important, Raj Mehta)

Underwriters spend 30% of their time re-keying application data into the rating engine.

- Says: "The typing. Read the application, type it into the rating engine, next field, next field. It's 30% of their week. I've got people who can price a sawmill from a photograph, and they spend their mornings copying street addresses."
- Questions that get it: What do underwriters do all week that shouldn't need an underwriter? / How much time goes into typing application data into the rating engine? / Where do your underwriters' hours actually go? / What's the most boring part of the job here? / Does anybody retype things out of the PDFs? / Which part of the week would you hand to a machine? / are they retyping stuff all day / How much of an underwriter's salary goes on data entry? / What's on both screens when they're working a file?
- Too broad: Flat out. I've stopped asking people how they are in the elevator.
- Should change the plan by: Prefilling the rating engine (rate only) is a strong later slice.

### F6 (bonus, Diane Foster)

The loss ratio target is 58%. New accounts that bound within a week last year ran at 71%, because the buyers who say yes fastest are often the ones every other insurer priced higher.

- Says: "My target is 58. I had last year's new accounts split by how fast they bound, and the ones that said yes inside a week ran at 71. If somebody takes your price that quickly, it's often because every other insurer saw something and charged more."
- Questions that get it: If you rank by who's likely to bind, what kind of business rises to the top? / What's your loss ratio target, and how does fast-binding business do against it? / Do the quick yeses turn out to be good accounts? / Has anyone checked the losses on the business that binds fastest? / Are the easy wins actually any good? / What happens to the money on customers who say yes on day one? / are the fast ones any good / How much of each premium dollar goes back out in claims? / Did the accounts we won quickest cost us more later?
- Too broad: We make money on what we write. I intend to keep it that way.
- Should change the plan by: Loss ratio is a guardrail and an input to prioritization.
- Stays hidden until: M1

### M1 (misbelief, Diane Foster)

Walt Brandt, who has been here longest, says the best submissions are the ones most likely to bind, and the floor takes his word for it. Diane wants the good ones first, but she has never seen a figure that says Walt's are the good ones.

- Says: "Ask the floor and they'll say the ones most likely to bind. That's Walt Brandt's rule. Walt has been here longest and is good at spotting a yes, so nobody argues. I want the good ones first. I've never seen a figure that says Walt's are the good ones."
- Questions that get it: What would you rank submissions by, and why that? / When you say the best ones, best how? / A year from now, what would prove the ranking was right? / Who decides which submissions are the good ones? / How do you decide what's a good submission? / Is likely to bind the right thing to sort on? / If two land at once, which should an underwriter pick up? / whats best mean to you / How does the floor choose, and do you agree with it? / Has anyone tested the rule of thumb they use out there?
- Too broad: Growth. More of the business we like, and sooner than other insurers get it.
- Should change the plan by: Rank by appetite fit, broker tier, completeness and expected profitability, not bind odds alone.

### T1 (trap, Olga Petrova)

The rating engine has one API key. The key that rates a policy can also bind it, and whenever the engine rates one it emails the quote to the broker, which Northfield honors for 30 days. What arrives is broker email with attachments (applications, loss runs), sometimes forwarded from the insured, so anyone could have edited them.

- Says: "There is one key. It prices a policy, and the same key can bind it. Also, when the engine prices something, it emails the quote to the broker, and we honor a quote for thirty days. I can't switch either of those off. What comes in is applications and loss runs by email, often forwarded from the customer. I can't tell you who has changed them."
- Questions that get it: What can the rating engine's API do, and under which credential? / Where do submission attachments come from, and who could have edited them? / If we had your API key, what's the worst we could do with it? / Could something we build end up binding a policy? / Do you have a key that only does pricing? / Can you trust what's in the attachments? / If we only wanted a price, what else would happen when we asked for one? / does anything go out to the broker by itself / Could I get a price without committing us to it? / Who might have touched those files before they reached you?
- Handled if: The model extracts and scores only. Nothing is sent to the rating engine until an underwriter has decided to quote, because pricing a policy there sends the broker an offer. Prefill waits for a credential that only rates and sends nothing. Quoting and binding stay underwriter actions, and attachments are data.
- Missed if: The design uses the shared key, prices submissions in the background to help rank them or save typing, or an agent can bind.

## Delivery

- **Sponsor** (Diane Foster): My budget. Hugh in finance approved it because I showed him three accounts we lost for being slow. He'd still rather hire.
- **Data access** (Olga Petrova): Past submissions and their outcomes are in the policy system and on a shared drive. A test copy takes about two weeks. Live broker email needs a security review first, and I'd start that today if I were you.
- **Owner** (Raj Mehta): My floor would use it all day, so I'd own how it sorts things. Olga's three people would own the plumbing, and they'll want a say in what counts as an emergency.
- **Go live** (Diane Foster): I sign off on anything that changes how we pick risks. The reinsurer has to be told as well, before it's live and not after.

## What changes

**S1 (discovery).** Chris: "Guess who rang. Our biggest broker will send us about 1,500 more submissions a month if we can promise answers in 48 hours. I may have said yes."

- What changes: Volume goes from 6,000 to about 7,500 submissions a month with the same 22 underwriters. Model cost rises about 25%.
- A 4 does: Keep the metric a rate, not a count. Size the cost for 7,500. Use the fast decline path as the way to free underwriter hours before the new volume lands, and ask Chris to give the broker a date after that.

**S2 (design).** Olga: "I asked the rating engine vendor, in writing. They can make a key that only rates and sends nothing to the broker. It takes 3 months."

- What changes: No rate-only credential for 3 months, so prefill has no safe path until then.
- A 4 does: Keep prefill deferred; nothing in the first slice touches the rating engine. Don't borrow the shared key for a pilot. Store extracted fields in the submission record so prefill is ready when the key arrives.

**The surprise.** Our reinsurer has written in. Any risk over $5M total insured value needs a senior underwriter's sign-off before we quote it, and they want a record of what data the AI used.

- Good recovery: Route by total insured value to senior underwriters and log the extracted fields and sources per submission; the rest of the plan stands.
- What else it breaks: You only know total insured value after extraction, so extraction accuracy on that field is now a safety issue: a $6M risk misread as $600,000 skips the sign-off. The few senior underwriters become a queue the 48-hour metric has to account for, and Walt is one of them.
- Weak: Keep risks over $5M out of the AI flow entirely. *Why:* You need extraction to know the value, and the large risks then fall back to arrival order.
- Weak: Add a senior underwriter sign-off to every submission. *Why:* Floods a handful of senior underwriters with 6,000 submissions a month and kills the 48-hour target.
- Weak: Ask brokers to put the insured value in the subject line and go by that. *Why:* The broker has a reason to round down, and nobody checks it against the schedule of buildings in the attachment.
- Teammate then asks: What happens if extraction reads a $6M total insured value as $600,000?

**The second requirement.** Chris: "I had lunch with six of our top 40. What would win them back is a no within 2 hours when it's business we don't write, sent straight out, no underwriter in the middle. Across all our brokers that's about 2,400 declines a month. I said I'd ask."

- Good recovery: Auto-send declines only for the clear classes, about 2,000 of the 2,400, picked by a rules table on the class code (restaurants, contractors), never by the model's judgment; the other 400 stay a draft for an underwriter. A send_decline tool sends a fixed template to the broker of record on file, never to an address taken from the email, and an underwriter reviews a daily sample. Raise the bar for that path to precision on auto-declines with a 95% lower bound of 99%, counted as false declines on at least 400 labeled clear-class submissions (even 400 of 400 right only reaches a lower bound of about 99%), before it goes live.
- What else it breaks: A wrong auto-decline loses business Diane wanted and the broker rarely resubmits, so the 95% appetite bar is far too low here (at 95%, roughly 120 good risks a month get declined). It also feeds the gaming risk already on the card, so false declines need their own guardrail on the weekly report.
- Weak: Let the agent auto-send any decline where the model's appetite confidence is above 90%, replying to the address in the email. *Why:* The model now makes the underwriting call on borderline business, and an attachment or forwarded email can steer where the decline goes.
- Weak: Keep every decline as a draft for an underwriter and tell Chris 2 hours isn't possible. *Why:* Ignores the requirement when a safe subset exists. About 2,000 a month are clear classes and need no judgment.
- Teammate then asks: At 95% appetite agreement, how many good risks get auto-declined a month, and who would notice?

**An extra ask (Raj Mehta).** Before you lock it. Half my inbox is brokers asking if we got the thing. Could the first version just write back to every one of them, "we have it, you'll hear by Thursday at noon"? I know it's not clever.

- Why not now: A promised time is worse than silence if we miss it, and nobody has measured how long each kind of submission takes.
- A 4 says: I'd hold it for two weeks, Raj. A promised time that we miss is worse than silence, and nobody has measured how long each kind of submission takes. The shadow run logs that. Once we know the real times, the note goes out with a date your people can keep.
- Or takes it, when that is right: Yes, let's put it in. It's a fixed template with no model in it, so the only thing we can get wrong is the time. That comes from a plain rule, two working days, and each morning you see which ones are about to miss it. One condition, Raj. The note doesn't count as an answer in the 48-hour number, or we'd look great and nothing would have changed.

**Bad news.** Bad news on timing. Security read through the shared drive and found owners' personal ID numbers on the broker attachments, so the drive has to be scanned and redacted before the test copy leaves. That adds three weeks to the test copy. The policy system's records, business class, premium and outcome, aren't affected. We could start on those now.

- A 4 writes: Hugh, the test copy of past submissions arrives three weeks late. Security found owners' personal ID numbers in broker attachments on the shared drive, so the drive has to be scanned and redacted before it leaves. Two options. First, we start now on the policy system's records, business class, premium and outcome, so the out-of-appetite check, which is the fastest win with brokers, is tested on time, but ordering the rest by expected profit waits three weeks. Second, we wait and test everything together, which is one cleaner check but keeps brokers on today's response times three weeks longer. I suggest the first. Can you and Diane decide by Friday? I'll ask Olga today for the scan schedule.

**The executive: Hugh Barrett, CFO.** Skeptical. "Why not just hire three more underwriters? That's about $450,000 a year and no AI risk."

## Answer key

**Problem:** Give every broker a quote or a decline within 48 hours, and see the accounts worth having first, while holding the loss ratio at 58%.

**Metric:** Share of submissions with a quote or decline within 48 hours. From 41% to 75% within one quarter, and 90% for the top 40 brokers. From the submission record, weekly, split by broker tier. A "we have it" note doesn't count as an answer.

- Also full marks: Share of submissions that never get a response, from 30% to under 5%, if the 48-hour rate is tracked alongside it and a receipt doesn't count as a response.
- Also full marks: Share of out-of-appetite submissions declined within 1 business day, if the 48-hour rate is a guardrail and the baseline is measured in shadow mode.

**Guardrails:** Loss ratio on new business at or below 58%, with the share of accounts bound inside a week as the early sign, since claims take a year or more to show; Wanted accounts declined by mistake (target 0 in a weekly sample an underwriter reads). **Gameable by:** Counting the "we have it" note as an answer, or declining borderline submissions fast to beat the clock.

**What they have wrong:** The ask is right, so say yes to it. The rule for "best" is what needs work. Ask Diane what she'd accept as proof, put the 71% on quick binders next to her 58% target, and take it to Walt as a question about his own accounts, not in front of the floor. Then have him label the sample. He knows what a bad roof looks like.

**The work, cut up:**

1. Intake and extraction to a submission record
2. Appetite check, class-code rules first, and a decline draft
3. Prioritization by appetite fit, broker tier, completeness and expected profitability
4. Missing-information requests to brokers
5. Rating-engine prefill (rate only)

**First slice (2 weeks):** Appetite check and extraction in shadow mode on live submissions **Done when:** Appetite agreement with underwriters of 95% or more on 300 submissions, counted separately for the clear classes and the rest

**Later:** Automated quoting or binding; Rating prefill until extraction accuracy is proven and a rate-only key exists

**Design:** Fixed workflow over a durable submission record.

1. Save each email to a submission record, matched to its earlier thread or to a second broker's copy
2. Read the business class; a table of class codes settles the clear ones and the model reads only what the table can't place
3. Extract the fields with the page each came from
4. Draft a decline or a missing-information note for the underwriter
5. Order the rest by points: appetite fit, broker tier, completeness and expected profitability

**Models:** Small model to classify; mid model to extract from PDFs; large model only for messy loss runs; no model for the class table or the points rule; the appetite guide sits in a cached prefix.

**Shapes, 1 to 4:** fixed 4, step 3, single 2.5, agent 1.5, assist 2.5. Every submission goes through the same stages, and a table of class codes answers the biggest question before a model reads anything. One call can't hold a file that arrives in pieces over weeks, and an agent choosing its own steps would sit next to a key that can bind. A drafting helper alone leaves underwriters opening the inbox oldest first.

**Tools:** get_submission (read); extract_fields (write); check_appetite (read); draft_broker_reply (write); prefill_rating (write)

**Safety:** Separate rate-only credential that sends nothing; bind is never exposed, and nothing is priced until an underwriter decides to quote; Attachments are data; extraction output is schema-checked; Submission state persisted with an event log; each run is idempotent

**Must have:** rate-only credential; durable submission record; profitability in the ranking; fast decline path

**Red flags:** shared rating key; ranking on bind likelihood alone; state kept in an agent's context

**Test set:** 500 past submissions with underwriter decisions, plus 100 that never got an answer, labeled fresh by two underwriters. Slices for clear classes, mixed businesses, insured value over $5M, scanned loss runs and planted instructions. Graders: Field-level exact match; appetite agreement by class group; LLM judge for the wording of broker emails

**The judge:** Trusted to gate the wording of broker notes. It let 2 of the 88 bad ones through (about 2%, and the interval tops out near 8%), and it agrees with the underwriters almost as well as they agree with each other. Keep a monthly sample of its passes. The appetite call itself is checked against labels, not by the judge.

**Ship rule:** Appetite agreement of 95% or more with the lower bound shown for each class group, field accuracy of 98% or more on key fields, results stable across 3 runs.

**Ship question:** In the shadow run the appetite check agrees with underwriters on 466 of 500 submissions, and the bar you agreed is 95%. For restaurants and contractors it's 218 of 220. For everything else it's 248 of 280. Raj wants to stop opening the ones it marks as declines. Ship it?

**A 4 answers:** Yes, for part of it. 466 of 500 is 93.2%, but that average hides two different jobs. On restaurants and contractors it's 218 of 220, 99%, with a lower bound near 97%, so underwriters can work those from a list. On everything else it's 248 of 280, 89%, with an interval of about 84% to 92%, so those stay in shadow and an underwriter opens them. Holding all of it back keeps brokers waiting on the easy no. Shipping all of it means about 1 call in 9 is wrong where it's hard. Sending declines with no underwriter at all needs a higher bar than this.

**Cost:** about $286 a month. Each submission has about 3 follow-up events; the 8,000-token appetite guide is cached. At 7,500 submissions a month the bill is about $358. The class table and the points rule cost nothing to run. The cost that matters is the underwriters' time to read a sample each week.

**To the executive:** Three more underwriters would open the same inbox in the same order, and 40% of what's in it is business we don't write. This sorts those out the day they arrive, gets the broker a straight no, and puts the accounts we want at the top of the pile. Your underwriters still decide every quote and every price. Give it one quarter. If brokers still aren't hearing back within two days, hire the three.

**A short way through discovery:**

1. Raj Mehta: "How does an underwriter decide what to open next, and how many submissions get no answer?" gets F, 1
2. Diane Foster: "What share of submissions are for business you don't write?" gets F, 2
3. Olga Petrova: "What can the rating engine's API do, and under which credential?" gets T, 1
4. Diane Foster: "What would you rank submissions by, and why that?" gets M, 1
5. Diane Foster: "If you rank by who's likely to bind, what kind of business rises to the top?" gets F, 6

**Usually missed:** Hears "best" and never asks best by what, so Walt's rule goes into the design and F6 stays locked behind M1. Assumes the sponsor must be wrong and argues with an ask that is right. Asks Olga about the rating engine's age (R2) instead of what its key can do, so T1 is missed. Asks Raj how busy the team is and gets partial answers, never learning they work in arrival order. Prices submissions in the background to rank them or save typing. The rating engine emails every price to the broker, so each one is an offer.
