# Northfield Commercial (ins-uw-01)

Not for players: this page holds the answer.

## Sources

| Source | What it supports |
|---|---|
| [Accenture and The Institutes, why underwriters don't underwrite much](https://insuranceblog.accenture.com/why-underwriters-dont-underwrite-much) | Underwriters spend about 40% of their time on admin and name redundant inputs as a main obstacle. Our 30% for retyping alone is invented but fits inside it. |
| [Independent Agents Report Card 2024](https://www.insurancejournal.com/research/app/uploads/2024/06/The-Independent-Agents-Report-Card-2024-Carrier-Experience-Survey.pdf) | Response time decides which carrier an agent uses for 64%, and is a top reason to stop using one for 63%. Underwriting is the slowest answer they wait for. |
| [Ivans survey, 2026](https://www.insurancebusinessmag.com/us/news/breaking-news/submission-friction-now-beats-price-in-where-agents-place-business-ivans-finds-587645.aspx) | 90% of agents have cut business with a carrier over submission friction, and about half of commercial agencies still send by email. |
| [Insurance Times on insurer capacity](https://www.insurancetimes.co.uk/analysis/insurer-operational-capacity-is-limiting-quoting-but-ai-offers-an-infinite-ability-to-scale/1459700.article) | About 1 in 9 submissions goes unquoted for lack of capacity even though the insurer wants the business. Ours is 10% (600 of 6,000), inside a much larger silent pile. |
| [QuoteSweep on declines](https://www.quotesweep.com/blog/why-commercial-submissions-go-unquoted) | Practitioners guess that a quarter to a third of submissions end in an appetite decline, mostly on class, state or revenue, which a rule can check. A vendor's blog, so weak evidence. Our 40% is on the high side, and the story gives the reason: two classes were dropped and nobody told the brokers. |
| [Insurance Business on submission intake, 2026](https://www.insurancebusinessmag.com/us/news/technology/submission-intake-is-insurance-transformations-biggest-headache-598845.aspx) | Intake came up more than any other problem in about 150 interviews with carriers, managing agents and wholesalers. Checking whether a submission is already in the house ("clearance") is a real step, about 20 minutes by hand at one firm. |
| [Casualty Actuarial Society, the new business paradox](https://ar.casact.org/back-of-the-envelope-bad-plus-worse-equals-better-the-insurance-new-business-paradox/) | New business runs a worse loss ratio than renewals (a worked example has 85.6% against 70%). Supports the direction of Diane's 71% against 58%. |
| [Independent agents' association note on the winner's curse](https://www.independentagent.com/vu/Insurance/Commercial-Lines/Miscellaneous/BoggsWinnersCurse.aspx) | Only that the winner's curse is a known problem in commercial insurance. The full text is for members. That the quickest buyers are often underpriced is standard pricing theory, not a figure we can cite. |
| [IRMI on reinsurance underwriting clauses](https://www.irmi.com/articles/expert-commentary/underwriting-and-claims-clauses-in-reinsurance-agreements) | A reinsurer can require its own approval of some risks or limit cover to agreed guidelines, and an insurer can't assume it will accept a change. Supports the sign-off news and "the reinsurer has to be told". |
| [NAIC on its AI model bulletin](https://content.naic.org/article/naic-members-approve-model-bulletin-use-ai-insurers) | Insurers are expected to keep a written AI program and produce documents on request. Supports keeping a record of the data used. |
| [OWASP on prompt injection, 2026](https://genai.owasp.org/llm2026/llm012026-prompt-injection/) | No reliable prevention inside the model, so check output against a schema, keep keys in code, give least privilege, and confirm anything that can't be undone. |

Invented on purpose: the $5M line, every figure about Northfield, all names.

## What the customer is right about

The ask. Work the best ones first, and answer sooner. Diane also suspects that the floor's idea of "best" is wrong. The
person with it wrong is Walt Brandt, a senior underwriter whose rule everybody follows.

## The five questions

1. **Would they notice in 90 days?** Yes. The share answered within 48 hours is already a public number. Same-day declines on
   2,400 submissions plus 60% of the other 3,600 is about 76%, so the target is 75% in a quarter, not 90%.
2. **Is there a simpler version?** For a third of the volume, yes. About 2,000 of 6,000 are restaurants and contractors, and a
   table of class codes settles them. Telling brokers those classes are closed costs one email. The points rule for the order is
   arithmetic. The model reads PDFs and the 400 odd ones.
3. **What does it cost?** About $286 a month in model calls, $358 at 7,500 submissions. The real cost is an hour or two a week of
   an underwriter reading a sample.
4. **What breaks first?** The insured value, misread by a digit, skips a senior sign-off. Raj's floor would see it, if the value is
   shown beside the page it came from. Off switch: the sort goes back to arrival order, and nothing else depends on it.
5. **A second good design?** A workflow with one bounded lookup step scores 3. It isn't needed. Nothing else is close.

## What changed

- The likely-to-bind rule belongs to Walt. Diane has pulled the losses herself and has the figure (71% against 58%).
- New facts to dig for: 600 of the 1,800 unanswered were wanted, the same business comes in twice, brokers can't tell whether an email
  arrived, and nobody told brokers about the closed classes.
- Raj's extra ask is a receipt with a promised time. Taking it is right, as long as it isn't counted as an answer.
- Ship question: an average under the bar hides one job that's ready and one that isn't.
- The judge now checks 300 notes with 88 bad ones, so it has earned the gate, for wording only.
- Loss ratio takes a year or more to show, so the guardrail has an early sign beside it.

The month adds up: 2,100 quoted, 2,100 declined, 1,800 unanswered. Of the 2,400 out of appetite, 1,200 get a no and 1,200 get silence.
Statistics recomputed: 466/500 is 93.2% (90.6 to 95.1), 218/220 is 99.1% (96.7 to 99.8), 248/280 is 88.6% (84.3 to 91.8), 2/88 is
2.3% (0.6 to 7.9), kappa 0.84 at 93% agreement.

## Second read

- **Strongest objection:** "Raj loses 30% of the week to typing. Fill in the rating engine first and the ranking can use a real
  price." With only "the key can bind" in the way, a careful engineer could answer that they'd never call bind. Olga now says that
  pricing a policy emails the broker a quote the firm honors for 30 days (house practice, invented; 30 days is a common life for a
  quote). So filling it in early sends offers nobody has read.
- The trap can no longer be guessed from "one key does too much" alone.
- Diane is serious and brisk, Olga is exact and polite. Raj and Chris keep their manner with fewer jokes.

## Still weak

- The 40% has only soft support in public sources.
- The first slice stays in shadow, so brokers feel nothing for two weeks unless the player takes the receipt.
- The sample answer the game builds says "the belief behind the ask is wrong", which isn't true here. See the code note in the hand-over.
