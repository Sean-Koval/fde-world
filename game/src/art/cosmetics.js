// How rewards look when worn, and the small icons for emotes, auras and trails. The figure itself is drawn by
// art/people.js: a worn item is part of the person's spec (spec.worn), so it is there in every direction, in every
// movement, in the portrait and in the wardrobe. No Phaser here.
import { PALETTE as P } from './palette.js';

function makeCanvas(w, h) {
  if (typeof document !== 'undefined') { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  if (typeof OffscreenCanvas !== 'undefined') return new OffscreenCanvas(w, h);
  throw new Error('cosmetics needs a canvas');
}

// Outfits earned as rewards: what each one changes about the clothes in the profile. Hair, skin and glasses stay yours.
export const OUTFIT_LOOKS = {
  fieldjacket: { outfit: 'overshirt', top: 'olive', inner: 'cream', accent: 'mustard' },
  flight: { outfit: 'bomber', top: 'forest', inner: 'white', accent: 'orange' },
  varsity: { outfit: 'varsity', top: 'burgundy', inner: 'cream', accent: 'mustard' },
  labcoat: { outfit: 'coat', top: 'white', inner: 'sky', accent: 'teal', tie: false },
  drafter: { outfit: 'coverall', top: 'denim', inner: 'white', accent: 'orange', bottom: 'denim', shoes: 'brown' },
  trench: { outfit: 'trench', top: 'camel', inner: 'white', accent: 'burgundy', bottom: 'charcoal', shoes: 'brown' },
  tuxedo: { outfit: 'suit', top: 'black', inner: 'white', accent: 'burgundy', bottom: 'black', shoes: 'dark', tie: true },
  capecoat: { outfit: 'trench', top: 'khaki', inner: 'white', accent: 'rust', bottom: 'charcoal', shoes: 'brown', pattern: 'tartan' },
  blueprint: { outfit: 'trench', top: 'denim', inner: 'white', accent: 'orange', bottom: 'charcoal', shoes: 'dark', pattern: 'grid' },
  masterrobe: { outfit: 'trench', top: 'navy', inner: 'cream', accent: 'mustard', bottom: 'black', shoes: 'dark', pattern: 'stars' },
  goldjacket: { outfit: 'blazer', top: 'mustard', inner: 'white', accent: 'black', bottom: 'black', shoes: 'dark' },
};
export const WIZARD_LOOK = { outfit: 'sweater', top: 'plum', inner: 'plum', accent: 'mustard', bottom: 'plum', shoes: 'dark', hairColor: 'white' };
/** The person to draw for what is worn: { top, hat, face, neck, hand, back, ride, avatar, medals: [ids] }. */
export function wornSpec(spec, worn = {}) {
  const out = { ...spec, ...(OUTFIT_LOOKS[worn.top] || {}), worn: { ...worn } };
  if (worn.neck) out.acc = (spec.acc || []).filter(a => a !== 'lanyard'); // one thing round the neck at a time
  if (worn.avatar === 'wizard') { const acc = (spec.acc || []).filter(a => a !== 'headscarf' && a !== 'turban' && a !== 'beard'); Object.assign(out, WIZARD_LOOK, { acc: [...acc, 'beard'] }); }
  return out;
}

// ----------------------------------------------------------------- icons ---
// 9x9 pixel icons for emotes, auras and trails (emotes also pop over your head in the world).
const ICON_PAL = { k: P.ink, w: P.white, W: P.s4, s: P.s3, r: P.r2, R: P.r1, h: P.r3, y: P.y2, Y: P.y1, b: P.y3, g: P.g3, G: P.g2, l: P.g4, t: P.t3, T: P.t2, u: P.u3, U: P.u2, p: P.p1, P: P.p0, n: P.k1, c: P.c3, C: P.c2, o: P.y0 };
export const ICONS = {
  wave: ['..c.c....', '.cc.cc...', '.cccccc..', 'cccccccc.', '.cccccCc.', '..cccccC.', '..cccCC..', '...CC....', '.........'],
  thumbs: ['...c.....', '..cc.....', '..cc.....', 'CccccccC.', 'Ccccccc..', 'CccccccC.', 'Ccccccc..', 'CccccCC..', '.........'],
  heart: ['.........', '.rr...rr.', 'rhhr.rrrR', 'rhrrrrrrR', 'rrrrrrrrR', '.rrrrrrR.', '..rrrrR..', '...rrR...', '....R....'],
  idea: ['...yyy...', '..ybyyy..', '.ybbyyyY.', '.ybyyyyY.', '.yyyyyYY.', '..yyyYY..', '...sss...', '...WWW...', '....s....'],
  dance: ['....uuuu.', '....u..u.', '....u..u.', '....u..u.', '..uuu.uuu', '.uuuu.uuu', '.uuu..uu.', '.........', '.........'],
  confetti: ['r...y..u.', '..g...n..', 'y...u...r', '...r..g..', '.u..y....', 'n....r..y', '..g...u..', 'y..n....g', '...r..y..'],
  backflip: ['....y....', '...yby...', 'yyyybyyyy', '.yybbbyy.', '..yyyyy..', '..yy.yy..', '.yy...yy.', '.y.....y.', '.........'],
  glow: ['...lll...', '.lGgggGl.', '.GgggggG.', 'lggwwwggl', 'lggwwwggl', 'lggwwwggl', '.GgggggG.', '.lGgggGl.', '...lll...'],
  sparkle: ['....w....', '....t....', '..w.T.w..', '.wtTwTtw.', '..w.T.w..', '....t....', '.w..w..b.', 'btb...byb', '.b.....b.'],
  golden: ['..bbbbb..', '.b.....b.', 'b..yyy..b', '..yybyy..', '..ybbby..', '..yybyy..', 'b..yyy..b', '.b.....b.', '..bbbbb..'],
  footprints: ['.........', '.tt......', 'tTTt.....', '.tt..tt..', '.....tTt.', '..tt..tt.', '.tTTt....', '..tt.....', '.........'],
  rainbow: ['.........', '..rrrrr..', '.ryyyyyr.', 'ryggggg.r', 'yguuuuug.', 'gup...pug', 'up.....pu', 'p.......p', '.........'],
};
export function iconCanvas(id, scale = 3) {
  const rows = ICONS[id];
  if (!rows) return null;
  const cv = makeCanvas(9 * scale, 9 * scale), ctx = cv.getContext('2d');
  rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) { const c = ICON_PAL[row[x]]; if (c) { ctx.fillStyle = c; ctx.fillRect(x * scale, y * scale, scale, scale); } } });
  return cv;
}
// The 9x9 icon as one small canvas at 1x, for Phaser textures.
export const iconRows = id => ICONS[id] || null;
export const ICON_COLORS = ICON_PAL;
