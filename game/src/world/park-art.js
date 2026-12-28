// Harbor Park's moving parts. Its buildings are 3D models (world/bld3d.js), its props come from the shared atlas.
import { frame } from './assets.js';
import { PARK_PROP_META } from './parkmap.js';
import { world } from './state.js';
import { LIT } from './lit.js';

// The turbine's blades: a sprite on the nacelle that turns slowly (still with reduced motion).
export function addTurbineBlades(scene, prop, nightDepth = 9000) {
  const m = PARK_PROP_META.turbine, top = prop.y - m.a[1] * m.h;
  const f = frame('props', 'turbine_blades'), b = scene.add.image(prop.x + 1, top + 12, f.key, f.frame).setDepth(prop.y + 1);
  if (!world.reducedMotion) scene.tweens.add({ targets: b, angle: 360, duration: 7000, repeat: -1 });
  const light = scene.add.image(prop.x, top + 9, 'fx_glow').setBlendMode(LIT).setTint(0xff6a5a).setScale(0.2).setDepth(nightDepth + 1).setAlpha(0);
  return { blades: b, light };
}
