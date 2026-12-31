/* =====================================================================
 * app.js — mulai aplikasi: halaman masuk, kerangka (menu, bar atas,
 * navigasi bawah), palet cari, menu tambah, akun, sinkron awal.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;
  var App = { versi: '3.0.0' };
  var akar = function () { return D.getElementById('akar'); };

  /* ---------------- menu per peran ---------------- */
  var OP = ['OPERATIONAL'], OPDIR = ['OPERATIONAL', 'DIREKTUR'], OPRM = ['OPERATIONAL', 'RM'], SEMUA = ['OPERATIONAL', 'RM', 'DIREKTUR'];
  /* kelompok menu bergaya ERA HAJJ: judul kelompok bisa dibuka-tutup, satu kelompok terbuka */
  var MENU = [
    { grup: 'Menu Utama', item: [['beranda', 'Beranda', 'house', SEMUA], ['terakhir', 'Terakhir dibuka', 'history', SEMUA], ['sematan', 'Disematkan', 'pin', SEMUA]] },
    { grup: 'Manajemen Jamaah', item: [['jamaah', 'Data Jamaah', 'users', SEMUA], ['grup', 'Grup Keberangkatan', 'plane-takeoff', OPDIR], ['peta', 'Peta Sebaran', 'map', SEMUA], ['cek', 'Perlu Dicek', 'list-checks', OPDIR], ['kontak', 'Cocokkan Kontak', 'contact-round', OPRM], ['impor', 'Impor Data', 'file-up', OP]] },
    { grup: 'Relationship (CRM)', item: [['followup', 'Follow Up', 'phone-call', SEMUA], ['prospek', 'Cold Prospek', 'user-search', OPRM], ['ultah', 'Ulang Tahun', 'cake', SEMUA]] },
    { grup: 'Keanggotaan Shahib', item: [['anggota/membership', 'Shahib Membership', 'id-card', OPDIR], ['anggota/travelpreneur', 'Shahib Travelpreneur', 'briefcase', OPDIR], ['anggota/nonaktif', 'Nonaktif', 'user-x', OPDIR], ['cetak-kartu', 'Cetak Kartu', 'printer', OPDIR],
      ['verifikasi', 'Verifikasi', 'shield-check', OP], ['setoran', 'Setoran', 'wallet', OPDIR], ['materi', 'Pustaka Materi', 'images', OPDIR], ['banner', 'Banner Portal', 'image', OPDIR], ['aktivitas', 'Aktivitas Anggota', 'activity', OPDIR], ['segera/benefit', 'Benefit & Diskon', 'sparkles', OPDIR, 1]] },
    { grup: 'Majelis Taklim', item: [['majelis', 'Agenda', 'calendar-days', OPDIR], ['resepsi', 'Meja Resepsionis', 'scan-line', OP], ['majelis/riwayat', 'Riwayat Agenda', 'calendar-check', OPDIR], ['majelis/laporan', 'Laporan Kehadiran', 'file-text', OPDIR], ['majelis/analitik', 'Analitik', 'chart-line', OPDIR], ['majelis/impor', 'Impor Kehadiran Lama', 'file-up', OP]] },
    { grup: 'Poin Loyalitas', item: [['poin', 'Ringkasan Poin', 'award', OPDIR], ['poin/papan', 'Leaderboard', 'trophy', OPDIR], ['poin/tugas', 'Tugas Poin', 'clipboard-list', OPDIR], ['poin/verifikasi', 'Verifikasi Poin', 'badge-check', OPDIR],
      ['poin/katalog', 'Katalog Klaim', 'gift', OPDIR], ['poin/klaim', 'Klaim Masuk', 'inbox', OPDIR], ['poin/kupon', 'Kupon Undian', 'ticket', OPDIR], ['poin/komisi', 'Komisi', 'hand-coins', OPDIR], ['poin/riwayat', 'Riwayat & Penyesuaian', 'arrow-up-down', OPDIR], ['poin/event', 'Poin per Event', 'calendar-check', OP], ['poin/aturan', 'Aturan & Periode Poin', 'sliders-horizontal', OP]] },
    { grup: 'Laporan & Kinerja', item: [['ringkasan', 'Ringkasan', 'layout-grid', OPDIR], ['kinerja', 'Kinerja Tim', 'target', OPDIR]] },
    { grup: 'Keuangan', item: [['segera/keuangan', 'Keuangan', 'banknote', OPDIR, 1]] },
    { grup: 'Sistem', item: [['monitoring', 'Monitoring', 'gauge', OPDIR], ['log', 'Log Aktivitas', 'scroll-text', OPDIR], ['pengaturan', 'Pengaturan', 'settings', SEMUA]] },
    { grup: 'Bantuan', item: [['bantuan', 'Bantuan', 'circle-help', SEMUA]] }
  ];
  App.MENU = MENU;
  /* submenu Data Jamaah: halaman sama, saringan otomatis; satu orang bisa tampil di beberapa kelompok */
  App.KELOMPOK = [['', 'Semua', ''], ['taburah', 'Taburah', 'TABURAH'], ['dp', 'DP', 'DP'], ['alumni', 'Alumni', 'ALUMNI'], ['taklim', 'Taklim', 'TAKLIM'], ['agen', 'Agen', 'AGEN']];
  App.labelKelompok = function (k) { var x = App.KELOMPOK.filter(function (y) { return y[0] && y[0] === k; })[0]; return x ? x[2] : ''; };
  /* menu yang disembunyikan admin; nama lama (Anggota, Poin Loyalitas di Majelis) tetap berlaku untuk submenu penggantinya */
  function disembunyikan(id) {
    return ((Data.pengaturanJson('tampilan', {}) || {}).sembunyiMenu || []).some(function (s) { return s === id || (s === 'anggota' && id.indexOf('anggota/') === 0) || (s === 'majelis/poin' && (id === 'poin' || id.indexOf('poin/') === 0)); });
  }
  function bolehMenu(it) { return it[3].indexOf(Sesi.peran()) > -1 && !disembunyikan(it[0]); }
  App.bolehMenu = bolehMenu;
  function hitungCek() { var n = 0; DB.t.PerluDicek.forEach(function (c) { if (c.status === 'TERBUKA') n++; }); return n; }
  /* angka pada menu: pekerjaan yang menunggu tindakan */
  function hitungMenu() {
    var o = { cek: hitungCek(), verifikasi: 0, 'majelis/riwayat': 0, 'poin/verifikasi': 0, 'poin/klaim': 0, 'poin/komisi': 0 };
    if (Sesi.op()) {
      DB.t.Pengajuan.forEach(function (x) { if (x.status === 'MENUNGGU') o.verifikasi++; }); DB.t.Kehadiran.forEach(function (k) { if (k.status === 'MENUNGGU') o['majelis/riwayat']++; });
      DB.t.TugasKirim.forEach(function (x) { if (x.status === 'MENUNGGU') o['poin/verifikasi']++; }); DB.t.Klaim.forEach(function (x) { if (x.status === 'DIAJUKAN') o['poin/klaim']++; }); DB.t.Komisi.forEach(function (x) { if (x.status === 'BELUM' || x.status === 'TINJAU') o['poin/komisi']++; });
    }
    return o;
  }
  /* jumlah orang di tiap submenu (bukan pekerjaan yang menunggu) */
  var _isi = null;
  function isiMenu() {
    if (_isi && _isi.versi === DB.versi) return _isi.o;
    var o = { 'jamaah/': 0, 'anggota/membership': 0, 'anggota/travelpreneur': 0, 'anggota/nonaktif': 0 }, t = Data.T(), per = {};
    App.KELOMPOK.forEach(function (k) { if (k[0]) { o['jamaah/' + k[0]] = 0; per[k[2]] = 'jamaah/' + k[0]; } });
    DB.t.Profil.forEach(function (p) { if (p.arsip === 'YA') return; o['jamaah/']++; var i = t.info.get(p.id); if (i) i.label.forEach(function (l) { if (per[l]) o[per[l]]++; }); });
    t.agt.forEach(function (a) { if (!DB.t.Profil.has(a.profilId)) return; o[a.status !== 'AKTIF' ? 'anggota/nonaktif' : a.jenis === 'TRAVELPRENEUR' ? 'anggota/travelpreneur' : 'anggota/membership']++; });
    _isi = { versi: DB.versi, o: o };
    return o;
  }
  App.isiMenu = isiMenu;
  App.hitungMenu = hitungMenu;

  /* ---------------- halaman masuk ---------------- */
  var _masuk = null;                                          /* { pesan, jenis, mode } selama halaman masuk tampil */
  function tampilMasuk(pesan, jenis) {
    Data.Pengulang.berhenti();
    U.lengket(null);
    D.title = 'Masuk · ' + Tema.namaAplikasi;
    var lg = Tema.login || {}, google = lg.clientId && lg.mode !== 'USERNAME', saja = google && lg.mode === 'GOOGLE', tanda = lg.mode + '|' + (lg.clientId || '');
    _masuk = { pesan: pesan, jenis: jenis, tanda: tanda };
    akar().innerHTML = '<div class="layar-masuk' + (Tema.latarMasuk ? ' ada-latar' : '') + '"' + (Tema.latarMasuk ? ' style="background-image:linear-gradient(rgba(40,40,40,.55),rgba(40,40,40,.55)),url(' + Tema.latarMasuk + ')"' : '') + '>' + (Tema.latarMasuk ? '' : Hiasan.html('masuk', { utama: true })) +
      '<form class="kartu-masuk masuk" novalidate autocomplete="on"><img data-logo class="logo-masuk" src="' + e(Tema.logo) + '" alt="IBAD TOUR">' +
      '<p class="salam">Assalamu\'alaikum warahmatullahi wabarakatuh</p><p class="tagline">Perjalanan Penuh Cinta</p><h1>Masuk</h1>' +
      (pesan ? '<div class="pesan-masuk ' + (jenis || '') + '" role="alert">' + e(pesan) + '</div>' : '') +
      (saja ? '<div class="g-tombol" data-google></div><p class="catatan"><button type="button" class="tautan-polos" data-pakai-username>Panitia atau akses darurat? Masuk dengan username</button></p>' : '') +
      '<div data-username' + (saja ? ' hidden' : '') + '><div class="form"><div class="fld" data-k="username"><label for="m-u">Username</label><input class="inp" id="m-u" name="username" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="Masukkan username Anda" required><span class="galat"></span></div>' +
      '<div class="fld" data-k="password"><label for="m-p">Password</label><div class="inp-sandi"><input class="inp" id="m-p" name="password" type="password" autocomplete="current-password" placeholder="Masukkan password Anda" required><button type="button" data-lihat aria-label="Tampilkan password">' + ikon('eye') + '</button></div><span class="galat"></span></div></div>' +
      '<button type="submit" class="btn primer">Masuk</button></div>' +
      (google && !saja ? '<div class="atau"><span>atau</span></div><div class="g-tombol" data-google></div>' : '') +
      '<p class="catatan">Khusus staf kantor IBAD TOUR</p></form>' +
      '<button type="button" class="tb-ikon tb-tema tema-masuk" data-tema-masuk aria-label="Ganti mode terang atau gelap" title="Mode terang / gelap">' + ikon('moon', 'ik-terang') + ikon('sun', 'ik-gelap') + '</button></div>';
    Tema.pasangLogo();
    akar().querySelector('[data-tema-masuk]').onclick = function () { Tema.aturMode(Tema.gelap() ? 'terang' : 'gelap', this); };
    var f = akar().querySelector('form');
    f.querySelector('[data-lihat]').onclick = function () { var i = f.password; i.type = i.type === 'password' ? 'text' : 'password'; this.innerHTML = ikon(i.type === 'password' ? 'eye' : 'eye-off'); };
    function diterima(r) {
      _masuk = null;
      var ganti = DB.pemilik && DB.pemilik !== r.pengguna.username;
      Sesi.simpan(r);
      (ganti ? Data.kosongkan() : Promise.resolve()).then(function () { Jaga.mulai(r.keamanan); masukBerhasil(); });
    }
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var u = f.username.value.trim(), p = f.password.value, gal = {};
      if (!u) gal.username = 'Username wajib diisi.'; if (!p) gal.password = 'Password wajib diisi.';
      if (Object.keys(gal).length) { MR.UI.tandaiGalat(f, gal); return; }
      MR.UI.kerja(f.querySelector('.btn.primer'), function () { return API.panggil('auth.masuk', { username: u, password: p }); }).then(diterima)
        .catch(function (er) { f.password.value = ''; f.password.focus(); void er; });
    };
    var wg = f.querySelector('[data-google]'), pu = f.querySelector('[data-pakai-username]');
    if (pu) pu.onclick = function () { f.querySelector('[data-username]').hidden = false; pu.parentNode.remove(); f.username.focus(); };
    if (wg) MasukGoogle.pasang(wg, lg.clientId, function (idToken) {
      if (wg.classList.contains('sibuk')) return; wg.classList.add('sibuk');
      API.panggil('auth.google', { idToken: idToken }).then(diterima, function (er) { wg.classList.remove('sibuk'); MR.UI.galat(er); });
    });
    setTimeout(function () { if (W.innerWidth > 760 && !saja) f.username.focus(); }, 50);
  }
  /* cara masuk baru saja diubah admin: halaman masuk digambar ulang selama belum ada yang diketik */
  function segarkanMasuk() {
    if (!_masuk || Sesi.token) return; var lg = Tema.login || {}, f = akar().querySelector('form.kartu-masuk'); if (!f || lg.mode + '|' + (lg.clientId || '') === _masuk.tanda) return;
    if (f.username && (f.username.value || f.password.value)) return;
    tampilMasuk(_masuk.pesan, _masuk.jenis);
  }
  function tampilGantiSandi(wajib) {
    D.title = 'Ganti password · ' + Tema.namaAplikasi;
    akar().innerHTML = '<div class="layar-masuk">' + Hiasan.html('masuk', { utama: true }) + '<form class="kartu-masuk masuk" novalidate><img data-logo class="logo-masuk" src="' + e(Tema.logo) + '" alt="IBAD TOUR">' +
      '<h1 style="margin-top:4px">Ganti password</h1><div class="pesan-masuk info">' + (wajib ? 'Demi keamanan, ganti password sementara sebelum mulai bekerja.' : 'Gunakan minimal 8 karakter berisi huruf dan angka.') + '</div>' +
      U.form([{ k: 'lama', label: 'Password saat ini', jenis: 'sandi' }, { k: 'baru', label: 'Password baru', jenis: 'sandi', bantu: 'Minimal 8 karakter, berisi huruf dan angka.' }, { k: 'ulang', label: 'Ulangi password baru', jenis: 'sandi' }]).replace('<form class="form" novalidate autocomplete="off">', '<div class="form">').replace('</form>', '</div>') +
      '<button type="submit" class="btn primer">Simpan password</button><p class="catatan"><button type="button" class="btn hantu kecil" data-keluar>Keluar</button></p></form></div>';
    Tema.pasangLogo();
    var f = akar().querySelector('form');
    f.querySelector('[data-keluar]').onclick = keluar;
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var d = { lama: f.lama.value, baru: f.baru.value, ulang: f.ulang.value }, gal = {};
      if (!d.lama) gal.lama = 'Isi password saat ini.';
      if (d.baru.length < 8 || !/[A-Za-z]/.test(d.baru) || !/\d/.test(d.baru)) gal.baru = 'Minimal 8 karakter, berisi huruf dan angka.';
      if (d.baru !== d.ulang) gal.ulang = 'Password baru tidak sama.';
      if (Object.keys(gal).length) { MR.UI.tandaiGalat(f, gal); return; }
      MR.UI.kerja(f.querySelector('.btn.primer'), function () { return API.panggil('auth.gantiSandi', { lama: d.lama, baru: d.baru }); }, { form: f })
        .then(function (r) { Sesi.simpan(r); MR.UI.toast('Password berhasil diganti.', 'ok'); masukBerhasil(); }).catch(function () { });
    };
  }

  /* ---------------- sesudah masuk ---------------- */
  function masukBerhasil() {
    if (Sesi.pengguna.wajibGanti) return tampilGantiSandi(true);
    if (Sesi.pengguna.peran === 'PANITIA') return bukaPanitia();
    var u = Sesi.pengguna.username;
    Data.muatLokal(u).then(function (ada) {
      if (ada) { bangunKerangka(); MR.Router.tampilkan(); Data.Pengulang.mulai(); Data.Pengulang.sekarang(); return; }
      /* pertama kali di perangkat ini: unduh data lengkap */
      MR.Layar.tampil('Menyiapkan data', 'Mengunduh data jamaah ke perangkat ini…');
      D.getElementById('layar-awal').classList.remove('hilang');
      return Data.sinkron({ penuh: true, diam: true }).then(function () {
        bangunKerangka(); MR.Layar.sembunyikan(); MR.Router.tampilkan(); Data.Pengulang.mulai();
      });
    }).catch(function (er) {
      MR.Layar.sembunyikan();
      if (er && (er.code === 'AUTH' || er.code === 'GANTI_SANDI')) return;
      akar().innerHTML = '<div class="segera-hadir" style="margin-top:12vh"><span class="bulat-ikon">' + ikon('triangle-alert', 'besar') + '</span><h2>Data belum dapat dimuat</h2><p>' + e(er.message || er) + '</p><div class="baris" style="justify-content:center;margin-top:18px"><button type="button" class="btn primer" data-ulang>Coba lagi</button><button type="button" class="btn" data-keluar>Keluar</button></div></div>';
      akar().querySelector('[data-ulang]').onclick = masukBerhasil; akar().querySelector('[data-keluar]').onclick = keluar;
    });
    pastikanLogoDokumen();
  }
  /* peran Panitia: hanya Meja Resepsionis, tanpa menyalin data jamaah ke perangkat */
  function bukaPanitia() { MR.Layar.sembunyikan(); Resepsi.mandiri(akar(), { keluar: keluar }); }
  /* logo dokumen PDF dikirim sekali dari aset aplikasi bila belum ada */
  function pastikanLogoDokumen() {
    if (!Sesi.op()) return;
    setTimeout(function () {
      var aset = Data.pengaturanJson('aset', {}) || {};
      /* logo bawaan v1.0 diganti logo transparan resmi; logo yang diunggah admin tidak disentuh */
      if (!DB.siap || (aset.logoDokumen && aset.logoDokumen.nama !== 'logo-ibad-tour-hitam.png')) return;
      fetch('assets/logo-hitam.png').then(function (r) { return r.blob(); }).then(U.base64).then(function (b64) {
        return API.panggil('aset.unggah', { jenis: 'logoDokumen', mime: 'image/png', data: b64, nama: 'logo-ibad-tour-resmi.png' }, { diam: true });
      }).then(function () { return Data.sinkron({ diam: true }); }).catch(function () { });
    }, 4000);
  }
  /* setiap cara keluar melewati sini: sesi dihapus, layar kembali ke halaman masuk, data di perangkat dikosongkan */
  function akhiri(pesan) {
    Jaga.berhenti(); Data.Pengulang.berhenti(); MR.UI.tutupSemua(); if (W.Resepsi) Resepsi.lepas();
    MasukGoogle.lupakan(); Sesi.hapus(); return Data.kosongkan().then(function () { tampilMasuk(pesan, 'info'); Tema.muat().then(segarkanMasuk); });
  }
  function keluar() {
    var akhir = function () { return akhiri('Anda sudah keluar. Data di perangkat ini dihapus.'); };
    if (Sesi.token) API.panggil('auth.keluar', {}, { diam: true, batas: 4000 }).then(akhir, akhir); else akhir();
  }
  App.keluar = keluar;
  /* ditinggal terlalu lama: catatan hadir yang belum terkirim dikirim dulu; bila gagal tetap tersimpan sampai panitia masuk lagi */
  App.keluarOtomatis = function (menit) {
    var akhir = function () { return akhiri('Anda keluar otomatis karena aplikasi tidak dipakai selama ' + menit + ' menit. Data di perangkat ini sudah dihapus.'); };
    var kirim = W.Resepsi ? Resepsi.kirimSisa() : Promise.resolve();
    return kirim.then(function () { return API.panggil('auth.keluar', { otomatis: true }, { diam: true, batas: 4000 }); }).then(akhir, akhir);
  };
  App.sesiHilang = function () { return akhiri('Anda sudah keluar dari tab lain. Data di perangkat ini dihapus.'); };
  Sesi.saatBerakhir = function (kode) {
    if (kode === 'GANTI_SANDI') { Data.Pengulang.berhenti(); MR.UI.tutupSemua(); return tampilGantiSandi(true); }
    akhiri('Sesi Anda berakhir. Silakan masuk kembali.');
  };

  /* ---------------- kerangka ---------------- */
  function bangunKerangka() {
    var p = Sesi.pengguna, ini = B.inisial(p.nama);
    D.title = Tema.namaAplikasi;
    var ciut = MR.Pref.ambil('ciut') === '1';
    akar().innerHTML = '<div class="kerangka-app' + (ciut ? ' ciut' : '') + '" id="kerangka">' +
      '<header class="atas"><a href="#/beranda" aria-label="Beranda"><img data-logo class="logo" src="' + e(Tema.logo) + '" alt="IBAD TOUR"></a><span class="pisah"></span><span class="judul-app">Ecosystem</span>' +
      '<div class="aksi-atas">' +
      '<button type="button" class="tb-ikon" data-tb="cari" aria-label="Cari (Ctrl K)" title="Cari · Ctrl K">' + ikon('search') + '</button>' +
      (Sesi.op() ? '<button type="button" class="tb-ikon" data-tb="tambah" aria-label="Tambah" title="Tambah">' + ikon('plus') + '</button>' : '') +
      '<button type="button" class="tb-ikon hanya-lebar" data-tb="ultah" aria-label="Ulang tahun" title="Ulang tahun">' + ikon('cake') + '<span class="titik tersembunyi" data-titik-ultah></span></button>' +
      '<button type="button" class="tb-ikon hanya-lebar" data-tb="saring" aria-label="Saring jamaah" title="Saring jamaah">' + ikon('list-filter') + '</button>' +
      '<button type="button" class="tb-ikon hanya-lebar" data-tb="pengaturan" aria-label="Pengaturan" title="Pengaturan">' + ikon('settings') + '</button>' +
      '<button type="button" class="tb-ikon hanya-lebar" data-tb="bantuan" aria-label="Bantuan" title="Bantuan">' + ikon('circle-help') + '</button>' +
      '<button type="button" class="tb-ikon tb-tema" data-tb="tema" aria-label="Ganti mode terang atau gelap" title="Mode terang / gelap">' + ikon('moon', 'ik-terang') + ikon('sun', 'ik-gelap') + '</button>' +
      '<button type="button" class="avatar-saya" data-tb="akun" aria-label="Akun ' + e(p.nama) + '" title="' + e(p.nama) + '">' + e(ini) + '</button></div></header>' +
      '<div class="badan"><nav class="menu" aria-label="Menu utama" data-menu-wadah></nav><main class="isi" id="isi" tabindex="-1"></main></div>' +
      '<nav class="bawah-nav" aria-label="Navigasi cepat" data-bawah></nav></div>';
    gambarMenu();
    D.querySelector('.atas').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-tb]'); if (!b) return;
      var a = b.dataset.tb;
      if (a === 'cari') palet();
      else if (a === 'tambah') menuTambah(b);
      else if (a === 'ultah') location.hash = '#/ultah';
      else if (a === 'saring') location.hash = '#/jamaah?saring=1';
      else if (a === 'pengaturan') location.hash = '#/pengaturan';
      else if (a === 'bantuan') location.hash = '#/bantuan';
      else if (a === 'akun') menuAkun(b);
      else if (a === 'tema') Tema.aturMode(Tema.gelap() ? 'terang' : 'gelap', b);
    });
    Tema.pasangLogo();
    pasangRel();
    App.saatData();
  }
  /* tablet (≤ 1024 px): menu menjadi rel ikon */
  var mqRel = W.matchMedia ? W.matchMedia('(max-width: 1024px)') : null, relTerpasang = false;
  function pasangRel() {
    var cek = function () { var k = D.getElementById('kerangka'); if (k) k.classList.toggle('rel', !!(mqRel && mqRel.matches)); };
    cek();
    if (mqRel && !relTerpasang) { relTerpasang = true; if (mqRel.addEventListener) mqRel.addEventListener('change', cek); else if (mqRel.addListener) mqRel.addListener(cek); }
  }
  function htmlPilihTema() {
    var m = Tema.mode();
    return Bar.html('mode-tampilan', 'pilih-tema', [['terang', 'Terang', 'sun'], ['gelap', 'Gelap', 'moon'], ['sistem', 'Perangkat', 'monitor']].map(function (x) {
      return '<button type="button" data-tema-pilih="' + x[0] + '" class="' + (m === x[0] ? 'aktif' : '') + '" aria-pressed="' + (m === x[0]) + '">' + ikon(x[2]) + x[1] + '</button>';
    }).join(''), { atr: 'role="group" aria-label="Mode tampilan"' });
  }
  var kelBuka = null, menuTerakhir = ''; /* kelompok menu yang terbuka (indeks MENU) & menu aktif terakhir */
  function kelDari(id) { for (var i = 0; i < MENU.length; i++) for (var j = 0; j < MENU[i].item.length; j++) if (MENU[i].item[j][0] === id) return i; return -1; }
  function bukaKel(i) {
    kelBuka = i;
    D.querySelectorAll('[data-kel]').forEach(function (k) {
      var on = +k.getAttribute('data-kel') === i, tb = k.querySelector('[data-kel-tombol]');
      k.classList.toggle('buka', on); if (tb) tb.setAttribute('aria-expanded', String(on));
    });
  }
  function hitungKel() {
    var hm = hitungMenu();
    D.querySelectorAll('[data-kel]').forEach(function (k) {
      var n = 0; k.querySelectorAll('.mn[data-menu]').forEach(function (a) { n += hm[a.dataset.menu] || 0; });
      var h = k.querySelector('.hitung-kel'); if (h) { h.textContent = n || ''; h.hidden = !n; }
    });
  }
  function gambarMenu() {
    var w = D.querySelector('[data-menu-wadah]'); if (!w) return;
    var hm = hitungMenu(), im = isiMenu(), angka = function (k) { return im[k] === undefined ? '' : '<span class="isi-n" data-n-menu="' + k + '">' + U.angka(im[k]) + '</span>'; };
    var itemMn = function (x) {
      return '<a class="mn" href="#/' + x[0] + '" data-menu="' + x[0] + '" title="' + e(x[1]) + '">' + ikon(x[2]) + '<span class="lbl">' + e(x[1]) + '</span>' +
        (x[4] ? '<span class="segera" title="Segera hadir">Segera</span>' : '') + angka(x[0]) + (hm[x[0]] ? '<span class="hitung">' + hm[x[0]] + '</span>' : '') + '</a>' +
        (x[0] === 'jamaah' ? '<div class="mn-sub" role="group" aria-label="Kelompok jamaah">' + App.KELOMPOK.map(function (k) { return '<a href="#/jamaah' + (k[0] ? '/' + k[0] : '') + '" data-sub="' + k[0] + '"><span>' + k[1] + '</span>' + angka('jamaah/' + k[0]) + '</a>'; }).join('') + '</div>' : '');
    };
    w.innerHTML = '<div class="menu-kepala"><span><b>Menu</b><small>Ecosystem Movement</small></span><button type="button" class="sb-ciut" data-ciut-menu aria-label="Ciutkan menu">' + ikon('chevron-left', 'kecil') + '</button></div><nav class="menu-kel" aria-label="Menu utama">' +
      MENU.map(function (g, i) {
        var it = g.item.filter(bolehMenu); if (!it.length) return '';
        var tunggal = g.item.length === 1, x0 = it[0];
        var kepala = tunggal
          ? '<a class="mn-kel" href="#/' + x0[0] + '" data-menu="' + x0[0] + '"><span class="lbl-kel">' + e(g.grup) + '</span>' + (x0[4] ? '<span class="segera" title="Segera hadir">Segera</span>' : '') + '</a>'
          : '<button type="button" class="mn-kel" data-kel-tombol aria-expanded="false" aria-controls="kel-' + i + '"><span class="lbl-kel">' + e(g.grup) + '</span><span class="hitung-kel" hidden></span>' + ikon('chevron-down', 'kecil') + '</button>';
        return '<div class="kel' + (tunggal ? ' tunggal' : '') + '" data-kel="' + i + '">' + kepala + '<div class="mn-isi" id="kel-' + i + '">' + it.map(itemMn).join('') + '</div></div>';
      }).join('') + '</nav><div class="info-versi">v' + App.versi + '</div>';
    w.querySelector('[data-ciut-menu]').onclick = function () { var k = D.getElementById('kerangka'); k.classList.toggle('ciut'); MR.Pref.simpan('ciut', k.classList.contains('ciut') ? '1' : '0'); };
    w.querySelectorAll('[data-kel-tombol]').forEach(function (b) {
      b.onclick = function () { var i = +b.closest('[data-kel]').getAttribute('data-kel'); bukaKel(kelBuka === i ? -1 : i); };
    });
    hitungKel();
    var bw = D.querySelector('[data-bawah]');
    var bawah = Sesi.rm() ? [['beranda', 'Beranda', 'house'], ['jamaah', 'Jamaah', 'users'], ['ultah', 'Ulang Tahun', 'cake'], ['lainnya', 'Lainnya', 'ellipsis']]
      : Sesi.dir() ? [['beranda', 'Beranda', 'house'], ['ringkasan', 'Ringkasan', 'layout-grid'], ['jamaah', 'Jamaah', 'users'], ['grup', 'Grup', 'plane-takeoff'], ['lainnya', 'Lainnya', 'ellipsis']]
        : [['beranda', 'Beranda', 'house'], ['jamaah', 'Jamaah', 'users'], ['grup', 'Grup', 'plane-takeoff'], ['lainnya', 'Lainnya', 'ellipsis']];
    bw.innerHTML = bawah.map(function (x) { return '<a href="#/' + x[0] + '" data-menu="' + x[0] + '">' + ikon(x[2]) + '<span>' + x[1] + '</span></a>'; }).join('');
    bukaKel(kelBuka == null ? 0 : kelBuka); menuTerakhir = '';
    if (MR.Router.sekarang) aktifkanMenu(MR.Router.sekarang);
  }
  function aktifkanMenu(r) {
    var id = r.id === 'segera' ? 'segera/' + (r.arg[0] || '') : r.id;
    if (r.arg[0] && kelDari(r.id + '/' + r.arg[0]) > -1) id = r.id + '/' + r.arg[0];
    else if (r.id === 'anggota') id = 'anggota/' + Keanggotaan.kelompok(r.arg[0]);
    var sub = r.id === 'jamaah' ? (App.labelKelompok(r.arg[0]) ? r.arg[0] : '') : null;
    D.querySelectorAll('[data-sub]').forEach(function (a) { var on = a.dataset.sub === sub; a.classList.toggle('aktif', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    /* kelompok halaman aktif dibuka saat berpindah menu (tidak saat data disegarkan) */
    if (id !== menuTerakhir) { menuTerakhir = id; var ki = kelDari(id); if (ki > -1 && ki !== kelBuka) bukaKel(ki); }
    var bawahIds = ['beranda', 'jamaah', 'grup', 'ultah', 'ringkasan'];
    D.querySelectorAll('[data-menu]').forEach(function (a) {
      var m = a.dataset.menu, on = m === id || (m === 'lainnya' && a.closest('[data-bawah]') && bawahIds.indexOf(id) < 0 && !D.querySelector('[data-bawah] [data-menu="' + id + '"]'));
      a.classList.toggle('aktif', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }
  /* dipanggil setiap data berubah: angka Perlu Dicek & titik ulang tahun */
  App.saatData = function () {
    if (!D.getElementById('kerangka')) return;
    var hm = hitungMenu();
    Object.keys(hm).forEach(function (k) {
      var n = hm[k];
      D.querySelectorAll('.mn[data-menu="' + k + '"]').forEach(function (a) {
        var h = a.querySelector('.hitung'); if (n && !h) { h = D.createElement('span'); h.className = 'hitung'; a.appendChild(h); }
        if (h) { if (n) h.textContent = n; else h.remove(); }
      });
    });
    var im = isiMenu(); D.querySelectorAll('[data-n-menu]').forEach(function (x) { var n = U.angka(im[x.getAttribute('data-n-menu')] || 0); if (x.textContent !== n) x.textContent = n; });
    hitungKel();
    var hari = B.hariIni(), th = +hari.slice(0, 4), ada = false;
    DB.t.Profil.forEach(function (p) { if (!ada && p.tglLahir && p.arsip !== 'YA' && B.tglUltah(p.tglLahir, th) === hari) ada = true; });
    var t = D.querySelector('[data-titik-ultah]'); if (t) t.classList.toggle('tersembunyi', !ada);
  };

  /* ---------------- palet cari (Ctrl K) ---------------- */
  function palet() {
    var m = MR.UI.modal({ judul: 'Cari', sub: 'Jamaah (nama, NIK, paspor, HP, ID), grup, atau menu.', isi: '<div class="cari">' + ikon('search') + '<input type="search" data-q placeholder="Mulai mengetik…" autocomplete="off"></div><div class="palet-hasil" data-h></div>', kaki: false });
    var q = m.el.querySelector('[data-q]'), h = m.el.querySelector('[data-h]'), daftar = [], fokus = 0;
    function cari() {
      var t = B.normTeks(q.value), T = Data.T(); daftar = [];
      if (t.length >= 2) {
        MENU.forEach(function (g) { g.item.filter(bolehMenu).forEach(function (x) { if (B.normTeks(x[1]).indexOf(t) > -1) daftar.push({ href: '#/' + x[0], judul: x[1], sub: 'Menu', ik: x[2] }); }); });
        App.KELOMPOK.forEach(function (k) { if (k[0] && B.normTeks(k[1]).indexOf(t) > -1) daftar.push({ href: '#/jamaah/' + k[0], judul: 'Data Jamaah · ' + k[1], sub: 'Menu', ik: 'users' }); });
        DB.t.Grup.forEach(function (g) { if (daftar.length < 30 && B.normTeks(g.nama).indexOf(t) > -1) daftar.push({ href: '#/grup/' + g.id, judul: g.nama, sub: 'Grup · ' + B.fmtTanggal(g.tanggal, 'pendek'), ik: 'plane-takeoff' }); });
        DB.t.Profil.forEach(function (p) { var i = T.info.get(p.id); if (daftar.length < 40 && i && p.arsip !== 'YA' && i.cari.indexOf(t) > -1) daftar.push({ href: '#/jamaah/' + p.id, judul: U.nm(p), sub: p.id + (p.tglLahir ? ' · ' + B.fmtTanggal(p.tglLahir, 'pendek') : '') + (i.label.length ? ' · ' + i.label.join(', ') : ''), p: p }); });
      }
      fokus = 0;
      h.innerHTML = daftar.length ? daftar.map(function (x, i) { return '<a class="orang-mini' + (i === 0 ? ' fokus' : '') + '" href="' + x.href + '">' + (x.p ? U.avatar(x.p, 'kecil') : '<span class="av kecil emas">' + ikon(x.ik, 'kecil') + '</span>') + '<span class="tumbuh"><b>' + e(x.judul) + '</b><small>' + e(x.sub) + '</small></span>' + ikon('chevron-right', 'kecil') + '</a>'; }).join('')
        : t.length >= 2 ? U.kosong('search', 'Tidak ditemukan', 'Coba kata lain.') : '<p class="redup teks-kecil" style="padding:10px 8px">Ketik minimal 2 huruf. Tekan Enter untuk membuka hasil pertama.</p>';
      Foto.isi(h);
    }
    q.addEventListener('input', MR.U.debounce(cari, 80));
    q.addEventListener('keydown', function (ev) {
      var a = h.querySelectorAll('.orang-mini'); if (!a.length) return;
      if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); a[fokus].classList.remove('fokus'); fokus = (fokus + (ev.key === 'ArrowDown' ? 1 : a.length - 1)) % a.length; a[fokus].classList.add('fokus'); a[fokus].scrollIntoView({ block: 'nearest' }); }
      if (ev.key === 'Enter') { ev.preventDefault(); location.hash = a[fokus].getAttribute('href'); m.tutup(); }
    });
    h.addEventListener('click', function (ev) { if (ev.target.closest('a')) m.tutup(); });
    cari(); setTimeout(function () { q.focus(); }, 60);
  }
  MR.palet = function () { if (Sesi.token && D.getElementById('kerangka')) palet(); };
  function menuTambah(b) {
    U.menuTarik(b, [
      { label: 'Jamaah baru', ikon: 'user-plus', fn: function () { FormProfil.buka(null); } },
      { label: 'Grup keberangkatan baru', ikon: 'plane-takeoff', fn: function () { FormGrup.buka(null); } },
      { label: 'Impor Excel', ikon: 'file-up', fn: function () { location.hash = '#/impor'; } },
      { label: 'Cocokkan nomor HP & foto', ikon: 'contact-round', fn: function () { location.hash = '#/kontak'; } }
    ]);
  }
  var _pasang = null;
  W.addEventListener('beforeinstallprompt', function (ev) { ev.preventDefault(); _pasang = ev; });
  function menuAkun(b) {
    var p = Sesi.pengguna;
    U.menuTarik(b, [
      { label: p.nama + ' · ' + U.namaPeran(p.peran), ikon: 'user', mati: true },
      '-',
      { html: htmlPilihTema(), klik: function (ev, tutup) {
        var t = ev.target.closest('[data-tema-pilih]'); if (!t) return;
        var asal = D.querySelector('.avatar-saya'); tutup(); Tema.aturMode(t.getAttribute('data-tema-pilih'), asal);
      } },
      { html: '<label class="mt-saklar"><span>Tampilan ringan<small>' + (Hiasan.pilihan() ? 'Diatur di perangkat ini' : Hiasan.lambat() ? 'Nyala otomatis, koneksi lambat' : 'Matikan foto di perangkat ini') + '</small></span><span class="saklar"><input type="checkbox" data-ringan' + (Hiasan.ringan() ? ' checked' : '') + '><i></i></span></label>', klik: function (ev) { if (ev.target.matches('[data-ringan]')) { Hiasan.atur(ev.target.checked ? '1' : '0'); MR.UI.toast(ev.target.checked ? 'Tampilan ringan nyala. Foto tidak dimuat.' : 'Tampilan ringan mati.', 'ok'); } } },
      '-',
      { label: 'Ganti password', ikon: 'key-round', mati: p.darurat, fn: function () { tampilGantiSandiModal(); } },
      { label: 'Bantuan', ikon: 'circle-help', fn: function () { location.hash = '#/bantuan'; } },
      { label: 'Muat ulang semua data', ikon: 'refresh-cw', fn: function () {
        MR.UI.kerja(null, function () { return Data.sinkron({ penuh: true, diam: false }); }).then(function () { App.saatData(); MR.Router.muatUlang(); MR.UI.toast('Semua data dimuat ulang dari server.', 'ok'); }).catch(function () { });
      } },
      { label: 'Pasang aplikasi di perangkat', ikon: 'download', mati: !_pasang, fn: function () { if (_pasang) { _pasang.prompt(); _pasang = null; } } },
      '-',
      { label: 'Keluar', ikon: 'log-out', fn: keluar }
    ]);
  }
  function tampilGantiSandiModal() {
    var m = MR.UI.modal({ judul: 'Ganti password', sempit: true, isi: U.form([{ k: 'lama', label: 'Password saat ini', jenis: 'sandi' }, { k: 'baru', label: 'Password baru', jenis: 'sandi', bantu: 'Minimal 8 karakter, berisi huruf dan angka.' }, { k: 'ulang', label: 'Ulangi password baru', jenis: 'sandi' }]),
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>Simpan</button>' });
    var f = m.el.querySelector('form');
    m.el.querySelector('[data-ok]').onclick = function () {
      var d = U.bacaForm(f), gal = {};
      if (!d.lama) gal.lama = 'Isi password saat ini.';
      if (d.baru.length < 8 || !/[A-Za-z]/.test(d.baru) || !/\d/.test(d.baru)) gal.baru = 'Minimal 8 karakter, berisi huruf dan angka.';
      if (d.baru !== d.ulang) gal.ulang = 'Password baru tidak sama.';
      if (Object.keys(gal).length) { MR.UI.tandaiGalat(f, gal); return; }
      MR.UI.kerja(this, function () { return API.panggil('auth.gantiSandi', { lama: d.lama, baru: d.baru }); }, { form: f }).then(function (r) { Sesi.simpan(r); m.tutup(true); MR.UI.toast('Password berhasil diganti. Sesi di perangkat lain berakhir.', 'ok'); }).catch(function () { });
    };
  }
  App.gantiSandi = tampilGantiSandiModal;

  /* ---------------- mulai ---------------- */
  D.addEventListener('DOMContentLoaded', function () {
    MR.Pref.awalan = 'ibad_';
    MR.logo = 'assets/ikon-emas.png';
    MR.UI.ikon = function (n) { return ikon({ ok: 'circle-check', bahaya: 'circle-x', warn: 'triangle-alert', info: 'info', 'circle-check': 'circle-check', 'circle-x': 'circle-x', 'triangle-alert': 'triangle-alert' }[n] || 'info'); };
    MR.ikonTutup = ikon('x');
    MR.Router.awal = 'beranda';
    MR.Router.penjaga = function (r) {
      if (!Sesi.token || !D.getElementById('kerangka')) return true;
      var def = App.izinHalaman[r.id];
      if (def && def.indexOf(Sesi.peran()) < 0) { MR.Router.ke(Sesi.dir() ? 'ringkasan' : 'beranda', true); MR.UI.toast('Halaman itu tidak tersedia untuk peran Anda.', 'warn'); return true; }
      if (!MR.Router.sekarang || MR.Router.sekarang.id !== r.id) { U.lengket(null); U.fab(null); }
      return false;
    };
    MR.Router.saatAktif = function (r) { aktifkanMenu(r); var k = D.getElementById('kerangka'); if (k) k.classList.remove('menu-buka'); };
    var sudah = Sesi.muat(), ditinggal = sudah && Jaga.lewat();
    if (ditinggal) { Sesi.hapus(); sudah = false; }
    Tema.muat().then(segarkanMasuk);
    MR.mulai({
      sw: location.protocol === 'https:',
      siapkan: function () {
        /* sesi habis atau aplikasi lama ditinggal: salinan data dihapus sebelum halaman masuk tampil */
        if (!sudah) return Data.kosongkan().then(function () { tampilMasuk(ditinggal ? 'Anda keluar otomatis karena aplikasi lama tidak dipakai. Data di perangkat ini sudah dihapus.' : '', 'info'); });
        Jaga.mulai();
        if (Sesi.pengguna.wajibGanti) { tampilGantiSandi(true); return; }
        if (Sesi.pengguna.peran === 'PANITIA') { bukaPanitia(); return; }
        return Data.muatLokal(Sesi.pengguna.username).then(function (ada) {
          if (ada) { bangunKerangka(); Data.Pengulang.mulai(); Data.Pengulang.sekarang(); return; }
          return Data.sinkron({ penuh: true, diam: true }).then(function () { bangunKerangka(); Data.Pengulang.mulai(); });
        }).catch(function (er) { if (!er || er.code !== 'AUTH') { MR.UI.galat(er); if (!D.getElementById('kerangka')) masukBerhasil(); } });
      }
    });
  });
  App.izinHalaman = { ringkasan: OPDIR, grup: OPDIR, kontak: OPRM, impor: OP, cek: OPDIR, log: OPDIR, kinerja: OPDIR, anggota: OPDIR, verifikasi: OP, setoran: OPDIR, majelis: OPDIR, prospek: OPRM,
    resepsi: OP, poin: OPDIR, materi: OPDIR, banner: OPDIR, aktivitas: OPDIR, monitoring: OPDIR };
  W.App = App;
})(window, document);
