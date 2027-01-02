// Backup van de hele app: aantekeningen (ook de lijst met verwijderde), de voortgang van het
// leesplan, de statistieken, je leesmomenten, gemarkeerde verzen en de voorkeuren ('bijbel:…'). De Bijbeltekst zelf gaat er nooit in.
// Terugzetten voegt samen: er gaat niets verloren dat nu op de iPad staat, behalve wat in de
// backup later is verwijderd dan het hier voor het laatst is gewijzigd.
import { db } from './db.js';
import { aantekeningen, verwijderde, schoneAantekeningen, laatst } from './aantekeningen.js';
import { voortgang, DAGEN } from './leesplan.js';
import { markeringen, schoneMarkeringen, voegMarkeringenSamen } from './markeringen.js';
import { statistiek, leesmomenten, schoneStatistiek, schoneMomenten, voegStatistiekSamen, voegMomentenSamen } from './statistiek.js';

export const SOORT = 'bijbel-backup';
const VOORVOEGSEL = 'bijbel:';
// Hoort bij dit apparaat, niet bij de backup.
const NIET_MEE = new Set(['bijbel:laatsteBackup', 'bijbel:backupGevraagd', 'bijbel:gelijkAan']);

// --- Samenvoegen (los van de opslag, zodat het te testen is) ---

// Verwijderde aantekeningen: per id het laatste moment.
export function voegWegSamen(a = [], b = []) {
  const per = new Map();
  for (const x of [...a, ...b]) {
    if (!x || typeof x.id !== 'string' || typeof x.op !== 'string') continue;
    if (!per.has(x.id) || per.get(x.id).op < x.op) per.set(x.id, { id: x.id, op: x.op });
  }
  return [...per.values()];
}

// Per id de nieuwste houden; wat later is verwijderd dan gewijzigd, blijft weg.
export function voegAantekeningenSamen(hier, daar, weg) {
  const per = new Map();
  for (const a of [...hier, ...daar]) {
    const nu = per.get(a.id);
    if (!nu || laatst(a) > laatst(nu)) per.set(a.id, a);
  }
  const wegOp = new Map(weg.map((x) => [x.id, x.op]));
  return [...per.values()].filter((a) => !(wegOp.has(a.id) && wegOp.get(a.id) >= laatst(a)));
}

// Leesplan: een dag of deel dat ergens gelezen is, blijft gelezen. Een datum gaat voor 'true'.
export function voegLeesplanSamen(hier = {}, daar = {}) {
  const uit = {};
  for (const bron of [hier, daar]) {
    for (const [dag, d] of Object.entries(bron)) {
      for (const k of ['ot', 'nt']) {
        if (!d?.[k]) continue;
        uit[dag] ??= {};
        const oud = uit[dag][k];
        uit[dag][k] = typeof oud === 'string' ? oud : d[k];
      }
    }
  }
  return uit;
}

export function schoonLeesplan(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return {};
  const uit = {};
  for (const [dag, d] of Object.entries(x)) {
    const n = Number(dag);
    if (!Number.isInteger(n) || n < 1 || n > DAGEN || !d || typeof d !== 'object') continue;
    for (const k of ['ot', 'nt']) {
      const w = d[k];
      if (w === true || (typeof w === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(w))) (uit[n] ??= {})[k] = w;
    }
  }
  return uit;
}

// Een ingelezen bestand controleren. Geeft de schone inhoud, of gooit een fout met uitleg.
export function leesBackup(tekst) {
  let b;
  try {
    b = JSON.parse(tekst);
  } catch {
    throw new Error('Dit bestand is geen backup van de Bijbel-app.');
  }
  if (!b || b.soort !== SOORT) throw new Error('Dit bestand is geen backup van de Bijbel-app.');
  const voorkeuren = {};
  for (const [k, w] of Object.entries(b.voorkeuren ?? {})) {
    if (k.startsWith(VOORVOEGSEL) && !NIET_MEE.has(k) && typeof w === 'string' && w.length < 200000) voorkeuren[k] = w;
  }
  return {
    gemaakt: typeof b.gemaakt === 'string' ? b.gemaakt : '',
    aantekeningen: schoneAantekeningen(b.aantekeningen) ?? [],
    aantekeningenWeg: voegWegSamen([], Array.isArray(b.aantekeningenWeg) ? b.aantekeningenWeg : []),
    leesplan: schoonLeesplan(b.leesplan),
    statistiek: schoneStatistiek(b.statistiek),
    leesmomenten: schoneMomenten(b.leesmomenten),
    markeringen: schoneMarkeringen(b.markeringen),
    voorkeuren,
  };
}

// Een backup van Uitgelezen: het leesplan (bijbelVoortgang), de statistieken en de aantekeningen
// bij de Bijbel (bijbelAantekeningen, dezelfde vorm als hier) nemen we over. Boeken blijven daar.
export function leesUitgelezen(tekst) {
  let b;
  try {
    b = JSON.parse(tekst);
  } catch {
    throw new Error('Dit bestand is geen backup van Uitgelezen.');
  }
  if (!b || b.app !== 'boeken-app') throw new Error('Dit bestand is geen backup van Uitgelezen.');
  const leesplan = schoonLeesplan(b.bijbelVoortgang);
  const aantekeningen = schoneAantekeningen(b.bijbelAantekeningen) ?? [];
  if (!Object.keys(leesplan).length && !aantekeningen.length) throw new Error('In deze backup van Uitgelezen staan geen leesplan en geen aantekeningen bij de Bijbel.');
  return { gemaakt: typeof b.gemaakt === 'string' ? b.gemaakt : '', leesplan, aantekeningen, statistiek: schoneStatistiek(b.bijbelStatistiek) };
}

// Leesplan, statistieken en aantekeningen uit Uitgelezen samenvoegen met wat hier staat.
// Wat je hier hebt verwijderd, komt niet terug. Geeft hoeveel dagen en aantekeningen erbij kwamen.
export async function zetUitgelezenTerug(u) {
  let erbij = 0;
  let aantErbij = 0;
  await db.transaction('rw', db.instellingen, async () => {
    const hier = await voortgang();
    const samen = voegLeesplanSamen(hier, u.leesplan);
    const klaar = (v) => Object.values(v).filter((d) => d.ot || d.nt).length;
    erbij = klaar(samen) - klaar(hier);
    await db.instellingen.put({ sleutel: 'leesplan', waarde: samen });
    if (u.statistiek) await db.instellingen.put({ sleutel: 'statistiek', waarde: voegStatistiekSamen(await statistiek(), u.statistiek) });
    if (u.aantekeningen?.length) {
      const nu = await aantekeningen();
      const alle = voegAantekeningenSamen(nu, u.aantekeningen, await verwijderde());
      aantErbij = alle.length - nu.length;
      await db.instellingen.put({ sleutel: 'aantekeningen', waarde: alle });
    }
  });
  return { erbij, aantErbij };
}

// --- Met de opslag ---

function voorkeurenNu() {
  const uit = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k?.startsWith(VOORVOEGSEL) && !NIET_MEE.has(k)) uit[k] = localStorage.getItem(k);
    }
  } catch {
    // Geen voorkeuren te lezen: dan zonder.
  }
  return uit;
}

export async function maakBackup(nu = new Date()) {
  const inhoud = {
    soort: SOORT,
    versie: 1,
    gemaakt: nu.toISOString(),
    aantekeningen: await aantekeningen(),
    aantekeningenWeg: await verwijderde(),
    leesplan: await voortgang(),
    statistiek: await statistiek(),
    leesmomenten: await leesmomenten(),
    markeringen: await markeringen(),
    voorkeuren: voorkeurenNu(),
  };
  const dag = `${nu.getFullYear()}-${String(nu.getMonth() + 1).padStart(2, '0')}-${String(nu.getDate()).padStart(2, '0')}`;
  return { naam: `bijbel-backup-${dag}.json`, tekst: JSON.stringify(inhoud, null, 1), inhoud };
}

// Samenvoegen met wat er nu staat. Geeft een kort verslag terug.
export async function zetBackupTerug(b) {
  let verslag;
  await db.transaction('rw', db.instellingen, async () => {
    const hier = await aantekeningen();
    const weg = voegWegSamen(await verwijderde(), b.aantekeningenWeg);
    const samen = voegAantekeningenSamen(hier, b.aantekeningen, weg);
    const ids = new Set(hier.map((a) => a.id));
    const plan = voegLeesplanSamen(await voortgang(), b.leesplan);
    await db.instellingen.put({ sleutel: 'aantekeningen', waarde: samen });
    await db.instellingen.put({ sleutel: 'aantekeningenWeg', waarde: weg });
    await db.instellingen.put({ sleutel: 'leesplan', waarde: plan });
    if (b.statistiek) await db.instellingen.put({ sleutel: 'statistiek', waarde: voegStatistiekSamen(await statistiek(), b.statistiek) });
    if (b.leesmomenten?.length) await db.instellingen.put({ sleutel: 'leesmomenten', waarde: voegMomentenSamen(await leesmomenten(), b.leesmomenten) });
    if (Object.keys(b.markeringen ?? {}).length) await db.instellingen.put({ sleutel: 'markeringen', waarde: voegMarkeringenSamen(await markeringen(), b.markeringen) });
    verslag = { erbij: samen.filter((a) => !ids.has(a.id)).length, totaal: samen.length };
  });
  try {
    for (const [k, w] of Object.entries(b.voorkeuren)) localStorage.setItem(k, w);
  } catch {
    // Niet erg: de voorkeuren zijn het minst belangrijk.
  }
  return verslag;
}
