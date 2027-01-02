// Verzen markeren met een zachte kleur, los van aantekeningen. Per vers één kleur.
// Opslag: { 'JHN.3.16': { k: 'goud', op: '2026-12-14T…' } }. Weghalen bewaart { k: null, op },
// zodat samenvoegen met een backup weet dat het weg moet (het nieuwste moment telt).
import { db } from './db.js';

export const KLEUREN = [
  ['goud', 'Goud'],
  ['groen', 'Groen'],
  ['blauw', 'Blauw'],
  ['roze', 'Roze'],
];
const GELDIG = new Set(KLEUREN.map(([k]) => k));
const SLEUTEL = 'markeringen';

export const sleutelVan = (code, hoofdstuk, vers) => `${code}.${hoofdstuk}.${vers}`;

// '3-5' of ['3', '7-8'] -> [3, 4, 5, 7, 8]
export function losseVerzen(verzen) {
  const uit = [];
  for (const deel of [].concat(verzen).flatMap((x) => String(x).split(','))) {
    const [van, tot = van] = deel.split('-').map(Number);
    if (!Number.isInteger(van) || !Number.isInteger(tot)) continue;
    for (let v = van; v <= Math.min(tot, van + 200); v++) uit.push(v);
  }
  return [...new Set(uit)];
}

export function schoneMarkeringen(x) {
  const uit = {};
  if (!x || typeof x !== 'object' || Array.isArray(x)) return uit;
  for (const [s, m] of Object.entries(x)) {
    if (!/^[0-9A-Z]{3}\.\d{1,3}\.\d{1,3}$/.test(s) || !m || typeof m.op !== 'string') continue;
    if (m.k !== null && !GELDIG.has(m.k)) continue;
    uit[s] = { k: m.k, op: m.op };
  }
  return uit;
}

// Per vers het nieuwste moment telt (ook als dat 'weggehaald' is).
export function voegMarkeringenSamen(hier = {}, daar = {}) {
  const uit = { ...hier };
  for (const [s, m] of Object.entries(daar)) if (!uit[s] || uit[s].op < m.op) uit[s] = m;
  return uit;
}

// Zet (of haal weg met kleur null) de kleur van een paar verzen.
export function zetIn(alle, code, hoofdstuk, verzen, kleur, nu = new Date()) {
  const uit = { ...alle };
  for (const v of losseVerzen(verzen)) uit[sleutelVan(code, hoofdstuk, v)] = { k: kleur && GELDIG.has(kleur) ? kleur : null, op: nu.toISOString() };
  return uit;
}

// Kleur van een vers zoals het in de tekst staat ('16' of '16-17': de eerste kleur die er is).
export function kleurVan(alle, code, hoofdstuk, versLabel) {
  for (const v of losseVerzen(versLabel)) {
    const k = alle[sleutelVan(code, hoofdstuk, v)]?.k;
    if (k) return k;
  }
  return null;
}

export async function markeringen() {
  return schoneMarkeringen((await db.instellingen.get(SLEUTEL))?.waarde);
}
export async function zetMarkering(code, hoofdstuk, verzen, kleur) {
  return db.transaction('rw', db.instellingen, async () => {
    const alle = zetIn(await markeringen(), code, hoofdstuk, verzen, kleur);
    await db.instellingen.put({ sleutel: SLEUTEL, waarde: alle });
    return alle;
  });
}
