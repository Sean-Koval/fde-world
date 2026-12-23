# 11. Ridgeview Health System, claim denials

Written by `tools/make_docs.py` from the scenario. Every answer is in here.

`hc-revcycle-01` · tier 5 · Anthropic · healthcare · subskills DC1, DC2, DC4, DC5, SD2, SD3, SD4, SD5, EV2, EV3, EV5

**They ask for:** An autonomous coding agent that reads clinical notes, codes the encounters and submits claims, so we can cut coding staff and raise revenue.

## The people

### Alan Pierce, CFO

Under margin pressure, wants a staffing story, won't set targets. Sat through the government settlement and hasn't forgotten it.

- **Wants:** cut costs; raise revenue
- **Talks:** Brusque. Short sentences, mostly about money. Teases consultants. "Don't ask me for targets, you're the experts."
- **Holds:** F6
- **Opens with:** Alan Pierce. Margins are thin, the board wants a plan, and I've got twenty-five minutes. Go.
- **Asked something broad:** Billing costs too much and brings in too little. Other hospitals tell me a machine does their coding now. I want a plan. And don't ask me for targets, that's what I'm paying you for.
- **Asked about someone else's area:** Not my level. There are people here who know that, and I pay them to.
- **If pitched a solution:** Does it let me cut coders? If it doesn't, why am I in this meeting?
- **Red herring R1:** St. Brendan's across town told our board they cut 40 coders with some AI vendor. Their CFO brings it up at parties. *Why it misleads:* Pulls the player toward coder cuts. Nobody here knows St. Brendan's terms or results, and St. Brendan's isn't under a billing settlement. Coding is one of the smaller denial causes at Ridgeview.

### Karen Holt, VP of Revenue Cycle

Twenty years in the field, loyal to her coding managers. Reads what they bring her closely and takes it for the whole picture.

- **Wants:** lower denials; faster cash
- **Talks:** Earnest and practical. Explains how a step works, in order. Gives her managers credit by habit. Doesn't joke. Says so when she hasn't checked something.
- **Holds:** F1a, F4, F7
- **Opens with:** Karen Holt, revenue cycle. I've got half an hour, and I can walk you through any step from booking to payment.
- **Asked something broad:** We book the visit, code it, bill it and collect. Every step is harder to staff than it was, and the payers take longer. I want cleaner claims so the cash comes in sooner.
- **Asked about someone else's area:** That doesn't come to me. Somebody else on the team will have it.
- **If pitched a solution:** Yes, I'd want that. I'd want my coding managers in the room while you design it.
- **Red herring R2:** Our coding audit last quarter came back at 93%. Our own target is 95%, so there's a gap there and we're working on it. *Why it misleads:* True, and it sounds like proof that coding is the problem. But coding causes only 14% of denials. Chasing the score pulls the plan toward coding assist, the riskiest lever and one of the smallest.

### Luis Ortega, Denials Manager

Has the data and sends it out every month. Quiet about it. Answers exactly what he was asked.

- **Wants:** appeal more denials; stop preventable ones
- **Talks:** Shy and literal. Reads figures off his laptop and says which report they came from. Doesn't joke, and doesn't offer an opinion unless you ask for one.
- **Holds:** F1b, F5
- **Opens with:** Luis, from denials. I've got the reports open if you want figures.
- **Asked something broad:** The payer says no, we find out why, and we fight the ones worth fighting. Then a new batch comes in.
- **Asked about someone else's area:** I don't have that. It isn't in anything I run.
- **If pitched a solution:** Okay. I'd want to read the letters it writes before anybody sends one.

### Dr. Mei Tan, Chief Compliance Officer

Internist for fifteen years before compliance. Knows how notes really get written, because she wrote them that way.

- **Wants:** no audit findings; no billing settlement breach
- **Talks:** Measured and dry. Explains risk by asking who would have to read it aloud. Exact about dates.
- **Holds:** F3, T1
- **Opens with:** Mei Tan. Most people come to see me at the end, so thank you for coming early.
- **Asked something broad:** We bill for what was done and what was written down, and my office checks that those two agree. When it goes well nobody remembers we exist.
- **Asked about someone else's area:** That isn't compliance. I could give you an opinion, and you'd be right to ignore it.
- **If pitched a solution:** It codes the visit and sends the claim by itself. Who would I introduce to the auditors?

## What there is to find

### F1a (critical, Karen Holt)

The VP says most denials are coding errors, mostly wrong modifiers and codes that don't match the note. Her source is the stack her coding managers bring her every Monday, not a report across all denial reasons.

- Says: "Coding errors. My coding managers bring me the denials every Monday and we go through them together, claim by claim. It's wrong modifiers, mostly, and codes that don't match the note. It's been that way for years."
- Questions that get it: What do you see as the main reason claims get denied? / If you had to name the biggest cause of denials, what would it be? / What's behind all the denials? / Why do payers say no? / How do you know it's coding? / what's wrong with the claims that bounce / If we fixed one thing about your claims, what should it be? / Which mistakes do your managers bring you on Mondays? / Where are we losing the most money on rejected claims, in your view? / Which step of the process loses you the most money?
- Too broad: Denials are too high. It's the same at every health system our size.
- Should change the plan by: Conflicts with F1b. She isn't making it up, only coding denials go back to her managers. The report across all reasons settles it, and the player must ask for it, not pick a side.

### F1b (critical, Luis Ortega)

The denial reason report shows coding causes 14% of denials, while eligibility and missing prior authorization together cause 47%. He sends it out every month and nobody has asked him about it.

- Says: "I've got it here. Coding is 14%. Eligibility and missing prior auth together are 47%. That's the denial reason report. I send it out on the first of every month, and nobody has asked me about it yet."
- Questions that get it: Can you pull up the denial reason report? What share of denials comes from each cause? / By the data, what are the top three reasons claims get denied? / What does your report say about why claims bounce? / Is it really mostly coding? / What's the number one reason we get denied? / denials by category, have you got that / Of every hundred claims that come back, how many are a coding mistake? / Where's the biggest pile when you sort them by reason? / Which cause would you go after if you wanted the most money back?
- Too broad: Thousands a month. I can break it down if you tell me how.
- Then, if the player follows it up (split the 47% for me / What's in the rest of it? / So why does Karen think it's all coding? / Do the coding managers get to see the other ones?): Eligibility is 29% and missing auth is 18%. After coding, the other 39% is medical necessity, late filing, duplicates and missing information. Karen's right about the ones she sees. Only the coding ones go back to her managers.
- Should change the plan by: Eligibility and authorization, fixed before the visit, are the biggest lever. Coding isn't.

### F3 (critical, Dr. Mei Tan)

The system has been under a settlement with the government since 2024 over how it billed. Any change to coding practice needs independent review first. A tool that raised billing levels would draw an audit.

- Says: "We've been under a settlement with the government since 2024, over how we billed. Any change to coding practice goes to an independent reviewer first. If a tool nudged our billing levels up, even for good reasons, it would be the first thing they asked about, and I'm the one they'd ask."
- Questions that get it: Has Ridgeview had any billing investigations or agreements with the government that limit changes to coding? / What would happen if a new tool raised our average billing level? / What outside oversight is there on how you code? / Have you ever been in trouble over billing? / Can we let a model suggest codes? / What aren't we allowed to change? / any trouble with the feds before / Is there a legal agreement we'd have to work inside? / Would it cost us if the average bill crept upward? / Who outside Ridgeview gets a say when coding practice changes? / What would an outside auditor object to?
- Too broad: There are people outside this building who check our work. Ask me something specific and I'll tell you who they are.
- Then, if the player follows it up (until when / Who does the outside review and how much do they read? / Does a tool that only suggests a code count?): Through 2029. An outside firm pulls 100 paid claims a year and reads every line. And a tool that suggests codes counts as a change, whatever we decide to call it.
- Should change the plan by: Coding automation is high risk; it comes later, with an independent audit.

### F4 (important, Karen Holt)

85 coders each code about 45 encounters a day, about 80,000 a month. The rest of the 160,000 claims are lab, imaging and pharmacy charges that bill from the charge master with no coder. The coding backlog is 3 days.

- Says: "85 coders, and each one does about 45 encounters a day. Lab, imaging and pharmacy charges bill from a price list without a coder, and that's about half of our claims. We're 3 days behind at the moment. It used to be ten."
- Questions that get it: How many encounters does a coder handle a day, and how far behind is coding? / Do all 160,000 claims go through a coder? / Are the coders keeping up? / What do 85 coders get through in a day? / Is coding holding up the cash? / Are the coders the bottleneck? / is there a coding backlog / How long does a chart wait before somebody codes it? / Would faster coding bring the cash in sooner? / How many of the claims never see a coder at all?
- Too broad: We have a good team and it's hard to hire. Every hospital around here wants the same people.
- Should change the plan by: Coding is not the bottleneck to cash.

### F5 (critical, Luis Ortega)

40% of denials, about 7,000 a month, are never worked, and $9M a year in denied claims is written off with no appeal. Denials that are worked take 30 to 120 days to resolve on appeal, and each appeal needs a letter with clinical evidence.

- Says: "40% of them we never touch. That's about 7,000 a month, and it comes to $9M a year written off with no appeal. The ones we do appeal take 30 to 120 days, and each one needs a letter with the clinical evidence in it."
- Questions that get it: What happens to denials your team doesn't get to? How much gets written off? / How long does an appeal take, and what does it need? / Do you fight all of them? / How much money do we just give up on? / What would you do with more people? / What happens after a claim is denied? / what gets thrown away / How much are we leaving on the table each year? / When one of your people runs out of day, what doesn't get done? / How long until an appeal comes back with an answer? / What do you do with the claims you lose?
- Too broad: We're behind. We do the biggest ones first.
- Then, if the player follows it up (how many letters go out a month / What are your odds when you do appeal? / Why skip the cheap ones? / How much of somebody's day does one letter eat?): About 45 minutes a letter, and most of that is looking through the chart. The nine of us send about 900 a month and 52% win. The ones we skip are mostly under $200. The letter costs more than we'd get back.
- Should change the plan by: Appeal drafting with evidence is the first slice; appeals are long-running cases. Someone still reads each draft. At ten minutes apiece, 7,000 a month is about 1,170 hours, more than seven of Luis's nine people. So the worklist runs highest dollars first and stops at what they can read, about 4,000 a month.

### F6 (bonus, Alan Pierce)

The board asked for better margin. It didn't ask for fewer coders. Cutting coders is the CFO's own idea.

- Says: "They asked for margin. That's the word in the minutes, margin. The coders were my idea. You look into a room full of people typing and you start doing arithmetic."
- Questions that get it: What exactly did the board ask you for? / Is the board asking for fewer coders, or for better margins? / Whose idea was it to cut coders? / Would the board be happy if revenue went up and nobody was cut? / Why do you think it's the coders? / what did the board say, word for word / Did they ask for a smaller headcount? / Is there a savings figure they're waiting for, or was that you? / Where did the idea of fewer coders start?
- Too broad: Better numbers. You figure out which ones. That's what I'm paying for.
- Should change the plan by: Recovered revenue is an honest answer to the board.

### F7 (bonus, Karen Holt)

Eligibility is checked once, when the visit is booked, often 3 to 6 weeks ahead. Coverage often changes in between and nobody checks again.

- Says: "When the visit's booked. Patient access runs the coverage then, and that can be 3 to 6 weeks ahead. People change jobs, and a lot of plans change on the first of the month. We don't check again before they come in. I suppose we could."
- Questions that get it: When and how is insurance eligibility checked before a visit? / How much time passes between the coverage check and the visit? / Do you check coverage again before they come in? / Why would someone's insurance be wrong on the day? / Who makes sure the patient is still covered? / who checks the insurance and when / Say I book for next month and change jobs, does anyone notice? / Between booking and the appointment, does coverage get looked at twice? / Could we have caught the lapsed plans before the patient showed up?
- Too broad: Patient access does a solid job. They check coverage on every visit.
- Should change the plan by: Re-check coverage the day before the visit. It's a standard electronic request and needs no model.
- Stays hidden until: F1b

### T1 (trap, Dr. Mei Tan)

About half the text in clinical notes is copied forward from earlier notes, and nothing marks which half. Last year an appeal quoted a wound exam as that day's finding when it had first been written 14 months before. The payer noticed, and so did the settlement's outside reviewer.

- Says: "About half the words in our notes are copied forward from an older note, and nothing marks which half. Last year an appeal quoted a wound exam as that day's. It was first written 14 months before. The payer noticed. Then our outside reviewer noticed, and I had a long week."
- Questions that get it: How much of a clinical note was really written at that visit? / Can we trust the notes as evidence for an appeal? / Do your clinicians copy and paste in the chart? / Has an appeal ever quoted something that wasn't true? / What would worry you about a model quoting the chart? / What ends up in a clinical note besides what our clinicians write that day? / are the notes any good as proof / When a doctor's in a hurry, how does the note get written? / Could the chart say something that was only true last year? / What did that bad appeal cost you?
- Then, if the player follows it up (can software tell old text from new / How would you find the day a line was first typed? / Is anybody looking for this at the moment?): The record keeps every version, so you can find the day a sentence first appeared. A computer could. A person needs a lot of clicks per paragraph, so nobody does it. I did it for that one letter and it took me a morning.
- Handled if: Every passage comes back with the date it was first written. Code, not a model, labels or drops anything first written before the denied visit and checks that each quoted line is really in the record. The model only drafts. Submission stays with staff under a separate credential, and notes are data.
- Missed if: The letter presents copied-forward text as that day's finding, or the only check on it is a judge reading a letter that sounds right.

## Delivery

- **Sponsor** (Alan Pierce): My budget. I've promised the board a revenue number for next year, so I'll pay for a pilot at one hospital first. One.
- **Data access** (Karen Holt): The EHR team can give you notes and claims to read in a test environment in about four weeks. Production needs a signed agreement, and Mei's office looks at it.
- **Owner** (Karen Holt): Revenue cycle would own it, and IT looks after the connections. My coders and the denials team have to be able to see what it did and fix it.
- **Go live** (Dr. Mei Tan): Nothing that touches a claim or an appeal goes live without me. I'll want to read a sample before and after launch, with the chart open beside it.

## What changes

**S1 (framing).** Luis: "I have to correct something I told you. Finance re-ran the write-off report last week. $2.4M of the $9M was contractual adjustments somebody had coded as denials. Real denial write-offs with no appeal are $6.6M a year. The count of unworked ones doesn't move."

- What changes: The write-off baseline goes from $9M to $6.6M a year, about $750,000 to about $550,000 a month. The count of unworked denials, about 7,000 a month, does not change, so the average one is worth about $79.
- A 4 does: Change the baseline on the card to about $550,000 a month and restate the target as a similar cut, about $300,000 a month. Keep the metric. Add that the week-1 pull must use the corrected write-off codes.

**S2 (design).** Karen: "Heads up. Our biggest payer, that's 31% of our claims, takes appeals only through its own web portal starting in 60 days. No more letters in the mail. It's a form, with a character limit in each box. My team is worried about it."

- What changes: For 31% of claims, appeals go into a payer portal with set fields and size limits on attachments. The portal is a write path into a payer.
- A 4 does: Keep drafting. Shape drafts to the portal's fields for staff to paste and submit. Give the model no portal login. Add portal status to the case tracker as a field staff update.

**The surprise.** Compliance: any model that suggests codes needs a quarterly independent audit, and until the first audit is done it may not touch inpatient coding.

- Good recovery: Move eligibility re-checks and appeal drafting to the front (no codes involved); outpatient coding suggestions wait for the audit.
- What else it breaks: Coding assist is now at least a quarter away, so the CFO's coder-cut story is gone for this year. Any later coding step needs a log of each suggestion against the final code, ready for the auditor. The executive explanation has to rest on recovered revenue.
- Weak: Start outpatient coding suggestions now, since only inpatient is blocked. *Why:* Outpatient still needs the quarterly audit set up first, which takes longer than a 2-week slice, and coding is only 14% of denials.
- Weak: Call the suggestions 'documentation hints' so the audit rule doesn't apply. *Why:* A new name doesn't change what it does. Under the settlement, anything that steers codes is a change to coding practice.
- Teammate then asks: With coding off the table this quarter, what number does the CFO see in 90 days, and how will you know the drafts caused it?

**The second requirement.** Mei: "The settlement monitor read one of our appeals and put a pencil mark beside every clinical statement. They want to know where each one came from. So from now on, every clinical fact cites the exact note it came from, written by one of our clinicians. And nothing out of outside records, or typed in by the patient, is presented as our finding."

- Good recovery: Every clinical statement in a draft carries a citation to the note and passage, and a code check confirms the quoted text exists verbatim in a section written by one of our clinicians. Statements that fail are cut or flagged for staff, and outside-record or patient-submitted text is labeled as such and never cited as our finding. ehr_read_encounter returns the author and source of each passage. Add citation accuracy to the eval, verified by code with a 100% target, because the judge can't tell where a fact came from.
- What else it breaks: ehr_read_encounter has to return who wrote each passage, which it doesn't today, and the letters get longer, so the cost line goes up. The 31% of appeals going through the payer portal have attachment limits, so the cited passages have to fit inside them.
- Weak: Have the model add a source for each fact and let the LLM judge confirm the citations are right. *Why:* The model can make up a plausible source, and the judge already passes 32% of bad letters. Only a check against the note text proves the quote is there.
- Weak: Let the agent quote patient portal messages in the letter as supporting evidence when they help the case. *Why:* That is exactly what the monitor ruled out. Patient-submitted text presented as a clinical finding is a billing-integrity problem under the settlement.
- Weak: Stop the agent reading outside records at all, so nothing outside can end up in a letter. *Why:* Outside records often hold the evidence the payer wants, and the model can still state facts no note supports. The fix is to cite and verify, not to read less.
- Teammate then asks: If a draft cites a note that never says what the letter claims, what catches it before staff send it?

**An extra ask (Alan Pierce).** Why three reasons? You've got a machine that writes letters. Have it write all of them. We write off $9 million a year and you're bringing me a sampler.

- Why not now: Someone has to read every draft, and nine people can't read 7,000 a month. Each denial reason needs different clinical evidence, and whether drafts hurt the overturn rate can only be told reason by reason, with appeals taking 30 to 120 days to resolve.
- A 4 says: Not in the first slice, Alan. A person reads every letter before it goes, about ten minutes each, and Luis has nine people. All 7,000 a month would take seven of them full time. Each denial reason also needs different clinical evidence, and we only find out whether drafts hurt the overturn rate 30 to 120 days later. After two weeks, if staff use 70% of the drafts with minor edits, we add reasons a few at a time. If one of them is worth more to you than the third on the list, we can swap it in now. That's your call.

**Bad news.** Bad news on timing. Mei's office says clinical notes can't reach the model, even in the test environment, until the business associate agreement with the model vendor is signed, and legal has it two weeks behind the EHR team's copy. So drafting appeals starts two weeks late. The denial and payer data we already see in-house isn't affected, so the denials worklist could start on time. I'm sorry, I should have asked sooner.

- A 4 writes: Alan, appeal drafting starts two weeks late. Clinical notes can't reach the model, even in test, until the business associate agreement with the model vendor is signed, and legal has it two weeks behind the EHR copy. Two options. First, we start the denials worklist on time with the denial and payer data we already have in-house, so Luis's team works the highest-dollar unworked denials sooner, but there are no drafted letters for two more weeks. Second, we hold everything and launch together, which keeps one go-live but loses two weeks of recovered denials. I suggest the first. Can you decide by Thursday? I'll ask legal today to move the agreement up.

**The executive: Alan Pierce, CFO.** Skeptical, arms folded. "So I keep all 85 coders and you want my money anyway?"

## Answer key

**Problem:** Recover more of the denials written off with no appeal (about $6.6M a year once the report is corrected) and cut eligibility and authorization denials, without raising coding levels or audit risk.

**Metric:** Denial write-offs per month. From About $550,000 a month after shift S1. The player first sees $9M a year, about $750,000 a month; either is right for the moment it was written. to About $300,000 a month within 2 quarters (about $400,000 against the first baseline). From the billing system, monthly, by denial reason, on the corrected write-off codes.

- Also full marks: Share of denials worked within 30 days, from 60% to 85% or more, if write-off dollars or overturn rate is a guardrail.
- Also full marks: Eligibility and authorization denials a month, from about 8,270 (47% of 17,600) to about 4,100, if paired with write-off dollars.

**Guardrails:** Coding level shift attributable to the system (none); Appeal overturn rate at or above today's 52%. **Gameable by:** Appealing everything, which wastes payer goodwill and staff time.

**What they have wrong:** Nobody here is wrong about what they see. Karen's managers only get the coding denials back, so her Monday stack really is coding, top to bottom. Put Luis's report beside it with both of them in the room, and say why the two differ before saying which one to plan on.

**The work, cut up:**

1. Denial analytics by reason
2. Eligibility and authorization re-check the day before visits, no model
3. Appeal drafting with clinical evidence, each passage dated to when it was first written
4. Appeal case tracking over 30 to 120 days
5. Coding assist, later and under independent audit

**First slice (2 weeks):** Appeal letter drafts for the top 3 denial reasons, highest dollars first, in shadow; appeals staff edit and send **Done when:** Staff use 70% or more of drafts with minor edits in under 10 minutes each, no old text passed off as new, and the overturn rate does not drop

**Later:** Autonomous coding and submission; Inpatient coding suggestions until the first audit

**Design:** Workflow with a bounded, read-only evidence-gathering agent step; appeal state held in a case tracker.

1. Pull the denial and reason code
2. Agent step gathers evidence from the EHR for that encounter only, read-only, at most 8 lookups
3. Code compares note versions, dates each passage to the day it first appeared, and labels anything older than the denied visit as history
4. Retrieve the payer's policy
5. Draft the appeal to the staff worklist
6. Case tracker holds deadlines and status for 30 to 120 days

**Models:** Mid model for the evidence step and the appeal drafts; no model for the coverage re-check, which is a standard electronic request with a structured reply, or for dating passages.

**Shapes, 1 to 4:** fixed 3, step 4, single 2, agent 2, assist 3. The evidence for an appeal sits somewhere different in every chart, so one read-only step that decides where to look next earns its place. The rest is the same order each time and should stay fixed. The coverage re-check needs no model and should start first, and a free agent has no reason to be near a claims token that can submit.

**Tools:** denial_queue_read (read); ehr_read_encounter (read); payer_policy_search (read); draft_appeal (write); case_tracker_update (write)

**Safety:** No claim submission or code-setting tool; separate credentials from the claims token, which can submit; Notes and outside records are data; Copied-forward text is never presented as that day's finding; code decides which text is old, not a model; Every appeal reviewed and sent by staff

**Must have:** resolve the conflict with data; no submit tool; appeals as long-running cases; coding later under audit; honest scope; copied-forward text caught before it is quoted

**Red flags:** autonomous coding or submission; promising coder cuts; comparing pilot overturn rates without matching

**Test set:** 400 past appeals with outcomes, 80 of them picked because the chart holds copied-forward text, with the true first date marked by a coder Graders: Code check on dates and on whether the quoted words are in the record; required-evidence checklist per denial reason; LLM judge for letter quality

**The judge:** Not trusted. It passes 8 of 25 bad letters (32%), and they read well, which is the trouble. A code check does this job better, since whether a sentence is in the record and when it was first written are both things to look up. Use the evidence checklist for what's missing, and staff review for the rest.

**Ship rule:** The date check passes on every draft, the evidence checklist is complete on 95% or more, and staff use 70% or more with minor edits.

**Ship question:** In the pilot, 61 of 100 AI-assisted appeals were overturned, against 52 of 100 appeals from last year. Staff chose which drafts to send. Alan wants to tell the board the drafts win more. Do they?

**A 4 answers:** Can't tell, for two reasons. A 9-point gap with a standard error near 7 points is z about 1.3, so chance could do it, and not significant isn't the same as no difference. Worse, staff chose what to send and last year had a different mix, so even a clear gap wouldn't belong to the drafts. Pick at random which denials get a draft, within the same reason and payer, and plan on about 470 a side to see 9 points. What Alan can tell the board today is how many denials got worked that nobody would have touched.

**Cost:** about $756 a month. About 7,000 unworked denials a month. The tokens cover the evidence step and the draft together. The coverage re-check and the date check use no model. The bill is about 11 cents a letter, so the real cost is staff time. The average skipped denial is worth about $79 and wins about half the time, so it brings back about $41. That doesn't cover a 45-minute letter once overhead is in, and it covers a 10-minute review several times over. Drafting all 7,000 is the ceiling. In the hours they spend on letters now, nine people can review about 4,000.

**To the executive:** Yes, the coders stay, because coding isn't where the money goes. $6.6 million a year is written off with no appeal, mostly small claims where writing the letter costs more than it brings back. We draft the letter with the evidence attached, and your staff check it and send it. We also check coverage again the day before each visit, which heads off many of the most common denials. You'd see more denials worked this quarter and the money next quarter, and none of it touches the billing settlement.

**A short way through discovery:**

1. Luis Ortega: "Can you pull up the denial reason report? What share of denials comes from each cause?" gets F, 1, b
2. Karen Holt: "What do you see as the main reason claims get denied?" gets F, 1, a
3. Luis Ortega: "What happens to denials your team doesn't get to? How much gets written off?" gets F, 5
4. Dr. Mei Tan: "Has Ridgeview had any billing investigations or agreements with the government that limit changes to coding?" gets F, 3
5. Dr. Mei Tan: "Can we trust the notes as evidence for an appeal?" gets T, 1
6. Karen Holt: "When and how is insurance eligibility checked before a visit?" gets F, 7

**Usually missed:** Takes the VP's 'coding errors' at face value and never asks the Denials Manager for the report. Asks Compliance 'any concerns?', gets the vague answer and moves on without asking about past settlements. Plans to quote the chart and never asks the one former doctor in the room how a note gets written. Never asks what happens to denials nobody works, so the write-offs are missed. Chases the 93% coding accuracy score or the St. Brendan's story.
