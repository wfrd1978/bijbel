// De podcastspeler bij het leesplan (zoals in Uitgelezen): de aflevering van de Bijbelpodcast
// van Groot Nieuws Radio bij de dag. Eén geluid voor de hele app, zodat het doorspeelt als je
// naar een andere pagina gaat. Waar je was, wordt per dag onthouden ('bijbel:podcastPlek').
import { lees, bewaar } from './voorkeur.js';
import { telGeluisterd } from './statistiek.js';

const audio = new Audio();
audio.preload = 'none';

const TERUG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.6-5.9"/><path d="M4 4v4.5h4.5"/></svg>';
const VOORUIT = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v4.5h-4.5"/></svg>';
const BEGIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5v14M19 6l-9 6 9 6z"/></svg>';
const SPEEL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
const PAUZE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>';

const dezeDag = (dag) => audio.dataset.dag === String(dag);
const speelt = (dag) => dezeDag(dag) && !audio.paused;
const minuten = (s) => Math.max(1, Math.round((Number(s) || 0) / 60));

// Hoe ver je per dag geluisterd hebt (0 tot 1), alleen voor nu: om bij afvinken 'geluisterd' te tellen.
const gehoordDeel = {};
export function geluisterd(dag) {
  return (gehoordDeel[dag] ?? 0) >= 0.8;
}

export function spelerHtml(e) {
  if (!e?.a) return '<p class="bk-geen">Van deze dag is geen aflevering van de podcast.</p>';
  return `
    <div class="bk-speler" data-speler="${e.d}">
      <button class="bk-speel" aria-label="${speelt(e.d) ? 'Pauzeer' : 'Luister naar de podcast'}">${speelt(e.d) ? PAUZE : SPEEL}</button>
      <div class="bk-spoor"><span class="bk-tekst">Luister · ${minuten(e.s)} min</span><span class="bk-balk"><i></i></span></div>
      <div class="bk-knoppen">
        <button class="bk-begin" aria-label="Terug naar het begin">${BEGIN}</button>
        <button class="bk-terug" aria-label="15 seconden terug">${TERUG}</button>
        <button class="bk-vooruit" aria-label="15 seconden vooruit">${VOORUIT}</button>
      </div>
    </div>`;
}

export function koppelSpeler(vak, e) {
  const sp = vak?.querySelector(`[data-speler="${e?.d}"]`);
  if (!sp) return;
  sp.querySelector('.bk-speel').addEventListener('click', () => speel(e));
  sp.querySelector('.bk-terug').addEventListener('click', () => {
    if (dezeDag(e.d)) audio.currentTime = Math.max(0, audio.currentTime - 15);
  });
  sp.querySelector('.bk-vooruit').addEventListener('click', () => {
    if (dezeDag(e.d)) audio.currentTime = Math.min((audio.duration || Infinity) - 1, audio.currentTime + 15);
  });
  sp.querySelector('.bk-begin').addEventListener('click', () => {
    if (dezeDag(e.d)) audio.currentTime = 0;
    else bewaar('podcastPlek', { dag: e.d, t: 0 });
    werkBij();
  });
  werkBij();
}

function speel(e) {
  if (!dezeDag(e.d)) {
    bewaarGehoord();
    vorigeTijd = null;
    audio.src = e.a;
    audio.dataset.dag = String(e.d);
    const plek = lees('podcastPlek');
    if (plek?.dag === e.d && plek.t > 5) audio.addEventListener('loadedmetadata', () => (audio.currentTime = plek.t - 3), { once: true });
    if ('mediaSession' in navigator && typeof MediaMetadata !== 'undefined') {
      navigator.mediaSession.metadata = new MediaMetadata({ title: `Dag ${e.d}: ${[e.ot, e.nt].filter(Boolean).join(' · ')}`, artist: 'Bijbelpodcast', album: 'De Bijbel in twee jaar' });
    }
  }
  if (audio.paused) audio.play().catch(() => {});
  else audio.pause();
}

function werkBij() {
  document.querySelectorAll('[data-speler] .bk-speel').forEach((k) => {
    const aan = speelt(k.closest('[data-speler]').dataset.speler);
    k.innerHTML = aan ? PAUZE : SPEEL;
    k.setAttribute('aria-label', aan ? 'Pauzeer' : 'Luister naar de podcast');
  });
  const sp = document.querySelector(`[data-speler="${audio.dataset.dag}"]`);
  const duur = audio.duration;
  if (!sp || !Number.isFinite(duur) || !duur) return;
  sp.querySelector('.bk-balk i')?.style.setProperty('width', `${(audio.currentTime / duur) * 100}%`);
  const rest = Math.max(0, Math.round(duur - audio.currentTime));
  sp.querySelector('.bk-tekst').textContent = `${Math.floor(rest / 60)}:${String(rest % 60).padStart(2, '0')} te gaan`;
}

// Geluisterde tijd bijhouden voor de statistieken: alleen gewoon doorspelen telt (geen sprongen).
let vorigeTijd = null;
let gehoord = 0;
let laatstBewaard = 0;
function bewaarGehoord() {
  if (gehoord >= 1) telGeluisterd(gehoord).catch(() => {});
  gehoord = 0;
}
audio.addEventListener('timeupdate', () => {
  const t = audio.currentTime;
  if (!audio.paused && vorigeTijd != null) {
    const stap = t - vorigeTijd;
    if (stap > 0 && stap < 2) gehoord += stap;
  }
  vorigeTijd = t;
  const dag = Number(audio.dataset.dag);
  if (audio.duration) gehoordDeel[dag] = Math.max(gehoordDeel[dag] ?? 0, t / audio.duration);
  if (gehoord >= 30) bewaarGehoord();
  werkBij();
  if (Date.now() - laatstBewaard > 5000) {
    laatstBewaard = Date.now();
    bewaar('podcastPlek', { dag, t: Math.floor(t) });
  }
});
['play', 'pause'].forEach((n) => audio.addEventListener(n, werkBij));
['pause', 'ended'].forEach((n) =>
  audio.addEventListener(n, () => {
    bewaarGehoord();
    vorigeTijd = null;
  })
);
audio.addEventListener('seeking', () => (vorigeTijd = null));
audio.addEventListener('pause', () => bewaar('podcastPlek', { dag: Number(audio.dataset.dag), t: Math.floor(audio.currentTime) }));
document.addEventListener('visibilitychange', () => document.hidden && bewaarGehoord());
// Helemaal beluisterd: begin de volgende keer weer vooraan, en laat de afvinkknop oplichten.
audio.addEventListener('ended', () => {
  const dag = Number(audio.dataset.dag);
  gehoordDeel[dag] = 1;
  bewaar('podcastPlek', { dag, t: 0 });
  const knop = document.querySelector(`.bijbel-kaart[data-dag="${dag}"] .bk-vink`);
  if (knop) {
    knop.textContent = '✓ Geluisterd? Vink af';
    knop.classList.add('licht-op');
  }
});
