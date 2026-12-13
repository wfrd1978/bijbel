// Hulpjes om een deelkaart te tekenen (uit Uitgelezen, src/deelkaart.js).

export const BREED = 1080;
export const HOOG = 1350;

// Tekst in regels knippen die passen, hooguit `max` regels (de laatste met … als het niet past).
export function regels(ctx, tekst, breedte, max) {
  const woorden = String(tekst || '').split(/\s+/).filter(Boolean);
  const uit = [];
  let regel = '';
  for (const w of woorden) {
    const proef = regel ? `${regel} ${w}` : w;
    if (ctx.measureText(proef).width <= breedte || !regel) regel = proef;
    else {
      uit.push(regel);
      regel = w;
    }
  }
  if (regel) uit.push(regel);
  if (uit.length > max) {
    uit.length = max;
    let laatste = uit[max - 1];
    while (laatste && ctx.measureText(`${laatste}…`).width > breedte) laatste = laatste.slice(0, -1);
    uit[max - 1] = `${laatste.trimEnd()}…`;
  }
  return uit;
}

export function afgerond(ctx, x, y, b, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + b, y, x + b, y + h, r);
  ctx.arcTo(x + b, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + b, y, r);
  ctx.closePath();
}

export const naarBlob = (c) =>
  new Promise((klaar, fout) => {
    try {
      c.toBlob((b) => (b ? klaar(b) : fout(new Error('leeg'))), 'image/jpeg', 0.9);
    } catch (e) {
      fout(e);
    }
  });
