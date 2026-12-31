# lg-customs-01, Ostrander Customs Brokerage

## Sources and what each supports

| Source | Supports |
|---|---|
| [Customs ruling HQ H350722, January 2026](https://rulings.cbp.gov/api/getdoc/hq/2026/H350722.pdf) | Classifying goods beyond six digits for a real entry is customs business. A tool isn't a "person", so the decision has to be made by a licensed broker, whatever proposes it (F2, the executive's question, the deferred list). |
| [19 CFR part 111](https://www.ecfr.gov/current/title-19/chapter-I/part-111) | 111.28 responsible supervision and control. 111.23 records kept five years (S2). 111.24 client records are confidential (F3). 111.39 a broker who learns of an error has to advise the client. |
| [Forms 28 and 29 explained](https://gofreight.com/blog/cbp-form-28-and-29) | Customs questions or changes a code by a request for information or a notice of action, on paper or PDF, with 20 or 30 days to answer. Nothing in that process touches a broker's own parts list (T1). |
| [American Journal of Transportation on CF-28 and CF-29](https://www.ajot.com/insights/full/top-5-mistakes-that-result-in-a-cf28-or-cf29-from-cbp) | Customs can look back up to five years for the same mistake on other entries, which is why re-filing a changed code is worse than the first error (T1). |
| [Section 232 metals guide, June 2026](https://www.greenworldwide.com/wp-content/uploads/2026/10/Updated-Section-232-Metals-Reference-Guide-V3.0-UPDATED-6.8.26.pdf) | Steel mountings and many metal furniture parts carry an extra tariff, and coverage depends on the exact code (F2). |
| [19 CFR 141.86](https://www.ecfr.gov/current/title-19/chapter-I/part-141/subpart-F/section-141.86) | An invoice must describe the goods in detail. "PARTS" doesn't (F1). |
| [Tariff schedule changes for January 1, 2027](https://www.usitc.gov/tariff_affairs/documents/list_of_committee_changes_for_january_1_2027.pdf) | Codes really are split and renumbered on January 1 (S1). |
| [ATLAS benchmark](https://arxiv.org/abs/2509.18400) | The best model in that paper got 40% of codes right at 10 digits and 57.5% at 6. Models propose, people approve. |

Invented, with no public figure behind them: the time study, 41% and 27% on printed codes, 38 stale codes on 1,100 lines, the brokerage's own 4.1% error rate, the battery and motor notice.

## What the customer is right about

Her people are drowning, reading invoices is a fair job for a model, and the biggest client may leave. Gwen is wrong about where the hours go, and her own time study says so. Rafael's request is right as he makes it: a broker wants to see how a part was treated last time. It's only safe with what customs said about it shown alongside.

## The five questions

1. **Noticed in 90 days?** Yes. Days from papers to filing, for the one importer whose contract is up, and port storage bills.
2. **Simpler version?** For 39 of 40 lines, a lookup. A better form for importers was tried and came back "see invoice". The model does what's left: spotting the missing fact, drafting the question, proposing codes.
3. **Cost?** About $507 a month. Review costs far more: 4,000 approvals a month across three brokers, about 60 a day each. The prize is the chasing (52% of 11 people's hours), the retyping (26%) and a large client.
4. **What breaks first?** A code that was right last year and isn't now. The monthly blind re-check finds it, slowly, so the notices and the schedule have to be matched every night. Proposals can be switched off and the team codes by hand as today.
5. **Second good design?** Yes. A bounded step that searches public rulings with read-only tools scores the same as a fixed workflow.

## The strongest objections, and the answers

- **"Your model writes the email faster. My importer still answers on Thursday."** This one nearly won. 2.3 of the 4.6 days are spent waiting for a reply, so a quicker draft alone can't reach 2 days. Mei-Lin now says what the rest is: a line sits a day before anybody opens it, and half the time the first answer is no use and they ask again. Asking the same morning, with the choices spelled out (steel or aluminum, part or tool), removes the first and most of the second.
- **"Published models get about 40% right at 10 digits, so your proposals are a chore to correct."** True, and the exit rule no longer asks a model for 4.1%. It tests the codes brokers approve with the tool in view. If proposals don't save a broker any time, they go and the questions stay. That still leaves the chasing (52% of the hours) and the retyping (26%).
- **"5.4% against 4.1% is close to a tie."** It is (the interval starts at 4.3%). But 4.1% is the team's rate on all new parts and these were the lines the model was surest of. A tie on the easy ones is a loss, and a broker has to approve new codes anyway.

## What changed and why

- **Second read, Dec 22.** F1's follow-up, the exit rule and the ship rule, as above. Desmond (shy, literal) and Rafael (formal, conscientious) talk plainly. Gwen and Mei-Lin have fewer jokes.

- **Volumes.** 36% new lines meant 57,600 a month, or about 900 approvals a day for each broker, and more coding hours than the team has. Now 4,000 new lines a month: 4,000 at 6 minutes is 400 hours, which is the 22% in the time study (11 people, about 1,760 hours). One new line holds the whole entry, which explains the waiting.
- **T1 is now the filing history.** The transmit-and-pay login moved to Desmond's vaguer answer and his aside, the misleading footer to F4. Both stay in the safety controls.
- **Extra ask** now comes from Rafael and is worth taking, if history is shown and never copied.
- **Audit sample.** 2% of all lines didn't give 3,800 a year. 320 a month does.
- **4.6 days** is now something Mei-Lin says. No fact held the baseline before.
- **Ship question** is about agreement with your own past filings. 1,164 matches less 37 repeated errors, plus at most 8, leaves at least 65 wrong of 1,200.
- **Judge:** recomputed from counts. 200 notes, 42 failed by brokers, 13 of those passed, 12 good ones failed: agreement 0.875, kappa 0.62.
- **Curveball** no longer names a country or a real tariff action.

## Simplified for the game

- "A broker approves every new code" is this brokerage's practice. The rules ask for responsible supervision and control, and the January 2026 ruling says the decision is a licensed person's.
- The first six digits are shared between countries on the same edition of the system. Countries do lag.

## Still weak

- Model accuracy is flattered. Published results on hard goods are far lower than the ship question implies, though those lines are ones the model marked as sure.
- The transmit permission no longer earns a finding of its own, so a player who asks about it gets a true answer and no credit.
