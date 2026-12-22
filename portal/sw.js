/* portal/sw.js — Portal Anggota terbuka cepat & bisa dipasang di HP.
 * Halaman & berkas tampilan disimpan; data dari Apps Script TIDAK pernah disimpan. NAIKKAN VERSI setiap rilis. */
var VERSI = 'ibad-portal-2.2.1';
var INTI = ['./', '../css/responsif.css?v=2.2.1', '../css/app.css?v=2.2.1', '../css/publik.css?v=2.2.1', '../js/config.js?v=2.2.1', '../js/responsif.js?v=2.2.1',
  '../js/ikon.js?v=2.2.1', '../js/bersama.js?v=2.2.1', '../js/publik.js?v=2.2.1', '../js/tema.js?v=2.2.1', '../js/kartu.js?v=2.2.1', '../js/portal.js?v=2.2.1',
  '../assets/logo-putih.png', '../assets/logo-hitam.png', '../assets/logo-emas.png', '../assets/ikon-emas.png', '../assets/lengkung-emas.webp', '../assets/favicon.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(INTI).catch(function () { }); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('ibad-portal-') === 0 && k !== VERSI; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (r) { var k = r.clone(); caches.open(VERSI).then(function (c) { c.put('./', k); }); return r; }).catch(function () { return caches.match('./'); }));
    return;
  }
  e.respondWith(caches.match(req).then(function (hit) {
    var net = fetch(req).then(function (r) { if (r && r.ok) { var k = r.clone(); caches.open(VERSI).then(function (c) { c.put(req, k); }); } return r; }).catch(function () { return hit; });
    return hit || net;
  }));
});
