// A fixed oblique camera keeps the ground interaction grid and facade coordinates aligned.
// Meshes use x (east), depth (away from the street) and height. Rasterize at two texels
// per world unit once per season, so the same buildings work in Canvas and WebGL.
import { makeCanvas, hash2 } from './util.js';

export const project = (x, depth, height) => [x + depth * 0.625, -height - depth * 0.5];

export function buildingShape(style, m) {
  if (style !== 'co_larchmont') return m;
  return { ...m, opening: { x: 55, y: 79, w: 18, h: 29 },
    footprint: { ...m.footprint, h: 108 - m.footprint.y },
    sign: { x: 35, y: 60, w: 58, h: 10, face: '#134648', text: '#ffeaac' } };
}

export function approachRails(m, left, top) {
  if (!m.opening || !m.door) return [];
  const y = m.opening.y + m.opening.h;
  const rise = m.h - y;
  if (rise < 6) return [];
  const offset = Math.ceil(m.opening.w / 2) + 6;
  return [m.door.x - offset - 2, m.door.x + offset].map(x => ({x: left + x, y: top + y, w: 2, h: rise}));
}

export function atEntrance(lot, x, y) {
  const dy = y - lot.door.y;
  const reach = lot.rails?.length ? lot.rails[1].x - lot.door.x - 3 : 17;
  const top = lot.rails?.length ? -20 : -2; // up a railed stair you are still at the door on its landing
  return Math.abs(x - lot.door.x) < reach && dy > top && dy < 26;
}

const ink = '#23343d', brass = '#d59b48', cream = '#fff0c7', sea = '#145457';
function painter(ctx) {
  const rect = (x,y,w,h,color) => { ctx.fillStyle = color; ctx.fillRect(x,y,w,h); };
  const polygon = (points,color) => {
    ctx.beginPath();
    for (const [x,y] of points) ctx.lineTo(x,y);
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  };
  const line = (x,y,u,v,color,w=0.5) => {
    ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(u,v);
    ctx.strokeStyle=color; ctx.lineWidth=w; ctx.stroke();
  };
  // Back faces are culled. Draw each solid from back to front, then dress its street face.
  function box(x,y,w,h,d,front,side,roof) {
    const [dx,dy] = project(0,d,0), r=x+w, b=y+h;
    polygon([[x,y],[x+dx,y+dy],[r+dx,y+dy],[r,y]],roof);
    polygon([[r,y],[r+dx,y+dy],[r+dx,b+dy],[r,b]],side);
    rect(x,y,w,h,front);
  }
  return {rect,polygon,line,box};
}

function creditUnion(ctx,light,snow) {
  const {rect:r,polygon:p,line,box} = painter(ctx);
  const cap = snow ? '#f1f7fa' : '#99c3ae';
  // East return, rooftop plant, copper standing seams and limestone cornices.
  box(2,31,104,77,32,'#cead84','#886a59','#385762');
  for(let i=0;i<16;i++){
    const x=106+i*1.25, y=31-i;
    r(x,y,1.25,77,i%4===0?'#74574a':'#94735d');
    if(i%5<3 && i>1) for(const j of [6,21,45]) {
      r(x,y+j,1.25,12,ink); r(x,y+j+1,1.25,8,'#365969'); r(x,y+j+12,1.25,1,'#cea87e');
    }
  }
  box(2,26,104,6,32,'#305c5a','#14383d',snow?'#c5d7df':'#367e78');
  for(let x=3;x<105;x+=5) line(x,26,x+20,10,snow?'#ebf3fa':'#60a19a',0.8);
  for (const x of [28,88]) {
    box(x,7,12,10,7,'#a0785d','#765549','#b99a79');
    box(x-1,6,14,2,7,'#d2b899','#926c54',snow?cream:'#625258');
    for(let i=0;i<3;i++) r(x+2+i*3,9,1,5,ink);
  }
  for(let y=33;y<108;y+=3) for(let x=2;x<106;x+=7) {
    const start=x+((y/3)%2?3.5:0);
    r(start,y,Math.min(6.65,106-start),2.5,['#ebcd9e','#e2bf8e','#e4c398','#d9b68a'][hash2(x,y)%4]);
  }
  for(const [y,h] of [[30,3],[55,4],[71,3],[104,4]]) {
    box(1,y,106,h,33,'#a88467','#775d52',cap); r(1,y,106,1,cream); r(1,y+h,105,1.5,'#41313755');
  }
  function windowBay(x,y,w,h) {
    r(x-1,y-1,w+2,h+2,'#997a5b');r(x,y,w,h,ink);
    r(x+1,y+1,w-2,h-2,'#2d5666');r(x+1,y+2,w-2,h*0.43,'#559098');
    p([[x+1,y+1],[x+w-2,y+1],[x+1,y+h*.6]],'#8fc4be');
    r(x+w/2-.5,y+1,1,h-2,ink); r(x,y+5,w,1,ink);
    r(x-1.5,y+h,w+3,1.5,cream);r(x-1,y+h+1.5,w+2,1,'#766452');
    light.fillStyle='#ffbc60';light.fillRect(x+1,y+1,w-2,h-2);light.clearRect(x+w/2-.5,y,1,h);light.clearRect(x,y+5,w,1);
  }
  for(const x of [8,24,40,56,72,88]) windowBay(x,37,10,14);
  for(const x of [8,24,88]) windowBay(x,78,10,19);
  // Clock tower and a weathered copper pediment.
  box(44,24,40,32,12,'#f5d8a2','#a07858','#478680');
  p([[38,30],[64,9],[90,30]],ink);p([[41,29],[64,11],[87,29]],sea);
  p([[46,28],[64,14],[82,28]],'#538e7c');
  line(38,30,64,9,cap,2);line(64,9,90,30,cap,2);
  r(63,4,2,8,brass);r(62,3,4,3,cream);
  for(const [radius,color] of [[12,ink],[10.5,brass],[9,cream]]) {
    ctx.beginPath();ctx.arc(64,34,radius,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();
  }
  for(let i=0;i<12;i++) r(63.5+7*Math.sin(i*Math.PI/6),33.5+7*Math.cos(i*Math.PI/6),1,1,ink);
  line(64,34,60,31,ink,1.3);line(64,34,67,28,ink,1);r(63,33,2,2,brass);
  box(40,50,48,6,11,'#ba9065','#775440',cap); r(40,50,48,1.5,cream);
  // Recessed double door and colonnade.
  r(47,73,34,35,'#856849');r(49,76,30,32,ink);r(52,77,24,31,'#b48246');
  r(54,78,20,30,'#17383b');
  for(const x of [55,64.5]) {
    r(x,79,8.5,28,sea); r(x+1,80,6.5,16,'#45898b');r(x+1,81,6.5,2,'#c4e3cc');
    r(x+1,98,6.5,8,'#112f36');r(x+2,99,4.5,6,'#246662');
  }
  r(62,93,1,5,brass); r(65,93,1,5,brass);
  for(const x of [39,80]) {
    box(x,73,9,35,7,'#e5c591','#a5815f',cream);
    for(const dx of [1,4,7]) {r(x+dx,76,1,28,cream);r(x+dx+1,76,.5,28,'#c59969');}
    for(const y of [73,104]) {box(x-1,y,11,4,6,'#bb9064','#826550',cream);r(x-1,y,11,1.5,cream);}
  }
  box(33,58,62,14,9,ink,'#0d3936',cap);r(34,59,60,12,brass);
  for(const x of [35,90]) {
    r(x-1,79,2,11,ink);r(x-2.5,80,5,7,ink);r(x-1.5,81,3,4,cream);
    light.fillStyle='#ffd374';light.fillRect(x-2,80,4,6);
  }
  for(const x of [15,96]) {
    box(x-6,102,12,7,5,'#9c5638','#683f38','#f4bc89'); r(x-7,101,14,2,'#e0925e');
    for(let i=0;i<30;i++) {
      const h=hash2(i,x);r(x-5+h%9,92+(h>>8&7),3,3,['#1c5042','#32795a','#559450','#88b753'][i%4]);
    }
  }
}

function steps(ctx,m) {
  const {rect:r,line} = painter(ctx);
  const rails = approachRails(m,0,0);
  if(!rails.length) return;
  const [a,b]=rails, width=b.x-a.x+2;
  for(let y=a.y;y<m.h;y+=3){
    r(a.x,y,width,Math.min(3,m.h-y),'#a59481');r(a.x,y,width,1.5,'#f8e6c5');
    r(a.x,y+1.5,width,.5,'#cfbca4');
  }
  for(const rail of rails) {
    const x=rail.x+1;
    for(let y=a.y;y<m.h;y+=4) {r(x-1,y-7,2,8,ink);r(x-1,y-7,.5,7,brass);}
    line(x,a.y-7,x,m.h-7,ink,2.5);line(x-.5,a.y-7,x-.5,m.h-7,brass,1);
    r(x-2,m.h-9,4,4,ink);r(x-1.5,m.h-9,3,2.5,'#ffce73');
  }
}

export function bankTextures(m,season) {
  const [canvas,ctx]=makeCanvas(2*m.w,2*m.h), [night,light]=makeCanvas(2*m.w,2*m.h);
  ctx.scale(2,2);light.scale(2,2);
  creditUnion(ctx,light,season==='winter');
  steps(ctx,m);
  return {canvas,night};
}

// Trace the two camera-facing contours. The facade is the original architectural
// drawing, including its transparent setbacks. Do not extrude steps or railings.
export function frontage(pixels,w,h,landing) {
  const tops = Array(w).fill(-1), rights = Array(h).fill(-1);
  for (let y=0; y<Math.min(h,landing); y++) {
    for (let x=0; x<w; x++) if (pixels[(y*w+x)*4+3] >= 180) {
      if (tops[x] === -1) tops[x] = y;
      rights[y] = x;
    }
  }
  return {tops,rights};
}

export const ROOF_PAD = 20, SIDE_PAD = 20;
export function projectBuilding(source,m,season) {
  const {w,h}=m;
  const [face,sample] = makeCanvas(w,h);
  sample.imageSmoothingEnabled=false;
  sample.drawImage(source.img,source.x,source.y,source.w,source.h,0,0,w,h); // framePixels() of the atlas frame
  const pixels = sample.getImageData(0,0,w,h).data;
  const end = m.footprint ? m.footprint.y+m.footprint.h : h-2;
  const {tops,rights} = frontage(pixels,w,h,end);
  const [canvas,ctx] = makeCanvas(2*(w+SIDE_PAD),2*(h+ROOF_PAD));
  ctx.scale(2,2);
  ctx.translate(0,ROOF_PAD);
  const {rect:r,line,box} = painter(ctx);
  const snow=season==='winter';
  const depth=24+4*(Math.floor(h/8)%3);
  const [dx,dy]=project(0,depth,0);
  // Move the contour toward the camera in half-unit increments. Painting from
  // the back keeps roof steps, bays and projecting trim in depth order.
  const wall=rights.map((right,y)=>{
    if(right<0) return null;
    const i=4*(y*w+Math.max(0,right-3));
    return 'rgb('+[0,1,2].map(c=>Math.floor(pixels[i+c]*.59)+[9,13,22][c]).join(',')+')';
  });
  for(let j=depth*2;j>=1;j--) {
    const [u,v]=project(0,j/2,0);
    for(let x=0;x<w;x++) if(tops[x]>=0) {
      r(x+u,tops[x]+v,1.5,1,snow?(x%8?'#e0ebee':'#bfd1dc'):(x%8?'#607985':'#829ba4'));
    }
    for(let y=0;y<end;y++) if(wall[y]) {
      const wx=rights[y]+u, wy=y+v;
      r(wx,wy,1.5,1.5,wall[y]);
      if(j%16===1) r(wx,wy,.5,1.5,'#18253170');
      const row=(end-y)%24;
      if(y>20 && j>5 && j<depth*2-3 && j%16>=4 && j%16<=12 && row>=6 && row<18)
        r(wx,wy,1,1.5,row===6?'#a7b6ae':row===17||j%16===4?'#152934':row<10?'#34566c':'#213f53');
    }
  }
  // Position roof furniture on actual flat runs, avoiding spires and dormers.
  let run=0;
  for(let i=1;i<w;i++) {
    if(tops[i]===tops[i-1] && tops[i]>=0) run++;
    else run=0;
    if(run!==26) continue;
    const x=i-16+dx*.6,y=tops[i]+dy*.48;
    box(x,y-6,15,6,9,'#889499','#414f59',snow?'#fbfcf9':'#b8c5c6');
    for(let l=0;l<3;l++) r(x+2,y-5+l*1.5,11,1,'#3a4c58');
    line(x,y,x+15,y,'#344757',1);
  }
  ctx.drawImage(face,0,0);
  const op=m.opening;
  if(op) {
    r(op.x,op.y,op.w,1.5,'#161a2a66');
    r(op.x,op.y+1.5,1,op.h-1.5,'#161a2a55');
    r(op.x+op.w-1,op.y,1,op.h,'#fff2c833');
  }
  steps(ctx,m);
  return canvas;
}
