// A finite script stays beside its speaker until closed or the player walks away.
// Ambient comments and open-ended questions keep their own timing and UI.
import { canvasBounds, spriteAnchor } from '../hud/speech.js';
import { world } from './state.js';
import { held } from './held.js';
import { A } from './assets.js';
import { personOf } from './people.js';
import { bus } from '../bus.js';
import { glyph } from '../ui/ui.js';
import './conversation.css';

export function converse(scene, person, lines, key, name) {
  if (!lines.length || !world.hud || world.paused) return;
  if (scene.conversation) { scene.conversation.next(); return; }
  const { s } = person, layer = world.hud.speech, mode = world.mode;
  const start = { x: scene.player.x, y: scene.player.y };
  scene.cancelPath?.();
  scene.stopMoving?.();
  scene.player.body.setVelocity(0, 0);
  held.releaseAll('conversation');
  world.hud.hidePrompt();
  let i = 0;
  const close = () => layer.close(key, true);
  const update = () => {
    if (world.mode !== mode || world.paused || document.body.classList.contains('rd-sheet-open') ||
        Math.hypot(scene.player.x - start.x, scene.player.y - start.y) > 12 || !s.active) close();
  };
  function cleanup() {
    person.talking = false;
    scene.conversation = null;
    scene.events.off('update', update);
    scene.events.off('sleep', close);
    scene.events.off('shutdown', close);
    window.removeEventListener('keydown', onKey, true);
    if (document.activeElement === document.body || bubble.contains(document.activeElement)) {
      const canvas = scene.game.canvas;
      canvas.tabIndex = -1;
      canvas.focus({ preventScroll: true });
    }
  }
  const bubble = layer.say({ key, speaker: key, name, text: lines[0], cls: 'town-script',
    anchor: spriteAnchor(scene, s), bounds: canvasBounds(scene, 48), ms: 2147483647,
    reduced: true, onClose: cleanup });
  person.talking = true;
  bubble.onclick = null;
  bubble.setAttribute('role', 'dialog');
  bubble.setAttribute('aria-label', name);
  const heading = bubble.querySelector('.sp-name'), message = bubble.querySelector('.sp-text');
  message.setAttribute('aria-live', 'polite');
  // The same person, close up: their own face and clothes (art/people), blinking and talking like a client's.
  const portrait = document.createElement('img');
  portrait.alt = ''; portrait.dataset.face = ''; portrait.width = portrait.height = 60;
  portrait.src = A.people.portraitURL(personOf(person.key)?.spec, 'happy');
  heading.prepend(portrait);
  const done = document.createElement('button');
  done.dataset.close = '';
  done.setAttribute('aria-label', 'Close conversation');
  done.className = 'ui-btn flat sm sq'; done.innerHTML = glyph('close');
  done.onclick = close;
  heading.append(done);
  const footer = document.createElement('div'), count = document.createElement('span'), action = document.createElement('button');
  footer.className = 'town-choices';
  action.dataset.next = ''; action.className = 'ui-btn go';
  action.onclick = next;
  footer.append(count, action);
  message.after(footer);
  function render() {
    message.textContent = lines[i];
    bus.emit('face:talk', { el: message, ms: Math.min(5000, lines[i].length * 42) });
    message.scrollTop = 0;
    count.textContent = `${i + 1} of ${lines.length}`;
    action.textContent = i === lines.length - 1 ? 'Close' : 'Next';
    layer.layout();
    action.focus({ preventScroll: true });
  }
  function next() {
    if (++i >= lines.length) close();
    else render();
  }
  function onKey(e) {
    if (e.ctrlKey || e.altKey || e.metaKey || !['Escape', 'e', 'E', ' ', 'Enter'].includes(e.key)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (!e.repeat) {
      if (e.key === 'Escape' || (e.target === done && [' ', 'Enter'].includes(e.key))) close();
      else next();
    }
  }
  scene.conversation = { close, next };
  scene.events.on('update', update);
  scene.events.once('sleep', close);
  scene.events.once('shutdown', close);
  window.addEventListener('keydown', onKey, true);
  render();
}
