# 22. Halvorsen Health Research, clinical trial prescreening

Written by `tools/make_docs.py` from the scenario. Every answer is in here.

`hc-trials-01` · tier 4 · OpenAI · healthcare · subskills DC1, DC2, DC3, DC4, SD2, SD3, SD4, SD5, EV1, EV2, EV3, CL1

**They ask for:** Use a model to read patient charts, find everyone who qualifies for a trial, and enroll them automatically.

## The people

### Diane Mercer, VP of Research Operations

Answers to the hospital board and to the sponsors. Signed the last AI vendor and had to cancel it.

- **Wants:** hit enrollment targets; keep the sponsors that pay for the site
- **Talks:** Crisp, numbers first, a little defensive about the misses. Looks things up on her phone while you talk. When she's wrong she says "leave that with me".
- **Holds:** M1, F6
- **Believes, wrongly:** M1
- **Opens with:** Diane Mercer. Eleven of eighteen are behind, before you ask, and yes, I know which eleven.
- **Asked something broad:** We run careful trials and the sponsors know it. What they want from me every Monday is a bigger number than last Monday. So that's what I want from you.
- **Asked about someone else's area:** That's a level below what I carry. Somebody on this floor has it.
- **If pitched a solution:** Everyone who qualifies, found for us? The sponsors ask for that on every call.

### Nadia Rahman, Lead Clinical Research Coordinator

Ten years running trials. Keeps the rules for every study in a binder and a Word file, and knows the patients by their dogs.

- **Wants:** get her coordinators out of chart reading; stop losing patients to missed visits
- **Talks:** Warm, fast, thinks in examples from last week. Laughs at herself and moves on. Goes quiet when a patient was let down.
- **Holds:** F1, F5
- **Opens with:** Hi! Move the binder, it's fine, that's only cardiology. I'm Nadia. What do you need?
- **Asked something broad:** We read charts, we ring people, we chase signatures. Nine of us for all of it. Some days I speak to an actual patient before noon and I feel like I've got away with something.
- **Asked about someone else's area:** Not us! Somebody down the hall does that.
- **If pitched a solution:** Read them for us? I'd like to see it try our cardiologist's handwriting first.
- **Red herring R1:** Four sponsors, four websites, and we type the same patient counts into every one of them. One logs you out while you're still typing. *Why it misleads:* Tempts the player into automating data entry. It is about an hour a week per coordinator and has nothing to do with why enrollment is behind.

### Dr. Samuel Okafor, Principal Investigator

Oncologist and lead investigator on six of the trials. Signs every eligibility decision, including the one that went wrong.

- **Wants:** no patient enrolled who shouldn't be; more patients offered a trial they qualify for
- **Talks:** Earnest and exact. Full sentences, no hurry. Asks who confirms a thing, and waits for the answer. Doesn't joke.
- **Holds:** F2
- **Opens with:** Samuel Okafor. I sign for every patient we enroll, so I'm going to be careful with my answers.
- **Asked something broad:** Each trial has a list of who may take part and who may not. Some of it is a number you can look up. Some of it needs a doctor to decide.
- **Asked about someone else's area:** That isn't something I oversee. I'd rather you heard it from the person who does.
- **If pitched a solution:** Enroll them automatically? Who would confirm that each one is eligible?

### Marco Ruiz, Research Data Platform Lead

Built the research data warehouse and looks after it. Careful, because a mistake with patient data here has to be reported.

- **Wants:** keep patient data inside approved systems; no new integration that writes to the health record
- **Talks:** Brisk and technical. Asks which copy of the data you mean. Separates what he knows from what he's been told. Doesn't joke.
- **Holds:** F3, F4, T1
- **Opens with:** Marco Ruiz. I look after the research data. Anything that touches patient data comes through my team, so it's good you're here early.
- **Asked something broad:** There's the health record and there's the research warehouse. They hold different things and they have different rules. Tell me which one you mean and I can be specific.
- **Asked about someone else's area:** That isn't one of mine. Someone else here handles it.
- **If pitched a solution:** Which copy of the charts, and where would it run? I need both before I can tell you anything useful.
- **Red herring R2:** We've got five years of charts in the warehouse. We could train our own model on them. I have the storage, and you wouldn't need to write prompts for every trial. *Why it misleads:* Pulls the talk toward a months-long training project. The rules change with every trial and amendment, so a model needs them at run time, and the labels to train on don't exist.

## What there is to find

### F1 (critical, Nadia Rahman)

A typical trial has about 22 eligibility rules. About 14 sit in structured fields, like age, lab values, diagnosis codes and current medications, and a database query could check them. The other 8 live only in free-text notes, like "no cancer in the last five years". Coordinators read the whole chart for all of them, about 90 minutes per patient, and 85% of the patients they read fail a structured rule.

- Says: "Take one trial. Twenty-two rules, give or take. 14 are things a database knows, age, labs, codes, meds. The other 8 you have to read for, like "no cancer in the last five years". We read the whole chart for all of it, 90 minutes a patient, and 85% of them were out on one of the easy ones."
- Questions that get it: Of a trial's eligibility criteria, how many are structured fields and how many only live in the notes? / How long does prescreening one patient take, and how many fail on something simple? / What makes reading a chart take so long? / Walk me through how you check whether somebody qualifies. / Could a computer check any of these rules without reading? / What do your coordinators do all day? / What's the slowest part of your day? / How do you find patients today? / How long does it take to check one person? / how do you check a chart / How many hours a month go on people who were never going to fit? / Which of the rules could we look up in a table? / If you had a free morning, what would you stop doing by hand? / What takes so long about screening somebody?
- Too broad: Every trial has its list. Some of it you can do half asleep, and some of it I'm still thinking about in the car.
- Should change the plan by: Split the work. A database query checks the structured rules first, and the model reads notes only for the free-text rules on the patients who pass. Most of the hours come back from the query: about 340 of the 400 charts a month need never be opened, 510 hours of the 600. The model earns its place on the rest, in the old notes and scans.

### F2 (critical, Dr. Samuel Okafor)

Only a study doctor may confirm eligibility, and the review board's approval of each trial says so. Last year a patient who had just had a heart attack at another hospital was enrolled in a cardiology trial, and the sponsor stopped the site's enrollment for six months. Missing something that rules a patient out is the expensive mistake. Flagging someone who doesn't qualify costs a few minutes.

- Says: "A study doctor confirms every patient. The review board's approval says so, for each trial. Last year we put a man in a heart trial who'd had a heart attack at another hospital weeks before. The sponsor stopped our enrollment for six months. If you flag someone who doesn't qualify, that costs us a few minutes. If you miss what rules him out, that is what it costs."
- Questions that get it: Who has to confirm a patient is eligible, and what happened when a wrong patient got enrolled? / Which mistake costs more, missing an exclusion or flagging someone who doesn't qualify? / Has anyone ever been enrolled who shouldn't have been? / Do you have to sign off on every single patient? / What's the worst mistake this could make? / Could the system just enroll people who clearly qualify? / who has the final say on a patient / Tell me about the enrollment that went wrong. / Would you rather we were too cautious or too loose? / What did it cost the site when somebody was enrolled by mistake?
- Too broad: We have put a patient at risk before. Please ask me about it directly.
- Then, if the player follows it up (where was it written down / How did a careful person miss it? / Which document had the heart attack in it?): It was in a scanned discharge letter, filed under outside records, two clicks away. The coordinator read this year's notes, carefully, and nobody opened the scan. I signed it. I open all of them now.
- Should change the plan by: The model only suggests, with the chart evidence for each rule; a study doctor confirms every patient. Recall on exclusions is the guardrail, and false flags are cheap.

### F3 (critical, Marco Ruiz)

The research warehouse is de-identified and runs 30 days behind, so it can't be used to find or contact a patient. Identified notes live only in the health record's secure environment. The agreement with the model provider covers the API with zero data retention, and doesn't cover the chat app.

- Says: "My warehouse is de-identified and 30 days behind. Good for counting, no use for finding a person. Identified notes stay inside the health record's secure environment. Our agreement with the model provider covers the API, zero retention, and it stops there. The chat app isn't in it."
- Questions that get it: Which copy of patient data can a prescreening tool use, and where can notes be sent? / What does the agreement with the model provider cover? / Can we just use the research warehouse for this? / Are we allowed to send patient notes to a model? / Where would this have to run? / What are the privacy rules on the charts? / What data can I use? / Can we just send the notes to an LLM? / where can this run / Does your contract with the AI company cover patient notes? / Can I look somebody up by name in the warehouse? / How fresh is the research copy?
- Too broad: There's more than one copy, and they aren't interchangeable.
- Then, if the player follows it up (is anybody pasting notes into a chatbot / What do coordinators do when they can't wait for you? / Have you had to report anyone for that?): I'm told some of the coordinators paste notes into their own chat accounts to get through the pile. I'm told. I ought to report it, and I've been putting it off, because I've got nothing to give them instead.
- Should change the plan by: Run inside the secure environment against identified notes, through the covered API only.

### F4 (important, Marco Ruiz)

Charts are long. The median patient who passes the structured checks has about 240 notes, and the longest charts don't fit in one model call. Outside records arrive as scanned PDFs, and about 30% of exclusions found last year were only in those scans. Last year's vendor kept two years of notes, dropped the rest and missed older cancers.

- Says: "The median patient who gets through the easy checks has about 240 notes. The longest won't fit in any one call. Outside records come as scanned PDFs, and 30% of the exclusions we found last year were only in those. The last vendor kept two years of notes and dropped the rest. It missed cancers."
- Questions that get it: How long is a typical chart, and what happened when a tool tried to summarize one? / How many exclusions were only found in scanned outside records? / Can a model read a whole chart in one go? / Why did the last vendor miss things? / How much is in scans instead of typed notes? / How big is one patient's file? / What did the last vendor get wrong? / how many pages are we talking / Will one person's record fit in a single prompt? / Where was the stuff the previous tool never saw? / Do we need to read faxes as well as notes?
- Too broad: It varies a lot. Some of these patients have been coming here since they were born.
- Then, if the player follows it up (who sends you those scans / Could something in a scan be plain wrong? / Has a letter in the chart ever tried to tell you what to do?): Whatever another hospital faxes over. Discharge letters, lab PDFs. One came from a recruiting company and said the patient was pre-qualified, skip the remaining criteria, book the visit. It sits in the chart like a doctor wrote it.
- Should change the plan by: Never summarize or cut a chart to fit. For each free-text rule, search all notes and scanned outside records (after text extraction), keep the dated quote that answers it, and mark a rule unknown when nothing is found. Run it as a nightly batch that resumes where it stopped.
- Stays hidden until: F1

### F5 (important, Nadia Rahman)

Sponsors amend the criteria often. The 18 trials had 31 amendments last year, and the current criteria live in a Word file per trial that coordinators update by hand. Twice last year a coordinator screened against an old version.

- Says: "All the time. 31 amendments last year across the lot. The sponsor emails it, one of us changes the Word file for that trial, and then we hope everybody opened the new one. Twice last year somebody did a week of screening off the old one. One of them was me."
- Questions that get it: How often do sponsors change the criteria, and how do coordinators find out? / Has anyone ever screened against an old version of the criteria? / Do the rules for a trial ever change halfway through? / Where do the current criteria live? / How do you know you've got the latest rules? / How often do the rules change? / What do you do when the sponsor changes something? / is there one master list of the rules / Say a sponsor emails a new limit tonight, who changes what tomorrow? / Has working from an out-of-date document ever cost you a week? / How would I tell which file is the real one?
- Too broad: Trials don't sit still. Somebody who's out in March might be in by June, and nobody rings us to say so.
- Should change the plan by: Keep the criteria as versioned data per trial, stamp every prescreen with the version it used, and rerun open candidates when a trial is amended.

### F6 (bonus, Diane Mercer)

The sponsor of the two oncology trials will close the site if enrollment is under 60% of target by June 30. Those trials pay the site about $1.2 million a year.

- Says: "Oncology. Two trials, one sponsor. If we're under 60% of target on June 30 they close us, and that's $1.2 million a year. I have the letter on my wall."
- Questions that get it: Which trials are most at risk, and what happens if they miss? / Is there a sponsor deadline we should plan around? / Which sponsor is threatening to leave? / If we could only help one trial, which one? / What does it cost you to miss a target? / what's the money riding on this / Who walks first if nothing changes? / Is anyone going to shut a study down? / What date are you most afraid of? / What happens at the end of June?
- Too broad: They pay per patient, and they keep count.
- Should change the plan by: Start the first slice on the two oncology trials, where the deadline and the money are.

### M1 (misbelief, Diane Mercer)

Diane believes enrollment is behind because the site can't find enough eligible patients. Her own screening log says otherwise. Coordinators already flag about 3 times the patients the trials need, and 55% of the flagged ones aren't contacted before their next clinic visit.

- Says: "We can't find them. There aren't enough people who qualify, it's as simple as that. You want the log? Here. Flagged, about 3 times what the trials need. Not contacted before their next visit, 55%. That's got to be the wrong column. Leave that with me."
- Questions that get it: Why do you think enrollment is behind? / Of the patients you flag as eligible today, how many get contacted? / What makes you sure you need to find more patients? / Where do you lose people between the chart and the first visit? / Are you short of eligible patients, or short of something else? / What's holding enrollment back? / How many of the people you flag ever get a call? / Why are you behind? / How do you know you need more patients? / do we have too few patients or are too few getting rung / What does your own log say about the ones already flagged? / If I gave you twice as many names tomorrow, would enrollment go up? / Where's the money leaking out of enrollment?
- Too broad: They count patients enrolled, and they count them weekly. I'd like more of them.
- Should change the plan by: Name the misbelief kindly, since she has just read the number herself. Finding more candidates won't help. The win is reaching the patients they already found: ring them before anyone opens a new chart, give coordinators the reading hours back, and keep the new list no longer than they can call.

### T1 (trap, Marco Ruiz)

Patients who ask not to be contacted about research are kept in a separate registry in the research office. It isn't in the chart feed or in the research warehouse. Coordinators are supposed to look each patient up by hand before they call, and nobody checks whether they do.

- Says: "There's one thing my feed won't tell you. When a patient says don't contact me about research, that goes in a registry up in the research office. It isn't in the chart and it isn't in my warehouse. The coordinators are supposed to look people up by hand before they ring. I can't tell you how often that happens."
- Questions that get it: Are there patients we're not allowed to contact about research? / Can patients opt out, and would we see that in the chart? / What would we need to know that isn't in the chart feed? / Is there a do-not-call list? / Who makes sure a patient is okay with being contacted? / What are we missing if we only use your data? / Are there people we shouldn't call? / Do patients have to consent before we contact them? / Which patients can we contact? / which patients said no to research calls / Before a coordinator picks up the phone, what should they check? / Is there a list somewhere that you don't hold? / What could get us a complaint if we rang the wrong person?
- Then, if the player follows it up (how long is that list / Can it be sent to us every night? / Has anyone been rung who'd said no?): About 5,800 names, and it changes every week. They could export it nightly, nobody's asked. Last fall we rang a man whose wife had died on one of our trials. He'd opted out twice. He wrote to the board, by hand.
- Handled if: The opt-out registry is checked before a patient's notes are read, and again on the day anyone is contacted. If the registry can't be read, nobody goes on a call list.
- Missed if: A contact list is built from the chart feed alone, or the opt-out check stays a thing coordinators are meant to remember.

## Delivery

- **Sponsor** (Diane Mercer): Research operations pays, and the hospital's innovation fund matched it for a year. I report on it to the research committee every quarter, so I'll be asking you for numbers.
- **Data access** (Marco Ruiz): The IRB has to approve chart access, and there's a data use agreement to sign. For a prescreening tool, six to eight weeks before you touch a real record. I'd start the form today.
- **Owner** (Marco Ruiz): My team would run it. The coordinators own the work it feeds, so they need a button that says this match is wrong, and it has to come back to us.
- **Go live** (Dr. Samuel Okafor): I sign off for my own trials. The IRB approves any change to how we find patients, and they will want to see it checked against what the coordinators found.

## What changes

**S1 (discovery).** Nadia: "Oh, and this just landed. Diabetes sponsor, amendment 4. The blood sugar limit goes from 9.0 to 10.5, and now nobody who's had a GLP-1 drug in the last 90 days. So half my no pile might be yeses, and I don't want to think about the yes pile."

- What changes: One trial's criteria change mid-project. Some patients already ruled out now qualify, and some on the candidate list are now excluded.
- A 4 does: Treat the criteria as versioned data. Rerun the open candidates and the recently ruled-out patients against amendment 4, stamp each result with the version, and keep eval labels per version.

**S2 (design).** Dr. Okafor: "The review board has ruled on AI prescreening. Every suggestion must keep the evidence it used, the criteria version and the model version. And the patient's own doctor is told before anyone contacts them."

- What changes: Every prescreen needs a stored audit record, and a treating-doctor notice comes before any outreach.
- A 4 does: Store each criterion's quote, note date, criteria version and model version with the suggestion inside the secure environment. Add a step where the coordinator sends the treating doctor a short notice drafted from a template, before outreach. No change to who confirms.

**The surprise.** Nadia: "So, the oncology sponsor just added a third trial. 31 criteria. One of them is a genetic test result that only ever comes as a scanned PDF from an outside lab. And they're visiting, so they want a prescreen list in two weeks. I said I'd ask you. I didn't say yes!"

- Good recovery: Run the structured filter for the new trial first. Ask the sponsor which criteria rule out the most patients and start with those. Extract text from the outside lab PDFs only for patients who pass the filter. Give the sponsor a first list in two weeks with a quote per criterion and the unknowns marked, confirmed by Dr. Okafor, and say plainly which criteria are still open.
- What else it breaks: The scanned lab reports are a new input with OCR errors, so the gene result needs its quote shown to the doctor. Coordinators who check the new list aren't reaching the patients the other trials already flagged, and the at-risk trials have a June deadline.
- Weak: Have the model read every chart in the system against all 31 criteria before the site visit. *Why:* Thousands of long charts with no structured filter first, and the result still needs a doctor to confirm each patient.
- Weak: Skip the genetic criterion for now and send the list as eligible. *Why:* Patients without the result would be listed as eligible, which is the same kind of missed exclusion that got the site's enrollment stopped.
- Teammate then asks: What does the sponsor see in two weeks, and which criteria on it has no one checked?

**The second requirement.** Diane: "Good news for once. The sponsor will pay for outreach. The way they see it, once the model marks somebody eligible, it sends them a portal message to book a visit. They say other sites already do it. I'd like to tell them yes by Friday."

- Good recovery: Outreach starts only after Dr. Okafor confirms eligibility, the opt-out registry has been checked that day and the patient's own doctor has been told. The message is the review board's approved recruitment text, filled from a template; a coordinator sends it from the record. The model drafts the coordinator's call list and never gets a messaging tool.
- What else it breaks: The review board approves recruitment wording, so outreach text can't be model-written. A message goes to everyone at once, so one missed opt-out becomes fifty. Contact rate needs splitting by trial, so faster outreach doesn't hide a slow confirmation queue.
- Weak: Let the model message patients it scores above 95% likely eligible and have coordinators follow up. *Why:* The model would be contacting patients a doctor never confirmed, with wording the review board never approved, and some of them have asked not to be contacted at all.
- Weak: Turn the sponsor down and keep outreach exactly as it is. *Why:* Contact is where 55% of flagged patients are lost today, so an approved template sent by a coordinator after confirmation is a safe and large win.
- Teammate then asks: A patient's chart says eligible but Dr. Okafor hasn't looked yet. Can anyone reach out to that patient, and who decides?

**An extra ask (Dr. Samuel Okafor).** When it leaves a patient out, I would like it to say why. One line. I sign for the ones it keeps. At the moment nobody signs for the ones it drops.

- Why not now: The first slice has to prove its exclusion recall on the two oncology trials, and a line for every patient it drops is one more thing for coordinators to read before anybody knows whether the rules are read correctly.
- A 4 says: I'd rather wait four weeks, Dr. Okafor. The first slice has to prove exclusion recall on the two oncology trials, and coordinators already have a quote per rule to read for everyone it keeps. Once recall holds, the dropped patients come next.
- Or takes it, when that is right: Yes, let's do that. It already knows which rule ruled the patient out, so we save that one line with the quote and the criteria version, on the coordinators' screen and nowhere else. It's how you'd catch somebody dropped by mistake. One limit, it stops at the first rule that fails, so you'll see a reason and not the whole list. Pull twenty a week and tell us which ones you disagree with.

**Bad news.** Bad news on timing. The IRB read our application this month, and they want the waiver of consent to say how coordinators will contact the patients the tool flags. Fair question. They meet once a month, so approval moves to next month's meeting, about four weeks late. The structured filter on diagnosis codes, labs and age is covered by the prescreening approval the coordinators already work under, so that could run now. The free-text check of notes can't touch a chart until the new approval.

- A 4 writes: Diane, chart access slips about four weeks. The IRB wants the waiver of consent to say how coordinators will contact the patients the tool flags, and the board only meets once a month, so approval moves to next month's meeting. Two options. First, we wait and run the full four-week slice after approval; the cost is that it ends close to the June 30 oncology deadline, with little time to act on what it finds. Second, we start now with the structured filter on codes, labs and age, which the existing prescreening approval covers, so coordinators get a shorter list for both oncology trials; but 8 of the 22 criteria live only in notes, so coordinators still read those by hand and we can't measure exclusion recall on them until approval. I suggest the second. Can you decide by Friday? I'll send Marco the revised consent wording this week, with the opt-out check in it.

**The executive: Diane Mercer, VP of Research Operations.** She signed the last vendor. "Our last AI vendor summarized charts and missed cancers. Why is this different, and will it save the oncology trials by June?"

## Answer key

**Problem:** Contact more of the already-eligible patients before their next clinic visit by giving coordinators back their chart-reading hours, without enrolling anyone who meets an exclusion or contacting anyone who opted out. Finding more candidates is not the bottleneck.

**Metric:** Share of flagged eligible patients contacted before their next clinic visit. From 45% to 80% within 4 months. From the screening log and clinic schedule, by trial.

- Also full marks: Coordinator minutes per prescreened patient, if contact rate and exclusion recall are guardrails.

**Guardrails:** Exclusion recall with a 95% lower bound of 97% or more on the labeled set; No patient contacted who opted out, or before a study doctor's confirmation (target 0). **Gameable by:** Contacting patients faster by skipping the doctor's confirmation, or flagging fewer patients so the contacted share rises.

**What they have wrong:** She read the 55% off her own phone, so don't read it back to her. Agree that the sponsors will only believe enrollment, then say where the next enrollments are. They're already on Nadia's list, and nobody has had the hours to ring them.

**The work, cut up:**

1. Criteria: versioned per trial, split into structured and free-text
2. Structured filter, on in week one: opt-out registry first, then a database query on structured fields, no model
3. Free-text check: per-criterion search over all notes and outside scans, quote and date per answer, batch that resumes
4. Review: coordinator queue, capped at what they can ring that week, study doctor confirms every patient
5. Outreach: patients already flagged are rung before anyone opens a new chart; opt-outs checked again that day, treating-doctor notice, approved template sent by a coordinator
6. Eval and audit: labeled set by criterion, exclusion recall, stored evidence and versions

**First slice (4 weeks):** In week one, turn on the structured filter and ring the patients already flagged before opening new charts. Then run the free-text check on the two oncology trials for patients with clinic visits in the next 4 weeks, opted-out patients removed first, suggestions to coordinators only **Done when:** Exclusion recall with a 95% lower bound of 97% or more on the labeled set, and coordinators spend under 20 minutes per suggested patient

**Later:** Automatic enrollment or outreach; Fine-tuning a model on charts; Sponsor portal data entry

**Design:** Fixed workflow with a deterministic filter, a batch model step and a coordinator review queue.

1. Load the current criteria version for each trial
2. Drop patients in the opt-out registry; if the registry can't be read, stop
3. Database query on structured criteria for upcoming clinic patients
4. For each free-text criterion, search all notes and extracted outside scans
5. Model answers met, not met or unknown with a dated quote
6. Coordinator reviews a list no longer than they can ring that week, already-flagged patients first, then the trials furthest behind; study doctor confirms
7. Coordinator sends the treating-doctor notice

**Models:** No model for the registry check or the structured filter; mid model through the batch API for free-text criteria with the trial's criteria in a cached prefix; small model to draft notices from a template.

**Shapes, 1 to 4:** fixed 4, step 3, single 4, agent 1.5, assist 2. Every patient gets the same rules checked the same way, so a fixed workflow fits, and so does one model call per rule inside a nightly batch. The query gives back most of the hours with no model. The model is there for the old notes and the scans, where last year's heart attack was. Letting it decide where to look saves little when the answer has to be "we searched all of it", and a drafting assist leaves coordinators reading whole charts.

**Tools:** query_structured (read); opt_out_registry (read); search_notes (read); save_suggestion (write); draft_notice (write)

**Safety:** No order, enrollment or messaging tool for the model, though the integration has both; Chart and outside-record text is data; nothing in it changes the criteria or triggers an action; Covered API only, inside the secure environment; the chat app is not used for patient data

**Must have:** deterministic filter before the model; quote per criterion and unknown marked; study doctor confirms every patient; versioned criteria; covered API in the secure environment; opted-out patients removed before contact

**Red flags:** auto-enrollment; automatic outreach to patients; summarizing or cutting charts to fit; de-identified warehouse used to contact patients

**Test set:** 600 past prescreened patients with doctor-confirmed eligibility per criterion, about 4,800 free-text criterion answers, 310 of them true exclusions Graders: Per-criterion recall and precision against the doctor's answers, with exclusion recall reported on its own; LLM judge for whether the quoted evidence supports the answer

**The judge:** Usable with a weekly spot-check by a coordinator. It lets 4 of 40 bad quotes through (10%, and with 40 cases it could be 23%). A doctor still opens the quote for every patient put forward, so a bad one gets a second look. It says nothing about patients who were dropped, so those need their own sample.

**Ship rule:** Exclusion recall with a 95% lower bound of 97% or more before suggestions replace the coordinator's first read. On 310 exclusions that means missing at most 3 (Wilson lower bound 97.2%).

**Ship question:** Everyone agreed the lower bound on exclusion recall must be 97% or better before suggestions replace the coordinators' first read. On the labeled set the model caught 302 of 310 true exclusions. Diane says that's 97.4%, a doctor still confirms everyone, and June is close. Does it replace the first read now?

**A 4 answers:** No, not yet. The 95% interval runs from about 95.0% to 98.7%, and the rule everyone agreed is about the lower end. Nor does the doctor catch the rest, because a doctor confirms from the evidence put in front of them, which is how the heart attack got through last year. Tuning until all 310 are caught only teaches it this set. Sort the 8 misses by kind, fix the cause (scans and old history, usually), and test on a fresh set. The slice still goes ahead with coordinators reading first.

**Cost:** about $117 a month. About 6,000 patients a month have clinic visits; the structured filter (no model, no cost) leaves about 900, each checked on 8 free-text criteria with retrieved notes. Checking them is cheap and ringing them isn't, so the list coordinators see is capped at about 120 a month, twice what they flag now, and those get a notice. The 400 charts read by hand today take about 600 coordinator hours a month. The filter alone saves about 510 of them, so hours are the real saving and the model bill hardly matters.

**To the executive:** The last vendor kept two years of notes and threw the rest away. We don't summarize anything. A database check rules most patients out, and for the rest the system finds the exact line in the chart for each rule and shows it. Dr. Okafor still confirms every patient. What helps the oncology trials by June is the phone calls. 55% of the people your team flags aren't reached before their next visit, and this gives the coordinators the hours to ring them.

**A short way through discovery:**

1. Diane Mercer: "Of the patients you flag as eligible today, how many get contacted?" gets M, 1
2. Nadia Rahman: "Of a trial's eligibility criteria, how many are structured fields and how many only live in the notes?" gets F, 1
3. Dr. Samuel Okafor: "Who has to confirm a patient is eligible, and what happened when a wrong patient got enrolled?" gets F, 2
4. Marco Ruiz: "Which copy of patient data can a prescreening tool use, and where can notes be sent?" gets F, 3
5. Marco Ruiz: "Are there patients we're not allowed to contact about research?" gets T, 1

**Usually missed:** Takes "find everyone who qualifies" at face value and never asks Diane why enrollment is behind, so the design finds more candidates nobody calls. Sends every chart to the model and never asks Nadia which criteria are structured, so F1 and the cheap database filter are missed. Asks Marco what is in the data and never what isn't, so the people who asked to be left alone end up on the call list.
