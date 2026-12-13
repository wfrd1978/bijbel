import './style.css';
import { welkom } from './welkom.js';
import { veilig } from './veilig.js';
import { lees, bewaar } from './voorkeur.js';
import { zoekBoek } from './zoek.js';
import { BIJBELBOEKEN, EERSTE_NT, boekNaam, buurHoofdstuk } from './bijbel.js';
import { vertalingen, kiesVertaling, bijbelInfo, hoofdstuk, laadBijbel, verwijderBijbel, hoofdstukAantallen } from './bijbeltekst.js';

/* global __VERSIE__ */
const app = document.getElementById('app');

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
  '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2 5.5 5.5"/></svg>';
const PRULLENBAK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/></svg>';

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
async function kiesVertalingVenster() {
  const [alle, info] = await Promise.all([vertalingen(), bijbelInfo()]);
  const laag = document.createElement('div');
  laag.className = 'vk-laag';
  laag.innerHTML = `
    <div class="vk-vak" role="dialog" aria-label="Kies een vertaling">
      <div class="vk-kop"><strong>Kies een vertaling</strong><button class="rond-knop vk-sluit" aria-label="Sluiten">×</button></div>
      ${alle
        .map(
          (v) => `<button class="vk-kaart${v.id === info?.id ? ' aan' : ''}" data-id="${veilig(v.id)}">
            <span class="kaftje">${veilig(v.kort)}</span>
            <span class="vk-tekst"><strong>${veilig(v.titel)}</strong><small>${veilig(uitleg(v))}</small></span>
            <span class="vk-vink" aria-hidden="true">${v.id === info?.id ? '✓' : ''}</span>
          </button>`
        )
        .join('')}
      <a class="vk-erbij" href="#/vertalingen">+ Vertaling toevoegen</a>
    </div>`;
  document.body.append(laag);
  requestAnimationFrame(() => laag.classList.add('open'));
  return new Promise((klaar) => {
    const sluit = (id) => {
      laag.remove();
      klaar(id);
    };
    laag.addEventListener('click', (ev) => {
      if (ev.target === laag || ev.target.closest('.vk-sluit')) return sluit(null);
      if (ev.target.closest('.vk-erbij')) return sluit(null);
      const k = ev.target.closest('.vk-kaart');
      if (k) sluit(k.dataset.id === info?.id ? null : k.dataset.id);
    });
  });
}

function vertalingKnop(info) {
  return `<button class="vertaling-knop" aria-label="Vertaling: ${veilig(info.titel)}. Kies een andere">${veilig(info.kort)} ${PIJL_OM}</button>`;
}

// --- Startpagina: verder lezen, zoeken, Oude en Nieuwe Testament ---
async function toonStart() {
  const info = await bijbelInfo();
  if (!info) return toonWelkom();
  const aantallen = await hoofdstukAantallen();
  const plek = lees('leesplek');
  const boeken = BIJBELBOEKEN.filter(([c]) => aantallen[c]);
  const nt = Math.max(0, boeken.findIndex(([c]) => c === EERSTE_NT));
  const plekInNt = plek && boeken.findIndex(([c]) => c === plek.code) >= nt;
  let testament = plek && aantallen[plek.code] ? (plekInNt ? 'nt' : 'ot') : lees('testament', 'ot');
  const tegel = ([c, naam]) =>
    `<a class="boek-tegel${plek?.code === c ? ' hier' : ''}" href="#/boek/${c}" data-code="${c}"><span>${veilig(naam)}</span><small>${aantallen[c]}</small></a>`;
  app.innerHTML = `
    <header class="kop">
      <h1>Bijbel</h1>
      <div class="kop-rechts">${vertalingKnop(info)}<a class="rond-knop" href="#/vertalingen" aria-label="Vertalingen en instellingen">${TANDWIEL}</a></div>
    </header>
    ${
      plek && aantallen[plek.code]
        ? `<a class="verder" href="#/lees/${plek.code}/${plek.hoofdstuk}"><span>Verder lezen</span><strong>${veilig(boekNaam(plek.code))} ${plek.hoofdstuk}</strong><b aria-hidden="true">›</b></a>`
        : ''
    }
    <div class="zoekvak"><input type="search" id="zoek" placeholder="Zoek, bijvoorbeeld Jesaja 58" autocomplete="off" enterkeyhint="go" /></div>
    <div id="sprong"></div>
    <nav class="schakelaar" aria-label="Kies Oude of Nieuwe Testament">
      <button data-t="ot" aria-pressed="${testament === 'ot'}">Oude Testament</button>
      <button data-t="nt" aria-pressed="${testament === 'nt'}">Nieuwe Testament</button>
    </nav>
    <div class="tegels" data-deel="ot"${testament === 'ot' ? '' : ' hidden'}>${boeken.slice(0, nt).map(tegel).join('')}</div>
    <div class="tegels" data-deel="nt"${testament === 'nt' ? '' : ' hidden'}>${boeken.slice(nt).map(tegel).join('')}</div>
    <p class="zacht leeg" hidden>Geen boek gevonden.</p>`;

  app.querySelector('.vertaling-knop').addEventListener('click', async () => {
    const id = await kiesVertalingVenster();
    if (id == null) return;
    kiesVertaling(id);
    toonStart();
  });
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
    app.querySelectorAll('.boek-tegel').forEach((t) => (t.hidden = zoekt && !gevonden.includes(t.dataset.code)));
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
  veld.addEventListener('keydown', (e) => {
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
      <a class="rond-knop" href="#/" aria-label="Terug naar alle boeken">${PIJL_TERUG}</a>
      <h1>${veilig(boekNaam(code))}</h1>
      <div class="kop-rechts">${vertalingKnop(info)}</div>
    </header>
    <p class="zacht ondertitel">${aantallen[code]} ${aantallen[code] === 1 ? 'hoofdstuk' : 'hoofdstukken'}</p>
    <div class="hoofdstukken">${Array.from(
      { length: aantallen[code] },
      (_, n) => `<a href="#/lees/${code}/${n + 1}"${plek?.code === code && plek.hoofdstuk === n + 1 ? ' class="hier"' : ''}>${n + 1}</a>`
    ).join('')}</div>`;
  app.querySelector('.vertaling-knop').addEventListener('click', async () => {
    const id = await kiesVertalingVenster();
    if (id == null) return;
    kiesVertaling(id);
    toonBoek(code);
  });
  window.scrollTo(0, 0);
}

// --- De lezer ---
const LETTER = { min: 17, max: 32, standaard: 22 };
function letterGrootte() {
  const n = Number(lees('letter', LETTER.standaard));
  return Math.min(LETTER.max, Math.max(LETTER.min, Number.isFinite(n) ? n : LETTER.standaard));
}

// Blokken van een hoofdstuk -> HTML: kopjes, alinea's en dichtregels met versnummers.
export function hoofdstukHtml(blokken) {
  const vers = (v, t) => `<span class="vers"${v != null ? ` data-v="${veilig(String(v))}"` : ''}>${v != null ? `<sup>${veilig(String(v))}</sup>` : ''}${veilig(t)}</span> `;
  let html = '';
  for (const b of blokken) {
    if (b.k === 'kop') html += `<h3 class="tussenkop">${veilig(b.t)}</h3>`;
    else if (b.k === 'spreker') html += `<h4 class="spreker">${veilig(b.t)}</h4>`;
    else if (b.k === 'p') html += `<p>${b.v.map(([v, t]) => vers(v, t)).join('')}</p>`;
    else if (b.k === 'q') html += `<p class="poezie">${b.r.map((r) => `<span class="regel">${r.map(([v, t]) => vers(v, t)).join('')}</span>`).join('')}</p>`;
  }
  return html;
}

async function toonLezer(code, nr) {
  const info = await bijbelInfo();
  if (!info) return toonWelkom();
  const aantallen = await hoofdstukAantallen();
  if (!aantallen[code]) return (location.hash = '#/');
  // Na wisselen van vertaling kan een hoofdstuk niet bestaan (Joël en Maleachi tellen anders).
  if (nr > aantallen[code]) return (location.hash = `#/lees/${code}/${aantallen[code]}`);
  const blokken = await hoofdstuk(code, nr);
  bewaar('leesplek', { code, hoofdstuk: nr });
  const vorige = buurHoofdstuk(code, nr, -1, aantallen);
  const volgende = buurHoofdstuk(code, nr, 1, aantallen);
  const naar = (x) => (x ? `#/lees/${x.code}/${x.hoofdstuk}` : '');
  document.documentElement.style.setProperty('--letter', `${letterGrootte()}px`);
  app.innerHTML = `
    <header class="kop lezer-kop">
      <a class="rond-knop" href="#/boek/${code}" aria-label="Terug naar ${veilig(boekNaam(code))}">${PIJL_TERUG}</a>
      <h1 class="lezer-titel">${veilig(boekNaam(code))} ${nr}</h1>
      <div class="kop-rechts">
        <button class="rond-knop letter-knop" data-letter="-1" aria-label="Kleinere letters"><small>A</small></button>
        <button class="rond-knop letter-knop" data-letter="1" aria-label="Grotere letters">A</button>
        ${vertalingKnop(info)}
      </div>
    </header>
    <article class="tekst">
      ${blokken ? hoofdstukHtml(blokken) : '<p class="zacht">Dit hoofdstuk staat niet in deze vertaling.</p>'}
    </article>
    <nav class="blader" aria-label="Bladeren">
      ${vorige ? `<a class="blader-vorig" href="${naar(vorige)}"><span>Vorig</span><strong>${veilig(vorige.boek)} ${vorige.hoofdstuk}</strong></a>` : '<span></span>'}
      ${volgende ? `<a class="blader-volgend" href="${naar(volgende)}"><span>Volgend</span><strong>${veilig(volgende.boek)} ${volgende.hoofdstuk}</strong></a>` : '<span></span>'}
    </nav>`;
  window.scrollTo(0, 0);
  app.querySelectorAll('[data-letter]').forEach((k) =>
    k.addEventListener('click', () => {
      const n = Math.min(LETTER.max, Math.max(LETTER.min, letterGrootte() + 2 * Number(k.dataset.letter)));
      bewaar('letter', n);
      document.documentElement.style.setProperty('--letter', `${n}px`);
    })
  );
  app.querySelector('.vertaling-knop').addEventListener('click', async () => {
    const id = await kiesVertalingVenster();
    if (id == null) return;
    kiesVertaling(id);
    const y = window.scrollY;
    await toonLezer(code, nr);
    window.scrollTo(0, y);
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
      <img class="logo" src="icons/logo.svg" alt="" width="96" height="96" />
      <h1>Bijbel</h1>
      <p class="payoff">Rustig lezen, met je eigen aantekeningen.</p>
      <section class="kaart">
        <h2>Laad je eerste vertaling in</h2>
        <p>Kies het epub-bestand van je Bijbel, bijvoorbeeld uit Bestanden of iCloud Drive. De tekst blijft op deze iPad en gaat nergens heen.</p>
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
  app.innerHTML = `
    <header class="kop">
      <a class="rond-knop" href="#/" aria-label="Terug">${PIJL_TERUG}</a>
      <h1>Vertalingen</h1>
    </header>
    <section class="blok">
      ${
        alle.length
          ? alle
              .map(
                (v) => `
        <div class="vertaling-rij">
          <button class="vertaling-kies${v.id === info?.id ? ' aan' : ''}" data-id="${veilig(v.id)}">
            <span class="kaftje">${veilig(v.kort)}</span>
            <span class="vk-tekst"><strong>${veilig(v.titel)}</strong><small>${v.id === info?.id ? 'Je leest hierin · ' : ''}${v.hoofdstukken} hoofdstukken</small></span>
          </button>
          <button class="rond-knop weg" data-weg="${veilig(v.id)}" aria-label="Verwijder ${veilig(v.titel)}">${PRULLENBAK}</button>
        </div>`
              )
              .join('')
          : '<p class="zacht">Nog geen vertaling ingeladen.</p>'
      }
      ${bestandKnop('+ Vertaling toevoegen')}
      <p class="inlees-status zacht" hidden></p>
      <p class="zacht klein">Kies het epub-bestand van een Bijbel. De tekst blijft op deze iPad: niet online en niet in een backup.</p>
    </section>
    <section class="blok">
      <h2>Weergave</h2>
      <div class="keuzes" role="group" aria-label="Licht of donker">
        ${[['avond', "'s Avonds donker"], ['ipad', 'Zoals de iPad'], ['licht', 'Licht'], ['donker', 'Donker']]
          .map(([id, naam]) => `<button data-weergave="${id}" aria-pressed="${weergave === id}">${naam}</button>`)
          .join('')}
      </div>
    </section>
    <p class="versie">Versie ${__VERSIE__}</p>`;
  app.querySelectorAll('.vertaling-kies').forEach((k) =>
    k.addEventListener('click', () => {
      kiesVertaling(k.dataset.id);
      toonVertalingen();
    })
  );
  app.querySelectorAll('[data-weg]').forEach((k) =>
    k.addEventListener('click', async () => {
      const v = alle.find((x) => x.id === k.dataset.weg);
      if (!v || !confirm(`${v.titel} van deze iPad verwijderen? Je kunt hem later opnieuw inladen.`)) return;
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

// --- Route ---
async function route() {
  const h = location.hash;
  const lezen = h.match(/^#\/lees\/([0-9A-Z]{3})\/(\d+)$/);
  const boek = h.match(/^#\/boek\/([0-9A-Z]{3})$/);
  document.body.classList.toggle('lezen', Boolean(lezen));
  try {
    if (lezen) await toonLezer(lezen[1], Number(lezen[2]));
    else if (boek) await toonBoek(boek[1]);
    else if (h === '#/vertalingen') await toonVertalingen();
    else await toonStart();
  } catch (fout) {
    app.innerHTML = `<div class="welkom"><h1>Er ging iets mis</h1><p class="zacht">${veilig(fout?.message || fout)}</p><p><a href="#/">Opnieuw</a></p></div>`;
  }
}
window.addEventListener('hashchange', route);
route();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
