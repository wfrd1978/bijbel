// Koppeling met de app Notitie: aantekeningen gaan vanzelf, versleuteld, naar hetzelfde Firebase-project.
// Deze app gedraagt zich als een extra toestel van Notitie dat alleen brengt. Wat in Notitie is gewijzigd
// of verwijderd, blijft daar zo; hier verandert er nooit iets aan de aantekeningen zelf.
// Dit bestand is gelijk in de Bijbel-app en Uitgelezen. De rest van deze map komt letterlijk uit Notitie.
import { besluit, keurVan, maakItem, nummer } from './omzetten.js';
import { ontsleutel, openMetZin, versleutel } from './sleutel.js';
import './koppeling.css';

const RIJ = 'notitieKoppeling'; // { uid, sleutel }: een sleutel die niet uit te lezen is
const VERSTUURD = 'notitieVerstuurd'; // { uid, op, keur: { [aantekening]: kenmerk van wat er is verstuurd } }
const NA_WIJZIGEN = 8_000;

// Stuurt één aantekening. `eerder` zegt of dit toestel hem al eens verstuurde.
export async function stuurEen(wolk, sleutel, x, { eerder = false, klein = async () => '' } = {}) {
  const id = await nummer(x.sleutel);
  for (let keer = 0; keer < 5; keer++) {
    const daar = await wolk.een(id);
    const nu = daar ? await ontsleutel(sleutel, 'n', id, daar.d) : undefined;
    const b = await besluit(nu, x);
    // Een boek weet niet wanneer het wijzigde. Kwam het al van een ander toestel, dan laat een toestel
    // dat net begint dat staan, en stuurt het pas weer als je hier iets verandert.
    if (b.wat === 'bij' && !eerder && x.onderwerp === 'Boeken' && nu.uit?.van) return 'gelijk';
    if (b.wat === 'gelijk' || b.wat === 'zelf') return b.wat;
    const beeld = !nu && x.cover ? await klein(x.cover).catch(() => '') : '';
    // De foto eerst, zodat de notitie nooit eerder aankomt dan haar foto.
    if (beeld) await wolk.stuur({ id: b.fotoId, s: 'f', d: await versleutel(sleutel, 'f', { id: b.fotoId, beeld }), w: crypto.randomUUID() }, []);
    const item = await maakItem(nu, x, b, { omslag: !!beeld, van: 'app' });
    const ander = await wolk.stuur({ id, s: 'n', d: await versleutel(sleutel, 'n', item), w: crypto.randomUUID() }, daar ? [daar.w] : []);
    if (!ander) return b.wat;
    // Net door een ander toestel gewijzigd: opnieuw kijken.
  }
  throw new Error('druk');
}

function foutTekst(e) {
  if (e?.uitleg) return e.uitleg;
  const c = String(e?.code ?? e?.message ?? '');
  if (/invalid-credential|wrong-password|user-not-found|invalid-email/.test(c)) return 'E-mailadres of wachtwoord klopt niet.';
  if (/too-many/.test(c)) return 'Te vaak geprobeerd. Wacht een paar minuten.';
  if (/opnieuw|unauthenticated|user-token|user-disabled/.test(c)) return 'Log opnieuw in: koppel los en koppel daarna weer.';
  if (/permission-denied/.test(c)) return 'De server weigert dit account.';
  if (/resource-exhausted/.test(c)) return 'De gratis ruimte van vandaag is op. Morgen gaat het verder.';
  if (/network|unavailable|offline|fetch|import/i.test(c)) return 'Geen verbinding. Zodra er internet is, gaat het vanzelf verder.';
  return `Dat lukt niet (${c || 'onbekende fout'}).`;
}

// `app`: korte naam. `instellingen`: de tabel met { sleutel, waarde }. `items()`: wat er in Notitie hoort.
// `volgt`: lijst van [tabel, hoort(sleutel)] om te merken dat er iets is gewijzigd.
// `ook()`: nog iets om in elke ronde te doen, een functie met { wolk, sleutel, uid }, of null.
// `bijStand(soort)`: laat de app weten hoe het ervoor staat ('uit', 'bezig', 'goed' of 'fout').
export function maakKoppeling({ app, instellingen, items, volgt, klein, wat, ook = async () => null, bijStand = () => {} }) {
  const lees = async (s) => (await instellingen.get(s))?.waarde;
  const zet = (s, waarde) => instellingen.put({ sleutel: s, waarde });
  let wolkje = null;
  // Firebase is groot en wordt pas geladen als het nodig is.
  const haalWolk = () =>
    (wolkje ??= Promise.all([import('./wolk.js'), import('./firebase-config.js')])
      .then(([{ maakWolk }, { default: config }]) => maakWolk(config, app))
      .catch((e) => {
        wolkje = null;
        throw e;
      }));
  let plek = null; // het blok in Instellingen, als dat in beeld is
  let stand = { soort: 'uit', tekst: '' };
  let bezig = null;
  let nogEens = false;
  let klok = 0;

  const zeg = (soort, tekst = '') => {
    stand = { soort, tekst };
    teken();
  };

  async function ronde() {
    const k = await lees(RIJ);
    if (!k) return zeg('uit');
    const extra = await ook();
    let mis = null; // gaat dit mis, dan gaan de notities toch gewoon weg
    if (extra) {
      const wolk = await haalWolk();
      if (wolk.uid() !== k.uid) throw new Error('opnieuw');
      await extra({ wolk, sleutel: k.sleutel, uid: k.uid }).catch((e) => (mis = e));
    }
    const v = await lees(VERSTUURD);
    const keur = v?.uid === k.uid ? { ...v.keur } : {};
    const werk = [];
    for (const x of await items()) {
      // De Bijbeltekst gaat één keer mee ('+v'), ook bij aantekeningen die er al stonden. Kwam hij uit een
      // andere vertaling, dan volgt de BasisBijbel ('+BB') nog zodra die er is.
      const was = keur[x.sleutel] ?? '';
      let merk = was.match(/\+\w+$/)?.[0] ?? '';
      if (x.haalVers && merk !== '+BB') {
        Object.assign(x, await x.haalVers().catch(() => null));
        if (x.vers) merk = x.versBron === 'BB' ? '+BB' : '+v';
      }
      const hier = (await keurVan(x)) + merk;
      if (was !== hier) werk.push([x, hier]);
    }
    if (werk.length) {
      const wolk = await haalWolk();
      if (wolk.uid() !== k.uid) throw new Error('opnieuw');
      for (const [i, [x, hier]] of werk.entries()) {
        zeg('bezig', `${i + 1} van ${werk.length}…`);
        // Intussen losgekoppeld? Dan niets meer versturen.
        if ((await lees(RIJ))?.uid !== k.uid) return zeg('uit');
        await stuurEen(wolk, k.sleutel, x, { eerder: x.sleutel in keur, klein });
        keur[x.sleutel] = hier;
        await zet(VERSTUURD, { uid: k.uid, op: new Date().toISOString(), keur });
      }
    }
    if (mis) throw mis;
    const n = Object.keys(keur).length;
    zeg('goed', n ? `${n === 1 ? '1 notitie staat' : `${n} notities staan`} in Notitie.` : `Zodra je ${wat.een} schrijft, komt die in Notitie.`);
  }
  // Nooit twee rondes tegelijk, ook niet als de app twee keer open staat.
  function nu() {
    clearTimeout(klok);
    if (bezig) return (nogEens = true), bezig;
    bezig = (navigator.locks ? navigator.locks.request(`${app}-koppeling`, ronde) : ronde())
      .catch((e) => zeg('fout', foutTekst(e)))
      .finally(() => {
        bezig = null;
        if (nogEens) (nogEens = false), nu();
      });
    return bezig;
  }
  const straks = (ms = NA_WIJZIGEN) => {
    clearTimeout(klok);
    klok = setTimeout(nu, ms);
  };

  function teken() {
    bijStand(stand.soort);
    if (!plek?.isConnected) return;
    const aan = stand.soort !== 'uit';
    plek.innerHTML = `<p class="zacht klein">${aan ? 'Gekoppeld. ' : ''}${wat.uitleg}</p>
      ${aan ? '<p class="nk-stand" role="status"></p>' : ''}
      <button type="button" class="${aan ? plek.dataset.los : plek.dataset.aan}">${aan ? 'Koppel los' : 'Koppel met Notitie'}</button>`;
    if (aan) plek.querySelector('.nk-stand').textContent = stand.soort === 'bezig' ? `Bezig met versturen ${stand.tekst}` : stand.tekst;
    plek.querySelector('button').onclick = aan ? los : venster;
  }

  async function los() {
    if (!confirm('Loskoppelen van Notitie? Wat er al in Notitie staat, blijft daar. Hier verandert niets.')) return;
    await instellingen.delete(RIJ);
    zeg('uit');
    await haalWolk().then((w) => w.logUit()).catch(() => {});
  }

  function venster() {
    const d = document.createElement('dialog');
    d.className = 'nk-venster';
    d.setAttribute('aria-labelledby', 'nk-kop');
    const geheim = (id, naam, extra) => `<label for="${id}">${naam}</label><div class="nk-geheim"><input id="${id}" type="password" ${extra} /><button type="button" data-toon="${id}" aria-pressed="false" aria-label="${naam} tonen">Toon</button></div>`;
    d.innerHTML = `<form novalidate><h2 id="nk-kop">Koppel met Notitie</h2>
      <p>Vul hetzelfde in als op je andere toestel met Notitie. Dit hoeft één keer.</p>
      <label for="nk-mail">E-mailadres</label><input id="nk-mail" type="email" autocomplete="username" autocapitalize="none" />
      ${geheim('nk-ww', 'Wachtwoord', 'autocomplete="current-password"')}
      ${geheim('nk-zin', 'Sleutelzin', 'autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false"')}
      <p class="nk-fout" role="alert"></p>
      <div class="nk-knoppen"><button type="button" data-dicht>Sluit</button><button class="nk-hoofd">Koppel</button></div></form>`;
    const fout = (t) => (d.querySelector('.nk-fout').textContent = t);
    const waarde = (id) => d.querySelector(`#${id}`).value;
    for (const k of d.querySelectorAll('[data-toon]')) {
      k.onclick = () => {
        const i = d.querySelector(`#${k.dataset.toon}`);
        const open = i.type === 'password';
        i.type = open ? 'text' : 'password';
        k.textContent = open ? 'Verberg' : 'Toon';
        k.setAttribute('aria-pressed', open);
      };
    }
    d.querySelector('[data-dicht]').onclick = () => d.close();
    d.onclose = () => d.remove();
    d.querySelector('form').onsubmit = async (e) => {
      e.preventDefault();
      const leeg = [...d.querySelectorAll('input')].find((i) => !i.value.trim());
      if (leeg) return leeg.focus(), fout('Vul alle velden in.');
      const knoppen = [...d.querySelectorAll('button')];
      knoppen.forEach((k) => (k.disabled = true));
      fout('');
      let wolk;
      try {
        wolk = await haalWolk();
        await wolk.logIn(waarde('nk-mail').trim(), waarde('nk-ww'));
        const sloten = await wolk.haalSloten();
        if (!sloten) throw Object.assign(new Error(), { uitleg: 'Zet eerst in Notitie ‘Gelijk houden met je andere toestellen’ aan.' });
        const sleutel = await openMetZin(sloten, waarde('nk-zin')).catch(() => {
          throw Object.assign(new Error(), { uitleg: 'Deze sleutelzin klopt niet.' });
        });
        if (!d.open) return void (await wolk.logUit());
        await zet(RIJ, { uid: wolk.uid(), sleutel });
        d.close();
        zeg('bezig', '…');
        nu();
      } catch (f) {
        if (wolk?.uid()) await wolk.logUit().catch(() => {});
        fout(f.uitleg ?? foutTekst(f));
      } finally {
        knoppen.forEach((k) => (k.disabled = false));
      }
    };
    document.body.append(d);
    d.showModal();
  }

  for (const [tabel, hoort] of volgt) {
    const gewijzigd = (sleutel) => stand.soort !== 'uit' && hoort(sleutel) && straks();
    tabel.hook('creating', (sleutel, rij) => void gewijzigd(sleutel ?? rij?.sleutel));
    tabel.hook('updating', (_, sleutel) => void gewijzigd(sleutel));
  }
  addEventListener('online', () => straks(500));
  document.addEventListener('visibilitychange', () => stand.soort !== 'uit' && straks(document.visibilityState === 'visible' ? 1000 : 0));
  // Even wachten, zodat de app zelf eerst vlot opent.
  lees(RIJ).then((k) => k && (zeg('bezig', '…'), straks(2500)), () => {});

  return {
    // Zet het blok in Instellingen; de klassen zijn de knoppen van de app zelf.
    toon(el, { aan, los: losKlas }) {
      plek = el;
      Object.assign(el.dataset, { aan, los: losKlas });
      teken();
    },
    nu,
  };
}
