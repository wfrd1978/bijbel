// Achtergronden voor de deelkaart, meestal door de app zelf geschilderd (geen rechten,
// geen internet nodig), plus negen eigen foto's van de eigenaar (groep 'fotos'). Voor een 'foto'-gevoel: ruis voor wolken, mist en water, lagen die in
// de verte vervagen (luchtperspectief), licht dat gloeit, en korrel als op film.
// Alles gebeurt op het apparaat, met steeds dezelfde 'toevallige' getallen.

import { BREED as W, HOOG as H } from './kaarthulp.js';
// Eigen foto's van de eigenaar (rechtenvrij), bijgesneden tot het formaat van de kaart, zonder locatiegegevens.
import rivier from './fotos/rivier.jpg';
import rivierKlein from './fotos/rivier-klein.jpg';
import tegenlicht from './fotos/tegenlicht.jpg';
import tegenlichtKlein from './fotos/tegenlicht-klein.jpg';
import wolken from './fotos/wolken.jpg';
import wolkenKlein from './fotos/wolken-klein.jpg';
import sneeuwbos from './fotos/sneeuwbos.jpg';
import sneeuwbosKlein from './fotos/sneeuwbos-klein.jpg';
import helderWater from './fotos/heldere-rivier.jpg';
import helderWaterKlein from './fotos/heldere-rivier-klein.jpg';
import bergweide from './fotos/bergweide.jpg';
import bergweideKlein from './fotos/bergweide-klein.jpg';
import dennenlaan from './fotos/dennenlaan.jpg';
import dennenlaanKlein from './fotos/dennenlaan-klein.jpg';
import strand from './fotos/strand.jpg';
import strandKlein from './fotos/strand-klein.jpg';
import bergbeek from './fotos/bergbeek.jpg';
import bergbeekKlein from './fotos/bergbeek-klein.jpg';

const FOTOS = { rivier, tegenlicht, wolken, sneeuwbos, 'heldere-rivier': helderWater, bergweide, dennenlaan, strand, bergbeek };

export const ACHTERGRONDEN = [
  { id: 'sterren', groep: 'natuur', naam: 'Sterrenhemel', staal: 'radial-gradient(circle at 60% 40%, #4a4770, #10142a 70%)' },
  { id: 'gras', groep: 'natuur', naam: 'Ochtendgras', staal: 'linear-gradient(180deg, #f3e6b8, #8fb36a 55%, #2f5a2a)' },
  { id: 'lucht', groep: 'natuur', naam: 'Wolkenlucht', staal: 'radial-gradient(circle at 40% 60%, #fff 0 18%, #8fb6e0 45%, #3a6ea8)' },
  { id: 'druppels', groep: 'natuur', naam: 'Regen op het water', staal: 'linear-gradient(170deg, #5d8a92, #1a3a42)' },
  { id: 'lelies', groep: 'natuur', naam: 'Waterlelies', staal: 'radial-gradient(circle at 70% 60%, #f2c6d6 0 12%, #4f8a4a 13% 30%, #1d4038 31%)' },
  { id: 'bergen', groep: 'natuur', naam: 'Bergen', staal: 'linear-gradient(180deg, #7d95bd, #f0c6a0 45%, #6a7690 60%, #2b3446)' },
  { id: 'bos', groep: 'natuur', naam: 'Mistig bos', staal: 'linear-gradient(90deg, #2c4236, #c9d4cc 35% 65%, #2c4236)' },
  { id: 'meer', groep: 'natuur', naam: 'Meer bij avond', staal: 'linear-gradient(180deg, #2b2d5c, #c0607a 35%, #f5a35c 50%, #6b3a52 52%, #24203c)' },
  { id: 'koren', groep: 'natuur', naam: 'Korenveld', staal: 'linear-gradient(180deg, #9cbad8, #f6d9a6 45%, #d9a441 55%, #8a5a1c)' },
  { id: 'sneeuw', groep: 'natuur', naam: 'Winterland', staal: 'linear-gradient(180deg, #b9cde3, #eef3f8 50%, #dfe8f1 70%, #b8c8da)' },
  { id: 'rivier', groep: 'fotos', naam: 'Rivier', staal: `url(${rivierKlein}) center/cover` },
  { id: 'tegenlicht', groep: 'fotos', naam: 'Tegenlicht', staal: `url(${tegenlichtKlein}) center/cover` },
  { id: 'wolken', groep: 'fotos', naam: 'Wolken boven het water', staal: `url(${wolkenKlein}) center/cover` },
  { id: 'sneeuwbos', groep: 'fotos', naam: 'Sneeuwbos', staal: `url(${sneeuwbosKlein}) center/cover` },
  { id: 'heldere-rivier', groep: 'fotos', naam: 'Helder water', staal: `url(${helderWaterKlein}) center/cover` },
  { id: 'bergweide', groep: 'fotos', naam: 'Bergweide', staal: `url(${bergweideKlein}) center/cover` },
  { id: 'dennenlaan', groep: 'fotos', naam: 'Dennenlaan', staal: `url(${dennenlaanKlein}) center/cover` },
  { id: 'strand', groep: 'fotos', naam: 'Strand', staal: `url(${strandKlein}) center/cover` },
  { id: 'bergbeek', groep: 'fotos', naam: 'Bergbeek', staal: `url(${bergbeekKlein}) center/cover` },
  { id: 'linnen', groep: 'rustig', naam: 'Linnen', staal: '#efe7da' },
  { id: 'zand', groep: 'rustig', naam: 'Zand', staal: '#e4d3b6' },
  { id: 'salie', groep: 'rustig', naam: 'Salie', staal: '#cdd8c3' },
  { id: 'mistig', groep: 'rustig', naam: 'Mist', staal: '#e2e7eb' },
  { id: 'klei', groep: 'rustig', naam: 'Klei', staal: '#e6cfc1' },
];

// --- Gereedschap ---

function toeval(zaad = 7) {
  let s = zaad;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

// Ruis: zachte heuvels van toevallige waarden (0..1), en fbm: ruis op meerdere schalen opgeteld.
function maakRuis(zaad) {
  const r = toeval(zaad);
  const p = [...Array(256).keys()];
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [p[i], p[j]] = [p[j], p[i]];
  }
  const perm = new Uint8Array(512);
  for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
  const val = new Float32Array(256).map(() => r());
  const glad = (t) => t * t * (3 - 2 * t);
  return (x, y) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const u = glad(x - xi);
    const v = glad(y - yi);
    const X = xi & 255;
    const Y = yi & 255;
    const a = val[perm[X + perm[Y]]];
    const b = val[perm[X + 1 + perm[Y]]];
    const c = val[perm[X + perm[Y + 1]]];
    const d = val[perm[X + 1 + perm[Y + 1]]];
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
function fbm(n, x, y, oct = 5) {
  let s = 0;
  let a = 0.5;
  let f = 1;
  let t = 0;
  for (let i = 0; i < oct; i++) {
    s += a * n(x * f, y * f);
    t += a;
    a *= 0.5;
    f *= 2.03;
  }
  return s / t;
}
const klem = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const stap = (a, b, x) => {
  const t = klem((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const meng = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// Kleur op plek t (0..1) in een rij [plek, [r, g, b]].
function kleurOp(stops, t) {
  if (t <= stops[0][0]) return stops[0][1];
  for (let i = 1; i < stops.length; i++) {
    if (t <= stops[i][0]) return meng(stops[i - 1][1], stops[i][1], (t - stops[i - 1][0]) / (stops[i][0] - stops[i - 1][0]));
  }
  return stops[stops.length - 1][1];
}
const rgb = (c, a = 1) => `rgba(${c[0] | 0}, ${c[1] | 0}, ${c[2] | 0}, ${a})`;

// Per beeldpunt schilderen, op lagere resolutie en dan zacht vergroot (snel genoeg op een iPad).
// fn(x, y, uit) vult uit = [r, g, b, a] (a van 0 tot 1).
function veld(ctx, schaal, fn, y0 = 0, hoog = H) {
  const bw = Math.ceil(W / schaal);
  const bh = Math.ceil(hoog / schaal);
  const off = document.createElement('canvas');
  off.width = bw;
  off.height = bh;
  const o = off.getContext('2d');
  const img = o.createImageData(bw, bh);
  const d = img.data;
  const uit = [0, 0, 0, 1];
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      uit[3] = 1;
      fn(x * schaal, y0 + y * schaal, uit);
      const i = (y * bw + x) * 4;
      d[i] = uit[0];
      d[i + 1] = uit[1];
      d[i + 2] = uit[2];
      d[i + 3] = uit[3] * 255;
    }
  }
  o.putImageData(img, 0, 0);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(off, 0, y0, W, hoog);
  ctx.restore();
}

// Onscherp tekenen (diepte): klein tekenen en vergroten. Werkt overal, ook zonder canvas-filters.
function wazig(ctx, factor, teken) {
  const off = document.createElement('canvas');
  off.width = Math.ceil(W / factor);
  off.height = Math.ceil(H / factor);
  const o = off.getContext('2d');
  o.scale(1 / factor, 1 / factor);
  teken(o);
  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(off, 0, 0, W, H);
  ctx.restore();
}

function gloed(ctx, x, y, r, kleur, a = 1, sx = 1, sy = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, rgb(kleur, a));
  g.addColorStop(0.4, rgb(kleur, a * 0.45));
  g.addColorStop(1, rgb(kleur, 0));
  ctx.fillStyle = g;
  ctx.fillRect(-r, -r, 2 * r, 2 * r);
  ctx.restore();
}

// Korrel als op film en een donkere rand: dat maakt het 'echter'.
export function afwerking(ctx, { korrel = 10, vignet = 0.35 } = {}) {
  if (vignet) {
    const g = ctx.createRadialGradient(W / 2, H * 0.48, H * 0.28, W / 2, H * 0.5, H * 0.78);
    g.addColorStop(0, 'rgba(0, 0, 0, 0)');
    g.addColorStop(1, `rgba(0, 0, 0, ${vignet})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
  if (korrel) {
    const img = ctx.getImageData(0, 0, W, H);
    const d = img.data;
    let s = 12345;
    for (let i = 0; i < d.length; i += 4) {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      const k = ((s / 0x7fffffff) - 0.5) * korrel;
      d[i] += k;
      d[i + 1] += k;
      d[i + 2] += k;
    }
    ctx.putImageData(img, 0, 0);
  }
}

// Een bergkam of heuvelrij: hoogte per x, dan gevuld tot onderaan.
function kam(ctx, hoogte, kleur) {
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W + 8; x += 6) ctx.lineTo(x, hoogte(x));
  ctx.lineTo(W, H);
  ctx.closePath();
  ctx.fillStyle = kleur;
  ctx.fill();
}

// Een den als silhouet: stam en takken in lagen, met rafelige randen.
function den(ctx, x, voet, hoog, kleur, r) {
  ctx.fillStyle = kleur;
  ctx.fillRect(x - hoog * 0.012, voet - hoog * 0.2, hoog * 0.024, hoog * 0.2);
  const lagen = 9;
  ctx.beginPath();
  for (let i = 0; i < lagen; i++) {
    const t = i / lagen;
    const y = voet - hoog * 0.12 - t * hoog * 0.88;
    const b = hoog * 0.2 * (1 - t) + hoog * 0.02;
    const h = hoog * 0.16;
    ctx.moveTo(x, y - h);
    ctx.lineTo(x - b * (0.85 + r() * 0.3), y + h * 0.15);
    ctx.lineTo(x - b * 0.4, y);
    ctx.lineTo(x - b * (0.6 + r() * 0.3), y + h * 0.3);
    ctx.lineTo(x + b * (0.6 + r() * 0.3), y + h * 0.3);
    ctx.lineTo(x + b * 0.4, y);
    ctx.lineTo(x + b * (0.85 + r() * 0.3), y + h * 0.15);
    ctx.closePath();
  }
  ctx.fill();
}

// Witte tekst met schaduw, of donkere tekst op een licht vlak.
const WIT = (vak, schaduw = 'rgba(0, 0, 0, 0.55)') => ({ inkt: '#ffffff', schaduw, vak, rand: 'rgba(255, 255, 255, 0.22)' });
const DONKER = (inkt, vak = 'rgba(255, 255, 255, 0.5)') => ({ inkt, schaduw: '', vak, rand: 'rgba(0, 0, 0, 0.08)', licht: true });

// --- De natuur ---

const SCHILDER = {
  sterren(ctx) {
    const n = maakRuis(11);
    const m = maakRuis(29);
    const hemel = [[0, [8, 11, 26]], [0.55, [20, 22, 46]], [0.8, [48, 38, 66]], [0.93, [112, 66, 64]], [1, [150, 86, 62]]];
    veld(ctx, 3, (x, y, k) => {
      const c = kleurOp(hemel, y / H);
      // De Melkweg: een schuine band van sterrenstof, met donkere wolken erin.
      const dx = x / W - (0.18 + 0.75 * (1 - y / H));
      const band = Math.exp(-(dx * dx) / (2 * 0.1 * 0.1));
      const stof = klem(fbm(n, x / 230, y / 230, 6) - 0.32) * 1.9;
      const donker = 1 - stap(0.5, 0.72, fbm(m, x / 120 + 3, y / 120, 5)) * 0.85;
      const l = band * stof * donker;
      k[0] = c[0] + l * 175;
      k[1] = c[1] + l * 160;
      k[2] = c[2] + l * 190;
    });
    gloed(ctx, W * 0.55, H * 0.42, 380, [170, 150, 200], 0.18, 1, 1.4);
    gloed(ctx, W * 0.75, H * 1.02, 700, [230, 130, 80], 0.45, 1.2, 0.5);
    const r = toeval(7);
    for (let i = 0; i < 1400; i++) {
      const x = r() * W;
      const y = r() * H * 0.88;
      const dx = x / W - (0.18 + 0.75 * (1 - y / H));
      if (Math.abs(dx) > 0.16 && r() < 0.45) continue;
      const m2 = r();
      const grootte = m2 < 0.015 ? 2.6 : m2 < 0.1 ? 1.6 : 0.7 + r() * 0.6;
      const tint = r();
      ctx.fillStyle = tint < 0.12 ? `rgba(255, 214, 170, ${0.5 + r() * 0.5})` : tint < 0.24 ? `rgba(190, 210, 255, ${0.5 + r() * 0.5})` : `rgba(255, 255, 255, ${0.3 + r() * 0.7})`;
      ctx.beginPath();
      ctx.arc(x, y, grootte, 0, Math.PI * 2);
      ctx.fill();
      if (grootte > 2) gloed(ctx, x, y, 16, [220, 230, 255], 0.35);
    }
    // Heuvels en dennen als silhouet.
    kam(ctx, (x) => H * 0.9 - fbm(n, x / 420, 7.3, 4) * 150, '#0b0d16');
    kam(ctx, (x) => H * 0.95 - fbm(m, x / 260, 2.1, 4) * 90, '#05060b');
    for (let i = 0; i < 9; i++) {
      const x = W * 0.72 + i * 34 + r() * 20;
      den(ctx, x, H * 0.97, 120 + r() * 120, '#05060b', r);
    }
    return { ...WIT('rgba(10, 14, 32, 0.45)', 'rgba(0, 0, 0, 0.7)'), korrel: 9, vignet: 0.3 };
  },

  gras(ctx) {
    // Achtergrond: ochtendlicht en een wazige wei.
    wazig(ctx, 10, (o) => {
      const g = o.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#a8a25a');
      g.addColorStop(0.3, '#b9b867');
      g.addColorStop(0.6, '#6f9447');
      g.addColorStop(1, '#2c5222');
      o.fillStyle = g;
      o.fillRect(0, 0, W, H);
      const r = toeval(3);
      for (let i = 0; i < 40; i++) gloed(o, r() * W, H * (0.35 + r() * 0.6), 80 + r() * 160, r() < 0.5 ? [60, 100, 40] : [150, 180, 90], 0.5);
      gloed(o, W * 0.18, H * 0.1, 420, [255, 240, 196], 0.75);
    });
    // Lichtvlekjes (dauw in het tegenlicht).
    const r = toeval(9);
    for (let i = 0; i < 26; i++) {
      const x = r() * W;
      const y = H * (0.05 + r() * 0.5);
      const s = 18 + r() * 46;
      ctx.fillStyle = `rgba(255, 250, 225, ${0.08 + r() * 0.16})`;
      ctx.beginPath();
      ctx.arc(x, y, s, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255, 255, 240, 0.12)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    const halm = (o, x, voet, lengte, buig, breed, kleur) => {
      o.fillStyle = kleur;
      o.beginPath();
      o.moveTo(x - breed, voet);
      o.quadraticCurveTo(x + buig * 0.3 - breed * 0.5, voet - lengte * 0.6, x + buig, voet - lengte);
      o.quadraticCurveTo(x + buig * 0.3 + breed * 0.5, voet - lengte * 0.6, x + breed, voet);
      o.closePath();
      o.fill();
    };
    // Midden: iets onscherpe halmen.
    wazig(ctx, 3, (o) => {
      for (let i = 0; i < 520; i++) {
        const x = r() * W;
        const l = 220 + r() * 380;
        const t = r();
        halm(o, x, H + 10, l, (r() - 0.45) * 120, 4 + r() * 5, rgb(meng([70, 115, 50], [190, 210, 130], t), 0.55 + r() * 0.3));
      }
    });
    // Voorgrond: scherpe halmen langs de randen, met licht op de punt.
    for (let i = 0; i < 170; i++) {
      const rand = r() < 0.5 ? r() * W * 0.28 : W - r() * W * 0.28;
      const x = i % 3 === 0 ? r() * W : rand;
      const l = 260 + r() * 520;
      const buig = (r() - 0.45) * 160;
      const breed = 5 + r() * 7;
      const g = ctx.createLinearGradient(0, H, 0, H - l);
      g.addColorStop(0, '#1f3d18');
      g.addColorStop(0.6, '#4f7f36');
      g.addColorStop(1, '#d9e6a0');
      halm(ctx, x, H + 10, l, buig, breed, g);
      if (r() < 0.25) {
        const px = x + buig * 0.8;
        const py = H - l * 0.82;
        ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.beginPath();
        ctx.arc(px, py, 3 + r() * 3, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // Warm licht van linksboven.
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    gloed(ctx, W * 0.12, H * 0.06, 560, [255, 220, 150], 0.35);
    ctx.restore();
    return { ...WIT('rgba(25, 50, 20, 0.42)', 'rgba(20, 40, 10, 0.6)'), korrel: 8, vignet: 0.3 };
  },

  lucht(ctx) {
    const n = maakRuis(17);
    const hemel = [[0, [38, 92, 160]], [0.5, [92, 145, 205]], [1, [190, 214, 236]]];
    veld(ctx, 3, (x, y, k) => {
      const c = kleurOp(hemel, y / H);
      // Stapelwolken: dichtheid uit ruis, de onderkant grijzer, de bovenkant in de zon.
      const vorm = 0.62 + 0.5 * stap(0.25, 0.85, y / H);
      const d = fbm(n, x / 520, y / 330, 6) * vorm;
      const dek = stap(0.46, 0.6, d);
      const boven = fbm(n, x / 520, (y - 30) / 330, 6) * vorm;
      const licht = klem((d - boven) * 12 + 0.6);
      const wolk = meng([142, 156, 180], [255, 253, 248], licht);
      const k2 = meng(c, wolk, dek);
      k[0] = k2[0];
      k[1] = k2[1];
      k[2] = k2[2];
    });
    gloed(ctx, W * 0.82, H * 0.1, 560, [255, 250, 230], 0.55);
    return { ...WIT('rgba(30, 60, 100, 0.4)', 'rgba(20, 50, 90, 0.65)'), korrel: 7, vignet: 0.22 };
  },

  druppels(ctx) {
    const n = maakRuis(23);
    // Donker water dat de grijze lucht weerkaatst, in lange zachte banen.
    veld(ctx, 3, (x, y, k) => {
      const t = y / H;
      const basis = meng([120, 150, 158], [22, 52, 60], Math.pow(t, 0.7));
      const baan = fbm(n, x / 700, y / 34, 5);
      const l = stap(0.45, 0.75, baan) * (1 - t * 0.6);
      const c = meng(basis, [200, 215, 220], l * 0.45);
      k[0] = c[0];
      k[1] = c[1];
      k[2] = c[2];
    });
    // Kringen van druppels: licht aan de bovenkant, schaduw aan de onderkant, platter in de verte.
    const r = toeval(4);
    for (let i = 0; i < 34; i++) {
      const y = H * (0.12 + r() * 0.85);
      const x = r() * W;
      const plat = 0.18 + (y / H) * 0.32;
      const ringen = 3 + Math.floor(r() * 4);
      const max = (30 + r() * 120) * (0.5 + y / H);
      for (let j = 1; j <= ringen; j++) {
        const rr = (max * j) / ringen;
        const a = 0.35 * (1 - j / (ringen + 1));
        ctx.lineWidth = 2 + (y / H) * 3;
        ctx.strokeStyle = `rgba(230, 240, 242, ${a})`;
        ctx.beginPath();
        ctx.ellipse(x, y, rr, rr * plat, 0, Math.PI, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(5, 20, 25, ${a * 0.9})`;
        ctx.beginPath();
        ctx.ellipse(x, y + 2, rr, rr * plat, 0, 0, Math.PI);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(240, 248, 250, 0.5)';
      ctx.beginPath();
      ctx.arc(x, y - 2, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    // Vallende regen.
    ctx.lineCap = 'round';
    for (let i = 0; i < 260; i++) {
      const x = r() * W;
      const y = r() * H;
      const l = 30 + r() * 60;
      ctx.strokeStyle = `rgba(230, 240, 245, ${0.06 + r() * 0.12})`;
      ctx.lineWidth = 1 + r() * 1.5;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - l * 0.12, y + l);
      ctx.stroke();
    }
    return { ...WIT('rgba(10, 35, 42, 0.42)', 'rgba(0, 20, 25, 0.6)'), korrel: 8, vignet: 0.35 };
  },

  lelies(ctx) {
    const n = maakRuis(31);
    veld(ctx, 3, (x, y, k) => {
      const t = y / H;
      const basis = meng([44, 78, 72], [14, 36, 32], t);
      const glans = stap(0.5, 0.8, fbm(n, x / 520, y / 46, 5)) * 0.35;
      const c = meng(basis, [150, 190, 180], glans);
      k[0] = c[0];
      k[1] = c[1];
      k[2] = c[2];
    });
    const r = toeval(8);
    const blad = (x, y, s, draai) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(1, 0.58);
      ctx.rotate(draai);
      // schaduw op het water
      ctx.fillStyle = 'rgba(0, 15, 10, 0.35)';
      ctx.beginPath();
      ctx.moveTo(6, 10);
      ctx.arc(6, 10, s, 0.22, Math.PI * 2 - 0.06);
      ctx.closePath();
      ctx.fill();
      const g = ctx.createRadialGradient(-s * 0.3, -s * 0.3, s * 0.1, 0, 0, s);
      g.addColorStop(0, '#8cc06e');
      g.addColorStop(0.7, '#4f8a42');
      g.addColorStop(1, '#2f5d2c');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, s, 0.22, Math.PI * 2 - 0.06);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(210, 235, 170, 0.28)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        const h = 0.4 + (i / 14) * (Math.PI * 2 - 0.6);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(h) * s * 0.95, Math.sin(h) * s * 0.95);
        ctx.stroke();
      }
      ctx.restore();
    };
    const bloem = (x, y, s) => {
      gloed(ctx, x, y, s * 2.2, [255, 220, 235], 0.25);
      for (const [laag, aantal, lengte, kleur1, kleur2] of [
        [0, 12, 1, '#f9e3ea', '#d98aa8'],
        [1, 9, 0.8, '#fff5f8', '#e7a9bf'],
        [2, 7, 0.55, '#ffffff', '#f1c3d3'],
      ]) {
        for (let i = 0; i < aantal; i++) {
          ctx.save();
          ctx.translate(x, y);
          ctx.rotate((i / aantal) * Math.PI * 2 + laag * 0.3);
          ctx.scale(1, 0.62);
          const g = ctx.createLinearGradient(0, 0, 0, -s * lengte * 1.9);
          g.addColorStop(0, kleur2);
          g.addColorStop(1, kleur1);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.ellipse(0, -s * lengte, s * 0.32, s * lengte, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
      const g = ctx.createRadialGradient(x, y, 0, x, y, s * 0.35);
      g.addColorStop(0, '#fff0a0');
      g.addColorStop(1, '#e0a92a');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, s * 0.32, 0, Math.PI * 2);
      ctx.fill();
    };
    // Bladeren langs de randen, zodat het midden vrij blijft voor de tekst.
    for (const [x, y, s] of [[0.04, 0.5, 170], [0.12, 0.66, 110], [0.96, 0.62, 180], [0.88, 0.08, 120], [0.06, 0.06, 100], [0.98, 0.9, 140], [0.2, 0.95, 120], [0.75, 0.98, 90], [0.55, 0.05, 70]]) blad(W * x, H * y, s, r() * 6);
    bloem(W * 0.88, H * 0.59, 58);
    bloem(W * 0.1, H * 0.47, 40);
    return { ...WIT('rgba(10, 30, 26, 0.45)', 'rgba(0, 15, 10, 0.6)'), korrel: 8, vignet: 0.35 };
  },

  bergen(ctx) {
    const n = maakRuis(41);
    const hemel = [[0, [96, 122, 168]], [0.3, [170, 170, 196]], [0.5, [244, 200, 168]], [0.62, [250, 218, 180]]];
    veld(ctx, 3, (x, y, k) => {
      const c = kleurOp(hemel, y / H);
      const wolk = stap(0.55, 0.75, fbm(n, x / 500, y / 90 + 9, 5)) * (1 - stap(0.25, 0.5, y / H)) * 0.4;
      const c2 = meng(c, [255, 236, 220], wolk);
      k[0] = c2[0];
      k[1] = c2[1];
      k[2] = c2[2];
    });
    gloed(ctx, W * 0.66, H * 0.5, 420, [255, 225, 170], 0.8);
    const nevel = [246, 212, 186];
    const berg = [38, 48, 66];
    const lagen = 6;
    for (let i = 0; i < lagen; i++) {
      const t = i / (lagen - 1);
      const basis = H * (0.5 + t * 0.4);
      const hoogte = (1 - t) * 260 + 90;
      const kleur = meng(nevel, berg, 0.22 + t * 0.78);
      kam(ctx, (x) => {
        let s = 0;
        let a = 1;
        let f = 1;
        for (let o = 0; o < 5; o++) {
          s += a * (1 - Math.abs(2 * n((x / 520) * f + i * 13.7, i * 3.1) - 1));
          a *= 0.5;
          f *= 2.1;
        }
        return basis - (s / 1.94) * hoogte;
      }, rgb(kleur));
      // Mist in het dal boven de volgende rij.
      const g = ctx.createLinearGradient(0, basis - 40, 0, basis + 90);
      g.addColorStop(0, rgb(nevel, 0));
      g.addColorStop(0.6, rgb(nevel, 0.32 * (1 - t * 0.6)));
      g.addColorStop(1, rgb(nevel, 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, basis - 40, W, 130);
    }
    return { ...WIT('rgba(30, 36, 52, 0.42)', 'rgba(20, 24, 40, 0.6)'), korrel: 8, vignet: 0.3 };
  },

  bos(ctx) {
    const mist = [205, 214, 206];
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#e3e9e2');
    g.addColorStop(0.6, '#c6d1c7');
    g.addColorStop(1, '#8fa396');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const r = toeval(13);
    const lagen = 5;
    for (let i = 0; i < lagen; i++) {
      const t = i / (lagen - 1);
      const kleur = rgb(meng(mist, [24, 40, 30], 0.18 + t * 0.8));
      const doe = (o) => {
        const aantal = 16 - i * 2;
        for (let j = 0; j < aantal; j++) {
          // Hoe dichterbij, hoe meer naar de randen: het midden blijft mistig en open.
          let x = r() * W;
          if (i >= 2) x = r() < 0.5 ? r() * W * (0.36 - i * 0.03) : W - r() * W * (0.36 - i * 0.03);
          den(o, x, H * (0.72 + t * 0.3), H * (0.3 + t * 0.32) * (0.75 + r() * 0.4), kleur, r);
        }
      };
      if (i < 2) wazig(ctx, 3 - i, doe);
      else if (i === lagen - 1) wazig(ctx, 2, doe);
      else doe(ctx);
      const m = ctx.createLinearGradient(0, H * 0.55, 0, H);
      m.addColorStop(0, rgb(mist, 0));
      m.addColorStop(1, rgb(mist, 0.28 * (1 - t)));
      ctx.fillStyle = m;
      ctx.fillRect(0, H * 0.55, W, H * 0.45);
    }
    // Zonnestralen door de mist.
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.translate(W * (0.15 + i * 0.13), -40);
      ctx.rotate(-0.42 + r() * 0.08);
      const b = 40 + r() * 70;
      const s = ctx.createLinearGradient(0, 0, 0, H * 1.3);
      s.addColorStop(0, 'rgba(255, 250, 225, 0.14)');
      s.addColorStop(1, 'rgba(255, 250, 225, 0)');
      ctx.fillStyle = s;
      ctx.fillRect(-b / 2, 0, b, H * 1.3);
      ctx.restore();
    }
    ctx.restore();
    return { ...DONKER('#18261e', 'rgba(240, 245, 240, 0.55)'), korrel: 8, vignet: 0.25 };
  },

  meer(ctx) {
    const n = maakRuis(53);
    const hor = H * 0.56;
    const hemel = [[0, [36, 36, 84]], [0.35, [120, 66, 112]], [0.7, [214, 104, 104]], [0.9, [246, 160, 92]], [1, [252, 206, 130]]];
    const zon = [W * 0.5, hor - 70];
    veld(ctx, 3, (x, y, k) => {
      let c;
      if (y < hor) {
        c = kleurOp(hemel, y / hor);
        const wolk = stap(0.55, 0.78, fbm(n, x / 520, y / 60, 5)) * 0.45 * stap(0.2, 0.8, y / hor);
        c = meng(c, [255, 170, 140], wolk);
      } else {
        // Het water weerkaatst de lucht, met golfjes en een baan van zonlicht.
        const diep = (y - hor) / (H - hor);
        const golf = (fbm(n, x / 260, y / (6 + diep * 30), 4) - 0.5) * 60 * (0.3 + diep);
        const spiegel = klem(hor - (y - hor) * 1.2 - golf, 0, hor - 1);
        c = meng(kleurOp(hemel, spiegel / hor), [30, 22, 50], 0.35 + diep * 0.4);
        const baan = Math.exp(-Math.pow((x - zon[0]) / (40 + diep * 260), 2));
        const glinster = stap(0.55, 0.75, fbm(n, x / 30, y / 6, 3));
        c = meng(c, [255, 220, 160], klem(baan * (0.25 + glinster * 0.9)));
      }
      k[0] = c[0];
      k[1] = c[1];
      k[2] = c[2];
    });
    gloed(ctx, zon[0], zon[1], 420, [255, 200, 140], 0.55);
    gloed(ctx, zon[0], zon[1], 70, [255, 245, 220], 1);
    // De overkant: een lage rij bomen als silhouet, met spiegeling.
    ctx.beginPath();
    ctx.moveTo(0, hor + 2);
    for (let x = 0; x <= W + 6; x += 6) ctx.lineTo(x, hor - 6 - Math.pow(fbm(n, x / 90, 4.4, 4), 2) * 60);
    ctx.lineTo(W, hor + 2);
    ctx.closePath();
    ctx.fillStyle = '#2a1a2e';
    ctx.fill();
    const s = ctx.createLinearGradient(0, hor, 0, hor + 50);
    s.addColorStop(0, 'rgba(42, 26, 46, 0.7)');
    s.addColorStop(1, 'rgba(42, 26, 46, 0)');
    ctx.fillStyle = s;
    ctx.fillRect(0, hor, W, 50);
    return { ...WIT('rgba(30, 20, 46, 0.42)', 'rgba(20, 10, 30, 0.6)'), korrel: 8, vignet: 0.32 };
  },

  koren(ctx) {
    const n = maakRuis(61);
    const hor = H * 0.5;
    const hemel = [[0, [130, 168, 208]], [0.6, [222, 212, 190]], [1, [250, 222, 168]]];
    veld(ctx, 3, (x, y, k) => {
      let c;
      if (y < hor) {
        c = kleurOp(hemel, y / hor);
        const wolk = stap(0.58, 0.78, fbm(n, x / 600, y / 80, 5)) * 0.5;
        c = meng(c, [255, 248, 235], wolk);
      } else {
        // Het veld: goud, met lange stengels die naar voren groter worden.
        const diep = (y - hor) / (H - hor);
        const basis = kleurOp([[0, [222, 184, 112]], [0.25, [236, 186, 86]], [0.7, [196, 132, 46]], [1, [130, 82, 26]]], diep);
        const streep = fbm(n, x / (3 + diep * 22), y / (30 + diep * 200), 4);
        c = meng(basis, streep > 0.5 ? [255, 232, 160] : [110, 66, 18], klem(Math.abs(streep - 0.5) * 1.8));
      }
      k[0] = c[0];
      k[1] = c[1];
      k[2] = c[2];
    });
    // Bomen aan de horizon, blauw in de verte.
    ctx.beginPath();
    ctx.moveTo(0, hor + 4);
    for (let x = 0; x <= W + 6; x += 6) ctx.lineTo(x, hor + 4 - Math.max(0, fbm(n, x / 90, 3.3, 4) - 0.3) * 130);
    ctx.lineTo(W, hor + 4);
    ctx.closePath();
    ctx.fillStyle = 'rgba(92, 112, 100, 0.8)';
    ctx.fill();
    gloed(ctx, W * 0.85, hor - 30, 520, [255, 215, 150], 0.6);
    // Aren op de voorgrond.
    const r = toeval(2);
    const aren = (ctx, aantal, lmin, lvar, s) => {
    for (let i = 0; i < aantal; i++) {
      const x = r() * W;
      const voet = H + 20;
      const l = lmin + r() * lvar;
      const top = voet - l;
      const buig = (r() - 0.5) * 60;
      ctx.strokeStyle = `rgba(150, 100, 30, ${0.6 + r() * 0.3})`;
      ctx.lineWidth = 2.5 * s;
      ctx.beginPath();
      ctx.moveTo(x, voet);
      ctx.quadraticCurveTo(x, top + l * 0.4, x + buig, top);
      ctx.stroke();
      for (let j = 0; j < 9; j++) {
        const t = j / 9;
        const px = x + buig + (r() - 0.5) * 2;
        const py = top - 12 * s - t * 60 * s;
        const g = ctx.createLinearGradient(px, py - 10 * s, px, py + 10 * s);
        g.addColorStop(0, '#fbe3a2');
        g.addColorStop(1, '#b8812e');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(px + (j % 2 ? 4 : -4) * s, py, 4 * s, 10 * s, j % 2 ? 0.35 : -0.35, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    };
    wazig(ctx, 3, (o) => aren(o, 220, 120, 160, 0.8));
    aren(ctx, 26, 200, 220, 1);
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    gloed(ctx, W * 0.85, hor, 900, [255, 190, 110], 0.28);
    ctx.restore();
    return { ...WIT('rgba(70, 44, 12, 0.4)', 'rgba(60, 35, 5, 0.65)'), korrel: 8, vignet: 0.3 };
  },

  sneeuw(ctx) {
    const n = maakRuis(71);
    const g = ctx.createLinearGradient(0, 0, 0, H * 0.6);
    g.addColorStop(0, '#a9bfd8');
    g.addColorStop(1, '#eef2f6');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    gloed(ctx, W * 0.3, H * 0.22, 420, [255, 248, 235], 0.6);
    const r = toeval(6);
    const heuvel = (basis, hoogte, zaad, licht, schaduw) => {
      const h = (x) => basis - fbm(n, x / 520 + zaad, zaad, 4) * hoogte;
      kam(ctx, h, licht);
      // Zachte blauwe schaduw aan één kant.
      const s = ctx.createLinearGradient(0, basis - hoogte, W, basis);
      s.addColorStop(0, 'rgba(255, 255, 255, 0)');
      s.addColorStop(1, schaduw);
      kam(ctx, h, s);
      return h;
    };
    heuvel(H * 0.62, 170, 1.3, '#cdd9e6', 'rgba(120, 145, 175, 0.35)');
    const midden = heuvel(H * 0.74, 160, 4.7, '#e6edf4', 'rgba(140, 165, 195, 0.4)');
    for (let i = 0; i < 14; i++) {
      const x = r() < 0.35 ? r() * W * 0.12 : W - r() * W * 0.22;
      den(ctx, x, midden(x) + 14, 70 + r() * 90, `rgba(40, 60, 62, ${0.75 + r() * 0.2})`, r);
    }
    heuvel(H * 0.9, 150, 8.2, '#f6f9fc', 'rgba(150, 175, 205, 0.45)');
    // Vallende sneeuw: wazig dichtbij, scherp ver weg.
    wazig(ctx, 4, (o) => {
      for (let i = 0; i < 40; i++) {
        o.fillStyle = `rgba(255, 255, 255, ${0.5 + r() * 0.4})`;
        o.beginPath();
        o.arc(r() * W, r() * H, 10 + r() * 14, 0, Math.PI * 2);
        o.fill();
      }
    });
    for (let i = 0; i < 300; i++) {
      ctx.fillStyle = `rgba(255, 255, 255, ${0.5 + r() * 0.5})`;
      ctx.beginPath();
      ctx.arc(r() * W, r() * H, 1.5 + r() * 3, 0, Math.PI * 2);
      ctx.fill();
    }
    return { ...DONKER('#1f3046', 'rgba(255, 255, 255, 0.5)'), korrel: 6, vignet: 0.12 };
  },
};

// --- Rustig: één zachte kleur, met een heel klein beetje structuur ---

const EFFEN = {
  linnen: { kleur: [239, 232, 220], inkt: '#3a3329', weefsel: true },
  zand: { kleur: [228, 211, 182], inkt: '#3d3224' },
  salie: { kleur: [205, 216, 195], inkt: '#26332a' },
  mistig: { kleur: [226, 231, 235], inkt: '#28323a' },
  klei: { kleur: [230, 207, 193], inkt: '#3f2c24' },
};
function effen(ctx, id) {
  const e = EFFEN[id];
  const n = maakRuis(3);
  veld(ctx, 4, (x, y, k) => {
    const v = (fbm(n, x / 300, y / 300, 4) - 0.5) * 10;
    k[0] = e.kleur[0] + v;
    k[1] = e.kleur[1] + v;
    k[2] = e.kleur[2] + v;
  });
  if (e.weefsel) {
    // Fijn weefsel: dunne draadjes die niet overal even sterk zijn.
    const r = toeval(5);
    ctx.fillStyle = '#7a6a50';
    for (let y = 0; y < H; y += 3) {
      ctx.globalAlpha = 0.012 + r() * 0.03;
      ctx.fillRect(0, y, W, 1);
    }
    for (let x = 0; x < W; x += 3) {
      ctx.globalAlpha = 0.012 + r() * 0.03;
      ctx.fillRect(x, 0, 1, H);
    }
    ctx.globalAlpha = 1;
  }
  return { ...DONKER(e.inkt, 'rgba(255, 255, 255, 0.42)'), korrel: 7, vignet: 0.06 };
}

// --- Foto's ---
// Een foto moet eerst geladen zijn (laadFoto) voordat hij getekend kan worden.
const fotoBeeld = {};
const fotoBezig = {};
export function laadFoto(id) {
  if (!FOTOS[id]) return Promise.resolve(null);
  fotoBezig[id] ??= new Promise((klaar) => {
    const img = new Image();
    img.onload = () => klaar((fotoBeeld[id] = img));
    img.onerror = () => {
      delete fotoBezig[id];
      klaar(null);
    };
    img.src = FOTOS[id];
  });
  return fotoBezig[id];
}
function foto(ctx, id) {
  const img = fotoBeeld[id];
  if (img) {
    const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
    const b = img.naturalWidth * s;
    const h = img.naturalHeight * s;
    ctx.drawImage(img, (W - b) / 2, (H - h) / 2, b, h);
  } else {
    ctx.fillStyle = '#3b5b7d';
    ctx.fillRect(0, 0, W, H);
  }
  // Een zachte donkere waas, zodat witte letters goed leesbaar zijn op lucht en water.
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, 'rgba(10, 20, 35, 0.38)');
  g.addColorStop(0.5, 'rgba(10, 20, 35, 0.22)');
  g.addColorStop(1, 'rgba(10, 20, 35, 0.45)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  return { ...WIT('rgba(12, 22, 38, 0.42)', 'rgba(0, 0, 0, 0.7)'), korrel: 4, vignet: 0.25 };
}

// Schildert de achtergrond en geeft de stijl voor de tekst terug.
export function schilder(ctx, id) {
  if (FOTOS[id]) return foto(ctx, id);
  if (EFFEN[id]) return effen(ctx, id);
  return (SCHILDER[id] ?? SCHILDER.sterren)(ctx);
}
