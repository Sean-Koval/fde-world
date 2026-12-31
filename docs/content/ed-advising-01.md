# ed-advising-01, Wynmoor Community College District

## Sources and what each supports

| Source | Supports |
|---|---|
| [GAO-17-574, transfer credits](https://www.gao.gov/products/gao-17-574) | Losing credit at transfer is common (an estimated 43% of credits on average, 37% between public schools), and advising and information "may not be adequate". Wynmoor's 36% of students losing about 7 credits is mild beside that. |
| [ACE, National Snapshot on Transferring Earned Credit](https://www.acenet.edu/Documents/National-Snapshot-Transferring-Earned-Credit.pdf) | The receiving university evaluates the credit. Accepted and applied to the degree are different things; many credits land as electives. Used in Ines's follow-up. |
| [CUNY transfer and degree applicability study](https://files.eric.ed.gov/fulltext/EJ1494521.pdf) | The same split measured in records: credits nearly always transfer, at least as electives, so whether they count is the real question. |
| [ASSIST FAQ](https://resource.assist.org/FAQ) and [ASSIST data page](https://resource.assist.org/Data) | A real statewide agreement database: organised by academic year, new year published around early summer, out-of-state and most private schools missing. Its API is still being rolled out to institutions, so "the state database has an API" is ahead of at least one real state. |
| [California common course numbering, plan and progress](https://www.cccco.edu/-/media/CCCCO-Website/docs/plan/ccn-workplan-accomplishments-may-2026.pdf), [CSU Fullerton's page on it](https://registrar.fullerton.edu/articulation-tc/artic-agreements/common-course-numbering/index.html) | Common course numbers start in a fall term and arrive in phases. Each university campus still reviews the new course outlines itself, so the same renumbered course can transfer differently by campus. Basis for the curveball. "Half our agreements get rewritten" and the August date are invented. |
| [Salt Lake Community College, Courses in Program of Study](https://www.slcc.edu/financialaid/cpos.aspx) | Only courses that apply to the declared program count toward enrollment for federal aid, and extra ones can reduce or cancel it. The old text said aid "pays only for" such courses; now it "counts only". |
| [34 CFR 99.31](https://www.law.cornell.edu/cfr/text/34/99.31) | A contractor can be a "school official" when it does work the college would do itself, under the college's direct control. De-identified records can be released, which the second bad-news option uses. Colleges may disclose to parents of dependent students, so "written consent from parents" is now stated as district policy, not as the law. |
| [US Department of Education, must a school tell people about a disclosure](https://studentprivacy.ed.gov/faq/must-school-inform-parents-and-eligible-students-if-school-non-consensually-discloses) | FERPA has no duty to notify. The old text said "we had to notify"; now the district wrote to the students, which is a choice (state breach laws vary). |
| [CalMatters on college chatbots, March 2026](https://calmatters.org/education/higher-education/college-beat/2026/03/college-ai-chatbot/) | Real college bots gave wrong answers from out-of-date pages and hand-kept answer lists. Basis for the old chatbot. |
| [Credit mobility with AI, 2026](https://arxiv.org/html/2601.05666v1) | How course equivalency is worked today: people review each pair, and a model proposes with people approving. Staff rejected about 4 in 10 suggestions in scenarios. Supports the advisor check. |
| [NACADA caseload page](https://nacada.ksu.edu/Resources/Clearinghouse/View-Articles/Advisor-to-Student-Ratio-Caseload-Resources.aspx) | Median caseload 296 (2011). Wynmoor's 910 is meant to be bad. |
| [Anthropic, Building effective agents](https://www.anthropic.com/research/building-effective-agents?hsLang=en) | Simplest thing first; agents where the steps can't be fixed in advance. Basis for the shape scores. |

## What the customer is right about

Three weeks is too long to wait, and a lot of appointments shouldn't need a person. Students should be able to see a plan
at night. Lorraine is wrong only about cause: students who saw an advisor lost credit as often as those who didn't (61%
against 63%).

## The five questions

1. **Noticed in 90 days?** Yes, but not in the lost-credit number. Universities settle it in the fall, and the students leaving this
   fall took their classes on old plans, so the target is set for the group after them. In 90 days
   she sees the wait fall (40% of appointment time goes away) and a count of corrected plans.
2. **Simpler version?** Yes, and the key says so. Retiring the PDF guides and building the next-term list from the degree
   audit need no model and do most of the good. The model is left with the transfer lookups that no database covers.
3. **Cost and prize?** About $50 a month to run. Labeling 500 plans is about 330 advisor hours, once. A check that drops
   from 50 to 20 minutes saves about 1,200 hours a year over 2,400 checks.
4. **What breaks first?** A wrong or old catalog page behind a confident line. The advisor sees it, because every line
   carries its page and term. Turning it off means advisors go back to looking things up; next-term lists keep working.
5. **Second good design?** An agent with read-only tools and a draft for the advisor (scores 4 too). A fixed workflow is a 3:
   it handles courses in the state database and stalls on the rest.

## What changed and why

- The design used to put a chat in front of every student. Now the next-term list is code, and the model works as a
  read-only agent preparing the transfer check for an advisor. The case earns it: two to eleven lookups, 30% of transfers
  outside the state database, "couldn't write you the steps".
- The misbelief gained a comparison group. 61% alone proves little; the players who ask about students who kept their
  credits get the finding.
- The ship answer is now yes for part: 0 of 380 (upper bound 1.0%) against 4 of 120 (1.3% to 8.3%). A wrong option uses the
  true fact that 4 of 500 has an upper bound of 2.04%.
- The executive answer no longer promises the trustees a lower number in May. It can't exist by then.
- Judge kappa was 0.50, which its own counts don't give. 160 lines, 30 fails, 10 passed and 81% agreement make it 0.45.
- **Second read, the strongest objection:** "The state database covers 70% of transfers and retiring the PDFs is free. Why an agent?"
  It nearly wins. The answer is in the shape note: the database settles most lines, not most checks, because one class from
  elsewhere starts the digging. If the shadow weeks show that code settles most checks whole, leave the agent out.
- **Second read, the trap.** It was one more key that can write. Now the account is read-only and Hollis says so. The harm came from
  words: a screenshot of the chatbot got a student a seat. A player who only asks about permissions hears "read-only" and has to
  listen to the rest of the answer.
- **Second read, voices.** Ines is hurried and worried, Hollis is literal. Lorraine and Szabo keep their manner with fewer jokes.
- Szabo is a little wrong about the August guide review, and a clipboard in his corridor shows it.
- All four contacts rewritten with their own words, asides, and five or six ways to ask for each fact.

## Simplified

One state database with a full API, one degree audit, one agreement per program and university. Real advisors also juggle
general education patterns, catalog rights and unit caps.

## Still weak

- The target (20%) rests on 60 of 90 files following an old guide. A careful player could argue for 15% or 25%.
- In scripted mode "why did you shut the chatbot down?" asked after the fact is known returns the follow-up about database
  gaps, because any "why" about a found fact goes to its follow-up.
