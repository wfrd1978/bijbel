// Statistieken bij het leesplan (overgenomen uit Uitgelezen, met de podcast) en je leesmomenten:
// wanneer je in de app las. Alles staat alleen op dit apparaat en gaat mee in de backup.
// Geen reeksen of druk: alleen terugkijken.
import { db } from './db.js';
import { delen, BIJBELBOEKEN, boekNaam } from './bijbel.js';
import { DAGEN, vandaagIso, dagKlaar } from './leesplan.js';

const SLEUTEL = 'statistiek';
const MOMENTEN = 'leesmomenten';
export const WOORDEN_PER_BLZ = 450; // ongeveer een bladzijde van een gewone Bijbel
const HOE = new Set(['gelezen', 'geluisterd', 'elders']);
const MAX_MOMENTEN = 5000;

// { gedeelten: { '5:ot': { hoe, vertaling?, tijd } }, luisteren: { 'jjjj-mm-dd': sec }, woorden: { '5:ot': n } }
export const leegStatistiek = () => ({ gedeelten: {}, luisteren: {}, woorden: {} });

export async function statistiek() {
  return { ...leegStatistiek(), ...((await db.instellingen.get(SLEUTEL))?.waarde ?? {}) };
}
const bewaar = async (s) => (await db.instellingen.put({ sleutel: SLEUTEL, waarde: s }), s);

// Vastleggen wanneer je een gedeelte afvinkt (aan) of weer weghaalt (uit). De eerste keer telt.
export function registreerIn(s, dag, soorten, { aan = true, hoe = 'elders', vertaling = '', woorden = 0, nu = new Date() } = {}) {
  for (const k of soorten) {
    const sleutel = `${dag}:${k}`;
    if (!aan) {
      delete s.gedeelten[sleutel];
      delete s.woorden[sleutel];
      continue;
    }
    if (s.gedeelten[sleutel]) continue;
    s.gedeelten[sleutel] = { hoe, tijd: nu.toISOString(), ...(hoe === 'gelezen' && vertaling ? { vertaling: String(vertaling).slice(0, 20) } : {}) };
    if (woorden > 0) s.woorden[sleutel] = Math.round(woorden);
  }
  return s;
}
export async function registreer(dag, soorten, opties) {
  return db.transaction('rw', db.instellingen, async () => {
    return bewaar(registreerIn(await statistiek(), dag, soorten, opties));
  });
}

// Geluisterde seconden (podcast) optellen bij vandaag.
export async function telGeluisterd(sec, dag = vandaagIso()) {
  return db.transaction('rw', db.instellingen, async () => {
    const s = await statistiek();
    s.luisteren = { ...(s.luisteren ?? {}) };
    s.luisteren[dag] = Math.round((s.luisteren[dag] ?? 0) + sec);
    return bewaar(s);
  });
}

// Woorden in een hoofdstuk (of alleen de gekozen verzen).
export function telWoorden(blokken, verzen = '') {
  if (!Array.isArray(blokken)) return 0;
  const [van, tot = van] = verzen ? verzen.split('-').map(Number) : [];
  let n = 0;
  let nu = null;
  const neem = (rij) => {
    for (const [v, t] of rij ?? []) {
      if (v != null) nu = Number(String(v).split('-')[0]);
      if (!t || (verzen && (nu == null || nu < van || nu > tot))) continue;
      n += String(t).split(/\s+/).filter(Boolean).length;
    }
  };
  for (const b of blokken) {
    if (b.k === 'p') neem(b.v);
    else if (b.k === 'q') (b.r ?? []).forEach(neem);
  }
  return n;
}

// --- Leesmomenten: [{ op: ISO-tijd, code, hoofdstuk, vertaling }] ---
export async function leesmomenten() {
  return (await db.instellingen.get(MOMENTEN))?.waarde ?? [];
}
// Eén moment per hoofdstuk per half uur (bladeren en terugkomen telt niet dubbel).
export function voegMomentToe(lijst, m) {
  const t = Date.parse(m.op);
  const dubbel = lijst.some((x) => x.code === m.code && x.hoofdstuk === m.hoofdstuk && Math.abs(Date.parse(x.op) - t) < 30 * 60 * 1000);
  return dubbel ? lijst : [...lijst, m].slice(-MAX_MOMENTEN);
}
export async function bewaarMoment(m) {
  return db.transaction('rw', db.instellingen, async () => {
    const lijst = await leesmomenten();
    const nieuw = voegMomentToe(lijst, m);
    if (nieuw !== lijst) await db.instellingen.put({ sleutel: MOMENTEN, waarde: nieuw });
  });
}
export function schoneMomenten(x) {
  if (!Array.isArray(x)) return [];
  const codes = new Set(BIJBELBOEKEN.map(([c]) => c));
  return x
    .filter((m) => m && typeof m.op === 'string' && !Number.isNaN(Date.parse(m.op)) && codes.has(m.code) && Number.isInteger(m.hoofdstuk))
    .map((m) => ({ op: m.op.slice(0, 30), code: m.code, hoofdstuk: m.hoofdstuk, ...(typeof m.vertaling === 'string' && m.vertaling ? { vertaling: m.vertaling.slice(0, 20) } : {}) }));
}
export function voegMomentenSamen(a, b) {
  const sleutel = (m) => `${m.op}|${m.code}|${m.hoofdstuk}`;
  const per = new Map([...a, ...b].map((m) => [sleutel(m), m]));
  return [...per.values()].sort((x, y) => x.op.localeCompare(y.op)).slice(-MAX_MOMENTEN);
}

export function dagdeel(iso) {
  const u = new Date(iso).getHours();
  if (u >= 5 && u < 12) return 'ochtend';
  if (u >= 12 && u < 18) return 'middag';
  if (u >= 18 && u < 24) return 'avond';
  return 'nacht';
}

// Per uur van de dag: hoe vaak je las (uit de momenten en de afgevinkte gedeelten met een tijd).
export function perUur(momenten) {
  const uren = Array(24).fill(0);
  for (const m of momenten) uren[new Date(m.op).getHours()]++;
  return uren;
}

const dagVerschil = (a, b) => Math.round((Date.parse(`${b}T12:00:00`) - Date.parse(`${a}T12:00:00`)) / 864e5);
const plusDagen = (iso, n) => {
  const d = new Date(`${iso}T12:00:00`);
  d.setDate(d.getDate() + n);
  return vandaagIso(d);
};
function voltooidOp(v, e) {
  if (!dagKlaar(v, e)) return '';
  return ['ot', 'nt'].filter((k) => e[k]).map((k) => (typeof v[e.d][k] === 'string' ? v[e.d][k] : '')).sort().at(-1);
}

// Alles uitrekenen (zoals in Uitgelezen). Gelezen dagen zonder datum ('Ik ben bij dag N') tellen mee
// in de totalen, maar niet bij leesdagen en tempo.
export function berekenStatistiek({ rooster, voortgang = {}, stats = leegStatistiek(), aantekeningen = [], vandaag = vandaagIso() }) {
  const gedeelten = [];
  for (const e of rooster) {
    for (const k of ['ot', 'nt']) {
      const datum = e[k] && voortgang[e.d]?.[k];
      if (typeof datum !== 'string') continue;
      const info = stats.gedeelten?.[`${e.d}:${k}`];
      gedeelten.push({ e, k, datum, hoe: info?.hoe && HOE.has(info.hoe) ? info.hoe : 'onbekend', vertaling: info?.vertaling ?? '', tijd: info?.tijd ?? '', woorden: stats.woorden?.[`${e.d}:${k}`] ?? 0 });
    }
  }
  const dagenKlaar = rooster.filter((e) => dagKlaar(voortgang, e));
  const hoe = { gelezen: 0, geluisterd: 0, elders: 0, onbekend: 0 };
  const vertalingen = {};
  const dagdelen = { ochtend: 0, middag: 0, avond: 0, nacht: 0 };
  let woorden = 0;
  for (const g of gedeelten) {
    hoe[g.hoe]++;
    if (g.vertaling) vertalingen[g.vertaling] = (vertalingen[g.vertaling] ?? 0) + 1;
    if (g.tijd) dagdelen[dagdeel(g.tijd)]++;
    if (g.hoe !== 'geluisterd') woorden += g.woorden;
  }
  const seconden = Object.values(stats.luisteren ?? {}).reduce((a, s) => a + (Number(s) || 0), 0);
  const leesdagen = [...new Set(gedeelten.map((g) => g.datum))].sort();
  const start = leesdagen[0] ?? '';
  const pauzes = [];
  for (let i = 1; i <= leesdagen.length; i++) {
    const vorige = leesdagen[i - 1];
    const volgende = leesdagen[i] ?? (vorige < vandaag ? plusDagen(vandaag, 1) : null);
    if (!volgende) continue;
    const gat = dagVerschil(vorige, volgende) - 1;
    if (gat > 0) pauzes.push({ van: plusDagen(vorige, 1), tot: plusDagen(volgende, -1), dagen: gat });
  }
  const periodeDagen = start ? dagVerschil(start, vandaag) + 1 : 0;
  // Bijbelboeken die je helemaal uit hebt (alle gedeelten met dat boek gelezen).
  const perBoek = new Map();
  for (const e of rooster) {
    for (const k of ['ot', 'nt']) {
      if (!e[k]) continue;
      for (const code of new Set(delen(e[k]).map((d) => d.code))) {
        const lijst = perBoek.get(code) ?? [];
        lijst.push(Boolean(voortgang[e.d]?.[k]));
        perBoek.set(code, lijst);
      }
    }
  }
  const boekenUit = [...perBoek].filter(([, l]) => l.every(Boolean)).map(([code]) => ({ code, naam: boekNaam(code) }));
  boekenUit.sort((a, b) => BIJBELBOEKEN.findIndex(([c]) => c === a.code) - BIJBELBOEKEN.findIndex(([c]) => c === b.code));
  const metDatum = dagenKlaar.filter((e) => voltooidOp(voortgang, e)).length;
  const perWeek = periodeDagen ? (metDatum / periodeDagen) * 7 : 0;
  const rest = DAGEN - dagenKlaar.length;
  const klaarOp = perWeek > 0 && rest > 0 ? plusDagen(vandaag, Math.ceil(rest / (perWeek / 7))) : '';
  const vaakst = Object.entries(dagdelen).sort((a, b) => b[1] - a[1])[0];
  return {
    totaalDagen: dagenKlaar.length,
    hoe,
    vertalingen,
    minuten: Math.round(seconden / 60),
    woorden,
    bladzijden: Math.round(woorden / WOORDEN_PER_BLZ),
    leesdagen: leesdagen.length,
    periodeDagen,
    zonderLezen: pauzes.reduce((a, p) => a + p.dagen, 0),
    langstePauze: pauzes.reduce((a, p) => (p.dagen > (a?.dagen ?? 0) ? p : a), null),
    start,
    perWeek: Math.round(perWeek * 10) / 10,
    klaarOp,
    boekenUit,
    aantekeningen: aantekeningen.length,
    dagdelen,
    vaakst: vaakst && vaakst[1] ? vaakst[0] : '',
  };
}

export function schoneStatistiek(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const s = leegStatistiek();
  for (const [k, g] of Object.entries(x.gedeelten ?? {})) {
    if (!/^\d{1,3}:(ot|nt)$/.test(k) || !g || !HOE.has(g.hoe)) continue;
    s.gedeelten[k] = { hoe: g.hoe, tijd: typeof g.tijd === 'string' ? g.tijd.slice(0, 30) : '', ...(typeof g.vertaling === 'string' && g.vertaling ? { vertaling: g.vertaling.slice(0, 20) } : {}) };
  }
  for (const [d, n] of Object.entries(x.luisteren ?? {})) if (/^\d{4}-\d{2}-\d{2}$/.test(d) && Number(n) > 0) s.luisteren[d] = Math.round(Number(n));
  for (const [k, n] of Object.entries(x.woorden ?? {})) if (/^\d{1,3}:(ot|nt)$/.test(k) && Number(n) > 0) s.woorden[k] = Math.round(Number(n));
  return s;
}

// Samenvoegen: wat hier al staat blijft staan; uit de andere komt erbij wat hier ontbreekt.
export function voegStatistiekSamen(hier, daar) {
  const uit = leegStatistiek();
  for (const veld of ['gedeelten', 'woorden']) uit[veld] = { ...(daar?.[veld] ?? {}), ...(hier?.[veld] ?? {}) };
  uit.luisteren = { ...(hier?.luisteren ?? {}) };
  for (const [d, n] of Object.entries(daar?.luisteren ?? {})) uit.luisteren[d] = Math.max(uit.luisteren[d] ?? 0, n);
  return uit;
}
