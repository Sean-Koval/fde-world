// Two texels per ground unit. Keep the atlas anchor, silhouette and collider.
import { hash2, makeCanvas } from './util.js';

export function propFamily(name) {
  if (name.startsWith('tree_round')) return 'tree';
  if (name.startsWith('tree_pine')) return 'pine';
  if (name.startsWith('bike_rack')) return 'bike';
  if (/^bench(_[new])?$/.test(name)) return 'bench';
  return ['bush','flower_bed','planter','plant_pot'].includes(name) ? 'plant' : null;
}
export function doorPhase(stop, seconds) {
  if (!stop || seconds <= 0) return 0;
  const open = Math.min(seconds,4.2-seconds);
  return open < .1 ? 0 : open < .35 ? 1 : 2;
}

const greens={
  winter:['#264944','#3c6965','#80a39c','#e0edf1','#fbffff'],
  fall:['#773c32','#b05532','#d6783b','#f3ae4c','#ffdb79'],
  spring:['#24564a','#38876a','#68aa6b','#acd675','#fbe29b'],
  summer:['#1e4744','#2c7058','#478d59','#81b455','#c1d667'],
};
// src: the atlas frame as density.js framePixels() gives it.
export function streetTexture(src,frame,season) {
  const {w,h}=frame.meta, name=frame.frame, family=propFamily(name);
  const [canvas,ctx]=makeCanvas(w*2,h*2);
  ctx.scale(2,2);
  const r=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h);};
  const line=(x,y,u,v,c,width=1)=>{
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.strokeStyle=c;ctx.lineWidth=width;ctx.stroke();
  };
  const ring=(x,y,r,c,t)=>{
    ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.strokeStyle=c;ctx.lineWidth=t;ctx.stroke();
  };
  const dark='#213543',seed=name.endsWith('_b')?121:43;
  if(family==='bike') {
    const vertical=name.includes('_v');
    if(vertical) {ctx.translate(w,0);ctx.rotate(Math.PI/2);ctx.scale(h/46,w/20);}
    r(1,17,44,2,'#172e3a40');
    for(let i=2;i<=44;i+=7) {r(i,6,1.5,11,'#4d6168');r(i,6,.5,11,'#bfd0ce');}
    r(1,5,44,1.5,'#394853');r(1,5,44,.5,'#c4d8dd');
    for(const x of [6,28]) {
      const c=x===6?'#dc5942':'#12847e';
      for(const a of [x,x+12]) {
        for(let i=0;i<4;i++) line(a-4*Math.cos(i*.78),13-4*Math.sin(i*.78),a+4*Math.cos(i*.78),13+4*Math.sin(i*.78),'#86969e',.5);
        ring(a,13,4.5,dark,1.5);ring(a,13,3.6,'#d9e6de',.5);
      }
      for(const [a,b,u,v] of [[0,13,5,7],[0,13,6,13],[6,13,4,5],[5,7,10,7],[10,7,6,13],[9,4,12,13]])
        line(x+a,b,x+u,v,c,1.2);
      ring(x+6,13,1.25,dark,.8);r(x+2,4,5,1.5,dark);r(x+9,3,4,1,dark);
      r(x+11,5,3,2,'#be8c55');r(x+11,5,3,.5,'#ffe6a7');
    }
    return canvas;
  }
  ctx.drawImage(src.img,src.x,src.y,src.w,src.h,0,0,w,h);
  if (family==='bench') {
    const vertical=w<h;
    if(vertical) {ctx.translate(w,0);ctx.rotate(Math.PI/2);ctx.scale(h/32,w/20);}
    for(const yy of [5,8,11,14]) {
      r(3,yy,26,2.5,'#754536');r(3,yy,26,1.5,'#c17c4f');r(3,yy,26,.5,'#f8c48b');
      for(const xx of [5,26]) r(xx,yy+.5,1,1,dark);
    }
    for(const xx of [1,29]) {r(xx,9,2,7,dark);r(xx,9,1,5,'#62827f');}
    return canvas;
  }
  // Clusters are layered from the shaded edge to the surface catching sunlight.
  const pine=family==='pine',small=family==='plant';
  const palette=greens[pine && season==='fall'?'summer':season] || greens.summer;
  const bottom=small?(name==='planter'?h*.55:h*.84):h*.74;
  const crown=(cx,cy,rx,ry)=>{
    for(let j=0;j<5;j++){
      const radius=1-j*.125;
      for(let row=-Math.floor(ry*radius);row<=ry*radius;row++){
        const half=rx*radius*Math.sqrt(Math.max(0,1-(row/(ry*radius))**2));
        const edge=Math.round(half*2)/2;
        r(Math.round(cx-edge-j*.35),Math.round(cy+row-j*.65),2*edge,1,palette[j===4?3:j]);
      }
    }
    for(let i=0;i<19;i++){
      const n=hash2(i+cx,cy+seed);
      const u=(n%101-50)/50,v=((n>>>9)%101-50)/50;
      if(u*u+v*v<.84) r(Math.floor(cx+u*rx),Math.floor(cy+v*ry),1.5,1,palette[v<-.2?4:v>.3?1:2]);
    }
  };
  if(!small) {
    r(w/2-2,bottom-6,4,h-bottom+3,'#533b34');r(w/2-1.5,bottom-6,1,h-bottom+2,'#ae7953');
    for(const side of [-1,1])line(w/2,bottom+3,w/2+side*w*.26,bottom-9,'#654237',2);
  }
  for(let t=0;t<(small?2:4);t++) {
    const frac=t/(small?2:4), yy=bottom*(.82-.8*frac);
    const radius=(pine?1-frac*.94:1-frac*.45)*w*.34;
    for (const s of [-1,1,0]){
      const cx=Math.round(w/2+s*radius*.88), cy=Math.round(yy+(hash2(t+s,seed)%3));
      crown(cx,cy,Math.max(2,radius*.58),Math.max(2,bottom*.18));
      if(small && season!=='winter' && name!=='bush') {
        r(cx-1,cy-2,2,2,s===0?'#ffd166':'#f69180');r(cx-.5,cy-2,1,1,'#fff2ba');
      }
    }
  }
  return canvas;
}
