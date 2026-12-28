/* =====================================================================
 * hal-cetak.js — v2.7.0: Cetak Kartu. Admin memilih anggota, mengunduh sisi depan dan/atau belakang
 * (satu-satu atau semuanya), lalu menyerahkannya ke percetakan. Setiap unduhan masuk Riwayat.
 * Gambar berukuran 85×54 mm (300 dpi atau lebih) supaya tercetak sesuai ukuran.
 * ===================================================================== */
(function (W) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e, BATAS = 100;       /* kartu per berkas unduhan, agar ringan di laptop kantor */
  var SISI = { dua: 'Depan dan belakang', depan: 'Depan saja', belakang: 'Belakang saja' };
  var CARA = {
    ZIP: ['Satu-satu', 'Tiap kartu menjadi file gambar sendiri, dikumpulkan dalam satu ZIP. Cocok untuk percetakan.'],
    PDF: ['Semuanya jadi satu PDF', 'Satu kartu per halaman, ukuran 85×54 mm.'],
    A4: ['PDF A4 dengan tanda potong', 'Untuk dicetak sendiri di kantor. Cetak ukuran 100%, jangan "sesuaikan halaman".']
  }, NAMA_CARA = { SATU: 'Satu anggota', ZIP: 'ZIP, satu file per kartu', PDF: 'Satu PDF', A4: 'PDF A4' };
  function isi(r) { return String(r.anggota || '').split(',').filter(Boolean).map(function (x) { var y = x.split(':'); return { k: y[0], kode: y[1] || y[0] }; }); }
  /* kunci anggota → { n, waktu, kode: { kode yang pernah dicetak } } */
  var _peta = null;
  function peta() {
    if (_peta && _peta.versi === DB.versi) return _peta.m;
    var m = new Map(); DB.t.CetakKartu.forEach(function (r) { isi(r).forEach(function (x) { var o = m.get(x.k) || { n: 0, waktu: '', kode: {} }; o.n++; o.kode[x.kode] = 1; if (r.waktu > o.waktu) o.waktu = r.waktu; m.set(x.k, o); }); });
    _peta = { versi: DB.versi, m: m }; return m;
  }
  /* '' = belum · 'UBAH' = kodenya berganti sejak dicetak · 'SUDAH' */
  function keadaan(a) { var o = peta().get(a.kodeIti); return !o ? '' : o.kode[B.kodeAnggota(a)] ? 'SUDAH' : 'UBAH'; }
  function terakhir(a) { var o = peta().get(a.kodeIti); return o ? U.tgl(o.waktu.slice(0, 10)) + (o.n > 1 ? ' · ' + o.n + '×' : '') : ''; }

  /* ================= unduh ================= */
  function data(a) { return Keanggotaan.kartuData(a, DB.t.Profil.get(a.profilId)); }
  function simpan(list, cara, sisi) { return T('kartu.cetak', { anggota: list.map(function (a) { return a.kodeIti; }), cara: cara, sisi: sisi }, { diam: true }); }
  /* list: anggota. Lebih dari 100 dibagi beberapa berkas; berkas disiapkan → dicatat di Riwayat → diunduh, jadi riwayat selalu sama dengan yang diunduh. */
  function unduh(list, cara, sisi) {
    var bagian = [], selesai = 0, hari = B.hariIni(); for (var i = 0; i < list.length; i += BATAS) bagian.push(list.slice(i, i + BATAS));
    var pg = U.progres('Menyiapkan ' + list.length + ' kartu');
    return bagian.reduce(function (pr, l, no) {
      return pr.then(function () {
        var d = l.map(data), maju = function (n) { pg.atur(selesai + n, list.length); }, nama = 'Kartu IBAD TOUR ' + hari + ' ' + l.length + ' kartu' + (sisi === 'dua' ? '' : ' ' + sisi) + (bagian.length > 1 ? ' bagian ' + (no + 1) + ' dari ' + bagian.length : '');
        return (cara === 'ZIP' ? Kartu.berkasGambar(d, sisi, maju).then(function (f) { return XlsxTulis.zip(f, 'application/zip'); }) : cara === 'PDF' ? Kartu.pdfHalaman(d, sisi, maju) : Kartu.pdfMassal(d, sisi, maju)).then(function (b) { return simpan(l, cara, sisi).then(function () { U.unduh(b, nama + (cara === 'ZIP' ? '.zip' : cara === 'A4' ? ' A4.pdf' : '.pdf')); selesai += l.length; }); });
      });
    }, Promise.resolve()).then(function () { pg.tutup(); MR.UI.toast(list.length + ' kartu diunduh dan dicatat di Riwayat.' + (bagian.length > 1 ? ' Ada ' + bagian.length + ' berkas.' : ''), 'ok', { durasi: 6000 }); }, function (er) { pg.tutup(); MR.UI.galat(er); throw er; });
  }
  function satu(a, apa) {
    var d = data(a);
    return (apa === 'dua' ? Kartu.pdfHalaman([d], 'dua') : Kartu.berkasGambar([d], apa).then(function (f) { return new Blob([f[0].isi], { type: 'image/jpeg' }); }))
      .then(function (b) { return simpan([a], 'SATU', apa).then(function () { U.unduh(b, Kartu.namaBerkas(d, apa === 'dua' ? '.pdf' : ' ' + apa + '.jpg')); }); }).then(function () { MR.UI.toast('Kartu ' + B.judul(d.nama) + ' diunduh dan dicatat di Riwayat.', 'ok'); }, function (er) { MR.UI.galat(er); });
  }
  function pilihan(list, awal, saatSelesai) {
    awal = awal || {}; var n = list.length, kel = function (k, o, v) { return '<div class="pilih-cara" role="radiogroup">' + Object.keys(o).map(function (x) { return '<label><input type="radio" name="' + k + '" value="' + x + '"' + (x === v ? ' checked' : '') + '><span><b>' + (Array.isArray(o[x]) ? o[x][0] + '</b><small>' + e(o[x][1]) + '</small>' : o[x] + '</b>') + '</span></label>'; }).join('') + '</div>'; };
    var m = MR.UI.modal({ judul: 'Unduh ' + U.angka(n) + ' kartu', sub: n === 1 ? e((DB.t.Profil.get(list[0].profilId) || {}).nama) : '', sempit: true, isi: '<form novalidate><h3 class="ck-sub">Sisi kartu</h3>' + kel('sisi', SISI, SISI[awal.sisi] ? awal.sisi : 'dua').replace('pilih-cara', 'pilih-cara ck-sisi') + '<h3 class="ck-sub">Cara unduh</h3>' + kel('cara', CARA, CARA[awal.cara] ? awal.cara : 'ZIP') + '</form>' +
      '<p class="redup teks-kecil">' + (n > BATAS ? 'Dibagi menjadi ' + Math.ceil(n / BATAS) + ' berkas, paling banyak ' + BATAS + ' kartu per berkas. Bila browser bertanya, izinkan mengunduh beberapa file. ' : '') + 'QR di kartu membuka <b>' + e(location.host) + '/portal</b>, jadi alamat ini jangan dihapus setelah kartu dicetak.</p>',
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>' + ikon('file-down') + 'Unduh</button>' }), f = m.el.querySelector('form');
    m.el.querySelector('[data-ok]').onclick = function () { var c = f.querySelector('[name=cara]:checked').value, s = f.querySelector('[name=sisi]:checked').value; m.tutup(); unduh(list, c, s).then(saatSelesai || function () { }, function () { }).then(function () { MR.Router.segarkanDiam(); }); };
  }

  /* ================= halaman ================= */
  var JENIS = [['', 'Semua jenis'], ['MEMBERSHIP', 'Membership'], ['TRAVELPRENEUR', 'Travelpreneur']];
  function aktif() { return Array.from(DB.t.Anggota.values()).filter(function (a) { return a.status === 'AKTIF' && DB.t.Profil.has(a.profilId); }).sort(function (a, b) { return B.kodeAnggota(a) < B.kodeAnggota(b) ? -1 : 1; }); }
  function peringatan(semua) {
    var lama = semua.filter(function (a) { return !a.kode; }).length, h = '';
    if (lama) h += '<div class="pemberitahuan" style="margin-bottom:12px">' + ikon('triangle-alert') + '<span><b>' + U.angka(lama) + ' anggota masih memakai kode lama.</b> Susun kodenya dulu di menu Shahib Membership supaya kartunya tidak perlu dicetak ulang.</span><a class="btn kecil" href="#/anggota/membership">Buka</a></div>';
    if (!Kartu.adaTemplate()) h += '<div class="pemberitahuan" style="margin-bottom:12px">' + ikon('info') + '<span>Desain kartu 85×54 mm belum diunggah, jadi kartunya memakai desain bawaan.</span><a class="btn kecil" href="#/pengaturan/kartu">Unggah desain</a></div>';
    return h;
  }
  MR.Router.daftar('cetak-kartu', {
    judul: 'Cetak Kartu', kerangka: 'tabel',
    render: function (ctx) {
      var st = ctx.st, op = Sesi.op(), riw = Array.from(DB.t.CetakKartu.values()).sort(function (a, b) { return a.id < b.id ? 1 : -1; }); st.pilih = st.pilih || {};
      if (st.asal !== ctx.q.jenis) { st.asal = ctx.q.jenis; if (ctx.q.jenis !== undefined) st.jenis = ctx.q.jenis; }        /* dibuka dari daftar Membership/Travelpreneur */
      var tab = !op || ctx.arg[0] === 'riwayat' ? 'riwayat' : 'pilih';
      ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Cetak Kartu</h1><p>' + (op ? 'Pilih anggota, unduh kartunya, lalu serahkan ke percetakan.' : 'Kartu anggota yang sudah diunduh untuk dicetak.') + '</p></div></div>' +
        (op ? Bar.html('cetak-tab', 'seg', [['', 'Pilih anggota', ''], ['riwayat', 'Riwayat', riw.length]].map(function (x) { return '<a href="#/cetak-kartu' + (x[0] ? '/' + x[0] : '') + '" class="' + ((x[0] || 'pilih') === tab ? 'aktif' : '') + '">' + x[1] + (x[2] === '' ? '' : ' <span class="angka-kecil">' + U.angka(x[2]) + '</span>') + '</a>'; }).join(''), { atr: 'role="group" aria-label="Bagian Cetak Kartu"' }) : '') + '<div class="ck" style="margin-top:14px">' + (tab === 'pilih' ? '' : htmlRiwayat(riw, st)) + '</div>';
      if (tab === 'riwayat') return ctx.aksi({
        lagi: function () { st.batasR = (st.batasR || 50) + 50; MR.Router.segarkanDiam(); },
        lihat: function (b) { lihat(DB.t.CetakKartu.get(b.dataset.id), op); }
      });
      var semua = aktif(), q = B.normTeks(st.q || '').toUpperCase(), hidup = {}; semua.forEach(function (a) { hidup[a.kodeIti] = a; }); Object.keys(st.pilih).forEach(function (k) { if (!hidup[k]) delete st.pilih[k]; });
      var jenis = semua.filter(function (a) { return !st.jenis || a.jenis === st.jenis; }), nBelum = jenis.filter(function (a) { return keadaan(a) !== 'SUDAH'; }).length; st.saring = st.saring || 'belum';
      var list = jenis.filter(function (a) { if (st.saring !== 'semua' && (keadaan(a) === 'SUDAH') !== (st.saring === 'sudah')) return false; if (!q) return true; var inf = Data.T().info.get(a.profilId); return inf && inf.cari.indexOf(q) > -1; }), tampil = list.slice(0, st.batas || 100);
      function bilah() {
        var n = Object.keys(st.pilih).length, di = list.filter(function (a) { return st.pilih[a.kodeIti]; }).length;
        return '<div class="bilah-massal" data-bilah><label class="cek-semua"><input type="checkbox" data-semua' + (list.length && di === list.length ? ' checked' : '') + (list.length ? '' : ' disabled') + '><span>Pilih semua <b class="angka">' + U.angka(list.length) + '</b></span></label><span class="tumbuh redup teks-kecil">' + (n ? '<b class="angka">' + U.angka(n) + '</b> dipilih' + (n > di ? ' (' + U.angka(n - di) + ' di luar saringan ini)' : '') : 'Belum ada yang dipilih') + '</span>' + (n ? '<button type="button" class="btn kecil" data-a="kosong">Kosongkan</button>' : '') + '<button type="button" class="btn primer" data-a="unduh"' + (n ? '' : ' disabled') + '>' + ikon('file-down') + 'Unduh ' + (n ? U.angka(n) + ' kartu' : 'kartu') + '</button></div>';
      }
      ctx.el.querySelector('.ck').innerHTML = peringatan(semua) + '<div class="ck-saring"><div class="cari"><span>' + ikon('search') + '</span><input type="search" data-f="q" placeholder="Cari nama, kode, atau HP" aria-label="Cari anggota" value="' + e(st.q || '') + '"></div>' +
        Bar.html('cetak-saring', 'pil-saring', [['belum', 'Belum dicetak', nBelum], ['sudah', 'Sudah dicetak', jenis.length - nBelum], ['semua', 'Semua', jenis.length]].map(function (x) { return '<button type="button" data-a="saring" data-v="' + x[0] + '" class="' + (st.saring === x[0] ? 'aktif' : '') + '">' + x[1] + ' <span class="angka-kecil">' + U.angka(x[2]) + '</span></button>'; }).join(''), { atr: 'role="group" aria-label="Status cetak"' }) +
        '<select class="inp" data-f="jenis" aria-label="Jenis anggota">' + JENIS.map(function (x) { return '<option value="' + x[0] + '"' + ((st.jenis || '') === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></div>' + bilah() +
        (tampil.length ? '<div class="daftar-pilih">' + tampil.map(function (a) {
          var p = DB.t.Profil.get(a.profilId), k = keadaan(a);
          return '<label class="kd-pilih' + (st.pilih[a.kodeIti] ? ' dipilih' : '') + '"><input type="checkbox" data-pilih="' + e(a.kodeIti) + '"' + (st.pilih[a.kodeIti] ? ' checked' : '') + ' aria-label="Pilih ' + e(p.nama) + '"><span class="kd-pilih-isi"><span class="baris">' + U.avatar(p, 'kecil') + '<span class="tumbuh"><b>' + e(p.nama) + '</b><small>' + e(B.kodeAnggota(a)) + ' · ' + (a.jenis === 'TRAVELPRENEUR' ? 'Travelpreneur' : 'Membership') + '</small></span></span>' +
            '<span class="ck-status"><span class="status ' + (k === 'SUDAH' ? 'lengkap' : k ? 'cek' : 'netral') + '">' + (k === 'SUDAH' ? 'Dicetak' : k ? 'Kode berubah' : 'Belum') + '</span>' + (k ? '<small>' + e(terakhir(a)) + '</small>' : '') + '</span><button type="button" class="btn kecil" data-a="satu" data-id="' + e(a.kodeIti) + '" aria-label="Unduh kartu ' + e(p.nama) + '">' + ikon('download', 'kecil') + 'Unduh</button></span></label>';
        }).join('') + '</div>' + (list.length > tampil.length ? '<button type="button" class="btn lebar-penuh" style="margin-top:10px" data-a="lagi">Tampilkan 100 lagi</button>' : '') :
          '<div class="ki">' + U.kosong('id-card', q ? 'Tidak ditemukan' : !semua.length ? 'Belum ada anggota aktif' : st.saring === 'belum' ? 'Semua kartu sudah dicetak' : 'Belum ada kartu yang dicetak', q ? 'Periksa ejaan atau kode, atau ganti saringannya.' : st.saring === 'belum' && semua.length ? 'Anggota baru akan tampil di sini.' : '') + '</div>');
      var gantiBilah = function () { ctx.el.querySelector('[data-bilah]').outerHTML = bilah(); setengah(); }, setengah = function () { var s = ctx.el.querySelector('[data-semua]'), di = list.filter(function (a) { return st.pilih[a.kodeIti]; }).length; if (s) s.indeterminate = di > 0 && di < list.length; };
      setengah(); ctx.nanti(function () { Foto.isi(ctx.el); });
      var inp = ctx.el.querySelector('[data-f=q]'); inp.addEventListener('input', MR.U.debounce(function () { st.q = inp.value; st.batas = 0; MR.Router.segarkanDiam(); }, 160));
      ctx.on('change', '[data-f=jenis]', function (s) { st.jenis = s.value; st.batas = 0; MR.Router.segarkanDiam(); });
      ctx.on('change', '[data-pilih]', function (c) { if (c.checked) st.pilih[c.dataset.pilih] = 1; else delete st.pilih[c.dataset.pilih]; c.closest('.kd-pilih').classList.toggle('dipilih', c.checked); gantiBilah(); });
      ctx.on('change', '[data-semua]', function (c) { list.forEach(function (a) { if (c.checked) st.pilih[a.kodeIti] = 1; else delete st.pilih[a.kodeIti]; }); ctx.el.querySelectorAll('[data-pilih]').forEach(function (x) { x.checked = c.checked; x.closest('.kd-pilih').classList.toggle('dipilih', c.checked); }); gantiBilah(); });
      ctx.aksi({
        saring: function (b) { st.saring = b.dataset.v; st.batas = 0; MR.Router.segarkanDiam(); }, lagi: function () { st.batas = (st.batas || 100) + 100; MR.Router.segarkanDiam(); },
        kosong: function () { st.pilih = {}; MR.Router.segarkanDiam(); },
        unduh: function () { pilihan(semua.filter(function (a) { return st.pilih[a.kodeIti]; }), null, function () { st.pilih = {}; }); },
        satu: function (b) { var a = hidup[b.dataset.id], j = function (apa) { return function () { var pg = U.progres('Menyiapkan kartu'); satu(a, apa).then(function () { pg.tutup(); MR.Router.segarkanDiam(); }); }; }; U.menuTarik(b, [{ label: 'PDF depan & belakang', ikon: 'file-down', fn: j('dua') }, { label: 'Gambar depan (JPG)', ikon: 'image', fn: j('depan') }, { label: 'Gambar belakang (JPG)', ikon: 'image', fn: j('belakang') }]); }
      });
    }
  });
  function siapa(u) { return (DB.t.Pengguna.get(u) || {}).nama || u; }
  function namaOrang(x) { var a = DB.t.Anggota.get(x.k), p = a && DB.t.Profil.get(a.profilId); return p ? p.nama : 'Data sudah dihapus'; }
  function htmlRiwayat(riw, st) {
    if (!riw.length) return '<div class="ki">' + U.kosong('history', 'Belum ada riwayat', 'Setiap kartu yang diunduh dari menu ini tercatat di sini.') + '</div>';
    var tampil = riw.slice(0, st.batasR || 50);
    return '<div class="daftar-pilih">' + tampil.map(function (r) {
      var l = isi(r), nm = l.slice(0, 3).map(namaOrang).map(function (x) { return B.judul(x); }).join(', ') + (l.length > 3 ? ', dan ' + U.angka(l.length - 3) + ' lainnya' : '');
      return '<button type="button" class="kd-pilih ck-riwayat" data-a="lihat" data-id="' + e(r.id) + '"><span class="bulat-ikon">' + ikon('printer') + '</span><span class="tumbuh"><b>' + U.angka(r.jumlah) + ' kartu · ' + (SISI[r.sisi] || r.sisi).toLowerCase() + '</b><small class="ck-nama">' + e(nm) + '</small><small>' + e(U.waktu(r.waktu)) + ' · ' + e(siapa(r.oleh)) + ' · ' + e(NAMA_CARA[r.cara] || r.cara) + '</small></span>' + ikon('chevron-right') + '</button>';
    }).join('') + '</div>' + (riw.length > tampil.length ? '<button type="button" class="btn lebar-penuh" style="margin-top:10px" data-a="lagi">Tampilkan 50 lagi</button>' : '');
  }
  function lihat(r, op) {
    var l = isi(r), bisa = l.map(function (x) { return DB.t.Anggota.get(x.k); }).filter(function (a) { return a && a.status === 'AKTIF' && DB.t.Profil.has(a.profilId); });
    var m = MR.UI.modal({ judul: U.angka(r.jumlah) + ' kartu diunduh', sub: e(U.waktu(r.waktu)) + ' · ' + e(siapa(r.oleh)), isi: '<p class="redup" style="margin-bottom:12px">' + (SISI[r.sisi] || e(r.sisi)) + ' · ' + e(NAMA_CARA[r.cara] || r.cara) + '</p><ol class="ck-isi">' + l.map(function (x) { var a = DB.t.Anggota.get(x.k), kini = a ? B.kodeAnggota(a) : ''; return '<li><b>' + e(namaOrang(x)) + '</b><small>' + e(x.kode) + (kini && kini !== x.kode ? ' · sekarang ' + e(kini) : '') + (a && a.status !== 'AKTIF' ? ' · nonaktif' : '') + '</small></li>'; }).join('') + '</ol>',
      kaki: '<button type="button" class="btn" data-tutup>Tutup</button>' + (op && bisa.length ? '<button type="button" class="btn primer" data-lagi>' + ikon('file-down') + 'Unduh lagi' + (bisa.length < l.length ? ' (' + bisa.length + ')' : '') + '</button>' : '') });
    var b = m.el.querySelector('[data-lagi]'); if (b) b.onclick = function () { m.tutup(); pilihan(bisa, r); };
  }
  W.CetakKartu = { terakhir: terakhir };
})(window);
