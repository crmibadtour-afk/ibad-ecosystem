/* =====================================================================
 * jaga.js — v2.5.0: keluar otomatis bila aplikasi ditinggal, dan menghapus
 * salinan data di perangkat setiap kali sesi berakhir.
 * Batas waktu diatur admin di Pengaturan → Login & keamanan. Meja Resepsionis punya
 * batas sendiri yang lebih longgar supaya tidak keluar di tengah acara.
 * Waktu terakhir dipakai disimpan di perangkat, jadi tetap dihitung walau aplikasi ditutup.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var K_AKTIF = 'ibad_aktif', K_BATAS = 'ibad_batas', K_ATURAN = 'ibad_keamanan', SELA = 10000, PERINGATAN = 60000;
  var akhir = 0, tulisAkhir = 0, t = null, modal = null, jalan = false, sibuk = false;
  function ambil(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function simpan(k, v) { try { localStorage.setItem(k, String(v)); } catch (e) { } }
  function aturan() {
    var a = null; if (W.DB && DB.siap) a = Data.pengaturanJson('keamanan', null);
    if (!a) { try { a = JSON.parse(ambil(K_ATURAN) || 'null'); } catch (e) { } }
    return { idle: Math.max(5, +(a || {}).idle || 30), idleResepsi: Math.max(30, +(a || {}).idleResepsi || 240) };
  }
  function diMeja() { return (W.Sesi && Sesi.peran() === 'PANITIA') || !!(W.Resepsi && Resepsi.terbuka()); }
  /* batas yang berlaku sekarang (menit). Ditulis ke perangkat untuk halaman tap kartu (portal/k.html) */
  function batas() { var a = aturan(), m = diMeja() ? a.idleResepsi : a.idle; if (ambil(K_BATAS) !== String(m)) simpan(K_BATAS, m); return m; }
  function catat(paksa) {
    akhir = Date.now(); if (!paksa && akhir - tulisAkhir < SELA) return;
    tulisAkhir = akhir; simpan(K_AKTIF, akhir);
  }
  function diam() { return Date.now() - Math.max(akhir, +(ambil(K_AKTIF) || 0)); }
  function tutupPeringatan() { if (modal) { var m = modal; modal = null; m.tutup(true); } }
  function periksa() {
    if (!jalan || !W.Sesi || !Sesi.token || sibuk) return;
    var sisa = batas() * 60000 - diam();
    if (sisa <= 0) { tutupPeringatan(); return habis(); }
    if (sisa > PERINGATAN) { tutupPeringatan(); return; }
    if (D.visibilityState !== 'visible') return;
    if (!modal) {
      modal = MR.UI.modal({ judul: 'Masih di sini?', sempit: true, isi: '<p>Aplikasi akan keluar otomatis dalam <b class="angka" data-sisa></b> detik karena tidak dipakai. Data di perangkat ini ikut dihapus.</p>',
        kaki: '<button type="button" class="btn" data-keluar>Keluar sekarang</button><button type="button" class="btn primer" data-tutup>Tetap masuk</button>', saatTutup: function () { modal = null; catat(true); } });
      modal.el.querySelector('[data-keluar]').onclick = function () { var m = modal; modal = null; if (m) m.tutup(true); App.keluar(); };
    }
    modal.el.querySelector('[data-sisa]').textContent = Math.max(1, Math.ceil(sisa / 1000));
    clearTimeout(t); t = setTimeout(putar, 1000);
  }
  function putar() { clearTimeout(t); periksa(); if (jalan) t = setTimeout(putar, modal ? 1000 : 15000); }
  function habis() { sibuk = true; var m = batas(); return Promise.resolve(App.keluarOtomatis(m)).then(function () { sibuk = false; }, function () { sibuk = false; }); }
  /* peringatan yang sedang tampil hanya hilang lewat tombolnya, bukan karena kursor tersenggol */
  function gerak() { if (jalan && !modal) catat(); }
  ['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach(function (ev) { W.addEventListener(ev, gerak, { passive: true, capture: true }); });
  D.addEventListener('visibilitychange', function () { if (D.visibilityState === 'visible' && jalan) putar(); });
  W.addEventListener('focus', function () { if (jalan) putar(); });
  /* tab lain keluar → tab ini ikut keluar */
  W.addEventListener('storage', function (ev) { if (ev.key === 'ibad_sesi' && !ev.newValue && W.Sesi && Sesi.token && W.App) App.sesiHilang(); });

  W.Jaga = {
    aturan: aturan, catat: catat, periksa: periksa,
    /* dipanggil setelah masuk atau saat aplikasi dibuka dengan sesi yang masih berlaku */
    mulai: function (keamanan) { if (keamanan) simpan(K_ATURAN, JSON.stringify(keamanan)); if (!jalan) { jalan = true; catat(true); } putar(); },
    berhenti: function () { jalan = false; clearTimeout(t); tutupPeringatan(); },
    /* aplikasi ditutup lalu dibuka lagi setelah melewati batas */
    lewat: function () { var a = +(ambil(K_AKTIF) || 0); return a > 0 && Date.now() - a > (+(ambil(K_BATAS) || 0) || 30) * 60000; },
    /* sisa data pribadi di luar salinan utama. Antrean hadir yang belum terkirim sengaja dipertahankan */
    bersih: function () { ['ibad_resepsi_data', 'ibad_resepsi_aktif', 'ibad_resepsi_tap', K_AKTIF, K_BATAS].forEach(function (k) { try { localStorage.removeItem(k); } catch (e) { } }); }
  };
})(window, document);
