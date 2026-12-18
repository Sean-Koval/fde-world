// The places you can walk round: the city and Harbor Park. Which one a company stands in is data: a company whose
// vertical has a district in the city (citymap.js CITY_VERTICALS) is there, and every other one is in Harbor Park
// (parkmap.js PARK_DISTRICTS). The city scene builds one place at a time (City.js); the HUD, the maps and the
// round screens use these helpers to say where a company is and how to get there. Pure: no Phaser.
import { CITY_VERTICALS, DISTRICTS } from './citymap.js';
import { PARK_DISTRICTS } from './parkmap.js';

export const PLACES = {
  city: { id: 'city', name: 'The city', short: 'CITY', tramStop: 'harbor', ride: 'Ride to Harbor Park' },
  park: { id: 'park', name: 'Harbor Park', short: 'PARK', tramStop: 'park', ride: 'Ride to the city',
    how: 'Take the tram from the Harbor Park line stop, south-east of the plaza, or walk east along the quay from the Decomposition Docks.' },
};
export const placeOf = (co) => (co && CITY_VERTICALS.includes(co.vertical) ? 'city' : 'park');
export const otherPlace = (p) => (p === 'park' ? 'city' : 'park');
export const placeName = (p) => (PLACES[p] || PLACES.city).name;

// Districts in both places, for colours and names.
const ALL_DISTRICTS = [...DISTRICTS.map(d => ({ ...d, place: 'city' })), ...PARK_DISTRICTS.map(d => ({ ...d, place: 'park' }))];
export const districtOf = (vertical) => ALL_DISTRICTS.find(d => d.vertical === vertical) || null;
export const verticalColor = (vertical) => districtOf(vertical)?.color || '#c9c6d2';

// One line on how to get to a company from where you are. Empty when it stands in the place you're in.
export function wayTo(co, here = 'city') {
  const p = placeOf(co);
  if (p === here) return '';
  const d = districtOf(co.vertical);
  if (p === 'park') return `${co.company || 'It'} is in Harbor Park${d ? ', ' + d.name : ''}. Take the tram from the Harbor Park line stop, or walk east from the Docks.`;
  return `${co.company || 'It'} is in the city${d ? ', ' + d.name : ''}. Take the tram from the Harbor Park stop on the green.`;
}
