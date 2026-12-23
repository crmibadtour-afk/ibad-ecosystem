/* =====================================================================
 * hal-tautan.js — v2.3.0: magic link & kartu NFC di App Kantor.
 * Token hanya diminta saat disalin atau ditulis ke kartu; tidak disimpan di perangkat.
 * Kartu ditulis dengan Web NFC (Chrome Android) dan tidak dikunci baca-saja.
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
      (!aktif ? '<p class="redup teks-kecil">Tidak berlaku selama keanggotaan nonaktif. Aktif kembali saat anggota diaktifkan.</p>' : !op ? '' : hidup ?
        '<div class="baris bungkus">' + tb('salin', 'copy', 'Salin tautan', 'primer') + (B.hpValid(p.hp) ? tb('wa', 'message-circle', 'Kirim WhatsApp') : '') + tb('tulis', 'nfc', 'Tulis ke kartu') + '</div>' + (t.kartu === 'DICABUT' ? '<p class="pemberitahuan" style="margin-top:10px">' + ikon('info') + '<span>Kartu yang lama sudah tidak berlaku. Tulis ulang kartunya dengan tautan yang baru.</span></p>' : '') :
        '<p class="redup teks-kecil" style="margin-bottom:10px">Anggota membuka portal tanpa mengetik password: cukup klik tautan atau tempelkan kartu NTAG215 ke HP.</p>' + tb('buat', 'link', t ? 'Buat tautan baru' : 'Buat magic link', 'primer')) + '</div>';
  }
  function pasang(w, kode) {
    var el = w.querySelector('[data-tautan]'); if (!el) return;
    el.onclick = function (ev) {
      var b = ev.target.closest('[data-t]'); if (!b) return; ev.stopPropagation(); var s = b.dataset.t, a = DB.t.Anggota.get(kode), p = DB.t.Profil.get(a.profilId);
      if (s === 'buat') MR.UI.kerja(b, function () { return T('tautan.buat', { profilIds: [p.id] }); }).then(function () { MR.Router.segarkanDiam(); MR.UI.toast('Magic link siap disalin.', 'ok'); }).catch(function () { });
      else if (s === 'salin') MR.UI.kerja(b, function () { return minta(p.id).then(function (u) { return salinTeks(u, 'Tautan disalin. Kirim hanya ke ' + B.judul(p.nama) + '.'); }); }).catch(function () { });
      else if (s === 'wa') MR.UI.kerja(b, function () { return minta(p.id).then(function (u) { U.bukaWa(p, U.pesanSapa(p, 'Ini tautan pribadi Bapak/Ibu untuk membuka Portal Anggota IBAD TOUR (ID Card, poin, tugas, dan hadiah):\n' + u + '\n\nMohon tidak dibagikan ke orang lain.')); }); }).catch(function () { });
      else if (s === 'tulis') tulis(p);
      else if (s === 'menu') U.menuTarik(b, [{ label: 'Lihat aktivitas', ikon: 'activity', fn: function () { location.hash = '#/aktivitas/' + p.id; } }, '-',
        { label: 'Ganti tautan', ikon: 'refresh-cw', fn: function () { yakin('Ganti magic link?', 'Tautan dan kartu NFC yang sekarang langsung tidak berlaku. Anggota perlu tautan atau kartu yang baru.', 'Ganti', 'tautan.ganti', p); } },
        { label: 'Cabut tautan & kartu', ikon: 'ban', bahaya: true, fn: function () { yakin('Cabut magic link?', p.nama + ' tidak bisa lagi masuk lewat tautan atau kartu. Password tetap bisa dipakai.', 'Cabut', 'tautan.cabut', p); } }]);
    };
  }
  function yakin(judul, pesan, ok, aksi, p) {
    MR.UI.konfirmasi({ judul: judul, pesan: pesan, ok: ok, bahaya: true }).then(function (y) { if (y) return T(aksi, { profilId: p.id }).then(function () { MR.Router.segarkanDiam(); MR.UI.toast(aksi === 'tautan.cabut' ? 'Tautan dan kartu dicabut.' : 'Tautan diganti. Salin atau tulis ulang kartunya.', 'ok'); }); }).catch(function (er) { MR.UI.galat(er); });
  }

  /* ================= tulis kartu NFC ================= */
  function tulis(p) {
    if (!('NDEFReader' in W)) {
      var m0 = MR.UI.modal({ judul: 'Perangkat ini tidak bisa menulis NFC', sempit: true, isi: '<p>Buka App Kantor ini di <b>Chrome pada HP Android</b> yang punya NFC, lalu tekan "Tulis ke kartu" lagi.</p><p class="redup teks-kecil" style="margin-top:10px">Cara lain: salin tautan kartu di bawah ini, lalu tulis sebagai URL memakai aplikasi seperti NFC Tools. Jangan kunci kartu (read-only), supaya bisa ditulis ulang.</p>',
        kaki: '<button type="button" class="btn" data-tutup>Tutup</button><button type="button" class="btn primer" data-ok>' + ikon('copy') + 'Salin tautan kartu</button>' });
      m0.el.querySelector('[data-ok]').onclick = function () { MR.UI.kerja(this, function () { return minta(p.id, true).then(function (u) { return salinTeks(u, 'Tautan kartu disalin.'); }); }).then(function () { m0.tutup(); }).catch(function () { }); };
      return;
    }
    var ac = new AbortController(), m = MR.UI.modal({ judul: 'Tulis ke kartu', sub: e(p.nama), sempit: true, isi: '<div class="nfc-tulis"><span class="nfc-ikon">' + ikon('nfc') + '</span><b data-j>Menyiapkan…</b><p class="redup" data-k>Kartu NTAG215 baru atau kartu lama bisa dipakai.</p></div>', kaki: '<button type="button" class="btn" data-tutup>Batal</button>', saatTutup: function () { ac.abort(); } });
    var j = m.el.querySelector('[data-j]'), k = m.el.querySelector('[data-k]'), w = m.el.querySelector('.nfc-tulis');
    minta(p.id, true).then(function (u) {
      j.textContent = 'Tempelkan kartu ke belakang HP'; k.textContent = 'Tahan sampai muncul tanda berhasil.'; w.classList.add('jalan');
      return new W.NDEFReader().write({ records: [{ recordType: 'url', data: u }] }, { overwrite: true, signal: ac.signal });
    }).then(function () { return T('tautan.kartu', { profilId: p.id }); }).then(function () {
      w.classList.remove('jalan'); w.classList.add('ok'); w.querySelector('.nfc-ikon').innerHTML = ikon('circle-check'); j.textContent = 'Kartu selesai ditulis'; k.textContent = 'Coba tempelkan ke HP: portal ' + B.judul(p.nama) + ' harus terbuka.'; m.kaki.querySelector('[data-tutup]').textContent = 'Selesai'; if (navigator.vibrate) navigator.vibrate(80); MR.Router.segarkanDiam();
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
      '<div class="ki" style="margin-top:14px"><div class="ki-kepala">' + ikon('list-checks') + '<h3>Pemeriksaan</h3></div><ul class="daftar-kurang" data-cek></ul><p class="redup teks-kecil" style="margin-top:10px">Kartu yang disarankan: NTAG215 (504 byte), tanpa dikunci. Satu kartu untuk satu anggota. Di iPhone, kartu tetap bisa ditempelkan untuk membuka portal; menulisnya perlu Chrome Android.</p></div>';
    var c = w.querySelector('[data-cek]'), nfc = 'NDEFReader' in W;
    function gambar(rapi) { c.innerHTML = '<li class="' + (rapi ? 'ok' : '') + '">' + ikon(rapi ? 'circle-check' : 'circle-alert') + '<span>' + (rapi ? 'Alamat pendek <b>portal/k/…</b> aktif.' : 'Alamat pendek <b>portal/k/…</b> belum aktif. Unggah berkas <b>vercel.json</b> ke GitHub. Sementara itu tautan memakai portal/#k/… dan tetap berfungsi.') + '</span></li><li class="' + (nfc ? 'ok' : '') + '">' + ikon(nfc ? 'circle-check' : 'info') + '<span>' + (nfc ? 'Peramban ini bisa menulis kartu NFC.' : 'Peramban ini tidak bisa menulis kartu. Gunakan Chrome di HP Android yang punya NFC.') + '</span></li>'; }
    bentuk(true).then(function (x) { if (c.isConnected) gambar(x); });
    w.onclick = function (ev) { var b = ev.target.closest('[data-s=simpan]'); if (!b) return; var f = w.querySelector('form'), d = U.bacaForm(f); W.PengaturanUmum.simpan(b, { portal: Object.assign({}, a, { tautanAktif: d.tautanAktif === 'YA', retensiAktivitas: +d.retensi }) }, null, 'Disimpan.').catch(function () { }); };
  };
  W.Tautan = { htmlPanel: htmlPanel, pasang: pasang, massal: massal };
})(window, document);
