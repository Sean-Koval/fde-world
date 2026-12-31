# Characters

Everyone in the game is drawn in code by one small renderer: a skeleton is posed, simple solids are hung on it (body,
clothes, hair, hats, bags, medals), and the result is lit, outlined and turned into pixels. So anything a person wears
is there in all eight directions, in every movement, in their portrait and in the wardrobe, without drawing it again.

| File | What it holds |
| --- | --- |
| `game/src/art/people.js` | The public functions (no Phaser): `lookFor`, `drawPortrait`, `portraitURL`, `drawStrip` |
| `game/src/art/people/poses.js` | Every movement, frame by frame (`ANIMS`) |
| `game/src/art/people/body.js`, `hair.js`, `gear.js`, `creatures.js` | Clothes and builds, hair and hats, things worn and carried, the chicken and the robot |
| `game/src/art/people/face.js`, `portrait.js` | Expressions, eyes, beards, glasses; the close-up portrait |
| `game/src/art/people/cast.js` | One hand-written look for everybody with a name |
| `game/src/art/people/looks.js` | The shorthand those looks are written in, and made-up people for everyone else |
| `game/src/art/people/medal-art.js` | How each medal looks |
| `game/src/world/people.js` | People in Phaser: textures, movements, expressions, walking |
| `game/src/round/stage.js`, `faces.js` | The dressing-room preview; blinking and talking portraits |
| `game/src/core/medals.js`, `cosmetics.js`, `demeanor.js` | Medals, rewards and what is worn; how a contact's face follows a talk |

## Using a person in a scene

```js
import { ensurePerson, playPerson, actPerson, facePerson, setExpression, stepPerson } from '../world/people.js';

const key = ensurePerson(this, 'ppl_ann', A.people.lookFor('ann', 'Controller', { company: 'fs-ap-01' }));
const s = this.add.sprite(x, y, key, 0).setOrigin(0.5, 1);   // still 16 x 32 world units, feet at the bottom middle

playPerson(s, 'idle', 'down');             // loops until something else plays
playPerson(s, 'sittalk');                  // dir defaults to the way they already face
await actPerson(s, 'hand', { dir: 'left' });        // once, then back to idle. Resolves true if it ran to the end
actPerson(s, 'wave', { times: 4, next: 'listen' }); // four waves, then listen
facePerson(s, player.x, player.y);         // turn to a point, any of 8 directions
setExpression(s, 'worried');               // keeps the movement going; null puts their own face back
stepPerson(s, vx, vy, { run, dt });        // every frame, from a velocity: walk, run, turn, stand, fidget
```

`s.play(`${key}_walk_left`)` works as it always has, for every movement and all eight directions. The picture is drawn
the first time it is needed (about 1 ms a frame) and walking and standing are warmed up in spare moments.

**Directions:** `down left right up downleft downright upleft upright`. `dir8(dx, dy)` and `dir4(dir)` convert.

**Movements**

| Name | Use it for | Loops |
| --- | --- | --- |
| `idle` `walk` `run` | standing (breathes, blinks, glances), moving | yes |
| `talk` `listen` `think` | the three states of a conversation | yes |
| `point` | at a board or a screen (face them to it) | yes |
| `hand` | giving a page over; pair with the other person's `hand` a beat later | no |
| `nod` `shake` `shrug` | short answers | no |
| `wave` `cheer` `clap` `dance` | hello, good news | yes |
| `worry` `tired` `cross` | how someone waits when it isn't going well | yes |
| `phone` `read` `write` | busy with a phone, a page, a clipboard | yes |
| `sit` `sittalk` `type` `eat` | on a chair or bench. The seat is 5 units up, so put them on the seat's front edge and give the chair the lower depth (the higher one when they face up) | yes |
| `fish` | on a pier. The rod's tip is 12 units out and 18.5 up from the feet, sideways (3 higher on frame 3, the tug) | yes |
| `brolly` `brollywalk` | standing and walking under an umbrella | yes |
| `ride` `rideidle` | chosen by themselves when a ride is worn | yes |

**Expressions:** `neutral content happy delight think worried skeptical annoyed surprised confused proud tired impressed
relieved`. The old moods (`talk think happy worried neutral`) still work.

**On the street.** `world/life.js` moves people, `world/routines.js` finds places to do things (`bench`, `meal`, `fish`, a `chat` for
two, a `group` of three, something to `look` at) and `world/activity-art.js` seats them and draws the plate, the line and the
bubble. What someone wants to do comes from their own habits and the hour (`wishes` in `world/residents.js`); in the rain
nobody sits, two in three open an umbrella (`world/brolly.js`, with the `brolly` and `brollywalk` movements) and the rest
hurry. `world/visits.js` sends people into businesses and home at night. `world/streetnews.js` has a neighbour come over after a round, a side
area or a medal. Two neighbours bring a dog (`art/dog.js`, `world/dogs.js`), and
people who `wait` on a platform ride the tram (`world/riders.js`). All words are in `data/street.json`: 100 characters at most, no company's problem, no figures. They come off a shuffled deck
(`draw`), so nothing repeats back to back. A new activity is a spot in `routines.js` plus one `act('...')` line.

## Portraits

`portraitURL(spec, mood)` gives a 96 x 96 picture as a data URL. Any `<img class="por">` on the page blinks by itself.
While a line is typed out with `typeOut`, the portrait in the same `.dlg`, `.react`, `.memo` or `.frame` moves its mouth.
To do it yourself: `talkFace(img, talkMs(line))` from `round/faces.js`. Portraits elsewhere: add `data-face`.
Show them at 96 px or a whole multiple with `class="por lg"`; smaller sizes are smoothed.

`demeanor(lines)` in `core/demeanor.js` turns what a contact has answered so far into an expression, so good questions
in a row win them over and pitching wears them down.

## Adding a person

One line in `cast.js`, keyed by `scenario-id/person-id`:

```
'hc-refill-01/rosa': 's5 h=braidbun.black o=scrubs.teal p=teal.white b=soft a=mid gear=stethoscope gl=round lanyard hold=cup',
```

`s` skin, `h` hair style and colour, `o` outfit.top.inner.accent, `p` trousers.shoes, `b` build, `a` age, `hold` in hand.
`looks.js` has the whole list. Keep people varied and dressed for the job they do. Nobody looks like a real person or a
known character.

## Medals and rewards

`core/medals.js` decides who has earned what from the rounds in the save. A medal marks a skill shown in play, never time
spent. To add one: a rule there, a picture in `medal-art.js`, and a test in `tests/round/cosmetics.cases.mjs`.
Six **craft badges** (`core/crafts.js`, ids `c_...`) climb from bronze to silver to gold on a part's score at different
companies; `medals()` gives them with `lv`, `have`, `need` and `near`. They and the career badges are drawn by `badge-art.js`
(shape and colour say which, metal and pips how far). `round/award.js` has the picture (`awardImg`), the progress marks
(`awardMeter`, `nearLine`) and the card that shows when one is earned (`awardMoment`, on `medal:earned`). When a badge starts
asking for more, give it `was:` with the old rule: `core/badge-keep.js` keeps what a save already had.
`pinned()` lists the three worn. `onMedals(fn)` and the bus event `medal:earned` tell you about new ones.
`noticeLine({ worn: worn(), chance })` gives a line someone might say about a medal or an outfit, or null: use it for a
client's greeting or small talk, now and then. `drawMedal(ctx, id)` paints one at 32 x 44, for a wall or a cabinet.

To add clothing: an entry in `ITEMS` (`core/cosmetics.js`) with what it takes to earn, and how it looks in
`OUTFIT_LOOKS` (`art/cosmetics.js`) or in `gear.js`/`hair.js`. Saved wardrobes only hold ids, so old saves keep working.
