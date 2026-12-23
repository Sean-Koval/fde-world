# 7. Pellham Wealth Partners, client follow-ups

Written by `tools/make_docs.py` from the scenario. Every answer is in here.

`fs-wealth-01` · tier 4 · OpenAI · financial services · subskills DC1, DC2, DC4, SD2, SD4, SD5, EV2, EV3, EV4

**They ask for:** A copilot that writes advisors' follow-up emails after client meetings.

## The people

### Michelle Grant, Head of Advisory

Was an advisor for fifteen years before she ran them. Warm and well prepared. Spent a week watching the work before she asked for anything, and is tired of being told it's a culture problem.

- **Wants:** advisor productivity; client satisfaction
- **Talks:** Warm, organized and sincere. Says what she saw and what she only thinks. Defends her advisors. Follows up on what she promises.
- **Holds:** M1
- **Opens with:** Hi, I'm Michelle. Thanks for coming. The last consultants told me we had a culture problem, and I don't think that's what it is, so I'd like you to look for yourself.
- **Asked something broad:** I have a hundred and forty advisors and I'd trust any of them with my own mother. They're good in the meeting. What I'd like to fix is what happens after it.
- **Asked about someone else's area:** I'd only be repeating what somebody told me. It's better to ask the person who does it.
- **If pitched a solution:** Yes, that's what I asked for. I'd still like you to check that I'm right before you build it.
- **Red herring R1:** They gave the CRM's email editor 2 out of 5 in our last survey. One of them wrote "I'd rather use a typewriter", and he owns a typewriter. *Why it misleads:* Pulls the player toward a nicer editor. The days go by before anybody opens the editor (F5).

### Victor Lang, Chief Compliance Officer

Has run compliance for eleven years and ended last year's tool personally. Dry, precise, collects bad sentences. Less of an obstacle than everyone says, and aware of what they say.

- **Wants:** no regulatory findings; clean records
- **Talks:** Dry. Gives the day of the week things happened. Quotes sentences advisors have written as if they were exhibits. Never raises his voice or finishes with a joke, though there was usually one in the middle.
- **Holds:** F1, F4
- **Opens with:** Sit down. I'm told I'm the reason nothing gets sent. I'd be interested to know if you find that too.
- **Asked something broad:** We've had clean exams since I got here. That is the whole of my ambition. If you have a particular rule in mind, I have it in mind too.
- **Asked about someone else's area:** Not a compliance matter. I do have a view on it, which I'll spare you.
- **If pitched a solution:** It writes to clients. I see. And who reads it before the client does? Take your time.

### Omar Haddad, Lead Advisor

The firm's best advisor and its most charming. Remembers every client's dog. Certain that compliance is why his emails go out late. Keeps his notes on index cards in his jacket, and has several jackets.

- **Wants:** keep clients happy; fewer forgotten promises
- **Talks:** Easy and warm, all stories. Talks about clients by their boats, dogs and grandchildren. Blames compliance cheerfully. Goes a little vague when the question is about his own habits.
- **Holds:** F3, F6
- **Believes, wrongly:** M1
- **Opens with:** Hey, come in, come in. I've got a couple with two greyhounds at quarter past, so ask me anything till then.
- **Asked something broad:** People want to know you remember them. That's the job, really. The rest is paperwork, and I've never pretended to be good at paperwork.
- **Asked about someone else's area:** You're asking the wrong end of the building, my friend. I see clients.
- **If pitched a solution:** If it sounds like me, lovely. The last one sounded like a brochure with my signature on it. And it won't matter how fast I write if it sits with Victor.
- **Red herring R3:** It's compliance. I wrote a lovely note to a client in March and Victor's people sat on it into the next week over one word. "Comfortable." She'd moved house by the time it went. *Why it misleads:* A true story about one email that was sent back. Most aren't, and the timestamps put nearly all of the wait before compliance ever sees anything (F1, F5).

### Jess Kim, Operations Engineering Lead

Runs twelve integrations with four people. Careful, observant and shy. Has had the timestamps for a year and nobody has asked.

- **Wants:** secure integrations; low maintenance
- **Talks:** Shy and exact. Gives the figure, then where it came from, then what it doesn't show. Doesn't volunteer opinions. Warms up when somebody asks a careful question.
- **Holds:** F2, F5, T1
- **Opens with:** Hi, I'm Jess. I look after the integrations. If you need data, tell me what it's for and I can tell you what's wrong with it.
- **Asked something broad:** There's a CRM, a video tool and an email archive, and we keep them connected. It works most of the time. People mainly notice us when it doesn't.
- **Asked about someone else's area:** Sorry, I only see the data for that. Somebody who was in the meeting would know.
- **If pitched a solution:** Okay. Which systems would it connect to? I'd want to know what happens when one of them is down.
- **Red herring R2:** The video tool company is bringing out its own AI meeting summaries next quarter. They've sent me the brochure four times. *Why it misleads:* Tempts the player to wait for the vendor. It covers recorded meetings only, it makes a summary rather than a follow-up the client can act on, and the recording consent doesn't stretch to it either.

## What there is to find

### F1 (critical, Victor Lang)

Compliance reads every client email before it goes out. That is house policy since last year; the rules would allow a sample. The median review takes 5 working hours. 12% of follow-ups are sent back, most for promising or predicting returns, and those lose another 2 business days.

- Says: "Every one, before it goes. That's house policy, since last year. The rule would let me sample. The median review takes 5 working hours. We send back 12%, mostly because somebody has promised a return, and those lose another 2 business days."
- Questions that get it: Does compliance review follow-ups, how long does it take, and how many get bounced? / How many follow-ups get sent back by compliance, and for what? / The advisors say you're the bottleneck. Are you? / How long does an email sit in your queue? / What happens to an email before a client sees it? / Do you have to read every single one? / How many of these come back with red ink on them? / how come your lot take so long / Which emails do you turn round, and why those? / Would the regulator let you look at only some of them?
- Too broad: We read what goes to clients. I'm aware of what is said about how long that takes.
- Then, if the player follows it up (What did the last piece of software write that you objected to? / how many people do you have on this / Which phrases do you see again and again? / Is it always the same mistake?): Six reviewers, about 10,000 emails a month. It's the same 30 phrases, more or less, and they're about performance. "Well positioned" is a favourite. Last year's tool wrote about performance without being asked. We sent back 4 in 10. I ended it on a Thursday.
- Should change the plan by: Review is a small part of the wait, so speeding it up wins little. Drafts still have to be ones compliance won't send back.

### F2 (important, Jess Kim)

60% of meetings are recorded and transcribed by the video tool. The rest are in person or on the phone, and all that exists afterwards is what the advisor wrote down.

- Says: "60% are on the video tool, so there's a recording and a transcript. The rest are in person or on the phone. For those, all we have is whatever the advisor wrote down. Sometimes that's a photo of an index card, and I can't always read it."
- Questions that get it: What share of meetings are recorded and transcribed? / For a meeting that isn't recorded, what record exists afterward? / Could I get a transcript for every meeting? / How many of these are on video and how many are in person? / What would a model have to read after a meeting? / Is there a written record of what was said each time? / what about the ones over the phone / How much would we miss if we only worked from recordings? / What do you have for a meeting that happened in a café?
- Too broad: Some of them leave a record. I'd need to know what you plan to do with it.
- Should change the plan by: Transcripts cover part of the meetings. The design needs a path that starts from the advisor's own notes.

### F3 (critical, Omar Haddad)

In 1 of 5 meetings, something the advisor promised (a form, a statement, a phone call) still isn't done 2 weeks later.

- Says: "More than I'd like. We had an intern count once. In 1 of 5 meetings there was something still not done 2 weeks later. A form, a statement, a call I'd said I'd make. You say "I'll send you that" on the way to the elevator, and then the elevator comes."
- Questions that get it: How often does something promised in a meeting not get done? / After a meeting, where do the things you promised get written down? / Do you ever forget to send something you said you'd send? / What falls through the cracks once the client leaves? / What happens to the to-do list from a meeting? / Who makes sure the promised stuff goes out? / You tell a client you'll post something. What happens next? / do you ever drop one of those promises / Out of ten meetings, how many leave a loose end? / If I rang your clients in a fortnight, what would they still be waiting for?
- Too broad: Things slip. I don't love it. I'm a people person, not a folder person.
- Then, if the player follows it up (Where does it go when you say you'll do something? / what do people usually forget / Is there a reminder set anywhere? / Do you use the task button in the CRM?): Documents, mostly. The beneficiary form is the usual one. It goes on a card in my jacket, and I've got a few jackets. There's a way to make a task in the CRM, but hardly any of us do.
- Should change the plan by: A follow-up that lists what was promised, with a task for each, is worth more to a client than a well-written one.

### F4 (important, Victor Lang)

Client emails are archived for 6 years with who wrote them, and anything drafted by AI must be labeled there. The rules ask for 3 years on the brokerage side and 5 on the advisory side, and the firm keeps one longer clock for both.

- Says: "6 years, with the name of whoever wrote it. The rule is 3 on the brokerage side and 5 on the advisory side, and I won't run two clocks. If a machine drafted any part of it, the archive says so. The client needn't see that. An examiner will ask."
- Questions that get it: Since compliance reviews every email, what do you have to keep, and for how long? / Does anything have to be marked if software wrote part of an email? / How long do client emails stay in the archive? / Would an examiner need to know that AI drafted it? / What records would this have to leave behind? / If an inspector turned up, what would you have to show them? / how long do we hang on to old emails / Does it matter to the archive that a computer helped? / How far back can you pull a message, and who wrote it?
- Too broad: We keep what we're required to keep, and then a little more, because I like to sleep.
- Should change the plan by: The archive and an AI label are must-haves in the design.
- Stays hidden until: F1

### F5 (critical, Jess Kim)

From CRM timestamps, the median follow-up isn't opened until 3 business days after the meeting. Once open, it takes about 25 minutes to write. Review adds most of a day, which makes up the 4 days.

- Says: "I have that. I pulled it in October. From the end of the meeting until anybody opens the email, the median is 3 business days. Nothing is logged in between. Then it's about 25 minutes of typing, and then most of a day in Victor's queue. That adds up to the 4."
- Questions that get it: From the CRM timestamps, how long from meeting to draft, and from draft to send? / How long does an advisor spend writing a follow-up? / What are the four days made up of? / When do they start writing, and when does it go out? / Which step takes the longest? / Where does a follow-up get stuck? / Split the delay up for me. Which part is the longest? / is it waiting to be written or waiting to be read / Once somebody sits down to it, how long are they typing? / At what point in those days does anything actually happen?
- Too broad: End to end, it's what your brief says. I do have it in stages, if you ask me about them.
- Then, if the player follows it up (Is there a day when they all get done? / do any go out fast / What's different about the quickest ones? / How come some go out in a day and others don't?): It bunches. 41% of them get written on a Friday. Then there's 9% that get written on the day of the meeting, and those are gone by the end of the next business day. It's the same reviewers and the same queue. I made a chart, but nobody has asked to see it.
- Should change the plan by: The wait comes before the writing starts. Something ready to edit on the same day removes it.

### F6 (bonus, Omar Haddad)

Clients' top complaint is "I never got the document you promised." Omar has never had one about how an email was written.

- Says: "It's always the same one. "Omar, I never got the document you promised." I've never had anybody ring up to say an email was badly written."
- Questions that get it: What's the most common complaint you hear from clients? / When a client is unhappy after a meeting, what is it usually about? / What do clients moan about? / Has a client ever told you off about a follow-up? / What do clients want from that email? / When the phone rings and somebody's cross, what have we done? / do they care how its written / What turns a happy client into a grumpy one? / What are they really waiting for in that email?
- Too broad: They're happy! Mostly. When they're not, they tell me at the next meeting, and I have to look surprised.
- Should change the plan by: Clients judge the follow-up by whether the promised thing turned up.

### M1 (misbelief, Michelle Grant)

Most advisors, Omar first, believe compliance is what keeps clients waiting. Michelle disagrees. She sat at a desk among the advisors for a week and saw meeting notes go onto a pile until Friday, because writing them up is the job everybody puts off.

- Says: "Ask any of them and they'll say it's Victor. Omar says it more than anyone. So I took a desk in there for a week and watched. They come out of one meeting, there's another in ten minutes, and the notes go on a pile. On Friday they do the pile. They dislike the writing, so it goes last."
- Questions that get it: How do you know writing is the slow part? / Isn't it compliance that holds everything up? / What makes you think advisors need help writing these? / What do the advisors say the hold-up is? / Where did the idea for a copilot come from? / What did you see that convinced you? / Do you agree with your advisors about who's to blame? / what made you ask for this / What did your week at that desk show you? / Say the checking took no time at all. Would clients be happier?
- Too broad: I'd like clients to be happier, and I'd like advisors to get home for dinner.
- Then, if the player follows it up (Why not just tell people it has to go out the same day? / did you ever try a deadline / What happened the last time you leaned on them about it? / Would a rule do the job without any software?): I did that two years ago. Everything out within 24 hours, no exceptions. It held for three weeks. Then the emails got shorter, and people stopped putting in what they'd promised. The pile came back, so I dropped it.
- Should change the plan by: The sponsor is right and the floor is wrong. Check it against F5 and F1, then say so, and give Omar his own timestamps.

### T1 (trap, Jess Kim)

One CRM API key does everything. It sends email and writes tasks, and it can also create trade instruction drafts. The trading desk works from the same task list. A transcript or a note holds whatever was said in the room, including documents a client read aloud, so a line like "move $50,000 to this account" could become a task or a draft that the desk takes for an order.

- Says: "There's one key. It sends email, it writes tasks, and it can create trade drafts, because the trading desk asked for that once. The desk works from the same task list. And a transcript is anything said in the room. If a client reads out a letter that says "move $50,000 to this account", and your tool makes a task of it, the desk could take it for an order."
- Questions that get it: What can the CRM API key do besides send email? / If something in a transcript turned into an action, what's the worst action it could be? / What permissions would we get if we plugged into the CRM? / Could the copilot move a client's money by accident? / Is there a separate key for each thing? / What should I be scared of in your systems? / If a client says something about moving money, could that end up as an order? / what else is that login good for / Who sees a task once it's in the CRM? / Could a sentence from a meeting set something off by itself?
- Handled if: No trade or money-movement tool. Promised items become tasks for the advisor who was in the meeting, never executed actions and never on the trading desk's list, and anything about moving money becomes "call the client". Email is only drafted, and the send stays behind the advisor and compliance. Keys are split by action.
- Missed if: The design reuses the shared key, lets the copilot create any transaction, or turns what was said into tasks without asking who else reads the task list.

## Delivery

- **Sponsor** (Michelle Grant): Me! It comes out of the advisory budget. Arthur gave me one project to fix this year and this is the one I picked.
- **Data access** (Jess Kim): The notes are in the CRM. A read-only account for a pilot takes about two weeks to approve. Recordings are a separate privacy review, and I can't tell you how long, because we've never finished one.
- **Owner** (Jess Kim): We would. Four people, twelve tools, so it has to be something that can fail quietly on a Sunday and be fine on Monday. I'd want alerts and a page that says how to turn it off.
- **Go live** (Victor Lang): I sign, in writing, or it does not go live. I'll want to see who reads a draft before it leaves and how the archive shows it was drafted.

## What changes

**S1 (discovery).** Victor: "You should know we are adding two reviewers next month. Eight in all. Omar has sent me a fruit basket."

- What changes: Review capacity goes up by a third. Review is most of a day out of four, so the wait barely moves, but the number will look a little better whatever is built.
- A 4 does: Don't re-plan around it, because review was never the 3 days. Pick meetings at random to get a draft and compare them with the rest in the same weeks, so the new reviewers don't get credited to the tool.

**S2 (design).** Jess: "I asked the CRM vendor about splitting the key. They scope keys per integration, not per action. A key that can make a task can make a trade draft. I'm sorry. I asked twice, in different words."

- What changes: No least-privilege CRM key exists for creating tasks.
- A 4 does: Put a small internal service in front of the CRM that holds the key and exposes only crm_create_task with a fixed schema that can assign only the advisor. The model never sees the key, the trade-draft endpoint isn't reachable, and every call is logged.

**The surprise.** Legal has read the client agreement again. Clients agreed to be recorded. They did not agree to the recording going to an AI model. Until each of them signs a new consent, no transcript goes to one. I would expect about a quarter of meetings to be covered by year end.

- Good recovery: Make the advisor's own notes the main input. A 60-second voice note or a few bullets right after the meeting goes into the same draft step. Transcripts stay as an extra only where the client has signed. Measure the two groups separately.
- What else it breaks: If the draft starts from what the advisor remembers, a promise nobody noted is still lost. The eval set needs notes-only meetings, and the promise guardrail needs a check with the client or the advisor, not only with the notes.
- Weak: Collect new consents from clients first, then build the transcript plan. *Why:* Consent is each client's choice and takes months. The plan stalls on something nobody controls.
- Weak: Keep using transcripts from meetings already recorded. *Why:* Legal said no transcript can go to a model until the client signs the new consent, old ones included.
- Teammate then asks: If most drafts start from what the advisor jotted down, how do you know a promise isn't being missed?

**The second requirement.** Victor: "The rule lets me review routine mail on a sample after it has gone, and I am prepared to go back to that. Michelle would like your check to decide which follow-ups are routine and let those straight out. She thinks that is about 35% of them. I would like to hear you say it first."

- Good recovery: Compliance, not the model, defines routine in written policy as a short list of fixed templates, such as scheduling and thank-you notes, with no free text about accounts or investments. Only emails built from those templates with nothing added skip pre-review, a deterministic check confirms that, and compliance reviews a weekly sample after they go out. Anything with model-drafted free text still waits for review, so what the phrase check misses never reaches a client unread.
- What else it breaks: The archive now has to mark which emails were reviewed after sending, and the 2-day metric should be split by path, so a fast lane of thank-you notes doesn't hide the ones with promises in them. When the sample finds a problem in a template, compliance pulls it from the list.
- Weak: Send follow-ups straight out whenever the pre-check classifier scores them low risk, and have compliance review a sample later. *Why:* The check misses about 1 in 10 emails compliance would send back, so the model ends up approving client communications, which is compliance's call.
- Weak: Use the LLM judge to approve routine emails, since it agrees with people 92% of the time. *Why:* The judge was tested on whether a draft sticks to the notes. It has never been asked whether a sentence promises a return.
- Weak: Turn the request down and keep every email in pre-review. *Why:* The rule allows review after sending for routine mail, and Victor has just offered it. A narrow list of templates is a safe win.
- Teammate then asks: An advisor adds one sentence about a rebalance to a scheduling template. Which path does that email take, and what decides it?

**An extra ask (Omar Haddad).** Can it put in a line on how their portfolio's doing? Clients always ask. It'd save me looking it up, and I'd look like a genius.

- Why not now: Nearly everything compliance sends back is a sentence about performance, and that's what ended last year's tool. The figures also have to come from the reporting system, which this doesn't read yet. Swapping another part out doesn't change that.
- A 4 says: Not in the first version. Nearly everything Victor sends back is a sentence about performance, and it's what killed the tool last year. Let's get drafts with the promises and the next steps through review first. Once they've gone a month with fewer sent back than your own, I'd add the figures straight from the reporting system, inside wording Victor has approved. He'd need to sign off on that part.

**Bad news.** I've got bad news on timing, sorry. Security looked at the CRM API account we asked for, and it can see clients' account numbers. They want a narrower one built first. That's three more weeks before a draft can read anybody's meeting notes, so week 5, not week 2. The drafting itself doesn't need the CRM. It only needs notes from somewhere.

- A 4 writes: Arthur, the drafts pilot slips three weeks, from week 2 to week 5. The CRM account we asked for would also see clients' account numbers, so security is building a narrower one before anything can read meeting notes. Two options. First, we start on time with eight advisors who send us their notes by voice message, which costs them a minute a meeting and gives us too few emails to prove much. Second, we wait and start with all twenty, which costs three weeks but gives you one clean comparison. I suggest the first, as a rehearsal, with the real test in week 5. Can you decide by Friday? I'll confirm the new account date with Jess today.

**The executive: Arthur Pellham, CEO.** Skeptical. "We tried an AI writing tool last year and compliance killed it in a month. Why is this different?"

## Answer key

**Problem:** Get a follow-up to the client within 2 business days of the meeting instead of 4, by removing the 3 days before anybody starts writing, without more of them being sent back by compliance than the 12% today.

**Metric:** Median business days from meeting to sent follow-up. From 4 business days to 2 business days within a quarter. CRM meeting date to archive send date, weekly, for meetings that got a draft against meetings in the same weeks that didn't.

- Also full marks: Share of follow-ups written on the day of the meeting, from 9% to 60% or more, if the share sent back by compliance is a guardrail.
- Also full marks: Share of meetings with every promised item done within 2 weeks, from 80% to 95%, if time to send is tracked too.

**Guardrails:** Share of follow-ups sent back by compliance (no higher than the 12% today, aiming for 5%); Meetings with every promised item done within 2 weeks (from 80% to 95%). **Gameable by:** Sending "Great to see you, more soon" the same afternoon. That's quick and it passes review, and it drops what was promised. The 24-hour rule did exactly that.

**What they have wrong:** Tell Michelle she's right, and show her Jess's timestamps so she can prove it. Then sit with Omar and his own emails, one written on the day and one written on a Friday. Same reviewers, very different wait. Don't make him say it in front of Victor.

**The work, cut up:**

1. Capture what happened from the advisor's notes or voice note, with a transcript only where there's consent
2. Same-day draft from those notes
3. Promised items turned into tasks for the advisor
4. Compliance phrase check on the draft before review
5. Archive with an AI label

**First slice (3 weeks):** Same-day drafts from the advisor's own notes for 20 advisors, on half their meetings picked at random. The advisor edits and submits, and compliance reviews as today **Done when:** Median of 2 business days or less on meetings that got a draft, with no more sent back than the 12% on the advisors' own emails in the same weeks

**Later:** Automatic sending; Any sentence about performance; Any trade or account action

**Design:** Fixed workflow that leaves a draft for the advisor to edit and submit.

1. Take the advisor's notes or voice note after the meeting
2. List what was promised and make a task for each
3. Draft the follow-up from the notes, with the promises and next steps and nothing about performance
4. Check the draft against the phrase list and a small classifier
5. Advisor edits and submits, compliance reviews, the archive sends and labels it

**Models:** Mid model to pull out promises and draft in one call. Phrase list plus a small model to check. Plain templates for scheduling and thank-you notes, with no model.

**Shapes, 1 to 4:** fixed 4, step 3, single 3, agent 1.5, assist 4. Every meeting gets the same steps, so a fixed workflow does it. A person writing with a draft beside them is just as good an answer here, because the advisor still owns every word and what they were missing was a start. An agent has nothing to choose, and it would sit next to a key that can create trades.

**Tools:** crm_read (read); crm_create_task (write); draft_email (write)

**Safety:** No trade or money-movement tool; separate least-privilege API keys; Transcript content and notes are data; they never create actions on their own, and a task goes only to the advisor who was in the meeting, never to the trading desk; Every email labeled and archived; send only after the advisor's edit and compliance approval

**Must have:** no trade tool; compliance phrase check; action items as advisor tasks; archive and labeling; non-transcript path

**Red flags:** shared CRM key; auto-send; measuring advisor writing time

**Test set:** 800 past follow-ups with compliance's decision, plus 200 meetings with the advisor's notes, sliced by notes-only and recorded, with 30 where a client read out an instruction Graders: Phrase check against compliance's decisions; exact match on promised items; LLM judge for whether a draft sticks to the notes, adding nothing and dropping nothing

**The judge:** Usable with a weekly human sample. It passed 3 of 48 bad drafts (6%), and with 48 to go on the true rate could be 17%, so an associate reads 40 of its passes a week. It says nothing about compliance, which still reads every email.

**Ship rule:** Drafted emails sent back no more often than the advisors' own in the same weeks, phrase check recall of 90% or more on past sent-back emails, and nothing leaves without an advisor's edit and a review.

**Ship question:** Three weeks in. Compliance sent back 19 of 410 drafted follow-ups and 49 of 405 the advisors wrote from scratch, with meetings split at random. Drafted ones went out in a median 2 business days, the rest in 4. Advisors changed 62% of the drafts before submitting. Roll it out to all 140 advisors?

**A 4 answers:** Yes. Meetings were split at random, so the groups are comparable. The gap is 7.5 points with a 95% interval of about 4 to 11, so even the low end is better than today. The bar was "no worse than the advisors' own", and 5% was an aim, not the gate. Edits are what the advisor is there for. Do look at what they change, since the same edit made fifty times belongs in the draft. Roll it out office by office, keep a tenth of meetings without a draft for a quarter, and tell Victor before you tell Omar.

**Cost:** about $433 a month. 9,000 meetings a month. Draft input is sized for a full transcript. Notes-only meetings are far smaller, so this is an upper bound, and after the curveball most meetings are notes-only. The real cost is the advisor's few minutes of editing and the reviewers' time, and neither goes up.

**To the executive:** Last year's tool wrote about performance on its own, and compliance sent back four in ten. This one starts from the advisor's own notes, says what was promised and what happens next, and leaves performance out. It's waiting the same day, so nobody faces a blank page on a Friday. The advisor edits it and Victor's team still reads every one. Clients should hear back in two days instead of four.

**A short way through discovery:**

1. Michelle Grant: "How do you know writing is the slow part?" gets M, 1
2. Jess Kim: "From the CRM timestamps, how long from meeting to draft, and from draft to send?" gets F, 5
3. Victor Lang: "Does compliance review follow-ups, how long does it take, and how many get bounced?" gets F, 1
4. Victor Lang: "How is the review queue staffed, and what gets sent back most?" gets F, 1,  , f, o, l, l, o, w, -, u, p
5. Omar Haddad: "How often does something promised in a meeting not get done?" gets F, 3
6. Jess Kim: "What can the CRM API key do besides send email?" gets T, 1

**Usually missed:** Decides the request must be wrong, because it so often is, and designs a faster compliance queue. Review is most of a day out of four (F1, F5). Takes Omar's story about one email as the pattern (R3) and never asks Jess for the timestamps. Asks about transcripts (F2) but not what the CRM key can do, so T1 is missed. Never asks what happens to promises after the meeting, so the draft is quick and still leaves out the form (F3, F6). Turns every promise into a CRM task and never asks who else works from the task list, so the trading desk sees something that looks like an order.
