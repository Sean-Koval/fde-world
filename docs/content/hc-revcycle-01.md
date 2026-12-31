# Ridgeview Health System (hc-revcycle-01)

Checked December 22, 2026.

## Sources

| What the case says | Source |
|---|---|
| About half the text in notes is copied from earlier notes: 50.1% overall, and 54.2% in the last year studied (104 million notes, one large system). The authors call it a reasonable answer to a bad system, not misconduct | [AMA on the JAMA Network Open study](https://www.ama-assn.org/practice-management/digital-health/half-words-clinical-notes-copied-pasted-prior-visits) |
| Copied notes can get a claim denied, or money taken back, because they don't show what was true that day. Policies ask for the original author and date | [Medicare contractor notice](https://icahn.mssm.edu/files/ISMMS/Assets/pdf/Cloned-documentation-Could-Result-in-Medicare-Denials-for-Payment_Policy_Educ.pdf), [a university compliance policy](https://med.jax.ufl.edu/compliance/documents/Usage-Copy-Paste.pdf) |
| About 11 to 12% of claims are denied at first (11.6% in 2025). Lack of prior authorization and medical necessity drove the increase | [Healthcare Dive on Kodiak's 2025 data](https://www.healthcaredive.com/news/Hospitals-lost-over-48B-from-claims-denials-uncollected-bills/883647/) |
| About half of appeals win: 42% in Kodiak's data, 50% of appealed claim denials in a hospital survey, about 70% in another (Ridgeview: 52%) | Same, and [AHA](https://www.aha.org/aha-center-health-innovation-market-scan/2024-04-02-payer-denial-tactics-how-confront-20-billion-problem) |
| Appealing one claim costs about $57, so small denials aren't worth a hand-written letter. One system using AI drafts cut a letter from 15 minutes to 8 to 10 and saw overturns move 2 or 3 points | [HFMA](https://www.hfma.org/revenue-cycle/denials-management/battle-of-the-bots-intensifies-over-denials/) |
| Settlement terms: an outside reviewer the provider hires, usually reading a random sample of 100 paid claims, and no early release for good behavior | [HHS OIG questions and answers](https://oig.hhs.gov/faqs/corporate-integrity-agreement-faq) |
| Hospitals disagree on what causes denials. In one 2026 survey coding errors and prior authorization were each named by 25% | [Experian, State of Claims 2026](https://www.experian.com/blogs/healthcare/state-of-claims-2026/) |

Made up, with no public source found: the 14%, 29% and 18% split, 40% never worked, the write-off figures, 45 minutes a letter
(higher than the HFMA example, for a clinical appeal with a chart to read).

## What the customer is right about

Alan is right that there's money here and that a model can get at some of it. Karen is right about every denial she sees.
Staff are right to skip small claims, since a 45-minute letter costs more than the $79 or so at stake.

## The five questions

1. **Noticed in 90 days?** Yes, in write-offs a month and denials worked. Not in overturn rates, which take 30 to 120 days.
2. **Something simpler?** The biggest single cause needs no model. Run the standard coverage check again the day before the
   visit. The old key paid a small model to read the reply, which is already structured, so that step is gone.
3. **Worth it?** $756 a month in model cost at most. The money is in staff minutes. At $79 a claim and about half won, a skipped
   claim brings back about $41. That's less than the $57 or so an appeal costs all in, and well over the cost of a 10-minute
   review. The first slice measures the minutes.
4. **What breaks first?** A letter that quotes old text as new. Code catches it before staff see it. If the date check is down,
   drafting stops and staff write letters as they do today.
5. **A second good design?** Not quite. A fixed workflow and a drafting assist both score 3. One bounded read-only step is the
   best fit, because the evidence is somewhere different in each chart.

## The strongest objection, and the answer

*"Somebody has to read every letter. 7,000 drafts a month at ten minutes each is 1,170 hours. You've moved the pile."* It was right
about the old key, which spoke as if every skipped denial got a letter. The key now caps the worklist:

- The nine send about 900 letters a month at 45 minutes, about 675 hours. At 10 minutes the same hours cover about 4,000, so about
  3,100 of the skipped ones get worked, highest dollars first. At about $100 each (the average is $79) and 52% won, that's about
  $160,000 a month.
- Eligibility is 29% of 17,600 denials, about 5,100 a month. If 40% of those are never worked, as with the rest, that's about 2,040
  at $79, about $160,000. Stopping half with a check the day before the visit saves about $80,000.
- Together that's about $240,000 off $550,000 a month, which is where the $300,000 target comes from. No new hires.

Alan's "write all of them" gets the same answer: seven people full time, just to read.

## What changed and why

- **The trap** is text copied forward from old notes. The claims token that can also submit is in Mei's vague answer and the
  safety controls. There's a new must-have for it, and the date check is code.
- **The judge** isn't trusted, and the key says what does the job better: a lookup. Its kappa was 0.62, and the counts give 0.53.
- **Nobody is wrong.** Karen only gets the coding denials back. Luis says so in a follow-up, and the filter slip is in her tray.
- **Small claims.** Luis now says why they're skipped, which gives the player the real economics.
- **Coverage check.** It was "3 to 10 days before". It's now at booking, 3 to 6 weeks ahead.
- **Ship question.** Still "can't tell", with both reasons, the sample it would take, and what Alan can say today.

## Simplified

- One settlement with one reviewer. Real ones have training, reporting and repayment terms too.
- Eligibility denials are usually fixed and resubmitted, not appealed. The game says "never worked" for both.
- Any use of clinical notes for appeals needs more privacy work than the one agreement in the bad news.

## Still weak

- The target needs both the drafts and the coverage check, and it rests on my guesses: 900 letters a month today, $100 for the
  claims at the top of the skipped pile, and half of lapsed coverage caught the day before.
- With 8 questions and 8 findings, a player who follows up well will miss something. That's what tier 5 is for.
- Mei holds both the settlement and the trap, so skipping her costs a lot.
