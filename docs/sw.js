// Immer zuerst das Netz fragen, damit Deals und App aktuell sind. Ohne Netz: letzter Stand.
const LAGER = "trikot-jagd-3";
const HUELLE = ["./", "index.html", "app.css?v=2", "app.js?v=3", "manifest.webmanifest", "data/deals.json", "fonts/archivo-latin-full-normal.woff2", "icons/icon-192.png"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(LAGER).then(c => c.addAll(HUELLE))); });
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x !== LAGER).map(x => caches.delete(x)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  // no-cache: beim Server nachfragen, sonst zeigt der Browser bis zu 10 Minuten eine alte Kopie.
  e.respondWith(fetch(e.request, { cache: "no-cache" }).then(a => {
    if (a.ok) { const kopie = a.clone(); e.waitUntil(caches.open(LAGER).then(c => c.put(e.request, kopie))); }
    return a;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(a => a || Response.error())));
});
