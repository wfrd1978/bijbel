// Aantekeningen, markeringen, leesplan en statistieken gelijk houden op al je apparaten.
// Alles staat eerst op het apparaat. Op de server staat één versleuteld pakket (zelfde account en sleutel als
// Notitie). We onthouden wat er de vorige keer stond (`basis`): zo is te zien of iets hier is weggehaald of
// daar is bijgekomen. De voorkeuren en de Bijbeltekst gaan niet mee.
import { aantekeningen, laatst, schoneAantekeningen, verwijderde } from './aantekeningen.js';
import { schoonLeesplan, voegWegSamen } from './backup.js';
import { BIJBEL_STAND } from './koppeling/omzetten.js';
import { ontsleutel, versleutel } from './koppeling/sleutel.js';
import { voortgang } from './leesplan.js';
import { markeringen, schoneMarkeringen } from './markeringen.js';
import { leegStatistiek, leesmomenten, schoneMomenten, schoneStatistiek, statistiek, voegMomentenSamen } from './statistiek.js';

const RIJ = 'gelijkStand'; // { uid, w, basis, poging: { w, basis } }
export const VELDEN = ['aantekeningen', 'aantekeningenWeg', 'leesplan', 'statistiek', 'leesmomenten', 'markeringen'];
const PLAFOND = 1_000_000; // een stuk op de server mag hooguit 1 MB zijn

// Vaste volgorde, zodat twee apparaten met hetzelfde erin ook hetzelfde opschrijven.
function vast(x) {
  if (Array.isArray(x)) return x.map(vast);
  if (!x || typeof x !== 'object') return x;
  return Object.fromEntries(Object.keys(x).sort().map((k) => [k, vast(x[k])]));
}
const opRij = (l) => l.map((x) => JSON.stringify(vast(x))).sort();
const tekstVan = (s) => JSON.stringify(VELDEN.map((v) => (Array.isArray(s[v]) ? opRij(s[v]) : vast(s[v]))));
export const zelfde = (a, b) => tekstVan(a) === tekstVan(b);

const schoon = (b) => ({
  aantekeningen: schoneAantekeningen(b?.aantekeningen) ?? [],
  aantekeningenWeg: voegWegSamen([], Array.isArray(b?.aantekeningenWeg) ? b.aantekeningenWeg : []),
  leesplan: schoonLeesplan(b?.leesplan),
  statistiek: schoneStatistiek(b?.statistiek) ?? leegStatistiek(),
  leesmomenten: schoneMomenten(b?.leesmomenten),
  markeringen: schoneMarkeringen(b?.markeringen),
});

// Twee keer hetzelfde moment: op elk apparaat dezelfde keuze.
const nieuwste = (a, b, op) => (!a ? b : !b ? a : op(a) !== op(b) ? (op(a) > op(b) ? a : b) : JSON.stringify(vast(a)) >= JSON.stringify(vast(b)) ? a : b);

// Per sleutel: wat hier sinds de vorige keer veranderde telt, anders wat daar staat. Beide veranderd: `samen`.
function perSleutel(hier, basis, daar, samen) {
  const uit = {};
  for (const k of new Set([...Object.keys(hier), ...Object.keys(daar)])) {
    const [h, b, d] = [hier[k], basis?.[k], daar[k]];
    const t = (x) => JSON.stringify(vast(x));
    const w = t(h) === t(d) ? h : basis && t(h) === t(b) ? d : basis && t(d) === t(b) ? h : h === undefined ? d : d === undefined ? h : samen(h, d, b);
    if (w !== undefined) uit[k] = w;
  }
  return uit;
}
const plat = (plan) => Object.fromEntries(Object.entries(plan ?? {}).flatMap(([dag, d]) => Object.entries(d).map(([k, w]) => [`${dag}:${k}`, w])));
function uitPlat(p) {
  const uit = {};
  for (const [s, w] of Object.entries(p)) {
    const [dag, k] = s.split(':');
    (uit[dag] ??= {})[k] = w;
  }
  return uit;
}

export function voegSamen(hier, basis, daar) {
  const weg = voegWegSamen(hier.aantekeningenWeg, daar.aantekeningenWeg);
  const wegOp = new Map(weg.map((x) => [x.id, x.op]));
  const per = new Map();
  for (const a of [...hier.aantekeningen, ...daar.aantekeningen]) per.set(a.id, nieuwste(per.get(a.id), a, laatst));
  const merk = { ...hier.markeringen };
  for (const [k, m] of Object.entries(daar.markeringen)) merk[k] = nieuwste(merk[k], m, (x) => x.op);
  const s = (veld, samen) => perSleutel(hier.statistiek[veld] ?? {}, basis && (basis.statistiek?.[veld] ?? {}), daar.statistiek[veld] ?? {}, samen);
  return {
    aantekeningen: [...per.values()].filter((a) => !(wegOp.get(a.id) >= laatst(a))),
    aantekeningenWeg: weg,
    // Een datum zegt meer dan alleen 'gelezen'; bij twee datums de eerste.
    leesplan: uitPlat(perSleutel(plat(hier.leesplan), basis && plat(basis.leesplan), plat(daar.leesplan), (h, d) => (h === true ? d : d === true ? h : h < d ? h : d))),
    statistiek: {
      gedeelten: s('gedeelten', (_, d) => d),
      woorden: s('woorden', (_, d) => d),
      // Op twee apparaten geluisterd op dezelfde dag: bij elkaar optellen.
      luisteren: s('luisteren', (h, d, b) => (basis ? Math.max(h, d, d + h - (b ?? 0)) : Math.max(h, d))),
    },
    leesmomenten: voegMomentenSamen(hier.leesmomenten, daar.leesmomenten),
    markeringen: merk,
  };
}

// Ingepakt, want met jaren aan leesmomenten wordt het anders te groot voor één stuk.
const stroom = async (bytes, s) => new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(s)).arrayBuffer());
const naar64 = (b) => {
  let t = '';
  for (let i = 0; i < b.length; i += 32768) t += String.fromCharCode(...b.subarray(i, i + 32768));
  return btoa(t);
};
export async function pak(inhoud) {
  const gz = await stroom(new TextEncoder().encode(JSON.stringify(inhoud)), new CompressionStream('gzip'));
  return { id: BIJBEL_STAND, versie: 1, gewijzigd: new Date().toISOString(), gz: naar64(gz) };
}
export async function pakUit(item) {
  if (item.versie !== 1) throw Object.assign(new Error('versie'), { uitleg: 'Op een ander apparaat draait een nieuwere versie. Sluit de app en open hem opnieuw.' });
  return schoon(JSON.parse(new TextDecoder().decode(await stroom(Uint8Array.from(atob(item.gz), (c) => c.charCodeAt(0)), new DecompressionStream('gzip')))));
}

const leesNu = async () => ({
  aantekeningen: await aantekeningen(),
  aantekeningenWeg: await verwijderde(),
  leesplan: await voortgang(),
  statistiek: await statistiek(),
  leesmomenten: await leesmomenten(),
  markeringen: await markeringen(),
});

// Eén ronde: ophalen, samenvoegen, versturen. Geeft terug of er hier iets zichtbaars is veranderd.
export async function houGelijk(db, { wolk, sleutel, uid }) {
  const t = db.instellingen;
  const zetRij = (waarde) => t.put({ sleutel: RIJ, waarde });
  let doc = await wolk.een(BIJBEL_STAND);
  let anders = false;
  for (let keer = 0; keer < 5; keer++) {
    let rij = (await t.get(RIJ))?.waarde;
    if (rij?.uid !== uid || !doc) rij = { uid, w: null, basis: null, poging: null };
    // Viel de verbinding weg ná het opslaan, dan herkennen we zo onze eigen versie.
    if (doc && rij.poging?.w === doc.w) rij = { uid, ...rij.poging, poging: null };
    const daar = !doc ? null : rij.w === doc.w ? rij.basis : await pakUit(await ontsleutel(sleutel, 'f', BIJBEL_STAND, doc.d));
    // Lezen, samenvoegen en opslaan in één keer: wat je intussen doet, raakt niet kwijt.
    const samen = await db.transaction('rw', t, async () => {
      const hier = await leesNu();
      const s = daar ? voegSamen(hier, rij.basis, daar) : hier;
      for (const v of VELDEN) {
        if (zelfde({ [v]: s[v] }, { [v]: hier[v] })) continue;
        await t.put({ sleutel: v, waarde: s[v] });
        if (v !== 'leesmomenten') anders = true; // daarvan is op de pagina zelf niets te zien
      }
      await zetRij({ uid, w: doc?.w ?? null, basis: daar, poging: null });
      return s;
    });
    if (daar && zelfde(schoon(samen), daar)) return anders;
    const d = await versleutel(sleutel, 'f', await pak(samen));
    if (d.length > PLAFOND) throw Object.assign(new Error('groot'), { uitleg: 'Je gegevens zijn te groot om gelijk te houden.' });
    const w = crypto.randomUUID();
    await zetRij({ uid, w: doc?.w ?? null, basis: daar, poging: { w, basis: samen } });
    const ander = await wolk.stuur({ id: BIJBEL_STAND, s: 'f', d, w }, doc ? [doc.w] : []);
    if (!ander) {
      await zetRij({ uid, w, basis: samen, poging: null });
      return anders;
    }
    doc = ander; // een ander apparaat was net voor: opnieuw samenvoegen
  }
  throw new Error('druk');
}
