// Het leesplan 'De Bijbel in twee jaar' (rooster in public/leesplan.json, zelfde als in Uitgelezen).
// Voortgang per dag: { '12': { ot: '2026-12-13', nt: '2026-12-13' } }, alleen op dit apparaat.
// Het plan loopt op dagen, niet op de kalender: je leest dag 1, dan dag 2, enzovoort.
import { db } from './db.js';
import { delen, naarTelling } from './bijbel.js';

const SLEUTEL = 'leesplan';
export const DAGEN = 730;
export const LABEL = { ot: 'Oude Testament', nt: 'Nieuwe Testament' };

let rooster = null;
export function haalRooster() {
  if (!rooster) {
    rooster = fetch(`${import.meta.env.BASE_URL}leesplan.json`)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((lijst) => {
        if (!Array.isArray(lijst)) rooster = null;
        return lijst;
      });
  }
  return rooster;
}

export function vandaagIso(nu = new Date()) {
  return `${nu.getFullYear()}-${String(nu.getMonth() + 1).padStart(2, '0')}-${String(nu.getDate()).padStart(2, '0')}`;
}

export async function voortgang() {
  return (await db.instellingen.get(SLEUTEL))?.waarde ?? {};
}

async function bewaarVoortgang(v) {
  await db.instellingen.put({ sleutel: SLEUTEL, waarde: v });
  return v;
}

export const delenVan = (e) => ['ot', 'nt'].filter((k) => e?.[k]);
export const gelezen = (v, dag, soort) => Boolean(v?.[dag]?.[soort]);
export const dagKlaar = (v, e) => Boolean(e) && delenVan(e).every((k) => v?.[e.d]?.[k]);

// soorten: ['ot'], ['nt'] of beide; aan: gelezen of weer ongelezen.
export async function markeer(dag, soorten, aan = true, vandaag = vandaagIso()) {
  const v = await voortgang();
  const d = { ...(v[dag] ?? {}) };
  for (const s of soorten) {
    if (aan) d[s] ??= vandaag;
    else delete d[s];
  }
  if (Object.keys(d).length) v[dag] = d;
  else delete v[dag];
  return bewaarVoortgang(v);
}

// 'Ik ben bij dag N': alle dagen ervoor gelezen, die dag en later nog niet.
// Datums die er al stonden blijven staan; nieuw ingevulde dagen krijgen geen datum (true),
// zodat de app ze niet als 'vandaag gelezen' ziet.
export function zetDagIn(v, n) {
  const uit = {};
  for (let d = 1; d < n && d <= DAGEN; d++) uit[d] = { ot: v?.[d]?.ot ?? true, nt: v?.[d]?.nt ?? true };
  return uit;
}
export async function zetDag(n) {
  return bewaarVoortgang(zetDagIn(await voortgang(), n));
}

function voltooidOp(v, e) {
  if (!dagKlaar(v, e)) return '';
  return delenVan(e).map((k) => String(v[e.d][k])).sort().at(-1);
}

// De dag van nu: heb je vandaag een dag voltooid, dan blijft die staan (met vinkje) tot morgen;
// anders de eerste dag die nog niet gelezen is.
export function huidigeDag(lijst, v, vandaag = vandaagIso()) {
  let vandaagKlaar = 0;
  for (const e of lijst) if (voltooidOp(v, e) === vandaag) vandaagKlaar = Math.max(vandaagKlaar, e.d);
  const eersteOpen = lijst.find((e) => !dagKlaar(v, e))?.d ?? 0;
  // Alleen als het de dag vlak voor de eerste open dag is (na 'Ik ben bij dag N' telt N).
  const vlakVoor = eersteOpen ? vandaagKlaar === eersteOpen - 1 : vandaagKlaar === lijst.length;
  if (vandaagKlaar && vlakVoor) return { dag: vandaagKlaar, klaar: true, volgende: eersteOpen };
  return { dag: eersteOpen || lijst.length, klaar: !eersteOpen, volgende: eersteOpen };
}

export const telKlaar = (lijst, v) => lijst.filter((e) => dagKlaar(v, e)).length;

// De hoofdstukken van een gedeelte in de telling van de vertaling: [{ code, hoofdstuk, verzen, tekst }].
export function stukken(gedeelte, telling) {
  return naarTelling(delen(gedeelte), telling);
}

// Hoort dit hoofdstuk bij het gedeelte van deze dag? Geeft { soort, laatste } of null.
export function inPlan(e, code, nr, telling) {
  for (const soort of delenVan(e)) {
    const s = stukken(e[soort], telling);
    const i = s.findIndex((x) => x.code === code && x.hoofdstuk === nr);
    if (i >= 0) return { soort, stuk: s[i], laatste: i === s.length - 1 };
  }
  return null;
}
