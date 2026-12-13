import { BIJBELBOEKEN } from './bijbel.js';

// Zonder accenten en hoofdletters: 'Ezechiël' -> 'ezechiel'.
export const kaal = (t) => String(t ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// Zoeken naar een boek, eventueel met een hoofdstuk: 'jes 58', 'Psalm 23', '1kor 13', '1 kon'.
// Geeft { boeken: [code, ...], hoofdstuk } — de boeken die passen, en het nummer (of 0).
export function zoekBoek(invoer, aantallen = {}) {
  const t = kaal(invoer).trim().replace(/^([1-3])\s*(?=\D)/, '$1 ').replace(/\s+/g, ' ');
  if (!t) return { boeken: [], hoofdstuk: 0 };
  const m = t.match(/^(.*?)\s*(\d+)?$/);
  const woord = (m?.[1] ?? '').trim();
  const hoofdstuk = Number(m?.[2]) || 0;
  const namen = BIJBELBOEKEN.filter(([c]) => !Object.keys(aantallen).length || aantallen[c]).map(([c, n]) => [c, kaal(n)]);
  const zoekwoord = woord || t;
  // Psalm/Psalmen: het meervoud en het enkelvoud tellen allebei.
  const past = (n) => n.startsWith(zoekwoord) || n.split(' ').some((d) => d.startsWith(zoekwoord)) || (zoekwoord === 'psalm' && n === 'psalmen');
  const boeken = namen.filter(([, n]) => past(n)).map(([c]) => c);
  return { boeken, hoofdstuk: woord ? hoofdstuk : 0 };
}
