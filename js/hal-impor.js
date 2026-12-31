/* =====================================================================
 * hal-impor.js — Impor Excel tanpa template
 * 1 Unggah → 2 Cocokkan kolom → 3 Hasil (Baru · Sudah ada · Berbeda · Perlu dicek)
 * Berkas dibaca di perangkat (tidak dikirim ke layanan luar). Bisa dibatalkan.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;
  var BIDANG_TAMPIL = Object.keys(B.BIDANG);
  var ISIAN_PROFIL = ['nama', 'nik', 'jk', 'tempatLahir', 'tglLahir', 'alamat', 'kabupaten', 'provinsi', 'hp', 'email', 'namaAyah', 'kewarganegaraan', 'statusNikah', 'pendidikan', 'pekerjaan', 'paspor', 'pasporKota', 'pasporTerbit', 'pasporHabis', 'bpjs'];
  var S = null;   /* keadaan wizard (bertahan selama sesi halaman) */

  function bacaBerkas(file) {
    if (!/\.(xlsx|xls|xlsm|csv)$/i.test(file.name)) return Promise.reject(new Error('Format harus .xlsx, .xls, .xlsm, atau .csv. PDF, foto tabel, dan hasil scan tidak didukung.'));
    if (file.size > 15 * 1024 * 1024) return Promise.reject(new Error('Berkas terlalu besar (maks. 15 MB).'));
    return Promise.all([U.muatXlsx(), file.arrayBuffer()]).then(function (h) {
      var X = h[0], wb = X.read(h[1], { type: 'array', cellDates: false, raw: false, codepage: 1252 });
      var peta = Data.pengaturanJson('petaKolom', {}) || {};
      var sheets = wb.SheetNames.map(function (n) {
        var ws = wb.Sheets[n], awal = ws['!ref'] ? X.utils.decode_range(ws['!ref']).s.r : 0;
        var aoa = X.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '', blankrows: true });
        var hb = B.cariBarisJudul(aoa.map(function (r) { return r.map(String); }), peta);
        var data = hb > -1 ? aoa.slice(hb + 1).filter(function (r) { return r.some(function (c) { return String(c).trim(); }); }) : [];
        return { nama: n, aoa: aoa, hb: hb, n: data.length, awal: awal };
      });
      var terbaik = sheets.filter(function (s) { return s.hb > -1; }).sort(function (a, b) { return b.n - a.n; })[0] || sheets[0];
      return { file: file.name, sheets: sheets, pilih: terbaik ? terbaik.nama : '' };
    });
  }
  function siapkanKolom() {
    var sh = S.sheets.filter(function (s) { return s.nama === S.pilih; })[0], peta = Data.pengaturanJson('petaKolom', {}) || {};
    S.sh = sh;
    if (sh.hb < 0) { S.kolom = []; return; }
    var judul = sh.aoa[sh.hb].map(function (x) { return String(x).trim(); }), data = sh.aoa.slice(sh.hb + 1);
    S.data = data;   /* baris kosong tetap disimpan agar nomor baris sesuai Excel; dilewati saat dipilah */
    S.kolom = judul.map(function (j, c) {
      var contoh = S.data.slice(0, 30).map(function (r) { return r[c]; }).filter(function (v) { return String(v).trim(); });
      var dari = 'judul', f = B.tebakKolom(j, peta);
      if (!f && j) { f = B.tebakIsi(contoh.map(String)); dari = f ? 'isi' : ''; }
      if (!j && !contoh.length) f = 'abaikan';
      return { c: c, judul: j || '(tanpa judul)', f: f || '', dari: f ? dari : '', contoh: contoh.slice(0, 3), ditanya: !f };
    });
    /* grup dari judul berkas (mis. "PERIODE 31 AGUSTUS - 11 SEPTEMBER 2025") */
    var teksAtas = sh.aoa.slice(0, sh.hb).map(function (r) { return r.join(' '); }).join(' ') + ' ' + S.file.replace(/[_\-.]/g, ' ');
    var per = B.tebakPeriode(teksAtas);
    S.periode = per;
    S.grupId = ''; S.grupBaru = null;
    if (per && per.mulai) {
      var cocok = Array.from(DB.t.Grup.values()).filter(function (g) { return Math.abs(B.selisihHari(g.tanggal, per.mulai)) <= 2; })[0];
      if (cocok) S.grupId = cocok.id;
      else S.grupBaru = { nama: 'Umrah ' + B.fmtTanggal(per.mulai), tanggal: per.mulai, tanggalPulang: per.selesai || '' };
    }
  }

  /* ---------- pemilahan baris ---------- */
  function pilah() {
    var t = Data.T(), idx = { nik: {}, paspor: {}, namaTgl: {} };
    DB.t.Profil.forEach(function (p) {
      if (p.gabungKe) return;
      if (p.nik) idx.nik[p.nik] = p; if (p.paspor) idx.paspor[p.paspor] = p;
      if (p.tglLahir) idx.namaTgl[B.normNama(p.nama) + '|' + p.tglLahir] = p;
    });
    void t;
    var map = {}; S.kolom.forEach(function (k) { if (k.f && k.f !== 'abaikan') (map[k.f] = map[k.f] || []).push(k.c); });
    var diBerkas = {}, hasil = [];
    S.data.forEach(function (r, i) {
      var no = S.sh.awal + S.sh.hb + 2 + i, d = {}, ps = {}, temuan = [];
      function ambil(f) { var cs = map[f] || []; for (var j = 0; j < cs.length; j++) { var v = r[cs[j]]; if (v !== '' && v != null && String(v).trim() !== '') return v; } return ''; }
      d.nama = String(ambil('nama')).replace(/\s+/g, ' ').trim();
      var nikMentah = ambil('nik'); d.nik = B.normNik(nikMentah);
      if (typeof nikMentah === 'number' && nikMentah > 9007199254740991) temuan.push({ kategori: 'NIK', prioritas: 2, masalah: 'NIK tersimpan sebagai angka di Excel; digit terakhir mungkin berubah', nilai: d.nik });
      d.jk = B.normJk(ambil('jk'));
      var ttl = String(ambil('ttl') || '');
      d.tempatLahir = String(ambil('tempatLahir') || (ttl.indexOf(',') > -1 ? ttl.split(',')[0] : '')).trim();
      d.tglLahir = B.parseTanggal(ambil('tglLahir') || (ttl.indexOf(',') > -1 ? ttl.split(',').slice(1).join(',').trim() : ''));
      ['alamat', 'kabupaten', 'provinsi', 'email', 'namaAyah', 'kewarganegaraan', 'statusNikah', 'pendidikan', 'pekerjaan', 'pasporKota', 'bpjs'].forEach(function (f) { var v = ambil(f); if (v !== '') d[f] = String(v).replace(/\s+/g, ' ').trim(); });
      d.hp = B.normHp(ambil('hp')) || '';
      d.paspor = B.normPaspor(ambil('paspor'));
      d.pasporTerbit = B.parseTanggal(ambil('pasporTerbit'));
      d.pasporHabis = B.parseTanggal(ambil('pasporHabis'), true);
      var rel = B.bacaRelasi(ambil('relasi'));
      ps.peran = rel.peran; ps.hubungan = rel.hubungan;
      ['paket', 'kamar', 'visaNo', 'polis', 'icv', 'keterangan'].forEach(function (f) { var v = ambil(f); if (v !== '') ps[f] = String(v).trim(); });
      /* baris kosong / baris jumlah di bawah tabel */
      if (!d.nama && !d.nik && !d.paspor) return;
      /* tahun habis paspor 19xx → 20xx (sering salah ketik) */
      if (d.pasporHabis && d.pasporTerbit && d.pasporHabis <= d.pasporTerbit) {
        var y = +d.pasporHabis.slice(0, 4);
        if (y < 2000) { var baru = (y + 100) + d.pasporHabis.slice(4); if (baru > d.pasporTerbit) { temuan.push({ kategori: 'PASPOR', prioritas: 3, masalah: 'Tahun habis paspor dikoreksi dari ' + y + ' menjadi ' + (y + 100), nilai: baru }); d.pasporHabis = baru; } }
      }
      if (String(nikMentah).trim() && !B.nikValid(d.nik)) { temuan.push({ kategori: 'NIK', prioritas: 1, masalah: 'NIK tidak 16 angka (' + d.nik.length + ' digit)', nilai: String(nikMentah) }); d.nik = ''; }
      if (d.paspor && !B.pasporValid(d.paspor)) { temuan.push({ kategori: 'PASPOR', prioritas: 2, masalah: 'Nomor paspor tidak sah', nilai: d.paspor }); d.paspor = ''; }
      Object.keys(d).forEach(function (k) { if (d[k] === '') delete d[k]; });
      var x = { no: no, data: d, peserta: ps, temuan: temuan, aksi: 'BARU', alasan: '', wafat: B.bacaWafat(ambil('wafatTgl')) };          /* v2.9.0: kolom wafat dikirim terpisah setelah datanya masuk */
      if (x.wafat && x.wafat.ragu) temuan.push({ kategori: 'WAFAT', prioritas: 2, masalah: 'Tanggal wafat tidak terbaca, periksa di profilnya', nilai: String(ambil('wafatTgl')).slice(0, 60) });
      /* ganda di dalam berkas */
      var kunciBerkas = d.nik || d.paspor || (d.nama && d.tglLahir ? B.normNama(d.nama) + '|' + d.tglLahir : '');
      if (kunciBerkas && diBerkas[kunciBerkas]) { x.aksi = 'CEK'; x.alasan = 'Ganda di berkas yang sama (baris ' + diBerkas[kunciBerkas] + ')'; hasil.push(x); return; }
      if (kunciBerkas) diBerkas[kunciBerkas] = no;
      /* identitas */
      if (!d.nama) { x.aksi = 'CEK'; x.alasan = 'Nama kosong'; hasil.push(x); return; }
      if (!d.nik && !d.paspor && !d.tglLahir) { x.aksi = 'CEK'; x.alasan = 'Identitas tidak cukup: tidak ada NIK, paspor, atau tanggal lahir yang sah'; hasil.push(x); return; }
      /* cocokkan dengan database */
      var ada = null, cara = '';
      if (d.nik && idx.nik[d.nik]) { ada = idx.nik[d.nik]; cara = 'NIK'; }
      else if (d.paspor && idx.paspor[d.paspor]) {
        ada = idx.paspor[d.paspor]; cara = 'paspor';
        if (B.kemiripan(ada.nama, d.nama) < 0.6) { x.aksi = 'CEK'; x.alasan = 'Nomor paspor sama dengan ' + ada.id + ' ' + ada.nama + ', tetapi nama berbeda'; x.targetId = ada.id; hasil.push(x); return; }
      } else if (d.tglLahir && idx.namaTgl[B.normNama(d.nama) + '|' + d.tglLahir]) { ada = idx.namaTgl[B.normNama(d.nama) + '|' + d.tglLahir]; cara = 'nama & tanggal lahir'; }
      if (ada) {
        if (d.nik && ada.nik && d.nik !== ada.nik && cara !== 'NIK') { x.aksi = 'CEK'; x.alasan = 'Cocok dengan ' + ada.id + ' lewat ' + cara + ', tetapi NIK berbeda'; x.targetId = ada.id; hasil.push(x); return; }
        x.targetId = ada.id; x.cara = cara; x.beda = [];
        Object.keys(d).forEach(function (k) {
          var lama = String(ada[k] || ''), baru = String(d[k]);
          if (!lama || !baru) return;
          var sama = k === 'nama' ? B.normNama(lama) === B.normNama(baru) : k === 'alamat' || k === 'tempatLahir' || k === 'pasporKota' ? B.normTeks(lama) === B.normTeks(baru) : lama.toUpperCase() === baru.toUpperCase();
          if (!sama) x.beda.push(k);
        });
        x.pilih = {};
        x.aksi = x.beda.length ? 'BEDA' : 'ADA';
      }
      hasil.push(x);
    });
    hasil.forEach(function (x) { if (x.wafat && x.aksi === 'CEK') x.alasan += '. Di Excel tercatat wafat' + (x.wafat.tgl ? ' ' + B.fmtWafat(x.wafat.tgl) : ''); });          /* supaya tetap terbaca di Perlu Dicek */
    S.hasil = hasil;
  }

  /* ---------- tampilan ---------- */
  function langkahHtml(n) {
    return Bar.html('langkah-impor', 'langkah-wizard', ['Unggah', 'Cocokkan kolom', 'Hasil'].map(function (l, i) { return '<span class="' + (i + 1 === n ? 'aktif' : i + 1 < n ? 'lewat' : '') + '">' + (i + 1) + '. ' + l + '</span>'; }).join(''), { atr: 'role="group" aria-label="Langkah impor"' });
  }
  function riwayatHtml() {
    var list = Array.from(DB.t.Impor.values()).filter(function (x) { return x.jenis !== 'KEHADIRAN'; }).sort(function (a, b) { return String(a.dibuat) < String(b.dibuat) ? 1 : -1; });
    return '<section class="panel panel-daftar"><div class="panel-kepala"><h2>Riwayat impor</h2><button type="button" class="btn primer kecil" data-a="baru">' + ikon('plus', 'kecil') + 'Impor baru</button></div><div class="gulir">' +
      (list.length ? list.map(function (im) {
        var r = {}; try { r = JSON.parse(im.ringkasan || '{}'); } catch (x) { }
        var g = DB.t.Grup.get(im.grupId), st = im.status === 'SELESAI' ? ['Selesai', 'lengkap'] : im.status === 'DIBATALKAN' ? ['Dibatalkan', 'kurang'] : ['Belum selesai', 'cek'];
        return '<div class="kd" style="cursor:default"><div class="baris renggang"><b class="kd-nama" style="white-space:normal">' + e(im.berkas) + '</b><span class="status ' + st[1] + '">' + st[0] + '</span></div>' +
          '<div class="kd-sub">' + e(U.waktu(im.dibuat)) + ' · ' + e((DB.t.Pengguna.get(im.oleh) || {}).nama || im.oleh) + (g ? ' · ' + e(g.nama) : '') + '</div>' +
          (r.baru != null ? '<div class="teks-kecil redup" style="margin-top:6px">' + (r.baru || 0) + ' baru · ' + (r.ada || 0) + ' sudah ada · ' + (r.beda || 0) + ' berbeda · ' + (r.cek || 0) + ' perlu dicek</div>' : '') +
          (im.status === 'SELESAI' ? '<div class="kd-bawah"><span class="kanan">' + (g ? '<a class="btn kecil" href="#/grup/' + e(g.id) + '">Grup</a>' : '') + '<button type="button" class="btn kecil bahaya" data-a="batal" data-id="' + e(im.id) + '">' + ikon('rotate-ccw', 'kecil') + 'Batalkan impor</button></span></div>' : '') +
          (im.status === 'DIBATALKAN' ? '<div class="teks-kecil redup" style="margin-top:6px">Dibatalkan ' + e(im.dibatalkan) + '</div>' : '') + '</div>';
      }).join('') : U.kosong('file-up', 'Belum ada impor', 'Riwayat impor tampil di sini dan bisa dibatalkan bila salah.')) + '</div></section>';
  }
  function tahap1() {
    return langkahHtml(1) + '<div class="zona-unggah" data-zona><span class="bulat-ikon">' + ikon('file-up', 'besar') + '</span><h3>Seret berkas ke sini atau pilih dari perangkat</h3>' +
      '<p class="redup" style="margin:6px 0 14px">Mendukung .xlsx, .xls, .xlsm, dan .csv, termasuk berkas dengan banyak sheet. Tidak harus sesuai template.</p>' +
      '<button type="button" class="btn primer" data-a="pilih">' + ikon('upload') + 'Pilih berkas</button></div>' +
      '<div class="pemberitahuan" style="margin-top:16px">' + ikon('info') + '<div>Aplikasi mencari baris judul, mengenali kolom dari judul dan isinya, lalu memilah data menjadi Baru, Sudah ada, Berbeda, dan Perlu dicek. Tidak ada yang tersimpan sebelum Anda menekan <b>Masukkan data</b>.</div></div>' +
      (Sesi.op() ? '<div class="ki baris renggang bungkus" style="margin-top:14px"><div class="tumbuh" style="flex:1 1 240px"><b>Tandai jamaah wafat dari Excel</b><p class="redup teks-kecil">Untuk jamaah yang sudah ada di data. Cukup nama atau NIK dan tanggal wafat.</p></div><button type="button" class="btn" data-a="wafat">' + ikon('flower-2') + 'Tandai wafat</button></div>' : '');
  }
  function tahap2() {
    var opsiGrup = Array.from(DB.t.Grup.values()).filter(function (g) { return g.arsip !== 'YA'; }).sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; });
    var perluDitanya = S.kolom.filter(function (k) { return !k.f; }).length;
    var h = langkahHtml(2) + '<div class="baris renggang bungkus"><div><h2>' + e(S.file) + '</h2><p class="redup">Baris judul ditemukan di baris ' + (S.sh.awal + S.sh.hb + 1) + ' · ' + S.sh.n + ' baris data</p></div>' +
      (S.sheets.length > 1 ? '<label class="baris">Sheet <select class="inp" style="width:auto" data-sheet>' + S.sheets.map(function (s) { return '<option' + (s.nama === S.pilih ? ' selected' : '') + '>' + e(s.nama) + '</option>'; }).join('') + '</select></label>' : '') + '</div>';
    if (S.sh.hb < 0) return h + '<div class="pemberitahuan bahaya" style="margin-top:14px">' + ikon('triangle-alert') + '<div>Baris judul kolom tidak ditemukan di sheet ini. Pastikan ada baris berisi judul seperti NAMA, NIK, PASPOR. Pilih sheet lain bila ada.</div></div>';
    h += '<div class="ki" style="margin-top:14px"><div class="ki-kepala">' + ikon('plane-takeoff') + '<h3>Masukkan ke grup</h3></div><div class="form">' +
      '<div class="fld l3"><label>Grup keberangkatan</label><select class="inp" data-grup><option value="">— Tanpa grup (profil saja) —</option>' + (S.grupBaru ? '<option value="__baru"' + (!S.grupId ? ' selected' : '') + '>+ Buat grup baru: ' + e(S.grupBaru.nama) + '</option>' : '<option value="__baru">+ Buat grup baru…</option>') +
      opsiGrup.map(function (g) { return '<option value="' + e(g.id) + '"' + (g.id === S.grupId ? ' selected' : '') + '>' + e(g.nama) + ' · ' + B.fmtTanggal(g.tanggal, 'pendek') + '</option>'; }).join('') + '</select>' +
      (S.periode ? '<span class="bantu">Periode terbaca dari judul berkas: ' + e(B.fmtTanggal(S.periode.mulai)) + (S.periode.selesai ? ' – ' + e(B.fmtTanggal(S.periode.selesai)) : '') + '</span>' : '') + '</div>' +
      '<div class="fld l3" data-grup-baru' + (S.grupBaru && !S.grupId ? '' : ' hidden') + '><label>Nama grup baru</label><input class="inp" data-gb-nama value="' + e(S.grupBaru ? S.grupBaru.nama : '') + '"><div class="baris" style="margin-top:6px"><input class="inp" type="date" data-gb-tgl value="' + e(S.grupBaru ? S.grupBaru.tanggal : '') + '" aria-label="Tanggal berangkat"><input class="inp" type="date" data-gb-pulang value="' + e(S.grupBaru ? S.grupBaru.tanggalPulang : '') + '" aria-label="Tanggal pulang"></div></div></div></div>';
    h += '<div class="ki" style="margin-top:14px"><div class="ki-kepala">' + ikon('table') + '<h3>Cocokkan kolom</h3>' + (perluDitanya ? '<span class="status cek">' + perluDitanya + ' kolom perlu dipilih</span>' : '<span class="status lengkap">Semua kolom dikenali</span>') + '</div>' +
      '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Kolom di berkas</th><th>Contoh isi</th><th>Diisi ke</th></tr></thead><tbody>' + S.kolom.map(function (k) {
        return '<tr' + (!k.f ? ' class="pilih"' : '') + '><td class="utama-m" data-l="Kolom"><b>' + e(k.judul) + '</b>' + (k.dari === 'isi' ? ' <span class="chip redup">ditebak dari isi</span>' : '') + '</td><td data-l="Contoh" class="teks-kecil">' + k.contoh.map(function (v) { return e(String(v).slice(0, 40)); }).join(' · ') + '</td>' +
          '<td data-l="Diisi ke"><select class="inp" data-kol="' + k.c + '" style="min-width:190px">' + (k.f ? '' : '<option value="">— Pilih —</option>') + BIDANG_TAMPIL.map(function (f) { return '<option value="' + f + '"' + (k.f === f ? ' selected' : '') + '>' + e(B.BIDANG[f]) + '</option>'; }).join('') + '</select></td></tr>';
      }).join('') + '</tbody></table></div><p class="teks-kecil redup" style="margin-top:10px">Kolom yang Anda pilih sendiri diingat untuk impor berikutnya.</p></div>' +
      '<div class="baris" style="justify-content:flex-end;margin-top:16px"><button type="button" class="btn" data-a="ulang">Ganti berkas</button><button type="button" class="btn primer" data-a="pilah">Lanjut: pilah data ' + ikon('chevron-right', 'kecil') + '</button></div>';
    return h;
  }
  var NAMA_KEL = { BARU: 'Baru', ADA: 'Sudah ada', BEDA: 'Berbeda', CEK: 'Perlu dicek' };
  var KET_KEL = { BARU: 'Belum ada di database; identitas sah. Langsung masuk.', ADA: 'Orang & data sama. Ditambahkan ke grup; isian kosong dilengkapi.', BEDA: 'Orang sama, isi berbeda. Pilih nilai yang benar per kolom.', CEK: 'Identitas meragukan atau tidak lengkap. Ditahan di Perlu Dicek.' };
  function tahap3() {
    var n = { BARU: 0, ADA: 0, BEDA: 0, CEK: 0 }; S.hasil.forEach(function (x) { n[x.aksi]++; });
    var kel = S.kel || (n.BEDA ? 'BEDA' : 'BARU');
    var list = S.hasil.filter(function (x) { return x.aksi === kel; });
    var h = langkahHtml(3) + '<div class="baris renggang bungkus"><div><h2>Hasil pemilahan</h2><p class="redup">' + S.hasil.length + ' baris dari ' + e(S.file) + (S.grupId ? ' → ' + e((DB.t.Grup.get(S.grupId) || {}).nama || '') : S.grupBaruAktif ? ' → grup baru ' + e(S.grupBaruAktif.nama) : '') + '</p></div></div>' +
      Bar.html('hasil-impor', 'seg', ['BARU', 'ADA', 'BEDA', 'CEK'].map(function (k) { return '<button type="button" data-a="kel" data-v="' + k + '" class="' + (kel === k ? 'aktif' : '') + '">' + NAMA_KEL[k] + ' · ' + n[k] + '</button>'; }).join(''), { atr: 'role="group" aria-label="Kelompok hasil"', gaya: 'margin:14px 0' }) +
      '<p class="redup teks-kecil" style="margin-bottom:10px">' + KET_KEL[kel] + '</p><div class="ki" style="padding:6px 18px">' +
      (list.length ? list.slice(0, 300).map(function (x, i) { return barisHasil(x, i); }).join('') + (list.length > 300 ? '<p class="redup teks-kecil">+' + (list.length - 300) + ' baris lain</p>' : '') : U.kosong('check', 'Tidak ada baris di kelompok ini')) + '</div>' +
      '<div class="baris" style="justify-content:flex-end;margin-top:16px"><button type="button" class="btn" data-a="kembali2">' + ikon('chevron-left', 'kecil') + 'Kembali</button><button type="button" class="btn primer" data-a="masukkan">' + ikon('check') + 'Masukkan data (' + S.hasil.length + ' baris)</button></div>';
    return h;
  }
  function barisHasil(x, i) {
    var d = x.data, ada = x.targetId ? DB.t.Profil.get(x.targetId) : null;
    var h = '<div class="kd-hasil"><span class="chip isi angka">' + x.no + '</span><div class="tumbuh"><b>' + e(d.nama || '(tanpa nama)') + '</b> ' + (x.peserta.peran !== 'JAMAAH' ? '<span class="chip emas">' + e(U.peran(x.peserta.peran)) + '</span>' : '') +
      '<div class="teks-kecil redup">' + [d.nik ? 'NIK ' + d.nik : '', d.paspor ? 'Paspor ' + d.paspor : '', d.tglLahir ? 'Lahir ' + B.fmtTanggal(d.tglLahir, 'pendek') : '', x.peserta.hubungan ? 'Relasi ' + x.peserta.hubungan : ''].filter(Boolean).map(e).join(' · ') + '</div>' +
      (x.wafat ? '<div class="baris bungkus teks-kecil" style="margin-top:4px"><span class="chip wafat">Wafat' + (x.wafat.tgl ? ' ' + e(B.fmtWafat(x.wafat.tgl, 'pendek')) : '') + '</span>' + (ada && ada.wafat === 'WAFAT' ? '<span class="redup">sudah ditandai</span>' : x.aksi === 'CEK' ? '<span class="redup">ditandai manual setelah datanya dibereskan</span>' : '<span class="redup">langsung disahkan</span>') + '</div>' : '') +
      (ada ? '<div class="teks-kecil">Cocok dengan <a class="tautan" href="#/jamaah/' + e(ada.id) + '" target="_blank">' + e(ada.id) + ' ' + e(U.nm(ada)) + '</a>' + (x.cara ? ' lewat ' + e(x.cara) : '') + '</div>' : '') +
      (x.alasan ? '<div class="teks-kecil" style="color:var(--warn);font-weight:600">' + e(x.alasan) + '</div>' : '') +
      (x.temuan.length ? '<div class="baris bungkus" style="margin-top:4px">' + x.temuan.map(function (t) { return '<span class="status cek">' + e(t.masalah) + '</span>'; }).join('') + '</div>' : '');
    if (x.aksi === 'BEDA' && ada) {
      h += '<div class="konflik">' + x.beda.map(function (k) {
        var pil = x.pilih[k] || 'lama', nm = 'b' + x.no + k;
        return '<div class="opsi"><b>' + e(B.BIDANG[k] || k) + '</b><label><input type="radio" name="' + nm + '" data-pilih="' + x.no + '|' + k + '" value="lama"' + (pil === 'lama' ? ' checked' : '') + '><span>Tetap: ' + e(fmtNilai(k, ada[k])) + '</span></label>' +
          '<label><input type="radio" name="' + nm + '" data-pilih="' + x.no + '|' + k + '" value="baru"' + (pil === 'baru' ? ' checked' : '') + '><span>Pakai baru: ' + e(fmtNilai(k, d[k])) + '</span></label></div>';
      }).join('') + '</div>';
    }
    return h + '</div></div>';
  }
  function fmtNilai(k, v) { return /^(tglLahir|pasporTerbit|pasporHabis)$/.test(k) ? B.fmtTanggal(v, 'pendek') : String(v || '—'); }

  function gambar(ctx) {
    var kanan = !S ? tahap1() : S.tahap === 2 ? tahap2() : S.tahap === 3 ? tahap3() : S.tahap === 4 ? S.laporanHtml : tahap1();
    ctx.el.innerHTML = '<div class="ruang">' + riwayatHtml() + '<section class="panel panel-rincian"><h1 style="margin-bottom:4px">Impor Excel</h1><p class="redup" style="margin-bottom:18px">Unggah berkas Excel atau CSV tanpa harus sesuai template.</p>' + kanan + '</section></div>';
  }

  MR.Router.daftar('impor', {
    judul: 'Impor',
    render: function (ctx) {
      gambar(ctx);
      ctx.aksi({
        baru: function () { S = null; MR.Router.segarkanDiam(); },
        pilih: function () { U.pilihBerkas({ accept: '.xlsx,.xls,.xlsm,.csv,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv' }).then(function (f) { if (f) mulai(f); }); },
        ulang: function () { S = null; MR.Router.segarkanDiam(); },
        pilah: function (b) { lanjutPilah(ctx, b); },
        kel: function (b) { S.kel = b.dataset.v; MR.Router.segarkanDiam(); },
        kembali2: function () { S.tahap = 2; MR.Router.segarkanDiam(); },
        masukkan: function (b) { masukkan(b); },
        batal: function (b) { batalImpor(b.dataset.id); },
        wafat: function () { Wafat.massal(); }
      });
      ctx.on('change', '[data-sheet]', function (el) { S.pilih = el.value; siapkanKolom(); MR.Router.segarkanDiam(); });
      ctx.on('change', '[data-kol]', function (el) { var k = S.kolom[+el.dataset.kol]; k.f = el.value; k.dipilih = true; el.closest('tr').classList.toggle('pilih', !k.f); });
      ctx.on('change', '[data-grup]', function (el) { S.grupId = el.value === '__baru' ? '' : el.value; S.pakaiBaru = el.value === '__baru'; var gb = ctx.el.querySelector('[data-grup-baru]'); if (gb) gb.hidden = el.value !== '__baru'; });
      ctx.on('change', '[data-pilih]', function (el) { var a = el.dataset.pilih.split('|'), x = S.hasil.filter(function (h) { return h.no === +a[0]; })[0]; if (x) x.pilih[a[1]] = el.value; });
      var zona = ctx.el.querySelector('[data-zona]');
      if (zona) {
        ['dragenter', 'dragover'].forEach(function (ev) { zona.addEventListener(ev, function (x) { x.preventDefault(); zona.classList.add('seret'); }); });
        ['dragleave', 'drop'].forEach(function (ev) { zona.addEventListener(ev, function (x) { x.preventDefault(); zona.classList.remove('seret'); }); });
        zona.addEventListener('drop', function (x) { var f = x.dataTransfer.files && x.dataTransfer.files[0]; if (f) mulai(f); });
      }
    }
  });
  function mulai(f) {
    var t = MR.UI.toast('Membaca ' + f.name + '…', 'info', { durasi: 30000 });
    bacaBerkas(f).then(function (r) { if (t) t.tutup(); S = r; S.tahap = 2; siapkanKolom(); if (!S.grupId && S.grupBaru) S.pakaiBaru = true; MR.Router.segarkanDiam(); })
      .catch(function (er) { if (t) t.tutup(); MR.UI.galat(er, 'Berkas tidak dapat dibaca'); });
  }
  function lanjutPilah(ctx, b) {
    var kosong = S.kolom.filter(function (k) { return !k.f; });
    if (kosong.length) { MR.UI.toast('Pilih isian untuk kolom: ' + kosong.map(function (k) { return k.judul; }).join(', ') + ' (atau pilih "Abaikan").', 'warn'); return; }
    if (!S.kolom.some(function (k) { return k.f === 'nama'; })) { MR.UI.toast('Kolom nama belum dipilih.', 'warn'); return; }
    var sel = ctx.el.querySelector('[data-grup]');
    S.grupBaruAktif = null;
    if (sel && sel.value === '__baru') {
      var nama = ctx.el.querySelector('[data-gb-nama]').value.trim(), tgl = ctx.el.querySelector('[data-gb-tgl]').value, pl = ctx.el.querySelector('[data-gb-pulang]').value;
      if (!nama || !tgl) { MR.UI.toast('Isi nama dan tanggal berangkat grup baru.', 'warn'); return; }
      S.grupBaruAktif = { nama: nama, tanggal: tgl, tanggalPulang: pl }; S.grupId = '';
    } else S.grupId = sel ? sel.value : '';
    b.classList.add('memuat');
    setTimeout(function () { try { pilah(); S.tahap = 3; S.kel = null; } catch (er) { MR.UI.galat(er); } b.classList.remove('memuat'); MR.Router.segarkanDiam(); }, 30);
  }
  function akanWafat(x) { return x.wafat && x.aksi !== 'CEK' && (DB.t.Profil.get(x.targetId) || {}).wafat !== 'WAFAT'; }
  function masukkan(btn) {
    var n = { baru: 0, ada: 0, beda: 0, cek: 0 }; S.hasil.forEach(function (x) { n[{ BARU: 'baru', ADA: 'ada', BEDA: 'beda', CEK: 'cek' }[x.aksi]]++; });
    MR.UI.konfirmasi({ judul: 'Masukkan ' + S.hasil.length + ' baris?', pesan: n.baru + ' profil baru, ' + n.ada + ' sudah ada, ' + n.beda + ' berbeda (sesuai pilihan Anda), ' + n.cek + ' ditahan di Perlu Dicek.' + (function (w) { return w ? ' ' + w + ' orang ditandai wafat dan langsung disahkan.' : ''; })(S.hasil.filter(akanWafat).length) + ' Impor bisa dibatalkan dari Riwayat impor.', ok: 'Masukkan' }).then(function (ya) {
      if (!ya) return;
      var ingat = {}; S.kolom.forEach(function (k) { if (k.dipilih || k.dari === 'isi') ingat[k.judul] = k.f; });
      var peta = {}; S.kolom.forEach(function (k) { peta[k.judul] = k.f; });
      var p = MR.UI.proses('Memasukkan data', ['Menyiapkan grup', 'Mengirim ' + S.hasil.length + ' baris', 'Menyelesaikan & sinkron']);
      var grupId = S.grupId, hasilSemua = [];
      (S.grupBaruAktif ? T('grup.simpan', { data: S.grupBaruAktif }).then(function (r) { grupId = r.grup.id; }) : Promise.resolve()).then(function () {
        p.langkah(1);
        return API.panggil('impor.mulai', { berkas: S.file, sheet: S.pilih, grupId: grupId, petaKolom: peta, total: S.hasil.length, ingat: ingat }, { diam: true });
      }).then(function (m) {
        var paket = []; for (var i = 0; i < S.hasil.length; i += 40) paket.push(S.hasil.slice(i, i + 40));
        var label = p && D.querySelector('.langkah-proses li.jalan');
        return paket.reduce(function (janji, isi, i) {
          return janji.then(function () {
            if (label) label.lastChild.textContent = 'Mengirim baris ' + (i * 40 + 1) + '–' + Math.min(S.hasil.length, (i + 1) * 40) + ' dari ' + S.hasil.length;
            return API.panggil('impor.kirim', { imporId: m.imporId, baris: isi.map(function (x) { return { no: x.no, aksi: x.aksi, targetId: x.targetId, data: x.data, peserta: x.peserta, pilih: x.pilih, temuan: x.temuan, alasan: x.alasan }; }) }, { diam: true, batas: 180000 })
              .then(function (r) { hasilSemua = hasilSemua.concat(r.hasil); });
          });
        }, Promise.resolve()).then(function () { return m; });
      }).then(function (m) {
        p.langkah(2);
        var gagal = hasilSemua.filter(function (x) { return x.status === 'GAGAL'; });
        var ring = { baru: hasilSemua.filter(function (x) { return x.status === 'BARU'; }).length, ada: hasilSemua.filter(function (x) { return x.status === 'ADA'; }).length,
          beda: hasilSemua.filter(function (x) { return x.status === 'BEDA'; }).length, cek: hasilSemua.filter(function (x) { return x.status === 'CEK'; }).length, gagal: gagal.length };
        var masuk = {}, wafat = null; hasilSemua.forEach(function (x) { if (x.profilId && x.status !== 'GAGAL' && x.status !== 'CEK') masuk[x.no] = x.profilId; });
        var wf = S.hasil.filter(akanWafat).filter(function (x) { return masuk[x.no]; }).map(function (x) { return { no: x.no, id: masuk[x.no], tgl: x.wafat.tgl, sumber: 'LAINNYA', catatan: 'Dari impor ' + S.file }; });
        return API.panggil('impor.selesai', { imporId: m.imporId, ringkasan: ring }, { diam: true }).then(function () { return Data.sinkron({ diam: true }); }).then(function () {
          return wf.length ? Wafat.kirimMassal(wf, m.imporId).then(function (h) { wafat = h; }, function (er) { wafat = [{ status: 'GAGAL', pesan: er.message, no: 'wafat' }]; }) : null;
        }).then(function () {
          var wOk = (wafat || []).filter(function (x) { return x.status === 'OK'; }).length; gagal = gagal.concat((wafat || []).filter(function (x) { return x.status === 'GAGAL'; }));
          p.selesai();
          S.tahap = 4;
          S.laporanHtml = '<div class="segera-hadir" style="margin:10px 0"><span class="bulat-ikon">' + ikon('circle-check', 'besar') + '</span><h2>Impor selesai</h2><p>' + ring.baru + ' profil baru · ' + ring.ada + ' sudah ada · ' + ring.beda + ' berbeda · ' + ring.cek + ' perlu dicek' + (ring.gagal ? ' · ' + ring.gagal + ' gagal' : '') + (wOk ? ' · ' + wOk + ' ditandai wafat' : '') + '</p>' +
            (gagal.length ? '<div class="pemberitahuan bahaya" style="margin-top:14px;text-align:left">' + ikon('triangle-alert') + '<div>' + gagal.map(function (g) { return 'Baris ' + g.no + ': ' + e(g.pesan); }).join('<br>') + '</div></div>' : '') +
            '<div class="baris" style="justify-content:center;margin-top:18px;flex-wrap:wrap">' + (grupId ? '<a class="btn primer" href="#/grup/' + e(grupId) + '">' + ikon('plane-takeoff') + 'Lihat grup</a>' : '') + (ring.cek ? '<a class="btn" href="#/cek">' + ikon('list-checks') + 'Perlu Dicek</a>' : '') +
            '<button type="button" class="btn" data-a="baru">Impor berkas lain</button><button type="button" class="btn bahaya" data-a="batal" data-id="' + e(m.imporId) + '">' + ikon('rotate-ccw') + 'Batalkan impor ini</button></div></div>';
          MR.Router.segarkanDiam();
          App.saatData();
        });
      }).catch(function (er) { p.gagal(); MR.UI.galat(er, 'Impor terhenti'); Data.sinkron({ diam: true }).then(function () { MR.Router.segarkanDiam(); }); });
      void btn;
    });
  }
  function batalImpor(id) {
    var im = DB.t.Impor.get(id);
    MR.UI.konfirmasi({ judul: 'Batalkan impor?', pesan: 'Semua perubahan dari ' + (im ? im.berkas : 'impor ini') + ' ditarik kembali: profil baru dihapus (atau diarsipkan bila sudah dipakai), peserta dikeluarkan, nilai lama dikembalikan.', ok: 'Batalkan impor', bahaya: true }).then(function (ya) {
      if (!ya) return;
      MR.UI.kerja(null, function () { return API.panggil('impor.batal', { imporId: id }, { batas: 300000 }); }).then(function (r) {
        var l = r.laporan;
        return Data.sinkron({ diam: true }).then(function () {
          MR.UI.toast(l.dihapus + ' profil dihapus, ' + l.diarsipkan + ' diarsipkan, ' + l.peserta + ' peserta ditarik, ' + l.dipulihkan + ' nilai dipulihkan.' + (l.dilewati ? ' ' + l.dilewati + ' nilai dilewati karena sudah diubah orang lain.' : ''), 'ok', { judul: 'Impor dibatalkan', durasi: 8000 });
          if (S && S.tahap === 4) S = null;
          MR.Router.muatUlang(); App.saatData();
        });
      }).catch(function () { });
    });
  }
})(window, document);
