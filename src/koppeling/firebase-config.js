// De gegevens van het Firebase-project. Die mogen openbaar zijn: de beveiliging zit in het account,
// de regels (firestore.rules) en de versleuteling.
export default import.meta.env.VITE_PROEFSERVER
  ? { apiKey: 'proef', projectId: 'demo-notitie' }
  : {
      apiKey: 'AIzaSyDdBFyElPKBmYzAb6XbxRESyLTCSWvKV-4',
      authDomain: 'notitie.firebaseapp.com',
      projectId: 'notitie',
      appId: '1:523062107746:web:43c50028186cb212113b3b',
    };
