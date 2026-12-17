const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync(process.argv[2],'utf8');const errors=[];const vc=new VirtualConsole();vc.on('jsdomError',e=>errors.push(String(e.stack||e)));
const calls=[];
function mk(store){return new JSDOM(html,{virtualConsole:vc,runScripts:'dangerously',pretendToBeVisual:true,url:'https://example.test/',beforeParse(w){
 w.matchMedia=()=>({matches:false});w.HTMLCanvasElement.prototype.getContext=()=>null;w.scrollTo=()=>{};w.HTMLElement.prototype.scrollIntoView=function(){};
 for(const k in store)w.localStorage.setItem(k,store[k]);
 const sample=async(p,o)=>{calls.push(['text',p.slice(0,60)]);const t='(Claude) '+(p.includes('vague answer')?'Too long, it depends.':'Sure. Fact here.');o&&o.onText&&o.onText({text:t});return{text:t}};
 sample.json=async(p,o)=>{calls.push(['json',o.modelTier,p.slice(0,50)]);if(p.includes('hidden referee'))return p.includes('stuck')?{earn:'F1'}:p.includes('how long')?{earn:'F1~partial'}:{earn:null,broad:true};
   if(p.includes('You are Sam'))return{probes:['Probe one from Claude?','Probe two?']};
   if(p.includes('grader'))return{scores:{discovery:2,problem:3,plan:3,design:2,exec:3},gaps:{discovery:'Judge says ask more.',problem:'',plan:'',design:'',exec:''},problem_note:'Judge note.',exec_note:''};return {}};
 w.claude={use:async n=>n==='sample'?sample:null};}})}
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
 let dom=mk({'fdeg1.set':JSON.stringify({fast:true,testing:true,mode:'claude'})});let w=dom.window,d=w.document,$=s=>d.querySelector(s);await sleep(300);
 console.log('footer:',$('.foot').textContent);
 [...d.querySelectorAll('#panel button[data-k]')].find(b=>b.textContent.includes('Larchmont')).click();await sleep(500);
 [...d.querySelectorAll('#dockIn button')][0].click();await sleep(50);
 d.querySelector('.chip[data-id="renee"]').click();await sleep(80);
 for(const q of ['Where do applications get stuck?','How long does it take to open an account?','Tell me about things']){const t=$('#q');t.value=q;t.dispatchEvent(new w.Event('input'));$('#ask').click();await sleep(150);const l=w.__fde.R.log.slice(-1)[0];console.log('Q',q,'->',l.kind,l.hits,l.src,l.a)}
 console.log('found',w.__fde.R.found);
 // resume test: copy storage into new DOM
 const store={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}
 await sleep(400);for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}
 dom=mk(store);w=dom.window;d=w.document;await sleep(800);console.log('resumed scr',w.__fde.R&&w.__fde.R.scr,'log',w.__fde.R.log.length,'toast',d.querySelector('#toast').textContent);
 // jump through rest quickly with AI judge
 const R=w.__fde.R;const sc=w.__fde.BY[R.sid];Object.assign(R.problem,sc.samples.problem_strong);R.scr='plan';w.__fde.render();await sleep(30);
 d.querySelector('#smS').click();await sleep(80);d.querySelector('#gotit').click();await sleep(20);[...d.querySelectorAll('#dockIn button')][0].click();await sleep(30);
 d.querySelector('#smS').click();await sleep(20);[...d.querySelectorAll('#dockIn button')][0].click();await sleep(200);console.log('probes',w.__fde.R.probes);
 [...d.querySelectorAll('#dockIn button')][0].click();await sleep(30);d.querySelector('#smS').click();await sleep(20);[...d.querySelectorAll('#dockIn button')][0].click();await sleep(30);
 console.log('scr',w.__fde.R.scr);if(w.__fde.R.scr==='self'){[...d.querySelectorAll('#dockIn button')].find(b=>b.textContent==='Skip').click()}await sleep(800);
 const r=w.__fde.R.res;console.log('judged',r.judged,r.verdict,JSON.stringify(r.fin),r.gap.discovery,'|',r.problem_note);
 console.log('calls',calls.map(c=>c.join(' ')).join('\n  '));console.log('ERRORS',errors.length?errors:'none');process.exit(0)})().catch(e=>{console.log('FAIL',e.stack,errors);process.exit(1)});
