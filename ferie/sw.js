/* Prima la rete, poi la copia salvata: la pagina resta aggiornata e si apre anche senza connessione. */
var C = "ferie-2", FILE = ["/ferie/", "/ferie/ferie.js", "/ferie/patroni.js", "/ferie/manifest.webmanifest", "/ferie/icona-192.png", "/css/sito.css", "/css/barra.css", "/fonts/inter.woff2"];
self.addEventListener("install", function (e) { e.waitUntil(caches.open(C).then(function (c) { return c.addAll(FILE); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener("activate", function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x.indexOf("ferie-") === 0 && x !== C; }).map(function (x) { return caches.delete(x); })); }).then(function () { return self.clients.claim(); })); });
self.addEventListener("fetch", function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== "GET" || u.origin !== location.origin || FILE.indexOf(u.pathname) < 0) return;
  e.respondWith(fetch(e.request).then(function (r) { if (r.ok) { var k = r.clone(); e.waitUntil(caches.open(C).then(function (c) { return c.put(u.pathname, k); })); } return r; }).catch(function () { return caches.match(u.pathname); }));
});
