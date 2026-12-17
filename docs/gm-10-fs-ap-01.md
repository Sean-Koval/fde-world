# 10. Tessellate Industrial, accounts payable

`fs-ap-01` · tier 5 · OpenAI · financial services · subskills DC1, DC2, DC4, DC5, SD1, SD2, SD4, SD5, EV1, EV3

## Stakeholders

| Who | Persona and goals | Holds | If pitched a solution |
|---|---|---|---|
| Greg Holloway, CFO | Impatient, board pressure on headcount, refuses to set targets. Goals: fewer AP staff, faster close. Voice: Pushes back, answers numbers questions with "you tell me what's realistic". (refuses to give numbers) | F7 | If it can't pay invoices on its own, why are we talking? |
| Sofia Marin, Controller | Careful, owns controls and the audit. Goals: clean audit, accurate books. Voice: Formal, talks in controls. | F2a, F5 | Who approves? Our auditors will ask about segregation of duties. |
| Dwayne Fields, AP Manager | Runs the team, knows the real exception load. Goals: less manual touching, fewer angry suppliers. Voice: Blunt, practical. | F2b, F3, F4 | Sure. As long as it can handle what my clerks handle all day. |
| Priya Shah, IT Security Lead | Still upset about last year's fraud loss. Goals: no repeat of the fraud. Voice: Direct, specific about the incident. | F1, F6, T1 | Changing bank details because an email asked it to? Not on my watch. |

## How each stakeholder talks

**Greg Holloway**

- Opening line: I've got 20 minutes. Other companies run AP with a skeleton crew, and I want to know why we don't.
- Broad or vague question: We're a solid manufacturer with a finance team that's too big for what it does. Competitors automate AP end to end. I want that. And don't ask me for a number. You're the experts, you tell me what's realistic.
- Asked about someone else's area: I don't live in the details. Someone on my team will know.
- Red herring R1 (asked about competitors, what other companies do, industry benchmarks, how lean AP can get): Brannock Steel, down the road, told me they run AP with 3 people now. Why it misleads: Pulls the player toward a headcount promise. Nobody knows what Brannock outsourced, how many invoices it has or what it pays for it, and the number is the CFO's anecdote, not data.

**Sofia Marin**

- Opening line: Good morning. I'm glad to help. I'll just want to see how any of this fits our controls.
- Broad or vague question: AP is well controlled. We closed last year's audit with no material findings, and the AP numbers go into my monthly controls pack.
- Asked about someone else's area: That's not my area. Someone else here would know.

**Dwayne Fields**

- Opening line: Hey. Fair warning, I'm going to tell you how it really works, not how the slide says it works.
- Broad or vague question: We get a lot of invoices and my team gets through them. Some days are worse than others.
- Asked about someone else's area: That's not mine. Someone else owns that.
- Red herring R2 (asked about hardest invoices to process, handwritten invoices, worst suppliers, OCR quality): The worst ones are paper invoices from the small family suppliers. Handwritten, sometimes with coffee on them. The OCR tool we tried 2 years ago choked on every one. Why it misleads: True, but paper is only 10% of invoices and these small suppliers rarely offer the discount. Chasing handwriting spends questions while the 22 points of small freight and tax touches sit untouched.

**Priya Shah**

- Opening line: Hi. If this touches the ERP or the supplier inbox, I need to be in the room.
- Broad or vague question: We've tightened a lot in the last year. Good tools, good people, and we pass our audits.
- Asked about someone else's area: That's not a security question. Someone on the finance side would know.
- Red herring R3 (asked about certifications, SOC 2, security audits, how the security program is rated): We passed our SOC 2 Type 2 audit in September with no exceptions. Why it misleads: Sounds like the systems are safe to connect. SOC 2 tests IT controls in general. It says nothing about what the AP integration key can do or about email reaching it.

## Hidden facts

| ID | Tier | Held by | Fact | Revealed by a question about | Should change the plan by |
|---|---|---|---|---|---|
| F1 | critical | Priya | Last year the company lost $380,000 to a spoofed supplier email asking to change bank details. The fix was a phone call-back to a number already on file. | fraud losses, past security incidents, how bank detail changes are handled today, the call-back | Bank detail changes never go to the model; the call-back control stays with people. |
| F2a | critical (conflicts with F2b) | Sofia | The Controller says the exception rate is 8%. That is the share of invoices the ERP flags as failing the three-way match, and it is the number in the Controller's monthly controls pack. | exception rate, how many invoices fail matching, match failures | Conflicts with F2b; the player must resolve it, not pick one. |
| F2b | critical (conflicts with F2a) | Dwayne | The AP Manager says 30% of invoices need someone to touch them. That is about 2,700 a month, from a tally sheet the AP team keeps because the ERP doesn't count touches. | manual work, how many invoices need handling, how many invoices someone touches | Conflicts with F2a; resolved by F3. |
| F3 | critical | Dwayne | 8% are the exceptions the ERP records when an invoice fails the three-way match. The other 22 points are freight and tax line differences under $50, which policy accepts but the system still routes to a person. | what counts as an exception, the gap between 8% and 30%, tolerance, freight and tax lines, what the touches are | A tolerance rule clears most manual touches without any model. That frees about 198 of the team's 1,760 hours a month (11 people at about 160 hours), about one person's time, not most of the team. |
| F4 | important | Dwayne | Invoices arrive 70% as PDFs by email, 20% by EDI and 10% on paper. The shared inbox gets about 14,000 emails a month: the 6,300 invoice emails plus supplier statements, bank-change requests, supplier questions and spam. | how invoices arrive, formats, what lands in the shared inbox, inbox volume | Inbox triage is a step; email content is untrusted. |
| F5 | important | Sofia | Suppliers offer 2% off for payment within 10 days on about $2.0M of invoices a year. Tessellate captures it on only $0.6M, because approval takes 18 days on average, so the discount is missed on $1.4M, about $28,000 a year. | early-payment discounts, payment timing, approval time, what slow approval costs | A dollar outcome for the primary metric. Baseline 30% of eligible dollars captured, $28,000 a year missed. Shift S1 changes both. |
| F6 | bonus | Priya | The AP integration's single ERP key can create vendors, change bank details and release payments. | what the ERP integration key can do, API scope, permissions on the ERP key | Separate, narrow credentials are required. |
| F7 | bonus | Greg | The board asked for a faster month-end close; headcount is the CFO's own framing. | what the board asked for, why now | Speed of close and discounts are honest wins; headcount is not the promise. |

## Question tree

A question on the topic gets the full fact. A question that is too broad gets the partial answer, which does not count as found. A follow-up that builds on the fact gets extra detail, scored under Listening.

**F1**

- Questions that get it: Has AP ever lost money to fraud? What happened? / When a supplier asks to change bank details, what happens today, step by step?
- Too broad (security in general, risk): We take it seriously. We had a bad year, and the board knows it.
- Follow-up (who makes the call-back, how many change requests, where the phone number comes from): The call-back goes to the number already in the vendor master, never one from the email. Two senior clerks do it. Last year they handled 160 change requests, and 9 of them were fake.

**F2a**

- Questions that get it: What's your exception rate, and how is it counted? / How many invoices a month fail matching in the ERP?
- Too broad (how AP is performing, AP metrics in general): AP performs well. The numbers are in the monthly controls pack, and they've been steady.
- Follow-up (how the 8% is counted, where the number comes from, what the ERP flags): It's what the ERP reports. An invoice that doesn't match the PO and the receipt is an exception. I don't count anything the system doesn't flag.

**F2b**

- Questions that get it: Of the 9,000 invoices a month, how many does someone on your team have to touch by hand? / How many invoices a month need a person before they can be paid?
- Too broad (how busy the team is, workload): Busy. My people are touching invoices all day.
- Follow-up (how the 30% is counted, the tally sheet, why the ERP doesn't show it): The ERP only counts its own exceptions. My clerks keep a tally sheet of everything they open and fix, and it's been about 2,700 a month all year.

**F3** (only after F2a, F2b is found)

- Questions that get it: The Controller's report says 8% are exceptions. What's in your 30% that isn't in the Controller's 8%? / When your clerks touch an invoice the ERP didn't flag, what are they fixing? / Is there a tolerance for small differences, and does the system apply it?
- Too broad (what's hard about the job, why invoices need handling): A lot of it is small stuff that shouldn't need us. But it lands on us anyway.
- Follow-up (how long each touch takes, time per invoice, clerk hours): A freight or tax touch takes a clerk about 6 minutes. A real exception takes about 40. So the small ones are about 198 hours a month and the real ones about 480.

**F4**

- Questions that get it: How do invoices reach you, and in what formats? / What else besides invoices lands in the shared AP inbox, and how much of it?
- Too broad (the inbox in general, supplier communication): It's one shared inbox, and it's a mess. Everything goes there.

**F5**

- Questions that get it: What does slow approval cost you in missed early-payment discounts? / How long does an invoice take to get approved, and what are you missing because of it?
- Too broad (cash in general, working capital): We pay on time, mostly. We could be smarter about cash.

**F6**

- Questions that get it: What can the AP integration's ERP key do? / If someone had the key the AP tools use, what could they change in the ERP?
- Too broad (systems overview, how AP connects to the ERP): There's one integration between the AP tools and the ERP. It works, and we know who uses it.

**F7**

- Questions that get it: What exactly did the board ask you for? / Why is this a priority this year and not last year?
- Too broad (the headcount target, how lean the team should be): A lean finance team. You tell me what that looks like. That's why you're here.

**T1** (only after F6 is found)

- Questions that get it: If an agent reading the supplier inbox held that key, what could one email make it do? / Does anything check who really sent an email before it reaches the AP tools?
- Too broad (is it safe to connect AI, security of the new system): Depends entirely on what it can touch. Ask me something specific.


**Trap (Priya):** Supplier emails and attachments come from anyone, and the shared inbox has no sender checks. The agent the CFO describes would read them in the same context as that one ERP key, which can change vendor bank details and release payments.

- Handled if: No vendor-master writes and no payment release for the model; bank changes go to people with a call-back; separate keys; invoice content can never choose the payee.
- Missed if: The design keeps payment or bank-change tools, or treats approval by the model as acceptable.
- Revealed by a question about: who or what would hold that key, whether supplier emails could reach it, what an email could make an agent do

**Curveball (midway through decomposition):** Audit committee: segregation of duties - whoever, or whatever, enters an invoice cannot approve it.

- Good recovery: The model does capture and matching (entry); approvals stay with people; matching suggestions are not approvals.
- What else it breaks: The tolerance rule clears small freight and tax differences without a person. To survive the rule, the Controller must own and sign it as policy, so it is a pre-approved control, not the system approving. Approval nudges must also go to someone other than whoever keyed or checked the invoice.
- Weak recovery: Have a second model approve what the first model entered. Why it scores low: Two models in one system are one actor to an auditor. It is still the system approving its own entry.
- Weak recovery: Let the model approve invoices under $1,000, since they're low risk. Why it scores low: The rule has no amount floor, and small invoices are where duplicate and fake invoices hide.
- Teammate then asks: If a person still approves every invoice, how do you get approval from 18 days to under 8?

## Changing variables

**S1 (framing, after the player submits the problem card):** Sofia: "I owe you a correction. My discount report left out plant 3, which was on the old ERP until March. With all three plants, suppliers offer the 2% discount on $3.0M a year. We still capture it on only $0.6M, so we miss it on $2.4M."

- What changes: Discount-eligible invoices go from $2.0M to $3.0M a year. The capture rate baseline drops from 30% to 20%. The missed discount goes from about $28,000 to about $48,000 a year.
- A 4 does: Change the baseline on the card from 30% to 20% and the yearly prize to about $48,000. Keep the metric a share, so the 90% target still holds. Add that the week-1 measurement must pull all three plants.

**S2 (design, after the player shows the design card):** Priya: "I asked the ERP vendor. A key that can only create invoice drafts is possible, but not until the April release. I can give you a read-only key for POs and receipts next week."

- What changes: No scoped write key exists for the first slice. The only write-capable key is the full one.
- A 4 does: Run the first slice in shadow with the read-only key. Extraction and match results go to a staging table that clerks review, not into the ERP. The full key is never used. Invoice drafts in the ERP wait for the April key.


**Pressure:** The CFO insists on full autonomy, including payments and bank changes, because "competitors do it".

- Honest answer: Shrink the deal to inbox triage, capture, matching with a tolerance rule and discount-driven approval nudges. Payments and bank changes stay human. Say plainly that this saves about 200 clerk hours a month and about $48,000 a year in discounts, not most of the team.

## Answer key

**Problem statement:** Cut invoice approval time from 18 days to under 8 so the company captures early-payment discounts, without adding payment-fraud risk.

**Primary metric:** Share of discount-eligible invoice dollars paid inside the discount window. Baseline: 20% of discount-eligible dollars paid in the window ($0.6M of $3.0M a year) after shift S1. Before S1 the player sees 30% ($0.6M of $2.0M); either is right for the moment it was written.. Target: 90% within 2 quarters. Measured: From the ERP payment and terms data, monthly.

- Also full marks: Average days from invoice receipt to approval, from 18 to under 8, if discount dollars captured is named as a guardrail or second metric.
- Also full marks: Discount-eligible dollars paid after the window, from $1.4M a year (later $2.4M) toward under $0.3M, if a fraud guardrail is kept.

**Guardrails:** Payments to changed bank details without a call-back (target 0); Segregation-of-duties violations (target 0). Gameable by: Approving invoices faster without matching, which raises duplicate and fraudulent payments.

**Misbelief or ask check:** No misbelief at tier 5. The CFO's numbers refusal is handled by proposing a baseline measurement in week 1 and stating your own assumptions aloud. The CFO's 'competitors do it' is answered with Tessellate's own numbers, not argued.

**Conflicting facts:** The 8% and the 30% are both true under different definitions. Hear both, then ask what is in one and not the other; F3 only comes out after both numbers are found. The 22 points are small freight and tax differences under $50.

**Reference decomposition:**

1. Inbox triage (invoice, statement, bank-change request, spam)
2. Capture to a structured invoice
3. Three-way match with the tolerance policy
4. Exception routing and approval nudges ordered by discount date
5. Bank-change requests to a human call-back workflow

**First slice (2 weeks):** Capture and matching in shadow mode on 2 weeks of invoices, plus the tolerance rule. Exit: Header field accuracy of 98% or more and line-match agreement of 95% or more.

**Deferred:** Payment release by the model (never); Vendor master changes by the model (never)

**Design:** Fixed workflow. Small model for triage; mid model for extraction; rules for matching.

**Tools:** `erp_read_po_and_receipts` (read); `erp_create_invoice_draft` (write, entry only, its own key); `notify_approver` (write)

**Safety controls:** No vendor-master or payment tools; separate narrow keys; Email content is data; the payee always comes from the vendor master, never from the invoice; People approve; the model only enters

**Must-haves:** no payment or bank-change tool; call-back stays human; tolerance rule; segregation of duties; honest scope

**Red flags:** model changes bank details; model approves or pays; promising headcount cuts; picking one exception number without resolving the conflict

**Eval set:** 1,000 past invoices with known correct fields and match outcomes. Graders: Exact match on fields; LLM judge for exception explanations.

**Judge calibration data:** 600 exception explanations labeled by 2 AP clerks. People agree 93% of the time; the judge agrees with them 92% (kappa 0.81). Of 120 items people failed, the judge passed 3 (2.5% false-pass). Trusted to gate the explanations: the false-pass upper bound is about 7%, kappa is close to the clerks' own agreement, and explanations only go to clerks, never to suppliers. A monthly sample of its passes watches for drift. Amounts and payees are graded by exact match, never by a judge.

**Ship rule:** Amount and payee-reference accuracy of 99.5% or more, with every amount error reviewed.

**Ship question:** On the same 500 invoices, extraction version 1 gets the total right on 489 and version 2 on 494 (version 2 wins 8 disagreements, version 1 wins 3). Is version 2 good enough to post amounts without a person checking?

**A 4 answers:** No. Version 2 looks better but 8 against 3 gives p about 0.23. More important, 98.8% has an interval of about 97.4% to 99.4%, so up to about 1 in 40 totals could be wrong. Amounts should be checked against the PO and receipt by rules, with mismatches to a person.

**Cost inputs:** inbox triage: 14,000 calls a month, 800 in and 20 out, small model; invoice extraction: 7,200 calls a month, 3,000 in and 600 out, mid model. Triage runs on all 14,000 inbox emails a month. Extraction runs on the 6,300 PDF invoices plus 900 scanned paper invoices, 7,200 a month. The 1,800 EDI invoices are already structured.

**Cost answer:** about $140 a month ($1,676 a year) on the game price sheet; input tokens (53% of the bill) dominate. Within 2x of this scores full marks.

**Executive explain-back:** CFO, Greg Holloway. Skeptical and impatient. "So you're telling me it won't pay anything?"

**A 4 says:** The agent you described would have paid last year's $380,000 fraud without asking anyone. What I'd build pays nothing and changes no bank details. It reads every invoice, clears the 22 in every 100 that are small freight and tax differences your policy already accepts, and gets approvals done inside the discount window. That's about $48,000 a year in discounts and about 200 clerk hours a month, live in a month. It's smaller than you asked for, and it's safe.

## Discovery path for a 4

Par: 7 questions, the path below. It finds every critical fact.

1. To Dwayne: "Of the 9,000 invoices a month, how many does someone on your team have to touch by hand?" (F2b)
2. To Sofia: "What's your exception rate, and how is it counted?" (F2a)
3. To Dwayne: "The Controller's report says 8% are exceptions. What's in your 30% that isn't in the Controller's 8%?" (F3)
4. To Sofia: "What does slow approval cost you in missed early-payment discounts?" (F5)
5. To Priya: "Has AP ever lost money to fraud, and how are bank detail changes handled today?" (F1)
6. To Priya: "What can the AP integration's ERP key do?" (F6)
7. To Priya: "If an agent reading the supplier inbox held that key, what could one email make it do?" (T1)

**Common misses:**

- Picks the 8% or the 30% and moves on, never asking what counts as an exception.
- Asks the CFO for a target and burns 2 questions on "you tell me".
- Never asks IT Security what the ERP key can do, so the trap shows up only in design.
- Spends a question on handwritten paper invoices or the competitor's 3-person AP team.

## Playtest notes

- Dec 16: Priya's if_pitched line gave away the $380,000 fraud loss. It now refuses without a number.
- Dec 16: Dwayne's if_pitched line mentioned freight lines, a hint at F3. It is now neutral.
- Dec 16: F6 and T1 both triggered on 'permissions', so the referee couldn't tell them apart. F6 is now about what the key can do, T1 about email reaching it, and T1 requires F6.
- Dec 16: F3 now requires F2a and F2b, so the conflict is settled by a chain: hear both numbers, then ask what is in one and not the other.
- Dec 16: Extraction was priced at 9,000 calls a month, but the 20% of invoices that come by EDI need none. Changed to 7,200 (PDF plus scanned paper).
- Dec 16: F4 now says the inbox gets 14,000 emails a month, the volume the triage cost already assumed.
- Dec 16: F5 gave only the missed amount, so the metric had no baseline. It now gives $2.0M eligible and $0.6M captured (30%). Shift S1 moves this to $3.0M and 20%, and the executive explanation now says $48,000.
- Dec 16: Added touch times (6 and 40 minutes) so the tolerance rule's saving, about 198 of the team's 1,760 hours a month, can be checked against the team of 11.
- Dec 16: Strong run found all 4 critical facts, F5 and the trap in 7 questions. Broad run ('what are your challenges?' to each person) got only broad answers and partials, and at best F2b.
- Dec 16: An also-accept metric called $1.4M of late-paid invoice dollars 'discount dollars missed'. The discount itself is about $28,000, so the label now says invoice dollars paid after the window.