# hc-refill-01, Brightwater Family Clinics

## Checked against the world

| What the case says | Source | What it supports |
|---|---|---|
| 46% of messages are refill requests | [Table 4, PMC7651909](https://pmc.ncbi.nlm.nih.gov/articles/PMC7651909/table/ocx021-T4) | Medication renewals were 47.2% of patient-initiated portal messages (446 of 945), the largest group |
| About 2% describe red-flag symptoms and can wait days | [North et al., PMC3822104](https://pmc.ncbi.nlm.nih.gov/articles/PMC3822104) | About 3.5% of a sample held high-risk symptoms; a small share waited 24 to 48 hours or more. Our clinic is slower than that study's |
| Nurses read everything first | [AAFP, managing patient messages](https://www.aafp.org/pubs/fpm/issues/2023/0700/patient-messages.html) | RNs read first, refills go to a nursing pool, symptom messages to an RN-only pool |
| Rules for who answers what; urgent ones get an immediate response | [Annals of Family Medicine](https://www.annfammed.org/content/rules-save-time-and-lives-building-safe-workflows-shared-medical-messaging) | Written rules, red flags first, start with some inboxes and then widen |
| A standing protocol with a drug list, last visit and labs | [UCSF standing order](https://cepc.ucsf.edu/sites/cepc.ucsf.edu/files/Standing%20Order%20-%20Med%20Refill.pdf), [AAFP refill protocols](https://www.aafp.org/pubs/fpm/issues/2018/0500/p13.html) | Nurses refill listed drugs if the patient was seen within 12 months and labs aren't due; controlled drugs go to the prescriber |
| About 6 minutes a refill | [Hurley-Kim et al., PMC10123919](https://pmc.ncbi.nlm.nih.gov/articles/PMC10123919) | Pharmacists handled about 10 requests an hour. Visits due and labs due were the most common interventions |
| Rules do most of the refill check | [Healthcare IT News](https://www.healthcareitnews.com/news/medical-group-cuts-prescription-refill-requests-going-clinicians-80), [CHCF evaluation](https://www.chcf.org/wp-content/uploads/2019/04/LessonsLearnedImplementingCharlieEvaluation.pdf) | Rules engines sort requests into in or out of protocol. One group cut requests reaching clinicians by 80%, with no language model |
| A model should read for red flags, not only a phrase list | [Mass General Brigham study](https://www.eurekalert.org/news-releases/1154289), [Liu et al., PMC12089757](https://pmc.ncbi.nlm.nih.gov/articles/PMC12089757/) | An older text method missed 74 of 134 urgent messages, while the better models caught 97% or more. The best cleared only about 73% of routine messages, so the size of the urgent queue matters |
| Reading the EHR is easy, writing orders isn't | [ONC g(10) guide](https://onc-healthit.github.io/api-resource-guide/g10-criterion), [EHR API matrix](https://nirmitee.io/resources/ehr-api-access-matrix/) | Certified APIs cover reads; only some EHRs document medication-order writes |

**Where the game simplifies.** Under a real standing order a nurse can often approve a listed refill with no signature on
each one. State law and house policy vary. Here every prescription is still signed, and Kevin says that's the clinics' own
rule. The six months for a write integration is invented; vendors don't publish one figure. Most real refill requests
also arrive from pharmacies, which the case leaves out.

## What the customer is right about

The inbox is the pressure, it does need work taken off nurses, and refills are the biggest pile. They are wrong only
about the channel: nobody here needs a chat.

## The five questions

1. **Noticed in 90 days?** Yes. Days to a signed refill, and minutes until a red flag is read. Both come from timestamps they have.
2. **Something simpler?** Most of it. The protocol becomes rules, the portal's refill form moves to the front page, and
   prescribers sign at lunch as well as at six. The model does one thing: read free text for red flags and list the asks.
3. **Cost to run, review and own?** About $148 a month for the model. The real cost is the urgent queue, held under 8% of
   messages (about 7 a day per clinic), and Kevin's team has no engineers.
4. **What breaks first?** The screen misses a symptom written inside a refill, or flags so many that nurses stop looking.
   Nurses still read everything, so turning it off returns them to today.
5. **A second good design?** Letting nurses release protocol refills without a signature. It needs no software and may beat
   everything else, but it is Hannah's rule to change. The key names it under deferred.

## What changed and why

- Both people have their own voice, lines and asides. Grace counts by hand; Kevin hides behind dashboards.
- New follow-ups: where the 3.5 days go (waiting, not work) and the refill form nobody finds.
- The refill packet no longer uses a model. One mid-model call reads each message; the bill went from $257 to $148.
- The ship question now turns on a weak slice hidden by a good total: 36 of 40 inside refills, 146 of 150 overall.
- Judge figures recomputed: 200 items, 40 fails, 5 passed, 17 good ones failed gives 89% agreement and kappa 0.69. The old
  0.84 and 0.62 couldn't both be true. It now grades the nurse's one-line summary, since patient messages are templates.
- The executive answer no longer promises that nothing is missed.

## Still weak

- The model's false alarms are capped in the plan. Only Tova, on the floor, says why (an old alert went off all day and people
  stopped looking).
- The refill form is only found by asking about it, or by looking at the kiosk.
- Grace now says a nurse is on call for nights and weekends and only gets phone calls. Whether that nurse has time for the inbox is
  still open.
