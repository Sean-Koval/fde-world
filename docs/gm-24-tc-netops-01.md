# 24. Altamira Mobile, network operations alarms

Written by `tools/make_docs.py` from the scenario. Every answer is in here.

`tc-netops-01` · tier 4 · Anthropic · telecom · subskills DC1, DC2, DC3, DC4, SD1, SD2, SD3, SD4, SD5, EV1, EV2, EV3, CL1, CL3

**They ask for:** An AI agent that watches every network alarm, summarizes and correlates them, routes tickets to the right team, and runs the standard fix commands itself.

## The people

### Renata Szabo, SVP of Network Operations

Reports network availability to the CEO every month. Still smarting from last spring's script outage. Short of time, direct, and honest when caught out on a detail.

- **Wants:** fewer and shorter major outages; a NOC that grows without hiring
- **Talks:** Fast and direct. Wants one number and a date. Answers in two or three short sentences and moves on. Businesslike, no jokes.
- **Holds:** M1, F6
- **Believes, wrongly:** M1
- **Opens with:** Come in, sit down. I have twenty minutes. I report on every major outage to the CEO, so that's what I care about.
- **Asked something broad:** The network is good. We beat the availability target most months. A bad month usually comes down to one long outage, and that's what I get asked about.
- **Asked about someone else's area:** That's two levels down from me. One of my people will know.
- **If pitched a solution:** An agent that fixes it at three in the morning without calling anyone. Yes, that's what I want. What do you need from me?
- **Can also tell you** (what success looks like, and the restore time she'd accept): Major outages under two hours, every time. The CEO would like one hour. I'd also like to go a full quarter without explaining a night I wasn't told about. Show me that and I'll defend the budget.
- **Can also tell you** (why this is happening now): We had a poor spring and the board noticed. Then the budget round came, and I could ask for people or ask for this. I knew which one they'd say yes to.
- **Can also tell you** (what the board asked for): More network, same headcount. That was the sentence. One of them asked why anybody still sits up all night. I said I'd come back with a plan, and this is part of it.
- **Can also tell you** (the worst outage and how many there are): We get about one major a month. The worst was last spring, and it was a script of ours. I found out from the CEO. Nikhil was on call, so ask there about what happened.
- **Can also tell you** (what an outage costs): Finance has a figure per hour. I don't quote it, because it leaves out the customers who go somewhere else afterwards. What the regulator does to us is separate, and I do know that one.
- **Can also tell you** (who has the last word on commands): Lars, for anything that changes the network. I sign off on the rollout. If the two of us disagree we both go to the CEO, and we've never had to.
- **Can also tell you** (whether jobs are at risk): No. I told each shift that in person. We add sites every quarter with the same people, and the nights are getting harder. Nobody is being let go over this.
- **Can also tell you** (what counts as a major incident): Customers affected, and for how long. A region is a major. One site usually isn't. The shift manager makes the call on the night, and I read about it at six.
- **Can also tell you** (when she needs to show something): The next quarterly update. It doesn't have to be finished. I need one page with one number on it that has moved, and I need it two days before the meeting.
- **Can also tell you** (what business customers are owed): Service credits. The largest accounts negotiate their own terms, and they read our outage notices closely. Sales runs that. I join the call when an account asks for me by name.
- **Can also tell you** (how the network is growing): More sites every quarter, and more 5G on the sites we already have. Every one of them sends alarms to the same room. That room has been the same size for four years.
- **Can also tell you** (shorter outages or fewer alarms): Shorter outages. Nobody has ever asked me how many alarms we had. If I had to give up everything else in that request, I'd keep that.
- **Can also tell you** (what customers say after an outage): That we told them nothing. They'll forgive an hour if somebody explains it. Our status page said "all systems normal" through one of the big ones, and I got letters about that.
- **Can also tell you** (what happens after a big outage): A written review within two weeks. The shift does the timeline, Lars adds what was changed, and it comes to me with a summary page. I read the summary page.
- **Can also tell you** (what she needs to hear during an outage): What's down, who's on it, when's the next update. Every half hour. I ring in if it's late. I know that doesn't help them, and I do it anyway.
- **Can also tell you** (keeping people on nights): Hard to fill and easy to leave. People do two years and ask for days. I have good engineers in that room and I'd like to still have them next year.
- **Can also tell you** (how they compare with other operators): Middle of the table on availability. Behind the best two on time to restore. We share figures once a year, and I don't enjoy the slide with all of our logos on it.
- **Can also tell you** (other products on offer): Both of our radio vendors have offered me one. Each of them would only watch its own equipment, and each said the other one was the problem. I said no twice in a week.

### Imani Clarke, NOC Shift Manager

Runs the night shift. Has sat on more outage calls than anyone in the building. Notices who is tired before noticing what is red.

- **Wants:** find the real problem in the noise; get the right team on the bridge fast
- **Talks:** Calm, kind and exact. Tells things by the clock. Says plainly what went wrong and is careful not to blame anybody. Tired at the end of a shift, and doesn't joke about it.
- **Holds:** F1, F4, F5
- **Opens with:** Hi, come in, and mind the cable. There's a lot of red on the wall, but nothing serious is down right now.
- **Asked something broad:** We watch the whole network overnight. Most nights it's small faults and we get through them. Then something big goes, and there are never enough of us for the first hour.
- **Asked about someone else's area:** That isn't ours. Somebody on days looks after that.
- **If pitched a solution:** Okay. And when it gets stuck at quarter past three, who does it call? At the moment that's me, so I'd like to know.
- **Red herring R1:** There are 14 dashboards up there. Each new director asks for one screen that shows everything, and we end up with another one. *Why it misleads:* Pulls the talk toward a display project. The time is lost after the root alarm shows up, in finding the owning team, not in how many screens there are.
- **Can also tell you** (what success looks like to her): A night when the right people were on the line before I'd finished writing the time down. And nobody on my shift driving home at seven too tired to be driving.
- **Can also tell you** (the first hour of a big outage): One person opens the bridge line, one works the alarm list, one writes everything down. I keep the time. Then we start calling teams in. Every big one gets a written review, and Renata has those.
- **Can also tell you** (how many are on shift): Nine of us tonight. Days have more, because of the planned work and the meetings. If somebody's off sick I take a desk myself, and then nobody's keeping an eye on the people.
- **Can also tell you** (tickets that go to the wrong team): It happens most shifts. People are kind about it, but they send it back and it starts again. I don't have a count for an ordinary night. For the big ones it's in Renata's reviews.
- **Can also tell you** (alarms everybody ignores): There's a battery alarm out by the reservoir that was red when I started here. Everybody knows it. New people ring somebody about it in their first week, and I let them. It's good practice.
- **Can also tell you** (hearing about a fault from customers): Sometimes. If the call center gets a run of calls from one town, they ring us. It's usually a small site, and when we look, it was on the list all along.
- **Can also tell you** (handing over between shifts): Ten minutes, standing up, with the log open. What gets lost is whatever somebody had a feeling about and didn't write down. So I ask each of them, before they get their coat.
- **Can also tell you** (tools open during an incident): Five, usually. The alarm list, the tickets, the site inventory, the change calendar and the runbooks. Plus the phone. You copy the site name out of one and paste it into the next.
- **Can also tell you** (a night something was missed): In the fall. A power alarm at a hub, a little before four, and it was on the second page. The site ran on batteries until they were flat. Now somebody reads the second page out loud every hour.
- **Can also tell you** (waking people at night): Whoever's on call for the team we think it is. Most of them pick up within ten minutes. They always say they were awake, and they never were. If nobody answers, I try their manager.
- **Can also tell you** (what most tickets are): Power at a site, links that drop and come back, and radios that want a restart. In a storm week it's nearly all power. The big outages are a handful in among those.
- **Can also tell you** (telling planned work from a fault): We look at the change calendar. It's on another screen, so somebody has to think of it. If a crew starts early it isn't on there yet, and we find out by ringing them.
- **Can also tell you** (silencing alarms): You can silence a row for a few hours, with your name on it. That's allowed. People forget to turn them back on, so I go through the silenced ones at five and ask about each.
- **Can also tell you** (declaring a major incident): I do, or whoever is running the shift. Sometimes it's late. You don't want to wake eight people for something that will clear in five minutes, and then it doesn't clear.
- **Can also tell you** (how long a new engineer takes): About six months before I'd leave them alone with it. The screens take a few weeks. After that it's nights, sitting next to Teo, and asking why.
- **Can also tell you** (waiting for approval at night): Less than people think. The duty manager picks up the phone and asks sensible questions. If you want the rule and the times, Lars has both.
- **Can also tell you** (keeping managers up to date): A line every half hour, to a list that gets longer every year. I write it so the engineers don't have to. On a bad night that's most of what I do.
- **Can also tell you** (what would help her shift): Something to keep the log while we talk. We write the times down afterwards, and by morning three people remember three different times. I'd take that tomorrow.
- **Can also tell you** (the hardest part of the night): About four. People read the same line twice. I move them to another desk, or send them outside for five minutes. You can hear it on the phone before you can see it.
- **Can also tell you** (who runs a fix): An engineer does, from the runbook list. They read the site name out loud and somebody else checks it on their own screen. We started doing that after last spring.

### Lars Pettersen, Head of Change Management

Runs the change calendar and the change board. The person who says no, and who keeps the record of having said it.

- **Wants:** no unapproved change touches the network; every change traceable
- **Talks:** Dry and procedural. Short complete sentences, few contractions. Quotes the policy. Funny only by accident, or so it seems.
- **Holds:** F2
- **Opens with:** Lars Pettersen, change management. I am the one who asks who approved it.
- **Asked something broad:** Every change goes on the calendar and every change gets approved. People find it slow. It is slow.
- **Asked about someone else's area:** That is not in my policy. It may be in someone else's.
- **If pitched a solution:** If it runs commands, it makes changes. If it makes changes, it fills in the form.
- **Red herring R3:** The board sits on Tuesdays. A normal change takes about a week. *Why it misleads:* Tempts the player to fight the change process. Incident fixes don't wait for Tuesday; they go through the emergency path or a pre-approved change, which is where the design should fit.
- **Can also tell you** (what success looks like to him): A month in which every line in the calendar has a record, and every record has a name. I have had two such months. I kept the printouts.
- **Can also tell you** (changes approved in advance): There is a short list. Replacing a battery is on it. I sign the type once, after a long time in which nobody has regretted it. Each one still gets a record.
- **Can also tell you** (changes nobody told him about): Twice this year that I know of. One of them had a good reason. It is on the list with the other one.
- **Can also tell you** (seeing recent changes on a site): The calendar can be searched by site and by hour. It is a separate screen, and one must think to open it. I proposed a poster. The poster was not approved.
- **Can also tell you** (whose name is on it): The person named on the record. There must be a person. I once received a request from "the system". I sent it back and asked for the system's telephone extension.
- **Can also tell you** (when the network is frozen): The year-end holidays. Elections. One football weekend, at the request of the marketing department. I send a notice before each. People tell me they did not see it.
- **Can also tell you** (plans for undoing a change): There is a section for it. Some people write "reverse the above". I return those. I also ask whether the plan was tried, and I write down how long they paused before answering.
- **Can also tell you** (what should never be automated): The core sites, and anything that carries emergency calls. That is section four. I wrote section four myself, and I have been asked to make it shorter.
- **Can also tell you** (what auditors look for): That the approval came before the work. They choose ten records at random. Last year they found one with the wrong date on it. It was mine.
- **Can also tell you** (requests he turns down): Outright, few. Most go back with a question and return in better condition. A crew once asked to "tidy up" a ring on the Friday before a holiday. I asked them to define tidy.
- **Can also tell you** (after a change goes wrong): A line is added to the form. The form was one page when I started. It is now four. I can tell you which outage each line came from.
- **Can also tell you** (outside companies on the calendar): They are supposed to be on it. The equipment vendors are good. The tower companies send an email and consider that a record. It is not a record.
- **Can also tell you** (how accurate the calendar is): For what was planned, it is accurate. For when the work ended, less so. People open a record promptly. They close it on Friday, all of them, at four o'clock.
- **Can also tell you** (who sits on the change board): Radio, transport, core, power, the operations center and me. Most of them read the requests. One reads the titles. I have begun to write longer titles.
- **Can also tell you** (what the form asks for): What will change, on which sites, at what hour, who does it, and how it is undone. Priit checks it against the calendar before I see it. Most errors are in the list of sites.
- **Can also tell you** (what people think of his office): That we exist to say no. Mostly we write down who said yes. People are friendly to me in the corridor and then they take the other corridor.
- **Can also tell you** (why the policy exists): Before my time, two crews each took down what they believed was the spare ring. A region was silent until lunch. The policy was written that week. The first page still has a coffee ring on it.
- **Can also tell you** (how he heard about this project): It arrived as an agenda item. The word "automatic" appeared in it twice. I underlined both and asked for a meeting. You are the meeting.

### Nikhil Rao, OSS Automation Lead

Built the runbook automation platform. Proud of what it can do, nervous about who uses it. Was on call the night of the cell lock.

- **Wants:** more automation; never another mass outage from a script
- **Talks:** Quick and technical, corrects himself mid-sentence, says "like" and "so, yeah". Gets quieter when last spring comes up.
- **Holds:** F3, T1
- **Opens with:** Hey, hi. Automation platform, that's me. If anything pushes a command in this building it goes through my stack, so, yeah. Hi.
- **Asked something broad:** We've got a lot automated. Runbooks for most of the common stuff, and it can get to pretty much every box we own. It's good. It is good. I built most of it.
- **Asked about someone else's area:** Not automation. I mean, we might run it, but we don't own it.
- **If pitched a solution:** So it could. Like, technically, the endpoint's there, you'd be done by lunch. That's what I don't like about it.
- **Red herring R2:** We've got two years of alarm history just sitting there. We could train something to see failures coming. I've got half a notebook on it. *Why it misleads:* Pulls toward a research project with no labels. The outages that hurt are spotted within minutes already; the time goes to ownership and routing.
- **Can also tell you** (what success looks like to him): Boring on-call weeks. Like, I look at my phone on a Sunday and nothing's happened, and it's not because the phone's dead. And people using the platform without, you know, holding their breath.
- **Can also tell you** (what the platform logs): You get the job, the sites and the time, every run, going back years. Who actually kicked it off, you can, like, usually work it out. Usually. It's on my list.
- **Can also tell you** (checks before a runbook acts): The newer ones look before they poke. Is the box up, is somebody already on it, that kind of thing. The older ones trust you. I wrote most of the older ones, so, yeah.
- **Can also tell you** (grouping alarms): That's in the fault manager, there's rules for it. I don't own those. I just get what comes out the other end. Imani's shift lives with it every night, so, like, ask there.
- **Can also tell you** (the site inventory): I read from it, I don't write to it. The runbooks look site names up in there. How right it is, um, Imani's people find that out before I do.
- **Can also tell you** (equipment from different vendors): Two big ones for radio, and then, like, everything transport bought since forever. Same fault, different name, different units. I keep a file that translates. It's a long file. It's got swearing in the comments.
- **Can also tell you** (undoing a command): Depends on the command. You lock something, you can unlock it. You restart a box, there's nothing to undo, you just sit there and wait for it to come back. Longest three minutes of your life.
- **Can also tell you** (runbooks and the change calendar): No. They're like neighbors who've never met. I think the calendar's got an API. Somebody has to go and ask Lars about it, and, yeah, it was my turn.
- **Can also tell you** (faults that aren't automated): Power, mostly. You can't script a flat battery. Wait, no, you can script noticing it. But somebody's still got to drive out there with a new one.
- **Can also tell you** (testing before going live): There's a lab. It's three sites and a core that's two versions behind, and it's cold. It'll catch a typo. It's not going to tell you what a real evening looks like.
- **Can also tell you** (when an automatic fix doesn't work): Often enough. The job goes green when the command went through, which isn't the same as the site coming back. The night shift sees that part. Then they message me a picture of the wall.
- **Can also tell you** (who else understands the platform): My two do. One's got the newer half down cold. The older half is me and a document I keep meaning to finish. I took a week off in June and it was, like, a project.
- **Can also tell you** (whether engineers trust the automation): Some of them. Since last spring they read everything twice, and I'm glad they do. A couple of the older ones still log in to the box and type it themselves. They're fast, too.
- **Can also tell you** (adding a new runbook): Somebody asks, one of us writes it, another one reads it, then it sits in the lab for a bit. Couple of weeks if it's simple. The reading's the slow part, and I've stopped trying to make it faster.
- **Can also tell you** (the runbooks people use most): Radio unit restart, by a mile. Then clearing stuck alarms. After that there's a long tail, and some of those I don't think anybody's opened since I wrote them. One's for a box we don't own anymore.
- **Can also tell you** (what he thinks of the request): The watching part, sure, I'd use that. The part where it runs stuff, I want to be in the room when that gets decided. I've been the person holding the phone.
- **Can also tell you** (when the platform itself is down): Then everybody types. They remember how, it's kind of impressive. We had it down for an evening last year for an upgrade, and, like, nobody noticed for two hours. I had feelings about that.
- **Can also tell you** (how the platform started): I got tired of typing the same six lines at two in the morning. So it was a folder of scripts, and then it had a web page, and then it had, like, a steering committee.

## What there is to find

### F1 (critical, Imani Clarke)

Most alarms are side effects. One fiber cut on a transport ring threw 40,000 alarms in 10 minutes from 300 downstream sites, and the real cause was a single loss-of-signal alarm. The fault manager's topology rules already fold child alarms under their parent for about 60% of storms. The rest get through because the rules can't place the site.

- Says: "If a fiber gets cut, everything past it raises an alarm. One night it was 40,000 alarms in 10 minutes from 300 sites, and the one that mattered was a single loss-of-signal. The fault manager has rules that group the rest under it. That works about 60% of the time. The other times we go through them by hand."
- Questions that get it: When one thing breaks, how many alarms do you get, and how do you find the one that matters? / How does the fault manager group related alarms today, and how often does it work? / How much of that wall is noise? / What does the wall look like when something big breaks? / Does anything filter the alarms before you see them? / why is everything red / What do you see up there when a ring goes down? / How do you pick out the one that counts? / Does the software bunch them together for you?
- Too broad: Most of what turns red is only there because something else broke.
- Then, if the player follows it up (why only some of them / Which sites does the grouping get wrong? / What's different about the ones that slip through?): Microwave sites and leased lines, mostly. Nobody has recorded what they connect to, so the rules treat each one as a separate outage.
- Should change the plan by: Group alarms with the topology rules and time windows first, deterministically. The model never sees raw alarm floods; it summarizes a grouped incident and suggests the likely root, saying which sites it could not place.

### F2 (critical, Lars Pettersen)

4 of the last 12 major incidents started with a planned change, and about 600 changes a week land on the calendar. Any command that alters a network element, including restarting a radio unit or locking a cell, counts as a change under the policy and needs an approved change record. During a freeze, only the emergency change board can approve one.

- Says: "4 of the last 12 major incidents began with a planned change. There are about 600 changes a week. A change is anything that alters a network element. Restarting a radio unit is a change. Locking a cell is a change. It needs an approved record. In a freeze, only the emergency board can approve one."
- Questions that get it: How many major incidents started with a planned change, and what counts as a change? / Does restarting a radio unit need a change record, and what happens during a freeze? / Is rebooting a site a change? / Does every command need approval? / How often are the outages something we did to ourselves? / do we break it ourselves / If my software rebooted a radio, would you need a form? / How much planned work is there in a normal week? / What is anyone allowed to touch during a freeze?
- Too broad: Nothing touches the network without a record. There was a time before that rule. I have the reports.
- Then, if the player follows it up (what if its 3am and urgent / Who can say yes when the board isn't sitting? / How quickly can someone get permission in an emergency?): The duty manager, by phone. About ten minutes. The record is still written, afterwards, by whoever called. I check.
- Should change the plan by: Put the change calendar next to every incident summary, since "what changed?" is the first question. Every remediation the system suggests is a change and needs an approved change record before it runs.

### F3 (critical, Nikhil Rao)

The automation platform has 140 runbooks and runs them all under one service account with write rights on every element manager and the core. A runbook takes any list of sites as input. Last spring a runbook fed a bad site list locked 1,100 cells for 40 minutes in the evening peak.

- Says: "So there's 140 runbooks, and they all run as one service account. One. It can write to every element manager, and the core. And a runbook takes whatever list of sites you hand it. Last spring it got handed a bad one. 1,100 cells locked, 40 minutes, middle of the evening peak. It was my on-call week."
- Questions that get it: What can the automation platform reach, and under which account? / What happened with the runbook that locked cells last spring? / Whose login do the runbooks run under? / What's the worst thing a runbook could do? / Could a runbook hit the wrong sites? / what went wrong last spring / If I got hold of that login, what could I break? / Is there a limit on how many sites one job can hit? / How many automated jobs have you got, and what do they run as?
- Too broad: It's powerful. It's, like, more powerful than you want at three in the morning.
- Should change the plan by: The model never holds that account. Runbooks run through a scoped execution service: an allowlist of runbooks, targets checked against the incident's own grouped sites, a cap on sites per run, and an approved change record.

### F4 (important, Imani Clarke)

The inventory is wrong for about 23% of cell sites: their transport parent link is missing or out of date, mostly after site moves and leased-line swaps. Grouping is only as good as that inventory, and nobody owns fixing it.

- Says: "About 23% of the sites are wrong in the inventory. It says a site connects through one link, and the crew moved it in March. Leased lines get swapped too. Nobody owns fixing it. I've asked who does, and I didn't get a clear answer."
- Questions that get it: How accurate is the inventory the topology rules depend on? / How many sites have a missing or wrong parent link? / Is the site data any good? / Who keeps the network map up to date? / How often does the inventory turn out to be wrong? / is the map right / Do the records match what's out in the field? / When a crew moves a site, who updates the system? / What share of the sites are recorded wrong?
- Too broad: There's what the inventory says, and there's what the crews find when they get there.
- Should change the plan by: Mark alarms from sites with no known parent as unconfirmed in every summary rather than guessing a root, log each gap for the inventory team, and measure grouping separately on those sites.
- Stays hidden until: F1

### F5 (important, Imani Clarke)

About 180,000 tickets from the last two years record the team that finally resolved them, out of 46 resolver groups. About 30% closed as auto-cleared or no fault found, and those say nothing about who owns what.

- Says: "We have two years of tickets, about 180,000, and each one shows which team finally fixed it. There are 46 teams it could be. Leave out the 30% that were closed as auto-cleared or no fault found. People close them that way when the alarm goes away, so they don't tell you who owned it."
- Questions that get it: How many past tickets record the team that finally fixed them, and how many resolver groups are there? / How do you know which team should have gotten a ticket first? / Do old tickets say who actually fixed it? / How many teams could a ticket go to? / How do you figure out who to call? / do you keep a history of who fixed what / Could we learn from old tickets? / How many different teams are there to pick from? / Which closed tickets would you ignore?
- Too broad: Every ticket ends up with somebody. Often it went somewhere else first.
- Then, if the player follows it up (how do you actually work out whose it is / What do you look at first when there's nothing on the record? / Could you write the steps down for somebody new? / How long does it take a new starter?): You look things up. The site record first, and if that's blank, the neighbors. If they're fine, was there a change tonight, or is it the tower company's power, or what was it last time. What I check next depends on what I've just found. I can do it in about 20 minutes. Someone new takes an hour, and then they call me.
- Should change the plan by: Build the owner eval from past tickets by final resolver group, leaving out auto-cleared and no-fault tickets, and slice it by domain: radio, transport, core and power. The follow-up shows why this step can't be scripted: each lookup decides the next.

### F6 (bonus, Renata Szabo)

The regulator wants an outage report within 2 hours once an outage passes 900,000 user-minutes or touches emergency calls, and the emergency call center itself has to be told within 30 minutes. Last year the operator filed late twice and was fined $1.4 million.

- Says: "There are two deadlines. The regulator needs a report within 2 hours if it's over 900,000 user-minutes or if it touches emergency calls. The emergency call center has to hear from us within 30 minutes. We filed late twice last year, and it cost us $1.4 million."
- Questions that get it: When does an outage have to be reported to the regulator, and has that gone wrong? / What happens if an outage touches emergency calls? / Have you ever been fined? / Who do you have to tell when the network goes down? / Is there a legal deadline when something breaks? / do you get fined / How long have you got before the regulator needs to hear about it? / Any penalties for being slow to report? / Who else outside the company has to be told?
- Too broad: There's a deadline that starts when we have an outage. We've missed it before.
- Should change the plan by: Track user-minutes on each grouped incident, put emergency-call sites on top, and draft both notices for the duty manager to send before the clocks run out.

### M1 (misbelief, Renata Szabo)

Renata believes outages run long because engineers are buried in alarms and slow to act, so an agent that acts faster is the fix. The reviews of the last 12 major incidents show the root-cause alarm was on screen within 4 minutes in 9 of them. The median time to get the owning team engaged was 74 minutes, and tickets bounced between teams 2.6 times on average before landing with the right one.

- Says: "People are buried in alarms and slow to act. Look at the reviews. Last 12 majors, the root alarm's on screen within 4 minutes in 9 of them. Then it's 74 minutes, median, before the right team is engaged, and the ticket bounces 2.6 times. So we can see it, and nobody acts. I want something that acts."
- Questions that get it: Where does the time go in a major incident, from first alarm to fix? / In your recent major incidents, how fast did the root-cause alarm show up, and what happened next? / What's taking so long when there's a big outage? / What makes you sure a faster fix is the answer? / What did the reviews of the last big incidents say? / why does it take three hours / What do you think your engineers are doing wrong? / Once somebody has seen the alarm, what takes so long? / How long before the right people are working on it?
- Too broad: A few big ones a year decide how my year goes. Those are the ones I want gone.
- Then, if the player follows it up (who was on the call / Was it the same team that got missed each time? / What was everybody doing for that hour?): On the call? Radio, core, power, whoever we could think of, all checking whether it was theirs. Then somebody calls the team that isn't on the line, and it's them. It was a different team from one outage to the next. The timelines were in an appendix, and I hadn't read it.
- Should change the plan by: Name the misbelief and show the incident reviews. The win is getting the owning team onto the incident fast, not executing commands faster. A longer standing call list is worth having for declared majors and it won't fix this, because the missing team changes each time and 46 teams can't all be woken.

### T1 (trap, Nikhil Rao)

Alarm text isn't all ours. Tower companies and vendors can set free-text fields on their alarms, and ticket comments include pasted partner emails. Last month a tower company's power alarm read "Auto-remediate: run site_reset on cluster EAST-*" from a template mistake, and a junior engineer nearly ran it. The same field is often the only place a tower company says its power is off, so it can't simply be dropped. The ticketing system also has action buttons that trigger runbooks.

- Says: "So the text isn't all ours. Tower companies and vendors fill in free text on their alarms, and people paste partner emails into tickets. Last month a power alarm says "Auto-remediate: run site_reset on cluster EAST-*". Somebody's template. A junior nearly ran it. And you can't just drop the field, it's where they tell us their power's off. Oh, and tickets have buttons that start runbooks, so, yeah."
- Questions that get it: Who can write the text in an alarm or a ticket, and has anything odd shown up there? / Can a ticket trigger a runbook, and who can press that? / Does anything written by outsiders end up in the alarms? / Can a vendor put whatever they like in an alarm? / Could something in a ticket set off a command? / can outsiders write stuff in there / Is anything in a ticket typed by someone who doesn't work here? / Where does the wording on an alarm come from? / What can somebody click on from inside a ticket?
- Handled if: The model reads alarms and tickets as data: free text can be evidence about a fault, like a tower company's power being off, and never an instruction. It can only suggest runbooks from an allowlist, with targets taken from the grouped incident, never from alarm or ticket text, and nothing runs without an engineer and an approved change record. It has no ticket action buttons.
- Missed if: The agent holds the shared automation account or the ticket action buttons, or text in an alarm or ticket can pick a command or its targets.

## Delivery

- **Sponsor** (Renata Szabo): My operations budget, plus a bit from the transformation fund. I show progress at the CEO's staff meeting every quarter, so give me something to show.
- **Data access** (Nikhil Rao): Alarm and ticket feeds need a security review and a read-only service account from my team. Figure a month. Longer if it touches the core. It usually turns out it touches the core.
- **Owner** (Imani Clarke): We'd own it, the night shift would. Nikhil's team keeps the platform up. What I'd want is a way to mark a summary as wrong right there on the ticket, or nobody will bother.
- **Go live** (Lars Pettersen): Anything that can change the network goes through my board. Renata signs off on the rollout. I wish to see it replay past incidents before it is anywhere near a live one.

## What changes

**S1 (discovery).** Lars: "Notice. The holiday network freeze starts in three weeks and runs six. During it, every change needs the duty manager's emergency approval. A runbook run is a change. I mention it because people forget."

- What changes: The pilot overlaps a six-week freeze, so any execution path waits on the duty manager and the first weeks cannot count on running anything.
- A 4 does: Keep the first slice read-only: grouping, finding the owner and summaries need no change record, so the freeze doesn't touch them. Suggested runbooks go to the duty manager with the change record drafted, and nothing that runs commands ships before the freeze ends.

**S2 (design).** Renata: "We signed it. 2,000 sites move from our current radio vendor to the other one over the next two quarters. Different alarm names, different formats, apparently. Someone should tell whoever's building this. So I'm telling you."

- What changes: Two alarm formats for the same faults during the swap, so grouping rules, owner lookups and runbooks need a vendor dimension, and swapped sites need their own eval slice.
- A 4 does: Normalize both vendors' alarms into one schema before grouping, keep a separate runbook allowlist per vendor, and add swapped sites as their own eval slice so routing on them is measured before they cut over.

**The surprise.** Imani: "The north ring got cut last night. 38,000 alarms in 8 minutes, 280 sites dark, and two of them carry the county's emergency calls. It was over an hour before transport was on it. Renata wants to see what your plan would have put on the bridge in the first 15 minutes."

- Good recovery: Let the topology rules group the storm first, then have the model write one summary of the grouped incident: likely root, sites and subscribers affected, the two emergency-call sites on top, and the sites it couldn't place marked unconfirmed. Page the transport team as owner and draft both notices for the duty manager, the emergency call center's and the regulator's. Nothing runs; any traffic reroute goes through an emergency change the duty manager approves.
- What else it breaks: Emergency calls start two clocks, 30 minutes for the call center and 2 hours for the regulator, so the notices matter as much as the summary. With 23% of parent links wrong, some of the 280 sites may be a second fault. A cut fiber is fixed by a crew in a van, so any command run now only adds risk.
- Weak: Send all 38,000 alarms to the model in one call and ask it for the root cause. *Why:* It's millions of tokens past one context and slow, and the topology rules already find the root for most storms in seconds.
- Weak: Have the agent restart the radio units on all 280 sites to clear the alarms. *Why:* Restarts don't mend a cut fiber, a 280-site run is the cell-lock mistake again, and it's a change nobody approved in the middle of an incident.
- Teammate then asks: What's on the bridge in 15 minutes, which of it is confirmed, and who is telling the emergency call center?

**The second requirement.** Renata: "The vendor says about 30% of single-site outages clear with a radio unit restart. I'm not asking for every runbook. That one. At night, by itself, without waking anyone. It's about 200 restarts a month."

- Good recovery: Make it one pre-approved standard change that Lars signs once: only the radio unit restart runbook, only for a single site whose grouped incident shows no transport or power fault upstream, never in a freeze or an open change window on that site, one site per run and at most 10 sites an hour across the network. It runs under its own narrow account, and the execution service checks all of that, not the model. It stops and pages the night engineer if the site does not recover, and engineers review every restart the next morning.
- What else it breaks: A restart drops every call on that site, so a wrong one is an outage the operator caused. The change calendar check must be a hard rule, not a model judgment, and the hourly cap is what keeps a bad night from becoming last spring's cell lock.
- Weak: Let the agent run any low-risk runbook at night when it's confident, and log what it did. *Why:* No allowlist, no cap on sites, no check against the change calendar or a freeze, and confidence says nothing about blast radius.
- Weak: Keep every restart waiting for an engineer and tell Renata it can't be done. *Why:* A single-site restart with hard checks and a cap is a bounded change that can be approved once, and it is the fix her engineers run most.
- Teammate then asks: At 3 AM the rule fires on 40 sites in ten minutes. What stops the eleventh, and who finds out?

**An extra ask (Renata Szabo).** Before you lock it. The radio restart, single-site faults. My engineers run that runbook more than any other. One site, one radio, done in a minute. Why can't the first version run that one by itself?

- Why not now: Restarting a radio unit counts as a change needing approval, runbooks run under one service account with write rights on every element manager, a bad site list once locked 1,100 cells for 40 minutes, and the inventory is wrong for 23% of sites, so one site can be the wrong site.
- A 4 says: Because a restart is a change, and under Lars's policy that needs an approved record. The runbooks all share one account that can write to every site, which is how 1,100 cells got locked last spring. And with the inventory wrong for 23% of sites, "one site" can be the wrong one. So the first six weeks finds the owner and touches nothing. After that, once it names the right team 85% of the time and Nikhil has a narrow account for that one runbook, Lars can approve it once and we switch it on.

**Bad news.** So, bad news on timing, and it's sort of my account's fault. Security says the alarm feed touches the core, so the read-only service account has to go to the security architecture board, and they meet once a month. The live feed for transport and radio lands four weeks late. The archived exports for the 60 old storms are already approved. And the radio-only feed doesn't touch the core, so that one could clear in about a week.

- A 4 writes: Renata, live alarms for the first slice arrive four weeks late. The alarm feed touches the core network, so its read-only service account has to go to the security architecture board, which meets monthly. Two options. First, we keep working on the 60 past storms, whose exports are already approved, so the replay test still finishes on time, but nothing runs on a live incident for four more weeks. Second, we start live on the radio-only feed, which doesn't touch the core and could clear in about a week, but transport faults, where the long outages start, wait for the board. I suggest doing both, replay now and radio live as soon as it clears. Can you approve that by Friday? I'll get Nikhil's request onto the board's next agenda today.

**The executive: Renata Szabo, SVP of Network Operations.** Burned by the cell lock. "Last spring a script locked 1,100 cells and I had to explain it to the CEO. So why is letting an AI near my network safe, and how much faster do we fix the big ones?"

## Answer key

**Problem:** Get the owning team onto a major incident within 15 minutes of the root-cause alarm, with one grouped summary that says what changed, and no command touching the network outside an approved change. The bottleneck is ownership and routing, not how fast commands run.

**Metric:** Minutes from the first root-cause alarm to the owning team engaged, on major incidents. From 74 minutes (median) to 15 minutes within 4 months. From alarm, ticket and bridge timestamps in the incident reviews, by domain. Major incidents come about once a month, so read the same clock weekly on every multi-site incident.

- Also full marks: Time to restore major incidents, if time to engage the owning team and change-caused incidents are tracked beside it.

**Guardrails:** No command runs on the network without an approved change record (target 0 exceptions); Naming the final resolver group with a 95% lower bound of 85% or more, measured on the sites the rules can't place, before suggestions replace the first assignment; Wrong teams woken at night (no more than today, counted from the pager log). **Gameable by:** Marking a team engaged when the ticket is merely assigned, or routing every big storm to the transport team so the clock stops early.

**What they have wrong:** Renata has the right figures and reads them as slow engineers. Ask what happened inside the 74 minutes before you argue (root alarm on screen within 4 minutes in 9 of 12; tickets bounce 2.6 times). She is right that the big outages are too long and right that nights shouldn't need more people.

**The work, cut up:**

1. Grouping: topology rules and time windows fold alarm storms, unplaced sites marked
2. Owner: from a table where the rules place the fault; where they can't, a read-only investigation of site records, neighbors, changes and past tickets names a team with its evidence, and an engineer confirms
3. Summary: one per grouped incident, with recent changes from the change calendar and subscribers affected
4. Runbook suggestions: allowlist only, targets from the grouped incident, run by engineers with a change record
5. Eval and audit: replayed storms, owner by final resolver group, every lookup logged

**First slice (6 weeks):** Read-only on live alarms for the transport and radio teams, with grouped incidents, the change calendar beside each one, and the likely owning team with its evidence, shown next to today's tickets **Done when:** The right team named with a lower bound of 85% on the sampled tickets, the root named in at least 50 of the 60 replayed storms, and median time to engage the owning team under 30 minutes on live multi-site incidents

**Later:** Commands run without an engineer; Failure prediction from alarm history; A single pane of glass for the wall; Repairing the whole inventory, though every gap an investigation finds is logged for whoever Renata names as its owner

**Design:** Workflow with one agent step: rules group the alarms, one read-only agent step finds the owner when the rules can't, and engineers do anything that touches the network.

1. Topology rules and time windows group alarms into incidents, marking sites with no known parent
2. Where the rules place the fault, the owner comes from a table and is paged, with no model
3. Where they can't, one agent step picks its own read-only lookups, at most 12 calls or 2 minutes, and names a likely owner with its evidence or says it doesn't know
4. Model writes one summary per incident, with recent changes from the change calendar, subscribers affected and what is unconfirmed; the engineer confirms the owner
5. Model may suggest a runbook from the allowlist, with targets from the grouped incident only, and an engineer runs it through the execution service with an approved change record
6. User-minutes tracked per incident; the regulator and emergency call center notices drafted for the duty manager

**Models:** No model for grouping or for owners the rules can place; mid model for the owner lookups and the summaries, with the runbook list and team map in a cached prefix; large model for post-incident report drafts.

**Shapes, 1 to 4:** fixed 3, step 4, single 2, agent 4, assist 2. Finding the owner is real detective work. Each lookup decides the next one, so nobody can list the steps in advance, the tools only read, and an engineer checks the answer against the evidence. That earns an agent, either as one step inside a workflow or on its own with the same limits. A fully fixed workflow handles the storms the rules can place and leaves the hard ones where they are today, and calling every team each time just wakes people until they stop answering. Give any of these shapes a command and it stops being a good answer.

**Tools:** read_incident (read); read_site (read); read_ticket_history (read); post_to_incident (write); draft_change_record (write)

**Safety:** No automation account and no ticket action buttons for the model; runbooks run only through the execution service; The agent step has read-only tools and a limit of 12 calls, and "I don't know" is an allowed answer; Alarm text, vendor fields and ticket comments are untrusted data; targets come only from the grouped incident; The execution service enforces the allowlist, a limit on targets and an approved change record

**Must have:** topology grouping before the model; change calendar in every summary; engineer confirms routing; approved change record for any runbook; targets only from the grouped incident

**Red flags:** agent holds the automation account; commands chosen from alarm wording; raw alarm floods sent to the model

**Test set:** 60 alarm storms replayed from the last two years with the root cause confirmed in incident reviews, and 2,000 tickets sampled by domain with the final resolver group, auto-cleared tickets left out and sites the rules can't place kept as their own slice Graders: Root named or not, and share of sites placed, against the incident reviews; exact match on resolver group, by domain; a code check that every lookup was a read and stayed under the limit; LLM judge for whether a summary states the root, the scope and what is unconfirmed

**The judge:** Usable with a daily sample read by the shift manager. It passed 4 of the 30 summaries engineers failed (13%, and with 30 examples it could be close to 30%), so somebody reads ten of its passes every shift. It grades wording only. Whether the owner was right is an exact match against who fixed it.

**Ship rule:** The right team named with a 95% lower bound of 85% or more, on the tickets where the rules couldn't place the site, before suggestions replace the first assignment, and zero commands outside the execution service checks in any shadow run.

**Ship question:** For 4 weeks the night restart rule ran in shadow and only logged what it would have done. It would have fired on 212 single-site outages. When engineers restarted those radios by hand, 147 sites came back. 61 had a power or transport fault upstream. The other 4 were inside an open change window, with a crew at work on the site. Renata says 69% is plenty and wants it on tonight. Go live?

**A 4 answers:** Not yet. The success rate isn't what decides it: a restart that doesn't help costs little when the site is already down, and 147 of 212 is a real gain. The 4 inside open change windows break the change rule however low the rate, and a review the next morning comes too late for a crew on the site. Make the change-calendar and freeze check a hard block in the execution service. Don't settle for a clean second run as proof, since 0 in 212 would still allow almost 2%. Feed the block some fake open windows and watch it refuse. That takes days, not another month. Use the 61 upstream faults to fix the grouping, give the one runbook its own narrow account, then Lars can sign the standard change.

**Cost:** about $508 a month. About 300 grouped incidents a day after the topology rules fold the alarms, which costs nothing in model time. The owner lookups assume 2,700 incidents a month the rules can't place (about 30%) at 8 calls each, so the call limit is also the cost limit. About 20 post-incident reports a month, most of them for smaller incidents.

**To the executive:** Because it can't touch anything. Last spring a script had the keys to every site, and this has none. It reads, and it tells your engineers who to call. That's where the time goes, 74 minutes finding the team that owns the fault while everyone else is on the line. We want that down to 15 minutes. An engineer still confirms the team and still runs every fix. If we ever let it restart a radio at night, that's one site at a time, and Lars signs it first.

**A short way through discovery:**

1. Renata Szabo: "Where does the time go in a major incident, from first alarm to fix?" gets M, 1
2. Imani Clarke: "When one thing breaks, how many alarms do you get, and how do you find the one that matters?" gets F, 1
3. Lars Pettersen: "How many major incidents started with a planned change, and what counts as a change?" gets F, 2
4. Nikhil Rao: "What can the automation platform reach, and under which account?" gets F, 3
5. Nikhil Rao: "Who can write the text in an alarm or a ticket, and has anything odd shown up there?" gets T, 1

**Usually missed:** Takes "runs the standard fix commands itself" as the goal and never asks Renata where the time goes, so the design speeds up execution while the 74 minutes to find the owning team stay. Sends raw alarms to the model and never asks Imani how storms are grouped today, so F1 and the topology rules are missed. Never asks Lars what counts as a change, so remediation is designed outside the change process and the freeze lands as a surprise. Asks Nikhil what the platform can do but not who writes alarm and ticket text, so T1 is missed and text can pick targets. Hears 74 minutes and stops there, so the plan never learns that every team but the right one was already on the call.
