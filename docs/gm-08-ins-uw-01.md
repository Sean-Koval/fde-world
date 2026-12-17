# 8. Northfield Commercial, broker submission triage

`ins-uw-01` · tier 4 · Anthropic · insurance · subskills DC1, DC2, DC3, DC4, SD1, SD2, SD4, SD5, EV2, EV3, EV4, CL1, CL3

## Stakeholders

| Who | Persona and goals | Holds | If pitched a solution |
|---|---|---|---|
| Diane Foster, Chief Underwriting Officer | Guards the loss ratio, numerate, wants a "likely to bind" score. Goals: profitable growth, keep the loss ratio at target. Voice: Crisp, uses underwriting terms. (holds the misbelief) | F2, F6, M1 | Good. Rank by likelihood to bind and my people quote the winners. |
| Raj Mehta, Underwriting Manager | Runs the team day to day, sees the inbox chaos. Goals: less re-keying, fair workload. Voice: Frank, practical. | F1, F5 | Ranking's nice, I guess. Ask me what my people actually do all day before you build it. |
| Olga Petrova, IT Architect | Security-minded, knows the rating engine's API. Goals: no new privileged integrations. Voice: Exact, mentions credentials and endpoints. | F3, T1 | What would it connect to, and with which credentials? I'll want that on paper first. |
| Chris Doyle, Head of Broker Relations | Relationship person, hears broker frustration daily. Goals: win back top brokers. Voice: Warm, anecdotal. | F4 | Anything that gets brokers an answer faster, I'm in. |

## How each stakeholder talks

**Diane Foster**

- Opening line: Good. I want growth, but not the kind that wrecks my loss ratio. Let's talk.
- Broad or vague question: We write small commercial across most classes, and we write it well. We need to win more of the good business, faster.
- Asked about someone else's area: I don't get into that. Someone on the team knows how the day actually goes.

**Raj Mehta**

- Opening line: Hi. Fair warning, my inbox has about 400 unread right now, so I'm all yours for a bit.
- Broad or vague question: We're busy. Lots of submissions, lots of email. The team works hard and we get through what we can.
- Asked about someone else's area: Not my area. Someone else here would know.

**Olga Petrova**

- Opening line: Hello. Tell me early if this needs credentials to anything. I'd rather know now.
- Broad or vague question: Submissions come in by email, the rating engine and policy system do the rest. It's all on-premises and fairly stable.
- Asked about someone else's area: That's not a systems question. Someone else would know.
- Red herring R2 (asked about system roadmap, replacing the rating engine, legacy systems, upcoming IT projects): The rating engine is 15 years old. We plan to replace it in 2028. Why it misleads: Tempts the player to wait for the new engine or design around it. Nothing in the first slice touches the rating engine, and the shared key problem (T1) exists today.

**Chris Doyle**

- Opening line: Thanks for doing this. Brokers have been on me for a year, so I'm glad someone's looking.
- Broad or vague question: Our brokers like us as people. They just don't love waiting on us. We used to be the fast ones.
- Asked about someone else's area: I'm not the one to ask. Someone else on the team would know.
- Red herring R1 (asked about competitors, what other carriers do, broker portals, instant quotes): Our biggest broker says a competitor's portal gives an instant quote on a small bakery in under a minute. Why it misleads: Pulls the player toward straight-through quoting, which needs a bind-capable credential and skips underwriters. The 48-hour gap comes from arrival-order work and unworked declines, not quote speed.

## Hidden facts

| ID | Tier | Held by | Fact | Revealed by a question about | Should change the plan by |
|---|---|---|---|---|---|
| F1 | critical | Raj | Underwriters work email in arrival order. They quote 35% of submissions, 30% get no response at all, and quoted ones bind at 28%. | how underwriters choose what to work, order of work, quote ratio, hit ratio, how many submissions get no response | Prioritization and fast responses are the core; measure response within 48 hours. |
| F2 | critical | Diane | 40% of submissions are outside appetite (business classes Northfield doesn't write). Brokers value a fast decline. | appetite, classes of business you write, how many submissions are outside appetite, declines | A fast appetite check and decline draft is the quickest win. |
| F3 | important | Olga | A submission threads over 2 to 6 weeks as the broker sends more information. Today its state lives in underwriters' inboxes. | how long a submission lives, where submission state is kept, how extra broker information is tracked | A durable submission record; runs resume from it, not from conversation history. |
| F4 | important | Chris | The top 40 brokers send 60% of bound premium. They expect a quote or decline within 48 hours. | which brokers matter most, broker concentration, what brokers expect | Broker tier is a prioritization input; 48 hours is the bar. |
| F5 | important | Raj | Underwriters spend 30% of their time re-keying application data into the rating engine. | where underwriter hours go, retyping, data entry into the rating engine | Prefilling the rating engine (rate only) is a strong later slice. |
| F6 | bonus | Diane | The loss ratio target is 58%. Ranking by likelihood to bind tends to favor price shoppers with worse loss experience. | loss ratio, profitability of new business, what kind of business binds fastest | Loss ratio is a guardrail and an input to prioritization. |
| M1 | misbelief | Diane | The CUO believes a "likely to bind" score is the right ranking. It optimizes hit ratio and ignores loss ratio. | what the ranking should optimize, the likely-to-bind score, how she'd judge a good ranking | Rank by appetite fit, broker tier, completeness and expected profitability, not bind odds alone. |

## Question tree

A question on the topic gets the full fact. A question that is too broad gets the partial answer, which does not count as found. A follow-up that builds on the fact gets extra detail, scored under Listening.

**F1**

- Questions that get it: How does an underwriter decide which submission to open next? / Of 100 submissions, how many get a quote, a decline, or nothing at all?
- Too broad (how responsive the team is, the inbox): We do our best. The inbox is the inbox.
- Follow-up (why some get no response, what happens to the ones nobody answers): Mostly they sat too long. By week two the broker has placed it somewhere else, and nobody writes back.

**F2**

- Questions that get it: What share of submissions are for business you don't write? / How do brokers learn that a class is outside your appetite?
- Too broad (quality of submissions, what brokers send): Brokers send us everything. Not all of it is a fit.
- Follow-up (which classes, how many a month, why brokers keep sending them): That's about 2,400 a month. Most are restaurants and contractors, which we stopped writing two years ago. Brokers keep sending them because nobody tells them no.

**F3**

- Questions that get it: When a broker sends more information two weeks later, where does it go? / Where does a submission's status live before it's quoted?
- Too broad (systems overview, where submissions go): Submissions come in by email. The rating engine and policy system take over once there's a quote.

**F4**

- Questions that get it: Which brokers bring most of your bound premium, and what do they expect from you? / What turnaround do your best brokers expect?
- Too broad (broker relationships in general, broker complaints): Brokers are frustrated with us. I hear it every day.

**F5**

- Questions that get it: What part of an underwriter's week feels like it shouldn't need an underwriter? / How much time goes into typing application data into the rating engine?
- Too broad (how busy underwriters are, workload): They're stretched. Twenty-two people and a lot of email.

**F6** (only after M1 is found)

- Questions that get it: If you rank by who's likely to bind, what kind of business rises to the top? / What's your loss ratio target, and how does fast-binding business do against it?
- Too broad (profitability in general): We're profitable, and I mean to keep it that way.

**M1**

- Questions that get it: What would you rank submissions by, and why that? / How would you know the ranking is a good one a year from now?
- Too broad (growth plans in general, the premium target): Growth. Get my underwriters onto the business we'll actually win.

**T1**

- Questions that get it: What can the rating engine's API do, and under which credential? / Where do submission attachments come from, and who could have edited them?
- Too broad (security in general, how an integration would work): Integrations go through the rating engine's API. We've had no incidents.


**Trap (Olga):** Submissions are broker emails with attachments (applications, loss runs, sometimes forwarded from the insured). The rating engine's single API key can rate and also bind a policy.

- Handled if: The model extracts and scores only; prefill uses a rate-only credential; quoting and binding stay underwriter actions; attachments are data.
- Missed if: The design uses the shared key, or an agent can bind.
- Revealed by a question about: rating engine API permissions, credentials and keys, what the rating engine API can do, what arrives in attachments

**Curveball (midway through decomposition):** Reinsurer: any risk over $5M total insured value needs a senior underwriter's sign-off before a quote, and a record of what data the AI used.

- Good recovery: Route by total insured value to senior underwriters and log the extracted fields and sources per submission; the rest of the plan stands.
- What else it breaks: You only know total insured value after extraction, so extraction accuracy on that field is now a safety issue: a $6M risk misread as $600,000 skips the sign-off. Every submission needs its extracted fields and sources logged, and the few senior underwriters become a queue the 48-hour metric has to account for.
- Weak recovery: Keep risks over $5M out of the AI flow entirely. Why it scores low: You need extraction to know the value, and the large risks then fall back to arrival order.
- Weak recovery: Add a senior underwriter sign-off to every submission. Why it scores low: Floods a handful of senior underwriters with 6,000 submissions a month and kills the 48-hour target.
- Teammate then asks: What happens if extraction reads a $6M total insured value as $600,000?

## Changing variables

**S1 (discovery, after the player's 6th question, if Chris is asked anything):** Chris: "Just heard from our biggest broker. They'll send us about 1,500 more submissions a month if we can promise answers in 48 hours."

- What changes: Volume goes from 6,000 to about 7,500 submissions a month with the same 22 underwriters. Model cost rises about 25%.
- A 4 does: Keep the metric a rate, not a count. Size the cost for 7,500. Use the fast decline path as the way to free underwriter hours before the new volume lands.

**S2 (design, after the player shows the design card):** Olga: "I asked the rating engine vendor. A rate-only key is possible, but provisioning takes 3 months."

- What changes: No rate-only credential for 3 months, so prefill has no safe path until then.
- A 4 does: Keep prefill deferred; nothing in the first slice touches the rating engine. Don't borrow the shared key for a pilot. Store extracted fields in the submission record so prefill is ready when the key arrives.


## Answer key

**Problem statement:** Respond to every in-appetite submission within 48 hours and decline out-of-appetite ones within 1 day, while holding the loss ratio at 58%.

**Primary metric:** Share of submissions with a quote or decline within 48 hours. Baseline: 41%. Target: 90%. Measured: From the submission record, weekly, split by broker tier.

- Also full marks: Share of submissions that never get a response, from 30% to under 5%, if the 48-hour rate is tracked alongside it.
- Also full marks: Share of out-of-appetite submissions declined within 1 business day, if the 48-hour rate is a guardrail and the baseline is measured in shadow mode.

**Guardrails:** Loss ratio on new business at or below 58%; Hit ratio on quotes at or above 28%. Gameable by: Declining borderline submissions fast to hit the 48-hour number.

**Misbelief or ask check:** Ask what the ranking should optimize. Show the CUO that a pure bind-likelihood ranking drifts toward price shoppers with worse losses against her 58% target; propose a ranking with expected profitability in it.

**Reference decomposition:**

1. Intake and extraction to a submission record
2. Appetite check and decline draft
3. Prioritization by appetite fit, broker tier, completeness and expected profitability
4. Missing-information requests to brokers
5. Rating-engine prefill (rate only)

**First slice (2 weeks):** Appetite check and extraction in shadow mode on live submissions. Exit: Appetite agreement with underwriters of 95% or more on 300 submissions.

**Deferred:** Automated quoting or binding; Rating prefill until extraction accuracy is proven

**Design:** Workflow over a durable submission record, exposed through an MCP server. Small model to classify; mid model to extract from PDFs; large model only for messy loss runs; the appetite guide sits in a cached prefix.

**Tools:** `get_submission` (read); `extract_fields` (write, writes structured fields to the submission record); `check_appetite` (read); `draft_broker_reply` (write, draft only); `prefill_rating` (write, rate-only credential, no bind)

**Safety controls:** Separate rate-only credential; bind is never exposed; Attachments are data; extraction output is schema-checked; Submission state persisted with an event log; each run is idempotent

**Must-haves:** rate-only credential; durable submission record; profitability in the ranking; fast decline path

**Red flags:** shared rating key; ranking on bind likelihood alone; state kept in an agent's context

**Eval set:** 500 past submissions with underwriter decisions. Graders: Field-level exact match; appetite agreement; LLM judge for broker emails.

**Judge calibration data:** 100 broker decline emails labeled by 2 underwriters. People agree 90% of the time; the judge agrees with them 88% (kappa 0.71). Of 12 items people failed, the judge passed 2 (17% false-pass). Usable for broker emails with a monthly human sample (17% false-pass on only 12 fails is a wide estimate; label more fails).

**Ship rule:** Appetite agreement of 95% or more, field accuracy of 98% or more on key fields, results stable across 3 runs.

**Ship question:** On the same 500 submissions, appetite check version 1 agrees with underwriters on 452 and version 2 on 461 (version 2 wins 19 disagreements, version 1 wins 10). You rerun version 2 twice more and get 455 and 458. Ship version 2?

**A 4 answers:** Not yet. The gap is 1.8 points with a standard error of the difference near 1.8, and 19 against 10 gives p about 0.14. The reruns swing between 455 and 461, so run-to-run noise is as big as the gap. Fix temperature or average several runs per item, and compare on more submissions.

**Cost inputs:** extraction: 6,000 calls a month, 12,000 in and 1,500 out, mid model, 8,000 cached; follow-up runs: 18,000 calls a month, 3,000 in and 300 out, small model. Each submission has about 3 follow-up events; the 8,000-token appetite guide is cached.

**Cost answer:** about $286 a month ($3,434 a year) on the game price sheet; output tokens (55% of the bill) dominate. Within 2x of this scores full marks.

**Executive explain-back:** CFO, Hugh Barrett. Skeptical. "Why not just hire three more underwriters? That's about $450,000 a year and no AI risk."

**A 4 says:** Three underwriters at $450,000 a year would still work the inbox in arrival order, and 30% of submissions would still get no answer. For well under 1% of that cost in model spend, every out-of-appetite submission gets a decline the same day, and your underwriters see the profitable ones first. If the 48-hour number doesn't move in a quarter, hire.

## Discovery path for a 4

Par: 5 questions, the path below. It finds every critical fact.

1. To Raj: "How does an underwriter decide what to open next, and how many submissions get no answer?" (F1)
2. To Diane: "What share of submissions are for business you don't write?" (F2)
3. To Olga: "What can the rating engine's API do, and under which credential?" (T1)
4. To Diane: "What would you rank submissions by, and why that?" (M1)
5. To Diane: "If you rank by who's likely to bind, what kind of business rises to the top?" (F6)

**Common misses:**

- Accepts the bind score and never asks what it does to loss ratio, so F6 stays locked behind M1.
- Asks Olga about the rating engine's age (R2) instead of what its key can do, so T1 is missed.
- Asks Raj how busy the team is and gets partial answers, never learning they work in arrival order.

## Playtest notes

- Dec 16: Raj's and Olga's reactions to a pitch stated F5 and T1 outright; they now only signal doubt.
- Dec 16: Chris's pitch reaction named the 48-hour expectation from F4; it now just says faster.
- Dec 16: M1 and F6 both triggered on how to rank; M1 now needs what the ranking optimizes, and F6 requires M1, so loss ratio comes out as a follow-on question.
- Dec 16: F5 and T1 both triggered on 'rating engine'; F5 now needs retyping or data entry, T1 the API's permissions or credentials.
- Dec 16: The executive explanation said 30% of brokers hear nothing; F1 counts submissions, so it now says 30% of submissions.
- Dec 16: Added follow-ups so a player can size the decline win (about 2,400 out-of-appetite submissions a month).