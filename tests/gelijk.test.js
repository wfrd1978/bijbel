import { expect, test } from 'vitest';
import { houGelijk, pak, pakUit, voegSamen, zelfde } from '../src/gelijk.js';
import { maakHoofd, ontsleutel, versleutel } from '../src/koppeling/sleutel.js';
import { BIJBEL_STAND } from '../src/koppeling/omzetten.js';

const T = (n) => `2026-12-${String(n).padStart(2, '0')}T10:00:00.000Z`;
const a = (id, tekst, dag, gewijzigd) => ({ id, code: 'PSA', hoofdstuk: 23, vers: '1', tekst, datum: T(dag), ...(gewijzigd ? { gewijzigd: T(gewijzigd) } : {}) });
const stand = (x = {}) => ({ aantekeningen: [], aantekeningenWeg: [], leesplan: {}, leesmomenten: [], markeringen: {}, ...x, statistiek: { gedeelten: {}, luisteren: {}, woorden: {}, ...x.statistiek } });

test('de eerste keer: alles komt bij elkaar', () => {
  const s = voegSamen(
    stand({ aantekeningen: [a('1', 'een', 1)], leesplan: { 1: { ot: '2026-12-01' } }, statistiek: { luisteren: { '2026-12-01': 100 } } }),
    null,
    stand({ aantekeningen: [a('2', 'twee', 2)], leesplan: { 1: { ot: true, nt: '2026-12-02' } }, statistiek: { luisteren: { '2026-12-01': 60 } } })
  );
  expect(s.aantekeningen.map((x) => x.id)).toEqual(['1', '2']);
  expect(s.leesplan).toEqual({ 1: { ot: '2026-12-01', nt: '2026-12-02' } });
  expect(s.statistiek.luisteren).toEqual({ '2026-12-01': 100 });
});

test('aantekeningen: de nieuwste telt, gewist blijft weg, later gewijzigd blijft', () => {
  const basis = stand({ aantekeningen: [a('1', 'oud', 1), a('2', 'weg', 1), a('3', 'x', 1)] });
  const hier = stand({ aantekeningen: [a('1', 'hier', 1, 5), a('2', 'weg', 1), a('3', 'later', 1, 9)] });
  const daar = stand({ aantekeningen: [a('1', 'daar', 1, 4)], aantekeningenWeg: [{ id: '2', op: T(6) }, { id: '3', op: T(6) }] });
  for (const s of [voegSamen(hier, basis, daar), voegSamen(daar, basis, hier)]) {
    expect(Object.fromEntries(s.aantekeningen.map((x) => [x.id, x.tekst]))).toEqual({ 1: 'hier', 3: 'later' });
  }
});

test('leesplan en statistiek: wat je uitvinkt komt niet terug, luistertijd telt op', () => {
  const vol = { leesplan: { 1: { ot: '2026-12-01', nt: '2026-12-01' } }, statistiek: { gedeelten: { '1:ot': { hoe: 'gelezen', tijd: T(1) } }, luisteren: { '2026-12-01': 100 } } };
  const basis = stand(vol);
  const hier = stand({ leesplan: { 1: { nt: '2026-12-01' } }, statistiek: { luisteren: { '2026-12-01': 130 } } });
  const daar = stand({ ...vol, leesplan: { ...vol.leesplan, 2: { ot: '2026-12-02' } }, statistiek: { ...vol.statistiek, luisteren: { '2026-12-01': 150 } } });
  for (const s of [voegSamen(hier, basis, daar), voegSamen(daar, basis, hier)]) {
    expect(s.leesplan).toEqual({ 1: { nt: '2026-12-01' }, 2: { ot: '2026-12-02' } });
    expect(s.statistiek.gedeelten).toEqual({});
    expect(s.statistiek.luisteren).toEqual({ '2026-12-01': 180 });
  }
});

test('markeringen: het nieuwste moment telt, en bij gelijke tijd kiezen beide hetzelfde', () => {
  const x = stand({ markeringen: { 'PSA.1.1': { k: 'goud', op: T(1) }, 'PSA.1.2': { k: 'goud', op: T(1) } } });
  const y = stand({ markeringen: { 'PSA.1.1': { k: null, op: T(2) }, 'PSA.1.2': { k: 'roze', op: T(1) } } });
  expect(voegSamen(x, null, y).markeringen['PSA.1.1'].k).toBe(null);
  expect(zelfde(voegSamen(x, null, y), voegSamen(y, null, x))).toBe(true);
});

test('inpakken en weer uitpakken; rommel wordt geweerd', async () => {
  const s = stand({ aantekeningen: [a('1', 'é'.repeat(50000), 1)], leesmomenten: [{ op: T(1), code: 'PSA', hoofdstuk: 1 }] });
  expect(zelfde(await pakUit(await pak(s)), s)).toBe(true);
  expect((await pakUit(await pak({ aantekeningen: [{ id: 'x', code: 'NEP' }], leesplan: { 9999: { ot: true } } }))).leesplan).toEqual({});
  await expect(pakUit({ versie: 2 })).rejects.toThrow('versie');
});

test('rommel op de server of een andere sleutel verandert hier niets', async () => {
  const { sleutel } = await maakHoofd('een lange zin om te proeven', 'ABCD');
  const { sleutel: ander } = await maakHoofd('nog een lange zin voor straks', 'EFGH');
  const d = await versleutel(ander, 'f', await pak(stand()));
  await expect(ontsleutel(sleutel, 'f', BIJBEL_STAND, d)).rejects.toThrow();
  const rijen = new Map();
  const db = { instellingen: { get: async (k) => rijen.get(k), put: async (r) => rijen.set(r.sleutel, r) }, transaction: (_, __, f) => f() };
  await expect(houGelijk(db, { wolk: { een: async () => ({ id: BIJBEL_STAND, w: 'x', d }) }, sleutel, uid: 'u' })).rejects.toThrow();
  expect(rijen.size).toBe(0);
});
