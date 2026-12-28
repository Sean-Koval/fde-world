// One finished frame of a person, and sheets of them. Works on plain pixel arrays, so tests and tools run it in Node;
// people.js wraps it in canvases for the game.
import { Raster } from './rig.js';
import { build, setMats } from './body.js';
import { stampFace } from './face.js';
import { ANIMS, REST } from './poses.js';
import { drawRide, RIDES } from './gear.js';
import { drawCreature } from './creatures.js';

// A frame is 48 x 80 art pixels: 24 x 40 world units, feet at the middle near the bottom.
export const FW = 48, FH = 80, FOOT = 4;            // FOOT: art pixels under the feet
export const DIR8 = ['down', 'left', 'right', 'up', 'downleft', 'downright', 'upleft', 'upright'];
export const YAW = { down: 0, downright: 45, right: 90, upright: 135, up: 180, upleft: 225, left: 270, downleft: 315 };
// Straight down the street reads better a touch turned; sideways a touch towards us. Purely a matter of taste.
const LOOK = { down: 0, downright: 40, right: 80, upright: 134, up: 180, upleft: 226, left: 280, downleft: 320 };

let RA = null;
export function raster() { return RA || (RA = new Raster(FW, FH, FW / 2, FH - FOOT, 1)); }

// Things in the hand are held like themselves: a cup in front, a tablet or drawings against the chest, a lantern up.
// [which hand, side, up, forward, how much of the walk's swing is left]
const CARRY = { cup: ['R', -1.6, -5.6, 7.4, 0.25], mug: ['R', -1.6, -5.6, 7.4, 0.25], tablet: ['L', -3.2, -6.6, 6.6, 0.12], folder: ['L', -3.2, -7.0, 6.2, 0.12], binder: ['L', -3.2, -7.0, 6.2, 0.12],
  rolls: ['L', -2.6, -7.0, 5.4, 0.12], trophy: ['L', -3.8, -5.2, 7.6, 0.1], lantern: ['R', 2.4, -4.8, 7.8, 0.3],
  notebook: ['L', -2.4, -5.4, 7.4, 0.1], checklist: ['L', -1.8, -5.6, 7.2, 0.12], magnifier: ['R', 1.6, -5.4, 8.2, 0.25] };
const FREE = new Set(['idle', 'walk', 'run', 'listen', 'ride', 'rideidle', 'worry', 'tired']);
function carrying(pose, spec, anim) {
  const id = (spec.worn && spec.worn.hand) || spec.hold, c = CARRY[id]; if (!c || pose.prop || !FREE.has(anim)) return pose;
  const [k, x, y, z, swing] = c, was = pose['a' + k], arm = [x, y + (pose.lag[1] || 0) * 0.3, z + was[2] * swing];
  const out = { ...pose, ['a' + k]: arm, ['e' + k]: [0.75, -0.7, -0.6] };
  if (id === 'trophy') { out.aR = [-3.8, -7.4, 7.2 + pose.aR[2] * swing]; out.eR = [0.8, -0.6, -0.6]; }
  return out;
}
export function poseFor(anim, frame) { const a = ANIMS[anim] || ANIMS.idle; return a.at(((frame % a.frames) + a.frames) % a.frames); }

// Draw one frame into data (RGBA, dw wide) at (dx, dy).
export function drawFrame(data, dw, dx, dy, spec, dir, anim, frame) {
  const R = raster(), worn = spec.worn || {}, ride = RIDES[worn.ride] ? worn.ride : null;
  let name = anim, pose, lift = 0, t = 0;
  if (ride && (anim === 'walk' || anim === 'run' || anim === 'idle')) {
    const mv = anim !== 'idle'; name = mv ? 'ride' : 'rideidle';
    t = (frame % 8) / 8; pose = ANIMS[name].at(Math.floor(frame / 2) % 4);
    lift = RIDES[ride] + (ride === 'hoverboard' ? 0.5 * Math.sin(t * 2 * Math.PI) : 0);
  } else pose = poseFor(anim, frame);
  pose = carrying(pose, spec, name);
  const foot0 = R.oy;
  shadow(data, dw, dx, dy, lift ? 11 : pose.py > 2 ? 7 : 9);
  setMats(R, spec); mats2(R);
  R.begin(LOOK[dir] ?? 0);
  if (ride) { drawRide(R, ride, t, name === 'ride'); R.oy = foot0 - lift; }
  if (worn.avatar === 'chicken' || worn.avatar === 'robot') { drawCreature(R, worn.avatar, spec, name, frame, pose); R.settle(); } else {
    const J = build(R, spec, pose);
    R.settle();
    stampFace(R, spec, J, pose);
  }
  R.oy = foot0;
  R.ink(data, dw, dx, dy);
}
function mats2(R) {
  R.mat('gemr', ['#4f1f2e', '#7f2e38', '#dc4b4e', '#ff9a90'], 'glow', 2); R.mat('gemb', ['#1e2a4f', '#2c4d86', '#4ba0e0', '#c0ecff'], 'glow', 2);
}
// A soft two-step shadow on the ground.
function shadow(data, dw, dx, dy, rx) {
  const cx = FW / 2, cy = FH - FOOT - 0.5, ry = rx * 0.36;
  for (let y = Math.floor(cy - ry - 2); y <= cy + ry + 2; y++) for (let x = Math.floor(cx - rx - 2); x <= cx + rx + 2; x++) {
    if (x < 0 || y < 0 || x >= FW || y >= FH) continue;
    const q = ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2;
    const a = q < 0.62 ? 86 : q < 1.12 ? 50 : 0; if (!a) continue;
    const o = ((dy + y) * dw + dx + x) * 4;
    if (data[o + 3] < a) { data[o] = 27; data[o + 1] = 23; data[o + 2] = 38; data[o + 3] = a; }
  }
}
export { ANIMS, REST };
