# Summit Health Plan (hc-priorauth-01)

Checked December 22, 2026.

## Sources

| What the case says | Source |
|---|---|
| 72 hours for urgent requests is already the usual federal limit, and 7 calendar days for standard ones from January 2026 (not for marketplace plans). Plans must give a specific reason for a denial and publish their numbers. A prior authorization API is due January 1, 2027 | [CMS fact sheet, CMS-0057-F](https://www.cms.gov/newsroom/fact-sheets/cms-interoperability-and-prior-authorization-final-rule-cms-0057-f) |
| States go shorter: 48 hours for urgent in Illinois, Indiana, Ohio and Vermont, 24 in Kentucky, Virginia and DC. Several states let only a physician deny | [AMA state law chart](https://www.ama-assn.org/system/files/prior-authorization-state-law-chart.pdf) |
| Eight states passed urgent-request deadlines in 2025, and Texas, Maryland and Arizona say a person has to make the denial | [Georgetown CHIR](https://chir.georgetown.edu/prior-authorization-reform-heats-up/), [Texas SB 815](https://capitol.texas.gov/tlodocs/89R/billtext/html/SB00815F.HTM) |
| Few denials are appealed (11.5%) and most appeals win (80.7%), in Medicare Advantage in 2024. Denials were 7.7% of decisions, and there were 1.7 decisions per member a year (Summit: 0.7, a mostly commercial plan) | [KFF, 2024 data](https://www.kff.org/medicare/medicare-advantage-insurers-made-nearly-53-million-prior-authorization-determinations-in-2024/) |
| Fax is fading but not gone: 72% electronic in the first half of 2026, nearly half by fax or phone before that | [Becker's Payer](https://www.beckerspayer.com/payer/health-insurers-say-72-of-prior-auth-requests-are-now-submitted-electronically/) |
| Criteria sets are replaced during the year, with a changeover period in which old and new are both around | [MaineCare on its InterQual update](https://www.maine.gov/dhhs/oms/providers/provider-bulletins/update-2024-interqual-criteria-sheets-cr-126309-2025-09-22) |
| Summaries drop things: 3.45% of transcript sentences were left out, and 17% of those omissions mattered clinically | [Study of 450 clinical notes](https://pmc.ncbi.nlm.nih.gov/articles/PMC12075489/) |
| "Is prior auth needed, and what papers?" is a lookup a plan can answer before anyone submits | [HL7 Da Vinci CRD](https://hl7.org/fhir/us/davinci-crd/2.2.1/en/usecases.html) |

Made up, with no public source found: the 9% and 22%, the 10 minutes, the 12% and 64%, the 2.3 resubmissions, the 4-day wait.

## What the customer is right about

Half the requests clearly meet criteria and shouldn't wait six days. Rules on structured data can approve them, policy and
most state laws allow it, and it should go to the committee for Q3. It shortens the wait. It doesn't free the nurses.

## The five questions

1. **Noticed in 90 days?** Yes: median days, resubmissions per request and the urgent count are all numbers they already keep.
2. **Something simpler?** Much of it is simpler. A required-documents check in the portal form and a table of codes that
   need no review are plain rules. The model reads faxes and attachments, and drafts summaries of long charts.
3. **Worth it?** About $3,800 a month against roughly 2,700 nurse hours a month spent on requests that shouldn't have
   reached a nurse. Even half of that pays for it.
4. **What breaks first?** The rules table going stale when criteria change (March 1 in this case). Nurses see it first,
   because suggestions are shown to them. Turning it off returns the old worklist.
5. **A second good design?** Yes, one bounded read-only search step for complex charts. It scores 4, like the fixed workflow.

## What changed and why

- **The trap.** It was outside text and a decision endpoint, as at many other companies. Those are now ordinary facts (F4,
  F6) and safety controls. The trap is Ben's history of decisions: imaging changed criteria last July, and an appeal that
  reverses a denial never reaches the UM record. There is a new must-have and a new red flag for it.
- **The clock.** "A new rule: 72 hours for urgent" would make an insurer wince, since 72 is the old limit. It's now 48, down
  from 72.
- **The metric can fool you.** Waving the simple half through would drop the median and change nothing for the hard cases.
  The key says so, and the metric is split by simple and complex.
- **Ship question.** The answer is yes. Precision ties, both versions clear the bar, and the model finds 107 more.
- **The judge.** 85% agreement with 6 of 18 passed gives a kappa of 0.52, not 0.64. It's now 90% agreement and 0.65, which
  also makes the point better: agreement looks high and a third of the bad ones still pass.
- **People.** Paul was a surgeon who hated prior auth, Carla trusts only what she timed, Ben is deadpan about the fax
  server, and Nina quotes callers.

## Simplified

- The state rule is one invented rule. Real clocks often start only when the paperwork is complete, which would make
  asking for missing pages early matter even more.
- Self-funded employer plans mostly fall outside state rules. The game ignores that.

## Second read

- The trap holds, and nothing in the opening gives it away. Ben now warns about his data because he's worried about it, not as a joke.
- Carla and Ben are plain. Paul and Nina keep their manner with fewer jokes.

## Still weak

- "95% precision" and "90% recall" are the plan's own bars. Nobody in the round says where they came from.
- The game has no step where the player samples and relabels the history, so the trap is only tested in the eval plan.
- S2 (new oncology criteria) helps a player who missed the trap. That's on purpose, but it makes the second half easier.
