// Eigen Bijbel (epub) op de telefoon: de gebruiker kiest één keer het bestand, de app haalt per
// hoofdstuk de kopjes, alinea's, poëzieregels en versnummers eruit en bewaart dat alleen op de
// telefoon (niet in de backup, niet online). Voetnoten en het watermerk van de uitgever laat hij weg.
import { db } from './db.js';
import { leesZip, leesTekst } from './epub.js';
import { andereTelling, boekCode, inBereik } from './bijbel.js';

// Meerdere vertalingen. De eerste ingeladen Bijbel staat onder de oude sleutels (id ''), zodat er aan
// bestaande gegevens niets verandert; elke volgende vertaling krijgt een eigen id.
const META = 'bijbelTekst';
const LIJST = 'bijbelVertalingen';
// De kaft uit de epub (alleen op de telefoon, niet in de backup).
const KAFT = (id = '') => `bijbelKaft:${id || 'eerste'}`;
const BOEK = (code, id = '') => (id ? `bijbelTekst:${id}:${code}` : `bijbelTekst:${code}`);
const ACTIEF = 'bijbel:actief';

const ENTITEITEN = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
function tekstVan(html) {
  return html
    .replace(/<span class="noteref">[\s\S]*?<\/span>/g, '')
    .replace(/<br\s*\/?>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) =>
      e[0] === '#' ? String.fromCodePoint(e[1].toLowerCase() === 'x' ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENTITEITEN[e] ?? m
    )
    .replace(LEES_VERDER, '')
    .replace(/\s+/g, ' ');
}

// De BasisBijbel zet aan het eind van sommige hoofdstukken '(lees verder)', in de epub een link naar
// het volgende hoofdstuk. In de app werkt die niet, dus weg ermee (ook uit tekst die al bewaard is).
const LEES_VERDER = /\s*\(\s*lees verder\s*\)/gi;
const schoon = (t) => (typeof t === 'string' ? t.replace(LEES_VERDER, '') : t);
function schoonBlokken(blokken, bb = false) {
  if (!Array.isArray(blokken)) return blokken;
  const rij = (r) => r.map(([v, t]) => [v, schoon(t)]);
  return blokken.map((b) => {
    if (b.k === 'p') return { ...b, v: rij(b.v) };
    // BasisBijbel: 'dichtregels' die elk met een versnummer beginnen zijn gewoon proza (zie tekstBlok).
    if (b.k === 'q' && bb && elkeRegelEenVers(b.r)) return { k: 'p', v: rij(b.r.flat()) };
    if (b.k === 'q') return { ...b, r: b.r.map(rij) };
    return b;
  });
}

// Begint elke regel met een versnummer, dan is het geen gedicht maar proza met elk vers op een eigen
// regel (zo staat het soms in de BasisBijbel). Een gedicht heeft ook regels zonder versnummer.
export const elkeRegelEenVers = (r) => r.length > 1 && r.every((rij) => rij[0]?.[0] != null);

// Een stuk HTML met versnummers -> [[vers of null, tekst], ...] (vers: 3, of '1-2' als verzen samen genummerd zijn)
function verzen(html) {
  const uit = [];
  const delen = html.split(/<span class="verseNum">\s*(\d+(?:\s*-\s*\d+)?)\s*<\/span>/);
  for (let i = 0; i < delen.length; i++) {
    if (i % 2 === 1) continue;
    const t = tekstVan(delen[i]).trim();
    // Een los vers als getal, samen genummerde verzen als tekst ('1-2').
    const label = i === 0 ? null : delen[i - 1].replace(/\s+/g, '');
    const vers = label === null ? null : /-/.test(label) ? label : Number(label);
    if (t || vers) uit.push([vers, t]);
  }
  return uit;
}

// 'Het evangelie volgens Matteüs' -> 'Matteüs', 'De eerste brief aan de Korintiërs' -> '1 Korintiërs',
// 'De handelingen van de apostelen' -> 'Handelingen', 'Openbaring van Johannes' -> 'Openbaring'.
const RANG = { eerste: '1 ', tweede: '2 ', derde: '3 ' };
export function kaleBoeknaam(t) {
  return t
    .replace(/^het evangelie volgens\s+/i, '')
    .replace(/^(?:de\s+)?handelingen van de apostelen$/i, 'Handelingen')
    .replace(/^openbaring van johannes$/i, 'Openbaring')
    .replace(/^de\s+(?:(eerste|tweede|derde)\s+)?brief\s+(?:aan|van)\s+(?:de\s+)?/i, (_, r) => RANG[r?.toLowerCase()] ?? '')
    .trim();
}

// Een stuk lopende tekst -> een alinea, of (BasisBijbel) dichtregels: daar staat elke regel van een
// psalm of lied op een eigen regel in de HTML, en een alinea proza op één regel.
function tekstBlok(html, regels) {
  if (regels && html.split(/\n/).filter((x) => /[\p{L}\d]/u.test(tekstVan(x))).length > 1) {
    const r = html
      .split(/\n|(?=<span class="verseNum">)/)
      .map(verzen)
      .map((rij) => rij.filter(([v, t]) => v != null || /[\p{L}\d]/u.test(t)))
      .filter((rij) => rij.length);
    if (r.length > 1 && !elkeRegelEenVers(r)) return { k: 'q', r };
  }
  const v = verzen(html);
  return v.length ? { k: 'p', v } : null;
}

// Bestandsnamen in deze epubs volgen de OSIS-afkortingen ('1Chr-2.html'): de reserve als de kop geen
// bekende boeknaam heeft (de BGT schrijft bijvoorbeeld 'Het eerste boek Kronieken').
const OSIS = { Gen: 'GEN', Exod: 'EXO', Lev: 'LEV', Num: 'NUM', Deut: 'DEU', Josh: 'JOS', Judg: 'JDG', Ruth: 'RUT', '1Sam': '1SA', '2Sam': '2SA', '1Kgs': '1KI', '2Kgs': '2KI', '1Chr': '1CH', '2Chr': '2CH', Ezra: 'EZR', Neh: 'NEH', Esth: 'EST', Job: 'JOB', Ps: 'PSA', Prov: 'PRO', Eccl: 'ECC', Song: 'SNG', Isa: 'ISA', Jer: 'JER', Lam: 'LAM', Ezek: 'EZK', Dan: 'DAN', Hos: 'HOS', Joel: 'JOL', Amos: 'AMO', Obad: 'OBA', Jonah: 'JON', Mic: 'MIC', Nah: 'NAM', Hab: 'HAB', Zeph: 'ZEP', Hag: 'HAG', Zech: 'ZEC', Mal: 'MAL', Matt: 'MAT', Mark: 'MRK', Luke: 'LUK', John: 'JHN', Acts: 'ACT', Rom: 'ROM', '1Cor': '1CO', '2Cor': '2CO', Gal: 'GAL', Eph: 'EPH', Phil: 'PHP', Col: 'COL', '1Thess': '1TH', '2Thess': '2TH', '1Tim': '1TI', '2Tim': '2TI', Titus: 'TIT', Phlm: 'PHM', Heb: 'HEB', Jas: 'JAS', '1Pet': '1PE', '2Pet': '2PE', '1John': '1JN', '2John': '2JN', '3John': '3JN', Jude: 'JUD', Rev: 'REV' };
export function uitBestand(naam) {
  const m = String(naam ?? '').match(/([1-3]?[A-Za-z]+)-(\d+)\.x?html?$/);
  return m && OSIS[m[1]] && Number(m[2]) > 0 ? { code: OSIS[m[1]], hoofdstuk: Number(m[2]) } : null;
}

// BGT-opmaak: elke alinea, kop en dichtregel is een eigen <p> met een soort (p, pvolg, q, s, ms, cl, sp).
// Opeenvolgende dichtregels vormen samen één blok; een lege alinea sluit het blok af.
function alineas(xhtml) {
  const blokken = [];
  let lied = null;
  for (const [, soort = '', html] of xhtml.matchAll(/<p(?: class="([^"]*)")?>([\s\S]*?)<\/p>/g)) {
    if (/^q\d?$/.test(soort)) {
      const rij = verzen(html);
      if (!rij.length) continue;
      if (!lied) blokken.push((lied = { k: 'q', r: [] }));
      lied.r.push(rij);
      continue;
    }
    lied = null;
    const t = tekstVan(html).trim();
    if (!t) continue;
    if (/^(s|ms|cl|s\d)$/.test(soort)) blokken.push({ k: 'kop', t });
    else if (soort === 'sp') blokken.push({ k: 'spreker', t });
    else {
      const v = verzen(html);
      if (v.length) blokken.push({ k: 'p', v });
    }
  }
  return blokken;
}

// Een kopje binnen een stuk tekst: <h3> (kop) of <h4> (spreker), of een div/p met de soort van een kop;
// zo'n div kan aan het eind van het stuk open blijven als het blok eromheen bij zijn </div> afbrak.
const KOP_IN_TEKST = /<(h[3-6])\b[^>]*>([\s\S]*?)<\/\1>|<(div|p)\s+class="(?:s\d?|ms|heading\d?|sectionhead\w*|title\d?)"[^>]*>([\s\S]*?)<\/\3>|<div\s+class="(?:s\d?|ms|heading\d?|sectionhead\w*|title\d?)"[^>]*>([^<]*)$/g;

// Waar de div sluit die net vóór positie 'van' openging (geneste divs tellen mee). Geeft de plek van
// zijn </div>, of het einde van de tekst.
function sluitDiv(html, van) {
  const tag = /<div\b[^>]*>|<\/div>/g;
  tag.lastIndex = van;
  let diepte = 1;
  for (let t; (t = tag.exec(html)); ) {
    diepte += t[0][1] === '/' ? -1 : 1;
    if (diepte === 0) return t.index;
  }
  return html.length;
}

// Eén hoofdstuk (XHTML uit de epub) -> { boek, code, hoofdstuk, blokken }.
// Blokken: { k: 'kop', t } | { k: 'spreker', t } | { k: 'p', v: [[vers, tekst]] } | { k: 'q', r: [[[vers, tekst]], ...] }
// regels: losse regels in de HTML zijn dichtregels (BasisBijbel).
export function leesHoofdstuk(xhtml, { regels = false, bestand = '' } = {}) {
  const kop = (tag) => tekstVan(xhtml.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`))?.[1] ?? '').trim();
  let titel = kop('h2');
  // BGT: het eerste hoofdstuk heet 'Hoofdstuk 1' onder de boeknaam (h1); een psalm heeft geen h2,
  // dan staat de boeknaam in de paginatitel en het nummer in 'Psalm 23'.
  const hfd = titel.match(/^hoofdstuk\s+(\d+)$/i);
  if (hfd) titel = `${kop('h1')} ${hfd[1]}`;
  else if (!titel && /<p class="cl">/.test(xhtml)) titel = `${kop('title')} ${tekstVan(xhtml.match(/<p class="cl">([\s\S]*?)<\/p>/)[1]).replace(/\D/g, '')}`;
  const m = titel.match(/^(.*?)(?:\s+(\d+))?$/);
  let code = boekCode(kaleBoeknaam(m?.[1] ?? ''));
  const reserve = uitBestand(bestand);
  if (!code && reserve && titel) {
    code = reserve.code;
    m[2] = String(reserve.hoofdstuk);
  }
  if (!code) return null;
  if (/<p class="(?:p|q\d?|pvolg)">/.test(xhtml)) return { boek: m[1], code, hoofdstuk: Number(m[2] ?? 1), blokken: alineas(xhtml) };
  let lijf = xhtml.slice(xhtml.indexOf('</h2>') + 5);
  // Voetnoten en de regel van de uitgever ('bedankt … voor het aanschaffen') horen niet bij de tekst.
  lijf = lijf.replace(/<div class="notesContainer">[\s\S]*$/, '').replace(/<div class="socont">[\s\S]*$/, '');
  lijf = lijf.replace(/<\/body>[\s\S]*$/, '');
  const blokken = [];
  const voeg = (b) => b && blokken.push(b);
  // Een tussenkopje kan midden in een alinea staan (BasisBijbel): dan de alinea daar splitsen,
  // anders loopt het kopje mee in de tekst ('het zuiden.Abram in Egypte').
  const metKoppen = (html, maak) => {
    let van = 0;
    for (const k of html.matchAll(KOP_IN_TEKST)) {
      maak(html.slice(van, k.index));
      const t = tekstVan(k[2] ?? k[4] ?? k[5] ?? '').trim();
      if (t) blokken.push({ k: k[1] === 'h4' ? 'spreker' : 'kop', t });
      van = k.index + k[0].length;
    }
    maak(html.slice(van));
  };
  // Tekst die niet in een blok staat (bij de BasisBijbel het begin van elk hoofdstuk) telt ook mee.
  const los = (html) =>
    metKoppen(html, (stuk) => {
      if (/class="verseNum"/.test(stuk)) voeg(tekstBlok(stuk.replace(/<\/?div[^>]*>/g, ''), regels));
    });
  const patroon = /<h3[^>]*>([\s\S]*?)<\/h3>|<h4[^>]*>([\s\S]*?)<\/h4>|<div class="pogroup">([\s\S]*?)<\/div>\s*<\/div>|<div class="(?:ppar|blockindent|x-continued)">([\s\S]*?)<\/div>/g;
  let r;
  let vorige = 0;
  while ((r = patroon.exec(lijf))) {
    los(lijf.slice(vorige, r.index));
    // Een alinea-div kan zelf weer divs bevatten: dan tot de bijbehorende </div> lezen, anders
    // breekt de alinea halverwege af en begint de rest als nieuwe alinea (met witruimte ervoor).
    if (r[4] != null) {
      const open = r[0].indexOf('>') + 1;
      const eind = sluitDiv(lijf, r.index + open);
      r[4] = lijf.slice(r.index + open, eind);
      patroon.lastIndex = Math.min(lijf.length, eind + 6);
    }
    vorige = patroon.lastIndex;
    if (r[1] != null) blokken.push({ k: 'kop', t: tekstVan(r[1]).trim() });
    else if (r[2] != null) blokken.push({ k: 'spreker', t: tekstVan(r[2]).trim() });
    else if (r[3] != null) {
      const rg = [...(r[3] + '</div>').matchAll(/<div class="poline\d*">([\s\S]*?)<\/div>/g)].map((x) => verzen(x[1]));
      if (rg.length) blokken.push({ k: 'q', r: rg });
    } else if (r[4] != null) metKoppen(r[4], (stuk) => /[\p{L}\d]/u.test(tekstVan(stuk)) && voeg(tekstBlok(stuk.replace(/<\/?div[^>]*>/g, ''), regels)));
  }
  los(lijf.slice(vorige));
  return { boek: m[1], code, hoofdstuk: Number(m[2] ?? 1), blokken };
}

export function vertalingNaam(titel) {
  if (/gewone taal/i.test(titel)) return { kort: 'BGT', telling: 'nbg' };
  if (/nieuwe bijbelvertaling|nbv/i.test(titel)) return { kort: /21/.test(titel) ? 'NBV21' : 'NBV', telling: 'nbg' };
  if (/basisbijbel/i.test(titel)) return { kort: 'BB', telling: 'bb' };
  if (/herziene statenvertaling|\bhsv\b/i.test(titel)) return { kort: 'HSV', telling: 'bb' };
  if (/statenvertaling/i.test(titel)) return { kort: 'SV', telling: 'bb' };
  if (/nbg.?51|nbg-vertaling 1951/i.test(titel)) return { kort: 'NBG51', telling: 'nbg' };
  if (/willibrord/i.test(titel)) return { kort: 'WV', telling: 'nbg' };
  if (/naardense/i.test(titel)) return { kort: 'NB', telling: 'nbg' };
  return { kort: titel.replace(/^(de\s+)?bijbel\s*[-:–]?\s*/i, '').slice(0, 14) || 'Bijbel', telling: 'nbg' };
}

// Telt Joël vier hoofdstukken (NBV, BGT) of drie (BasisBijbel, Statenvertaling)? Dat bepaalt de telling.
export function tellingUit(aantallen, gok) {
  if (aantallen.JOL === 4 || aantallen.MAL === 3) return 'nbg';
  if (aantallen.JOL === 3 || aantallen.MAL === 4) return 'bb';
  return gok;
}

const lees = async (sleutel) => (await db.instellingen.get(sleutel))?.waarde ?? null;

// Zo noem je een vertaling als je eruit deelt.
export const deelNaam = (kort) => (kort === 'BB' ? 'BasisBijbel' : kort);

// Alle ingeladen vertalingen: [{ id, titel, kort, telling, boeken, aantallen, hoofdstukken, op }]
export async function vertalingen() {
  const eerste = await lees(META);
  const rest = (await lees(LIJST)) ?? [];
  return [...(eerste ? [{ ...eerste, id: '' }] : []), ...rest];
}

function actiefId() {
  try {
    return localStorage.getItem(ACTIEF) ?? '';
  } catch {
    return '';
  }
}
export function kiesVertaling(id) {
  try {
    localStorage.setItem(ACTIEF, id);
  } catch {
    // Niet erg: dan de eerste.
  }
}
async function actief(id = actiefId()) {
  const alle = await vertalingen();
  return alle.find((v) => v.id === id) ?? alle[0] ?? null;
}

// De epub inlezen en bewaren. voortgang(n, totaal) houdt het scherm op de hoogte.
// De kaft van een epub zoeken: in het opf als cover-image of via <meta name="cover">,
// anders een plaatje met 'cover' in de naam.
const PLAATJE = /\.(png|jpe?g|gif|webp)$/i;
export async function epubKaft(bestanden) {
  const opf = [...bestanden.keys()].find((n) => n.endsWith('.opf'));
  const tekst = opf ? await leesTekst(bestanden, opf) : '';
  const map = opf?.includes('/') ? opf.slice(0, opf.lastIndexOf('/') + 1) : '';
  const items = [...tekst.matchAll(/<(?:\w+:)?item\b[^>]*>/g)].map((m) => m[0]);
  const attr = (el, naam) => el.match(new RegExp(`\\b${naam}="([^"]*)"`))?.[1] ?? '';
  const metaId = tekst.match(/<(?:\w+:)?meta\b[^>]*name="cover"[^>]*>/)?.[0];
  const coverId = metaId ? attr(metaId, 'content') : '';
  const item = items.find((el) => /\bcover-image\b/.test(attr(el, 'properties'))) ?? items.find((el) => coverId && attr(el, 'id') === coverId && PLAATJE.test(attr(el, 'href')));
  let naam = item ? decodeURIComponent(map + attr(item, 'href')) : '';
  if (!bestanden.has(naam)) naam = [...bestanden.keys()].find((n) => PLAATJE.test(n) && /cover/i.test(n.split('/').pop())) ?? '';
  if (!naam) return null;
  const bytes = await bestanden.get(naam)();
  const soort = /\.png$/i.test(naam) ? 'image/png' : /\.gif$/i.test(naam) ? 'image/gif' : /\.webp$/i.test(naam) ? 'image/webp' : 'image/jpeg';
  return new Blob([bytes], { type: soort });
}

// De bewaarde epub-kaft van een vertaling (Blob), of null.
export async function vertalingKaft(id = '') {
  const w = (await db.instellingen.get(KAFT(id)))?.waarde;
  return w instanceof Blob ? w : null;
}

export async function laadBijbel(buffer, voortgang = () => {}) {
  const bestanden = leesZip(buffer);
  const opf = [...bestanden.keys()].find((n) => n.endsWith('.opf'));
  const titel = tekstVan((await leesTekst(bestanden, opf)).match(/<dc:title[^>]*>([\s\S]*?)<\/dc:title>/)?.[1] ?? 'Bijbel').trim();
  const html = [...bestanden.keys()].filter((n) => /\.x?html?$/i.test(n));
  const regels = vertalingNaam(titel).kort === 'BB';
  const boeken = {};
  let hoofdstukken = 0;
  for (let i = 0; i < html.length; i++) {
    const h = leesHoofdstuk(await leesTekst(bestanden, html[i]), { regels, bestand: html[i] });
    if (h?.blokken.length) {
      (boeken[h.code] ??= {})[h.hoofdstuk] = h.blokken;
      hoofdstukken++;
    }
    if (i % 40 === 0) voortgang(i, html.length);
  }
  if (hoofdstukken < 50) throw new Error('In dit bestand vond de app geen Bijbelhoofdstukken.');
  const naam = vertalingNaam(titel);
  const aantallen = Object.fromEntries(Object.entries(boeken).map(([c, h]) => [c, Math.max(...Object.keys(h).map(Number))]));
  naam.telling = tellingUit(aantallen, naam.telling);
  const meta = { titel, ...naam, boeken: Object.keys(boeken), aantallen, hoofdstukken, op: new Date().toISOString() };
  // Dezelfde vertaling opnieuw: die vervangen. Een nieuwe: erbij (de eerste onder de oude sleutels).
  const alle = await vertalingen();
  const zelfde = alle.find((v) => v.titel === titel || v.kort === naam.kort);
  const id = zelfde ? zelfde.id : alle.length ? `v${Date.now().toString(36)}` : '';
  const kaft = await epubKaft(bestanden).catch(() => null);
  await db.transaction('rw', db.instellingen, async () => {
    if (kaft) await db.instellingen.put({ sleutel: KAFT(id), waarde: kaft });
    for (const code of zelfde?.boeken ?? []) await db.instellingen.delete(BOEK(code, id));
    for (const [code, h] of Object.entries(boeken)) await db.instellingen.put({ sleutel: BOEK(code, id), waarde: h });
    if (id === '') await db.instellingen.put({ sleutel: META, waarde: meta });
    else {
      const rest = ((await db.instellingen.get(LIJST))?.waarde ?? []).filter((v) => v.id !== id);
      await db.instellingen.put({ sleutel: LIJST, waarde: [...rest, { ...meta, id }] });
    }
  });
  kiesVertaling(id);
  aantallenCache = null;
  return { titel, ...naam, hoofdstukken };
}

// De vertaling waarin je nu leest (of de eerste).
export async function bijbelInfo(id) {
  return actief(id);
}

export async function hoofdstuk(code, nr, id) {
  const v = await actief(id);
  if (!v) return null;
  return schoonBlokken((await db.instellingen.get(BOEK(code, v.id)))?.waarde?.[nr] ?? null, v.kort === 'BB');
}

// Eén vertaling verwijderen. Was het de eerste, dan schuift de volgende niet op (die houdt zijn eigen id).
export async function verwijderBijbel(id) {
  const oud = await actief(id);
  if (!oud) return;
  await db.transaction('rw', db.instellingen, async () => {
    for (const code of oud.boeken ?? []) await db.instellingen.delete(BOEK(code, oud.id));
    await db.instellingen.delete(KAFT(oud.id));
    if (oud.id === '') await db.instellingen.delete(META);
    else {
      const rest = ((await db.instellingen.get(LIJST))?.waarde ?? []).filter((v) => v.id !== oud.id);
      await db.instellingen.put({ sleutel: LIJST, waarde: rest });
    }
  });
  if (actiefId() === oud.id) kiesVertaling((await vertalingen())[0]?.id ?? '');
}

// Hoeveel hoofdstukken elk boek in de ingeladen Bijbel heeft (één keer uitgerekend en onthouden).
let aantallenCache = null;
export async function hoofdstukAantallen() {
  const info = await bijbelInfo();
  if (!info) return {};
  if (info.aantallen) return info.aantallen;
  if (info.id) return {};
  if (aantallenCache?.op === info.op) return aantallenCache.a;
  const a = {};
  for (const code of info.boeken) {
    const h = (await db.instellingen.get(BOEK(code)))?.waarde ?? {};
    a[code] = Math.max(0, ...Object.keys(h).map(Number));
  }
  aantallenCache = { op: info.op, a };
  await db.instellingen.put({ sleutel: META, waarde: { ...info, aantallen: a } });
  return a;
}

// Bijbeltekst die de app uit gaat (delen, Notitie) komt standaard uit de BasisBijbel, als die is ingeladen;
// anders uit de vertaling van de aantekening. `id`: toch een andere vertaling.
// Geeft { id, kort, hoofdstuk, vers, verzen: [[nummer, tekst], …] } of null.
export async function versOmTeDelen({ code, hoofdstuk: nr, vers, vertaling }, id) {
  if (!/^\d{1,3}(-\d{1,3})?$/.test(vers ?? '')) return null;
  const alle = await vertalingen();
  const eigen = alle.find((v) => v.kort === vertaling) ?? (vertaling ? null : await actief());
  const kies = id === undefined ? [alle.find((v) => v.kort === 'BB'), eigen] : [alle.find((v) => v.id === id)];
  for (const v of kies) {
    if (!v) continue;
    const plek = andereTelling({ code, hoofdstuk: nr, vers: String(vers) }, eigen?.telling ?? (/^(NBV|BGT|NBG)/.test(vertaling ?? '') ? 'nbg' : 'bb'), v.telling);
    const verzen = plek ? perVers(await hoofdstuk(code, plek.hoofdstuk, v.id), plek.vers) : [];
    // De BasisBijbel mag je gratis digitaal delen tot 50 verzen per Bijbelboek, met de volledige naam erbij
    // (basisbijbel.nl/info). Meer in één keer: dan liever de eigen vertaling.
    if (id === undefined && v.kort === 'BB' && verzen.length > 50 && kies[1]) continue;
    if (verzen.length) return { id: v.id, kort: v.kort, ...plek, verzen };
  }
  return null;
}
// De tekst van een paar verzen uit een hoofdstuk ('15' of '14-16'), als één regel. Zonder verzen: ''.
export const versTekst = (blokken, verzen) => perVers(blokken, verzen).map(([, t]) => t).join(' ');
export function perVers(blokken, verzen) {
  if (!blokken || !verzen) return [];
  const uit = [];
  let nu = null;
  const neem = (rij) => {
    for (const [v, t] of rij) {
      if (v != null) nu = v;
      if (nu != null && t && inBereik(nu, verzen)) uit.at(-1)?.[0] === nu ? (uit.at(-1)[1] += ` ${t}`) : uit.push([nu, t]);
    }
  };
  for (const b of blokken) {
    if (b.k === 'p') neem(b.v);
    else if (b.k === 'q') b.r.forEach(neem);
  }
  return uit.map(([v, t]) => [v, t.replace(/\s+/g, ' ').trim()]).filter(([, t]) => t);
}
