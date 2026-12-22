import { makeCanvas } from '../world/util.js';

// Scale2x within each animation cell, preserving the exact palette and alpha.
// Only round a corner when its two neighbours agree. Never borrow an adjacent pose.
export function tailor(src,w,h,fw,fh) {
  const dst=new Uint32Array(w*h*4);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const i=x+y*w, k=x*2+y*4*w, mid=src[i];
    const a=y%fh ? src[i-w] : mid, b=x%fw ? src[i-1] : mid;
    const c=x%fw<fw-1 ? src[i+1] : mid, d=y%fh<fh-1 ? src[i+w] : mid;
    const round=a!==d && b!==c;
    dst[k]=round && a===b ? a : mid;
    dst[k+1]=round && a===c ? a : mid;
    dst[k+w*2]=round && b===d ? b : mid;
    dst[k+w*2+1]=round && c===d ? c : mid;
  }
  return dst;
}
export const medalTier = count=>count>=10?3:count>=5?2:count>0?1:0;

export function detailSheet(base,spec,poses,tier=0,avatar=false) {
  const {width:w,height:h}=base;
  const pixels=base.getContext('2d').getImageData(0,0,w,h);
  const [out,ctx]=makeCanvas(w*2,h*2);
  const image=ctx.createImageData(w*2,h*2);
  new Uint32Array(image.data.buffer).set(tailor(new Uint32Array(pixels.data.buffer),w,h,16,h/4));
  ctx.putImageData(image,0,0);
  // Painted costumes sit on a rider-specific skeleton. Preserve their own face,
  // hat, cape and raised boot positions rather than stamping a second body on top.
  if(h!==128 || avatar || !poses || w!==poses.length*16) return out;
  const glasses=spec?.acc?.includes('glasses');
  for(let row=0;row<4;row++) for(const [i,pose] of poses.entries()) {
    const x=i*32, y=row*64+pose.bob*2;
    const r=(u,v,a,b,col)=>{ctx.fillStyle=col;ctx.fillRect(x+u,y+v,a,b);};
    if(row!==3 && !glasses && pose.face!=='blink') {
      const glance=pose.face==='glance'?-2:0;
      for(const u of row===0?[10+glance,20+glance]:row===1?[8+glance]:[23-glance])
        r(u,24,1,1,'#fffcde');
    }
    if(row===0) {
      for (const u of [10,21]) {
        r(u,36,1,8,'#15263952');r(u+1,36,1,7,'#fffce247');
        r(u,44,2,1,'#fbe2a8a0');
      }
      if(tier) {
        // Ribbon fixed to the lapel, coin swings a half pixel on contact.
        const swing=pose.phase<0 ? 0 : Math.round(Math.sin(pose.phase*Math.PI/4));
        const metal=['','#de8846','#c6dfeb','#ffc34e'][tier];
        r(19,36,5,5,'#412c3e');r(20,36,3,5,'#b93444');r(21,36,1,4,'#ffe9b1');
        r(19+swing,40,5,4,'#322838');r(20+swing,39,3,6,'#473039');
        r(20+swing,40,3,4,metal);r(19+swing,41,5,2,metal);
        r(20+swing,41,2,1,'#fff6d0');r(21+swing,43,1,1,'#9f623c');
      }
    } else if(row===3) {
      r(11,35,10,1,'#fffced47');r(15,36,1,8,'#1d20382e');
    } else {
      r(row===1?16:13,36,2,1,'#fff7d081');
    }
  }
  return out;
}
