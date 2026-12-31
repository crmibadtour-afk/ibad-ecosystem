/* =====================================================================
 * manifest.js — manifest otomatis dari data peserta (dibuat di perangkat)
 * General · Visa · Airlines · Asuransi · Vaksin · Daftar hadir · SISKOPATUH (template)
 * Sebelum mengunduh, data yang masih kosong per jamaah ditampilkan.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;
  var URUT_PERAN = { 'TOUR LEADER': 0, MUTHAWWIF: 1, PEMBIMBING: 2, PETUGAS: 3, JAMAAH: 4 };
  var BULAN_BESAR = B.BULAN.map(function (b) { return b.toUpperCase(); });

  function barisGrup(g) {
    var t = Data.T(), ps = (t.pesertaGrup.get(g.id) || []).slice();
    var urutan = {}; ps.forEach(function (s, i) { urutan[s.id] = i; });
    ps.sort(function (a, b) { return (URUT_PERAN[a.peran] == null ? 4 : URUT_PERAN[a.peran]) - (URUT_PERAN[b.peran] == null ? 4 : URUT_PERAN[b.peran]) || urutan[a.id] - urutan[b.id]; });
    return ps.map(function (s) { return { s: s, p: DB.t.Profil.get(s.profilId) || { id: s.profilId, nama: '(profil tidak tersedia)' } }; });
  }
  function relasi(g, r, idGrup) {
    if (r.s.peran && r.s.peran !== 'JAMAAH') return r.s.peran;
    if (r.s.hubungan) return String(r.s.hubungan).toUpperCase();
    var rel = (Data.T().hub.get(r.p.id) || []).filter(function (h) { return idGrup[h.lain]; })[0];
    if (rel) { var x = DB.t.Profil.get(rel.lain); return (rel.jenis + ' ' + (x ? x.nama : '')).toUpperCase(); }
    return 'JAMAAH';
  }
  function namaPetugas(g, k) { return (W.petugasGrup ? W.petugasGrup(g, k) : B.petugasGrup(g, k)).map(function (x) { return up(x.nama); }).join(', '); }
  function periode(g) {
    var a = B.keDate(g.tanggal), b = B.keDate(g.tanggalPulang);
    if (!a) return '';
    var da = a.getUTCDate(), ma = BULAN_BESAR[a.getUTCMonth()], ya = a.getUTCFullYear();
    if (!b) return 'PERIODE ' + da + ' ' + ma + ' ' + ya;
    var db = b.getUTCDate(), mb = BULAN_BESAR[b.getUTCMonth()], yb = b.getUTCFullYear();
    if (ya !== yb) return 'PERIODE ' + da + ' ' + ma + ' ' + ya + ' - ' + db + ' ' + mb + ' ' + yb;
    if (ma === mb) return 'PERIODE ' + da + ' - ' + db + ' ' + mb + ' ' + yb;
    return 'PERIODE ' + da + ' ' + ma + ' - ' + db + ' ' + mb + ' ' + yb;
  }
  function judulSapa(p, refTgl) {
    var u = B.usia(p.tglLahir, refTgl);
    if (p.jk === 'L') return u != null && u < 12 ? 'MSTR' : 'MR';
    if (p.jk === 'P') return u != null && u < 12 ? 'MISS' : (/belum/i.test(p.statusNikah || '') ? 'MS' : 'MRS');
    return '';
  }
  function jenisPenumpang(p, ref) { var u = B.usia(p.tglLahir, ref); return u == null ? '' : u < 2 ? 'INF' : u < 12 ? 'CHD' : 'ADT'; }
  function up(v) { return String(v || '').toUpperCase(); }

  var JENIS = {
    general: { nama: 'General', ket: 'Identitas, alamat, dan data paspor', wajib: ['nama', 'nik', 'jk', 'tempatLahir', 'tglLahir', 'alamat', 'paspor', 'pasporKota', 'pasporTerbit', 'pasporHabis'],
      buat: function (g, rows, idGrup) {
        return { sheet: 'MANIFEST GENERAL', judul: ["MANIFEST JAMA'AH UMRAH PT. IBADURRAHMAN TUR INDONESIA", periode(g)],
          kolom: [{ judul: 'NO', lebar: 5, jenis: 'angka' }, { judul: 'FULL NAME', lebar: 32 }, { judul: 'NIK', lebar: 20, tengah: 1 }, { judul: 'GEN', lebar: 6, tengah: 1 }, { judul: 'PLACE OF BIRTH', lebar: 16 },
            { judul: 'DATE OF BIRTH', lebar: 13, jenis: 'tanggal' }, { judul: 'ALAMAT', lebar: 48 }, { judul: 'PASPOR OF NUMBER', lebar: 14, tengah: 1 }, { judul: 'PLACE OF ISSUED', lebar: 16 },
            { judul: 'DATE OF ISSUED', lebar: 13, jenis: 'tanggal' }, { judul: 'DATE OF EXPIRED', lebar: 13, jenis: 'tanggal' }, { judul: 'RELATION', lebar: 22 }],
          baris: rows.map(function (r, i) { var p = r.p; return [i + 1, up(p.nama), p.nik || '', p.jk === 'L' ? 'M' : p.jk === 'P' ? 'F' : '', up(p.tempatLahir), p.tglLahir, up(p.alamat), p.paspor || '', up(p.pasporKota), p.pasporTerbit, p.pasporHabis, relasi(g, r, idGrup)]; }) };
      } },
    visa: { nama: 'Visa', ket: 'Penerbangan, hotel, Tour Leader, Muthawwif, usia, paspor, hubungan', wajib: ['nama', 'jk', 'tglLahir', 'paspor', 'pasporTerbit', 'pasporHabis'],
      buat: function (g, rows, idGrup) {
        return { sheet: 'MANIFEST VISA', judul: ['MANIFEST VISA UMRAH', up(g.nama) + ' · ' + periode(g)],
          info: ['Penerbangan : ' + ([g.maskapai, g.penerbangan].filter(Boolean).join(' ') || '-'),
            'Hotel Makkah : ' + (g.hotelMakkah || (!g.hotelMadinah ? g.hotel : '') || '-'), 'Hotel Madinah : ' + (g.hotelMadinah || '-'),
            'Tour Leader : ' + (namaPetugas(g, 'tourLeader') || '-'), 'Muthawwif : ' + (namaPetugas(g, 'muthawwif') || '-')],
          kolom: [{ judul: 'NO', lebar: 5, jenis: 'angka' }, { judul: 'FULL NAME', lebar: 32 }, { judul: 'TITLE', lebar: 7, tengah: 1 }, { judul: 'AGE', lebar: 6, jenis: 'angka' }, { judul: 'DATE OF BIRTH', lebar: 13, jenis: 'tanggal' },
            { judul: 'PASSPORT NO', lebar: 14, tengah: 1 }, { judul: 'DATE OF ISSUE', lebar: 13, jenis: 'tanggal' }, { judul: 'DATE OF EXPIRY', lebar: 13, jenis: 'tanggal' }, { judul: 'PLACE OF ISSUE', lebar: 16 }, { judul: 'RELATION', lebar: 24 }],
          baris: rows.map(function (r, i) { var p = r.p, u = B.usia(p.tglLahir, g.tanggal); return [i + 1, up(p.nama), judulSapa(p, g.tanggal), u == null ? '' : u, p.tglLahir, p.paspor || '', p.pasporTerbit, p.pasporHabis, up(p.pasporKota), relasi(g, r, idGrup)]; }) };
      } },
    airlines: { nama: 'Airlines', ket: 'Title, nama, tanggal lahir, kewarganegaraan, paspor, HP', wajib: ['nama', 'jk', 'tglLahir', 'paspor', 'pasporHabis', 'hp'],
      buat: function (g, rows) {
        return { sheet: 'MANIFEST AIRLINES', judul: ['PASSENGER MANIFEST', up(g.nama) + ' · ' + [g.maskapai, g.penerbangan].filter(Boolean).join(' ') + ' · ' + B.fmtTanggal(g.tanggal, 'manifest')],
          kolom: [{ judul: 'NO', lebar: 5, jenis: 'angka' }, { judul: 'TITLE', lebar: 7, tengah: 1 }, { judul: 'FULL NAME', lebar: 32 }, { judul: 'PAX', lebar: 6, tengah: 1 }, { judul: 'DATE OF BIRTH', lebar: 13, jenis: 'tanggal' },
            { judul: 'NATIONALITY', lebar: 13 }, { judul: 'PASSPORT NO', lebar: 14, tengah: 1 }, { judul: 'DATE OF EXPIRY', lebar: 13, jenis: 'tanggal' }, { judul: 'MOBILE', lebar: 16, tengah: 1 }],
          baris: rows.map(function (r, i) { var p = r.p; return [i + 1, judulSapa(p, g.tanggal), up(p.nama), jenisPenumpang(p, g.tanggal), p.tglLahir, up(p.kewarganegaraan || 'Indonesia'), p.paspor || '', p.pasporHabis, p.hp ? B.hp62(p.hp) : '']; }) };
      } },
    asuransi: { nama: 'Asuransi', ket: 'NIK, nama, tempat dan tanggal lahir, paspor, nomor polis', wajib: ['nik', 'nama', 'tempatLahir', 'tglLahir', 'jk', 'paspor', 's.polis'],
      buat: function (g, rows) {
        return { sheet: 'DATA ASURANSI', judul: ['DATA PESERTA ASURANSI PERJALANAN', up(g.nama) + ' · ' + periode(g)],
          kolom: [{ judul: 'NO', lebar: 5, jenis: 'angka' }, { judul: 'NIK', lebar: 20, tengah: 1 }, { judul: 'NAMA', lebar: 32 }, { judul: 'TEMPAT LAHIR', lebar: 16 }, { judul: 'TANGGAL LAHIR', lebar: 13, jenis: 'tanggal' },
            { judul: 'JENIS KELAMIN', lebar: 13, tengah: 1 }, { judul: 'NO PASPOR', lebar: 14, tengah: 1 }, { judul: 'NO POLIS', lebar: 20, tengah: 1 }],
          baris: rows.map(function (r, i) { var p = r.p; return [i + 1, p.nik || '', up(p.nama), up(p.tempatLahir), p.tglLahir, U.jk(p.jk).toUpperCase().replace('—', ''), p.paspor || '', r.s.polis || '']; }) };
      } },
    vaksin: { nama: 'Vaksin', ket: 'Nama, tanggal lahir, paspor, nomor ICV, penerbangan', wajib: ['nama', 'tglLahir', 'paspor', 's.icv'],
      buat: function (g, rows) {
        return { sheet: 'DATA ICV', judul: ['DATA SERTIFIKAT VAKSIN (ICV)', up(g.nama) + ' · ' + periode(g)],
          kolom: [{ judul: 'NO', lebar: 5, jenis: 'angka' }, { judul: 'NAMA', lebar: 32 }, { judul: 'TANGGAL LAHIR', lebar: 13, jenis: 'tanggal' }, { judul: 'NO PASPOR', lebar: 14, tengah: 1 }, { judul: 'NO ICV', lebar: 18, tengah: 1 },
            { judul: 'TRAVEL', lebar: 14 }, { judul: 'TANGGAL BERANGKAT', lebar: 14, jenis: 'tanggal' }, { judul: 'NO PENERBANGAN', lebar: 15, tengah: 1 }],
          baris: rows.map(function (r, i) { var p = r.p; return [i + 1, up(p.nama), p.tglLahir, p.paspor || '', r.s.icv || '', 'IBAD TOUR', g.tanggal, up(g.penerbangan)]; }) };
      } },
    hadir: { nama: 'Daftar hadir', ket: 'Kehadiran, bagasi, kabin, keterangan', wajib: ['nama'],
      buat: function (g, rows) {
        return { sheet: 'DAFTAR HADIR', judul: ['DAFTAR HADIR JAMAAH', up(g.nama) + ' · ' + periode(g)],
          kolom: [{ judul: 'NO', lebar: 5, jenis: 'angka' }, { judul: 'NAMA', lebar: 32 }, { judul: 'PERAN', lebar: 14 }, { judul: 'NO HP', lebar: 16, tengah: 1 }, { judul: 'KEHADIRAN', lebar: 12, tengah: 1 }, { judul: 'BAGASI', lebar: 10, tengah: 1 }, { judul: 'KABIN', lebar: 10, tengah: 1 }, { judul: 'KETERANGAN', lebar: 28 }],
          baris: rows.map(function (r, i) { var p = r.p; return [i + 1, up(p.nama), U.peran(r.s.peran).toUpperCase(), p.hp ? B.fmtHp(p.hp) : '', r.s.hadir || '', r.s.bagasi || '', r.s.kabin || '', r.s.keterangan || '']; }) };
      } }
  };
  var NAMA_ISIAN = Object.assign({}, B.BIDANG, { 's.polis': 'Nomor polis', 's.icv': 'Nomor ICV' });
  /* Kartu berkas bisa diatur admin di Pengaturan → Berkas grup: tampil/sembunyi,
     judul, keterangan, dan isian mana yang dihitung wajib untuk status "Lengkap". */
  function aturan() { return Data.pengaturanJson('berkasGrup', {}) || {}; }
  function kartu(j) {
    var def = JENIS[j] || { nama: j, ket: '', wajib: [] }, a = aturan()[j] || {};
    var w = Array.isArray(a.wajib) ? a.wajib.filter(function (x) { return NAMA_ISIAN[x]; }) : null;
    return { kode: j, nama: a.judul || def.nama, ket: a.ket === undefined ? def.ket : a.ket, wajib: w && w.length ? w : def.wajib, aktif: a.aktif !== false };
  }
  function kartuAktif() { return Object.keys(JENIS).filter(function (j) { return aturan()[j] ? aturan()[j].aktif !== false : true; }); }
  function kurang(jenis, rows) {
    var w = kartu(jenis).wajib;
    return rows.map(function (r) {
      var k = w.filter(function (f) {
        if (f.indexOf('s.') === 0) return !String(r.s[f.slice(2)] || '').trim();
        if (f === 'nik') return !B.nikValid(r.p.nik);
        if (f === 'hp') return !B.hpValid(r.p.hp);
        return !String(r.p[f] || '').trim();
      });
      return { r: r, kurang: k };
    }).filter(function (x) { return x.kurang.length; });
  }

  /* ---------------- SISKOPATUH (template unggahan kantor) ---------------- */
  var ISIAN_SISKO = [['abaikan', '— Kosongkan —'], ['no', 'Nomor urut'], ['nama', 'Nama lengkap'], ['nik', 'NIK'], ['jkLP', 'Jenis kelamin (L/P)'], ['jkMF', 'Jenis kelamin (M/F)'], ['jkTeks', 'Jenis kelamin (teks)'],
    ['tempatLahir', 'Tempat lahir'], ['tglLahir', 'Tanggal lahir'], ['usia', 'Usia'], ['alamat', 'Alamat'], ['kabupaten', 'Kabupaten/Kota'], ['provinsi', 'Provinsi'], ['hp', 'Nomor HP'], ['email', 'Email'],
    ['namaAyah', 'Nama ayah'], ['kewarganegaraan', 'Kewarganegaraan'], ['statusNikah', 'Status nikah'], ['pendidikan', 'Pendidikan'], ['pekerjaan', 'Pekerjaan'], ['paspor', 'Nomor paspor'],
    ['pasporKota', 'Kota terbit paspor'], ['pasporTerbit', 'Tanggal terbit paspor'], ['pasporHabis', 'Tanggal habis paspor'], ['bpjs', 'BPJS'], ['title', 'Title (MR/MRS)'], ['peran', 'Peran'],
    ['relasi', 'Hubungan/relasi'], ['paket', 'Paket'], ['kamar', 'Kamar'], ['visaNo', 'Nomor visa'], ['polis', 'Nomor polis'], ['icv', 'Nomor ICV'], ['grupNama', 'Nama grup'],
    ['tanggalBerangkat', 'Tanggal berangkat'], ['tanggalPulang', 'Tanggal pulang'], ['maskapai', 'Maskapai'], ['penerbangan', 'Nomor penerbangan']];
  var LABEL_SISKO = {}; ISIAN_SISKO.forEach(function (x) { LABEL_SISKO[x[0]] = x[1]; });
  var TANGGAL_SISKO = { tglLahir: 1, pasporTerbit: 1, pasporHabis: 1, tanggalBerangkat: 1, tanggalPulang: 1 };
  function tebakSisko(judul, peta) {
    var k = B.normJudul(judul); if (!k) return '';
    if (peta[k]) return peta[k];
    if (/^(NO|NO URUT|NOMOR)$/.test(k)) return 'no';
    if (/JENIS KELAMIN|GENDER|^JK$|^SEX$/.test(k)) return 'jkLP';
    if (/TANGGAL BERANGKAT|TGL BERANGKAT|KEBERANGKATAN/.test(k)) return 'tanggalBerangkat';
    if (/TANGGAL PULANG|TGL PULANG|KEPULANGAN/.test(k)) return 'tanggalPulang';
    if (/^TITLE$|^GELAR$/.test(k)) return 'title';
    if (/^USIA|^UMUR|^AGE/.test(k)) return 'usia';
    var t = B.tebakKolom(judul, {}); return t && t !== 'abaikan' && t !== 'relasi' && t !== 'ttl' ? t : t === 'relasi' ? 'relasi' : '';
  }
  function nilaiSisko(f, g, r, i, idGrup) {
    var p = r.p, s = r.s;
    switch (f) {
      case 'no': return i + 1; case 'jkLP': return p.jk || ''; case 'jkMF': return p.jk === 'L' ? 'M' : p.jk === 'P' ? 'F' : ''; case 'jkTeks': return p.jk ? U.jk(p.jk) : '';
      case 'usia': var u = B.usia(p.tglLahir, g.tanggal); return u == null ? '' : u; case 'title': return judulSapa(p, g.tanggal); case 'peran': return U.peran(s.peran);
      case 'relasi': return relasi(g, r, idGrup); case 'paket': case 'kamar': case 'visaNo': case 'polis': case 'icv': return s[f] || '';
      case 'grupNama': return g.nama; case 'tanggalBerangkat': return g.tanggal; case 'tanggalPulang': return g.tanggalPulang; case 'maskapai': return g.maskapai; case 'penerbangan': return g.penerbangan;
      case 'abaikan': return '';
      default: return p[f] == null ? '' : p[f];
    }
  }
  function sisko(g, rows, idGrup) {
    var aset = Data.pengaturanJson('aset', {}) || {};
    if (!aset.siskopatuh) {
      MR.UI.modal({ judul: 'Template SISKOPATUH belum ada', sempit: true, isi: '<p>Unggah template SISKOPATUH (.xlsx atau .xlsm, 32 kolom) satu kali di Pengaturan → Dokumen & template. Sesudah itu manifest SISKOPATUH dibuat otomatis dari data peserta.</p>',
        kaki: '<button type="button" class="btn" data-tutup>Tutup</button>' + (Sesi.op() ? '<a class="btn primer" href="#/pengaturan/dokumen" data-tutup>Buka pengaturan</a>' : '') });
      return;
    }
    var toast = MR.UI.toast('Menyiapkan template SISKOPATUH…', 'info', { durasi: 30000 });
    Promise.all([U.muatXlsx(), API.panggil('aset.ambil', { jenis: 'siskopatuh' }, { diam: true })]).then(function (h) {
      if (toast) toast.tutup();
      var X = h[0], a = h[1], xlsm = /\.xlsm$/i.test(a.nama);
      var wb = X.read(a.data, { type: 'base64', bookVBA: true, cellStyles: true, cellDates: true });
      var ws = wb.Sheets[wb.SheetNames[0]], aoa = X.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
      var peta = Data.pengaturanJson('petaSiskopatuh', {}) || {};
      var hb = -1, terbaik = 0;
      for (var i = 0; i < Math.min(20, aoa.length); i++) { var n = aoa[i].filter(function (c) { return tebakSisko(c, peta); }).length; if (n > terbaik && n >= 3) { terbaik = n; hb = i; } }
      if (hb < 0) { MR.UI.toast('Baris judul kolom di template tidak dikenali.', 'bahaya'); return; }
      var judul = aoa[hb].map(String), map = judul.map(function (j) { return j.trim() ? tebakSisko(j, peta) || 'abaikan' : 'abaikan'; });
      var m = MR.UI.laci({ judul: 'Kolom SISKOPATUH', sub: judul.filter(function (j) { return j.trim(); }).length + ' kolom di template · ' + e(a.nama) + '. Pemetaan diingat untuk berikutnya.', lebar: true,
        isi: '<div class="pemberitahuan" style="margin-bottom:14px">' + ikon('info') + '<div>Periksa kolom yang ditandai <b>Kosongkan</b>. Format tanggal mengikuti Excel (dd-mm-yyyy). Uji unggah satu kali di SISKOPATUH sebelum dipakai rutin.</div></div>' +
          '<div class="tabel-wadah"><table class="tabel"><thead><tr><th>Kolom di template</th><th>Diisi dengan</th></tr></thead><tbody>' + judul.map(function (j, c) {
            if (!j.trim()) return '';
            return '<tr><td><b>' + e(j) + '</b></td><td><select class="inp" data-c="' + c + '">' + ISIAN_SISKO.map(function (x) { return '<option value="' + x[0] + '"' + (map[c] === x[0] ? ' selected' : '') + '>' + e(x[1]) + '</option>'; }).join('') + '</select></td></tr>';
          }).join('') + '</tbody></table></div>',
        kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>' + ikon('download') + 'Buat & unduh</button>' });
      m.el.querySelector('[data-ok]').onclick = function () {
        var baruPeta = Object.assign({}, peta);
        m.el.querySelectorAll('select[data-c]').forEach(function (s) { map[+s.dataset.c] = s.value; baruPeta[B.normJudul(judul[+s.dataset.c])] = s.value; });
        var isi = rows.map(function (r, i) {
          return judul.map(function (j, c) {
            var f = map[c], v = nilaiSisko(f, g, r, i, idGrup);
            if (TANGGAL_SISKO[f] && v) { var d = B.keDate(v); return d ? new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) : v; }
            return v;
          });
        });
        X.utils.sheet_add_aoa(ws, isi, { origin: { r: hb + 1, c: 0 }, cellDates: true });
        Object.keys(ws).forEach(function (k) { var c = ws[k]; if (c && c.t === 'd') c.z = 'dd-mm-yyyy'; });
        var nama = 'SISKOPATUH ' + g.nama + ' ' + g.tanggal + (xlsm ? '.xlsm' : '.xlsx');
        X.writeFile(wb, nama, { bookType: xlsm ? 'xlsm' : 'xlsx', bookVBA: xlsm, cellDates: true });
        m.tutup(true);
        if (Sesi.op() && JSON.stringify(baruPeta) !== JSON.stringify(peta)) T('pengaturan.simpan', { data: { petaSiskopatuh: baruPeta } }, { diam: true }).catch(function () { });
        MR.UI.toast('Manifest SISKOPATUH diunduh (' + rows.length + ' peserta).', 'ok');
      };
    }).catch(function (er) { if (toast) toast.tutup(); MR.UI.galat(er); });
  }

  /* ---------------- pratinjau & unduh ---------------- */
  function unduh(jenis, g) {
    var rows = barisGrup(g), idGrup = {}; rows.forEach(function (r) { idGrup[r.p.id] = 1; });
    if (!rows.length) { MR.UI.toast('Grup ini belum punya peserta.', 'warn'); return; }
    if (jenis === 'siskopatuh') return periksaDulu('siskopatuh', g, rows, function () { sisko(g, rows, idGrup); });
    var def = JENIS[jenis];
    periksaDulu(jenis, g, rows, function () {
      var o = def.buat(g, rows, idGrup);
      U.unduh(XlsxTulis.buat(o), 'Manifest ' + def.nama + ' ' + g.nama + ' ' + g.tanggal + '.xlsx');
      MR.UI.toast('Manifest ' + def.nama + ' diunduh (' + rows.length + ' peserta).', 'ok');
    });
  }
  function periksaDulu(jenis, g, rows, lanjut) {
    var k = jenis === 'siskopatuh' ? kurang('general', rows) : kurang(jenis, rows);
    if (!k.length) return lanjut();
    var m = MR.UI.modal({ judul: k.length + ' jamaah datanya belum lengkap', sub: 'Manifest tetap bisa diunduh; kolom yang kosong akan kosong di berkas.', lebar: true,
      isi: '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Jamaah</th><th>Yang masih kosong</th><th></th></tr></thead><tbody>' + k.map(function (x) {
        return '<tr><td class="utama-m" data-l="Jamaah"><b>' + e(U.nm(x.r.p)) + '</b><br><small class="redup">' + e(x.r.p.id) + '</small></td><td data-l="Kosong">' + x.kurang.map(function (f) { return '<span class="status kurang" style="margin:2px">' + e(NAMA_ISIAN[f] || f) + '</span>'; }).join(' ') + '</td>' +
          '<td data-l=""><a class="btn kecil" href="#/jamaah/' + e(x.r.p.id) + '" data-tutup>Buka profil</a></td></tr>';
      }).join('') + '</tbody></table></div>',
      kaki: '<button type="button" class="btn" data-tutup>Lengkapi dulu</button><button type="button" class="btn primer" data-ok>' + ikon('download') + 'Tetap unduh</button>' });
    m.el.querySelector('[data-ok]').onclick = function () { m.tutup(true); lanjut(); };
  }
  function pratinjau(jenis, g) {
    var rows = barisGrup(g), idGrup = {}; rows.forEach(function (r) { idGrup[r.p.id] = 1; });
    var def = JENIS[jenis] || JENIS.general, o = def.buat(g, rows, idGrup), k = {}; kurang(jenis === 'siskopatuh' ? 'general' : jenis, rows).forEach(function (x) { k[x.r.p.id] = 1; });
    var m = MR.UI.modal({ judul: 'Pratinjau manifest ' + def.nama, sub: e(g.nama) + ' · ' + rows.length + ' peserta', lebar: true,
      isi: '<div class="tabel-wadah" style="max-height:60vh"><table class="tabel"><thead><tr>' + o.kolom.map(function (c) { return '<th>' + e(c.judul) + '</th>'; }).join('') + '</tr></thead><tbody>' +
        o.baris.map(function (b, i) { return '<tr' + (k[rows[i].p.id] ? ' class="pilih"' : '') + '>' + b.map(function (v, c) { return '<td' + (o.kolom[c].jenis === 'tanggal' ? ' class="angka"' : '') + '>' + (v === '' || v == null ? '<span class="status kurang">kosong</span>' : e(o.kolom[c].jenis === 'tanggal' ? B.fmtTanggal(v, 'manifest') : v)) + '</td>'; }).join('') + '</tr>'; }).join('') +
        '</tbody></table></div>',
      kaki: '<button type="button" class="btn" data-tutup>Tutup</button><button type="button" class="btn primer" data-ok>' + ikon('download') + 'Unduh .xlsx</button>' });
    m.el.querySelector('[data-ok]').onclick = function () { m.tutup(true); unduh(jenis, g); };
  }
  function ringkas(g) {
    var rows = barisGrup(g), out = {};
    Object.keys(JENIS).forEach(function (j) { out[j] = kurang(j, rows).length; });
    out.siskopatuh = out.general;
    return { rows: rows, kurang: out };
  }
  /* daftar isian yang bisa dipilih admin sebagai wajib, untuk halaman Pengaturan.
     'polis'/'icv' tingkat profil tidak dipakai manifest; yang dipakai milik peserta (s.polis, s.icv). */
  var TANPA_WAJIB = { abaikan: 1, ttl: 1, relasi: 1, polis: 1, icv: 1 };
  function isianWajib() {
    return Object.keys(NAMA_ISIAN).filter(function (k) { return !TANPA_WAJIB[k]; })
      .map(function (k) { return [k, NAMA_ISIAN[k] + (k.indexOf('s.') === 0 ? ' (peserta)' : '')]; });
  }
  W.Manifest = { JENIS: JENIS, unduh: unduh, pratinjau: pratinjau, ringkas: ringkas, barisGrup: barisGrup, periode: periode, kartu: kartu, kartuAktif: kartuAktif, isianWajib: isianWajib };
})(window, document);
