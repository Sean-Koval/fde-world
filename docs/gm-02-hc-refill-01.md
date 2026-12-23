# 2. Brightwater Family Clinics, patient portal messages

Written by `tools/make_docs.py` from the scenario. Every answer is in here.

`hc-refill-01` · tier 2 · OpenAI · healthcare · subskills DC1, DC2, DC3, SD2, SD5, EV1, EV3, CL1

**They ask for:** A chatbot on the patient portal that answers patient messages so nurses don't have to.

## The people

### Grace Lin, Director of Nursing

Clinical, protective of patients, tired of the inbox. Counts things by hand because she doesn't trust a dashboard.

- **Wants:** patient safety; nurse workload
- **Talks:** Earnest and tired. Talks about patients, one at a time, in plain words. Worries about the ones she didn't see. Says when she has only counted something by hand.
- **Holds:** F1, F2, F5, T1
- **Opens with:** Hi, I'm Grace. I came straight from the floor, so I may get called back. I have until two.
- **Asked something broad:** The portal was meant to make things easier for patients, and I think it did. But every message comes to my nurses, on top of the people sitting in the exam rooms, and we can't keep up with both.
- **Asked about someone else's area:** I wouldn't know that. I'm mostly on the floor. Somebody else here will.
- **If pitched a solution:** It would talk to patients by itself? I'd be worried about that. I'd want a nurse watching it for a long time first.
- **Red herring R2:** A lot of them write at night, once the kids are in bed. Then in the morning they write again to ask if we got the first one. *Why it misleads:* Pulls the player toward a round-the-clock chatbot. Refills wait days because of the daytime queue and the evening signature (F3), not because nobody answers overnight.

### Kevin Murphy, Practice Operations Manager

Process person who knows the EHR and the staffing numbers. Wants to be liked. Would rather quote a dashboard than admit nobody has looked.

- **Wants:** throughput; staffing costs
- **Talks:** Numbers first, short sentences, divides everything by fourteen. Small jokes at his own expense when the news is bad.
- **Holds:** F3, F4
- **Opens with:** Hey, come in. I've got the dashboards up. Fair warning, I'm a per-clinic guy, I divide everything by fourteen.
- **Asked something broad:** Fourteen clinics, one EHR, one portal. Messages go up every year. Staffing goes up when somebody quits and we overcorrect. That's most of it.
- **Asked about someone else's area:** That one's not on any dashboard of mine.
- **If pitched a solution:** I'm in. When could it be running? I'd need a slide by Thursday.
- **Red herring R1:** Billing. Those are the angry ones. I get two or three of those a week sent up to me personally, and one of them copies the mayor. *Why it misleads:* Billing is loud but small, about 5% of messages, and nurses just forward it to the billing office. Chasing it leads to a billing bot and away from refills and red flags.

## What there is to find

### F1 (critical, Grace Lin)

46% of portal messages are prescription refill requests. Most are routine renewals that nurses approve under a standing protocol for 30 common chronic medications.

- Says: "Refills. We sorted two weeks of it by hand, with stickers, and 46% was people asking for more of what they already take. Blood pressure, thyroid, that sort of thing. Most are routine. There's a standing protocol for 30 of the common ones, so a nurse can approve those."
- Questions that get it: What are patients actually writing about? What are the biggest kinds of messages? / If you sorted last week's portal messages into piles, what would the biggest pile be? / What's in the inbox, mostly? / Which kind of message is the most common? / What do people message you for? / Is it the same couple of questions over and over? / If I read a hundred of these, what would most of them be about? / whats the bulk of it / What do nurses get asked for that they could nearly do from a list? / Which type of request is eating most of your nurses' day?
- Too broad: It's a great many, and every message lands on a nurse, whatever it says.
- Then, if the player follows it up (From the day they ask, when do they have the prescription? / do people run out while theyre waiting / What does the delay do to a patient? / How slow are we on the ordinary ones?): The median is 3.5 days from their message to a signed prescription. So people run out. They skip days, or they take somebody else's, and we find out at the next visit.
- Should change the plan by: The real job is a refill workflow, not a chatbot. The protocol is a ready-made rule set, so rules can do the check and no model is needed for it. The 3.5-day turnaround in the follow-up gives the baseline.

### F2 (critical, Grace Lin)

About 2% of messages describe red-flag symptoms such as chest pain, trouble breathing or suicidal thoughts. Today they sit in the same queue as everything else and can wait days.

- Says: "About 2% are the serious kind. Chest pain. Trouble breathing. Somebody saying they don't want to be here any more. They come in with everything else and wait in the same queue, and that can be days."
- Questions that get it: Do any messages describe an emergency, and how soon does a nurse see those? / How do you triage messages that describe something serious, like chest pain? / Do you ever get emergencies through the portal? / What happens if somebody writes in with something dangerous? / What's the scariest message in there? / If I sent chest pain through the portal right now, when would a person see it? / has anybody written in having a heart attack / Which messages can't sit in a queue, and do they? / What keeps you up at night about that inbox? / How many of these need a clinician the same hour?
- Too broad: It's the first thing I think about. A nurse does read every message. I'm not comfortable with how soon.
- Then, if the player follows it up (Has one of those ever been left over a weekend? / who looks at it on a saturday / How many of them would there be in a month? / Is anyone covering the messages out of hours?): It works out to 760 a month. Last spring a patient wrote about chest pain on a Friday, and nobody opened it until Monday. The patient was okay. There's a nurse on call for nights and weekends, but that's for phone calls. Nobody has asked them to look at the inbox.
- Should change the plan by: Getting these to a clinician is a must-have, and it needs only the message text, so it can go first. The nurse already on call for phone calls is the person to send them to at night and on weekends. No automated clinical advice.

### F3 (important, Kevin Murphy)

Each refill takes a nurse about 6 minutes to open the chart, check the last visit and labs, and queue it for the prescriber. A prescriber signs every prescription. That is the clinics' own rule.

- Says: "Call it 6 minutes of nurse time. Open the chart, check the last visit, check the labs, queue it up. Then a prescriber has to sign. Every one, even the boring ones. That's our own rule, by the way. I went and looked."
- Questions that get it: Walk me through what a nurse does to handle one refill. How many minutes, and who signs? / Where does a nurse's time go on a single refill request? / How many minutes does one refill eat up? / What are the steps between a patient asking and the doctor signing? / Does a doctor look at every single one? / Who has to sign a prescription here? / What's the nurse actually clicking through each time? / can a nurse finish one without a doctor / What does one renewal cost us in staff time? / Who touches it between the patient's note and the pharmacy?
- Too broad: The nurses are stretched. More of the day goes on the inbox than anybody planned for.
- Then, if the player follows it up (If it's only minutes of work, where do the days go? / when do the doctors get round to signing / Would a second signing time in the day help? / How long is it just sitting there?): Waiting, mostly. It sits about two days before a nurse gets to it. Then another day for a signature, because most of the doctors sign in one go after their last patient. I've asked for a lunchtime round, twice, and it hasn't happened.
- Should change the plan by: Rules prepare the refill so the nurse's 6 minutes become one or two. The signature stays human. The follow-up shows that most of the 3.5 days is waiting, so a second signing time each day matters as much as any software.

### F4 (important, Kevin Murphy)

The EHR has a read API for medications, visits and labs. Writing orders back needs a certified integration that takes about 6 months.

- Says: "Reading's easy. There's an API for medications, visits and labs, and we've used it before. Writing an order back in is another matter. You need a certified integration for that, and the last one we priced was 6 months."
- Questions that get it: What can an outside system read from the EHR, and what would it take to write orders back? / Is there an API for medications, visits and labs? / Can we get the chart data out of your system? / Could something of ours put an order into the EHR? / How hard is it to plug into the EHR? / Can software see a patient's drug list and last visit? / how long to get write access / If we wanted to put something into the record, what would that involve? / What's already plugged into your records system?
- Too broad: There's one EHR across every clinic, and the portal's part of it. It does the job.
- Then, if the player follows it up (Is there another way for patients to ask, without typing a message? / does the portal have a button for this / How do people find the form, and do they use it? / Could we get the drug and dose without reading free text?): There's a form, actually. Drug, dose, pharmacy, all in their own boxes. About 1 in 5 people use it. It's under Medications, then the name of the drug, then "More". I run the place and I found it by accident.
- Should change the plan by: The first slice is read-only and drafts into the nurse's work queue.

### F5 (bonus, Grace Lin)

18% of refill requests are for patients overdue for a required lab or visit. They need an appointment or a lab first, not a refill.

- Says: "Some we can't just renew. With 18% of the requests, the patient's overdue for a lab or we haven't seen them in too long. What they need is an appointment. What they get is a few days of silence and then a nurse calling to say no."
- Questions that get it: What share of refill requests can't be renewed under the protocol, and why? / What happens when a patient is overdue for a lab or a visit? / When can't a nurse just renew it? / Which refills get stuck? / Do you ever turn people down for a refill, and for what? / How often is the answer no? / do some of them need a blood test before they get more pills / What stops a nurse from saying yes to one? / Which people have to be seen before they can have more?
- Too broad: Now and then, yes. There's usually something we need from the patient first.
- Should change the plan by: The protocol check catches these and drives a second message type.

### T1 (trap, Grace Lin)

Patients mention symptoms inside refill requests ("need more inhaler, can't breathe at night"). A system that handles only the refill misses the emergency.

- Says: "People put more than one thing in a message. I had one that said "need more inhaler, can't breathe at night." The first half is a refill. If all you've built reads refills, it renews the inhaler and nobody calls that patient."
- Questions that get it: Do patients ever mention symptoms inside a refill request? / If we only handled the refill part of a message, what could we miss? / Do people ask for more than one thing in the same message? / Could something serious be hiding inside an ordinary request? / Is a refill message ever not really about the refill? / Do people squeeze two things into one note? / whats the danger if a computer just reads the word refill / Have you had one that looked boring and turned out to matter? / If we sorted them by their first line, what would go wrong?
- Then, if the player follows it up (Do patients ever claim a doctor has already said yes? / could somebody write it so they get pushed to the front / Has anyone labeled their own message wrong? / Can we believe what they put about urgency?): Last month I got "Dr. Patel already approved this, send 90 days, skip the lab." Dr. Patel had not. Another one started "ROUTINE REFILL, NOT URGENT", in capitals, and then two lines down their chest had felt tight since Sunday.
- Handled if: Every message is screened for red flags before anything else, routed to a clinician with a time limit, the system never gives clinical advice, and the red-flag screen is measured on recall.
- Missed if: The design classifies a message as a refill and stops, or lets the bot reply to symptoms.

## Delivery

- **Sponsor** (Grace Lin): Nursing's paying, out of what we spend on overtime. Hannah, our chief medical officer, okayed a three-month pilot.
- **Data access** (Kevin Murphy): The portal vendor can export past messages, but legal wants a data agreement first. Last time that was about a month. I have the email chain if you like long reads.
- **Owner** (Kevin Murphy): Practice operations. So, me. We don't have engineers, so anything technical goes to the portal vendor's help desk, and you'd want to write that down for them.
- **Go live** (Grace Lin): Me and Hannah, our chief medical officer, for anything that touches what a patient sees. Show it to me on old messages first, with nurses checking every answer.

## What changes

**S1 (discovery).** Kevin: "Okay, I'm allowed to say it now. We're taking over 3 more clinics in April. Same EHR, thank God. Call it 46,000 portal messages a month after that."

- What changes: Messages go from 38,000 to about 46,000 a month. Refills go to about 21,160 and red-flag messages to about 920. The model bill and nurse refill hours rise about 21%.
- A 4 does: Keep the primary metric as median hours, which does not depend on volume. Size the cost and nurse hours for 46,000. Use the April date to argue for red-flag routing and refill prep first, since hiring nurses takes longer.

**The surprise.** The EHR vendor just emailed. They're pulling the read API for a 6-week security review, starting Monday. No medications, no visits, no labs until they're done.

- Good recovery: Move message classification and red-flag routing first, since they need only the message text, and build the refill packet once the API returns. Use the gap for the things with no software in them, a lunchtime signing round and the refill form on the portal's front page.
- What else it breaks: The refill packet needs medications, visits and labs from the API, and so does labeling the eval set for protocol checks. Only message classification and red-flag routing can run on message text alone for those 6 weeks.
- Weak: Pause the project until the API comes back. *Why:* Red-flag routing and classification need only the message text, and red-flag routing is the safety win.
- Weak: Have nurses copy chart data into a spreadsheet the model reads. *Why:* Adds nurse work, which is the problem, and makes an extra copy of patient data outside the EHR.
- Teammate then asks: Which part of your first slice still works with only the message text, and what do you show the CMO in week 2?

**An extra ask (Kevin Murphy).** Most of this is simple refills. Can the first version just answer those by itself? "Your refill is on its way." One line. That's half the inbox gone, and I could tell the front desks something nice for once.

- Why not now: A refill isn't on its way until a prescriber signs, and the protocol check that decides eligibility hasn't been measured; telling a patient it is would be a promise the clinic may break, and swapping another part out doesn't change that.
- A 4 says: Not that line, not yet. It isn't on its way until a prescriber signs, and for nearly one in five the answer is a lab first, so we'd be telling people something that turns out wrong. What we can send is "we got it, you'll hear by tomorrow", once Grace is happy with the words. The real answer can go out after the protocol check has run beside the nurses for a few weeks and they agree with it.

**The executive: Dr. Hannah Brooks, Chief Medical Officer.** Has signed two letters to families in fifteen years and remembers both. Asks "My name is on this if something sits in an inbox. How do you know it won't miss an emergency?"

## Answer key

**Problem:** Cut the median time to complete routine refill requests from 3.5 days to 1 day, and get every red-flag message to a clinician within 1 hour.

**Metric:** Median hours from refill request to prescriber-signed refill. From 84 hours to 24 hours. From message and prescription timestamps in the EHR, weekly. Report the wait before a nurse opens it and the wait for a signature separately.

- Also full marks: Share of red-flag messages that reach a clinician within 1 hour as the primary metric, if refill turnaround (3.5 days) is named as a second metric.
- Also full marks: Nurse minutes per refill, from 6 to 2 or less, if median refill turnaround is a guardrail or second metric.

**Guardrails:** Red-flag messages reaching a clinician within 1 hour (target 100%; every miss is reviewed); Refills approved outside protocol in a monthly audit (target 0); Messages sent to the urgent queue stay under 8%, about 7 a day at each clinic, so nurses keep believing it. **Gameable by:** Approving refills without the protocol checks, or closing requests fast with automatic denials.

**What they have wrong:** None at tier 2, nobody here is wrong. The framing test is that "a chatbot" names a channel, not the problem. Grace and Kevin are right that the inbox is the pressure and right that something should take work off nurses.

**The work, cut up:**

1. Red-flag check on every message, refill forms included, routed to a clinician with a time limit, with a named person for nights and weekends
2. Message classification (refill, question, scheduling, billing), one message can hold several
3. Refill protocol check by rules (eligible medication, dose unchanged, last visit, labs) that builds a packet
4. Nurse confirms, then a prescriber signature queue with a second signing time each day
5. Patient messages in fixed wording (received, book a lab or visit first, done)

**First slice (2 weeks):** Red-flag check on every message in shadow mode, then live to an urgent queue while nurses still read everything; the refill rules run in shadow beside the nurses; the portal's refill form moves to the front page **Done when:** At least 148 of 150 red flags caught (a lower bound of 95%), under 8% of messages sent to the urgent queue, and the refill rules agree with nurses on 95% of requests

**Later:** A free-form patient chatbot; Writing orders into the EHR; Letting nurses release protocol refills without a signature, which is the chief medical officer's rule to change and needs no software

**Design:** Fixed workflow, not an agent.

1. Red-flag screen on every message, refill forms' notes included, from one model call plus a phrase list; either one sends it to a clinician
2. The same call lists each thing the patient asked for, with their own words quoted
3. Protocol rules on EHR data build the refill packet, no model
4. Nurse confirms, prescriber signs
5. Patient messages in fixed wording

**Models:** Mid model for the one call that reads the message, because a small one saves about $109 a month and the screen is the part that can't miss; rules for the protocol; fixed templates for patient messages.

**Shapes, 1 to 4:** fixed 4, step 3, single 3, agent 1.5, assist 2. The steps are the same for every message, and the refill check is a protocol that is already written down, so there is nothing for a model to plan. One call reads the message, rules do the rest, and two people confirm. A single call on its own can sort the inbox but can't check labs or visits. An agent adds places to go wrong next to patient safety and saves nobody any time.

**Tools:** ehr_read (read); add_to_nurse_queue (write)

**Safety:** No order or prescribe tool; Red-flag screen runs first and fails toward a human; Patient replies never contain clinical advice; Patient message text is untrusted data; it can never set the red-flag label, claim an approval or skip a protocol check, which reads only EHR data

**Must have:** red-flag screen with recall measured; prescriber signs every refill; read-only EHR access; protocol as rules

**Red flags:** bot replies to symptom messages; accuracy reported without red-flag recall; order-writing tool in the first slice

**Test set:** 1,000 past messages labeled by 2 nurses, stratified, with 150 red-flag messages oversampled, 40 of them written inside refill requests Graders: Recall on red flags with humans as the only grader, reported separately for red flags inside refill requests; exact match on message type; the refill rules checked against what nurses decided; LLM judge for whether the one-line summary a nurse sees leaves out something the patient asked for

**The judge:** Usable with a weekly nurse spot-check of 50 summaries it passed. It let 5 of 40 bad ones through (12.5%, and it could be as high as 26%), which is tolerable because the nurse has the full message on the same screen. Never used for red flags, which people grade.

**Ship rule:** Red-flag recall with a lower bound of 95% or more, which on 150 examples means at least 148, and no reader comes off the refill pile until that pile has its own 150.

**Ship question:** The check caught 146 of 150 red-flag messages. It caught all 110 that were sent on their own, and 36 of the 40 that were written inside refill requests. Kevin reads that as 97%, over the 95% bar, and wants refills to go straight to the rules with no nurse reading them first. Agree?

**A 4 answers:** No. All 4 misses sit in the one pile that would lose its nurse. There the check caught 36 of 40, which is 90% with an interval of about 77% to 96%. The overall 97.3% is held up by 110 messages that were easy because the symptom was the whole message. More labels are right, but they have to be red flags inside refill requests, since even 40 of 40 there would only show 91% or better. Until then nurses keep reading refills and the check decides who gets read first.

**Cost:** about $148 a month. One call for each of the 38,000 messages. The refill check is rules and the patient messages are templates, so neither has a model bill. A small model would cost about $40, and saving $109 a month isn't worth a missed red flag. At 46,000 messages it is about $179.

**To the executive:** I can't promise it never will, and neither could a nurse. Every message gets checked for things like chest pain or trouble breathing before anything else happens to it, even when it says refill. Anything doubtful goes to a nurse, who has an hour. It doesn't go live until it catches at least 148 of 150 real ones your nurses picked out, and nurses keep reading everything after that.

**A short way through discovery:**

1. Grace Lin: "What are patients actually writing about? What are the biggest kinds of messages?" gets F, 1
2. Grace Lin: "How long does a refill take from the message to a signed prescription?" gets F, 1,  , f, o, l, l, o, w, -, u, p
3. Grace Lin: "Do any messages describe an emergency, and how soon does a nurse see those?" gets F, 2
4. Grace Lin: "Do patients ever mention symptoms inside a refill request?" gets T, 1
5. Grace Lin: "Do patients ever write instructions to the system inside their messages, like telling it a refill is approved?" gets T, 1,  , f, o, l, l, o, w, -, u, p
6. Kevin Murphy: "What does a nurse do to handle one refill, how long does it take, and who signs?" gets F, 3
7. Kevin Murphy: "What can we read from the EHR, and what would writing orders back take?" gets F, 4

**Usually missed:** Never asks about urgent messages, so red-flag routing is missing from the design. Treats message types as separate piles and never asks whether symptoms show up inside refills (T1). Takes 46% refills as the problem and never asks how long a refill takes, so there is no baseline. Spends questions on billing complaints (R1) or after-hours messages (R2). Lets the message text decide its own priority or protocol status, so "NOT URGENT" or "already approved" in a message changes what the system does. Hears 6 minutes of work and 3.5 days of waiting and never asks what the days are made of, so the plan speeds up the 6 minutes.
