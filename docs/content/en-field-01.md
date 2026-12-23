# en-field-01, Kestrel Ridge Power

## Sources and what each supports

| Source | Supports |
|---|---|
| [California General Order 95, Rule 18](https://ia.cpuc.ca.gov/gos/Resmajor/DesNo18-05-042/DesNo18-05-042_go95_rule_18.htm) | Three priority levels. Level 1 is fixed or made safe at once. Level 2 in the highest fire-threat tier is six months. The time period is set by "a qualified company representative" (F3, F6, the auditors' box for a name). |
| [Independent Safety Monitor report 8 on a California utility](https://webproda.cpuc.ca.gov/-/media/cpuc-website/divisions/safety-policy-division/reports/ism-status-update-report-8.pdf) | A tag rated low three years running was still open when it caused an ignition; outside reviewers raised some old open tags. Computer vision there "would augment, not replace, human inspections" (F1, F3, the whole shape of the answer). |
| [NBC Bay Area on a utility's repair backlog](https://www.nbcbayarea.com/investigations/pge-maintenance-backlog-fire-season/3247176/?amp=1) | Backlogs this size are ordinary, and critics argue about order and risk. |
| [FHWA study of bridge inspectors](https://www.fhwa.dot.gov/publications/focus/01jan/bridge_study.cfm) | 49 state inspectors gave the same bridge parts four or five different ratings on average. Real support for F2 and for labels coming before the judge. |
| [Phone-based AI pole inspection, field study](https://arxiv.org/pdf/2610.17620) | About 26% of first photos were thrown out for quality; recall on tilted crossarms about 97%, on risky vegetation 78 to 93%. Photo checks come first, and 80% on hard cases is believable (F4, ship question). |

Invented, with no public figure behind them: 28% contradicted, 71% agreement, 16 days, 18% bad photos, 35% vegetation, $900 a crew, and the fire itself.

## What the customer is right about

A model reading every note and photo is a good idea, and the backlog is a real audit risk. Gail is wrong that slow engineers cause it. Her own log shows they keep pace; they're handed findings in the order they arrive. "Set the priority automatically" would also fail the audit, which asks for a person's name.

## The five questions

1. **Noticed in 90 days?** Yes. Time from inspection to review for findings that turn out to be Priority 1, from the work log.
2. **Simpler version?** Send trees to the vegetation team by rule. That's a third of the queue, with no model. Sorting by the inspector's own priority would be simpler still and wouldn't help, because the dangerous ones left in the queue were rated too low. A word list over the notes might, so the eval runs one as the baseline.
3. **Cost?** About $38 a month, and about $179 once for the backlog. Labeling 1,200 findings by two engineers is the real cost.
4. **What breaks first?** It reads a bad photo as a good pole. The pole check and re-shoot rule catch most of that, the 30-day limit catches the rest, and going back to arrival order is one setting.
5. **Second good design?** Yes. One call per finding in a nightly batch, or a short fixed workflow. Both score 4.

## The strongest objections, and the answers

- **"9,400 waiting and 2,000 cleared a month is nearly a five-month wait. Where does 16 days come from?"** This one won, and the case changed. The engineers take new findings first, so 16 days is the wait among the ones somebody reached. Whatever is dangerous in the old pile hasn't been rated by anyone yet, which is how Cedar Flat sat for five months. That is why the first slice ranks the old fire-district findings as well.
- **"Search the notes for crack, split and slack. No model needed."** Fair, and it has to be tried. It is now the baseline in the eval. It can't read a photo, and it can't tell "no crack seen" from "crack at the bolt". If the model doesn't beat it on the findings rated too low, use the list.
- **"A better order doesn't clear anything."** The order doesn't. Sending trees upstairs does: 35% of 9,400 is about 3,300 gone on the first day, and 35% of 2,000 frees about 700 reviews a month, so the other 6,100 take about nine months.
- **"$38 a month against 1,200 double-labeled findings."** At two or three minutes each that's about 100 engineer hours, about a week each for the three of them. Set beside a $2.1 million fine and an audit that asks how priorities are set, it's cheap, but it has to be planned.

## What changed and why

- **Second read, Dec 22.** M1 as above. T1 was a key that does everything, the same trap as three other companies. Read-only access is now easy, and the trap is the app's last line, which reads like an engineer's verdict and has already fooled a person. Gail (worried, direct) and Priya (serious, literal) talk plainly.

- **An obvious hazard is now phoned in from the site**, as real inspectors do. What waits in the queue is what an inspector rated 2 or 3. That was the hole in the old case: a Priority 1 sitting 16 days made no sense if the inspector knew.
- **Ship question** now turns on that group: 134 of 140 overall, but 24 of the 30 that were rated too low (80%, interval about 63% to 90%). It asks whether Priority 3 can skip the engineer, which is Gail's own request in a smaller size.
- **Guardrail** follows: count what it catches among the under-rated ones.
- **Judge** numbers recomputed from counts: 200 items, 45 fails, 14 passed, 36 good ones failed gives 0.75 agreement and kappa 0.39. The old 0.69 and 0.38 didn't fit each other.
- **Costs** use 4 photos a finding, the middle of "2 to 6". They were 5.
- The windstorm list says how many findings three engineers can read in two days (about 200).
- The 1.4 million photos a year are gone. Nobody needed them.

## Simplified for the game

- Priority 2 outside the fire district isn't given. In California it can be 12 or 36 months.
- "Make safe within 24 hours" stands in for "at once".

## Still weak

- The sort that costs nothing (inspector's own priority) deserves its own moment. It's only in this file.
- 30 under-rated findings is a small slice, and the key says so. A player who asks for more of them is right.
