/* =====================================================================
 * hal-tautan.js — v2.3.0: magic link & kartu NFC di App Kantor.
 * Token hanya diminta saat disalin atau ditulis ke kartu; tidak disimpan di perangkat.
 * Kartu ditulis dengan aplikasi NFC Tools (tautannya disalin dari sini) atau langsung dari Chrome Android,
 * dan tidak dikunci baca-saja. v2.5.0: isi kartu satu per satu untuk banyak anggota (berurutan).
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e, _bentuk = null;
  var KARTU = { AKTIF: ['Aktif', 'lengkap'], DICABUT: ['Dicabut', 'kurang'], '': ['Belum ditulis', 'netral'] };
  /* portal/k/<token> butuh vercel.json; bila belum terunggah dipakai portal/#k/<token> (selalu jalan) */
  function bentuk(ulang) {
    if (!_bentuk || ulang) _bentuk = fetch('portal/k/uji', { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) { return t.indexOf('content="magic-link"') > -1; }, function () { return false; });
    return _bentuk;
  }
  function alamat(token, kartu) {
    return bentuk().then(function (rapi) { var dasar = location.origin + location.pathname.replace(/[^\/]*$/, '') + 'portal/'; return rapi ? dasar + 'k/' + token + (kartu ? '?c=1' : '') : dasar + '#k/' + token + (kartu ? '/c' : ''); });
  }
  function salinTeks(t, pesan) {
    var gagal = function () { MR.UI.modal({ judul: 'Salin manual', sempit: true, isi: '<p class="redup" style="margin-bottom:10px">Peramban menolak menyalin otomatis. Tekan lama teks ini lalu pilih Salin.</p><textarea class="inp" rows="4" readonly>' + e(t) + '</textarea>' }).el.querySelector('textarea').select(); };
    return (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { MR.UI.toast(pesan, 'ok'); }, gagal);
  }
  function minta(pid, kartu) { return API.panggil('tautan.salin', { profilId: pid, kartu: !!kartu }).then(function (r) { return alamat(r.token, kartu); }); }

  /* ================= panel di rincian anggota ================= */
  function htmlPanel(a, p) {
    var t = DB.t.TautanPortal.get(p.id), op = Sesi.op(), hidup = t && t.status === 'AKTIF', k = KARTU[t ? t.kartu : ''] || KARTU[''], aktif = a.status === 'AKTIF';
    var info = function (l, v) { return '<div><small>' + l + '</small><b>' + v + '</b></div>'; }, tb = function (s, ik, l, x) { return '<button type="button" class="btn kecil ' + (x || '') + '" data-t="' + s + '">' + ikon(ik, 'kecil') + l + '</button>'; };
    return '<div class="ki" data-tautan style="margin-bottom:18px"><div class="ki-kepala">' + ikon('nfc') + '<h3>Magic link & kartu NFC</h3>' + (hidup && op ? '<button type="button" class="btn kecil ikon" style="margin-left:auto" data-t="menu" aria-label="Pilihan magic link">' + ikon('ellipsis', 'kecil') + '</button>' : '') + '</div>' +
      '<div class="info-grup" style="margin-bottom:12px">' + info('Tautan', '<span class="status ' + (hidup ? 'lengkap' : t ? 'kurang' : 'netral') + '">' + (hidup ? 'Aktif' : t ? 'Dicabut' : 'Belum dibuat') + '</span>') +
        info('Kartu NFC', '<span class="status ' + k[1] + '">' + k[0] + '</span>' + (t && t.kartu === 'AKTIF' && t.kartuPada ? '<small class="redup" style="display:block">ditulis ' + e(U.waktu(t.kartuPada)) + '</small>' : '')) + info('Terakhir dipakai', t && t.terakhirDipakai ? e(U.waktu(t.terakhirDipakai)) : '<span class="redup">Belum pernah</span>') + '</div>' +
      (!aktif ? '<p class="redup teks-kecil">' + (p.wafat === 'WAFAT' ? 'Dicabut karena jamaah telah wafat.' : 'Tidak berlaku selama keanggotaan nonaktif. Aktif kembali saat anggota diaktifkan.') + '</p>' : !op ? '' : hidup ?
        '<div class="baris bungkus">' + tb('salin', 'copy', 'Salin tautan', 'primer') + (B.hpValid(p.hp) && !p.wafat ? tb('wa', 'message-circle', 'Kirim WhatsApp') : '') + tb('tulis', 'nfc', 'Isi kartu NFC') + '</div>' + (t.kartu === 'DICABUT' ? '<p class="pemberitahuan" style="margin-top:10px">' + ikon('info') + '<span>Kartu yang lama sudah tidak berlaku. Tulis ulang kartunya dengan tautan yang baru.</span></p>' : '') :
        '<p class="redup teks-kecil" style="margin-bottom:10px">Anggota membuka portal tanpa mengetik password: cukup klik tautan atau tempelkan kartu ke HP. Kartu yang sama dipakai untuk absen majelis di HP panitia.</p>' + tb('buat', 'link', t ? 'Buat tautan baru' : 'Buat magic link', 'primer')) + '</div>';
  }
  function pasang(w, kode) {
    var el = w.querySelector('[data-tautan]'); if (!el) return;
    el.onclick = function (ev) {
      var b = ev.target.closest('[data-t]'); if (!b) return; ev.stopPropagation(); var s = b.dataset.t, a = DB.t.Anggota.get(kode), p = DB.t.Profil.get(a.profilId);
      if (s === 'buat') MR.UI.kerja(b, function () { return T('tautan.buat', { profilIds: [p.id] }); }).then(function () { MR.Router.segarkanDiam(); MR.UI.toast('Magic link siap disalin.', 'ok'); }).catch(function () { });
      else if (s === 'salin') MR.UI.kerja(b, function () { return minta(p.id).then(function (u) { return salinTeks(u, 'Tautan disalin. Kirim hanya ke ' + B.judul(U.nm(p)) + '.'); }); }).catch(function () { });
      else if (s === 'wa') MR.UI.kerja(b, function () { return minta(p.id).then(function (u) { U.bukaWa(p, U.pesanSapa(p, 'Ini tautan pribadi Bapak/Ibu untuk membuka Portal Anggota IBAD TOUR (ID Card, poin, tugas, dan hadiah):\n' + u + '\n\nMohon tidak dibagikan ke orang lain.')); }); }).catch(function () { });
      else if (s === 'tulis') isiKartu([p]);
      else if (s === 'menu') U.menuTarik(b, [{ label: 'Lihat aktivitas', ikon: 'activity', fn: function () { location.hash = '#/aktivitas/' + p.id; } }, '-',
        { label: 'Ganti tautan', ikon: 'refresh-cw', fn: function () { yakin('Ganti magic link?', 'Tautan dan kartu NFC yang sekarang langsung tidak berlaku. Anggota perlu tautan atau kartu yang baru.', 'Ganti', 'tautan.ganti', p); } },
        { label: 'Cabut tautan & kartu', ikon: 'ban', bahaya: true, fn: function () { yakin('Cabut magic link?', U.nm(p) + ' tidak bisa lagi masuk lewat tautan atau kartu. Password tetap bisa dipakai.', 'Cabut', 'tautan.cabut', p); } }]);
    };
  }
  function yakin(judul, pesan, ok, aksi, p) {
    MR.UI.konfirmasi({ judul: judul, pesan: pesan, ok: ok, bahaya: true }).then(function (y) { if (y) return T(aksi, { profilId: p.id }).then(function () { MR.Router.segarkanDiam(); MR.UI.toast(aksi === 'tautan.cabut' ? 'Tautan dan kartu dicabut.' : 'Tautan diganti. Salin atau tulis ulang kartunya.', 'ok'); }); }).catch(function (er) { MR.UI.galat(er); });
  }

  /* ================= isi kartu NFC ================= */
  /* daftar: satu anggota atau banyak anggota berurutan. Kartu dianggap jadi bila ditandai di sini,
     atau otomatis saat pertama kali ditempelkan ke HP (portal terbuka / tercatat hadir) */
  function isiKartu(daftar, judul) {
    var i = 0, selesai = 0, banyak = daftar.length > 1, tautan = '', tm = null, web = 'NDEFReader' in W;
    var m = MR.UI.modal({ judul: banyak ? 'Isi kartu berurutan' : 'Isi kartu NFC', sub: banyak ? e(judul) + ' · ' + daftar.length + ' kartu' : e(U.nm(daftar[0])), isi: '<div data-isi></div>', kaki: '<span data-kaki class="baris bungkus" style="justify-content:flex-end;flex:1"></span>', saatTutup: function () { clearInterval(tm); MR.Router.segarkanDiam(); } });
    var w = m.el.querySelector('[data-isi]'), k = m.el.querySelector('[data-kaki]');
    function jadi(p) { var t = DB.t.TautanPortal.get(p.id); return !!t && t.kartu === 'AKTIF'; }
    function gambar() {
      if (i >= daftar.length) { clearInterval(tm); w.innerHTML = '<div class="nfc-tulis ok"><span class="nfc-ikon">' + ikon('circle-check') + '</span><b>' + (banyak ? selesai + ' kartu selesai' : 'Kartu selesai') + '</b><p class="redup">' + (banyak && selesai < daftar.length ? (daftar.length - selesai) + ' dilewati dan bisa dilanjutkan nanti.' : 'Kartu siap dipakai untuk membuka portal dan absen majelis.') + '</p></div>'; k.innerHTML = '<button type="button" class="btn primer" data-tutup>Selesai</button>'; return; }
      var p = daftar[i], a = Data.T().agt.get(p.id), sudah = jadi(p); tautan = '';
      w.innerHTML = (banyak ? '<div class="nfc-orang"><span class="nfc-urut angka">' + (i + 1) + '<small>/' + daftar.length + '</small></span><span class="tumbuh"><b>' + e(U.nm(p)) + '</b><small>' + e(a ? B.kodeAnggota(a) + ' · ' + (a.jenis === 'TRAVELPRENEUR' ? 'Shahib Travelpreneur' : 'Shahib Membership') : '') + '</small></span></div>' : '') +
        '<ol class="langkah-angka nfc-langkah"><li><b>Salin tautan kartunya.</b><div class="baris bungkus" style="margin-top:8px"><button type="button" class="btn primer" data-n="salin">' + ikon('copy') + 'Salin tautan kartu</button></div></li>' +
        '<li>Buka aplikasi <b>NFC Tools</b> → tab <b>TULIS</b>. Kosongkan rekaman yang masih ada di daftar, lalu tambahkan rekaman baru <b>URL / URI</b> dan tempel tautannya.</li>' +
        '<li>Tekan <b>Tulis</b>, tempelkan kartu ke belakang HP, tahan sampai muncul tanda berhasil.</li>' +
        '<li>Tutup NFC Tools, lalu tempelkan kartunya sekali lagi. Portal <b>' + e(B.judul(U.nm(p))) + '</b> harus terbuka.</li></ol>' +
        '<p class="pemberitahuan">' + ikon('triangle-alert') + '<span>Pastikan hanya ada <b>satu rekaman</b>. Kalau rekaman anggota sebelumnya masih tertinggal di daftar, kartu ini akan membuka portal orang lain.</span></p>' +
        '<p class="nfc-status" data-status>' + status(sudah) + '</p>';
      k.innerHTML = (web ? '<button type="button" class="btn" data-n="langsung">' + ikon('nfc') + 'Tulis langsung dari HP ini</button>' : '') + (banyak ? '<button type="button" class="btn" data-n="lewat">Lewati</button>' : '<button type="button" class="btn" data-tutup>Tutup</button>') + '<button type="button" class="btn ' + (sudah ? 'primer' : '') + '" data-n="sudah">' + ikon('check') + (banyak ? 'Sudah, berikutnya' : 'Kartu sudah ditulis') + '</button>';
    }
    function status(ok) { return ikon(ok ? 'circle-check' : 'hourglass', 'kecil') + '<span>' + (ok ? 'Kartu sudah dikenali.' : 'Kartu akan dikenali sendiri begitu ditempelkan dan portalnya terbuka.') + '</span>'; }
    m.el.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-n]'); if (!b) return; var n = b.dataset.n, p = daftar[i];
      if (n === 'salin') MR.UI.kerja(b, function () { return (tautan ? Promise.resolve(tautan) : minta(p.id, true)).then(function (u) { tautan = u; return salinTeks(u, 'Tautan kartu ' + B.judul(U.nm(p)) + ' disalin. Tempel di NFC Tools.'); }); }).catch(function () { });
      else if (n === 'lewat') { i++; gambar(); }
      else if (n === 'langsung') langsung(p, function () { selesai++; i++; gambar(); });
      else if (n === 'sudah') (jadi(p) ? Promise.resolve() : MR.UI.kerja(b, function () { return T('tautan.kartu', { profilId: p.id }); })).then(function () { selesai++; i++; gambar(); if (!banyak) MR.UI.toast('Kartu ditandai aktif.', 'ok'); }).catch(function () { });
    });
    /* kartu yang baru dites di HP lain ikut terlihat di sini */
    tm = setInterval(function () { if (D.visibilityState === 'visible' && i < daftar.length && !jadi(daftar[i])) Data.sinkron({ diam: true }).then(function () { var s = w.querySelector('[data-status]'), b = k.querySelector('[data-n=sudah]'); if (s && i < daftar.length && jadi(daftar[i])) { s.innerHTML = status(true); if (b) b.classList.add('primer'); } }).catch(function () { }); }, 6000);
    gambar();
  }
  /* anggota aktif yang sudah punya tautan tetapi kartunya belum diisi */
  function belumKartu(list) {
    return list.filter(function (a) { var t = DB.t.TautanPortal.get(a.profilId); return a.status === 'AKTIF' && t && t.status === 'AKTIF' && t.kartu !== 'AKTIF' && DB.t.Profil.has(a.profilId); }).map(function (a) { return DB.t.Profil.get(a.profilId); });
  }
  function isiBerurutan(list, judul) {
    var l = belumKartu(list), tanpa = list.filter(function (a) { var t = DB.t.TautanPortal.get(a.profilId); return a.status === 'AKTIF' && !(t && t.status === 'AKTIF'); }).length;
    if (!l.length) { MR.UI.toast(tanpa ? tanpa + ' anggota belum punya magic link. Buat magic link massal dulu.' : 'Semua anggota di daftar ini sudah punya kartu.', tanpa ? 'warn' : 'info'); return; }
    isiKartu(l, judul);
  }

  /* menulis langsung dari Chrome Android, tanpa aplikasi lain */
  function langsung(p, berhasil) {
    var ac = new AbortController(), m = MR.UI.modal({ judul: 'Tulis ke kartu', sub: e(U.nm(p)), sempit: true, isi: '<div class="nfc-tulis"><span class="nfc-ikon">' + ikon('nfc') + '</span><b data-j>Menyiapkan…</b><p class="redup" data-k>Kartu baru atau kartu lama bisa dipakai.</p></div>', kaki: '<button type="button" class="btn" data-tutup>Batal</button>', saatTutup: function () { ac.abort(); if (jadi && berhasil) berhasil(); } }), jadi = false;
    var j = m.el.querySelector('[data-j]'), k = m.el.querySelector('[data-k]'), w = m.el.querySelector('.nfc-tulis');
    minta(p.id, true).then(function (u) {
      j.textContent = 'Tempelkan kartu ke belakang HP'; k.textContent = 'Tahan sampai muncul tanda berhasil.'; w.classList.add('jalan');
      return new W.NDEFReader().write({ records: [{ recordType: 'url', data: u }] }, { overwrite: true, signal: ac.signal });
    }).then(function () { return T('tautan.kartu', { profilId: p.id }); }).then(function () {
      jadi = true; w.classList.remove('jalan'); w.classList.add('ok'); w.querySelector('.nfc-ikon').innerHTML = ikon('circle-check'); j.textContent = 'Kartu selesai ditulis'; k.textContent = 'Coba tempelkan ke HP: portal ' + B.judul(U.nm(p)) + ' harus terbuka.'; m.kaki.querySelector('[data-tutup]').textContent = 'Selesai'; if (navigator.vibrate) navigator.vibrate(80); MR.Router.segarkanDiam();
    }).catch(function (er) {
      if (er && er.name === 'AbortError') return; w.classList.remove('jalan');
      j.textContent = 'Kartu belum tertulis'; k.textContent = er && er.name === 'NotAllowedError' ? 'Izinkan akses NFC di Chrome, lalu ulangi.' : er && er.name === 'NotSupportedError' ? 'HP ini tidak punya NFC, atau NFC-nya dimatikan di Pengaturan.' : er && er.name === 'NetworkError' ? 'Kartu bergeser terlalu cepat. Tutup, lalu tempelkan lagi dan tahan.' : (er && er.message) || 'Coba lagi.';
    });
  }
  /* buat tautan untuk satu daftar anggota sekaligus */
  function massal(list, judul) {
    var ids = list.filter(function (a) { var t = DB.t.TautanPortal.get(a.profilId); return a.status === 'AKTIF' && !(t && t.status === 'AKTIF'); }).map(function (a) { return a.profilId; });
    if (!ids.length) { MR.UI.toast('Semua anggota di daftar ini sudah punya magic link.', 'info'); return; }
    MR.UI.konfirmasi({ judul: 'Buat ' + ids.length + ' magic link?', pesan: judul + ' yang belum punya tautan. Tautan yang sudah ada tidak berubah.', ok: 'Buat' }).then(function (y) {
      if (!y) return; var bagian = []; for (var i = 0; i < ids.length; i += 200) bagian.push(ids.slice(i, i + 200)); var n = 0;
      return bagian.reduce(function (pr, x) { return pr.then(function () { return T('tautan.buat', { profilIds: x }).then(function (r) { n += r.jumlah; }); }); }, Promise.resolve()).then(function () { MR.Router.segarkanDiam(); MR.UI.toast(n + ' magic link dibuat.', 'ok'); });
    }).catch(function (er) { MR.UI.galat(er); });
  }

  /* ================= Pengaturan → Magic Link & NFC ================= */
  W.Atur.magicLink = function (w) {
    var a = Object.assign({ tautanAktif: true, retensiAktivitas: 12 }, Data.pengaturanJson('portal', {}) || {}), n = 0, kt = 0, agt = 0;
    Data.T().agt.forEach(function (x) { if (x.status === 'AKTIF') { agt++; var t = DB.t.TautanPortal.get(x.profilId); if (t && t.status === 'AKTIF') { n++; if (t.kartu === 'AKTIF') kt++; } } });
    w.innerHTML = '<p class="redup" style="margin-bottom:14px">Anggota membuka portal lewat tautan pribadi atau kartu NFC tanpa mengetik password. Melihat dan aksi ringan (kartu, poin, tugas, klaim) langsung bisa; data pribadi dan ganti password tetap memakai password.</p>' +
      '<div class="info-grup" style="margin-bottom:14px"><div><small>Anggota aktif</small><b>' + U.angka(agt) + '</b></div><div><small>Punya magic link</small><b>' + U.angka(n) + '</b></div><div><small>Kartu NFC aktif</small><b>' + U.angka(kt) + '</b></div></div>' +
      '<div class="ki">' + U.form([{ k: 'tautanAktif', label: 'Magic link & kartu', jenis: 'saklar', teks: 'Boleh dipakai untuk masuk portal', nilai: a.tautanAktif !== false, lebar: 'l3' }, { k: 'retensi', label: 'Simpan catatan aktivitas (bulan)', jenis: 'angka', nilai: a.retensiAktivitas, lebar: 'l3', bantu: 'Yang lebih lama dipindah ke arsip di Drive tiap awal bulan.' }]) +
      '<div class="baris bungkus" style="margin-top:14px"><button type="button" class="btn primer" data-s="simpan">' + ikon('save') + 'Simpan</button></div></div>' +
      '<div class="ki" style="margin-top:14px"><div class="ki-kepala">' + ikon('list-checks') + '<h3>Pemeriksaan</h3></div><ul class="daftar-kurang" data-cek></ul><p class="redup teks-kecil" style="margin-top:10px">Satu kartu untuk satu anggota, dan jangan dikunci (read-only) supaya bisa ditulis ulang. <b>NTAG213/215</b> terbaca di hampir semua HP ber-NFC. <b>Mifare Classic 1K</b> juga bisa dipakai, tetapi hanya terbaca di sebagian HP Android dan belum tentu di iPhone. Cek jenisnya di NFC Tools, tab BACA.</p>' +
      '<div class="baris bungkus" style="margin-top:12px"><button type="button" class="btn" data-s="urut">' + ikon('nfc') + 'Isi kartu berurutan</button><a class="btn" href="#/bantuan/kartu-nfc">' + ikon('circle-help') + 'Panduan kartu NFC</a></div></div>';
    var c = w.querySelector('[data-cek]'), nfc = 'NDEFReader' in W;
    function gambar(rapi) { c.innerHTML = '<li class="' + (rapi ? 'ok' : '') + '">' + ikon(rapi ? 'circle-check' : 'circle-alert') + '<span>' + (rapi ? 'Alamat pendek <b>portal/k/…</b> aktif.' : 'Alamat pendek <b>portal/k/…</b> belum aktif. Unggah berkas <b>vercel.json</b> ke GitHub. Sementara itu tautan memakai portal/#k/… dan tetap berfungsi.') + '</span></li><li class="' + (nfc ? 'ok' : '') + '">' + ikon(nfc ? 'circle-check' : 'info') + '<span>' + (nfc ? 'Peramban ini juga bisa menulis kartu langsung, tanpa NFC Tools.' : 'Untuk mengisi kartu, salin tautannya lalu tulis dengan aplikasi NFC Tools di HP Android.') + '</span></li>'; }
    bentuk(true).then(function (x) { if (c.isConnected) gambar(x); });
    w.onclick = function (ev) {
      if (ev.target.closest('[data-s=urut]')) { var l = []; Data.T().agt.forEach(function (x) { l.push(x); }); return isiBerurutan(l, 'Semua anggota aktif'); }
      var b = ev.target.closest('[data-s=simpan]'); if (!b) return; var f = w.querySelector('form'), d = U.bacaForm(f); W.PengaturanUmum.simpan(b, { portal: Object.assign({}, a, { tautanAktif: d.tautanAktif === 'YA', retensiAktivitas: +d.retensi }) }, null, 'Disimpan.').catch(function () { }); };
  };
  W.Tautan = { htmlPanel: htmlPanel, pasang: pasang, massal: massal, isiBerurutan: isiBerurutan, belumKartu: belumKartu };
})(window, document);
