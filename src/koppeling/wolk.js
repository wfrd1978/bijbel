// De verbinding met Firebase. Hier komt nooit leesbare inhoud langs.
import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, indexedDBLocalPersistence, initializeAuth, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { Bytes, Timestamp, collection, connectFirestoreEmulator, doc, getDoc, getDocs, getFirestore, limit, orderBy, query, runTransaction, serverTimestamp, setDoc, startAfter, where } from 'firebase/firestore/lite';

const PER_KEER = 10;

// `naam` houdt de apps op hetzelfde adres uit elkaar: elk zijn eigen aanmelding.
export async function maakWolk(config, naam = 'notitie') {
  const app = initializeApp(config, naam);
  const auth = initializeAuth(app, { persistence: indexedDBLocalPersistence });
  const fs = getFirestore(app);
  if (import.meta.env.VITE_PROEFSERVER) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    connectFirestoreEmulator(fs, '127.0.0.1', 8080);
  }
  await auth.authStateReady();
  const pad = (...rest) => ['gebruikers', auth.currentUser.uid, ...rest];
  const hoofd = () => doc(fs, ...pad('sleutel', 'hoofd'));
  const inSlot = (s) => ({ zout: Bytes.fromUint8Array(s.zout), rondes: s.rondes, dicht: Bytes.fromUint8Array(s.dicht) });
  const uitSlot = (s) => ({ zout: s.zout.toUint8Array(), rondes: s.rondes, dicht: s.dicht.toUint8Array() });
  const uit = (snap) => {
    const g = snap.data();
    return { id: snap.id, s: g.s, d: g.d.toUint8Array(), w: g.w, t: [g.t.seconds, g.t.nanoseconds] };
  };

  return {
    uid: () => auth.currentUser?.uid ?? null,
    logIn: (mail, wachtwoord) => signInWithEmailAndPassword(auth, mail, wachtwoord),
    logUit: () => signOut(auth),

    async haalSloten() {
      const g = (await getDoc(hoofd())).data();
      return g ? { zin: uitSlot(g.zin), code: uitSlot(g.code) } : null;
    },
    // Nooit een bestaande hoofdsleutel overschrijven: dan zou alles onleesbaar worden.
    maakSloten: (s) =>
      runTransaction(fs, async (t) => {
        if ((await t.get(hoofd())).exists()) throw new Error('bestaat');
        t.set(hoofd(), { zin: inSlot(s.zin), code: inSlot(s.code) });
      }),
    wijzigZin: (s) => setDoc(hoofd(), { zin: inSlot(s.zin), code: inSlot(s.code) }),

    async haal(vanaf, perStuk) {
      const items = collection(fs, ...pad('items'));
      const verder = vanaf ? [where('t', '>', new Timestamp(...vanaf))] : [];
      for (let na = []; ; ) {
        const { docs } = await getDocs(query(items, ...verder, orderBy('t'), ...na, limit(PER_KEER)));
        for (const d of docs) await perStuk(uit(d));
        if (docs.length < PER_KEER) return;
        na = [startAfter(docs.at(-1))];
      }
    },
    async een(id) {
      const snap = await getDoc(doc(fs, ...pad('items', id)));
      return snap.exists() ? uit(snap) : null;
    },
    // Geeft null als het gelukt is, of wat er op de server staat als een ander toestel voor was.
    stuur: ({ id, s, d, w }, bekend) =>
      runTransaction(fs, async (t) => {
        const plek = doc(fs, ...pad('items', id));
        const nu = await t.get(plek);
        if (nu.exists() && !bekend.includes(nu.data().w)) return uit(nu);
        t.set(plek, { s, d: Bytes.fromUint8Array(d), w, t: serverTimestamp() });
        return null;
      }),
  };
}
