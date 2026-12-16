// Service worker : garde une copie de l'application sur le téléphone
// pour qu'elle s'ouvre et fonctionne sans réseau.
// À chaque mise à jour de l'application, augmentez le numéro de VERSION.
const VERSION = "mes-heures-v4";

const FICHIERS = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/style.css",
  "./js/utils.js",
  "./js/calculs.js",
  "./js/stockage.js",
  "./js/journee.js",
  "./js/mois.js",
  "./js/reglages.js",
  "./js/exports.js",
  "./js/app.js",
  "./js/cloud.js",
  "./lib/jspdf.umd.min.js",
  "./lib/jspdf.plugin.autotable.min.js",
  "./lib/xlsx.full.min.js",
  "./lib/firebase-app-compat.js",
  "./lib/firebase-auth-compat.js",
  "./lib/firebase-firestore-compat.js",
  "./fonts/barlow-latin-400-normal.woff2",
  "./fonts/barlow-latin-500-normal.woff2",
  "./fonts/barlow-latin-600-normal.woff2",
  "./fonts/barlow-condensed-latin-500-normal.woff2",
  "./fonts/barlow-condensed-latin-600-normal.woff2",
  "./fonts/barlow-condensed-latin-700-normal.woff2",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-512.png"
];

// Installation : on met tous les fichiers en cache.
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(VERSION).then((cache) => cache.addAll(FICHIERS)));
  self.skipWaiting();
});

// Activation : on supprime les anciennes versions du cache.
self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((noms) =>
      Promise.all(noms.filter((n) => n !== VERSION).map((n) => caches.delete(n)))
    )
  );
  self.clients.claim();
});

// Requêtes : on sert d'abord le cache (marche hors ligne),
// et on va sur le réseau seulement si le fichier n'y est pas.
self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
  // Les échanges avec Firebase (autres adresses) passent directement par le réseau.
  if (new URL(event.request.url).origin !== self.location.origin) return;
  event.respondWith(
    caches.match(event.request, { ignoreSearch: true }).then(
      (enCache) => enCache || fetch(event.request)
    )
  );
});