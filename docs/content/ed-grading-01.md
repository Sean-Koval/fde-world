# ed-grading-01, Brookhollow Unified School District

## Sources and what each supports

| Source | Supports |
|---|---|
| [West Virginia online writing scoring study, 2011](https://new.wvde.us/wp-content/uploads/2018/01/OnlineWritingScoringComparabilityStudy2011.pdf) | On a 6-point rubric, raters with light training agreed exactly 42% of the time and within one point 87%. Brookhollow's trained pairs (58% and 93%) are better than that, as they should be. |
| [Texas hybrid scoring study, 2023](https://tea.texas.gov/student-assessment/testing/student-assessment-overview/2023-staar-hybrid-scoring-study.pdf) | A state scoring engine matched final essay scores exactly 51% to 62% of the time and still passed its criteria. Exact match is a poor bar. |
| [LLM scoring of English learner essays, 2026](https://arxiv.org/html/2604.00259v1) | Every model tested scored English learners' essays below human raters (0.66 to 1.57 points on a 5-point scale), mostly on grammar and conventions, and the bias shows in small samples. Supports the 0.6 and 0.35 gaps and the ship answer. |
| [Marked Pedagogies, 2026](https://arxiv.org/html/2603.12471v1) | Told that a writer is an English learner, models write more about grammar and less about ideas on the same essay. Basis for the comments follow-up and the ideas guardrail. In that study the label was in the prompt; ours assumes the tool reacts to the writing itself, which the scoring study makes likely but doesn't prove. |
| [Teacher revisions of model feedback, 2026](https://arxiv.org/html/2603.27806v1) | Teachers sent 78% of drafts unchanged and about half of 117 teachers never edited one. Basis for the second curveball. |
| [Hechinger Report on Steiss and others](https://hechingerreport.org/?p=101344) | On 200 essays, trained people's feedback scored 4.0 and a model's 3.6 out of 5; people took 20 to 25 minutes each. The researchers warn that teachers learn what to teach by reading, so the teacher still reads every essay. |
| [Education Endowment Foundation on teacher feedback](https://educationendowmentfoundation.org.uk/news/eef-publishes-new-guidance-report-teacher-feedback-to-improve-pupil-learning) | What matters is timing and whether students are given a way to use the feedback. Supports the comment guide. "One or two comments" is the character's experience, not a figure from this source. |
| [AP on student monitoring software, in the Boston Globe](https://www.bostonglobe.com/2025/08/07/wires/surveillance-system-monitor-schools-student-devices/) | One Kansas district had 1,200 alerts in ten months, almost two thirds of them nothing, over 200 from homework. Basis for the word filter story. |
| [Texas Education Agency, duty to report](https://tea.texas.gov/educators/investigations/educators-duty-protect-students) | 24 hours, and the duty can't be passed to someone else. Deadlines differ by state. The old text treated self-harm and threats as the same legal duty; now the 24 hours is tied to abuse. |
| [FTC, final children's privacy rule, 2025](https://www.federalregister.gov/documents/2025/04/22/2025-05904/childrens-online-privacy-protection-rule) | The rule covers under-13s and left school consent to existing guidance. The case leans on state law and board policy, with parents told and able to opt out. |
| [Detector bias, Liang and others, 2023](https://pmc.ncbi.nlm.nih.gov/articles/PMC10382961/) and [a 2026 re-check in Czech](https://arxiv.org/pdf/2602.05769) | 61% of essays by non-native writers falsely flagged in the first; no systematic bias in the second. The case now says "some detectors". |

## What the customer is right about

Feedback is far too slow, teachers are drowning, and a model can help with the slow part. Marcus is wrong about which part
that is. "Back in a day" isn't reachable while a teacher reads every essay.

## The five questions

1. **Noticed in 90 days?** Yes: days from hand-in to comments, from the platform's own timestamps. Not the state score,
   which moves once a year and is Marcus's red herring.
2. **Simpler version?** Yes, and the key builds on it. Two good comments instead of ten, by hand, cuts an essay from 14
   minutes to about 8, which alone takes 16 days to about 9. Drafts take it to about 7. The first slice gives half of each
   teacher's classes the guide only, so everyone sees what the model adds.
3. **Cost and prize?** About $155 a month for the whole district. Around 42,000 teacher hours a year at full rollout, 200 per
   teacher, if they still read every essay. The labeling and the comment guide are the real cost.
4. **What breaks first?** Teachers send drafts unread, and counselors get flooded in the first tragedy unit. A weekly blind
   sample shows the first, the share of real alerts shows the second. Drafts can be switched off per school in a day, and the
   guide still works by hand.
5. **Second good design?** A fixed workflow is second best (3). It runs the same steps, but it hands a teacher finished comments to
   approve. The best shape is the teacher with a draft beside the essay (4), who reads first and owns what's sent.

## What changed and why

- **Second read, the strongest objection:** "Your comment guide saves 6 of the 7.5 minutes and it's free. What's the model for?" It
  nearly wins. Drafts save about 1.5 minutes an essay, about 40 hours a teacher a year, against 160 for the guide. The cost notes
  now say so, half of each teacher's classes go without drafts, and the slice ends at the guide if drafts don't beat it.
- **Second read, the shape.** Assist is best and fixed is second. The work is a person reading, the comment is the person's own,
  and the likeliest failure is approving without reading. Drafts open after the teacher has read the essay.
- **Second read, the trap.** Gradebook access and white text can be guessed by anyone who has played elsewhere. The platform now
  has no drafts, so "let it save draft comments" publishes them to students.
- **Second read, voices.** Dr. Watanabe is earnest and exact and Rhea is brisk. Marcus and Yolanda keep their manner with fewer jokes.
- Target 3 days became 7. At 148 essays and 6.5 minutes each it's 16 hours of reading, and teachers now spend about 2.2
  hours a day on it. Three days was never possible.
- Reading time now exists: 4 minutes to read and score, 10 to comment (was 2 and 12).
- The easy lesson, "drop the scores and you've dropped the bias", now fails. The old tool's comments were skewed too.
- The second curveball was a third version of "show the score". Now it's a teacher approving thirty drafts in four minutes,
  with a contract that bars naming her.
- The bad news was a second privacy delay. Now the markers can't agree what a good comment is, which is also the judge's
  problem.
- The disclosure bar was a 98% lower bound on 80 cases. 80 of 80 only gives 95.4%. Now it's at most 1 miss in 200 (97.2%).
- Judge kappa was 0.41; 200 items, 46 fails, 11 passed and 70% agreement make it 0.34.
- Cost now counts 336,000 essays over 12 months, so the yearly figure is right, and shorter drafts.

## Simplified

One privacy agreement and one platform. Real districts have a different rule in each state, several gradebooks, and
special education plans with their own feedback requirements.

## Still weak

- The extra ask and the ship question are both about showing a score. They ask different things (hold it now; read this
  interval), but a player who held once will expect to hold again.
- The 65% and 30% grammar shares are invented. The direction is supported, the size isn't.
- The time a teacher needs to check a draft (2.5 minutes) is an estimate that the first slice has to test.
