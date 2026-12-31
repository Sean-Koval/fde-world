// Walking behind things. A building, the Spire or a tall prop blocks you only at its ground base: a strip
// along its front edge, where its walls meet the ground. Everything above that strip is the building rising
// up, so you can walk round the back of it. While you're back there the building is drawn over you, it fades
// a little, and a pale outline of you shows through it, so you never lose track of where you are.
//
// The pure parts (groundBase, hiddenBehind) are what the tests check; Occluders runs it in a scene.

export const BASE_DEPTH = 28;   // how deep a building's base is, front to back, in pixels (under two tiles)
export const FADE = 0.55;       // a building's alpha while you're behind it
export const GHOST_ALPHA = 0.6; // the outline's alpha

// The ground base of something whose solid box (in world pixels) is `box`: its front strip, `depth` deep.
export function groundBase(box, depth = BASE_DEPTH) {
  const d = Math.min(depth, box.h);
  return { x: box.x, y: box.y + box.h - d, w: box.w, h: d };
}

// The player's body on screen, feet at (px, py): the sprite is 16 x 32, anchored bottom centre.
export const playerBox = (px, py) => ({ x: px - 6, y: py - 26, w: 12, h: 24 });
const overlapArea = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

// Is a player standing at (px, py) hidden behind `o`? o.rect = the picture's box, o.front = the y of its
// front edge (its draw depth). Behind = feet above the front edge, and the picture covers a good part of you.
// o.covers(x, y), where there is one, says whether the picture is really there: a frame has open ground in its corners.
export function hiddenBehind(o, px, py, share = 0.3) {
  if (py >= o.front) return false;
  const pb = playerBox(px, py);
  if (overlapArea(pb, o.rect) < share * pb.w * pb.h) return false;
  if (!o.covers) return true;
  let n = 0; for (let i = 0; i < 3; i++) for (let j = 0; j < 6; j++) if (o.covers(pb.x + 2 + i * 4, pb.y + 2 + j * 4)) n++;
  return n >= share * 18;
}

export class Occluders {
  // ghostDepth: draw the outline above everything in the world but under the night shade.
  constructor(scene, { ghostDepth = 8990 } = {}) {
    this.scene = scene; this.list = []; this.hiddenBy = null; this.ghostDepth = ghostDepth;
    this.ghost = null; this.ghostA = 0;
  }
  // parts: a function returning the display objects that fade together (they can be replaced later).
  add({ id, kind = 'building', rect, front, parts, covers = null }) {
    const o = { id, kind, rect, front, covers, parts: typeof parts === 'function' ? parts : () => parts, a: 1 };
    this.list.push(o);
    return o;
  }
  remove(kind) { this.list = this.list.filter(o => o.kind !== kind); }
  // The building you're behind, if any (the nearest one in front of you).
  which(px, py) {
    let best = null;
    for (const o of this.list) if (hiddenBehind(o, px, py) && (!best || o.front < best.front)) best = o;
    return best;
  }
  update(dt, player, reduced = false) {
    if (!player || !player.active) return;
    const hit = this.which(player.x, player.y);
    this.hiddenBy = hit ? hit.id : null;
    const k = reduced ? 1 : 1 - Math.exp(-12 * Math.min(dt, 0.1));
    for (const o of this.list) {
      const want = hit && (o === hit || hiddenBehind(o, player.x, player.y)) ? FADE : 1;
      if (o.a === want) continue;
      o.a += (want - o.a) * k;
      if (Math.abs(o.a - want) < 0.01) o.a = want;
      for (const p of o.parts()) if (p && p.active) p.setAlpha(o.a);
    }
    // the outline: the player's own frame, filled pale, drawn on top
    const wantG = hit ? GHOST_ALPHA : 0;
    this.ghostA += (wantG - this.ghostA) * k; if (Math.abs(this.ghostA - wantG) < 0.01) this.ghostA = wantG;
    if (!this.ghost && this.ghostA > 0) {
      this.ghost = this.scene.add.image(player.x, player.y, player.texture.key, player.frame.name).setOrigin(0.5, 1).setDepth(this.ghostDepth).setTintFill(0xdff3ff);
    }
    if (this.ghost) {
      const g = this.ghost;
      g.setVisible(this.ghostA > 0).setAlpha(this.ghostA);
      if (this.ghostA > 0) {
        if (g.texture.key !== player.texture.key || g.frame.name !== player.frame.name) g.setTexture(player.texture.key, player.frame.name);
        g.setPosition(player.x, player.y).setScale(player.scaleX).setFlipX(player.flipX);
      }
    }
  }
}
