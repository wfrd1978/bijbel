import { expect, test } from 'vitest';
import { besluit, keurVan, maakItem, nummer, uitBijbel, uitBoeken } from '../src/koppeling/omzetten.js';
import { maakHoofd, ontsleutel } from '../src/koppeling/sleutel.js';
import { stuurEen } from '../src/koppeling/koppeling.js';

// Deze uitkomsten staan ook in de tests van Notitie: zo blijven de drie apps gelijk.
test('de afspraak met Notitie', async () => {
  const [x] = uitBijbel([{ id: 'b1', code: 'JHN', hoofdstuk: 3, vers: '16', tekst: 'Een regel\n- een punt', datum: '2026-12-01T10:00:00.000Z' }]);
  expect([await nummer(x.sleutel), await keurVan(x)]).toEqual(['83001de0-d1c0-4b66-8ab5-504c023d558c', '612f3d43-7e09']);
  expect((await maakItem(undefined, x, await besluit(undefined, x), { van: 'app' })).uit).toEqual({ keur: '612f3d43-7e09', stand: '2026-12-01T10:00:00.000Z', van: 'app' });
});

function nepWolk() {
  const docs = new Map();
  return {
    docs,
    een: async (id) => docs.get(id) ?? null,
    async stuur(doc, bekend) {
      const nu = docs.get(doc.id);
      if (nu && !bekend.includes(nu.w)) return nu;
      docs.set(doc.id, doc);
      return null;
    },
  };
}
const aant = (tekst, gewijzigd) => uitBijbel([{ id: 'b1', code: 'PSA', hoofdstuk: 23, vers: '1', tekst, datum: '2026-12-01T10:00:00.000Z', gewijzigd }])[0];
const boek = (recensie, cover) => uitBoeken([{ id: 1, titel: 'Verzonnen boek', recensie, cover, toegevoegdOp: '2026-01-01T00:00:00Z' }])[0];

test('versturen: nieuw, bijwerken, en wat in Notitie is gewijzigd of gewist blijft zo', async () => {
  const { sleutel } = await maakHoofd('een lange zin om te proeven', 'ABCD');
  const wolk = nepWolk();
  const lees = async (x) => ontsleutel(sleutel, 'n', await nummer(x.sleutel), (await wolk.een(await nummer(x.sleutel))).d);
  const inNotitie = async (x, wat) => {
    const id = await nummer(x.sleutel);
    const { versleutel } = await import('../src/koppeling/sleutel.js');
    wolk.docs.set(id, { id, s: 'n', w: 'notitie', d: await versleutel(sleutel, 'n', { ...(await lees(x)), ...wat }) });
  };
  expect(await stuurEen(wolk, sleutel, aant('een'))).toBe('nieuw');
  expect(new TextDecoder().decode([...wolk.docs.values()][0].d)).not.toContain('Psalm');
  expect(await stuurEen(wolk, sleutel, aant('een'))).toBe('gelijk');
  expect(await stuurEen(wolk, sleutel, aant('twee', '2026-12-05T10:00:00.000Z'))).toBe('bij');
  // Een toestel met een oudere tekst draait dat niet terug.
  expect(await stuurEen(wolk, sleutel, aant('een'))).toBe('gelijk');
  expect((await lees(aant('x'))).tekst).toBe('twee');
  await inNotitie(aant('x'), { tekst: 'zelf gewijzigd' });
  expect(await stuurEen(wolk, sleutel, aant('drie', '2026-12-09T10:00:00.000Z'))).toBe('zelf');
  await inNotitie(aant('x'), { weg: '2026-12-10T10:00:00.000Z' });
  expect(await stuurEen(wolk, sleutel, aant('vier', '2026-12-11T10:00:00.000Z'))).toBe('gelijk');

  const klein = async () => 'data:image/jpeg;base64,AA==';
  expect(await stuurEen(wolk, sleutel, boek('mooi', 'cover'), { klein })).toBe('nieuw');
  expect([...wolk.docs.values()].map((d) => d.s).sort()).toEqual(['f', 'n', 'n']);
  await new Promise((k) => setTimeout(k, 5));
  // Een tweede toestel dat net is gekoppeld, laat het boek staan; na een wijziging daar gaat het wel mee.
  expect(await stuurEen(wolk, sleutel, boek('oude tekst'))).toBe('gelijk');
  expect(await stuurEen(wolk, sleutel, boek('nieuwe tekst'), { eerder: true })).toBe('bij');
  expect((await lees(boek('x'))).tekst).toMatch(/^!\[\]\(foto:.*nieuwe tekst$/s);
});

test('een ander toestel is net voor: dan kijkt hij opnieuw', async () => {
  const { sleutel } = await maakHoofd('een lange zin om te proeven', 'ABCD');
  const wolk = nepWolk();
  const echt = wolk.stuur;
  let keer = 0;
  wolk.stuur = async (doc, bekend) => (keer++ ? echt(doc, bekend) : (await stuurEen({ ...wolk, stuur: echt }, sleutel, aant('ander', '2026-12-02T10:00:00.000Z')), echt(doc, bekend)));
  expect(await stuurEen(wolk, sleutel, aant('hier', '2026-12-03T10:00:00.000Z'))).toBe('bij');
});
