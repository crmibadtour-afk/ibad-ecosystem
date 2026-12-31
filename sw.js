/* sw.js — menyimpan berkas aplikasi di perangkat agar terbuka instan.
 * Permintaan ke Apps Script (data) TIDAK pernah disimpan. NAIKKAN VERSI setiap rilis. */
var AWALAN = 'ibad-eco-';
var FOTO = '-b8895949';          /* sidik foto tema, diisi alat/bangun-foto.js */
var VERSI = AWALAN + '3.0.0' + FOTO;
var INTI = [
  './',
  'index.html',
  'verifikasi.html',
  'manifest.webmanifest',
  'css/responsif.css?v=3.0.0',
  'css/app.css?v=3.0.0',
  'css/bar.css?v=3.0.0',
  'css/majelis.css?v=3.0.0',
  'css/fitur.css?v=3.0.0',
  'css/hiasan.css?v=3.0.0',
  'js/config.js?v=3.0.0',
  'js/responsif.js?v=3.0.0',
  'js/ikon.js?v=3.0.0',
  'js/bar.js?v=3.0.0',
  'js/bersama.js?v=3.0.0',
  'js/info-majelis.js?v=3.0.0',
  'js/data.js?v=3.0.0',
  'js/jaga.js?v=3.0.0',
  'js/tema-foto.js?v=3.0.0',
  'js/hiasan.js?v=3.0.0',
  'js/tema.js?v=3.0.0',
  'js/ui.js?v=3.0.0',
  'js/grafik.js?v=3.0.0',
  'js/xlsx-tulis.js?v=3.0.0',
  'js/wafat.js?v=3.0.0',
  'js/rincian.js?v=3.0.0',
  'js/aksi-umum.js?v=3.0.0',
  'js/manifest.js?v=3.0.0',
  'js/hal-beranda.js?v=3.0.0',
  'js/hal-ruang.js?v=3.0.0',
  'js/hal-grup.js?v=3.0.0',
  'js/hal-impor.js?v=3.0.0',
  'js/hal-kontak-cek.js?v=3.0.0',
  'js/hal-lain.js?v=3.0.0',
  'js/hal-pengaturan.js?v=3.0.0',
  'js/kartu.js?v=3.0.0',
  'js/pindai.js?v=3.0.0',
  'js/resepsi.js?v=3.0.0',
  'js/hal-atur.js?v=3.0.0',
  'js/hal-keamanan.js?v=3.0.0',
  'js/hal-anggota.js?v=3.0.0',
  'js/anggota-massal.js?v=3.0.0',
  'js/hal-layanan.js?v=3.0.0',
  'js/hal-majelis.js?v=3.0.0',
  'js/hal-majelis-laporan.js?v=3.0.0',
  'js/hal-hadir-lama.js?v=3.0.0',
  'js/hal-poin.js?v=3.0.0',
  'js/hal-komisi.js?v=3.0.0',
  'js/hal-tautan.js?v=3.0.0',
  'js/hal-tugas.js?v=3.0.0', 'js/hal-banner.js?v=3.0.0', 'js/hal-cetak.js?v=3.0.0',
  'js/hal-peta.js?v=3.0.0',
  'js/hal-klaim.js?v=3.0.0',
  'js/hal-monitor.js?v=3.0.0',
  'js/hal-prospek.js?v=3.0.0',
  'js/hal-bantuan.js?v=3.0.0',
  'js/masuk-google.js?v=3.0.0',
  'js/app.js?v=3.0.0',
  'assets/logo-emas.png',
  'assets/logo-hitam.png',
  'assets/logo-putih.png',
  'assets/ikon-emas.png',
  'assets/favicon.png',
  'assets/ikon-192.png'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(INTI).catch(function () { }); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k.indexOf(AWALAN) === 0 && k !== VERSI; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  /* Portal Anggota, Halaman Absensi, dan Formulir punya halaman sendiri: jangan dibelokkan ke App Kantor */
  if (/\/(portal|absen|daftar)\//.test(url.pathname)) return;
  if (req.mode === 'navigate') {
    e.respondWith(fetch(req).then(function (r) { var k = r.clone(); caches.open(VERSI).then(function (c) { c.put(url.pathname.indexOf('verifikasi') > -1 ? 'verifikasi.html' : 'index.html', k); }); return r; })
      .catch(function () { return caches.match(url.pathname.indexOf('verifikasi') > -1 ? 'verifikasi.html' : 'index.html'); }));
    return;
  }
  /* foto tema: namanya memuat sidik isi, jadi yang sudah tersimpan tidak perlu diperiksa ulang ke server */
  if (/\/img\/tema\/jadi\//.test(url.pathname)) { e.respondWith(caches.match(req).then(function (hit) { return hit || fetch(req).then(function (r) { if (r && r.ok) { var k = r.clone(); caches.open(VERSI).then(function (c) { c.put(req, k); }); } return r; }); })); return; }
  e.respondWith(caches.match(req).then(function (hit) {
    var net = fetch(req).then(function (r) { if (r && r.ok) { var k = r.clone(); caches.open(VERSI).then(function (c) { c.put(req, k); }); } return r; }).catch(function () { return hit; });
    return hit || net;
  }));
});
