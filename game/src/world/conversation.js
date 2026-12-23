// Finite street conversations use the same controls, camera anchoring and
// dismissal rules as staff dialogue. Open-ended discovery remains separate.
import { canvasBounds, spriteAnchor } from '../hud/speech.js';
import { world } from './state.js';
import { held } from './held.js';
import { A } from './assets.js';
import { personOf, playPerson } from './people.js';
import { bus } from '../bus.js';
import { glyph, holdFocus } from '../ui/ui.js';
import './conversation.css';

// A walker can listen to the entire exchange and leave, or join it. The
// second segment has its own count because the invitation is optional.
function exchange(plan, park) {
  if (plan.period === 'night') return park ? {
    lines: ['There’s the light again. Out past the last boat.', 'Three short flashes. Someone’s taking pictures?', 'What do you think it is?'],
    reply: ['A reflection? Let’s wait for the tram.', 'There! Three bright windows going past. Good eye.'],
  } : {
    lines: ['I swear that bakery was dark a minute ago.', 'The first batch goes in while the rest of town is asleep.', 'Can you tell what they’re making?'],
    reply: ['Cinnamon, you think?', 'I’ll get up early. Save us a place in line.'],
  };
  if (park) return {
    lines: ['A gull stole my sandwich right out of the bag.', 'That one on the post? He’s got a bit of lettuce on his head.', 'Should we guard the other half?'],
    reply: ['Good idea. You watch the sky.', 'I’ll split what’s left three ways.'],
  };
  if (plan.period === 'morning') return {
    lines: ['The flower stall was empty when I came through.', 'I saw someone carrying armfuls of tulips toward the tram.', 'Did you see where they went?'],
    reply: ['The platform? That makes sense.', 'It’s the driver’s last run today. We should go say goodbye.'],
  };
  if (plan.period === 'evening') return {
    lines: ['We’ve walked this block twice. Where did we leave the bikes?', 'We sat by the fountain first. Then we came here.', 'Any ideas?'],
    reply: ['You saw us on the tram?', 'Oh, of course. Both bikes are at home. Let’s get the tram back.'],
  };
  return {
    lines: ['I’m trying to sketch the clock tower.', 'You’ve drawn everything except the clock.', 'Will you keep an eye on the time for me?'],
    reply: ['You’re right. We can hear it from here.', 'Listen for the bell. That’s the end of our break.'],
  };
}

const meals = {
  morning: ['The baker saves the end of the loaf for me.', 'It’s the best part for dipping in coffee.'],
  evening: ['I missed the tram, so I ordered soup.', 'I can see the next one coming. I might let it go by too.'],
  night: ['The night crew takes a break here after the last delivery.', 'We leave a light on for the driver.'],
};
function localLines(plan, lines, park) {
  if (plan?.spot.kind === 'meal') return meals[plan.period] || lines;
  if (plan?.spot.kind === 'fish' && plan.period === 'night')
    return ['Watch the little red float in the lamplight.', 'If it vanishes, give me a nudge. Last time I dozed off, I lost the bait.'];
  if (plan?.spot.kind === 'bench' && park)
    return ['I count the boats from here.', 'That blue one’s been round the harbor three times. Someone’s learning to steer.'];
  return lines;
}

export function converse(scene, person, lines, key, name) {
  if (!lines.length || !world.hud || world.paused) return;
  if (scene.conversation) { scene.conversation.next(); return; }
  const layer = world.hud.speech, mode = world.mode;
  const start = { x: scene.player.x, y: scene.player.y };
  const plan = person.activity?.phase === 'active' ? person.activity : null;
  const partner = plan?.spot.kind === 'chat' && plan.people.find(p => p !== person);
  const people = partner ? [person, partner] : [person];
  const park = scene.place === 'park';
  const story = partner && exchange(plan, park);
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

  function open(segment, invite) {
    let speaker = 0, script, freeFocus;
    const valid = () => world.mode === mode && !world.paused && !document.body.classList.contains('rd-sheet-open') &&
      Math.hypot(scene.player.x - start.x, scene.player.y - start.y) <= 12 &&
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
      for (const p of people) { p.talking = false; p.artTick = -1; }
      if (document.activeElement === document.body || script.el.contains(document.activeElement)) {
        const canvas = scene.game.canvas;
        canvas.tabIndex = -1;
        canvas.focus({ preventScroll: true });
      }
    }
    function line(i) {
      if (!script) return; // script() draws once before returning the handle
      speaker = i % people.length;
      const el = script.el;
      if (partner) {
        const label = people[speaker].name;
        el.querySelector('.sp-name').textContent = label;
        el.setAttribute('aria-label', label + ' is talking');
        const face = el.querySelector('.sp-face');
        if (face && faces[speaker]) face.src = faces[speaker];
        for (const [j,p] of people.entries()) {
          if (p.activityArt) p.activityArt.clear();
          if (!world.reducedMotion) playPerson(p.s, j === speaker ? 'talk' : 'listen', p.dir);
        }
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
  open(story ? story.lines : localLines(plan, lines, park), !!story);
}
