// The few facts about the side areas that the street needs before you have been to one: badges and clothes name them, and your
// own look depends on them. The areas themselves (their jobs, cases and questions, half a megabyte) load behind the street, so
// nothing the street opens with may import them; import this instead. tests/round/side-facts.test.mjs keeps it true.
import { store } from './storage.js';

export const SPIRE_FLOORS = 60;                          // TOP in tower.js
export const YARD_SYSTEMS = 9;                           // SYSTEMS in yard.js
// The Works' briefs, those of the first level and the later ones (BRIEFS in works.js), and the stars a save holds for one.
export const WORKS_FIRST = ['pinecrest', 'brightkettle', 'northgate'];
export const WORKS_LATER = ['fernhill', 'larkspur', 'tidewater', 'cobalt', 'marrow', 'saltmarsh', 'juniper', 'ironbridge', 'quillfeather', 'wrenfield', 'harrow'];
export const worksStars = (id) => Math.max(0, Math.min(3, ((store.get('works', null) || {}).briefs?.[id]?.stars) | 0));
