// The places you can walk round: the city and Harbor Park. Which one a company stands in is data: a company whose
// vertical has a district in the city (citymap.js CITY_VERTICALS) is there, and every other one is in Harbor Park
// (parkmap.js PARK_DISTRICTS). The city scene builds one place at a time (City.js); the HUD, the maps and the
// round screens use these helpers to say where a company is and how to get there. Pure: no Phaser.
import { CITY_VERTICALS, DISTRICTS } from './citymap.js';
import { PARK_DISTRICTS } from './parkmap.js';

export const PLACES = {
  city: { id: 'city', name: 'The city', short: 'CITY', tramStop: 'harbor', ride: 'Ride to Harbor Park' },
  park: { id: 'park', name: 'Harbor Park', short: 'PARK', tramStop: 'park', ride: 'Ride to the city',
    how: 'Take the tram from any city stop (the Harbor Park line leaves the loop at Harbor Junction, on the main street south of the plaza), or walk east along the quay from the Decomposition Docks.' },
};

// The tram network: the city's loop and Harbor Park's loop, joined by the Harbor Park line. It leaves the city's
// loop at Harbor Junction and runs south out of the city, past the Docks, and into Harbor Park from the west
// (citymap.js and parkmap.js lay the rails: city.tram.branch). Every city stop rides through to Harbor Park, and
// Harbor Park's stop rides back to Harbor Junction. Stops in the order the city's tram calls at them.
export const TRAM_NETWORK = {
  line: 'Harbor Park line',
  city: [{ id: 'civic', name: 'Civic Center' }, { id: 'health', name: 'Health Row' }, { id: 'harbor', name: 'Harbor Junction' }, { id: 'financial', name: 'Financial District' }],
  park: [{ id: 'park', name: 'Harbor Park' }],
  junction: 'harbor',
};
// The stops a ride to the other place takes you through, from stop `id` in `place`, as names in order.
export function tramRoute(place, id) {
  const J = TRAM_NETWORK.city.find(s => s.id === TRAM_NETWORK.junction).name, P = TRAM_NETWORK.park[0].name;
  if (place === 'park') return [P, J];
  const from = TRAM_NETWORK.city.find(s => s.id === id);
  return from && from.id !== TRAM_NETWORK.junction ? [from.name, J, P] : [J, P];
}
// The whole network in one line of text, for the maps.
export function tramNetworkText() {
  const J = TRAM_NETWORK.city.find(s => s.id === TRAM_NETWORK.junction).name;
  return `City loop: ${TRAM_NETWORK.city.map(s => s.name).join(' · ')}. ${TRAM_NETWORK.line}: ${J} to ${TRAM_NETWORK.park.map(s => s.name).join(' · ')}, by way of the Docks.`;
}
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
  if (p === 'park') return `${co.company || 'It'} is in Harbor Park${d ? ', ' + d.name : ''}. Take the tram from any city stop, or walk east from the Docks.`;
  return `${co.company || 'It'} is in the city${d ? ', ' + d.name : ''}. Take the tram from the Harbor Park stop on the green.`;
}
