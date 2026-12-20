// Garde la carte disponible hors ligne (vidéo comprise).
const CACHE = 'carte-202612202049';
const FICHIERS = ['./', 'index.html', 'hologramme.mp4', 'apercu.jpg', 'logo.png', 'icone.png', 'icone-512.png',
  'contact.vcf', 'qr-carte.png', 'qr-contact.png', 'manifest.webmanifest'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

// La vidéo est lue par morceaux (requêtes "Range") : on découpe la copie gardée en cache.
async function morceau(req) {
  const rep = await caches.match('hologramme.mp4');
  if (!rep) return fetch(req);
  const blob = await rep.blob();
  const m = /bytes=(\d+)-(\d*)/.exec(req.headers.get('range'));
  const debut = +m[1], fin = m[2] ? +m[2] : blob.size - 1;
  return new Response(blob.slice(debut, fin + 1), { status: 206, headers: {
    'Content-Type': 'video/mp4', 'Content-Range': `bytes ${debut}-${fin}/${blob.size}`,
    'Content-Length': String(fin - debut + 1), 'Accept-Ranges': 'bytes' } });
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  if (req.headers.has('range')) { e.respondWith(morceau(req)); return; }
  // Réseau d'abord (pour les mises à jour), cache si pas de connexion.
  e.respondWith(fetch(req).then(r => {
    const copie = r.clone(); caches.open(CACHE).then(c => c.put(req, copie)); return r;
  }).catch(() => caches.match(req, { ignoreSearch: true })));
});
