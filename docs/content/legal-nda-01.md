# legal-nda-01, Corran & Vale (NDA redlines)

Setting in the bar: fixed and assist both score 4, hold the extra ask, ship answer is a yes, judge "labels first", nobody is wrong and the ask is right.

## Sources (read Dec 22, 2026)

| Source | What it supports |
|---|---|
| [ABA Formal Opinion 512, as reprinted by the Bar Examiner](https://thebarexaminer.ncbex.org/article/fall-2024/generative-artificial-intelligence-tools/) | Informed consent before client information goes into many AI tools; boilerplate consent isn't enough; a lawyer must check the output; the engagement letter is the place to record client instructions. Behind F2 and the associate edit on every draft. |
| [Intapp on outside counsel guidelines and AI](https://www.intapp.com/blog/law-firm-ai-governance-ocg-compliance/) (vendor) | Some client guidelines ask for approval before any third-party tool touches their data, and some ask which tool; most firms keep these terms in letters and emails, not linked to the matter. Behind the F2 follow-up (a yes with no tool name). |
| [The Contract Network's NDA study](https://thecontractnetwork.com/wp-content/uploads/The_Contract_Network_Market_Study_NDA_Negotiation_Version_1_1.pdf) (vendor, PE and banking NDAs) | Non-solicitation was negotiated in 97% of the NDAs that had it; governing law is also on the list. Behind F5. |
| [Ironclad's NDA clause guide](https://ironcladapp.com/resources/articles/nda-clause-negotiation-practical-guide-for-legal-teams) (vendor) | Residuals as a real sticking point and what the usual fallback is. Behind F5. |
| [Harvey on redlining with AI](https://www.harvey.ai/blog/how-to-redline-a-contract-with-ai) (vendor) | How it's done today: playbook first, tracked changes in Word, a reason beside each change, lawyer accepts or rejects; stale rules give suggestions that are slightly off. Behind the reference design. |
| [ABA Journal on the LawGeex study](https://abajournal.com/news/article/ai_software_is_more_accurate_faster_than_attorneys_when_assessing_ndas) | Lawyers averaged 85% and 92 minutes on five NDAs, about 18 minutes each for issue spotting. Makes 25 minutes for reading and typing a markup believable, and shows that lawyers don't agree perfectly either. |
| [Morgan Lewis on prompt injection, Sep 2026](https://www.morganlewis.com/pubs/2026/09/ai-prompt-injection-a-new-class-of-risk-and-best-practices) | White text and metadata in a counterparty's document can steer a review tool; treat it as untrusted and compare the visible page with the text. Behind the T1 follow-up and step 2 of the design. |
| [iManage Control Center, Applications](https://docs.imanage.com/cc-help/10.4.0/en/Applications.html) | Access is set per application and per user; no finer permission is described there. The single "contribute" permission in T1 is invented, but it fits. |
| [The Daily Record on malpractice insurers and AI, Aug 2026](https://thedailyrecord.com/2026/08/26/ai-liability-risk-reduction/) | Insurers push written policies and verification. They don't ask for a citation per change today; the curveball goes one step further than the sources. |
| [Rate benchmarks for 50 to 500 lawyer firms](https://knowledgelib.io/business/industry-benchmarks/legal-services-cost-benchmarks-2026/2026), [Wolters Kluwer, New York averages](https://www.wolterskluwer.com/en/news/wolters-kluwer-study-sets-the-stage-for-2026-with-sharp-contrasts-in-regional-law-firm-rates) | Medians run from about $375 (senior associate, mid-size firm) to $1,214 (associate average, New York). $700 and $1,500 sit in between, on the high side. |

## What the customer is right about

Nearly all of it. NDAs are high volume, repetitive, lawyer-reviewed and priced at a fixed fee, so a drafted markup is a sensible first use. The work is the order: consent for this tool, the exceptions in one list, then drafts.

## Five questions

1. Noticed in 90 days? Yes. Associate minutes per NDA come from time entries the firm already keeps: 45 today, 20 as the goal, about 458 associate hours a year.
2. Simpler version? The merged list of client exceptions. It needs no model and takes most of the 12 minutes of searching and the 8 of fixing. The model is for the 25 minutes of reading and typing.
3. Cost? About $8 a month for the model. The real cost is days of partner and associate time to write the list, then somebody to keep it current. Partner review (15 minutes) stays.
4. What breaks first? The list goes stale. Partners notice, since corrections go up; the monthly sample shows it. Off switch: associates go back to typing, same day.
5. Second good design? Yes. A drafting assist in Word that the associate starts. Scored 4 too.

## Second read

- **Strongest objection, and it won.** The key put a comment citing the playbook position beside each change, in the Word file that
  then goes to opposing counsel. A lawyer on the client side would stop the meeting there. Citations now sit on a review sheet in
  the firm's file. Elena says the system sends comments along with the file, and a closed ticket on her noticeboard shows it.
- That also makes the trap harder to guess. "The tool can send" is a common one. What it sends with the document isn't.
- Theo is plain now. Elena keeps her dryness with fewer jokes.

## What changed and why

- Theo now says where the 45 minutes go (new fact F6). Without it the player couldn't tell what the list fixes and what the model fixes.
- "Loses money" became "writes off time at standard rates", which is how a firm talks about it.
- The consent record doesn't say which tool the yes was for. That follow-up now contradicts the tidy story at intake.
- The first slice drafts real markups on past NDAs, compared with the first markup a partner approved. The signed copy is a bad reference: it holds what was conceded.
- Cached pricing removed. Four or five calls a day never keep a cache warm. $6.79 became $8.28.
- Judge figures recomputed. The old kappa (0.41) didn't follow from the counts; it is now 0.36 with 70% agreement.
- Ship question recounted by NDA (24 to 8, sign test p 0.007), so clustering is dealt with inside the question and the answer is a plain yes.
- New voices, asides and an office with eight things to look at.

## Still weak

- Outside counsel guidelines that restrict AI are well documented, but no source gives a share of clients. 20% is a guess.
- The rates are high for a 240-lawyer firm outside a big city. The text never says where the firm is.
- With two contacts and an ask that's right, the round is gentle. The tension comes from what Elena doesn't know about Theo's folder.
