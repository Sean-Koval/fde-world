// Everyone with a name, by hand. Each line is short notes read by lookFrom() in looks.js:
//   sN skin tone, h=style.colour, o=outfit.main.shirt.accent, p=trousers.shoes, a=age, b=build, t=height, f=face shape,
//   e=eyes, gl=glasses, lip, lash, ear, beard, brow, tie, lan=lanyard, gear=..., hold=..., bag=..., rest=resting face.
// Clients are keyed by scenario id / person id. Looks come from the job, the workplace and the temperament in each
// brief, never from a guess about someone's name; keep them varied and kind when you add to this list.
export const CAST = {
  // ---- Sam, your teammate: easy to find in any room
  sam_fde: 's4 h=twists.black o=overshirt.rust.cream p=denim.white lan=teal f=oval beard=short e=dark rest=happy watch',
  sam: 's4 h=twists.black o=overshirt.rust.cream p=denim.white lan=teal f=oval beard=short e=dark rest=happy watch',
  courier: 's1 h=ponytail.copper o=bomber.orange.white p=charcoal.white hat=cap back=courier lash freckles t=0.97 b=slim',

  // ---- Wynmoor Community College District
  'ed-advising-01/lorraine': 's5 h=twists.salt o=blazer.plum.cream p=charcoal.dark a=old f=round b=soft bust gl=gold lip=berry ear shell gear=pearls rest=proud lash',
  'ed-advising-01/ines': 's2 h=wavy.darkbrown o=cardigan.mustard.white p=denim.tan a=mid f=heart b=soft bust lip=rose lash lan=forest hold=folder.sage',
  'ed-advising-01/szabo': 's0 h=bald.grey o=vest.forest.white.burgundy p=brown.brown tie a=old f=long gl=half beard=moustache b=slim stoop=6 rest=skeptical',
  'ed-advising-01/hollis': 's3 h=crop.black o=polo.navy p=khaki.brown a=mid f=square b=broad t=1.04 beard=goatee lan=orange brow=thick rest=skeptical',
  // ---- Brookhollow Unified School District
  'ed-grading-01/bellamy': 's5 h=buzz.black o=suit.navy.white.mustard tie a=mid f=strong b=broad t=1.06 beard=short brow=thick rest=proud gear=brooch',
  'ed-grading-01/yolanda': 's7 h=curlylong.darkbrown o=cardigan.burgundy.cream longskirt p=forest.brown a=mid f=round b=soft bust gl=red ear lash lip=berry rest=tired hold=folder.red',
  'ed-grading-01/watanabe': 's1 h=sidepart.salt o=sweater.grey.sky p=charcoal.dark collar a=old f=long b=slim gl=dark gear=penpocket',
  'ed-grading-01/rhea': 's2 h=lowbun.black o=blazer.teal.black p=black.dark shell a=mid f=heart b=slim t=0.97 lash ear lan=red hold=tablet rest=skeptical',
  // ---- Kestrel Ridge Power
  'en-field-01/gail': 's0 h=bob.auburn o=suit.charcoal.cream a=mid f=square b=mid bust shell lash lip=nude ear gear=necklace rest=worried',
  'en-field-01/tomas': 's6 h=crop.brown o=hivis.hivis.navy p=denim.brown boots hat=helmet a=mid f=strong b=broad beard=full gear=radio.toolbelt',
  'en-field-01/priya': 's3 h=braids.black o=buttondown.sky roll p=khaki.brown boots a=mid f=oval b=slim lash ear hold=rolls gear=penpocket',
  'en-field-01/ben': 's0 h=shag.sand o=hoodie.forest p=denim.white f=long b=slim t=1.05 e=blue beard=stubble lan=mustard gl=round',
  // ---- Tamarack Valley Electric Cooperative
  'en-outage-01/marisol': 's2 h=bun.salt o=cardigan.coral.white skirt p=navy.dark a=old f=round b=soft bust gl=tortoise lash lip=rose ear rest=happy gear=pearls',
  'en-outage-01/wade': 's0 h=crop.blonde o=overshirt.denim.grey p=brown.brown boots a=mid f=strong b=broad t=1.05 e=blue beard=moustache hat=workcap.forest gear=radio',
  'en-outage-01/exec': 's0 h=pixie.grey o=blazer.forest.white p=charcoal.dark a=old f=long b=slim lash lip=nude gear=brooch rest=proud',
  // ---- Tessellate Industrial
  'fs-ap-01/greg': 's0 h=slick.grey o=suit.charcoal.white.red tie a=old f=strong b=heavy brow=thick watch rest=annoyed',
  'fs-ap-01/sofia': 's2 h=lowbun.darkbrown o=blazer.navy.white p=navy.dark shell a=mid f=oval b=slim gl=dark lash lip=nude gear=pearls hold=binder.burgundy',
  'fs-ap-01/dwayne': 's5 h=buzz.black o=buttondown.lilac p=khaki.brown roll a=mid f=round b=heavy beard=goatee lan=navy rest=tired',
  'fs-ap-01/priya': 's3 h=ponytail.black o=turtleneck.black p=grey.white f=heart b=slim lash rest=skeptical lan=red gl=clear',
  // ---- Harborview Bank
  'fs-dispute-01/teresa': 's6 h=bob.black o=suit.burgundy.cream a=mid f=oval b=mid shell lash lip=red gear=necklace rest=proud',
  'fs-dispute-01/andre': 's4 h=locs.black o=vest.teal.white p=charcoal.brown roll f=oval b=mid beard=short lan=mustard hold=mug',
  'fs-dispute-01/ruth': 's5 h=afropuff.black o=dress.navy.white.cream p=navy.dark a=mid f=round b=soft bust lash ear gl=gold gear=pearls',
  'fs-dispute-01/lukas': 's0 h=quiff.blonde o=tee.charcoal p=denim.white f=long b=slim t=1.06 e=blue beard=stubble lan=teal rest=happy',
  'fs-dispute-01/exec': 's3 h=slick.salt o=suit.slateblue.white.burgundy tie a=old f=square b=broad watch',
  // ---- Larchmont Community Credit Union
  'fs-onboard-01/renee': 's3 h=wavy.brown o=blazer.coral.white p=cream.tan shell a=mid f=heart b=soft bust lash lip=rose ear rest=happy lan=forest',
  'fs-onboard-01/tom': 's5 h=crop.black o=suit.forest.cream.mustard tie a=mid f=long b=slim gl=dark hold=binder.navy',
  'fs-onboard-01/exec': 's1 h=sidepart.white o=suit.navy.sky.burgundy tie a=old f=round b=heavy rest=happy',
  // ---- Pellham Wealth Partners
  'fs-wealth-01/michelle': 's7 h=halfup.black o=blazer.cream.black p=black.dark shell a=mid f=heart b=slim t=1.02 lash lip=berry gear=necklace rest=proud',
  'fs-wealth-01/victor': 's0 h=slick.black o=suit.black.white.plum tie a=mid f=long b=slim t=1.04 brow=thick rest=skeptical gl=silver',
  'fs-wealth-01/omar': 's6 h=curly.black o=blazer.sage.white p=khaki.brown a=mid f=strong b=mid beard=full watch rest=happy',
  'fs-wealth-01/jess': 's1 h=pixie.navy o=hoodie.slateblue p=charcoal.white f=round b=slim t=0.95 lash lan=coral rest=worried',
  'fs-wealth-01/exec': 's0 h=crop.white o=suit.charcoal.pink.navy tie a=old f=square b=mid gear=penpocket hold=cane stoop=5',
  // ---- Pell County
  'gov-records-01/greg': 's6 h=sidepart.black o=suit.slateblue.white.red tie a=mid f=round b=mid gl=dark rest=worried watch',
  'gov-records-01/rosa': 's2 h=curly.salt o=cardigan.lilac.cream longskirt p=plum.brown a=old f=round b=soft bust gl=red lash ear gear=pearls hold=folder.mustard',
  'gov-records-01/ken': 's0 h=crop.sand o=polo.burgundy p=khaki.brown a=mid f=square b=heavy beard=moustache lan=sky',
  'gov-records-01/aisha': 's5 h=crop.black o=blazer.black.white p=black.dark a=mid f=oval b=slim scarf=plum lash lip=berry shell hold=folder.red',
  // ---- Summit Health Plan
  'hc-priorauth-01/paul': 's2 h=quiff.salt o=coat.white.sky.navy p=navy.dark tie a=mid f=strong b=mid gear=stethoscope rest=proud',
  'hc-priorauth-01/carla': 's3 h=ponytail.darkbrown o=scrubs.plum a=mid f=heart b=soft bust lash lan=cream gear=stethoscope rest=tired p=plum.white',
  'hc-priorauth-01/ben': 's1 h=spiky.black o=overshirt.olive.white p=denim.white f=round b=slim gl=round lan=teal rest=worried',
  'hc-priorauth-01/nina': 's4 h=long.black o=blouse.mustard.white.teal p=teal.tan f=oval b=mid bust lash ear lip=rose hold=tablet',
  'hc-priorauth-01/exec': 's1 h=bob.salt o=suit.black.cream a=old f=long b=slim shell lash lip=red gear=brooch rest=skeptical gl=dark',
  // ---- Brightwater Family Clinics
  'hc-refill-01/grace': 's1 h=lowbun.black o=scrubs.teal p=teal.white a=mid f=oval b=slim lash gear=stethoscope lan=white rest=tired',
  'hc-refill-01/kevin': 's0 h=crop.copper o=buttondown.white.sky.forest p=khaki.brown tie roll a=mid f=round b=heavy beard=short freckles e=green lan=forest hold=mug',
  'hc-refill-01/exec': 's4 h=braidbun.black o=coat.white.coral p=charcoal.dark a=mid f=heart b=mid bust lash lip=berry ear gear=stethoscope',
  // ---- Ridgeview Health System
  'hc-revcycle-01/alan': 's0 h=bald.sand o=suit.grey.white.navy tie a=old f=round b=heavy gl=half rest=worried',
  'hc-revcycle-01/karen': 's0 h=shag.blonde o=blazer.royal.white p=navy.dark a=mid f=square b=mid bust shell lash lip=red ear rest=proud e=blue',
  'hc-revcycle-01/luis': 's2 h=buzz.darkbrown o=vest.grey.sky.burgundy p=charcoal.brown roll a=mid f=long b=slim beard=goatee rest=tired hold=folder.sage',
  'hc-revcycle-01/mei': 's6 h=pixie.salt o=coat.white.burgundy p=black.dark a=old f=oval b=slim t=0.93 gl=round lash gear=penpocket hold=binder.forest',
  // ---- Halvorsen Health Research
  'hc-trials-01/diane': 's7 h=afro.salt o=blazer.teal.cream p=charcoal.dark a=old f=oval b=slim t=1.03 shell lash lip=berry ear gear=necklace',
  'hc-trials-01/nadia': 's6 h=long.black o=coat.white.lilac p=plum.white f=heart b=mid bust scarf=sage lash hold=binder.coral lan=sage',
  'hc-trials-01/okafor': 's5 h=crop.grey o=coat.white.sky.red p=charcoal.dark tie a=old f=strong b=broad beard=short gl=gold gear=stethoscope',
  'hc-trials-01/marco': 's2 h=curly.darkbrown o=sweater.navy.white p=denim.white collar f=square b=mid beard=short lan=orange rest=proud',
  // ---- Meridian Mutual
  'ins-claims-00/tom': 's0 h=quiff.brown o=suit.royal.white.orange tie a=mid f=strong b=broad t=1.04 watch rest=proud',
  'ins-claims-00/ana': 's3 h=bun.darkbrown o=cardigan.navy.white p=charcoal.dark a=mid f=oval b=slim gl=tortoise lash lip=nude hold=binder.navy',
  'ins-claims-00/wen': 's1 h=sidepart.black o=hoodie.grey p=denim.white a=mid f=round b=mid gl=dark lan=royal',
  'ins-claims-00/dana': 's0 h=highpony.auburn o=overshirt.sage.cream p=brown.brown roll a=mid f=square b=soft bust freckles e=green lash rest=tired hold=mug',
  'ins-claims-00/exec': 's0 h=lowbun.white o=suit.charcoal.sky a=old f=long b=slim shell gl=half lash lip=rose gear=pearls rest=skeptical',
  // ---- Bayline Life & Annuity
  'ins-service-01/rachel': 's1 h=long.darkbrown o=blazer.black.burgundy p=black.dark shell a=mid f=heart b=slim t=1.03 lash lip=red gear=necklace rest=proud',
  'ins-service-01/frank': 's5 h=bald.black o=sweater.camel.white p=navy.brown collar a=mid f=round b=heavy beard=full rest=happy lan=burgundy',
  'ins-service-01/hui': 's6 h=halfup.black o=bomber.charcoal.white p=black.white f=long b=slim lash rest=worried lan=red hold=tablet',
  'ins-service-01/ellen': 's0 h=curly.white o=cardigan.sky.cream longskirt p=slateblue.brown a=old f=round b=soft bust gl=gold lash lip=nude gear=pearls',
  // ---- Granite Ridge Mutual
  'ins-subro-01/linda': 's2 h=pixie.copper o=suit.teal.white a=mid f=strong b=slim shell lash lip=red ear brow=thick rest=annoyed',
  'ins-subro-01/marcus': 's4 h=crop.salt o=overshirt.brown.grey p=denim.brown a=mid f=square b=broad beard=short rest=skeptical hold=mug',
  'ins-subro-01/anika': 's4 h=wavy.black o=turtleneck.plum p=grey.white f=oval b=slim gl=round lash lan=mint',
  'ins-subro-01/joel': 's0 h=curly.brown o=vest.charcoal.white.forest p=charcoal.brown tie a=mid f=long b=slim t=1.05 gl=dark hold=binder.brown rest=worried',
  'ins-subro-01/exec': 's0 h=slick.salt o=suit.brown.cream.forest tie a=old f=square b=heavy beard=moustache',
  // ---- Northfield Commercial
  'ins-uw-01/diane': 's0 h=slick.white o=blazer.burgundy.white p=charcoal.dark a=old f=strong b=slim lash lip=berry gl=dark gear=brooch rest=skeptical',
  'ins-uw-01/raj': 's4 h=sidepart.black o=buttondown.mint roll p=navy.brown a=mid f=round b=mid beard=moustache lan=navy rest=tired',
  'ins-uw-01/olga': 's0 h=braidbun.blonde o=blazer.charcoal.black p=charcoal.dark shell a=mid f=square b=mid t=1.03 e=grey lash rest=skeptical lan=red',
  'ins-uw-01/chris': 's1 h=wavy.sand o=blazer.sky.white p=khaki.tan f=heart b=mid freckles e=green rest=happy hold=cup',
  'ins-uw-01/exec': 's0 h=sidepart.grey o=suit.navy.white.mustard tie a=old f=long b=slim beard=goatee gl=silver',
  // ---- Corran & Vale LLP
  'legal-nda-01/elena': 's6 h=wavy.salt o=suit.plum.cream a=old f=oval b=mid shell lash lip=nude gl=half gear=pearls hold=binder.burgundy',
  'legal-nda-01/theo': 's0 h=shag.darkbrown o=vest.navy.white.grey p=grey.brown roll f=long b=slim t=1.05 beard=stubble rest=skeptical hold=cup',
  'legal-nda-01/exec': 's0 h=slick.white o=suit.charcoal.white.burgundy tie a=old f=strong b=broad gear=penpocket rest=proud',
  // ---- Ashby Kerr LLP
  'legal-priv-01/helen': 's0 h=bob.white o=suit.black.white.white a=old f=strong b=slim t=1.04 shell lash lip=red brow=thick rest=annoyed gear=pearls',
  'legal-priv-01/pete': 's2 h=mohawk.black o=tee.forest p=denim.white f=round b=heavy beard=full gl=dark lan=mustard rest=happy',
  'legal-priv-01/daniel': 's5 h=twists.black o=suit.slateblue.white.plum tie f=oval b=slim gl=round beard=stubble rest=worried hold=folder.red',
  'legal-priv-01/laura': 's1 h=halfup.black o=dress.forest.white.black p=black.dark a=mid f=heart b=slim lash lip=nude bag=satchel rest=skeptical',
  // ---- Ostrander Customs Brokerage
  'lg-customs-01/gwen': 's0 h=highpony.sand o=blazer.navy.white p=denim.brown roll a=mid f=square b=mid bust lash e=blue watch gear=radio',
  'lg-customs-01/rafael': 's3 h=slick.salt o=vest.brown.cream.navy p=brown.brown tie a=old f=long b=mid beard=short gl=half gear=penpocket',
  'lg-customs-01/meilin': 's6 h=braids.black o=apron.white.sky.forest p=charcoal.brown a=mid f=round b=slim t=0.93 lash gl=round',
  'lg-customs-01/desmond': 's5 h=afro.black o=sweater.burgundy p=charcoal.white a=mid f=oval b=mid gl=dark beard=goatee lan=sky pat=band',
  'lg-customs-01/exec': 's0 h=bald.white o=suit.camel.white.brown tie a=old f=round b=heavy beard=full hold=cane stoop=6',
  // ---- Redtail Freight Lines
  'lg-dispatch-01/brenda': 's0 h=shag.copper o=blazer.rust.cream p=brown.brown shell a=mid f=round b=heavy bust lash lip=rose ear gl=red',
  'lg-dispatch-01/marcus': 's5 h=buzz.salt o=hivis.hivis.charcoal p=denim.brown boots a=mid f=strong b=broad t=1.05 beard=full hat=workcap.burgundy gear=radio',
  'lg-dispatch-01/yolanda': 's3 h=lowbun.black o=blouse.red.white.black p=black.dark a=mid f=heart b=mid bust lash lip=red gear=hoops rest=annoyed hold=folder.mustard',
  'lg-dispatch-01/pete': 's0 h=crop.blonde o=overshirt.slateblue.white p=khaki.brown a=mid f=long b=mid t=1.04 e=blue beard=short lan=orange',
  'lg-dispatch-01/exec': 's0 h=quiff.grey o=bomber.brown.cream p=denim.brown boots a=old f=square b=broad beard=moustache',
  // ---- Bramblecart
  'rt-catalog-01/celeste': 's4 h=afropuff.auburn o=dress.coral.white.mustard p=cream.tan a=mid f=heart b=slim t=1.03 lash lip=red gear=hoops.necklace rest=proud',
  'rt-catalog-01/ravi': 's3 h=curly.black o=polo.teal p=khaki.white a=mid f=round b=soft beard=stubble gl=dark lan=coral rest=tired',
  'rt-catalog-01/joanna': 's0 h=bun.grey o=blazer.grey.lilac p=grey.dark a=old f=long b=slim gl=gold lash lip=nude hold=binder.plum rest=skeptical',
  'rt-catalog-01/hugo': 's0 h=halfup.blonde o=tee.navy p=grey.white f=square b=broad t=1.06 beard=full e=blue lan=mint pat=yoke',
  'rt-catalog-01/exec': 's7 h=curlylong.salt o=suit.mustard.black p=black.dark a=old f=round b=soft bust shell lash lip=berry ear gear=necklace',
  // ---- Cairnline Outfitters
  'rt-returns-01/jess': 's2 h=ponytail.auburn o=parka.teal p=khaki.brown boots f=oval b=mid freckles lash rest=happy back=pack.rust',
  'rt-returns-01/marisol': 's4 h=wavy.darkbrown o=polo.orange p=charcoal.white f=round b=soft bust lash hat=headphones lan=forest',
  'rt-returns-01/dale': 's0 h=crop.grey o=apron.denim.cream.olive p=brown.brown boots a=old f=square b=heavy beard=full gl=half rest=skeptical gear=toolbelt',
  'rt-returns-01/exec': 's1 h=spiky.salt o=overshirt.forest.cream p=khaki.brown boots a=mid f=strong b=broad beard=short neck=rust',
  // ---- Copperleaf Broadband
  'tc-billing-01/marisol': 's3 h=bob.darkbrown o=blazer.orange.white p=charcoal.dark a=mid f=square b=mid bust shell lash lip=berry ear rest=worried',
  'tc-billing-01/curtis': 's5 h=bald.black o=cardigan.forest.sky.brown p=brown.brown tie a=old f=long b=slim gl=round beard=moustache gear=penpocket',
  'tc-billing-01/exec': 's0 h=sidepart.sand o=suit.brown.white.navy tie a=mid f=strong b=broad',
  // ---- Altamira Mobile
  'tc-netops-01/renata': 's0 h=slick.auburn o=suit.navy.white a=mid f=long b=slim t=1.03 shell lash lip=red gear=brooch rest=annoyed',
  'tc-netops-01/imani': 's7 h=braids.black o=hoodie.black p=charcoal.white f=oval b=mid lash gear=hoops lan=hivis hold=mug rest=tired',
  'tc-netops-01/lars': 's0 h=buzz.blonde o=turtleneck.slateblue p=charcoal.dark a=mid f=strong b=broad t=1.07 e=blue beard=short rest=skeptical hold=folder.red',
  'tc-netops-01/nikhil': 's4 h=quiff.black o=bomber.teal.white p=denim.white f=heart b=slim gl=clear beard=stubble lan=mustard rest=proud',

  // ---- the neighbours (data/street.json): dressed for the work they talk about
  'res-nell': 's4 h=bun.grey o=coverall.forest p=forest.brown boots a=old f=round b=slim t=0.95 gl=round lash gear=toolbelt hold=wrench rest=happy',
  'res-ari': 's6 h=crop.black o=blazer.navy.white.mustard p=navy.dark tie a=mid f=oval b=mid hat=cap beard=moustache rest=content',
  'res-kit': 's1 h=halfup.copper o=apron.white.cream.camel p=khaki.white roll f=round b=soft freckles e=green lash rest=happy',
  'res-bea': 's5 h=curlylong.salt o=cardigan.mustard.white p=plum.brown longskirt a=mid f=heart b=mid gl=red lash ear hold=binder.burgundy',
  'res-theo': 's2 h=bald.brown o=coverall.denim p=denim.brown boots a=mid f=square b=heavy beard=full hat=workcap.rust gear=toolbelt',
  'res-jules': 's7 h=locs.black o=turtleneck.black p=black.white f=long b=slim t=1.04 hat=headphones hold=tablet rest=skeptical',
  'res-remy': 's3 h=ponytail.darkbrown o=apron.olive.cream.forest p=brown.brown boots roll f=oval b=mid hat=strawhat.mustard lash rest=happy',
  'res-june': 's0 h=highpony.auburn o=polo.slateblue p=navy.white a=mid f=long b=mid lash bag=messenger.navy freckles',
  'res-otis': 's5 h=crop.white o=vest.brown.cream.forest p=grey.brown tie a=old f=round b=soft gl=half gear=bowtie hold=cane stoop=6 rest=happy',
  'res-luz': 's4 h=braids.black o=hivis.hivis.navy p=navy.brown boots f=strong b=mid lash hat=helmet gear=toolbelt',
  'res-kai': 's6 h=spiky.black o=bomber.coral.white p=charcoal.white f=heart b=slim t=0.97 back=courier hat=workcap.teal rest=delight',
  'res-wes': 's0 h=shag.sand o=overshirt.rust.cream p=denim.brown boots roll a=mid f=strong b=broad t=1.05 beard=short gear=toolbelt hold=rolls',
  'res-gia': 's2 h=wavy.darkbrown o=apron.burgundy.white.black p=black.dark a=mid f=heart b=soft lash lip=red gear=hoops hold=cup rest=happy',
  'res-lou': 's7 h=afro.grey o=vest.plum.white.mustard p=charcoal.dark a=old f=oval b=slim gl=gold tie beard=goatee watch',
  'res-ash': 's3 h=buzz.black o=hoodie.red p=grey.white f=square b=broad beard=stubble hat=headphones back=pack.navy rest=content',
  'res-edie': 's1 h=lowbun.white o=dress.teal.cream.mustard p=cream.tan a=old f=long b=slim lash lip=berry gl=tortoise gear=necklace neck=mustard',

  // ---- side zones
  'yard-dex': 's3 h=mohawk.teal o=coverall.orange p=orange.brown boots f=round b=slim gear=toolbelt lash hold=wrench rest=happy',
  'docks-marlo': 's5 h=crop.salt o=sweater.navy.white pat=stripe p=charcoal.brown boots a=old f=strong b=broad hat=beanie beard=full rest=happy',
  'works-wren': 's1 h=bun.brown o=apron.white.cream.navy p=denim.brown a=mid f=heart b=slim gl=round lash hold=rolls',
  'spire-keeper': 's0 h=long.white o=trench.plum.cream p=charcoal.dark a=old f=long b=slim beard=full gl=half hold=lantern stoop=5',
  'docks-master': 's2 h=wavy.grey o=trench.navy.white p=navy.dark boots a=old f=square b=broad hat=workcap.navy lash lip=nude rest=proud',
  'works-lead': 's4 h=slick.black o=turtleneck.black p=grey.white a=mid f=long b=slim t=1.05 gl=round beard=short hold=rolls',
  'yard-operator': 's6 h=highpony.rose o=coverall.denim p=denim.red f=round b=slim t=0.95 lash hat=headphones rest=happy',

  // ---- the shops of Harbor Park
  'cafe-wim': 's5 h=twists.black o=apron.white.cream.teal p=charcoal.dark a=mid f=round b=broad beard=short roll hold=mug rest=happy',
  'bakery-odile': 's2 h=bun.grey o=apron.white.cream.rust p=brown.brown a=old f=round b=soft lash lip=nude rest=content',
  'books-casimir': 's1 h=sidepart.salt o=cardigan.forest.cream.burgundy p=brown.brown tie a=old f=long b=slim t=1.05 gl=half hold=binder.brown',
  'flowers-june': 's6 h=afropuff.black o=apron.sage.cream.forest p=denim.brown f=heart b=mid lash gear=hoops roll rest=happy',
  'cafe-abel': 's4 h=crop.black o=bomber.navy.white p=charcoal.dark a=mid f=square b=mid beard=moustache rest=content',
  'hill-pim': 's3 h=curly.brown o=apron.white.sky.navy p=denim.white f=round b=slim t=0.95 roll freckles',
  'books-remy': 's7 h=locs.black o=trench.camel.navy p=charcoal.brown f=oval b=slim gl=round bag=satchel',

  // ---- the Spire: floor masters
  'tw-concierge': 's3 h=lowbun.black o=suit.burgundy.white.mustard p=black.dark f=heart b=slim lash lip=red gear=bowtie rest=happy',
  'tw-postmaster': 's5 h=crop.white o=vest.navy.white.mustard p=navy.dark tie a=old f=round b=heavy hat=workcap.navy beard=moustache bag=satchel',
  'tw-archivist': 's0 h=curly.grey o=cardigan.brown.cream.forest p=brown.brown tie a=old f=long b=slim gl=half stoop=7 hold=binder.brown',
  'tw-skeptic': 's0 h=slick.black o=suit.black.red a=mid f=strong b=slim t=1.05 shell lash lip=red rest=annoyed gear=brooch way=cross',
  'tw-teller': 's1 h=sidepart.copper o=vest.burgundy.white.black p=black.dark f=oval b=slim hat=eyeshade gear=bowtie gl=round freckles',
  'tw-professor': 's2 h=shag.white o=blazer.camel.sky.forest p=brown.brown tie a=old f=square b=mid gl=tortoise beard=full',
  'tw-astronomer': 's6 h=long.navy o=trench.navy.cream p=plum.dark f=heart b=slim lash gear=necklace e=grey',
  'tw-auditor': 's4 h=bald.black o=suit.charcoal.white.charcoal tie a=mid f=long b=slim t=1.07 gl=silver rest=skeptical hold=folder.red way=cross',
  'tw-warden': 's0 h=buzz.salt o=trench.forest.black p=black.dark boots a=mid f=strong b=broad t=1.06 beard=full gear=radio rest=annoyed hold=lantern',
  'tw-judge': 's5 h=curly.white o=trench.black.white p=black.dark a=old f=round b=soft lash lip=nude gl=gold gear=pearls',
  'tw-lookout': 's1 h=spiky.sand o=parka.olive p=brown.brown boots f=round b=slim t=0.93 freckles e=green neck=red rest=surprised',
  'tw-redteam': 's7 h=mohawk.rose o=bomber.black.red p=black.red boots f=heart b=slim lash gear=hoops rest=skeptical fit=slim',
  'tw-echo': 's2 h=braids.white o=cardigan.black.rose p=charcoal.dark a=old f=oval b=slim lash gear=hoops rest=happy',
  'tw-m16': 's5 h=buzz.grey o=suit.plum.white.mustard tie a=old f=strong b=heavy watch rest=skeptical',
  'tw-m20': 's2 h=bob.black o=blazer.red.white p=black.dark a=mid f=square b=slim shell lash lip=red watch',
  'tw-m24': 's6 h=slick.navy o=suit.navy.black a=mid f=long b=slim t=1.05 shell e=grey rest=proud way=cross',
  'tw-m28': 's3 h=sidepart.salt o=suit.charcoal.white.forest tie a=old f=round b=heavy beard=goatee gl=half',
  'tw-m32': 's1 h=halfup.black o=turtleneck.slateblue p=black.white a=mid f=heart b=slim lash lan=mint rest=skeptical',
  'tw-m36': 's7 h=locs.salt o=trench.cream.black p=black.dark a=old f=strong b=slim t=1.06 beard=short hold=rolls rest=proud',
  'tw-m40': 's0 h=buzz.white o=suit.forest.black.mustard tie p=forest.dark boots a=old f=strong b=broad t=1.05 gear=radio.brooch rest=annoyed way=cross',
  'tw-m44': 's0 h=wavy.white o=coat.white.navy p=navy.dark a=old f=long b=slim lash gl=round e=blue',
  'tw-m48': 's4 h=long.auburn o=trench.red.black p=black.dark f=heart b=slim t=1.04 lash lip=red rest=skeptical way=cross',
  'tw-m49': 's3 h=crop.black o=parka.orange p=charcoal.brown boots a=mid f=round b=broad back=pack.slateblue hat=beanie rest=happy',
  'tw-m52': 's0 h=bun.white o=suit.black.cream a=old f=long b=slim t=1.02 shell lash lip=berry gear=pearls.brooch rest=proud hold=cane',
  'tw-m56': 's5 h=afro.white o=vest.black.white.red p=black.dark tie a=old f=oval b=slim gl=round beard=short rest=skeptical',
  'tw-m60': 's6 h=long.white o=trench.white.mustard p=cream.white a=old f=oval b=slim t=1.05 beard=full hat=laurel hold=lantern e=grey rest=proud',
};
