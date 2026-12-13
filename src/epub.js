// Een epub is een zip-bestand. Dit leest de bestanden eruit, zonder extra bibliotheek: de
// inhoudsopgave van de zip staat achteraan, en ingepakte bestanden pakt de browser zelf uit
// (DecompressionStream). Alles gebeurt op de telefoon; er gaat niets over internet.

async function uitpakken(bytes) {
  const stroom = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
  return new Uint8Array(await new Response(stroom).arrayBuffer());
}

// Geeft een Map van bestandsnaam naar functie die de inhoud (Uint8Array) oplevert.
export function leesZip(buffer) {
  const data = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  // Einde van de inhoudsopgave zoeken (handtekening 0x06054b50), van achteren af.
  let eind = -1;
  for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
    if (data.getUint32(i, true) === 0x06054b50) {
      eind = i;
      break;
    }
  }
  if (eind < 0) throw new Error('Geen geldig epub-bestand.');
  const aantal = data.getUint16(eind + 10, true);
  let p = data.getUint32(eind + 16, true);
  const namen = new TextDecoder();
  const bestanden = new Map();
  for (let n = 0; n < aantal; n++) {
    if (data.getUint32(p, true) !== 0x02014b50) break;
    const methode = data.getUint16(p + 10, true);
    const ingepakt = data.getUint32(p + 20, true);
    const naamLengte = data.getUint16(p + 28, true);
    const extraLengte = data.getUint16(p + 30, true);
    const notitieLengte = data.getUint16(p + 32, true);
    const begin = data.getUint32(p + 42, true);
    const naam = namen.decode(bytes.subarray(p + 46, p + 46 + naamLengte));
    bestanden.set(naam, async () => {
      const lokaalNaam = data.getUint16(begin + 26, true);
      const lokaalExtra = data.getUint16(begin + 28, true);
      const start = begin + 30 + lokaalNaam + lokaalExtra;
      const stuk = bytes.subarray(start, start + ingepakt);
      if (methode === 0) return stuk;
      if (methode === 8) return uitpakken(stuk);
      throw new Error('Onbekende inpakmethode.');
    });
    p += 46 + naamLengte + extraLengte + notitieLengte;
  }
  return bestanden;
}

export async function leesTekst(bestanden, naam) {
  const lees = bestanden.get(naam);
  return lees ? new TextDecoder().decode(await lees()) : '';
}
