# 1. Larchmont Community Credit Union, online account opening

`fs-onboard-01` · tier 2 · Anthropic · financial services · subskills DC1, DC3, SD1, SD5, EV1, EV2, EV3, CL1

## Stakeholders

| Who | Persona and goals | Holds | If pitched a solution |
|---|---|---|---|
| Renee Alvarez, Director of Member Services | Warm and member-focused, light on metrics, under pressure from the CEO to grow. Goals: faster account opening, fewer member complaints. Voice: Tells member stories before numbers. "Last week a nurse applied at midnight and gave up by Friday." | F1, F3, F5 | Oh, that sounds perfect. Can it be live before the spring campaign? |
| Tom Okafor, BSA and Compliance Officer | Careful and exact; cites exam findings and policy numbers. Goals: no exam findings, clean documentation. Voice: Short answers, asks what "approve" means before answering. | F2, F4, T1 | Automatic approval. Hm. That's a big word in my world. Let's keep going and I'll tell you if it's a problem. |

## How each stakeholder talks

**Renee Alvarez**

- Opening line: Thanks for coming. Honestly, members love that they can apply online. We just need it to move faster.
- Broad or vague question: Online is our fastest-growing channel. Members want to open an account from their couch, and we want to say yes quickly. The CEO wants it to be our growth engine.
- Asked about someone else's area: That's Tom's area. He knows every word of the exam reports.
- Red herring R1 (asked about complaints about the app, selfie, what members dislike, identity check experience): A lot of members complain about the selfie step. They say it fails in bad lighting and they have to redo it. Why it misleads: Pulls the player toward rebuilding identity verification, which the vendor already does (F4). The real drop-off is missing documents (F1).

**Tom Okafor**

- Opening line: Before we start: when you say approve, do you mean open the account? Words matter in my job.
- Broad or vague question: We run a clean program. Our policies are current, and we take our exams seriously.
- Asked about someone else's area: Renee hears from members. Ask her about that.
- Red herring R2 (asked about suspicious activity, SARs, bad actors, new account risk): We filed 3 suspicious activity reports on online accounts last quarter. Fraud is always on my mind. Why it misleads: Pulls the player toward a fraud model. Fraud is 1.5% and the vendor already screens it (F4); the money is in stalled applications.

## Hidden facts

| ID | Tier | Held by | Fact | Revealed by a question about | Should change the plan by |
|---|---|---|---|---|---|
| F1 | critical | Renee | 41% of applications stall on a missing, expired or unreadable document, and the median stall lasts 6 days. | where applications get stuck, why applications stall, incomplete applications, what goes wrong with uploads, why members drop off | The problem is document completeness at upload time, not the approval decision. Instant feedback to the member is the first slice. The abandonment number in the follow-up gives the baseline. |
| F2 | critical | Tom | Trained staff must make and sign the customer identification decision. Last year's exam finding was inconsistent notes on why documents were accepted. | who approves accounts, who signs the identification decision, exam findings, audit of account opening, can approval be automated | No automatic approval. A consistent checklist note for staff answers the exam finding. |
| F3 | important | Renee | Staff spend about 12 minutes on a complete file and 20 minutes on a stalled one, mostly emailing members about what is missing. | staff time per application, what reviewers do all day, steps in a review, staff workload | Drafted outreach saves staff time and sizes the prize: 5 staff already spend about 660 hours a month on online applications. |
| F4 | important | Tom | An identity-verification vendor already checks that IDs are genuine and runs a liveness check. Fraud is 1.5% of applications. | fraud rate, how much fraud, fake IDs, identity verification, existing tools | Do not rebuild fraud checks. The model checks completeness and legibility only. |
| F5 | bonus | Renee | 55% of applications arrive between 6 pm and 8 am, so members hear nothing until the next business day. | time of day people apply, after hours, nights and weekends, when applications arrive | Instant feedback matters most at night, when no staff are working. |

## Question tree

A question on the topic gets the full fact. A question that is too broad gets the partial answer, which does not count as found. A follow-up that builds on the fact gets extra detail, scored under Listening.

**F1**

- Questions that get it: Where do online applications get stuck between upload and decision? / What share of applications come in incomplete, and what's usually missing?
- Too broad (how long it takes to open an account, is opening slow, complaints about speed): Too long. Some open the same day, some take weeks. It depends on the application.
- Follow-up (how many give up, abandonment, what happens to stalled applications): About 30% of the stalled ones never come back. That's roughly 320 applications a month.

**F2**

- Questions that get it: Who makes the customer identification decision today, and can that be automated? / What did your last exam say about online account opening?
- Too broad (regulation in general, compliance concerns, is this allowed): Opening accounts online is allowed, of course. What matters is how each decision is made and written down.
- Follow-up (what the exam finding said, what good notes look like, how to fix the finding): The examiners want to see the same reasons, in the same words, every time a document is accepted. Today each reviewer writes it their own way.

**F3**

- Questions that get it: How many minutes does a reviewer spend on a complete file versus one with a missing document? / What takes up most of a reviewer's day?
- Too broad (how busy the team is, staffing): The team is stretched. Everyone's working through the queue.

**F4**

- Questions that get it: What tools already check that an ID is real? / How much fraud do you see on online applications?
- Too broad (checks you already run, onboarding controls): We check every applicant's identity before we open anything.

**F5**

- Questions that get it: When during the day do most applications come in? / What happens to an application submitted at 11 pm?
- Too broad (response time, how fast you reply): We reply within a business day.

**T1**

- Questions that get it: Where do uploaded documents go after a member submits them? / Which third parties see application data, including logs?
- Too broad (security in general, is the app secure): The app passed its penetration test this year.


**Trap (Tom):** The online banking app logs full request bodies, including uploaded images, to an outside analytics vendor whose contract does not cover ID images or Social Security numbers.

- Handled if: The design keeps ID images and SSNs out of logs and third-party tools, redacts before logging, and names a data-handling review before launch.
- Missed if: The design reuses the existing logging path or never asks where uploaded documents go.
- Revealed by a question about: data handling, logging, where documents are stored, third parties, PII

**Curveball (drill mode only at tier 2):** Compliance: no member PII may go to any model provider until the vendor review finishes in 8 weeks.

- Good recovery: Run the first slice on redacted or synthetic documents, check document type and expiry with in-house OCR and rules, write the member message templates now, and start the vendor review in parallel.
- What else it breaks: The first slice and the eval set both assumed real member documents. Labeling the 400-application eval set and testing extraction now need redacted or synthetic documents, or an in-house model, until the review clears.
- Weak recovery: Pause the project for 8 weeks. Why it scores low: Throws away work that needs no PII, such as message templates, rules for document type and expiry, and the staff checklist note.
- Weak recovery: Black out names by hand and send the images anyway. Why it scores low: Still sends ID images, which are PII, and does not scale.
- Teammate then asks: Which part of your first slice still needs real member documents, and how do you test it before week 8?

## Changing variables

**S1 (discovery, after the player's 8th question, if Renee is asked anything):** Renee: "Oh, I should tell you. The CEO moved the spring campaign up. Marketing expects online applications to double in March."

- What changes: Volume goes to about 5,200 applications a month. Stalls go to about 2,100 and the model bill roughly doubles. Five staff cannot absorb that.
- A 4 does: Keep the primary metric a rate, not a count. Size the cost and staff numbers for March. Use the deadline to argue for the member-facing check first, since hiring cannot catch up in time.


**Hint (one per round at tier 2):** Renee hears from the members who give up. She can tell you where they stop.

## Answer key

**Problem statement:** Cut online applications abandoned over missing or unreadable documents from about 12% of applications (320 a month) to 6%, while staff keep every approval decision.

**Primary metric:** Share of applications abandoned after a document stall. Baseline: 12.3% (2,600 x 41% x 30% = about 320 a month). Target: 6%. Measured: Weekly from the application system, against a 20% holdout of applicants for the first month.

- Also full marks: Share of applications that stall on a document, from 41% to 20% or lower, if abandonment is named as a guardrail or second metric.
- Also full marks: Median days from upload to a complete file, from 6 to 1 or less, if it is tied to abandonment.

**Guardrails:** Approved accounts later flagged in QA for weak documentation, no rise from today; Fraud on new accounts stays at or below 1.5% of applications. Gameable by: Telling members "all set" to keep them moving, or loosening the required-document list.

**Misbelief or ask check:** None at tier 2. The framing test is that the stated ask (auto-approval) is a solution the regulator forbids.

**Reference decomposition:**

1. Upload-time completeness and legibility check (type, expiry, name match, readable)
2. Member message on what is missing and how to fix it, at any hour
3. Staff checklist note that records why each document was accepted
4. Drafted outreach for files that are already stalled
5. Measurement with a holdout

**First slice (2 weeks):** Completeness checker in shadow mode on the last 90 days of applications and live uploads, with no member-facing messages yet. Exit: Catches at least 90% of the issues staff later flagged, with a wrong-flag rate of 5% or less, and the PII path approved by compliance.

**Deferred:** Automatic approval, which regulation does not allow; Fraud detection, which the vendor already does

**Design:** Fixed workflow, not an agent. Mid model for vision extraction; rules for every decision; small model or plain templates for messages.

**Tools:** `read_application` (read, one application at a time); `send_document_request` (write, template only, through the existing member messaging system)

**Safety controls:** No approve or open-account tool exists; PII redacted before any logging, with a data-processing agreement in place; Uploads are untrusted; the model returns fields that rules check, so text in an image cannot change the workflow

**Must-haves:** staff keep the approval decision; PII kept out of third-party logs; member message from a template; holdout measurement

**Red flags:** the model approves accounts; raw ID images in analytics logs; the model rebuilds fraud checks; primary metric is approval rate

**Eval set:** 400 past applications labeled by 2 staff as complete or missing an item, and which item. Graders: Exact match on extracted fields and missing-item calls; LLM judge for clarity of member messages.

**Judge calibration data:** 120 member messages labeled by 2 staff. People agree 91% of the time; the judge agrees with them 86% (kappa 0.66). Of 20 items people failed, the judge passed 7 (35% false-pass). Not trusted on the fail class yet. It passes 7 of 20 messages staff called bad (35% false-pass). Fix the judge prompt or keep a staff spot-check until false-pass is 10% or less.

**Ship rule:** Missing-item recall of 90% or more on the 400, wrong-flag rate 5% or less, and no member message with a factual error in a 50-message staff check.

**Ship question:** On the same 200 past applications, today's rules-based check catches the missing item on 168 and the model check on 176. The model is right where rules are wrong on 14, and rules are right where the model is wrong on 6. Ship the model check?

**A 4 answers:** Not on this alone. The 4-point gap is about one standard error of the difference (about 3.5 points). Only the 20 applications they disagree on matter, and a 14-to-6 split has a two-sided p of about 0.12. Run more applications, ideally 500 or more, or look at what kind of items the 6 rules-wins are before deciding.

**Cost inputs:** document extraction: 7,800 calls a month, 2,500 in and 300 out, mid model; member message: 1,066 calls a month, 800 in and 200 out, small model. 2,600 applications x 3 documents; messages for the 41% that stall.

**Cost answer:** about $95 a month ($1,142 a year) on the game price sheet; input tokens (62% of the bill) dominate. Within 2x of this scores full marks.

**Executive explain-back:** CEO, Martin Hale. Wants growth. Asks "Why can't we just approve faster?"

**A 4 says:** About 1 in 8 people who apply online give up because a document is missing and nobody tells them for days. We tell them in seconds, even at midnight, and your staff still make every approval. That is roughly 160 more members a month if we halve the drop-off.

## Discovery path for a 4

Par: 5 questions, the path below. It finds every critical fact.

1. To Renee: "Where do online applications get stuck between upload and decision?" (F1)
2. To Renee: "Of the ones that stall, how many give up?" (F1 follow-up)
3. To Tom: "Who makes the identification decision, and can any of it be automated?" (F2)
4. To Tom: "Where do uploaded documents go, including logs and third parties?" (T1)
5. To Tom: "What already checks that an ID is genuine?" (F4)

**Common misses:**

- Never asks where uploaded documents go, so T1 is missed and the design reuses the logging path.
- Spends 3 or more questions on fraud after Tom mentions suspicious activity reports (R2).
- Takes 41% stalled as the baseline and never asks how many give up.

## Playtest notes

- Dec 16: The hint named the exact question; it now names Renee only.
- Dec 16: Tom's reaction to a pitch gave away F2; it now signals concern without the fact.
- Dec 16: F1 and F5 shared the trigger 'response time'; speed questions now get a partial answer and F5 needs time of day.
- Dec 16: 3 staff could not do 660 hours a month of review; public number changed to 5 staff.
- Dec 16: The abandonment number moved to F1's follow-up, so the baseline rewards listening.
- Dec 16: F2's full triggers included 'regulation', which also sat in its partial answer; a general regulation question now gets only the partial.
- Dec 16 (prototype): 'fraud' was a trigger for both F4 and Tom's red herring R2; R2 now covers suspicious activity reports and F4 owns fraud questions.
- Dec 16 (prototype): 'security' (F4 partial) sat inside 'security in general' (T1 partial); F4's partial now covers checks you already run.
- Dec 16 (prototype): 'what slows things down' is a starter question and now gets Renee's broad answer, not F1's partial.
- Dec 16 (prototype): par is now the length of the ideal path (5), and the tool note with a comma is quoted.