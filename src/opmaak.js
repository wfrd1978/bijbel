// Eenvoudige opmaak in recensies en aantekeningen: vet, cursief en onderstreept.
// Bewaard als gewone tekst met tekentjes, zoals in Markdown: **vet**, *cursief* en <u>onderstreept</u>.
// Zo blijven oude teksten gewoon werken, staat er leesbare tekst in Excel en de backup,
// en kan de tekst later zonder omzetten naar een notitie-app (Obsidian, Bear, Notion lezen Markdown).
import { veilig } from './veilig.js';

// Zonder tekentjes, voor plekken zonder opmaak: deelkaart, deeltekst, Excel, de opdracht voor Claude.
export function kaal(tekst) {
  return String(tekst ?? '')
    .replace(/<\/?u>/g, '')
    .replace(/\*\*(.+?)\*\*/gs, '$1')
    .replace(/(^|[^*\w])\*(?=\S)(.+?)(?<=\S)\*(?![*\w])/gs, '$1$2');
}

// Tekst met tekentjes naar veilige HTML om te tonen. Eerst alles onschadelijk maken, dan alleen
// onze eigen drie soorten opmaak terugzetten.
export function opmaakHtml(tekst) {
  return inlineOpmaak(veilig(tekst)).replace(/\n/g, '<br>');
}

// Alleen de drie soorten opmaak, op tekst die al veilig gemaakt is (ook voor het lezersprofiel).
export function inlineOpmaak(veiligeTekst) {
  return veiligeTekst
    .replace(/&lt;u&gt;(.+?)&lt;\/u&gt;/gs, '<u>$1</u>')
    .replace(/\*\*(.+?)\*\*/gs, '<b>$1</b>')
    .replace(/(^|[^*\w])\*(?=\S)(.+?)(?<=\S)\*(?![*\w])/gs, '$1<i>$2</i>');
}

// Wat er in het bewerkvak staat terug naar tekst met tekentjes.
export function opmaakUitHtml(vak) {
  let uit = '';
  const loop = (knoop, stijl) => {
    for (const k of knoop.childNodes) {
      if (k.nodeType === 3) {
        uit += zetOm(k.textContent, stijl);
        continue;
      }
      if (k.nodeType !== 1) continue;
      const tag = k.tagName;
      if (tag === 'BR') {
        uit += '\n';
        continue;
      }
      const blok = tag === 'DIV' || tag === 'P';
      if (blok && uit && !uit.endsWith('\n')) uit += '\n';
      const css = k.style ?? {};
      const nieuw = {
        vet: stijl.vet || tag === 'B' || tag === 'STRONG' || /^(bold|[6-9]00)$/.test(css.fontWeight ?? ''),
        cursief: stijl.cursief || tag === 'I' || tag === 'EM' || css.fontStyle === 'italic',
        onder: stijl.onder || tag === 'U' || /underline/.test(css.textDecoration ?? ''),
      };
      loop(k, nieuw);
      if (blok && !uit.endsWith('\n')) uit += '\n';
    }
  };
  loop(vak, { vet: false, cursief: false, onder: false });
  return uit.replace(/ /g, ' ').replace(/\n+$/, '').replace(/\*\*\*\*|<\/u><u>/g, '');
}

// Eén stukje tekst met zijn opmaak; spaties aan de randen komen buiten de tekentjes.
function zetOm(tekst, { vet, cursief, onder }) {
  if (!tekst.trim() || !(vet || cursief || onder)) return tekst;
  const [, voor, kern, na] = tekst.match(/^(\s*)([\s\S]*?)(\s*)$/);
  let t = kern;
  if (cursief) t = `*${t}*`;
  if (vet) t = `**${t}**`;
  if (onder) t = `<u>${t}</u>`;
  return voor + t + na;
}

// Het bewerkvak met drie knoppen erboven (zichtbaar zodra je in het vak tikt).
export function opmaakVeldHtml(id, tekst, plaatshouder, klasse = '') {
  return `
    <div class="opmaak-veld ${klasse}">
      <div class="opmaak-balk" role="toolbar" aria-label="Opmaak">
        <button type="button" data-opmaak="bold" aria-label="Vet"><b>B</b></button>
        <button type="button" data-opmaak="italic" aria-label="Cursief"><i>I</i></button>
        <button type="button" data-opmaak="underline" aria-label="Onderstreept"><u>U</u></button>
      </div>
      <div class="opmaak-tekst"${id ? ` id="${id}"` : ''} contenteditable="true" role="textbox" aria-multiline="true" data-plaatshouder="${veilig(plaatshouder)}">${opmaakHtml(tekst)}</div>
    </div>`;
}

// Eén keer instellen: knoppen doen hun werk zonder dat het toetsenbord verdwijnt,
// en plakken gebeurt als gewone tekst (geen vreemde opmaak van andere apps).
// Op een telefoon staan de knoppen in een zwevend balkje net boven het toetsenbord,
// zodat ze ook bij een lange tekst in beeld blijven en niet botsen met het menu Knip/Kopieer.
// Een strook over de hele breedte, vast boven het toetsenbord (zoals in Notities), met rechts Klaar.
const KNOPPEN = `
  <button type="button" data-opmaak="bold" aria-label="Vet"><b>B</b></button>
  <button type="button" data-opmaak="italic" aria-label="Cursief"><i>I</i></button>
  <button type="button" data-opmaak="underline" aria-label="Onderstreept"><u>U</u></button>
  <span class="oz-ruimte"></span>
  <button type="button" class="oz-klaar" data-opmaak-klaar>Klaar</button>`;
let zweef = null;
let actiefVak = null;
const opTelefoon = () => window.matchMedia?.('(pointer: coarse)').matches;

function plaatsZweef() {
  if (!zweef || zweef.hidden) return;
  const vv = window.visualViewport;
  const onder = vv ? vv.offsetTop + vv.height : window.innerHeight;
  zweef.style.top = `${Math.round(onder - zweef.offsetHeight)}px`;
}

// Typ je onderaan, dan schuift de pagina een stukje zodat de cursor niet achter het balkje valt.
function cursorInBeeld() {
  if (!zweef || zweef.hidden) return;
  const sel = window.getSelection();
  if (!sel?.rangeCount || !sel.isCollapsed) return;
  const r = sel.getRangeAt(0).getClientRects()[0];
  if (!r) return;
  const grens = zweef.getBoundingClientRect().top - 10;
  if (r.bottom > grens) window.scrollBy(0, r.bottom - grens);
}

export function startOpmaak() {
  zweef = document.createElement('div');
  zweef.className = 'opmaak-zweef';
  zweef.setAttribute('role', 'toolbar');
  zweef.setAttribute('aria-label', 'Opmaak');
  zweef.hidden = true;
  zweef.innerHTML = KNOPPEN;
  document.body.append(zweef);
  window.visualViewport?.addEventListener('resize', plaatsZweef);
  window.visualViewport?.addEventListener('scroll', plaatsZweef);
  // Typen: een klasse op de pagina, zodat de balk onderin verdwijnt (ook als de browser :has niet kent).
  const typVeld = (el) => el?.matches?.('textarea, [contenteditable="true"], input:not([type="checkbox"], [type="radio"], [type="file"], [type="range"], [type="button"], [type="submit"])');
  document.addEventListener('focusin', (e) => {
    if (typVeld(e.target)) document.documentElement.classList.add('typt');
  });
  document.addEventListener('focusout', () =>
    setTimeout(() => {
      if (!typVeld(document.activeElement)) document.documentElement.classList.remove('typt');
    }, 50)
  );
  document.addEventListener('focusin', (e) => {
    const vak = e.target.closest?.('.opmaak-tekst');
    if (!vak) return;
    actiefVak = vak;
    if (!opTelefoon()) return;
    zweef.hidden = false;
    plaatsZweef();
    // Het toetsenbord komt in stapjes omhoog; nog even meeschuiven.
    for (const t of [150, 400, 800]) setTimeout(plaatsZweef, t);
  });
  document.addEventListener('focusout', () =>
    setTimeout(() => {
      if (!document.activeElement?.closest?.('.opmaak-tekst')) zweef.hidden = true;
    }, 50)
  );
  document.addEventListener('pointerdown', (e) => {
    if (e.target.closest('[data-opmaak]')) e.preventDefault();
  });
  document.addEventListener('mousedown', (e) => {
    if (e.target.closest('[data-opmaak]')) e.preventDefault();
  });
  document.addEventListener('click', (e) => {
    if (e.target.closest('[data-opmaak-klaar]')) {
      document.activeElement?.blur?.();
      zweef.hidden = true;
      return;
    }
    const knop = e.target.closest('[data-opmaak]');
    if (!knop) return;
    const vak = knop.closest('.opmaak-veld')?.querySelector('.opmaak-tekst') ?? actiefVak;
    if (!vak?.isConnected) return;
    if (document.activeElement !== vak) vak.focus();
    document.execCommand(knop.dataset.opmaak, false);
    vak.dispatchEvent(new Event('input', { bubbles: true }));
    werkKnoppenBij();
  });
  document.addEventListener('paste', (e) => {
    const vak = e.target.closest?.('.opmaak-tekst');
    if (!vak) return;
    e.preventDefault();
    const tekst = e.clipboardData?.getData('text/plain') ?? '';
    document.execCommand('insertText', false, tekst);
  });
  document.addEventListener('selectionchange', werkKnoppenBij);
  document.addEventListener('input', (e) => {
    if (e.target.closest?.('.opmaak-tekst')) requestAnimationFrame(cursorInBeeld);
  });
  document.addEventListener('focusout', (e) => {
    const veld = e.target.closest?.('.opmaak-veld');
    if (veld) for (const knop of [...veld.querySelectorAll('[data-opmaak]'), ...zweef.querySelectorAll('[data-opmaak]')]) knop.classList.remove('aan');
  });
}

function werkKnoppenBij() {
  const vak = document.activeElement?.closest?.('.opmaak-tekst');
  if (!vak) return;
  for (const knop of [...vak.closest('.opmaak-veld').querySelectorAll('[data-opmaak]'), ...(zweef?.querySelectorAll('[data-opmaak]') ?? [])]) {
    let aan = false;
    try {
      aan = document.queryCommandState(knop.dataset.opmaak);
    } catch {
      // Niet elke browser kent dit; dan blijft de knop gewoon.
    }
    knop.classList.toggle('aan', aan);
  }
}
