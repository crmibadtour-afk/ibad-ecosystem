/* =====================================================================
 * portal.js — Portal Anggota Shahib (Membership & Travelpreneur) dan agen.
 * Masuk dengan nomor HP + password dari kantor (wajib diganti saat pertama),
 * atau lewat magic link / kartu NFC (portal/k/<token>). Sesi dari tautan bisa
 * melihat dan melakukan aksi ringan; data pribadi terbuka setelah memasukkan password.
 * Tab Tugas, Materi, Tukar Poin, dan Leaderboard ada di portal-fitur.js;
 * banner, paket, berita, video, dan halaman Kabar IBAD TOUR di portal-kabar.js.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var P = W.Publik, e = P.e, B = W.Bersama, KUNCI = 'ibad_portal_sesi', KUNCI_DATA = 'ibad_portal_data';
  var st = { sesi: null, data: null, tab: 'beranda', saya: 'profil', bukti: null, balik: false };
  var akar = function () { return D.getElementById('akar'); };
  var SUMBER = B.SUMBER_POIN, tabLain = {};
  function tgl(t, pendek) { if (!t) return '—'; var b = B.BULAN[+String(t).slice(5, 7) - 1] || ''; return (+String(t).slice(8, 10)) + ' ' + (pendek ? b.slice(0, 3) : b) + ' ' + String(t).slice(0, 4); }
  function angka(n) { return (+n || 0).toLocaleString('id-ID'); }
  function jenis(j) { return j === 'TRAVELPRENEUR' ? 'Shahib Travelpreneur' : 'Shahib Membership'; }

  /* ---------------- sesi ---------------- */
  function muatSesi() { try { var s = JSON.parse(localStorage.getItem(KUNCI) || 'null'); if (s && s.token && s.exp > Date.now()) return s; } catch (x) { } return null; }
  function simpanSesi(r) { st.simpanan = {}; st.sesi = { token: r.token, pengguna: r.pengguna, exp: Date.now() + 6.9 * 24 * 3600e3 }; P.token = r.token; try { localStorage.setItem(KUNCI, JSON.stringify(st.sesi)); } catch (x) { } }
  function keluar(pesan) {
    st.sesi = null; st.data = null; st.simpanan = {}; P.token = ''; if (W.Portal.kabar) W.Portal.kabar.lupa();
    try { localStorage.removeItem(KUNCI); localStorage.removeItem(KUNCI_DATA); } catch (x) { }
    tampilMasuk(pesan);
  }
  P.saatBerakhir = function (kode) { if (kode === 'GANTI_SANDI') tampilGanti(true); else if (st.sesi) keluar(st.sesi && st.sesi.pengguna && st.sesi.pengguna.terbatas ? 'Tautan ini sudah tidak berlaku. Masuk dengan password, atau minta tautan baru ke admin.' : 'Sesi berakhir. Silakan masuk kembali.'); };

  /* ---------------- masuk & ganti password ---------------- */
  function tampilMasuk(pesan) {
    D.title = 'Masuk · Portal Anggota IBAD TOUR';
    akar().innerHTML = '<div class="portal-masuk">' + Hiasan.html('masuk', { utama: true }) + '<form class="kartu-masuk masuk" novalidate autocomplete="on"><img class="logo-masuk" src="assets/logo-hitam.png" data-logo alt="IBAD TOUR">' +
      '<p class="salam">Assalamu\'alaikum warahmatullahi wabarakatuh</p><p class="tagline">Perjalanan Penuh Cinta</p><h1>Portal Anggota</h1>' +
      (pesan ? '<div class="pesan-masuk" role="alert">' + e(pesan) + '</div>' : '') +
      '<div class="form"><div class="fld" data-k="hp"><label for="p-hp">Nomor HP</label><input class="inp" id="p-hp" name="hp" type="tel" inputmode="tel" autocomplete="username" placeholder="0812 3456 7890"><span class="galat"></span></div>' +
      '<div class="fld" data-k="password"><label for="p-pw">Password</label><div class="inp-sandi"><input class="inp" id="p-pw" name="password" type="password" autocomplete="current-password" placeholder="Password dari admin IBAD TOUR"><button type="button" data-lihat aria-label="Tampilkan password">' + ikon('eye') + '</button></div><span class="galat"></span></div></div>' +
      '<button type="submit" class="btn primer">Masuk</button><p class="catatan">Untuk Shahib Membership, Travelpreneur, dan agen IBAD TOUR.<br>Lupa password? Hubungi 0811 355 567 (Admin 1).</p><p class="catatan">Demi keamanan, waktu masuk dan aktivitas penting di portal dicatat.</p></form>' +
      '<button type="button" class="tb-ikon tb-tema tema-masuk" data-tombol-tema aria-label="Mode terang atau gelap"></button></div>';
    Tema.pasangLogo(); P.pasangTombolTema(D.querySelector('[data-tombol-tema]'));
    var f = akar().querySelector('form');
    f.querySelector('[data-lihat]').onclick = function () { var i = f.password; i.type = i.type === 'password' ? 'text' : 'password'; this.innerHTML = ikon(i.type === 'password' ? 'eye' : 'eye-off'); };
    f.onsubmit = function (ev) {
      ev.preventDefault();
      var hp = f.hp.value.trim(), pw = f.password.value, gal = {};
      if (!B.hpValid(hp)) gal.hp = 'Isi nomor HP yang sah.'; if (!pw) gal.password = 'Isi password.';
      if (Object.keys(gal).length) { MR.UI.tandaiGalat(f, gal); return; }
      MR.UI.kerja(f.querySelector('.btn.primer'), function () { return P.panggil('portal.masuk', { hp: hp, password: pw, perangkat: P.perangkat() }, { token: '' }); }).then(function (r) {
        simpanSesi(r);
        if (r.pengguna.wajibGanti) tampilGanti(true); else muatData(true);
      }).catch(function () { f.password.value = ''; });
    };
    setTimeout(function () { if (W.innerWidth > 760) f.hp.focus(); }, 60);
  }
  function tampilGanti(wajib) {
    D.title = 'Ganti password · Portal Anggota IBAD TOUR';
    akar().innerHTML = '<div class="portal-masuk">' + Hiasan.html('masuk', { utama: true }) + '<form class="kartu-masuk masuk" novalidate><img class="logo-masuk" src="assets/logo-hitam.png" data-logo alt="IBAD TOUR"><h1 style="margin-top:4px">Ganti password</h1>' +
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
      MR.UI.kerja(f.querySelector('.btn.primer'), function () { return P.panggil('portal.gantiSandi', { lama: d.lama, baru: d.baru, perangkat: P.perangkat() }); }, { form: f }).then(function (r) {
        simpanSesi(r); MR.UI.toast('Password diganti.', 'ok'); muatData(true);
      }).catch(function () { });
    };
  }

  /* ---------------- data ---------------- */
  function muatData(tampilMuat) {
    if (!st.data) { try { st.data = JSON.parse(localStorage.getItem(KUNCI_DATA) || 'null'); } catch (x) { } }
    if (st.data && st.sesi.pengguna.terbatas && !st.data.terbatas) st.data = null;       /* data pribadi dari sesi password sebelumnya tidak ditampilkan */
    if (st.data && st.data.profil && st.data.profil.id === st.sesi.pengguna.profilId) gambarApp();
    else if (tampilMuat) akar().innerHTML = '<div class="portal-app"><div class="portal-isi" style="padding-top:40px"><div class="kerangka blok" style="height:420px;max-width:300px;margin:0 auto;border-radius:18px"></div><div class="kerangka blok" style="height:90px;margin-top:16px"></div></div></div>';
    return P.panggil('portal.saya', {}, { diam: !!st.data }).then(function (d) {
      if (d.wajibGanti) { tampilGanti(true); return; }
      var beda = JSON.stringify(d) !== JSON.stringify(st.data);
      st.data = d; try { localStorage.setItem(KUNCI_DATA, JSON.stringify(d)); } catch (x) { }
      if (beda || !D.querySelector('.portal-app [data-tab-isi]')) gambarApp();
    }).catch(function (er) { if (!st.sesi) return; if (!st.data) akar().innerHTML = '<div class="portal-app"><div class="portal-isi" style="padding-top:40px">' + '<div class="pub-kartu"><div class="kosong"><span class="bulat-ikon">' + ikon('triangle-alert') + '</span><b>Data gagal dimuat</b><p>' + e(er.message) + '</p><button type="button" class="btn primer" data-ulang>Coba lagi</button></div></div></div></div>'; var u = D.querySelector('[data-ulang]'); if (u) u.onclick = function () { muatData(true); }; });
  }

  /* ---------------- aplikasi ---------------- */
  function anggotaAktif() { var a = (st.data || {}).anggota; return !!(a && a.status === 'AKTIF'); }
  function nav() { return anggotaAktif() ? [['beranda', 'Beranda', 'house'], ['tugas', 'Tugas', 'clipboard-list'], ['tukar', 'Tukar Poin', 'gift'], ['materi', 'Materi', 'images'], ['saya', 'Saya', 'user']] : [['beranda', 'Beranda', 'house'], ['saya', 'Saya', 'user']]; }
  function aktifNav() { return st.tab === 'papan' || st.tab === 'kabar' ? 'beranda' : st.tab; }
  function gambarApp() {
    var d = st.data; if (!d) return;
    D.title = 'Portal Anggota · IBAD TOUR';
    var namaDepan = B.judul(String(d.profil.nama || '').split(' ')[0] || '');
    akar().innerHTML = '<div class="portal-app"><header class="portal-atas"><img data-logo src="assets/logo-hitam.png" alt="IBAD TOUR"><span class="tumbuh"></span><button type="button" class="tb-ikon tb-tema" data-tombol-tema aria-label="Mode terang atau gelap"></button>' +
      '<button type="button" class="tb-ikon" data-p="segar" aria-label="Muat ulang" title="Muat ulang">' + ikon('refresh-cw') + '</button></header>' +
      '<div class="portal-sapa"><small>Assalamu\'alaikum,</small><h1>' + e(B.judul(d.profil.nama)) + '</h1></div><main class="portal-isi" data-tab-isi></main></div>' +
      '<div class="portal-bawah"><nav style="grid-template-columns:repeat(' + nav().length + ',minmax(0,1fr))">' + nav().map(function (x) {
        return '<button type="button" data-nav="' + x[0] + '" class="' + (aktifNav() === x[0] ? 'aktif' : '') + '">' + ikon(x[2]) + '<span>' + x[1] + '</span></button>';
      }).join('') + '</nav></div>';
    void namaDepan;
    Tema.pasangLogo(); P.pasangTombolTema(D.querySelector('[data-tombol-tema]'));
    gambarTab();
  }
  function gambarTab() {
    var w = D.querySelector('[data-tab-isi]'); if (!w) return;
    if (!anggotaAktif() && st.tab !== 'saya' && st.tab !== 'kabar') st.tab = 'beranda';
    /* foto hanya di Beranda; tab lain memakai sapaan polos */
    var sp = D.querySelector('.portal-sapa'), ada = sp.querySelector('.hias'); sp.classList.toggle('ada-hias', st.tab === 'beranda'); if (st.tab === 'beranda' && !ada) sp.insertAdjacentHTML('afterbegin', Hiasan.html('portal-header', { utama: true })); else if (st.tab !== 'beranda' && ada) ada.remove();
    D.querySelectorAll('[data-nav]').forEach(function (b) { b.classList.toggle('aktif', b.getAttribute('data-nav') === aktifNav()); });
    if (tabLain[st.tab]) { tabLain[st.tab](w); W.scrollTo(0, 0); return; }
    w.innerHTML = st.tab === 'saya' ? tabSaya() : tabBeranda();
    if (st.tab === 'beranda' && tabLain._beranda) tabLain._beranda(w);
    var k = w.querySelector('[data-kartu-portal]');
    if (k) Kartu.gambar(dataKartu()).then(function (c) {
      if (!k.isConnected) return;
      k.classList.toggle('mendatar', c.depan.width > c.depan.height);
      k.innerHTML = '<div class="putar"><div class="muka depan"><img alt="ID Card sisi depan" src="' + c.depan.toDataURL('image/png') + '"></div><div class="muka belakang"><img alt="ID Card sisi belakang" src="' + c.belakang.toDataURL('image/png') + '"></div></div>';
    }).catch(function () { });
    W.scrollTo(0, 0);
  }
  function dataKartu() { var d = st.data, a = d.anggota; return { nama: d.profil.nama, jenis: a.jenis, kodeIti: a.kodeIti, isiQr: a.isiQr, tanggalAktif: a.tanggalAktif, kode: (d.kartu || {}).kode === 'BARCODE' ? 'BARCODE' : 'QR', catatan: (d.kartu || {}).catatan || '' }; }
  function kartuPoin() {
    var d = st.data, p = d.poin;
    return '<div class="portal-angka"><div><small>' + (p.beku ? 'Poin dibekukan' : 'Poin aktif') + '</small><b>' + angka(p.beku || p.aktif) + '</b></div><div><small>Hadir majelis</small><b>' + angka(d.jumlahHadir) + '</b></div></div>' +
      (p.beku ? '<p class="pemberitahuan" style="margin-top:10px">' + ikon('info') + 'Poin bisa dipakai lagi saat keanggotaan aktif kembali.</p>' : '') +
      (p.akanHangus ? '<p class="pemberitahuan" style="margin-top:10px">' + ikon('clock') + '<span><b>' + angka(p.akanHangus) + ' poin</b> akan hangus mulai ' + e(tgl(p.tglHangus)) + '. Tukarkan sebelum tanggal itu.</span></p>' : '') +
      masaTukar(p.siklus, p.aktif) +
      (p.tertahan ? '<p class="pemberitahuan" style="margin-top:10px">' + ikon('info') + angka(p.tertahan) + ' poin tertahan, aktif saat Anda menjadi anggota.</p>' : '');
  }
  /* v3.0.0: siklus masa tukar; mulai 90 hari terakhir berubah menjadi pengingat */
  function masaTukar(s, saldo) {
    if (!s) return ''; var teks = 'Masa tukar berakhir ' + e(tgl(s.akhir)) + ' · ' + (s.sisa ? 'sisa ' + angka(s.sisa) + ' hari' : 'hari ini terakhir');
    if (s.sisa > 90 || !(saldo > 0)) return '<p class="redup teks-kecil" style="margin-top:10px">' + teks + '</p>';
    return '<p class="pemberitahuan' + (s.sisa <= 7 ? ' bahaya' : '') + '" style="margin-top:10px" data-masa-tukar="' + (s.sisa <= 7 ? 7 : s.sisa <= 30 ? 30 : 90) + '">' + ikon('calendar-clock') + '<span><b>' + teks + '.</b> Tukarkan ' + angka(saldo) + ' poin Anda sebelum tanggal itu. Setelahnya saldo kembali ke nol dan peringkat Anda tetap.</span></p>';
  }
  function kartuKomisi() {
    var d = st.data, k = d.komisi; if (d.terbatas) return anggotaAktif() ? '<section class="pub-kartu"><div class="ki-kepala">' + ikon('hand-coins') + '<h3>Komisi umrah</h3></div>' + kunciSandi('Masukkan password untuk melihat komisi Anda.') + '</section>' : '';
    if (!k) return ''; var S = { BELUM: 'cek', DIBAYAR: 'lengkap', TINJAU: 'kurang' };
    return '<section class="pub-kartu" data-komisi><div class="ki-kepala">' + ikon('hand-coins') + '<h3>Komisi umrah</h3></div><div class="portal-angka rupiah"><div><small>Belum dibayar</small><b>Rp' + angka(k.total.BELUM) + '</b></div><div><small>Sudah dibayar</small><b>Rp' + angka(k.total.DIBAYAR) + '</b></div></div><ul class="portal-daftar" style="margin-top:10px">' + k.daftar.map(function (x) {
      return '<li><span class="tumbuh"><b>' + (x.sumber === 'REFERENSI' ? 'Mengajak ' + e(x.nama) : 'Umrah Anda sendiri') + '</b><small>' + (x.grup ? e(x.grup) + ' · ' : '') + e(tgl(x.tanggal, true)) + (x.dibayarPada ? ' · dibayar ' + e(tgl(x.dibayarPada, true)) : '') + '</small></span><span class="pt-kanan"><b class="angka">Rp' + angka(x.jumlah) + '</b><span class="status ' + S[x.status] + '">' + B.STATUS_KOMISI[x.status] + '</span></span></li>';
    }).join('') + '</ul><p class="redup teks-kecil" style="margin-top:10px">Komisi dibayarkan oleh kantor IBAD TOUR. Pertanyaan bisa disampaikan ke admin.</p></section>';
  }
  function kartuBenefit() { return '<section class="pub-kartu" data-benefit><div class="ki-kepala">' + ikon('sparkles') + '<h3>Benefit & Diskon</h3><span class="chip waktu" style="margin-left:auto">Segera hadir</span></div><p class="redup">Keuntungan dan potongan khusus anggota sedang disiapkan.</p></section>'; }
  function infoAgenda() { return { hari: B.hariIni(), datang: st.data.agenda || [], lalu: st.data.agendaLalu || [] }; }
  function daftarAgenda() { return '<section class="pub-kartu" data-info-majelis><div class="ki-kepala">' + ikon('calendar-days') + '<h3>Majelis Taklim</h3></div>' + InfoMajelis.kartu(infoAgenda(), { lain: 3 }) + '</section>'; }
  function tabBeranda() {
    var d = st.data, a = d.anggota, aktif = !!a && a.status === 'AKTIF', h = '';
    if (aktif) {
      h += '<section><div class="kartu-portal' + (st.balik ? ' balik' : '') + '" data-kartu-portal data-p="balik" role="button" tabindex="0" aria-label="Balik ID Card"><div class="kartu-id-muat kerangka" style="border-radius:18px;aspect-ratio:54/85.6"></div></div>' +
        '<p class="petunjuk-balik">Ketuk kartu untuk melihat sisi belakang · tunjukkan saat absensi majelis</p>' +
        '<div class="baris bungkus" style="justify-content:center;margin-top:10px"><button type="button" class="btn kecil" data-p="pdf">' + ikon('file-down', 'kecil') + 'Unduh PDF</button><button type="button" class="btn kecil" data-p="png">' + ikon('image', 'kecil') + 'Simpan gambar</button></div></section>';
    } else if (a && a.status !== 'AKTIF') {
      h += '<section class="pub-kartu"><div class="kosong"><span class="bulat-ikon">' + ikon('id-card') + '</span><b>Keanggotaan sedang nonaktif</b><p>Hubungi admin IBAD TOUR untuk mengaktifkan kembali keanggotaan ' + e(a.kodeIti) + '.</p></div></section>';
    }
    if (d.agen && !(a && a.status === 'AKTIF' && a.jenis === 'TRAVELPRENEUR')) h += kartuPengajuan();
    /* v2.6.0: sesudah kartu, urutan bagian mengikuti Pengaturan → Portal & Media (bawaan: banner, poin & tugas, paket, berita, video, majelis, leaderboard) */
    var bagian = {
      ringkas: aktif ? '<section class="pub-kartu"><div class="ki-kepala">' + ikon('award') + '<h3>' + e(jenis(a.jenis)) + '</h3><span class="chip shahib">' + e(a.kodeIti) + '</span></div>' + kartuPoin() + '<div data-tugas-ringkas></div></section>' :
        '<section class="pub-kartu"><div class="ki-kepala">' + ikon('award') + '<h3>Poin loyalitas</h3></div>' + kartuPoin() + '</section>',
      papan: aktif ? '<div data-pintas></div>' : '', majelis: daftarAgenda()
    };
    return h + '<div data-kabar="siaran"></div>' + W.Portal.kabar.urutan().map(function (id) { return bagian[id] !== undefined ? bagian[id] : '<div data-kabar="' + id + '"></div>'; }).join('') + (aktif ? kartuBenefit() : '');
  }
  function kartuPengajuan() {
    if (st.data.terbatas) return '<section class="pub-kartu"><div class="ki-kepala">' + ikon('badge-check') + '<h3>Aktivasi Shahib Travelpreneur</h3></div>' + kunciSandi('Masukkan password untuk mengajukan aktivasi.') + '</section>';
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
  function tabSaya() {
    return Bar.html('tab-saya', 'seg', [['profil', 'Profil'], ['riwayat', 'Riwayat'], ['keluarga', 'Keluarga']].map(function (x) { return '<button type="button" data-p="saya" data-v="' + x[0] + '" class="' + (st.saya === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join(''), { atr: 'role="group" aria-label="Data saya"' }) + '<div class="portal-isi-dalam">' + ({ profil: tabProfil, riwayat: tabRiwayat, keluarga: tabKeluarga })[st.saya]() + '</div>';
  }
  /* sesi dari magic link: bagian data pribadi terkunci sampai password dimasukkan */
  function kunciSandi(teks) {
    return st.data.punyaSandi ? '<form class="kunci-sandi" data-kunci novalidate><span class="bulat-ikon">' + ikon('lock') + '</span><p>' + e(teks) + '</p><div class="fld" data-k="password"><div class="inp-sandi"><input class="inp" name="password" type="password" autocomplete="current-password" placeholder="Password portal" aria-label="Password portal"><button type="button" data-lihat aria-label="Tampilkan password">' + ikon('eye') + '</button></div><span class="galat"></span></div><button type="submit" class="btn primer lebar-penuh">' + ikon('lock-open') + 'Buka</button></form>' :
      '<div class="kunci-sandi"><span class="bulat-ikon">' + ikon('lock') + '</span><p>Bagian ini memakai password. Minta password portal ke admin IBAD TOUR.</p><a class="btn" target="_blank" rel="noopener" href="https://wa.me/62811355567">' + ikon('message-circle') + 'Hubungi admin</a></div>';
  }
  function tabRiwayat() {
    var d = st.data, r = d.riwayat || [], p = d.poin.daftar || [], hd = d.hadir || [];
    return '<section class="pub-kartu"><div class="ki-kepala">' + ikon('plane') + '<h3>Riwayat umrah</h3></div>' + (r.length ? '<ul class="linimasa">' + r.map(function (x, i) {
      return '<li class="' + (i === 0 ? 'utama' : '') + '"><b>' + (x.akan ? 'Akan berangkat: ' : '') + e(x.nama) + '</b><small>' + e(tgl(x.tanggal)) + (x.tanggalPulang ? ' – ' + e(tgl(x.tanggalPulang)) : '') + (x.paket ? ' · ' + e(x.paket) : '') + (x.peran && x.peran !== 'JAMAAH' ? ' · ' + e(B.judul(x.peran)) : '') + '</small></li>';
    }).join('') + '</ul>' : '<p class="redup">Belum ada riwayat keberangkatan bersama IBAD TOUR.</p>') + '</section>' + kartuKomisi() +
      '<section class="pub-kartu"><div class="ki-kepala">' + ikon('award') + '<h3>Riwayat poin</h3></div>' + (p.length ? '<ul class="portal-daftar">' + p.map(function (x) {
        return '<li><span class="tumbuh"><b>' + e(SUMBER[x.sumber] || x.sumber) + '</b><small>' + e(tgl(x.tanggal, true)) + (x.keterangan ? ' · ' + e(x.keterangan) : '') + (x.status === 'TERTAHAN' ? ' · tertahan' : '') + '</small></span><span class="nilai' + (+x.jumlah < 0 ? ' minus' : '') + '">' + (+x.jumlah > 0 ? '+' : '') + angka(x.jumlah) + '</span></li>';
      }).join('') + '</ul>' : '<p class="redup">Belum ada poin.</p>') + '</section>' +
      '<section class="pub-kartu"><div class="ki-kepala">' + ikon('calendar-check') + '<h3>Kehadiran majelis</h3><span class="chip isi">' + angka(d.jumlahHadir) + ' kali</span></div>' + (hd.length ? '<ul class="portal-daftar">' + hd.map(function (x) {
        return '<li><span class="tumbuh"><b>' + e(x.nama) + '</b><small>' + e(tgl(x.tanggal)) + '</small></span></li>';
      }).join('') + '</ul>' : '<p class="redup">Belum ada kehadiran tercatat.</p>') + '</section>';
  }
  function tabKeluarga() {
    if (st.data.terbatas) return '<section class="pub-kartu">' + kunciSandi('Masukkan password untuk melihat keluarga yang tertaut.') + '</section>';
    var k = st.data.keluarga || [];
    return '<section class="pub-kartu"><div class="ki-kepala">' + ikon('users') + '<h3>Keluarga</h3></div>' + (k.length ? '<ul class="portal-daftar">' + k.map(function (x) {
      return '<li><span class="av kecil">' + e(B.inisial(x.nama)) + '</span><span class="tumbuh"><b>' + e(B.judul(x.nama)) + '</b><small>' + e(x.hubungan) + '</small></span></li>';
    }).join('') + '</ul>' : '<p class="redup">Belum ada keluarga yang tertaut. Hubungi admin bila ingin menautkan anggota keluarga.</p>') + '</section>';
  }
  function tabProfil() {
    var p = st.data.profil, a = st.data.anggota, baris = function (k, v) { return '<dt>' + e(k) + '</dt><dd>' + (v ? e(v) : '<span class="redup">—</span>') + '</dd>'; };
    var terbatas = st.data.terbatas;
    if (terbatas) return '<section class="pub-kartu"><div class="ki-kepala">' + ikon('user') + '<h3>Data saya</h3></div><dl class="bi-dua">' + baris('Nama', B.judul(p.nama)) + (a ? baris('Kode anggota', a.kodeIti + ' · ' + jenis(a.jenis)) + baris('Aktif sejak', tgl(a.tanggalAktif)) : '') + '</dl>' + kunciSandi('Masukkan password untuk melihat data pribadi atau mengganti password.') + '</section>' + kakiProfil(true);
    return '<section class="pub-kartu"><div class="ki-kepala">' + ikon('user') + '<h3>Data saya</h3></div><dl class="bi-dua">' + baris('Nama', B.judul(p.nama)) + baris('ID profil', p.id) +
      (a ? baris('Kode anggota', a.kodeIti + ' · ' + jenis(a.jenis)) + baris('Aktif sejak', tgl(a.tanggalAktif)) : '') + baris('NIK', p.nik) + baris('Jenis kelamin', p.jk === 'L' ? 'Laki-laki' : p.jk === 'P' ? 'Perempuan' : '') +
      baris('Tempat, tanggal lahir', (p.tempatLahir ? B.judul(p.tempatLahir) + ', ' : '') + (p.tglLahir ? tgl(p.tglLahir) : '')) + baris('Nomor HP', B.fmtHp(p.hp)) + baris('Email', p.email) +
      baris('Alamat', p.alamat) + baris('Paspor', p.paspor ? p.paspor + (p.pasporHabis ? ' · berlaku s.d. ' + tgl(p.pasporHabis) : '') : '') + '</dl>' +
      '<p class="redup teks-kecil" style="margin-top:12px">Ada data yang keliru? Sampaikan ke admin IBAD TOUR; perubahan data dilakukan di kantor.</p></section>' +
      kakiProfil(false);
  }
  function kakiProfil(terbatas) {
    return '<section class="pub-kartu"><label class="mt-saklar polos"><span>Tampilan ringan<small>Foto tidak dimuat di HP ini, cocok untuk kuota terbatas</small></span><span class="saklar"><input type="checkbox" data-ringan' + (Hiasan.ringan() ? ' checked' : '') + '><i></i></span></label></section>' +
      '<section class="pub-kartu"><div class="baris bungkus">' + (terbatas ? '' : '<button type="button" class="btn" data-p="sandi">' + ikon('key-round') + 'Ganti password</button>') + '<a class="btn" target="_blank" rel="noopener" href="https://wa.me/62811355567">' + ikon('message-circle') + 'Hubungi admin</a>' +
      '<button type="button" class="btn bahaya" data-p="keluar">' + ikon('log-out') + 'Keluar</button></div><p class="redup teks-kecil" style="margin-top:12px">Demi keamanan akun Anda, IBAD TOUR mencatat waktu masuk, unduhan, kiriman tugas, klaim, dan jenis perangkat yang dipakai.</p></section>' +
      '<p class="pub-kaki">PT. Ibadurrahman Tur Indonesia · www.ibadtour.com<br>0811 355 567 (Admin 1) · 0811 315 446 (Admin 2)</p>';
  }

  D.addEventListener('click', function (ev) {
    var n = ev.target.closest('[data-nav]'); if (n) { ke(n.getAttribute('data-nav')); return; }
    var mj = ev.target.closest('[data-info-majelis] [data-mj]'); if (mj) { InfoMajelis.buka(infoAgenda(), mj.dataset.mj); return; }
    var b = ev.target.closest('[data-p]'); if (!b) return;
    var act = b.getAttribute('data-p');
    if (act === 'balik') { st.balik = !st.balik; b.classList.toggle('balik', st.balik); }
    else if (act === 'segar') MR.UI.kerja(b, function () { return muatData(false); }).catch(function () { });
    else if (act === 'saya') { st.saya = b.getAttribute('data-v'); gambarTab(); }
    else if (act === 'ke') ke(b.getAttribute('data-v'));
    else if (act === 'pdf') MR.UI.kerja(b, function () { return Kartu.unduhPdf(dataKartu()); }).then(function () { lapor('KARTU', 'pdf', 'PDF'); }).catch(function () { });
    else if (act === 'png') MR.UI.kerja(b, function () { return Kartu.unduhPng(dataKartu(), st.balik ? 'belakang' : 'depan'); }).then(function () { lapor('KARTU', 'png', 'Gambar'); }).catch(function () { });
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
  D.addEventListener('change', function (ev) { if (ev.target.matches && ev.target.matches('[data-ringan]')) Hiasan.atur(ev.target.checked ? '1' : '0'); });
  /* buka data pribadi dari sesi magic link */
  D.addEventListener('submit', function (ev) {
    var f = ev.target.closest('[data-kunci]'); if (!f) return; ev.preventDefault();
    if (!f.password.value) { MR.UI.tandaiGalat(f, { password: 'Isi password.' }); return; }
    MR.UI.kerja(f.querySelector('[type=submit]'), function () { return P.panggil('portal.buka', { password: f.password.value, perangkat: P.perangkat() }); }, { form: f }).then(function (r) { simpanSesi(r); if (r.pengguna.wajibGanti) tampilGanti(true); else muatData(false); }).catch(function () { f.password.value = ''; });
  });
  D.addEventListener('click', function (ev) { var l = ev.target.closest('[data-kunci] [data-lihat]'); if (!l) return; var i = l.parentNode.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; l.innerHTML = ikon(i.type === 'password' ? 'eye' : 'eye-off'); });
  function ke(tab) { st.tab = tab; gambarTab(); }
  function lapor(jenisUnduh, id, ket) { P.panggil('portal.catat', { jenis: jenisUnduh, id: id, ket: ket || '', perangkat: P.perangkat() }, { diam: true }).catch(function () { }); }

  /* ---------------- template kartu dari kantor (berkas disimpan di HP supaya cepat) ---------------- */
  Kartu.sumber = {
    aturan: function () { return ((st.data || {}).template || {}).aturan || {}; }, aset: function () { return ((st.data || {}).template || {}).aset || {}; },
    ambil: function (j) {
      var id = (this.aset()[j] || {}).id, kunci = location.origin + '/_kartu/' + j + '/' + id, C = W.caches ? caches.open('ibad-kartu') : Promise.reject();
      return C.then(function (c) { return c.match(kunci).then(function (r) { return r ? r.text() : Promise.reject(); }); }).catch(function () {
        return P.panggil('portal.aset', { jenis: j }, { diam: true }).then(function (d) { var u = 'data:' + d.mime + ';base64,' + d.data; C.then(function (c) { c.keys().then(function (ks) { ks.forEach(function (k) { if (k.url.indexOf('/_kartu/' + j + '/') > -1 && k.url !== kunci) c.delete(k); }); }); c.put(kunci, new Response(u)); }).catch(function () { }); return u; });
      });
    }
  };

  /* ---------------- magic link & kartu NFC: portal/#k/<token>[/c] ---------------- */
  /* v2.5.0: kartu ditempel ke HP panitia yang sedang bertugas → dicatat hadir oleh k.html, bukan membuka portal */
  function mejaBertugas() {
    try {
      var s = JSON.parse(localStorage.getItem('ibad_sesi') || 'null'), a = JSON.parse(localStorage.getItem('ibad_resepsi_aktif') || 'null'), p = s && s.token && s.exp > Date.now() ? s.pengguna || {} : {};
      return p.peran === 'PANITIA' || (p.peran === 'OPERATIONAL' && !!a && a.hari === B.hariIni());
    } catch (x) { return false; }
  }
  function tokenAlamat() {
    /* v2.7.0: QR di kartu (#a/<kode>). HP panitia yang bertugas: catat hadir; HP lain: halaman masuk, atau langsung portal bila sudah masuk */
    if (/^#a\/[\w-]+$/.test(location.hash)) { if (mejaBertugas()) { location.replace('portal/k.html' + location.hash); return { pindah: true }; } history.replaceState(null, '', location.pathname); return null; }
    var m = location.hash.match(/^#k\/([\w-]{20,})(\/c)?/); if (!m) return null; if (m[2] && mejaBertugas()) { location.replace('portal/k.html' + location.hash); return { pindah: true }; } history.replaceState(null, '', location.pathname); return { k: m[1], c: m[2] ? 1 : 0 };
  }
  function masukTautan(x) {
    if (x.pindah) return Promise.resolve();
    akar().innerHTML = '<div class="portal-masuk"><div class="kartu-masuk" style="text-align:center"><img class="logo-masuk" src="assets/logo-hitam.png" data-logo alt="IBAD TOUR"><p class="tagline">Perjalanan Penuh Cinta</p><div class="cincin-muat" style="margin:18px auto"></div><p class="redup">Membuka portal Anda…</p></div></div>'; Tema.pasangLogo();
    P.token = ''; var lama = muatSesi();
    return P.panggil('portal.tautan', { k: x.k, c: x.c, perangkat: P.perangkat() }, { token: '' }).then(function (r) {
      /* sudah masuk dengan password sebagai orang yang sama: sesi penuhnya tetap dipakai */
      if (lama && !lama.pengguna.terbatas && lama.pengguna.profilId === r.pengguna.profilId && !lama.pengguna.wajibGanti) { st.sesi = lama; P.token = lama.token; } else simpanSesi(r);
      return muatData(true);
    }, function (er) {
      if (lama && er.code === 'JARINGAN') { st.sesi = lama; P.token = lama.token; return muatData(true); }
      if (lama) { st.sesi = lama; P.token = lama.token; MR.UI.toast(er.message, 'warn', { durasi: 7000 }); return muatData(true); }
      tampilMasuk(er.message);
    });
  }
  W.Portal = { st: st, tab: tabLain, kunciSandi: kunciSandi, tgl: tgl, angka: angka, jenis: jenis, ke: ke, lapor: lapor, muatData: muatData, gambarTab: gambarTab };
  D.addEventListener('keydown', function (ev) { if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('[data-kartu-portal]')) { ev.preventDefault(); ev.target.click(); } });
  D.addEventListener('visibilitychange', function () { if (D.visibilityState === 'visible' && st.sesi && st.data) muatData(false).catch(function () { }); });

  function mulai() {
    Kartu.basis = '';
    P.mulai();
    if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('portal/sw.js', { scope: 'portal/' }).catch(function () { });
    var tk = tokenAlamat(); if (tk) { masukTautan(tk); return; }
    st.sesi = muatSesi();
    if (!st.sesi) { tampilMasuk(); return; }
    P.token = st.sesi.token;
    if (st.sesi.pengguna && st.sesi.pengguna.wajibGanti) { tampilGanti(true); return; }
    muatData(true);
  }
  W.addEventListener('hashchange', function () { var tk = tokenAlamat(); if (tk) masukTautan(tk); });
  /* menunggu portal-fitur.js (sama-sama defer) selesai dimuat */
  if (D.readyState === 'complete') mulai(); else D.addEventListener('DOMContentLoaded', mulai);
})(window, document);
