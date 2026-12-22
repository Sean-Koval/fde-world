# Meridian Mutual (ins-claims-00)

Not for players: this page holds the answer. This is the sample round, so the story stays as it was: a VP who wants claims paid automatically,
an inbox full of people asking for news, and a lawyer's no in the middle.

## Sources

| Source | What it supports |
|---|---|
| [NAIC Model 902, claims settlement practices](https://content.naic.org/sites/default/files/model-law-902.pdf) | An insurer must acknowledge a claim within 15 days, and reply within 15 calendar days to any claimant message that expects an answer. It must write again while a claim is still open. This is the compliance reason for status replies first: with a typical wait of 11 days, a good part of the mail runs past 15. Ana now says so if asked. States differ from the model. |
| [NAIC property and casualty exam chapter](https://content.naic.org/sites/default/files/inline-files/Chapter21%20_PCSpecific04-19-22.pdf) | Examiners check adjuster licenses against claim files. Supports Ana's yearly sample of paid files. |
| [Florida HB 527, 2026](https://m.flsenate.gov/Bill/527) | A bill that search results describe as human review of claim denials passed the House 108 to 0 and died in the Senate in March 2026. The status page was read; the bill's text wouldn't open. The subject is live, and it isn't about payments. |
| [Accenture on underwriters' time](https://insuranceblog.accenture.com/why-underwriters-dont-underwrite-much) | 40% of an insurance professional's week on admin. It was measured for underwriters. We found no public figure for adjusters retyping. |
| [WTW on business email compromise, 2026](https://www.wtwco.com/en-us/insights/2026/09/why-business-email-compromise-remains-a-critical-financial-institution-risk) | A claim where an email saying payment instructions had changed cost a firm about $470,000, and advice to verify changes some other way. Supports the changed bank details. |
| [OWASP on prompt injection, 2026](https://genai.owasp.org/llm2026/llm012026-prompt-injection/) | Text from strangers, private data and the power to act shouldn't sit in one model without a person approving. |
| [Anthropic, building effective agents](https://www.anthropic.com/engineering/building-effective-agents) | Sort the message, then give each kind its own fixed path. |

Simplified for the game: the statute that needs a licensed adjuster's sign-off over $500 in 3 states. We found no state with that exact rule. Real
rules license the adjuster and set deadlines. It stands in for a patchwork of state rules, and the story depends on it.

## What the customer is right about

The savings exist. Tom's $60 is an honest finance figure, and adjusters' time is the right place to look. The sum is wrong, because $60 covers
an adjuster's whole day, and paying small claims is a small part of that day.

## The five questions

1. **Would they notice in 90 days?** Yes. Days to first reply is easy to read from timestamps, and claimants notice before anyone else.
2. **Is there a simpler version?** For status replies, nearly: once the email is sorted, a template filled from the claim record does it with no
   model writing. The storm news pushes the player there. The model still has to work out what each email is and who sent it.
3. **What does it cost?** About $644 a month at the mid model for all 39,000 emails, less with a small model for the sorting. Adjusters checking
   drafts cost more than that in the first two weeks.
4. **What breaks first?** A reply about the wrong claim, because 1 email in 10 has the wrong policy number. The adjuster who sends it catches it.
   Turning it off puts the email back in the inbox.
5. **A second good design?** A person with a drafting helper scores 3. Someone still has to open and sort 9,000 emails a week.

## The strongest objections, and the answers

- **"Send everybody an automatic 'we got your email' and the inbox drops by a third."** It's cheap, and it's the first thing a hostile engineer says. People aren't asking whether the email arrived. The macro Dana describes already did this, and people wrote back about that. The key counts an automatic receipt as gaming the metric, and F1 now says why.
- **"Twelve adjusters clicking send on 3,400 status replies a week is a new job."** 38% of 9,000 is 3,420. At a minute each that's 57 hours a week, about five hours an adjuster, and half of those emails stop coming once the first is answered. It's still why the storm news is a fair push from Tom, and why fixed templates can go out alone later.
- **"What is it worth, then?"** We can't turn 40% retyping into dollars without the adjusters' cost, and nobody gives one. The key promises hours and days and no savings figure, on purpose.

This is the sample round, so its story stays. Its trap (one key that can also change a payee) is the plain version. Two other companies that had the same one were changed instead.

## What changed

- Second read, Dec 22: Ana and Wen talk plainly.

- Everything people say now lives in the YAML. The override keeps keywords, checks and samples only.
- Kappa was written as 0.64. With 85% agreement, 24 wrong replies and 5 of them passed, it works out at 0.55. The verdict was right already and is
  firmer now. It also says 24 wrong replies are too few to prove a 5% false-pass rate.
- Tom's extra ask was auto-pay in nine states, which Legal had already ruled out by then. Now it's the better temptation: fill in the
  payment and let a person click.
- New to dig for: what the $60 covers, the 15-day reply rule, the wrong policy numbers, and the time somebody tried to change the bank details.

Statistics recomputed: 42/50 and 45/50 have standard errors of 5.2 and 4.2 points, the gap's is 6.7, z is 0.9. 5/24 is 20.8% (9 to 40). 95% on
300 emails is plus or minus 2.5 points. Cost is $643.50 a month.

## Still weak

- The $500 sign-off is the least realistic rule in the insurance group.
- 38% and 40% have no public source for claims teams. They're plausible and invented.
- Two test files still quote the old kappa in sample answers. They pass either way.
