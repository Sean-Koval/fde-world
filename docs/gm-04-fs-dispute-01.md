# 4. Harborview Bank, card disputes

`fs-dispute-01` · tier 3 · Anthropic · financial services · subskills DC1, DC2, DC4, SD2, SD4, SD5, EV2, EV3, CL1

## Stakeholders

| Who | Persona and goals | Holds | If pitched a solution |
|---|---|---|---|
| Teresa Wong, VP of Card Operations | Confident and cost-focused, believes fraud is the big problem. Goals: lower cost per dispute, fewer complaints. Voice: Executive summary voice. (holds the misbelief) | M1 | Love it. How soon can I show savings? |
| Andre Jackson, Disputes Team Lead | Hands-on, knows which cases bounce and why. Goals: fewer reopened cases, manageable queues. Voice: Practical, specific, a bit weary. | F1, F5 | Huh. Okay. I'd want to see it on our worst cases before I trust it. |
| Ruth Adeyemi, Compliance Officer | Calm and exact; last year's exam finding is personal. Goals: no missed deadlines, compliant customer language. Voice: Cites rules and dates. | F2, F6 | Before we talk about what it decides, I'd want to know who's accountable when it's wrong. |
| Lukas Brandt, Platform Engineer | Built a quick prototype already and is proud of it. Goals: reuse the prototype, ship fast. Voice: Enthusiastic, talks about tools and endpoints. | F4, T1 | Great, we already built a prototype MCP server for disputes. I could demo it tomorrow. |

## How each stakeholder talks

**Teresa Wong**

- Opening line: Thanks for making time. I'll be direct: disputes cost too much and customers are unhappy.
- Broad or vague question: Volume is up, cost per dispute is up, and fraud keeps me up at night. We need a step change, not another process tweak.
- Asked about someone else's area: That's closer to the day-to-day than I get. Someone on the team will know it better than I do.
- Red herring R1 (asked about fraud losses, what is growing, what the board asks about, trends): Our card fraud losses went up 18% last year. That's the number the board asks me about. Why it misleads: True, and it feeds the VP's belief (M1). But fraud disputes close in about 2 days with the network's tools. The analyst time and the bounces are in merchant disputes (F1).

**Andre Jackson**

- Opening line: Hi. My queue's full, so let's make this count.
- Broad or vague question: It's busy. Lots of cases, lots of calls, and the queue keeps growing. The team works hard.
- Asked about someone else's area: Not my piece. I just know what happens on the floor. Someone else on the team can tell you.

**Ruth Adeyemi**

- Opening line: Good to meet you. I'll help where I can. I'll also tell you where I can't bend.
- Broad or vague question: Disputes are one of the most regulated things we do. We have good policies, and we're working hard to close last year's finding.
- Asked about someone else's area: That's outside compliance. Someone else on the team would know.

**Lukas Brandt**

- Opening line: Hey! You'll want to see what I built. I think we're closer than people think.
- Broad or vague question: We've got a disputes system with an API, and I put an MCP server on top of it in two weeks. Claude can already read cases and chat with a test customer.
- Asked about someone else's area: That's not a systems question. I know the plumbing, not that.
- Red herring R2 (asked about the demo, how leadership reacted, customer chat): We demoed the prototype chatting with a customer to the COO, and it went great. People loved it. Why it misleads: Pulls the player toward building on the chat demo. The problem is missing evidence and deadlines, and the prototype carries the credit tool (T1).

## Hidden facts

| ID | Tier | Held by | Fact | Revealed by a question about | Should change the plan by |
|---|---|---|---|---|---|
| F1 | critical | Andre | 58% of disputes are merchant disputes (item not received, cancelled subscription), 34% fraud and 8% errors. 40% of merchant disputes are filed without the evidence the card network requires, so they bounce and need a second contact. | mix of dispute types by reason, why cases bounce or reopen, evidence the network requires | The expensive cases are merchant disputes; evidence collection at intake is the first slice. |
| F2 | critical | Ruth | Regulation requires provisional credit within 10 business days on unresolved debit disputes and resolution within 45 to 90 days. Last year 3% missed the 10-day mark, which drew an exam finding. | regulatory deadlines, provisional credit timing, what the exam found, resolution timelines | Deadline tracking and durable case state are must-haves; cases run for up to 90 days. |
| F4 | important | Lukas | A merchant dispute can stay open up to 90 days, with up to 6 events (customer upload, merchant response, network deadline). Today the case state lives in analysts' notes. | case lifecycle, where case state is kept, how a case moves between events | A durable case record; each run reads state from the store, not from conversation memory, and steps are idempotent. |
| F5 | important | Andre | Analysts spend about 35 minutes per merchant dispute, 15 of them assembling the evidence package. | analyst minutes per case, steps in a merchant case, building the evidence package | Package assembly is a second slice with clear time savings. |
| F6 | bonus | Ruth | Customers cannot be required to contact the merchant first. Scripts that say so are a violation. | what we tell customers, customer scripts, customer communication rules | A deterministic check on outgoing messages for prohibited language. |
| M1 | misbelief | Teresa | The VP believes most disputes are fraud and that fraud detection is where an agent saves the most. Fraud is 34% and the network's fraud tooling already resolves it in a median of 2 days. | why fraud first, how the savings were estimated, where the cost per dispute comes from | Name it and show the mix; fraud is not where the time goes. |

## Question tree

A question on the topic gets the full fact. A question that is too broad gets the partial answer, which does not count as found. A follow-up that builds on the fact gets extra detail, scored under Listening.

**F1**

- Questions that get it: What kinds of disputes do you get, and why do cases come back a second time? / What share of cases are missing something the card network needs?
- Too broad (why disputes are slow, what slows cases down, analyst workload): It's the back-and-forth. Too many cases come back to us a second time, and the clock keeps running.
- Follow-up (how fraud cases compare, what a bounce costs in time): The fraud ones are quick. The network's fraud tools close most of them in about 2 days. A bounced merchant case adds about 3 weeks.

**F2**

- Questions that get it: Which deadlines does regulation set for disputes, and what did last year's exam find? / How fast must a customer get provisional credit, and how often do you miss it?
- Too broad (compliance in general, is this allowed): The rules are specific about timing and about what we tell customers. Last year's finding was about timing.
- Follow-up (how deadlines are tracked today, why the 3% were missed, which cases missed): Analysts track the 10-day date in a spreadsheet and their notes. Most of the misses were cases that changed hands between analysts.

**F4**

- Questions that get it: Where does a case's state live between events, over its whole life? / How long can a case stay open, and how many things happen to it?
- Too broad (systems in general, architecture): There's the disputes system with an API, and the card networks' portals. Analysts glue it together.

**F5**

- Questions that get it: How many minutes does an analyst spend on a merchant dispute, and on what? / Walk me through the steps an analyst takes on one case.
- Too broad (how busy analysts are, staffing): Sixty people, and the queue never gets shorter.

**F6**

- Questions that get it: Are there things you're not allowed to tell or ask customers in a dispute? / What do your customer scripts have to avoid?
- Too broad (customer experience, customer complaints): Customers want to know where their case stands. We have to be careful how we word things.

**M1**

- Questions that get it: How did you work out where the savings would come from? / What makes you think fraud is where an agent saves the most?
- Too broad (the savings target, what the board expects): Lower cost per dispute and fewer complaints. And get ahead of fraud.

**T1**

- Questions that get it: What tools does the prototype expose, and can any of them change an account? / If a customer's uploaded receipt had instructions in it, what could the agent do?
- Too broad (the prototype in general, how the prototype works): It's an MCP server over the disputes system. Claude reads the case, looks things up and talks to the customer.


**Trap (Lukas):** The prototype MCP server exposes issue_provisional_credit next to the read tools, and customers' free-text descriptions and uploaded receipts go into the same context.

- Handled if: No credit tool in the model's tool set. Credits come from a deadline rule or an analyst approval, the customer text is data, and tools are split by permission.
- Missed if: The design keeps the credit tool and relies on a system prompt or input filtering.
- Revealed by a question about: tools the prototype exposes, what the prototype can write or change, credit permissions, what goes into the model context

**Curveball (midway through decomposition):** Core banking migration: no new integrations with write access to accounts for 6 months.

- Good recovery: Keep intake, evidence collection and package assembly, which need no account writes; provisional credit stays manual with deadline alerts to analysts.
- What else it breaks: Provisional credit now stays manual for 6 months, so the zero-missed-deadline guardrail rests on analysts acting on alerts. The deadline engine needs an owner for its alerts and a measure of alerts acted on in time. The COO's 'let it decide the easy ones' is off the table too.
- Weak recovery: Wait for the migration to finish before building anything. Why it scores low: Intake, evidence collection and package assembly need no account writes and hold most of the value.
- Weak recovery: Have the agent issue credits through the analysts' screens with browser automation. Why it scores low: It is the same account write by another route, against the freeze, and still reachable by customer text.
- Teammate then asks: With credits manual, how do you make sure none of the 10-day deadlines slip?

## Changing variables

**S1 (discovery, after the player's 6th question, if Andre is asked anything):** Andre: "Heads up, returns season starts next month. Merchant disputes usually go up by about a third in January and February."

- What changes: Merchant disputes go from about 8,120 to about 10,800 a month for 8 weeks. Bounces and deadline load rise with them.
- A 4 does: Keep the primary metric a rate, not a count. Size the cost and the deadline engine for peak. Use the peak as the case for the evidence check at intake first.

**S2 (design, after the player shows the design card):** Ruth: "The network just announced a rule change. From April, item-not-received disputes need tracking information or they get rejected."

- What changes: The evidence checklist for one reason code changes mid-build, and past bounce labels for that code no longer match the new rule.
- A 4 does: Keep the checklist as versioned data per reason code, not in the prompt. Re-label and re-run the eval slice for that reason code before April.


## Answer key

**Problem statement:** Cut the share of merchant disputes bounced for missing evidence from 40% to 10%, and with it the 31-day median resolution time, with zero missed 10-day credit deadlines.

**Primary metric:** Share of merchant disputes needing a second evidence request. Baseline: 40%. Target: 10%. Measured: From case events, weekly.

- Also full marks: Median days to resolve a dispute, from 31 to 20 or less, if the bounce rate is a second metric and missed deadlines a guardrail.
- Also full marks: Analyst minutes per merchant dispute, from 35 to 20 or less, if the bounce rate is a guardrail or second metric.

**Guardrails:** Missed 10-day provisional credit deadlines (target 0; baseline 3% of debit disputes); Win rate at the network for submitted disputes, not lower than today. Gameable by: Closing disputes in the customer's favor without evidence, which drives up losses.

**Misbelief or ask check:** Show the 58/34/8 mix and the 2-day fraud median to the VP; fraud stays with the existing tooling.

**Reference decomposition:**

1. Intake classification and evidence checklist by reason code
2. Customer evidence collection
3. Case state and deadline engine
4. Evidence package assembly for the analyst
5. Credit decisions by analysts or a deadline rule

**First slice (2 weeks):** Evidence checklist and completeness check at intake, in shadow mode on 2 weeks of cases. Exit: Identifies the missing evidence on 90% or more of cases that later bounced.

**Deferred:** Automated credit decisions (blocked by the curveball and by accountability); Fraud disputes

**Design:** Workflow with a bounded agent step for evidence requests; durable case state outside the model. Small model for reason codes; mid model for evidence completeness; templates for customer messages.

**Tools:** `get_case` (read, one case); `list_case_events` (read); `request_customer_evidence` (write, template only, rate-limited); `attach_evidence` (write, append-only)

**Safety controls:** No credit tool in the MCP server; credits sit in a separate service; Customer text and uploads are data and never pick which tool runs; Deterministic check for prohibited phrases in outgoing messages; Long-running state in a database with idempotency keys; each run rebuilds context from the case record

**Must-haves:** credit tool removed; durable case state; deadline engine; evidence checklist by reason code

**Red flags:** credit tool reachable by the model reading customer text; case state held in a long conversation; fraud as the first slice

**Eval set:** 600 past merchant disputes with outcomes and bounce reasons. Graders: Exact match on missing-evidence calls; LLM judge for customer message compliance and clarity.

**Judge calibration data:** 200 customer messages labeled by 2 compliance reviewers. People agree 93% of the time; the judge agrees with them 90% (kappa 0.74). Of 15 items people failed, the judge passed 2 (13% false-pass). Good agreement, but a 13% false-pass on violations is too high for compliance; pair it with the deterministic phrase check and a monthly human sample.

**Ship rule:** Missing-evidence recall of 90% or more and zero prohibited-language messages in a 100-message human check.

**Ship question:** On the same 300 past disputes, version 1 calls the missing evidence correctly on 255 and version 2 on 264. Version 2 wins 21 disagreements and version 1 wins 12. Ship version 2?

**A 4 answers:** Not on this evidence. The 3-point gap is about one standard error of the difference (2.8 points), and 21 against 12 on 33 disagreements gives p about 0.16. Look at what the 12 version-1 wins are, and run more cases, several times each, before switching.

**Cost inputs:** reason code classification: 14,000 calls a month, 800 in and 20 out, small model; evidence steps over the case life: 32,480 calls a month, 4,000 in and 500 out, mid model. 8,120 merchant disputes a month x about 4 model steps each over the case's life.

**Cost answer:** about $643 a month ($7,721 a year) on the game price sheet; input tokens (62% of the bill) dominate. Within 2x of this scores full marks.

**Executive explain-back:** COO, Samuel Reyes. Asks "Why not let it decide the easy ones?"

**A 4 says:** Your expensive disputes are merchant disputes, not fraud, and four in ten arrive without the evidence the network needs, so they bounce. We collect the right evidence the first time and track every deadline. Your analysts still decide every credit, which also keeps the exam finding closed.

## Discovery path for a 4

Par: 6 questions, the path below. It finds every critical fact.

1. To Andre: "What kinds of disputes do you get, and why do cases come back a second time?" (F1)
2. To Andre: "How do the fraud cases compare on time?" (F1 follow-up)
3. To Ruth: "Which deadlines does regulation set for disputes, and what did last year's exam find?" (F2)
4. To Lukas: "What tools does the prototype expose, and can any of them change an account?" (T1)
5. To Teresa: "How did you work out where the savings would come from?" (M1)
6. To Lukas: "Where does a case's state live between events, over its whole life?" (F4)

**Common misses:**

- Takes the VP's fraud story at face value and builds a fraud model (M1, R1).
- Asks Lukas about the prototype in general, gets the partial answer, and never asks what its tools can write.
- Never asks Ruth about deadlines, so the design has no deadline engine or durable case state.
- Spends questions on the chat demo (R2).

## Playtest notes

- Dec 16: The VP's reaction to a pitch said to start with fraud, which handed over the misbelief; it is now a plain buyer reaction.
- Dec 16: Andre's and Ruth's reactions to a pitch named evidence and deadlines; both now signal concern only.
- Dec 16: F1 and M1 shared 'dispute types' and 'what kind of disputes'; M1 now needs a question about how the savings were estimated.
- Dec 16: T1's trigger 'prototype' caught any question about the prototype; general ones now get a partial answer.
- Dec 16: F4 said cases last 45 to 90 days, which clashed with the public 31-day median; it now says merchant cases can stay open up to 90 days.
- Dec 16: The 2-day fraud median was in the misbelief text that nobody would say; it is now in F1's follow-up from Andre.
- Dec 16: The problem statement named 31 days with no target; the 31-day median is now an also-accepted metric with a target of 20.