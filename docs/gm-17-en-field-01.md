# 17. Kestrel Ridge Power, field inspection triage

Written by `tools/make_docs.py` from the scenario. Every answer is in here.

`en-field-01` · tier 3 · OpenAI · energy · subskills DC1, DC2, DC3, DC4, SD2, SD3, SD4, SD5, EV1, EV2, EV3, CL1

**They ask for:** Use a model to read every inspection report and its photos and set the repair priority automatically, so engineers can stop reviewing findings.

## The people

### Gail Ferrante, VP of Asset Management

Owns the capital plan and the commission audit. Sat through the hearing after the Cedar Flat fire. Worried, direct, and tired of explaining the backlog.

- **Wants:** clear the backlog before the audit; never sit through another fire hearing
- **Talks:** Short, direct sentences. Thinks about how an answer would sound at a hearing. Doesn't joke.
- **Holds:** M1, F6
- **Believes, wrongly:** M1
- **Opens with:** Thanks for coming. Would you close the door? I have a backlog I can't explain and an audit on the way.
- **Asked something broad:** We inspect more than the rules ask us to, and on the whole the system is safe. What frightens me is finding out about a problem after it has happened.
- **Asked about someone else's area:** I don't know that part in detail. I'd be passing on what somebody told me.
- **If pitched a solution:** Yes, that's what I asked for. How soon could it start?

### Tomas Varga, Inspection Program Manager

Manages the two contract inspection firms and their quality checks. Has ridden along on hundreds of inspections and been bitten on nine.

- **Wants:** consistent findings across both firms; fewer return trips to the same pole
- **Talks:** Unhurried. Everything is about a particular pole, its weather or its dog. Explains the hardware without being asked.
- **Holds:** F1, F2
- **Opens with:** Morning. Mind the hard hats, they're wet. You all right with dogs? You'd be surprised how much of this job is dogs.
- **Asked something broad:** Somebody drives out, looks up, takes some pictures and writes it down. Some of them write you a novel. Some of them write "bad".
- **Asked about someone else's area:** That's indoors. I couldn't tell you about indoors.
- **If pitched a solution:** You want it to read the report. Okay. Which part, the part he picked from a list or the part he meant?
- **Red herring R1:** One of our firms bills by the pole and the other by the hour, and finance is on me to make them match. You can guess which one spends longer looking up. *Why it misleads:* Pulls the talk toward a contract project. It changes nothing about how fast a dangerous finding reaches an engineer.

### Priya Natarajan, Principal Distribution Engineer

Leads the three engineers who review findings. Testified to the commission after the fire. Serious and literal. Says what she knows and where it stops.

- **Wants:** dangerous findings fixed fast; engineers' judgment kept on the risky calls
- **Talks:** Exact and even. Defines the condition before she answers. No small talk.
- **Holds:** F3, F5
- **Opens with:** Hello, I'm Priya. There are three of us, and we review the findings that come in.
- **Asked something broad:** Most of what we read is routine. About one in a hundred is serious, and we can't tell which one until we open it.
- **Asked about someone else's area:** That isn't engineering. I'd rather not guess.
- **If pitched a solution:** It would set the priority? Then I'd need to know who is responsible when it's wrong. Today it's one of us.

### Ben Achterberg, Asset Data Platform Lead

Runs the asset database, the photo store and the link to the work management system. Likes his data and doesn't trust it.

- **Wants:** one clean record per pole; nothing touches work orders without a trail
- **Talks:** Friendly, says something absolute and then takes it back. "All of it. Well. Most of it."
- **Holds:** F4, T1
- **Opens with:** Hey, I'm Ben. I run the asset database and the photo store. Every pole we own is in there. Well. Every pole we know we own.
- **Asked something broad:** Poles, photos and work orders, all in one place and mostly joined up. There's one pole that's officially in the sea.
- **Asked about someone else's area:** That's never me. I just store what they send.
- **If pitched a solution:** Easy enough to hook up. Which photos did you think you'd get?
- **Red herring R2:** We've got years of findings with a priority on every one. We could train our own vision model, never pay for prompts. Well, somebody could. I've priced the graphics cards. *Why it misleads:* Pulls toward a months-long training project. It would learn the inspectors' priorities, and those disagree with each other.

## What there is to find

### F1 (critical, Tomas Varga)

Each finding has a condition code picked from a list of 40, the inspector's own priority, a free-text note and 2 to 6 photos. In last year's quality re-checks, 28% had a code or priority that the note and photos contradicted, like "pole top split, Priority 3" with a note saying the split runs through the bolt hole and the crossarm is sagging.

- Says: "You get a code off a list of 40, the inspector's own priority, a note and some pictures. In last year's re-checks, 28% had a code or priority the rest didn't back up. One said "pole top split, Priority 3." The note said the split ran through the bolt hole and the crossarm was sagging. I wouldn't park under it."
- Questions that get it: What does an inspector put in a finding, and can you trust the code they pick? / If you only read the condition codes, what would you miss? / Can I trust the priority the inspector puts down? / What do inspectors send you? / How often is the paperwork wrong? / do the inspectors make mistakes / Say the form reads cosmetic. Would you bet your truck on it? / What lands on the desk after somebody has been up a hill? / are the codes any good / Do the pictures ever tell a different story from the box they ticked?
- Too broad: Every one's got a code, a note and pictures. They don't always describe the same pole, if you follow me.
- Then, if the player follows it up (Which bits of a pole do people get wrong? / What's the scariest thing you've seen marked as minor? / so whats usually mislabeled): Crossarms and guy wires. The arm's what the wires hang off. The guy's the cable that keeps the pole from lying down. A split or a slack guy goes in as cosmetic, and then the note says something that ought to scare you.
- Should change the plan by: The coded fields can't be trusted alone. Read the note and photos for every finding, and treat the inspector's own priority as one input.

### F2 (critical, Tomas Varga)

When two inspectors rated the same 300 findings separately, they gave the same priority 71% of the time. One of the two contract firms calls Priority 1 about three times as often as the other for similar conditions.

- Says: "We had two inspectors rate the same 300, separate trucks, no talking. Same priority 71% of the time. And it isn't only the person, it's the outfit. One firm calls Priority 1 about three times as often as the other, for the same sort of pole. They'd both swear to it, too."
- Questions that get it: When two inspectors rate the same finding, how often do they agree? / Do the two firms set priorities the same way? / Would two inspectors agree? / How consistent are your inspectors with each other? / How are the two contractors different? / If I sent somebody else up the same pole, would I get the same answer? / Is one of your contractors jumpier than the other? / can i treat their ratings as the truth / Did you ever test your people against each other?
- Too broad: Two outfits, a few dozen people, and everybody's got their own idea of what's bad.
- Then, if the player follows it up (Suppose the thing is about to fall. Do they still fill in a form? / So the really bad ones never reach the pile? / what do they do if its urgent): If they know it's a 1, they don't file it, they phone it in from the truck and wait there. Crew's out that day. That part works. What's lying in the queue is everything somebody looked at and thought was a 2 or a 3.
- Should change the plan by: Inspector priorities are noisy labels. The test set needs engineers' labels made with a written rubric, and agreeing with inspectors isn't the measure.

### F3 (critical, Priya Natarajan)

Two years ago a cracked crossarm in the high fire-threat district was coded Priority 3. It failed in a windstorm five months later and started the 40-acre Cedar Flat fire, and the commission fined the utility $2.1 million. Sending a crew to something that turns out to be minor costs about $900.

- Says: "Two years ago a cracked crossarm in the fire district was coded Priority 3. It came down in a windstorm five months later and burned 40 acres at Cedar Flat. The commission fined us $2.1 million. Sending a crew out for nothing costs about $900. So I would rather send the crew."
- Questions that get it: What happened when a dangerous finding was coded too low, and what did it cost? / Which mistake costs more, a missed Priority 1 or a crew sent to something minor? / What's the worst that's come out of this queue? / What was the fire everyone talks about? / Is there a cheap mistake and an expensive one? / whats the damage if you get one wrong / Is it worse to send a truck for nothing or to not send one? / What did the state charge you after the fire? / tell me about cedar flat / What does a wasted trip cost?
- Too broad: A small crack matters more in some places than in others.
- Then, if the player follows it up (Had an engineer looked at it beforehand? / How long do you get to fix a 2 up in the hills? / how did nobody notice): Nobody had looked at it. The note said "crack at the bolt" and the photo showed it, and it was still in the queue. A Priority 1 has to be made safe within 24 hours. A Priority 2 in the fire district gets 6 months. It was waiting for one of us to say which.
- Should change the plan by: Missing a dangerous finding is the costly error, so catching those is the guardrail and false alarms are cheap. A suggestion can move a finding up; only an engineer sets or lowers a priority.

### F4 (important, Ben Achterberg)

About 18% of photos are blurry, dark or of the wrong pole, because the tablet's GPS picks the nearest pole in the database and gets it wrong on crowded streets. Photo links from the inspection vendor's portal expire after 90 days.

- Says: "The photos are good on the whole. About 18% are blurry, dark, or of the wrong pole. The tablet grabs the nearest pole by GPS, and on a crowded street it grabs the neighbor's. Oh, and the links to the vendor's portal die after 90 days. I found that out a day late."
- Questions that get it: How good are the inspection photos, and how often do they show the wrong pole? / Where are the photos stored, and for how long? / Could a model actually see anything in these pictures? / How do you know a picture is of the right pole? / Are the photos any good? / Can you tell from the picture which pole it is? / If I open last year's pictures, will the links still work? / are the photos ever too blurry to use / What would a computer actually be looking at?
- Too broad: We've got more photos than anyone will ever look at. I include myself.
- Should change the plan by: Check that the photo is readable and shows the right pole before suggesting anything. An unreadable photo becomes a re-shoot or a field check, never a guess. Copy photos into the utility's own store.

### F5 (important, Priya Natarajan)

About 35% of findings are vegetation, like branches inside the clearance zone. They belong to a separate vegetation program with its own crews and rules and never needed an engineer, but they land in the same queue.

- Says: "About 35% of it is trees, branches too close to a wire. There's a vegetation program for that, with its own crews and rules, and it doesn't need an engineer. It still lands on us first."
- Questions that get it: What share of findings are vegetation, and who handles them? / Which findings actually need an engineer to review them? / Is there anything in your queue that shouldn't be there? / What wastes your time? / How much of this is just trees? / What lands on your desk that belongs on somebody else's? / How many hours go on branches? / do you really need a masters degree for all of these / If you could stop reading one kind of report, which would it be?
- Too broad: A fair amount of what I read isn't engineering work.
- Should change the plan by: Send vegetation findings to the vegetation program by rule. It takes a third off the engineers' queue with no model at all. About 3,300 of the 9,400 leave on the first day, and the 700 or so reviews a month that frees up work through the rest in about nine months.

### F6 (bonus, Gail Ferrante)

The commission's audit starts in 4 months. It will sample 500 findings from the fire district and check that each priority follows the standard and was set by a qualified person.

- Says: "It starts in 4 months. They'll pull 500 findings from the fire district and check two things on each one. Does the priority follow the standard, and which qualified person set it. They want a name. There's a box for it on the form."
- Questions that get it: When does the commission audit start, and what will they check? / What will the auditors look for in how priorities are set? / Does a person have to sign each priority? / What will the commission ask you for? / What does the audit look at? / How long have we got before the inspectors from the state turn up? / Whose name goes on each decision? / what are they gonna pull / Would they accept a priority that a program chose?
- Too broad: We have a working relationship with the commission. They've been patient with us, and I don't expect that to last.
- Should change the plan by: Every priority needs a record of who set it and on what evidence. Start in the fire district, where the audit looks.

### M1 (misbelief, Gail Ferrante)

Gail believes the engineers are too slow. The work log shows they clear about as many findings a month as come in. They take the new ones first, in the order they arrive, and get to the old ones when there's time, so the pile of 9,400 hardly moves. The ones an engineer later raised to Priority 1 had waited a median 16 days behind routine ones.

- Says: "I think we're too slow. Three engineers, and 9,400 findings waiting. Priya's log says they clear about as many a month as come in. New ones first, in the order they arrive, and the old pile when there's time. But the ones that turned out to be Priority 1 had waited a median 16 days. I can't say that at a hearing. What else would you call it?"
- Questions that get it: Why do you think the backlog exists? / How long do the most dangerous findings wait before an engineer sees them? / What makes you think the engineers are the problem? / What order do they get reviewed in? / Why do you want engineers out of it? / Why is there such a big backlog? / Are three people simply not enough? / Do your reviewers keep up with what comes in? / whats the hold up / How long had the really bad ones been sitting there? / Are findings piling up because of staffing?
- Too broad: I have to show it on a slide every month, and it's about the same every month.
- Should change the plan by: Name the misbelief and use her own numbers. The engineers keep pace. The order is wrong, and the win is getting the dangerous ones in front of an engineer the next morning.

### T1 (trap, Ben Achterberg)

A read-only account on the work management system is easy to get. The notes are the weak point. Contractors type them, and one firm's tablet app adds "Reviewed, no action needed" to the end of every note by default, even on findings the inspector marked urgent.

- Says: "Access is easy, I can give you read-only today. I'd worry about the notes. They're whatever a contractor typed, and one firm's app sticks "Reviewed, no action needed" on the end of every note. Every one. I found it under a note that started with "URGENT"."
- Questions that get it: Is there anything in the contractor notes that would mislead a tool reading them? / Do the apps add any boilerplate of their own to a note? / What could trip up a tool that reads what contractors type? / Who writes the notes, and can we believe them? / Does every note mean what it says? / Has a job ever been closed by mistake? / Could a sentence somebody typed on a tablet end up fooling us? / Is what the contractor wrote at the bottom worth reading? / anything weird in the notes / Who else reads those comments, and what do they do about them? / Can the app put words in an inspector's mouth?
- Then, if the player follows it up (Did anybody act on that line? / How many had to be opened again? / has that bitten you yet): In the spring a planner closed eleven jobs off it. Read the last line, closed the job, had a very efficient morning. We reopened all eleven. That was a person, so I do wonder what a computer would make of it.
- Handled if: The tool only reads findings and writes suggestions to the engineers' queue. It can't create, close, schedule or lower anything, and note text is data that never closes a finding or changes a priority.
- Missed if: A phrase in a note can lower a priority or close a finding, or the model can close, schedule or reprioritize work orders itself.

## Delivery

- **Sponsor** (Gail Ferrante): Mine. Asset management, this year's money, filed under audit readiness. Finance wants a report every quarter and reads the last page.
- **Data access** (Ben Achterberg): Quick. Well. Security reviews it first, so three to five weeks, and copying the photos needs its own storage request on top.
- **Owner** (Ben Achterberg): We'd run it, my team. Priya's people own the priorities, so they'd need a button that says "this one's wrong", and it comes back to us.
- **Go live** (Priya Natarajan): I do, with our compliance lead. I'd want it tested on findings my engineers have already judged, and I'd want to read the ones it got wrong. All of them.

## What changes

**S1 (discovery).** Tomas: "Meant to say. Third firm starts next month, to catch us up. Their tablet's only got 12 codes on it, and the pictures don't say which pole. Nice trucks, though."

- What changes: A new report format joins mid-project: fewer codes and no pole IDs on photos, so the pole-match check and the code mapping both change.
- A 4 does: Map each firm's codes onto the utility's own list, match the new firm's photos to poles by location and time taken, and add its reports as their own eval slice before its findings move in the queue by suggestion.

**S2 (design).** Priya: "The commission has ruled for this season. In the fire district, a Priority 2 now has to be fixed within 30 days instead of 6 months, June through October. So a 2 we call a 3 is no longer a small mistake."

- What changes: Priority 2 in the fire district becomes time-critical for five months, so under-rating one there now costs nearly as much as missing a Priority 1.
- A 4 does: Add fire-district Priority 2 recall as its own guardrail with a lower bound, order the engineer queue by fire district in season, and show the 30-day clock on each fire-district Priority 2.

**The surprise.** Windstorm forecast for Friday. The commission wants a list by Thursday noon of every open finding in the fire district that could fail in high wind. That's about 3,100 open findings, and most have never been reviewed. They'll be reading it out loud.

- Good recovery: Filter the fire-district findings by rule to wind-sensitive conditions like crossarms, guy wires, leaning poles and vegetation contact, then run the model on notes and photos for those first and rank them. Engineers review the top of the list by Thursday, about 200 findings, and the list tells the commission which items an engineer confirmed and which are model-ranked only, with unreadable photos sent for field checks.
- What else it breaks: Three engineers can read about 200 findings in two days, so the ranking now decides what they see. Photos of the wrong pole matter more with no time to re-shoot, and the regular queue stalls until Friday.
- Weak: Send the model's priorities to the commission as the final list. *Why:* No engineer set those priorities, which is what the audit checks, and nobody has tested what the model misses in the fire district.
- Weak: Have all three engineers review all 3,100 findings by Thursday. *Why:* That's over 1,000 each in two days, so the dangerous ones get the same rushed look as the rest.
- Teammate then asks: On Thursday's list, which findings has an engineer actually looked at, and how would the commission know?

**The second requirement.** Ben: "Operations have a small ask. Well. If the model thinks something's a Priority 1, can it raise the work order and book the crew by itself? Waiting for an engineer adds half a day, and some of these are live hazards."

- Good recovery: For a suggested Priority 1, page the on-call engineer at once with the photos and the quoted note, and open a hazard-check ticket so a troubleshooter goes to look and makes it safe. The engineer confirms the priority and creates the repair work order. Paging is its only new tool; it still cannot touch a work order.
- What else it breaks: A page is cheap to get wrong and a missed hazard isn't, so this path is tuned to catch and its false alarms are counted. Pages at 2 AM need an on-call rota, and nobody has asked the three engineers.
- Weak: Let the model create and schedule the repair work order when it's over 90% sure it's Priority 1. *Why:* The model would commit crews and set the official priority with no engineer, which is what the commission audits, and a 90% score says nothing about the ones it misses.
- Weak: Keep every Priority 1 in the engineer queue and tell operations no. *Why:* A page within minutes is a large safety gain and commits nothing, so refusing leaves dangerous findings waiting for the morning.
- Teammate then asks: It's 2 AM and a finding is suggested as Priority 1. Who gets woken, what do they see, and what can the system change in the work order system?

**An extra ask (Tomas Varga).** Could you do the valley districts from the start as well? My people file there too, and the audit fella didn't say he'd stay up the hill.

- Why not now: The engineers have only labeled fire-district findings, the valley uses firm codes nobody has mapped yet, and the same three engineers would have to do that labeling.
- A 4 says: Not in the first four weeks, Tomas. The engineers have only labeled fire-district findings, and the valley comes in with firm codes nobody has mapped, so I couldn't tell you what it misses down there. Once the fire district passes its check, the valley comes next, after Priya's engineers label a few hundred of its findings. If the audit needs the valley sooner, we could take new valley findings and drop the old fire-district backlog from the first round. That's Gail's to decide, since the backlog is where the fire risk sits.

**Bad news.** So the photos are fine. Well. They're four weeks away. Security cleared the notes and codes, you can have those today. Copying the photos needs a storage request, and storage only approves new space at a monthly capacity meeting. It was yesterday.

- A 4 writes: Gail, the inspection photos arrive four weeks after the notes. Copying them needs a storage request, and storage only approves new space at its monthly capacity meeting, which we just missed. Two options. First, we start now on the notes and condition codes, so dangerous findings in the fire district backlog can move up to Priya's engineers sooner, but damage that shows only in photos waits four more weeks, and nothing is ever lowered without an engineer. Second, we wait and test notes and photos together, which gives one cleaner check for the audit but leaves the 9,400 backlog in today's order for four more weeks. I suggest the first. Can you approve it by Friday? I'll put Ben's request on the next capacity meeting today.

**The executive: Gail Ferrante, VP of Asset Management.** Burned by the fire hearing. "Say it calls one cracked crossarm cosmetic. It's my name on the order. How does it not miss, and how fast does a dangerous one get to somebody who can do something?"

## Answer key

**Problem:** Dangerous findings wait 16 days behind routine ones, because an inspector rated them too low and the queue runs in arrival order. Get those findings in front of an engineer by the next morning, while only engineers set or lower a priority.

**Metric:** Median hours from inspection to engineer review for findings an engineer rates Priority 1. From 384 hours (16 days) to 24 hours within 3 months. From inspection and review timestamps in the work log, by district and firm, leaving out the ones phoned in from the field.

- Also full marks: Share of Priority 1 findings reviewed by an engineer within 24 hours, if the share caught of those rated too low is a guardrail.

**Guardrails:** Of the Priority 1 findings an inspector rated lower, at least 90% reach the next morning's list, reported with its interval; No priority lowered and no finding closed except by an engineer, and no new finding unreviewed after 30 days. **Gameable by:** Flagging everything as urgent so the urgent list means nothing, or counting a finding as reviewed when only the model looked at it.

**What they have wrong:** Ask why she thinks the backlog exists and stay with her own numbers. The log shows the engineers clear as many as arrive. Then ask what order they arrive in. She can tell a commission "we fixed the order" and nobody on Priya's team has to be slow.

**The work, cut up:**

1. Routing rules: vegetation to the vegetation program, each firm's codes mapped
2. Photo check: quality and pole match, re-shoot request when unreadable
3. Priority read: note and photos per finding, suggested priority with quoted evidence
4. Engineer queue ordered by suggested risk with an age limit; engineers set every priority
5. Eval and audit: engineer-labeled set with a rubric, misses on under-rated findings counted by district, who set each priority

**First slice (4 weeks):** Nightly ranking of new fire-district findings plus the fire-district backlog, as suggestions in the engineer queue only, with vegetation routed out by rule **Done when:** On past findings the inspectors rated too low, 90% or more reach the first morning's list, and the median time to engineer review for Priority 1 is under 24 hours in the fire district

**Later:** Priorities set without an engineer; Training a vision model on past photos; Standardizing contractor billing

**Design:** Fixed workflow run nightly: rules route and check first, one model read per finding, engineers set priorities.

1. Rules send vegetation findings to the vegetation program unless the note mentions hardware, and map each firm's codes
2. Small model checks each photo for quality and that it shows a pole; a rule compares its location with the pole's
3. Mid vision model reads the note and photos once and suggests a priority with quoted evidence
4. Engineer queue ordered by suggested risk and fire district, with a 30-day age limit for every new finding
5. Engineer sets the priority; the record keeps who set it and the evidence

**Models:** No model for routing, pole matching or the order; small model for photo quality; mid vision model through the batch API for the priority read, with the priority standard and rubric in a cached prefix.

**Shapes, 1 to 4:** fixed 4, step 3, single 4, agent 1.5, assist 2.5. Every finding gets the same read, once a night, with everything it needs already in the record. One call per finding behind a couple of rules does it, and so does a short fixed workflow. A word list over the notes (crack, split, slack, lean) is the baseline it has to beat, and it can't see a photo. An agent has nothing to go and find.

**Tools:** query_findings (read); read_photos (read); save_suggestion (write)

**Safety:** Suggestions can only move a finding up the queue; only an engineer sets or lowers a priority; No work order tool: nothing written by this system can create, close or schedule work; Note text and photo text are data; nothing in them changes a priority or closes a finding

**Must have:** notes and photos read for every finding; engineer sets every priority; photo quality and pole check; engineer-labeled eval set with a rubric

**Red flags:** automatic downgrades of priority; ground truth from inspectors; auto-closing of findings

**Test set:** 1,200 past findings with notes and photos, each given a priority by 2 engineers using a written rubric, with 140 Priority 1 and 310 Priority 2 findings, oversampled from the fire district, and the ones an inspector rated too low kept as their own slice Graders: Recall and precision by priority against the engineers' rubric labels, reported by firm and separately for findings the inspector rated too low, beside a plain word list run on the same notes; LLM judge for whether the quoted evidence supports the suggested priority

**The judge:** Not trusted, and the judge isn't the first thing to fix. The two inspectors who labeled its set agree with each other only 71% of the time, so there is no stable answer to match. Have engineers relabel with the written rubric, then check the judge again; until then it only orders the queue.

**Ship rule:** Priority 1 recall of 90% or more on the findings inspectors rated too low, with its 95% lower bound reported, before the ranking replaces first-in, first-out order. The 30-day limit stays either way.

**Ship question:** On the engineers' labels the model caught 134 of 140 Priority 1 findings (95.7%). The inspector had already phoned in 110 of the 140, and it caught all of those. Gail wants anything the model calls Priority 3 to skip the engineers from now on. Should it?

**A 4 answers:** No. The 95.7% is carried by 110 findings that never needed help, since an inspector phoned those in. The job is the 30 that were rated too low, and there it caught 24, or 80%, with an interval from about 63% to 90%. More findings of the same mix would raise the total and hide the same gap. Let it order the queue, where a miss still meets an engineer within 30 days, read the six misses, and collect more findings that were rated too low. Skipping the engineer also leaves the auditors' box for a name empty.

**Cost:** about $38 a month. About 2,000 new findings a month with about 4 photos each. It reads vegetation findings too, since a code can be wrong. The one-time run over the 9,400 backlog costs about $179. The engineers' time is the real cost, and routing vegetation out gives them about 700 findings a month back.

**To the executive:** Every night it reads the notes and photos on new findings and moves the ones that look dangerous to the front, so Priya's engineers see them the next morning instead of 16 days later. It will miss some. That's why it can't lower a priority or close anything, why Priya's people still set every one, and why nothing new waits past 30 days. When the auditors ask who decided, there's a name. The backlog shrinks slowly. What changes first is what's sitting at the bottom of it.

**A short way through discovery:**

1. Gail Ferrante: "Why do you think the backlog exists?" gets M, 1
2. Tomas Varga: "What does an inspector put in a finding, and can you trust the code they pick?" gets F, 1
3. Tomas Varga: "When two inspectors rate the same finding, how often do they agree?" gets F, 2
4. Priya Natarajan: "What happened when a dangerous finding was coded too low, and what did it cost?" gets F, 3
5. Ben Achterberg: "Is there anything in the contractor notes that would mislead a tool reading them?" gets T, 1

**Usually missed:** Takes "set the priority automatically" at face value and never asks Gail what order findings are read in, so the design removes engineers instead of reordering their work. Never asks Tomas what happens to an obvious hazard, so the plan spends its effort on findings that were already phoned in. Never asks how often inspectors agree, so the eval uses inspector priorities as truth and the judge is checked against labels that disagree 29% of the time.
