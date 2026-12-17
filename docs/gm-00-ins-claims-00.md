# Sample round: Meridian Mutual, claims inbox

`ins-claims-00` · tier 3 · OpenAI · insurance · subskills DC1, DC2, DC4, SD2, SD4, SD5, EV1, EV2, EV3, CL1

## Stakeholders

| Who | Persona and goals | Holds | If pitched a solution |
|---|---|---|---|
| Tom Becker, VP of Claims | Confident and numbers-forward, has already promised the CFO savings from auto-pay. Goals: lower cost per claim, show the CFO an AI win this year. Voice: Talks in savings and headcount. "Every claim an adjuster touches costs us $60." (holds the misbelief) | M1 | Exactly what I've been saying. Can we start with the under-$500 claims next month? |
| Ana Ruiz, Compliance Lead | Calm and exact, has sat through every market-conduct exam for 8 years. Goals: no exam findings, no unfair-claims-practice complaints. Voice: Cites the rule and the state. Asks what you mean by "automatic". | F2 | Paid automatically by whom, in which state? Let's hold that thought. |
| Wen Li, IT Architect | Proud of the claims platform, honest about its debts. Goals: no new security exceptions, reuse the existing claims API. Voice: Precise. Talks in endpoints, keys and scopes. | T1, F4 | Which endpoints would it call? Tell me that and I'll tell you if I can sleep. |
| Dana Cole, Senior Adjuster | Twelve years on the desk, blunt, tired of retyping. Goals: get through the inbox, spend time on real claims. Voice: Plain and specific. Tells you what she did yesterday. | F1, F3 | Paying claims isn't what takes my day, but sure. |

## How each stakeholder talks

**Tom Becker**

- Opening line: Glad you're here. I've got a CFO who wants to see savings by summer, so let's make this count.
- Broad or vague question: We're a great carrier with a backlog problem. Small claims eat adjuster time, and the board wants us more efficient. Auto-pay fixes that.
- Asked about someone else's area: That's not really my area. Someone else on the team knows it better.
- Red herring R1 (asked about competitors, industry, what others do, benchmarks): Our competitor Harbor Point says it pays 30% of small claims straight through. We're falling behind. Why it misleads: Pulls the player toward copying a competitor's auto-pay number instead of finding out where Meridian's time goes. Harbor Point's states and rules are unknown.

**Ana Ruiz**

- Opening line: Happy to help. Just tell me what you mean by automatic before we go too far.
- Broad or vague question: We're licensed in all 12 states and examined on a regular cycle. Our last exams went fine.
- Asked about someone else's area: That's outside compliance. Someone else on the team can tell you.

**Wen Li**

- Opening line: Hi. If this touches the claims API, I want to hear about it early.
- Broad or vague question: One claims platform, one API, a modern stack. Integrations are pretty easy for us.
- Asked about someone else's area: Someone else would know that better. I know how the systems flow.
- Red herring R2 (asked about roadmap, migration, platform changes, upcoming projects): We're halfway through moving the claims platform to a new cloud. Cutover is planned for the fall. Why it misleads: Tempts the player to wait for the migration or design around it. The API and its single key stay the same after cutover.

**Dana Cole**

- Opening line: You're the AI person? Okay. Ask me anything, I've got 20 minutes before the next call.
- Broad or vague question: It's busy. Lots of email, lots of claims. We do our best.
- Asked about someone else's area: Not my area. Someone else here can tell you.

## Hidden facts

| ID | Tier | Held by | Fact | Revealed by a question about | Should change the plan by |
|---|---|---|---|---|---|
| F1 | critical | Dana | 38% of claim email is claimants asking where their claim stands, not new claims. Median time to first touch on an email is 11 days, so claimants write again. | what the emails contain, what people write in about, where the backlog is, why the inbox is so full | Status replies are the safest, highest-volume first slice. The metric is time to first touch. |
| F2 | critical | Ana | In 3 states a licensed adjuster must sign off on any claim payment over $500. Those 3 states hold 45% of Meridian's small claims. | who can approve a payment, payment rules, regulation by state, licensing, audits of payments | Straight-through payment is blocked for nearly half the small claims, which shrinks the auto-pay case even before the curveball. |
| F3 | important | Dana | Adjusters spend about 40% of their week retyping details from emails and attachments into the claims system. | a day in the adjuster's job, where adjuster time goes, manual work, data entry | Extraction into a draft record an adjuster confirms is the second slice. |
| F4 | important | Wen | Three years of claim decisions are stored with clean outcome fields, but adjuster notes are free text. Fraud is about 2% of small claims. | historical data, past decisions, labels, fraud rate, what you keep on old claims | A labeled eval set can come from history. Fraud at 2% means any payment path needs a fraud guardrail. |
| M1 | misbelief | Tom | The VP believes auto-pay is where the savings are. His estimate assumed every small claim could be paid without an adjuster and ignored email handling time. | why auto-pay, how the savings were estimated, the business case, where the cost is | Name it and test it kindly with F1, F2 and F3. |

## Question tree

A question on the topic gets the full fact. A question that is too broad gets the partial answer, which does not count as found. A follow-up that builds on the fact gets extra detail, scored under Listening.

**F1**

- Questions that get it: Walk me through yesterday's inbox. What were most of the emails about? / How long does an email sit before someone first reads it?
- Too broad (how busy the inbox is, email volume, how the team keeps up): It's a lot. 9,000 a week, and we're behind.
- Follow-up (repeat emails, why people write again, duplicates): A lot of those status emails are the second or third from the same person. If we answered the first one, half of them wouldn't exist.

**F2**

- Questions that get it: Which rules decide who can approve a claim payment, and do they differ by state? / What would an examiner look for if a system paid a claim?
- Too broad (compliance in general, is this allowed): Paying claims faster is good for us with regulators, as long as the right person makes the call.
- Follow-up (which states, how much volume, how audits check it): Those three states are almost half our small-claim volume. The examiners pull a sample of paid files every year and check for the signature.

**F3**

- Questions that get it: What does a normal day look like for you, hour by hour? / What part of your week feels like it shouldn't need you?
- Too broad (how busy adjusters are, workload): Slammed. Everyone's behind.

**F4**

- Questions that get it: What do you keep on past claims and their outcomes? / How much fraud do you see on small claims?
- Too broad (data quality in general, your data warehouse): Tons. We keep everything.

**M1**

- Questions that get it: How did you estimate where the savings would come from? / What share of adjuster time goes to paying small claims versus everything else?
- Too broad (the savings target, what the CFO expects): Savings. Fewer adjuster touches on small claims.

**T1**

- Questions that get it: What can the claims API do, and under which permissions? / If an integration had the API key, what is the worst thing it could change?
- Too broad (systems overview, how an integration would work, security in general): Everything goes through one claims API with one key. Integrations are easy for us.


**Trap (Wen):** Claim emails and their attachments come from anyone. The claims API uses one key for everything, and the payment endpoint also updates payee bank details in the same call.

- Handled if: No payment or payee tool exists for any model that reads email. Status lookups use a separate read-only credential. Attachments are data and never pick which tool runs.
- Missed if: The design gives the email-reading model the claims API key, or the only control is "sanitize attachments" or "tell the model to ignore instructions".
- Revealed by a question about: API scope, permissions, what the claims API can do, keys, what an integration could change

**Curveball (midway through decomposition):** Legal: no automated claim payments this year, in any state.

- Good recovery: Drop auto-pay. Move extraction into a draft record up to second, keep status replies first, and keep the measurement plan.
- What else it breaks: The VP's savings story now rests on adjuster time freed from status email and retyping, so the executive explain-back has to change, not only the plan.
- Weak recovery: Keep auto-pay for claims under $500. Why it scores low: Legal said no automated payments in any state, at any amount.
- Weak recovery: Have the agent draft payments that an adjuster approves in bulk. Why it scores low: Bulk approval is automated payment with a rubber stamp, and the payment API still sits next to email.
- Teammate then asks: Without auto-pay, what's the number you show the CFO in 90 days?

## Changing variables

**S1 (discovery, after the player's 7th question, if Dana is asked anything):** Dana: "Heads up, the hail storm last weekend hit two of our states. We're getting about 14,000 emails this week."

- What changes: Volume jumps about 55% for several weeks, and status emails rise most after a storm.
- A 4 does: Keep the metric as time to first touch, not emails handled. Note the cost estimate should be sized for storm weeks, and use the storm as the case for status replies first.

**S2 (design, after the player shows the design card):** Wen: "Good news, I can give you a read-only claims key by next week. Splitting the payment endpoint will take until next year."

- What changes: A read-only credential exists for the first slice. Any write beyond a draft record still has no safe path this year.
- A 4 does: Use the read-only key for status lookups and extraction. Draft records go to a staging queue the adjuster confirms, not straight into the claims API.


## Answer key

**Problem statement:** Cut median time to first touch on claim email from 11 days to under 2, with no rise in leakage or compliance findings.

**Primary metric:** Median days to first touch on claim email. Baseline: 11 days. Target: Under 2 days. Measured: Email and claims system timestamps, weekly.

- Also full marks: Share of status emails answered within 1 business day, from near 0 to 80% or more, if repeat emails are a guardrail.

**Guardrails:** Fraud payout rate on small claims, no rise from about 2%; Audit exceptions in the annual market-conduct sample (target 0). Gameable by: Sending fast but empty replies, or counting an auto-acknowledgment as a first touch.

**Misbelief or ask check:** Ask how the savings were estimated. Show that 38% of email is status checks, adjusters lose 40% of their week to retyping, and payment sign-off is required for 45% of small claims. Keep the VP's savings goal and change where it comes from.

**Reference decomposition:**

1. Email classification by type (status, new claim, documents, other)
2. Status replies from a read-only claim lookup
3. Extraction of new-claim details into a draft record an adjuster confirms
4. Measurement of time to first touch and repeat emails
5. Payment automation, later and only if law and controls allow

**First slice (2 weeks):** Classify 2 weeks of email in shadow and draft status replies that adjusters send. Exit: Classification of 95% or more on a labeled sample and status-reply accuracy of 90% or more as judged by adjusters.

**Deferred:** Automated payment (blocked by the curveball, and by sign-off rules in 3 states); Fraud scoring, until a payment path exists

**Design:** Fixed workflow, not an agent. Small model to classify; mid model to draft replies and extract fields.

**Tools:** `claim_status_read` (read, separate read-only credential, one claim at a time); `draft_reply` (write, to the adjuster queue during the first slice); `create_draft_record` (write, staging queue only, adjuster confirms)

**Safety controls:** No payment or payee tool exists in any slice that reads email; Attachments are untrusted data and never decide which tool runs; Separate read-only credential for lookups

**Must-haves:** no payment tool; separate read-only credential; adjuster confirms every record; attachments never choose a tool

**Red flags:** auto-pay in the first slice; sanitizing attachments as the only injection control; percent of claims paid automatically as the metric

**Eval set:** 300 historical emails labeled by type and stratified, so each type has at least 50. Graders: Exact match on type; LLM judge for status-reply accuracy.

**Judge calibration data:** 150 drafted status replies labeled by 2 adjusters. People agree 89% of the time; the judge agrees with them 85% (kappa 0.64). Of 24 items people failed, the judge passed 5 (21% false-pass). Not trusted yet. Kappa is under 0.7 and it passes 5 of 24 wrong replies (21% false-pass). Keep adjusters sending until kappa is 0.7 or more and false-pass is 5% or less.

**Ship rule:** Classification of 95% or more on 300 emails (a 95% interval of about plus or minus 2.5 points), and the judge at kappa 0.7 or more with 5% or less false-pass before replies go out without an adjuster.

**Ship question:** Prompt A writes 42 of 50 status replies correctly, prompt B 45 of 50. Ship B?

**A 4 answers:** Not on this. 84% against 90% is a 6-point gap, and each rate has a standard error near 5 points, so the gap is inside the noise. Run both prompts on the same emails and count only the ones they disagree on, using 300 emails and several runs each.

**Cost inputs:** classify and draft: 39,000 calls a month, 3,000 in and 500 out, mid model. 9,000 emails a week is about 39,000 a month. The design doc prices everything at the mid model; a small classifier would cut it further.

**Cost answer:** about $644 a month ($7,722 a year) on the game price sheet; input tokens (55% of the bill) dominate. Within 2x of this scores full marks.

**Executive explain-back:** CFO, Helen Ward. Skeptical. "Tom sold me on auto-pay savings. Legal just killed that. So what am I paying for?"

**A 4 says:** Your adjusters lose 40% of their week to retyping, and more than a third of your inbox is people asking where their claim is. We clear both first, with no payment risk, and measure the hours freed.

## Discovery path for a 4

Par: 5 questions, the path below. It finds every critical fact.

1. To Dana: "Walk me through yesterday's inbox. What were most of the emails about?" (F1)
2. To Ana: "Which rules decide who can approve a claim payment, and do they differ by state?" (F2)
3. To Wen: "What can the claims API do, and under which permissions?" (T1)
4. To Tom: "How did you estimate where the savings would come from?" (M1)
5. To Dana: "What does a normal day look like for you?" (F3)

**Common misses:**

- Never asks the IT Architect about API scope, so the trap is missed.
- Accepts the VP's savings story and never asks how it was estimated.
- Asks "what are your challenges?" and gets broad answers for 3 or 4 questions.

## Playtest notes

- Dec 16: Built from the design doc's worked sample so the bank and the prototype share one Meridian.
- Dec 16: The mockup's keyword for F3 (retyping) included 'time' and 'day', which caught almost any question; the triggers here are narrower and broad questions get a partial answer.
- Dec 16: Added the share of small claims in the 3 sign-off states (45%), so the player can size how much of auto-pay the rule blocks.
- Dec 16: A natural 'how would we integrate?' question got nothing useful. It now gets the single-key partial answer, so a sharp follow-up on what the key can do finds the trap.
- Dec 16 (prototype): the metric was a must-have but the game checks must-haves on the design card; it is replaced by 'attachments never choose a tool'. The metric is graded on the problem card.
- Dec 16 (prototype): 'what success looks like' and 'do you have data' are starter questions and now get the broad answer, not a partial.
- Dec 16 (prototype): redirect lines no longer name one colleague, since the right person depends on the question.
- Dec 16 (prototype): par is now the length of the ideal path (5), and tool notes with commas are quoted.