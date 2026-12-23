/* =====================================================================
 * anggota-massal.js — v2.3.0: menyusun kode ITI-SM/ITI-ST (pratinjau dulu),
 * aktivasi massal dari Excel, dan cetak kartu massal dalam PDF A4.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;

  /* ---------- susun kode anggota lama ---------- */
  function susunKode() {
    MR.UI.kerja(null, function () { return API.panggil('kode.pratinjau', {}); }).then(function (r) {
      var n = { SM: 0, ST: 0 }; r.daftar.forEach(function (x) { n[x.baru.slice(4, 6)]++; });
      var m = MR.UI.modal({ judul: 'Susun kode anggota', sub: r.jumlah ? 'Urut tanggal bergabung. Belum ada yang diubah sampai Anda menekan Terapkan.' : 'Semua anggota sudah memakai kode baru.', lebar: true,
        isi: '<div class="info-grup" style="margin-bottom:14px"><div><small>Anggota</small><b>' + r.jumlah + '</b></div><div><small>Membership</small><b>' + n.SM + '</b></div><div><small>Travelpreneur</small><b>' + n.ST + '</b></div></div>' +
          '<p class="pemberitahuan">' + ikon('info') + '<span>Punya anggota lama yang belum diinput? Lakukan <b>aktivasi massal</b> dulu supaya nomornya ikut urut. Kode lama tetap tersimpan, bisa dicari, dan kartu lama masih diterima di Meja Resepsionis.</span></p>' +
          '<div class="tabel-wadah" style="max-height:360px;margin-top:12px"><table class="tabel responsif"><thead><tr><th>Nama</th><th>Bergabung</th><th>Kode lama</th><th>Kode baru</th><th>Status</th></tr></thead><tbody>' + r.daftar.slice(0, 500).map(function (x) {
            return '<tr><td class="utama-m" data-l="Nama"><b>' + e(x.nama) + '</b></td><td data-l="Bergabung">' + e(U.tgl(x.tanggalAktif)) + '</td><td data-l="Kode lama" class="angka">' + e(x.kodeIti) + '</td><td data-l="Kode baru" class="angka"><b>' + e(x.baru) + '</b></td><td data-l="Status">' + (x.status === 'AKTIF' ? 'Aktif' : 'Nonaktif') + '</td></tr>';
          }).join('') + '</tbody></table></div>' + (r.daftar.length > 500 ? '<p class="redup teks-kecil">… dan ' + (r.daftar.length - 500) + ' lainnya</p>' : ''),
        kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok' + (r.jumlah || !r.aktif ? '' : ' disabled') + '>' + ikon('check') + 'Terapkan ' + r.jumlah + ' kode</button>' });
      m.el.querySelector('[data-ok]').onclick = function () {
        MR.UI.kerja(this, function () { return T('kode.terapkan', { sidik: r.sidik }); }).then(function (h) { m.tutup(); MR.UI.toast(h.jumlah + ' anggota mendapat kode baru.', 'ok', { judul: 'Kode disusun' }); MR.Router.segarkanDiam(); }).catch(function () { });
      };
    }).catch(function () { });
  }

  /* ---------- aktivasi massal ---------- */
  var KOLOM = [['nama', /^NAMA/], ['kode', /^(KODE ?ITI|ITI|ID ?PROFIL|ID ?JAMAAH)/], ['nik', /^(NIK|NO ?KTP)/], ['hp', /^(NO ?HP|HP|NOMOR ?HP|WA|NO ?WA|TELEPON|NO ?TELP)/], ['jenis', /^(JENIS|KATEGORI|KEANGGOTAAN|TIPE)/],
    ['gabung', /^(TANGGAL|TGL|BERGABUNG|SEJAK|AKTIF)/], ['nomorLama', /^(NOMOR|NO ?ANGGOTA|NO ?LAMA|KODE ?LAMA|NO$)/], ['rekening', /^(REKENING|NO ?REK|BSI)/], ['jk', /^(JK|JENIS ?KELAMIN|L ?P$|GENDER)/], ['tglLahir', /^(TGL ?LAHIR|TANGGAL ?LAHIR|LAHIR)/]];
  function bacaExcel(X, buf) {
    var wb = X.read(buf, { type: 'array', cellDates: true }), rows = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
    for (var i = 0; i < Math.min(rows.length, 15); i++) {
      var peta = {};
      rows[i].forEach(function (v, c) {
        var t = B.normTeks(String(v)).toUpperCase(); if (!t) return;
        /* judul yang lebih khusus diperiksa dulu: JENIS KELAMIN ≠ JENIS, TANGGAL LAHIR ≠ TANGGAL */
        var urut = KOLOM.slice().sort(function (a, b) { return /jk|tglLahir/.test(b[0]) - /jk|tglLahir/.test(a[0]); });
        urut.some(function (k) { if (peta[k[0]] === undefined && k[1].test(t)) { peta[k[0]] = c; return true; } return false; });
      });
      if (peta.nama !== undefined && (peta.jenis !== undefined || peta.gabung !== undefined || peta.hp !== undefined || peta.nik !== undefined)) return { rows: rows, awal: i + 1, peta: peta };
    }
    throw new Error('Kolom tidak dikenali. Excel wajib punya kolom Nama, ditambah Jenis (Membership/Travelpreneur), Tanggal bergabung, dan bila ada: HP, NIK, Nomor anggota lama.');
  }
  function siapkan(x, bawaan) {
    var idx = { id: {}, nik: {}, hp: {}, nama: {}, kode: {} };
    DB.t.Profil.forEach(function (p) {
      if (p.arsip === 'YA') return; idx.id[p.id] = p; if (p.nik) idx.nik[p.nik] = p;
      if (p.hp) (idx.hp[B.normHp(p.hp)] = idx.hp[B.normHp(p.hp)] || []).push(p); var n = B.normNama(p.nama); (idx.nama[n] = idx.nama[n] || []).push(p);
    });
    DB.t.Anggota.forEach(function (a) { [a.kodeIti, a.kode].forEach(function (k) { if (k) idx.kode[k] = idx.id[a.profilId]; }); });
    var out = [], agt = Data.T().agt, dipakai = {};
    x.rows.slice(x.awal).forEach(function (r, k) {
      var a = function (n) { return x.peta[n] === undefined ? '' : r[x.peta[n]]; }, nama = String(a('nama')).trim(); if (nama.length < 3) return;
      var kode = String(a('kode')).trim().toUpperCase(), nik = B.normNik(a('nik')), hp = B.normHp(a('hp')), calon = [];
      if (kode && (idx.id[kode] || idx.kode[kode])) calon = [idx.id[kode] || idx.kode[kode]];
      else if (nik && idx.nik[nik]) calon = [idx.nik[nik]];
      else {
        var nm = idx.nama[B.normNama(nama)] || [], h = (hp && idx.hp[hp]) || [];
        calon = nm.filter(function (p) { return h.indexOf(p) > -1; }); if (!calon.length) calon = nm.concat(h.filter(function (p) { return nm.indexOf(p) < 0 && B.kemiripan(nama, p.nama) >= 0.8; }));
      }
      var jt = B.normTeks(String(a('jenis'))).toUpperCase(), b = { no: x.awal + 1 + k, nama: nama, hp: hp, nik: nik, jk: B.normJk(a('jk')), tglLahir: B.parseTanggal(a('tglLahir')) || '', jenis: /TRAVEL|ST\b|AGEN/.test(jt) ? 'TRAVELPRENEUR' : /MEMBER|SM\b/.test(jt) ? 'MEMBERSHIP' : bawaan,
        tanggalGabung: B.parseTanggal(a('gabung')) || '', nomorLama: String(a('nomorLama')).trim(), rekeningBsi: String(a('rekening')).replace(/[^\d]/g, ''), calon: calon };
      var p = calon.length === 1 ? calon[0] : null, ag = p && agt.get(p.id);
      b.profilId = p ? p.id : '';
      b.status = p && dipakai[p.id] ? 'GANDA_FILE' : ag && ag.status === 'AKTIF' && ag.jenis === b.jenis ? 'SUDAH' : p ? 'COCOK' : calon.length > 1 ? 'PILIH' : 'BARU';
      b.ikut = b.status === 'COCOK'; if (p) dipakai[p.id] = 1;
      out.push(b);
    });
    return out;
  }
  var ST = { COCOK: ['Cocok', 'lengkap'], BARU: ['Belum ada di data', 'cek'], PILIH: ['Pilih orangnya', 'cek'], SUDAH: ['Sudah aktif', 'netral'], GANDA_FILE: ['Dobel di Excel', 'kurang'] };
  function impor() {
    var m0 = MR.UI.modal({ judul: 'Aktivasi massal dari Excel', sub: 'Untuk Shahib yang sudah terdaftar di sistem sebelumnya.', sempit: true,
      isi: '<p>Siapkan Excel dengan baris judul. Kolom yang dibaca:</p><ul class="daftar-kurang" style="margin:10px 0"><li class="ok">' + ikon('circle-check') + '<span><b>Nama</b> (wajib)</span></li><li class="ok">' + ikon('circle-check') + '<span><b>HP</b> atau <b>NIK</b>, supaya cocok dengan data jamaah</span></li><li class="ok">' + ikon('circle-check') + '<span><b>Jenis</b>: Membership atau Travelpreneur</span></li><li class="ok">' + ikon('circle-check') + '<span><b>Tanggal bergabung</b> dan <b>Nomor anggota lama</b></span></li></ul>' +
        U.form([{ k: 'bawaan', label: 'Bila kolom Jenis kosong, anggap sebagai', jenis: 'pilih', kosong: false, opsi: [['MEMBERSHIP', 'Shahib Membership'], ['TRAVELPRENEUR', 'Shahib Travelpreneur']] }]),
      kaki: '<button type="button" class="btn" data-contoh>' + ikon('download') + 'Contoh Excel</button><button type="button" class="btn primer" data-ok>' + ikon('file-up') + 'Pilih berkas</button>' });
    m0.el.querySelector('[data-contoh]').onclick = function () {
      U.excel('Contoh aktivasi massal', 'Anggota', 'CONTOH AKTIVASI MASSAL (hapus baris ini dan baris contoh)', [['Nama', 30], ['HP', 16], ['NIK', 20], ['Jenis', 18], ['Tanggal bergabung', 18, 'tanggal'], ['Nomor anggota lama', 20], ['Rekening BSI', 18]], [['SITI AMINAH', '081234567890', '', 'Membership', '2024-05-01', 'SM-007', '']]);
    };
    m0.el.querySelector('[data-ok]').onclick = function () {
      var bawaan = m0.el.querySelector('[name=bawaan]').value;
      U.pilihBerkas({ accept: '.xlsx,.xls,.csv' }).then(function (f) { return U.muatXlsx().then(function (X) { return f.arrayBuffer().then(function (buf) { return siapkan(bacaExcel(X, buf), bawaan); }); }); })
        .then(function (list) { m0.tutup(); if (!list.length) throw new Error('Tidak ada baris yang bisa dibaca.'); tinjau(list); }).catch(function (er) { if (er) MR.UI.galat(er); });
    };
  }
  function tinjau(list) {
    var m = MR.UI.modal({ judul: 'Periksa sebelum diaktifkan', sub: 'Nomor diurutkan dari tanggal bergabung paling awal.', lebar: true, isi: '<div data-isi></div>',
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok></button>' });
    var isi = m.el.querySelector('[data-isi]'), ok = m.el.querySelector('[data-ok]');
    function gambar() {
      var n = {}; list.forEach(function (b) { n[b.status] = (n[b.status] || 0) + 1; });
      isi.innerHTML = '<div class="info-grup" style="margin-bottom:12px">' + Object.keys(ST).filter(function (k) { return n[k]; }).map(function (k) { return '<div><small>' + ST[k][0] + '</small><b>' + n[k] + '</b></div>'; }).join('') + '</div>' +
        (n.BARU ? '<label class="baris" style="margin-bottom:12px"><span class="saklar"><input type="checkbox" data-semua-baru><i></i></span><span>Buat profil baru untuk ' + n.BARU + ' orang yang belum ada di data</span></label>' : '') +
        '<div class="tabel-wadah" style="max-height:380px"><table class="tabel responsif"><thead><tr><th>Ikut</th><th>Nama di Excel</th><th>Jenis</th><th>Bergabung</th><th>Nomor lama</th><th>Data jamaah</th></tr></thead><tbody>' + list.map(function (b, i) {
          var p = b.profilId ? DB.t.Profil.get(b.profilId) : null, bisa = b.status !== 'SUDAH' && b.status !== 'GANDA_FILE' && (b.status !== 'PILIH' || b.profilId);
          return '<tr class="' + (bisa ? '' : 'redup') + '"><td data-l="Ikut"><input type="checkbox" data-ikut="' + i + '"' + (b.ikut ? ' checked' : '') + (bisa ? '' : ' disabled') + ' aria-label="Ikutkan ' + e(b.nama) + '"></td><td class="utama-m" data-l="Nama"><b>' + e(b.nama) + '</b><small class="redup" style="display:block">Baris ' + b.no + (b.hp ? ' · ' + e(B.fmtHp(b.hp)) : '') + '</small></td><td data-l="Jenis">' + (b.jenis === 'TRAVELPRENEUR' ? 'Travelpreneur' : 'Membership') + '</td><td data-l="Bergabung">' + (b.tanggalGabung ? e(U.tgl(b.tanggalGabung)) : '<span class="redup">hari ini</span>') + '</td><td data-l="Nomor lama">' + U.nilai(b.nomorLama) + '</td><td data-l="Data jamaah">' +
            (b.status === 'PILIH' || (b.calon.length > 1 && p) ? '<select class="inp kecil" data-calon="' + i + '" aria-label="Pilih orang"><option value="">Pilih…</option>' + b.calon.map(function (c) { return '<option value="' + e(c.id) + '"' + (c.id === b.profilId ? ' selected' : '') + '>' + e(c.nama) + ' · ' + e(c.id) + (c.kabupaten ? ' · ' + e(c.kabupaten) : '') + '</option>'; }).join('') + '</select>' : '<span class="status ' + ST[b.status][1] + '">' + ST[b.status][0] + '</span>' + (p ? ' <small>' + e(p.id) + '</small>' : '')) + '</td></tr>';
        }).join('') + '</tbody></table></div>';
      var jml = list.filter(function (b) { return b.ikut; }).length; ok.innerHTML = ikon('badge-check') + 'Aktifkan ' + jml + ' anggota'; ok.disabled = !jml;
    }
    gambar();
    isi.onchange = function (ev) {
      var t = ev.target;
      if (t.hasAttribute('data-ikut')) list[+t.getAttribute('data-ikut')].ikut = t.checked;
      else if (t.hasAttribute('data-calon')) { var b = list[+t.getAttribute('data-calon')]; b.profilId = t.value; b.ikut = !!t.value; }
      else if (t.hasAttribute('data-semua-baru')) { list.forEach(function (x) { if (x.status === 'BARU') x.ikut = t.checked; }); }
      var y = isi.querySelector('.tabel-wadah').scrollTop, on = t.hasAttribute('data-semua-baru') && t.checked; gambar(); isi.querySelector('.tabel-wadah').scrollTop = y; if (on) isi.querySelector('[data-semua-baru]').checked = true;
    };
    ok.onclick = function () {
      var kirim = list.filter(function (b) { return b.ikut; }).sort(function (a, b) { var x = a.tanggalGabung || '9999', y = b.tanggalGabung || '9999'; return x < y ? -1 : x > y ? 1 : a.no - b.no; });
      var bagian = [], hasil = []; for (var i = 0; i < kirim.length; i += 20) bagian.push(kirim.slice(i, i + 20));
      m.tutup(); var pg = U.progres('Mengaktifkan ' + kirim.length + ' anggota');
      bagian.reduce(function (pr, b) {
        return pr.then(function () {
          return T('anggota.massal', { baris: b.map(function (x) { return { no: x.no, profilId: x.profilId, jenis: x.jenis, tanggalGabung: x.tanggalGabung, nomorLama: x.nomorLama, rekeningBsi: x.rekeningBsi, baru: x.profilId ? undefined : { nama: x.nama, hp: x.hp, nik: x.nik, jk: x.jk, tglLahir: x.tglLahir } }; }) }, { diam: true, batas: 180000 })
            .then(function (r) { hasil = hasil.concat(r.hasil); pg.atur(hasil.length, kirim.length); });
        });
      }, Promise.resolve()).then(function () {
        pg.tutup(); var gagal = hasil.filter(function (x) { return x.status !== 'OK'; }), nm = {}; kirim.forEach(function (x) { nm[x.no] = x.nama; });
        MR.Router.segarkanDiam();
        MR.UI.modal({ judul: 'Aktivasi massal selesai', sempit: true, isi: '<p><b>' + (hasil.length - gagal.length) + '</b> anggota aktif' + (gagal.length ? ', <b>' + gagal.length + '</b> tidak berhasil:' : '.') + '</p>' + (gagal.length ? '<ul class="daftar-kurang" style="margin-top:10px">' + gagal.map(function (x) { return '<li>' + ikon('circle-alert') + '<span>' + e(nm[x.no] || 'Baris ' + x.no) + ': ' + e(x.pesan) + '</span></li>'; }).join('') + '</ul>' : '') });
      }).catch(function (er) { pg.tutup(); MR.UI.galat(er); MR.Router.segarkanDiam(); });
    };
  }

  /* ---------- cetak kartu massal ---------- */
  function cetakKartu(list, judul) {
    if (!Kartu.adaTemplate()) { MR.UI.konfirmasi({ judul: 'Template kartu belum ada', pesan: 'Kartu akan dicetak dengan desain lama (tegak). Unggah template 85×54 mm di Pengaturan → Kartu Anggota agar memakai desain baru.', ok: 'Tetap cetak' }).then(function (y) { if (y) pilih(); }); return; }
    pilih();
    function pilih() {
      var m = MR.UI.modal({ judul: 'Cetak kartu massal', sub: judul + ' · ' + list.length + ' anggota', sempit: true, isi: U.form([
        { k: 'sisi', label: 'Sisi kartu', jenis: 'pilih', kosong: false, opsi: [['dua', 'Depan dan belakang (halaman berselang, siap cetak bolak-balik)'], ['depan', 'Depan saja'], ['belakang', 'Belakang saja']] },
        { k: 'dari', label: 'Dari urutan ke-', jenis: 'angka', nilai: 1, lebar: 'l3' }, { k: 'sampai', label: 'sampai ke-', jenis: 'angka', nilai: Math.min(100, list.length), lebar: 'l3' }]) +
        '<p class="redup teks-kecil" style="margin-top:10px">PDF A4 berisi 10 kartu per halaman (85×54 mm) lengkap dengan tanda potong. Cetak pada ukuran 100%, jangan "sesuaikan halaman". Paling banyak 100 kartu sekali buat.</p>',
        kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>' + ikon('file-down') + 'Buat PDF</button>' });
      m.el.querySelector('[data-ok]').onclick = function () {
        var d = U.bacaForm(m.el.querySelector('form')), a = Math.max(1, +d.dari || 1), z = Math.min(list.length, +d.sampai || list.length, a + 99), kena = list.slice().reverse().slice(a - 1, z);
        if (!kena.length) { MR.UI.toast('Rentang urutan tidak sah.', 'warn'); return; }
        m.tutup(); var pg = U.progres('Menyiapkan ' + kena.length + ' kartu');
        Kartu.pdfMassal(kena.map(function (x) { return Keanggotaan.kartuData(x, DB.t.Profil.get(x.profilId)); }), d.sisi, function (n) { pg.atur(n, kena.length); })
          .then(function (b) { pg.tutup(); U.unduh(b, 'Kartu ' + judul + ' ' + a + '-' + z + ' ' + B.hariIni() + '.pdf'); }).catch(function (er) { pg.tutup(); MR.UI.galat(er); });
      };
    }
  }
  W.AnggotaMassal = { susunKode: susunKode, impor: impor, cetakKartu: cetakKartu };
})(window, document);
