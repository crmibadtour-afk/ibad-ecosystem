/* =====================================================================
 * hal-monitor.js — v2.3.0: Sistem → Monitoring dan pengaturan peringatannya.
 * Semua angka dihitung server (33_Monitor.gs). Operational & Direktur;
 * hanya Operational yang bisa mengubah ambang dan mengirim uji.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;
  var PERIODE = [['1', 'Hari ini'], ['7', '7 hari'], ['30', '30 hari']];
  var URUT = [['rata', 'Paling lambat'], ['jumlah', 'Paling sering'], ['galat', 'Paling banyak galat']];
  var STATUS = { OK: ['lengkap', 'Berjalan'], GAGAL: ['kurang', 'Gagal'], TELAT: ['kurang', 'Tidak jalan'], TIDAK_ADA: ['kurang', 'Belum terpasang'], MENUNGGU: ['netral', 'Menunggu jadwal'], MATI: ['netral', 'Dimatikan'] };
  function detik(ms) { return ms < 100 ? '< 0,1 dtk' : (ms / 1000).toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' dtk'; }
  function menit(ms) { return ms > 0 && ms < 6000 ? '< 0,1 menit' : (ms / 60000).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' menit'; }
  function ukuran(b) { var s = ['B', 'KB', 'MB', 'GB', 'TB'], i = 0; while (b >= 1024 && i < 4) { b /= 1024; i++; } return b.toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' ' + s[i]; }
  function persen(a, b) { return b > 0 ? a / b * 100 : 0; }
  function tpersen(n) { return (n > 0 && n < 0.1 ? '< 0,1' : n.toLocaleString('id-ID', { maximumFractionDigits: 1 })) + '%'; }
  function stempel(ms) { if (!ms) return ''; var d = new Date(ms + 7 * 3600e3).toISOString(); return U.waktu(d.slice(0, 10) + ' ' + d.slice(11, 16)); }
  function status(s) { var x = STATUS[s] || STATUS.MENUNGGU; return '<span class="status ' + x[0] + '">' + x[1] + '</span>'; }
  /* meter pemakaian: angka selalu tertulis, warna merah hanya penegas */
  function meter(label, kini, batas, p, ambang, ket) {
    var penuh = p >= ambang;
    return '<div class="mtr-meter"><div class="mtr-atas"><span>' + label + '</span><b>' + kini + (batas ? ' <small>dari ' + batas + '</small>' : '') + '</b></div>' +
      '<div class="mtr-jalur" role="meter" aria-label="' + e(label) + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(p) + '"><i class="' + (penuh ? 'penuh' : '') + '" style="transform:scaleX(' + Math.max(p > 0 ? 0.006 : 0, Math.min(1, p / 100)).toFixed(4) + ')"></i></div>' +
      '<p>' + (penuh ? '<b class="mtr-awas">' + ikon('triangle-alert') + 'Hampir penuh.</b> ' : '') + ket + '</p></div>';
  }
  function kartu(ik, judul, isi, kanan) { return '<section class="ki"><div class="ki-kepala">' + ikon(ik) + '<h3>' + judul + '</h3>' + (kanan || '') + '</div>' + isi + '</section>'; }
  function seg(nama, label, list, nilai) { return Bar.html(nama, 'seg', list.map(function (x) { return '<button type="button" data-a="' + nama + '" data-v="' + x[0] + '" class="' + (nilai === x[0] ? 'aktif' : '') + '" aria-pressed="' + (nilai === x[0]) + '">' + x[1] + '</button>'; }).join(''), { atr: 'role="group" aria-label="' + label + '"' }); }

  MR.Router.daftar('monitoring', {
    judul: 'Monitoring', kerangka: 'dashboard',
    render: function (ctx) {
      var st = ctx.st; st.hari = st.hari || '1'; st.urut = st.urut || 'rata';
      ctx.aksi({
        hari: function (b) { st.hari = b.dataset.v; MR.Router.muatUlang(); },
        urut: function (b) { st.urut = b.dataset.v; gambarAksi(); }, semuaAksi: function () { st.semua = !st.semua; gambarAksi(); },
        semuaSheet: function () { st.sheet = !st.sheet; ctx.el.querySelector('[data-sheet]').innerHTML = daftarSheet(d.ukuran, st.sheet); },
        periksa: function (b) { MR.UI.kerja(b, function () { return API.panggil('monitor.status', { hari: +st.hari, segar: true }); }).then(function (x) { API.lupakan('monitor.status'); if (!ctx.basi()) { gambar(x); MR.UI.toast('Sudah diperiksa ulang.', 'ok'); } }).catch(function () { }); }
      });
      var d;
      ctx.nanti(function () { Grafik.pasang(ctx.el); });
      function gambarAksi() { var w = ctx.el.querySelector('[data-aksi]'); if (w) w.innerHTML = tabelAksi(d, st); Bar.pasang && Bar.pasang(ctx.el); }
      function gambar(x) { d = x; ctx.el.innerHTML = halaman(x, st); if (ctx.el.isConnected) Grafik.pasang(ctx.el); }
      return API.Q('monitor.status', { hari: +st.hari }, { umur: 45000, saatBerubah: function () { if (!ctx.basi()) MR.Router.segarkanDiam(); } }).then(function (x) { if (!ctx.basi()) gambar(x); });
    }
  });

  function halaman(d, st) {
    var op = Sesi.pengguna.peran === 'OPERATIONAL', k = d.kuota, f = App.versi, seri = function (v) { return String(v || '').split('.').slice(0, 2).join('.'); }, sama = seri(d.versi.backend) === seri(f) && d.versi.skema === d.versi.backend, kini = d.waktu;
    var n = 0, tot = 0; d.aksi.forEach(function (x) { if (x.aksi.indexOf('pemicu ') !== 0) { n += x.jumlah; tot += x.rata * x.jumlah; } });
    var aktif = d.staf.filter(function (s) { return kini - s.terakhir < 15 * 60000; });
    var surel = Math.max(k.email, k.batas.email - k.sisaEmail);
    return '<div class="kepala-hal"><div class="judul"><h1>Monitoring</h1><p>Kesehatan sistem. Diperiksa ' + e(stempel(kini)) + ', tercatat sejak ' + (d.sejak ? e(stempel(d.sejak)) : 'versi ini dipasang') + '.</p></div><div class="aksi">' + seg('hari', 'Periode', PERIODE, st.hari) + '<button type="button" class="btn" data-a="periksa">' + ikon('refresh-cw') + 'Periksa ulang</button></div></div>' +
      (d.masalah.length ? '<div class="mtr-masalah">' + d.masalah.map(function (m) { return '<p class="pemberitahuan bahaya" role="alert">' + ikon('triangle-alert') + '<span><b>' + e(m.judul) + '.</b> ' + e(m.isi) + '</span></p>'; }).join('') + '</div>' : '<p class="pemberitahuan ok">' + ikon('circle-check') + '<span><b>Tidak ada yang perlu ditangani.</b> Galat, ruang penyimpanan, dan tugas terjadwal di bawah ambang.</span></p>') +
      '<div style="margin-top:16px">' + MajelisLaporan.kpi([
        ['Rata-rata waktu jawab', n ? detik(tot / n) : 'Belum ada', U.angka(n) + ' permintaan ' + (st.hari === '1' ? 'hari ini' : st.hari + ' hari terakhir')],
        ['Galat 1 jam terakhir', U.angka(d.galatSejam), 'peringatan mulai ' + U.angka(d.aturan.galatPerJam) + ' per jam'],
        ['Sedang aktif', U.angka(aktif.length) + ' staf', d.anggotaSejam ? U.angka(d.anggotaSejam) + ' anggota di portal 1 jam terakhir' : 'dalam 15 menit terakhir'],
        ['Versi', sama ? 'Cocok' : 'Berbeda', 'server ' + e(d.versi.backend) + ' · aplikasi ' + e(f) + (d.versi.skema !== d.versi.backend ? ' · database ' + e(d.versi.skema || '-') : '')]]) + '</div>' +
      (sama ? '' : '<p class="pemberitahuan" style="margin-top:14px">' + ikon('info') + '<span>Versi server dan aplikasi berbeda. Muat ulang halaman ini. Bila tetap berbeda, pasang berkas backend dan frontend dari paket yang sama.</span></p>') +
      '<div class="grid g2" style="margin-top:16px">' +
      kartu('gauge', 'Kuota Apps Script hari ini', '<div class="mtr-tumpuk">' +
        meter('Email', U.angka(surel), U.angka(k.batas.email), persen(surel, k.batas.email), d.aturan.persen, 'Sisa ' + U.angka(k.sisaEmail) + ' menurut Google.') +
        meter('Panggilan ke layanan luar', U.angka(k.url), U.angka(k.batas.url), persen(k.url, k.batas.url), d.aturan.persen, 'WhatsApp Fonnte, foto kontak, YouTube, dan website.') +
        meter('Waktu tugas terjadwal', menit(k.pemicuMs), U.angka(k.batas.pemicuMenit) + ' menit', persen(k.pemicuMs / 60000, k.batas.pemicuMenit), d.aturan.persen, 'Semua tugas otomatis hari ini.') +
        '</div><p class="redup mtr-kaki">Perkiraan yang dihitung aplikasi. Batas untuk akun ' + (k.akun === 'GMAIL' ? 'Gmail biasa' : 'Google Workspace') + '.</p>') +
      kartu('hard-drive', 'Penyimpanan', penyimpanan(d)) + '</div>' +
      '<div class="grid g2" style="margin-top:16px">' +
      kartu('clock', 'Waktu jawab per hari', d.harian.length ? Grafik.kolom(d.harian.map(function (h) { return { label: h.tanggal.slice(8) + '/' + h.tanggal.slice(5, 7), nilai: Math.round(h.rata / 100) / 10, ket: U.tgl(h.tanggal) + ', ' + U.angka(h.jumlah) + ' permintaan' }; }), { judul: 'Rata-rata waktu jawab per hari', satuan: 'detik' }) + '<p class="redup mtr-kaki">Rata-rata detik per permintaan, 14 hari terakhir.</p>' : '<p class="redup">Belum ada catatan.</p>') +
      kartu('message-circle', 'WhatsApp Fonnte', fonnte(d.fonnte, op), op ? '<a class="btn kecil" href="#/pengaturan/whatsapp">Atur</a>' : '') + '</div>' +
      '<h3 class="mtr-judul">Tugas terjadwal</h3>' + MajelisLaporan.tabel(['Tugas', 'Terakhir jalan', 'Lama', 'Status'], d.pemicu.map(function (p) {
        return [['<b>' + e(p.nama) + '</b><small class="redup" style="display:block">' + e(p.jadwal) + '</small>' + (p.pesan ? '<small class="mtr-pesan">' + e(p.pesan) + '</small>' : '')], p.t ? e(stempel(p.t)) : '<span class="redup">Belum pernah</span>', p.t ? detik(p.ms) : '', status(p.status)];
      })) +
      (d.media ? '<h3 class="mtr-judul">Konten portal</h3><section class="ki">' + W.MediaStatus.daftar(d.media) + (op ? '<p class="redup mtr-kaki">Sumbernya diatur di <a href="#/pengaturan/media">Pengaturan, Portal & Media</a>.</p>' : '') + '</section>' : '') +
      '<div class="mtr-baris"><h3>Kecepatan tiap aksi</h3>' + seg('urut', 'Urutkan', URUT, st.urut) + '</div><div data-aksi>' + tabelAksi(d, st) + '</div>' +
      '<h3 class="mtr-judul">Galat terbaru</h3>' + (d.galat.length ? MajelisLaporan.tabel(['Pesan', 'Aksi', 'Waktu', 'Peran'], d.galat.slice(0, 30).map(function (g) { return [['<span class="mtr-galat">' + e(g.pesan) + '</span>'], '<code class="mtr-kode">' + e(g.aksi) + '</code>', e(U.waktu(g.waktu)), g.peran === 'PEMICU' ? 'Tugas terjadwal' : g.peran === 'ANGGOTA' ? 'Anggota' : e(U.namaPeran(g.peran) || 'Tanpa login')]; })) : '<p class="redup">Belum ada galat sistem. Salah isi atau salah password tidak dihitung sebagai galat.</p>') +
      '<h3 class="mtr-judul">Ukuran tiap sheet</h3><section class="ki" data-sheet>' + daftarSheet(d.ukuran, st.sheet) + '</section>' +
      '<h3 class="mtr-judul">Staf</h3>' + MajelisLaporan.tabel(['Nama', 'Peran', 'Terakhir aktif', 'Masuk terakhir'], d.staf.slice().sort(function (a, b) { return b.terakhir - a.terakhir; }).map(function (s) { return [['<b>' + e(s.nama) + '</b>'], e(U.namaPeran(s.peran)), s.terakhir ? (kini - s.terakhir < 15 * 60000 ? '<span class="status lengkap">Aktif sekarang</span>' : e(stempel(s.terakhir))) : '<span class="redup">Belum tercatat</span>', s.masuk ? e(U.waktu(s.masuk)) : '<span class="redup">Belum pernah</span>']; })) +
      (op ? '<p class="redup" style="margin-top:18px">Ambang peringatan dan penerimanya diatur di <a href="#/pengaturan/monitor">Pengaturan, Peringatan Monitoring</a>.</p>' : '');
  }
  function tabelAksi(d, st) {
    var l = d.aksi.slice().sort(function (a, b) { return b[st.urut] - a[st.urut] || b.jumlah - a.jumlah; }); if (st.urut === 'galat') l = l.filter(function (x) { return x.galat; });
    if (!l.length) return '<p class="redup">' + (st.urut === 'galat' ? 'Tidak ada aksi yang galat pada periode ini.' : 'Belum ada catatan pada periode ini.') + '</p>';
    return MajelisLaporan.tabel(['Aksi', 'Rata-rata', 'Terlama', 'Jumlah', 'Di atas ' + d.lambatMs / 1000 + ' dtk', 'Galat'], (st.semua ? l : l.slice(0, 10)).map(function (x) {
      return [['<code class="mtr-kode">' + e(x.aksi) + '</code>'], '<b class="angka' + (x.rata >= d.lambatMs ? ' teks-minus' : '') + '">' + detik(x.rata) + '</b>', detik(x.maks), U.angka(x.jumlah), x.lambat ? U.angka(x.lambat) : '', x.galat ? '<b class="teks-minus">' + U.angka(x.galat) + '</b>' : ''];
    })) + (l.length > 10 ? '<button type="button" class="btn" style="margin-top:12px" data-a="semuaAksi">' + (st.semua ? 'Tampilkan 10 teratas' : 'Tampilkan semua (' + l.length + ')') + '</button>' : '');
  }
  function baris(l) { return '<dl class="mtr-dl">' + l.filter(Boolean).map(function (x) { return '<div><dt>' + x[0] + '</dt><dd>' + x[1] + '</dd></div>'; }).join('') + '</dl>'; }
  function fonnte(f, op) {
    var a = [['Antrean', U.angka(f.antre.ANTRI || 0) + ' menunggu'], ['Hari ini', U.angka(f.antre.TERKIRIM || 0) + ' terkirim · ' + U.angka(f.antre.GAGAL || 0) + ' gagal']];
    if (!f.ada) return '<p class="redup">Token Fonnte belum diisi. Pesan dikirim manual lewat tombol WhatsApp.</p>' + (f.antre.ANTRI || f.antre.GAGAL ? baris(a) : '');
    var p = f.perangkat || {};
    return baris(p.ok ? [['Perangkat', '<span class="status ' + (p.terhubung ? 'lengkap">Terhubung' : 'kurang">Terputus') + '</span>'], ['Nomor', e((p.nama ? p.nama + ' · ' : '') + p.nomor)], ['Paket', e(p.paket || '-')], ['Sisa kuota pesan', e(/^\d+$/.test(p.kuota) ? U.angka(+p.kuota) : p.kuota || '-')], p.berakhir && ['Berlaku sampai', e(p.berakhir)]].concat(a) : [['Perangkat', '<span class="status kurang">Tidak terbaca</span>'], ['Jawaban Fonnte', e(p.alasan || '-')]].concat(a)) +
      (p.ok && !p.terhubung ? '<p class="pemberitahuan" style="margin-top:12px">' + ikon('info') + '<span>Hubungkan lagi perangkatnya di fonnte.com dengan memindai QR dari WhatsApp kantor.</span></p>' : '') + (f.aktif ? '' : '<p class="redup mtr-kaki">Pengiriman otomatis sedang dimatikan di Pengaturan.</p>');
  }
  function penyimpanan(d) {
    var u = d.ukuran, dr = u.drive || {}, c = u.cadangan || {}, amb = d.aturan.persen;
    return '<div class="mtr-tumpuk">' + meter('Database (sel terpakai)', U.angka(u.sel), U.angka(u.batasSel / 1e6) + ' juta', persen(u.sel, u.batasSel), amb, tpersen(persen(u.sel, u.batasSel)) + ' dari batas satu spreadsheet.') +
      (dr.galat ? '<p class="redup">Ruang Drive tidak terbaca: ' + e(dr.galat) + '</p>' : dr.batas > 0 ? meter('Google Drive', ukuran(dr.pakai), ukuran(dr.batas), persen(dr.pakai, dr.batas), amb, tpersen(persen(dr.pakai, dr.batas)) + ' terpakai.') : '<p class="redup">Google Drive terpakai ' + ukuran(dr.pakai || 0) + ', tanpa batas tercatat.</p>') + '</div>' +
      baris([['Cadangan terakhir', c.terakhir ? e(stempel(c.terakhir.t)) + ' <small class="redup">(' + U.angka(c.jumlah) + ' tersimpan)</small>' : c.galat ? e(c.galat) : 'Belum ada. Dibuat tiap malam sekitar 02.00.']]);
  }
  function daftarSheet(u, semua) {
    return '<ul class="mtr-sheet">' + (semua ? u.sheet : u.sheet.slice(0, 8)).map(function (s) { return '<li><span>' + e(s.nama) + '</span><span class="redup">' + U.angka(s.baris) + ' baris</span><b>' + U.angka(s.sel) + ' sel</b></li>'; }).join('') + '</ul>' +
      (u.sheet.length > 8 ? '<button type="button" class="btn kecil" data-a="semuaSheet">' + (semua ? 'Ringkas' : 'Semua ' + u.sheet.length + ' sheet') + '</button>' : '');
  }

  /* ================= Pengaturan → Peringatan Monitoring ================= */
  W.Atur.monitor = function (w) {
    var a = Data.pengaturanJson('monitor', {}) || {}, surel = Data.pengaturan('emailKantor'), wa = Data.pengaturan('waAktif') === 'YA';
    w.innerHTML = '<p class="redup" style="margin-bottom:14px">Sistem memeriksa diri tiap jam. Masalah yang sama tidak dikirim berulang: galat paling cepat 6 jam sekali, lainnya sekali sehari.</p><div class="ki">' + U.form([
      { k: 'email', label: 'Email', jenis: 'saklar', teks: 'Kirim ke email kantor', nilai: a.email, lebar: 'l3', bantu: surel ? 'Dikirim ke ' + e(surel) + '.' : 'Email kantor belum diisi. Isi di Pesan & ulang tahun.' }, { k: 'wa', label: 'WhatsApp', jenis: 'saklar', teks: 'Kirim lewat Fonnte', nilai: a.wa, lebar: 'l3', bantu: wa ? '' : 'Butuh token Fonnte di WhatsApp otomatis.' },
      { k: 'nomorWa', label: 'Nomor WhatsApp admin', jenis: 'hp', nilai: a.nomorWa || '', lebar: 'l3' }, { k: 'galatPerJam', label: 'Ambang galat per jam', jenis: 'angka', nilai: a.galatPerJam, lebar: 'l3' }, { k: 'persen', label: 'Ambang Drive & database (%)', jenis: 'angka', nilai: a.persen, lebar: 'l3', bantu: '10 sampai 99.' }]) +
      '<div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn primer" data-s="simpan">' + ikon('save') + 'Simpan</button><button type="button" class="btn" data-s="uji">' + ikon('send') + 'Kirim uji</button><a class="btn" href="#/monitoring">Buka Monitoring</a></div></div>';
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-s]'); if (!b) return; var f = w.querySelector('form'), d = U.bacaForm(f);
      if (b.dataset.s === 'uji') { MR.UI.kerja(b, function () { return API.panggil('monitor.uji', {}); }).then(function (r) { MR.UI.toast('Uji terkirim lewat ' + r.lewat.join(' dan ') + '.', 'ok'); }).catch(function () { }); return; }
      var g = {}; if (!(+d.galatPerJam >= 1)) g.galatPerJam = 'Isi 1 atau lebih.'; if (!(+d.persen >= 10 && +d.persen <= 99)) g.persen = 'Isi 10 sampai 99.'; if (d.wa === 'YA' && !B.hpValid(d.nomorWa)) g.nomorWa = 'Isi nomor WhatsApp yang benar.';
      if (Object.keys(g).length) { MR.UI.tandaiGalat(f, g); return; }
      W.PengaturanUmum.simpan(b, { monitor: { email: d.email === 'YA', wa: d.wa === 'YA', nomorWa: B.normHp(d.nomorWa), galatPerJam: +d.galatPerJam, persen: +d.persen } }, null, 'Peringatan disimpan.').catch(function () { });
    };
  };
})(window, document);
