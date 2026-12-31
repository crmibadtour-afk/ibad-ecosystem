/* =====================================================================
 * absen.js — Halaman Absensi mandiri Majelis Taklim Ibadurrahman (tanpa login).
 * Dibuka dari QR di lokasi: isi nomor HP → izinkan lokasi → foto → kirim.
 * Halaman ini tidak pernah menampilkan data orang lain.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var P = W.Publik, e = P.e, B = W.Bersama;
  var q = new URLSearchParams(location.search), A = q.get('a') || '', K = q.get('k') || '';
  var st = { info: null, lokasi: null, foto: null, perlu: '' };
  var akar = function () { return D.getElementById('akar'); };
  var BULAN = B.BULAN;
  function tgl(t) { return t ? (+t.slice(8, 10)) + ' ' + BULAN[+t.slice(5, 7) - 1] + ' ' + t.slice(0, 4) : '—'; }

  function kepala(sub) {
    return '<header class="pub-atas ada-hias">' + Hiasan.html('absensi-header', { utama: true }) + '<div class="pub-atas-isi"><div class="pub-baris"><img class="pub-logo" src="assets/logo-putih.png" alt="IBAD TOUR"><button type="button" class="tb-ikon tb-tema" data-tombol-tema aria-label="Mode terang atau gelap"></button></div>' +
      '<h1>Absensi Majelis</h1><p>' + e(sub || 'Majelis Taklim Ibadurrahman') + '</p></div></header>';
  }
  function kaki() { return '<p class="pub-kaki">Foto dan lokasi hanya dipakai untuk absensi dan disimpan oleh IBAD TOUR.<br>Bantuan: 0811 355 567 (Admin 1) · 0811 315 446 (Admin 2)</p>'; }
  function gagalMuat(judul, pesan) {
    akar().innerHTML = kepala() + '<main class="pub-isi"><section class="pub-kartu">' + UIkosong('triangle-alert', judul, pesan) + '</section>' + kaki() + '</main>';
    P.pasangTombolTema(D.querySelector('[data-tombol-tema]'));
  }
  function UIkosong(ik, judul, pesan) { return '<div class="kosong"><span class="bulat-ikon">' + ikon(ik) + '</span><b>' + e(judul) + '</b><p>' + e(pesan || '') + '</p></div>'; }

  function gambar() {
    var a = st.info, buka = a.status === 'BUKA';
    akar().innerHTML = kepala(a.nama) + '<main class="pub-isi">' +
      '<section class="pub-kartu"><h2>' + e(a.nama) + '</h2><p class="redup">' + e(a.jenis) + ' · Majelis Taklim Ibadurrahman</p>' +
      '<div class="pub-info-agenda"><div><small>Tanggal</small><b>' + e(tgl(a.tanggal)) + '</b></div><div><small>Mulai</small><b>' + e(a.jamMulai || '—') + '</b></div>' +
      '<div><small>Tempat</small><b>' + e(a.lokasi || '—') + '</b></div><div><small>Absen dibuka</small><b>' + e(a.jamBuka) + '–' + e(a.jamTutup) + '</b></div></div>' +
      (buka ? '' : '<p class="pemberitahuan" style="margin-top:14px">' + ikon(a.status === 'BELUM' ? 'clock' : 'circle-x') + (a.status === 'BELUM' ? 'Absen dibuka pukul ' + e(a.jamBuka) + '. Muat ulang halaman ini nanti.' : 'Absen sudah ditutup. Hubungi petugas untuk absen manual.') + '</p>') + '</section>' +
      (buka ? '<section class="pub-kartu" data-form><h2>Isi kehadiran</h2>' +
        '<div class="pub-langkah' + (B.hpValid(st.hp) ? ' selesai' : '') + '"><span class="nomor">1</span><div class="tumbuh"><b>Nomor HP</b><small>Nomor yang terdaftar di IBAD TOUR.</small>' +
        '<div class="fld" data-k="hp" style="margin-top:8px"><input class="inp" name="hp" type="tel" inputmode="tel" autocomplete="tel" placeholder="0812 3456 7890" value="' + e(st.hp || '') + '"><span class="galat"></span></div>' +
        '<details class="absen-ajak"' + (st.pengajak ? ' open' : '') + '><summary>Diajak anggota Shahib?</summary><div class="fld" data-k="pengajak" style="margin-top:8px"><label for="ab-ajak">Kode pengajak (opsional)</label><input class="inp" id="ab-ajak" name="pengajak" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="20" placeholder="ITI-SM-00001" value="' + e(st.pengajak || '') + '"><span class="galat"></span></div></details></div></div>' +
        (st.perlu ? '<div class="pub-langkah"><span class="nomor">' + ikon('user', 'kecil') + '</span><div class="tumbuh"><b>' + (st.perlu === 'data' ? 'Data diri' : 'Konfirmasi data diri') + '</b><small>' + e(st.pesanPerlu || '') + '</small>' +
          (st.perlu === 'data' ? '<div class="fld" data-k="nama" style="margin-top:8px"><label for="ab-nama">Nama lengkap</label><input class="inp" id="ab-nama" name="nama" autocomplete="name" value="' + e(st.nama || '') + '"><span class="galat"></span></div>' : '') +
          '<div class="fld" data-k="tglLahir" style="margin-top:8px"><label for="ab-tgl">Tanggal lahir</label><input class="inp" id="ab-tgl" name="tglLahir" type="date" value="' + e(st.tglLahir || '') + '"><span class="galat"></span></div></div></div>' : '') +
        (a.pakaiLokasi ? '<div class="pub-langkah' + (st.lokasi ? ' selesai' : '') + '"><span class="nomor">' + (st.lokasi ? ikon('check', 'kecil') : '2') + '</span><div class="tumbuh"><b>Lokasi</b><small>' +
          (st.lokasi ? 'Lokasi terbaca (akurasi ± ' + Math.round(st.lokasi.akurasi) + ' m).' : 'Absen hanya bisa dilakukan dalam radius ' + a.radius + ' m dari lokasi acara.') + '</small>' +
          '<button type="button" class="btn' + (st.lokasi ? '' : ' primer') + '" data-a="lokasi">' + ikon('locate-fixed') + (st.lokasi ? 'Perbarui lokasi' : 'Izinkan lokasi') + '</button><span class="galat" data-galat-lokasi></span></div></div>' : '') +
        '<div class="pub-langkah' + (st.foto ? ' selesai' : '') + '"><span class="nomor">' + (st.foto ? ikon('check', 'kecil') : (a.pakaiLokasi ? '3' : '2')) + '</span><div class="tumbuh"><b>Foto</b><small>Swafoto di lokasi acara.</small>' +
          (st.foto ? '<div class="pub-foto"><img alt="Foto Anda" src="' + st.foto.url + '"></div>' : '') +
          '<button type="button" class="btn' + (st.foto ? '' : ' primer') + '" data-a="foto">' + ikon('camera') + (st.foto ? 'Ambil ulang' : 'Ambil foto') + '</button></div></div>' +
        '<label class="cek-setuju" style="margin-top:12px"><input type="checkbox" name="setuju"' + (st.setuju ? ' checked' : '') + '><span>Saya setuju foto dan lokasi saya disimpan IBAD TOUR untuk keperluan absensi.</span></label>' +
        '<button type="button" class="btn primer lebar-penuh" style="margin-top:16px;height:48px" data-a="kirim">' + ikon('check') + 'Kirim kehadiran</button></section>' : '') +
      kaki() + '</main>';
    P.pasangTombolTema(D.querySelector('[data-tombol-tema]'));
  }
  function simpanIsian() {
    var f = D.querySelector('[data-form]'); if (!f) return;
    var g = function (n) { var x = f.querySelector('[name=' + n + ']'); return x ? (x.type === 'checkbox' ? x.checked : x.value) : undefined; };
    st.hp = g('hp') || ''; st.pengajak = String(g('pengajak') || '').trim(); if (g('nama') !== undefined) st.nama = g('nama'); if (g('tglLahir') !== undefined) st.tglLahir = g('tglLahir'); st.setuju = !!g('setuju');
  }
  function sukses(r) {
    akar().innerHTML = kepala(st.info.nama) + '<main class="pub-isi"><section class="pub-kartu pub-sukses"><span class="centang">' + ikon(r.sudah ? 'info' : 'circle-check') + '</span>' +
      '<h2>' + (r.sudah ? 'Sudah tercatat' : 'Jazakumullahu khairan') + '</h2><p>' + e(r.pesan || 'Kehadiran Anda tercatat.') + '</p><p class="teks-kecil" style="margin-top:14px">' + e(st.info.nama) + ' · ' + e(tgl(st.info.tanggal)) + '</p></section>' + kaki() + '</main>';
    P.pasangTombolTema(D.querySelector('[data-tombol-tema]'));
  }
  D.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-a]'); if (!b) return;
    simpanIsian();
    var act = b.getAttribute('data-a');
    if (act === 'lokasi') {
      if (!navigator.geolocation) { MR.UI.toast('Perangkat ini tidak mendukung lokasi.', 'warn'); return; }
      MR.UI.kerja(b, function () {
        return new Promise(function (ok, gagal) {
          navigator.geolocation.getCurrentPosition(ok, function (er) { gagal(new Error(er && er.code === 1 ? 'Izin lokasi ditolak. Aktifkan lokasi untuk peramban ini di pengaturan HP, lalu coba lagi.' : 'Lokasi belum terbaca. Pastikan GPS menyala, lalu coba lagi.')); }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
        });
      }).then(function (pos) { st.lokasi = { lat: pos.coords.latitude, lng: pos.coords.longitude, akurasi: pos.coords.accuracy || 0 }; gambar(); }).catch(function () { });
    } else if (act === 'foto') {
      P.pilihBerkas('image/*', 'user').then(function (f) { if (!f) return; return P.siapkanGambar(f, 800, 0.8).then(function (x) { st.foto = x; gambar(); }); }).catch(function (er) { MR.UI.galat(er); });
    } else if (act === 'kirim') {
      var f = D.querySelector('[data-form]'), gal = {};
      if (!B.hpValid(st.hp)) gal.hp = 'Isi nomor HP yang sah.';
      if (st.perlu === 'data' && String(st.nama || '').trim().length < 3) gal.nama = 'Isi nama lengkap.';
      if (st.perlu && !st.tglLahir) gal.tglLahir = 'Isi tanggal lahir.';
      if (Object.keys(gal).length) { MR.UI.tandaiGalat(f, gal); return; }
      if (st.info.pakaiLokasi && !st.lokasi) { MR.UI.toast('Izinkan lokasi terlebih dahulu.', 'warn'); return; }
      if (!st.foto) { MR.UI.toast('Ambil foto terlebih dahulu.', 'warn'); return; }
      if (!st.setuju) { MR.UI.toast('Centang persetujuan penyimpanan foto dan lokasi.', 'warn'); return; }
      MR.UI.kerja(b, function () {
        return P.panggil('absen.kirim', { a: A, k: K, hp: st.hp, nama: st.nama || '', tglLahir: st.tglLahir || '', setuju: true, pengajak: st.pengajak || '',
          lat: st.lokasi ? st.lokasi.lat : '', lng: st.lokasi ? st.lokasi.lng : '', akurasi: st.lokasi ? st.lokasi.akurasi : 0, foto: { data: st.foto.data, mime: st.foto.mime } }, { batas: 90000 });
      }, { form: f }).then(function (r) {
        if (r.perluData || r.perluTanggal) { st.perlu = r.perluData ? 'data' : 'tanggal'; st.pesanPerlu = r.pesan; gambar(); MR.UI.toast(r.pesan, 'info'); var x = D.querySelector(r.perluData ? '[name=nama]' : '[name=tglLahir]'); if (x) x.focus(); return; }
        sukses(r);
      }).catch(function () { });
    }
  });

  function mulai() {
    P.mulai();
    if (!A || !K) { gagalMuat('QR tidak lengkap', 'Pindai QR absensi yang ditempel di lokasi acara.'); return; }
    akar().innerHTML = kepala() + '<main class="pub-isi"><section class="pub-kartu"><div class="kerangka judul"></div><div class="kerangka teks" style="width:70%"></div><div class="kerangka blok" style="height:120px;margin-top:12px"></div></section></main>';
    P.pasangTombolTema(D.querySelector('[data-tombol-tema]'));
    P.get('absen.info', { a: A, k: K }).then(function (d) { st.info = d; D.title = d.nama + ' · Absensi IBAD TOUR'; gambar(); })
      .catch(function (er) { gagalMuat(er.code === 'NOT_FOUND' ? 'QR tidak sah' : 'Gagal memuat', er.message); });
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', mulai); else mulai();
})(window, document);
