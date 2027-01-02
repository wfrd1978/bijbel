// Maakt notities van aantekeningen uit de Bijbel-app en van boeken uit Uitgelezen, en beslist of ze
// over een bestaande notitie heen mogen. Dit bestand staat ook, letterlijk gelijk, in die twee apps
// (src/koppeling/). Wijzig je hier iets, doe het daar dan ook: anders herkennen ze elkaars werk niet.
const NAMEN = ['GEN Genesis', 'EXO Exodus', 'LEV Leviticus', 'NUM Numeri', 'DEU Deuteronomium', 'JOS Jozua', 'JDG Rechters', 'RUT Ruth', '1SA 1 Samuel', '2SA 2 Samuel', '1KI 1 Koningen', '2KI 2 Koningen', '1CH 1 Kronieken', '2CH 2 Kronieken', 'EZR Ezra', 'NEH Nehemia', 'EST Ester', 'JOB Job', 'PSA Psalm', 'PRO Spreuken', 'ECC Prediker', 'SNG Hooglied', 'ISA Jesaja', 'JER Jeremia', 'LAM Klaagliederen', 'EZK Ezechiël', 'DAN Daniël', 'HOS Hosea', 'JOL Joël', 'AMO Amos', 'OBA Obadja', 'JON Jona', 'MIC Micha', 'NAM Nahum', 'HAB Habakuk', 'ZEP Sefanja', 'HAG Haggai', 'ZEC Zacharia', 'MAL Maleachi', 'MAT Matteüs', 'MRK Marcus', 'LUK Lucas', 'JHN Johannes', 'ACT Handelingen', 'ROM Romeinen', '1CO 1 Korintiërs', '2CO 2 Korintiërs', 'GAL Galaten', 'EPH Efeziërs', 'PHP Filippenzen', 'COL Kolossenzen', '1TH 1 Tessalonicenzen', '2TH 2 Tessalonicenzen', '1TI 1 Timoteüs', '2TI 2 Timoteüs', 'TIT Titus', 'PHM Filemon', 'HEB Hebreeën', 'JAS Jakobus', '1PE 1 Petrus', '2PE 2 Petrus', '1JN 1 Johannes', '2JN 2 Johannes', '3JN 3 Johannes', 'JUD Judas', 'REV Openbaring'];
const BOEK = Object.fromEntries(NAMEN.map((n) => [n.slice(0, 3), n.slice(4)]));
// Het pakket waarmee de Bijbel-app zichzelf op je apparaten gelijk houdt. Notitie slaat dat over.
export const BIJBEL_STAND = '0b1bbe10-0000-4000-8000-000000000001';
const net = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();
const datum = (t) => (typeof t === 'string' && !Number.isNaN(Date.parse(t)) ? new Date(t).toISOString() : '');

// Tekst met regels en eenvoudige opmaak wordt één alinea per regel. Losse tekens die hier iets
// anders betekenen (een hekje, een enkel sterretje) blijven gewoon tekst.
export function mdUitTekst(t) {
  return String(t ?? '')
    .replace(/\r/g, '')
    .trim()
    .split('\n')
    .map((r) => {
      let regel = r.trim();
      if (!regel) return '<br>';
      if ((regel.replaceAll('**', '').match(/\*/g)?.length ?? 0) % 2) regel = regel.replace(/(?<!\*)\*(?!\*)/g, '\\*');
      const punt = regel.match(/^[-•–]\s+(.+)/);
      return punt ? `- ${punt[1]}` : regel.replace(/^[#\-!~[]/, '\\$&');
    })
    .join('\n\n')
    .replace(/(<br>\n\n){2,}/g, '<br>\n\n');
}

const WIT = '\n\n<br>\n\n'; // een witregel tussen de Bijbeltekst en de aantekening
// Bijbelverzen als gedeelte in Notitie. `verzen`: [[nummer, tekst], …]. Het eerste nummer blijft weg, want
// daar komt de gouden letter; het staat al in de titel.
// `bron` ('Psalm 23:1 (ABC)') komt er klein onder: zo zie je uit welke vertaling de tekst komt.
export function mdVanVerzen(verzen, bron = '') {
  const delen = (verzen ?? []).map(([n, t]) => [n, net(t).replace(/[\\*<]/g, '\\$&')]).filter(([, t]) => t);
  const uit = delen.map(([n, t], i) => (i ? `${n}${/^\p{L}/u.test(t) ? '' : ' '}${t}` : t)).join(' ');
  return uit && uit.length <= 12000 ? `-{bijbel} ${uit}${bron ? `\n\n-{bijbel} ${bron}` : ''}` : '';
}

// `stand` is het moment waar de tekst bij hoort: iets ouders komt nooit over iets nieuwers heen.
export function uitBijbel(lijst) {
  return (Array.isArray(lijst) ? lijst : [])
    .filter((a) => a && typeof a.id === 'string' && a.id && BOEK[a.code] && Number.isInteger(a.hoofdstuk) && net(a.tekst))
    .map((a) => ({
      sleutel: `bijbel/${a.id}`,
      op: datum(a.gewijzigd) || datum(a.datum),
      stand: datum(a.gewijzigd) || datum(a.datum),
      gemaakt: datum(a.datum) || datum(a.gewijzigd),
      titel: `${BOEK[a.code]} ${a.hoofdstuk}${/^\d{1,3}(-\d{1,3})?$/.test(a.vers ?? '') ? `:${a.vers}` : ''}`,
      tekst: mdUitTekst(a.tekst.slice(0, 20000)),
      onderwerp: 'Bijbel',
      bron: `Bijbel-app${net(a.vertaling) ? `, ${net(a.vertaling).slice(0, 20)}` : ''}`,
    }));
}

// Een boek met een recensie of aantekeningen wordt één notitie, met de omslag erbij.
// Een boek onthoudt niet wanneer het wijzigde; `stand` is daarom het moment van de backup, of nu.
export function uitBoeken(lijst, stand = new Date().toISOString()) {
  return (Array.isArray(lijst) ? lijst : [])
    .map((b) => {
      const notes = (Array.isArray(b?.aantekeningen) ? b.aantekeningen : []).filter((a) => net(a?.tekst));
      if (!net(b?.titel) || (!notes.length && !net(b.recensie))) return null;
      const sterren = Number.isInteger(b.sterren) && b.sterren >= 1 && b.sterren <= 5 ? '★'.repeat(b.sterren) + '☆'.repeat(5 - b.sterren) : '';
      const delen = [
        ...(sterren ? [sterren] : []),
        ...(net(b.recensie) ? ['## Mijn recensie', mdUitTekst(b.recensie)] : []),
        ...(notes.length ? ['## Aantekeningen', ...notes.flatMap((a) => [mdUitTekst(a.tekst), ...(a.pagina > 0 ? [`~ Bladzijde ${Number(a.pagina)}`] : []), '<br>'])] : []),
      ];
      if (delen.at(-1) === '<br>') delen.pop();
      const dagen = [...notes.map((a) => datum(a.op)), ...(Array.isArray(b.leesdata) ? b.leesdata : []).map(datum)].filter(Boolean).sort();
      const op = dagen.at(-1) || datum(b.toegevoegdOp);
      return {
        sleutel: `boek/${b.toegevoegdOp ?? ''}/${b.id ?? net(b.titel)}`,
        op,
        stand,
        gemaakt: op,
        titel: net(b.titel),
        tekst: delen.join('\n\n'),
        onderwerp: 'Boeken',
        bron: [(Array.isArray(b.auteurs) ? b.auteurs : []).map(net).filter(Boolean).join(', '), 'Uitgelezen'].filter(Boolean).join(' · '),
        cover: b.cover ?? null,
      };
    })
    .filter(Boolean);
}

// Een vast nummer per aantekening, op elk toestel gelijk, waar niets uit af te lezen is.
export async function nummer(t) {
  const h = [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((x) => x.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
export const keurVan = async (n) => (await nummer(JSON.stringify([n.titel, n.tekst]))).slice(0, 13);


// De Bijbeltekst (`vers`) kan later alsnog erbij komen. Staat hij er, dan blijft hij staan; alleen de
// BasisBijbel (`versBron` 'BB'), de standaard, komt nog in de plaats van een andere vertaling.
const beterVers = (nu, x) => !!x.vers && (!nu?.uit?.vers || (x.versBron === 'BB' && nu.uit.versBron !== 'BB'));

// Wat moet er met dit item gebeuren, als `nu` er al staat? 'nieuw', 'bij', 'gelijk' (niets te doen)
// of 'zelf' (in Notitie met de hand gewijzigd: blijft staan).
export async function besluit(nu, x) {
  const keur = await keurVan(x);
  const fotoId = await nummer(`omslag/${x.sleutel}`);
  const voor = `![](foto:${fotoId})\n\n`;
  const uit = { keur, fotoId, voor };
  if (!nu) return { ...uit, wat: 'nieuw' };
  const erbij = beterVers(nu, x);
  if (nu.weg || (nu.uit?.keur === keur && !erbij)) return { ...uit, wat: 'gelijk' };
  // De foto en de Bijbeltekst staan er los voor, dus die tellen niet als een eigen wijziging.
  if (nu.uit?.vers && !nu.tekst.includes(`${nu.uit.vers}${WIT}`)) return { ...uit, wat: 'zelf' };
  const eigen = nu.tekst.replace(voor, '').replace(nu.uit?.vers ? `${nu.uit.vers}${WIT}` : '', () => '');
  if ((await keurVan({ titel: nu.titel, tekst: eigen })) !== nu.uit?.keur) return { ...uit, wat: 'zelf' };
  if (nu.uit.keur === keur) return { ...uit, wat: 'bij' };
  if (x.stand && x.stand <= (nu.uit.stand ?? (x.onderwerp === 'Bijbel' ? nu.gewijzigd : ''))) return { ...uit, wat: 'gelijk' };
  return { ...uit, wat: 'bij' };
}
export async function maakItem(nu, x, { keur, voor }, { omslag = false, van = '' } = {}) {
  const toen = x.op || new Date().toISOString();
  const beter = beterVers(nu, x);
  const vers = beter ? x.vers : (nu?.uit?.vers ?? '');
  const versBron = beter ? x.versBron : nu?.uit?.versBron;
  // Komt alleen de Bijbeltekst erbij, dan blijft de notitie op haar plek in de volgorde.
  const alleenVers = nu && nu.uit?.keur === keur;
  return {
    ...nu,
    id: await nummer(x.sleutel),
    titel: x.titel,
    tekst: (omslag || nu?.tekst.startsWith(voor) ? voor : '') + (vers ? `${vers}${WIT}` : '') + x.tekst,
    onderwerp: nu?.onderwerp ?? x.onderwerp,
    bron: nu?.bron ?? x.bron,
    gemaakt: nu?.gemaakt ?? (x.gemaakt || toen),
    // De eigen datum, zodat oude aantekeningen niet allemaal bovenaan komen te staan.
    gewijzigd: alleenVers ? new Date(Date.parse(nu.gewijzigd) + 1).toISOString() : nu && nu.gewijzigd >= toen ? new Date().toISOString() : toen,
    uit: { keur, stand: x.stand, ...(vers ? { vers, ...(versBron ? { versBron } : {}) } : {}), ...(van || nu?.uit?.van ? { van: van || nu.uit.van } : {}) },
  };
}
