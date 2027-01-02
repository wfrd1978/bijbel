import './style.css';
import { welkom } from './welkom.js';
import { veilig } from './veilig.js';
import { lees, bewaar } from './voorkeur.js';
import { zoekBoek, kaal } from './zoek.js';
import { versenVan, versRijen } from './naast.js';
import { opmaakHtml, startOpmaak, kaal as zonderOpmaak } from './opmaak.js';
import { openNotitie } from './notitie.js';
import { aantekeningen, bewaarAantekening, verwijderAantekening, versLabel, sorteerAantekeningen, nieuwsteEerst, laatst } from './aantekeningen.js';
import { BIJBELBOEKEN, DELEN, EERSTE_NT, boekNaam, buurHoofdstuk, inBereik } from './bijbel.js';
import { haalRooster, vandaagIso, voortgang as planVoortgang, markeer, zetDag, huidigeDag, telKlaar, gelezen as deelGelezen, dagKlaar, delenVan, inPlan, stukken, knipBlokken, LABEL, DAGEN } from './leesplan.js';
import { maakBackup, leesBackup, zetBackupTerug } from './backup.js';
import { registreer, telWoorden, bewaarMoment, statistiek, leesmomenten, berekenStatistiek, perUur, dagdeel as dagdeelVan } from './statistiek.js';
import { logo } from './logo.js';
import { INLEIDINGEN, kernvers } from './inleidingen.js';
import { ACHTERGROND } from './achtergrond.js';
import { schilderijenBij } from './schilderijen.js';
import { KLEUREN, markeringen, zetMarkering, kleurVan } from './markeringen.js';
import { spelerHtml, koppelSpeler, geluisterd } from './speler.js';
import { maakBijbelkaart, ACHTERGRONDEN, LETTERS, STANDAARD_OPMAAK } from './bijbelkaart.js';
import { db } from './db.js';
import { VELDEN, houGelijk } from './gelijk.js';
import { maakKoppeling } from './koppeling/koppeling.js';
import { mdVanVerzen, uitBijbel } from './koppeling/omzetten.js';
import { vertalingen, kiesVertaling, bijbelInfo, hoofdstuk, laadBijbel, verwijderBijbel, hoofdstukAantallen, versTekst, versOmTeDelen, deelNaam } from './bijbeltekst.js';

/* global __VERSIE__ */
// Het leesplan 'De Bijbel in twee jaar' volg je als je het aanzet in Instellingen ('bijbel:leesplanAan').
const leesplanAan = () => lees('leesplanAan', false) === true;
// De backup (stap 5) is gebouwd maar staat nog uit tot de eigenaar hem wil; zet op true om hem te tonen.
const BACKUP = true;
const app = document.getElementById('app');

// Op welk apparaat draait de app? Voor teksten als 'deze iPad' of 'deze iPhone'.
// Een iPad doet zich in Safari voor als Mac, maar heeft een aanraakscherm.
const UA = navigator.userAgent;
const APPARAAT = /iPhone|iPod/.test(UA) ? 'iPhone' : /iPad/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1) ? 'iPad' : '';
const DEZE = APPARAAT ? `deze ${APPARAAT}` : 'dit apparaat';
const WEERGAVEN = [['avond', "'s Avonds donker"], ['ipad', APPARAAT ? `Zoals de ${APPARAAT}` : 'Zoals het apparaat'], ['licht', 'Licht'], ['donker', 'Donker']];

// Draait de app vanaf het beginscherm (en niet in Safari)?
function opBeginscherm() {
  return window.navigator.standalone === true || window.matchMedia('(display-mode: standalone)').matches;
}

const VERTALING_UITLEG = {
  NBV21: 'Goed leesbaar, herzien in 2021',
  NBV: 'Goed leesbaar en dicht bij de brontekst',
  BGT: 'Eenvoudig en helder Nederlands',
  BB: 'Makkelijk te lezen, met uitleg in de tekst',
  HSV: 'Herziene Statenvertaling',
  SV: 'Statenvertaling',
  NBG51: 'NBG-vertaling uit 1951',
  WV: 'Willibrordvertaling',
  NB: 'Naardense Bijbel, dicht bij de grondtekst',
};
const uitleg = (v) => VERTALING_UITLEG[v.kort] ?? `${v.hoofdstukken} hoofdstukken`;

const PIJL_TERUG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5 8 12l7 7"/></svg>';
const PIJL_OM = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 10 5 5 5-5"/></svg>';
const TANDWIEL =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10.3 3h3.4l.5 2.4 1.6.9 2.3-.8 1.7 2.9-1.8 1.6v1.9l1.8 1.6-1.7 2.9-2.3-.8-1.6.9-.5 2.4h-3.4l-.5-2.4-1.6-.9-2.3.8-1.7-2.9 1.8-1.6v-1.9L4.2 8.4l1.7-2.9 2.3.8 1.6-.9z"/><circle cx="12" cy="12" r="2.8"/></svg>';
const VERGROOTGLAS = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></svg>';
const POTLOOD = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m13.5 6.5 4 4"/></svg>';
const NOTITIE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3.5h9l3.5 3.5v13.5H6z"/><path d="M9 11h7M9 14.5h7M9 18h4"/></svg>';
const DEEL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.5v11"/><path d="m8 7.5 4-4 4 4"/><path d="M7 11H5.5v9.5h13V11H17"/></svg>';
const PRULLENBAK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/></svg>';

// Een dag van het leesplan voltooid: onderin glijdt een kleine groene kaart binnen. Een gouden ring
// sluit zich, het vinkje tekent zich en er schieten fijne gouden stralen uit; ernaast de dag en de
// gedeelten. Bij 'minder beweging' alleen de gewone melding.
function viering(e) {
  const titel = `Dag ${Number(e.d)} gelezen`;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return melding(titel);
  document.querySelector('.viering')?.remove();
  const v = document.createElement('div');
  v.className = 'viering';
  v.setAttribute('role', 'status');
  const stralen = Array.from({ length: 10 }, (_, i) => `<i style="--h:${i * 36}deg;--d:${(i % 2) * 0.06}s"></i>`).join('');
  const sub = [e.ot, e.nt].filter(Boolean).map(veilig).join(' · ');
  v.innerHTML = `<div class="vi-teken" aria-hidden="true"><span class="vi-gloed"></span><span class="vi-stralen">${stralen}</span><svg viewBox="0 0 48 48"><circle class="vi-spoor" cx="24" cy="24" r="19"/><circle class="vi-ring" cx="24" cy="24" r="19"/><path class="vi-vink" d="M16 24.5l5.5 5.5L32.5 19"/></svg></div><div class="vi-tekst"><strong>${titel}</strong>${sub ? `<span>${sub}</span>` : ''}</div>`;
  document.body.append(v);
  const weg = () => {
    v.classList.add('weg');
    setTimeout(() => v.remove(), 450);
  };
  const klok = setTimeout(weg, 2800);
  v.addEventListener('click', () => {
    clearTimeout(klok);
    weg();
  });
}

function melding(tekst) {
  let m = document.getElementById('melding');
  if (!m) {
    m = document.createElement('div');
    m.id = 'melding';
    m.setAttribute('role', 'status');
    document.body.append(m);
  }
  m.textContent = tekst;
  m.classList.add('zichtbaar');
  clearTimeout(melding.t);
  melding.t = setTimeout(() => m.classList.remove('zichtbaar'), 3200);
}

// --- Vertaling kiezen: een venster met een kaart per vertaling ---
// Naast elkaar lezen: aan of uit, en welke vertalingen (twee of drie). Bewaard als 'bijbel:naast'.
const MAX_NAAST = 3;
async function naastElkaar() {
  const keuze = lees('naast', { aan: false, ids: [] });
  const [alle, info] = await Promise.all([vertalingen(), bijbelInfo()]);
  if (!keuze?.aan || alle.length < 2 || !info) return null;
  let ids = (Array.isArray(keuze.ids) ? keuze.ids : []).filter((id) => alle.some((v) => v.id === id));
  if (ids.length < 2) ids = alle.map((v) => v.id).slice(0, MAX_NAAST);
  // De vertaling waarin je leest staat vooraan; de rest in de volgorde van de lijst.
  if (!ids.includes(info.id)) ids = [info.id, ...ids].slice(0, MAX_NAAST);
  const rij = [info, ...alle.filter((v) => v.id !== info.id && ids.includes(v.id))].slice(0, MAX_NAAST);
  return rij;
}

// Venster bij de vertalingknop: vink vertalingen aan. Eén aangevinkt: daarin lezen.
// Twee of drie: naast elkaar per vers. Met maar één vertaling in de app: tik om te kiezen.
// Geeft true als er iets veranderde (dan tekent de pagina zich opnieuw).
async function kiesVertalingVenster() {
  const alle = await vertalingen();
  let info = await bijbelInfo();
  const begin = JSON.stringify([lees('naast', null), info?.id]);
  const vinken = alle.length >= 2;
  let gekozen = ((await naastElkaar()) ?? []).map((v) => v.id);
  if (!gekozen.length && info) gekozen = [info.id];
  const laag = document.createElement('div');
  laag.className = 'vk-laag';
  const teken = () => {
    laag.innerHTML = `
    <div class="vk-vak" role="dialog" aria-label="Kies een vertaling">
      <div class="vk-kop"><strong>${vinken ? 'Kies je vertalingen' : 'Kies een vertaling'}</strong><button class="rond-knop vk-sluit" aria-label="Sluiten">×</button></div>
      ${vinken ? `<p class="zacht klein vk-uitleg">Vink er één aan om te lezen. Twee of drie staan per vers naast elkaar.</p>` : ''}
      ${alle
        .map((v) => {
          const aan = gekozen.includes(v.id);
          return `<button class="vk-kaart${aan ? ' aan' : ''}" data-id="${veilig(v.id)}" aria-pressed="${aan}">
            <span class="kaftje">${veilig(v.kort)}</span>
            <span class="vk-tekst"><strong>${veilig(v.titel)}</strong><small>${veilig(uitleg(v))}</small></span>
            <span class="vk-vink${vinken ? ' vak' : ''}" aria-hidden="true">${aan ? '✓' : ''}</span>
          </button>`;
        })
        .join('')}
      ${vinken ? `<button class="knop vk-klaar">${gekozen.length > 1 ? `Klaar · ${gekozen.length} naast elkaar` : 'Klaar'}</button>` : ''}
      <a class="vk-erbij" href="#/vertalingen">+ Vertaling toevoegen</a>
    </div>`;
  };
  teken();
  document.body.append(laag);
  requestAnimationFrame(() => laag.classList.add('open'));
  return new Promise((klaar) => {
    const sluit = () => {
      laag.remove();
      klaar(JSON.stringify([lees('naast', null), info?.id]) !== begin);
    };
    // Meteen bewaren: de vertaling waarin je leest blijft vooraan, zolang hij aangevinkt is.
    const bewaarKeuze = () => {
      if (!gekozen.includes(info?.id)) {
        kiesVertaling(gekozen[0]);
        info = alle.find((v) => v.id === gekozen[0]);
      }
      bewaar('naast', { aan: gekozen.length > 1, ids: gekozen });
    };
    laag.addEventListener('click', (ev) => {
      if (ev.target === laag || ev.target.closest('.vk-sluit') || ev.target.closest('.vk-klaar') || ev.target.closest('.vk-erbij')) return sluit();
      const k = ev.target.closest('.vk-kaart');
      if (!k) return;
      const id = k.dataset.id;
      if (!vinken) {
        if (id !== info?.id) kiesVertaling(id);
        return sluit();
      }
      if (gekozen.includes(id)) {
        if (gekozen.length <= 1) return melding('Kies minstens één vertaling.');
        gekozen = gekozen.filter((x) => x !== id);
      } else {
        if (gekozen.length >= MAX_NAAST) return melding(`Hooguit ${MAX_NAAST} naast elkaar.`);
        gekozen = [...gekozen, id];
      }
      bewaarKeuze();
      teken();
    });
  });
}

async function vertalingKnop(info) {
  const naast = await naastElkaar();
  const label = naast ? naast.map((v) => v.kort).join(' · ') : info.kort;
  return `<button class="vertaling-knop" aria-label="Vertaling: ${veilig(naast ? 'naast elkaar' : info.titel)}. Kies een andere">${veilig(label)} ${PIJL_OM}</button>`;
}

// 'vandaag', 'gisteren' of de datum ('3 dec').
function wanneerGelezen(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const dag = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const verschil = Math.round((dag(new Date()) - dag(d)) / 86400000);
  if (verschil <= 0) return 'vandaag';
  if (verschil === 1) return 'gisteren';
  return d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', ...(d.getFullYear() !== new Date().getFullYear() ? { year: 'numeric' } : {}) });
}

// --- Startpagina: verder lezen, zoeken, Oude en Nieuwe Testament ---
const SORTERINGEN = [
  ['bijbel', 'In Bijbelvolgorde'],
  ['alfabet', 'Van A tot Z'],
  ['laatst', 'Laatst gelezen'],
];
async function toonStart(kies = {}) {
  // Na een keuze op de pagina zelf schuift niets opnieuw in beeld.
  app.classList.toggle('stil', Boolean(kies.stil));
  const info = await bijbelInfo();
  if (!info) return toonWelkom();
  const aantallen = await hoofdstukAantallen();
  const plek = lees('leesplek');
  const boeken = BIJBELBOEKEN.filter(([c]) => aantallen[c]);
  const nt = Math.max(0, boeken.findIndex(([c]) => c === EERSTE_NT));
  const plekInNt = plek && boeken.findIndex(([c]) => c === plek.code) >= nt;
  let testament = kies.testament || (plek && aantallen[plek.code] ? (plekInNt ? 'nt' : 'ot') : lees('testament', 'ot'));
  // Volgorde van de boeken: zoals in de Bijbel, op alfabet, of laatst gelezen eerst.
  const sortering = ['bijbel', 'alfabet', 'laatst'].includes(lees('sortering')) ? lees('sortering') : 'bijbel';
  const gelezenOp = lees('gelezenOp', {}) || {};
  const sorteer = (lijst) => {
    if (sortering === 'alfabet') return [...lijst].sort((a, b) => a[1].localeCompare(b[1], 'nl', { numeric: true }));
    if (sortering === 'laatst') {
      const op = (c) => gelezenOp[c] || '';
      return [...lijst.filter(([c]) => op(c)).sort((a, b) => op(b[0]).localeCompare(op(a[0]))), ...lijst.filter(([c]) => !op(c))];
    }
    return lijst;
  };
  const tegel = ([c, naam]) => {
    const wanneer = sortering === 'laatst' && gelezenOp[c] ? wanneerGelezen(gelezenOp[c]) : '';
    return `<a class="boek-tegel${plek?.code === c ? ' hier' : ''}" href="#/boek/${c}" data-code="${c}"><span style="--n:${naam.length}">${veilig(naam)}</span><small>${wanneer ? veilig(wanneer) : aantallen[c]}</small></a>`;
  };
  // In Bijbelvolgorde een kopje boven elk deel (De wet, Geschiedenis, …).
  const deelNaam = Object.fromEntries(DELEN);
  const tegelsHtml = (lijst) =>
    sorteer(lijst)
      .map((b) => (sortering === 'bijbel' && deelNaam[b[0]] ? `<h3 class="deel-kop">${veilig(deelNaam[b[0]])}</h3>` : '') + tegel(b))
      .join('');
  app.innerHTML = `
    <header class="kop">
      <h1 class="merk">${logo('merk-logo', 40)}<span class="merk-woord">Bijbel</span></h1>
      <div class="kop-rechts"><button class="rond-knop zoek-knop" aria-label="Zoeken" aria-expanded="false" aria-controls="zoekvak">${VERGROOTGLAS}</button><a class="rond-knop" href="#/aantekeningen" aria-label="Aantekeningen">${NOTITIE}</a><a class="rond-knop" href="#/vertalingen" aria-label="Instellingen">${TANDWIEL}</a></div>
    </header>
    <div class="zoekvak" id="zoekvak" hidden><input type="search" id="zoek" placeholder="Zoek, bijvoorbeeld Jesaja 58" autocomplete="off" enterkeyhint="go" /></div>
    <div id="sprong"></div>
    ${await planKaart(info)}
    ${
      plek && aantallen[plek.code]
        ? `<a class="verder verder-licht" href="#/lees/${plek.code}/${plek.hoofdstuk}"><i aria-hidden="true">${BOEK_ICOON}</i><span>Verder lezen</span><strong>${veilig(boekNaam(plek.code))} ${plek.hoofdstuk}</strong><b aria-hidden="true">›</b></a>`
        : ''
    }
    ${await backupHerinnering()}
    <nav class="schakelaar" aria-label="Kies Oude of Nieuwe Testament">
      <button data-t="ot" aria-pressed="${testament === 'ot'}">Oude Testament</button>
      <button data-t="nt" aria-pressed="${testament === 'nt'}">Nieuwe Testament</button>
    </nav>
    <div class="sorteer"><span class="sorteer-kop">Boeken</span><div class="sorteer-plek"><button class="sorteer-knop" aria-haspopup="true" aria-expanded="false">${SORTERINGEN.find(([id]) => id === sortering)[1]} <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 9 4-4 4 4M8 15l4 4 4-4"/></svg></button><div class="sorteer-menu" role="menu" hidden>${SORTERINGEN.map(([id, naam]) => `<button role="menuitemradio" aria-checked="${id === sortering}" data-sortering="${id}"><span>${naam}</span><b aria-hidden="true">${id === sortering ? '✓' : ''}</b></button>`).join('')}</div></div></div>
    <div class="tegels" data-deel="ot"${testament === 'ot' ? '' : ' hidden'}>${tegelsHtml(boeken.slice(0, nt))}</div>
    <div class="tegels" data-deel="nt"${testament === 'nt' ? '' : ' hidden'}>${tegelsHtml(boeken.slice(nt))}</div>
    <p class="zacht leeg" hidden>Geen boek gevonden.</p>`;

  koppelPlanKaart();
  const bh = app.querySelector('.bh-plek');
  const weg = () => {
    bh.classList.add('weg');
    setTimeout(() => bh.remove(), 300);
  };
  bh?.querySelector('.bh-later').addEventListener('click', () => {
    bewaar('backupGevraagd', { ...lees('backupGevraagd'), dicht: true });
    weg();
  });
  bh?.querySelector('.bh-maak').addEventListener('click', async () => {
    if (await deelBackup()) weg();
  });

  // Volgorde van de boeken: een klein menu met de drie keuzes.
  const sKnop = app.querySelector('.sorteer-knop');
  const sMenu = app.querySelector('.sorteer-menu');
  const sluitMenu = () => {
    sMenu.hidden = true;
    sKnop.setAttribute('aria-expanded', 'false');
    document.removeEventListener('click', buitenMenu, true);
  };
  const buitenMenu = (e) => {
    if (!e.target.closest('.sorteer-plek')) sluitMenu();
  };
  sKnop.addEventListener('click', () => {
    if (!sMenu.hidden) return sluitMenu();
    sMenu.hidden = false;
    sKnop.setAttribute('aria-expanded', 'true');
    document.addEventListener('click', buitenMenu, true);
  });
  sMenu.querySelectorAll('[data-sortering]').forEach((k) =>
    k.addEventListener('click', () => {
      sluitMenu();
      if (k.dataset.sortering === sortering) return;
      bewaar('sortering', k.dataset.sortering);
      const y = window.scrollY;
      toonStart({ testament, stil: true }).then(() => window.scrollTo(0, y));
    })
  );
  app.querySelectorAll('[data-t]').forEach((k) =>
    k.addEventListener('click', () => {
      testament = k.dataset.t;
      bewaar('testament', testament);
      app.querySelectorAll('[data-t]').forEach((x) => x.setAttribute('aria-pressed', String(x === k)));
      app.querySelectorAll('.tegels').forEach((d) => (d.hidden = d.dataset.deel !== testament));
    })
  );

  // Zoeken: tegels filteren; met een nummer erachter ('jes 58') een knop naar dat hoofdstuk.
  const veld = app.querySelector('#zoek');
  const sprongNaar = () => {
    const { boeken: gevonden, hoofdstuk: nr } = zoekBoek(veld.value, aantallen);
    const code = gevonden[0];
    if (!code) return null;
    return nr >= 1 && nr <= aantallen[code] ? `#/lees/${code}/${nr}` : gevonden.length === 1 ? `#/boek/${code}` : null;
  };
  veld.addEventListener('input', () => {
    const zoekt = veld.value.trim() !== '';
    const { boeken: gevonden, hoofdstuk: nr } = zoekBoek(veld.value, aantallen);
    app.querySelector('.schakelaar').hidden = zoekt;
    app.querySelector('.sorteer').hidden = zoekt;
    const verder = app.querySelector(':scope > .verder');
    if (verder) verder.hidden = zoekt;
    app.querySelectorAll('.boek-tegel').forEach((t) => (t.hidden = zoekt && !gevonden.includes(t.dataset.code)));
    app.querySelectorAll('.deel-kop').forEach((k) => (k.hidden = zoekt));
    app.querySelectorAll('.tegels').forEach((d) => {
      d.hidden = zoekt ? !d.querySelector('.boek-tegel:not([hidden])') : d.dataset.deel !== testament;
    });
    app.querySelector('.leeg').hidden = !zoekt || gevonden.length > 0;
    const code = gevonden[0];
    app.querySelector('#sprong').innerHTML =
      zoekt && code && nr >= 1 && nr <= aantallen[code]
        ? `<a class="verder" href="#/lees/${code}/${nr}"><span>Lees</span><strong>${veilig(boekNaam(code))} ${nr}</strong><b aria-hidden="true">›</b></a>`
        : '';
  });
  // Het vergrootglas: tik om het zoekveld te tonen (meteen typen), nog eens tikken sluit het.
  const knop = app.querySelector('.zoek-knop');
  const vak = app.querySelector('#zoekvak');
  const sluit = () => {
    vak.hidden = true;
    knop.setAttribute('aria-expanded', 'false');
    if (veld.value) {
      veld.value = '';
      veld.dispatchEvent(new Event('input'));
    }
  };
  knop.addEventListener('click', () => {
    if (!vak.hidden) return sluit();
    vak.hidden = false;
    knop.setAttribute('aria-expanded', 'true');
    veld.focus();
  });
  veld.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') return sluit();
    if (e.key !== 'Enter') return;
    const naar = sprongNaar();
    if (naar) location.hash = naar;
  });
}

// --- Een boek: alle hoofdstukken als knoppen ---
async function toonBoek(code) {
  const info = await bijbelInfo();
  if (!info) return toonWelkom();
  const aantallen = await hoofdstukAantallen();
  if (!aantallen[code]) return (location.hash = '#/');
  const plek = lees('leesplek');
  app.innerHTML = `
    <header class="kop">
      <a class="rond-knop" href="${boekTerug()}" aria-label="Terug">${PIJL_TERUG}</a>
      <h1>${veilig(boekNaam(code))}</h1>

    </header>
    <p class="zacht ondertitel">${aantallen[code]} ${aantallen[code] === 1 ? 'hoofdstuk' : 'hoofdstukken'}</p>
    ${await overDitBoek(code, aantallen)}
    <div class="hoofdstukken">${Array.from(
      { length: aantallen[code] },
      (_, n) => `<a href="#/lees/${code}/${n + 1}"${plek?.code === code && plek.hoofdstuk === n + 1 ? ' class="hier"' : ''}>${n + 1}</a>`
    ).join('')}</div>`;
  window.scrollTo(0, 0);
}

// Boven de hoofdstukken: een korte inleiding, het kernvers uit je eigen vertaling en de achtergrond.
async function overDitBoek(code, aantallen) {
  const inl = INLEIDINGEN[code];
  if (!inl) return '';
  const kv = kernvers(code);
  let kern = '';
  if (kv && kv.hoofdstuk <= (aantallen[code] ?? 0)) {
    const blokken = await hoofdstuk(kv.code, kv.hoofdstuk).catch(() => null);
    const tekst = blokken ? versTekst(blokken, kv.vers) : '';
    if (tekst) kern = `<a class="bo-kern" href="#/lees/${kv.code}/${kv.hoofdstuk}" data-vers="${kv.vers}"><q>${veilig(tekst)}</q><small>${veilig(boekNaam(code))} ${kv.hoofdstuk}:${kv.vers} ›</small></a>`;
  }
  // Achtergrond: schrijver, tijd, lezers en wat bijzonder is.
  const ag = ACHTERGROND[code];
  const rijen = ag ? [['Schrijver', ag.schrijver], ['Tijd', ag.tijd], ['Voor wie', ag.lezers], ['Bijzonder', ag.bijzonder]].filter(([, t]) => t) : [];
  const meer = rijen.length ? `<dl>${rijen.map(([k, t]) => `<dt>${k}</dt><dd>${veilig(t)}</dd>`).join('')}</dl>` : '';
  // Boven de hoofdstukken, altijd ingeklapt: je kiest zelf of je het leest.
  return `<details class="boek-over"><summary><span class="bo-label">Over dit boek</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary><div class="bo-inhoud"><p>${veilig(inl[0])}</p>${kern}${meer}<p class="bo-bron">Deze inleiding is geschreven door AI.</p></div></details>`;
}

// Een schilderij groot in beeld, op een donkere achtergrond. Tik of veeg om te sluiten.
function toonSchilderij(w) {
  const v = document.createElement('div');
  v.className = 'kunst-venster';
  v.setAttribute('role', 'dialog');
  v.setAttribute('aria-label', w.titel);
  v.innerHTML = `<button class="kunst-sluit" aria-label="Sluiten">×</button>
    <figure><img src="${w.beeld}" alt="${veilig(w.titel)}" referrerpolicy="no-referrer">
    <figcaption><strong>${veilig(w.titel)}</strong><span>${veilig([w.maker, w.jaar].filter(Boolean).join(', '))}</span><a href="${w.pagina}" target="_blank" rel="noopener">Publiek domein · Wikimedia Commons</a></figcaption></figure>`;
  const sluit = () => {
    v.classList.add('weg');
    document.removeEventListener('keydown', toets);
    setTimeout(() => v.remove(), 250);
  };
  const toets = (e) => e.key === 'Escape' && sluit();
  v.addEventListener('click', (e) => { if (!e.target.closest('a')) sluit(); });
  document.addEventListener('keydown', toets);
  document.body.append(v);
}

// --- De lezer ---
const LETTER = { min: 17, max: 32, standaard: 22 };
function letterGrootte() {
  const n = Number(lees('letter', LETTER.standaard));
  return Math.min(LETTER.max, Math.max(LETTER.min, Number.isFinite(n) ? n : LETTER.standaard));
}

// Blokken van een hoofdstuk -> HTML: kopjes, alinea's en dichtregels met versnummers.
// Met nr: het hoofdstuknummer groot en goud aan het begin, op de plek van versnummer 1.
export function hoofdstukHtml(blokken, nr = null) {
  let groot = nr != null;
  const vers = (v, t) => {
    let nummer = v != null ? `<sup>${veilig(String(v))}</sup>` : '';
    if (groot && v != null) {
      groot = false;
      if (String(v).split('-')[0] === '1') nummer = `<span class="hoofdstuk-nr" aria-label="Hoofdstuk ${nr}, vers 1">${nr}</span>`;
    }
    return `<span class="vers"${v != null ? ` data-v="${veilig(String(v))}"` : ''}>${nummer}${veilig(t)}</span> `;
  };
  let html = '';
  for (const b of blokken) {
    if (b.k === 'kop') html += `<h3 class="tussenkop">${veilig(b.t)}</h3>`;
    else if (b.k === 'spreker') html += `<h4 class="spreker">${veilig(b.t)}</h4>`;
    else if (b.k === 'p') html += `<p>${b.v.map(([v, t]) => vers(v, t)).join('')}</p>`;
    else if (b.k === 'q') html += `<p class="poezie">${b.r.map((r) => `<span class="regel">${r.map(([v, t]) => vers(v, t)).join('')}</span>`).join('')}</p>`;
  }
  return html;
}

// Eén kaart voor een aantekening: plek, het vers zelf (uit de vertaling waarin je leest), je woorden.
function notitieKaart(a, { plek, vers = '', link = false }) {
  const plekHtml = link ? `<a class="nk-plek" href="#/lees/${a.code}/${a.hoofdstuk}">${veilig(plek)}</a>` : `<span class="nk-plek">${veilig(plek)}</span>`;
  return `
    <article class="notitie-kaart" data-id="${veilig(a.id)}">
      <div class="nk-kop">${plekHtml}<span class="nk-datum">${veilig(datumKort(laatst(a)))}${a.vertaling ? ` · ${veilig(a.vertaling)}` : ''}</span></div>
      ${vers ? `<p class="nk-vers">${veilig(vers)}</p>` : ''}
      <div class="nk-tekst">${opmaakHtml(a.tekst)}</div>
      <div class="nk-knoppen">
        <button class="rond-knop klein-rond" data-deel="${veilig(a.id)}" aria-label="Deel">${DEEL}</button>
        <button class="rond-knop klein-rond" data-wijzig="${veilig(a.id)}" aria-label="Wijzig">${POTLOOD}</button>
        <button class="rond-knop klein-rond" data-verwijder="${veilig(a.id)}" aria-label="Verwijder">${PRULLENBAK}</button>
      </div>
    </article>`;
}
function datumKort(iso) {
  return iso ? new Date(iso).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' }) : '';
}
const plekVan = (a) => `${boekNaam(a.code)} ${a.hoofdstuk}${a.vers ? `:${a.vers}` : ''}`;

// Schrijven of wijzigen op het eigen scherm. Geeft true als er iets veranderde.
async function schrijfAantekening({ a = null, code, hoofdstuk: nr, vers = '', info, begin = '' }) {
  const plek = a ? plekVan(a) : `${boekNaam(code)} ${nr}${vers ? `:${vers}` : ''}`;
  // Het vers zelf staat boven je aantekening, zodat je ziet waar je over schrijft.
  const v = a ? a.vers : vers;
  const blokken = v && info ? await hoofdstuk(a?.code ?? code, a?.hoofdstuk ?? nr).catch(() => null) : null;
  const versTekstNu = v && blokken ? versTekst(blokken, v) : '';
  const uit = await openNotitie({ kop: plek, sub: a?.vertaling ?? info?.kort ?? '', vers: versTekstNu, tekst: a?.tekst ?? begin, op: a?.datum ?? null, verwijder: Boolean(a) });
  if (!uit) return false;
  if (uit.verwijder) {
    await verwijderAantekening(a.id);
    melding('Aantekening verwijderd.');
    return true;
  }
  await bewaarAantekening(a ? { ...a, tekst: uit.tekst } : { code, hoofdstuk: nr, vers, tekst: uit.tekst, vertaling: info?.kort });
  melding('Aantekening bewaard.');
  return true;
}

// Wijzig- en verwijderknoppen op kaarten; daarna(): opnieuw tekenen.
function koppelKaarten(vak, lijst, info, daarna) {
  vak.querySelectorAll('[data-wijzig]').forEach((k) =>
    k.addEventListener('click', async () => {
      const a = lijst.find((x) => x.id === k.dataset.wijzig);
      if (a && (await schrijfAantekening({ a, info }))) daarna();
    })
  );
  vak.querySelectorAll('[data-deel]').forEach((k) =>
    k.addEventListener('click', () => {
      const a = lijst.find((x) => x.id === k.dataset.deel);
      if (a) deelAantekening(a);
    })
  );
  vak.querySelectorAll('[data-verwijder]').forEach((k) =>
    k.addEventListener('click', async () => {
      const a = lijst.find((x) => x.id === k.dataset.verwijder);
      if (!a || !confirm(`Aantekening bij ${plekVan(a)} verwijderen?`)) return;
      await verwijderAantekening(a.id);
      melding('Aantekening verwijderd.');
      daarna();
    })
  );
}

// --- Delen zoals in Uitgelezen: het vers in sierschrift op een achtergrond naar keuze, of als tekst ---
async function deelAantekening(a) {
  const notitie = zonderOpmaak(a.tekst).trim();
  // Standaard uit de BasisBijbel; bij Opmaak kies je eventueel een andere vertaling.
  const talen = a.vers ? await vertalingen().catch(() => []) : [];
  let gekozen, plek, vers, vertaling, tekst;
  const neemVers = async (id) => {
    gekozen = await versOmTeDelen(a, id).catch(() => null);
    plek = plekVan({ ...a, ...gekozen });
    vers = gekozen?.verzen.map(([, t]) => t).join(' ') ?? '';
    vertaling = gekozen ? deelNaam(gekozen.kort) : '';
    tekst = [vers ? `‘${vers}’` : '', `${plek}${vertaling ? ` (${vertaling})` : ''}`, notitie].filter(Boolean).join('\n\n');
  };
  await neemVers();
  const bewaard = lees('achtergrond');
  let keuze = ACHTERGRONDEN.some((x) => x.id === bewaard) ? bewaard : 'sterren';
  const opmaak = { ...STANDAARD_OPMAAK, ...(lees('deelOpmaak') ?? {}) };
  document.querySelectorAll('.deel-laag').forEach((l) => l.remove());
  document.body.insertAdjacentHTML(
    'beforeend',
    `<div class="deel-laag">
       <div class="deel-blad">
         <div class="dl-kop"><h2>Aantekening delen</h2><button class="link-knop" data-dl="sluit">Sluiten</button></div>
         <div class="deelkaart-vak"><p class="zacht">Kaart maken…</p></div>
         <div class="keuzes dl-tabs" role="tablist">
           <button data-tab="achtergrond" aria-pressed="true">Achtergrond</button>
           <button data-tab="letter" aria-pressed="false">Letter</button>
           <button data-tab="opmaak" aria-pressed="false">Opmaak</button>
         </div>
         <div class="dl-paneel" data-paneel="achtergrond">
           ${[['natuur', 'Natuur'], ['fotos', 'Foto’s'], ['rustig', 'Rustig']]
             .map(
               ([groep, titel]) => `<p class="dl-groep">${titel}</p><div class="achtergrond-keuze" role="radiogroup" aria-label="${titel}">${ACHTERGRONDEN.filter((k) => k.groep === groep)
                 .map((k) => `<button class="ak-staal${k.id === keuze ? ' gekozen' : ''}" role="radio" aria-checked="${k.id === keuze}" data-keuze="${k.id}" aria-label="${veilig(k.naam)}" style="background:${k.staal}"></button>`)
                 .join('')}</div>`
             )
             .join('')}
           <p class="zacht klein ak-naam">${veilig(ACHTERGRONDEN.find((k) => k.id === keuze)?.naam ?? '')}</p>
         </div>
         <div class="dl-paneel" data-paneel="letter" hidden>
           <div class="dl-letters">${LETTERS.map((l) => `<button class="dl-letter${l.id === opmaak.letter ? ' gekozen' : ''}" data-letter="${l.id}" aria-pressed="${l.id === opmaak.letter}"><span style="${l.voorbeeld}">Psalm 23</span><small>${l.naam}</small></button>`).join('')}</div>
         </div>
         <div class="dl-paneel" data-paneel="opmaak" hidden>
           ${talen.length > 1 ? `<p class="dl-groep">Vertaling</p><div class="keuzes" role="group">${talen.map((v) => `<button data-taal="${veilig(v.id)}" aria-pressed="${v.id === gekozen?.id}">${veilig(deelNaam(v.kort))}</button>`).join('')}</div>` : ''}
           <p class="dl-groep">Uitlijnen</p>
           <div class="keuzes" role="group">${[['midden', 'Midden'], ['links', 'Links']].map(([id, n]) => `<button data-uitlijn="${id}" aria-pressed="${opmaak.uitlijn === id}">${n}</button>`).join('')}</div>
           <p class="dl-groep">Plaats van het vers</p>
           <div class="keuzes" role="group">${[['boven', 'Boven'], ['midden', 'Midden']].map(([id, n]) => `<button data-plaats="${id}" aria-pressed="${opmaak.plaats === id}">${n}</button>`).join('')}</div>
           <p class="dl-groep">Grootte van het vers</p>
           <div class="keuzes" role="group">${[['klein', 'Klein'], ['normaal', 'Normaal'], ['groot', 'Groot']].map(([id, n]) => `<button data-grootte="${id}" aria-pressed="${opmaak.grootte === id}">${n}</button>`).join('')}</div>
           <label class="schakel-rij dl-schakel"><span><strong>Aantekening op de kaart</strong><small>Uit: alleen het vers.</small></span><input type="checkbox" class="schakel" data-notitie${opmaak.notitie ? ' checked' : ''} /></label>
         </div>
         <button class="knop deel-knop" data-dl="beeld" disabled>Deel als afbeelding</button>
         <p class="zacht klein deel-uitleg">Valt de tekst weg bij de afbeelding? Plak hem dan zelf: hij staat op het klembord.</p>
         <button class="knop omlijnd deel-knop" data-dl="tekst">Deel als tekst, met afbeelding</button>
       </div>
     </div>`
  );
  const laag = document.querySelector('.deel-laag');
  let adres = '';
  let bestand = null;
  let beurt = 0;
  const sluit = () => {
    laag.remove();
    if (adres) URL.revokeObjectURL(adres);
  };
  const maakNu = () => {
    const deze = ++beurt;
    laag.querySelector('[data-dl="beeld"]').disabled = true;
    maakBijbelkaart({ plek, vers, notitie: a.tekst, vertaling, achtergrond: keuze, opmaak })
      .then((blob) => {
        if (!laag.isConnected || deze !== beurt) return;
        bestand = new File([blob], `${plek.replace(/[^\w]+/g, '-').toLowerCase()}.jpg`, { type: 'image/jpeg' });
        if (adres) URL.revokeObjectURL(adres);
        adres = URL.createObjectURL(blob);
        laag.querySelector('.deelkaart-vak').innerHTML = `<img class="deelkaart" src="${adres}" alt="" />`;
        laag.querySelector('[data-dl="beeld"]').disabled = false;
      })
      .catch(() => {
        if (deze === beurt) laag.querySelector('.deelkaart-vak').innerHTML = '<p class="zacht">De kaart maken lukte niet.</p>';
      });
  };
  maakNu();
  laag.querySelector('[data-notitie]').addEventListener('change', (ev) => {
    opmaak.notitie = ev.currentTarget.checked;
    bewaar('deelOpmaak', opmaak);
    maakNu();
  });
  laag.addEventListener('click', async (e) => {
    if (e.target === laag) return sluit();
    const staal = e.target.closest('[data-keuze]');
    if (staal) {
      keuze = staal.dataset.keuze;
      bewaar('achtergrond', keuze);
      laag.querySelectorAll('[data-keuze]').forEach((x) => {
        x.classList.toggle('gekozen', x === staal);
        x.setAttribute('aria-checked', String(x === staal));
      });
      laag.querySelector('.ak-naam').textContent = ACHTERGRONDEN.find((x) => x.id === keuze)?.naam ?? '';
      return maakNu();
    }
    const tab = e.target.closest('[data-tab]');
    if (tab) {
      laag.querySelectorAll('[data-tab]').forEach((x) => x.setAttribute('aria-pressed', String(x === tab)));
      laag.querySelectorAll('[data-paneel]').forEach((p) => (p.hidden = p.dataset.paneel !== tab.dataset.tab));
      return;
    }
    const taal = e.target.closest('[data-taal]');
    if (taal) {
      await neemVers(taal.dataset.taal);
      laag.querySelectorAll('[data-taal]').forEach((x) => x.setAttribute('aria-pressed', String(x === taal)));
      if (!vers) melding('Deze verzen staan niet in die vertaling.');
      return maakNu();
    }
    // Letter en opmaak: kiezen, onthouden en de kaart opnieuw maken.
    const keus = e.target.closest('[data-letter], [data-uitlijn], [data-grootte], [data-plaats]');
    if (keus) {
      const sleutel = ['letter', 'uitlijn', 'grootte', 'plaats'].find((k) => keus.dataset[k]);
      const attr = `data-${sleutel}`;
      opmaak[sleutel] = keus.getAttribute(attr);
      laag.querySelectorAll(`[${attr}]`).forEach((x) => {
        x.setAttribute('aria-pressed', String(x === keus));
        x.classList.toggle('gekozen', x === keus && sleutel === 'letter');
      });
      bewaar('deelOpmaak', opmaak);
      return maakNu();
    }
    const doe = e.target.closest('[data-dl]')?.dataset.dl;
    if (doe === 'sluit') return sluit();
    try {
      if (doe === 'beeld' && bestand) {
        if (!navigator.canShare?.({ files: [bestand] })) return melding('Houd de afbeelding vast en kies Bewaar of Deel.');
        await navigator.clipboard?.writeText(tekst).catch(() => {});
        const metTekst = navigator.canShare({ text: tekst, files: [bestand] });
        await navigator.share(metTekst ? { text: tekst, files: [bestand] } : { files: [bestand] });
        sluit();
      }
      if (doe === 'tekst') {
        if (navigator.share) {
          const metFoto = bestand && navigator.canShare?.({ text: tekst, files: [bestand] });
          await navigator.share(metFoto ? { text: tekst, files: [bestand] } : { text: tekst });
        } else {
          await navigator.clipboard.writeText(tekst);
          melding('Tekst gekopieerd. Plak hem waar je wilt.');
        }
        sluit();
      }
    } catch (fout) {
      if (fout?.name !== 'AbortError') melding('Delen lukt hier niet.');
    }
  });
}

// Twee of drie vertalingen naast elkaar: bovenaan de afkortingen, dan per vers een rij.
function naastHtml(rij, alleBlokken) {
  const rijen = versRijen(alleBlokken.map((b) => versenVan(b)));
  const kolommen = `style="--kolommen: ${rij.length}"`;
  if (!rijen.length) return '<article class="tekst"><p class="zacht">Dit hoofdstuk staat niet in deze vertalingen.</p></article>';
  const cel = (t, i) => `<div class="naast-cel" data-kort="${veilig(rij[i]?.kort ?? '')}">${t ? veilig(t).replace(/\n/g, '<br>') : '<span class="zacht">–</span>'}</div>`;
  return `
    <article class="tekst naast-tekst" ${kolommen}>
      <div class="naast-labels"><span></span>${rij.map((v) => `<span>${veilig(v.kort)}</span>`).join('')}</div>
      ${rijen
        .map(
          (r) =>
            (r.kop ? `<h3 class="tussenkop naast-kop">${veilig(r.kop)}</h3>` : '') +
            `<div class="naast-rij vers" data-v="${veilig(r.v)}"><sup>${veilig(r.v)}</sup>${r.cellen.map(cel).join('')}</div>`
        )
        .join('')}
    </article>`;
}

// Hoofdstukken waarvan je (tijdelijk) het hele hoofdstuk wilt zien in plaats van alleen het leesplandeel.
const heelHoofdstuk = new Set();
async function toonLezer(code, nr, { houdScroll = false } = {}) {
  const info = await bijbelInfo();
  if (!info) return toonWelkom();
  const aantallen = await hoofdstukAantallen();
  if (!aantallen[code]) return (location.hash = '#/');
  // Na wisselen van vertaling kan een hoofdstuk niet bestaan (Joël en Maleachi tellen anders).
  if (nr > aantallen[code]) return (location.hash = `#/lees/${code}/${aantallen[code]}`);
  const y = window.scrollY;
  const blokken = await hoofdstuk(code, nr);
  // Was je in dit hoofdstuk gebleven, dan ga je verder bij het vers dat bovenaan stond.
  const oud = lees('leesplek');
  const zelfde = oud?.code === code && oud?.hoofdstuk === nr;
  const spring = springVers;
  springVers = null;
  const terugNaar = houdScroll ? null : spring || (zelfde ? oud.vers : null);
  bewaar('gelezenOp', { ...(lees('gelezenOp', {}) || {}), [code]: new Date().toISOString() });
  bewaar('leesplek', { code, hoofdstuk: nr, ...(zelfde && oud.vers ? { vers: oud.vers } : {}) });
  // Hoort dit hoofdstuk bij het leesplan van nu en staat er maar een deel van in (Matteüs 13: 1-30),
  // dan alleen die verzen, met een knop om toch het hele hoofdstuk te zien.
  const plan = await planInLezer(code, nr, info.telling);
  const knipVerzen = plan?.p.stuk.verzen || '';
  const sleutel = `${code}/${nr}`;
  const knip = Boolean(knipVerzen && blokken) && !heelHoofdstuk.has(sleutel);
  const deel = (b) => (knip ? knipBlokken(b, knipVerzen) : b);
  const knipRegel = knipVerzen && blokken
    ? `<div class="plan-knip"><span>Leesplan · ${knip ? `alleen vers ${veilig(knipVerzen)}` : 'het hele hoofdstuk'}</span><button data-knip>${knip ? 'Hele hoofdstuk' : `Alleen vers ${veilig(knipVerzen)}`}</button></div>`
    : '';
  // Naast elkaar: het hoofdstuk uit elke gekozen vertaling, per vers in rijen.
  const naast = await naastElkaar();
  const tekstHtml = naast
    ? naastHtml(
        naast,
        await Promise.all(naast.map(async (v, i) => deel(i === 0 ? blokken : await hoofdstuk(code, nr, v.id).catch(() => null))))
      ).replace(/^(\s*<article[^>]*>)/, `$1${knipRegel}`)
    : `<article class="tekst">${knipRegel}${blokken ? hoofdstukHtml(deel(blokken), nr) : '<p class="zacht">Dit hoofdstuk staat niet in deze vertaling.</p>'}</article>`;
  const notities = sorteerAantekeningen((await aantekeningen()).filter((a) => a.code === code && a.hoofdstuk === nr));
  const vorige = buurHoofdstuk(code, nr, -1, aantallen);
  const volgende = buurHoofdstuk(code, nr, 1, aantallen);
  const naar = (x) => (x ? `#/lees/${x.code}/${x.hoofdstuk}` : '');
  onthoudMoment(code, nr, info.kort);
  const planHtml = plan ? planEindHtml(plan, info.telling) : '';
  // Begint het leesplangedeelte van vandaag halverwege dit hoofdstuk (Matteüs 10: 24-42), dan opent de
  // lezer bij dat vers, langs welke weg je hier ook komt; tenzij je al verder in het hoofdstuk was.
  const versNr = (x) => parseInt(String(x ?? '').split('-')[0], 10) || 0;
  const planVers = plan && !houdScroll && !spring && plan.p.stuk.verzen && !deelGelezen(plan.v, plan.e.d, plan.p.soort) ? plan.p.stuk.verzen.split('-')[0] : null;
  const planBegin = !knip && Boolean(planVers) && versNr(terugNaar) < versNr(planVers);
  // Het leesplanvak staat onder de tekst, in dezelfde kolom.
  // Hoofdstuk 1: de naam van het boek als titel, met daarboven in goud het testament en het deel.
  let titel = '';
  if (nr === 1 && blokken && !naast) {
    let deel = '';
    const deelNaam = Object.fromEntries(DELEN);
    for (const [c] of BIJBELBOEKEN) {
      if (deelNaam[c]) deel = deelNaam[c];
      if (c === code) break;
    }
    const nt = BIJBELBOEKEN.findIndex(([c]) => c === code) >= BIJBELBOEKEN.findIndex(([c]) => c === EERSTE_NT);
    titel = `<header class="boek-titel"><span>${nt ? 'Nieuwe Testament' : 'Oude Testament'}${deel ? ` · ${veilig(deel)}` : ''}</span><h2>${veilig(boekNaam(code))}</h2><i aria-hidden="true"></i>${INLEIDINGEN[code] ? `<p>${veilig(INLEIDINGEN[code][0])}</p>` : ''}</header>`;
  }
  // Aan het eind van het hoofdstuk een dunne gouden sierlijn met een klein kruis, zoals in een gedrukte Bijbel.
  const sier = blokken ? '<div class="hoofdstuk-eind" aria-hidden="true"><i></i><svg viewBox="0 0 24 24"><path d="M12 4v16M7 9h10"/></svg><i></i></div>' : '';
  // Daaronder, als er een is: één vraag om de tekst op je eigen leven toe te passen.
  // De vragen staan in een apart bestand, dat pas geladen wordt als je leest.
  const vraag = blokken ? await import('./vragen.js').then((m) => m.vraagBij(code, nr, info.telling)).catch(() => null) : null;
  const overdenk = vraag
    ? `<details class="overdenk"><summary><span>Om over na te denken</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary><p>${veilig(vraag)}</p><button class="overdenk-schrijf" data-overdenk>Schrijf je antwoord</button></details>`
    : '';
  // Een schilderij bij dit verhaal, als er een is: klein voorbeeld, groot na een tik.
  const werken = blokken ? schilderijenBij(code, nr) : [];
  const kunst = werken.length
    ? `<div class="kunst">${werken
        .map((w, i) => `<button class="kunst-knop" data-kunst="${i}" hidden><img src="${w.beeld}" alt="" referrerpolicy="no-referrer"><span><small>Schilderij</small><strong>${veilig(w.titel)}</strong><em>${veilig([w.maker, w.jaar].filter(Boolean).join(', '))}</em></span></button>`)
        .join('')}</div>`
    : '';
  const tekstMetSier = tekstHtml.replace(/<\/article>\s*$/, `${sier}${overdenk}${kunst}</article>`).replace(/^(\s*<article class="tekst">)/, `$1${titel}`);
  const tekstMetPlan = planHtml ? tekstMetSier.replace(/<\/article>\s*$/, `${planHtml}</article>`) : tekstMetSier;
  document.documentElement.style.setProperty('--letter', `${letterGrootte()}px`);
  app.innerHTML = `
    <header class="kop lezer-kop">
      <a class="rond-knop" href="${vorigePagina(`#/boek/${code}`)}" aria-label="Terug">${PIJL_TERUG}</a>
      
      <h1 class="lezer-titel">${veilig(boekNaam(code))} ${nr}</h1>
      <div class="kop-rechts">
        <button class="rond-knop aa-knop" aria-label="Letter en weergave" aria-expanded="false"><small>A</small>A</button>
        ${await vertalingKnop(info)}
      </div>
      <div class="aa-vak" hidden>
        <div class="aa-rij">
          <button class="aa-letter" data-letter="-1" aria-label="Kleinere letters"><small>A</small></button>
          <span class="aa-maat">${letterGrootte()}</span>
          <button class="aa-letter" data-letter="1" aria-label="Grotere letters">A</button>
        </div>
        <div class="keuzes aa-weergave" role="group" aria-label="Licht of donker">${WEERGAVEN.map(([id, naam]) => `<button data-weergave="${id}" aria-pressed="${lees('weergave', 'avond') === id}">${naam}</button>`).join('')}</div>
      </div>
    </header>
    <div class="lees-raster${naast ? ' met-naast' : ''}">
      ${tekstMetPlan}
      <aside class="notities" aria-label="Aantekeningen bij dit hoofdstuk">
        <div class="notities-kop"><h2>Aantekeningen</h2><button class="link-knop" data-nieuw>+ Bij dit hoofdstuk</button></div>
        ${
          notities.length
            ? notities.map((a) => notitieKaart(a, { plek: a.vers ? `Vers ${a.vers}` : 'Hele hoofdstuk', vers: blokken ? versTekst(blokken, a.vers) : '' })).join('')
            : '<p class="zacht klein notities-leeg">Tik op een vers om er een aantekening bij te schrijven.</p>'
        }
      </aside>
    </div>
    <nav class="blader" aria-label="Bladeren">
      ${vorige ? `<a class="blader-vorig" href="${naar(vorige)}"><span>Vorig</span><strong>${veilig(vorige.boek)} ${vorige.hoofdstuk}</strong></a>` : '<span></span>'}
      ${volgende ? `<a class="blader-volgend" href="${naar(volgende)}"><span>Volgend</span><strong>${veilig(volgende.boek)} ${volgende.hoofdstuk}</strong></a>` : '<span></span>'}
      <span class="blader-ruimte"></span>
    </nav>
    <div class="keuze-balk" hidden>
      <div class="kb-boven"><span class="kb-plek"></span><button class="rond-knop kb-weg" aria-label="Keuze opheffen">×</button></div>
      <div class="kb-onder">
        <div class="kb-kleuren" role="group" aria-label="Markeer met een kleur">
          ${KLEUREN.map(([k, naam]) => `<button class="kb-kleur mk-staal-${k}" data-kleur="${k}" aria-label="Markeer ${naam.toLowerCase()}"></button>`).join('')}
          <button class="kb-kleur kb-geen" data-kleur="" aria-label="Markering weghalen" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg></button>
        </div>
        <button class="knop kb-maak">+ Aantekening</button>
      </div>
    </div>`;
  window.scrollTo(0, houdScroll ? y : 0);
  if (planBegin) naarVers(planVers);
  else if (terugNaar) naarVers(terugNaar);
  // Terug op de plek waar je de vorige keer stopte (of waar het leesplan begint): een klein gouden leeslint in de kantlijn.
  if (planBegin) leeslint(planVers);
  else if (!spring && zelfde && oud.vers && !houdScroll) leeslint(oud.vers);
  app.querySelector('[data-plan-af]')?.addEventListener('click', async (ev) => {
    const { e, p } = plan;
    const v = await markeer(e.d, [p.soort]);
    await registreer(e.d, [p.soort], { hoe: 'gelezen', vertaling: info.kort, woorden: await woordenVan(e[p.soort], info.telling) }).catch(() => {});
    const ander = delenVan(e).find((k) => k !== p.soort && !deelGelezen(v, e.d, k));
    if (ander) return gaNaarGedeelte(e[ander], info.telling);
    viering(e);
    location.hash = '#/';
  });
  const opnieuw = () => toonLezer(code, nr, { houdScroll: true });
  // Schilderij: pas tonen als het plaatje echt binnen is (zonder internet blijft het weg).
  app.querySelectorAll('.kunst-knop').forEach((k) => {
    const img = k.querySelector('img');
    const w = werken[Number(k.dataset.kunst)];
    const toon = () => {
      k.hidden = false;
      // Heel klein: een gouden lijstje aan het eind van het vers dat het schilderij uitbeeldt.
      const vers = !naast && w.vers && [...app.querySelectorAll('.tekst .vers[data-v]')].find((s) => inBereik(w.vers, s.dataset.v));
      if (!vers || vers.querySelector('.kunst-teken')) return;
      const t = document.createElement('button');
      t.className = 'kunst-teken';
      t.setAttribute('aria-label', `Schilderij: ${w.titel}`);
      t.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="14" rx="1.5"/><path d="m7 16 3.5-4 2.5 3 2-2 2 3"/></svg>';
      t.addEventListener('click', (e) => {
        e.stopPropagation();
        toonSchilderij(w);
      });
      vers.append(t);
    };
    if (img.complete && img.naturalWidth) toon();
    else img.addEventListener('load', toon, { once: true });
    k.addEventListener('click', () => toonSchilderij(w));
  });
  app.querySelector('[data-knip]')?.addEventListener('click', () => {
    if (heelHoofdstuk.has(sleutel)) heelHoofdstuk.delete(sleutel);
    else heelHoofdstuk.add(sleutel);
    toonLezer(code, nr);
  });
  app.querySelector('[data-overdenk]')?.addEventListener('click', async () => {
    if (await schrijfAantekening({ code, hoofdstuk: nr, info, begin: `${vraag}\n\n` })) opnieuw();
  });

  // Verzen met een aantekening: gouden stippellijn.
  const metNotitie = (v) => notities.some((a) => a.vers && inBereik(v, a.vers));
  app.querySelectorAll('.vers[data-v]').forEach((s) => s.classList.toggle('notitie', metNotitie(s.dataset.v)));

  // Gemarkeerde verzen: een zachte kleur achter de tekst.
  let marks = await markeringen();
  const kleurMarkeringen = () =>
    app.querySelectorAll('.vers[data-v]').forEach((s) => {
      const k = kleurVan(marks, code, nr, s.dataset.v);
      for (const [x] of KLEUREN) s.classList.toggle(`mk-${x}`, k === x);
    });
  kleurMarkeringen();

  // Verzen kiezen: tik op een vers (nog een keer: weer uit). Altijd aaneengesloten, van het eerste tot het laatste.
  const balk = app.querySelector('.keuze-balk');
  let gekozen = [];
  const teken = () => {
    const label = versLabel(gekozen.flatMap((v) => String(v).split('-')));
    const [van, tot = van] = label.split('-').map(Number);
    app.querySelectorAll('.vers[data-v]').forEach((s) => {
      const [a, b = a] = s.dataset.v.split('-').map(Number);
      s.classList.toggle('gekozen', Boolean(label) && b >= van && a <= tot);
    });
    balk.hidden = !label;
    balk.querySelector('.kb-plek').textContent = label ? `${boekNaam(code)} ${nr}:${label}` : '';
    // Weghalen kan alleen als er in de keuze iets gemarkeerd is.
    balk.querySelector('.kb-geen').hidden = !label || !kleurVan(marks, code, nr, label);
    return label;
  };
  app.querySelector('.tekst').addEventListener('click', (e) => {
    const s = e.target.closest('.vers[data-v]');
    if (!s || String(window.getSelection())) return;
    const v = s.dataset.v;
    gekozen = gekozen.includes(v) ? gekozen.filter((x) => x !== v) : [...gekozen, v];
    teken();
  });
  balk.querySelector('.kb-weg').addEventListener('click', () => {
    gekozen = [];
    teken();
  });
  balk.querySelectorAll('[data-kleur]').forEach((k) =>
    k.addEventListener('click', async () => {
      const label = teken();
      if (!label) return;
      marks = await zetMarkering(code, nr, label, k.dataset.kleur || null);
      gekozen = [];
      teken();
      kleurMarkeringen();
    })
  );
  balk.querySelector('.kb-maak').addEventListener('click', async () => {
    const vers = teken();
    if (await schrijfAantekening({ code, hoofdstuk: nr, vers, info })) opnieuw();
  });
  app.querySelector('[data-nieuw]').addEventListener('click', async () => {
    if (await schrijfAantekening({ code, hoofdstuk: nr, vers: '', info })) opnieuw();
  });
  koppelKaarten(app.querySelector('.notities'), notities, info, opnieuw);

  app.querySelectorAll('[data-letter]').forEach((k) =>
    k.addEventListener('click', () => {
      const n = Math.min(LETTER.max, Math.max(LETTER.min, letterGrootte() + 2 * Number(k.dataset.letter)));
      bewaar('letter', n);
      document.documentElement.style.setProperty('--letter', `${n}px`);
      app.querySelector('.aa-maat').textContent = n;
    })
  );
  // Aa: een klein vak met lettergrootte en licht/donker; tik ernaast om te sluiten.
  const aa = app.querySelector('.aa-knop');
  const aaVak = app.querySelector('.aa-vak');
  aa.addEventListener('click', () => {
    aaVak.hidden = !aaVak.hidden;
    aa.setAttribute('aria-expanded', String(!aaVak.hidden));
  });
  aaVak.querySelectorAll('[data-weergave]').forEach((k) =>
    k.addEventListener('click', () => {
      bewaar('weergave', k.dataset.weergave);
      window.bijbelThema?.toepassen();
      aaVak.querySelectorAll('[data-weergave]').forEach((x) => x.setAttribute('aria-pressed', String(x === k)));
    })
  );
  app.querySelector('.vertaling-knop').addEventListener('click', async () => {
    if (!(await kiesVertalingVenster())) return;
    opnieuw();
  });
  // Vegen naar links of rechts bladert (niet tijdens het selecteren van tekst).
  const vak = app.querySelector('.tekst');
  let start = null;
  vak.addEventListener('touchstart', (e) => (start = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null), { passive: true });
  vak.addEventListener(
    'touchend',
    (e) => {
      if (!start || String(window.getSelection())) return;
      const dx = e.changedTouches[0].clientX - start.x;
      const dy = e.changedTouches[0].clientY - start.y;
      start = null;
      if (Math.abs(dx) < 90 || Math.abs(dx) < Math.abs(dy) * 2) return;
      const doel = dx < 0 ? volgende : vorige;
      if (doel) location.hash = naar(doel);
    },
    { passive: true }
  );
}

// --- Overzicht van alle aantekeningen ---
// Groep in de volgorde Datum: Vandaag, Gisteren, Deze week, Eerder deze maand, daarna per maand.
function datumGroep(iso, nu = new Date()) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Zonder datum';
  const dag = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const verschil = Math.round((dag(nu) - dag(d)) / 86400000);
  if (verschil <= 0) return 'Vandaag';
  if (verschil === 1) return 'Gisteren';
  if (verschil < 7) return 'Deze week';
  if (d.getFullYear() === nu.getFullYear() && d.getMonth() === nu.getMonth()) return 'Eerder deze maand';
  return d.toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' });
}

// Eén aantekening in het overzicht: een smalle regel (plaats, datum, begin van de tekst).
// Tik erop en hij klapt open met het vers, de hele tekst en de knoppen.
function aantRij(a, vers) {
  const voorbeeld = zonderOpmaak(a.tekst).replace(/\s+/g, ' ').trim();
  return `
    <article class="notitie-kaart aant-rij" data-id="${veilig(a.id)}">
      <button class="ar-kop" aria-expanded="false">
        <span class="ar-boven"><span class="ar-plek">${veilig(plekVan(a))}</span><span class="ar-datum">${veilig(datumKort(laatst(a)))}</span></span>
        <span class="ar-voorbeeld">${veilig(voorbeeld) || '<i>Leeg</i>'}</span>
      </button>
      <div class="ar-meer" hidden>
        ${vers ? `<p class="nk-vers">${veilig(vers)}</p>` : ''}
        <div class="nk-tekst">${opmaakHtml(a.tekst)}</div>
        <div class="nk-knoppen">
          <a class="ar-lees" href="#/lees/${a.code}/${a.hoofdstuk}">Lees ${veilig(boekNaam(a.code))} ${a.hoofdstuk} ›</a>
          <button class="rond-knop klein-rond" data-deel="${veilig(a.id)}" aria-label="Deel">${DEEL}</button>
          <button class="rond-knop klein-rond" data-wijzig="${veilig(a.id)}" aria-label="Wijzig">${POTLOOD}</button>
          <button class="rond-knop klein-rond" data-verwijder="${veilig(a.id)}" aria-label="Verwijder">${PRULLENBAK}</button>
        </div>
      </div>
    </article>`;
}

async function toonAantekeningen() {
  const info = await bijbelInfo();
  const alle = await aantekeningen();
  const volgorde = lees('aantVolgorde', 'bijbel') === 'nieuwste' ? 'nieuwste' : 'bijbel';
  app.innerHTML = `
    <header class="kop">
      <a class="rond-knop" href="${vorigePagina('#/')}" aria-label="Terug">${PIJL_TERUG}</a>
      <h1>Aantekeningen</h1>
      <div class="kop-rechts"><span class="zacht">${alle.length}</span></div>
    </header>
    ${
      alle.length
        ? `<div class="zoekvak"><input type="search" id="aant-zoek" placeholder="Zoek in je aantekeningen" autocomplete="off" /></div>
           <nav class="schakelaar aant-schakelaar" aria-label="Groeperen">
             <button data-volgorde="bijbel" aria-pressed="${volgorde === 'bijbel'}">Per Bijbelboek</button>
             <button data-volgorde="nieuwste" aria-pressed="${volgorde === 'nieuwste'}">Op datum</button>
           </nav>
           <div class="aant-lijst"></div>
           <p class="zacht leeg" hidden>Niets gevonden.</p>`
        : '<p class="zacht">Nog geen aantekeningen. Tik in de lezer op een vers om er een te schrijven.</p>'
    }`;
  if (!alle.length) return;
  // Het vers zelf uit de vertaling waarin je leest (per hoofdstuk één keer opgehaald).
  const hoofdstukken = new Map();
  for (const a of alle) {
    const k = `${a.code}.${a.hoofdstuk}`;
    if (a.vers && !hoofdstukken.has(k)) hoofdstukken.set(k, info ? await hoofdstuk(a.code, a.hoofdstuk).catch(() => null) : null);
  }
  const versVan = (a) => (a.vers ? versTekst(hoofdstukken.get(`${a.code}.${a.hoofdstuk}`), a.vers) : '');
  const lijst = volgorde === 'nieuwste' ? nieuwsteEerst(alle) : sorteerAantekeningen(alle);
  // In groepen: per Bijbelboek of per periode. Bij veel aantekeningen staan de boeken ingeklapt.
  const groepen = [];
  for (const a of lijst) {
    const naam = volgorde === 'bijbel' ? boekNaam(a.code) : datumGroep(laatst(a));
    if (groepen.at(-1)?.naam !== naam) groepen.push({ naam, items: [] });
    groepen.at(-1).items.push(a);
  }
  const dicht = volgorde === 'bijbel' && alle.length > 12 && groepen.length > 1;
  const vak = app.querySelector('.aant-lijst');
  vak.innerHTML = groepen
    .map(
      (g) => `
    <details class="aant-groep"${dicht ? '' : ' open'}>
      <summary><span>${veilig(g.naam)}</span><small>${g.items.length}</small></summary>
      <div class="ag-rijen">${g.items.map((a) => aantRij(a, versVan(a))).join('')}</div>
    </details>`
    )
    .join('');
  vak.querySelectorAll('.ar-kop').forEach((k) =>
    k.addEventListener('click', () => {
      const open = k.getAttribute('aria-expanded') !== 'true';
      k.setAttribute('aria-expanded', String(open));
      k.nextElementSibling.hidden = !open;
      k.closest('.aant-rij').classList.toggle('open', open);
    })
  );
  koppelKaarten(vak, alle, info, toonAantekeningen);
  app.querySelectorAll('[data-volgorde]').forEach((k) =>
    k.addEventListener('click', () => {
      bewaar('aantVolgorde', k.dataset.volgorde);
      toonAantekeningen();
    })
  );
  const veld = app.querySelector('#aant-zoek');
  veld.addEventListener('input', () => {
    const w = kaal(veld.value.trim());
    let n = 0;
    vak.querySelectorAll('.aant-groep').forEach((g) => {
      let inGroep = 0;
      g.querySelectorAll('.aant-rij').forEach((k) => {
        const raak = !w || kaal(k.textContent).includes(w);
        k.hidden = !raak;
        if (raak) inGroep++;
      });
      g.hidden = inGroep === 0;
      if (w) g.open = true;
      else g.open = !dicht;
      n += inGroep;
    });
    app.querySelector('.leeg').hidden = n > 0;
  });
}

// Pijltjestoetsen (iPad met toetsenbord): bladeren in de lezer.
document.addEventListener('keydown', (e) => {
  if (!location.hash.startsWith('#/lees/') || e.target.closest?.('input, textarea')) return;
  const k = e.key === 'ArrowRight' ? '.blader-volgend' : e.key === 'ArrowLeft' ? '.blader-vorig' : '';
  const a = k && app.querySelector(k);
  if (a) location.hash = a.getAttribute('href');
});

// --- Vertalingen inladen en verwijderen ---
function bestandKnop(tekst, klasse = 'knop') {
  return `<label class="${klasse}">${tekst}<input type="file" class="epub-kies" accept=".epub,application/epub+zip" hidden /></label>`;
}

function koppelInladen(daarna) {
  app.querySelectorAll('.epub-kies').forEach((invoer) =>
    invoer.addEventListener('change', async () => {
      const bestand = invoer.files?.[0];
      invoer.value = '';
      if (!bestand) return;
      const status = app.querySelector('.inlees-status');
      status.hidden = false;
      status.textContent = 'Bijbel inlezen…';
      app.querySelectorAll('.epub-kies').forEach((x) => (x.disabled = true));
      try {
        const uit = await laadBijbel(await bestand.arrayBuffer(), (n, totaal) => {
          status.textContent = `Bijbel inlezen… ${Math.round((n / totaal) * 100)}%`;
        });
        melding(`${uit.titel} staat in de app.`);
        await daarna();
      } catch (fout) {
        status.textContent = `Dat lukte niet: ${fout?.message || 'onbekende fout'} Heeft het bestand misschien kopieerbeveiliging?`;
        app.querySelectorAll('.epub-kies').forEach((x) => (x.disabled = false));
      }
    })
  );
}

function toonWelkom() {
  if (!opBeginscherm()) {
    app.innerHTML = welkom({ versie: __VERSIE__, opBeginscherm: false });
    return;
  }
  app.innerHTML = `
    <div class="welkom">
      ${logo('logo', 96)}
      <h1>Bijbel</h1>
      <p class="payoff">Rustig lezen, met je eigen aantekeningen.</p>
      <section class="kaart">
        <h2>Laad je eerste vertaling in</h2>
        <p>Kies het epub-bestand van je Bijbel, bijvoorbeeld uit Bestanden of iCloud Drive. De tekst blijft op ${DEZE} en gaat nergens heen.</p>
        ${bestandKnop('Kies epub-bestand')}
        <p class="inlees-status zacht" hidden></p>
      </section>
      <p class="versie">Versie ${__VERSIE__}</p>
    </div>`;
  koppelInladen(async () => (location.hash === '#/' ? toonStart() : (location.hash = '#/')));
}

async function toonVertalingen() {
  const [alle, info] = await Promise.all([vertalingen(), bijbelInfo()]);
  const weergave = lees('weergave', 'avond');
  const standaard = alle.some((v) => v.id === lees('standaard')) ? lees('standaard') : info?.id;
  app.innerHTML = `
    <header class="kop">
      <a class="rond-knop" href="${vorigePagina('#/')}" aria-label="Terug">${PIJL_TERUG}</a>
      <h1>Instellingen</h1>
    </header>
    <section class="blok inst">
      <h2>Vertalingen</h2>
      ${alle.length > 1 ? '<p class="zacht klein vt-uitleg">Tik op een vertaling om hem standaard te maken: de app opent daar altijd in. In de lezer kun je even wisselen.</p>' : ''}
      ${
        alle.length
          ? alle
              .map(
                (v) => `
        <div class="vertaling-rij">
          <button class="vertaling-kies${v.id === standaard ? ' aan' : ''}" data-id="${veilig(v.id)}">
            <span class="kaftje">${veilig(v.kort)}</span>
            <span class="vk-tekst"><strong>${veilig(v.titel)}</strong><small>${v.id === standaard ? '<b class="std-label">Standaard</b> · ' : ''}${v.id !== standaard && v.id === info?.id ? 'Je leest hierin · ' : ''}${v.hoofdstukken} hoofdstukken</small></span>
          </button>
          <button class="rond-knop weg" data-weg="${veilig(v.id)}" aria-label="Verwijder ${veilig(v.titel)}">${PRULLENBAK}</button>
        </div>`
              )
              .join('')
          : '<p class="zacht">Nog geen vertaling ingeladen.</p>'
      }
      ${bestandKnop('+ Vertaling toevoegen')}
      <p class="inlees-status zacht" hidden></p>
      <p class="zacht klein">Kies het epub-bestand van een Bijbel. De tekst blijft op ${DEZE}: niet online en niet in een backup.</p>
    </section>
    <section class="blok inst">
      <h2>Leesplan</h2>
      <label class="schakel-rij">
        <span><strong>De Bijbel in twee jaar volgen</strong><small>Elke dag een gedeelte uit het Oude en het Nieuwe Testament, met een kaart op de startpagina.</small></span>
        <input type="checkbox" class="schakel" id="plan-aan"${leesplanAan() ? ' checked' : ''} />
      </label>
    </section>
    <section class="blok inst">
      <h2>Weergave</h2>
      <div class="keuzes" role="group" aria-label="Licht of donker">
        ${WEERGAVEN
          .map(([id, naam]) => `<button data-weergave="${id}" aria-pressed="${weergave === id}">${naam}</button>`)
          .join('')}
      </div>
    </section>
    ${
      BACKUP
        ? `<section class="blok inst">
      <h2>Backup</h2>
      <p class="zacht klein">Je aantekeningen, het leesplan, je statistieken en voorkeuren in één bestand. Bewaar het bijvoorbeeld in iCloud Drive. De Bijbeltekst gaat er niet in.</p>
      <div class="backup-knoppen">
        <button class="knop" id="maak-backup">Maak backup</button>
        <label class="knop omlijnd${backupVandaag() ? '' : ' uit'}">Zet backup terug<input type="file" class="terug-kies" data-soort="eigen" accept=".json,application/json" hidden${backupVandaag() ? '' : ' disabled'} /></label>
      </div>
      <p class="zacht klein">${backupDatum()}</p>
      ${backupVandaag() ? '' : '<p class="klein waarschuw">Maak eerst een backup van deze app. Daarna kun je terugzetten.</p>'}
    </section>`
        : ''
    }
    <section class="blok inst">
      <h2>Notitie</h2>
      <div id="koppeling"></div>
    </section>
    <section class="blok inst">
      <h2>iPad en iPhone gelijk</h2>
      <label class="schakel-rij">
        <span><strong>Houd mijn apparaten gelijk</strong><small>Aantekeningen, markeringen, leesplan en statistieken. Versleuteld, met dezelfde inlog als Notitie.</small></span>
        <input type="checkbox" class="schakel" id="gelijk-aan" />
      </label>
      <p class="zacht klein" id="gelijk-stand" role="status"></p>
    </section>
    <section class="blok inst">
      <h2>Uitleg</h2>
      <a class="knop omlijnd" href="#/uitleg">Bekijk de uitleg opnieuw</a>
    </section>
    <p class="versie">Versie ${__VERSIE__}</p>`;
  if (BACKUP) koppelBackup();
  koppeling.toon(app.querySelector('#koppeling'), { aan: 'knop', los: 'knop omlijnd' });
  app.querySelector('#gelijk-aan').addEventListener('change', zetGelijk);
  app.querySelector('#plan-aan').addEventListener('change', (ev) => {
    bewaar('leesplanAan', ev.currentTarget.checked);
    melding(ev.currentTarget.checked ? 'Het leesplan staat op de startpagina.' : 'Het leesplan staat uit. Je voortgang blijft bewaard.');
  });
  app.querySelectorAll('.vertaling-kies').forEach((k) =>
    k.addEventListener('click', () => {
      kiesVertaling(k.dataset.id);
      bewaar('standaard', k.dataset.id);
      toonVertalingen();
    })
  );
  app.querySelectorAll('[data-weg]').forEach((k) =>
    k.addEventListener('click', async () => {
      const v = alle.find((x) => x.id === k.dataset.weg);
      if (!v || !confirm(`${v.titel} van ${DEZE} verwijderen? Je kunt hem later opnieuw inladen.`)) return;
      await verwijderBijbel(v.id);
      melding(`${v.kort} is verwijderd.`);
      toonVertalingen();
    })
  );
  app.querySelectorAll('[data-weergave]').forEach((k) =>
    k.addEventListener('click', () => {
      bewaar('weergave', k.dataset.weergave);
      window.bijbelThema?.toepassen();
      app.querySelectorAll('[data-weergave]').forEach((x) => x.setAttribute('aria-pressed', String(x === k)));
    })
  );
  koppelInladen(toonVertalingen);
}

// --- Uitleg: rondleiding bij de eerste keer openen, met de belangrijkste keuzes ---
// Boven elk scherm een rustig beeld: een groene tegel met een gouden teken.
const lijn = (d) => `<svg viewBox="0 0 48 48"><path d="${d}"/></svg>`;
const UITLEG_BEELD = [
  logo('', 96),
  lijn('M24 13c-4-3-10-4-16-3v25c6-1 12 0 16 3 4-3 10-4 16-3V10c-6-1-12 0-16 3zM24 13v25'),
  lijn('M12 36l4-1 19-19a3 3 0 0 0-4-4L12 31zM29 14l4 4M12 40h24'),
  lijn('M8 12h13v26H8zM27 12h13v26H27zM11 18h7M11 23h7M11 28h5M30 18h7M30 23h7M30 28h5'),
  lijn('M24 6a18 18 0 1 1-18 18M24 6v3M17 24l5 5 10-11'),
  lijn('M28 8a14 14 0 1 0 12 20A16 16 0 0 1 28 8zM36 8v4M34 10h4M40 16v3M38.5 17.5h3'),
];
async function toonUitleg(stap = 0) {
  const [alle, info] = await Promise.all([vertalingen(), bijbelInfo()]);
  const standaard = alle.some((v) => v.id === lees('standaard')) ? lees('standaard') : info?.id;
  const weergave = lees('weergave', 'avond');
  const schermen = [
    {
      titel: 'Welkom in Bijbel',
      tekst: `<p>Een rustige plek om de Bijbel te lezen, met je eigen aantekeningen. Alles blijft op ${DEZE}. Alleen als je zelf koppelt met Notitie, gaan je aantekeningen versleuteld daarheen. In Instellingen kun je ook je iPad en iPhone gelijk houden.</p>
        <p>In een paar schermen zie je hoe het werkt, en kies je meteen hoe je wilt lezen. Je kunt alles later veranderen in Instellingen (het tandwiel rechtsboven).</p>`,
    },
    {
      titel: 'Lezen',
      tekst: `<ul class="ul-lijst">
        <li><b>Kies een boek</b> op de startpagina en daarna een hoofdstuk. Met <b>Verder lezen</b> ga je terug naar waar je was.</li>
        <li><b>Bladeren</b>: veeg naar links of rechts, of gebruik Vorig en Volgend onderaan.</li>
        <li><b>Zoeken</b>: tik op het vergrootglas en typ bijvoorbeeld <i>jes 58</i> of <i>psalm 23</i>.</li>
        <li><b>Aa</b> in de lezer: letters groter of kleiner, en licht of donker.</li>
        <li>Met het <b>pijltje</b> linksboven ga je een stap terug.</li></ul>`,
    },
    {
      titel: 'Aantekeningen',
      tekst: `<ul class="ul-lijst">
        <li><b>Tik op een vers</b> (of op een paar verzen achter elkaar) en kies <b>+ Aantekening</b>. Je schrijft zoals in Notities.</li>
        <li>Verzen met een aantekening krijgen een gouden stippellijn.</li>
        <li>Alle aantekeningen staan bij het <b>notitie-icoon</b> rechtsboven op de startpagina: zoeken, wijzigen en verwijderen.</li></ul>`,
    },
    {
      titel: 'Vertalingen',
      tekst: `<p>In de lezer wissel je met de knop rechtsboven van vertaling. Vink er twee of drie aan, dan lees je ze <b>naast elkaar</b>, vers voor vers.</p>
        ${
          alle.length > 1
            ? `<p class="ul-vraag">Welke vertaling wil je standaard? De app opent daar altijd in.</p>
          <div class="ul-keuzes">${alle
            .map((v) => `<button class="vertaling-kies${v.id === standaard ? ' aan' : ''}" data-std="${veilig(v.id)}"><span class="kaftje">${veilig(v.kort)}</span><span class="vk-tekst"><strong>${veilig(v.titel)}</strong></span></button>`)
            .join('')}</div>`
            : `<p>Je hebt nu één vertaling: <b>${veilig(info?.titel ?? '')}</b>. Meer toevoegen kan in Instellingen; daar kies je ook welke standaard is.</p>`
        }`,
    },
    {
      titel: 'Leesplan',
      tekst: `<p><b>De Bijbel in twee jaar</b>: elke dag een gedeelte uit het Oude en het Nieuwe Testament. Op de startpagina staat dan een kaart met het gedeelte van vandaag, met de Bijbelpodcast om te luisteren; na het lezen of luisteren vink je het af. Bij het leesplan horen ook je statistieken: wanneer en hoeveel je leest.</p>
        <label class="schakel-rij ul-schakel">
          <span><strong>Ik doe mee met het leesplan</strong><small>Uitzetten mag altijd: je voortgang blijft bewaard.</small></span>
          <input type="checkbox" class="schakel" id="ul-plan"${leesplanAan() ? ' checked' : ''} />
        </label>`,
    },
    {
      titel: 'Licht of donker',
      tekst: `<p>Hoe wil je de app zien? 's Avonds donker is rustig voor de ogen: overdag licht, vanaf acht uur 's avonds donker.</p>
        <div class="keuzes ul-weergave" role="group" aria-label="Licht of donker">${WEERGAVEN.map(([id, naam]) => `<button data-weergave="${id}" aria-pressed="${weergave === id}">${naam}</button>`).join('')}</div>
        <p class="ul-noot"><b>Backup.</b> Maak af en toe een backup in Instellingen: je aantekeningen, leesplan en statistieken in één bestand, bijvoorbeeld in iCloud Drive.</p>`,
    },
  ];
  const n = schermen.length;
  stap = Math.max(0, Math.min(n - 1, stap));
  const s = schermen[stap];
  const laatste = stap === n - 1;
  app.innerHTML = `
    <div class="uitleg${toonUitleg.vorige === undefined ? '' : stap < toonUitleg.vorige ? ' ul-terugwaarts' : ' ul-vooruit'}">
      <div class="ul-boven">
        <span class="ul-stippen" aria-label="Scherm ${stap + 1} van ${n}">${schermen.map((_, i) => `<i${i === stap ? ' class="aan"' : ''}></i>`).join('')}</span>
        ${laatste ? '' : '<button class="ul-over" id="ul-klaar-boven">Overslaan</button>'}
      </div>
      <div class="ul-beeld ul-beeld-${stap}" aria-hidden="true">${UITLEG_BEELD[stap] ?? ''}</div>
      <h1>${s.titel}</h1>
      <div class="ul-tekst">${s.tekst}</div>
      <div class="ul-knoppen">
        ${stap > 0 ? '<button class="knop omlijnd" id="ul-terug">Terug</button>' : '<span></span>'}
        <button class="knop" id="ul-verder">${laatste ? 'Begin met lezen' : 'Volgende'}</button>
      </div>
    </div>`;
  toonUitleg.vorige = stap;
  window.scrollTo(0, 0);
  const klaar = () => {
    toonUitleg.vorige = undefined;
    bewaar('uitlegGezien', true);
    location.hash = '#/';
  };
  app.querySelector('#ul-verder').addEventListener('click', () => (laatste ? klaar() : toonUitleg(stap + 1)));
  app.querySelector('#ul-terug')?.addEventListener('click', () => toonUitleg(stap - 1));
  app.querySelector('#ul-klaar-boven')?.addEventListener('click', klaar);
  app.querySelectorAll('[data-std]').forEach((k) =>
    k.addEventListener('click', () => {
      kiesVertaling(k.dataset.std);
      bewaar('standaard', k.dataset.std);
      toonUitleg(stap);
    })
  );
  app.querySelector('#ul-plan')?.addEventListener('change', (ev) => bewaar('leesplanAan', ev.currentTarget.checked));
  app.querySelectorAll('.ul-weergave [data-weergave]').forEach((k) =>
    k.addEventListener('click', () => {
      bewaar('weergave', k.dataset.weergave);
      window.bijbelThema?.toepassen();
      app.querySelectorAll('.ul-weergave [data-weergave]').forEach((x) => x.setAttribute('aria-pressed', String(x === k)));
    })
  );
}

// Een backup maken en via het deelmenu bewaren. Geeft true als het lukte.
async function deelBackup() {
  const { naam, tekst } = await maakBackup();
  const bestand = new File([tekst], naam, { type: 'application/json' });
  try {
    if (navigator.canShare?.({ files: [bestand] })) {
      await navigator.share({ files: [bestand], title: naam });
    } else {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(bestand);
      a.download = naam;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);
    }
  } catch (fout) {
    melding(fout?.name === 'AbortError' ? 'Geen backup gemaakt.' : `Dat lukte niet: ${fout?.message || 'onbekende fout'}`);
    return false;
  }
  bewaar('laatsteBackup', new Date().toISOString());
  melding('Backup gemaakt.');
  return true;
}

// Op de startpagina: één keer per maand de vraag of je een backup wilt maken, als je laatste backup
// een maand of langer geleden is (of er nog nooit een was) en er iets te bewaren valt.
// De vraag staat er de hele dag waarop hij voor het eerst verschijnt (tot je 'Later' kiest), daarna pas weer na een maand.
const MAAND = 30 * 864e5;
async function backupHerinnering() {
  if (!BACKUP) return '';
  const nu = Date.now();
  const op = lees('laatsteBackup');
  const dagen = op ? Math.floor((nu - new Date(op)) / 864e5) : null;
  if (op && nu - new Date(op) < MAAND) return '';
  const n = (await aantekeningen()).length;
  const m = Object.values(await markeringen()).filter((x) => x?.k).length;
  if (!n && !m) return '';
  const g = lees('backupGevraagd');
  if (g && nu - new Date(g.op) < MAAND) {
    if (g.dicht || vandaagIso(new Date(g.op)) !== vandaagIso()) return '';
  } else bewaar('backupGevraagd', { op: new Date(nu).toISOString(), dicht: false });
  const tekst = dagen === null
    ? `Nog geen backup van je ${n ? `${n} ${n === 1 ? 'aantekening' : 'aantekeningen'}` : 'markeringen'}.`
    : `Je laatste backup is ${dagen < 60 ? `${Math.round(dagen / 7)} weken` : `${Math.round(dagen / 30)} maanden`} geleden.`;
  return `<div class="bh-plek"><div class="backup-herinnering"><span>${tekst}</span><button class="bh-later">Later</button><button class="bh-maak">Maak backup</button></div></div>`;
}

// --- Backup: maken via het deelmenu, terugzetten door samen te voegen ---
function backupDatum() {
  const op = lees('laatsteBackup');
  if (!op) return `Nog geen backup gemaakt op ${DEZE}.`;
  const d = new Date(op);
  return `Laatste backup: ${d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' })}, ${d.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}.`;
}

function koppelBackup() {
  app.querySelector('#maak-backup').addEventListener('click', async () => {
    if (await deelBackup()) toonVertalingen();
  });
  app.querySelectorAll('.terug-kies').forEach((invoer) =>
    invoer.addEventListener('change', async () => {
      const bestand = invoer.files?.[0];
      invoer.value = '';
      if (!bestand) return;
      const datum = (iso) => (iso ? ` van ${new Date(iso).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' })}` : '');
      try {
        const tekst = await bestand.text();
        const b = leesBackup(tekst);
        if (!confirm(`Backup${datum(b.gemaakt)} terugzetten? Er staan ${b.aantekeningen.length} aantekeningen in.\n\nWat nu op ${DEZE} staat blijft staan: aantekeningen uit de backup komen erbij, bij dezelfde aantekening blijft de nieuwste. Gelezen dagen van het leesplan en je statistieken komen erbij. Je voorkeuren worden die uit de backup.`)) return;
        const { erbij, totaal } = await zetBackupTerug(b);
        window.bijbelThema?.toepassen();
        melding(`Teruggezet: ${erbij} aantekening${erbij === 1 ? '' : 'en'} erbij, nu ${totaal} in totaal.`);
        toonVertalingen();
      } catch (fout) {
        melding(fout?.message || 'Dat lukte niet.');
      }
    })
  );
}

// Terugzetten en ophalen wijzigen je gegevens: dat kan pas als je vandaag een backup maakte.
function backupVandaag() {
  const op = lees('laatsteBackup');
  return Boolean(op) && vandaagIso(new Date(op)) === vandaagIso();
}

// --- Leesplan: De Bijbel in twee jaar ---
// Een link naar een gedeelte opent het eerste hoofdstuk; bij een bereik ('Handelingen 8: 26-40')
// springt de lezer naar het eerste vers.
let springVers = null;
document.addEventListener('click', (ev) => {
  const a = ev.target.closest('a[data-vers]');
  if (a) springVers = a.dataset.vers || null;
});
function gedeelteLink(gedeelte, telling) {
  const s = stukken(gedeelte, telling)[0];
  if (!s) return { href: '#/', vers: '' };
  return { href: `#/lees/${s.code}/${s.hoofdstuk}`, vers: s.verzen ? s.verzen.split('-')[0] : '' };
}
function gaNaarGedeelte(gedeelte, telling) {
  const { href, vers } = gedeelteLink(gedeelte, telling);
  springVers = vers || null;
  location.hash = href;
}
const gedeelteA = (gedeelte, telling, inhoud, klas = '') => {
  const { href, vers } = gedeelteLink(gedeelte, telling);
  return `<a class="${klas}" href="${href}" data-vers="${veilig(vers)}">${inhoud}</a>`;
};

// Hoeveel woorden een gedeelte telt in de vertaling waarin je leest (voor 'ongeveer N bladzijden').
async function woordenVan(gedeelte, telling) {
  let n = 0;
  for (const st of stukken(gedeelte, telling)) n += telWoorden(await hoofdstuk(st.code, st.hoofdstuk).catch(() => null), st.verzen || '');
  return n;
}

// Leesmoment: blijf je minstens twintig seconden bij een hoofdstuk, dan onthoudt de app wanneer.
let momentKlok = null;
function onthoudMoment(code, hoofdstuk, vertaling) {
  clearTimeout(momentKlok);
  const hier = location.hash;
  const op = new Date().toISOString();
  momentKlok = setTimeout(() => {
    if (location.hash === hier && document.visibilityState === 'visible') bewaarMoment({ op, code, hoofdstuk, vertaling }).catch(() => {});
  }, 20000);
}

// In de lezer: hoort dit hoofdstuk bij de dag van nu (of de volgende)?
async function planInLezer(code, nr, telling) {
  if (!leesplanAan()) return null;
  const [rooster, v] = await Promise.all([haalRooster(), planVoortgang()]);
  if (!rooster) return null;
  const nu = huidigeDag(rooster, v);
  for (const d of [...new Set([nu.dag, nu.volgende])].filter(Boolean)) {
    const e = rooster[d - 1];
    const p = inPlan(e, code, nr, telling);
    if (p) return { e, p, v };
  }
  return null;
}
function planEindHtml({ e, p, v }, telling) {
  // Bestaat het gedeelte uit meer hoofdstukken (bijvoorbeeld Genesis 13, 14), dan onder elk hoofdstuk
  // behalve het laatste een knop naar het volgende; de knop Gelezen staat onder het laatste.
  if (!p.laatste) {
    const s = stukken(e[p.soort], telling);
    const i = s.findIndex((x) => x.code === p.stuk.code && x.hoofdstuk === p.stuk.hoofdstuk);
    const n = s[i + 1];
    if (!n) return '';
    return `<section class="plan-eind"><small>Leesplan · Dag ${e.d} · ${LABEL[p.soort]}</small>
      <a class="knop" href="#/lees/${n.code}/${n.hoofdstuk}" data-vers="${n.verzen ? n.verzen.split('-')[0] : ''}">Verder met ${veilig(boekNaam(n.code))} ${n.hoofdstuk} ›</a></section>`;
  }
  const ander = delenVan(e).find((k) => k !== p.soort && !deelGelezen(v, e.d, k));
  if (deelGelezen(v, e.d, p.soort)) {
    return `<section class="plan-eind"><small>Leesplan · Dag ${e.d}</small><p>✓ ${LABEL[p.soort]} gelezen</p>
      ${ander ? gedeelteA(e[ander], telling, `Verder met ${veilig(e[ander])} ›`, 'knop') : ''}</section>`;
  }
  return `<section class="plan-eind"><small>Leesplan · Dag ${e.d} · ${LABEL[p.soort]}</small>
    <button class="knop" data-plan-af>${ander ? `Gelezen, verder met ${veilig(e[ander])}` : `Voltooi dag ${e.d}`}</button></section>`;
}

// Pagina Leesplan (vormgeving uit Uitgelezen): cijfers, de twee jaar in 24 maanden, en per maand de dagen
// met een rondje om af te vinken. 'Ik ben bij dag …' staat onderaan.
const MAANDEN = 24;
const maandVan = (d) => Math.min(MAANDEN - 1, Math.floor(((d - 1) * MAANDEN) / DAGEN));
const maandGrenzen = (m) => ({ van: Math.floor((m * DAGEN) / MAANDEN) + 1, tot: Math.floor(((m + 1) * DAGEN) / MAANDEN) });
async function toonLeesplan() {
  const info = await bijbelInfo();
  const [rooster, v] = await Promise.all([haalRooster(), planVoortgang()]);
  if (!rooster) {
    app.innerHTML = `<header class="kop"><a class="rond-knop" href="${vorigePagina('#/')}" aria-label="Terug">${PIJL_TERUG}</a><h1>Leesplan</h1></header><p class="zacht">Het leesplan kon niet worden geladen. Probeer het later opnieuw.</p>`;
    return;
  }
  const t = info?.telling;
  const nu = huidigeDag(rooster, v);
  const klaar = telKlaar(rooster, v);
  const procent = Math.round((klaar / DAGEN) * 1000) / 10;
  const binnen = toonLeesplan.blok == null;
  const maand = Math.min(MAANDEN - 1, Math.max(0, toonLeesplan.blok ?? maandVan(nu.dag)));
  toonLeesplan.blok = maand;
  const { van, tot } = maandGrenzen(maand);
  let raster = '';
  for (let m = 0; m < MAANDEN; m++) {
    if (m % 12 === 0) raster += `${m ? '</div>' : ''}<span class="lp-jaar">Jaar ${m / 12 + 1}</span><div class="lp-raster">`;
    const g = maandGrenzen(m);
    const dagen = rooster.slice(g.van - 1, g.tot);
    const af = dagen.filter((e) => dagKlaar(v, e)).length;
    raster += `<button class="lp-blok${m === maand ? ' gekozen' : ''}${m === maandVan(nu.dag) ? ' nu' : ''}${af === dagen.length ? ' vol' : ''}" data-maand="${m}" aria-label="Maand ${m + 1}, dag ${g.van} tot ${g.tot}"><span>${m + 1}</span><i style="height:${Math.round((af / dagen.length) * 100)}%"></i></button>`;
  }
  raster += '</div>';
  const rij = (e) => {
    const af = dagKlaar(v, e);
    const half = !af && delenVan(e).some((k) => deelGelezen(v, e.d, k));
    const isNu = e.d === nu.dag;
    return `<div class="lp-dag${af ? ' klaar' : half ? ' half' : ''}${isNu ? ' vandaag' : ''}" id="lp-${e.d}">
      <button class="lp-vink" data-dag="${e.d}" aria-pressed="${af}" aria-label="Dag ${e.d} ${af ? 'gelezen' : 'nog niet gelezen'}">${af ? '✓' : half ? '½' : ''}</button>
      <div class="lp-open">
        <span class="lp-datum">Dag ${e.d}${isNu ? (nu.klaar ? ' · vandaag gelezen' : ' · nu aan de beurt') : ''}</span>
        <span class="lp-delen">${delenVan(e).map((k) => gedeelteA(e[k], t, veilig(e[k]))).join(' · ')}</span>
      </div>
    </div>`;
  };
  app.innerHTML = `
    <header class="kop">
      <a class="rond-knop" href="${vorigePagina('#/')}" aria-label="Terug">${PIJL_TERUG}</a>
      <h1>Leesplan</h1>
    </header>
    <section class="lp-pagina">
      <p class="zacht lp-intro">De Bijbel in twee jaar: ${DAGEN} dagen, elke dag een gedeelte uit het Oude en het Nieuwe Testament. Je leest in je eigen tempo; mis je een dag, dan ga je gewoon verder waar je was.</p>
      <div class="lp-tegels">
        <div class="lp-tegel donker"><strong>${klaar}</strong><span>van ${DAGEN} gelezen</span></div>
        <div class="lp-tegel goud"><strong>${procent.toLocaleString('nl-NL')}<small>%</small></strong><span>van de Bijbel</span></div>
        <div class="lp-tegel"><strong>${DAGEN - klaar}</strong><span>dagen te gaan</span></div>
      </div>
      <a class="st-link" href="#/statistieken"><span>Statistieken</span><small>wat, hoeveel en wanneer je las</small><b aria-hidden="true">›</b></a>
      <h3 class="lp-kopje">Per maand</h3>
      ${raster}
      <div class="lp-blokkop">
        <button class="lp-pijl" data-stap="-1" aria-label="Vorige maand"${maand === 0 ? ' disabled' : ''}>‹</button>
        <h3>Maand ${maand + 1}<small>Dag ${van} – ${tot}</small></h3>
        <button class="lp-pijl" data-stap="1" aria-label="Volgende maand"${maand === MAANDEN - 1 ? ' disabled' : ''}>›</button>
      </div>
      ${maand !== maandVan(nu.dag) ? `<button class="link-knop lp-naar-nu">Terug naar dag ${nu.dag}</button>` : ''}
      <div class="lp-lijst">${rooster.slice(van - 1, tot).map(rij).join('')}</div>
      <form class="plan-zet"><label for="plan-dag">Ik ben bij dag</label><input id="plan-dag" type="number" inputmode="numeric" min="1" max="${DAGEN}" value="${nu.klaar && nu.volgende ? nu.volgende : nu.dag}" /><button class="knop omlijnd">Zet</button></form>
      <p class="zacht klein">Begin je midden in het plan, of las je eerder al? Vul de dag in waar je nu bent: de dagen ervoor tellen dan als gelezen.</p>
    </section>`;
  const kies = (m) => {
    toonLeesplan.blok = Math.max(0, Math.min(MAANDEN - 1, m));
    toonLeesplan().then(() => app.querySelector('.lp-blokkop')?.scrollIntoView({ block: 'start', behavior: 'smooth' }));
  };
  app.querySelectorAll('[data-maand]').forEach((k) => k.addEventListener('click', () => kies(Number(k.dataset.maand))));
  app.querySelectorAll('[data-stap]').forEach((k) => k.addEventListener('click', () => kies(maand + Number(k.dataset.stap))));
  app.querySelector('.lp-naar-nu')?.addEventListener('click', () => kies(maandVan(nu.dag)));
  if (binnen && nu.dag - van > 3) requestAnimationFrame(() => document.getElementById(`lp-${nu.dag}`)?.scrollIntoView({ block: 'center' }));
  app.querySelectorAll('.lp-vink').forEach((k) =>
    k.addEventListener('click', async () => {
      const e = rooster[Number(k.dataset.dag) - 1];
      const aan = !dagKlaar(await planVoortgang(), e);
      await markeer(e.d, delenVan(e), aan);
      await registreer(e.d, delenVan(e), { aan, hoe: 'elders' }).catch(() => {});
      const y = window.scrollY;
      await toonLeesplan();
      window.scrollTo(0, y);
    })
  );
  app.querySelector('.plan-zet').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const n = Number(app.querySelector('#plan-dag').value);
    if (!Number.isInteger(n) || n < 1 || n > DAGEN) return melding(`Kies een dag van 1 tot ${DAGEN}.`);
    if (!confirm(n === 1 ? 'Alle dagen worden weer ongelezen. Doorgaan?' : `Dag 1 tot en met ${n - 1} worden gelezen, dag ${n} en verder nog niet. Doorgaan?`)) return;
    await zetDag(n);
    toonLeesplan.blok = maandVan(n);
    melding(`Je bent bij dag ${n}.`);
    toonLeesplan();
  });
}

// --- Statistieken: het leesplan (zoals in Uitgelezen) en wanneer je leest ---
const DAGDEEL_NAAM = { ochtend: 'Ochtend', middag: 'Middag', avond: 'Avond', nacht: 'Nacht' };
const DAGDEEL_ZIN = { ochtend: "Je leest het vaakst 's ochtends", middag: "Je leest het vaakst 's middags", avond: "Je leest het vaakst 's avonds", nacht: "Je leest het vaakst 's nachts" };
const getal = (n) => Number(n || 0).toLocaleString('nl-NL');
const dagMaand = (iso) => new Date(`${String(iso).slice(0, 10)}T12:00:00`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' });
async function toonStatistieken() {
  const [rooster, v, st, momenten, alleAant] = await Promise.all([haalRooster(), planVoortgang(), statistiek(), leesmomenten(), aantekeningen()]);
  const plan = rooster && Object.keys(v).length ? berekenStatistiek({ rooster, voortgang: v, stats: st, aantekeningen: alleAant }) : null;
  // Wanneer: je leesmomenten in de app, aangevuld met de tijd waarop je leesplandagen afvinkte (ook uit Uitgelezen).
  const tijden = [...momenten.map((m) => m.op), ...Object.values(st.gedeelten).map((g) => g.tijd).filter(Boolean)];
  const uren = perUur(tijden.map((op) => ({ op })));
  const max = Math.max(1, ...uren);
  const delen = { ochtend: 0, middag: 0, avond: 0, nacht: 0 };
  for (const t of tijden) delen[dagdeelVan(t)]++;
  const vaakst = Object.entries(delen).sort((a, b) => b[1] - a[1])[0];
  const hoogste = uren.indexOf(Math.max(...uren));
  const staven = uren
    .map((n, u) => `<div class="st-uur" title="${u}:00 – ${u + 1}:00 · ${n}×" aria-label="${u} uur: ${n} keer"><i style="height:${n ? Math.max(6, Math.round((n / max) * 100)) : 0}%"></i>${u === hoogste && n ? `<b>${n}×</b>` : ''}</div>`)
    .join('');
  // Laatste momenten, per dag.
  const perDag = new Map();
  for (const m of [...momenten].reverse().slice(0, 60)) {
    const dag = vandaagIso(new Date(m.op));
    if (!perDag.has(dag)) perDag.set(dag, []);
    perDag.get(dag).push(m);
  }
  const tijd = (iso) => new Date(iso).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
  const dagNaam = (iso) => {
    const d = new Date(`${iso}T12:00:00`);
    const vandaag = vandaagIso();
    if (iso === vandaag) return 'Vandaag';
    if (iso === vandaagIso(new Date(Date.now() - 864e5))) return 'Gisteren';
    const t = d.toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' });
    return t.charAt(0).toUpperCase() + t.slice(1);
  };
  const p = plan?.langstePauze;
  const regels = plan
    ? [
        ['Gelezen', plan.bladzijden ? `ongeveer ${getal(plan.bladzijden)} ${plan.bladzijden === 1 ? 'bladzijde' : 'bladzijden'}` : '—', plan.woorden ? `${getal(plan.woorden)} woorden` : 'telt zodra je in de app een gedeelte voltooit'],
        ['Zo gedaan', [['gelezen', 'in de app'], ['elders', 'ergens anders'], ['geluisterd', 'geluisterd'], ['onbekend', 'van vóór de statistieken']].filter(([k]) => plan.hoe[k]).map(([k, w]) => `${plan.hoe[k]} ${w}`).join(' · ') || '—', 'gedeelten van het leesplan'],
        ...(plan.minuten ? [['Geluisterd', `${getal(plan.minuten)} minuten`, 'de Bijbelpodcast (BasisBijbel)']] : []),
        ['Vertalingen', Object.entries(plan.vertalingen).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${veilig(k)} ${n}×`).join(' · ') || '—', ''],
        ['Leesdagen', plan.start ? `${plan.leesdagen} van ${plan.periodeDagen}` : '—', plan.start ? `sinds ${dagMaand(plan.start)}` : ''],
        ['Even niet gelezen', plan.zonderLezen ? `${plan.zonderLezen} ${plan.zonderLezen === 1 ? 'dag' : 'dagen'}` : 'geen dag', p ? `langste pauze ${p.dagen} ${p.dagen === 1 ? 'dag' : 'dagen'} (${p.van === p.tot ? dagMaand(p.van) : `${dagMaand(p.van)} – ${dagMaand(p.tot)}`})` : ''],
        ['Tempo', plan.perWeek ? `${getal(plan.perWeek)} dagen per week` : '—', plan.klaarOp ? `zo ben je rond ${new Date(`${plan.klaarOp}T12:00:00`).toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' })} klaar` : ''],
        ['Bijbelboeken uit', plan.boekenUit.length ? plan.boekenUit.map((b) => veilig(b.naam)).join(', ') : 'nog geen', ''],
        ['Aantekeningen', String(plan.aantekeningen), ''],
      ]
    : [];
  app.innerHTML = `
    <header class="kop">
      <button class="rond-knop terug-knop" aria-label="Terug">${PIJL_TERUG}</button>
      <h1>Statistieken</h1>
    </header>
    <section class="st-pagina">
      ${
        plan
          ? `<div class="lp-tegels">
              <div class="lp-tegel donker"><strong>${plan.totaalDagen}</strong><span>van ${DAGEN} dagen</span></div>
              <div class="lp-tegel goud"><strong>${getal(plan.bladzijden)}</strong><span>bladzijden</span></div>
              <div class="lp-tegel"><strong>${plan.leesdagen}</strong><span>leesdagen</span></div>
            </div>
            <h3 class="lp-kopje">Het leesplan</h3>
            <dl class="st-lijst">${regels.map(([k, w, z]) => `<div><dt>${k}</dt><dd>${w}${z ? `<small>${z}</small>` : ''}</dd></div>`).join('')}</dl>`
          : ''
      }
      <h3 class="lp-kopje">Wanneer je leest</h3>
      ${
        tijden.length
          ? `<div class="st-delen">${Object.entries(delen).map(([k, n]) => `<div class="st-deel${vaakst[0] === k && n ? ' vaakst' : ''}"><strong>${n}</strong><span>${DAGDEEL_NAAM[k]}</span></div>`).join('')}</div>
             <div class="st-uren" role="img" aria-label="Hoe vaak je las per uur van de dag">${staven}</div>
             <div class="st-as"><span>0:00</span><span>6:00</span><span>12:00</span><span>18:00</span><span>24:00</span></div>
             ${vaakst[1] ? `<p class="zacht klein st-zin">${DAGDEEL_ZIN[vaakst[0]]}, het meest tussen ${hoogste}:00 en ${hoogste + 1}:00.</p>` : ''}`
          : '<p class="zacht">Zodra je leest, zie je hier op welke momenten van de dag. Een hoofdstuk telt als je er minstens twintig seconden bij blijft.</p>'
      }
      ${
        perDag.size
          ? `<h3 class="lp-kopje">Laatst gelezen</h3>
             <div class="st-momenten">${[...perDag]
               .map(
                 ([dag, lijst], i) => `<div class="st-dag"${i >= 7 ? ' hidden' : ''}><h4>${veilig(dagNaam(dag))}</h4>${lijst
                   .map((m) => `<a class="st-moment" href="#/lees/${m.code}/${m.hoofdstuk}"><time>${tijd(m.op)}</time><span>${veilig(boekNaam(m.code))} ${m.hoofdstuk}</span>${m.vertaling ? `<small>${veilig(m.vertaling)}</small>` : ''}</a>`)
                   .join('')}</div>`
               )
               .join('')}</div>
             ${perDag.size > 7 ? '<button class="link-knop st-meer">Toon meer dagen</button>' : ''}`
          : ''
      }
    </section>`;
  app.querySelector('.st-meer')?.addEventListener('click', (ev) => {
    app.querySelectorAll('.st-dag[hidden]').forEach((d) => (d.hidden = false));
    ev.currentTarget.remove();
  });
  app.querySelector('.terug-knop').addEventListener('click', () => (location.hash = vorigePagina('#/')));
}

// Kaart op de startpagina (zoals in Uitgelezen): kleur van het moment van de dag, ring met je voortgang,
// de twee gedeelten van vandaag, en afvinken als je ergens anders hebt gelezen.
function dagdeel(uur = new Date().getHours()) {
  if (uur >= 5 && uur < 11) return 'ochtend';
  if (uur >= 11 && uur < 17) return 'middag';
  if (uur >= 17 && uur < 22) return 'avond';
  return 'nacht';
}
const BOEK_ICOON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6.5C10 5 7 4.5 3 5v13c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5Z"/><path d="M12 6.5v13"/></svg>';
async function planKaart(info) {
  if (!leesplanAan()) return '';
  const [rooster, v] = await Promise.all([haalRooster(), planVoortgang()]);
  if (!rooster) return '';
  const nu = huidigeDag(rooster, v);
  const e = rooster[nu.dag - 1];
  if (!e) return '';
  const t = info?.telling;
  const klaar = telKlaar(rooster, v);
  const omtrek = 2 * Math.PI * 24;
  const deel = Math.max(0.015, klaar / DAGEN);
  const status = nu.klaar ? `Dag ${e.d} gelezen` : `Dag ${e.d} van ${DAGEN}`;
  const gedeelte = (k, x = e) => {
    const af = deelGelezen(v, x.d, k);
    return gedeelteA(
      x[k],
      t,
      `<span class="bk-rij"><span class="bk-soort">${LABEL[k]}</span><span class="bk-lees" aria-hidden="true">${af ? '✓' : '›'}</span></span>
       <strong>${veilig(e[k]).replace(/(\d+:\s*\d+(?:-\d+)?)/g, '<span class="heel">$1</span>')}</strong>`,
      `bk-gedeelte${af ? ' gelezen' : ''}`
    );
  };
  return `
    <section class="bijbel-kaart ${dagdeel()}${nu.klaar ? ' voltooid' : ''}" data-dag="${e.d}">
      <span class="bk-watermerk">${BOEK_ICOON}</span>
      <div class="bk-kop">
        <div class="bk-ring" aria-hidden="true">
          <svg viewBox="0 0 56 56"><circle cx="28" cy="28" r="24" class="bk-ring-spoor"/><circle cx="28" cy="28" r="24" class="bk-ring-vol" stroke-dasharray="${(deel * omtrek).toFixed(1)} ${omtrek.toFixed(1)}"/></svg>
          <span>${nu.klaar ? '✓' : e.d}</span>
        </div>
        <div class="bk-koptekst">
          <span class="bk-label">Bijbel in twee jaar</span>
          <span class="bk-dag">${veilig(status)}</span>
        </div>
        ${
          nu.klaar
            ? `${nu.volgende ? `<button class="bk-plan bk-verder" aria-expanded="false" aria-label="Verder met dag ${nu.volgende}"><span class="bk-lang">Lees verder</span><span class="bk-kort">Verder</span> <b aria-hidden="true">›</b></button>` : ''}<a class="bk-plan bk-bijbel" href="#/leesplan" aria-label="Leesplan, ${klaar} van ${DAGEN} dagen gelezen">${BOEK_ICOON}</a>`
            : `<a class="bk-plan" href="#/leesplan" aria-label="Leesplan, ${klaar} van ${DAGEN} dagen gelezen">Leesplan <span aria-hidden="true">›</span></a>`
        }
      </div>
      ${
        nu.klaar
          ? volgendeDagHtml(nu.volgende ? rooster[nu.volgende - 1] : null, gedeelte)
          : `<div class="bk-delen">${delenVan(e).map((k) => gedeelte(k)).join('')}</div>
      ${spelerHtml(e)}
      <div class="bk-voet">
        <button class="bk-vink">✓ Gelezen</button>
        <span class="bk-teller">${klaar} van ${DAGEN} dagen</span>
      </div>`
      }
    </section>`;
}
// Dag van vandaag al af? Dan klapt 'Verder' de volgende dag open, om te lezen of te luisteren (bijvoorbeeld
// om een gemiste dag in te halen): de gedeelten, de podcast en Gelezen van de volgende dag.
function volgendeDagHtml(n, gedeelte) {
  if (!n) return '';
  return `<div class="bk-extra" data-extra="${n.d}" hidden>
      <span class="bk-extra-kop">Dag ${n.d}</span>
      <div class="bk-delen">${delenVan(n).map((k) => gedeelte(k, n)).join('')}</div>
      ${spelerHtml(n)}
      <div class="bk-voet"><button class="bk-vink" data-vink="${n.d}">✓ Dag ${n.d} gelezen</button></div>
    </div>`;
}
async function koppelPlanKaart() {
  const kaart = app.querySelector('.bijbel-kaart');
  if (!kaart) return;
  const rooster = await haalRooster();
  koppelSpeler(kaart, rooster?.[Number(kaart.dataset.dag) - 1]);
  const extra = kaart.querySelector('[data-extra]');
  if (extra) {
    koppelSpeler(extra, rooster?.[Number(extra.dataset.extra) - 1]);
    // 'Verder' klapt de volgende dag open (en weer dicht). Speelt die aflevering al, dan staat hij open.
    const knop = kaart.querySelector('.bk-verder');
    const zet = (open) => {
      extra.hidden = !open;
      knop?.setAttribute('aria-expanded', String(open));
    };
    knop?.addEventListener('click', () => zet(extra.hidden));
    if (document.querySelector(`[data-speler="${extra.dataset.extra}"] .bk-speel[aria-label="Pauzeer"]`)) zet(true);
  }
  kaart.querySelector('.bk-vink')?.addEventListener('click', async (ev) => {
    const e = rooster?.[Number(ev.currentTarget.dataset.vink || kaart.dataset.dag) - 1];
    if (!e) return;
    await markeer(e.d, delenVan(e));
    // Minstens 80% van de podcast gehoord: telt als geluisterd.
    await registreer(e.d, delenVan(e), { hoe: geluisterd(e.d) ? 'geluisterd' : 'elders' }).catch(() => {});
    viering(e);
    toonStart();
  });
}

// Het Aa-vak in de lezer sluit bij een tik ernaast of bij scrollen.
function sluitAa(ev) {
  const vak = app.querySelector('.aa-vak');
  if (!vak || vak.hidden || ev?.target?.closest?.('.aa-vak, .aa-knop')) return;
  vak.hidden = true;
  app.querySelector('.aa-knop')?.setAttribute('aria-expanded', 'false');
}
document.addEventListener('click', sluitAa);
window.addEventListener('scroll', () => sluitAa(), { passive: true });

// --- Verder waar je was ---
// Bij lezen: onthoud welk vers bovenaan staat (net onder de kop), zodat je na het openen
// van de app op dezelfde plek verdergaat. Ook de laatste pagina wordt onthouden.
function kopHoogte() {
  return (app.querySelector('.lezer-kop')?.getBoundingClientRect().bottom ?? 0) + 8;
}
function versBovenaan() {
  if (window.scrollY < 40) return null;
  // Het vers waarin de bovenste regel valt: het laatste vers dat op of boven die regel begint.
  const grens = kopHoogte() + 12;
  let vers = null;
  for (const el of app.querySelectorAll('.vers[data-v]')) {
    if (el.getBoundingClientRect().top > grens) break;
    vers = el.dataset.v;
  }
  return vers;
}
function leeslint(v) {
  const el = [...app.querySelectorAll('.tekst .vers[data-v]')].find((x) => x.dataset.v === v || x.dataset.v.split('-')[0] === String(v).split('-')[0]);
  const tekst = el?.closest('.tekst');
  if (!tekst) return;
  const r = el.getClientRects()[0];
  if (!r) return;
  const lint = document.createElement('span');
  lint.className = 'leeslint';
  lint.setAttribute('aria-hidden', 'true');
  lint.style.top = `${r.top - tekst.getBoundingClientRect().top}px`;
  tekst.append(lint);
}
function naarVers(v) {
  const el = [...app.querySelectorAll('.vers[data-v]')].find((x) => x.dataset.v === v || x.dataset.v.split('-')[0] === String(v).split('-')[0]);
  if (!el) return;
  window.scrollTo(0, Math.max(0, el.getBoundingClientRect().top + window.scrollY - kopHoogte()));
}
function bewaarPlekNu() {
  if (!document.body.classList.contains('lezen')) return;
  const plek = lees('leesplek');
  if (!plek) return;
  const vers = versBovenaan();
  if ((plek.vers ?? null) === vers) return;
  const { vers: _weg, ...rest } = plek;
  bewaar('leesplek', vers ? { ...rest, vers } : rest);
}
let scrollKlok = null;
window.addEventListener('scroll', () => {
  clearTimeout(scrollKlok);
  scrollKlok = setTimeout(bewaarPlekNu, 400);
}, { passive: true });
window.addEventListener('pagehide', bewaarPlekNu);
document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && bewaarPlekNu());

// --- Route ---
// --- Terug: altijd naar de pagina waar je vandaan kwam ---
// Een lijstje van de pagina's waar je doorheen ging, één per soort (start, boek, lezer, leesplan, …).
// Bladeren in de lezer telt niet als nieuwe pagina: terug brengt je naar waar je de lezer opende.
// Kom je terug op een soort die al in het lijstje staat, dan valt alles daarna weg.
const paginaPad = [];
const soortVan = (h) => (h.split('/')[1] || 'start');
// Geeft terug waar je op die pagina stond als je er terugkomt (anders null: nieuwe pagina, bovenaan beginnen).
function onthoudPagina(h) {
  const soort = soortVan(h);
  // De pagina die je verlaat: onthoud hoe ver je naar beneden was.
  const nu = paginaPad.at(-1);
  if (nu && nu.soort !== soort) nu.y = window.scrollY;
  const i = paginaPad.findIndex((p) => p.soort === soort);
  const terug = i >= 0 && i < paginaPad.length - 1 ? paginaPad[i] : null;
  if (i >= 0) paginaPad.splice(i);
  paginaPad.push({ soort, h, y: terug?.h === h ? terug.y : undefined });
  return terug?.h === h && terug.y != null ? terug.y : null;
}
// Terug vanaf de hoofdstukken van een boek. Kwam je uit de lezer (bijvoorbeeld omdat de app daar
// opende, of via het leesplan), dan niet terug naar de lezer, want dan blijf je heen en weer gaan,
// maar naar de startpagina.
function boekTerug() {
  const vorige = vorigePagina('#/');
  return vorige.startsWith('#/lees/') ? '#/' : vorige;
}
// Waar de terugknop heen gaat: de vorige pagina, of anders de gewone plek.
function vorigePagina(anders = '#/') {
  return paginaPad.length > 1 ? paginaPad[paginaPad.length - 2].h : anders;
}

async function route() {
  const h = location.hash;
  // De uitleg verschijnt één keer, zodra er een vertaling is (ook voor wie de app al gebruikte).
  if (h !== '#/uitleg' && !route.uitlegGezien && lees('uitlegGezien') !== true && (await vertalingen()).length) {
    route.uitlegGezien = true;
    location.hash = '#/uitleg';
    return;
  }
  if (h !== '#/uitleg') bewaar('laatstePagina', h || '#/');
  const terugY = onthoudPagina(h || '#/');
  const lezen = h.match(/^#\/lees\/([0-9A-Z]{3})\/(\d+)$/);
  const boek = h.match(/^#\/boek\/([0-9A-Z]{3})$/);
  document.body.classList.toggle('lezen', Boolean(lezen));
  try {
    if (lezen) await toonLezer(lezen[1], Number(lezen[2]));
    else if (boek) await toonBoek(boek[1]);
    else if (h === '#/vertalingen') await toonVertalingen();
    else if (h === '#/aantekeningen') await toonAantekeningen();
    else if (h === '#/statistieken') await toonStatistieken();
    else if (h === '#/uitleg') await toonUitleg();
    else if (h === '#/leesplan' && leesplanAan()) {
      toonLeesplan.blok = null;
      await toonLeesplan();
    }
    else await toonStart();
    // Buiten de lezer: terug op een pagina = weer op de plek waar je was; een nieuwe pagina begint bovenaan.
    if (!lezen) {
      if (terugY == null) window.scrollTo(0, 0);
      else requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo(0, terugY)));
    }
  } catch (fout) {
    app.innerHTML = `<div class="welkom"><h1>Er ging iets mis</h1><p class="zacht">${veilig(fout?.message || fout)}</p><p><a href="#/">Opnieuw</a></p></div>`;
  }
}
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
startOpmaak();
// Opstarten: het logo bouwt zich op: tegel, boek, kruis, gouden legger en een glans (ruim twee seconden, tik om over te slaan).
(function opstart() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const s = document.createElement('div');
  s.className = 'opstart';
  s.setAttribute('aria-hidden', 'true');
  s.innerHTML = `<svg class="os-logo" viewBox="0 0 512 512" aria-hidden="true">
    <defs>
      <clipPath id="os-vorm"><rect width="512" height="512" rx="112"/></clipPath>
      <linearGradient id="os-glans" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="0.5" stop-color="#fff" stop-opacity="0.35"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    </defs>
    <g clip-path="url(#os-vorm)">
      <rect class="os-tegel" width="512" height="512" rx="112" fill="#0f3d2e"/>
      <g class="os-boek">
        <rect x="150" y="104" width="212" height="304" rx="18" fill="#f4efe3"/>
        <rect x="150" y="104" width="30" height="304" rx="12" fill="#d8cfbb"/>
      </g>
      <rect class="os-kruis-staand" x="244" y="168" width="24" height="132" rx="4" fill="#0f3d2e"/>
      <rect class="os-kruis-ligt" x="208" y="200" width="96" height="24" rx="4" fill="#0f3d2e"/>
      <path class="os-legger" d="M318 104 L346 104 L346 452 L332 434 L318 452 Z" fill="#d9a514"/>
      <rect class="os-glans" x="-260" y="-60" width="180" height="640" fill="url(#os-glans)" transform="rotate(18 256 256)"/>
    </g>
  </svg>`;
  document.body.append(s);
  const weg = () => {
    s.classList.add('weg');
    setTimeout(() => s.remove(), 450);
  };
  const klok = setTimeout(weg, 2100);
  s.addEventListener('click', () => {
    clearTimeout(klok);
    weg();
  });
})();
// Aantekeningen gaan vanzelf naar Notitie, als je dat in Instellingen hebt gekoppeld.
async function versVoorNotitie(a) {
  const v = await versOmTeDelen(a);
  return v && { vers: mdVanVerzen(v.verzen, `${plekVan({ ...a, ...v }).replace('Psalmen', 'Psalm')} (${deelNaam(v.kort)})`), versBron: v.kort };
}
// Je apparaten gelijk houden (src/gelijk.js): gaat mee in dezelfde ronde als de koppeling met Notitie.
let koppelStand = 'uit';
const gelijkAan = () => lees('gelijkAan', false) === true;
function toonGelijk() {
  const k = app.querySelector('#gelijk-aan');
  if (!k) return;
  const mag = koppelStand !== 'uit' && (gelijkAan() || backupVandaag());
  k.checked = gelijkAan() && koppelStand !== 'uit';
  k.disabled = !mag;
  app.querySelector('#gelijk-stand').textContent =
    koppelStand === 'uit'
      ? 'Koppel hierboven eerst met Notitie.'
      : !mag
        ? 'Maak eerst een backup van deze app. Daarna kun je dit aanzetten.'
        : !gelijkAan()
          ? 'Zet dit op allebei je apparaten aan.'
          : { bezig: 'Bezig…', goed: 'Alles is gelijk.', fout: 'Nog niet gelijk. De reden staat hierboven bij Notitie.' }[koppelStand];
}
function zetGelijk(ev) {
  const aan = ev.currentTarget.checked;
  if (aan && !confirm(`Wat op ${DEZE} staat, wordt samengevoegd met je andere apparaat. Er wordt niets overschreven: alles komt bij elkaar. Aanzetten?`)) return toonGelijk();
  bewaar('gelijkAan', aan);
  if (aan) koppelStand = 'bezig';
  toonGelijk();
  if (aan) koppeling.nu();
  else melding('Uit. Wat hier staat, blijft staan.');
}
// Kwam er iets binnen, dan de pagina bijwerken; nooit terwijl je schrijft, zoekt of een vers kiest.
let verversKlok = 0;
function ververs() {
  clearTimeout(verversKlok);
  const h = location.hash;
  if (h === '#/vertalingen' || h === '#/uitleg') return;
  const bezig =
    document.querySelector('[role="dialog"], dialog[open]') ||
    app.querySelector('.keuze-balk:not([hidden]), .aa-vak:not([hidden])') ||
    [...app.querySelectorAll('input[type="search"]')].some((i) => i.value || i === document.activeElement);
  if (bezig) return void (verversKlok = setTimeout(ververs, 3000));
  const lezen = h.match(/^#\/lees\/([0-9A-Z]{3})\/(\d+)$/);
  if (lezen) return void toonLezer(lezen[1], Number(lezen[2]), { houdScroll: true });
  const y = window.scrollY;
  route().then(() => window.scrollTo(0, y));
}
const koppeling = maakKoppeling({
  app: 'bijbel',
  instellingen: db.instellingen,
  items: async () => {
    const alle = await aantekeningen();
    return uitBijbel(alle).map((x) => ({ ...x, haalVers: () => versVoorNotitie(alle.find((a) => `bijbel/${a.id}` === x.sleutel)) }));
  },
  volgt: [[db.instellingen, (sleutel) => sleutel === 'aantekeningen' || (gelijkAan() && VELDEN.includes(sleutel))]],
  ook: async () => (gelijkAan() ? async (w) => (await houGelijk(db, w)) && ververs() : null),
  bijStand: (soort) => {
    koppelStand = soort;
    toonGelijk();
  },
  wat: { een: 'een aantekening', uitleg: 'Je aantekeningen komen vanzelf ook in je app Notitie, met de Bijbeltekst erbij. Ze gaan versleuteld over internet. Wis je er hier een, dan blijft die in Notitie staan.' },
});
window.addEventListener('hashchange', route);
// De app opent in de standaardvertaling (Instellingen); in de lezer kun je even wisselen.
{
  const std = lees('standaard');
  if (typeof std === 'string') kiesVertaling(std);
}
// Open je de app opnieuw (zonder adres erachter), dan ga je naar de pagina waar je was.
{
  const laatst = lees('laatstePagina');
  if ((!location.hash || location.hash === '#') && typeof laatst === 'string' && /^#\/[\w/]*$/.test(laatst) && laatst !== '#/') {
    history.replaceState(null, '', laatst);
  }
}
route();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// Nieuwe versie online? Dan een knop om te vernieuwen, zodat de app niet (meermaals) dicht hoeft.
// De app opent uit de opslag (snel, ook zonder internet) en vergelijkt daarna het hoofdbestand
// van de site met het bestand dat nu draait. Zoals in Uitgelezen.
const HUIDIG_SCRIPT = document.querySelector('script[type="module"][src*="/assets/"]')?.getAttribute('src');
async function kijkNaarNieuweVersie() {
  if (!HUIDIG_SCRIPT || document.getElementById('nieuwe-versie')) return;
  try {
    const html = await (await fetch(import.meta.env.BASE_URL, { cache: 'no-store' })).text();
    const online = html.match(/<script[^>]+type="module"[^>]+src="([^"]+\/assets\/[^"]+)"/)?.[1];
    if (!online || online === HUIDIG_SCRIPT) return;
  } catch {
    return; // Geen internet: dan later nog eens.
  }
  const knop = Object.assign(document.createElement('button'), { id: 'nieuwe-versie', textContent: 'Nieuwe versie klaar · tik om te vernieuwen' });
  knop.addEventListener('click', () => {
    bewaarPlekNu();
    location.reload();
  });
  document.body.append(knop);
}
if (HUIDIG_SCRIPT) {
  setTimeout(kijkNaarNieuweVersie, 3000);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && kijkNaarNieuweVersie());
  setInterval(kijkNaarNieuweVersie, 30 * 60000);
}
