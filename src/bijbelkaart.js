// Deelkaart voor een Bijbelaantekening: het vers in een letter naar keuze op een achtergrond
// naar keuze, je aantekening eronder. Begonnen als kopie uit Uitgelezen (src/bijbelkaart.js);
// de achtergronden (geschilderd of een eigen foto) staan in src/schilder.js. Alles gebeurt op het apparaat.

import { BREED, HOOG, regels, afgerond, naarBlob } from './kaarthulp.js';
import { kaal } from './opmaak.js';
import { schilder, afwerking, laadFoto } from './schilder.js';

export { ACHTERGRONDEN } from './schilder.js';

const LETTER = "'Archivo', -apple-system, system-ui, sans-serif";
const W = BREED;
const H = HOOG;

// De letters voor het vers. sier: de grote letter; lang: voor een lang vers; maat: hoe groot hij oogt.
export const LETTERS = [
  { id: 'handschrift', naam: 'Handschrift', sier: "400 {m}px 'Kaushan', cursive", lang: "italic 500 {m}px 'Cormorant', Georgia, serif", maat: 1, voorbeeld: "font-family:'Kaushan'" },
  { id: 'pen', naam: 'Pen', sier: "600 {m}px 'Caveat', cursive", lang: "600 {m}px 'Caveat', cursive", maat: 1.18, langMaat: 1.25, voorbeeld: "font-family:'Caveat';font-weight:600" },
  { id: 'sierlijk', naam: 'Sierlijk', sier: "400 {m}px 'Great Vibes', cursive", lang: "italic 500 {m}px 'Cormorant', Georgia, serif", maat: 1.2, voorbeeld: "font-family:'Great Vibes'" },
  { id: 'klassiek', naam: 'Klassiek', sier: "italic 500 {m}px 'Cormorant', Georgia, serif", lang: "italic 500 {m}px 'Cormorant', Georgia, serif", maat: 1.05, voorbeeld: "font-family:'Cormorant';font-style:italic;font-weight:500" },
  { id: 'boek', naam: 'Boek', sier: "italic 500 {m}px 'Lora', Georgia, serif", lang: "500 {m}px 'Lora', Georgia, serif", maat: 0.8, langMaat: 0.82, voorbeeld: "font-family:'Lora';font-style:italic;font-weight:500" },
  { id: 'modern', naam: 'Modern', sier: "800 {m}px 'Archivo', -apple-system, sans-serif", lang: "500 {m}px 'Archivo', -apple-system, sans-serif", maat: 0.74, langMaat: 0.8, voorbeeld: "font-family:'Archivo';font-weight:800" },
];
const font = (sjabloon, m) => sjabloon.replace('{m}', Math.round(m));

// De opmaak die je kunt kiezen.
export const STANDAARD_OPMAAK = { letter: 'handschrift', uitlijn: 'midden', grootte: 'normaal', plaats: 'midden', notitie: true };
const GROOTTE = { klein: 0.84, normaal: 1, groot: 1.16 };

// Het begin van het vers in sierschrift, de rest in spatiëring; een lang vers helemaal rustig cursief.
export function versDelen(vers) {
  const tekst = String(vers || '').replace(/\s+/g, ' ').trim();
  if (!tekst) return { sier: '', rest: '' };
  if (tekst.length > 150) return { sier: '', rest: '', lang: tekst };
  const m = /^(.{12,80}?[,;:])\s+(.+)$/.exec(tekst);
  if (m && m[2].length >= 8) return { sier: m[1], rest: m[2] };
  return { sier: tekst, rest: '' };
}

function spatie(ctx, tekst, x, y, ruimte, uitlijn = 'center') {
  // Letters uit elkaar (letterSpacing kan niet overal); midden uitgelijnd.
  const tekens = [...tekst];
  const breed = tekens.reduce((s, t) => s + ctx.measureText(t).width + ruimte, -ruimte);
  let px = uitlijn === 'center' ? x - breed / 2 : x;
  ctx.textAlign = 'left';
  for (const t of tekens) {
    ctx.fillText(t, px, y);
    px += ctx.measureText(t).width + ruimte;
  }
}

function regelsMetSpatie(ctx, tekst, breedte, ruimte) {
  const woorden = tekst.split(' ');
  const maat = (s) => [...s].reduce((t, c) => t + ctx.measureText(c).width + ruimte, -ruimte);
  const uit = [];
  let r = '';
  for (const w of woorden) {
    const p = r ? `${r} ${w}` : w;
    if (maat(p) <= breedte || !r) r = p;
    else {
      uit.push(r);
      r = w;
    }
  }
  if (r) uit.push(r);
  return uit;
}

function teken({ plek, vers, notitie, vertaling, achtergrond, opmaak = {} }) {
  const o = { ...STANDAARD_OPMAAK, ...opmaak };
  const letter = LETTERS.find((l) => l.id === o.letter) ?? LETTERS[0];
  const groot = GROOTTE[o.grootte] ?? 1;
  const links = o.uitlijn === 'links';
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const stijl = schilder(ctx, achtergrond);
  afwerking(ctx, stijl);
  const rand = 90;
  const midden = links ? rand : W / 2;
  const uitlijn = links ? 'left' : 'center';
  ctx.fillStyle = stijl.inkt;
  ctx.textBaseline = 'alphabetic';
  const schaduw = (aan) => {
    ctx.shadowColor = aan && stijl.schaduw ? stijl.schaduw : 'transparent';
    ctx.shadowBlur = aan && stijl.schaduw ? 18 : 0;
    ctx.shadowOffsetY = aan && stijl.schaduw ? 2 : 0;
  };
  schaduw(true);

  // De aantekening onderaan: eerst uitrekenen hoe hoog het vak wordt.
  const tekst = o.notitie ? kaal(notitie).replace(/\s+/g, ' ').trim() : '';
  ctx.font = `500 36px ${LETTER}`;
  const nr = tekst ? regels(ctx, tekst, W - 2 * rand - 72, vers ? 6 : 10) : [];
  const vakH = nr.length ? 52 + nr.length * 50 : 0;
  const voetY = H - 70;
  const vakY = voetY - 50 - vakH;

  // Bovenaan de plek, in spatiëring.
  ctx.font = `700 30px ${LETTER}`;
  ctx.globalAlpha = 0.85;
  spatie(ctx, plek.toUpperCase(), midden, 170, 9, uitlijn);
  ctx.globalAlpha = 1;

  // Het vers: zo groot als past tussen de plek en het vak.
  const boven = 250;
  const ruimte = (vakH ? vakY : voetY) - 60 - boven;
  const d = versDelen(vers);
  ctx.textAlign = uitlijn;
  if (d.lang) {
    const f = (letter.langMaat ?? 1) * groot;
    let maat = 64 * f;
    let r = [];
    for (; maat >= 30 * f; maat -= 4) {
      ctx.font = font(letter.lang, maat);
      r = regels(ctx, `‘${d.lang}’`, W - 2 * rand, 99);
      if (r.length * maat * 1.3 <= ruimte) break;
    }
    r = regels(ctx, `‘${d.lang}’`, W - 2 * rand, Math.max(1, Math.floor(ruimte / (maat * 1.3))));
    const vrij = Math.max(0, ruimte - r.length * maat * 1.3);
    let y = boven + maat + (o.plaats === 'boven' ? vrij / 3 : vrij / 2);
    for (const regel of r) {
      ctx.fillText(regel, midden, y);
      y += maat * 1.3;
    }
  } else if (d.sier || !vers) {
    const sierTekst = d.sier || plek;
    const f = letter.maat * groot;
    let maat = 110 * f;
    let r = [];
    for (; maat >= 50 * f; maat -= 6) {
      ctx.font = font(letter.sier, maat);
      r = regels(ctx, sierTekst, W - 2 * rand, 99);
      if (r.length * maat * 1.15 <= ruimte * (d.rest ? 0.62 : 1)) break;
    }
    // De rest van het vers in spatiëring, eerst uitrekenen voor de hoogte van het geheel.
    ctx.font = `700 ${Math.round(32 * groot)}px ${LETTER}`;
    const rest = d.rest ? regelsMetSpatie(ctx, d.rest.toUpperCase(), W - 2 * rand, 7) : [];
    const restH = rest.length ? 10 + rest.length * 52 * groot : 0;
    const blokH = r.length * maat * 1.15 + restH;
    let y = boven + maat + (o.plaats === 'midden' ? Math.max(0, (ruimte - blokH) / 2) : 0);
    ctx.font = font(letter.sier, maat);
    ctx.textAlign = uitlijn;
    for (const regel of r) {
      ctx.fillText(regel, midden, y);
      y += maat * 1.15;
    }
    if (rest.length) {
      ctx.font = `700 ${Math.round(32 * groot)}px ${LETTER}`;
      y += 10;
      for (const regel of rest) {
        if (y > boven + ruimte + maat) break;
        spatie(ctx, regel, midden, y, 7, uitlijn);
        y += 52 * groot;
      }
    }
  }
  schaduw(false);

  if (vakH) {
    afgerond(ctx, rand, vakY, W - 2 * rand, vakH, 26);
    ctx.fillStyle = stijl.vak;
    ctx.fill();
    ctx.strokeStyle = stijl.rand;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = stijl.inkt;
    ctx.font = `500 36px ${LETTER}`;
    ctx.textAlign = 'left';
    let y = vakY + 64;
    for (const regel of nr) {
      ctx.fillText(regel, rand + 36, y);
      y += 50;
    }
  }

  schaduw(true);
  ctx.fillStyle = stijl.inkt;
  // Duidelijk leesbaar: dat vraagt de BasisBijbel als je een vers op een foto deelt.
  ctx.font = `700 30px ${LETTER}`;
  ctx.globalAlpha = 0.95;
  if (vertaling) spatie(ctx, vertaling, midden, voetY, 1, uitlijn);
  ctx.globalAlpha = 1;
  return c;
}

export async function letterKlaarSier() {
  try {
    await Promise.race([
      Promise.all([document.fonts.load(`700 30px 'Archivo'`), document.fonts.load(`500 36px 'Archivo'`), ...LETTERS.flatMap((l) => [document.fonts.load(font(l.sier, 80)), document.fonts.load(font(l.lang, 60))])]),
      new Promise((k) => setTimeout(k, 2000)),
    ]);
  } catch {
    /* dan de letter van het systeem */
  }
}

// gegevens: { plek: 'Psalmen 25:15', vers: '…', notitie: '…' (Markdown), vertaling: 'NBV21', achtergrond: 'sterren',
//   opmaak: { letter, uitlijn: 'midden' | 'links', grootte: 'klein' | 'normaal' | 'groot', notitie: true } }
export async function maakBijbelkaart(gegevens) {
  await Promise.all([letterKlaarSier(), laadFoto(gegevens.achtergrond)]);
  return naarBlob(teken(gegevens));
}
