// Het leesplan 'De Bijbel in twee jaar' (rooster in public/leesplan.json, zelfde als in Uitgelezen).
// Voortgang per dag: { '12': { ot: '2026-12-13', nt: '2026-12-13' } }, alleen op dit apparaat.
// Het plan loopt op dagen, niet op de kalender: je leest dag 1, dan dag 2, enzovoort.
import { db } from './db.js';
import { delen, naarTelling, inBereik } from './bijbel.js';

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
  return db.transaction('rw', db.instellingen, async () => {
    const v = await voortgang();
    const d = { ...(v[dag] ?? {}) };
    for (const s of soorten) {
      if (aan) d[s] ??= vandaag;
      else delete d[s];
    }
    if (Object.keys(d).length) v[dag] = d;
    else delete v[dag];
    return bewaarVoortgang(v);
  });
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
  return db.transaction('rw', db.instellingen, async () => {
    return bewaarVoortgang(zetDagIn(await voortgang(), n));
  });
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

// Alleen de verzen van het leesplan uit een hoofdstuk ('1-30'): de rest valt weg. Regels zonder
// versnummer horen bij het vers ervoor (of, aan het begin, bij het eerste vers). Een kopje blijft
// staan als de tekst erna ook blijft.
export function knipBlokken(blokken, verzen) {
  if (!Array.isArray(blokken) || !verzen) return blokken;
  const eerste = blokken.flatMap((b) => (b.k === 'p' ? b.v : b.k === 'q' ? b.r.flat() : [])).find(([v]) => v != null)?.[0];
  let nu = eerste ?? null;
  const houd = (rij) =>
    rij.filter(([v]) => {
      if (v != null) nu = v;
      return nu != null && inBereik(nu, verzen);
    });
  const uit = [];
  let koppen = [];
  for (const b of blokken) {
    if (b.k === 'kop' || b.k === 'spreker') {
      koppen.push(b);
      continue;
    }
    let nieuw = null;
    let heel = false;
    if (b.k === 'p') {
      const v = houd(b.v);
      if (v.length) nieuw = { ...b, v };
      heel = v[0] === b.v[0];
    } else if (b.k === 'q') {
      const r = b.r.map(houd).filter((x) => x.length);
      if (r.length) nieuw = { ...b, r };
      heel = r[0]?.[0] === b.r[0]?.[0];
    }
    // Het kopje alleen als het blok eronder vanaf het begin meedoet (anders hoort het bij eerdere verzen).
    if (nieuw) uit.push(...(heel ? koppen : []), nieuw);
    koppen = [];
  }
  return uit;
}
