// Vertalingen naast elkaar: per vers één rij, met de tekst uit elke vertaling in een eigen kolom.
// Kopjes komen uit de eerste vertaling, als regel over de hele breedte vóór het vers waar ze bij horen.

// Blokken van één hoofdstuk -> [{ v: '3' of '1-2', t: 'tekst', regels: bool, kop?: 'Kopje' }]
// Tekst zonder versnummer hoort bij het vers ervoor; dichtregels blijven aparte regels (\n).
export function versenVan(blokken) {
  const uit = [];
  let kop = '';
  const voeg = (v, t, nieuweRegel) => {
    if (v != null) {
      uit.push({ v: String(v), t: t.trim(), ...(kop ? { kop } : {}) });
      kop = '';
      return;
    }
    const vorige = uit.at(-1);
    if (vorige && t.trim()) vorige.t = `${vorige.t}${nieuweRegel ? '\n' : ' '}${t.trim()}`.trim();
  };
  for (const b of blokken ?? []) {
    if (b.k === 'kop') kop = b.t;
    else if (b.k === 'p') b.v.forEach(([v, t]) => voeg(v, t, false));
    else if (b.k === 'q') b.r.forEach((regel) => regel.forEach(([v, t], i) => voeg(v, t, i === 0)));
  }
  return uit;
}

const eerste = (v) => Number(String(v).split('-')[0]);

// Meerdere vertalingen -> rijen [{ v, kop?, cellen: [tekst of ''] }], op volgorde van het vers.
// Telt een vertaling twee verzen samen ('1-2'), dan staat die tekst bij het eerste vers.
export function versRijen(lijsten) {
  const sleutels = new Map();
  lijsten.forEach((lijst) =>
    lijst.forEach((x) => {
      const n = eerste(x.v);
      if (!sleutels.has(n)) sleutels.set(n, x.v);
    })
  );
  const nummers = [...sleutels.keys()].sort((a, b) => a - b);
  return nummers.map((n) => {
    const cellen = lijsten.map((lijst) => lijst.find((x) => eerste(x.v) === n)?.t ?? '');
    const kop = lijsten[0].find((x) => eerste(x.v) === n)?.kop;
    const labels = lijsten.map((lijst) => lijst.find((x) => eerste(x.v) === n)?.v).filter(Boolean);
    const v = labels.find((l) => l.includes('-')) ?? String(n);
    return { v, ...(kop ? { kop } : {}), cellen };
  });
}
