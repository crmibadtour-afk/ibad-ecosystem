/* =====================================================================
 * hal-hadir-lama.js — v2.4.0
 * 1) Impor Kehadiran Lama (#/majelis/impor): Excel absensi event sebelum aplikasi
 *    dipakai. Satu sheet = satu event; banyak berkas sekaligus. Langkah: unggah →
 *    periksa event → cocokkan nama → ringkasan → masukkan. Tidak ada yang tersimpan
 *    sebelum langkah terakhir, dan hasilnya bisa dibatalkan utuh.
 * 2) Poin per Event (#/poin/event): atur poin hadir satu atau banyak event sekaligus.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;
  var S = null, HURUF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var JENIS = [['RUTIN', 'Rutin'], ['INSIDENTAL', 'Insidental'], ['EVENT', 'Event']];
  function acak() { var a = new Uint8Array(12), s = ''; W.crypto.getRandomValues(a); a.forEach(function (x) { s += HURUF[x % 32]; }); return s; }
  function jamSah(v) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(v); }
  function opsi(l, v) { return l.map(function (x) { return '<option value="' + e(x[0]) + '"' + (String(x[0]) === String(v) ? ' selected' : '') + '>' + e(x[1]) + '</option>'; }).join(''); }

  /* ================= membaca Excel ================= */
  var POLA_KOL = { hadir: /^(KE)?HADIR(AN)?( TIDAK HADIR)?$|^STATUS( KEHADIRAN| HADIR)?$|^(ABSEN|ABSENSI|PRESENSI)$/, kode: /^(KODE|ID|NO|NOMOR)( KARTU)? (ANGGOTA|MEMBER|SHAHIB|ITI)$|^KODE$|^KODE ITI$/, kota: /DOMISILI|^ASAL|KECAMATAN|KABUPATEN|^KOTA|^ALAMAT|DAERAH/ };
  var TIDAK = /^(TIDAK|TDK|TAK|ABSEN|ALPA|ALPHA|ALFA|IZIN|IJIN|SAKIT|BATAL|NO|N|0|-|X TIDAK)/;
  /* tanggal di dalam kalimat bebas → { t: 'YYYY-MM-DD', tebak: tahunnya ditebak } */
  function cariTanggal(teks) {
    var x = String(teks || ''), m, r, hari = B.hariIni();
    r = /(\d{1,2})[\s\-\/.]+([A-Za-z]{3,9})[\s\-\/.,']+(\d{4}|\d{2})(?!\d)/g; while ((m = r.exec(x))) { var t = B.parseTanggal(m[1] + ' ' + m[2] + ' ' + m[3]); if (t) return { t: t }; }
    if ((m = x.match(/(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/)) && (t = B.parseTanggal(m[0]))) return { t: t };
    if ((m = x.match(/(?:^|\D)(\d{1,2}[-\/.]\d{1,2}[-\/.](?:\d{4}|\d{2}))(?!\d)/)) && (t = B.parseTanggal(m[1]))) return { t: t };
    r = /(\d{1,2})[\s\-]+([A-Za-z]{3,9})/g;
    while ((m = r.exec(x))) { t = B.parseTanggal(m[1] + ' ' + m[2] + ' ' + hari.slice(0, 4)); if (t) { if (t > hari) t = B.parseTanggal(m[1] + ' ' + m[2] + ' ' + (+hari.slice(0, 4) - 1)); return { t: t, tebak: true }; } }
    return null;
  }
  function bersihJudul(v) {
    var t = String(v || '').replace(/\.(xlsx|xlsm|xls|csv)$/i, '').replace(/[_]+/g, ' ')
      .replace(/^\s*(daftar|data|rekap)?\s*(ke)?hadir(an)?\s*(peserta|jamaah)?\b|^\s*(daftar\s*)?(absensi|absen|presensi)\s*(peserta|jamaah)?\b/i, ' ')
      .replace(/(ahad|minggu|senin|selasa|rabu|kamis|jum.?at|sabtu)?\s*,?\s*\d{1,2}[\s\-\/.]+([A-Za-z]{3,9}|\d{1,2})([\s\-\/.,']+(\d{4}|\d{2}))?(?!\d)/ig, function (m) { return cariTanggal(m) ? ' ' : m; })
      .replace(/\b(tanggal|tgl)\b\s*:?/ig, ' ').replace(/\s+/g, ' ').replace(/^[\s\-–·:,.()]+|[\s\-–·:,.(]+$/g, '');
    return t === t.toUpperCase() ? B.judul(t) : t;
  }
  /* judul yang isinya hanya kata umum (absen, sheet, nama bulan, angka) tidak dipakai sebagai nama event */
  function umum(v) { return !B.normTeks(v).split(' ').some(function (w) { return w && !/^(\d+|sheet|lembar|book|file|copy|salinan|final|fix|absen|absensi|presensi|daftar|data|rekap|hadir|kehadiran|peserta|jamaah|lama|baru|tahun|bulan|event|acara|taklim|talim|majelis|kajian|jan(uari)?|feb(ruari)?|mar(et)?|apr(il)?|mei|jun(i)?|jul(i)?|agu(stus)?|sep(tember)?|okt(ober)?|nov(ember)?|des(ember)?)\d*$/i.test(w); }); }
  function bacaBerkas(file) {
    if (!/\.(xlsx|xls|xlsm|csv)$/i.test(file.name)) return Promise.reject(new Error(file.name + ': format harus .xlsx, .xls, .xlsm, atau .csv.'));
    if (file.size > 15 * 1024 * 1024) return Promise.reject(new Error(file.name + ' terlalu besar (maks. 15 MB).'));
    return Promise.all([U.muatXlsx(), file.arrayBuffer()]).then(function (h) {
      var X = h[0], wb = X.read(h[1], { type: 'array', cellDates: false, raw: false, codepage: 1252 });
      return wb.SheetNames.map(function (n) { return susunEvent(file.name, n, X.utils.sheet_to_json(wb.Sheets[n], { header: 1, raw: true, defval: '', blankrows: false })); }).filter(Boolean);
    });
  }
  function susunEvent(berkas, sheet, aoa) {
    if (!aoa.length) return null;
    var teks = aoa.map(function (r) { return r.map(function (c) { return String(c == null ? '' : c).trim(); }); }), hb = B.cariBarisJudul(teks, {});
    if (hb < 0 || !teks[hb].some(function (c) { return B.tebakKolom(c, {}) === 'nama'; })) { hb = -1; for (var i = 0; i < Math.min(25, teks.length); i++) if (teks[i].some(function (c) { return B.normJudul(c).length < 26 && B.tebakKolom(c, {}) === 'nama'; })) { hb = i; break; } }
    var lebar = teks.reduce(function (n, r) { return Math.max(n, r.length); }, 0), judul = hb > -1 ? teks[hb] : [], atas = hb > -1 ? aoa.slice(0, hb) : [];
    var ev = { id: S.no++, berkas: berkas, sheet: sheet, data: teks.slice(hb + 1), judul: [], kol: { nama: '', hp: '', kota: '', kode: '', hadir: '' }, pakai: true, jenis: 'RUTIN', lokasi: '', narasumber: '', kategori: '', tujuan: '', mode: '', poin: '' };
    for (var c = 0; c < lebar; c++) {
      var j = B.normJudul(judul[c] || ''), f = B.tebakKolom(judul[c] || '', {}); ev.judul.push(judul[c] || 'Kolom ' + (c + 1)); if (!j) continue;
      if (POLA_KOL.kode.test(j)) { if (ev.kol.kode === '') ev.kol.kode = c; } else if (POLA_KOL.hadir.test(j)) { if (ev.kol.hadir === '' && ev.data.some(function (r) { return r[c]; })) ev.kol.hadir = c; }
      else if (f === 'nama') { if (ev.kol.nama === '') ev.kol.nama = c; } else if (f === 'hp') { if (ev.kol.hp === '') ev.kol.hp = c; } else if (POLA_KOL.kota.test(j) || f === 'kabupaten') { if (ev.kol.kota === '' || /DOMISILI/.test(j)) ev.kol.kota = c; }
    }
    if (hb < 0) {                                                             /* tanpa baris judul: kolom yang isinya paling mirip nama & nomor HP */
      var nilai = []; for (c = 0; c < lebar; c++) { var isi = ev.data.map(function (r) { return r[c] || ''; }).filter(Boolean); nilai.push({ c: c, nm: isi.filter(function (x) { return /^[A-Za-z.,'’ ()-]{3,}$/.test(x); }).length, hp: isi.filter(function (x) { return B.hpValid(x); }).length }); }
      var a = nilai.slice().sort(function (x, y) { return y.nm - x.nm || x.c - y.c; })[0], b = nilai.slice().sort(function (x, y) { return y.hp - x.hp; })[0]; if (a && a.nm) ev.kol.nama = a.c; if (b && b.hp) ev.kol.hp = b.c;
    }
    /* kolom keterangan yang isinya Hadir/Izin/Sakit dibaca sebagai tanda hadir */
    if (ev.kol.hadir === '') judul.forEach(function (x, k) { if (ev.kol.hadir !== '' || B.tebakKolom(x, {}) !== 'keterangan') return; var v = ev.data.map(function (r) { return r[k]; }).filter(Boolean); if (v.length && v.filter(function (y) { return /^(hadir|tidak hadir|izin|ijin|sakit|alpa|alpha)$/i.test(y); }).length / v.length > 0.6) ev.kol.hadir = k; });
    var baris = atas.map(function (r) { return r.map(function (x) { return typeof x === 'number' && x > 40000 && x < 60000 ? B.fmtTanggal(B.parseTanggal(x)) : String(x == null ? '' : x).trim(); }).filter(Boolean).join(' '); }).filter(Boolean);
    var tg = cariTanggal(baris.join(' | ')) || cariTanggal(sheet) || cariTanggal(berkas); ev.tanggal = tg ? tg.t : ''; ev.tebak = !!(tg && tg.tebak);
    var nm = baris.map(bersihJudul).filter(function (x) { return x.length > 2; }), utama = nm.filter(function (x) { return /majelis|taklim|kajian|pengajian|tabligh|event|milad/i.test(x); })[0] || nm[0] || '';
    /* tanpa judul di atas tabel: nama sheet, lalu nama berkas; bila tidak bermakna, nama umum yang bisa diubah admin */
    if (!utama || umum(utama)) utama = [sheet, berkas].map(bersihJudul).filter(function (x) { return x.length > 2 && !umum(x); })[0] || 'Majelis Taklim';
    ev.nama = utama.slice(0, 120);
    /* sheet tanpa judul kolom dan tanpa tanggal biasanya bukan daftar hadir (rekap, catatan): dimatikan dulu, bisa dinyalakan */
    if (/^(rekap|rekapitulasi|total|ringkasan|grafik)\b/i.test(sheet) || (hb < 0 && !ev.tanggal)) ev.pakai = false;
    var akhir = Array.from(DB.t.Agenda.values()).sort(function (x, y) { return x.waktu < y.waktu ? 1 : -1; })[0]; ev.jam = akhir ? String(akhir.waktu).slice(11, 16) : '07:00'; if (!jamSah(ev.jam)) ev.jam = '07:00';
    var jm = baris.join(' ').match(/(?:pukul|jam|waktu)\s*:?\s*(\d{1,2})[.:](\d{2})/i); if (jm && jamSah(('0' + jm[1]).slice(-2) + ':' + jm[2])) ev.jam = ('0' + jm[1]).slice(-2) + ':' + jm[2];
    ev.tujuan = tebakTujuan(ev); hitungBaris(ev);
    return ev.data.some(function (r) { return r.some(Boolean); }) ? ev : null;
  }
  /* domisili dua orang jelas berbeda: sama-sama diisi dan tidak ada kata yang sama */
  function kataKota(v) { return B.normTeks(v).toUpperCase().split(' ').filter(function (w) { return w.length > 2 && !/^(DESA|DUSUN|KEC|KECAMATAN|KAB|KABUPATEN|KOTA|JALAN|PERUM|BLOK)$/.test(w); }); }
  function kotaBeda(a, b) { var x = kataKota(a), y = kataKota(b); return x.length > 0 && y.length > 0 && !x.some(function (w) { return y.indexOf(w) > -1; }); }
  function samaTanggal(t) { return t ? Array.from(DB.t.Agenda.values()).filter(function (a) { return a.tanggal === t && a.status !== 'BATAL'; }) : []; }
  function tebakTujuan(ev) { var l = samaTanggal(ev.tanggal); return l.length === 1 ? l[0].id : ''; }
  /* baris orang yang hadir di satu event */
  function hitungBaris(ev) {
    var k = ev.kol, ada = {}; ev.orang = []; ev.tidak = 0; ev.ganda = 0; if (k.nama === '') return;
    ev.data.forEach(function (r) {
      var n = String(r[k.nama] || '').replace(/\s+/g, ' ').trim(); if (B.normNama(n).replace(/[^A-Z]/g, '').length < 2 || /^(total|jumlah|nama|mengetahui|catatan)\b/i.test(n)) return;
      if (k.hadir !== '') { var h = String(r[k.hadir] || '').trim().toUpperCase(); if (!h || TIDAK.test(h)) { ev.tidak++; return; } }
      var o = { nama: n, hp: k.hp !== '' && B.hpValid(r[k.hp]) ? B.normHp(r[k.hp]) : '', kota: k.kota !== '' ? String(r[k.kota] || '').trim() : '', kode: k.kode !== '' ? String(r[k.kode] || '').trim() : '' };
      /* nama sama di satu event = tertulis dua kali, kecuali nomor HP atau domisilinya jelas berbeda */
      var t = B.normPeserta(n) + '|' + o.hp, l = ada[t] || (ada[t] = []); if (l.some(function (y) { return !kotaBeda(y.kota, o.kota); })) { ev.ganda++; return; } l.push(o); ev.orang.push(o);
    });
  }
  function dipakai() { return S.ev.filter(function (x) { return x.pakai; }); }

  /* ================= menyatukan & mencocokkan orang ================= */
  function susunOrang() {
    var per = {}, daftar = [];
    dipakai().forEach(function (ev) {
      ev.orang.forEach(function (o) {
        var n = B.normPeserta(o.nama), l = per[n] || (per[n] = []), x = null;
        /* orang yang sama di event lain: nomor HP dulu, lalu nama (domisili yang cocok didahulukan) */
        var bisa = l.filter(function (y) { return y.ev.indexOf(ev.id) < 0 && !(o.hp && y.hp && o.hp !== y.hp); });
        x = (o.hp && bisa.filter(function (y) { return y.hp === o.hp; })[0]) || bisa.filter(function (y) { return !kotaBeda(y.kota, o.kota); })[0] || bisa[0];
        if (!x) { x = { nama: o.nama, hp: '', kota: '', kotaLain: [], kode: '', ev: [], n: n }; l.push(x); daftar.push(x); }
        if (o.kota && kotaBeda(x.kota, o.kota) && x.kotaLain.indexOf(o.kota) < 0) x.kotaLain.push(o.kota);
        x.hp = x.hp || o.hp; x.kota = x.kota || o.kota; x.kode = x.kode || o.kode; if (o.nama.length > x.nama.length) x.nama = o.nama; if (x.ev.indexOf(ev.id) < 0) x.ev.push(ev.id);
      });
    });
    var pakaiK = {}; daftar.forEach(function (x) { x.k = x.n + '|' + x.hp; if (pakaiK[x.k]) x.k += '|' + B.normTeks(x.kota); pakaiK[x.k] = 1; });
    /* indeks data yang ada (sekali jalan) */
    var hp = {}, nama = {}, kata = {}, kode = {};
    DB.t.Profil.forEach(function (p) {
      if (p.arsip === 'YA') return; var n = B.normPeserta(p.nama), h = B.normHp(p.hp); if (h) (hp[h] = hp[h] || []).push(p); if (!n) return; (nama[n] = nama[n] || []).push(p); kode[p.id] = p;
      n.split(' ').forEach(function (w) { if (w.length > 2 && w !== 'MUHAMMAD') (kata[w] = kata[w] || []).push(p); });
    });
    DB.t.Anggota.forEach(function (a) { var p = DB.t.Profil.get(a.profilId); if (p && p.arsip !== 'YA') [a.kode, a.kodeIti].concat(String(a.kodeLama || '').split(',')).forEach(function (x) { if (x) kode[String(x).toUpperCase()] = p; }); });
    daftar.forEach(function (x) {
      var bk = x.kode && B.bacaKode(x.kode), pk = bk && kode[bk.kode], n = B.normPeserta(x.nama), calon = [];
      if (pk) { x.st = 'COCOK'; x.pid = pk.id; x.dari = 'kode anggota'; return; }
      var sh = x.hp ? hp[x.hp] || [] : [], sn = nama[n] || [], tepat = sh.filter(function (p) { return B.miripNama(p.nama, x.nama) >= 0.6; }).sort(function (a, b) { return B.miripNama(b.nama, x.nama) - B.miripNama(a.nama, x.nama); });
      if (tepat.length) { x.st = 'COCOK'; x.pid = tepat[0].id; x.dari = 'nomor HP'; return; }
      if (sn.length === 1 && per[n].length === 1 && !(x.hp && B.normHp(sn[0].hp) && B.normHp(sn[0].hp) !== x.hp)) { x.st = 'COCOK'; x.pid = sn[0].id; x.dari = 'nama'; return; }
      var lihat = {}; sn.concat(sh).forEach(function (p) { if (!lihat[p.id]) { lihat[p.id] = 1; calon.push([2, p]); } });
      n.split(' ').forEach(function (w) { (kata[w] || []).forEach(function (p) { if (lihat[p.id]) return; lihat[p.id] = 1; var s = B.miripNama(p.nama, x.nama); if (s >= 0.78) calon.push([s, p]); }); });
      x.calon = calon.sort(function (a, b) { return b[0] - a[0]; }).slice(0, 5).map(function (c) { return c[1].id; }); x.st = x.calon.length ? 'PILIH' : 'BARU'; x.pid = '';
    });
    /* salah ketik antar sheet: nama baru yang mirip nama lain di Excel yang sama ditanyakan dulu */
    var kataX = {}; daftar.forEach(function (x) {
      var w = x.n.split(' ').filter(function (y) { return y.length > 2 && y !== 'MUHAMMAD'; });
      if (x.st === 'BARU') { var lihat = {}, baik = null, skor = 0; w.concat(x.n.slice(0, 4)).forEach(function (y) { (kataX[y] || []).forEach(function (z) { if (lihat[z.k]) return; lihat[z.k] = 1; if ((x.hp && z.hp && x.hp !== z.hp) || x.ev.some(function (i) { return z.ev.indexOf(i) > -1; })) return; var s = B.miripNama(z.nama, x.nama); if (s >= 0.85 && s > skor) { skor = s; baik = z; } }); }); if (baik) { x.st = 'PILIH'; x.sama = baik; x.calon = []; } }
      w.concat(x.n.slice(0, 4)).forEach(function (y) { (kataX[y] = kataX[y] || []).push(x); });
    });
    S.orang = daftar.sort(function (a, b) { return a.nama.toUpperCase() < b.nama.toUpperCase() ? -1 : 1; });
  }
  /* keputusan akhir: id profil, 'BARU', 'LEWAT', 'SAMA' (orang yang sama dengan x.sama di Excel ini), atau '' (belum dipilih) */
  function hasil(x) { return S.putusan[x.k] || (x.st === 'COCOK' ? x.pid : x.st === 'BARU' ? 'BARU' : ''); }
  /* orang sebenarnya setelah 'SAMA' diikuti; x.sama selalu orang yang lebih dulu, jadi tidak berputar */
  function asli(x) { while (hasil(x) === 'SAMA') x = x.sama; return x; }
  function kelompok(x) { var h = hasil(x); return !h ? 'PILIH' : h === 'BARU' ? 'BARU' : h === 'LEWAT' ? 'LEWAT' : 'COCOK'; }

  /* ================= tampilan ================= */
  function langkah(n) { return Bar.html('langkah-hadir-lama', 'langkah-wizard', ['Unggah', 'Periksa event', 'Cocokkan nama', 'Ringkasan'].map(function (l, i) { return '<span class="' + (i + 1 === n ? 'aktif' : i + 1 < n ? 'lewat' : '') + '">' + (i + 1) + '. ' + l + '</span>'; }).join(''), { atr: 'role="group" aria-label="Langkah impor"' }); }
  function riwayat() {
    var l = Array.from(DB.t.Impor.values()).filter(function (x) { return x.jenis === 'KEHADIRAN'; }).sort(function (a, b) { return String(a.dibuat) < String(b.dibuat) ? 1 : -1; });
    return !l.length ? '' : '<h3 style="margin:26px 0 10px">Riwayat impor kehadiran</h3>' + l.map(function (im) {
      var r = {}; try { r = JSON.parse(im.ringkasan || '{}'); } catch (x) { } var st = im.status === 'SELESAI' ? ['Selesai', 'lengkap'] : im.status === 'DIBATALKAN' ? ['Dibatalkan', 'kurang'] : ['Belum selesai', 'cek'];
      return '<div class="kd" style="cursor:default"><div class="baris renggang"><b class="kd-nama" style="white-space:normal">' + e(im.berkas) + '</b><span class="status ' + st[1] + '">' + st[0] + '</span></div><div class="kd-sub">' + e(U.waktu(im.dibuat)) + ' · ' + e((DB.t.Pengguna.get(im.oleh) || {}).nama || im.oleh) + '</div>' +
        (r.hadir != null ? '<div class="teks-kecil redup" style="margin-top:6px">' + U.angka(r.event) + ' event · ' + U.angka(r.hadir) + ' kehadiran · ' + U.angka(r.orangBaru) + ' peserta baru · ' + U.angka((+r.poin || 0) + (+r.tertahan || 0)) + ' poin</div>' : '') +
        (im.status === 'DIBATALKAN' ? '<div class="teks-kecil redup" style="margin-top:6px">Dibatalkan ' + e(im.dibatalkan) + '</div>' : '<div class="kd-bawah"><span class="kanan"><button type="button" class="btn kecil bahaya" data-a="batalkan" data-id="' + e(im.id) + '">' + ikon('rotate-ccw', 'kecil') + 'Batalkan impor</button></span></div>') + '</div>';
    }).join('');
  }
  function tahap1() {
    return langkah(1) + '<div class="zona-unggah" data-zona><span class="bulat-ikon">' + ikon('file-up', 'besar') + '</span><h3>Pilih Excel absensi event lama</h3><p class="redup" style="margin:6px 0 14px">Satu sheet = satu event. Boleh memilih banyak berkas sekaligus. Yang wajib hanya kolom nama; domisili dan nomor HP membantu mencocokkan orang.</p>' +
      '<div class="baris bungkus" style="justify-content:center"><button type="button" class="btn primer" data-a="pilih">' + ikon('upload') + 'Pilih berkas</button><button type="button" class="btn" data-a="contoh">' + ikon('download') + 'Unduh contoh Excel</button></div></div>' +
      '<div class="pemberitahuan" style="margin-top:16px">' + ikon('info') + '<div>Nama event dan tanggal dibaca dari judul sheet dan bisa Anda ubah. Tidak ada yang tersimpan sebelum Anda menekan <b>Masukkan data</b> di langkah terakhir, dan impor bisa dibatalkan.</div></div>' + riwayat();
  }
  function kartuEvent(ev) {
    var l = samaTanggal(ev.tanggal), baru = !ev.tujuan, kol = [['', '— Tidak ada —']].concat(ev.judul.map(function (j, c) { return [c, j]; }));
    var isian = function (k, label, html, lb) { return '<div class="fld ' + (lb || 'l2') + '" data-k="' + k + '"><label>' + label + '</label>' + html + '<span class="galat"></span></div>'; }, inp = function (k, tipe, ph) { return '<input class="inp" data-ev="' + ev.id + '" data-f="' + k + '" type="' + (tipe || 'text') + '" value="' + e(ev[k]) + '"' + (ph ? ' placeholder="' + e(ph) + '"' : '') + (tipe === 'date' ? ' max="' + B.hariIni() + '"' : '') + ' aria-label="' + e(k) + '">'; };
    return '<section class="hl-event' + (ev.pakai ? '' : ' lewat') + '" data-kartu="' + ev.id + '"><div class="hl-kepala"><label class="saklar" title="Ikut diimpor"><input type="checkbox" data-ev="' + ev.id + '" data-f="pakai"' + (ev.pakai ? ' checked' : '') + ' aria-label="Ikut diimpor"><i></i></label><div class="tumbuh"><b>' + e(ev.sheet) + '</b><small>' + e(ev.berkas) + '</small></div><span class="chip isi">' + U.angka(ev.orang.length) + ' hadir</span></div>' +
      (!ev.pakai ? '' : '<form class="form" novalidate onsubmit="return false">' + (l.length ? isian('tujuan', 'Masukkan ke', '<select class="inp" data-ev="' + ev.id + '" data-f="tujuan">' + opsi([['', 'Event baru']].concat(l.map(function (a) { return [a.id, 'Agenda yang sudah ada: ' + a.nama]; })), ev.tujuan) + '</select>', '') : '') +
        (baru ? isian('nama', 'Nama event <span class="wajib">*</span>', inp('nama', '', 'Majelis Taklim Bulanan Ke-1'), '') : '') +
        isian('tanggal', 'Tanggal <span class="wajib">*</span>' + (ev.tebak ? ' <span class="status cek">tahun ditebak, mohon cek</span>' : ''), inp('tanggal', 'date')) +
        (baru ? isian('jam', 'Jam mulai', inp('jam', '', '07:00')) + isian('jenis', 'Jenis', '<select class="inp" data-ev="' + ev.id + '" data-f="jenis">' + opsi(JENIS, ev.jenis) + '</select>') +
          isian('lokasi', 'Lokasi', inp('lokasi', '', 'Opsional')) + isian('narasumber', 'Narasumber', inp('narasumber', '', 'Opsional')) + isian('kategori', 'Kategori', inp('kategori', '', 'Opsional')) +
          isian('mode', 'Poin hadir', '<select class="inp" data-ev="' + ev.id + '" data-f="mode">' + opsi([['', 'Ikut aturan (' + Majelis.aturanPoin().hadir + ' poin)'], ['SENDIRI', 'Jumlah sendiri'], ['TANPA', 'Tanpa poin']], ev.mode) + '</select>') + (ev.mode === 'SENDIRI' ? isian('poin', 'Poin per orang <span class="wajib">*</span>', inp('poin', 'number', '10')) : '') : '') +
        '</form><details class="form-lipat" style="margin-top:12px"' + (ev.kol.nama === '' ? ' open' : '') + '><summary class="form-bagian">' + ikon('columns-2', 'kecil') + '<span>Kolom yang dibaca</span><small>' + (ev.kol.nama === '' ? 'kolom nama belum dipilih' : 'nama: ' + e(ev.judul[ev.kol.nama])) + '</small>' + ikon('chevron-down', 'kecil') + '</summary><div class="form-dalam">' +
        [['nama', 'Nama'], ['hp', 'Nomor HP'], ['kota', 'Domisili'], ['kode', 'Kode anggota'], ['hadir', 'Tanda hadir']].map(function (x) { return isian('kol_' + x[0], x[1], '<select class="inp" data-ev="' + ev.id + '" data-kol="' + x[0] + '">' + opsi(kol, ev.kol[x[0]]) + '</select>'); }).join('') + '</div></details>' +
        '<p class="hl-contoh" style="margin-top:10px">' + (ev.orang.length ? 'Contoh: ' + e(ev.orang.slice(0, 3).map(function (o) { return o.nama + (o.kota ? ' (' + o.kota + ')' : ''); }).join(', ')) + (ev.orang.length > 3 ? ', …' : '') : 'Belum ada nama yang terbaca. Pilih kolom nama di atas.') + (ev.tidak ? ' · ' + ev.tidak + ' baris bertanda tidak hadir dilewati' : '') + (ev.ganda ? ' · ' + ev.ganda + ' nama ganda digabung' : '') + '</p>') + '</section>';
  }
  function tahap2() {
    var n = dipakai().length;
    return langkah(2) + '<div class="baris bungkus" style="margin:12px 0"><button type="button" class="btn kecil" data-a="tambah">' + ikon('plus', 'kecil') + 'Tambah berkas</button><button type="button" class="btn kecil" data-a="ulang">Mulai ulang</button></div>' + (S.ev.length > 1 ? '<div class="hl-samakan"><label>Lokasi untuk semua<input class="inp" data-sm="lokasi" placeholder="Biarkan kosong bila berbeda"></label><label>Jam mulai<input class="inp" data-sm="jam" placeholder="07:00"></label><label>Jenis<select class="inp" data-sm="jenis"><option value="">Tetap</option>' + opsi(JENIS) + '</select></label><label>Poin hadir<select class="inp" data-sm="mode"><option value="-">Tetap</option>' + opsi([['', 'Ikut aturan (' + Majelis.aturanPoin().hadir + ')'], ['SENDIRI', 'Jumlah sendiri'], ['TANPA', 'Tanpa poin']], '-') + '</select></label><label>Jumlah poin<input class="inp" type="number" min="0" data-sm="poin" placeholder="Bila jumlah sendiri"></label><button type="button" class="btn" data-a="samakan">Terapkan ke semua</button></div>' : '') +
      S.ev.map(kartuEvent).join('') + '<div class="hl-kaki"><span class="tumbuh redup teks-kecil">' + n + ' event · ' + U.angka(dipakai().reduce(function (s, x) { return s + x.orang.length; }, 0)) + ' kehadiran</span><button type="button" class="btn primer" data-a="ke3">Lanjut: cocokkan nama</button></div>';
  }
  function namaCalon(id) { var p = DB.t.Profil.get(id) || {}, a = Data.T().agt.get(id); return U.nm(p) + ' · ' + [a && a.status === 'AKTIF' ? B.kodeAnggota(a) : id, p.kabupaten, p.hp ? B.fmtHp(p.hp) : ''].filter(Boolean).join(' · '); }
  function barisOrang(x) {
    var h = hasil(x), pil = [['', '— Pilih —']].concat(x.sama ? [['SAMA', 'Sama dengan ' + x.sama.nama + ' (di Excel ini)']] : []).concat((x.calon || (x.pid ? [x.pid] : [])).map(function (i) { return [i, namaCalon(i)]; })); if (h && !/^(BARU|LEWAT|SAMA)$/.test(h) && !pil.some(function (p) { return p[0] === h; })) pil.push([h, namaCalon(h)]);
    pil = pil.concat([['BARU', '+ Peserta baru'], ['CARI', 'Cari di data…'], ['LEWAT', 'Lewati, jangan diimpor']]);
    return '<div class="hl-orang"><div class="tumbuh"><b>' + e(x.nama) + '</b><small>' + e([[x.kota].concat(x.kotaLain).filter(Boolean).slice(0, 3).join(' / '), x.hp ? B.fmtHp(x.hp) : '', x.ev.length + ' event'].filter(Boolean).join(' · ')) + (kelompok(x) === 'COCOK' && x.dari && !S.putusan[x.k] ? ' · cocok dari ' + x.dari : '') + '</small></div><select class="inp" data-orang="' + e(x.k) + '" aria-label="Cocokkan ' + e(x.nama) + '">' + opsi(pil, h) + '</select></div>';
  }
  var KEL = [['PILIH', 'Perlu dipilih'], ['BARU', 'Peserta baru'], ['COCOK', 'Sudah ada'], ['LEWAT', 'Dilewati']];
  function tahap3() {
    var n = { PILIH: 0, BARU: 0, COCOK: 0, LEWAT: 0 }; S.orang.forEach(function (x) { n[kelompok(x)]++; });
    if (!S.kel || !n[S.kel]) S.kel = n.PILIH ? 'PILIH' : n.BARU ? 'BARU' : 'COCOK';
    var q = B.normTeks(S.q || ''), l = S.orang.filter(function (x) { return kelompok(x) === S.kel && (!q || B.normTeks(x.nama + ' ' + x.kota).indexOf(q) > -1); }), batas = S.batas || 100;
    return langkah(3) + '<p class="redup" style="margin:4px 0 12px">' + ({ PILIH: 'Nama-nama ini mirip dengan orang lain. Pilih orangnya, atau tandai sebagai peserta baru.', BARU: 'Belum ada di data. Akan dibuatkan data jamaah berlabel Taklim.', COCOK: 'Sudah dikenali dari kode, nomor HP, atau nama yang sama persis.', LEWAT: 'Tidak ikut diimpor.' })[S.kel] + '</p>' +
      Bar.html('kelompok-hadir-lama', 'seg', KEL.filter(function (k) { return n[k[0]] || k[0] === 'PILIH'; }).map(function (k) { return '<button type="button" data-a="kel" data-v="' + k[0] + '" class="' + (S.kel === k[0] ? 'aktif' : '') + '">' + k[1] + ' <span class="angka-kecil">' + U.angka(n[k[0]]) + '</span></button>'; }).join(''), { atr: 'role="group" aria-label="Kelompok peserta"' }) +
      '<div class="baris bungkus" style="margin:12px 0"><div class="cari tumbuh" style="flex:1 1 220px"><span>' + ikon('search') + '</span><input type="search" data-f="q" placeholder="Cari nama" value="' + e(S.q || '') + '"></div>' + (S.kel === 'PILIH' && n.PILIH ? '<button type="button" class="btn" data-a="semua" data-v="ATAS">Pakai yang paling mirip</button><button type="button" class="btn" data-a="semua" data-v="BARU">Semua peserta baru</button>' : '') + '</div>' +
      '<div class="ki" style="padding:4px 16px">' + (l.length ? l.slice(0, batas).map(barisOrang).join('') + (l.length > batas ? '<button type="button" class="btn lebar-penuh" style="margin:10px 0" data-a="lagi">Tampilkan 100 lagi (dari ' + l.length + ')</button>' : '') : U.kosong('circle-check', S.kel === 'PILIH' ? 'Semua nama sudah jelas' : 'Kosong', '')) + '</div>' +
      '<div class="hl-kaki"><span class="tumbuh redup teks-kecil">' + U.angka(S.orang.length) + ' orang berbeda' + (n.PILIH ? ' · <b>' + n.PILIH + ' belum dipilih</b>' : '') + '</span><button type="button" class="btn" data-a="ke2">' + ikon('arrow-left') + 'Kembali</button><button type="button" class="btn primer" data-a="ke4"' + (n.PILIH ? ' disabled' : '') + '>Lanjut: ringkasan</button></div>';
  }
  /* perkiraan sebelum dikirim; angka akhirnya dihitung server dengan aturan yang sama */
  function rencana() {
    var at = Majelis.aturanPoin(), T = Data.T(), out = { ev: [], hadir: 0, baru: 0, aktif: 0, tertahan: 0, sudah: 0, orang: 0 }, orang = {};
    dipakai().forEach(function (ev) {
      var ag = ev.tujuan ? DB.t.Agenda.get(ev.tujuan) : null, khusus = ag ? (String(ag.poinHadir == null ? '' : ag.poinHadir) === '' ? null : +ag.poinHadir) : ev.mode === 'SENDIRI' ? +ev.poin || 0 : ev.mode === 'TANPA' ? 0 : null, sudah = {}, r = { ev: ev, ag: ag, n: 0, baru: 0, aktif: 0, tertahan: 0, sudah: 0, per: khusus, ids: {}, orangBaru: [] };
      if (ag) (Data.L().hadir.get(ag.id) || []).forEach(function (k) { if (k.status !== 'BATAL') sudah[k.profilId] = 1; });
      S.orang.forEach(function (x) {
        if (x.ev.indexOf(ev.id) < 0) return; x = asli(x); var h = hasil(x); if (h === 'LEWAT' || !h) return; var kunci = h === 'BARU' ? '+' + x.k : h; if (r.ids[kunci]) return; r.ids[kunci] = 1;
        if (sudah[h]) { r.sudah++; return; } r.n++; orang[kunci] = 1; if (h === 'BARU') r.baru++;
        var i = h === 'BARU' ? null : T.info.get(h), a = i && i.anggota, boleh = !i || a || ['TABURAH', 'DP', 'ALUMNI', 'TAKLIM'].some(function (y) { return i.label.indexOf(y) > -1; }); if (!boleh) return;
        var n = khusus === null ? Math.round(at.hadir * (a ? (+at.pengali[a.jenis] >= 0 ? +at.pengali[a.jenis] : 1) : 1)) : khusus; r[a && a.status === 'AKTIF' ? 'aktif' : 'tertahan'] += n;
      });
      out.ev.push(r); out.hadir += r.n; out.aktif += r.aktif; out.tertahan += r.tertahan; out.sudah += r.sudah;
    });
    out.orang = Object.keys(orang).length; out.baru = Object.keys(orang).filter(function (k) { return k.charAt(0) === '+'; }).length;
    return out;
  }
  function tahap4() {
    var r = rencana();
    return langkah(4) + '<div class="hl-angka" style="margin:12px 0 14px">' + MajelisLaporan.kpi([['Event', r.ev.length, U.angka(r.hadir) + ' kehadiran'], ['Peserta', U.angka(r.orang), U.angka(r.baru) + ' peserta baru'], ['Poin aktif', U.angka(r.aktif), 'langsung masuk saldo anggota'], ['Poin tertahan', U.angka(r.tertahan), 'cair saat menjadi anggota']]) + '</div>' +
      MajelisLaporan.tabel(['Event', 'Tanggal', 'Hadir', 'Baru', 'Poin / orang', 'Total poin'], r.ev.slice().sort(function (a, b) { return tgl(a) < tgl(b) ? -1 : 1; }).map(function (x) { return [['<b>' + e(x.ag ? x.ag.nama : x.ev.nama) + '</b>' + (x.ag ? ' <span class="chip redup">agenda yang sudah ada</span>' : '')], e(U.tgl(tgl(x))), x.n + (x.sudah ? ' <small class="redup">(+' + x.sudah + ' sudah tercatat)</small>' : ''), x.baru, x.per === null ? 'Aturan' : x.per ? U.angka(x.per) : 'Tanpa poin', '<b>' + U.angka(x.aktif + x.tertahan) + '</b>']; })) +
      '<div class="hl-kaki"><span class="tumbuh redup teks-kecil">Belum ada yang tersimpan.</span><button type="button" class="btn" data-a="ke3b">' + ikon('arrow-left') + 'Kembali</button><button type="button" class="btn primer" data-a="masukkan">' + ikon('check') + (S.terhenti ? 'Lanjutkan impor' : 'Masukkan data') + '</button></div>';
  }
  function tgl(x) { return x.ag ? x.ag.tanggal : x.ev.tanggal; }
  function selesaiHtml() {
    var r = S.akhir;
    return '<div class="segera-hadir" style="margin:10px auto"><span class="bulat-ikon">' + ikon('circle-check', 'besar') + '</span><h2>Impor selesai</h2><p>' + U.angka(r.event) + ' event, ' + U.angka(r.hadir) + ' kehadiran, dan ' + U.angka(r.orangBaru) + ' peserta baru tersimpan. Poin aktif ' + U.angka(r.poin) + ', tertahan ' + U.angka(r.tertahan) + '.' + (r.sudah ? ' ' + U.angka(r.sudah) + ' kehadiran dilewati karena sudah tercatat.' : '') + '</p>' +
      '<div class="baris bungkus" style="justify-content:center;margin-top:14px"><a class="btn primer" href="#/majelis/riwayat">Lihat event</a><a class="btn" href="#/poin/event">Atur poin per event</a><button type="button" class="btn" data-a="ulang">Impor lagi</button><button type="button" class="btn bahaya" data-a="batalkan" data-id="' + e(r.id) + '">' + ikon('rotate-ccw') + 'Batalkan impor ini</button></div></div>';
  }

  function halImpor(ctx) {
    if (!Sesi.op()) { ctx.el.innerHTML = U.kosong('lock', 'Khusus Operational', ''); return; }
    var t = !S || !S.ev.length ? 1 : S.tahap;
    ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Impor Kehadiran Lama</h1><p>Memasukkan absensi event taklim yang berjalan sebelum aplikasi ini dipakai, lengkap dengan poinnya.</p></div></div><section class="panel panel-rincian" style="margin:0">' + (S && S.akhir ? selesaiHtml() : t === 1 ? tahap1() : t === 2 ? tahap2() : t === 3 ? tahap3() : tahap4()) + '</section>';
    function muat(files) {
      files = Array.from(files || []); if (!files.length) return; if (!S || S.akhir) S = { no: 1, ev: [], putusan: {}, tahap: 2, kunci: acak(), berkas: [] };
      var to = MR.UI.toast('Membaca ' + files.length + ' berkas…', 'info', { durasi: 60000 });
      files.reduce(function (pr, f) { return pr.then(function () { return bacaBerkas(f).then(function (l) { S.ev = S.ev.concat(l); S.berkas.push(f.name); }, function (er) { MR.UI.galat(er, 'Berkas dilewati'); }); }); }, Promise.resolve()).then(function () {
        if (to) to.tutup(); if (S.ev.length > 60) { S.ev = S.ev.slice(0, 60); MR.UI.toast('Paling banyak 60 event sekali impor. Sisanya bisa diimpor berikutnya.', 'warn'); } S.ev.sort(function (a, b) { return (a.tanggal || '9') < (b.tanggal || '9') ? -1 : 1; }); S.tahap = 2; if (!S.ev.length) S = null; MR.Router.segarkanDiam();
      });
    }
    function pilih() { var i = D.createElement('input'); i.type = 'file'; i.multiple = true; i.accept = '.xlsx,.xls,.xlsm,.csv'; i.style.display = 'none'; i.setAttribute('data-pilih-berkas', '1'); D.querySelectorAll('input[data-pilih-berkas]').forEach(function (x) { x.remove(); }); D.body.appendChild(i); i.onchange = function () { var f = Array.from(i.files); i.remove(); muat(f); }; i.click(); }
    function kartu(ev) { var w = ctx.el.querySelector('[data-kartu="' + ev.id + '"]'), x = D.createElement('div'); x.innerHTML = kartuEvent(ev); if (w) w.replaceWith(x.firstChild); }
    ctx.aksi({
      pilih: pilih, tambah: pilih, contoh: contoh, ulang: function () { S = null; MR.Router.segarkanDiam(); }, batalkan: function (b) { batalkan(b.dataset.id); },
      samakan: function () {
        var v = {}; ctx.el.querySelectorAll('[data-sm]').forEach(function (i) { v[i.dataset.sm] = i.value.trim(); }); if (v.jam && !jamSah(v.jam)) { MR.UI.toast('Jam ditulis HH:MM, mis. 07:00.', 'warn'); return; } if (v.mode === 'SENDIRI' && v.poin === '') { MR.UI.toast('Isi jumlah poinnya.', 'warn'); return; }
        S.ev.forEach(function (ev) { if (v.lokasi) ev.lokasi = v.lokasi; if (v.jam) ev.jam = v.jam; if (v.jenis) ev.jenis = v.jenis; if (v.mode !== '-') { ev.mode = v.mode; if (v.mode === 'SENDIRI') ev.poin = v.poin; } }); MR.Router.segarkanDiam(); MR.UI.toast('Diterapkan ke semua event.', 'ok');
      },
      ke2: function () { S.tahap = 2; MR.Router.muatUlang(); }, ke3b: function () { S.tahap = 3; MR.Router.muatUlang(); },
      ke3: function () { if (!periksa(ctx)) return; susunOrang(); S.kel = ''; S.tahap = 3; MR.Router.muatUlang(); W.scrollTo(0, 0); },
      ke4: function () { S.tahap = 4; MR.Router.muatUlang(); W.scrollTo(0, 0); },
      kel: function (b) { S.kel = b.dataset.v; S.batas = 100; MR.Router.segarkanDiam(); }, lagi: function () { S.batas = (S.batas || 100) + 100; MR.Router.segarkanDiam(); },
      semua: function (b) { var n = 0; S.orang.forEach(function (x) { if (kelompok(x) === 'PILIH') { S.putusan[x.k] = b.dataset.v === 'BARU' ? 'BARU' : x.calon[0] || 'SAMA'; n++; } }); MR.UI.toast(n + ' nama ditandai. Masih bisa diubah satu per satu.', 'ok'); MR.Router.segarkanDiam(); },
      masukkan: function (b) { masukkan(b); }
    });
    ctx.on('change', '[data-ev][data-f]', function (el) {
      var ev = S.ev.filter(function (x) { return x.id === +el.dataset.ev; })[0], f = el.dataset.f; if (!ev) return; ev[f] = f === 'pakai' ? el.checked : el.value.trim(); if (f === 'jam') ev.jam = ev.jam.replace('.', ':').replace(/^(\d):/, '0$1:');
      if (f === 'tanggal') { ev.tebak = false; ev.tujuan = tebakTujuan(ev); } if (f === 'pakai' || f === 'tujuan' || f === 'mode' || f === 'tanggal') kartu(ev); else if (f === 'jam') el.value = ev.jam;
    });
    ctx.on('change', '[data-ev][data-kol]', function (el) { var ev = S.ev.filter(function (x) { return x.id === +el.dataset.ev; })[0]; if (!ev) return; ev.kol[el.dataset.kol] = el.value === '' ? '' : +el.value; hitungBaris(ev); kartu(ev); });
    ctx.on('change', '[data-orang]', function (el) {
      var k = el.dataset.orang, v = el.value, x = S.orang.filter(function (y) { return y.k === k; })[0]; if (!x) return;
      if (v === 'CARI') { el.value = hasil(x); U.pilihProfil({ judul: 'Siapa ' + x.nama + '?', sub: 'Cari orangnya di data jamaah.' }).then(function (p) { if (p && p.id) { S.putusan[k] = p.id; MR.Router.segarkanDiam(); } }); return; }
      if (v) S.putusan[k] = v; else delete S.putusan[k]; MR.Router.segarkanDiam();
    });
    var q = ctx.el.querySelector('[data-f=q]'); if (q) q.addEventListener('input', MR.U.debounce(function () { S.q = q.value; S.batas = 100; MR.Router.segarkanDiam(); }, 200));
    ctx.nanti(function () {
      var z = ctx.el.querySelector('[data-zona]'); if (!z) return;
      ['dragenter', 'dragover'].forEach(function (n) { z.addEventListener(n, function (x) { x.preventDefault(); z.classList.add('seret'); }); }); ['dragleave', 'drop'].forEach(function (n) { z.addEventListener(n, function (x) { x.preventDefault(); z.classList.remove('seret'); }); });
      z.addEventListener('drop', function (x) { muat(x.dataTransfer.files); });
    });
  }
  function periksa(ctx) {
    var ok = true, ada = {}, l = dipakai(); if (!l.length) { MR.UI.toast('Nyalakan minimal satu event.', 'warn'); return false; }
    l.forEach(function (ev) {
      var g = {}, w = ctx.el.querySelector('[data-kartu="' + ev.id + '"]');
      if (ev.kol.nama === '' || !ev.orang.length) g.kol_nama = 'Pilih kolom yang berisi nama peserta.'; if (!ev.tanggal) g.tanggal = 'Isi tanggal event.'; else if (ev.tanggal > B.hariIni()) g.tanggal = 'Harus tanggal yang sudah lewat.';
      if (!ev.tujuan) { if (ev.nama.length < 3) g.nama = 'Isi nama event.'; if (!jamSah(ev.jam)) g.jam = 'Tulis HH:MM.'; if (ev.mode === 'SENDIRI' && !(ev.poin !== '' && +ev.poin >= 0 && +ev.poin <= 100000)) g.poin = 'Isi 0 sampai 100.000.'; var k = ev.tanggal + '|' + B.normTeks(ev.nama); if (!g.nama && ada[k]) g.nama = 'Sama dengan event lain di impor ini. Matikan salah satunya atau bedakan namanya.'; ada[k] = 1; }
      if (Object.keys(g).length) { if (ok) MR.UI.tandaiGalat(w, g); else Object.keys(g).forEach(function (n) { var f = w.querySelector('.fld[data-k="' + n + '"]'); if (f) { f.classList.add('salah'); f.querySelector('.galat').textContent = g[n]; } }); ok = false; }
    });
    if (!ok) MR.UI.toast('Lengkapi isian yang ditandai.', 'warn'); return ok;
  }
  function potong(a, n) { var o = []; for (var i = 0; i < a.length; i += n) o.push(a.slice(i, i + n)); return o; }
  function masukkan(btn) {
    var r = rencana();
    MR.UI.konfirmasi({ judul: 'Masukkan ' + U.angka(r.hadir) + ' kehadiran?', pesan: r.ev.length + ' event, ' + U.angka(r.baru) + ' peserta baru, dan ' + U.angka(r.aktif + r.tertahan) + ' poin akan tersimpan. Impor ini bisa dibatalkan.', ok: 'Masukkan data' }).then(function (ya) {
      if (!ya) return;
      var pr = MR.UI.proses('Memasukkan kehadiran lama', ['Membuat event', 'Menyimpan ' + U.angka(r.baru) + ' peserta baru', 'Mencatat kehadiran dan poin', 'Menyegarkan data']), id = 'IMP-' + S.kunci, peta = {}, pid = {}, jml = { event: r.ev.length, hadir: 0, sudah: 0, orangBaru: r.baru, poin: 0, tertahan: 0 };
      function kirim(a, p) { return API.panggil(a, p, { diam: true, batas: 300000 }); }
      kirim('hadirLama.mulai', { kunci: S.kunci, berkas: S.berkas.join(', ').slice(0, 190), agenda: r.ev.map(function (x) { var v = x.ev; return x.ag ? { kunci: String(v.id), id: x.ag.id } : { kunci: String(v.id), nama: v.nama, tanggal: v.tanggal, jamMulai: v.jam, jenis: v.jenis, lokasi: v.lokasi, narasumber: v.narasumber, kategori: v.kategori, poinHadir: v.mode === 'SENDIRI' ? v.poin : v.mode === 'TANPA' ? 0 : '' }; }) }).then(function (h) {
        peta = h.peta; pr.langkah(1);
        return potong(S.orang.filter(function (x) { return hasil(x) === 'BARU'; }), 150).reduce(function (j, l) { return j.then(function () { return kirim('hadirLama.orang', { imporId: id, orang: l.map(function (x) { return { kunci: x.k, nama: x.nama, hp: x.hp, kota: x.kota }; }) }).then(function (h2) { Object.assign(pid, h2.peta); }); }); }, Promise.resolve());
      }).then(function () {
        pr.langkah(2);
        return r.ev.reduce(function (j, x) {
          var ids = S.orang.filter(function (o) { return o.ev.indexOf(x.ev.id) > -1; }).map(function (o) { o = asli(o); var h = hasil(o); return h === 'BARU' ? pid[o.k] : h === 'LEWAT' ? '' : h; }).filter(function (v, i, a) { return v && a.indexOf(v) === i; });
          return potong(ids, 250).reduce(function (k, l) { return k.then(function () { return kirim('hadirLama.hadir', { imporId: id, agendaId: peta[x.ev.id], profilIds: l }).then(function (h) { jml.hadir += h.baru; jml.sudah += h.sudah; jml.poin += h.poin; jml.tertahan += h.tertahan; }); }); }, j);
        }, Promise.resolve());
      }).then(function () { return kirim('hadirLama.selesai', { imporId: id, ringkasan: jml }); }).then(function () { pr.langkah(3); return Data.sinkron({ diam: true }); }).then(function () {
        pr.selesai(); jml.id = id; S = { ev: [], akhir: jml, putusan: {} }; MR.Router.muatUlang(); W.scrollTo(0, 0);
      }).catch(function (er) { pr.gagal(); if (S) S.terhenti = true; MR.UI.galat(er, 'Impor terhenti. Tekan Lanjutkan impor; yang sudah masuk tidak akan ganda.'); Data.sinkron({ diam: true }).then(function () { MR.Router.segarkanDiam(); }, function () { }); });
    });
  }
  function batalkan(id) {
    var im = DB.t.Impor.get(id);
    MR.UI.konfirmasi({ judul: 'Batalkan impor kehadiran?', pesan: 'Kehadiran, poin, event, dan peserta baru dari ' + (im ? im.berkas : 'impor ini') + ' ditarik kembali. Peserta yang sudah dipakai di tempat lain (mis. sudah menjadi anggota) dibiarkan.', ok: 'Batalkan impor', bahaya: true }).then(function (ya) {
      if (!ya) return; var p = MR.UI.proses('Membatalkan impor');
      API.panggil('impor.batal', { imporId: id }, { diam: true, batas: 300000 }).then(function (r) { return Data.sinkron({ diam: true }).then(function () { p.selesai(); S = null; var l = r.laporan; MR.UI.toast(U.angka(l.hadir) + ' kehadiran, ' + U.angka(l.poin) + ' catatan poin, ' + l.event + ' event, dan ' + U.angka(l.dihapus) + ' peserta ditarik.' + (l.dibiarkan ? ' ' + l.dibiarkan + ' peserta dibiarkan karena sudah dipakai.' : ''), 'ok'); MR.Router.muatUlang(); }); }).catch(function (er) { p.gagal(); MR.UI.galat(er); });
    });
  }
  function contoh() {
    U.excel('Contoh absensi event taklim', '25 Okt 2026', 'MAJELIS TAKLIM BULANAN KE-8 · 25 Oktober 2026', [['No', 5, 'angka'], ['Nama', 32], ['Domisili', 24], ['No HP', 18]], [[1, 'Contoh Nama Pertama', 'Kaliwates, Jember', '0812 3456 7890'], [2, 'Contoh Nama Kedua', 'Arjasa, Jember', '']]);
    MR.UI.toast('Salin sheet-nya untuk event lain. Baris judul berisi nama event dan tanggalnya.', 'info');
  }

  /* ================= Poin per Event ================= */
  function halPoin(ctx) {
    var st = ctx.st, hari = B.hariIni(), at = Majelis.aturanPoin(); st.pilihEv = st.pilihEv || {};
    if (!Sesi.op()) { ctx.el.innerHTML = U.kosong('lock', 'Khusus Operational', ''); return; }
    var hadirKe = {}, per = {}; DB.t.Kehadiran.forEach(function (k) { if (k.status !== 'SAH') return; hadirKe[k.id] = k.agendaId; (per[k.agendaId] = per[k.agendaId] || { n: 0, poin: 0 }).n++; });
    DB.t.Poin.forEach(function (x) { if (x.status !== 'BATAL' && /^HADIR\|/.test(x.refId)) { var a = hadirKe[x.refId.slice(6)]; if (a) per[a].poin += +x.jumlah || 0; } });
    var thn = {}, semua = Array.from(DB.t.Agenda.values()).filter(function (a) { return a.status !== 'BATAL' && a.tanggal <= hari; }).sort(function (x, y) { return x.waktu < y.waktu ? 1 : -1; }); semua.forEach(function (a) { thn[a.tanggal.slice(0, 4)] = 1; });
    var l = semua.filter(function (a) { return !st.thn || a.tanggal.slice(0, 4) === st.thn; }), pil = l.filter(function (a) { return st.pilihEv[a.id]; });
    ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Poin per Event</h1><p>Bagikan poin hadir untuk satu atau banyak event sekaligus. Bawaannya ikut aturan: ' + U.angka(at.hadir) + ' poin per kehadiran.</p></div><div class="aksi"><a class="btn" href="#/majelis/impor">' + ikon('file-up') + 'Impor kehadiran lama</a></div></div>' +
      Bar.html('tahun-poin-event', 'seg', [['', 'Semua']].concat(Object.keys(thn).sort().reverse().map(function (t) { return [t, t]; })).map(function (x) { return '<button type="button" data-a="thn" data-v="' + x[0] + '" class="' + ((st.thn || '') === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join(''), { atr: 'role="group" aria-label="Tahun"' }) + '<div style="height:12px"></div>' +
      (l.length ? '<div class="ki" style="padding:4px 16px">' + '<label class="hl-orang" style="cursor:pointer"><input type="checkbox" data-semua' + (pil.length === l.length ? ' checked' : '') + '><b class="tumbuh">Pilih semua (' + l.length + ' event)</b></label>' + l.map(function (a) {
        var p = per[a.id] || { n: 0, poin: 0 }, kh = String(a.poinHadir == null ? '' : a.poinHadir); return '<label class="hl-orang" style="cursor:pointer;flex-wrap:nowrap"><input type="checkbox" data-pe="' + e(a.id) + '"' + (st.pilihEv[a.id] ? ' checked' : '') + '><span class="tumbuh"><b>' + e(a.nama) + '</b><small>' + e(U.tgl(a.tanggal)) + ' · ' + U.angka(p.n) + ' hadir · ' + (kh === '' ? 'ikut aturan' : +kh ? U.angka(kh) + ' poin per orang' : 'tanpa poin') + '</small></span><b class="angka" style="flex:none">' + U.angka(p.poin) + ' <small style="display:inline">poin</small></b></label>';
      }).join('') + '</div><div class="hl-kaki"><span class="tumbuh redup teks-kecil">' + pil.length + ' event dipilih</span><button type="button" class="btn primer" data-a="atur"' + (pil.length ? '' : ' disabled') + '>' + ikon('award') + 'Atur poin</button></div>' : U.kosong('calendar-check', 'Belum ada event yang lewat', 'Event yang sudah berjalan tampil di sini.'));
    ctx.aksi({ thn: function (b) { st.thn = b.dataset.v; MR.Router.segarkanDiam(); }, atur: function () { aturPoin(pil.map(function (a) { return a.id; }), function () { st.pilihEv = {}; }); } });
    ctx.on('change', '[data-pe]', function (el) { if (el.checked) st.pilihEv[el.dataset.pe] = 1; else delete st.pilihEv[el.dataset.pe]; MR.Router.segarkanDiam(); });
    ctx.on('change', '[data-semua]', function (el) { l.forEach(function (a) { if (el.checked) st.pilihEv[a.id] = 1; else delete st.pilihEv[a.id]; }); MR.Router.segarkanDiam(); });
  }
  function aturPoin(ids, selesai) {
    var at = Majelis.aturanPoin(), a = DB.t.Agenda.get(ids[0]) || {}, kh = ids.length === 1 ? String(a.poinHadir == null ? '' : a.poinHadir) : '', potongIds = potong(ids, 100);
    var m = MR.UI.modal({ judul: 'Atur poin hadir', sub: ids.length === 1 ? e(a.nama) + ' · ' + e(U.tgl(a.tanggal)) : ids.length + ' event', sempit: true,
      isi: U.form([{ k: 'mode', label: 'Poin untuk tiap orang yang hadir', jenis: 'pilih', kosong: false, opsi: [['', 'Ikut aturan (' + at.hadir + ' poin, dikali kategori)'], ['SENDIRI', 'Jumlah sendiri'], ['TANPA', 'Tanpa poin']], nilai: kh === '' ? '' : +kh ? 'SENDIRI' : 'TANPA' }, { k: 'poin', label: 'Jumlah poin per orang', jenis: 'angka', nilai: +kh ? kh : at.hadir, bantu: 'Dipakai persis untuk semua kategori anggota.' }]) + '<div data-lihat style="margin-top:14px"></div>',
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok disabled>Terapkan</button>' });
    var f = m.el.querySelector('form'), lihat = m.el.querySelector('[data-lihat]'), ok = m.el.querySelector('[data-ok]'), no = 0;
    function nilai() { return f.mode.value === 'SENDIRI' ? f.poin.value.trim() : f.mode.value === 'TANPA' ? 0 : ''; }
    function kirim(coba) { return potongIds.reduce(function (j, l) { return j.then(function (s) { return (coba ? API.panggil('agenda.poin', { ids: l, poin: nilai(), coba: true }, { diam: true }) : T('agenda.poin', { ids: l, poin: nilai() }, { batas: 300000 })).then(function (r) { ['event', 'hadir', 'orang', 'sebelum', 'sesudah', 'tanpaPoin'].forEach(function (k) { s[k] = (s[k] || 0) + r[k]; }); return s; }); }); }, Promise.resolve({})); }
    function hitung() {
      var n = ++no; m.el.querySelector('[data-k=poin]').hidden = f.mode.value !== 'SENDIRI'; ok.disabled = true;
      if (f.mode.value === 'SENDIRI' && !(nilai() !== '' && +nilai() >= 0 && +nilai() <= 100000)) { lihat.innerHTML = '<p class="redup">Isi 0 sampai 100.000.</p>'; return; }
      lihat.innerHTML = '<div class="kerangka teks" style="width:80%"></div><div class="kerangka teks" style="width:60%"></div>';
      kirim(true).then(function (r) { if (n !== no) return; ok.disabled = false; lihat.innerHTML = '<div class="pemberitahuan">' + ikon('info') + '<div>Total poin hadir <b>' + U.angka(r.sebelum) + ' → ' + U.angka(r.sesudah) + '</b> dari ' + U.angka(r.hadir) + ' kehadiran. ' + (r.orang ? 'Poin ' + U.angka(r.orang) + ' orang berubah.' : 'Tidak ada poin orang yang berubah.') + (r.tanpaPoin ? ' ' + U.angka(r.tanpaPoin) + ' kehadiran tidak berhak poin (mis. Tour Leader/Muthawwif tanpa label jamaah).' : '') + '</div></div>'; }, function (er) { if (n === no) lihat.innerHTML = '<div class="pemberitahuan bahaya">' + ikon('triangle-alert') + '<div>' + e(er.message) + '</div></div>'; });
    }
    f.mode.addEventListener('change', hitung); f.poin.addEventListener('input', MR.U.debounce(hitung, 400)); f.onsubmit = function (ev) { ev.preventDefault(); }; hitung();
    ok.onclick = function () { MR.UI.kerja(ok, function () { return kirim(false); }, { form: f }).then(function (r) { m.tutup(); if (selesai) selesai(); MR.UI.toast('Poin ' + U.angka(r.hadir) + ' kehadiran disesuaikan.', 'ok'); MR.Router.segarkanDiam(); }).catch(function () { }); };
  }
  W.HadirLama = { impor: halImpor, aturPoin: aturPoin, cariTanggal: cariTanggal, bersihJudul: bersihJudul };
  Poin.sub.event = halPoin;
})(window, document);
