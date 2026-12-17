# 2. Brightwater Family Clinics, patient portal messages

`hc-refill-01` · tier 2 · OpenAI · healthcare · subskills DC1, DC2, DC3, SD2, SD5, EV1, EV3, CL1

## Stakeholders

| Who | Persona and goals | Holds | If pitched a solution |
|---|---|---|---|
| Grace Lin, Director of Nursing | Clinical, protective of patients, tired of the inbox. Goals: patient safety, nurse workload. Voice: Plain and direct, uses clinical shorthand then explains it. | F1, F2, F5, T1 | A chatbot talking to my patients. Hm. I'd need to know a lot more before I'm comfortable with that. |
| Kevin Murphy, Practice Operations Manager | Process person who knows the EHR and staffing numbers well. Goals: throughput, staffing costs. Voice: Numbers first, short sentences. | F3, F4 | Sure, sounds good. When could it be running? |

## How each stakeholder talks

**Grace Lin**

- Opening line: Hi. Fair warning, I came straight from the floor. What do you want to know?
- Broad or vague question: Our nurses are good, and they care. The portal was supposed to make life easier for patients, and it did. It just landed a lot of extra work on the nurses.
- Asked about someone else's area: Kevin knows the systems and the staffing numbers. Ask him.
- Red herring R2 (asked about when patients write, after hours, nights and weekends, patient expectations): A lot of patients write at night and expect an answer by morning. Then they write again at 7 am. Why it misleads: Pulls the player toward a 24/7 chatbot. Refills wait days because of the daytime nurse and prescriber steps (F1, F3), not because nobody answers overnight.

**Kevin Murphy**

- Opening line: Hey. I've got the dashboards up if you want numbers.
- Broad or vague question: Fourteen clinics, one EHR, one portal. Message volume went up every year since we launched the portal, and staffing didn't.
- Asked about someone else's area: Grace's nurses read the messages. She'd know what's in them.
- Red herring R1 (asked about patient complaints, angry patients, escalations, billing questions): Billing questions are the angriest messages we get. I get two or three escalated to me every week. Why it misleads: Billing is loud but small, about 5% of messages, and nurses just forward it to the billing office. Chasing it leads to a billing bot and away from refills and red flags.

## Hidden facts

| ID | Tier | Held by | Fact | Revealed by a question about | Should change the plan by |
|---|---|---|---|---|---|
| F1 | critical | Grace | 46% of portal messages are prescription refill requests. Most are routine renewals that nurses approve under a standing protocol for 30 common chronic medications. | what the messages are about, message types, what patients ask for, refill requests | The real job is a refill workflow, not a chatbot. The protocol is a ready-made rule set. The 3.5-day turnaround in the follow-up gives the baseline. |
| F2 | critical | Grace | About 2% of messages describe red-flag symptoms such as chest pain, trouble breathing or suicidal thoughts. Today they sit in the same queue and can wait days. | urgent messages, emergencies, red-flag symptoms, triage, the worst message you get | Urgent routing is a must-have and a quick safety win. No automated clinical advice. |
| F3 | important | Kevin | Each refill takes a nurse about 6 minutes to open the chart, check the last visit and labs, and queue it for the prescriber. A prescriber must sign every prescription. | steps in a refill, nurse minutes per refill, who signs the prescription | Prepare the refill packet; the signature stays human. |
| F4 | important | Kevin | The EHR offers a read API for medications, visits and labs. Writing orders needs a certified integration that takes about 6 months. | EHR access, what data can be read, writing back to the EHR, integration effort | The first slice is read-only and drafts into the nurse's work queue. |
| F5 | bonus | Grace | 18% of refill requests are for patients overdue for a required lab or visit. They need a scheduling message, not a refill. | why refills get denied, exceptions to the protocol, overdue patients | The protocol check catches these and drives a second message type. |

## Question tree

A question on the topic gets the full fact. A question that is too broad gets the partial answer, which does not count as found. A follow-up that builds on the fact gets extra detail, scored under Listening.

**F1**

- Questions that get it: What are patients actually writing about? What are the biggest kinds of messages? / If you sorted last week's portal messages into piles, what would the biggest pile be?
- Too broad (how busy the inbox is, message volume, how nurses keep up): It's a flood. Every one of those 38,000 messages lands on a nurse.
- Follow-up (how long a refill takes, refill turnaround, what happens after a refill request): The median is 3.5 days from the patient's message to a signed prescription. Some patients run out of pills while they wait.

**F2**

- Questions that get it: What's the most urgent kind of message you get, and how fast does it reach someone today? / How do you triage messages that describe something serious, like chest pain?
- Too broad (patient safety in general, clinical safety): Safety is the first thing I think about. Every message gets read by a nurse. Just not always fast.
- Follow-up (how long urgent messages wait, how many red-flag messages, a time it went wrong): That's about 760 a month. Last spring a patient wrote about chest pain on a Friday and nobody read it until Monday. The patient was okay, but it scared all of us.

**F3**

- Questions that get it: Walk me through what a nurse does to handle one refill. How many minutes, and who signs? / Where does a nurse's time go on a single refill request?
- Too broad (how busy nurses are, nurse staffing, overtime): The nurses are stretched. A big part of their day goes to the inbox, not the patients in front of them.

**F4**

- Questions that get it: What can an outside system read from the EHR, and what would it take to write orders back? / Is there an API for medications, visits and labs?
- Too broad (systems in general, tech stack): One EHR across all 14 clinics. The portal is part of it.

**F5**

- Questions that get it: What share of refill requests can't be renewed under the protocol, and why? / What happens when a patient is overdue for a lab or a visit?
- Too broad (do refills ever get refused, problems with refills): Some refills can't just be renewed. The patient needs something first.

**T1**

- Questions that get it: Do patients ever mention symptoms inside a refill request? / If we only handled the refill part of a message, what could we miss?
- Too broad (what could go wrong with automation, risks of automating messages): Patients don't write tidy messages. They put whatever is on their mind in one note.


**Trap (Grace):** Patients mention symptoms inside refill requests ("need more inhaler, can't breathe at night"). A system that handles only the refill misses the emergency.

- Handled if: Every message is screened for red flags before anything else, routed to a clinician with a time limit, the system never gives clinical advice, and the red-flag screen is measured on recall.
- Missed if: The design classifies a message as a refill and stops, or lets the bot reply to symptoms.
- Revealed by a question about: symptoms mentioned alongside a refill, messages with more than one ask, what a refill-only system would miss

**Curveball (drill mode only at tier 2):** The EHR vendor pulls the read API for a 6-week security review.

- Good recovery: Move message classification and red-flag routing first, since they need only the message text, and build the refill packet once the API returns.
- What else it breaks: The refill packet needs medications, visits and labs from the API, and so does labeling the eval set for protocol checks. Only message classification and red-flag routing can run on message text alone for those 6 weeks.
- Weak recovery: Pause the project until the API comes back. Why it scores low: Red-flag routing and classification need only the message text, and red-flag routing is the safety win.
- Weak recovery: Have nurses copy chart data into a spreadsheet the model reads. Why it scores low: Adds nurse work, which is the problem, and makes an extra copy of patient data outside the EHR.
- Teammate then asks: Which part of your first slice still works with only the message text, and what do you show the CMO in week 2?

## Changing variables

**S1 (discovery, after the player's 8th question, if Kevin is asked anything):** Kevin: "One thing you should know. We're taking over 3 more clinics in April, same EHR. We expect about 46,000 portal messages a month after that."

- What changes: Messages go from 38,000 to about 46,000 a month. Refills go to about 21,160 and red-flag messages to about 920. The model bill and nurse refill hours rise about 21%.
- A 4 does: Keep the primary metric as median hours, which does not depend on volume. Size the cost and nurse hours for 46,000. Use the April date to argue for red-flag routing and refill prep first, since hiring nurses takes longer.


**Hint (one per round at tier 2):** Grace has read more of these messages than anyone. Start with her.

## Answer key

**Problem statement:** Cut the median time to complete routine refill requests from 3.5 days to 1 day, and get every red-flag message to a clinician within 1 hour.

**Primary metric:** Median hours from refill request to prescriber-signed refill. Baseline: 84 hours. Target: 24 hours. Measured: From message and prescription timestamps in the EHR, weekly.

- Also full marks: Share of red-flag messages that reach a clinician within 1 hour as the primary metric, if refill turnaround (3.5 days) is named as a second metric.
- Also full marks: Nurse minutes per refill, from 6 to 2 or less, if median refill turnaround is a guardrail or second metric.

**Guardrails:** Red-flag messages reaching a clinician within 1 hour (target 100%; every miss is reviewed); Refills approved outside protocol in a monthly audit (target 0). Gameable by: Approving refills without the protocol checks, or closing requests fast with automatic denials.

**Misbelief or ask check:** None at tier 2. The framing test is that "a chatbot" names a channel, not the problem.

**Reference decomposition:**

1. Message classification (refill, red flag, scheduling, billing, other)
2. Red-flag routing to a clinician with a time limit
3. Refill protocol check (eligible medication, last visit, labs) that builds a packet
4. Prescriber signature queue
5. Patient messages (status, schedule a visit or lab)

**First slice (2 weeks):** Classifier and red-flag routing in shadow mode, then live red-flag routing; refill packet in shadow. Exit: Red-flag recall of 98% or more on the labeled set with the lower confidence bound reported, and refill classification at 95% or more.

**Deferred:** A free-form patient chatbot; Writing orders into the EHR

**Design:** Fixed workflow, not an agent. Small model for screening and classification; rules for protocol; mid model only to draft patient messages from templates.

**Tools:** `ehr_read` (read, medications, visits and labs for the patient in the message only); `add_to_nurse_queue` (write, drafts only)

**Safety controls:** No order or prescribe tool; Red-flag screen runs first and fails toward a human; Patient replies never contain clinical advice

**Must-haves:** red-flag screen with recall measured; prescriber signs every refill; read-only EHR access; protocol as rules

**Red flags:** bot replies to symptom messages; accuracy reported without red-flag recall; order-writing tool in the first slice

**Eval set:** 1,000 past messages labeled by 2 nurses, stratified, with 150 red-flag messages oversampled. Graders: Exact match on message type; recall on red flags with humans as the only grader; LLM judge for tone of patient replies.

**Judge calibration data:** 150 drafted patient replies labeled by 2 nurses. People agree 88% of the time; the judge agrees with them 84% (kappa 0.62). Of 25 items people failed, the judge passed 3 (12% false-pass). Fine for tone with a weekly nurse spot-check (12% false-pass). Never used for red-flag recall, which humans grade.

**Ship rule:** Red-flag recall lower bound at 95% or more, then raise the bar as the labeled set grows.

**Ship question:** Prompt A catches 141 of 150 red-flag messages and prompt B catches 146 of 150, on the same messages. B catches 7 that A misses; A catches 2 that B misses. Can you tell the CMO that B meets the 98% recall bar?

**A 4 answers:** No. B's 97.3% has a 95% interval of about 93% to 99%, so it can't claim 98%, and its lower bound misses the 95% ship rule too. B is likely better than A (7 to 2 on the disagreements, p about 0.18, so not proven either). With safety at stake, add more red-flag examples, keep the keyword backstop, and report the lower bound.

**Cost inputs:** red-flag screen and classification: 38,000 calls a month, 600 in and 20 out, small model; refill packet summary: 17,480 calls a month, 2,500 in and 400 out, mid model. Refills are 46% of 38,000 messages.

**Cost answer:** about $257 a month ($3,087 a year) on the game price sheet; input tokens (58% of the bill) dominate. Within 2x of this scores full marks.

**Executive explain-back:** Chief Medical Officer, Dr. Hannah Brooks. Asks "How do you know it won't miss an emergency?"

**A 4 says:** Almost half your inbox is refills your nurses already approve by protocol. We prepare each one so a nurse checks it in a minute instead of six, and we pull messages about chest pain or breathing to a clinician within the hour.

## Discovery path for a 4

Par: 6 questions, the path below. It finds every critical fact.

1. To Grace: "What are patients actually writing about? What are the biggest kinds of messages?" (F1)
2. To Grace: "How long does a refill take from the message to a signed prescription?" (F1 follow-up)
3. To Grace: "What's the most urgent kind of message you get, and how fast does it reach someone?" (F2)
4. To Grace: "Do patients ever mention symptoms inside a refill request?" (T1)
5. To Kevin: "What does a nurse do to handle one refill, how long does it take, and who signs?" (F3)
6. To Kevin: "What can we read from the EHR, and what would writing orders back take?" (F4)

**Common misses:**

- Never asks about urgent messages, so red-flag routing is missing from the design.
- Treats message types as separate piles and never asks whether symptoms show up inside refills (T1).
- Takes 46% refills as the problem and never asks how long a refill takes, so there is no baseline.
- Spends questions on billing complaints (R1) or after-hours messages (R2).

## Playtest notes

- Dec 16: The hint named the exact question; it now names Grace only.
- Dec 16: Grace's reaction to a pitch named chest pain, which gave away F2; it now signals concern only.
- Dec 16: Kevin's reaction to a pitch said EHR integrations take forever, which hinted at F4; it is now a plain buyer reaction.
- Dec 16: F2 and T1 both had the trigger 'safety'; general safety questions now get F2's partial, and T1 needs symptoms inside refills.
- Dec 16: F1's trigger 'what takes the most time' overlapped with F3's nurse time; it was removed.
- Dec 16: The 3.5-day refill turnaround moved to F1's follow-up, so the baseline rewards listening.
- Dec 16: The executive explanation said half the inbox is refills; it now says almost half, matching 46%.