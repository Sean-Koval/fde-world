// What the scenes' files mention of Phaser when they run in the worker (sceneworker.js), where there is no Phaser: nothing is
// shown there, only painted.
class Scene {}
const BlendModes = { NORMAL: 0, ADD: 1, MULTIPLY: 2, SCREEN: 3 };
const Between = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
class Shader {}
export default { Scene, BlendModes, Math: { Between, Clamp: (v, a, b) => Math.max(a, Math.min(b, v)), Distance: { Between: (a, b, c, d) => Math.hypot(a - c, b - d) } },
  Display: { BaseShader: Shader, Color: { GetColor: (r, g, b) => (r << 16) | (g << 8) | b } }, GameObjects: { Shader }, Input: { Keyboard: { KeyCodes: {} } }, Scenes: { CREATING: 4 }, Textures: { TextureManager: class {} } };
