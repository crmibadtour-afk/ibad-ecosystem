/* =====================================================================
 * bersama.js — Logika bersama IBAD TOUR Ecosystem
 * Dipakai DUA tempat dengan isi yang sama persis:
 *   - frontend : js/bersama.js
 *   - backend  : 18_Bersama.gs (salinan berkas ini)
 * Isinya fungsi murni: normalisasi, validasi NIK/paspor, tanggal,
 * kelengkapan data, label turunan, hubungan keluarga, pengenalan kolom Excel.
 * Jangan memakai window/document/SpreadsheetApp di berkas ini.
 * ===================================================================== */
var Bersama = (function () {
  'use strict';

  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  var BULAN_P = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  var HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  /* nama bulan Indonesia & Inggris (untuk membaca teks tanggal dan label Google Kontak) */
  var PETA_BULAN = {
    JAN: 1, JANUARI: 1, JANUARY: 1, FEB: 2, FEBRUARI: 2, FEBRUARY: 2, PEB: 2, MAR: 3, MARET: 3, MARCH: 3,
    APR: 4, APRIL: 4, MEI: 5, MAY: 5, JUN: 6, JUNI: 6, JUNE: 6, JUL: 7, JULI: 7, JULY: 7,
    AGU: 8, AGS: 8, AGT: 8, AGUSTUS: 8, AUG: 8, AUGUST: 8, SEP: 9, SEPT: 9, SEPTEMBER: 9,
    OKT: 10, OKTOBER: 10, OCT: 10, OCTOBER: 10, NOV: 11, NOPEMBER: 11, NOVEMBER: 11,
    DES: 12, DESEMBER: 12, DEC: 12, DECEMBER: 12
  };

  /* ---------------- Teks & nama ---------------- */
  function s(v) { return v == null ? '' : String(v).trim(); }
  function normTeks(v) {
    return s(v).toUpperCase().replace(/[‘’`´]/g, "'").replace(/[^A-Z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  /* gelar & sapaan dibuang hanya untuk pencocokan, bukan untuk disimpan */
  var GELAR = /^(H|HJ|HAJI|HAJJAH|HJH|IR|DR|DRS|DRA|PROF|USTADZ|UST|USTADZAH|KH|NY|NYONYA|TN|TUAN|BPK|BAPAK|BP|PAK|IBU|IB|BU|SDR|SDRI|MR|MRS|MS|MISS|ALM|ALMH|AN)$/;
  var GELAR_BLKG = /^(S|SE|SH|SPD|SPDI|SAG|SKOM|SKM|SKED|SPSI|SSOS|SST|ST|STP|SP|SPT|SS|SIP|SIKOM|SFARM|SGZ|AMD|AMK|AMKEB|MM|MPD|MSI|MKES|MH|MT|MA|MAG|MKOM|MBA|DR|SPOG|SPA|SPB|SPPD|SPKK|SPM|APT|NS|BSC|LC)$/;
  function normNama(v) {
    var t = s(v).toUpperCase().replace(/\(.*?\)/g, ' ');
    /* "SITI AMINAH, S.PD" → buang bagian setelah koma (gelar belakang) */
    var koma = t.split(','); t = koma[0];
    var kata = t.replace(/[^A-Z' ]+/g, ' ').replace(/'/g, '').split(/\s+/).filter(Boolean);
    var hasil = kata.filter(function (k, i) {
      if (GELAR.test(k) && kata.length > 1) return false;
      if (i > 0 && GELAR_BLKG.test(k) && i === kata.length - 1 && kata.length > 2) return false;
      return true;
    });
    return hasil.join(' ');
  }
  function levenshtein(a, b) {
    if (a === b) return 0; if (!a.length) return b.length; if (!b.length) return a.length;
    var v0 = [], v1 = [], i, j;
    for (i = 0; i <= b.length; i++) v0[i] = i;
    for (i = 0; i < a.length; i++) {
      v1[0] = i + 1;
      for (j = 0; j < b.length; j++) v1[j + 1] = Math.min(v1[j] + 1, v0[j + 1] + 1, v0[j] + (a[i] === b[j] ? 0 : 1));
      for (j = 0; j <= b.length; j++) v0[j] = v1[j];
    }
    return v1[b.length];
  }
  /* kemiripan nama 0..1 — gabungan kata yang sama dan jarak huruf */
  function kemiripan(a, b) {
    a = normNama(a); b = normNama(b);
    if (!a || !b) return 0; if (a === b) return 1;
    var ka = a.split(' '), kb = b.split(' '), sama = 0;
    ka.forEach(function (k) { if (kb.indexOf(k) > -1) sama++; });
    var jaccard = sama / (ka.length + kb.length - sama);
    var lev = 1 - levenshtein(a, b) / Math.max(a.length, b.length);
    /* nama panggilan: "SITI" cocok sebagian dengan "SITI AMINAH" */
    var awal = (a.indexOf(b) === 0 || b.indexOf(a) === 0) ? 0.82 : 0;
    return Math.max(jaccard * 0.55 + lev * 0.45, awal);
  }
  /* kemiripan nama peserta majelis 0..1: MUH/MOCH/M. dianggap MUHAMMAD, salah ketik satu-dua huruf dan nama yang ditulis sebagian tetap terlihat */
  var KATA_MUHAMMAD = /^(M|MUH|MUHD|MOH|MOCH|MUHAMAD|MUHAMMAD|MUHAMMED|MOHAMAD|MOHAMMAD|MOCHAMAD|MOCHAMMAD|MUCHAMAD|MUCHAMMAD)$/;
  function normPeserta(v) { return normNama(v).split(' ').map(function (k) { return KATA_MUHAMMAD.test(k) ? 'MUHAMMAD' : k; }).join(' '); }
  function miripNama(a, b) {
    a = normPeserta(a); b = normPeserta(b); if (!a || !b) return 0; if (a === b) return 1;
    var lev = 1 - levenshtein(a, b) / Math.max(a.length, b.length), k = kataSama(a, b);
    return Math.max(kemiripan(a, b), lev >= 0.85 ? lev : 0, k.semua && k.pendek > 1 ? 0.84 : 0);
  }
  /* Nama dengan tambahan: "SUPARTO" (KTP, di Google Kontak) vs "MUHAMAD SUPARTO SUDIMAN" (hasil impor).
   * Mengembalikan kata yang sama, dan apakah SEMUA kata nama terpendek termuat di nama terpanjang. */
  function kataSama(a, b) {
    var ka = normNama(a).split(' ').filter(Boolean), kb = normNama(b).split(' ').filter(Boolean);
    if (!ka.length || !kb.length) return { kata: [], semua: false, pendek: 0 };
    var pendek = ka.length <= kb.length ? ka : kb, sisa = (pendek === ka ? kb : ka).slice(), sama = [];
    pendek.forEach(function (k) { var i = sisa.indexOf(k); if (i > -1) { sisa.splice(i, 1); sama.push(k); } });
    return { kata: sama, semua: sama.length === pendek.length, pendek: pendek.length };
  }
  /* Ringkasan laporan follow up dari baris FollowUp, dipakai halaman Laporan dan dokumen PDF
   * supaya angkanya selalu sama. Satu orang dihitung sekali per periode. */
  function ringkasFollowUp(rows, dari, sampai) {
    var o = { interaksi: 0, orang: {}, bersedia: {}, menolak: {}, prospek: {}, perUser: {}, perHari: {} };
    (rows || []).forEach(function (f) {
      var t = s(f.tanggal).slice(0, 10);
      if ((dari && t < dari) || (sampai && t > sampai)) return;
      var kunci = f.prospekId ? 'P' + f.prospekId : f.profilId;
      if (!kunci) return;
      o.interaksi++; o.orang[kunci] = 1;
      if (f.prospekId) o.prospek[kunci] = 1;
      if (f.status === 'BERSEDIA') o.bersedia[kunci] = 1;
      if (f.status === 'MENOLAK') o.menolak[kunci] = 1;
      var u = o.perUser[f.oleh] || (o.perUser[f.oleh] = { interaksi: 0, orang: {}, bersedia: {}, menolak: {} });
      u.interaksi++; u.orang[kunci] = 1;
      if (f.status === 'BERSEDIA') u.bersedia[kunci] = 1;
      if (f.status === 'MENOLAK') u.menolak[kunci] = 1;
      var h = o.perHari[t] || (o.perHari[t] = { interaksi: 0, orang: {} });
      h.interaksi++; h.orang[kunci] = 1;
    });
    var n = function (x) { return Object.keys(x).length; };
    var out = { interaksi: o.interaksi, orang: n(o.orang), bersedia: n(o.bersedia), menolak: n(o.menolak), prospek: n(o.prospek), perUser: [], perHari: [] };
    Object.keys(o.perUser).forEach(function (u) {
      var x = o.perUser[u];
      out.perUser.push({ oleh: u, interaksi: x.interaksi, orang: n(x.orang), bersedia: n(x.bersedia), menolak: n(x.menolak) });
    });
    out.perUser.sort(function (a, b) { return b.orang - a.orang || (a.oleh < b.oleh ? -1 : 1); });
    Object.keys(o.perHari).sort().forEach(function (t) { out.perHari.push({ tanggal: t, interaksi: o.perHari[t].interaksi, orang: n(o.perHari[t].orang) }); });
    return out;
  }
  /* Poin menabung (v2.2.1): total setoran tabungan dibagi kelipatan, sisa digabung ke setoran berikutnya.
   * Dipakai backend (perhitungan poin) dan layar Setoran (pratinjau) supaya angkanya selalu sama.
   * rows = setoran SATU orang; sejak = tanggal mulai dihitung ('' = semua). daftar[].kali = kelipatan baru yang tercapai di setoran itu. */
  function hitungKelipatan(rows, kelipatan, sejak) {
    var kel = Math.round(+kelipatan) || 0, total = 0, sudah = 0, daftar = [];
    (rows || []).filter(function (r) { return r.status === 'SAH' && r.jenis === 'TABUNGAN' && (!sejak || s(r.tanggal) >= sejak); })
      .sort(function (a, b) { var x = s(a.tanggal) + '|' + s(a.dibuat) + '|' + s(a.id), y = s(b.tanggal) + '|' + s(b.dibuat) + '|' + s(b.id); return x < y ? -1 : x > y ? 1 : 0; })
      .forEach(function (r) {
        total += +r.nominal || 0;
        var n = kel > 0 ? Math.floor(total / kel) : 0;
        daftar.push({ id: r.id, tanggal: s(r.tanggal), total: total, kali: n - sudah }); sudah = n;
      });
    return { total: total, kelipatan: sudah, sisa: kel > 0 ? total - sudah * kel : 0, daftar: daftar };
  }
  function inisial(nama) {
    var k = normNama(nama).split(' ').filter(Boolean);
    if (!k.length) return '?';
    return (k[0][0] + (k.length > 1 ? k[k.length - 1][0] : (k[0][1] || ''))).toUpperCase();
  }
  function judul(v) { return s(v).toLowerCase().replace(/(^|[\s\-'.(\/])([a-z])/g, function (m, p, c) { return p + c.toUpperCase(); }); }

  /* ---------------- Identitas ---------------- */
  function normNik(v) {
    if (typeof v === 'number') v = v.toFixed(0);
    return s(v).replace(/[^0-9]/g, '');
  }
  function nikValid(v) { return /^\d{16}$/.test(s(v)); }
  /* digit 7-12 NIK = tgl lahir (DD+40 utk perempuan), bulan, 2 digit tahun */
  function nikInfo(nik) {
    nik = normNik(nik); if (!nikValid(nik)) return null;
    var dd = +nik.substr(6, 2), mm = +nik.substr(8, 2), yy = nik.substr(10, 2), jk = 'L';
    if (dd > 40) { dd -= 40; jk = 'P'; }
    if (dd < 1 || dd > 31 || mm < 1 || mm > 12) return { jk: jk, sah: false, prov: nik.substr(0, 2), kab: nik.substr(0, 4) };
    return { jk: jk, dd: dd, mm: mm, yy: yy, sah: true, prov: nik.substr(0, 2), kab: nik.substr(0, 4) };
  }
  function normPaspor(v) { return s(v).toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function pasporValid(v) { return /^[A-Z0-9]{6,9}$/.test(normPaspor(v)) && /\d{5,}/.test(normPaspor(v)); }
  function pasporIndonesia(v) { return /^[A-Z]{1,2}\d{6,7}$/.test(normPaspor(v)); }
  function normJk(v) {
    var t = normTeks(v).replace(/\s/g, '');
    if (!t) return '';
    if (/^(L|LK|LAKI|LAKILAKI|PRIA|M|MALE|MR|LELAKI|COWOK)$/.test(t)) return 'L';
    if (/^(P|PR|PEREMPUAN|WANITA|F|FEMALE|MRS|MS|MISS|CEWEK)$/.test(t)) return 'P';
    return '';
  }
  /* HP disimpan "08…" ; "62…"/"+62…" dinormalisasi; angka hilang 0 di depan diperbaiki */
  function normHp(v) {
    if (typeof v === 'number') v = v.toFixed(0);
    var t = s(v).replace(/[^0-9+]/g, '');
    if (!t) return '';
    t = t.replace(/^\+/, '');
    if (t.indexOf('62') === 0) t = '0' + t.slice(2);
    else if (t.indexOf('8') === 0) t = '0' + t;
    return /^0\d{8,13}$/.test(t) ? t : '';
  }
  function hpValid(v) { return /^08\d{7,12}$/.test(normHp(v)); }
  function hp62(v) { var h = normHp(v); return h ? '62' + h.slice(1) : ''; }
  function fmtHp(v) {
    var h = normHp(v); if (!h) return s(v);
    return h.replace(/^(\d{4})(\d{4})(\d{0,5})$/, function (m, a, b, c) { return a + '-' + b + (c ? '-' + c : ''); });
  }
  function samarkanNik(v) { v = s(v); return v.length >= 8 ? v.slice(0, 4) + '••••••' + v.slice(-4) : v; }
  function samarkanPaspor(v) { v = s(v); return v.length >= 5 ? v.slice(0, 1) + '•••••' + v.slice(-2) : v; }

  /* ---------------- Tanggal (disimpan "YYYY-MM-DD") ---------------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(y, m, d) {
    y = +y; m = +m; d = +d;
    if (!y || !m || !d || m < 1 || m > 12 || d < 1 || d > 31) return '';
    var t = new Date(Date.UTC(y, m - 1, d));
    if (t.getUTCFullYear() !== y || t.getUTCMonth() !== m - 1 || t.getUTCDate() !== d) return '';
    return y + '-' + pad(m) + '-' + pad(d);
  }
  function tahun2(yy, masaDepan) {
    yy = +yy; var kini = new Date().getFullYear() % 100;
    if (masaDepan) return 2000 + yy;            /* tanggal habis paspor selalu 20xx */
    return yy > kini ? 1900 + yy : 2000 + yy;
  }
  /* v: Date | nomor seri Excel | teks. masaDepan=true untuk tanggal habis paspor */
  function parseTanggal(v, masaDepan) {
    if (v == null || v === '') return '';
    if (Object.prototype.toString.call(v) === '[object Date]') {
      if (isNaN(v.getTime())) return '';
      /* Date dari Sheets/SheetJS: ambil komponen lokal (tanggal kalender) */
      return iso(v.getFullYear(), v.getMonth() + 1, v.getDate());
    }
    if (typeof v === 'number') {
      if (v > 59 && v < 80000) { var t = new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 864e5); return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()); }
      return '';
    }
    var x = s(v).toUpperCase().replace(/\s+/g, ' ');
    var m;
    if ((m = x.match(/^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})/))) return iso(m[1], m[2], m[3]);
    if ((m = x.match(/^(\d{1,2})[-\/. ](\d{1,2})[-\/. ](\d{2,4})$/))) return iso(m[3].length === 2 ? tahun2(m[3], masaDepan) : m[3], m[2], m[1]);
    if ((m = x.match(/^(\d{1,2})[-\/. ]?([A-Z]{3,9})[-\/., ]*(\d{2,4})$/))) {
      var b = PETA_BULAN[m[2]]; if (!b) return '';
      return iso(m[3].length === 2 ? tahun2(m[3], masaDepan) : m[3], b, m[1]);
    }
    if ((m = x.match(/^([A-Z]{3,9}) (\d{1,2}),? (\d{4})$/))) { var b2 = PETA_BULAN[m[1]]; return b2 ? iso(m[3], b2, m[2]) : ''; }
    if (/^\d{5}$/.test(x)) return parseTanggal(+x, masaDepan);
    return '';
  }
  function hariIni(zonaOffsetMenit) {
    /* tanggal kalender WIB (UTC+7) tanpa bergantung zona perangkat/server */
    var off = zonaOffsetMenit == null ? 420 : zonaOffsetMenit;
    var t = new Date(Date.now() + off * 6e4);
    return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
  }
  function keDate(isoStr) { var p = s(isoStr).split('-'); return p.length === 3 ? new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])) : null; }
  function tambahBulan(isoStr, n) {
    var d = keDate(isoStr); if (!d) return '';
    var y = d.getUTCFullYear(), m = d.getUTCMonth() + n, hari = d.getUTCDate();
    var akhir = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    var t = new Date(Date.UTC(y, m, Math.min(hari, akhir)));
    return iso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
  }
  function tambahHari(isoStr, n) { var d = keDate(isoStr); if (!d) return ''; d = new Date(d.getTime() + n * 864e5); return iso(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()); }
  function selisihHari(a, b) { var x = keDate(a), y = keDate(b); return x && y ? Math.round((y - x) / 864e5) : null; }
  function fmtTanggal(isoStr, gaya) {
    var d = keDate(isoStr); if (!d) return s(isoStr);
    var tg = d.getUTCDate(), bl = d.getUTCMonth(), th = d.getUTCFullYear();
    if (gaya === 'pendek') return tg + ' ' + BULAN_P[bl] + ' ' + th;
    if (gaya === 'angka') return pad(tg) + '/' + pad(bl + 1) + '/' + th;
    if (gaya === 'manifest') return pad(tg) + '-' + pad(bl + 1) + '-' + th;
    if (gaya === 'hari') return HARI[d.getUTCDay()] + ', ' + tg + ' ' + BULAN[bl] + ' ' + th;
    return tg + ' ' + BULAN[bl] + ' ' + th;
  }
  function usia(tglLahir, ref) {
    var a = keDate(tglLahir), b = keDate(ref || hariIni()); if (!a || !b) return null;
    var u = b.getUTCFullYear() - a.getUTCFullYear();
    if (b.getUTCMonth() < a.getUTCMonth() || (b.getUTCMonth() === a.getUTCMonth() && b.getUTCDate() < a.getUTCDate())) u--;
    return u;
  }
  function kabisat(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  /* tanggal ulang tahun pada tahun y. Lahir 29 Feb → 28 Feb di tahun biasa */
  function tglUltah(tglLahir, y) {
    var p = s(tglLahir).split('-'); if (p.length !== 3) return '';
    var m = +p[1], d = +p[2];
    if (m === 2 && d === 29 && !kabisat(y)) d = 28;
    return iso(y, m, d);
  }

  /* ---------------- Kalender Hijriah Indonesia (Kemenag) ----------------
   * Tanggal 1 tiap bulan menurut Kalender Hijriah Indonesia 2026 & 2027 terbitan Ditjen Bimas Islam Kemenag.
   * Ramadan, Syawal, dan Zulhijah menunggu sidang isbat: admin menggantinya di Pengaturan → Beranda & kalender.
   * Bulan sesudah tabel ini diisi admin dari kalender Kemenag tahun berikutnya; tidak pernah ditebak. */
  var BULAN_HIJRI = ['Muharram', 'Safar', 'Rabiulawal', 'Rabiulakhir', 'Jumadilawal', 'Jumadilakhir', 'Rajab', 'Syakban', 'Ramadan', 'Syawal', 'Zulkaidah', 'Zulhijah'];
  var AWAL_HIJRI = {
    '1447-08': '2026-01-20', '1447-09': '2026-02-19', '1447-10': '2026-03-21', '1447-11': '2026-04-19', '1447-12': '2026-05-18',
    '1448-01': '2026-06-16', '1448-02': '2026-07-16', '1448-03': '2026-08-14', '1448-04': '2026-09-13', '1448-05': '2026-10-12', '1448-06': '2026-11-11',
    '1448-07': '2026-12-10', '1448-08': '2027-01-09', '1448-09': '2027-02-08', '1448-10': '2027-03-10', '1448-11': '2027-04-08', '1448-12': '2027-05-08',
    '1449-01': '2027-06-06', '1449-02': '2027-07-06', '1449-03': '2027-08-04', '1449-04': '2027-09-02', '1449-05': '2027-10-02', '1449-06': '2027-10-31',
    '1449-07': '2027-11-30', '1449-08': '2027-12-29'
  };
  function namaBulanHijri(kunci) { return BULAN_HIJRI[+kunci.slice(5) - 1] + ' ' + (+kunci.slice(0, 4)) + ' H'; }
  function bulanHijriSesudah(kunci) { var t = +kunci.slice(0, 4), b = +kunci.slice(5) + 1; if (b > 12) { b = 1; t++; } return t + '-' + pad(b); }
  /* tabel Kemenag + ubahan admin, urut. ubahan: { '1448-09': '2027-02-08' } */
  function daftarHijri(ubahan) {
    var u = ubahan || {}, t = Object.assign({}, AWAL_HIJRI);
    Object.keys(u).forEach(function (k) { if (/^\d{4}-(0[1-9]|1[0-2])$/.test(k) && parseTanggal(u[k])) t[k] = u[k]; });
    return Object.keys(t).sort().map(function (k) { return { kunci: k, mulai: t[k], bawaan: AWAL_HIJRI[k] || '' }; });
  }
  /* null bila benar; selain itu { kunci, pesan } untuk bulan pertama yang keliru */
  function cekHijri(ubahan) {
    var k = Object.keys(ubahan || {}), i, n;
    if (k.length > 120) return { kunci: '', pesan: 'Kalender Hijriah terlalu panjang.' };
    for (i = 0; i < k.length; i++) if (!/^1[4-5]\d\d-(0[1-9]|1[0-2])$/.test(k[i]) || !/^\d{4}-\d\d-\d\d$/.test(s(ubahan[k[i]])) || !parseTanggal(ubahan[k[i]], true)) return { kunci: k[i], pesan: 'Tanggal awal bulan belum benar.' };
    var a = daftarHijri(ubahan);
    for (i = 1; i < a.length; i++) {
      if (a[i].kunci !== bulanHijriSesudah(a[i - 1].kunci)) return { kunci: a[i].kunci, pesan: namaBulanHijri(bulanHijriSesudah(a[i - 1].kunci)) + ' belum diisi.' };
      n = selisihHari(a[i - 1].mulai, a[i].mulai);
      if (n !== 29 && n !== 30) return { kunci: a[i].kunci, pesan: namaBulanHijri(a[i - 1].kunci) + ' menjadi ' + n + ' hari. Satu bulan Hijriah hanya 29 atau 30 hari.' };
    }
    return null;
  }
  /* '' bila tanggal di luar tabel (tidak ditebak) */
  function cariHijri(isoStr, ubahan) {
    var a = daftarHijri(ubahan), i = a.length - 1;
    while (i >= 0 && a[i].mulai > isoStr) i--;
    if (i < 0) return null;
    var h = selisihHari(a[i].mulai, isoStr) + 1;
    return h > (a[i + 1] ? 30 : 29) ? null : { hari: h, kunci: a[i].kunci };
  }
  function hijriah(isoStr, ubahan) { var h = cariHijri(isoStr, ubahan); return h ? h.hari + ' ' + namaBulanHijri(h.kunci) : ''; }
  /* { hari, bulan 1–12 } untuk gambar musim, atau null bila di luar tabel */
  function hijriBagian(isoStr, ubahan) { var h = cariHijri(isoStr, ubahan); return h ? { hari: h.hari, bulan: +String(h.kunci).split('-')[1] } : null; }

  /* ---------------- Wilayah dari NIK (Jawa Timur, kode BPS) ---------------- */
  var KAB_JATIM = { '3501': 'Kab. Pacitan', '3502': 'Kab. Ponorogo', '3503': 'Kab. Trenggalek', '3504': 'Kab. Tulungagung', '3505': 'Kab. Blitar', '3506': 'Kab. Kediri', '3507': 'Kab. Malang', '3508': 'Kab. Lumajang', '3509': 'Kab. Jember', '3510': 'Kab. Banyuwangi', '3511': 'Kab. Bondowoso', '3512': 'Kab. Situbondo', '3513': 'Kab. Probolinggo', '3514': 'Kab. Pasuruan', '3515': 'Kab. Sidoarjo', '3516': 'Kab. Mojokerto', '3517': 'Kab. Jombang', '3518': 'Kab. Nganjuk', '3519': 'Kab. Madiun', '3520': 'Kab. Magetan', '3521': 'Kab. Ngawi', '3522': 'Kab. Bojonegoro', '3523': 'Kab. Tuban', '3524': 'Kab. Lamongan', '3525': 'Kab. Gresik', '3526': 'Kab. Bangkalan', '3527': 'Kab. Sampang', '3528': 'Kab. Pamekasan', '3529': 'Kab. Sumenep', '3571': 'Kota Kediri', '3572': 'Kota Blitar', '3573': 'Kota Malang', '3574': 'Kota Probolinggo', '3575': 'Kota Pasuruan', '3576': 'Kota Mojokerto', '3577': 'Kota Madiun', '3578': 'Kota Surabaya', '3579': 'Kota Batu' };
  var PROVINSI = { '11': 'Aceh', '12': 'Sumatera Utara', '13': 'Sumatera Barat', '14': 'Riau', '15': 'Jambi', '16': 'Sumatera Selatan', '17': 'Bengkulu', '18': 'Lampung', '19': 'Kepulauan Bangka Belitung', '21': 'Kepulauan Riau', '31': 'DKI Jakarta', '32': 'Jawa Barat', '33': 'Jawa Tengah', '34': 'DI Yogyakarta', '35': 'Jawa Timur', '36': 'Banten', '51': 'Bali', '52': 'Nusa Tenggara Barat', '53': 'Nusa Tenggara Timur', '61': 'Kalimantan Barat', '62': 'Kalimantan Tengah', '63': 'Kalimantan Selatan', '64': 'Kalimantan Timur', '65': 'Kalimantan Utara', '71': 'Sulawesi Utara', '72': 'Sulawesi Tengah', '73': 'Sulawesi Selatan', '74': 'Sulawesi Tenggara', '75': 'Gorontalo', '76': 'Sulawesi Barat', '81': 'Maluku', '82': 'Maluku Utara' };
  /* Kabupaten dari teks alamat ("KAB. JEMBER", "KOTA SURABAYA"), cadangan dari kode NIK */
  function wilayah(alamat, nik) {
    var a = normTeks(alamat), m = a.match(/\b(KAB(?:UPATEN)?|KOTA)\s+([A-Z]+(?: [A-Z]+)?)\s*$/) || a.match(/\b(KAB(?:UPATEN)?)\s+([A-Z]+)/);
    var kab = '', prov = '', jkt = a.match(/\bJAKARTA (PUSAT|UTARA|BARAT|SELATAN|TIMUR)\b/);
    if (m) kab = (m[1].indexOf('KAB') === 0 ? 'Kab. ' : 'Kota ') + judul(m[2]);
    else if (jkt) { kab = 'Kota Jakarta ' + judul(jkt[1]); prov = 'DKI Jakarta'; }
    else {
      /* nama kabupaten/kota Jawa Timur yang tertulis di alamat */
      Object.keys(KAB_JATIM).some(function (k) {
        var nm = KAB_JATIM[k].replace(/^(Kab\.|Kota) /, '').toUpperCase();
        if ((' ' + a + ' ').indexOf(' ' + nm + ' ') > -1 && a.lastIndexOf(nm) > a.length / 2) { kab = KAB_JATIM[k].indexOf('Kota') === 0 ? KAB_JATIM[k] : 'Kab. ' + judul(nm); return true; }
        return false;
      });
    }
    if (kab && prov) return { kabupaten: kab, provinsi: prov };
    var info = nikValid(normNik(nik)) ? normNik(nik) : '';
    if (!kab && info && KAB_JATIM[info.substr(0, 4)]) kab = KAB_JATIM[info.substr(0, 4)];
    if (info && PROVINSI[info.substr(0, 2)]) prov = PROVINSI[info.substr(0, 2)];
    return { kabupaten: kab, provinsi: prov };
  }

  /* ---------------- Kelengkapan ---------------- */
  var BERKAS_UTAMA = ['KTP', 'KK', 'PASPOR', 'FOTO', 'VAKSIN'];
  var BERKAS_PROFIL = {
    KTP: 'KTP', KK: 'KK', PASPOR: 'Paspor', FOTO: 'Foto', VAKSIN: 'Kartu vaksin',
    PERJANJIAN: 'Surat perjanjian', TABUNGAN: 'Buku tabungan', LAINNYA: 'Lainnya'
  };
  var BERKAS_GRUP = {
    TIKET: 'Tiket pesawat', VISA: 'Visa', HOTEL: 'Confirmation letter hotel', SISKOPATUH: 'SISKOPATUH',
    ASURANSI: 'Polis asuransi', VAKSIN: 'Vaksin', ALBUM: 'Album Umrah', ITINERARY: 'Itinerary',
    ROOMLIST: 'Room list & denah bus', LAINNYA: 'Lainnya'
  };
  var ISIAN_LENGKAP = [
    ['nama', 'Nama lengkap'], ['jk', 'Jenis kelamin'], ['nik', 'NIK'], ['tempatLahir', 'Tempat lahir'], ['tglLahir', 'Tanggal lahir'],
    ['alamat', 'Alamat'], ['paspor', 'Nomor paspor'], ['pasporTerbit', 'Tanggal terbit paspor'], ['pasporHabis', 'Tanggal habis paspor']
  ];
  function adaIsian(p, k) { return k === 'nik' ? nikValid(p.nik) : !!s(p[k]); }
  function berkasAda(p) { return s(p.berkasAda).split(',').filter(Boolean); }
  /* berkas yang ditandai "ada" tanpa unggahan: { JENIS: { c: catatan, u: user, w: waktu } } */
  function berkasTanda(p) { var t = s(p && p.berkasTanda); if (!t) return {}; try { var o = JSON.parse(t); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
  /* Tour Leader / Muthawwif grup: [{ id?, nama, hp? }] */
  function petugasGrup(g, k) { var t = s(g && g[k]); if (!t) return []; try { var a = JSON.parse(t); return Array.isArray(a) ? a.filter(function (x) { return x && x.nama; }) : []; } catch (e) { return []; } }
  /* yang diminta mengikuti keperluan orangnya (beberapa label → dipakai yang paling lengkap):
   * PENUH  = pernah/sudah masuk grup keberangkatan · DAFTAR = Taburah, DP, Agen (tanpa paspor) · TAKLIM = peserta taklim saja */
  var KEBUTUHAN = {
    PENUH: { isian: ISIAN_LENGKAP.map(function (x) { return x[0]; }), berkas: BERKAS_UTAMA },
    DAFTAR: { isian: ['nama', 'jk', 'nik', 'tempatLahir', 'tglLahir', 'alamat'], berkas: ['KTP', 'KK'] },
    TAKLIM: { isian: ['nama', 'jk', 'tglLahir'], berkas: [] }
  };
  function kebutuhan(p, adaGrup) {
    if (adaGrup) return 'PENUH';
    if (s(p.label).split(',').some(function (x) { return LABEL_MANUAL.indexOf(x.trim()) > -1; })) return 'DAFTAR';
    return s(p.anggotaMajelis) === 'YA' ? 'TAKLIM' : 'DAFTAR';
  }
  function berkasTerisi(p, j) { return berkasAda(p).indexOf(j) > -1 || (j === 'FOTO' && !!s(p.fotoId)); }
  /* skor 0-100: 60% isian wajib + HP, 40% berkas (100% isian bila tidak ada berkas yang diminta) */
  function hitungSkor(p, perlu) {
    var k = KEBUTUHAN[perlu] || KEBUTUHAN.PENUH;
    var isian = (k.isian.filter(function (x) { return adaIsian(p, x); }).length + (hpValid(p.hp) ? 1 : 0)) / (k.isian.length + 1);
    if (!k.berkas.length) return Math.round(isian * 100);
    return Math.round(isian * 60 + (k.berkas.filter(function (j) { return berkasTerisi(p, j); }).length / k.berkas.length) * 40);
  }
  function daftarKurang(p, perlu) {
    var k = KEBUTUHAN[perlu] || KEBUTUHAN.PENUH, out = [];
    ISIAN_LENGKAP.forEach(function (x) { if (k.isian.indexOf(x[0]) > -1 && !adaIsian(p, x[0])) out.push(x[1]); });
    if (!hpValid(p.hp)) out.push('Nomor HP');
    k.berkas.forEach(function (j) { if (!berkasTerisi(p, j)) out.push('Berkas ' + BERKAS_PROFIL[j]); });
    return out;
  }
  /* LENGKAP bila isian yang diminta lengkap; PERLU_DICEK bila ada temuan terbuka */
  function statusData(p, jumlahCekTerbuka, perlu) {
    if (jumlahCekTerbuka > 0) return 'PERLU_DICEK';
    var k = KEBUTUHAN[perlu] || KEBUTUHAN.PENUH;
    for (var i = 0; i < k.isian.length; i++) if (!adaIsian(p, k.isian[i])) return 'KURANG';
    return k !== KEBUTUHAN.PENUH && !hpValid(p.hp) ? 'KURANG' : 'LENGKAP';
  }
  var NAMA_STATUS = { LENGKAP: 'Lengkap', KURANG: 'Kurang', PERLU_DICEK: 'Perlu dicek' };

  /* ---------------- Validasi profil ----------------
   * galat  → menahan simpan (aturan PRD)
   * temuan → peringatan, masuk Perlu Dicek */
  function validasiProfil(p) {
    var galat = {}, temuan = [];
    if (!s(p.nama)) galat.nama = 'Nama wajib diisi.';
    if (s(p.nik) && !nikValid(p.nik)) galat.nik = 'NIK harus 16 angka.';
    if (s(p.paspor) && !pasporValid(p.paspor)) galat.paspor = 'Nomor paspor tidak sah.';
    if (s(p.pasporTerbit) && s(p.pasporHabis) && p.pasporHabis <= p.pasporTerbit) galat.pasporHabis = 'Tanggal habis paspor harus sesudah tanggal terbit.';
    if (s(p.hp) && !hpValid(p.hp)) galat.hp = 'Nomor HP tidak sah. Contoh: 0812 3456 7890.';
    if (s(p.email) && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(s(p.email))) galat.email = 'Alamat email tidak sah.';
    if (s(p.tglLahir) && s(p.tglLahir) > hariIni()) galat.tglLahir = 'Tanggal lahir tidak boleh di masa depan.';
    var info = nikInfo(p.nik);
    if (info) {
      if (!info.sah) temuan.push({ kategori: 'NIK', prioritas: 2, masalah: 'Tanggal di dalam NIK tidak sah', nilai: p.nik });
      else {
        if (p.jk && info.jk !== p.jk) temuan.push({ kategori: 'NIK', prioritas: 2, masalah: 'Jenis kelamin tidak sesuai NIK (NIK menunjukkan ' + (info.jk === 'L' ? 'laki-laki' : 'perempuan') + ')', nilai: p.jk });
        if (p.tglLahir) {
          var t = p.tglLahir.split('-');
          if (+t[2] !== info.dd || +t[1] !== info.mm || t[0].slice(2) !== info.yy) temuan.push({ kategori: 'NIK', prioritas: 2, masalah: 'Tanggal lahir tidak sesuai NIK', nilai: fmtTanggal(p.tglLahir) });
        }
      }
    }
    if (s(p.paspor) && pasporValid(p.paspor) && !pasporIndonesia(p.paspor) && normTeks(p.kewarganegaraan || 'INDONESIA') === 'INDONESIA') temuan.push({ kategori: 'PASPOR', prioritas: 3, masalah: 'Format nomor paspor tidak lazim untuk paspor Indonesia', nilai: p.paspor });
    return { galat: galat, temuan: temuan, sah: Object.keys(galat).length === 0 };
  }

  /* ---------------- Label & tahapan ----------------
   * riwayat: [{tanggal, peran}] dari Peserta+Grup */
  var LABEL_MANUAL = ['TABURAH', 'DP', 'AGEN'];
  function adalahAlumni(riwayat, hari) {
    hari = hari || hariIni();
    return (riwayat || []).some(function (r) { return r.peran === 'JAMAAH' && r.tanggal && r.tanggal < hari; });
  }
  function labelProfil(p, riwayat, hari) {
    var manual = s(p.label).split(',').map(function (x) { return x.trim(); }).filter(function (x) { return LABEL_MANUAL.indexOf(x) > -1; });
    var alumni = adalahAlumni(riwayat, hari), out = manual.slice();
    if (alumni) out.unshift('ALUMNI');
    if (s(p.anggotaMajelis) === 'YA') out.push('TAKLIM');
    return out;
  }
  /* label ditambah keanggotaan yang aktif; AGEN tidak tampil lagi setelah aktif sebagai Travelpreneur */
  function labelAnggota(label, anggota) {
    if (!anggota || anggota.status !== 'AKTIF') return label.slice();
    if (anggota.jenis !== 'TRAVELPRENEUR') return label.concat('MEMBERSHIP');
    return label.filter(function (x) { return x !== 'AGEN'; }).concat('TRAVELPRENEUR');
  }
  /* selesai[i] = langkah itu benar-benar terjadi (langkah yang dilewati tidak dicentang) */
  function tahapan(p, riwayat, hari) {
    var label = labelProfil(p, riwayat, hari);
    if (label.indexOf('AGEN') > -1 && label.indexOf('ALUMNI') < 0 && !(riwayat || []).length) {
      return { jenis: 'agen', langkah: ['Terdaftar', 'Diajukan', 'Diverifikasi', 'Travelpreneur'], selesai: [true, false, false, false] };
    }
    var berangkat = (riwayat || []).some(function (r) { return r.peran === 'JAMAAH'; });
    return { jenis: 'jamaah', langkah: ['Terdaftar', 'Tabungan/DP', 'Berangkat', 'Alumni'],
      selesai: [true, label.indexOf('TABURAH') > -1 || label.indexOf('DP') > -1, berangkat, label.indexOf('ALUMNI') > -1] };
  }

  /* ---------------- Kode anggota ----------------
   * kodeIti = kunci tetap di database; kode = kode yang berlaku sekarang (ITI-SM-00001 / ITI-ST-00001);
   * kodeLama = kode yang sudah dipensiunkan; QR kartu = kode + akhiran acak (kodeQr) */
  var AWALAN_KODE = { MEMBERSHIP: 'ITI-SM-', TRAVELPRENEUR: 'ITI-ST-' };
  function kodeAnggota(a) { return a ? s(a.kode) || s(a.kodeIti) : ''; }
  function isiQr(a) { return kodeAnggota(a) + (s(a && a.kodeQr) ? '-' + s(a.kodeQr) : ''); }
  /* v2.7.0: QR di kartu = halaman masuk portal + kode anggota (…/portal/#a/ITI-SM-00001-7K3Q). Kamera HP biasa membuka halaman masuk,
   * pemindai kantor hanya mengambil kodenya. Kartu lama yang QR-nya hanya kode tetap terbaca. */
  function alamatQr(portal, isi) { return portal + '#a/' + isi; }
  function kodeDariQr(teks) { var m = s(teks).trim().match(/#a\/([\w-]+)$/); return m ? m[1].toUpperCase() : s(teks).trim(); }
  /* teks dari pemindai → { kode, akhiran } (kode baru, kode lama ITI00001, atau ID profil) */
  function bacaKode(teks) {
    var t = s(teks).toUpperCase().replace(/\s+/g, ''), m = t.match(/ITI-S[MT]-\d{5}/);
    if (m) { var x = t.slice(t.indexOf(m[0]) + m[0].length).match(/^-([A-Z0-9]{4})$/); return { kode: m[0], akhiran: x ? x[1] : '', sisa: t.slice(t.indexOf(m[0]) + m[0].length) }; }
    m = t.match(/ITI\d{5}/) || t.match(/JMH-\d{4,}/);
    return m ? { kode: m[0], akhiran: '', sisa: '' } : null;
  }
  /* "SITI RAHMAWATI" → "Siti R." (leaderboard portal) */
  function namaSingkat(nama) {
    var k = judul(nama).split(' ').filter(Boolean);
    return k.length < 2 ? (k[0] || '') : k[0] + ' ' + k[k.length - 1].charAt(0).toUpperCase() + '.';
  }

  /* ---------------- Poin ----------------
   * Baris positif = perolehan, negatif = klaim/hangus/penyesuaian. Saldo = jumlah baris AKTIF.
   * Anggota nonaktif: saldo dibekukan (tidak dihapus). Bukan anggota: semua TERTAHAN. */
  var SUMBER_POIN = { UMRAH: 'Daftar umrah', REFERENSI: 'Mereferensikan umrah', MENABUNG: 'Tabungan', HADIR: 'Hadir majelis', AKTIVASI: 'Resmi menjadi anggota', TUGAS: 'Tugas poin', MATERI: 'Materi', AJAK: 'Ajak taklim', REFERAL: 'Referal (aturan lama)', REPEAT: 'Repeat order (aturan lama)', SESUAI: 'Penyesuaian', KLAIM: 'Klaim poin', HANGUS: 'Poin hangus' };
  /* v3.0.0: aturan poin berupa tabel sumber. Nilai yang belum pernah diatur admin memakai bawaan di bawah; setelan lama (hadir, menabung) tetap terbaca. */
  var SUMBER_ATURAN = { UMRAH: { nama: 'Daftar umrah', ket: 'Anggota berangkat umrah atas namanya sendiri, setiap keberangkatan', poin: 2, komisi: 1500000 },
    REFERENSI: { nama: 'Mereferensikan umrah', ket: 'Anggota mengajak orang lain ikut umrah', poin: 2, komisi: 1000000 },
    MENABUNG: { nama: 'Tabungan', ket: 'Setiap kelipatan setoran tabungan', poin: 1 }, HADIR: { nama: 'Hadir majelis', ket: 'Setiap kehadiran sah', poin: 1 },
    AKTIVASI: { nama: 'Resmi menjadi SM/ST', ket: 'Sekali saja, saat aktivasi pertama', poin: 1 } };
  var STATUS_KOMISI = { BELUM: 'Belum dibayar', DIBAYAR: 'Sudah dibayar', TINJAU: 'Perlu ditinjau', BATAL: 'Batal' };
  function bulat0(v, d) { var n = Math.round(Number(v)); return v === undefined || v === null || v === '' || !isFinite(n) ? d : Math.max(0, n); }
  function aturanPoin(v) {
    v = v || {}; var lama = { HADIR: v.hadir, MENABUNG: v.menabung }, h = v.hangus || {}, o = { sumber: {} };
    Object.keys(SUMBER_ATURAN).forEach(function (k) {
      var d = SUMBER_ATURAN[k], x = (v.sumber || {})[k] || (v.sumber ? {} : { poin: lama[k] });
      o.sumber[k] = { poin: bulat0(x.poin, d.poin), komisi: d.komisi === undefined ? 0 : bulat0(x.komisi, d.komisi), sm: x.sm !== false, st: x.st !== false, aktif: x.aktif !== false };
    });
    o.hadir = o.sumber.HADIR.aktif ? o.sumber.HADIR.poin : 0; o.menabung = o.sumber.MENABUNG.aktif ? o.sumber.MENABUNG.poin : 0;
    o.tabunganKelipatan = bulat0(v.tabunganKelipatan, 100000); o.tabunganDasar = v.tabunganDasar === 'ANGGOTA' ? 'ANGGOTA' : 'SEMUA';          /* SEMUA = semua setoran tercatat · ANGGOTA = sejak tanggal menjadi anggota */
    o.pengali = Object.assign({ MEMBERSHIP: 1, TRAVELPRENEUR: 1 }, v.pengali || {});
    o.pemicu = v.pemicu === 'TERCATAT' ? 'TERCATAT' : 'LUNAS'; o.sesama = v.sesama === true; o.mulai = parseTanggal(v.mulai) || '';
    /* SIKLUS = saldo kembali nol tiap N bulan sejak aktivasi · BULAN = tiap poin hangus N bulan sejak diperoleh · TIDAK = tidak hangus */
    var mode = ['SIKLUS', 'BULAN', 'TIDAK'].indexOf(h.mode) > -1 ? h.mode : 'SIKLUS';
    o.hangus = { mode: mode, aktif: mode === 'BULAN', bulan: bulat0(h.bulan, 12) || 12, siklus: bulat0(h.siklus, 24) || 24, mulai: mode === 'BULAN' ? s(h.mulai) : '' };
    o.periode = Array.isArray(v.periode) ? v.periode : []; o.papan = v.papan || 'semua';
    return o;
  }
  /* apakah sumber ini berlaku untuk jenis keanggotaannya */
  function sumberBerlaku(aturan, sumber, jenis) { var x = aturan.sumber[sumber]; return !!(x && x.aktif && (jenis === 'TRAVELPRENEUR' ? x.st : x.sm)); }

  /* ---- masa tukar per siklus, dihitung dari tanggal klik aktivasi pertama (kolom dibuat). Naik ke ST atau aktif kembali tidak memulai ulang.
   * Tanggal akhir masih bisa dipakai menukar; esok harinya siklus baru dimulai dari nol. Anggota nonaktif: dilihat pada hari ia dinonaktifkan. ---- */
  function tanggalPoin(x) { var a = s(x.aktifPada).slice(0, 10), t = s(x.tanggal).slice(0, 10); return a > t ? a : t; }
  function siklusPoin(agt, hangus, hari) {
    var bl = +(hangus || {}).siklus || 24, mulai = agt ? parseTanggal(s(agt.dibuat).slice(0, 10)) || parseTanggal(agt.tanggalAktif) : '';
    if (!mulai || (hangus || {}).mode !== 'SIKLUS') return null;
    hari = hari || hariIni();
    if (agt.status !== 'AKTIF') { var r = []; try { r = JSON.parse(agt.riwayat || '[]') || []; } catch (e) { } var b = r.filter(function (x) { return x.aksi === 'NONAKTIF'; }).pop(); if (b && s(b.w).slice(0, 10) < hari) hari = s(b.w).slice(0, 10); }
    var ke = 1, awal = '', akhir = tambahBulan(mulai, bl);
    while (hari > akhir && ke < 400) { awal = akhir; ke++; akhir = tambahBulan(mulai, bl * ke); }
    return { ke: ke, mulai: awal ? tambahHari(awal, 1) : mulai, awal: awal, akhir: akhir, sisa: selisihHari(hari, akhir), bulan: bl };
  }
  /* siklus yang sudah lewat → [{ akhir, jumlah }] saldo yang hangus di akhir masing-masing siklus */
  function siklusLewat(rows, agt, hangus, hari) {
    var sk = siklusPoin(agt, hangus, hari), out = []; if (!sk || sk.ke < 2) return out;
    var mulai = parseTanggal(s(agt.dibuat).slice(0, 10)) || parseTanggal(agt.tanggalAktif), awal = '';
    for (var i = 1; i < sk.ke; i++) {
      var akhir = tambahBulan(mulai, sk.bulan * i), n = 0;
      rows.forEach(function (x) { var t = tanggalPoin(x); if (x.status === 'AKTIF' && t > awal && t <= akhir && x.refId !== 'SIKLUS|' + x.profilId + '|' + akhir) n += +x.jumlah || 0; });
      out.push({ ke: i, akhir: akhir, jumlah: Math.max(0, n) }); awal = akhir;
    }
    return out;
  }
  function mulaiHangus(x, hangus) { var t = s(x.aktifPada) > s(x.tanggal) ? s(x.aktifPada) : s(x.tanggal); t = t.slice(0, 10); return s(hangus.mulai) > t ? s(hangus.mulai) : t; }
  /* sisa tiap perolehan setelah dipotong pemakaian (yang terlama terpakai dulu) → [{ x, sisa, hangus }] */
  function sisaPoin(rows, hangus) {
    var h = hangus || {}, pakai = 0, lot = [];
    rows.forEach(function (x) { if (x.status !== 'AKTIF') return; var n = +x.jumlah || 0; if (n < 0) pakai -= n; else if (n > 0) lot.push(x); });
    lot.sort(function (a, b) { var p = mulaiHangus(a, h), q = mulaiHangus(b, h); return p < q ? -1 : p > q ? 1 : a.id < b.id ? -1 : 1; });
    return lot.map(function (x) { var n = +x.jumlah, k = Math.min(n, pakai); pakai -= k; return { x: x, sisa: n - k, hangus: tambahBulan(mulaiHangus(x, h), +h.bulan || 12) }; }).filter(function (l) { return l.sisa > 0; });
  }
  /* statusAnggota: 'AKTIF' | 'NONAKTIF' | '' (bukan anggota) */
  function ringkasPoin(rows, statusAnggota, hari, hangus, agt) {
    var o = { saldo: 0, aktif: 0, tertahan: 0, beku: 0, tersedia: 0, akanHangus: 0, tglHangus: '', siklus: agt ? siklusPoin(agt, hangus, hari) : null }, awal = o.siklus ? o.siklus.awal : '';
    rows.forEach(function (x) { var n = +x.jumlah || 0; if (x.status === 'AKTIF') { if (!awal || tanggalPoin(x) > awal) o.saldo += n; }          /* hanya siklus yang sedang berjalan */
      else if (x.status === 'TERTAHAN') o.tertahan += n; });
    if (statusAnggota === 'NONAKTIF') o.beku = Math.max(0, o.saldo);
    else { o.aktif = Math.max(0, o.saldo); if (statusAnggota === 'AKTIF') o.tersedia = o.aktif; }
    if (hangus && hangus.aktif && o.tersedia) {
      var batas = tambahHari(hari || hariIni(), 30);
      sisaPoin(rows, hangus).forEach(function (l) { if (l.hangus > batas) return; o.akanHangus += l.sisa; if (!o.tglHangus || l.hangus < o.tglHangus) o.tglHangus = l.hangus; });
    }
    return o;
  }
  /* peringkat perolehan poin dalam satu periode; hanya anggota aktif; penyesuaian kantor tidak ikut dihitung */
  function leaderboard(rows, aktif, dari, sampai) {
    var per = {};
    rows.forEach(function (x) {
      var n = +x.jumlah || 0, t = s(x.tanggal).slice(0, 10);
      /* yang dihitung: semua poin yang diperoleh, termasuk penyesuaian kantor. Klaim dan poin hangus = pemakaian, tidak menurunkan peringkat */
      if (x.status !== 'AKTIF' || x.sumber === 'KLAIM' || (n <= 0 && x.sumber !== 'SESUAI') || !aktif[x.profilId] || t < dari || t > sampai) return;
      per[x.profilId] = (per[x.profilId] || 0) + n;
    });
    var out = Object.keys(per).filter(function (k) { return per[k] > 0; }).map(function (k) { return { profilId: k, poin: per[k] }; }).sort(function (a, b) { return b.poin - a.poin || (a.profilId < b.profilId ? -1 : 1); });
    out.forEach(function (x, i) { x.peringkat = i && out[i - 1].poin === x.poin ? out[i - 1].peringkat : i + 1; });
    return out;
  }
  /* 'semua' | 'bulan' | 'tahun' | id periode buatan admin → { nama, dari, sampai } */
  function periodePoin(pilih, daftar, hari) {
    hari = hari || hariIni();
    var p = (daftar || []).filter(function (x) { return x.id === pilih; })[0], th = hari.slice(0, 4), bl = hari.slice(0, 7);
    if (p) return { id: p.id, nama: p.nama, dari: p.dari, sampai: p.sampai };
    if (pilih === 'semua') return { id: 'semua', nama: 'Selama ini', dari: '', sampai: hari };
    if (pilih === 'tahun') return { id: 'tahun', nama: 'Tahun ' + th, dari: th + '-01-01', sampai: th + '-12-31' };
    return { id: 'bulan', nama: BULAN[+hari.slice(5, 7) - 1] + ' ' + th, dari: bl + '-01', sampai: tambahHari(tambahBulan(bl + '-01', 1), -1) };
  }

  /* ---------------- Agenda berulang ----------------
   * pola: PEKAN | DUA_PEKAN | BULAN (hari & pekan yang sama tiap bulan, mis. Ahad ke-2) */
  function tanggalBerulang(mulai, pola, sampai, maks) {
    var out = [], t = mulai, d = keDate(mulai), ke = Math.ceil(d.getUTCDate() / 7), hr = d.getUTCDay(), bl = mulai.slice(0, 7);
    maks = maks || 60;
    while (t && t <= sampai && out.length < maks) {
      out.push(t);
      if (pola === 'BULAN') {
        bl = tambahBulan(bl + '-01', 1).slice(0, 7);
        var tgl = 1 + (hr - keDate(bl + '-01').getUTCDay() + 7) % 7 + (ke - 1) * 7, akhir = +tambahHari(tambahBulan(bl + '-01', 1), -1).slice(8);
        if (tgl > akhir) tgl -= 7;                       /* pekan ke-5 tidak ada → pekan terakhir */
        t = bl + '-' + ('0' + tgl).slice(-2);
      } else t = tambahHari(t, pola === 'DUA_PEKAN' ? 14 : 7);
    }
    return out;
  }
  /* ---------------- Hadir / Tidak hadir ----------------
   * Peserta majelis = anggota Shahib aktif, berlabel Taklim, atau pernah hadir. Dihitung sejak ia bergabung,
   * terdaftar, atau pertama hadir (mana yang paling awal), supaya agenda sebelum itu tidak ditulis "Tidak hadir".
   * → { profilId: tanggal mulai } */
  function pesertaMajelis(profil, anggota, hadir, tglAgenda) {
    var mulai = {}, arsip = {};
    function catat(id, t) { t = s(t).slice(0, 10); if (!id || !t || arsip[id]) return; if (!mulai[id] || t < mulai[id]) mulai[id] = t; }
    profil.forEach(function (p) { if (p.arsip === 'YA') arsip[p.id] = 1; else if (p.anggotaMajelis === 'YA') catat(p.id, p.dibuat); });
    anggota.forEach(function (a) { if (a.status === 'AKTIF') catat(a.profilId, a.tanggalAktif || a.dibuat); });
    hadir.forEach(function (k) { if (k.status === 'SAH') catat(k.profilId, tglAgenda[k.agendaId]); });
    return mulai;
  }
  /* sebelum acaranya selesai, orang yang belum absen belum boleh ditulis "Tidak hadir" */
  function agendaSelesai(a, hari, jam) { return s(a.tanggal) < hari || (s(a.tanggal) === hari && !!s(a.jamTutup) && s(jam) > s(a.jamTutup)); }
  /* biasa hadir, lalu tertulis "Tidak hadir" di 3 kajian Rutin terakhir (yang sudah > 6 bulan tidak datang tidak dimunculkan) → [{ profilId, terakhir, kali, lewat, sejak }] */
  function tidakHadirBeruntun(agenda, hadir, hari, jumlah) {
    jumlah = jumlah || 3;
    var rutin = agenda.filter(function (a) { return a.jenis === 'RUTIN' && a.status !== 'BATAL' && s(a.tanggal) < hari; }).sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; });
    if (rutin.length < jumlah) return [];
    var batas = rutin[jumlah - 1].tanggal, sejak = tambahBulan(batas, -6), tgl = {}, per = {};
    agenda.forEach(function (a) { tgl[a.id] = a.tanggal; });
    hadir.forEach(function (k) {
      var t = tgl[k.agendaId]; if (k.status !== 'SAH' || !k.profilId || !t || t < sejak) return;
      var o = per[k.profilId] || (per[k.profilId] = { profilId: k.profilId, terakhir: '', kali: 0 });
      o.kali++; if (t > o.terakhir) o.terakhir = t;
    });
    return Object.keys(per).map(function (k) { return per[k]; }).filter(function (o) { return o.terakhir < batas; })
      .map(function (o) { o.lewat = rutin.filter(function (a) { return a.tanggal > o.terakhir; }).length; o.sejak = batas; return o; })
      .sort(function (a, b) { return a.lewat - b.lewat || b.kali - a.kali; });
  }

  /* ---------------- Paspor ---------------- */
  function cekPaspor(p, tglBerangkat, batasBulan) {
    if (!s(p.pasporHabis)) return null;
    var batas = tambahBulan(tglBerangkat || hariIni(), batasBulan == null ? 6 : +batasBulan);
    if (p.pasporHabis <= (tglBerangkat || hariIni())) return { tingkat: 'habis', pesan: 'Paspor sudah habis' + (tglBerangkat ? ' sebelum berangkat' : '') };
    if (p.pasporHabis < batas) return { tingkat: 'hampir', pesan: 'Masa paspor kurang dari ' + (batasBulan == null ? 6 : batasBulan) + ' bulan' + (tglBerangkat ? ' dari tanggal berangkat' : '') };
    return null;
  }

  /* ---------------- Jamaah wafat (v2.9.0) ----------------
   * Kolom Profil: wafat = '' | DILAPORKAN | WAFAT; wafatTgl = YYYY-MM-DD, YYYY-MM, atau YYYY (boleh hanya bulan/tahun).
   * Kolom nama tidak pernah diubah: awalan Alm./Almh. hanya ditambahkan saat ditampilkan, sesudah laporannya disahkan. */
  var SUMBER_WAFAT = { KELUARGA: 'Keluarga', RM: 'Relationship Manager', BERITA: 'Berita', LAINNYA: 'Lainnya' };
  function jkWafat(p) { if (p.jk) return p.jk; var i = nikInfo(p.nik); return i && i.sah ? i.jk : ''; }
  function awalanWafat(p) { return p && p.wafat === 'WAFAT' && !/^\s*ALMH?\b/i.test(s(p.nama)) ? (jkWafat(p) === 'P' ? 'Almh. ' : 'Alm. ') : ''; }
  function namaTampil(p) { return p ? awalanWafat(p) + s(p.nama) : ''; }
  function sebutanWafat(p) { return jkWafat(p) === 'P' ? 'Almarhumah' : 'Almarhum'; }
  /* tanggal wafat dari formulir atau Excel → YYYY-MM-DD | YYYY-MM | YYYY | '' (tidak terbaca) */
  function parseWafat(v) {
    if (typeof v === 'number' && v >= 1900 && v <= 2100 && v % 1 === 0) return String(v);
    var x = typeof v === 'string' ? s(v).toUpperCase().replace(/^(WAFAT|MENINGGAL( DUNIA)?|ALMH?|ALMARHUM(AH)?)[\s:.,-]*(PADA |TGL |TANGGAL |BULAN |TAHUN |TH )*/, '').replace(/\s+/g, ' ') : v, m;
    if (typeof x === 'string') {
      if (/^(19|20)\d\d$/.test(x)) return x;
      if ((m = x.match(/^((?:19|20)\d\d)[-\/.](\d{1,2})$/))) return +m[2] >= 1 && +m[2] <= 12 ? m[1] + '-' + pad(+m[2]) : '';
      if ((m = x.match(/^(\d{1,2})[-\/. ]((?:19|20)\d\d)$/))) return +m[1] >= 1 && +m[1] <= 12 ? m[2] + '-' + pad(+m[1]) : '';
      if ((m = x.match(/^([A-Z]{3,9})[-\/., ]*((?:19|20)\d\d)$/))) return PETA_BULAN[m[1]] ? m[2] + '-' + pad(PETA_BULAN[m[1]]) : '';
    }
    return parseTanggal(x);
  }
  /* isi sel kolom wafat → null (tidak wafat) | { tgl, ragu } ; ragu = ada tulisan yang tidak terbaca sebagai tanggal */
  function bacaWafat(v) {
    var t = s(v).toUpperCase(); if (!t || /^(-+|0|T|N|NO|TIDAK|BELUM|HIDUP|MASIH HIDUP|SEHAT|AKTIF)$/.test(t)) return null;
    var tgl = parseWafat(v); if (tgl) return { tgl: tgl, ragu: false };
    if (/^(YA|Y|YES|1|V|X|✓|√|✔|WAFAT|MENINGGAL|MENINGGAL DUNIA|ALM|ALMH|ALMARHUM|ALMARHUMAH)\.?$/.test(t)) return { tgl: '', ragu: false };
    return { tgl: '', ragu: true };
  }
  function fmtWafat(t, gaya) {
    t = s(t); if (/^\d{4}-\d{2}$/.test(t)) return (gaya === 'pendek' ? BULAN_P : BULAN)[+t.slice(5) - 1] + ' ' + t.slice(0, 4);
    return t.length === 10 ? fmtTanggal(t, gaya) : t;
  }
  /* hari terakhir yang mungkin; tanpa tanggal dipakai hari dilaporkan */
  function akhirWafat(p) {
    var t = s(p && p.wafatTgl); if (t.length === 10) return t;
    if (t.length === 7) return tambahHari(tambahBulan(t + '-01', 1), -1);
    return t.length === 4 ? t + '-12-31' : s(p && p.wafatPada).slice(0, 10);
  }
  /* usia sekarang; untuk yang wafat = usia saat wafat (null bila bulan wafatnya tidak diketahui) */
  function usiaOrang(p) { return !p || !p.tglLahir ? null : p.wafat !== 'WAFAT' ? usia(p.tglLahir) : s(p.wafatTgl).length >= 7 ? usia(p.tglLahir, akhirWafat(p)) : null; }
  function sesudahWafat(p, tanggal) { if (!p || p.wafat !== 'WAFAT') return false; var a = akhirWafat(p); return !!a && s(tanggal) > a; }

  /* ---------------- Hubungan keluarga ----------------
   * baris (profilId=A, jenis=J, terkaitId=B) artinya: "B adalah J dari A" */
  var HUBUNGAN = ['Suami', 'Istri', 'Ayah', 'Ibu', 'Anak', 'Saudara', 'Kakek', 'Nenek', 'Cucu', 'Mertua', 'Menantu', 'Lainnya'];
  function kebalikan(jenis, jkA) {
    switch (jenis) {
      case 'Suami': return 'Istri';
      case 'Istri': return 'Suami';
      case 'Ayah': case 'Ibu': return 'Anak';
      case 'Anak': return jkA === 'P' ? 'Ibu' : jkA === 'L' ? 'Ayah' : 'Orang tua';
      case 'Kakek': case 'Nenek': return 'Cucu';
      case 'Cucu': return jkA === 'P' ? 'Nenek' : jkA === 'L' ? 'Kakek' : 'Kakek/Nenek';
      case 'Mertua': return 'Menantu';
      case 'Menantu': return 'Mertua';
      case 'Saudara': return 'Saudara';
      default: return 'Lainnya';
    }
  }

  /* ---------------- Pengenalan kolom Excel ---------------- */
  var BIDANG = {
    nama: 'Nama lengkap', nik: 'NIK', jk: 'Jenis kelamin', tempatLahir: 'Tempat lahir', tglLahir: 'Tanggal lahir', ttl: 'Tempat & tanggal lahir',
    alamat: 'Alamat', kabupaten: 'Kabupaten/Kota', provinsi: 'Provinsi', hp: 'Nomor HP', email: 'Email', namaAyah: 'Nama ayah',
    kewarganegaraan: 'Kewarganegaraan', statusNikah: 'Status nikah', pendidikan: 'Pendidikan', pekerjaan: 'Pekerjaan',
    paspor: 'Nomor paspor', pasporKota: 'Kota terbit paspor', pasporTerbit: 'Tanggal terbit paspor', pasporHabis: 'Tanggal habis paspor',
    bpjs: 'BPJS', relasi: 'Relasi (peran atau hubungan)', paket: 'Paket', kamar: 'Kamar', visaNo: 'Nomor visa', polis: 'Nomor polis',
    icv: 'Nomor ICV', keterangan: 'Keterangan', wafatTgl: 'Tanggal wafat', abaikan: '— Abaikan kolom ini —'
  };
  var SINONIM = {
    nama: ['FULL NAME', 'NAMA', 'NAMA LENGKAP', 'NAMA JAMAAH', 'NAMA JAMA AH', "NAMA JAMA'AH", 'NAME', 'NAMA SESUAI PASPOR', 'PASSENGER NAME', 'NAMA PESERTA', 'GIVEN NAME'],
    nik: ['NIK', 'NO KTP', 'NOMOR KTP', 'NIK KTP', 'NO NIK', 'NOMOR NIK', 'ID NUMBER', 'NOMOR INDUK KEPENDUDUKAN', 'KTP'],
    jk: ['GEN', 'GENDER', 'JK', 'JENIS KELAMIN', 'L P', 'SEX', 'KELAMIN'],
    tempatLahir: ['PLACE OF BIRTH', 'TEMPAT LAHIR', 'POB', 'BIRTH PLACE', 'TMP LAHIR', 'TEMPAT'],
    tglLahir: ['DATE OF BIRTH', 'TANGGAL LAHIR', 'TGL LAHIR', 'DOB', 'BIRTH DATE', 'BIRTHDATE', 'TGL LHR'],
    ttl: ['TTL', 'TEMPAT TANGGAL LAHIR', 'TEMPAT TGL LAHIR', 'TEMPAT DAN TANGGAL LAHIR'],
    alamat: ['ALAMAT', 'ADDRESS', 'ALAMAT LENGKAP', 'DOMISILI', 'ALAMAT RUMAH'],
    kabupaten: ['KABUPATEN', 'KAB KOTA', 'KOTA KABUPATEN', 'KOTA', 'CITY'],
    provinsi: ['PROVINSI', 'PROPINSI', 'PROVINCE'],
    hp: ['HP', 'NO HP', 'NOMOR HP', 'TELEPON', 'NO TELP', 'NO TELEPON', 'TELP', 'WA', 'NO WA', 'NOMOR WA', 'WHATSAPP', 'PHONE', 'MOBILE', 'PHONE NUMBER', 'HANDPHONE', 'KONTAK'],
    email: ['EMAIL', 'E MAIL', 'SUREL'],
    namaAyah: ['NAMA AYAH', 'FATHER NAME', 'FATHER S NAME', "FATHER'S NAME", 'AYAH', 'NAMA AYAH KANDUNG'],
    kewarganegaraan: ['NATIONALITY', 'KEWARGANEGARAAN', 'WARGA NEGARA', 'WN'],
    statusNikah: ['STATUS NIKAH', 'STATUS PERKAWINAN', 'MARITAL STATUS', 'STATUS KAWIN'],
    pendidikan: ['PENDIDIKAN', 'EDUCATION', 'PENDIDIKAN TERAKHIR'],
    pekerjaan: ['PEKERJAAN', 'OCCUPATION', 'PROFESSION', 'PROFESI'],
    paspor: ['PASPOR OF NUMBER', 'PASSPORT OF NUMBER', 'PASSPORT NO', 'PASSPORT NUMBER', 'NO PASPOR', 'NOMOR PASPOR', 'PASPOR', 'PASSPORT', 'NO PASSPORT', 'PASPOR NO'],
    pasporKota: ['PLACE OF ISSUED', 'PLACE OF ISSUE', 'KOTA TERBIT', 'TEMPAT TERBIT', 'KANTOR IMIGRASI', 'ISSUING OFFICE', 'ISSUED AT', 'TEMPAT DIKELUARKAN'],
    pasporTerbit: ['DATE OF ISSUED', 'DATE OF ISSUE', 'TGL TERBIT', 'TANGGAL TERBIT', 'ISSUED DATE', 'ISSUE DATE', 'TGL DIKELUARKAN', 'TANGGAL DIKELUARKAN'],
    pasporHabis: ['DATE OF EXPIRED', 'DATE OF EXPIRY', 'EXPIRED', 'EXPIRY DATE', 'EXPIRED DATE', 'TGL HABIS', 'TANGGAL HABIS', 'MASA BERLAKU', 'BERLAKU SAMPAI', 'BERLAKU HINGGA', 'EXP', 'EXP DATE', 'EXPIRY'],
    bpjs: ['BPJS', 'NO BPJS', 'NOMOR BPJS'],
    relasi: ['RELATION', 'RELASI', 'HUBUNGAN', 'KETERANGAN HUBUNGAN', 'HUB', 'MAHRAM', 'STATUS KELUARGA'],
    paket: ['PAKET', 'PACKAGE', 'JENIS PAKET'],
    kamar: ['KAMAR', 'ROOM', 'TIPE KAMAR', 'ROOM TYPE'],
    visaNo: ['NO VISA', 'NOMOR VISA', 'VISA NUMBER', 'VISA NO', 'VISA'],
    polis: ['NO POLIS', 'NOMOR POLIS', 'POLICY', 'POLICY NUMBER', 'POLIS'],
    icv: ['ICV', 'NO ICV', 'NOMOR ICV', 'SERTIFIKAT VAKSIN', 'NO SERTIFIKAT VAKSIN'],
    keterangan: ['KETERANGAN', 'CATATAN', 'REMARK', 'REMARKS', 'NOTE', 'NOTES', 'KET'],
    wafatTgl: ['WAFAT', 'TANGGAL WAFAT', 'TGL WAFAT', 'MENINGGAL', 'MENINGGAL DUNIA', 'TANGGAL MENINGGAL', 'TGL MENINGGAL', 'ALMARHUM', 'DATE OF DEATH'],
    abaikan: ['NO', 'NO URUT', 'NOMOR URUT', 'NOMOR', 'TITLE', 'MR MRS', 'USIA', 'AGE', 'UMUR', 'TTD', 'TANDA TANGAN', 'PARAF']
  };
  var _indeksSinonim = null;
  function indeksSinonim() {
    if (_indeksSinonim) return _indeksSinonim;
    _indeksSinonim = {};
    Object.keys(SINONIM).forEach(function (f) { SINONIM[f].forEach(function (x) { _indeksSinonim[normTeks(x).replace(/'/g, '')] = f; }); });
    return _indeksSinonim;
  }
  function normJudul(h) { return normTeks(h).replace(/'/g, ''); }
  /* peta: kolom yang pernah ditanyakan dan diingat { "JUDUL": "bidang" } */
  function tebakKolom(judulKolom, peta) {
    var k = normJudul(judulKolom); if (!k) return '';
    if (peta && peta[k]) return peta[k];
    var idx = indeksSinonim();
    if (idx[k]) return idx[k];
    /* judul panjang yang mengandung sinonim, mis. "NOMOR PASPOR JAMAAH" */
    var terbaik = '', panjang = 0;
    Object.keys(idx).forEach(function (x) {
      if (x.length >= 4 && x.length > panjang && (' ' + k + ' ').indexOf(' ' + x + ' ') > -1) { terbaik = idx[x]; panjang = x.length; }
    });
    return terbaik;
  }
  /* tebak dari isi kolom bila judul tidak dikenali */
  function tebakIsi(nilai) {
    var v = nilai.map(s).filter(Boolean).slice(0, 25); if (!v.length) return '';
    function porsi(fn) { return v.filter(fn).length / v.length; }
    if (porsi(function (x) { return nikValid(normNik(x)); }) > 0.7) return 'nik';
    if (porsi(function (x) { return pasporIndonesia(x); }) > 0.7) return 'paspor';
    if (porsi(function (x) { return !!normJk(x); }) > 0.8) return 'jk';
    if (porsi(function (x) { return !!normHp(x) && /^(\+?62|0)8/.test(x.replace(/[^0-9+]/g, '')); }) > 0.7) return 'hp';
    return '';
  }
  /* cari baris judul: baris (dari 25 baris pertama) dengan kecocokan judul terbanyak */
  function cariBarisJudul(baris, peta) {
    var terbaik = -1, skor = 0;
    for (var i = 0; i < Math.min(25, baris.length); i++) {
      var r = baris[i] || [], n = 0, terisi = 0;
      for (var j = 0; j < r.length; j++) { if (s(r[j])) { terisi++; if (tebakKolom(r[j], peta)) n++; } }
      if (n >= 2 && n > skor && n / Math.max(terisi, 1) >= 0.4) { skor = n; terbaik = i; }
    }
    return terbaik;
  }
  /* "PERIODE 31 AGUSTUS - 11 SEPTEMBER 2025" → {mulai:'2025-08-31', selesai:'2025-09-11'} */
  function tebakPeriode(teks) {
    var t = normTeks(teks);
    var m = t.match(/(\d{1,2})\s*([A-Z]+)?\s*(\d{4})?\s+(?:S D|SD|SAMPAI|HINGGA|-)?\s*(\d{1,2})\s+([A-Z]+)\s+(\d{4})/);
    if (!m) { m = t.match(/(\d{1,2}) ([A-Z]+) (\d{4})/); if (!m) return null; var b = PETA_BULAN[m[2]]; return b ? { mulai: iso(m[3], b, m[1]), selesai: '' } : null; }
    var b2 = PETA_BULAN[m[5]]; if (!b2) return null;
    var y2 = +m[6], b1 = m[2] ? PETA_BULAN[m[2]] : b2, y1 = m[3] ? +m[3] : (b1 > b2 ? y2 - 1 : y2);
    if (!b1) return null;
    return { mulai: iso(y1, b1, m[1]), selesai: iso(y2, b2, m[4]) };
  }
  var PERAN = ['JAMAAH', 'TOUR LEADER', 'MUTHAWWIF', 'PEMBIMBING', 'PETUGAS'];
  /* nilai kolom RELATION: peran petugas atau hubungan keluarga */
  function bacaRelasi(v) {
    var t = normTeks(v);
    if (!t) return { peran: 'JAMAAH', hubungan: '' };
    if (/TOUR ?LEADER|^TL$/.test(t)) return { peran: 'TOUR LEADER', hubungan: '' };
    if (/MUTHAW+IF|MUTOWIF|MUTAWIF/.test(t)) return { peran: 'MUTHAWWIF', hubungan: '' };
    if (/PEMBIMBING|USTADZ|USTAD/.test(t)) return { peran: 'PEMBIMBING', hubungan: '' };
    if (/PETUGAS|CREW|STAFF|STAF/.test(t)) return { peran: 'PETUGAS', hubungan: '' };
    if (/^(JAMAAH|JAMA AH|PESERTA|SELF|DIRI SENDIRI|KEPALA KELUARGA|KK)$/.test(t)) return { peran: 'JAMAAH', hubungan: '' };
    return { peran: 'JAMAAH', hubungan: judul(v) };
  }
  /* label Google Kontak per keberangkatan: "2024-SEP", "2025-AGU (2)" → {th, bl} */
  function bacaLabelBerangkat(nama) {
    var t = normTeks(nama), m = t.match(/(20\d\d)\s*([A-Z]{3,9})/) || t.match(/([A-Z]{3,9})\s*(20\d\d)/);
    if (!m) return null;
    var th = /^\d/.test(m[1]) ? +m[1] : +m[2], bl = PETA_BULAN[/^\d/.test(m[1]) ? m[2] : m[1]];
    return bl ? { th: th, bl: bl } : null;
  }

  /* ---------------- Pesan ---------------- */
  function sapaan(p) { return p && p.jk === 'P' ? 'Ibu' : p && p.jk === 'L' ? 'Bapak' : 'Bapak/Ibu'; }
  function isiTemplate(t, v) { return s(t).replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? String(v[k]) : m; }); }

  return {
    BULAN: BULAN, BULAN_P: BULAN_P, HARI: HARI, BERKAS_UTAMA: BERKAS_UTAMA, BERKAS_PROFIL: BERKAS_PROFIL, BERKAS_GRUP: BERKAS_GRUP,
    ISIAN_LENGKAP: ISIAN_LENGKAP, NAMA_STATUS: NAMA_STATUS, HUBUNGAN: HUBUNGAN, BIDANG: BIDANG, PERAN: PERAN, LABEL_MANUAL: LABEL_MANUAL,
    s: s, normTeks: normTeks, normNama: normNama, kemiripan: kemiripan, kataSama: kataSama, normPeserta: normPeserta, miripNama: miripNama, levenshtein: levenshtein, inisial: inisial, judul: judul,
    normNik: normNik, nikValid: nikValid, nikInfo: nikInfo, normPaspor: normPaspor, pasporValid: pasporValid, pasporIndonesia: pasporIndonesia,
    normJk: normJk, normHp: normHp, hpValid: hpValid, hp62: hp62, fmtHp: fmtHp, samarkanNik: samarkanNik, samarkanPaspor: samarkanPaspor,
    iso: iso, parseTanggal: parseTanggal, hariIni: hariIni, keDate: keDate, tambahBulan: tambahBulan, tambahHari: tambahHari, selisihHari: selisihHari,
    fmtTanggal: fmtTanggal, usia: usia, kabisat: kabisat, tglUltah: tglUltah, hijriah: hijriah, hijriBagian: hijriBagian, daftarHijri: daftarHijri, cekHijri: cekHijri, namaBulanHijri: namaBulanHijri, bulanHijriSesudah: bulanHijriSesudah, wilayah: wilayah,
    hitungSkor: hitungSkor, daftarKurang: daftarKurang, statusData: statusData, berkasAda: berkasAda, berkasTanda: berkasTanda, petugasGrup: petugasGrup, validasiProfil: validasiProfil,
    adalahAlumni: adalahAlumni, labelProfil: labelProfil, labelAnggota: labelAnggota, kebutuhan: kebutuhan, KEBUTUHAN: KEBUTUHAN, AWALAN_KODE: AWALAN_KODE, kodeAnggota: kodeAnggota, isiQr: isiQr, alamatQr: alamatQr, kodeDariQr: kodeDariQr, bacaKode: bacaKode,
    namaSingkat: namaSingkat, SUMBER_POIN: SUMBER_POIN, SUMBER_ATURAN: SUMBER_ATURAN, STATUS_KOMISI: STATUS_KOMISI, aturanPoin: aturanPoin, sumberBerlaku: sumberBerlaku, siklusPoin: siklusPoin, siklusLewat: siklusLewat, tanggalPoin: tanggalPoin, sisaPoin: sisaPoin, ringkasPoin: ringkasPoin, leaderboard: leaderboard, periodePoin: periodePoin, tanggalBerulang: tanggalBerulang, tidakHadirBeruntun: tidakHadirBeruntun, pesertaMajelis: pesertaMajelis, agendaSelesai: agendaSelesai,
    SUMBER_WAFAT: SUMBER_WAFAT, namaTampil: namaTampil, awalanWafat: awalanWafat, sebutanWafat: sebutanWafat, parseWafat: parseWafat, bacaWafat: bacaWafat, fmtWafat: fmtWafat, akhirWafat: akhirWafat, usiaOrang: usiaOrang, sesudahWafat: sesudahWafat, tahapan: tahapan, cekPaspor: cekPaspor, kebalikan: kebalikan, ringkasFollowUp: ringkasFollowUp, hitungKelipatan: hitungKelipatan,
    normJudul: normJudul, tebakKolom: tebakKolom, tebakIsi: tebakIsi, cariBarisJudul: cariBarisJudul, tebakPeriode: tebakPeriode,
    bacaRelasi: bacaRelasi, bacaLabelBerangkat: bacaLabelBerangkat, sapaan: sapaan, isiTemplate: isiTemplate
  };
})();
if (typeof window !== 'undefined') window.Bersama = Bersama;
