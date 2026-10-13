/* Service worker FleetMaster : rend l'application installable et garde
   une copie des fichiers de l'interface. Les appels /api ne sont jamais mis en cache. */
const CACHE = 'fleetmaster-v1';
const ESSENTIELS = ['/', '/manifest.json', '/favicon.png', '/logo_exd.png', '/icons/icon-192.png'];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(CACHE).then((cache) => cache.addAll(ESSENTIELS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((c) => c !== CACHE).map((c) => caches.delete(c))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.startsWith('/api')) return;

  // Pages : toujours la version en ligne, la copie locale seulement hors connexion
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((reponse) => {
          const copie = reponse.clone();
          caches.open(CACHE).then((cache) => cache.put('/', copie));
          return reponse;
        })
        .catch(() => caches.match('/'))
    );
    return;
  }

  // Fichiers statiques (JS, CSS, images) : réseau d'abord, cache en secours
  event.respondWith(
    fetch(request)
      .then((reponse) => {
        if (reponse.ok) {
          const copie = reponse.clone();
          caches.open(CACHE).then((cache) => cache.put(request, copie));
        }
        return reponse;
      })
      .catch(() => caches.match(request))
  );
});
