// Aantekeningen bij de Bijbel, alleen op dit apparaat (en straks in de backup en het uitwisselbestand).
// Zelfde vorm als in Uitgelezen, zodat ze later samen te voegen zijn:
// { id, code, hoofdstuk, vers ('5' of '5-7', of '' voor het hele hoofdstuk), tekst, datum, gewijzigd?, vertaling? }
// Verwijderde aantekeningen worden onthouden (id en moment), zodat ze bij samenvoegen niet terugkomen.
import { db } from './db.js';
import { BIJBELBOEKEN } from './bijbel.js';

const SLEUTEL = 'aantekeningen';
const WEG = 'aantekeningenWeg';
const CODES = new Set(BIJBELBOEKEN.map(([c]) => c));

export async function aantekeningen() {
  return (await db.instellingen.get(SLEUTEL))?.waarde ?? [];
}
export async function verwijderde() {
  return (await db.instellingen.get(WEG))?.waarde ?? [];
}
async function bewaarLijst(lijst) {
  await db.instellingen.put({ sleutel: SLEUTEL, waarde: lijst });
  return lijst;
}

export const nieuwId = () => `b${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

// Nieuw (zonder id) of een bestaande wijzigen (alleen de tekst). Geeft de id terug.
export async function bewaarAantekening(a) {
  return db.transaction('rw', db.instellingen, async () => {
    const lijst = await aantekeningen();
    const nu = new Date().toISOString();
    if (a.id && lijst.some((x) => x.id === a.id)) {
      await bewaarLijst(lijst.map((x) => (x.id === a.id ? { ...x, tekst: a.tekst, gewijzigd: nu } : x)));
      return a.id;
    }
    const nieuw = {
      id: nieuwId(),
      code: a.code,
      hoofdstuk: a.hoofdstuk,
      vers: a.vers || '',
      tekst: a.tekst,
      datum: nu,
      ...(a.vertaling ? { vertaling: String(a.vertaling).slice(0, 20) } : {}),
    };
    await bewaarLijst([...lijst, nieuw]);
    return nieuw.id;
  });
}

export async function verwijderAantekening(id) {
  await db.transaction('rw', db.instellingen, async () => {
    await bewaarLijst((await aantekeningen()).filter((x) => x.id !== id));
    const weg = (await verwijderde()).filter((x) => x.id !== id);
    await db.instellingen.put({ sleutel: WEG, waarde: [...weg, { id, op: new Date().toISOString() }] });
  });
}

// Verzen samenvatten: [5, 6, 7] -> '5-7', [3] -> '3'.
export function versLabel(nummers) {
  const n = [...new Set(nummers.map(Number).filter((x) => x > 0))].sort((a, b) => a - b);
  if (!n.length) return '';
  return n.length === 1 ? String(n[0]) : `${n[0]}-${n.at(-1)}`;
}

// In de volgorde van de Bijbel, dan hoofdstuk en vers.
export function sorteerAantekeningen(lijst) {
  const plek = Object.fromEntries(BIJBELBOEKEN.map(([c], i) => [c, i]));
  const eersteVers = (a) => Number(String(a.vers || '0').split('-')[0]);
  return [...lijst].sort(
    (a, b) => plek[a.code] - plek[b.code] || a.hoofdstuk - b.hoofdstuk || eersteVers(a) - eersteVers(b) || String(a.datum).localeCompare(String(b.datum))
  );
}

// Nieuwste eerst (gewijzigd telt als nieuw).
export const laatst = (a) => a.gewijzigd || a.datum || '';
export function nieuwsteEerst(lijst) {
  return [...lijst].sort((a, b) => laatst(b).localeCompare(laatst(a)));
}

// Alleen goede aantekeningen doorlaten (uit een bestand of backup).
export function schoneAantekeningen(x) {
  if (!Array.isArray(x)) return null;
  return x
    .filter((a) => a && CODES.has(a.code) && Number.isInteger(a.hoofdstuk) && a.hoofdstuk >= 1 && a.hoofdstuk <= 150 && typeof a.tekst === 'string' && a.tekst.trim())
    .map((a) => ({
      id: typeof a.id === 'string' && a.id ? a.id.slice(0, 40) : nieuwId(),
      code: a.code,
      hoofdstuk: a.hoofdstuk,
      vers: typeof a.vers === 'string' && /^\d{1,3}(-\d{1,3})?$/.test(a.vers) ? a.vers : '',
      tekst: a.tekst.slice(0, 200000),
      datum: typeof a.datum === 'string' ? a.datum : '',
      ...(typeof a.gewijzigd === 'string' ? { gewijzigd: a.gewijzigd } : {}),
      ...(typeof a.vertaling === 'string' && a.vertaling ? { vertaling: a.vertaling.slice(0, 20) } : {}),
    }));
}
