// What the scenes' files mention of Phaser when they run in the worker (sceneworker.js), where there is no Phaser: nothing is
// shown there, only painted.
class Scene {}
const BlendModes = { NORMAL: 0, ADD: 1, MULTIPLY: 2, SCREEN: 3 };
const Between = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
class Shader {}
const known = { Scene, BlendModes, Math: { Between, Clamp: (v, a, b) => Math.max(a, Math.min(b, v)), Distance: { Between: (a, b, c, d) => Math.hypot(a - c, b - d) } },
  Display: { BaseShader: Shader, Color: { GetColor: (r, g, b) => (r << 16) | (g << 8) | b } }, GameObjects: { Shader }, Input: { Keyboard: { KeyCodes: {} } }, Scenes: { CREATING: 4 }, Textures: { TextureManager: class {} } };
// Any other name a scene file mentions (an event, a constant) answers with something harmless that reads as its own name,
// so that a file can use more of Phaser without this list having to know.
const rest = (own, path) => new Proxy(class {}, {
  get(t, k) {
    if (k === Symbol.toPrimitive) return () => path;
    if (k === 'prototype') return t.prototype;
    if (typeof k === 'symbol') return undefined;
    const v = own[k];
    return v === undefined ? rest({}, `${path}.${k}`) : v && Object.getPrototypeOf(v) === Object.prototype ? rest(v, `${path}.${k}`) : v;
  },
  apply: () => 0,
});
export default rest(known, 'Phaser');
