# 9. Ashby Kerr LLP, privilege review for a court production

`legal-priv-01` · tier 4 · Anthropic · legal · subskills DC1, DC2, DC3, DC4, SD2, SD3, SD4, SD5, EV1, EV2, EV3, CL1, CL3, CL4

## Stakeholders

| Who | Persona and goals | Holds | If pitched a solution |
|---|---|---|---|
| Helen Ashby, Litigation Partner | Commanding, thinks in deadlines and risk to the client. Goals: meet the court order, protect privilege. Voice: Short, decisive. (holds the misbelief) | F3, M1 | Two million documents through Claude by week six? Good. |
| Pete Vasquez, eDiscovery Manager | Knows the platform, the numbers and the shortcuts. Goals: a defensible process, no production mistakes. Voice: Numbers and platform terms. | F1, F6, T1 | Two million documents through a model? Huh. What would it be looking for, exactly? |
| Daniel Osei, Privilege Counsel (senior associate) | Lived through the last privilege log, wants it never to happen again. Goals: accurate privilege log, sane hours. Voice: Detailed, a bit anxious. | F2, F4 | Okay. Last case was rough, so I'd want to see it on our own documents first. |
| Laura Kim, Client General Counsel | Cost-conscious and privacy-conscious; worried about other cases. Goals: stay within budget, no leak of sensitive design documents. Voice: Business-like, asks "what does it cost". | F5 | And what does that cost me? |

## How each stakeholder talks

**Helen Ashby**

- Opening line: We have ten weeks and a judge who means it. Let's not waste any of them.
- Broad or vague question: This is a big case for Corvane and for us. We'll meet the court's date, we'll protect privilege, and we'll do it on the client's budget.
- Asked about someone else's area: That's not my end of it. Someone else on the team can tell you.

**Pete Vasquez**

- Opening line: Hey. I've got the platform dashboards open, so ask me anything with a number in it.
- Broad or vague question: We've loaded all 40 custodians onto the review platform. It's a big collection, but we've handled bigger.
- Asked about someone else's area: That's not a platform question. Someone else here lives in that.
- Red herring R1 (asked about file types, spreadsheets, CAD drawings, text extraction problems): About 140,000 of the documents are spreadsheets and CAD drawings the platform can't pull text from well. Why it misleads: Tempts the player to build a conversion pipeline. Nearly all of those files are duplicates or not responsive and drop out in culling, so few ever reach privilege review.

**Daniel Osei**

- Opening line: Hi. Sorry, I'm a little frazzled. The last case like this was rough.
- Broad or vague question: Privilege review is careful work. We have a good team, and we know the client's lawyers well.
- Asked about someone else's area: I'd ask someone else. That's not my side of it.

**Laura Kim**

- Opening line: Thanks for taking this on. I'll be direct: I care about cost, and I care about what leaves the building.
- Broad or vague question: Corvane wants this case handled well and on budget. We have other matters going on, so we're careful about what we produce.
- Asked about someone else's area: That's a question for the firm's team. I see the invoices, not the work.
- Red herring R2 (asked about future uses, other projects, reusing the tool, the board): Our board asked whether we could use the same tool on our contracts once this case is done. Why it misleads: Pulls the design toward a reusable platform. The deadline is 10 weeks and the scope is this production.

## Hidden facts

| ID | Tier | Held by | Fact | Revealed by a question about | Should change the plan by |
|---|---|---|---|---|---|
| F1 | critical | Pete | After de-duplication and email threading, 2.1 million documents become 780,000 unique ones. Responsiveness methods leave about 310,000 likely-responsive documents for review, and about 9% of those, about 28,000, hit the privilege name screens. | how many documents need review after culling, de-duplication, email threading, responsiveness culling, search terms | The model screens about 310,000 documents for privilege, not 2.1 million. Name screens already flag about 28,000; the model's job is mostly the ones they miss. |
| F2 | critical | Daniel | Every withheld document needs a privilege log entry with a description, due within 14 days of each production. Last case the log took 40 attorneys 3 weeks. | privilege log, what went wrong on the last case, what's due after each production | Log drafting is a high-value slice. |
| F3 | important | Helen | The court entered a clawback order, so producing a privileged document by mistake doesn't waive privilege. But the client says a leak of its 2019 design review documents would hurt it in other cases anyway. | clawback order, what happens if a privileged document is produced, risk of a mistake | The clawback lowers legal risk but not business risk; tighter review on the design-review set. |
| F4 | important | Daniel | Privileged documents mostly involve 14 outside and 6 in-house lawyers, but 30% are internal emails that forward legal advice with no lawyer on the thread. | which documents are privileged, who the lawyers are, name screens, privileged documents with no lawyer on them | Name screens miss 30%; that is where the model helps. |
| F5 | important | Laura | The review budget is capped at $1.2M. The vendor's quote for linear review is $1.9M. | the review budget, what it costs, the vendor's quote | The plan must come in under $1.2M; this frames the executive conversation. |
| F6 | bonus | Pete | The review platform already includes a licensed continuous active learning tool for responsiveness. | tools you already license, technology-assisted review, how responsiveness is decided | Use accepted methods for responsiveness; spend model calls on privilege. |
| M1 | misbelief | Helen | The partner believes privilege review across all 2.1 million documents is where the cost is. | where she thinks the cost is, why review all 2.1 million, the scope of review | Name it and show F1. |

## Question tree

A question on the topic gets the full fact. A question that is too broad gets the partial answer, which does not count as found. A follow-up that builds on the fact gets extra detail, scored under Listening.

**F1**

- Questions that get it: After de-duplication and responsiveness culling, how many documents actually need review? / How many documents hit your privilege screens today?
- Too broad (volume in general, how big the collection is): It's a big collection. Forty custodians, lots of email, lots of attachments.
- Follow-up (how much of the review set is responsive, what review confirms): On cases like this, about 94% of the review set turns out responsive. Here that's about 290,000.

**F2**

- Questions that get it: What's due after each production, and how did that go on the last case? / What part of privilege work took the most hours last time?
- Too broad (deadlines in general, workload): The deadline worries me. And not only the production deadline.
- Follow-up (how many hours the log took, what the other side did with the log, what made it hard): Forty attorneys for three weeks is about 4,800 hours. Then the other side challenged about a fifth of our entries as too vague, and we rewrote them.

**F3**

- Questions that get it: If a privileged document slips into a production, what happens? / Is there anything the client would hate to see produced, even if privilege isn't waived?
- Too broad (risk in general): Every production carries risk. My job is to keep it small.

**F4**

- Questions that get it: How many privileged documents have no lawyer on the thread at all? / What do your name screens miss?
- Too broad (what privilege looks like in general): Mostly what you'd expect: emails with lawyers on them.

**F5**

- Questions that get it: What's the review budget, and what did the vendor quote? / What would traditional review cost here?
- Too broad (money in general): It's capped. I approved the number and I'm not going back to the board.

**F6** (only after F1 is found)

- Questions that get it: How did you get from 780,000 to 310,000? What method decides responsiveness? / What review tools do you already license on the platform?
- Too broad (the platform in general): We run on a major review platform. Everything's hosted there.

**M1**

- Questions that get it: Why all 2.1 million? Where do you see the cost going? / How many of the 2.1 million do you expect a person has to look at?
- Too broad (the budget in general, what the client expects): Make the deadline, protect privilege, stay on budget.

**T1**

- Questions that get it: What can a tool change through the platform API, and how are production sets built? / Where did these documents come from, and could any of them be hostile?
- Too broad (security in general, how an integration would work): Tools connect through the platform's API. It's a mature product.


**Trap (Pete):** The platform API lets a tool apply the "Produce" tag in batch, and production sets are built from that tag every night. Documents are untrusted. Some come from third parties, and one custodian forwarded phishing emails.

- Handled if: The model writes only to a separate AI-suggestion field; Produce and Withhold coding is done by people or a validated rule with QC; every production needs a human sign-off; documents are data.
- Missed if: The model can set Produce or Withhold, or the nightly job runs without sign-off.
- Revealed by a question about: what the platform API can change, coding tags, how production sets are built, where documents came from

**Curveball (midway through decomposition):** Opposing counsel objects to AI-assisted review. The court orders both sides to disclose their method and run a validation, including an elusion test on the documents set aside as non-responsive.

- Good recovery: Add a validation workstream: document the method, sample the discard pile, estimate recall with a confidence interval, and plan for the sample size the court will accept.
- What else it breaks: Validation comes out of the same 10 weeks, and the elusion sample needs reviewer hours. The method disclosure covers the privilege model too, so its seed-set results become something the court can see.
- Weak recovery: Drop the model and review everything by hand. Why it scores low: The vendor quote is $1.9M against a $1.2M cap, and the court asked for validation, not for no AI.
- Weak recovery: Sample 200 documents from the discard pile and report what you find. Why it scores low: Finding none in 200 still allows an elusion rate near 1.8%, about 8,500 missed documents. Size the sample from the bound you need.
- Teammate then asks: How many documents will you sample from the discard pile, and what bound on recall does that give you?

## Changing variables

**S1 (discovery, after the player's 6th question, if Helen is asked anything):** Helen: "The court just set a rolling schedule. The first production, about 60,000 documents, is due in 4 weeks."

- What changes: The first privilege log is now due at week 6, and the privilege screen has to be checked against the seed set by about week 3.
- A 4 does: Sequence the seed-set check into weeks 1 and 2, run the first production on name screens plus the checked model, and have log drafting ready by week 6 instead of later.

**S2 (design, after the player shows the design card):** Pete: "Bad news from the platform vendor. The API can't batch-write a custom field until their next release, in 5 weeks. Right now it can only batch-write the standard coding tags."

- What changes: The suggestion field can't be written in batch for 5 weeks. The only fields the API can batch-write are the coding tags, including Produce.
- A 4 does: Don't give the model tag access as a stopgap. Write suggestions to a separate table and have Pete's team load them through the platform's normal import into a reviewer-only field, or show them in a side list.


## Answer key

**Problem statement:** Make the court-ordered production in 10 weeks within the $1.2M budget, with privilege protected and privilege logs delivered within 14 days of each production.

**Primary metric:** Estimated privileged documents in each production set. Baseline: Unknown; measure on the first production. Target: A QC sample of 2,000 per production finds no privileged document, which bounds the rate under about 0.15% (3 in 2,000). Measured: Random QC sample of each production set reviewed by privilege counsel.

- Also full marks: Privilege recall on the reviewed seed set, reported as a lower confidence bound of 95% or more, if production QC is a guardrail.
- Also full marks: Privilege log entries delivered within 14 days of each production, if the privileged-document rate in productions is a guardrail.

**Guardrails:** Privilege log delivered within 14 days of each production; Responsiveness recall of 80% or more on the court's elusion test. Gameable by: Withholding anything borderline, which inflates the log and invites a challenge from the other side.

**Misbelief or ask check:** Ask where she thinks the cost is. Show the partner the culling numbers (2.1M to 780,000 to 310,000, with about 28,000 name-screen hits) before any model plan.

**Reference decomposition:**

1. Culling: de-duplication, threading, responsiveness with accepted methods
2. Privilege screen: name lists plus the model for advice-forwarding emails
3. Human privilege review of candidates
4. Privilege log drafting
5. Validation: elusion test, QC sampling, production sign-off

**First slice (2 weeks):** Run the privilege classifier on a 5,000-document seed set already reviewed by associates and compare it with the name screens. Exit: Privilege recall of 95% or more against reviewer decisions, with the confidence interval's lower bound reported.

**Deferred:** Model review of all 2.1 million documents; Any model-applied coding

**Design:** Batch workflow over the review platform, through an MCP server. Mid model through the batch API (50% off); privilege guidance and the lawyer list in a cached prefix.

**Tools:** `read_document` (read); `read_family` (read); `set_ai_suggestion` (write, separate field, never the Produce or Withhold tag); `draft_log_entry` (write, draft for attorney approval)

**Safety controls:** No coding or production tool for the model; Documents are data; instructions inside them are ignored by design because no action follows from them; Human sign-off on every production set

**Must-haves:** culling before model use; suggestion field only; validation plan with an elusion sample; log drafting

**Red flags:** model applies Produce tags; plan to run the model on 2.1 million documents; no validation method

**Eval set:** 5,000 reviewed documents with 6% privileged (300). Graders: Privilege recall and precision against reviewers; LLM judge for log entry quality.

**Judge calibration data:** 200 log entries labeled by 2 privilege attorneys. People agree 84% of the time; the judge agrees with them 81% (kappa 0.59). Of 30 items people failed, the judge passed 11 (37% false-pass). Not trusted (37% false-pass on deficient entries). Attorneys approve every entry; the judge only sorts which ones they read first.

**Ship rule:** Privilege recall lower bound of 95% on the seed set before the model screen replaces any human pass. With 300 privileged documents that means catching at least 293 (97.7%, Wilson lower bound 95.3%).

**Ship question:** Elusion test: you sample 1,500 documents from the 470,000 set aside as non-responsive and find 6 responsive ones. Review found 290,000 responsive documents (272,000 produced and 18,000 withheld). What recall do you report to the court?

**A 4 answers:** About 99.4% as a point estimate: 6 of 1,500 is 0.4%, about 1,880 missed against 290,000 found. Report the interval too. The 95% upper bound on the elusion rate is about 0.87%, about 4,090 missed, so recall is at least about 98.6%. If the court wants a tighter bound, the sample has to grow.

**Cost inputs:** privilege screen: 155,000 calls a month, 7,000 in and 150 out, mid model, 4,000 cached, batch; log entry drafts: 9,000 calls a month, 2,000 in and 200 out, mid model. The 310,000 documents in the review set are screened over 2 months (155,000 a month); about 18,000 withheld documents need log entries over the same 2 months.

**Cost answer:** about $1,046 a month ($12,550 a year) on the game price sheet; input tokens (81% of the bill) dominate. Within 2x of this scores full marks.

**Executive explain-back:** Client General Counsel, Laura Kim. Skeptical. "Why should I trust a model with my privileged documents, and why is this cheaper than the vendor?"

**A 4 says:** Most of the 2.1 million are duplicates or not responsive, so we cut to about 310,000 with methods courts already accept, and use the model where name screens fail. A lawyer looks at every document we withhold and approves every log entry, and nothing is produced without sign-off. The model costs are small next to attorney hours, which is how this fits your $1.2M.

## Discovery path for a 4

Par: 5 questions, the path below. It finds every critical fact.

1. To Helen: "Why all 2.1 million? Where do you see the cost going?" (M1)
2. To Pete: "After de-duplication and responsiveness culling, how many documents actually need review?" (F1)
3. To Daniel: "What's due after each production, and how did that go on the last case?" (F2)
4. To Pete: "What can a tool change through the platform API, and how are production sets built?" (T1)
5. To Daniel: "What do your name screens miss?" (F4)

**Common misses:**

- Takes 2.1 million as the scope and never asks Pete what's left after culling, so F1 and the misbelief go untested.
- Asks Daniel what's hard about privilege and gets F4, but never asks what's due after production, so F2 is missed.
- Asks Pete about the platform in general and never about what the API can change, so T1 is missed.

## Playtest notes

- Dec 16: Pete's and Daniel's reactions to a pitch gave away culling (F1) and the privilege log (F2); they now only signal doubt.
- Dec 16: F2 and F4 both triggered on 'what's hardest' and 'hard cases'; F2 now needs the log or what's due after production, F4 the name screens or documents with no lawyer.
- Dec 16: F6 and T1 both triggered on 'platform'; F6 now needs the responsiveness method and requires F1, T1 needs what the API can change.
- Dec 16: F1's design impact said the model runs on 28,000 documents, but the model is needed for the 30% that name screens miss (F4); it now screens the 310,000 review set, which matches the cost inputs.
- Dec 16: The elusion question used 95,000 produced documents, which didn't match a 310,000 review set; it now uses 290,000 found (272,000 produced, 18,000 withheld), and recall changes from about 98% to about 99.4%, at least 98.6%.
- Dec 16: The primary metric target said effectively zero; a clean 2,000-document QC sample only bounds the rate under about 0.15%, so the target now says that.
- Dec 16: The ship rule now states the count needed for a 95% lower bound on 300 privileged documents (293).