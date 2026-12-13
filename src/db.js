import Dexie from 'dexie';

// Alles staat in IndexedDB op de iPad zelf, in een eigen database ('bijbel'): Uitgelezen en
// Boeken op hetzelfde adres hebben hun eigen database ('boeken', 'boeken-gedeeld').
// instellingen: { sleutel, waarde } — vertalingen, Bijbeltekst per boek, later aantekeningen.
export const db = new Dexie('bijbel');

db.version(1).stores({
  instellingen: 'sleutel',
});
