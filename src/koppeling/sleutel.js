// Versleutelen op het toestel, met de ingebouwde Web Crypto van de browser.
// Een willekeurige hoofdsleutel versleutelt alles. Die sleutel staat zelf twee keer versleuteld op de
// server: één keer met de sleutelzin en één keer met de herstelcode. Beide verlaten het toestel nooit.
const RONDES = 600_000;
const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // zonder I, L, O en U
const naarBytes = (t) => new TextEncoder().encode(t);

// Hoofdletters en extra spaties tellen niet mee, want het toetsenbord zet die er soms vanzelf bij.
export const netteZin = (zin) => zin.normalize('NFKC').trim().replace(/\s+/g, ' ').toLowerCase();
export const netteCode = (code) => code.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-Z]/g, '');

// 160 willekeurige bits als 32 tekens, in groepjes van vier.
export function maakCode() {
  const b = crypto.getRandomValues(new Uint8Array(32));
  return [...b].map((x) => LETTERS[x & 31]).join('').match(/.{4}/g).join('-');
}

async function sluit(sleutel, bytes, label) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const dicht = await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: naarBytes(label) }, sleutel, bytes);
  const uit = new Uint8Array(12 + dicht.byteLength);
  uit.set(iv);
  uit.set(new Uint8Array(dicht), 12);
  return uit;
}
async function open(sleutel, bytes, label) {
  const alg = { name: 'AES-GCM', iv: bytes.slice(0, 12), additionalData: naarBytes(label) };
  return new Uint8Array(await crypto.subtle.decrypt(alg, sleutel, bytes.slice(12)));
}

async function uitGeheim(geheim, zout, rondes) {
  const basis = await crypto.subtle.importKey('raw', naarBytes(geheim), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: zout, iterations: rondes }, basis, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const importeer = (ruw) => crypto.subtle.importKey('raw', ruw, 'AES-GCM', false, ['encrypt', 'decrypt']);

async function verpak(ruw, geheim, naam, rondes) {
  const zout = crypto.getRandomValues(new Uint8Array(16));
  return { zout, rondes, dicht: await sluit(await uitGeheim(geheim, zout, rondes), ruw, `sleutel/${naam}`) };
}
async function pakUit(slot, geheim, naam) {
  // Een server die een te licht slot teruggeeft vertrouwen we niet.
  if (!(slot.rondes >= RONDES && slot.rondes <= 10 * RONDES)) throw new Error('slot');
  return open(await uitGeheim(geheim, slot.zout, slot.rondes), slot.dicht, `sleutel/${naam}`);
}

// Eerste toestel: nieuwe hoofdsleutel, met de twee sloten voor op de server.
export async function maakHoofd(zin, code) {
  const ruw = crypto.getRandomValues(new Uint8Array(32));
  const [z, c] = await Promise.all([verpak(ruw, netteZin(zin), 'zin', RONDES), verpak(ruw, netteCode(code), 'code', RONDES)]);
  return { sleutel: await importeer(ruw), sloten: { zin: z, code: c } };
}
// Volgend toestel. Een verkeerde zin of code geeft een fout.
export const openMetZin = async (sloten, zin) => importeer(await pakUit(sloten.zin, netteZin(zin), 'zin'));
// Sleutelzin vergeten: met de herstelcode een nieuwe zin instellen. De code blijft geldig.
export async function nieuweZin(sloten, code, zin) {
  const ruw = await pakUit(sloten.code, netteCode(code), 'code');
  return { sleutel: await importeer(ruw), sloten: { ...sloten, zin: await verpak(ruw, netteZin(zin), 'zin', RONDES) } };
}

// Het label hoort bij één item: een versleuteld stuk op een andere plek terugzetten valt op.
export const versleutel = (sleutel, soort, item) => sluit(sleutel, naarBytes(JSON.stringify(item)), `${soort}/${item.id}`);
export async function ontsleutel(sleutel, soort, id, bytes) {
  const item = JSON.parse(new TextDecoder().decode(await open(sleutel, bytes, `${soort}/${id}`)));
  if (item.id !== id) throw new Error('id');
  return item;
}

// Een kopie in een bestand, op slot met een wachtwoord dat je zelf kiest.
export const metWachtwoord = (tekst, wachtwoord) => verpak(naarBytes(tekst), netteZin(wachtwoord), 'kopie', RONDES);
export const zonderWachtwoord = async (slot, wachtwoord) => new TextDecoder().decode(await pakUit(slot, netteZin(wachtwoord), 'kopie'));
