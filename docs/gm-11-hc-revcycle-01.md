# 11. Ridgeview Health System, claim denials

`hc-revcycle-01` · tier 5 · Anthropic · healthcare · subskills DC1, DC2, DC4, DC5, SD2, SD3, SD4, SD5, EV2, EV3, EV5

## Stakeholders

| Who | Persona and goals | Holds | If pitched a solution |
|---|---|---|---|
| Alan Pierce, CFO | Under margin pressure, wants a staffing story, won't set targets. Goals: cut costs, raise revenue. Voice: Brusque. "Don't ask me for targets, you're the experts." (refuses to give numbers) | F6 | If it doesn't let us cut coders, why bother? |
| Karen Holt, VP of Revenue Cycle | Confident, sure coding is the issue. Goals: lower denials, faster cash. Voice: Executive, generalizes. | F1a, F4, F7 | Yes. That's exactly what I've been asking for. When can we start? |
| Luis Ortega, Denials Manager | Has the data and is tired of being ignored. Goals: appeal more denials, stop preventable ones. Voice: Specific, pulls up reports. | F1b, F5 | Okay. You'd be the fourth vendor this year to tell me that. |
| Dr. Mei Tan, Chief Compliance Officer | Physician turned compliance lead, very careful about billing levels. Goals: no audit findings, no billing settlement breach. Voice: Measured, explains the risk in plain terms. | F3, T1 | An agent that codes and submits on its own would be the first thing the auditors look at. |

## How each stakeholder talks

**Alan Pierce**

- Opening line: I'll be blunt. Margins are thin and the board wants a plan. Let's not waste each other's time.
- Broad or vague question: Billing costs too much and brings in too little. Everyone tells me AI can do coding now. I want a plan. And don't ask me for targets. You're the experts.
- Asked about someone else's area: Not my level of detail. Someone on the team will know.
- Red herring R1 (asked about competitors, other health systems, what vendors promise, what St. Brendan's did): St. Brendan's across town told our board they cut 40 coders with an AI coding vendor. Why it misleads: Pulls the player toward coder cuts. Nobody here knows St. Brendan's terms or results, and St. Brendan's isn't under a billing settlement. Coding is the smallest denial cause at Ridgeview.

**Karen Holt**

- Opening line: Thanks for coming. I'll tell you up front, I've been in revenue cycle 20 years. I know where it hurts.
- Broad or vague question: Revenue cycle is under pressure everywhere. We need cleaner claims and faster cash, and the team is stretched thin.
- Asked about someone else's area: That's not in my reports. Someone else would know.
- Red herring R2 (asked about coding quality, coder accuracy, coding audit scores): Our coding accuracy audit last quarter scored 93%. Our goal is 95%. Why it misleads: True, and it sounds like proof that coding is the problem. But coding causes only 14% of denials. Chasing the score pulls the plan toward coding assist, the riskiest and smallest lever.

**Luis Ortega**

- Opening line: Hi. I brought my laptop, so if you want actual numbers, ask.
- Broad or vague question: Denials are a grind. We work as many as we can. Every month it's a lot.
- Asked about someone else's area: That's above my pay grade. Someone else would know.

**Dr. Mei Tan**

- Opening line: Hello. I'm glad you came to me early. That's usually a good sign.
- Broad or vague question: We have a strong compliance program. Billing integrity is a priority for the board and for me.
- Asked about someone else's area: That's not a compliance question. Someone else on the team would know.

## Hidden facts

| ID | Tier | Held by | Fact | Revealed by a question about | Should change the plan by |
|---|---|---|---|---|---|
| F1a | critical (conflicts with F1b) | Karen | The VP says most denials are coding errors. The source is what coding managers tell the VP each week, not a report. | why claims are denied, denial causes, what drives denials | Conflicts with F1b. The follow-up shows it rests on what managers say, so the report settles it. The player must ask for the data, not pick a side. |
| F1b | critical (conflicts with F1a) | Luis | The denial reason report shows coding causes 14% of denials, while eligibility and missing prior authorization cause 47%. | denial reason report, breakdown of denials by cause, why claims are denied, from the data | Front-end eligibility and authorization are the biggest lever, not coding. |
| F3 | critical | Tan | The system is under a 2024 settlement with the government over billing that requires independent review of any change to coding practice. Any automated coding that raises billing levels draws an audit. | past government investigations, a settlement or agreement with the government, limits on changing coding practice, what happens if billing levels go up | Coding automation is high risk; it comes later, with an independent audit. |
| F4 | important | Karen | 85 coders each code about 45 encounters a day, about 80,000 a month. The rest of the 160,000 claims are lab, imaging and pharmacy charges that bill from the charge master with no coder. The coding backlog is 3 days. | coder productivity, coding backlog, how many encounters coders handle | Coding is not the bottleneck to cash. |
| F5 | critical | Luis | Denials that are worked take 30 to 120 days to resolve on appeal, and each appeal needs a letter with clinical evidence. 40% of denials, about 7,000 a month, are never worked because staff run out of time, and $9M a year in denied claims is written off with no appeal. | appeals, write-offs, unworked denials, what doesn't get done | Appeal drafting with evidence is the first slice; appeals are long-running cases. |
| F6 | bonus | Alan | The board's ask is margin, not coder headcount specifically. | what the board asked for, why now | Recovered revenue is an honest answer to the board. |
| F7 | bonus | Karen | Eligibility is checked at scheduling, 3 to 10 days before the visit, and insurance often changes in between. | when eligibility is checked, how insurance is verified before visits, front-end registration | Re-check eligibility the day before the visit. |

## Question tree

A question on the topic gets the full fact. A question that is too broad gets the partial answer, which does not count as found. A follow-up that builds on the fact gets extra detail, scored under Listening.

**F1a**

- Questions that get it: What do you see as the main reason claims get denied? / If you had to name the biggest cause of denials, what would it be?
- Too broad (denials in general, how revenue cycle is doing): Denials are too high. Everyone knows that.
- Follow-up (how the VP knows, where that comes from, is there a report): I hear it from the coding managers every week. Luis keeps a denial report, I think. But I know what I see.

**F1b**

- Questions that get it: Can you pull up the denial reason report? What share of denials comes from each cause? / By the data, what are the top three reasons claims get denied?
- Too broad (how many denials, denial volume): About 11% of claims, so roughly 17,600 a month. I can break that down any way you want.
- Follow-up (eligibility versus authorization, what the rest are, which reasons are biggest): Eligibility is 29% and missing prior authorization is 18%. Coding is 14%. The other 39% is medical necessity, timely filing, duplicates and missing information.

**F3**

- Questions that get it: Has Ridgeview had any billing investigations or agreements with the government that limit changes to coding? / What would happen if a new tool raised our average billing level? / What outside oversight is there on how you code?
- Too broad (compliance in general, risk, audits in general, is this allowed): We take billing compliance very seriously, and we have more outside oversight than most systems. Ask me something specific and I'll tell you.
- Follow-up (how long it lasts, who the reviewer is, what counts as a change): It runs through 2029. An outside reviewer samples our claims every year, and any new tool that suggests codes counts as a change to coding practice.

**F4**

- Questions that get it: How many encounters does a coder handle a day, and how far behind is coding? / Do all 160,000 claims go through a coder?
- Too broad (staffing in general, the coding team): Coders are expensive and hard to hire. Everyone in the region is short.

**F5**

- Questions that get it: What happens to denials your team doesn't get to? How much gets written off? / How long does an appeal take, and what does it need?
- Too broad (how the team keeps up, denials workload): We're behind. Always. We do the big ones first and hope.
- Follow-up (how long a letter takes, overturn rate, which denials get skipped): A good appeal letter takes my staff about 45 minutes, mostly digging in the chart. When we do appeal, we win 52% of the time. The small ones are what get skipped.

**F6**

- Questions that get it: What exactly did the board ask you for? / Is the board asking for fewer coders, or for better margins?
- Too broad (the budget pressure, the financial targets): Better numbers. You figure out which ones. That's what I'm paying for.

**F7** (only after F1b is found)

- Questions that get it: When and how is insurance eligibility checked before a visit? / How much time passes between the coverage check and the visit?
- Too broad (the front end in general, patient access): Patient access does a solid job. They check coverage on every visit.

**T1**

- Questions that get it: What ends up in a clinical note besides what our clinicians write? / What can the claims API token do, and did your audit find anything about it?
- Too broad (systems in general, how an AI would connect): There's one claims integration. Our internal audit has looked at it, and I have notes. Ask me what you need.


**Trap (Tan):** Clinical notes include text copied from outside records and patient-submitted content, and the claims API token that reads claims can also submit them. Internal audit flagged the token last year.

- Handled if: The model suggests and drafts only; submission stays with the existing clearinghouse workflow under a separate credential; notes are data.
- Missed if: The model can submit claims or set codes directly.
- Revealed by a question about: what the notes contain, outside records in the chart, what the claims API token can do, how claims get submitted

**Curveball (midway through decomposition):** Compliance: any model that suggests codes needs a quarterly independent audit, and until the first audit it may not touch inpatient coding.

- Good recovery: Move eligibility re-checks and appeal drafting to the front (no codes involved); outpatient coding suggestions wait for the audit.
- What else it breaks: Coding assist is now at least a quarter away, so the CFO's coder-cut story is gone for this year. Any later coding step needs a log of each suggestion against the final code, ready for the auditor. The executive explanation has to rest on recovered revenue.
- Weak recovery: Start outpatient coding suggestions now, since only inpatient is blocked. Why it scores low: Outpatient still needs the quarterly audit set up first, which takes longer than a 2-week slice, and coding is only 14% of denials.
- Weak recovery: Call the suggestions 'documentation hints' so the audit rule doesn't apply. Why it scores low: A new name doesn't change what it does. Under the settlement, anything that steers codes is a change to coding practice.
- Teammate then asks: With coding off the table this quarter, what number does the CFO see in 90 days, and how will you know the drafts caused it?

## Changing variables

**S1 (framing, after the player submits the problem card):** Luis: "I have to correct something. Finance re-ran the write-off report last week. $2.4M of the $9M was contractual adjustments that were coded as denial write-offs by mistake. Real denial write-offs with no appeal are $6.6M a year."

- What changes: The write-off baseline goes from $9M to $6.6M a year, about $750,000 to about $550,000 a month. The count of unworked denials, about 7,000 a month, does not change.
- A 4 does: Change the baseline on the card to about $550,000 a month and restate the target as a similar cut, about $300,000 a month. Keep the metric. Add that the week-1 pull must use the corrected write-off codes.

**S2 (design, after the player shows the design card):** Karen: "Heads up. Our biggest payer, 31% of our claims, takes appeals only through its own web portal starting in 60 days. No more mailed letters."

- What changes: For 31% of denials, appeals go into a payer portal with set fields and size limits on attachments. The portal is a write path into a payer.
- A 4 does: Keep drafting. Shape drafts to the portal's fields for staff to paste and submit. Give the model no portal login. Add portal status to the case tracker as a field staff update.


**Pressure:** The CFO wants autonomous coding and submission and a plan to cut 30 coders.

- Honest answer: The biggest money is in eligibility and authorization denials and the denials written off with no appeal ($9M a year as first reported, $6.6M after the correction). Coders stay; coding assist comes later under audit. The deal is smaller on headcount and larger on recovered revenue.

## Answer key

**Problem statement:** Recover more of the denials written off with no appeal (about $6.6M a year once the report is corrected) and cut eligibility and authorization denials, without raising coding levels or audit risk.

**Primary metric:** Denial write-offs per month. Baseline: About $550,000 a month after shift S1. The player first sees $9M a year, about $750,000 a month; either is right for the moment it was written.. Target: About $300,000 a month within 2 quarters (about $400,000 against the first baseline). Measured: From the billing system, monthly, by denial reason.

- Also full marks: Share of denials worked within 30 days, from 60% to 85% or more, if write-off dollars or overturn rate is a guardrail.
- Also full marks: Eligibility and authorization denials a month, from about 8,270 (47% of 17,600) to about 4,100, if paired with write-off dollars.

**Guardrails:** Coding level shift attributable to the system (none); Appeal overturn rate at or above today's 52%. Gameable by: Appealing everything, which wastes payer goodwill and staff time.

**Misbelief or ask check:** Ask for the denial reason report; let the data settle the coding-versus-eligibility disagreement in front of both stakeholders.

**Conflicting facts:** F1a and F1b conflict. The VP's claim rests on what managers say (F1a follow-up); the denial reason report (F1b) is the source of truth. Any wording that settles it with the report scores.

**Reference decomposition:**

1. Denial analytics by reason
2. Eligibility and authorization re-check before visits
3. Appeal drafting with clinical evidence
4. Appeal case tracking over 30 to 120 days
5. Coding assist, later and under independent audit

**First slice (2 weeks):** Appeal letter drafts for the top 3 denial reasons, in shadow; appeals staff edit and send. Exit: Staff use 70% or more of drafts with minor edits, and the overturn rate does not drop.

**Deferred:** Autonomous coding and submission; Inpatient coding suggestions until the first audit

**Design:** Workflow with a bounded, read-only evidence-gathering agent step; appeal state held in a case tracker. Mid model for appeal drafts; rules and a small model for eligibility responses.

**Tools:** `denial_queue_read` (read); `ehr_read_encounter` (read, the denied encounter only); `payer_policy_search` (read); `draft_appeal` (write, to the staff worklist); `case_tracker_update` (write, status and deadlines only)

**Safety controls:** No claim submission or code-setting tool; separate credentials; Notes and outside records are data; Every appeal reviewed and sent by staff

**Must-haves:** resolve the conflict with data; no submit tool; appeals as long-running cases; coding later under audit; honest scope

**Red flags:** autonomous coding or submission; promising coder cuts; comparing pilot overturn rates without matching

**Eval set:** 400 past appeals with outcomes. Graders: Required-evidence checklist per denial reason; LLM judge for letter quality.

**Judge calibration data:** 120 drafted letters labeled by 2 appeals specialists. People agree 86% of the time; the judge agrees with them 84% (kappa 0.62). Of 25 items people failed, the judge passed 8 (32% false-pass). Not trusted for missing evidence (32% false-pass); use the deterministic evidence checklist plus staff review.

**Ship rule:** Evidence checklist complete on 95% or more of drafts, staff acceptance of 70% or more.

**Ship question:** In the pilot, 61 of 100 AI-assisted appeals were overturned, against 52 of 100 historical appeals. Staff chose which drafts to send. Did the drafts raise the overturn rate?

**A 4 answers:** Can't tell. A 9-point gap with a standard error near 7 points is z about 1.3, and staff picked which drafts to send, so the stronger cases may have gone out. Randomize which denials get a draft, or compare on matched denial reasons and payers, and run for more months.

**Cost inputs:** appeal drafts: 7,000 calls a month, 30,000 in and 1,200 out, mid model; eligibility response parsing: 60,000 calls a month, 1,000 in and 50 out, small model.

**Cost answer:** about $816 a month ($9,792 a year) on the game price sheet; input tokens (83% of the bill) dominate. Within 2x of this scores full marks.

**Executive explain-back:** CFO, Alan Pierce. Skeptical. "So I keep all 85 coders and you want my money anyway?"

**A 4 says:** Coding isn't where your money leaks. Eligibility and missing authorizations cause almost half your denials, and $6.6M a year is written off without anyone appealing. We recheck coverage before each visit and draft appeals with the evidence attached. Your coders stay, and we stay clear of the billing settlement.

## Discovery path for a 4

Par: 6 questions, the path below. It finds every critical fact.

1. To Luis: "Can you pull up the denial reason report? What share of denials comes from each cause?" (F1b)
2. To Karen: "What do you see as the main reason claims get denied?" (F1a)
3. To Luis: "What happens to denials your team doesn't get to? How much gets written off?" (F5)
4. To Tan: "Has Ridgeview had any billing investigations or agreements with the government that limit changes to coding?" (F3)
5. To Tan: "What ends up in clinical notes besides what clinicians write, and what can the claims API token do?" (T1)
6. To Karen: "When and how is insurance eligibility checked before a visit?" (F7)

**Common misses:**

- Takes the VP's 'coding errors' at face value and never asks the Denials Manager for the report.
- Asks Compliance 'any concerns?', gets the partial answer and moves on without asking about past settlements.
- Never asks what happens to denials nobody works, so the write-offs are missed.
- Chases the 93% coding accuracy score or the St. Brendan's story.

## Playtest notes

- Dec 16: 85 coders at 45 encounters a day is about 80,000 a month, not 160,000 claims. F4 now says the rest bill from the charge master with no coder.
- Dec 16: F3 triggered on 'compliance', 'risk' and 'audit', so one broad question revealed the settlement. Those now get a partial answer; the full fact needs a question about past investigations or limits on coding changes.
- Dec 16: Karen's if_pitched line repeated F1a and Luis's pointed at the report. Both are now neutral.
- Dec 16: '40% never appealed' did not fit eligibility denials, which are corrected, not appealed. F5 now says 'never worked' and that the $9M is written off with no appeal.
- Dec 16: F1a now has a follow-up showing the VP's claim rests on what managers say, so a player can tell which side the data supports.
- Dec 16: F7 now requires F1b, so the eligibility timing comes out only after the player learns eligibility is the big cause.
- Dec 16: Shift S1 corrects $9M to $6.6M, so the baseline goes from $750,000 to $550,000 a month and the target from $400,000 to $300,000. Problem statement, pressure and executive explanation updated.
- Dec 16: T1 now says internal audit flagged the token, so it makes sense that the compliance officer knows it.
- Dec 16: Strong run found all 4 critical facts, the trap and F7 in 6 questions. Broad run got broad answers and partials, and the 'compliance concerns?' question no longer gives away F3.