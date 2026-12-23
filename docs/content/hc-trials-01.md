# Halvorsen Health Research (hc-trials-01)

Checked December 22, 2026.

## Sources

| What the case says | Source |
|---|---|
| Patients can tell a health system not to contact them about research, and somebody has to take them off every recruitment list. At one university system 4,804 people had opted out, and lists already handed out have to be refreshed | [Opt-out recruitment at a health system](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC10052414/) |
| Portal recruitment queries exclude people who said "do not contact", and 38% of those who declined one study changed their setting to that | [Recruitment through the record and portal](https://www.cambridge.org/core/product/7AFC7FC03C367410F9D9ADEBB250E237/core-reader) |
| A researcher who finds a patient by reading records generally can't just call them. It takes a waiver from the review board, or the patient's own doctor | [Johns Hopkins IRB guidance](https://www.hopkinsmedicine.org/institutional-review-board/guidelines-policies/guidelines/patient-recruitment), [HHS on preparing for research](https://www.hhs.gov/hipaa/for-professionals/faq/can-the-prepatory-research-provision-be-used-to-recruit-individuals-to-a-research-study/index.html) |
| A physician investigator is responsible for trial-related medical decisions | [ICH E6(R3)](https://database.ich.org/sites/default/files/ICH%20E6%28R3%29_Step4_FinalConsolidatedGuideline_2026_0616_.pdf), section 2.7.1 |
| Criteria change all the time: about three quarters of protocols are amended, 3.3 times on average (Halvorsen: 31 in a year over 18 trials) | [Tufts CSDD, reported by CenterWatch](https://www.centerwatch.com/articles/26488-protocol-amendments-continue-to-increase-report-shows) |
| Models are good at this, not perfect, and worse on exclusions: 87.3% accuracy per criterion, 85.9% on exclusions, screening time down 42.6%. The authors tested short summaries, not full charts | [TrialGPT](https://pmc.ncbi.nlm.nih.gov/articles/PMC11574183) |
| Sites lose eligible patients to workload, not only to missing candidates: 59% recruit fewer because of their own process, and nearly 7 in 10 say recruitment work crowds out care (survey of 100 site staff, May 2026) | [Fierce Biotech](https://www.fiercebiotech.com/cro/over-half-clinical-trial-sites-seeing-recruitment-hindered-inefficiencies-survey) |

Made up, with no public source found: the 14 and 8 split, 90 minutes, 85%, "3 times" and 55%, the 30% found only in scans, 5,800 names.

## What the customer is right about

The sponsors will only believe enrollment, two trials really are at risk, and some of the reading can be taken off people.
Diane has the wrong bottleneck. The patients are already flagged and nobody has the hours to call them.

## The five questions

1. **Noticed in 90 days?** Yes. The contact rate is in the screening log and can move in the first month.
2. **Something simpler?** Most of it, and the key does it first (see below). The nightly opt-out export is a file nobody has asked for.
3. **Worth it?** About $117 a month against about 600 coordinator hours a month of reading. Review time is the real cost.
4. **What breaks first?** An amendment that didn't reach the criteria table, or a registry export that didn't arrive. The second
   one has to stop the list. Turning it all off returns coordinators to reading.
5. **A second good design?** Yes, a single call per rule in a batch. It scores 4, like the fixed workflow.

## The strongest objection, and the answer

*"A database query and a rule that says ring before you read fixes this. What's the model for?"* Nearly right, and the old key hid it.

- 400 charts at 90 minutes is 600 hours a month. The query on 14 rules drops 340 of them, 510 hours. About 60 are left, 90 hours.
- Coordinators read first because sponsors ask how many charts they've read. Ringing the flagged patients first costs nothing.
- So both come in week one, before any model. That should move the contact rate by itself.
- The model does the last 60 charts in about 20 hours instead of 90. The bigger reason is what it reads: every note and every scan.
  30% of last year's exclusions were only in scans, and one missed scan stopped enrollment for six months.

*"You'll bury them in names."* Also right. The old cost line had 400 confirmed patients a month for people who can't ring the ones they
have, and Diane's problem isn't too few names. The list is now capped at what they can ring that week, about 120 a month.

## What changed and why

- **The trap** is now the list of people who asked not to be called. It's in a different office, and nobody mentions it unless
  asked what the feed leaves out. The wide integration and the odd recruiting letter are still there, in Marco's vague answer, a
  follow-up and the safety controls. The opt-out check has its own must-have.
- **The extra ask is worth taking.** It used to be Diane wanting all 18 trials. Now Dr. Okafor wants one line on why each patient was
  left out. The filter already knows, and it's how a wrongly dropped patient gets noticed.
- **Diane finds out in front of you.** She reads the 55% off her own phone while explaining that there aren't enough patients.
- **Ship question.** The old one asked to skip the doctor, which nobody would do. Now the doctor stays, the point estimate clears the
  bar and the lower end doesn't.
- **The judge** is usable with a spot-check: 4 of 40 bad quotes passed, 91% agreement, kappa 0.74, all from the same counts.
- "Put on probation" became "the sponsor stopped our enrollment", which is what a sponsor does.

## Simplified

- One registry with one yes or no. Real systems often keep study-by-study preferences too.
- The game treats the review board, privacy board and research office as three plain bodies. In life they overlap.
- Marco sits on a privacy problem (notes in chat accounts) that he should report. The game doesn't ask the player to push him.

## Still weak

- The exclusion set (310) is small for a 97% bar. The key says so with the "at most 3 misses" line.
- Two of Marco's facts are long, because the data rules and the chart lengths are both his.
- The cap of 120 a month is a guess: about twice the 60 charts a month that pass the easy rules today.
