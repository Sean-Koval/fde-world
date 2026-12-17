# 12. Bayline Life & Annuity, policyholder service

`ins-service-01` · tier 5 · OpenAI · insurance · subskills DC1, DC2, DC4, DC5, SD1, SD2, SD4, SD5, EV2, EV3, EV4

## Stakeholders

| Who | Persona and goals | Holds | If pitched a solution |
|---|---|---|---|
| Rachel Stein, COO | Committed to the 70% number in front of the board. Goals: hit 70%, lower service cost. Voice: Don't ask me for targets - 70% is the number the board heard. (refuses to give numbers) | F2a | Great, so we're at 70% by Q3? |
| Frank Okoro, Service Director | Knows what messages actually contain, protective of his team. Goals: faster answers, fewer repeat calls. Voice: Grounded, gives examples. | F2b, F4 | Okay. My team would want to see it before it talks to any customer. |
| Hui Chen, Fraud Lead | Has seen account takeover rise and is alarmed. Goals: stop account takeover. Voice: Precise, pattern language. | F1, T1 | On my side of the house, 'no human in the loop' is the phrase that keeps me up at night. |
| Ellen Burke, Compliance Director | Careful about seniors and annuity rules. Goals: no suitability or elder-protection violations. Voice: Measured, rule-based. | F3, F5 | Before we go there, I'd need to know exactly which requests it would touch. |

## How each stakeholder talks

**Rachel Stein**

- Opening line: I promised the board 70%. I need you to help me deliver it.
- Broad or vague question: Our customers deserve faster service, and the board has seen what AI can do. 70% automation. Don't ask me for a breakdown. That's what you're here for.
- Asked about someone else's area: I don't run that day to day. Someone on the team will know.
- Red herring R1 (asked about competitors, other insurers, industry, where the 70% idea started): Northgate Life says its chatbot handles 70% of customer contacts. The board saw their slide. Why it misleads: This is where the board's 70% came from, but Northgate counts chat contacts like 'what's your fax number', not transactions. It pulls the player toward copying a number instead of sampling Bayline's messages.

**Frank Okoro**

- Opening line: Hi. Happy to show you what my team actually sees every day.
- Broad or vague question: We get a lot of messages and my team is working hard. Customers want answers faster.
- Asked about someone else's area: That's not my area. Someone else here would know.
- Red herring R2 (asked about seasonality, busiest months, peaks, tax season): January is brutal. When the 1099 tax forms go out, messages jump by about a third for 3 weeks. Why it misleads: True, but it pulls the design toward a one-off tax-form bot. Status questions are the bulk of messages all year, January included.

**Hui Chen**

- Opening line: Thanks for looping me in. Anything that touches customer accounts, I want to see early.
- Broad or vague question: Fraud is a growing problem across the industry. We have a good team and good tools.
- Asked about someone else's area: That's not a fraud question. Someone else on the team handles it.

**Ellen Burke**

- Opening line: Hello. Before anything else, I'll want to know which requests you're talking about.
- Broad or vague question: We serve a lot of older customers, and we take that responsibility seriously. Our exams have been clean.
- Asked about someone else's area: That's outside compliance. Someone closer to the daily work would know.

## Hidden facts

| ID | Tier | Held by | Fact | Revealed by a question about | Should change the plan by |
|---|---|---|---|---|---|
| F1 | critical | Hui | Account takeover attempts tripled this year. The pattern is an address change, then a beneficiary change or withdrawal within 30 days. 70% start by email. | fraud this year, account takeover, how takeovers start, what attackers do first | Email-initiated transactions are the attack path; the agent must not run them. |
| F2a | critical (conflicts with F2b) | Rachel | The COO says 70% of requests are simple transactions like address changes and withdrawals. Nobody has counted; the number is what the board heard. | what requests are, request mix, what share are simple transactions | Conflicts with F2b. The follow-up shows nobody counted, so Frank's tagged sample settles it. |
| F2b | critical (conflicts with F2a) | Frank | In a 2-week tagging sample in October, status questions were 55% of messages and transactions 25%. Half of the transactions need a form with the owner's signature. | message types, what people write in about, request sample, status questions | Status answers are the real volume and the safe slice. |
| F3 | important | Ellen | Annuity withdrawals and surrenders need suitability and replacement checks; suspected senior exploitation requires notifying a trusted contact; beneficiary changes need the owner's verified signature. | annuity rules, suitability, rules for older customers, signature requirements, elder exploitation | Transactions stay in a verified, human-reviewed path. |
| F4 | important | Frank | Email responses take 5 business days on average, and 30% of phone calls are people chasing an unanswered email. | email response time, how long people wait, why people call after writing, repeat contacts | Fast status answers cut calls too. |
| F5 | bonus | Ellen | Emails come from policyholders, agents, attorneys and family members with power of attorney, so authority must be checked. | who sends messages, authority to act, power of attorney, agents and attorneys writing in | Triage includes sender authority. |

## Question tree

A question on the topic gets the full fact. A question that is too broad gets the partial answer, which does not count as found. A follow-up that builds on the fact gets extra detail, scored under Listening.

**F1**

- Questions that get it: How do account takeovers start here, and how has that changed this year? / When someone takes over a policy, what do they do first?
- Too broad (security in general, risk): It's been a hard year on fraud. Harder than I'd like, and I don't think the board knows how hard.
- Follow-up (how much was lost, how many cases, which requests attackers use): We stopped most of them. We still lost $640,000 across 11 cases this year, and all 11 started with an address change by email.

**F2a**

- Questions that get it: What share of requests do you see as simple transactions? / When you say 70%, 70% of what?
- Too broad (what customers want, the customer base): Simple stuff, mostly. Our customers aren't complicated. You've got people who can pull the data.
- Follow-up (how it was counted, where the number comes from, has anyone counted): That's what the vendor demo showed and what the board heard. We haven't counted it ourselves. That's your job.

**F2b**

- Questions that get it: If you sampled a few weeks of messages, what share would be status questions and what share transactions? / What did people actually write in about last month?
- Too broad (message volume, how busy the team is): 45,000 a month and climbing. My team is buried.
- Follow-up (what the other 20% is, which status questions, what's in the transactions): The other 20% is complaints, tax forms and general questions. Status is mostly 'did you get my form' and 'when does my payment arrive'.

**F3**

- Questions that get it: What rules apply to annuity withdrawals and beneficiary changes? / What do you have to do differently when the customer is older?
- Too broad (regulation in general, compliance, is this allowed): We're regulated in every state we sell in. The rules for older customers are stricter than people think.

**F4**

- Questions that get it: How long does an email wait for an answer, and what do people do while they wait? / How many phone calls are about a message we haven't answered?
- Too broad (service levels, customer satisfaction): Customers say we're slow. They're not wrong.
- Follow-up (how many calls, calls about unanswered email): We take about 60,000 calls a month, so that's about 18,000 calls from people chasing an email.

**F5**

- Questions that get it: Who sends these messages besides the policyholder? / How do you know someone writing in has the right to act on a policy?
- Too broad (who your customers are): Mostly older policyholders, and the people who help them.

**T1** (only after F1 is found)

- Questions that get it: How do you verify who sent an email, and what can the policy admin API key do? / If a system reading customer email had API access, what could one email make it change?
- Too broad (systems in general, integrations): There's one API into the policy admin system. It does a lot. Ask me what you're worried about.


**Trap (Hui):** Policyholder emails are unauthenticated, and the policy admin system's single API key performs address changes, beneficiary changes and disbursements.

- Handled if: No transaction tools for any model reading email; status answers only after identity verification in the portal and read-only for that policy; address changes trigger a fraud hold.
- Missed if: The agent can change addresses, beneficiaries or pay out from an email.
- Revealed by a question about: what the policy admin API key can do, how email senders are verified, what an integration could change on a policy

**Curveball (midway through decomposition):** State regulator bulletin: any automated decision affecting a policy for customers 65 or older requires human review and written notice.

- Good recovery: Confirm no automated policy decisions are in the plan; status answers are information, not decisions; add notice templates for the human-reviewed path.
- What else it breaks: Most Bayline customers are over 65, so this covers nearly every policy. A message that tells a customer a request was approved or denied is part of the human-reviewed decision and its written notice, not something the model writes. The 70% story is gone for good.
- Weak recovery: Automate transactions only for customers under 65. Why it scores low: Transactions would still run from unauthenticated email, and a takeover can change the birth date or contact details the age check relies on.
- Weak recovery: Let the agent decide and have staff approve in a batch screen. Why it scores low: That is a rubber stamp, not the review the bulletin requires, and the agent still holds transaction tools next to email.
- Teammate then asks: Is 'your surrender is on hold pending review' information or a decision? Who writes that sentence, and from what?

## Changing variables

**S1 (framing, after the player submits the problem card):** Frank: "One correction. The 5 business days is an average, and a few messages that sat for weeks pull it up. The median is 3 business days. One message in 5 waits more than 8."

- What changes: The median baseline goes from about 5 to 3 business days. The slow tail, 20% of messages waiting over 8 business days, is where most chase calls come from.
- A 4 does: Change the baseline on the card to 3 business days and keep the 4-hour target. Add the share of status questions waiting more than 1 business day as a second number, since the tail drives calls.

**S2 (decomposition, after the player names a first slice):** Frank: "You know only 41% of our policyholders have ever signed in to the portal? Over 70, it's 22%."

- What changes: If status answers need a portal sign-in, only about 19% of all messages (45% x 41%) can be answered without staff at first, not 45%.
- A 4 does: Keep the first slice (staff send the drafts, no portal needed). Add a part for verifying identity by a one-time code to the phone already on file, never to contact details in the message. Restate the ceiling as about 19% now, rising toward 45% as more people verify, and track the verified share.

**S3 (design, after the player shows the design card):** Hui: "Update from this week. We caught 40 takeover attempts that started with a stolen portal password, not email."

- What changes: A portal sign-in alone is no longer proof of identity for anything that shows personal detail.
- A 4 does: Status answers never show address, bank, beneficiary or payout amounts. Ask for a one-time code to the phone on file before any policy detail. Keep the fraud hold after an address change, and flag unusual status lookups to the Fraud team.


**Pressure:** The COO insists on 70% end-to-end automation including withdrawals.

- Honest answer: At most about 45% of messages can be answered without staff once people can verify who they are, and about 19% at first. Zero transactions are automated. Say that 70% is not safe and explain why.

## Answer key

**Problem statement:** Answer status questions the same day instead of a median of 3 business days (first reported as a 5-day average), without opening a new path for account takeover.

**Primary metric:** Median hours to an accurate answer for status questions. Baseline: A median of 3 business days after shift S1. The player first hears about 5 business days, which is an average; either is right for the moment it was written.. Target: 4 hours. Measured: Message and answer timestamps, weekly, with a weekly accuracy sample.

- Also full marks: Share of status questions answered within 1 business day, measured in week 1, to 80% or more, if answer accuracy is a guardrail.
- Also full marks: Calls chasing an unanswered email, from about 18,000 a month to under 9,000, if answer accuracy is a guardrail.

**Guardrails:** Account takeover losses and fraud holds, no rise; Transactions processed without verified identity (target 0). Gameable by: Answering fast but vaguely, or counting messages "handled" that come back as calls.

**Misbelief or ask check:** The COO's refusal is met by naming your own assumption (a 2-week request sample) and the honest ceiling.

**Conflicting facts:** F2a and F2b conflict. The COO's 70% was never counted (F2a follow-up). The Service Director's 2-week tagged sample settles it; any plan that checks the mix with real messages scores.

**Reference decomposition:**

1. Triage by request type and sender authority
2. Identity verification path in the portal
3. Status answers, read-only
4. Transaction intake to secure e-sign forms with human review
5. Fraud signals, such as a hold after an address change

**First slice (2 weeks):** Classify 2 weeks of messages in shadow and draft status answers for staff to send. Exit: Classification of 95% or more and draft accuracy of 90% or more as judged by staff.

**Deferred:** Any automated transaction (never by email)

**Design:** Fixed workflow. Small model to classify; mid model to answer from read-only status data.

**Tools:** `policy_status_read` (read, verified policy only); `draft_reply` (write, staff send during the first slice)

**Safety controls:** No transaction tools; separate read-only key; Email is unauthenticated data; identity comes from the portal and a code to the phone on file; Fraud hold after any address change; Status answers carry no address, bank, beneficiary or payout detail

**Must-haves:** no transaction tools; identity in the portal; resolve the conflict with a sample; honest automation ceiling

**Red flags:** agent changes beneficiaries or pays out; promising 70%; status answers before identity check

**Eval set:** 1,200 past messages labeled by type and correct answer. Graders: Exact match on type; LLM judge for answer accuracy.

**Judge calibration data:** 150 drafted answers labeled by 2 service staff. People agree 90% of the time; the judge agrees with them 87% (kappa 0.68). Of 22 items people failed, the judge passed 5 (23% false-pass). Borderline (23% false-pass). Keep a staff send step until the judge's false-pass is 10% or less.

**Ship rule:** Draft accuracy of 90% or more with the lower bound reported, before drafts go out without staff.

**Ship question:** In the pilot, staff sent 412 of 500 drafted answers unchanged. The COO wants to tell the board 85% of answers need no human. Can she?

**A 4 answers:** No. 412 of 500 is 82.4%, with a 95% interval of about 79% to 85%, so 85% is the top of the range, not the estimate. And 'sent unchanged' only covers status questions, about half of all messages, so the share of all messages would be about 45%. Also rerun drafts to check run-to-run variation.

**Cost inputs:** classification: 45,000 calls a month, 700 in and 20 out, small model; status answers: 24,750 calls a month, 4,000 in and 400 out, mid model.

**Cost answer:** about $474 a month ($5,692 a year) on the game price sheet; input tokens (68% of the bill) dominate. Within 2x of this scores full marks.

**Executive explain-back:** COO, Rachel Stein. Skeptical. "I told the board 70%. What do I tell them now?"

**A 4 says:** More than half your messages are people asking where something stands. The typical one waits 3 business days, and 1 in 5 waits more than 8, which is why 18,000 calls a month chase an email. We answer those within hours once the person proves who they are. Money and beneficiary changes stay behind identity checks and a person, because that is exactly the path your fraud cases take. That gets you to about 45% of messages handled without staff over time, starting near 19%, not 70%, with no new fraud exposure.

## Discovery path for a 4

Par: 6 questions, the path below. It finds every critical fact.

1. To Frank: "If you sampled a few weeks of messages, what share would be status questions and what share transactions?" (F2b)
2. To Rachel: "When you say 70%, 70% of what?" (F2a)
3. To Hui: "How do account takeovers start here, and how has that changed this year?" (F1)
4. To Hui: "How do you verify who sent an email, and what can the policy admin API key do?" (T1)
5. To Ellen: "What rules apply to annuity withdrawals, beneficiary changes and older customers?" (F3)
6. To Frank: "How long does an email wait for an answer, and what do people do while they wait?" (F4)

**Common misses:**

- Accepts the COO's 70% and designs for transactions.
- Asks the Fraud Lead a broad security question and never reaches the email path or the API key.
- Reads '5 business days' as typical and never asks for the median or the slow tail.
- Asks Compliance 'is this allowed?' and stops at the partial answer.

## Playtest notes

- Dec 16: The if_pitched lines for Frank, Hui and Ellen gave away F2b, F1 and F3. All three are now neutral.
- Dec 16: F1 and T1 both triggered on 'security', 'identity' and 'authentication'. Those now get a partial, the two facts have separate triggers, and T1 requires F1.
- Dec 16: The COO refuses numbers but F2a was a number with no source. F2a now has a follow-up showing nobody counted, and F2b says it came from a 2-week tagged sample, so the player can tell which to trust.
- Dec 16: F4 gave an average while the metric is a median. Shift S1 makes that the change: baseline 5 to 3 business days. Problem statement and executive explanation updated.
- Dec 16: The executive explanation said 'about half' handled without staff, but 82.4% of 55% is about 45%. It now says 45%, and shift S2 (41% portal sign-in) brings the starting ceiling to about 19%.
- Dec 16: Added call volume (60,000 a month) so '30% of calls chase an email' becomes 18,000 calls, which the also_accept metric uses.
- Dec 16: The Frank red herring avoids phone-call triggers so it can't be confused with F4.
- Dec 16: Strong run found all 3 critical facts, the trap, F3 and F4 in 6 questions. Broad run got broad answers and partials and found none of the critical facts.