// District paving: each district's own setts at the crossings to its doors and in a band along the walking lane in
// front of its buildings (citymap.js builds the list, PAVING has the colours). One canvas, laid just under the street
// art (the rails, the squares and the platforms are drawn over it). docs/CITY_DESIGN.md, "Districts".
import { makeCanvas, hash2 } from './util.js';
import { PAVING } from './citymap.js';

const T = 16;
const limestone = ['#e5d4b6','#e8d9bf','#e2cfb0','#e6d7be'];
const sandstone = ['#d5b99b','#d6bea4','#d8bea1','#d3b89d'];
const slate = ['#728389','#809095','#869699','#70878c'];
export function stoneAt(name,x,y) {
  const palette = name.startsWith('sidewalk') || name==='path' ? limestone
    : name==='plaza' ? sandstone : name==='plaza_trim' ? slate : null;
  return palette ? palette[hash2(x,y)%4] : null;
}

function flagstones(ctx,ground) {
  for (const [j,row] of ground.entries()) for (const [i,name] of row.entries()) {
    const x=i*T, y=j*T;
    if (!stoneAt(name,i,j)) continue;
    ctx.fillStyle=name==='plaza_trim'?'#526870':'#b99e84';
    ctx.fillRect(x,y,T,T);
    const step=name==='plaza'?8:16;
    for(let v=0; v<T; v+=step) {
      const offset=v===8?8:0;
      for(let u=-offset;u<T;u+=16) {
        const l=x+Math.max(u,0), w=Math.min(16,u+16)-Math.max(u,0);
        ctx.fillStyle=stoneAt(name,i*16+u,j*16+v);
        ctx.fillRect(l,y+v,w-.5,step-.5);
        ctx.fillStyle='#fff8dc72';
        ctx.fillRect(l,y+v,w-.5,.5);
        ctx.fillRect(l,y+v,.5,step-.5);
        const h=hash2(l,y+v);
        ctx.fillStyle='#59473725';
        ctx.fillRect(l+1+h%(w-3),y+v+2+(h>>9&3),1,.5);
        ctx.fillStyle='#fffae857';
        ctx.fillRect(l+1+(h>>>11)%(w-3),y+v+2+(h>>12&3),1,.5);
      }
    }
    if (name.startsWith('sidewalk_')) {
      const sides=name.split('_').pop();
      for (const side of sides) {
        ctx.fillStyle='#af9073';
        ctx.fillRect(x+(side==='e'?14:0), y+(side==='s'?14:0), 'ns'.includes(side)?16:2, 'ns'.includes(side)?2:16);
        ctx.fillStyle='#f6eacc';
        ctx.fillRect(x+(side==='e'?14:0), y+(side==='s'?14:0), 'ns'.includes(side)?16:1, 'ns'.includes(side)?1:16);
      }
    }
  }
}
// a tile of 4 px setts in a running bond, with a lighter top edge on each sett (light from the upper left)
function setts(ctx, px, py, [stone, joint], alpha) {
  ctx.globalAlpha = alpha;
  ctx.fillStyle = joint; ctx.fillRect(px, py, T, T);
  for (let r = 0; r < 4; r++) for (let k = -1; k < 4; k++) {
    const x = px + k * 4 + (r % 2 ? 2 : 0) + 1, y = py + r * 4 + 1;
    const x0 = Math.max(px, x), x1 = Math.min(px + T, x + 3);
    if (x1 <= x0) continue;
    ctx.fillStyle = stone; ctx.fillRect(x0, y, x1 - x0, 3);
    ctx.globalAlpha = alpha * 0.35; ctx.fillStyle = '#ffffff'; ctx.fillRect(x0, y, x1 - x0, 1); ctx.globalAlpha = alpha;
  }
  ctx.globalAlpha = 1;
}

export function drawPaving(city) {
  const { W, H, paving } = city;
  const [cv, ctx] = makeCanvas(W * T * 2, H * T * 2);
  ctx.scale(2,2);
  flagstones(ctx,city.ground);
  if (!paving) return cv;
  for (const c of paving.crossings) {
    const col = PAVING[c.district]; if (!col) continue;
    for (let y = c.y0; y <= c.y1; y++) for (let x = c.x0; x <= c.x1; x++) setts(ctx, x * T, y * T, col, 0.9);
    // an edge line either side, in the district's accent, so the crossing reads as a way in
    ctx.fillStyle = col[2];
    ctx.fillRect(c.x0 * T, c.y0 * T, 1, (c.y1 - c.y0 + 1) * T); ctx.fillRect((c.x1 + 1) * T - 1, c.y0 * T, 1, (c.y1 - c.y0 + 1) * T);
  }
  for (const f of paving.frontages) {
    const col = PAVING[f.district]; if (!col) continue;
    for (let x = f.x0; x <= f.x1; x++) setts(ctx, x * T, f.y * T, col, 0.55);
    ctx.globalAlpha = 0.7; ctx.fillStyle = col[2]; ctx.fillRect(f.x0 * T, (f.y + 1) * T - 1, (f.x1 - f.x0 + 1) * T, 1); ctx.globalAlpha = 1;
  }
  return cv;
}
