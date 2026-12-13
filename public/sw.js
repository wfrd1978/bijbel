// Service worker: zorgt dat de app snel opent, ook zonder internet.
// Eigen namen (bijbel-…): Uitgelezen en Boeken op hetzelfde adres hebben hun eigen opslag; die blijft ongemoeid.
const CACHE = 'bijbel-v1';
const WACHT_OP_NETWERK = 3000;

self.addEventListener('install', () => self.skipWaiting());

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('bijbel-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

// Bestanden in assets/ hebben een unieke naam per versie: eerst uit de opslag.
async function opslagEerst(request) {
  const bewaard = await caches.match(request, { ignoreVary: true });
  if (bewaard) return bewaard;
  const antwoord = await fetch(request);
  if (antwoord.ok) (await caches.open(CACHE)).put(request, antwoord.clone());
  return antwoord;
}

// Een nieuwe versie van de pagina pas bewaren als alle bestanden van die versie binnen zijn,
// zodat de app ook zonder internet altijd compleet opstart. Daarna oude bestanden weg.
async function bewaarVersie(cache, antwoord) {
  const html = await antwoord.clone().text();
  const basis = self.registration.scope;
  const nodig = new Set([...html.matchAll(/(?:src|href)="([^"]*\/assets\/[^"]+)"/g)].map((m) => new URL(m[1], basis).href));
  for (const adres of [...nodig]) {
    if (!adres.endsWith('.js')) continue;
    const bewaard = await cache.match(adres);
    const code = await (bewaard ?? (await fetch(adres))).clone().text();
    for (const m of code.matchAll(/["'`]\.\/([\w.-]+\.(?:js|css))["'`]/g)) nodig.add(new URL(m[1], adres).href);
  }
  for (const adres of nodig) {
    if (await cache.match(adres)) continue;
    const bestand = await fetch(adres);
    if (!bestand.ok) throw new Error(`Bestand ontbreekt: ${adres}`);
    await cache.put(adres, bestand);
  }
  await cache.put(basis, antwoord);
  for (const oud of await cache.keys()) {
    if (new URL(oud.url).pathname.includes('/assets/') && !nodig.has(oud.url)) await cache.delete(oud);
  }
}

// De app openen: meteen uit de opslag; op de achtergrond de nieuwste versie ophalen.
async function snelOpenen(request, event) {
  const cache = await caches.open(CACHE);
  const pagina = request.mode === 'navigate';
  const bewaard = pagina ? await cache.match(self.registration.scope) : await cache.match(request);
  let opslaan = null;
  const netwerk = fetch(pagina ? self.registration.scope : request, { cache: 'no-cache' }).then((antwoord) => {
    if (antwoord.ok) opslaan = pagina ? bewaarVersie(cache, antwoord.clone()) : cache.put(request, antwoord.clone());
    return antwoord;
  });
  event.waitUntil(netwerk.then(() => opslaan).catch(() => {}));
  if (!bewaard) return netwerk;
  netwerk.catch(() => {});
  return bewaard;
}

// De app vraagt de pagina op om te zien of er een nieuwe versie is: altijd van internet,
// en een nieuwe versie eerst compleet klaarzetten, zodat hij echt klaarstaat als de app het meldt.
async function paginaVanInternet(request) {
  const cache = await caches.open(CACHE);
  try {
    const antwoord = await fetch(request, { cache: 'no-store' });
    if (antwoord.ok) await bewaarVersie(cache, antwoord.clone()).catch(() => {});
    return antwoord;
  } catch {
    return (await cache.match(self.registration.scope)) ?? Response.error();
  }
}
const isPagina = (url) => url.href.split(/[?#]/)[0] === self.registration.scope || url.pathname.endsWith('/index.html');

// De rest: eerst internet; duurt dat te lang of is er geen internet, dan de bewaarde versie.
async function netwerkEerst(request) {
  const cache = await caches.open(CACHE);
  const netwerk = fetch(request, { cache: 'no-cache' }).then((antwoord) => {
    if (antwoord.ok) cache.put(request, antwoord.clone());
    return antwoord;
  });
  const bewaard = await cache.match(request);
  if (!bewaard) return netwerk;
  const teLaat = new Promise((klaar) => setTimeout(() => klaar(bewaard), WACHT_OP_NETWERK));
  return Promise.race([netwerk.then((a) => (a.ok ? a : bewaard)).catch(() => bewaard), teLaat]);
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin) return;
  if (url.pathname.includes('/assets/')) event.respondWith(opslagEerst(request));
  else if (request.mode === 'navigate' || /\/(thema\.js|manifest\.webmanifest)$/.test(url.pathname)) event.respondWith(snelOpenen(request, event));
  else if (isPagina(url)) event.respondWith(paginaVanInternet(request));
  else event.respondWith(netwerkEerst(request));
});
