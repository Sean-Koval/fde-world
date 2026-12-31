// Art density: world units stay (1 tile = 16 units), textures may hold more pixels than units. docs/ART_CONTRACT.md.
// A texture with density 2 has 2 art pixels per world unit. Phaser is told the texture is half its real size, so every
// frame, origin, body, crop and scale in the game keeps working in world units, and only the picture is finer. Density-1
// and density-2 textures live side by side; nothing that draws them needs to know which is which.
import { makeCanvas } from './util.js';

export const DENSITY = 2;

// A canvas for art at the given density: w, h in world units; draw on it in art pixels (0..w*d, 0..h*d).
export function artCanvas(w, h, d = DENSITY) {
  const [c, ctx] = makeCanvas(Math.round(w * d), Math.round(h * d));
  c.density = d;
  return [c, ctx];
}
// Add a canvas as a texture. Its density is the third argument, else canvas.density, else 1.
export function addArt(T, key, canvas, d = canvas.density || 1) {
  if (T.exists(key)) T.remove(key);
  const tex = T.addCanvas(key, canvas);
  return setDensity(tex, d);
}
// Mark a texture (canvas or image) as drawn at density d. Call it before adding frames; give frames in world units.
export function setDensity(tex, d) {
  if (!tex || !(d > 1)) return tex;
  const s = tex.source[0], big = s.image, w = big.width / d, h = big.height / d;
  if (!s.renderer?.gl) { // the plain canvas renderer has no texture coordinates to scale: give it a small copy
    const [c, ctx] = makeCanvas(Math.ceil(w), Math.ceil(h));
    ctx.drawImage(big, 0, 0, w, h);
    s.image = c; tex.customData.big = big;
  }
  tex.customData.density = d;
  s.width = w; s.height = h;
  tex.frames.__BASE?.setSize(w, h);
  if ('width' in tex) { tex.width = w; tex.height = h; }
  return tex;
}
// The canvas behind a texture was redrawn: send it to the GPU again (keeps the density).
export function refreshArt(tex) {
  const s = tex.source[0], d = tex.customData.density || 1, big = tex.customData.big;
  if (big) { const ctx = s.image.getContext('2d'); ctx.clearRect(0, 0, s.image.width, s.image.height); ctx.drawImage(big, 0, 0, s.image.width, s.image.height); return; }
  s.update();
  if (d > 1) { s.width = s.image.width / d; s.height = s.image.height / d; }
}
// A texture's whole picture at its full size, for reading or copying art pixels. The plain canvas renderer draws from a
// small copy, so its getSourceImage() is not the picture the art's own numbers are about.
export const artImage = (tex) => tex.customData?.big || tex.getSourceImage();
// A frame's rectangle in the pixels of its own image: { img, x, y, w, h, d }.
export function framePixels(fr) {
  const d = fr.texture.customData?.big ? 1 : fr.texture.customData?.density || 1;
  return { img: fr.source.image, x: fr.cutX * d, y: fr.cutY * d, w: fr.cutWidth * d, h: fr.cutHeight * d, d };
}
// Draw a frame on a 2D canvas whose own density is `to`: x, y in world units (top left).
export function drawFrame(ctx, fr, x, y, to = 1) {
  const p = framePixels(fr);
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(p.img, p.x, p.y, p.w, p.h, Math.round(x * to), Math.round(y * to), Math.round(fr.cutWidth * to), Math.round(fr.cutHeight * to));
}
// Smooth, crisp motion: things may stand between world units, and every quad lands on a whole screen pixel. (Phaser's
// own roundPixels snaps to whole world units, which is two art pixels and shows as a stutter when you walk.)
export function crispCamera(cam) {
  cam.setRoundPixels(false);
  Object.defineProperty(cam, 'renderRoundPixels', { configurable: true, get: () => true, set() {} });
  return cam;
}
