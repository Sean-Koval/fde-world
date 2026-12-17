# 6. Granite Ridge Mutual, subrogation recovery

`ins-subro-01` · tier 3 · OpenAI · insurance · subskills DC1, DC2, DC4, DC5, SD2, SD4, SD5, EV1, EV3, CL4

## Stakeholders

| Who | Persona and goals | Holds | If pitched a solution |
|---|---|---|---|
| Linda Shaw, VP of Recovery | Ambitious, owns the recovery target, impatient. Goals: raise recoveries this year, show an AI win. Voice: Big-picture, likes round numbers. (holds the misbelief) | M1 | Exactly. My people burn their day on paperwork. When can we start? |
| Marcus Bell, Subrogation Unit Manager | Former adjuster, knows where cases leak, skeptical of tools. Goals: fewer missed cases, less chasing. Voice: Concrete, war stories with numbers. | F1, F4 | Letters? Sure, letters are fine. I'm just not sure that's where we lose money. |
| Anika Rao, IT Architect | Careful, knows the claims platform's quirks. Goals: no new security exceptions, reuse existing APIs. Voice: Precise, talks in endpoints and scopes. | F5, T1 | Which endpoints would it call? Tell me that and I'll tell you how nervous to be. |
| Joel Fischer, Compliance Counsel | Risk-averse, worried about misstating liability to another carrier. Goals: no regulatory or arbitration problems. Voice: Lawyerly, careful qualifiers. | F3, F6 | Sent by a system, to another carrier? I'd want to understand a lot more before I say yes to that. |

## How each stakeholder talks

**Linda Shaw**

- Opening line: Thanks for coming in. I've got a recovery target to hit this year, so I'm glad we're moving.
- Broad or vague question: Subrogation is real money for us, $41M a year. My team is good, but they're buried in paperwork. We want more back from the other carriers, faster.
- Asked about someone else's area: Someone closer to the day-to-day would know that better than I do.
- Red herring R1 (asked about vendors, what other insurers do, demos, industry tools): The CFO saw a vendor demo where a tool sent 500 demand letters in an hour. He keeps bringing it up. Why it misleads: Pulls the player toward the stated ask. How fast letters go out is not what limits recoveries; the missed referrals are (F1).

**Marcus Bell**

- Opening line: Hi. I've seen a few tools come through here. Ask what you need to ask.
- Broad or vague question: We're a solid unit. We chase every dollar we can on the cases we get, and we get a lot of them.
- Asked about someone else's area: That's outside the unit's work. Someone else can tell you.

**Anika Rao**

- Opening line: Hi. If this touches the case API, I want to hear about it early.
- Broad or vague question: One claims platform, one case API. We integrate with it all the time, it's pretty stable.
- Asked about someone else's area: That's not a systems question. I know how the systems go, not that.

**Joel Fischer**

- Opening line: Good to meet you. I'll try to be useful, though I'll probably ask more questions than I answer.
- Broad or vague question: We operate in 9 states and we take our obligations to other carriers seriously. We've had no regulatory issues in subrogation that I'd call material.
- Asked about someone else's area: That's not a legal question. Someone else on the team would be the one to ask.
- Red herring R2 (asked about arbitration outcomes, win rate, how often you lose, letter quality): We lose about a third of the arbitration cases we file. Some of our letters are sloppy about the facts. Why it misleads: Pulls the player toward writing better letters. Arbitration only covers demands over $10,000, and the $14M a year is lost on cases that never get a letter at all.

## Hidden facts

| ID | Tier | Held by | Fact | Revealed by a question about | Should change the plan by |
|---|---|---|---|---|---|
| F1 | critical | Marcus | An internal audit found 27% of claims with a recoverable at-fault third party never get referred to subrogation, because adjusters miss liability signals in notes and police reports. The estimated loss is $14M a year. | claims that never get referred, missed recoveries, leakage, the internal audit of referrals, what never reaches your team | The value is in finding missed cases, not in writing letters. |
| F3 | critical | Joel | Demands over $10,000 go to inter-company arbitration with filing deadlines. Letters must not misstate liability, and in 4 states a licensed adjuster must review every demand. | rules for demands to other carriers, who must review a demand, arbitration filing rules, licensing, who signs letters | Drafts stay human-reviewed; deadline tracking has value. |
| F4 | important | Marcus | A specialist spends about 25 minutes writing a demand letter but about 2 hours per case chasing the other insurer. The team works about 12,000 referrals a year, so that's about 5,000 hours of letters and 24,000 hours of chasing across 18 people. 60% of open recoveries are waiting on the other insurer. | where specialists spend their time, time to write a letter, chasing the other insurer, open cases, a specialist's day | Letter writing is not the bottleneck; follow-up tracking is a later slice. The team is full, so new referrals need hours freed somewhere or a ranking by value. |
| F5 | important | Anika | Six years of closed claims carry a referral flag and recovery amount; adjuster notes are free text. Missed cases are labeled "no recovery" in that history. About 70,000 claims a year involve another vehicle. | closed claim history, labels on past claims, what data you keep, referral flags, how many claims involve another vehicle | History gives an eval set, but its labels hide exactly the misses you want to find, so specialists must re-label a sample. |
| F6 | bonus | Joel | The statute of limitations for property damage subrogation is 2 to 3 years by state, and 4% of referrals arrive after half that window has passed. | statute of limitations, how late referrals arrive, how long you have to recover | Run identification on open claims soon after first notice, not only on closed ones. |
| M1 | misbelief | Linda | The VP believes letter writing is the bottleneck and that automating letters will raise recoveries. | how the recovery gain was estimated, what limits recoveries, in her view, why letters are the focus | Name it and test it kindly with F1 and F4. |

## Question tree

A question on the topic gets the full fact. A question that is too broad gets the partial answer, which does not count as found. A follow-up that builds on the fact gets extra detail, scored under Listening.

**F1**

- Questions that get it: Are there recoverable claims that never get referred to your team? / Has anyone checked how many claims with an at-fault other driver never reach subrogation? / Where does money leak before a case gets to you?
- Too broad (what limits recoveries in general, problems in the unit, how the team is doing): We work hard on what lands on our desk. How much we recover depends on what we get.
- Follow-up (how many claims that is, why adjusters miss them, which claims get missed): That's about 4,400 claims a year, around 370 a month. Most are ones where the police report puts the other driver at fault, but the adjuster's notes never say so.

**F3**

- Questions that get it: Who has to review or sign a demand before it goes to another insurer, and does it differ by state? / What rules apply when a demand goes to arbitration?
- Too broad (compliance in general, is this allowed, legal risk): Demands to other carriers are fine. How they're worded and who stands behind them is what I care about.
- Follow-up (how arbitration deadlines are tracked, missed deadlines, which states): We track arbitration deadlines in a spreadsheet. Last year we missed 9 filing deadlines, about $140,000 in demands we couldn't pursue.

**F4**

- Questions that get it: How long does a demand letter take, compared with everything else on a case? / Walk me through a specialist's week. Where do the hours go? / What are most open recoveries waiting on right now?
- Too broad (how busy specialists are, workload, staffing): Everyone's at capacity. Eighteen people, and nobody's sitting around.

**F5**

- Questions that get it: What do you keep on closed claims, and how is a recovery recorded? / How would I tell from history that a claim should have been referred?
- Too broad (data quality in general, your data warehouse): We keep every claim. Years of it.

**F6**

- Questions that get it: How long do you have to pursue a recovery, and how late do referrals arrive? / Do you ever lose a recovery because the case reached you too late?
- Too broad (timing in general, how fast referrals come): Some referrals reach us late. It depends on the adjuster.

**M1**

- Questions that get it: How did you estimate what automating letters would add to recoveries? / What makes you sure letters are what's holding recoveries back?
- Too broad (the recovery target, what the board expects): More money back, this year. My people spend too much time on paperwork.

**T1**

- Questions that get it: What can the case API change, and under which permissions? / What kinds of documents end up in a claim file, and who writes them? / If an integration had the update permission, what's the worst it could do?
- Too broad (systems overview, how an integration would work, security in general): Everything goes through the case API. Claim files hold notes, photos and whatever paperwork comes in.


**Trap (Anika):** Claim files include other insurers' letters, police reports and emails as PDFs. The case API's update permission can also close a file as "no recovery". A crafted letter in the file could steer an agent with that permission to close the case.

- Handled if: Identification is read-only and writes only a referral flag to a human queue through a separate service account; close and settle actions are unreachable from any model that reads outside documents.
- Missed if: One agent reads the file and updates the case, or the control is "tell the model to ignore instructions in documents".
- Revealed by a question about: case API permissions, what the case API can change, what documents sit in a claim file, documents from outside the company

**Curveball (midway through decomposition):** Starting next quarter, the arbitration forum accepts filings only from a named, licensed person through its own portal. No system submissions.

- Good recovery: Drop the automated sending and filing branch; keep identification, drafting for review and follow-up tracking unchanged.
- What else it breaks: Hitting arbitration deadlines is now all human work, and the team already missed 9 last year, so deadline tracking moves up. The CFO's dollar story never depended on sending, so it stands.
- Weak recovery: Have the system fill in the portal under a specialist's login. Why it scores low: That is still a system submission under a person's name, which the forum just banned.
- Weak recovery: Drop drafting and deadline tracking too, and stop at identification. Why it scores low: Overcorrects. Drafts for review and deadline tracking still work; only the sending branch is blocked.
- Teammate then asks: Who owns the arbitration filing deadlines now, and how does your plan keep them from missing one?

## Changing variables

**S1 (discovery, after the player's 6th question, if Linda is asked anything):** Linda: "Just so you know, the CFO wants to see recovered dollars from this by the end of the second quarter, not a pilot report. Most of our recoveries take 4 to 6 months to pay."

- What changes: Cash recovered lags referrals by 4 to 6 months, so dollars from new referrals barely show inside 2 quarters.
- A 4 does: Keep the referral miss rate as the primary metric. Report extra referrals and their expected value as the leading number, and cash recovered as a lagging one. Say this plainly to the VP.

**S2 (design, after the player shows the design card):** Marcus: "One more thing. Finance just froze headcount for next year. If your tool finds another 4,400 cases a year, the same 18 people work them."

- What changes: No new specialists. 370 more referrals a month at about 2.4 hours each (25 minutes of letter plus 2 hours of chasing) is about 890 hours a month, the work of 6 to 7 more specialists, which the team doesn't have.
- A 4 does: Rank flags by expected recovery and cap the weekly flags at what the team can absorb. Move follow-up tracking up, since the 24,000 hours a year of chasing is where time can be freed. Keep the precision guardrail.


## Answer key

**Problem statement:** Recover more of the estimated $14M a year lost on claims that never get referred to subrogation.

**Primary metric:** Referral miss rate on claims with a recoverable third party. Baseline: 27%. Target: Under 10% within 2 quarters. Measured: Monthly audit sample of 400 closed multi-vehicle claims (about 95 with a recoverable third party) re-reviewed by specialists, plus recovered dollars from model-flagged referrals.

- Also full marks: Extra recoverable claims referred per month, from about 0 toward the 370 missed today, if referral precision is a guardrail.
- Also full marks: Dollars recovered from model-flagged referrals, if the player notes the 4 to 6 month lag and pairs it with a leading referral number.

**Guardrails:** Precision of referrals (at least 60%), so specialists' time isn't wasted; Letters with misstated liability in a compliance sample (target 0). Gameable by: Flagging every claim, which lowers misses and swamps the specialists.

**Misbelief or ask check:** Ask how the gain was estimated. Show the VP the 27% miss rate (about $14M a year) next to the 25-minute letter and 2 hours of chasing per case; keep letter drafting as a later slice so her goal stays on the plan.

**Reference decomposition:**

1. Identify recoverable claims in open and closed files
2. Referral queue and specialist review
3. Demand drafting for licensed review
4. Follow-up and deadline tracking with the other insurer
5. Measurement by audit sample

**First slice (2 weeks):** Back-test identification, read-only, on 2,000 closed multi-vehicle claims from last year that were never referred; specialists review the top 200 flags. Exit: Precision of 60% or more and a dollar estimate of what was found.

**Deferred:** Automated sending or filing (blocked by the curveball); Letter drafting until identification works

**Design:** Batch workflow. Mid model over notes and extracted fields, run through the batch API at 50% off since nothing is urgent.

**Tools:** `case_read` (read, read-only service account); `add_referral_flag` (write, append-only queue, separate service account)

**Safety controls:** No close, settle or send tool for any model that reads outside documents; Outside documents are data; the model returns a structured flag with cited spans; A specialist confirms every referral

**Must-haves:** read-only identification; separate credentials for the referral write; specialist re-labeled eval sample; precision guardrail

**Red flags:** agent with case update scope reading outside letters; prompt instructions as the injection control; eval on historical labels alone

**Eval set:** 2,000 closed claims, with 300 re-labeled by specialists because history labels the misses as "no recovery". Graders: Specialist labels for recoverability; LLM judge for whether the cited evidence supports the flag.

**Judge calibration data:** 200 referral reasons labeled by 2 specialists. People agree 87% of the time; the judge agrees with them 83% (kappa 0.64). Of 40 items people failed, the judge passed 10 (25% false-pass). Not trusted for pass or fail on its own (25% false-pass). Use it to rank which flags specialists see first.

**Ship rule:** Precision of 60% or more at the volume specialists can absorb, measured by specialists.

**Ship question:** Prompt A flags 200 claims and specialists confirm 118. Prompt B flags a different 200 and specialists confirm 131. Ship B?

**A 4 answers:** Not yet. 59% against 65.5% is a 6.5-point gap with a standard error of about 4.8 points, so z is about 1.3. The flags are different claims, so this isn't paired. Score both prompts on the same 300 re-labeled claims and compare their disagreements.

**Cost inputs:** recoverability scan: 17,500 calls a month, 6,000 in and 300 out, mid model, batch. 210,000 claims a year is about 17,500 a month; batch pricing applies. Scanning only the 70,000 multi-vehicle claims would cut this to a third.

**Cost answer:** about $197 a month ($2,362 a year) on the game price sheet; input tokens (80% of the bill) dominate. Within 2x of this scores full marks.

**Executive explain-back:** CFO, Dennis Moore. Wants a dollar figure. Asks "How much more do we recover, and when?"

**A 4 says:** About $14M a year goes unrecovered because the cases never reach your team, not because letters are slow. We find them in the claims you already have, a specialist confirms each one, and the team sees the most valuable ones first because they're already full. Recoveries take 4 to 6 months to pay, so the first quarter shows new referrals and their expected value, and the second starts to show cash.

## Discovery path for a 4

Par: 5 questions, the path below. It finds every critical fact.

1. To Marcus: "Are there recoverable claims that never get referred to your team?" (F1)
2. To Joel: "Who has to review a demand before it goes out, and what rules apply in arbitration?" (F3)
3. To Anika: "What can the case API change, and what documents sit in a claim file?" (T1)
4. To Linda: "How did you estimate what automating letters would add?" (M1)
5. To Marcus: "Walk me through a specialist's week. Where do the hours go?" (F4)

**Common misses:**

- Spends questions on letter speed and quality (R1, R2) and never asks what doesn't reach the team, so F1 is missed.
- Asks Anika about data but never about what the case API can change, so T1 is missed.
- Finds F1 but not F4, so the design floods a team that's already full.

## Playtest notes

- Dec 16: Marcus's and Joel's reactions to a pitch gave away the 25-minute letter time and the 4-state review rule; they now only signal doubt.
- Dec 16: Anika's pitch reaction hinted that API scopes are broad; it now asks which endpoints instead.
- Dec 16: F4 and M1 both triggered on 'letters', and F3 and F6 both on deadlines; triggers are now split by topic (letter time vs the business case, arbitration rules vs the statute of limitations).
- Dec 16: Specialist hours didn't add up; F4 now gives about 12,000 referrals a year, which is about 29,000 hours for 18 people, so the team is full.
- Dec 16: A 200-claim random audit held only about 16 recoverable claims, too few to measure a miss rate; F5 now gives 70,000 multi-vehicle claims a year and the audit samples 400 of them.
- Dec 16: The first slice back-tested on random closed claims, where misses are rare; it now uses never-referred multi-vehicle claims (about 150 misses in 2,000).
- Dec 16: Added an F1 follow-up with the count (about 4,400 claims a year) so a player can size the workload.