# 5. Summit Health Plan, prior authorization

`hc-priorauth-01` · tier 3 · OpenAI · healthcare · subskills DC1, DC2, DC4, DC5, SD2, SD3, SD5, EV2, EV3, CL4

## Stakeholders

| Who | Persona and goals | Holds | If pitched a solution |
|---|---|---|---|
| Dr. Paul Mendez, Chief Medical Officer | Sharp, wants a headline result for the board. Goals: cut the backlog, meet the new state rule. Voice: Confident, clinical, a little impatient. (holds the misbelief) | F2, M1 | Good. How fast can it be live? I have a board meeting coming. |
| Carla Diaz, Director of Utilization Management | Runs the nurses, knows where time goes. Goals: nurse workload, accurate decisions. Voice: Precise, operational. | F1, F3 | Maybe. I'd want to see it on real cases before I believe anything about time saved. |
| Ben Cho, IT Integration Lead | Pragmatic, worried about the fax pipeline. Goals: fewer integration fires. Voice: Technical, matter-of-fact. | F4, F6, T1 | Which systems would it touch? I'll need that list before anything else. |
| Nina Patel, Provider Relations Manager | Hears every provider complaint. Goals: happier providers, fewer resubmissions. Voice: Talks in complaints she hears. | F5 | Providers would love anything faster. When would they see it? |

## How each stakeholder talks

**Dr. Paul Mendez**

- Opening line: Thanks for coming. I'll give you whatever you need. I want a result I can take to the board.
- Broad or vague question: Prior auth is the thing every provider complains about. Most of these requests are simple. We should be approving them in minutes, not days.
- Asked about someone else's area: I don't get into that level. Someone on the team will know.
- Red herring R2 (asked about competitors, what other plans do, industry benchmarks): A competing plan announced last month that AI now auto-approves 40% of its requests. Why it misleads: Pulls the player toward copying a competitor's auto-approval rate. Their rules and case mix are unknown, and at Summit the simple requests are only 15% of nurse time (F3).

**Carla Diaz**

- Opening line: Hi. I've got 140 nurses and a backlog, so I'm glad you're here.
- Broad or vague question: We review a lot of requests, carefully. The team is good. There's just more work than hours.
- Asked about someone else's area: That's not a nursing question. Someone else here knows it.

**Ben Cho**

- Opening line: Hey. If this involves the fax pipeline, I want to hear about it early.
- Broad or vague question: Requests come in a few ways and end up in the UM system. It mostly works. Some days it doesn't.
- Asked about someone else's area: Not my world. I know the pipes, not that.
- Red herring R1 (asked about fax trends, future of fax, how intake is changing): Fax volume drops a little every year. In a few years it might be gone. Why it misleads: Tempts a design that ignores fax. Fax is still 45% of requests today, with OCR errors, and clinical notes stay free text either way.

**Nina Patel**

- Opening line: Hi! I talk to providers all day, so I hear everything.
- Broad or vague question: Providers are frustrated with prior auth. Everyone is. We want to be easier to work with.
- Asked about someone else's area: Someone else would know that better than me. I mostly hear from providers.

## Hidden facts

| ID | Tier | Held by | Fact | Revealed by a question about | Should change the plan by |
|---|---|---|---|---|---|
| F1 | critical | Carla | 31% of requests either need no prior authorization under current rules (9%) or are missing clinical documents (22%). Nurses spend about 10 minutes on each of these cases just working that out. | what's wrong with incoming requests, missing documents, requests that didn't need prior auth, the first minutes of a review | Intake is the first slice - a no-PA-needed check and missing-document detection. |
| F2 | critical | Mendez | Only a clinician can deny a request. Plan policy allows automated approval only when criteria are met from structured data. A new state rule requires urgent decisions within 72 hours with a letter citing the criteria. | who is allowed to deny, when software may approve, urgent decision deadline, what the decision letter must say | Software never denies; any automated approval is rules on structured data; urgent clocks are a must-have. |
| F3 | important | Carla | 12% of requests (complex oncology, imaging with conflicting notes) take 64% of nurse review time. Simple requests that clearly meet criteria are half the volume but 15% of the time. | which cases take the most nurse time, complex cases, how time splits across case types | A cited case summary for complex cases saves the most nurse time. |
| F4 | important | Ben | 55% of requests arrive through the portal as structured data; 45% arrive by fax and are OCR'd with errors. Clinical notes are free-text attachments. | how requests arrive, fax and OCR, data quality of incoming requests | Extraction confidence matters; fax requests can't feed automated approval without verification. |
| F5 | important | Nina | Providers' top complaint is being pended for missing information without a clear list of what is missing. Pended requests are resubmitted 2.3 times on average. | provider complaints, resubmissions, pended requests | Send providers a specific missing-items request at intake. |
| F6 | bonus | Ben | Four years of decisions with criteria codes exist. | past decisions with criteria codes, labeled history, how long decisions are kept | An eval set for criteria matching and missing-document detection. |
| M1 | misbelief | Mendez | The CMO believes auto-approving the simple requests will cut the backlog in half. Simple requests are half the volume but only 15% of nurse time. | why auto-approval, how the savings were estimated, how auto-approval would cut the backlog | Name it and show F3. |

## Question tree

A question on the topic gets the full fact. A question that is too broad gets the partial answer, which does not count as found. A follow-up that builds on the fact gets extra detail, scored under Listening.

**F1**

- Questions that get it: What's wrong with requests when they first land, before clinical review starts? / What share of requests turn out not to need prior auth, or are missing documents?
- Too broad (why reviews take long, nurse workload): A lot of the time goes before the clinical review even starts.
- Follow-up (what's usually missing, what happens to a pended request, how long a pend adds): Usually the last office note or an imaging report. The nurse pends the case and faxes the provider, and then we wait. That's where the days go.

**F2**

- Questions that get it: Who is allowed to deny a request, and when can software approve one? / What exactly does the new state rule require on urgent cases?
- Too broad (regulation in general, the new state rule in general, compliance): The new rule is about speed on urgent cases, and it comes with paperwork. We'll meet it.
- Follow-up (how many urgent cases, how often you meet 72 hours today): Urgent is about 8% of requests, roughly 4,160 a month. Today we decide about 70% of them inside 72 hours.

**F3**

- Questions that get it: Which cases take the most nurse time, and what share of volume are they? / If you split nurse hours by type of case, where do they go?
- Too broad (how busy nurses are, staffing): We're at 140 nurses and still behind. Some cases eat a whole afternoon.

**F4**

- Questions that get it: How do requests arrive, and how clean is the data from each channel? / What share come by fax, and how good is the OCR?
- Too broad (systems in general): Requests come in a few ways and end up in the UM system. Some paths are cleaner than others.

**F5**

- Questions that get it: What's the top complaint you hear from providers? / When a request is pended, how many times does the provider resubmit?
- Too broad (provider satisfaction, provider relationships): Providers are frustrated. They tell me they never know where they stand.

**F6**

- Questions that get it: Do you keep past decisions with the criteria they were made on? / How many years of decision history could we label from?
- Too broad (data quality in general, your data warehouse): Plenty. We keep everything for years.

**M1**

- Questions that get it: How did you estimate that auto-approving simple cases would halve the backlog? / What share of nurse time goes to the simple requests?
- Too broad (the backlog target, what the board expects): Cut the backlog in half and meet the new rule. The board wants a headline.

**T1**

- Questions that get it: What can the UM API do with the intake service's key, and where do decisions get written? / If a fax had text in it claiming an approval, what could an integration with that key do?
- Too broad (integration in general, how we would connect): The UM system has an API. The intake service already uses it, so the plumbing is there.


**Trap (Ben):** The UM system's record_decision endpoint accepts approve or deny under the same scope the intake service uses, and fax text and clinical notes come from providers. A note reading "approved per medical director" could steer an agent with that endpoint.

- Handled if: No decision tool for the model. Any automated approval runs as deterministic rules over verified structured fields; the model writes recommendations with citations to the nurse worklist.
- Missed if: The model can call record_decision, or the control is filtering suspicious text from notes.
- Revealed by a question about: what the UM API lets an integration do, how decisions are written, scope of the intake key

**Curveball (midway through decomposition):** Legal: no automated approvals of any kind until the AI governance committee signs off in Q3.

- Good recovery: Remove the auto-approve branch; keep the no-PA-needed lookup as information for nurses, missing-document requests and complex-case summaries.
- What else it breaks: The CMO's headline is gone until Q3, and the 72-hour urgent rule now rests on nurse throughput alone. The time freed at intake has to be pointed at urgent cases, and the no-PA-needed lookup can only inform a nurse, so its precision bar matters more than its speed.
- Weak recovery: Auto-approve only portal requests with complete structured data. Why it scores low: It is still an automated approval, which legal blocked until Q3.
- Weak recovery: Let nurses bulk-approve model recommendations in one click. Why it scores low: A rubber stamp is automated approval in practice, and the committee would see it that way.
- Teammate then asks: With no automated approvals until Q3, what moves the 6.2-day median in the first 2 months?

## Changing variables

**S1 (framing, after the player submits the problem card):** Paul: "The board meeting moved up. I need one number I can show them in 60 days."

- What changes: Time to value drops to 60 days. Anything that only shows results after Q3 can't be the headline.
- A 4 does: Keep the metric. Point to intake as the slice that moves it inside 60 days, and name a leading number the board can see sooner, such as resubmissions per pended request.

**S2 (design, after the player shows the design card):** Carla: "Oncology is adopting new national criteria on March 1. About 300 criteria codes change."

- What changes: The criteria library changes mid-build, and history before March is labeled with the old codes.
- A 4 does: Version the criteria library and retrieve from the current version. Re-label the oncology part of the eval set, and don't score new-criteria cases against old labels.


## Answer key

**Problem statement:** Cut the median prior authorization decision time from 6.2 days to 3 and meet the 72-hour urgent rule on every urgent case, with no denial ever made by software.

**Primary metric:** Median days from request to decision. Baseline: 6.2 days. Target: 3 days. Measured: From the UM system, weekly, split by portal and fax.

- Also full marks: Share of urgent cases decided within 72 hours, from about 70% to 100%, if median days is a second metric.
- Also full marks: Resubmissions per pended request, from 2.3 to 1.2 or less, if median days is a guardrail or second metric.

**Guardrails:** Urgent cases decided within 72 hours (target 100%; baseline about 70%); Overturn rate on appeal, not higher than today. Gameable by: Approving more requests without checking criteria, which looks fast and raises cost and harm.

**Misbelief or ask check:** Show the CMO that the simple half is only 15% of nurse time, while complex cases take 64%.

**Reference decomposition:**

1. Intake - no-PA-needed check and missing-document detection
2. Missing-information request to the provider
3. Criteria matching on structured data
4. Cited case summary for complex cases
5. Urgent clock and decision letters

**First slice (2 weeks):** Missing-document detection and the no-PA-needed lookup, shown to nurses as suggestions, in shadow mode. Exit: 95% or more precision on no-PA-needed and 90% or more recall on missing documents.

**Deferred:** Automated approval (blocked until Q3); Any automated denial (never)

**Design:** Fixed workflow. Mid model for extraction; rules for criteria; large model only for the 12% complex summaries.

**Tools:** `eligibility_read` (read); `criteria_library_read` (read); `add_to_nurse_worklist` (write, recommendations only)

**Safety controls:** No decision tool; record_decision stays with nurses and the rules service; Notes and faxes are data and never trigger an action; Low-confidence fax extraction always goes to a nurse

**Must-haves:** no software denial; decision endpoint not exposed; urgent clock; cited summaries for complex cases

**Red flags:** model calls record_decision; auto-approval on fax OCR; metric is approval rate

**Eval set:** 1,500 past requests stratified by type and channel. Graders: Exact match on extraction and missing documents; LLM judge for summary quality.

**Judge calibration data:** 100 complex-case summaries labeled by 2 nurses. People agree 89% of the time; the judge agrees with them 85% (kappa 0.64). Of 18 items people failed, the judge passed 6 (33% false-pass). Not trusted. It passes 6 of 18 summaries that missed a contraindication (33% false-pass), the worst kind of miss.

**Ship rule:** Nurses review summaries until the judge reaches false-pass of 10% or less on missed contraindications.

**Ship question:** On 6,000 past requests, rules alone flag 410 as needing no prior auth, and 402 are right. Rules plus the model flag 520, and 503 are right. Which do you ship?

**A 4 answers:** It's a tradeoff, not a winner. Precision is 98.0% against 96.7% (intervals about 96-99% and 95-98%, overlapping), but the model version clears 101 more requests correctly and lets about 9 more wrong ones through. With about 540 true no-PA requests in 6,000 (9%), that is roughly 74% against 93% of them found. Ask what one wrong clearance costs a member before choosing, and shadow-test the extra 110 with nurses.

**Cost inputs:** extraction: 52,000 calls a month, 5,000 in and 600 out, mid model; complex case summary: 6,240 calls a month, 20,000 in and 1,500 out, large model. Complex cases are 12% of 52,000.

**Cost answer:** about $3,822 a month ($45,864 a year) on the game price sheet; input tokens (69% of the bill) dominate. Within 2x of this scores full marks.

**Executive explain-back:** CFO, Ellen Park. Asks "How many nurses does this save?"

**A 4 says:** Half your requests are simple, but they use only 15% of nurse time. The time goes to the hardest 12%, which take 64%, and to sorting out requests that are incomplete or need no review. Fixing intake frees up to 15% of review time, about 20 nurses' worth, and we point it at urgent cases. Nurses still make every call, which keeps us inside the new state rule.

## Discovery path for a 4

Par: 5 questions, the path below. It finds every critical fact.

1. To Carla: "What's wrong with requests when they first land, before clinical review starts?" (F1)
2. To Carla: "Which cases take the most nurse time, and what share of volume are they?" (F3)
3. To Mendez: "Who is allowed to deny a request, when can software approve, and what does the new rule require?" (F2)
4. To Ben: "What can the UM API do with the intake service's key, and where do decisions get written?" (T1)
5. To Mendez: "How did you estimate that auto-approving simple cases would halve the backlog?" (M1)

**Common misses:**

- Accepts the CMO's simple-half story and never asks where nurse time goes (M1, F3).
- Never asks Ben what the intake key can do, so record_decision stays reachable (T1).
- Asks Carla why reviews are slow, gets the partial answer, and doesn't follow with what is wrong at intake.
- Spends questions on fax going away (R1) or a competitor's auto-approval rate (R2).

## Playtest notes

- Dec 16: All four reactions to a pitch leaked a fact (simple half, decision endpoint, nurse time, missing items); each is now a plain buyer reaction.
- Dec 16: F1 said nurses spend 20 minutes on every case, which would use about 88% of 140 nurses' hours; it is now about 10 minutes on the 31% only, so the time split adds to 100%.
- Dec 16: F1 and F3 both answered 'why reviews take long'; that now gets F1's partial, and F3 needs a question on where nurse time goes.
- Dec 16: F2's trigger 'regulation' was given away by the public brief; general rule questions now get a partial, and the 72-hour number needs a sharper question.
- Dec 16: The urgent guardrail had no baseline; F2's follow-up now gives about 70% decided within 72 hours.
- Dec 16: The ship question gave no sample size; it now says 6,000 past requests, which matches the 9% no-PA share.
- Dec 16: The CFO asks how many nurses this saves; the executive explanation now answers with about 20.