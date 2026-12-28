// Finite street conversations use the same controls, camera anchoring and
// dismissal rules as staff dialogue. Open-ended discovery remains separate.
import { canvasBounds, spriteAnchor } from '../hud/speech.js';
import { world } from './state.js';
import { held } from './held.js';
import { A } from './assets.js';
import { personOf, playPerson, actPerson, dir4, dir8, canAct } from './people.js';
import { exchange } from './residents.js';
import { bus } from '../bus.js';
import { glyph, holdFocus } from '../ui/ui.js';
import './conversation.css';

// town: { period, sky } when it is a neighbour on the street, whose friends may be there too.
export function converse(scene, person, lines, key, name, town = null) {
  if (!lines.length || !world.hud || world.paused) return;
  if (scene.conversation) { scene.conversation.next(); return; }
  const layer = world.hud.speech, mode = world.mode;
  const start = { x: scene.player.x, y: scene.player.y };
  const plan = person.activity?.phase === 'active' ? person.activity : null;
  const friends = plan && plan.people.length > 1 ? plan.people.filter(p => p !== person) : [];
  const people = [person, ...friends], partner = friends.length > 0, solo = !partner && town;
  const story = partner && exchange({ period: plan.period || town?.period || 'afternoon', sky: town?.sky || 'clear', park: scene.place === 'park' });
  const you = scene.player, sits = plan && plan.spot.kind !== 'chat' && plan.spot.kind !== 'group' && plan.spot.kind !== 'look';
  const faces = people.map(p => {
    const look = personOf(p.key)?.spec;
    return look ? A.people.portraitURL(look, 'happy') : null;
  });
  const anchors = people.map(p => spriteAnchor(scene, p.s));
  scene.cancelPath?.();
  scene.stopMoving?.();
  scene.player.body.setVelocity(0, 0);
  held.releaseAll('conversation');
  world.hud.hidePrompt();

  // A step in any direction ends it there and then, and the step is taken.
  const walking = () => { const k = held.read(); return !!(k.x || k.y || (world.hud.joyState?.active && world.hud.joyState.mag > 0.4)); };
  if (town && canAct(you) && !world.reducedMotion) playPerson(you, 'idle', scene.facing = dir4(dir8(person.s.x - you.x, person.s.y - you.y), scene.facing));

  function open(segment, invite) {
    let speaker = 0, script, freeFocus;
    const valid = () => world.mode === mode && !world.paused && !document.body.classList.contains('rd-sheet-open') &&
      Math.hypot(scene.player.x - start.x, scene.player.y - start.y) <= 12 && !walking() &&
      people.every(p => p.s.active && (!plan || p.activity === plan));
    const close = () => script.close(false);
    const update = () => { if (!valid()) close(); };
    function release() {
      // A keyed HUD dismissal removes the bubble directly. Close its script
      // too so the next key press goes to the scene, even during shutdown.
      if (layer.live === script) return script.close(false);
      const focused = document.activeElement;
      freeFocus?.();
      if (focused !== document.body && focused?.isConnected && !script.el.contains(focused))
        focused.focus({ preventScroll: true });
      scene.events.off('update', update);
      scene.events.off('sleep', close);
      scene.events.off('shutdown', close);
      if (scene.conversation !== script) return;
      scene.conversation = null;
      for (const p of people) { p.talking = false; p.artTick = -1; clearTimeout(p.hush); if (solo && !sits && canAct(p.s) && p.s.active) playPerson(p.s, 'idle', p.dir); }
      if (document.activeElement === document.body || script.el.contains(document.activeElement)) {
        const canvas = scene.game.canvas;
        canvas.tabIndex = -1;
        canvas.focus({ preventScroll: true });
      }
    }
    function line(i) {
      if (!script) return; // script() draws once before returning the handle
      speaker = !partner ? 0 : i % 2 ? (invite ? 1 : people.length - 1) : 0; // the one who asks also hears your answer
      const el = script.el;
      if (partner) {
        const label = people[speaker].name, role = el.querySelector('.sp-role');
        el.querySelector('.sp-name').textContent = label;
        if (role && people[speaker].job) { role.textContent = people[speaker].job; el.querySelector('.sp-name').append(' ', role); }
        el.setAttribute('aria-label', label + ' is talking');
        const face = el.querySelector('.sp-face');
        if (face && faces[speaker]) face.src = faces[speaker];
        for (const [j,p] of people.entries()) {
          if (p.activityArt) p.activityArt.clear();
          if (!world.reducedMotion) playPerson(p.s, j === speaker ? 'talk' : 'listen', p.dir);
        }
      }
      else if (solo && !world.reducedMotion && canAct(person.s)) {
        const say = () => playPerson(person.s, sits ? 'sittalk' : 'talk', person.dir), rest = () => { if (person.talking && person.s.active) playPerson(person.s, sits ? 'sit' : 'listen', person.dir); };
        clearTimeout(person.hush);
        if (i === 0 && !sits && !person.greeted) { person.greeted = true; actPerson(person.s, 'wave', { dir: person.dir, times: 2, next: 'talk' }); } else say();
        person.hush = setTimeout(rest, 900 + segment[i].length * 42);
      }
      if (!world.reducedMotion) bus.emit('face:talk', { el: el.querySelector('.sp-text'), ms: Math.min(5000, segment[i].length * 42) });
    }
    const [speakerName, role] = name.split(', ', 2);
    script = layer.script({
      key, speaker: key, name: speakerName, role, lines: segment, portrait: faces[0], reduced: true,
      anchor: () => anchors[speaker](), bounds: canvasBounds(scene, 48),
      near: valid, onLine: line, onClose: release,
      action: invite ? { label: 'Join in', fn: () => { if (valid()) open(story.reply, false); } } : null,
    });
    if (!script) return;
    script.el.classList.add('town-script');
    if (segment.length < 4) script.el.classList.add('brief');
    // anywhere on the bubble goes on, like the button
    if (town) script.el.addEventListener('click', e => { if (!e.target.closest('button') && !String(window.getSelection?.() || '')) script.next(); });
    const dismiss = script.el.querySelector('.sp-x');
    dismiss.classList.add('ui-btn', 'flat', 'sm', 'sq');
    dismiss.innerHTML = glyph('close');
    for (const button of script.el.querySelectorAll('.sp-b')) {
      button.classList.add('ui-btn');
      if (!button.classList.contains('go')) button.classList.add('flat');
    }
    freeFocus = holdFocus(script.el);
    // speech.script lets Enter/Space activate a focused button natively.
    // Stop that same key from also reaching the scene's window shortcut.
    script.el.addEventListener('keydown', e => {
      if (e.key === 'Enter' || e.key === ' ') e.stopPropagation();
    });
    scene.conversation = script;
    for (const p of people) p.talking = true;
    scene.events.on('update', update);
    scene.events.once('sleep', close);
    scene.events.once('shutdown', close);
    line(0);
    layer.layout();
    script.el.querySelector('.go').focus({ preventScroll: true });
  }
  open(story ? story.lines : lines, !!story);
}
