// Facts worked out while a picture is painted and needed again whenever it is shown: where a floor's lamps are, how deep the
// water is. Kept here by picture so that a picture painted in the worker (world/ahead) arrives with its facts.
//   const LAMPS = notes('lamps'); LAMPS[key] = [...]
const all = {};
export const notes = (name) => (all[name] ||= {});
export const allNotes = () => all;
export const takeNotes = (more) => { for (const [name, o] of Object.entries(more || {})) Object.assign(notes(name), o); };
