# Harborview Bank, card disputes (fs-dispute-01)

GM only: this page talks about the answers.

## What the customer is right about

- Disputes cost too much, and the wait is what customers complain about.
- Fraud is most of the money the bank loses on disputes. Teresa is wrong about cases, not about dollars.
- Talking to the customer straight away is the right instinct. The one-box web form is where most second rounds start.
- The COO's "easy ones" can be settled faster, by a written rule with a dollar limit that compliance owns. That needs no model.

## Sources

| Claim in the case | Source | Note |
|---|---|---|
| Debit cards: 10 business days, then provisional credit, then 45 days, 90 for point-of-sale debit | [Regulation E, 1005.11](https://www.consumerfinance.gov/rules-policy/regulations/1005/11/) | New accounts get 20 business days. Left out for length. Paragraph (d)(2) is behind Ruth's line on taking a credit back: a notice, and five business days of honoring the customer's payments. |
| Credit cards: a different rule, two billing cycles and 90 days at most. An order that never arrives is a billing error there | [Regulation Z, 1026.13](https://www.consumerfinance.gov/rules-policy/regulations/1026/2026-01-01/13/) | The bank also has 30 days to acknowledge. Left out. |
| On debit cards, a quarrel over goods is generally not a Regulation E error, so running every debit dispute on that clock is the bank's own policy | [Consumer Compliance Outlook, 2016](https://www.consumercomplianceoutlook.org/articles/2016/first-issue-2016/credit-and-debit-card-issuers-obligations-when-consumers-dispute-transactions-with-merchants) | The old text said regulation required it for all debit disputes. Fixed: Ruth now says which part is rule and which is policy. |
| A bank can't make the customer go to the merchant first; missed provisional credit is a common finding | [Consumer Compliance Outlook, 2025](https://www.consumercomplianceoutlook.org/articles/2025/third-issue-2025/error-resolution-under-regulation-e-examiner-insights-and-common-violations) | Regulation Z's commentary says the same for credit cards. |
| The network does want to know whether the customer tried the merchant, and when the item was due | [Reason code 13.1 summary](https://chargebacks911.com/chargeback-reason-codes/visa/13-1-merchandise-services-not-received/) | A vendor's summary of network rules, not the rulebook. This is the tension in shift S2. |
| Issuers often lack the information to decide; few customers contact the merchant first | [Mastercard and Javelin white paper, 2026](https://www.mastercard.com/content/dam/mccom/shared/news-and-trends/insights/2026/2026-javelin-chargebacks-white/2026%20Chargebacks%20Javelin%20White%20Paper.pdf) | Its charts could not be read, so the 58/34/8 mix and the 40% are invented. |
| The 2026 model risk guidance leaves generative AI out of scope | [OCC Bulletin 2026-13](https://www.occ.gov/news-issuances/bulletins/2026/bulletin-2026-13.html) | Behind Ruth's go-live line. |

Simplified: one unnamed card network, two rounds instead of the full pre-arbitration path, no small-balance write-off rule.

## The five questions

1. **Would they notice in 90 days?** Yes. Second rounds are counted from case events, and halving them moves the 31-day median they already report.
2. **Is there a simpler version?** Yes, and it goes first: the right questions on the web form for the two commonest reasons. A rule, no model. The model checks free text and uploads, and does the hunting.
3. **Is it worth it?** About $1,800 a month in the game's prices, against about 680 analyst hours a month if second rounds halve (1,624 cases at 25 minutes).
4. **What breaks first?** The completeness check asks for something needless and customers give up. Needless requests are in the exit bar, and the disputes team holds the off switch.
5. **A second good design?** A fixed workflow with no agent step scores 3. It gets the form and the check right and leaves the hunt to analysts.

## What changed

- Teresa's belief now has a reason: she read a share of dollars as a share of cases. A second question gets her to find it herself.
- The evidence hunt differs case by case, so one bounded agent step has earned its place.
- Target moved from 10% to 20%. Customers don't always have what they're asked for.
- The ship question is a cheaper model within a margin agreed beforehand (0.5 points worse, interval from 2.2 worse to 1.2 better, limit 3). The tempting mistake is "no significant difference, so we can't say".
- The judge is good enough to use with a weekly sample (2 of 40 passed, interval 1% to 17%, kappa 0.80).
- The second option in the slipped-date note now has a cost that belongs to this case: new cases haven't had time to come back.

## Second read

- **Strongest objection on the trap:** "It's only a provisional credit. If the bot is wrong, reverse it." It's the first thing a hostile
  engineer would say, and nobody in the case had an answer. Lukas now says it himself, and Ruth's second answer says what a reversal costs.
- Andre is plain and patient, Ruth is careful and literal. Teresa and Lukas keep their manner with fewer jokes.

## Still weak

- The dispute mix is plausible, not sourced.
- The curveball's freeze on account writes still mostly confirms a plan that never had them.
- The saving in the ship question is small. That's true to the game's prices, but a real switch would also be about speed.
