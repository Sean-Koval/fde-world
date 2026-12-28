// A street-name board on an iron post, two art pixels per unit: enamel plate, rounded corners, a band in the district's
// colour, finials and bolts. Used for the district names and the way back to the city from a side zone.
import { artCanvas, addArt } from './density.js';
import { drawText, textWidth } from './pixelfont.js';

export function signpost(T, key, label, color, { post = 14, snow = false } = {}) {
  const w = textWidth(label) + 14, bh = 14, h = bh + post;
  if (!T.exists(key)) {
    const [c, ctx] = artCanvas(w, h); ctx.scale(2, 2);
    const B = (col, x, y, bw, hh) => { ctx.fillStyle = col; ctx.fillRect(x, y, bw, hh); }, cx = Math.floor(w / 2);
    B('rgba(11,12,20,0.26)', cx - 4, h - 1.5, 12, 1.5);
    B('#151722', cx - 1.5, bh - 1, 3, post + 0.5); B('#5f6b87', cx - 1, bh - 1, 0.5, post); B('#3b435a', cx - 0.5, bh - 1, 1, post); B('#252a3a', cx - 2, h - 3, 4, 2.5); B('#5f6b87', cx - 2, h - 3, 4, 0.5);
    B('#252a3a', cx - 1, 0, 2, 2); B('#97a5be', cx - 0.5, 0, 0.5, 1);                                             // the finial
    B('#0b0c14', 1, 1.5, w - 2, bh - 2); B('#0b0c14', 0.5, 2, w - 1, bh - 3);                                      // the plate, corners cut
    B('#1f4538', 1, 2, w - 2, bh - 3); B('#2f6350', 1.5, 2, w - 3, 0.5); B('#17352b', 1, bh - 2.5, w - 2, 1.5);
    B('#e9e2cf', 2, 3, w - 4, 0.5); B('#e9e2cf', 2, bh - 4.5, w - 4, 0.5); B('#e9e2cf', 2, 3, 0.5, bh - 7); B('#e9e2cf', w - 2.5, 3, 0.5, bh - 7);   // a line round the lettering
    B(color, 1, bh - 3.5, w - 2, 2); B('rgba(255,255,255,0.45)', 1, bh - 3.5, w - 2, 0.5); B('rgba(11,12,20,0.3)', 1, bh - 2, w - 2, 0.5);
    for (const x of [3.5, w - 4.5]) { B('#97a5be', x, 5.5, 1, 1); B('#151722', x, 6.5, 1, 0.5); }
    drawText(ctx, label, 7, 5, 'rgba(0,0,0,0.45)'); drawText(ctx, label, 7, 4, '#fbf7ef');
    if (snow) { B('#f6f8fc', 1.5, 0.5, w - 3, 1.5); B('#cfd9ea', 1, 2, w - 2, 0.5); }
    addArt(T, key, c).customData.board = true;
  }
  return { w, h };
}
// After dark a lamp over each of these boards, just wide enough to read it by (world/light.js paints them with the others).
export const signLights = (scene, color) => scene.children.list.filter((o) => o.type === 'Image' && o.texture?.customData?.board).map((o) => ({ x: o.x, y: o.y - o.height * o.originY + 8, rx: o.width * 0.62 + 12, ry: 17, a: 0.78, color }));
