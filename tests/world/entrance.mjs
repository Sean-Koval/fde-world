// End-to-end rail checks, including held sprint keys and the click-to-walk path.
import assert from 'node:assert/strict';
import puppeteer from 'puppeteer';
const browser = await puppeteer.launch({headless:true,args:['--no-sandbox']});
try {
  const page=await browser.newPage(), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.setRequestInterception(true);
  page.on('request',r=>/^(file|blob|data):/.test(r.url())?r.continue():r.respond({status:200,body:''}));
  await page.setViewport({width:1280,height:800});
  await page.goto(new URL('../../game/dist/index.html',import.meta.url).href);
  await page.waitForFunction(()=>window.__world?.city?.player && window.__world.mode==='city');
  const {x,y,sill,rail,zoom}=await page.evaluate(()=>{
    const c=window.__world.city, l=c.lots.find(t=>t.style==='co_harborview');
    // the rail left of the steps, where the building's own walls have it (world/solid.js): its outer face
    const y=l.door.y-5,at=x=>c.solids.hits(x,y-7,1,6);let rail=Math.round(l.door.x);while(!at(rail))rail--;while(at(rail))rail--;
    c.cancelPath();c.player.body.reset(rail-16,y);
    return {...l.door,sill:l.sill,rail,zoom:c.cameras.main.zoom/window.__world.px};
  });
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  const pos=()=>page.evaluate(()=>{const c=window.__world.city;return {x:c.player.x,y:c.player.y,id:c.active?.id,zoom:c.cameras.main.zoom/window.__world.px};});
  await page.keyboard.down('Shift');await page.keyboard.down('d');await wait(520);
  await page.keyboard.up('d');await page.keyboard.up('Shift');
  const blocked=await pos();
  assert.ok(blocked.x>rail-15 && blocked.x<=rail-3,JSON.stringify(blocked));
  assert.notEqual(blocked.id,'fs-dispute-01');
  await page.evaluate(()=>window.__world.city.walkToLot('fs-dispute-01'));
  await page.waitForFunction(()=>window.__world.city.active?.id==='fs-dispute-01',{timeout:25000});
  await page.waitForFunction(()=>!window.__world.city.path);
  // up the steps until the player stops: how long that takes depends on how fast this computer draws
  await page.keyboard.down('w');
  for(let last=1e9,t0=Date.now();Date.now()-t0<12000;){await wait(900);const now=(await pos()).y;if(Math.abs(now-last)<.5)break;last=now;}
  await page.keyboard.up('w');
  const at=await pos();
  assert.ok(at.x>=x-7 && at.x<=sill.x+7 && at.y<y-3 && at.y>=sill.y-4,JSON.stringify(at));
  assert.equal(at.id,'fs-dispute-01','the interaction stays available at the top of the steps');
  await page.keyboard.press('-');{const z=(await pos()).zoom;assert.ok(Math.abs(z-(zoom-1))<.01,`one step out: ${z} from ${zoom}`);}
  await page.keyboard.press('0');{const z=(await pos()).zoom;assert.ok(Math.abs(z-zoom)<.01,`back again: ${z}`);}
  assert.deepEqual(errors,[]);
  console.log('Entrance: sprint blocked, pointer route around rail, door active at landing, zoom and reset pass');
} finally { await browser.close(); }
