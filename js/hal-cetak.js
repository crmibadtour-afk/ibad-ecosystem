/* =====================================================================
 * hal-cetak.js — v2.7.0: Cetak Kartu. v2.8.0: ditambah stiker QR (QR saja) dengan catatan cetaknya sendiri.
 *  Admin memilih anggota, mengunduh sisi depan dan/atau belakang
 * (satu-satu atau semuanya), lalu menyerahkannya ke percetakan. Setiap unduhan masuk Riwayat.
 * Gambar berukuran 85×54 mm (300 dpi atau lebih) supaya tercetak sesuai ukuran.
 * ===================================================================== */
(function (W) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e, BATAS = 100;       /* kartu per berkas unduhan, agar ringan di laptop kantor */
  var SISI = { dua: 'Depan dan belakang', depan: 'Depan saja', belakang: 'Belakang saja' }, STIKER = { min: 15, maks: 60 };
  var CARA = {
    ZIP: ['Satu-satu', 'Tiap kartu menjadi file gambar sendiri, dikumpulkan dalam satu ZIP. Cocok untuk percetakan.'],
    PDF: ['Semuanya jadi satu PDF', 'Satu kartu per halaman, ukuran 85×54 mm.'],
    A4: ['PDF A4 dengan tanda potong', 'Untuk dicetak sendiri di kantor. Cetak ukuran 100%, jangan "sesuaikan halaman".']
  }, NAMA_CARA = { SATU: 'Satu anggota', ZIP: 'ZIP, satu file per kartu', PDF: 'Satu PDF', A4: 'PDF A4' };
  var CARA_QR = {
    A4: ['Lembar A4 dengan garis potong', 'Untuk kertas stiker A4. Nama dan kode tertulis di luar garis potong supaya stikernya tidak tertukar. Cetak ukuran 100%, jangan "sesuaikan halaman".'],
    PDF: ['Satu stiker per halaman', 'Untuk printer label. Ukuran halamannya sama dengan ukuran stiker.'],
    ZIP: ['Satu-satu', 'Tiap QR menjadi file gambar sendiri bernama kode anggota, dikumpulkan dalam satu ZIP.']
  };
  function isi(r) { return String(r.anggota || '').split(',').filter(Boolean).map(function (x) { var y = x.split(':'); return { k: y[0], kode: y[1] || y[0] }; }); }
  /* kunci anggota → { n, waktu, kode: { kode yang pernah dicetak } }; kartu dan stiker QR dicatat terpisah */
  var _peta = null;
  function peta(qr) {
    if (_peta && _peta.versi === DB.versi) return _peta[qr ? 'qr' : 'kartu'];
    var ka = new Map(), st = new Map(); DB.t.CetakKartu.forEach(function (r) { var m = r.sisi === 'qr' ? st : ka; isi(r).forEach(function (x) { var o = m.get(x.k) || { n: 0, waktu: '', kode: {} }; o.n++; o.kode[x.kode] = 1; if (r.waktu > o.waktu) o.waktu = r.waktu; m.set(x.k, o); }); });
    _peta = { versi: DB.versi, kartu: ka, qr: st }; return qr ? st : ka;
  }
  /* '' = belum · 'UBAH' = kodenya berganti sejak dicetak · 'SUDAH' */
  function keadaan(a, qr) { var o = peta(qr).get(a.kodeIti); return !o ? '' : o.kode[B.kodeAnggota(a)] ? 'SUDAH' : 'UBAH'; }
  function terakhir(a, qr) { var o = peta(qr).get(a.kodeIti); return o ? U.tgl(o.waktu.slice(0, 10)) + (o.n > 1 ? ' · ' + o.n + '×' : '') : ''; }

  /* ================= unduh ================= */
  function data(a) { return Keanggotaan.kartuData(a, DB.t.Profil.get(a.profilId)); }
  function simpan(list, cara, sisi) { return T('kartu.cetak', { anggota: list.map(function (a) { return a.kodeIti; }), cara: cara, sisi: sisi }, { diam: true }); }
  /* list: anggota. Lebih dari 100 dibagi beberapa berkas; berkas disiapkan → dicatat di Riwayat → diunduh, jadi riwayat selalu sama dengan yang diunduh. */
  function unduh(list, cara, sisi, stk) {
    var bagian = [], selesai = 0, hari = B.hariIni(), qr = sisi === 'qr', benda = qr ? 'stiker QR' : 'kartu'; for (var i = 0; i < list.length; i += BATAS) bagian.push(list.slice(i, i + BATAS));
    var pg = U.progres('Menyiapkan ' + list.length + ' ' + benda);
    return bagian.reduce(function (pr, l, no) {
      return pr.then(function () {
        var d = l.map(data), maju = function (n) { pg.atur(selesai + n, list.length); }, nama = (qr ? 'Stiker QR IBAD TOUR ' : 'Kartu IBAD TOUR ') + hari + ' ' + l.length + (qr ? ' stiker ' + stk.mm + ' mm' : ' kartu') + (qr || sisi === 'dua' ? '' : ' ' + sisi) + (bagian.length > 1 ? ' bagian ' + (no + 1) + ' dari ' + bagian.length : '');
        return (qr && cara !== 'ZIP' ? Kartu[cara === 'A4' ? 'stikerA4' : 'stikerHalaman'](d, stk, maju) : cara === 'ZIP' ? (qr ? Kartu.stikerBerkas(d, stk, maju) : Kartu.berkasGambar(d, sisi, maju)).then(function (f) { return XlsxTulis.zip(f, 'application/zip'); }) : cara === 'PDF' ? Kartu.pdfHalaman(d, sisi, maju) : Kartu.pdfMassal(d, sisi, maju)).then(function (b) { return simpan(l, cara, sisi).then(function () { U.unduh(b, nama + (cara === 'ZIP' ? '.zip' : cara === 'A4' ? ' A4.pdf' : '.pdf')); selesai += l.length; }); });
      });
    }, Promise.resolve()).then(function () { pg.tutup(); MR.UI.toast(list.length + ' ' + benda + ' diunduh dan dicatat di Riwayat.' + (bagian.length > 1 ? ' Ada ' + bagian.length + ' berkas.' : ''), 'ok', { durasi: 6000 }); }, function (er) { pg.tutup(); MR.UI.galat(er); throw er; });
  }
  function satu(a, apa, o) {
    var d = data(a);
    return (apa === 'qr' ? Kartu.stikerBerkas([d], o).then(function (f) { return new Blob([f[0].isi], { type: 'image/jpeg' }); }) : apa === 'dua' ? Kartu.pdfHalaman([d], 'dua') : Kartu.berkasGambar([d], apa).then(function (f) { return new Blob([f[0].isi], { type: 'image/jpeg' }); }))
      .then(function (b) { return simpan([a], 'SATU', apa).then(function () { U.unduh(b, apa === 'qr' ? Kartu.namaBerkas(d, ' QR ' + o.mm + ' mm.jpg').replace('ID Card ', '') : Kartu.namaBerkas(d, apa === 'dua' ? '.pdf' : ' ' + apa + '.jpg')); }); }).then(function () { MR.UI.toast((apa === 'qr' ? 'QR ' : 'Kartu ') + B.judul(d.nama) + ' diunduh dan dicatat di Riwayat.', 'ok'); }, function (er) { MR.UI.galat(er); });
  }
  function kel(k, o, v) { return '<div class="pilih-cara" role="radiogroup">' + Object.keys(o).map(function (x) { return '<label><input type="radio" name="' + k + '" value="' + x + '"' + (x === v ? ' checked' : '') + '><span><b>' + (Array.isArray(o[x]) ? o[x][0] + '</b><small>' + e(o[x][1]) + '</small>' : o[x] + '</b>') + '</span></label>'; }).join('') + '</div>'; }
  var alamat = function () { return 'QR membuka <b>' + e(location.host) + '/portal</b>, jadi alamat ini jangan dihapus setelah dicetak.'; };
  function pilihan(list, awal, saatSelesai) {
    awal = awal || {}; if (awal.sisi === 'qr') return pilihanQr(list, saatSelesai); var n = list.length;
    var m = MR.UI.modal({ judul: 'Unduh ' + U.angka(n) + ' kartu', sub: n === 1 ? e((DB.t.Profil.get(list[0].profilId) || {}).nama) : '', sempit: true, isi: '<form novalidate><h3 class="ck-sub">Sisi kartu</h3>' + kel('sisi', SISI, SISI[awal.sisi] ? awal.sisi : 'dua').replace('pilih-cara', 'pilih-cara ck-sisi') + '<h3 class="ck-sub">Cara unduh</h3>' + kel('cara', CARA, CARA[awal.cara] ? awal.cara : 'ZIP') + '</form>' +
      '<p class="redup teks-kecil">' + (n > BATAS ? 'Dibagi menjadi ' + Math.ceil(n / BATAS) + ' berkas, paling banyak ' + BATAS + ' kartu per berkas. Bila browser bertanya, izinkan mengunduh beberapa file. ' : '') + alamat() + '</p>',
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>' + ikon('file-down') + 'Unduh</button>' }), f = m.el.querySelector('form');
    m.el.querySelector('[data-ok]').onclick = function () { var c = f.querySelector('[name=cara]:checked').value, s = f.querySelector('[name=sisi]:checked').value; m.tutup(); unduh(list, c, s).then(saatSelesai || function () { }, function () { }).then(function () { MR.Router.segarkanDiam(); }); };
  }

  /* ukuran, tulisan, dan cara unduh stiker diingat di perangkat ini */
  function aturanStiker() { var s = {}; try { s = JSON.parse(MR.Pref.ambil('stiker', '{}')) || {}; } catch (x) { } return { mm: +s.mm >= STIKER.min && +s.mm <= STIKER.maks ? +s.mm : 0, tulis: !!s.tulis, cara: CARA_QR[s.cara] ? s.cara : 'A4' }; }
  function pilihanQr(list, saatSelesai) {
    var n = list.length, s = aturanStiker(), d0 = data(list[0]), awal = s.mm || 25, urut = 0, pil = n > 1 ? CARA_QR : { SATU: ['Gambar QR (JPG)', 'Satu file gambar bernama kode anggota.'], PDF: CARA_QR.PDF, A4: CARA_QR.A4 }, dc = n > 1 ? s.cara : s.cara === 'ZIP' ? 'SATU' : s.cara;
    var m = MR.UI.modal({ judul: 'Unduh ' + U.angka(n) + ' stiker QR', sub: n === 1 ? e(d0.nama) : '', isi: '<form novalidate><div class="stk-atas"><div class="stk-lihat" data-lihat aria-hidden="true"></div><div class="stk-ukur"><label class="ck-sub" for="stk-mm">Sisi stiker (mm)</label><div class="stk-angka"><input class="inp angka" type="number" inputmode="numeric" id="stk-mm" name="mm" min="' + STIKER.min + '" max="' + STIKER.maks + '" step="1" value="' + awal + '"><span data-cepat></span></div><span class="galat-kecil" data-galat role="alert" hidden></span>' +
      '<label class="stk-tulis"><input type="checkbox" name="tulis"' + (s.tulis ? ' checked' : '') + '><span><b>Cetak kode anggota di stiker</b><small>Tertulis di bawah QR, stikernya 4 mm lebih tinggi.</small></span></label></div></div>' + '<h3 class="ck-sub">Cara unduh</h3>' + kel('cara', pil, dc) + '</form><p class="redup teks-kecil"><span data-lembar></span>' + alamat() + ' Coba pindai satu stiker dulu sebelum mencetak semuanya.</p>',
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>' + ikon('file-down') + 'Unduh</button>' }), f = m.el.querySelector('form'), g = m.el.querySelector('[data-galat]'), ok = m.el.querySelector('[data-ok]');
    function baca() { return { mm: Math.round(+f.mm.value), tulis: f.tulis.checked, cara: f.querySelector('[name=cara]:checked').value }; }
    function segar() {
      var o = baca(), sah = o.mm >= STIKER.min && o.mm <= STIKER.maks, no = ++urut; ok.disabled = !sah; g.hidden = sah; g.textContent = sah ? '' : 'Isi ' + STIKER.min + ' sampai ' + STIKER.maks + ' mm.'; if (!sah) return;
      f.querySelectorAll('[data-mm]').forEach(function (b) { b.classList.toggle('aktif', +b.dataset.mm === o.mm); });
      var L = Kartu.lembarStiker(o), per = L.kol * L.brs; m.el.querySelector('[data-lembar]').textContent = o.cara === 'A4' ? 'Muat ' + per + ' stiker per lembar, jadi perlu ' + U.angka(Math.ceil(n / per)) + ' lembar A4. ' : '';
      Kartu.stiker(d0, o, false).then(function (c) { var w = m.el.querySelector('[data-lihat]'); if (no !== urut || !w) return; c.style.width = o.mm + 'mm'; c.style.height = 'auto'; w.innerHTML = ''; w.appendChild(c); }, function () { });
    }
    function cepat(list) { m.el.querySelector('[data-cepat]').innerHTML = list.map(function (x) { return '<button type="button" class="btn kecil" data-mm="' + x[0] + '">' + x[1] + '</button>'; }).join(''); segar(); }
    cepat([[20, '20'], [25, '25'], [30, '30']]);
    /* desain kartu punya kotak QR: ukuran stiker mengikutinya, kecuali admin sudah pernah memilih sendiri */
    Kartu.kotakQr(list[0].jenis).then(function (x) { if (m.tertutup || x < STIKER.min || x > STIKER.maks) return; if (!s.mm && +f.mm.value === awal) f.mm.value = x; cepat([[x, x + ' (kotak QR di desain)']].concat([20, 25, 30].filter(function (y) { return y !== x; }).map(function (y) { return [y, String(y)]; }))); });
    f.addEventListener('input', segar); f.addEventListener('submit', function (ev) { ev.preventDefault(); });
    f.addEventListener('click', function (ev) { var b = ev.target.closest('[data-mm]'); if (b) { f.mm.value = b.dataset.mm; segar(); } });
    ok.onclick = function () { var o = baca(); MR.Pref.simpan('stiker', JSON.stringify({ mm: o.mm, tulis: o.tulis, cara: o.cara === 'SATU' ? 'ZIP' : o.cara })); m.tutup(); (o.cara === 'SATU' ? satu(list[0], 'qr', o) : unduh(list, o.cara, 'qr', o)).then(saatSelesai || function () { }, function () { }).then(function () { MR.Router.segarkanDiam(); }); };
  }

  /* ================= halaman ================= */
  var JENIS = [['', 'Semua jenis'], ['MEMBERSHIP', 'Membership'], ['TRAVELPRENEUR', 'Travelpreneur']];
  function aktif() { return Array.from(DB.t.Anggota.values()).filter(function (a) { return a.status === 'AKTIF' && DB.t.Profil.has(a.profilId); }).sort(function (a, b) { return B.kodeAnggota(a) < B.kodeAnggota(b) ? -1 : 1; }); }
  function peringatan(semua, qr) {
    var lama = semua.filter(function (a) { return !a.kode; }).length, h = '';
    if (lama) h += '<div class="pemberitahuan" style="margin-bottom:12px">' + ikon('triangle-alert') + '<span><b>' + U.angka(lama) + ' anggota masih memakai kode lama.</b> Susun kodenya dulu di menu Shahib Membership supaya ' + (qr ? 'stikernya' : 'kartunya') + ' tidak perlu dicetak ulang.</span><a class="btn kecil" href="#/anggota/membership">Buka</a></div>';
    if (!qr && !Kartu.adaTemplate()) h += '<div class="pemberitahuan" style="margin-bottom:12px">' + ikon('info') + '<span>Desain kartu 85×54 mm belum diunggah, jadi kartunya memakai desain bawaan.</span><a class="btn kecil" href="#/pengaturan/kartu">Unggah desain</a></div>';
    return h;
  }
  MR.Router.daftar('cetak-kartu', {
    judul: 'Cetak Kartu', kerangka: 'tabel',
    render: function (ctx) {
      var st = ctx.st, op = Sesi.op(), riw = Array.from(DB.t.CetakKartu.values()).sort(function (a, b) { return a.id < b.id ? 1 : -1; }); st.per = st.per || {};
      if (st.asal !== ctx.q.jenis) { st.asal = ctx.q.jenis; if (ctx.q.jenis !== undefined) st.jenis = ctx.q.jenis; }        /* dibuka dari daftar Membership/Travelpreneur */
      var tab = !op || ctx.arg[0] === 'riwayat' ? 'riwayat' : ctx.arg[0] === 'qr' ? 'qr' : 'pilih', qr = tab === 'qr', benda = qr ? 'stiker' : 'kartu', keadaanIni = function (a) { return keadaan(a, qr); };
      st.pilih = st.per[tab] = st.per[tab] || {};                                        /* pilihan kartu dan stiker terpisah */
      ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Cetak Kartu</h1><p>' + (op ? qr ? 'Pilih anggota, unduh QR-nya, cetak di kertas stiker, lalu tempel di kartunya.' : 'Pilih anggota, unduh kartunya, lalu serahkan ke percetakan.' : 'Kartu anggota yang sudah diunduh untuk dicetak.') + '</p></div></div>' +
        (op ? Bar.html('cetak-tab', 'seg', [['', 'Kartu', ''], ['qr', 'Stiker QR', ''], ['riwayat', 'Riwayat', riw.length]].map(function (x) { return '<a href="#/cetak-kartu' + (x[0] ? '/' + x[0] : '') + '" class="' + ((x[0] || 'pilih') === tab ? 'aktif' : '') + '">' + x[1] + (x[2] === '' ? '' : ' <span class="angka-kecil">' + U.angka(x[2]) + '</span>') + '</a>'; }).join(''), { atr: 'role="group" aria-label="Bagian Cetak Kartu"' }) : '') + '<div class="ck" style="margin-top:14px">' + (tab === 'riwayat' ? htmlRiwayat(riw, st) : '') + '</div>';
      if (tab === 'riwayat') return ctx.aksi({
        lagi: function () { st.batasR = (st.batasR || 50) + 50; MR.Router.segarkanDiam(); },
        lihat: function (b) { lihat(DB.t.CetakKartu.get(b.dataset.id), op); }
      });
      var semua = aktif(), q = B.normTeks(st.q || '').toUpperCase(), hidup = {}; semua.forEach(function (a) { hidup[a.kodeIti] = a; }); Object.keys(st.pilih).forEach(function (k) { if (!hidup[k]) delete st.pilih[k]; });
      var jenis = semua.filter(function (a) { return !st.jenis || a.jenis === st.jenis; }), nBelum = jenis.filter(function (a) { return keadaanIni(a) !== 'SUDAH'; }).length; st.saring = st.saring || 'belum';
      var list = jenis.filter(function (a) { if (st.saring !== 'semua' && (keadaanIni(a) === 'SUDAH') !== (st.saring === 'sudah')) return false; if (!q) return true; var inf = Data.T().info.get(a.profilId); return inf && inf.cari.indexOf(q) > -1; }), tampil = list.slice(0, st.batas || 100);
      function bilah() {
        var n = Object.keys(st.pilih).length, di = list.filter(function (a) { return st.pilih[a.kodeIti]; }).length;
        return '<div class="bilah-massal" data-bilah><label class="cek-semua"><input type="checkbox" data-semua' + (list.length && di === list.length ? ' checked' : '') + (list.length ? '' : ' disabled') + '><span>Pilih semua <b class="angka">' + U.angka(list.length) + '</b></span></label><span class="tumbuh redup teks-kecil">' + (n ? '<b class="angka">' + U.angka(n) + '</b> dipilih' + (n > di ? ' (' + U.angka(n - di) + ' di luar saringan ini)' : '') : 'Belum ada yang dipilih') + '</span>' + (n ? '<button type="button" class="btn kecil" data-a="kosong">Kosongkan</button>' : '') + '<button type="button" class="btn primer" data-a="unduh"' + (n ? '' : ' disabled') + '>' + ikon(qr ? 'qr-code' : 'file-down') + 'Unduh ' + (n ? U.angka(n) + ' ' + benda : benda) + '</button></div>';
      }
      ctx.el.querySelector('.ck').innerHTML = peringatan(semua, qr) + '<div class="ck-saring"><div class="cari"><span>' + ikon('search') + '</span><input type="search" data-f="q" placeholder="Cari nama, kode, atau HP" aria-label="Cari anggota" value="' + e(st.q || '') + '"></div>' +
        Bar.html('cetak-saring', 'pil-saring', [['belum', 'Belum dicetak', nBelum], ['sudah', 'Sudah dicetak', jenis.length - nBelum], ['semua', 'Semua', jenis.length]].map(function (x) { return '<button type="button" data-a="saring" data-v="' + x[0] + '" class="' + (st.saring === x[0] ? 'aktif' : '') + '">' + x[1] + ' <span class="angka-kecil">' + U.angka(x[2]) + '</span></button>'; }).join(''), { atr: 'role="group" aria-label="Status cetak"' }) +
        '<select class="inp" data-f="jenis" aria-label="Jenis anggota">' + JENIS.map(function (x) { return '<option value="' + x[0] + '"' + ((st.jenis || '') === x[0] ? ' selected' : '') + '>' + x[1] + '</option>'; }).join('') + '</select></div>' + bilah() +
        (tampil.length ? '<div class="daftar-pilih">' + tampil.map(function (a) {
          var p = DB.t.Profil.get(a.profilId), k = keadaanIni(a);
          return '<label class="kd-pilih' + (st.pilih[a.kodeIti] ? ' dipilih' : '') + '"><input type="checkbox" data-pilih="' + e(a.kodeIti) + '"' + (st.pilih[a.kodeIti] ? ' checked' : '') + ' aria-label="Pilih ' + e(U.nm(p)) + '"><span class="kd-pilih-isi"><span class="baris">' + U.avatar(p, 'kecil') + '<span class="tumbuh"><b>' + e(U.nm(p)) + '</b><small>' + e(B.kodeAnggota(a)) + ' · ' + (a.jenis === 'TRAVELPRENEUR' ? 'Travelpreneur' : 'Membership') + '</small></span></span>' +
            '<span class="ck-status"><span class="status ' + (k === 'SUDAH' ? 'lengkap' : k ? 'cek' : 'netral') + '">' + (k === 'SUDAH' ? 'Dicetak' : k ? 'Kode berubah' : 'Belum') + '</span>' + (k ? '<small>' + e(terakhir(a, qr)) + '</small>' : '') + '</span><button type="button" class="btn kecil" data-a="satu" data-id="' + e(a.kodeIti) + '" aria-label="Unduh ' + benda + ' ' + e(U.nm(p)) + '">' + ikon('download', 'kecil') + 'Unduh</button></span></label>';
        }).join('') + '</div>' + (list.length > tampil.length ? '<button type="button" class="btn lebar-penuh" style="margin-top:10px" data-a="lagi">Tampilkan 100 lagi</button>' : '') :
          '<div class="ki">' + U.kosong('id-card', q ? 'Tidak ditemukan' : !semua.length ? 'Belum ada anggota aktif' : st.saring === 'belum' ? 'Semua ' + benda + ' sudah dicetak' : 'Belum ada ' + benda + ' yang dicetak', q ? 'Periksa ejaan atau kode, atau ganti saringannya.' : st.saring === 'belum' && semua.length ? 'Anggota baru akan tampil di sini.' : '') + '</div>');
      var gantiBilah = function () { ctx.el.querySelector('[data-bilah]').outerHTML = bilah(); setengah(); }, setengah = function () { var s = ctx.el.querySelector('[data-semua]'), di = list.filter(function (a) { return st.pilih[a.kodeIti]; }).length; if (s) s.indeterminate = di > 0 && di < list.length; };
      setengah(); ctx.nanti(function () { Foto.isi(ctx.el); });
      var inp = ctx.el.querySelector('[data-f=q]'); inp.addEventListener('input', MR.U.debounce(function () { st.q = inp.value; st.batas = 0; MR.Router.segarkanDiam(); }, 160));
      ctx.on('change', '[data-f=jenis]', function (s) { st.jenis = s.value; st.batas = 0; MR.Router.segarkanDiam(); });
      ctx.on('change', '[data-pilih]', function (c) { if (c.checked) st.pilih[c.dataset.pilih] = 1; else delete st.pilih[c.dataset.pilih]; c.closest('.kd-pilih').classList.toggle('dipilih', c.checked); gantiBilah(); });
      ctx.on('change', '[data-semua]', function (c) { list.forEach(function (a) { if (c.checked) st.pilih[a.kodeIti] = 1; else delete st.pilih[a.kodeIti]; }); ctx.el.querySelectorAll('[data-pilih]').forEach(function (x) { x.checked = c.checked; x.closest('.kd-pilih').classList.toggle('dipilih', c.checked); }); gantiBilah(); });
      ctx.aksi({
        saring: function (b) { st.saring = b.dataset.v; st.batas = 0; MR.Router.segarkanDiam(); }, lagi: function () { st.batas = (st.batas || 100) + 100; MR.Router.segarkanDiam(); },
        kosong: function () { st.per[tab] = {}; MR.Router.segarkanDiam(); },
        unduh: function () { pilihan(semua.filter(function (a) { return st.pilih[a.kodeIti]; }), qr ? { sisi: 'qr' } : null, function () { st.per[tab] = {}; }); },
        satu: function (b) { var a = hidup[b.dataset.id], j = function (apa) { return function () { var pg = U.progres('Menyiapkan ' + benda); satu(a, apa).then(function () { pg.tutup(); MR.Router.segarkanDiam(); }); }; }; if (qr) return pilihan([a], { sisi: 'qr' }); U.menuTarik(b, [{ label: 'PDF depan & belakang', ikon: 'file-down', fn: j('dua') }, { label: 'Gambar depan (JPG)', ikon: 'image', fn: j('depan') }, { label: 'Gambar belakang (JPG)', ikon: 'image', fn: j('belakang') }, { label: 'QR saja untuk stiker', ikon: 'qr-code', fn: function () { pilihan([a], { sisi: 'qr' }); } }]); }
      });
    }
  });
  function caraRiwayat(r) { return r.sisi === 'qr' && r.cara === 'ZIP' ? 'ZIP, satu file per stiker' : NAMA_CARA[r.cara] || r.cara; }
  function siapa(u) { return (DB.t.Pengguna.get(u) || {}).nama || u; }
  function namaOrang(x) { var a = DB.t.Anggota.get(x.k), p = a && DB.t.Profil.get(a.profilId); return p ? p.nama : 'Data sudah dihapus'; }
  function htmlRiwayat(riw, st) {
    if (!riw.length) return '<div class="ki">' + U.kosong('history', 'Belum ada riwayat', 'Setiap kartu yang diunduh dari menu ini tercatat di sini.') + '</div>';
    var tampil = riw.slice(0, st.batasR || 50);
    return '<div class="daftar-pilih">' + tampil.map(function (r) {
      var l = isi(r), nm = l.slice(0, 3).map(namaOrang).map(function (x) { return B.judul(x); }).join(', ') + (l.length > 3 ? ', dan ' + U.angka(l.length - 3) + ' lainnya' : '');
      return '<button type="button" class="kd-pilih ck-riwayat" data-a="lihat" data-id="' + e(r.id) + '"><span class="bulat-ikon">' + ikon(r.sisi === 'qr' ? 'qr-code' : 'printer') + '</span><span class="tumbuh"><b>' + U.angka(r.jumlah) + (r.sisi === 'qr' ? ' stiker QR' : ' kartu · ' + (SISI[r.sisi] || r.sisi).toLowerCase()) + '</b><small class="ck-nama">' + e(nm) + '</small><small>' + e(U.waktu(r.waktu)) + ' · ' + e(siapa(r.oleh)) + ' · ' + e(caraRiwayat(r)) + '</small></span>' + ikon('chevron-right') + '</button>';
    }).join('') + '</div>' + (riw.length > tampil.length ? '<button type="button" class="btn lebar-penuh" style="margin-top:10px" data-a="lagi">Tampilkan 50 lagi</button>' : '');
  }
  function lihat(r, op) {
    var l = isi(r), bisa = l.map(function (x) { return DB.t.Anggota.get(x.k); }).filter(function (a) { return a && a.status === 'AKTIF' && DB.t.Profil.has(a.profilId); });
    var m = MR.UI.modal({ judul: U.angka(r.jumlah) + (r.sisi === 'qr' ? ' stiker QR' : ' kartu') + ' diunduh', sub: e(U.waktu(r.waktu)) + ' · ' + e(siapa(r.oleh)), isi: '<p class="redup" style="margin-bottom:12px">' + (r.sisi === 'qr' ? 'Stiker QR' : SISI[r.sisi] || e(r.sisi)) + ' · ' + e(caraRiwayat(r)) + '</p><ol class="ck-isi">' + l.map(function (x) { var a = DB.t.Anggota.get(x.k), kini = a ? B.kodeAnggota(a) : ''; return '<li><b>' + e(namaOrang(x)) + '</b><small>' + e(x.kode) + (kini && kini !== x.kode ? ' · sekarang ' + e(kini) : '') + (a && a.status !== 'AKTIF' ? ' · nonaktif' : '') + '</small></li>'; }).join('') + '</ol>',
      kaki: '<button type="button" class="btn" data-tutup>Tutup</button>' + (op && bisa.length ? '<button type="button" class="btn primer" data-lagi>' + ikon('file-down') + 'Unduh lagi' + (bisa.length < l.length ? ' (' + bisa.length + ')' : '') + '</button>' : '') });
    var b = m.el.querySelector('[data-lagi]'); if (b) b.onclick = function () { m.tutup(); pilihan(bisa, r); };
  }
  W.CetakKartu = { terakhir: terakhir };
})(window);
