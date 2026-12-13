// Een aantekening schrijven op een eigen scherm, zoals in een notitie-app: bovenaan Annuleer en Bewaar,
// daaronder waar de aantekening bij hoort en de datum, dan een rustig vel zonder kaders.
// De opmaakknoppen staan op een telefoon in de balk boven het toetsenbord (src/opmaak.js).
import { opmaakVeldHtml, opmaakUitHtml } from './opmaak.js';

const veilig = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function datumTekst(iso) {
  const d = iso ? new Date(iso) : new Date();
  return d.toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
}

// opties: { kop, sub, vers (de tekst van het vers, om boven je aantekening te tonen), tekst, op, pagina (undefined: geen veld), plaatshouder, verwijder }
// Uitkomst: { tekst, pagina } | { verwijder: true } | null (geannuleerd).
export function openNotitie({ kop = '', sub = '', vers = '', tekst = '', op = null, pagina, plaatshouder = 'Schrijf je aantekening…', verwijder = false } = {}) {
  document.querySelector('.notitie-scherm')?.remove();
  const scherm = document.createElement('div');
  scherm.className = 'notitie-scherm';
  scherm.setAttribute('role', 'dialog');
  scherm.setAttribute('aria-label', 'Aantekening');
  scherm.innerHTML = `
    <header class="ns-kop">
      <button type="button" class="ns-knop" data-ns="annuleer">Annuleer</button>
      <span class="ns-titel">${veilig(tekst ? 'Aantekening' : 'Nieuwe aantekening')}</span>
      <button type="button" class="ns-knop ns-bewaar" data-ns="bewaar">Bewaar</button>
    </header>
    <div class="ns-vel">
      <div class="ns-bij">
        ${kop ? `<strong>${veilig(kop)}</strong>` : ''}
        <span>${[sub, datumTekst(op)].filter(Boolean).map(veilig).join(' · ')}</span>
      </div>
      ${vers ? `<blockquote class="ns-vers">${veilig(vers)}</blockquote>` : ''}
      ${
        pagina !== undefined
          ? `<label class="ns-pagina"><span>Blz.</span><input type="number" inputmode="numeric" min="1" value="${pagina ?? ''}" placeholder="–" aria-label="Bladzijde (niet verplicht)" /></label>`
          : ''
      }
      ${opmaakVeldHtml('', tekst, plaatshouder, 'ns-veld')}
      ${verwijder ? '<button type="button" class="ns-weg" data-ns="weg">Verwijder deze aantekening</button>' : ''}
    </div>`;
  document.body.append(scherm);
  document.documentElement.classList.add('notitie-open');
  const veld = scherm.querySelector('.opmaak-tekst');
  requestAnimationFrame(() => {
    scherm.classList.add('open');
    veld.focus();
    // Cursor aan het eind van een bestaande tekst.
    const sel = window.getSelection();
    if (sel && veld.lastChild) {
      sel.selectAllChildren(veld);
      sel.collapseToEnd();
    }
  });
  return new Promise((klaar) => {
    const sluit = (uit) => {
      document.documentElement.classList.remove('notitie-open');
      scherm.remove();
      klaar(uit);
    };
    scherm.addEventListener('click', (e) => {
      const knop = e.target.closest('[data-ns]');
      if (!knop) {
        // Tik je onder de tekst op het lege vel, dan schrijf je verder.
        if (e.target.classList.contains('ns-vel')) veld.focus();
        return;
      }
      const doe = knop.dataset.ns;
      if (doe === 'annuleer') {
        const nieuw = opmaakUitHtml(veld).trim();
        if (nieuw && nieuw !== tekst.trim() && !confirm('Je wijzigingen weggooien?')) return;
        return sluit(null);
      }
      if (doe === 'weg') return confirm('Deze aantekening verwijderen?') && sluit({ verwijder: true });
      if (doe === 'bewaar') {
        const t = opmaakUitHtml(veld).trim();
        if (!t) return veld.focus();
        const p = Number.parseInt(scherm.querySelector('.ns-pagina input')?.value ?? '', 10);
        return sluit({ tekst: t, pagina: p > 0 ? p : null });
      }
    });
  });
}
