/* =====================================================================
 * portal-fitur.js — v2.3.0: tab Tugas, Tukar Poin, Materi, dan Leaderboard
 * di Portal Anggota. Data ditampilkan dari simpanan dulu, lalu disegarkan.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var O = W.Portal, P = W.Publik, B = W.Bersama, e = P.e, st = O.st, angka = O.angka, tgl = O.tgl;
  st.simpanan = st.simpanan || {};
  /* simpanan dulu (instan), lalu data terbaru; gambar ulang hanya bila berbeda */
  function muat(w, kunci, aksi, payload, gambar) {
    var ada = st.simpanan[kunci], tab = st.tab; if (ada) gambar(ada); else w.innerHTML = '<div class="kerangka blok" style="height:110px;border-radius:20px"></div><div class="kerangka blok" style="height:180px;border-radius:20px;margin-top:14px"></div>';
    return P.panggil(aksi, payload || {}, { diam: !!ada }).then(function (d) { var beda = JSON.stringify(d) !== JSON.stringify(ada); st.simpanan[kunci] = d; if (beda && w.isConnected && st.tab === tab) gambar(d); return d; },
      function (er) { if (!ada && w.isConnected && st.tab === tab) { w.innerHTML = kosong('triangle-alert', 'Gagal dimuat', er.message, '<button type="button" class="btn primer" data-ulang>Coba lagi</button>'); w.querySelector('[data-ulang]').onclick = function () { O.gambarTab(); }; } });
  }
  function kosong(ik, judul, sub, aksi) { return '<section class="pub-kartu"><div class="kosong">' + (Hiasan.kosong(ik) || '<span class="bulat-ikon">' + ikon(ik) + '</span>') + '<b>' + e(judul) + '</b>' + (sub ? '<p>' + e(sub) + '</p>' : '') + (aksi || '') + '</div></section>'; }
  function gambar(id, uk, ik) { return id ? '<img alt="" loading="lazy" referrerpolicy="no-referrer" src="https://drive.google.com/thumbnail?id=' + e(id) + '&sz=w' + uk + '" onerror="this.replaceWith(Object.assign(document.createElement(\'span\'),{className:\'pt-kosong\',innerHTML:ikon(\'' + ik + '\')}))">' : '<span class="pt-kosong">' + ikon(ik) + '</span>'; }
  function fld(k, label, isi, bantu) { return '<div class="fld" data-k="' + k + '"><label' + (isi.indexOf('id="pf-') > -1 ? ' for="pf-' + k + '"' : '') + '>' + e(label) + '</label>' + isi + (bantu ? '<span class="bantu">' + e(bantu) + '</span>' : '') + '<span class="galat"></span></div>'; }
  function status(s) { var x = { MENUNGGU: ['Menunggu', 'cek'], DISETUJUI: ['Disetujui', 'lengkap'], DITOLAK: ['Ditolak', 'kurang'], BATAL: ['Batal', 'netral'], DIAJUKAN: ['Diajukan', 'cek'], DIPROSES: ['Diproses', 'cek'], DIKIRIM: ['Dikirim', 'cek'], SIAP: ['Siap diambil', 'lengkap'], SELESAI: ['Selesai', 'lengkap'], DIBATALKAN: ['Dibatalkan', 'netral'] }[s] || [s, 'netral']; return '<span class="status ' + x[1] + '">' + x[0] + '</span>'; }

  /* ================= Beranda: pintasan & leaderboard ringkas ================= */
  O.tab._beranda = function (w) {
    O.kabar.isi(w);
    var el = w.querySelector('[data-pintas]'); if (!el) return;
    O.sekaligus('portal.papan').then(function (d) { st.simpanan['papan_' + d.periode.id] = d; st.papan = st.papan || d.periode.id; if (el.isConnected) isi(d); }).catch(function () { });
    if (st.simpanan['papan_' + st.papan]) isi(st.simpanan['papan_' + st.papan]);
    function isi(d) {
      el.innerHTML = '<section class="pub-kartu"><div class="ki-kepala">' + ikon('trophy') + '<h3>Leaderboard, ' + e(d.periode.nama) + '</h3></div>' + (d.saya ? '<p class="pt-saya">Peringkat Anda <b>' + d.saya.peringkat + '</b> dari ' + angka(d.jumlah) + ' anggota · ' + angka(d.saya.poin) + ' poin</p>' : '<p class="redup">Anda belum mengumpulkan poin' + (d.periode.dari ? ' pada periode ini' : '') + '. Hadiri majelis atau kerjakan tugas untuk masuk peringkat.</p>') + (d.daftar.length ? baris(d.daftar.slice(0, 3)) : '') + '<button type="button" class="btn lebar-penuh" style="margin-top:12px" data-p="ke" data-v="papan">Lihat 10 besar</button></section>';
    }
  };
  function baris(l) { return '<ol class="pt-papan">' + l.map(function (x) { return '<li class="' + (x.saya ? 'saya' : '') + '"><span class="pr">' + x.peringkat + '</span><span class="tumbuh"><b>' + e(x.nama) + (x.saya ? ' (Anda)' : '') + '</b><small>' + e(O.jenis(x.jenis)) + '</small></span><b class="angka">' + angka(x.poin) + '</b></li>'; }).join('') + '</ol>'; }
  O.tab.papan = function (w) {
    var id = st.papan || '';
    muat(w, 'papan_' + id, 'portal.papan', { periode: id }, function (d) {
      st.papan = d.periode.id; st.simpanan['papan_' + d.periode.id] = d;
      w.innerHTML = '<div class="pt-kepala"><button type="button" class="btn kecil" data-p="ke" data-v="beranda">' + ikon('arrow-left', 'kecil') + 'Beranda</button><h2>Leaderboard</h2></div>' + Bar.html('periode-portal', 'pil-saring', d.pilihan.map(function (x) { return '<button type="button" data-periode="' + e(x.id) + '" class="' + (x.id === d.periode.id ? 'aktif' : '') + '">' + e(x.nama) + '</button>'; }).join(''), { atr: 'role="group" aria-label="Periode"' }) +
        '<section class="pub-kartu"><p class="redup teks-kecil">' + (d.periode.dari ? e(tgl(d.periode.dari)) + ' – ' + e(tgl(d.periode.sampai)) : 'Semua poin yang diperoleh selama ini') + '</p>' + (d.daftar.length ? baris(d.daftar) : '<p class="redup" style="margin-top:8px">Belum ada perolehan pada periode ini.</p>') + (d.saya && d.saya.peringkat > 10 ? '<p class="pt-saya" style="margin-top:12px">Peringkat Anda <b>' + d.saya.peringkat + '</b> dari ' + angka(d.jumlah) + ' · ' + angka(d.saya.poin) + ' poin</p>' : '') + '</section><p class="redup teks-kecil" style="text-align:center">Nama disingkat untuk menjaga privasi. Menukar poin tidak menurunkan peringkat.</p>';
      w.onclick = function (ev) { var b = ev.target.closest('[data-periode]'); if (b) { st.papan = b.getAttribute('data-periode'); O.gambarTab(); } };
    });
  };

  /* ================= Tugas ================= */
  var JT = { FOTO: 'camera', VIDEO: 'video', FOLLOW: 'user-check', AJAK: 'user-plus', BAGIKAN: 'share-2', LAIN: 'clipboard-list' };
  O.tab.tugas = function (w) {
    muat(w, 'tugas', 'portal.tugas', {}, function (d) {
      var bisa = d.daftar.filter(function (t) { return !t.halangan; }), sudah = d.daftar.filter(function (t) { return t.halangan; });
      w.innerHTML = '<div class="pt-kepala"><h2>Tugas Poin</h2></div>' + (d.daftar.length ? '<div class="tumpuk-12">' + bisa.concat(sudah).map(function (t) {
        return '<article class="pub-kartu pt-tugas' + (t.halangan ? ' redam' : '') + '"><div class="pt-baris"><span class="bulat-ikon">' + ikon(JT[t.jenis] || 'clipboard-list') + '</span><div class="tumbuh"><b>' + e(t.judul) + '</b><small>' + (t.selesai ? 'Sampai ' + e(tgl(t.selesai)) : 'Tanpa batas waktu') + (t.sisaKuota !== null ? ' · sisa ' + angka(t.sisaKuota) + ' kuota' : '') + '</small></div>' + (+t.poin ? '<span class="pt-poin">+' + angka(t.poin) + '</span>' : '') + '</div>' + (t.deskripsi ? '<p class="pt-ket">' + e(t.deskripsi) + '</p>' : '') +
          (t.jenis === 'AJAK' ? '<div class="pt-kode"><small>Kode pengajak Anda</small><b class="angka">' + e(d.kodePengajak) + '</b><p>Minta teman mengisi kode ini saat absen pertama kali di majelis.' + (+t.poin ? ' Poin masuk otomatis.' : '') + '</p><div class="baris bungkus"><button type="button" class="btn kecil" data-t="salin">' + ikon('copy', 'kecil') + 'Salin kode</button><button type="button" class="btn kecil" data-t="ajak">' + ikon('share-2', 'kecil') + 'Bagikan ajakan</button></div></div>' :
            '<div class="baris bungkus pt-aksi">' + (t.tautan ? '<a class="btn kecil" target="_blank" rel="noopener noreferrer" href="' + e(t.tautan) + '">' + ikon('external-link', 'kecil') + 'Buka tautan</a>' : '') + (t.halangan ? '<span class="redup teks-kecil">' + e(t.halangan) + '</span>' : '<button type="button" class="btn kecil primer" data-t="kirim" data-id="' + e(t.id) + '">' + ikon('send', 'kecil') + 'Kirim bukti</button>') + '</div>') + '</article>';
      }).join('') + '</div>' : kosong('clipboard-list', 'Belum ada tugas', 'Tugas baru dari IBAD TOUR akan tampil di sini.')) +
        '<section class="pub-kartu"><div class="ki-kepala">' + ikon('history') + '<h3>Kiriman saya</h3></div>' + (d.kiriman.length ? '<ul class="portal-daftar">' + d.kiriman.map(function (x) { return '<li><span class="tumbuh"><b>' + e(x.judul) + '</b><small>' + e(tgl(String(x.dibuat).slice(0, 10), true)) + (+x.poin ? ' · ' + angka(x.poin) + ' poin' : '') + '</small>' + (x.alasan ? '<small class="pt-alasan">' + e(x.alasan) + '</small>' : '') + '</span>' + status(x.status) + '</li>'; }).join('') + '</ul>' : '<p class="redup">Belum ada kiriman.</p>') + '</section>';
      w.onclick = function (ev) {
        var b = ev.target.closest('[data-t]'); if (!b) return; var s = b.getAttribute('data-t');
        if (s === 'kirim') kirim(d.daftar.filter(function (t) { return t.id === b.getAttribute('data-id'); })[0]);
        else if (s === 'salin') P.salin(d.kodePengajak, 'Kode disalin.');
        else { var teks = 'Assalamu\'alaikum. Yuk ikut Majelis Taklim Ibadurrahman bersama IBAD TOUR. Saat absen, isi kode pengajak ' + d.kodePengajak + '.'; if (navigator.share) navigator.share({ text: teks }).catch(function () { }); else W.open('https://wa.me/?text=' + encodeURIComponent(teks), '_blank', 'noopener'); }
      };
    });
  };
  function kirim(t) {
    var bk = t.bukti.split(','), foto = null;
    var m = MR.UI.modal({ judul: t.judul, sub: +t.poin ? '+' + angka(t.poin) + ' poin' : 'Tanpa poin', sempit: true, isi: '<form class="form" novalidate>' + (bk.indexOf('USERNAME') > -1 ? fld('username', 'Username Instagram Anda', '<input class="inp" id="pf-username" name="username" autocapitalize="none" autocomplete="off" spellcheck="false" placeholder="@namaanda">') : '') + (bk.indexOf('TAUTAN') > -1 ? fld('tautan', t.jenis === 'VIDEO' ? 'Tautan video (Drive, YouTube, atau Instagram)' : 'Tautan postingan Anda', '<input class="inp" id="pf-tautan" name="tautan" type="url" inputmode="url" placeholder="https://">', 'Pastikan tautannya bisa dibuka orang lain.') : '') +
      (bk.indexOf('TEKS') > -1 ? fld('teks', 'Keterangan', '<textarea class="inp" id="pf-teks" name="teks" rows="4" maxlength="1000"></textarea>') : '') + (bk.indexOf('FOTO') > -1 ? fld('foto', t.jenis === 'FOTO' ? 'Foto' : 'Tangkapan layar', '<div data-foto></div><button type="button" class="btn" data-pilih>' + ikon('image') + 'Pilih foto</button>') : '') + '</form>',
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>' + ikon('send') + 'Kirim</button>' });
    var f = m.el.querySelector('form'), pb = m.el.querySelector('[data-pilih]');
    if (pb) pb.onclick = function () { P.pilihBerkas('image/*').then(function (x) { return x && P.siapkanGambar(x, 1280, 0.8); }).then(function (x) { if (!x) return; foto = x; m.el.querySelector('[data-foto]').innerHTML = '<img class="pt-pratinjau" alt="Foto yang dipilih" src="' + x.url + '">'; pb.innerHTML = ikon('image') + 'Ganti foto'; pb.closest('.fld').classList.remove('salah'); }).catch(function (er) { MR.UI.galat(er); }); };
    f.onsubmit = function (ev) { ev.preventDefault(); m.el.querySelector('[data-ok]').click(); };
    m.el.querySelector('[data-ok]').onclick = function () {
      var v = function (n) { return f.elements[n] ? f.elements[n].value.trim() : ''; };
      MR.UI.kerja(this, function () { return P.panggil('portal.tugasKirim', { tugasId: t.id, data: { username: v('username'), tautan: v('tautan'), teks: v('teks') }, foto: foto ? { data: foto.data, mime: foto.mime } : null, perangkat: P.perangkat() }, { batas: 90000 }); }, { form: f }).then(function (r) {
        m.tutup(); MR.UI.toast(r.status === 'DISETUJUI' ? (+r.poin ? '+' + angka(r.poin) + ' poin masuk.' : 'Terkirim, terima kasih.') : +t.poin ? 'Terkirim. Poin masuk setelah diperiksa admin.' : 'Terkirim. Admin akan memeriksanya.', 'ok'); O.gambarTab(); if (r.status === 'DISETUJUI') O.muatData(false);
      }).catch(function () { });
    };
  }

  /* ================= Tukar Poin ================= */
  var JH = { BARANG: ['Barang', 'package'], VOUCHER: ['Voucher umrah', 'ticket'], LAYANAN: ['Layanan', 'sparkles'], TIKET: ['Tiket event', 'calendar-check'], UNDIAN: ['Kupon undian', 'ticket'] }, CARA = { AMBIL: 'Ambil di kantor IBAD TOUR', KIRIM: 'Dikirim ke alamat saya' };
  O.tab.tukar = function (w) {
    muat(w, 'hadiah', 'portal.hadiah', {}, function (d) {
      var s = d.saldo || {}, kunci = !!st.data.terbatas;       /* masuk lewat tautan/kartu NFC: menukar poin dan melihat voucher memakai password */
      w.innerHTML = '<div class="pt-kepala"><h2>Tukar Poin</h2></div><section class="pt-saldo"><small>Poin yang bisa ditukar</small><b class="angka">' + angka(s.tersedia) + '</b>' + (s.ditahan ? '<span>' + angka(s.ditahan) + ' poin sedang ditahan untuk klaim yang menunggu</span>' : '') + (s.akanHangus ? '<span>' + angka(s.akanHangus) + ' poin akan hangus mulai ' + e(tgl(s.tglHangus)) + '</span>' : '') + (s.siklus ? '<span>Masa tukar berakhir ' + e(tgl(s.siklus.akhir)) + ' · ' + (s.siklus.sisa ? 'sisa ' + angka(s.siklus.sisa) + ' hari' : 'hari ini terakhir') + '</span>' : '') + '</section>' + (kunci ? '<section class="pub-kartu">' + O.kunciSandi('Masukkan password untuk menukar poin dan melihat kode voucher.') + '</section>' : '') +
        (d.klaim.length ? '<section class="pub-kartu"><div class="ki-kepala">' + ikon('gift') + '<h3>Klaim saya</h3></div><ul class="portal-daftar">' + d.klaim.map(function (x) { var v = x.voucher && x.status === 'SIAP'; return '<li class="pt-klaim"><span class="tumbuh"><b>' + e(x.nama) + '</b><small>' + e(tgl(String(x.dibuat).slice(0, 10), true)) + ' · ' + angka(x.poin) + ' poin' + (x.resi ? ' · resi ' + e(x.resi) : '') + '</small>' + (x.alasan ? '<small class="pt-alasan">' + e(x.alasan) + '</small>' : '') +
          (v ? '<button type="button" class="pt-voucher" data-h="kode" data-v="' + e(x.voucher) + '"><b>' + e(x.voucher) + '</b><small>' + (x.nilaiRp ? 'Potongan Rp' + angka(x.nilaiRp) + ' · ' : '') + 'berlaku sampai ' + e(tgl(x.voucherSampai)) + ' · ketuk untuk menyalin</small></button>' : '') + (x.kupon ? '<button type="button" class="pt-voucher" data-h="kode" data-v="' + e(x.kupon) + '"><b>' + e(x.kupon) + '</b><small>' + (x.menang ? 'Selamat, kupon Anda terpilih. Admin akan menghubungi Anda.' : 'Nomor kupon undian · ketuk untuk menyalin') + '</small></button>' : '') + '</span><span class="pt-kanan">' + (x.menang ? '<span class="status lengkap">Pemenang</span>' : x.kupon && x.status === 'SIAP' ? '<span class="status lengkap">Kupon terbit</span>' : v ? '<span class="status lengkap">Voucher aktif</span>' : status(x.status)) + (x.status === 'DIAJUKAN' && !kunci ? '<button type="button" class="btn kecil" data-h="batal" data-id="' + e(x.id) + '">Batalkan</button>' : '') + '</span></li>'; }).join('') + '</ul></section>' : '') +
        (!d.aktif ? kosong('gift', 'Penukaran sedang ditutup', 'Poin Anda tetap tersimpan.') : d.daftar.length ? '<div class="pt-kisi">' + d.daftar.map(function (h) {
          var j = JH[h.jenis] || JH.BARANG; return '<article class="pub-kartu pt-hadiah"><div class="pt-gambar">' + gambar(h.gambarId, 600, j[1]) + '</div><div class="pt-isi"><small>' + j[0] + (h.stok !== null ? ' · sisa ' + angka(h.stok) : '') + '</small><b>' + e(h.nama) + '</b>' + (h.deskripsi ? '<p class="pt-ket">' + e(h.deskripsi) + '</p>' : '') + '<div class="pt-kaki"><span class="pt-poin">' + angka(h.poin) + ' poin</span>' + (h.halangan ? '<small class="redup">' + e(h.halangan) + '</small>' : kunci ? '<small class="redup">' + ikon('lock', 'kecil') + ' Perlu password</small>' : '<button type="button" class="btn kecil primer" data-h="tukar" data-id="' + e(h.id) + '">Tukar</button>') + '</div></div></article>';
        }).join('') + '</div>' : kosong('gift', 'Katalog belum terisi', 'Hadiah yang bisa ditukar akan tampil di sini. Terus kumpulkan poin Anda.'));
      w.onclick = function (ev) {
        var b = ev.target.closest('[data-h]'); if (!b) return; var a = b.getAttribute('data-h'), id = b.getAttribute('data-id');
        if (a === 'kode') P.salin(b.getAttribute('data-v'), 'Kode disalin.');
        else if (a === 'tukar') tukar(d.daftar.filter(function (h) { return h.id === id; })[0], d);
        else MR.UI.konfirmasi({ judul: 'Batalkan klaim?', pesan: d.klaim.some(function (x) { return x.id === id && x.lewatSiklus; }) ? 'Klaim ini memakai poin dari masa tukar yang sudah berakhir, jadi poinnya tidak kembali.' : 'Poin Anda kembali seluruhnya.', ok: 'Ya, batalkan', batal: 'Tidak', bahaya: true }).then(function (y) { if (y) return MR.UI.kerja(b, function () { return P.panggil('portal.klaimBatal', { id: id, perangkat: P.perangkat() }); }).then(function () { MR.UI.toast('Klaim dibatalkan.', 'ok'); O.gambarTab(); O.muatData(false); }); }).catch(function () { });
      };
    });
  };
  function tukar(h, d) {
    var cara = d.cara.filter(function (c) { return CARA[c]; }), V = h.jenis === 'VOUCHER' || h.jenis === 'UNDIAN';
    var m = MR.UI.modal({ judul: 'Tukar ' + angka(h.poin) + ' poin?', sub: e(h.nama), sempit: true, isi: '<p class="redup">Sisa poin setelah ditukar: <b>' + angka(d.saldo.tersedia - h.poin) + '</b></p>' + (h.syarat ? '<p class="pt-ket" style="margin-top:10px"><b>Syarat:</b> ' + e(h.syarat) + '</p>' : '') + '<form class="form" style="margin-top:14px" novalidate>' + (V ? '<p class="pemberitahuan fld">' + ikon('info') + '<span>' + (h.jenis === 'UNDIAN' ? 'Setelah disetujui, Anda mendapat satu nomor kupon untuk undian yang diadakan kantor IBAD TOUR.' : 'Voucher potongan Rp' + angka(h.nilaiRp) + ' dipakai saat mendaftar umrah di kantor, berlaku ' + angka(h.masaVoucher) + ' hari sejak disetujui.') + '</span></p>' :
      fld('cara', 'Cara menerima', '<div class="pt-pilih">' + cara.map(function (c, i) { return '<label><input type="radio" name="cara" value="' + c + '"' + (i ? '' : ' checked') + '><span>' + CARA[c] + '</span></label>'; }).join('') + '</div>') + '<div data-alamat hidden>' + fld('alamat', 'Alamat lengkap', '<textarea class="inp" id="pf-alamat" name="alamat" rows="3" maxlength="400" placeholder="Nama jalan, nomor, RT/RW, kecamatan, kota, kode pos"></textarea>') + '</div>') + fld('catatan', 'Catatan (opsional)', '<input class="inp" id="pf-catatan" name="catatan" maxlength="300">') + '</form>',
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>' + ikon('gift') + 'Tukar sekarang</button>' });
    var f = m.el.querySelector('form'), al = m.el.querySelector('[data-alamat]'), pilih = function () { var x = f.querySelector('[name=cara]:checked'); return x ? x.value : ''; }, atur = function () { if (al) al.hidden = pilih() !== 'KIRIM'; }; f.onchange = atur; atur(); f.onsubmit = function (ev) { ev.preventDefault(); };
    m.el.querySelector('[data-ok]').onclick = function () {
      MR.UI.kerja(this, function () { return P.panggil('portal.klaim', { hadiahId: h.id, cara: pilih(), alamat: f.alamat ? f.alamat.value.trim() : '', catatan: f.catatan.value.trim(), perangkat: P.perangkat() }); }, { form: f }).then(function (r) { m.tutup(); MR.UI.toast(r.klaim.kupon ? 'Kupon Anda terbit: ' + r.klaim.kupon : r.klaim.voucher ? 'Voucher Anda sudah terbit.' : r.klaim.status === 'DIAJUKAN' ? 'Klaim diajukan. Admin akan memprosesnya.' : 'Klaim disetujui.', 'ok'); O.gambarTab(); O.muatData(false); }).catch(function () { });
    };
  }

  /* ================= Materi ================= */
  var JM = { FOTO: ['Foto', 'image'], VIDEO: ['Video', 'video'], PDF: ['PDF', 'file-text'], CAPTION: ['Caption', 'message-square-text'] };
  O.tab.materi = function (w) {
    muat(w, 'materi', 'portal.materi', {}, function (d) {
      var kat = []; d.daftar.forEach(function (m) { if (m.kategori && kat.indexOf(m.kategori) < 0) kat.push(m.kategori); }); st.mkat = kat.indexOf(st.mkat) > -1 ? st.mkat : '';
      var list = d.daftar.filter(function (m) { return !st.mkat || m.kategori === st.mkat; });
      w.innerHTML = '<div class="pt-kepala"><h2>Pustaka Materi</h2></div>' + (kat.length ? Bar.html('kategori-materi', 'pil-saring', [''].concat(kat).map(function (k) { return '<button type="button" data-kat="' + e(k) + '" class="' + (st.mkat === k ? 'aktif' : '') + '">' + (k ? e(k) : 'Semua') + '</button>'; }).join(''), { atr: 'role="group" aria-label="Kategori materi"' }) : '') +
        (list.length ? '<div class="tumpuk-12">' + list.map(function (m) {
          var j = JM[m.jenis] || JM.FOTO; return '<article class="pub-kartu pt-materi">' + (m.jenis === 'CAPTION' ? '' : '<button type="button" class="pt-gambar" data-m="lihat" data-id="' + e(m.id) + '" aria-label="Pratinjau ' + e(m.judul) + '">' + gambar(m.fileId, 800, j[1]) + (m.jenis === 'VIDEO' ? '<span class="pt-putar">' + ikon('play') + '</span>' : '') + '</button>') + '<div class="pt-isi"><small>' + (m.sematkan ? ikon('pin', 'kecil') + ' ' : '') + j[0] + ' · ' + e(tgl(m.tanggal, true)) + (+m.poin ? ' · ' + (m.sudahPoin ? 'poin sudah didapat' : '+' + angka(m.poin) + ' poin') : '') + '</small><b>' + e(m.judul) + '</b>' + (m.caption ? '<p class="pt-caption" data-cap>' + e(m.caption) + '</p>' : '') +
            '<div class="baris bungkus pt-aksi">' + (m.caption ? '<button type="button" class="btn kecil" data-m="salin" data-id="' + e(m.id) + '">' + ikon('copy', 'kecil') + 'Salin caption</button>' : '') + (m.fileId ? '<a class="btn kecil primer" data-m="unduh" data-id="' + e(m.id) + '" target="_blank" rel="noopener noreferrer" href="https://drive.google.com/uc?export=download&id=' + e(m.fileId) + '">' + ikon('download', 'kecil') + 'Unduh</a>' : m.tautan ? '<a class="btn kecil primer" data-m="unduh" data-id="' + e(m.id) + '" target="_blank" rel="noopener noreferrer" href="' + e(m.tautan) + '">' + ikon('external-link', 'kecil') + 'Buka</a>' : '') + '</div></div></article>';
        }).join('') + '</div>' : kosong('images', 'Belum ada materi', 'Poster, video, brosur, dan caption dari IBAD TOUR akan tampil di sini.'));
      w.onclick = function (ev) {
        var k = ev.target.closest('[data-kat]'); if (k) { st.mkat = k.getAttribute('data-kat'); O.gambarTab(); return; }
        var b = ev.target.closest('[data-m]'); if (!b) { var c = ev.target.closest('[data-cap]'); if (c) c.classList.toggle('buka'); return; }
        var m = d.daftar.filter(function (x) { return x.id === b.getAttribute('data-id'); })[0], a = b.getAttribute('data-m');
        if (a === 'salin') { P.salin(m.caption, 'Caption disalin.'); laporMateri(m); } else if (a === 'unduh') laporMateri(m); else lihat(m);
      };
    });
  };
  /* tercatat di aktivitas; bila materinya berpoin, poinnya diberikan sekali */
  function laporMateri(m) { P.panggil('portal.catat', { jenis: 'MATERI', id: m.id, perangkat: P.perangkat() }, { diam: true }).then(function (r) { if (r.poin) { m.sudahPoin = true; MR.UI.toast('+' + angka(r.poin) + ' poin masuk.', 'ok'); O.muatData(false); } }).catch(function () { }); }
  function lihat(m) {
    var isi = m.jenis === 'FOTO' && m.fileId ? '<div class="pt-besar">' + gambar(m.fileId, 1600, 'image') + '</div>' : m.fileId ? '<iframe class="pt-bingkai" title="Pratinjau ' + e(m.judul) + '" allow="autoplay" allowfullscreen referrerpolicy="no-referrer" src="https://drive.google.com/file/d/' + e(m.fileId) + '/preview"></iframe>' : '';
    if (!isi) { W.open(m.tautan, '_blank', 'noopener'); laporMateri(m); return; }
    MR.UI.modal({ judul: m.judul, lebar: true, isi: isi, kaki: '<button type="button" class="btn" data-tutup>Tutup</button>' });
  }
})(window, document);
