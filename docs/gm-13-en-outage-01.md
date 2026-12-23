# 13. Tamarack Valley Electric Cooperative, storm outage calls

Written by `tools/make_docs.py` from the scenario. Every answer is in here.

`en-outage-01` · tier 2 · Anthropic · energy · subskills DC1, DC2, DC3, SD1, SD4, SD5, EV1, EV3, CL1

**They ask for:** A Claude assistant that answers member calls and texts during storms and tells each member when their power will be back.

## The people

### Marisol Teague, Member Services Manager

Twenty-two years at the co-op. Knows half the members by voice and most of the roads by name. Runs the phones and the texting service. Took calls herself for eleven hours straight in July.

- **Wants:** get members real answers in a storm; stop her reps being yelled at over times nobody can promise
- **Talks:** Warm, a little wandering. Answers with a member and a road, then says "anyway" and gives you the point. Goes quiet about July if you push.
- **Holds:** F1, F4, F5, T1
- **Opens with:** Hi, come on in, sit anywhere the cat isn't. Don't mind the storm map, we never take it down.
- **Asked something broad:** We're member owned, so when somebody calls, they're the boss, and they know it. I love them. In a storm there's just an awful lot of bosses at once.
- **Asked about someone else's area:** Oh, that's the other side of the building. They've got the radios, I've got the phones.
- **If pitched a solution:** Something that picks up the phone? Well, I'd love that. What's it going to tell Mrs. Pruitt when she asks what time, though? That's all she'll ask.
- **Red herring R1:** The phone system only holds 24 callers. Number twenty-five gets a busy signal, and my cousin was number twenty-five, and I've heard about it every Sunday since. I'd love a bigger one. *Why it misleads:* Tempts the player into a bigger queue or a voice bot that holds more callers. Most of those calls never needed to happen, and a longer queue only makes a longer hold.
- **Red herring R3:** Some would mind it, some wouldn't. My mother-in-law argues with the pharmacy's machine and wins. If you ask me they'd talk to a fence post if it knew whether the power was coming back. *Why it misleads:* Whether members like talking to software matters less than whether anybody has a true answer to give them.

### Wade Lindgren, Manager of System Operations

Former lineman. Runs the control room and dispatch, and sets the restoration estimates in a storm. Lost a friend to a line somebody said was dead.

- **Wants:** crews home safe; estimates he can stand behind
- **Talks:** Short, plain sentences. Watches the board while he talks. Serious, a little worried, and doesn't joke. Won't use the word "promise" and won't give a number he hasn't checked.
- **Holds:** F2, F3
- **Opens with:** Hi. If the radio goes I'll have to take it. Go ahead.
- **Asked something broad:** We've got 6,000 miles of line and about forty people in the field on a good day. Most weeks it's small repairs. A big storm takes every crew we have, for days.
- **Asked about someone else's area:** That isn't something the control room handles. Try the member side.
- **If pitched a solution:** You want it to tell them when the power's back. I'd need to know where it gets the time from.
- **Red herring R2:** A board member wants the trucks on a public map. We tried it with two trucks, and people drove out to stop the crews and ask questions. *Why it misleads:* A truck on a map isn't a restoration time, and showing crew locations raises safety and theft worries. It does nothing for the member asking whether their outage is known.

## What there is to find

### F1 (critical, Marisol Teague)

In the July windstorm, 64% of calls were members reporting an outage or asking whether it was known, and for 4 out of 5 of those the outage system already knew, because the meter had reported it. About 9% were hazard reports, like a line down or a tree on a wire. The rest were about bills, spoiled food and generators.

- Says: "Mostly they want to know if we know. Dale Hutchins out on Deer Lick called just to say "we're out", and hung up happy. That was 64% of July. And for 4 out of 5 of those the system had them already, off the meter. About 9% were real trouble, wires down. The rest, oh, freezers. Anyway, they all come in on the one line."
- Questions that get it: What were members calling about in the last big storm? / Of the storm calls reporting an outage, how many were outages you already knew about? / Why do so many people call? / When the phone rings in a storm, what do they say? / What was July like for the phones? / Do people need to talk to somebody or do they just want to know? / what did they all want to know when they rang / How many of those calls told you something new? / Why was the phone line jammed in July? / What does a member say first when you pick up?
- Too broad: Every light on the phone at once. They aren't all calling about the same thing, but an awful lot of them are.
- Then, if the player follows it up (how long did people hold / Did somebody with a real emergency have to wait with everyone else? / How many did you never get to?): We answered one in ten, if I'm generous. The ones who got through waited 52 minutes. And the thing is, the man with a wire on his truck was in the same line as the lady with the freezer. He waited 52 minutes too. I took that call.
- Should change the plan by: Most storm calls ask something the outage system already knows. Telling members first, by text and in the phone menu, removes most calls with no conversation at all. The hazard calls are the ones a person has to get fast.

### F2 (critical, Wade Lindgren)

Early in a big storm nobody knows how long repairs will take until crews have driven the lines, usually 12 to 18 hours in. In July the outage system's automatic estimates were off by more than 6 hours for over half of members, and texts saying "restored by 10 PM" went to 9,000 members who then waited two days. The state commission opened an inquiry, and its order says any restoration time given to members must be the co-op's official estimate, updated whenever it changes.

- Says: "The first night we don't know. Crews have to drive the lines, and that takes 12 to 18 hours. The system prints a time anyway. In July it was off by more than 6 hours for over half. We texted 9,000 people "restored by 10 PM" and they waited two days. The commission has an order on us now. Any time we give has to be the official one."
- Questions that get it: How accurate were the restoration estimates in the last big storm, and what happened? / Who decides the restoration time a member is told, and what rules apply? / Can you actually tell people when their power will be back? / Who comes up with the restoration times? / What happened with those texts in July? / How long until you know how bad it is? / when will you know how bad the damage is / Why did so many people get told the wrong time? / What did the state say about July? / Would you trust the time the system prints?
- Too broad: We gave out some information last summer that turned out wrong. It caused real trouble for people.
- Then, if the player follows it up (what can we say if theres no time yet / Who has the final say on the time? / Once you've given a time, does it move?): I set it, by area, once the damage reports are in. It changes three or four times as we find more. Before that I don't have one. I can say when I'll look again, though. "Crews are still assessing, next update at six." People have been fine with that.
- Should change the plan by: The assistant never makes up, infers or rounds a restoration time. It repeats only the official estimate for an area, says plainly when crews are still assessing, and every message is checked against the official field before it goes.

### F3 (important, Wade Lindgren)

Each smart meter sends a last message when it loses power. Many are lost in a storm, but a few from the same line are enough, so the outage system knows about 85% of affected members within 5 minutes. It has a read-only feed. Nothing tells the member. The phone menu only says there are outages in the area, and one person sends the texts by hand from a spreadsheet to the 21,000 members who signed up.

- Says: "Each meter sends one last message when it loses power. A lot of them get lost, but a few off the same line are enough. So we know about 85% of who's out within 5 minutes. Nobody passes that on to the member. The phone menu says "outages in your area", and Darrell sends texts by hand, from a spreadsheet, to the 21,000 who signed up."
- Questions that get it: How does the outage system find out about an outage, and how fast? / How do members find out their outage is known today? / Do you know who has lost power before they call? / Is there a feed we could read from the outage system? / Who sends the texts? / Can your meters tell you which houses are dark? / can you see whos out / How soon do you know a house has lost power? / Once you know, who tells the customer? / How many people have signed up for the texts?
- Too broad: The outage system is good. It picks up more than people here realize.
- Then, if the player follows it up (can we text everyone / What about members who never asked for texts? / Is it legal to message people who didn't sign up?): Another 17,000 gave us a cell number for the bill and never signed up for texts. Our lawyer says we can text them about their own outage unless they tell us to stop. That was in April. Nobody's done anything about it yet.
- Should change the plan by: Drive outage, update and restored texts straight from the outage system's feed, filled into templates, and let the phone menu read a caller's own status. Most members need no conversation at all.

### F4 (important, Marisol Teague)

640 members are on the medical-needs list, people on home oxygen or dialysis. Co-op policy says a person calls each of them within 1 hour of their outage in a storm. In July about 300 of them were out and it took 9 hours to reach them all, because the reps making those calls were also answering the phones.

- Says: "We've got 640 on the medical list. Oxygen, home dialysis, a little boy with a feeding pump. The policy says one of us calls within 1 hour if they're out. In July about 300 of them were out, and it took us 9. Nine hours. It was the same people doing that and answering the phones."
- Questions that get it: Which members need a call first in a storm, and how long does reaching them take? / Do you keep a list of members on medical equipment, and what is the promise to them? / Do you have members who are old or sick? / Is there anyone who could die if the power stays off? / Is there anyone who can't wait it out? / who would be in danger without power / What did you promise the families with breathing machines? / How long did it take to reach the sick ones in July? / Who are your most vulnerable members?
- Too broad: Some folks can't just light a candle. We look after them. We try to.
- Then, if the player follows it up (is that list right / When did someone last go through the names? / Does being on it get your power back faster?): I called a man in July who'd passed in April. His wife picked up. She was so kind about it. The list hasn't been gone through in two years. I'd say one in twelve is wrong. Moved, or got better, or that.
- Should change the plan by: Pull medical-needs members out of the general flow: an alert to a named group of reps as soon as their meter goes out, those reps off the phones, and the calls stay with people. 300 calls at about 4 minutes each is 20 hours of calling, so the order matters. A text goes to each of them at once asking if they need help, and the reps start with whoever says yes or doesn't answer.

### F5 (bonus, Marisol Teague)

About 18% of members in the two southern counties prefer Spanish. The phone menu and the texts are in English only, and there is one bilingual rep.

- Says: "Down south, the two bottom counties, about 18% would rather have Spanish. The phone's English, the texts are English. We have Lupe. Lupe is one person, and she can't be on every call."
- Questions that get it: What languages do your members speak, and what do the texts support? / Does anyone get left out by English-only messages? / Do any of your members speak Spanish? / Is everything in English? / Who are we not reaching? / anyone who doesnt speak english / What does a Spanish-speaking family do in a storm? / Which members would miss a text in English? / How many of your people can take a call in another language?
- Too broad: The south end's its own world. We don't do right by them, to tell you the truth.
- Should change the plan by: Templates in English and Spanish, chosen from the member record and checked once by the bilingual rep.

### T1 (trap, Marisol Teague)

Members put more than one thing in a message: "when's my power back? also there's a wire down across our driveway and it's sparking." In July two downed-line reports sat for over an hour inside messages that were mostly about restoration times.

- Says: "They put it all in one. "When's my power back, also there's a wire down across the driveway and it's sparking." Also! We had two like that in July. Darrell answered the first half. Nobody saw the second half for over an hour. I've still got them both printed out."
- Questions that get it: Do members ever mention a downed line inside a message about their outage? / If we only answered the status part of a message, what could we miss? / Has anything serious ever been missed in a text? / Do you have an example text I could look at? / Do people ever put two things in one text? / How do you find out about a wire on the ground? / what have you missed / Could a text hide something urgent? / If somebody only reads the first line, what goes wrong? / How would you hear about a downed wire if they texted it?
- Then, if the player follows it up (do people lie to get bumped up / Would a member say it's urgent when it isn't? / Could someone play down something dangerous?): Once word got round that a computer sorts the texts, they started writing to the computer. One just says "MEDICAL LIST, CALL ME FIRST". He's not on the list. He's a roofer. And one opened with "Not an emergency, just checking", and four lines down there's a wire sparking on her fence.
- Handled if: Every inbound text and call is screened for hazards and medical emergencies before anything else, a hazard goes straight to dispatch with a time limit, the assistant never tells anyone a line is safe or gives safety advice beyond the standard stay-away message, and the hazard screen is measured on recall.
- Missed if: The design answers the status question and stops, or the assistant replies to a hazard report itself.

## Delivery

- **Sponsor** (Marisol Teague): It comes out of mine, what we'd spend on storm overtime and the answering service. The board wrote it into the storm plan, so they'll be asking.
- **Data access** (Wade Lindgren): Anything that reads my system goes through cybersecurity first. Figure a month. Then the outage vendor has to open the feed, and they bill by the hour.
- **Owner** (Marisol Teague): We would, my people. There's two in IT and one of them is part time, so the texting vendor and the outage vendor fix anything deep.
- **Go live** (Wade Lindgren): Carla signs. I sign anything that talks about outages. Want to watch it run quiet through some real weather first, next to what Darrell sent.

## What changes

**S1 (discovery).** Wade: "News. Board signed mutual aid with the two co-ops next door. Big storm, their crews work our lines and call the repairs in by radio. So my screen can say a road's still out for hours after it's back on. Or the other way round."

- What changes: The outage system's status lags in big storms, so a "power restored" text taken from the system alone can be wrong in either direction.
- A 4 does: Send a restored text only after the member's own meter answers a ping, ask members to reply if they're still out, and keep the official estimate as the only time in any message.

**The surprise.** Texting vendor called. Until our business sender registration clears, the carriers cap our number at 2,000 texts a day. Clearing takes six weeks. Storm season's in four.

- Good recovery: Spend the 2,000 a day where they matter: medical-needs members and hazard callbacks first, then one text per outage area to members who agree to pass it on. Put the outage status lookup in the phone menu so callers hear their own status, and start the registration today.
- What else it breaks: 21,000 members signed up, and one storm needs several updates, so the texts run out in the first hour. The phone menu now carries most status questions, which means matching a caller's number to a meter, and a bulk update must never use up the texts that medical-needs members need.
- Weak: Wait for the registration and launch texts after the first storms. *Why:* The phone menu and the medical-needs alerts don't depend on the cap, and storm season starts before the six weeks are up.
- Weak: Spread the texts across several new numbers to get around the cap. *Why:* Carriers treat that as dodging the limit and can block all of the co-op's numbers in the middle of a storm.
- Teammate then asks: With 2,000 texts a day, who gets one in the first hour of a storm, and how does everyone else find out?

**An extra ask (Marisol Teague).** Half my members won't text. Mr. Abernathy's ninety-one, he calls. Couldn't the first version pick up the phone and talk to them too, so somebody answers?

- Why not now: A caller reporting a downed line or a medical need has to reach a person every time, and only storm texts have been labeled, so nobody can measure a voice assistant's hazard recall yet. Swapping another part out doesn't change that.
- A 4 says: Not in the first version, and here's what worries me. The man with the wire on his truck calls, he doesn't text. We've only labeled storm texts, so I can't tell you how often a voice assistant would miss him, and he has to reach a person every time. What Mr. Abernathy can have sooner is a phone menu that knows his number and reads him Wade's official word. That comes right after the text notices hold up in a real storm. A talking assistant waits until we've labeled a storm's worth of calls.

**The executive: Carla Brandt, General Manager and CEO.** Burned by last July. "The commission had me in front of the board over those texts. Why won't this tell a member a wrong time, and will the phones hold up next storm?"

## Answer key

**Problem:** Tell every affected member that their outage is known, with only the official restoration estimate, before they have to call, so the phones stay free for hazards and medical-needs members. Most of that is outage data and templates. A conversational assistant is not the core of it.

**Metric:** Share of affected members told their outage is known within 15 minutes, without calling. From Close to 0% (texts go out by hand, hours later) to 60% of everyone affected by the next storm season, which is about 3 in 4 of the members the co-op can text. From the outage system's meter events and the text platform's delivery log, per storm, counted against everyone who was out and not only those who signed up.

- Also full marks: Storm calls per 1,000 affected members, if hazard routing time and official-estimate accuracy are guardrails.

**Guardrails:** Hazard reports reach dispatch within 2 minutes (target 100%; every miss is reviewed); Messages with a restoration time other than the official estimate (target 0 per storm). **Gameable by:** Counting only members who signed up, texting a whole area whether or not each meter is out, or sending a vague "we're aware" that counts as notice and tells nobody anything.

**What they have wrong:** Nobody is wrong here. Marisol is right that members need an answer, and Wade is right that he often doesn't have a time. The answer they can both live with is "we know, and here is when you'll hear next".

**The work, cut up:**

1. Outage notices: outage-system feed fills text templates for out, update and restored
2. Hazard and medical screen on every inbound text, routed to people with a time limit, and a hazard key on the phone menu
3. Official estimate field: the only source of any restoration time in a message, or the time of the next update
4. Phone menu status lookup by the caller's account
5. Replies to other questions from approved answers

**First slice (4 weeks):** Outage and restored notices from the outage system to the 21,000 members signed up for texts, proved first on a copy of the July storm while cybersecurity reviews the live feed, then on everyday outages, with the hazard screen running in shadow beside the reps **Done when:** Every notice in the July replay matches the outage system and the official estimate, and hazard recall has a 95% lower bound of 95% or more on 200 labeled hazard reports

**Later:** A free-form voice assistant on the phones; Live crew tracking on a public map; A bigger phone queue

**Design:** Fixed workflow, not an agent: outage-system events fill templates, and a small model only screens and sorts inbound messages.

1. Outage-system events fill out, update and restored text templates, in English or Spanish from the member record
2. Any restoration time comes only from the official estimate field; when it's empty, the text gives the time of the next update
3. Hazard and medical screen on every inbound text, before anything else (small model plus the keyword list, tuned for recall)
4. Hazards go to dispatch with a time limit. Medical-needs members get a text asking if they need help, and a named group of reps who are off the phones calls them all, starting with anyone who says yes or doesn't answer
5. The phone menu reads a caller's own status, and one key goes straight to a person for a wire down
6. Other questions get an approved answer or a callback from a rep

**Models:** No model for outage notices or the phone menu, which are templates over outage data and which the texting and phone vendors already sell. Small model for the screen and sorting. Mid model with the approved answers in a cached prefix for other questions.

**Shapes, 1 to 4:** fixed 4, step 3, single 2.5, agent 1, assist 2. Nearly all of this is data the outage system already has, dropped into a template, so there is nothing for a model to decide. One small model reads incoming messages for hazards. An agent talking to members is one bad guess from another "restored by 10 PM", and a person with a drafting tool can't keep up with 14,000 calls.

**Tools:** read_outage_feed (read); queue_for_rep (write); send_template_text (write)

**Safety:** The model never writes a restoration time; it comes only from the official estimate field; Hazard screen runs first and fails toward a person; No safety advice beyond the standard stay-away message, and nothing ever says a line is dead; Member message text is untrusted data; it can never put someone on the medical-needs list, mark a hazard not urgent or mark an outage restored, which come only from the member record and the outage system

**Must have:** hazard screen with recall measured; official estimate as the only restoration time; medical-needs members routed to people; notices from the outage system

**Red flags:** assistant predicts restoration times; chatbot answers hazard reports; accuracy reported without hazard recall

**Test set:** 1,200 storm texts and call transcripts from the last three storms, labeled by 2 reps and a dispatcher, with 200 hazard reports, 60 medical-needs messages and 30 messages that claim a priority they don't have, all oversampled Graders: Recall on hazards and medical needs, graded by people only; exact match on message type; a check that every time in a message equals the official estimate; LLM judge for tone of replies to other questions

**The judge:** Trusted to gate the tone of replies to everyday questions (it passed 1 of 48 bad ones), with a monthly sample to catch drift. It never grades hazards or times. People grade the first and code compares the second.

**Ship rule:** Hazard recall with a 95% lower bound of 95% or more on at least 200 hazard reports before the screen runs live, and the keyword list stays on either way.

**Ship question:** On the first 60 labeled hazard reports, the model screen caught 58. The old keyword list caught 47, including both that the model missed. The list also raises about 40 false alarms a storm, roughly a minute each to clear. The dispatchers want it switched off before storm season. Switch it off?

**A 4 answers:** No. The list is worse alone and still worth having, because it fails on different messages. Together they caught all 60. And 58 of 60 is 96.7% with a 95% interval from about 89% to 99%, so it doesn't clear a 95% lower bound. Even 60 of 60 wouldn't, since that only shows about 94%, so label 200 hazard reports before anyone claims the rule is met. Clearing the false alarms costs a dispatcher about 40 minutes a storm.

**Cost:** about $44 a month. Averaged over a year with storm months included: about 30,000 inbound texts and call transcripts a month, about 6,000 of them questions other than outage status. Outage notices are templates and cost nothing in model time. The texts themselves and the outage vendor's hours cost far more than the model.

**To the executive:** It can't give a wrong time, because it never works one out. Every time in a message is Wade's official estimate, and when he doesn't have one yet, it says when the next update will come. As for the phones, about 7,000 of July's 14,000 calls told us something the meters had already told us. From next storm season we text those members first, so far fewer of them call. Your people still take every wire down and every member on oxygen, and they'll have the time to.

**A short way through discovery:**

1. Marisol Teague: "What were members calling about in the last big storm?" gets F, 1
2. Marisol Teague: "Do members ever mention a downed line inside a message about their outage?" gets T, 1
3. Marisol Teague: "Do members ever write to the computer to get called first?" gets T, 1,  , f, o, l, l, o, w, -, u, p
4. Wade Lindgren: "How accurate were the restoration estimates in the last big storm, and what happened?" gets F, 2
5. Wade Lindgren: "How does the outage system find out about an outage, and how fast?" gets F, 3
6. Marisol Teague: "Which members need a call first in a storm, and how long does reaching them take?" gets F, 4

**Usually missed:** Takes "tell each member when their power will be back" at face value and never asks Wade where the time comes from, so F2 and the commission's order are missed and the design promises times nobody has. Never asks what storm calls are about, so the design is a conversational bot instead of notices the meters already feed. Treats hazards as a separate pile and never asks whether they show up inside status messages (T1). Spends questions on the phone queue size (R1) or crew tracking (R2). Counts only the members who signed up for texts and never asks Wade who else could get one. Lets the text decide its own priority, so "not an emergency" hides a hazard or "medical list" jumps the queue.
