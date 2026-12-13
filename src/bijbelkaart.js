// Deelkaart voor een Bijbelaantekening: het vers in sierschrift op een rustige achtergrond,
// je aantekening eronder. Zes achtergronden, allemaal door de app zelf geschilderd
// (geen foto's: geen rechten, geen internet nodig). Alles gebeurt op het apparaat.
// Overgenomen uit Uitgelezen (src/bijbelkaart.js), zodat beide apps dezelfde kaart maken.

import { BREED, HOOG, regels, afgerond, naarBlob } from './kaarthulp.js';
import { kaal } from './opmaak.js';

export const ACHTERGRONDEN = [
  { id: 'sterren', naam: 'Sterrenhemel', staal: 'linear-gradient(170deg, #1c2230, #3a2c33)' },
  { id: 'gras', naam: 'Gras', staal: 'linear-gradient(180deg, #b9cfa8, #34592f)' },
  { id: 'lucht', naam: 'Lucht', staal: 'linear-gradient(180deg, #3b74b0, #b8d4ea)' },
  { id: 'zee', naam: 'Zee', staal: 'linear-gradient(180deg, #9cc9e6 0 44%, #3b97a3 45%)' },
  { id: 'druppels', naam: 'Druppels', staal: 'linear-gradient(170deg, #2e5560, #16303a)' },
  { id: 'lelies', naam: 'Waterlelies', staal: 'linear-gradient(170deg, #2f5a4e, #183730)' },
];

const LETTER = "'Archivo', -apple-system, system-ui, sans-serif";
const SIER = "'Kaushan', 'Snell Roundhand', cursive";
const SCHREEF = "'Cormorant', Georgia, serif";

// Steeds dezelfde 'willekeurige' getallen, zodat de sterren en halmen elke keer gelijk staan.
function toeval(zaad = 7) {
  let s = zaad;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function verloop(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [p, k] of stops) g.addColorStop(p, k);
  return g;
}

function gloed(ctx, x, y, r, kleur, sx = 1, sy = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, kleur);
  g.addColorStop(1, kleur.replace(/[\d.]+\)$/, '0)'));
  ctx.fillStyle = g;
  ctx.fillRect(-r, -r, 2 * r, 2 * r);
  ctx.restore();
}

const W = BREED;
const H = HOOG;

const SCHILDER = {
  sterren(ctx) {
    ctx.fillStyle = verloop(ctx, 0, 0, W * 0.3, H, [[0, '#1c2230'], [0.55, '#252a3a'], [1, '#3a2c33']]);
    ctx.fillRect(0, 0, W, H);
    gloed(ctx, W * 0.7, H * 0.2, 420, 'rgba(120, 150, 90, 0.28)', 1, 0.7);
    gloed(ctx, W * 0.92, H * 1.08, 760, 'rgba(214, 120, 70, 0.55)', 1, 0.65);
    const r = toeval(11);
    for (let i = 0; i < 170; i++) {
      const x = r() * W;
      const y = r() * H * 0.85;
      const m = r() < 0.12 ? 2.6 : 1 + r() * 1.3;
      ctx.fillStyle = r() < 0.18 ? `rgba(255, 220, 150, ${0.6 + r() * 0.4})` : `rgba(255, 255, 255, ${0.35 + r() * 0.6})`;
      ctx.beginPath();
      ctx.arc(x, y, m, 0, Math.PI * 2);
      ctx.fill();
    }
    return { vak: 'rgba(255, 255, 255, 0.11)', schaduw: '' };
  },
  gras(ctx) {
    ctx.fillStyle = verloop(ctx, 0, 0, 0, H, [[0, '#b9cfa8'], [0.38, '#8fb07a'], [0.62, '#5e8a52'], [1, '#34592f']]);
    ctx.fillRect(0, 0, W, H);
    gloed(ctx, W * 0.3, H * 0.06, 560, 'rgba(255, 240, 200, 0.7)', 1, 0.45);
    const r = toeval(5);
    ctx.lineCap = 'round';
    for (let i = 0; i < 900; i++) {
      const x = r() * W;
      const voet = H * (0.55 + r() * 0.5);
      const lengte = 60 + r() * 180;
      const buig = (r() - 0.4) * 40;
      ctx.strokeStyle = r() < 0.5 ? `rgba(30, 70, 30, ${0.12 + r() * 0.2})` : `rgba(200, 225, 160, ${0.08 + r() * 0.12})`;
      ctx.lineWidth = 1.5 + r() * 2;
      ctx.beginPath();
      ctx.moveTo(x, voet);
      ctx.quadraticCurveTo(x + buig * 0.3, voet - lengte * 0.6, x + buig, voet - lengte);
      ctx.stroke();
    }
    return { vak: 'rgba(20, 45, 20, 0.38)', schaduw: 'rgba(20, 40, 20, 0.5)' };
  },
  lucht(ctx) {
    ctx.fillStyle = verloop(ctx, 0, 0, 0, H, [[0, '#3b74b0'], [0.5, '#6a9fd0'], [1, '#b8d4ea']]);
    ctx.fillRect(0, 0, W, H);
    const wolk = (x, y, b) => {
      for (const [dx, dy, s] of [[0, 0, 1], [-0.45, 0.1, 0.7], [0.45, 0.12, 0.75], [0.15, -0.18, 0.6]]) gloed(ctx, x + dx * b, y + dy * b, b * 0.55 * s, 'rgba(255, 255, 255, 0.75)', 1.6, 0.6);
    };
    wolk(W * 0.25, H * 0.6, 360);
    wolk(W * 0.8, H * 0.8, 400);
    wolk(W * 0.72, H * 0.25, 260);
    wolk(W * 0.1, H * 0.92, 300);
    return { vak: 'rgba(25, 60, 100, 0.38)', schaduw: 'rgba(20, 50, 90, 0.55)' };
  },
  zee(ctx) {
    const hor = H * 0.56;
    ctx.fillStyle = verloop(ctx, 0, 0, 0, hor, [[0, '#9cc9e6'], [0.85, '#c8e2f0'], [1, '#e9f2f2']]);
    ctx.fillRect(0, 0, W, hor);
    ctx.fillStyle = verloop(ctx, 0, hor, 0, H, [[0, '#5fb3b8'], [0.35, '#3b97a3'], [0.72, '#63b8b4'], [0.8, '#e8dcc0'], [1, '#d9c7a3']]);
    ctx.fillRect(0, hor, W, H - hor);
    const r = toeval(3);
    for (let i = 0; i < 14; i++) {
      const y = hor + 30 + r() * (H * 0.28);
      gloed(ctx, r() * W, y, 140 + r() * 260, `rgba(255, 255, 255, ${0.18 + ((y - hor) / H) * 0.6})`, 1.8, 0.05);
    }
    gloed(ctx, W * 0.5, H * 0.875, 620, 'rgba(255, 255, 255, 0.75)', 1.4, 0.05);
    return { vak: 'rgba(20, 70, 80, 0.38)', schaduw: 'rgba(20, 60, 80, 0.55)' };
  },
  druppels(ctx) {
    ctx.fillStyle = verloop(ctx, 0, 0, W * 0.3, H, [[0, '#2e5560'], [0.6, '#1d3d48'], [1, '#16303a']]);
    ctx.fillRect(0, 0, W, H);
    gloed(ctx, W * 0.3, H * 0.15, 520, 'rgba(140, 200, 200, 0.22)', 1, 0.8);
    for (const [x, y, n] of [[0.24, 0.66, 6], [0.76, 0.4, 5], [0.62, 0.86, 4], [0.12, 0.25, 3]]) {
      for (let i = 1; i <= n; i++) {
        ctx.strokeStyle = `rgba(255, 255, 255, ${0.16 * (1 - i / (n + 1))})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.ellipse(x * W, y * H, i * 46, i * 20, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    return { vak: 'rgba(255, 255, 255, 0.1)', schaduw: '' };
  },
  lelies(ctx) {
    ctx.fillStyle = verloop(ctx, 0, 0, W * 0.3, H, [[0, '#2f5a4e'], [0.6, '#1f4239'], [1, '#183730']]);
    ctx.fillRect(0, 0, W, H);
    gloed(ctx, W * 0.4, H * 0.18, 560, 'rgba(170, 210, 190, 0.22)', 1, 0.7);
    const blad = (x, y, r, draai, kleur) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(draai);
      ctx.scale(1, 0.55);
      ctx.fillStyle = kleur;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, 0.25, Math.PI * 2 - 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(20, 50, 25, 0.35)';
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    };
    // Bladeren langs de randen, zodat de tekst en je aantekening vrij blijven.
    blad(W * 0.02, H * 0.5, 120, 0.4, '#5a9654');
    blad(W * 0.1, H * 0.6, 70, 2.2, 'rgba(74, 130, 69, 0.85)');
    blad(W * 0.98, H * 0.62, 130, 3.6, '#4f8a4a');
    blad(W * 0.9, H * 0.08, 90, 1.2, 'rgba(90, 150, 84, 0.7)');
    blad(W * 0.04, H * 0.06, 70, 5, 'rgba(90, 150, 84, 0.55)');
    // De bloem: roze bladeren rond een geel hart, op het blad rechts.
    const bx = W * 0.9;
    const by = H * 0.61;
    for (let i = 0; i < 10; i++) {
      ctx.save();
      ctx.translate(bx, by);
      ctx.rotate((i / 10) * Math.PI * 2);
      ctx.scale(1, 0.6);
      ctx.fillStyle = i % 2 ? '#f6d3df' : '#e7a9bf';
      ctx.beginPath();
      ctx.ellipse(0, -34, 16, 38, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#f3cf6b';
    ctx.beginPath();
    ctx.arc(bx, by, 12, 0, Math.PI * 2);
    ctx.fill();
    return { vak: 'rgba(255, 255, 255, 0.1)', schaduw: '' };
  },
};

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

function teken({ plek, vers, notitie, vertaling, achtergrond }) {
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  const stijl = (SCHILDER[achtergrond] ?? SCHILDER.sterren)(ctx);
  const rand = 90;
  ctx.fillStyle = '#fff';
  ctx.textBaseline = 'alphabetic';
  const schaduw = (aan) => {
    ctx.shadowColor = aan && stijl.schaduw ? stijl.schaduw : 'transparent';
    ctx.shadowBlur = aan && stijl.schaduw ? 18 : 0;
    ctx.shadowOffsetY = aan && stijl.schaduw ? 2 : 0;
  };
  schaduw(true);

  // De aantekening onderaan: eerst uitrekenen hoe hoog het vak wordt.
  const tekst = kaal(notitie).replace(/\s+/g, ' ').trim();
  ctx.font = `500 36px ${LETTER}`;
  const nr = tekst ? regels(ctx, tekst, W - 2 * rand - 72, vers ? 6 : 10) : [];
  const vakH = nr.length ? 52 + nr.length * 50 : 0;
  const voetY = H - 70;
  const vakY = voetY - 50 - vakH;

  // Bovenaan de plek, in spatiëring.
  ctx.font = `700 30px ${LETTER}`;
  ctx.globalAlpha = 0.85;
  spatie(ctx, plek.toUpperCase(), W / 2, 170, 9);
  ctx.globalAlpha = 1;

  // Het vers: zo groot als past tussen de plek en het vak.
  const boven = 250;
  const ruimte = (vakH ? vakY : voetY) - 60 - boven;
  const d = versDelen(vers);
  if (d.lang) {
    let maat = 64;
    let r = [];
    for (; maat >= 36; maat -= 4) {
      ctx.font = `italic 500 ${maat}px ${SCHREEF}`;
      r = regels(ctx, `‘${d.lang}’`, W - 2 * rand, 99);
      if (r.length * maat * 1.3 <= ruimte) break;
    }
    r = regels(ctx, `‘${d.lang}’`, W - 2 * rand, Math.max(1, Math.floor(ruimte / (maat * 1.3))));
    let y = boven + maat + Math.max(0, (ruimte - r.length * maat * 1.3) / 3);
    ctx.textAlign = 'center';
    for (const regel of r) {
      ctx.fillText(regel, W / 2, y);
      y += maat * 1.3;
    }
  } else if (d.sier || !vers) {
    const sierTekst = d.sier || plek;
    let maat = 110;
    let r = [];
    for (; maat >= 56; maat -= 6) {
      ctx.font = `400 ${maat}px ${SIER}`;
      r = regels(ctx, sierTekst, W - 2 * rand, 99);
      if (r.length * maat * 1.15 <= ruimte * (d.rest ? 0.62 : 1)) break;
    }
    ctx.font = `400 ${maat}px ${SIER}`;
    let y = boven + maat;
    ctx.textAlign = 'center';
    for (const regel of r) {
      ctx.fillText(regel, W / 2, y);
      y += maat * 1.15;
    }
    if (d.rest) {
      ctx.font = `700 32px ${LETTER}`;
      y += 10;
      for (const regel of regelsMetSpatie(ctx, d.rest.toUpperCase(), W - 2 * rand, 7)) {
        if (y > boven + ruimte) break;
        spatie(ctx, regel, W / 2, y, 7);
        y += 52;
      }
    }
  }
  schaduw(false);

  if (vakH) {
    afgerond(ctx, rand, vakY, W - 2 * rand, vakH, 26);
    ctx.fillStyle = stijl.vak;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#fff';
    ctx.font = `500 36px ${LETTER}`;
    ctx.textAlign = 'left';
    let y = vakY + 64;
    for (const regel of nr) {
      ctx.fillText(regel, rand + 36, y);
      y += 50;
    }
  }

  schaduw(true);
  ctx.fillStyle = '#fff';
  ctx.globalAlpha = 0.7;
  ctx.font = `700 22px ${LETTER}`;
  if (vertaling) spatie(ctx, vertaling.toUpperCase(), W / 2, voetY, 6);
  ctx.globalAlpha = 1;
  return c;
}

export async function letterKlaarSier() {
  try {
    await Promise.race([
      Promise.all([document.fonts.load(`400 80px 'Kaushan'`), document.fonts.load(`italic 500 60px 'Cormorant'`), document.fonts.load(`700 30px 'Archivo'`)]),
      new Promise((k) => setTimeout(k, 2000)),
    ]);
  } catch {
    /* dan de letter van het systeem */
  }
}

// gegevens: { plek: 'Psalmen 25:15', vers: '…', notitie: '…' (Markdown), vertaling: 'NBV21', achtergrond: 'sterren' }
export async function maakBijbelkaart(gegevens) {
  await letterKlaarSier();
  return naarBlob(teken(gegevens));
}
