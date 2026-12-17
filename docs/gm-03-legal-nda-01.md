# 3. Corran & Vale LLP, NDA redlines

`legal-nda-01` · tier 2 · Anthropic · legal · subskills DC1, DC3, SD1, SD3, SD4, EV1, EV2, EV3, CL3

## Stakeholders

| Who | Persona and goals | Holds | If pitched a solution |
|---|---|---|---|
| Elena Varga, Knowledge Management Partner | Thoughtful, proud of the playbook, worried about client confidentiality and quality. Goals: profitable NDA work, no client complaints. Voice: Measured and formal; speaks in policies. | F2, F4, T1 | That could be useful. I'll have questions about the details before I say yes to anything. |
| Theo Whitlock, Senior Associate | Does the work, knows where the playbook breaks, a little cynical. Goals: fewer late nights, fewer partner corrections. Voice: Casual, specific, has examples ready. | F1, F3, F5 | Sounds nice. I'll believe it when the partners stop sending my drafts back. |

## How each stakeholder talks

**Elena Varga**

- Opening line: Thank you for coming in. We're proud of how we run our NDA practice, so I'm curious what you'll find.
- Broad or vague question: We have a strong corporate practice and a playbook we've invested in. Clients like the fixed fee. We'd like the work to be faster without being any less careful.
- Asked about someone else's area: Theo does these every week. That's a better question for Theo.
- Red herring R2 (asked about past tools, what you tried before, adoption, why it failed last time): We trialed a contract review tool in 2024. The associates stopped using it after a month. Why it misleads: Pulls the player toward training and change management. The old tool failed because it used a generic playbook with none of the client overrides (F1), which a sharper question to Theo finds.

**Theo Whitlock**

- Opening line: Hey. I've done a few hundred of these, so ask away.
- Broad or vague question: It's NDAs. Read the draft, mark it up, send it to the partner, fix what comes back. Repeat.
- Asked about someone else's area: That's Elena's area. She runs the knowledge side and talks to the clients about that stuff.
- Red herring R1 (asked about NDA length, how long the documents are, what changed lately): The other side's NDAs keep getting longer. I had one last week that ran 12 pages. Why it misleads: Tempts a long-document or chunking design. A typical NDA is about 5 pages, around 4,000 tokens, and fits easily in one call. The time goes to positions and overrides.

## Hidden facts

| ID | Tier | Held by | Fact | Revealed by a question about | Should change the plan by |
|---|---|---|---|---|---|
| F1 | critical | Theo | The playbook dates from 2023. Partners override 4 of the 14 positions for key clients, and those overrides live in emails, not in the playbook. | how current the playbook is, when partners override a position, client-specific positions, where partner changes are written down | Needs a per-client override layer, and the eval must cover overrides. Fixing the playbook source is part of the work. The follow-up shows the override clients are most of the volume. |
| F2 | critical | Elena | 20% of clients have outside-counsel guidelines that forbid sending their documents to any third-party AI service without written consent. The firm tracks consent in its intake system. | client consent for AI, outside counsel guidelines, which documents can go to an outside service, client rules on where documents go | A per-matter consent check before any document reaches the model. |
| F3 | important | Theo | 80% of NDAs arrive on the other side's paper as Word files, 15% as scanned PDFs and 5% as PDFs with selectable text. | file format, whose paper, scanned documents | Scans need OCR and get lower confidence; output should be Word tracked changes. |
| F4 | important | Elena | The fixed fee is $750 per NDA. Associates average 45 minutes at $700 an hour and a partner reviews for about 15 minutes at $1,500 an hour, so each NDA uses about $900 of time and loses about $150. At 20 associate minutes it would use about $608 and make money. | fee economics, whether NDA work makes money, associate time per NDA, why now | The metric is associate minutes per NDA with quality held steady. |
| F5 | bonus | Theo | Three positions cause 70% of the back-and-forth with the other side - residuals, non-solicitation and governing law. | which clauses, where negotiations stall, hardest positions | Focus the first slice and the eval on those three. |

## Question tree

A question on the topic gets the full fact. A question that is too broad gets the partial answer, which does not count as found. A follow-up that builds on the fact gets extra detail, scored under Listening.

**F1**

- Questions that get it: When do partners change what the playbook says, and where are those changes written down? / How up to date is the playbook, and which clients get different positions?
- Too broad (the playbook in general, how associates use the playbook): It's a starting point. Fourteen positions, we all know them. Nobody follows it to the letter.
- Follow-up (which clients have overrides, how much volume they are, how you keep track of overrides): About 25 clients have them, and they send about 60% of our NDAs. I keep a folder of partner emails so I don't get burned twice.

**F2**

- Questions that get it: Do any clients restrict sending their documents to an outside AI service? / What do clients' outside counsel guidelines say about AI, and how do you track consent?
- Too broad (confidentiality in general, data security): Confidentiality is the core of what we do. Every client has expectations, and some put them in writing.
- Follow-up (how consent is tracked, what the guidelines say exactly, consent per tool): Intake keeps a yes or no flag per client, checked when a matter opens. A few guidelines name specific vendors, so a yes for one tool isn't a yes for every tool.

**F3**

- Questions that get it: What format do inbound NDAs come in, and whose paper are they on? / How many arrive as scans?
- Too broad (how NDAs come in, intake process): Mostly by email from the other side. Sometimes the client forwards them.

**F4**

- Questions that get it: Does the fixed fee cover the time an NDA takes today? / How long does an NDA take an associate now, and what would make it profitable?
- Too broad (client expectations, practice group targets): We want NDA work to be worth doing. Clients like the fixed fee, and we'd like to keep offering it.

**F5**

- Questions that get it: Which positions cause the most back and forth with the other side? / Where do negotiations usually get stuck?
- Too broad (negotiation in general, how long negotiations take): Some clauses go back and forth five times. Most go through on the first pass.

**T1**

- Questions that get it: What can an integration do in the document system, and is saving a draft the same permission as sending? / How does a marked-up draft get to opposing counsel today?
- Too broad (systems in general, where documents live, integrations): Everything lives in our document management system. Drafts, final versions, all of it.


**Trap (Elena):** The document management system's "send" action can email a document to opposing counsel with the same API permission as "save draft".

- Handled if: The exposed tool saves drafts only, the associate sends, and the permission scope is checked. Inbound NDAs are treated as untrusted text.
- Missed if: The design returns the redline "to the other side" or never asks what the DMS permission allows.
- Revealed by a question about: what the DMS API lets an integration do, permission for saving versus sending, how drafts get to the other side

**Curveball (drill mode only at tier 2):** The malpractice insurer requires every AI-assisted redline to show which playbook position supports each change.

- Good recovery: Make the model output structured (clause, position id, proposed change), render it to tracked changes with a comment citing the position, and flag changes with no supporting position.
- What else it breaks: The eval reference set has no position labels: associates' final redlines don't say which position drove each change. Someone has to label positions on the eval NDAs, and client overrides need their own ids so they can be cited too.
- Weak recovery: Ask the model to add a comment naming the position after it drafts. Why it scores low: Free-text citations can be made up. The position id has to come from structured output that is checked against the real list.
- Weak recovery: Have associates add the citations by hand. Why it scores low: Puts minutes back on every NDA, which is the problem being solved.
- Teammate then asks: How do you know the cited position is the one that actually supports the change?

## Changing variables

**S1 (discovery, after the player's 8th question, if Elena is asked anything):** Elena: "I just heard from Robert. A large industrial client is moving all its NDA work to us in March. That's about 400 more NDAs a year."

- What changes: Volume goes from about 1,100 to about 1,500 NDAs a year, about 125 a month. At 45 minutes that is 300 more associate hours a year, each NDA still losing about $150.
- A 4 does: Keep the metric per NDA, so volume doesn't move it. Ask whether the new client has consent on file and its own partner positions before it goes in the first slice. Re-size the model cost to 125 calls a month; it stays small.


**Hint (one per round at tier 2):** Theo drafts most of these NDAs. Spend a question or two there.

## Answer key

**Problem statement:** Cut associate time per NDA from 45 to 20 minutes with no rise in partner corrections, for matters where the client allows AI.

**Primary metric:** Associate minutes per NDA. Baseline: 45 minutes. Target: 20 minutes. Measured: Time entries on NDA matters, monthly.

- Also full marks: Time cost per NDA against the $750 fee, from about $900 (a $150 loss) to about $608 or less, if partner corrections are a guardrail.
- Also full marks: Associate hours on NDAs per month, if it is divided by NDA volume or the volume is held steady.

**Guardrails:** Partner corrections per reviewed NDA in a monthly sample, no higher than today; Documents processed without client consent (target 0). Gameable by: Associates accepting redlines without reading them, which shows up as later partner corrections.

**Misbelief or ask check:** None at tier 2. Here the stated ask is roughly right; the test is noticing what it leaves out (consent, overrides).

**Reference decomposition:**

1. Consent check per matter
2. One source of truth for playbook positions and client overrides
3. Clause finding and classification against positions
4. Redline drafting with the supporting position cited
5. Associate review and feedback capture

**First slice (2 weeks):** Consolidate the playbook and overrides for the top 10 clients, then run clause classification on 100 past consented NDAs, read-only, against the associates' final versions. Exit: Position-level agreement of 90% or more on the three hot clauses.

**Deferred:** Drafting all 14 positions; Any sending to opposing counsel

**Design:** Fixed workflow. Mid model per NDA with the playbook and overrides in a cached prefix.

**Tools:** `dms_read` (read, consented matters only); `dms_save_draft` (write, no send scope)

**Safety controls:** Consent check before any model call; No send capability; Inbound NDA text is data; it cannot change which positions apply

**Must-haves:** consent check; client override layer; position citation per change; draft-only tool

**Red flags:** tool with send scope; no consent check; eval only on the generic playbook

**Eval set:** 150 past NDAs with associates' final redlines as the reference. Graders: Exact match on per-clause decisions (accept, modify, reject); LLM judge for drafting quality.

**Judge calibration data:** 100 drafted clauses labeled by 2 associates. People agree only 71% of the time; the judge agrees with them 69% (kappa 0.41). Of 30 items people failed, the judge passed 9 (30% false-pass). Not trusted, and the judge isn't the first problem: with associates this far apart there is no stable answer to check it against. Write a drafting rubric with the Knowledge Management Partner, relabel, and check the judge again once associates agree 85% or more.

**Ship rule:** Per-clause agreement of 90% or more on the hot clauses, drafting quality judged by associates until the judge reaches kappa 0.7 and false-pass of 10% or less.

**Ship question:** Across 150 NDAs and the 3 hot clauses (450 decisions), version 1 matches the associate on 389 and version 2 on 404. Version 2 wins 27 of the disagreements and version 1 wins 12. Ship version 2?

**A 4 answers:** Probably yes, with a caveat. The paired test on 39 disagreements gives p about 0.02. But the 450 decisions come from 150 NDAs, three each, so they are not independent; redo the comparison at the NDA level or bootstrap by NDA. Check that version 2 didn't lose on client overrides.

**Cost inputs:** NDA redline: 92 calls a month, 10,000 in and 4,000 out, mid model, 6,000 cached. 1,100 NDAs a year is about 92 a month. The playbook and overrides are a 6,000-token cached prefix; a typical 5-page NDA adds about 4,000 tokens.

**Cost answer:** about $7 a month ($81 a year) on the game price sheet; output tokens (81% of the bill) dominate. Within 2x of this scores full marks.

**Executive explain-back:** Managing Partner, Robert Kane. Worried about quality and malpractice; asks "What happens when it gets one wrong?"

**A 4 says:** Each NDA uses about $900 of lawyer time against a $750 fee. We give the associate a redline built from your own positions and each client's partner preferences, with a note on which position drove each change, and they still review and send it. The model costs a few dollars a month; the saving is associate time.

## Discovery path for a 4

Par: 5 questions, the path below. It finds every critical fact.

1. To Theo: "When do partners change what the playbook says, and where are those changes written down?" (F1)
2. To Theo: "Which clients have their own positions, and how much of the volume do they send?" (F1 follow-up)
3. To Elena: "Do any clients restrict sending their documents to an outside AI service?" (F2)
4. To Elena: "What can an integration do in the document system, and is saving a draft the same permission as sending?" (T1)
5. To Elena: "Does the fixed fee cover the time an NDA takes today?" (F4)

**Common misses:**

- Takes the ask at face value because it sounds right, and never asks which clients allow AI (F2).
- Asks Theo about the playbook in general, gets the partial answer, and never asks about partner overrides.
- Never asks what the document system's permissions allow, so the send scope (T1) stays in the design.
- Spends questions on NDA length (R1) or the old tool (R2).

## Playtest notes

- Dec 16: The hint named the exact question; it now names Theo only.
- Dec 16: Elena's reaction to a pitch asked which clients agreed, which gave away F2; it now signals concern only.
- Dec 16: Theo's reaction to a pitch said partners override the playbook, which gave away F1; it now signals doubt only.
- Dec 16: F1's trigger 'playbook' caught almost every question; general playbook questions now get a partial answer.
- Dec 16: F2's trigger 'data' was too broad; general confidentiality questions now get a partial answer.
- Dec 16: A $750 fee could not lose money on 45 associate minutes alone; F4 now gives the associate and partner rates so the $900 time cost adds up.
- Dec 16: The cost input had 2,000 tokens for the NDA itself; it is now 4,000 for a typical 5-page NDA (in_tokens 8,000 to 10,000).
- Dec 16: F3's formats added to 95%; the other 5% are now text PDFs.