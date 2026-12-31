/* portal/sw.js — Portal Anggota terbuka cepat & bisa dipasang di HP.
 * Halaman & berkas tampilan disimpan; data dari Apps Script TIDAK pernah disimpan. NAIKKAN VERSI setiap rilis. */
var FOTO = '-b8895949';          /* sidik foto tema, diisi alat/bangun-foto.js */
var VERSI = 'ibad-portal-3.0.0' + FOTO;
var INTI = ['./', 'k.html', '../css/responsif.css?v=3.0.0', '../css/app.css?v=3.0.0', '../css/publik.css?v=3.0.0', '../css/bar.css?v=3.0.0', '../css/majelis.css?v=3.0.0', '../css/portal.css?v=3.0.0', '../css/hiasan.css?v=3.0.0', '../js/config.js?v=3.0.0', '../js/responsif.js?v=3.0.0',
  '../js/ikon.js?v=3.0.0', '../js/bar.js?v=3.0.0', '../js/bersama.js?v=3.0.0', '../js/info-majelis.js?v=3.0.0', '../js/publik.js?v=3.0.0', '../js/tema-foto.js?v=3.0.0', '../js/hiasan.js?v=3.0.0', '../js/tema.js?v=3.0.0', '../js/kartu.js?v=3.0.0', '../js/portal.js?v=3.0.0', '../js/portal-fitur.js?v=3.0.0', '../js/portal-kabar.js?v=3.0.0', '../js/vendor/qrcode.js',
  '../assets/logo-putih.png', '../assets/logo-hitam.png', '../assets/logo-emas.png', '../assets/ikon-emas.png', '../assets/lengkung-emas.webp', '../assets/favicon.png'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(INTI).catch(function () { }); }).then(function () { return self.skipWaiting(); })); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf('ibad-portal-') === 0 && k !== VERSI; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (req.mode === 'navigate') {
    /* magic link & kartu NFC: langsung ke portal tanpa menunggu server; token tidak ikut disimpan */
    var k = url.pathname.match(/\/k\/([\w-]{20,})\/?$/);
    /* kartu: k.html yang memutuskan, portal (HP anggota) atau catat hadir (HP panitia) */
    if ((k && /[?&]c=1/.test(url.search)) || /\/k\.html$/.test(url.pathname)) { e.respondWith(caches.match(new URL('k.html', self.location.href).href).then(function (h) { return h || fetch(req); })); return; }
    if (k) { e.respondWith(Response.redirect(new URL('./', self.location.href).href + '#k/' + k[1] + (/[?&]c=1/.test(url.search) ? '/c' : ''), 302)); return; }
    e.respondWith(fetch(req).then(function (r) { var s = r.clone(); if (r.ok) caches.open(VERSI).then(function (c) { c.put('./', s); }); return r; }).catch(function () { return caches.match('./'); }));
    return;
  }
  if (/\/img\/tema\/jadi\//.test(url.pathname)) { e.respondWith(caches.match(req).then(function (hit) { return hit || fetch(req).then(function (r) { if (r && r.ok) { var k = r.clone(); caches.open(VERSI).then(function (c) { c.put(req, k); }); } return r; }); })); return; }
  e.respondWith(caches.match(req).then(function (hit) {
    var net = fetch(req).then(function (r) { if (r && r.ok) { var k = r.clone(); caches.open(VERSI).then(function (c) { c.put(req, k); }); } return r; }).catch(function () { return hit; });
    return hit || net;
  }));
});
