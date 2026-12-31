// How people move. Every animation is a function from a frame number to a pose: where the pelvis, feet and hands are,
// how the back and head turn, and what the face does. No drawing here (see body.js) and no DOM.
//
// Pose fields (all optional, art pixels and degrees):
//   px py pz   pelvis offset            pYaw pRoll       pelvis turn
//   lean       bend forward from the waist   yaw roll     chest turn and tilt (on top of the pelvis)
//   hYaw hPitch hRoll  head turn, nod (+ down), tilt
//   fL fR      feet: [side, up, forward, pitch] from the hip line; pitch + = toes up
//   aL aR      hands: [side, up, forward] from the shoulder, in chest space (arm is 12.8 long; + side = outwards)
//   eL eR      which way the elbow points (chest space)
//   face       expression name; blink 0..1, gaze [x, y], mouth (viseme) override it
//   lag        what the head did a frame ago, for hair, capes and anything loose: [side, up, forward]
//   prop       something in the hands: 'paper' | 'phone' | 'cup' | 'pen' | 'laptop' | 'pointer' | 'folder'
//   seat       height of the seat when sitting
import { lerp } from './rig.js';

const TAU = Math.PI * 2;
const { sin, cos, max, min, PI } = Math;
const ease = t => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
const HANG = 1.5;                       // hands hang a little away from the body

export const REST = {
  px: 0, py: 0, pz: 0, pYaw: 0, pRoll: 0, lean: 0, yaw: 0, roll: 0, hYaw: 0, hPitch: 0, hRoll: 0,
  fL: [0.2, 0, 0.3, 0], fR: [0.2, 0, -0.3, 0], aL: [HANG, -12.2, 0.6], aR: [HANG, -12.2, 0.6], eL: [0.35, 0, -1], eR: [0.35, 0, -1],
  face: '', blink: 0, gaze: [0, 0], lag: [0, 0, 0], prop: null, seat: 0,
};
const P = o => ({ ...REST, ...o });

// ------------------------------------------------------------------ gaits ---
// One foot over a stride: on the ground sliding back for `st` of it, then swinging through.
function foot(u, S, st, lift, heel, toe) {
  u = ((u % 1) + 1) % 1;
  if (u < st) {
    const k = u / st;
    const pitch = k < 0.18 ? lerp(toe, 0, k / 0.18) : k > 0.62 ? -heel * ((k - 0.62) / 0.38) : 0;
    return [0, k > 0.62 ? 2.0 * ((k - 0.62) / 0.38) : 0, S * (1 - 2 * k), pitch];
  }
  const w = (u - st) / (1 - st);
  return [0, lerp(2.0, 0, w) + lift * sin(PI * min(1, w * 1.12)) * (1 - w * 0.25), lerp(-S, S, ease(w * 1.02)), lerp(-heel - 12, toe, ease(w * 1.1))];
}
// Walk: heel, roll, push off, swing. The pelvis is lowest just after a foot lands and highest as the feet pass.
export function walk(f, n = 8, o = {}) {
  const p = f / n, S = o.S || 6.6, a = TAU * p, sw = o.swing ?? 1;
  const bob = 0.95 * cos(2 * TAU * (p - 0.31)), prev = 0.95 * cos(2 * TAU * (p - 0.31 - 1 / n));
  const L = foot(p, S, 0.58, 3.4, 34, 20), R = foot(p + 0.5, S, 0.58, 3.4, 34, 20);
  return P({
    py: -0.75 + bob, px: 0.7 * cos(TAU * (p - 0.3)), pYaw: -9 * cos(a), pRoll: 2.5 * cos(TAU * (p - 0.3)),
    lean: 3 + (o.lean || 0), yaw: 17 * cos(a), roll: -1.5 * cos(TAU * (p - 0.3)), hYaw: -7 * cos(a), hPitch: 1 * cos(2 * a),
    fL: L, fR: R,
    aL: [HANG + 0.3, -11.6 + 1.5 * max(0, -cos(a)) * sw, -6.6 * cos(a) * sw + 0.8], aR: [HANG + 0.3, -11.6 + 1.5 * max(0, cos(a)) * sw, 6.6 * cos(a) * sw + 0.8],
    lag: [0.6 * sin(a), (prev - bob) * 0.9, -1.3],
  });
}
// Run: short contact, both feet off the ground twice a stride, elbows bent, a clear forward lean.
export function run(f, n = 8) {
  const p = f / n, a = TAU * p;
  const F = u => {
    u = ((u % 1) + 1) % 1; const st = 0.36, S = 8.6;
    if (u < st) { const k = u / st; return [0, k > 0.55 ? 3 * (k - 0.55) / 0.45 : 0, lerp(6.4, -S, k), k > 0.5 ? -52 * (k - 0.5) / 0.5 : lerp(8, 0, k * 2)]; }
    const w = (u - st) / (1 - st);
    // the heel kicks up behind, then the knee drives through
    return [0, w < 0.35 ? lerp(3, 9.2, ease(w / 0.35)) : lerp(9.2, 0.4, ease((w - 0.35) / 0.65)), lerp(-S, 6.4, ease(w * 1.05)), w < 0.5 ? lerp(-52, -70, w * 2) : lerp(-70, 10, (w - 0.5) * 2)];
  };
  const fly = 1.9 * -cos(2 * TAU * (p - 0.12)), prev = 1.9 * -cos(2 * TAU * (p - 0.12 - 1 / n));
  const arm = c => (c > 0 ? [0.2, lerp(-8.6, -4.6, c), lerp(1, 8.2, c)] : [1.4, lerp(-8.6, -7.6, -c), lerp(1, -5.4, -c)]);
  return P({
    py: -0.6 + fly, pYaw: -13 * cos(a), pRoll: 0, lean: 15, yaw: 26 * cos(a), hYaw: -13 * cos(a), hPitch: -9,
    fL: F(p), fR: F(p + 0.5), aL: arm(-cos(a)), aR: arm(cos(a)), eL: [0.5, -0.25, -1], eR: [0.5, -0.25, -1],
    lag: [0.8 * sin(a), (prev - fly) * 0.8, -2.9],
  });
}
// Standing on a board: side on, knees soft, arms out for balance. t is 0..1 over the loop.
export function ride(f, n = 8, moving = true) {
  const a = TAU * f / n, k = moving ? 1 : 0.4;
  return P({
    py: -2.2 + 0.4 * sin(a), pYaw: 52, yaw: -12 + 4 * k * sin(a), hYaw: -38, lean: 7, roll: 3 * k * sin(a),
    fL: [3.0, 0, 1.0, 0], fR: [3.0, 0, -1.0, 0],
    aL: [5.6 + 0.8 * k * sin(a), -8.6 + 0.9 * k * sin(a), 2.2], aR: [5.4 - 0.8 * k * sin(a), -9.0 - 0.9 * k * sin(a), 0.6],
    lag: [0, -0.3 * sin(a), moving ? -2.6 : -0.3],
  });
}

// --------------------------------------------------------------- standing ---
function stand(k, o = {}) { // k: 0 breathing out .. 1 breathing in
  const u = 0.55 * k;
  const b = { aL: [HANG + 0.1 * k, -12.2 + u, 0.6], aR: [HANG + 0.1 * k, -12.2 + u, 0.6], breath: k, hPitch: -1 * k, lag: [0, -0.3 * k, 0] };
  return P({ ...b, ...o });
}
const IDLE = [
  stand(0), stand(1), stand(0.4, { blink: 1 }),
  stand(0.6, { hYaw: 32, yaw: 5, gaze: [1, 0] }), stand(0.4, { hYaw: -30, yaw: -5, gaze: [-1, 0] }),
  // weight on the other leg, a look at the watch hand
  stand(0.3, { px: -1.1, pRoll: -4, roll: 4, hRoll: -4, fL: [0.9, 0, 1.6, 0] }),
];

// Speaking with the hands. Six frames, two gestures.
const TALK = [
  stand(0.3, { mouth: 1, aR: [0.6, -7.2, 6.4], eR: [0.8, -0.5, -0.6], hPitch: -2 }),
  stand(0.6, { mouth: 3, aR: [2.6, -5.2, 7.0], eR: [0.9, -0.6, -0.4], hPitch: 2, hRoll: 4, py: -0.3 }),
  stand(0.4, { mouth: 0, aR: [2.2, -6.0, 6.8], eR: [0.9, -0.6, -0.4], hPitch: 3 }),
  stand(0.6, { mouth: 2, aR: [1.2, -7.0, 6.2], aL: [1.2, -7.0, 6.2], eR: [0.8, -0.5, -0.6], eL: [0.8, -0.5, -0.6], hPitch: -1 }),
  stand(0.8, { mouth: 3, aR: [3.6, -6.4, 5.6], aL: [3.6, -6.4, 5.6], eR: [0.9, -0.6, -0.5], eL: [0.9, -0.6, -0.5], hPitch: 1, hRoll: -4 }),
  stand(0.4, { mouth: 1, aR: [1.4, -7.4, 5.8], aL: [1.4, -8.2, 5.0], eR: [0.8, -0.5, -0.6], eL: [0.8, -0.5, -0.6], blink: 1 }),
];
const LISTEN = [
  stand(0.2, { hRoll: 5, hYaw: 4, aL: [-3.6, -8.4, 4.6], aR: [-4.2, -9.4, 5.0], eL: [1, -0.3, -0.4], eR: [1, -0.3, -0.4] }),
  stand(0.7, { hRoll: 5, hPitch: 6, hYaw: 4, aL: [-3.6, -8.1, 4.6], aR: [-4.2, -9.1, 5.0], eL: [1, -0.3, -0.4], eR: [1, -0.3, -0.4] }),
  stand(0.4, { hRoll: 5, hPitch: 0, hYaw: 4, blink: 1, aL: [-3.6, -8.3, 4.6], aR: [-4.2, -9.3, 5.0], eL: [1, -0.3, -0.4], eR: [1, -0.3, -0.4] }),
];
// A hand on the chin, eyes up and away, then a small nod.
const THINK = [
  stand(0.2, { face: 'think', gaze: [1, 1], hRoll: -7, hPitch: -4, aR: [-4.6, 5.6, 8.0], eR: [0.5, -1, 0.2], aL: [-5.4, -6.6, 5.2], eL: [1, -0.6, 0] }),
  stand(0.7, { face: 'think', gaze: [1, 1], hRoll: -8, hPitch: -6, aR: [-4.6, 5.7, 7.9], eR: [0.5, -1, 0.2], aL: [-5.4, -6.4, 5.2], eL: [1, -0.6, 0] }),
  stand(0.4, { face: 'think', gaze: [-1, 0], hRoll: -3, hPitch: 3, aR: [-4.6, 4.8, 8.3], eR: [0.5, -1, 0.2], aL: [-5.4, -6.6, 5.2], eL: [1, -0.6, 0] }),
  stand(0.4, { face: 'think', blink: 1, hRoll: -6, hPitch: 0, aR: [-4.6, 5.3, 8.1], eR: [0.5, -1, 0.2], aL: [-5.4, -6.6, 5.2], eL: [1, -0.6, 0] }),
];
// Pointing something out on a board to the side and up.
const POINT = [
  stand(0.2, { yaw: 14, hYaw: 24, hPitch: -6, aL: [10.6, 3.4, 5.4], eL: [0.4, -1, -0.3], aR: [-0.5, -10.6, 3.6], mouth: 1 }),
  stand(0.6, { yaw: 16, hYaw: 20, hPitch: -8, aL: [10.6, 6.4, 4.4], eL: [0.4, -1, -0.3], aR: [-0.5, -10.2, 3.8], mouth: 2 }),
  stand(0.4, { yaw: 8, hYaw: -10, hPitch: 0, aL: [10.8, 4.8, 4.8], eL: [0.4, -1, -0.3], aR: [2.0, -7.4, 6.0], eR: [0.8, -0.5, -0.6], mouth: 3 }),
];
// Holding something out with both hands: reach in, offer, let go.
const HAND = [
  stand(0.2, { aL: [-1.6, -7.6, 6.2], aR: [-1.6, -7.6, 6.2], prop: 'paper', eL: [1, -0.4, -0.4], eR: [1, -0.4, -0.4] }),
  stand(0.5, { lean: 7, aL: [-2.0, -4.6, 10.4], aR: [-2.0, -4.6, 10.4], prop: 'paper', eL: [1, -0.4, -0.4], eR: [1, -0.4, -0.4], hPitch: -4, face: 'happy' }),
  stand(0.5, { lean: 9, aL: [-1.8, -4.4, 10.8], aR: [-1.8, -4.4, 10.8], prop: 'paper', eL: [1, -0.4, -0.4], eR: [1, -0.4, -0.4], hPitch: -5, face: 'happy' }),
  stand(0.4, { aL: [0.6, -8.4, 5.4], aR: [0.6, -8.4, 5.4], eL: [1, -0.4, -0.4], eR: [1, -0.4, -0.4], face: 'happy' }),
];
const NOD = [stand(0.3, { hPitch: -4, face: 'happy' }), stand(0.5, { hPitch: 13, face: 'happy', blink: 1, lag: [0, 1, 0] }), stand(0.4, { hPitch: 2, face: 'happy' })];
const SHAKE = [stand(0.3, { hYaw: 22, face: 'skeptical' }), stand(0.3, { hYaw: 0, face: 'skeptical', blink: 1 }), stand(0.3, { hYaw: -22, face: 'skeptical' }), stand(0.3, { hYaw: 0, face: 'skeptical' })];
const WAVE = [
  stand(0.5, { face: 'happy', aR: [5.0, 8.6, 2.2], eR: [1, -0.6, 0], hRoll: 5, mouth: 3 }),
  stand(0.7, { face: 'happy', aR: [8.4, 7.4, 2.2], eR: [1, -0.6, 0], hRoll: 7, mouth: 2 }),
];
// Arms up, off the ground, down again.
const CHEER = [
  stand(0, { py: -3.2, face: 'delight', lean: 8, aL: [2.6, -9.4, -3.2], aR: [2.6, -9.4, -3.2], lag: [0, -0.5, 0] }),
  stand(1, { py: 4.4, face: 'delight', aL: [4.6, 11.0, 0.8], aR: [4.6, 11.0, 0.8], eL: [1, 0, 0.1], eR: [1, 0, 0.1], fL: [0.6, 3.4, -1.2, -30], fR: [0.6, 5.0, -2.4, -40], hPitch: -8, lag: [0, -2.2, 0] }),
  stand(1, { py: 5.6, face: 'delight', aL: [5.4, 11.0, 0.8], aR: [5.4, 11.0, 0.8], eL: [1, 0, 0.1], eR: [1, 0, 0.1], fL: [0.8, 5.0, -2.0, -36], fR: [0.8, 6.4, -3.2, -46], hPitch: -10, lag: [0, 0.2, 0] }),
  stand(0.4, { py: -2.0, face: 'delight', aL: [5.6, 8.6, 1.2], aR: [5.6, 8.6, 1.2], eL: [1, 0, 0.1], eR: [1, 0, 0.1], hPitch: -4, lag: [0, 2.0, 0] }),
  stand(0.6, { face: 'delight', aL: [6.2, 8.8, 1.2], aR: [6.2, 8.8, 1.2], eL: [1, 0, 0.1], eR: [1, 0, 0.1], hPitch: -6, hRoll: 5 }),
];
// A hand at the back of the neck, shoulders round, weight shifting.
const WORRY = [
  stand(0.1, { face: 'worried', lean: 5, hPitch: 7, hRoll: 5, aR: [-1.6, 7.6, -2.6], eR: [1, 0.3, 0.3], aL: [-1.0, -11.8, 3.0], gaze: [-1, -1] }),
  stand(0.6, { face: 'worried', lean: 5, hPitch: 5, hRoll: 7, aR: [-1.2, 7.9, -2.4], eR: [1, 0.3, 0.3], aL: [-1.0, -11.5, 3.0], gaze: [1, -1], px: -0.7 }),
  stand(0.3, { face: 'worried', lean: 6, hPitch: 8, hRoll: 5, aR: [-1.6, 7.5, -2.6], eR: [1, 0.3, 0.3], aL: [-1.0, -11.8, 3.0], blink: 1 }),
];
const TIRED = [
  stand(0, { face: 'tired', lean: 11, hPitch: 13, aL: [0.6, -12.4, 2.6], aR: [0.6, -12.4, 2.6], py: -0.8 }),
  stand(1, { face: 'tired', lean: 7, hPitch: 6, aL: [0.6, -12.0, 2.0], aR: [0.6, -12.0, 2.0], py: -0.5 }),
  stand(0.4, { face: 'tired', lean: 11, hPitch: 15, blink: 1, aL: [0.6, -12.4, 2.6], aR: [0.6, -12.4, 2.6], py: -0.9 }),
];
const ARMS = { aL: [-7.6, -5.4, 5.0], aR: [-7.4, -4.0, 5.6], eL: [1, -0.5, -0.2], eR: [1, -0.5, -0.2] };
const CROSS = [
  stand(0.2, { ...ARMS, face: 'skeptical', hRoll: 4 }),
  stand(0.8, { ...ARMS, face: 'skeptical', hRoll: 4, hPitch: -2, py: 0 }),
  stand(0.4, { ...ARMS, face: 'skeptical', hRoll: -3, hYaw: 14, gaze: [1, 0] }),
  stand(0.4, { ...ARMS, face: 'skeptical', hRoll: 4, blink: 1 }),
];
const SHRUG = [stand(1, { face: 'confused', aL: [4.6, -6.0, 4.4], aR: [4.6, -6.0, 4.4], eL: [0.6, -1, -0.4], eR: [0.6, -1, -0.4], hRoll: 9 }), stand(0.3, { face: 'confused', aL: [4.0, -7.6, 4.0], aR: [4.0, -7.6, 4.0], eL: [0.6, -1, -0.4], eR: [0.6, -1, -0.4], hRoll: 5 })];
const PHONE = [
  stand(0.2, { hPitch: 17, aR: [-3.4, -4.6, 7.6], eR: [0.8, -0.8, -0.2], prop: 'phone', gaze: [0, -1] }),
  stand(0.7, { hPitch: 18, aR: [-3.4, -4.4, 7.6], eR: [0.8, -0.8, -0.2], prop: 'phone', gaze: [0, -1] }),
  stand(0.3, { hPitch: 16, aR: [-3.4, -4.6, 7.6], eR: [0.8, -0.8, -0.2], prop: 'phone', blink: 1 }),
];
const WRITE = [
  stand(0.3, { hPitch: 15, aL: [-3.2, -6.4, 7.0], aR: [-4.4, -4.8, 7.6], prop: 'clipboard', eL: [0.9, -0.6, -0.3], eR: [0.9, -0.6, -0.2] }),
  stand(0.5, { hPitch: 15, aL: [-3.2, -6.4, 7.0], aR: [-3.2, -5.4, 7.8], prop: 'clipboard', eL: [0.9, -0.6, -0.3], eR: [0.9, -0.6, -0.2] }),
  stand(0.4, { hPitch: 4, aL: [-3.2, -6.4, 7.0], aR: [-2.4, -4.6, 8.0], prop: 'clipboard', eL: [0.9, -0.6, -0.3], eR: [0.9, -0.6, -0.2], blink: 1 }),
];

// ---------------------------------------------------------------- sitting ---
const SEAT = 9.2;
const sit = (k, o = {}) => stand(k, {
  seat: SEAT, py: -(17 - SEAT) + 0.6, pz: -1, lean: 1, fL: [0.6, 0, 8.2, 0], fR: [0.6, 0, 7.8, 0],
  aL: [-1.8, -10.0, 6.0], aR: [-1.8, -10.0, 6.0], eL: [0.8, 0, -1], eR: [0.8, 0, -1], ...o,
});
const SIT = [sit(0), sit(1), sit(0.4, { blink: 1 }), sit(0.5, { hYaw: 26, gaze: [1, 0] })];
const SITTALK = [
  sit(0.3, { mouth: 1, aR: [0.4, -6.8, 7.2], eR: [0.8, -0.5, -0.6] }),
  sit(0.7, { mouth: 3, aR: [2.6, -5.0, 7.4], eR: [0.9, -0.6, -0.4], hRoll: 4 }),
  sit(0.4, { mouth: 2, aR: [1.4, -7.0, 7.0], aL: [1.4, -7.0, 7.0], eR: [0.8, -0.5, -0.6], eL: [0.8, -0.5, -0.6] }),
  sit(0.4, { mouth: 0, blink: 1 }),
];
const TYPE = [
  sit(0.3, { aL: [-2.0, -7.6, 8.2], aR: [-2.0, -7.0, 8.6], hPitch: 7, lean: 6, gaze: [0, -1] }),
  sit(0.4, { aL: [-1.6, -7.0, 8.6], aR: [-1.6, -7.6, 8.2], hPitch: 7, lean: 6, gaze: [0, -1] }),
  sit(0.5, { aL: [-2.4, -7.5, 8.3], aR: [-1.2, -7.1, 8.6], hPitch: 6, lean: 6, gaze: [0, -1] }),
  sit(0.4, { aL: [-1.8, -7.1, 8.6], aR: [-2.2, -7.5, 8.2], hPitch: 5, lean: 6, blink: 1 }),
];

// ------------------------------------------------------------------- list ---
// frames: how many; at(i): the pose; ms: [frame, milliseconds] pairs in play order (walk and run set their own pace);
// loop: false plays once and stays on the last frame.
const list = (poses, ms, loop = true) => ({ frames: poses.length, at: i => poses[i], ms, loop });
// Lunch on a bench: a sandwich up to the mouth, a bite, a good chew.
const EAT = [
  sit(0.2, { aR: [-2.6, -8.0, 7.6], aL: [-2.6, -8.4, 7.4], prop: 'food', gaze: [0, -1], hPitch: 8 }),
  sit(0.5, { aR: [-4.0, -3.4, 7.6], aL: [-3.2, -7.4, 7.2], eR: [0.9, -0.6, -0.3], prop: 'food', mouth: 3 }),
  sit(0.6, { aR: [-5.0, -0.6, 7.0], aL: [-3.2, -7.4, 7.2], eR: [1, -0.4, -0.2], prop: 'food', mouth: 2, blink: 1, hPitch: 5 }),
  sit(0.4, { aR: [-3.0, -6.4, 7.6], aL: [-2.8, -8.0, 7.4], prop: 'food', mouth: 1, face: 'happy' }),
  sit(0.3, { aR: [-3.0, -6.6, 7.6], aL: [-2.8, -8.0, 7.4], prop: 'food', mouth: 0, face: 'happy', hYaw: 14 }),
];
// Fishing off a pier: the rod held out low, a sway, a tug.
const FISH = [
  stand(0.2, { aR: [-2.2, -7.4, 8.0], aL: [-3.4, -8.6, 6.6], prop: 'rod', gaze: [0, -1], hPitch: 5 }),
  stand(0.7, { aR: [-2.2, -7.0, 8.2], aL: [-3.4, -8.4, 6.8], prop: 'rod', gaze: [0, -1], hPitch: 5 }),
  stand(0.4, { aR: [-2.2, -7.2, 8.0], aL: [-3.4, -8.5, 6.6], prop: 'rod', blink: 1, hPitch: 5 }),
  stand(0.6, { aR: [-2.0, -4.0, 7.2], aL: [-3.0, -5.4, 6.0], prop: 'rod', lean: -7, face: 'surprised' }),
];
// A little dance: hips one way, arms the other, a clap over the head.
const DANCE = Array.from({ length: 8 }, (_, i) => {
  const t = (i / 8) * TAU, s = sin(t), hop = max(0, sin(t * 2)) * 1.4;
  return P({ py: hop - 0.6, px: 1.5 * s, pRoll: 5 * s, roll: -7 * s, hRoll: 7 * s, yaw: 12 * s, face: 'delight', mouth: i % 4 === 1 ? 3 : 1, blink: i === 6 ? 1 : 0, lag: [-1.4 * s, -hop * 0.6, 0],
    fL: [0.8, max(0, s) * 2.6, 0.5, 0], fR: [0.8, max(0, -s) * 2.6, -0.5, 0], aL: [5.2, 2.0 + 5.0 * s, 4.0], aR: [5.2, 2.0 - 5.0 * s, 4.0], eL: [1, -0.8, -0.3], eR: [1, -0.8, -0.3] });
});
const CLAP = [
  stand(0.3, { aL: [-1.0, -3.6, 8.4], aR: [-1.0, -3.6, 8.4], eL: [1, -0.6, -0.2], eR: [1, -0.6, -0.2], face: 'happy', mouth: 1 }),
  stand(0.5, { aL: [-4.6, -3.2, 8.4], aR: [-4.6, -3.2, 8.4], eL: [1, -0.6, -0.2], eR: [1, -0.6, -0.2], face: 'happy', mouth: 1 }),
];
const READ = [
  stand(0.2, { hPitch: 13, aL: [-3.0, -5.6, 7.8], aR: [-3.0, -5.6, 7.8], prop: 'paper', gaze: [-1, -1], eL: [0.9, -0.6, -0.3], eR: [0.9, -0.6, -0.3] }),
  stand(0.6, { hPitch: 13, aL: [-3.0, -5.4, 7.8], aR: [-3.0, -5.4, 7.8], prop: 'paper', gaze: [1, -1], eL: [0.9, -0.6, -0.3], eR: [0.9, -0.6, -0.3] }),
  stand(0.4, { hPitch: 13, aL: [-3.0, -5.6, 7.8], aR: [-3.0, -5.6, 7.8], prop: 'paper', blink: 1, eL: [0.9, -0.6, -0.3], eR: [0.9, -0.6, -0.3] }),
];

// Under an umbrella: the near hand up at the chest, holding the handle (world/brolly.js draws the umbrella itself).
const GRIP = { aR: [-1.0, -4.6, 7.4], eR: [0.9, -0.8, -0.2] };
const BROLLY = [stand(0, GRIP), stand(1, GRIP), stand(0.4, { ...GRIP, blink: 1 }), stand(0.5, { ...GRIP, hPitch: -9, gaze: [1, 1] })];

export const ANIMS = {
  idle: list(IDLE, [[0, 620], [1, 620], [0, 620], [1, 560], [2, 120], [0, 560], [1, 620], [3, 900], [0, 560], [1, 620], [2, 120], [0, 560], [1, 620], [5, 1500], [0, 560], [1, 620], [4, 850], [0, 420], [2, 120]]),
  walk: { frames: 8, at: i => walk(i, 8), fps: 11, loop: true },
  run: { frames: 8, at: i => run(i, 8), fps: 15, loop: true },
  talk: list(TALK, [[0, 170], [1, 190], [2, 130], [0, 150], [1, 170], [3, 190], [4, 210], [3, 150], [5, 140], [4, 190], [2, 220]]),
  listen: list(LISTEN, [[0, 700], [1, 260], [0, 500], [1, 260], [0, 900], [2, 120]]),
  think: list(THINK, [[0, 800], [1, 800], [3, 130], [1, 700], [2, 900], [0, 600]]),
  point: list(POINT, [[0, 260], [1, 420], [0, 220], [1, 380], [2, 520]]),
  hand: list(HAND, [[0, 220], [1, 160], [2, 700], [1, 160], [3, 400]], false),
  nod: list(NOD, [[0, 120], [1, 150], [2, 120], [1, 150], [2, 260]], false),
  shake: list(SHAKE, [[0, 130], [1, 70], [2, 130], [3, 70], [0, 130], [1, 70], [2, 130], [3, 220]], false),
  wave: list(WAVE, [[0, 150], [1, 150]]),
  cheer: list(CHEER, [[0, 130], [1, 110], [2, 170], [1, 90], [3, 130], [4, 300]]),
  worry: list(WORRY, [[0, 650], [1, 700], [2, 130], [0, 500], [1, 600]]),
  tired: list(TIRED, [[0, 900], [1, 1100], [2, 180], [0, 900]]),
  cross: list(CROSS, [[0, 800], [1, 800], [3, 120], [1, 500], [2, 900]]),
  shrug: list(SHRUG, [[1, 120], [0, 600], [1, 200]], false),
  phone: list(PHONE, [[0, 800], [1, 700], [2, 120], [1, 600]]),
  write: list(WRITE, [[0, 180], [1, 180], [0, 180], [1, 180], [2, 420]]),
  sit: list(SIT, [[0, 700], [1, 700], [0, 700], [2, 120], [1, 700], [3, 900]]),
  sittalk: list(SITTALK, [[0, 170], [1, 200], [0, 150], [2, 200], [1, 180], [3, 160]]),
  type: list(TYPE, [[0, 110], [1, 110], [2, 110], [1, 110], [0, 110], [3, 160]]),
  eat: list(EAT, [[0, 900], [1, 160], [2, 320], [1, 140], [3, 260], [4, 260], [3, 260], [4, 700]]),
  fish: list(FISH, [[0, 900], [1, 900], [0, 800], [2, 130], [1, 900], [0, 700], [3, 420]]),
  dance: { frames: 8, at: i => DANCE[i], fps: 10, loop: true },
  clap: list(CLAP, [[0, 110], [1, 90]]),
  read: list(READ, [[0, 1100], [1, 1100], [2, 120], [0, 900], [1, 1200]]),
  brolly: list(BROLLY, [[0, 640], [1, 640], [0, 640], [2, 120], [1, 640], [3, 1200]]),
  brollywalk: { frames: 8, at: i => ({ ...walk(i, 8), ...GRIP }), fps: 11, loop: true },
  ride: { frames: 4, at: i => ride(i, 4, true), fps: 6, loop: true },
  rideidle: { frames: 4, at: i => ride(i, 4, false), fps: 3, loop: true },
};
export const ANIM_NAMES = Object.keys(ANIMS);
