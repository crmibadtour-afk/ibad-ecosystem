/* =====================================================================
 * hal-ruang.js — ruang kerja daftar + rincian:
 * Jamaah, Terakhir dibuka, Disematkan (Beranda: hal-beranda.js)
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;

  /* ---------- pembantu ruang kerja ---------- */
  function lebar() { return W.innerWidth > 840; }
  function pertahankanGulir(ctx) {
    var lama = D.querySelector('#isi [data-gulir]'), y = lama ? lama.scrollTop : 0;
    ctx.nanti(function () { var g = ctx.el.querySelector('[data-gulir]'); if (g && y) g.scrollTop = y; });
  }
  function pasangRincian(ctx, id, rute, tutup) {
    var w = ctx.el.querySelector('[data-rincian-wadah]'), ruang = ctx.el.querySelector('.ruang');
    if (!w) return;
    ruang.classList.toggle('ada-rincian', !!id);
    ctx.el.querySelectorAll('[data-pilih-id]').forEach(function (k) { k.classList.toggle('pilih', k.getAttribute('data-pilih-id') === id); });
    if (!id) { w.innerHTML = '<div class="panel panel-rincian">' + U.kosong('user', 'Pilih jamaah', 'Rincian jamaah tampil di sini tanpa berpindah halaman.') + '</div>'; U.lengket(null); return; }
    Rincian.pasang(w, id, { kembali: function () { location.hash = '#/' + rute; }, tutup: tutup });
    if (!lebar()) W.scrollTo(0, 0);
  }

  /* ================= Jamaah ================= */
  var KET_KEL = { '': 'Satu profil untuk tiap orang: riwayat umrah, keluarga, berkas, dan kelengkapan data.', taburah: 'Jamaah yang menabung umrah.', dp: 'Jamaah yang sudah membayar DP.',
    alumni: 'Jamaah yang sudah berangkat bersama IBAD TOUR.', taklim: 'Peserta Majelis Taklim Ibadurrahman.', agen: 'Terdaftar sebagai agen, belum aktivasi Shahib Travelpreneur.' };
  var SARING_KOSONG = { label: '', status: '', tahun: '', grup: '', kabupaten: '', jk: '', usiaMin: '', usiaMaks: '', bulan: '', paspor: '', kelengkapan: '', ulang: '', arsip: '', hidup: '' };
  function saringJamaah(st, kel) {
    var t = Data.T(), lab = App.labelKelompok(kel), s = st.saring || SARING_KOSONG, q = B.normTeks(st.q || '').replace(/\s+/g, ' '), out = [];
    DB.t.Profil.forEach(function (p) {
      if ((p.arsip === 'YA') !== (s.arsip === 'YA')) return;
      var inf = t.info.get(p.id); if (!inf) return;
      if (q && inf.cari.indexOf(q) < 0) return;
      if (lab && inf.label.indexOf(lab) < 0) return;
      if (s.label && inf.label.indexOf(s.label) < 0) return;
      if (s.status && p.statusData !== s.status) return;
      if (s.hidup && (s.hidup === 'HIDUP' ? p.wafat : p.wafat !== s.hidup)) return;
      if (s.tahun && !inf.riwayat.some(function (r) { return String(r.tanggal).slice(0, 4) === s.tahun; })) return;
      if (s.grup && !inf.riwayat.some(function (r) { return r.s.grupId === s.grup; })) return;
      if (s.kabupaten && p.kabupaten !== s.kabupaten) return;
      if (s.jk && p.jk !== s.jk) return;
      if (s.usiaMin || s.usiaMaks) { var us = B.usiaOrang(p); if (us == null || (s.usiaMin && us < +s.usiaMin) || (s.usiaMaks && us > +s.usiaMaks)) return; }
      if (s.bulan && (!p.tglLahir || +p.tglLahir.slice(5, 7) !== +s.bulan)) return;
      if (s.paspor === 'YA' && !inf.paspor) return;
      if (s.kelengkapan === 'rendah' && +p.skor >= 50) return;
      if (s.kelengkapan === 'sedang' && (+p.skor < 50 || +p.skor >= 80)) return;
      if (s.kelengkapan === 'tinggi' && +p.skor < 80) return;
      if (s.ulang === 'YA' && inf.kali < 2) return;
      out.push(p);
    });
    var urut = st.urut || 'nama';
    out.sort(function (a, b) {
      if (urut === 'baru') return (+b.diubah || 0) - (+a.diubah || 0);
      if (urut === 'skor') return (+a.skor || 0) - (+b.skor || 0) || (a.nama < b.nama ? -1 : 1);
      return a.nama < b.nama ? -1 : a.nama > b.nama ? 1 : 0;
    });
    return out;
  }
  function labelSaring(s) {
    var o = [], g;
    if (s.hidup) o.push(['hidup', { HIDUP: 'Hidup', WAFAT: 'Wafat', DILAPORKAN: 'Dilaporkan wafat' }[s.hidup]]); if (s.label) o.push(['label', s.label]); if (s.status) o.push(['status', B.NAMA_STATUS[s.status]]); if (s.tahun) o.push(['tahun', 'Tahun ' + s.tahun]);
    if (s.grup && (g = DB.t.Grup.get(s.grup))) o.push(['grup', g.nama]); if (s.kabupaten) o.push(['kabupaten', s.kabupaten]); if (s.jk) o.push(['jk', U.jk(s.jk)]);
    if (s.usiaMin || s.usiaMaks) o.push(['usia', 'Usia ' + (s.usiaMin || '0') + '–' + (s.usiaMaks || '∞')]); if (s.bulan) o.push(['bulan', 'Lahir ' + B.BULAN[+s.bulan - 1]]);
    if (s.paspor) o.push(['paspor', 'Paspor hampir habis']); if (s.kelengkapan) o.push(['kelengkapan', { rendah: 'Kelengkapan < 50', sedang: 'Kelengkapan 50–79', tinggi: 'Kelengkapan ≥ 80' }[s.kelengkapan]]);
    if (s.ulang) o.push(['ulang', 'Berangkat > 1 kali']); if (s.arsip) o.push(['arsip', 'Arsip']);
    return o;
  }
  function rute(kel) { return 'jamaah' + (kel ? '/' + kel : ''); }
  function kartuOrang(p, pilihId, kel) {
    var inf = Data.T().info.get(p.id) || { label: [] }, g = inf.terakhir ? inf.terakhir.g : null;
    return '<a class="kd' + (p.id === pilihId ? ' pilih' : '') + '" href="#/' + rute(kel) + '/' + e(p.id) + '" data-pilih-id="' + e(p.id) + '"><div class="kd-atas">' + U.avatar(p) +
      '<div class="tumbuh"><div class="baris renggang"><span class="kd-nama">' + e(U.nm(p)) + '</span>' + U.status(p.statusData) + '</div><div class="kd-sub">' + e(p.id) + (g ? ' · ' + e(g.nama) : '') + '</div></div></div>' +
      (inf.label.length || inf.paspor || p.wafat ? '<div class="kd-bawah">' + Wafat.chip(p) + U.chips(inf.label) + (inf.paspor ? '<span class="status kurang">Paspor</span>' : '') + '</div>' : '') + '</a>';
  }
  function barisOrang(p, pilihId, kel) {
    var inf = Data.T().info.get(p.id) || { label: [] }, g = inf.terakhir ? inf.terakhir.g : null, st = p.statusData || '';
    return '<a class="br-orang' + (p.id === pilihId ? ' pilih' : '') + '" href="#/' + rute(kel) + '/' + e(p.id) + '" data-pilih-id="' + e(p.id) + '">' + U.avatar(p, 'kecil') +
      '<span class="tumbuh"><b>' + e(U.nm(p)) + '</b><small>' + e(p.id) + (g ? ' · ' + e(g.nama) : '') + '</small></span>' +
      Wafat.chip(p) + (inf.paspor ? '<span class="status kurang" title="Paspor hampir habis">Paspor</span>' : '') +
      '<span class="titik-status ' + (st === 'LENGKAP' ? 'lengkap' : st === 'PERLU_DICEK' ? 'cek' : 'kurang') + '" title="' + e(B.NAMA_STATUS[st] || 'Kurang') + '"></span></a>';
  }
  function tabelOrang(list, kel) {
    var t = Data.T();
    return '<table class="tabel tabel-jamaah"><thead><tr><th>Jamaah</th><th class="k-nik">NIK</th><th class="k-hp">No. HP</th><th class="k-grup">Grup terakhir</th><th class="k-label">Label</th><th>Status</th><th class="c">Lengkap</th></tr></thead><tbody>' +
      list.map(function (p) {
        var inf = t.info.get(p.id) || { label: [] }, g = inf.terakhir ? inf.terakhir.g : null;
        return '<tr class="klik" data-buka="' + e(p.id) + '"><td class="utama-m"><a class="baris" href="#/' + rute(kel) + '/' + e(p.id) + '" data-pilih-id="' + e(p.id) + '">' + U.avatar(p, 'kecil') + '<span class="sel-nama"><b>' + e(U.nm(p)) + '</b><small>' + e(p.id) + '</small></span></a></td>' +
          '<td class="k-nik angka">' + (p.nik ? e(B.samarkanNik(p.nik)) : '<span class="redup">—</span>') + '</td>' +
          '<td class="k-hp angka">' + (B.hpValid(p.hp) ? e(B.fmtHp(p.hp)) : '<span class="redup">—</span>') + '</td>' +
          '<td class="k-grup">' + (g ? e(g.nama) : '<span class="redup">—</span>') + '</td>' +
          '<td class="k-label"><span class="baris bungkus">' + (Wafat.chip(p) + U.chips(inf.label) || '<span class="redup">—</span>') + '</span></td>' +
          '<td>' + U.status(p.statusData) + '</td><td class="c">' + U.skor(p.skor) + '</td></tr>';
      }).join('') + '</tbody></table>';
  }
  function bukaSaring(ctx) {
    var s = Object.assign({}, SARING_KOSONG, ctx.st.saring || {}), t = Data.T();
    var tahun = {}, kab = {};
    DB.t.Grup.forEach(function (g) { if (g.tahun) tahun[g.tahun] = 1; });
    DB.t.Profil.forEach(function (p) { if (p.kabupaten) kab[p.kabupaten] = 1; });
    var grup = Array.from(DB.t.Grup.values()).sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; });
    void t;
    var m = MR.UI.laci({ judul: 'Saring jamaah', sub: 'Gabungkan beberapa saringan sekaligus.', isi: U.form([
      { k: 'hidup', label: 'Status', jenis: 'pilih', opsi: [['HIDUP', 'Hidup'], ['WAFAT', 'Wafat'], ['DILAPORKAN', 'Dilaporkan wafat']], kosong: 'Semua' },
      { k: 'label', label: 'Label', jenis: 'pilih', opsi: ['ALUMNI', 'TAKLIM', 'TABURAH', 'DP', 'AGEN'], kosong: 'Semua label', lebar: 'l3' },
      { k: 'status', label: 'Status data', jenis: 'pilih', opsi: [['LENGKAP', 'Lengkap'], ['KURANG', 'Kurang'], ['PERLU_DICEK', 'Perlu dicek']], kosong: 'Semua status', lebar: 'l3' },
      { k: 'tahun', label: 'Tahun berangkat', jenis: 'pilih', opsi: Object.keys(tahun).sort().reverse(), kosong: 'Semua tahun', lebar: 'l3' },
      { k: 'grup', label: 'Grup', jenis: 'pilih', opsi: grup.map(function (g) { return [g.id, g.nama]; }), kosong: 'Semua grup', lebar: 'l3' },
      { k: 'kabupaten', label: 'Kabupaten/Kota', jenis: 'pilih', opsi: Object.keys(kab).sort(), kosong: 'Semua', lebar: 'l3' },
      { k: 'jk', label: 'Jenis kelamin', jenis: 'pilih', opsi: [['L', 'Laki-laki'], ['P', 'Perempuan']], kosong: 'Semua', lebar: 'l3' },
      { k: 'usiaMin', label: 'Usia dari', jenis: 'angka', lebar: 'l2' }, { k: 'usiaMaks', label: 'sampai', jenis: 'angka', lebar: 'l2' },
      { k: 'bulan', label: 'Bulan lahir', jenis: 'pilih', opsi: B.BULAN.map(function (b, i) { return [String(i + 1), b]; }), kosong: 'Semua', lebar: 'l2' },
      { k: 'kelengkapan', label: 'Kelengkapan', jenis: 'pilih', opsi: [['rendah', 'Di bawah 50'], ['sedang', '50 sampai 79'], ['tinggi', '80 ke atas']], kosong: 'Semua', lebar: 'l3' },
      { k: 'paspor', label: 'Paspor', jenis: 'saklar', teks: 'Hanya paspor hampir habis', lebar: 'l3' },
      { k: 'ulang', label: 'Keberangkatan', jenis: 'saklar', teks: 'Berangkat lebih dari sekali', lebar: 'l3' },
      { k: 'arsip', label: 'Arsip', jenis: 'saklar', teks: 'Tampilkan profil yang diarsipkan', lebar: 'l3' }], s),
      kaki: '<button type="button" class="btn" data-reset>Atur ulang</button><span class="tumbuh"></span><button type="button" class="btn primer" data-ok>Terapkan</button>' });
    m.el.querySelector('[data-ok]').onclick = function () {
      var d = U.bacaForm(m.el.querySelector('form'));
      ['paspor', 'ulang', 'arsip'].forEach(function (k) { d[k] = d[k] === 'YA' ? 'YA' : ''; });
      ctx.st.saring = d; ctx.st.n = 50; m.tutup(); MR.Router.segarkanDiam();
    };
    m.el.querySelector('[data-reset]').onclick = function () { ctx.st.saring = Object.assign({}, SARING_KOSONG); ctx.st.n = 50; m.tutup(); MR.Router.segarkanDiam(); };
  }
  function eksporJamaah(list) {
    U.muatXlsx().then(function (X) {
      var t = Data.T();
      var baris = list.map(function (p) {
        var inf = t.info.get(p.id) || { label: [] };
        return { 'ID profil': p.id, 'Nama': p.nama, 'JK': p.jk, 'NIK': p.nik, 'Tempat lahir': p.tempatLahir, 'Tanggal lahir': p.tglLahir, 'Alamat': p.alamat, 'Kabupaten/Kota': p.kabupaten,
          'HP': p.hp, 'Email': p.email, 'Paspor': p.paspor, 'Kota terbit': p.pasporKota, 'Terbit': p.pasporTerbit, 'Berlaku hingga': p.pasporHabis, 'Label': inf.label.join(', '),
          'Status data': B.NAMA_STATUS[p.statusData] || '', 'Kelengkapan': +p.skor || 0, 'Grup terakhir': inf.terakhir ? inf.terakhir.g.nama : '', 'Berangkat (kali)': inf.kali, 'Status': p.wafat === 'WAFAT' ? 'Wafat' : p.wafat ? 'Dilaporkan wafat' : 'Hidup', 'Tanggal wafat': p.wafat ? p.wafatTgl || 'YA' : '' };
      });
      var ws = X.utils.json_to_sheet(baris), wb = X.utils.book_new();
      ws['!cols'] = [10, 30, 5, 19, 14, 12, 40, 18, 14, 22, 11, 14, 12, 12, 16, 12, 11, 26, 10, 14, 13].map(function (w) { return { wch: w }; });
      X.utils.book_append_sheet(wb, ws, 'Jamaah');
      X.writeFile(wb, 'Data Jamaah IBAD TOUR ' + B.hariIni() + '.xlsx', { compression: true });
    }).catch(function (er) { MR.UI.galat(er); });
  }
  MR.Router.daftar('jamaah', {
    judul: 'Jamaah', kerangka: 'tabel',
    render: function (ctx) {
      pertahankanGulir(ctx);
      if (ctx.q.saring && !ctx.st._saringDibuka) { ctx.st._saringDibuka = 1; ctx.nanti(function () { bukaSaring(ctx); }); }
      ctx.st.n = ctx.st.n || 50;
      var tata = MR.Pref.ambil('jamaah_tata', 'kartu') === 'baris' ? 'baris' : 'kartu';
      var kel = App.labelKelompok(ctx.arg[0]) ? ctx.arg[0] : '', id0 = kel ? ctx.arg[1] : ctx.arg[0];
      ctx.st._kel = kel;
      var modeLebar = lebar() && !id0 && MR.Pref.ambil('jamaah_lebar', '0') === '1';
      var list = saringJamaah(ctx.st, kel), tampil = list.slice(0, ctx.st.n), pilih = id0 || '', namaKel = kel ? App.KELOMPOK.filter(function (k) { return k[0] === kel; })[0][1] : '', im = App.isiMenu();
      if (!pilih && lebar() && !modeLebar && tampil[0]) pilih = tampil[0].id;
      ctx.st._lebar = modeLebar;
      var aktif = labelSaring(Object.assign({}, SARING_KOSONG, ctx.st.saring || {}));
      ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Data Jamaah' + (namaKel ? ' · ' + namaKel : '') + '</h1><p>' + KET_KEL[kel] + '</p></div><div class="aksi">' +
        (Sesi.op() ? '<button type="button" class="btn primer hanya-lebar" data-a="tambah" data-kunci="n">' + ikon('user-plus') + 'Tambah jamaah</button>' : '') +
        '<button type="button" class="btn" data-a="ekspor">' + ikon('download') + 'Unduh Excel</button>' +
        ((Sesi.op() || Sesi.rm()) ? '<a class="btn" href="#/kontak">' + ikon('contact-round') + 'Cocokkan Kontak</a>' : '') +
        '<span class="pisah-aksi"></span>' + Bar.html('tata-jamaah', 'seg seg-ikon', [['kartu', 'Kartu', 'layout-grid'], ['baris', 'Baris', 'rows-3']].map(function (x) {
          return '<button type="button" data-a="tata" data-v="' + x[0] + '" class="' + (tata === x[0] ? 'aktif' : '') + '" aria-pressed="' + (tata === x[0]) + '" title="Tampilan ' + x[1].toLowerCase() + '">' + ikon(x[2], 'kecil') + '<span>' + x[1] + '</span></button>';
        }).join(''), { atr: 'role="group" aria-label="Tampilan daftar"' }) +
        '<button type="button" class="btn ikon hanya-ruang" data-a="lebar" aria-pressed="' + modeLebar + '" aria-label="' + (modeLebar ? 'Tampilkan rincian jamaah' : 'Tutup rincian, lebarkan daftar') + '" title="' + (modeLebar ? 'Tampilkan rincian jamaah' : 'Tutup rincian, lebarkan daftar') + '">' + ikon(modeLebar ? 'panel-right-open' : 'panel-right-close') + '</button></div></div>' +
        /* di HP dan tablet (submenu sidebar tidak tampil) kelompok dipilih lewat bar ini */
        Bar.html('kelompok-jamaah', 'seg', App.KELOMPOK.map(function (k) { return '<a href="#/' + rute(k[0]) + '" class="' + (k[0] === kel ? 'aktif' : '') + '">' + k[1] + ' <span class="angka-kecil">' + U.angka(im['jamaah/' + k[0]]) + '</span></a>'; }).join(''), { atr: 'role="group" aria-label="Kelompok jamaah"' }).replace('class="bar ', 'class="bar hanya-sempit ') +
        '<div class="ruang' + (id0 ? ' ada-rincian' : '') + (modeLebar ? ' lebar' : '') + '"><section class="panel panel-daftar tata-' + tata + '" aria-label="Daftar jamaah"><div style="padding:16px 16px 8px" class="tumpuk-8">' +
        '<div class="baris"><label class="cari"><span class="sr">Cari jamaah</span>' + ikon('search') + '<input type="search" data-f="q" value="' + e(ctx.st.q || '') + '" placeholder="Cari nama, NIK, paspor, HP, atau ID"></label>' +
        '<button type="button" class="tb-ikon' + (aktif.length ? ' aktif' : '') + '" data-a="saring" aria-label="Saring">' + ikon('list-filter') + '</button></div>' +
        (aktif.length ? Bar.html('saring-jamaah', 'pil-saring', aktif.map(function (x) { return '<button type="button" data-a="hapus-saring" data-k="' + x[0] + '">' + e(x[1]) + ' ' + ikon('x', 'kecil') + '</button>'; }).join(''), { atr: 'role="group" aria-label="Saringan aktif"' }) : '') +
        '<div class="baris renggang teks-kecil"><span class="redup">' + list.length.toLocaleString('id-ID') + ' jamaah' + (function (n) { return n && n < list.length ? ' · ' + n.toLocaleString('id-ID') + '\u00a0wafat' : ''; })(list.filter(function (p) { return p.wafat === 'WAFAT'; }).length) + '</span><label class="baris redup">Urutkan <select class="inp" style="height:32px;width:auto;font-size:12.5px" data-urut>' +
        [['nama', 'Nama A–Z'], ['baru', 'Terbaru diubah'], ['skor', 'Kelengkapan terendah']].map(function (o) { return '<option value="' + o[0] + '"' + ((ctx.st.urut || 'nama') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label></div></div>' +
        (Sesi.op() && /^(WAFAT|DILAPORKAN)$/.test((ctx.st.saring || {}).hidup) ? '<div style="padding:0 16px 10px"><button type="button" class="btn kecil" data-a="wafat-massal">' + ikon('file-up', 'kecil') + 'Tandai wafat dari Excel</button></div>' : '') +
        '<div class="gulir' + (modeLebar && tata === 'kartu' ? ' grid-orang' : '') + '" data-gulir>' + (tampil.length ? (modeLebar && tata === 'baris' ? tabelOrang(tampil, kel) : tampil.map(function (p) { return tata === 'baris' ? barisOrang(p, pilih, kel) : kartuOrang(p, pilih, kel); }).join('')) +
          (list.length > tampil.length ? '<div class="baris renggang teks-kecil" style="padding:8px 2px"><span class="redup">' + tampil.length + ' dari ' + list.length + '</span><button type="button" class="btn kecil" data-a="lagi">Muat 50 berikutnya</button></div>' : '')
          : U.kosong('users', DB.t.Profil.size ? 'Tidak ada yang cocok' : 'Belum ada data jamaah', DB.t.Profil.size ? (kel && !im['jamaah/' + kel] ? 'Belum ada jamaah berlabel ' + namaKel + '.' : 'Ubah kata kunci atau saringan.') : 'Mulai dengan impor Excel manifest atau tambah jamaah satu per satu.', DB.t.Profil.size ? '' : (Sesi.op() ? '<a class="btn primer kecil" href="#/impor">' + ikon('file-up') + 'Impor Excel</a>' : ''))) + '</div></section>' +
        '<section data-rincian-wadah></section></div>';
      if (Sesi.op()) U.fab('Tambah jamaah', function () { FormProfil.buka(null); });
      var inp = ctx.el.querySelector('[data-f=q]');
      inp.addEventListener('input', MR.U.debounce(function () { ctx.st.q = inp.value; ctx.st.n = 50; MR.Router.segarkanDiam(); }, 160));
      ctx.el.querySelector('[data-urut]').onchange = function () { ctx.st.urut = this.value; MR.Router.segarkanDiam(); };
      ctx.aksi({
        tambah: function () { FormProfil.buka(null); },
        saring: function () { bukaSaring(ctx); },
        'hapus-saring': function (b) { var s = Object.assign({}, ctx.st.saring); s[b.dataset.k] = ''; if (b.dataset.k === 'usia') { s.usiaMin = ''; s.usiaMaks = ''; } ctx.st.saring = s; MR.Router.segarkanDiam(); },
        lagi: function () { ctx.st.n += 50; MR.Router.segarkanDiam(); },
        ekspor: function () { eksporJamaah(list); },
        'wafat-massal': function () { Wafat.massal(); },
        tata: function (b) { if (b.classList.contains('aktif')) return; MR.Pref.simpan('jamaah_tata', b.dataset.v); U.transisi(function () { MR.Router.tampilkan({ diam: true }); }, 'vt-ruang'); },
        lebar: function () { aturLebar(!ctx.st._lebar, kel); }
      });
      /* mode lebar: klik jamaah membuka rincian dengan transisi */
      ctx.on('click', '.ruang.lebar [data-pilih-id], .ruang.lebar tr[data-buka]', function (el, ev) {
        if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.button) return;
        var id = el.getAttribute('data-pilih-id') || el.getAttribute('data-buka'); if (!id) return;
        ev.preventDefault();
        U.transisi(function () { history.pushState(null, '', '#/' + rute(kel) + '/' + id); MR.Router.tampilkan({ diam: true }); }, 'vt-ruang');
      });
      ctx.nanti(function () {
        Foto.isi(ctx.el.querySelector('[data-gulir]'));
        if (!modeLebar) pasangRincian(ctx, pilih, rute(kel), function () { aturLebar(true, kel); });
        if (ctx.st._fokusCari) { var x = ctx.el.querySelector('[data-f=q]'); x.focus(); x.setSelectionRange(x.value.length, x.value.length); }
      });
      inp.addEventListener('focus', function () { ctx.st._fokusCari = 1; }); inp.addEventListener('blur', function () { ctx.st._fokusCari = 0; });
    },
    perbarui: function (ctx) {
      var kel = App.labelKelompok(ctx.arg[0]) ? ctx.arg[0] : ''; if (kel !== ctx.st._kel) { ctx.st.n = 50; return false; }
      var id0 = (kel ? ctx.arg[1] : ctx.arg[0]) || '', id = id0, ingin = lebar() && !id && MR.Pref.ambil('jamaah_lebar', '0') === '1';
      if (ingin !== !!ctx.st._lebar) return false;
      if (ingin) return;
      if (!id && lebar()) { var k = ctx.el.querySelector('[data-pilih-id]'); if (k) id = k.getAttribute('data-pilih-id'); }
      pasangRincian(ctx, id, rute(kel), function () { aturLebar(true, kel); });
      if (!id0) ctx.el.querySelector('.ruang').classList.remove('ada-rincian');
    }
  });
  /* buka/tutup panel rincian (mode lebar) */
  function aturLebar(v, kel) {
    MR.Pref.simpan('jamaah_lebar', v ? '1' : '0');
    U.transisi(function () {
      if (v) history.replaceState(null, '', '#/' + rute(kel));
      MR.Router.tampilkan({ diam: true });
    }, 'vt-ruang');
  }

  /* ================= Terakhir dibuka & Disematkan ================= */
  function halPustaka(idHal, judul, jenis, kosongSub) {
    MR.Router.daftar(idHal, {
      judul: judul, kerangka: 'tabel',
      render: function (ctx) {
        var ids = Rincian.Pustaka.ambil(jenis).filter(function (id) { return DB.t.Profil.has(id); });
        var pilih = ctx.arg[0] || (lebar() ? ids[0] || '' : '');
        ctx.el.innerHTML = '<div class="ruang' + (ctx.arg[0] ? ' ada-rincian' : '') + '"><section class="panel panel-daftar"><div class="panel-kepala"><h2>' + e(judul) + '</h2>' +
          (ids.length && jenis === 'terakhir' ? '<button type="button" class="btn kecil" data-a="bersih">Bersihkan</button>' : '') + '</div><div class="gulir" data-gulir>' +
          (ids.length ? ids.map(function (id) { return kartuOrang(DB.t.Profil.get(id), pilih).replace('#/jamaah/', '#/' + idHal + '/'); }).join('') : U.kosong(jenis === 'terakhir' ? 'history' : 'pin', 'Belum ada', kosongSub)) +
          '</div></section><section data-rincian-wadah></section></div>';
        ctx.aksi({ bersih: function () { Rincian.Pustaka.simpan('terakhir', []); MR.Router.segarkanDiam(); } });
        ctx.nanti(function () { Foto.isi(ctx.el); pasangRincian(ctx, pilih, idHal); });
      },
      perbarui: function (ctx) { pasangRincian(ctx, ctx.arg[0] || '', idHal); }
    });
  }
  halPustaka('terakhir', 'Terakhir dibuka', 'terakhir', 'Profil yang Anda buka akan tercatat di sini (khusus perangkat ini).');
  halPustaka('sematan', 'Disematkan', 'sematan', 'Sematkan profil dari menu ⋯ di rincian jamaah agar mudah dibuka lagi.');
})(window, document);
