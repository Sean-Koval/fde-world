const {JSDOM}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');const which=process.argv[3]||'larch';const quality=process.argv[4]||'strong';
const errors=[];
const {VirtualConsole}=require('jsdom');const vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(String(e.stack||e)));vc.on('error',e=>errors.push('console.error '+e));
const dom=new JSDOM(html,{virtualConsole:vc,runScripts:'dangerously',pretendToBeVisual:true,url:'https://example.test/',beforeParse(w){
  w.matchMedia=()=>({matches:false,addListener(){},removeListener(){}});w.HTMLCanvasElement.prototype.getContext=()=>null;
  w.HTMLElement.prototype.scrollIntoView=function(){};w.scrollTo=()=>{};
  w.localStorage.setItem('fdeg1.set',JSON.stringify({fast:true,testing:true,mode:'scripted',look:process.argv[5]||'pixel'}));
  w.addEventListener('error',e=>errors.push(String(e.error&&e.error.stack||e.message)));}});
const w=dom.window,d=w.document,$=s=>d.querySelector(s);
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const dockBtn=t=>[...d.querySelectorAll('#dockIn button')].find(b=>b.textContent.includes(t));
function clickDock(t){const b=dockBtn(t);if(!b)throw new Error('no dock button '+t+' have: '+[...d.querySelectorAll('#dockIn button')].map(b=>b.textContent));if(b.disabled)throw new Error('disabled '+t);b.click()}
const F=()=>w.__fde;
(async()=>{await sleep(300);
 const sid=which==='larch'?'fs-onboard-01':'ins-claims-00';
 const btn=[...d.querySelectorAll('#panel button[data-k]')].find(b=>b.textContent.includes(which==='larch'?'Larchmont':'Meridian'));btn.click();await sleep(500);
 console.log('scr',F().R.scr);clickDock('Start discovery');await sleep(50);
 const sc=F().BY[sid];
 let qs=sc.discovery.ideal_path.map(x=>[x.to,x.q]);
 if(quality==='weak')qs=[[sc.cast[0].id,'Tell me about your work'],[sc.cast[0].id,'We could build an AI agent to automate this for you.'],[sc.cast[1].id,'How is it going?'],[sc.cast[1].id,'What about fraud and suspicious activity?']];
 else qs=[[sc.cast[0].id,'Hi, how is it going?'],...qs,[sc.cast[0].id,'What should I know about the timeline?'],[sc.cast[1].id,'Anything else?'],[sc.cast[0].id,'Anything else on your mind?'],[sc.cast[0].id,'Ok thanks, one more thing?']];
 for(const [to,q] of qs){const chip=[...d.querySelectorAll('.chip')].find(c=>c.dataset.id===to);chip.click();await sleep(80);
   const ta=$('#q');if(!ta){console.log('no composer');break}ta.value=q;ta.dispatchEvent(new w.Event('input'));$('#ask').click();await sleep(120);
   const l=F().R.log.filter(x=>x.q).slice(-1)[0];console.log(`  Q to ${to}: ${q}\n    -> [${l.kind} ${l.hits.join(',')}] ${l.a.slice(0,110)}`)}
 console.log('found',F().R.found.join(','),'budget',F().R.budget);
 clickDock('Finish');await sleep(20);clickDock('Tap again');await sleep(50);console.log('scr',F().R.scr);
 // framing
 const lock=()=>{};
 if(quality==='weak'){ $('#smW').click()}else $('#smS').click();await sleep(30);
 clickDock('Lock the problem');await sleep(50);console.log('after lock problem scr',F().R.scr,'refusals',F().R.refusals, $('#perr')&&$('#perr').textContent);
 if(F().R.scr==='framing'){const i=$('#f_problem');i.value='Cut the time members wait to hear what is missing from their application, from days to minutes.';i.dispatchEvent(new w.Event('input'));clickDock('Lock the problem');await sleep(50)}
 console.log('scr',F().R.scr);
 (quality==='weak'?$('#smW'):$('#smS')).click();await sleep(80);console.log('curve state',F().R.curve,'overlay',$('#curve').classList.contains('on'));
 if($('#gotit'))$('#gotit').click();await sleep(30);
 console.log('plan',JSON.stringify(F().R.plan));clickDock('Lock the plan');await sleep(50);console.log('perr',$('#perr')&&$('#perr').textContent);if($('#curve').classList.contains('on')){$('#gotit').click();await sleep(30);clickDock('Lock the plan');await sleep(50)}console.log('scr',F().R.scr,'replanSecs',F().R.replanSecs);
 (quality==='weak'?$('#smW'):$('#smS')).click();await sleep(30);console.log('design shape',F().R.design.shape,'found',F().R.found.join(','));
 clickDock('Lock and show Sam');await sleep(200);console.log('scr',F().R.scr,'probes',JSON.stringify(F().R.probes));
 d.querySelectorAll('[data-a]').forEach((t,k)=>{t.value=quality==='weak'?'Not sure.':'Only redacted or synthetic documents until the review clears; the read-only lookup uses a separate credential.';t.dispatchEvent(new w.Event('input'))});
 clickDock('Bring in');await sleep(50);console.log('scr',F().R.scr,'stage',$('#stage').style.display);
 if(quality!=='weak')$('#smS').click();else{ $('#xa').value='We will build an LLM agent with RAG and evals and tokens via the API endpoint, fine-tuning the model for precision and recall.';$('#xa').dispatchEvent(new w.Event('input'))}
 await sleep(30);console.log('jargon:',$('#jg').textContent,'|',$('#wc').textContent);clickDock('Send');await sleep(50);console.log('scr',F().R.scr);
 if(F().R.scr==='self'){for(const k of ['discovery','problem','plan','design','exec']){d.querySelector(`[data-d="${k}"][data-n="3"]`).click();await sleep(5)}clickDock('See the debrief')}
 await sleep(900);console.log('scr',F().R.scr);const r=F().R.res;console.log('RESULT',r.verdict,r.avg,JSON.stringify(r.fin),'\n AF',JSON.stringify(r.af),'\n flags',JSON.stringify(r.flags),'\n shifts',JSON.stringify(r.shifts));
 for(const k in r.gap)console.log('  gap',k,':',r.gap[k]);
 for(let i=0;i<4;i++){clickDock(['Show phase','Show the facts','Compare','Answer the ship'][i]);await sleep(20)}
 const opt=d.querySelector(`[data-o="${sc.ship.correct}"]`);opt.click();await sleep(20);console.log('ship reveal:',$('.reveal').textContent.slice(0,80));
 clickDock('Write your takeaway');await sleep(20);console.log('close disabled?',dockBtn('Close the round').disabled);
 $('#tk').value='Ask where data goes before designing.';$('#tk').dispatchEvent(new w.Event('input'));clickDock('Close the round');await sleep(50);
 console.log('after close: round',F().R,'view text',$('#page').textContent.slice(0,200));console.log('PRO',JSON.stringify(F().PRO).slice(0,300));
 console.log('debrief/page text length',$('#page').textContent.length);
 console.log('ERRORS',errors.length?errors:'none');process.exit(0)
})().catch(e=>{console.log('FAIL',e.stack);console.log('ERRORS',errors);process.exit(1)});
