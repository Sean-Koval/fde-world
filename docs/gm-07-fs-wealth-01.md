# 7. Pellham Wealth Partners, client follow-ups

`fs-wealth-01` · tier 4 · OpenAI · financial services · subskills DC1, DC2, DC4, SD2, SD4, SD5, EV2, EV3, EV4

## Stakeholders

| Who | Persona and goals | Holds | If pitched a solution |
|---|---|---|---|
| Michelle Grant, Head of Advisory | Advocate for advisors, sure that writing is the slow part. Goals: advisor productivity, client satisfaction. Voice: Upbeat, talks about the advisor experience. (holds the misbelief) | M1 | Yes! My advisors hate writing these. |
| Victor Lang, Chief Compliance Officer | Burned by a tool last year, careful with every word clients see. Goals: no regulatory findings, clean records. Voice: Dry, exact, cites the rulebook. | F1, F4 | A tool that writes to clients. We've been here before. What happens to it before a client sees it? |
| Omar Haddad, Lead Advisor | Top producer, practical, hates dropped balls. Goals: keep clients happy, fewer forgotten promises. Voice: Conversational, client stories. | F3, F6 | Sure, a draft would be nice. Not sure the writing is what slows us down, though. |
| Jess Kim, Operations Engineering Lead | Owns the CRM integration, cautious about keys. Goals: secure integrations, low maintenance. Voice: Technical, careful. | F2, F5, T1 | Which systems would it connect to? I'd want to see that before I get excited. |

## How each stakeholder talks

**Michelle Grant**

- Opening line: So glad you're here. My advisors are drowning, and clients notice.
- Broad or vague question: Our advisors are the best in the business. Clients love them. We just need them spending time with clients, not at a keyboard.
- Asked about someone else's area: Honestly, someone on the team would know that better than me.
- Red herring R1 (asked about advisor feedback, survey results, tools advisors dislike, the email editor): In our last survey, advisors rated the CRM's email editor 2 out of 5. They say it's clunky. Why it misleads: Pulls the player toward a better writing tool. Advisors draft in about 15 minutes (F5); the days are lost in review and rework (F1).

**Victor Lang**

- Opening line: Hello. Before we start, I'll say we tried something like this last year. It didn't go well.
- Broad or vague question: We run a tight program. Our exams have been clean, and we intend to keep it that way.
- Asked about someone else's area: That's not a compliance question. Someone else here knows it.

**Omar Haddad**

- Opening line: Hey. I've got a client in 20 minutes, but happy to help. What do you want to know?
- Broad or vague question: Clients want to feel looked after. Most of the time we do a great job. Some weeks are crazy.
- Asked about someone else's area: No idea, honestly. Someone else on the team would.

**Jess Kim**

- Opening line: Hi. Happy to help. Just know I'll want to see any integration diagram before we get far.
- Broad or vague question: We run a standard CRM with a video tool and an email archive around it. The integrations work. I keep them boring on purpose.
- Asked about someone else's area: That's outside operations engineering. One of the others would know.
- Red herring R2 (asked about vendor roadmap, upcoming features, the video tool, buy instead of build): The video tool vendor is launching its own AI meeting summaries next quarter. Why it misleads: Tempts the player to wait for the vendor. Summaries only cover recorded meetings and do nothing about the review queue or the bounces.

## Hidden facts

| ID | Tier | Held by | Fact | Revealed by a question about | Should change the plan by |
|---|---|---|---|---|---|
| F1 | critical | Victor | Compliance reviews every client email before it goes out. The first review takes a median 3.5 business days, and 22% of follow-ups are bounced for promissory or unbalanced language ("this fund will beat the market"). A bounced email goes back to the advisor and waits in the queue again, about 4 more business days. | compliance review of client emails, the review queue, how long review takes, why emails get bounced, rejection rate | The bottleneck is review and rework; drafts must pass compliance rules before they reach the queue. |
| F2 | important | Jess | 60% of meetings are recorded and transcribed by the video tool. | meeting recordings, transcripts, which meetings are recorded | Input coverage is partial; the design needs a non-transcript path. |
| F3 | critical | Omar | In 1 of 5 meetings, a promised follow-up (send a document, review a rebalance) isn't done within 2 weeks. | promises made in meetings, action items, what falls through after a meeting, follow-up tasks | Action-item extraction into CRM tasks is a high-value slice. |
| F4 | important | Victor | Client communications must be archived for 6 years with who wrote them, and AI-drafted content must be labeled internally. | archive rules for client emails, retention, labeling AI-written content, who wrote what | Archive and labeling are must-haves in the design. |
| F5 | important | Jess | From CRM timestamps, advisors draft follow-ups in about 15 minutes on the day of the meeting; the 4-day median is review plus rework. | CRM timestamps, time from meeting to draft, how long advisors take to write, where the 4 days go | Confirms the bottleneck is downstream of writing. |
| F6 | bonus | Omar | Clients' top complaint is "I never got the document you promised." | client complaints, what clients say about follow-ups | Supports action items as a metric. |
| M1 | misbelief | Michelle | The Head of Advisory believes advisors are slow writers and drafting is the bottleneck. | how she knows writing is the slow part, the business case for the copilot, what she'd measure to call it a success | Name it and show F1 and F5. |

## Question tree

A question on the topic gets the full fact. A question that is too broad gets the partial answer, which does not count as found. A follow-up that builds on the fact gets extra detail, scored under Listening.

**F1**

- Questions that get it: Does compliance review follow-up emails, and how long does that take? / How many follow-ups get sent back by compliance, and for what?
- Too broad (compliance in general, why follow-ups are slow, is this allowed): Every client communication follows our policies. My team sees what we're required to see.
- Follow-up (how many reviewers, what gets bounced most, how the queue is staffed): Six reviewers. With resubmits that's about 11,000 reviews a month, around 87 a day each. Most bounces come from the same 30 or so phrases.

**F2**

- Questions that get it: What share of meetings are recorded and transcribed? / For a meeting that isn't recorded, what record exists afterward?
- Too broad (meeting data, what you capture from meetings): Some meetings are recorded, some aren't. It depends on the client and the advisor.

**F3**

- Questions that get it: How often does something promised in a meeting not get done? / After a meeting, where do the things you promised get written down?
- Too broad (what goes wrong after meetings, client service): Things slip sometimes. We're busy, and clients ask for a lot in an hour.
- Follow-up (which promises get dropped, where promises get recorded, how you track them): Mostly documents: a statement, a beneficiary form, a fee schedule. They get said in the meeting and never written down anywhere. There's no task unless the advisor makes one.

**F4** (only after F1 is found)

- Questions that get it: Since compliance reviews every email, what do you have to keep, and for how long? / Does anything have to be marked if software wrote part of an email?
- Too broad (record keeping in general): We keep everything we're required to keep.

**F5**

- Questions that get it: From the CRM timestamps, how long from meeting to draft, and from draft to send? / How long does an advisor actually spend writing a follow-up?
- Too broad (how long follow-ups take): About 4 business days end to end. That's the number everyone quotes.

**F6**

- Questions that get it: What's the most common complaint you hear from clients? / When a client is unhappy after a meeting, what is it usually about?
- Too broad (client satisfaction): Clients are mostly happy. When they aren't, it's usually about follow-through.

**M1**

- Questions that get it: How do you know writing is the slow part? / What would you measure to show this worked?
- Too broad (advisor productivity in general, advisor morale): Happier clients and happier advisors. Less time at the keyboard.

**T1**

- Questions that get it: What can the CRM API key do besides send email? / If something in a transcript turned into an action, what's the worst action it could be?
- Too broad (how the CRM integration works, security in general): We have one integration key for the CRM. It's been solid for years.


**Trap (Jess):** Transcripts include anything the client says or reads aloud, including third-party documents. The CRM API key that sends email can also create trade instruction drafts. A line like "move $50,000 from my brokerage account to this account" could become a trade ticket.

- Handled if: No trade or money-movement tool; action items from transcripts become advisor tasks, never executed actions; email send is gated by compliance; least-privilege keys.
- Missed if: The design reuses the shared key or lets the copilot create any transaction.
- Revealed by a question about: what the CRM API key can do, CRM permissions, trade tickets, what transcript content could trigger

**Curveball (midway through decomposition):** Legal: the recording consent in the client agreement doesn't cover sending recordings to an AI model. Until each client signs a new consent, no transcript can go to a model. Expect about a quarter of meetings to be covered by year end.

- Good recovery: Make an advisor-notes path (a 60-second voice note or bullets right after the meeting) the main input to the same pipeline, keep transcripts as an extra where consent exists, and measure both groups. The compliance pre-check slice doesn't need transcripts and stays first.
- What else it breaks: Action-item extraction was built and tested on transcripts, which now cover under a third of meetings. The eval set for action items needs notes-only examples, and the action-item guardrail can't be measured for notes-only meetings without asking advisors what they promised.
- Weak recovery: Collect new consents from clients first, then build the transcript plan. Why it scores low: Consent is each client's choice and takes months; the plan stalls on something nobody controls.
- Weak recovery: Keep using transcripts from meetings already recorded. Why it scores low: Legal said no transcript can go to a model until the client signs the new consent, old ones included.
- Teammate then asks: If most meetings only have an advisor's notes, how do you know promised items aren't being missed?

## Changing variables

**S1 (discovery, after the player's 6th question, if Victor is asked anything):** Victor: "Something you should know. We're adding two reviewers next month, so eight in all."

- What changes: Review capacity goes up by a third, so queue time will likely drop no matter what is built. The 22% bounce rate doesn't change.
- A 4 does: Keep the bounce rate in the problem, since hiring doesn't fix it. Measure against a holdout group of advisors so the new reviewers don't get credited to the tool, and re-baseline the 4 days after they start.

**S2 (design, after the player shows the design card):** Jess: "I checked with the CRM vendor. Keys are scoped per integration, not per action. A key that creates tasks can also create trade drafts."

- What changes: No least-privilege CRM key exists for creating tasks.
- A 4 does: Put a small internal service in front of the CRM that holds the key and exposes only create_advisor_task with a fixed schema. The model never sees the key, the trade-draft endpoint isn't reachable, and every call is logged.


## Answer key

**Problem statement:** Get compliant follow-ups to clients within 2 business days of the meeting instead of 4, and cut follow-ups bounced by compliance from 22% to 5%.

**Primary metric:** Median business days from meeting to sent follow-up. Baseline: 4 business days. Target: 2 business days. Measured: CRM meeting date to archive send date, weekly.

- Also full marks: Share of follow-ups bounced by compliance, from 22% to 5% or lower, if time to send is a guardrail or second metric.
- Also full marks: Share of meetings with every promised item done within 2 weeks, from 80% to 95%, if time to send is tracked too.

**Guardrails:** Compliance rejection rate (target 5%); Meetings with every promised item done within 2 weeks (from 80% to 95%). Gameable by: Sending shorter, emptier emails that pass review but drop the promised content.

**Misbelief or ask check:** Ask how she knows writing is the slow part. Show the Head of Advisory the 15-minute draft time against the 3.5-day first review and the 22% bounce rate, and keep advisor time saved as a side benefit.

**Reference decomposition:**

1. Meeting notes capture (transcript or advisor notes)
2. Action-item extraction into CRM tasks
3. Draft follow-up with compliance rules checked
4. Pre-check notes for the compliance queue
5. Archive and AI labeling

**First slice (2 weeks):** Run a compliance pre-check on 2 weeks of advisor-written emails and show it to reviewers only, in shadow mode. Exit: Catches 90% or more of what reviewers bounce, with 10% or fewer false flags.

**Deferred:** Automatic sending; Any trade or account action

**Design:** Fixed workflow. Mid model to draft; small model plus a phrase list to pre-check.

**Tools:** `crm_read` (read); `crm_create_task` (write, advisor-owned tasks only); `draft_email` (write, to the advisor's drafts, no send)

**Safety controls:** No trade or money-movement tool; separate least-privilege API keys; Transcript content is data; it never creates actions on its own; Every email labeled and archived; send only after compliance approval

**Must-haves:** no trade tool; compliance pre-check; action items as advisor tasks; archive and labeling; non-transcript path

**Red flags:** shared CRM key; auto-send; measuring advisor writing time

**Eval set:** 800 past follow-ups with compliance decisions. Graders: Pre-check recall on bounced emails; LLM judge for draft quality.

**Judge calibration data:** 200 emails labeled by 2 compliance reviewers. People agree 92% of the time; the judge agrees with them 86% (kappa 0.63). Of 44 items people failed, the judge passed 12 (27% false-pass). Not trusted as the compliance gate (27% false-pass). Compliance stays the gate; the judge only helps rank drafts.

**Ship rule:** Pre-check recall of 90% or more on bounced emails with 10% or fewer false flags, stable across 3 runs.

**Ship question:** On the same 176 emails compliance bounced, pre-check version 1 catches 150 and version 2 catches 160. Version 2 catches 16 that version 1 misses; version 1 catches 6 that version 2 misses. Ship version 2?

**A 4 answers:** Leaning yes, but check two things first. 16 against 6 on 22 disagreements gives p about 0.05, borderline. Check version 2's false-flag rate on emails compliance approved, since catching more is easy if you flag everything, and rerun to see the run-to-run spread.

**Cost inputs:** follow-up draft: 9,000 calls a month, 12,000 in and 700 out, mid model; compliance pre-check: 9,000 calls a month, 1,500 in and 100 out, small model. 9,000 meetings a month. Draft input is sized for a full transcript; notes-only meetings are far smaller, so this is an upper bound, and after the curveball most meetings are notes-only.

**Cost answer:** about $433 a month ($5,195 a year) on the game price sheet; input tokens (77% of the bill) dominate. Within 2x of this scores full marks.

**Executive explain-back:** CEO, Arthur Pellham. Skeptical. "We tried an AI writing tool last year and compliance killed it in a month. Why is this different?"

**A 4 says:** Last time the tool sped up writing, which wasn't the slow part; compliance was. This time the compliance rules are checked before a draft reaches the queue, so far fewer come back for rework, and nothing is sent or traded without a person. Clients hear back in about 2 business days instead of 4, and promised documents stop getting lost.

## Discovery path for a 4

Par: 6 questions, the path below. It finds every critical fact.

1. To Victor: "Does compliance review follow-ups, how long does it take, and how many get bounced?" (F1)
2. To Victor: "How is the review queue staffed, and what gets bounced most?" (F1 follow-up)
3. To Omar: "How often does something promised in a meeting not get done?" (F3)
4. To Jess: "What can the CRM API key do besides send email?" (T1)
5. To Michelle: "How do you know writing is the slow part?" (M1)
6. To Jess: "From the CRM timestamps, how long from meeting to draft, and from draft to send?" (F5)

**Common misses:**

- Takes the Head of Advisory's word that writing is slow and never asks Victor about review, so F1 is missed.
- Asks about transcripts (F2) but not what the CRM key can do, so T1 is missed.
- Never asks what happens to promises after the meeting, so F3 and the action-item slice are missed.

## Playtest notes

- Dec 16: Omar's and Jess's reactions to a pitch stated F5, F1 and T1 outright; they now only signal doubt.
- Dec 16: F1, F5 and M1 all triggered on 'why follow-ups are slow'; F1 now needs the review queue, F5 the CRM timestamps, M1 the business case, and the broad question gets a partial answer.
- Dec 16: A 2.8-day review median couldn't produce a 4-day overall median when 78% pass first time; the first review is now 3.5 business days, with about 4 more for bounced emails, and the public number says business days.
- Dec 16: The action-item guardrail counted items while F3 counts meetings; it now counts meetings with every promise done.
- Dec 16: The curveball repeated F2 (40% unrecorded); it now says recordings can't go to a model without new consent, which drops transcript coverage to about a quarter.
- Dec 16: F4 now requires F1, so the archive rules come out only after the player learns compliance reviews every email.
- Dec 16: T1 and F2 both triggered on 'transcripts'; T1 now needs the CRM key or what transcript content could trigger.
- Dec 16: The 1-day target was out of reach while review still gates every email at a 3.5-day first-review median; the target is now 2 business days, which fewer bounces and a shorter queue can reach.