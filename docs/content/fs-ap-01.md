# fs-ap-01, Tessellate Industrial

## Checked against the world

| What the case says | Source | What it supports |
|---|---|---|
| A spoofed supplier email, and a call-back on the number already on file | [AFP 2026 fraud survey highlights](https://www.truist.com/content/dam/truist-bank/us/en/documents/info/cci/2026-afp-payments-fraud-control-survey-report-key-highlights.pdf) | 76% of firms saw attempted or actual payments fraud and 74% saw business email compromise. 94% call the payee back on a number from their own records |
| 18 days to approve; exceptions of 8% | [2026 AP benchmarks](https://www.quadient.com/en-us/blog/ap-automation-benchmark-2026) | About 17 days for typical teams and 3 for the best; an average exception rate of 14% |
| Low capture of early-payment discounts, and a target of 80% | [AFP on early-payment discounts](https://www.financialprofessionals.org/training-resources/resources/articles/Details/when-does-it-pay-to-take-an-early-payment-discount) | Manual teams capture 20% to 40% of discounts on offer, automated ones often over 80%. A 2/10 net 30 discount is worth roughly 37% a year |
| Small freight and tax differences can clear by a rule in the ERP | [ERP help on small differences](https://help.sap.com/saphelp_470/helpdata/en/47/60f8c749f011d1894c0000e829fbbd/content.htm), [ERP training on tolerances](https://learning.sap.com/courses/invoice-verification-in-sap-s-4hana/handling-of-variances-without-reference-to-an-item) | A common ERP posts differences inside a set limit by itself, with limits per company or supplier. It has quirks when tax is calculated by the system, so test tax lines separately |
| Whoever enters an invoice can't approve it | [Segregation of duties in AP](https://ramp.com/blog/segregation-of-duties-in-accounts-payable) | Entry, approval, payment and vendor set-up are kept in separate hands, and auditors look for it |

**Where the game simplifies.** Discounts are all 2% in 10 days, and dollars are spread evenly. Whether a policy rule counts
as approval is the auditors' call; here the Controller signs it in advance. The typing service's 40 cents is invented. Real
teams would also ask whether the purchase order itself should carry a freight line.

## What the customer is right about

Greg is right that 18 days is too long, that clerks do work nobody needs, and that a machine should do some of it. He is
wrong about how much of the team that frees, and about letting it pay.

## The five questions

1. **Noticed in 90 days?** Yes. Discount dollars captured, from a report Sofia already runs, and the clerks' own tally sheet.
2. **Something simpler?** Nearly all of it. A tolerance setting, a reminder email by discount date and a second payment run
   get the 198 hours and most of the money with no model.
3. **Cost, and is it worth it?** About $140 a month for the model, against a typing service at $2,880. The prize is about
   $36,000 a year of the $48,000 missed, plus 198 clerk hours a month. Worth doing as a few weeks of work, not as a program.
   The smallest version is the rule and the reminders. The PDF reader has to earn its place in the shadow run.
4. **What breaks first?** The tolerance is set too loose and small overcharges slip by, or reminders chase the wrong
   approver. Sofia sees the first in her pack. Both are settings and can be turned off the same day.
5. **A second good design?** Leave typing where it is and build only the rule, the reminders and the second run. The key
   accepts that: it is what the trade with Greg produces.

## Second read

- **Strongest objection:** "A tolerance setting and an email reminder do the work. Why is there a PDF reader at all?" It nearly
  wins. The answer is the typing bill, $2,880 a month or about $34,600 a year, nearly as much as the discounts. So the reader is a
  two-week test beside the typists, and it's the part that comes out when Greg asks for something else.
- **Second objection:** 198 and 480 hours leave about 1,080 of the team's 1,760 unexplained. Dwayne now says nobody has timed the
  inbox or month end, and the key puts timing it in week 1.
- **The trap.** Bank changes are in the ask itself, so anyone could guess them. Priya now adds the spring email that only wanted a
  new phone number, which would have sent the call-back to the fraudster.
- **Tolerance.** A supplier could learn to add $49 of freight to everything. There's a guardrail for it, by supplier.
- **Voices.** Sofia is precise and plain, Priya is direct and worried. Greg and Dwayne keep their manner with fewer jokes.

## What changed and why

- Four voices. Greg won't give a number, Sofia won't give one without a source, Dwayne talks about particular invoices,
  Priya asks what connects to what.
- The question a senior engineer would raise, "is this worth building", now has the facts it needs: the typing service (F4)
  and where the 18 days go (F5). The executive answer says out loud that it's small.
- The extra ask is a true trade. Reminders go in, PDF reading comes out, and Greg chooses.
- Follow-ups on F1, F2a and F2b went, to fit eight questions. The tally sheet and the call-back phone are on the floor.
- The target is 80%, not 90%, and the promise is $36,000. Before, the answer promised all $48,000.
- Judge kappa corrected to 0.78. At 92% agreement with 120 fails in 600, 0.81 isn't possible.
- The ship question now asks what Greg would ask, whether a better reader can skip the check.

## Still weak

- Nobody says what a clerk hour costs. The key assumes $35, so the 198 hours are about $83,000 a year of time. A strong player
  should state a figure of their own.
- Eight questions is tight for nine findings. A player who skips Dwayne misses two of the four critical facts and the reason the two numbers differ.
- The second payment run arrives only with the design news, though it decides whether the target is reachable.
