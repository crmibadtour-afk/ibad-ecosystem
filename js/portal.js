/* =====================================================================
 * portal.js — Portal Anggota Shahib (Membership & Travelpreneur) dan agen.
 * Masuk dengan nomor HP + password dari kantor (wajib diganti saat pertama).
 * Menampilkan data milik sendiri saja: ID Card, poin, riwayat umrah,
 * keluarga (nama & hubungan), agenda majelis; agen bisa mengajukan aktivasi.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var P = W.Publik, e = P.e, B = W.Bersama, KUNCI = 'ibad_portal_sesi', KUNCI_DATA = 'ibad_portal_data';
  var st = { sesi: null, data: null, tab: 'beranda', bukti: null, balik: false };
  var akar = function () { return D.getElementById('akar'); };
  var SUMBER = { HADIR: 'Hadir majelis', MENABUNG: 'Menabung', REFERAL: 'Referal', REPEAT: 'Repeat order' };
  function tgl(t, pendek) { if (!t) return '—'; var b = B.BULAN[+String(t).slice(5, 7) - 1] || ''; return (+String(t).slice(8, 10)) + ' ' + (pendek ? b.slice(0, 3) : b) + ' ' + String(t).slice(0, 4); }
  function angka(n) { return (+n || 0).toLocaleString('id-ID'); }
  function jenis(j) { return j === 'TRAVELPRENEUR' ? 'Shahib Travelpreneur' : 'Shahib Membership'; }

  /* ---------------- sesi ---------------- */
  function muatSesi() { try { var s = JSON.parse(localStorage.getItem(KUNCI) || 'null'); if (s && s.token && s.exp > Date.now()) return s; } catch (x) { } return null; }
  function simpanSesi(r) { st.sesi = { token: r.token, pengguna: r.pengguna, exp: Date.now() + 6.9 * 24 * 3600e3 }; P.token = r.token; try { localStorage.setItem(KUNCI, JSON.stringify(st.sesi)); } catch (x) { } }
  function keluar(pesan) {
    st.sesi = null; st.data = null; P.token = '';
    try { localStorage.removeItem(KUNCI); localStorage.removeItem(KUNCI_DATA); } catch (x) { }
    tampilMasuk(pesan);
  }
  P.saatBerakhir = function (kode) { if (kode === 'GANTI_SANDI') tampilGanti(true); else keluar('Sesi berakhir. Silakan masuk kembali.'); };

  /* ---------------- masuk & ganti password ---------------- */
  function tampilMasuk(pesan) {
    D.title = 'Masuk · Portal Anggota IBAD TOUR';
    akar().innerHTML = '<div class="portal-masuk"><form class="kartu-masuk masuk" novalidate autocomplete="on"><img class="logo-masuk" src="assets/logo-hitam.png" data-logo alt="IBAD TOUR">' +
      '<p class="salam">Assalamu\'alaikum warahmatullahi wabarakatuh</p><p class="tagline">Perjalanan Penuh Cinta</p><h1>Portal Anggota</h1>' +
      (pesan ? '<div class="pesan-masuk" role="alert">' + e(pesan) + '</div>' : '') +
      '<div class="form"><div class="fld" data-k="hp"><label for="p-hp">Nomor HP</label><input class="inp" id="p-hp" name="hp" type="tel" inputmode="tel" autocomplete="username" placeholder="0812 3456 7890"><span class="galat"></span></div>' +
      '<div class="fld" data-k="password"><label for="p-pw">Password</label><div class="inp-sandi"><input class="inp" id="p-pw" name="password" type="password" autocomplete="current-password" placeholder="Password dari admin IBAD TOUR"><button type="button" data-lihat aria-label="Tampilkan password">' + ikon('eye') + '</button></div><span class="galat"></span></div></div>' +
      '<button type="submit" class="btn primer">Masuk</button><p class="catatan">Untuk Shahib Membership, Travelpreneur, dan agen IBAD TOUR.<br>Lupa password? Hubungi 0811 355 567 (Admin 1).</p></form>' +
      '<button type="button" class="tb-ikon tb-tema tema-masuk" data-tombol-tema aria-label="Mode terang atau gelap"></button></div>';
    Tema.pasangLogo(); P.pasangTombolTema(D.querySelector('[data-tombol-tema]'));
    var f = akar().querySelector('form');
    f.querySelector('[data-lihat]').onclick = function () { var i = f.password; i.type = i.type === 'password' ? 'text' : 'password'; this.innerHTML = ikon(i.type === 'password' ? 'eye' : 'eye-off'); };
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var hp = f.hp.value.trim(), pw = f.password.value, gal = {};
      if (!B.hpValid(hp)) gal.hp = 'Isi nomor HP yang sah.'; if (!pw) gal.password = 'Isi password.';
      if (Object.keys(gal).length) { MR.UI.tandaiGalat(f, gal); return; }
      MR.UI.kerja(f.querySelector('.btn.primer'), function () { return P.panggil('portal.masuk', { hp: hp, password: pw }, { token: '' }); }).then(function (r) {
        simpanSesi(r);
        if (r.pengguna.wajibGanti) tampilGanti(true); else muatData(true);
      }).catch(function () { f.password.value = ''; });
    };
    setTimeout(function () { if (W.innerWidth > 760) f.hp.focus(); }, 60);
  }
  function tampilGanti(wajib) {
    D.title = 'Ganti password · Portal Anggota IBAD TOUR';
    akar().innerHTML = '<div class="portal-masuk"><form class="kartu-masuk masuk" novalidate><img class="logo-masuk" src="assets/logo-hitam.png" data-logo alt="IBAD TOUR"><h1 style="margin-top:4px">Ganti password</h1>' +
      '<div class="pesan-masuk info">' + (wajib ? 'Demi keamanan, ganti password sementara dari admin sebelum melanjutkan.' : 'Gunakan minimal 8 karakter berisi huruf dan angka.') + '</div><div class="form">' +
      ['lama|Password saat ini', 'baru|Password baru', 'ulang|Ulangi password baru'].map(function (x) { var k = x.split('|'); return '<div class="fld" data-k="' + k[0] + '"><label for="g-' + k[0] + '">' + k[1] + '</label><input class="inp" id="g-' + k[0] + '" name="' + k[0] + '" type="password" autocomplete="' + (k[0] === 'lama' ? 'current-password' : 'new-password') + '">' + (k[0] === 'baru' ? '<span class="bantu">Minimal 8 karakter, berisi huruf dan angka.</span>' : '') + '<span class="galat"></span></div>'; }).join('') +
      '</div><button type="submit" class="btn primer">Simpan password</button><p class="catatan"><button type="button" class="btn hantu kecil" data-keluar>' + (wajib ? 'Keluar' : 'Batal') + '</button></p></form></div>';
    Tema.pasangLogo();
    var f = akar().querySelector('form');
    f.querySelector('[data-keluar]').onclick = function () { if (wajib) keluar(); else gambarApp(); };
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var d = { lama: f.lama.value, baru: f.baru.value, ulang: f.ulang.value }, gal = {};
      if (!d.lama) gal.lama = 'Isi password saat ini.';
      if (d.baru.length < 8 || !/[A-Za-z]/.test(d.baru) || !/\d/.test(d.baru)) gal.baru = 'Minimal 8 karakter berisi huruf dan angka.';
      if (d.baru !== d.ulang) gal.ulang = 'Ulangi password baru dengan sama persis.';
      if (Object.keys(gal).length) { MR.UI.tandaiGalat(f, gal); return; }
      MR.UI.kerja(f.querySelector('.btn.primer'), function () { return P.panggil('portal.gantiSandi', { lama: d.lama, baru: d.baru }); }, { form: f }).then(function (r) {
        simpanSesi(r); MR.UI.toast('Password diganti.', 'ok'); muatData(true);
      }).catch(function () { });
    };
  }

  /* ---------------- data ---------------- */
  function muatData(tampilMuat) {
    if (!st.data) { try { st.data = JSON.parse(localStorage.getItem(KUNCI_DATA) || 'null'); } catch (x) { } }
    if (st.data && st.data.profil && st.data.profil.id === st.sesi.pengguna.profilId) gambarApp();
    else if (tampilMuat) akar().innerHTML = '<div class="portal-app"><div class="portal-isi" style="padding-top:40px"><div class="kerangka blok" style="height:420px;max-width:300px;margin:0 auto;border-radius:18px"></div><div class="kerangka blok" style="height:90px;margin-top:16px"></div></div></div>';
    return P.panggil('portal.saya', {}, { diam: !!st.data }).then(function (d) {
      if (d.wajibGanti) { tampilGanti(true); return; }
      var beda = JSON.stringify(d) !== JSON.stringify(st.data);
      st.data = d; try { localStorage.setItem(KUNCI_DATA, JSON.stringify(d)); } catch (x) { }
      if (beda || !D.querySelector('.portal-app [data-tab-isi]')) gambarApp();
    }).catch(function (er) { if (!st.data) akar().innerHTML = '<div class="portal-app"><div class="portal-isi" style="padding-top:40px">' + '<div class="pub-kartu"><div class="kosong"><span class="bulat-ikon">' + ikon('triangle-alert') + '</span><b>Data gagal dimuat</b><p>' + e(er.message) + '</p><button type="button" class="btn primer" data-ulang>Coba lagi</button></div></div></div></div>'; var u = D.querySelector('[data-ulang]'); if (u) u.onclick = function () { muatData(true); }; });
  }

  /* ---------------- aplikasi ---------------- */
  function gambarApp() {
    var d = st.data; if (!d) return;
    D.title = 'Portal Anggota · IBAD TOUR';
    var namaDepan = B.judul(String(d.profil.nama || '').split(' ')[0] || '');
    akar().innerHTML = '<div class="portal-app"><header class="portal-atas"><img data-logo src="assets/logo-hitam.png" alt="IBAD TOUR"><span class="tumbuh"></span><button type="button" class="tb-ikon tb-tema" data-tombol-tema aria-label="Mode terang atau gelap"></button>' +
      '<button type="button" class="tb-ikon" data-p="segar" aria-label="Muat ulang" title="Muat ulang">' + ikon('refresh-cw') + '</button></header>' +
      '<div class="portal-sapa"><small>Assalamu\'alaikum,</small><h1>' + e(B.judul(d.profil.nama)) + '</h1></div><main class="portal-isi" data-tab-isi></main></div>' +
      '<div class="portal-bawah"><nav>' + [['beranda', 'Beranda', 'house'], ['riwayat', 'Riwayat', 'history'], ['keluarga', 'Keluarga', 'users'], ['profil', 'Profil', 'user']].map(function (x) {
        return '<button type="button" data-nav="' + x[0] + '" class="' + (st.tab === x[0] ? 'aktif' : '') + '">' + ikon(x[2]) + '<span>' + x[1] + '</span></button>';
      }).join('') + '</nav></div>';
    void namaDepan;
    Tema.pasangLogo(); P.pasangTombolTema(D.querySelector('[data-tombol-tema]'));
    gambarTab();
  }
  function gambarTab() {
    var w = D.querySelector('[data-tab-isi]'); if (!w) return;
    D.querySelectorAll('[data-nav]').forEach(function (b) { b.classList.toggle('aktif', b.getAttribute('data-nav') === st.tab); });
    w.innerHTML = ({ beranda: tabBeranda, riwayat: tabRiwayat, keluarga: tabKeluarga, profil: tabProfil })[st.tab]();
    var k = w.querySelector('[data-kartu-portal]');
    if (k) Kartu.gambar(dataKartu()).then(function (c) {
      if (!k.isConnected) return;
      k.innerHTML = '<div class="putar"><div class="muka depan"><img alt="ID Card sisi depan" src="' + c.depan.toDataURL('image/png') + '"></div><div class="muka belakang"><img alt="ID Card sisi belakang" src="' + c.belakang.toDataURL('image/png') + '"></div></div>';
    }).catch(function () { });
    W.scrollTo(0, 0);
  }
  function dataKartu() { var d = st.data, a = d.anggota; return { nama: d.profil.nama, jenis: a.jenis, kodeIti: a.kodeIti, tanggalAktif: a.tanggalAktif, kode: (d.kartu || {}).kode === 'BARCODE' ? 'BARCODE' : 'QR', catatan: (d.kartu || {}).catatan || '' }; }
  function kartuPoin() {
    var d = st.data, p = d.poin;
    return '<div class="portal-angka"><div><small>Poin aktif</small><b>' + angka(p.aktif) + '</b></div><div><small>Hadir majelis</small><b>' + angka(d.jumlahHadir) + '</b></div></div>' +
      (p.tertahan ? '<p class="pemberitahuan" style="margin-top:10px">' + ikon('info') + angka(p.tertahan) + ' poin tertahan, aktif saat Anda menjadi anggota.</p>' : '');
  }
  function daftarAgenda() {
    var a = st.data.agenda || [];
    return '<section class="pub-kartu"><div class="ki-kepala">' + ikon('calendar-days') + '<h3>Agenda majelis</h3></div>' + (a.length ? '<ul class="portal-daftar">' + a.map(function (x) {
      return '<li><span class="tgl-kotak"><b>' + e(x.tanggal.slice(8, 10)) + '</b><small>' + e(B.BULAN[+x.tanggal.slice(5, 7) - 1].slice(0, 3)) + '</small></span><span class="tumbuh"><b>' + e(x.nama) + '</b><small>' + e(x.jamMulai) + (x.lokasi ? ' · ' + e(x.lokasi) : '') + '</small></span></li>';
    }).join('') + '</ul>' : '<p class="redup">Belum ada agenda terjadwal.</p>') + '</section>';
  }
  function tabBeranda() {
    var d = st.data, a = d.anggota, h = '';
    if (a && a.status === 'AKTIF') {
      h += '<section><div class="kartu-portal' + (st.balik ? ' balik' : '') + '" data-kartu-portal data-p="balik" role="button" tabindex="0" aria-label="Balik ID Card"><div class="kartu-id-muat kerangka" style="border-radius:18px;aspect-ratio:54/85.6"></div></div>' +
        '<p class="petunjuk-balik">Ketuk kartu untuk melihat sisi belakang · tunjukkan saat absensi majelis</p>' +
        '<div class="baris bungkus" style="justify-content:center;margin-top:10px"><button type="button" class="btn kecil" data-p="pdf">' + ikon('file-down', 'kecil') + 'Unduh PDF</button><button type="button" class="btn kecil" data-p="png">' + ikon('image', 'kecil') + 'Simpan gambar</button></div></section>';
      h += '<section class="pub-kartu"><div class="ki-kepala">' + ikon('award') + '<h3>' + e(jenis(a.jenis)) + '</h3><span class="chip shahib">' + e(a.kodeIti) + '</span></div>' + kartuPoin() + '</section>';
    } else if (a && a.status !== 'AKTIF') {
      h += '<section class="pub-kartu"><div class="kosong"><span class="bulat-ikon">' + ikon('id-card') + '</span><b>Keanggotaan sedang nonaktif</b><p>Hubungi admin IBAD TOUR untuk mengaktifkan kembali keanggotaan ' + e(a.kodeIti) + '.</p></div></section>';
    }
    if (d.agen && !(a && a.status === 'AKTIF' && a.jenis === 'TRAVELPRENEUR')) h += kartuPengajuan();
    if (!a || a.status !== 'AKTIF') h += '<section class="pub-kartu"><div class="ki-kepala">' + ikon('award') + '<h3>Poin loyalitas</h3></div>' + kartuPoin() + '</section>';
    h += daftarAgenda();
    return h;
  }
  function kartuPengajuan() {
    var d = st.data, pj = d.pengajuan, at = d.aturan || {}, bayar = at.agenBayar && +at.biaya > 0, r = at.rekeningTujuan || {};
    var h = '<section class="pub-kartu"><div class="ki-kepala">' + ikon('badge-check') + '<h3>Aktivasi Shahib Travelpreneur</h3></div>';
    if (pj && pj.status === 'MENUNGGU') return h + '<p class="pemberitahuan">' + ikon('hourglass') + 'Pengajuan ' + e(pj.id) + ' sedang diverifikasi admin (dikirim ' + e(tgl(String(pj.dibuat).slice(0, 10), true)) + ').</p></section>';
    if (pj && pj.status === 'DITOLAK') h += '<p class="pemberitahuan bahaya" style="margin-bottom:12px">' + ikon('circle-x') + 'Pengajuan sebelumnya ditolak: ' + e(pj.catatan || '-') + '</p>';
    h += '<p class="redup">Ajukan aktivasi agar Anda resmi menjadi Shahib Travelpreneur, mendapat kode anggota, ID Card, dan poin loyalitas.</p>';
    if (bayar) h += '<div class="pub-bayar"><small class="redup">Biaya aktivasi</small><b style="display:block;font-size:20px">Rp' + angka(at.biaya) + '</b><dl class="bi-dua"><dt>Bank</dt><dd>' + e(r.bank || '—') + '</dd><dt>Nomor rekening</dt><dd><button type="button" class="tautan" data-p="salin-rek" style="border:0;background:none;padding:0;font:inherit;font-weight:700;cursor:pointer">' + e(r.nomor || '—') + ' ' + ikon('copy', 'kecil') + '</button></dd><dt>Atas nama</dt><dd>' + e(r.atasNama || '—') + '</dd></dl></div>' +
      '<div class="baris bungkus" style="margin-top:12px"><button type="button" class="btn" data-p="bukti">' + ikon('paperclip') + (st.bukti ? 'Ganti bukti' : 'Pilih bukti transfer') + '</button><span class="redup teks-kecil">' + e(st.bukti ? st.bukti.nama : 'JPG, PNG, atau PDF') + '</span></div>';
    return h + '<div class="fld" style="margin-top:12px"><label for="pj-cat">Catatan untuk admin (opsional)</label><textarea class="inp" id="pj-cat" rows="2" maxlength="300" data-catatan></textarea></div>' +
      '<button type="button" class="btn primer lebar-penuh" style="margin-top:14px;height:46px" data-p="ajukan">' + ikon('send') + 'Ajukan aktivasi</button></section>';
  }
  function tabRiwayat() {
    var d = st.data, r = d.riwayat || [], p = d.poin.daftar || [], hd = d.hadir || [];
    return '<section class="pub-kartu"><div class="ki-kepala">' + ikon('plane') + '<h3>Riwayat umrah</h3></div>' + (r.length ? '<ul class="linimasa">' + r.map(function (x, i) {
      return '<li class="' + (i === 0 ? 'utama' : '') + '"><b>' + (x.akan ? 'Akan berangkat: ' : '') + e(x.nama) + '</b><small>' + e(tgl(x.tanggal)) + (x.tanggalPulang ? ' – ' + e(tgl(x.tanggalPulang)) : '') + (x.paket ? ' · ' + e(x.paket) : '') + (x.peran && x.peran !== 'JAMAAH' ? ' · ' + e(B.judul(x.peran)) : '') + '</small></li>';
    }).join('') + '</ul>' : '<p class="redup">Belum ada riwayat keberangkatan bersama IBAD TOUR.</p>') + '</section>' +
      '<section class="pub-kartu"><div class="ki-kepala">' + ikon('award') + '<h3>Riwayat poin</h3></div>' + (p.length ? '<ul class="portal-daftar">' + p.map(function (x) {
        return '<li><span class="tumbuh"><b>' + e(SUMBER[x.sumber] || x.sumber) + '</b><small>' + e(tgl(x.tanggal, true)) + (x.keterangan ? ' · ' + e(x.keterangan) : '') + (x.status === 'TERTAHAN' ? ' · tertahan' : '') + '</small></span><span class="nilai">+' + angka(x.jumlah) + '</span></li>';
      }).join('') + '</ul>' : '<p class="redup">Belum ada poin.</p>') + '</section>' +
      '<section class="pub-kartu"><div class="ki-kepala">' + ikon('calendar-check') + '<h3>Kehadiran majelis</h3><span class="chip isi">' + angka(d.jumlahHadir) + ' kali</span></div>' + (hd.length ? '<ul class="portal-daftar">' + hd.map(function (x) {
        return '<li><span class="tumbuh"><b>' + e(x.nama) + '</b><small>' + e(tgl(x.tanggal)) + '</small></span></li>';
      }).join('') + '</ul>' : '<p class="redup">Belum ada kehadiran tercatat.</p>') + '</section>';
  }
  function tabKeluarga() {
    var k = st.data.keluarga || [];
    return '<section class="pub-kartu"><div class="ki-kepala">' + ikon('users') + '<h3>Keluarga</h3></div>' + (k.length ? '<ul class="portal-daftar">' + k.map(function (x) {
      return '<li><span class="av kecil">' + e(B.inisial(x.nama)) + '</span><span class="tumbuh"><b>' + e(B.judul(x.nama)) + '</b><small>' + e(x.hubungan) + '</small></span></li>';
    }).join('') + '</ul>' : '<p class="redup">Belum ada keluarga yang tertaut. Hubungi admin bila ingin menautkan anggota keluarga.</p>') + '</section>';
  }
  function tabProfil() {
    var p = st.data.profil, a = st.data.anggota, baris = function (k, v) { return '<dt>' + e(k) + '</dt><dd>' + (v ? e(v) : '<span class="redup">—</span>') + '</dd>'; };
    return '<section class="pub-kartu"><div class="ki-kepala">' + ikon('user') + '<h3>Data saya</h3></div><dl class="bi-dua">' + baris('Nama', B.judul(p.nama)) + baris('ID profil', p.id) +
      (a ? baris('Kode anggota', a.kodeIti + ' · ' + jenis(a.jenis)) + baris('Aktif sejak', tgl(a.tanggalAktif)) : '') + baris('NIK', p.nik) + baris('Jenis kelamin', p.jk === 'L' ? 'Laki-laki' : p.jk === 'P' ? 'Perempuan' : '') +
      baris('Tempat, tanggal lahir', (p.tempatLahir ? B.judul(p.tempatLahir) + ', ' : '') + (p.tglLahir ? tgl(p.tglLahir) : '')) + baris('Nomor HP', B.fmtHp(p.hp)) + baris('Email', p.email) +
      baris('Alamat', p.alamat) + baris('Paspor', p.paspor ? p.paspor + (p.pasporHabis ? ' · berlaku s.d. ' + tgl(p.pasporHabis) : '') : '') + '</dl>' +
      '<p class="redup teks-kecil" style="margin-top:12px">Ada data yang keliru? Sampaikan ke admin IBAD TOUR; perubahan data dilakukan di kantor.</p></section>' +
      '<section class="pub-kartu"><div class="baris bungkus"><button type="button" class="btn" data-p="sandi">' + ikon('key-round') + 'Ganti password</button><a class="btn" target="_blank" rel="noopener" href="https://wa.me/62811355567">' + ikon('message-circle') + 'Hubungi admin</a>' +
      '<button type="button" class="btn bahaya" data-p="keluar">' + ikon('log-out') + 'Keluar</button></div></section>' +
      '<p class="pub-kaki">PT. Ibadurrahman Tur Indonesia · www.ibadtour.com<br>0811 355 567 (Admin 1) · 0811 315 446 (Admin 2)</p>';
  }

  D.addEventListener('click', function (ev) {
    var n = ev.target.closest('[data-nav]'); if (n) { st.tab = n.getAttribute('data-nav'); gambarTab(); return; }
    var b = ev.target.closest('[data-p]'); if (!b) return;
    var act = b.getAttribute('data-p');
    if (act === 'balik') { st.balik = !st.balik; b.classList.toggle('balik', st.balik); }
    else if (act === 'segar') MR.UI.kerja(b, function () { return muatData(false); }).catch(function () { });
    else if (act === 'pdf') MR.UI.kerja(b, function () { return Kartu.unduhPdf(dataKartu()); }).catch(function () { });
    else if (act === 'png') MR.UI.kerja(b, function () { return Kartu.unduhPng(dataKartu(), st.balik ? 'belakang' : 'depan'); }).catch(function () { });
    else if (act === 'salin-rek') P.salin(String(((st.data.aturan || {}).rekeningTujuan || {}).nomor || ''), 'Nomor rekening disalin.');
    else if (act === 'bukti') P.pilihBerkas('image/jpeg,image/png,application/pdf').then(function (f) { if (!f) return; return P.siapkanGambar(f, 1600, 0.85).then(function (x) { st.bukti = x; gambarTab(); }); }).catch(function (er) { MR.UI.galat(er); });
    else if (act === 'ajukan') {
      var at = st.data.aturan || {};
      if (at.agenBayar && +at.biaya > 0 && !st.bukti) { MR.UI.toast('Pilih bukti transfer terlebih dahulu.', 'warn'); return; }
      var cat = (D.querySelector('[data-catatan]') || {}).value || '';
      MR.UI.kerja(b, function () { return P.panggil('portal.ajukan', { catatan: cat, bukti: st.bukti ? { data: st.bukti.data, mime: st.bukti.mime, nama: st.bukti.nama } : null }, { batas: 90000 }); }).then(function () {
        st.bukti = null; MR.UI.toast('Pengajuan terkirim. Admin akan memverifikasi.', 'ok'); return muatData(false);
      }).catch(function () { });
    }
    else if (act === 'sandi') tampilGanti(false);
    else if (act === 'keluar') keluar();
  });
  D.addEventListener('keydown', function (ev) { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('[data-kartu-portal]')) { ev.preventDefault(); ev.target.click(); } });
  D.addEventListener('visibilitychange', function () { if (D.visibilityState === 'visible' && st.sesi && st.data) muatData(false).catch(function () { }); });

  function mulai() {
    Kartu.basis = '';
    P.mulai();
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('portal/sw.js', { scope: 'portal/' }).catch(function () { });
    st.sesi = muatSesi();
    if (!st.sesi) { tampilMasuk(); return; }
    P.token = st.sesi.token;
    if (st.sesi.pengguna && st.sesi.pengguna.wajibGanti) { tampilGanti(true); return; }
    muatData(true);
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', mulai); else mulai();
})(window, document);
