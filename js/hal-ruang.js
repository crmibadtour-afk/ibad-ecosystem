/* =====================================================================
 * hal-ruang.js — ruang kerja daftar + rincian:
 * Beranda (Tugas Saya), Jamaah, Terakhir dibuka, Disematkan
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

  /* ================= Beranda: Tugas Saya ================= */
  function daftarTugas() {
    var t = Data.T(), hari = t.hari, th = +hari.slice(0, 4), u = Sesi.pengguna.username, rm = Sesi.rm(), out = [];
    var selesai = {}; DB.t.TugasSelesai.forEach(function (x) { if (x.user === u) selesai[String(x.kunci).replace(/\|[^|]*$/, '')] = 1; });
    DB.t.Profil.forEach(function (p) {
      if (p.arsip === 'YA') return;
      var inf = t.info.get(p.id); if (!inf) return;
      if (p.tglLahir) {
        var ul = B.tglUltah(p.tglLahir, th); if (ul < hari) ul = B.tglUltah(p.tglLahir, th + 1);
        var d = B.selisihHari(hari, ul);
        if (d <= 6) { var k = 'ultah|' + p.id + '|' + ul; if (!selesai[k]) out.push({ p: p, inf: inf, jenis: 'ultah', kel: d === 0 ? 0 : 1, urut: d, judul: d === 0 ? 'Berulang tahun hari ini' : 'Ulang tahun ' + B.fmtTanggal(ul, 'pendek'), waktu: d === 0 ? 'Hari ini' : B.fmtTanggal(ul, 'pendek'), kunci: k }); }
      }
      if (rm) {
        if (!B.hpValid(p.hp) && (inf.label.indexOf('ALUMNI') > -1 || inf.label.indexOf('TAKLIM') > -1)) out.push({ p: p, inf: inf, jenis: 'hp', kel: 2, urut: 0, judul: 'Lengkapi nomor HP', waktu: '' });
        return;
      }
      if (inf.mendatang) {
        var sisa = B.selisihHari(hari, inf.mendatang.tanggal), kg = sisa <= 30 ? 0 : sisa <= 90 ? 1 : 2;
        if (inf.paspor) out.push({ p: p, inf: inf, jenis: 'paspor', kel: kg, urut: sisa, judul: inf.paspor.tingkat === 'habis' ? 'Paspor sudah habis' : 'Paspor hampir habis', waktu: 'Berangkat ' + B.fmtTanggal(inf.mendatang.tanggal, 'pendek') });
        if (p.statusData === 'KURANG' && sisa <= 60) out.push({ p: p, inf: inf, jenis: 'kurang', kel: sisa <= 21 ? 0 : 1, urut: sisa, judul: 'Data belum lengkap', waktu: 'Berangkat ' + B.fmtTanggal(inf.mendatang.tanggal, 'pendek') });
      }
    });
    if (!rm) DB.t.PerluDicek.forEach(function (c) {
      if (c.status !== 'TERBUKA') return;
      var p = c.profilId ? DB.t.Profil.get(c.profilId) : null; if (p && p.arsip === 'YA') return;
      var nama = p ? p.nama : (function () { try { return (JSON.parse(c.data || '{}').data || {}).nama || 'Baris impor ditahan'; } catch (x) { return 'Baris impor ditahan'; } })();
      out.push({ p: p || { id: '', nama: nama }, inf: p ? t.info.get(p.id) : null, jenis: 'cek', cek: c, kel: +c.prioritas === 1 ? 0 : +c.prioritas === 2 ? 1 : 2, urut: +c.prioritas, judul: c.masalah, waktu: 'Perlu dicek' });
    });
    /* Rilis 4–6: jadwal follow up milik sendiri, antrean verifikasi, kehadiran menunggu dicocokkan */
    var L = Data.L(), batasFu = B.tambahHari(hari, 6);
    L.fu.forEach(function (list, pid) {
      var f = list[0]; if (!f || f.oleh !== u || !f.jadwalBerikutnya || f.jadwalBerikutnya > batasFu) return;
      var p = DB.t.Profil.get(pid); if (!p || p.arsip === 'YA') return;
      var ag = t.agt.get(pid); if (ag && ag.status === 'AKTIF') return;
      var k = 'fu|' + f.id; if (selesai[k]) return;
      var d = B.selisihHari(hari, f.jadwalBerikutnya);
      out.push({ p: p, inf: t.info.get(pid), jenis: 'fu', kel: d <= 0 ? 0 : 1, urut: d, judul: d < 0 ? 'Follow up terlambat ' + (-d) + ' hari' : d === 0 ? 'Follow up hari ini' : 'Follow up ' + B.fmtTanggal(f.jadwalBerikutnya, 'pendek'), waktu: Layanan.STATUS_FU[f.status] || '', href: '#/followup/' + pid, kunci: k });
    });
    if (Sesi.op()) {
      L.pjMenunggu.forEach(function (x) {
        var p = x.profilId ? DB.t.Profil.get(x.profilId) : null, nama = p ? p.nama : (function () { try { return JSON.parse(x.dataPemohon || '{}').nama || x.id; } catch (er) { return x.id; } })();
        var lama = B.selisihHari(String(x.dibuat).slice(0, 10), hari);
        out.push({ p: p || { id: '', nama: nama }, inf: p ? t.info.get(p.id) : null, jenis: 'verif', kel: lama >= 2 ? 0 : 1, urut: -lama, judul: 'Verifikasi ' + U.jenisAnggota(x.jenis), waktu: U.waktu(x.dibuat), href: '#/verifikasi/' + x.id });
      });
      var tunggu = {};
      DB.t.Kehadiran.forEach(function (k) { if (k.status === 'MENUNGGU') tunggu[k.agendaId] = (tunggu[k.agendaId] || 0) + 1; });
      Object.keys(tunggu).forEach(function (aid) {
        var a = DB.t.Agenda.get(aid); if (!a) return;
        out.push({ p: { id: '', nama: a.nama }, inf: null, jenis: 'absen', kel: 0, urut: 0, judul: tunggu[aid] + ' kehadiran menunggu dicocokkan', waktu: B.fmtTanggal(a.tanggal, 'pendek'), href: '#/majelis/' + aid });
      });
    }
    out.sort(function (a, b) { return a.kel - b.kel || a.urut - b.urut || (a.p.nama < b.p.nama ? -1 : 1); });
    return out;
  }
  var IKON_TUGAS = { ultah: 'cake', paspor: 'plane', kurang: 'list-checks', cek: 'circle-alert', hp: 'phone', fu: 'phone-call', verif: 'shield-check', absen: 'user-check' };
  function kartuTugas(x, pilihId) {
    var p = x.p, id = p.id || '', href = x.href || (id ? '#/beranda/' + id : '#/cek/' + x.cek.id);
    var bisaWa = id && (x.jenis === 'ultah' || x.jenis === 'paspor') && B.hpValid(p.hp);
    return '<a class="kd' + (id && id === pilihId ? ' pilih' : '') + '" href="' + href + '" data-pilih-id="' + e(id) + '"><div class="kd-atas">' + U.avatar(p, id ? '' : 'emas') +
      '<div class="tumbuh"><div class="kd-nama">' + e(p.nama) + '</div><div class="kd-sub">' + ikon(IKON_TUGAS[x.jenis], 'kecil') + ' ' + e(x.judul) + '</div></div>' +
      (bisaWa ? '<button type="button" class="wa-mini" data-wa="' + e(id) + '" data-jenis="' + x.jenis + '" aria-label="Kirim WhatsApp">' + ikon('message-circle', 'kecil') + '</button>' : '') + '</div>' +
      '<div class="kd-bawah">' + (x.inf ? U.chips(x.inf.label) : '') + (x.waktu ? '<span class="chip waktu">' + e(x.waktu) + '</span>' : '') +
      '<span class="kanan">' + (id ? U.skor(p.skor) : '') + '</span></div></a>';
  }
  MR.Router.daftar('beranda', {
    judul: 'Beranda', kerangka: 'tabel',
    render: function (ctx) {
      pertahankanGulir(ctx);
      var semua = daftarTugas(), saring = ctx.st.saring || 'semua';
      var jenis = saring === 'semua' ? semua : semua.filter(function (x) { return x.jenis === saring; });
      var kel = [[], [], []]; jenis.forEach(function (x) { kel[x.kel].push(x); });
      var pilih = ctx.arg[0] || '';
      if (!pilih && lebar()) { var pertama = jenis.filter(function (x) { return x.p.id; })[0]; if (pertama) pilih = pertama.p.id; }
      var hitung = {}; semua.forEach(function (x) { hitung[x.jenis] = (hitung[x.jenis] || 0) + 1; });
      var opsi = [['semua', 'Semua', semua.length], ['ultah', 'Ulang tahun', hitung.ultah], ['paspor', 'Paspor', hitung.paspor], ['cek', 'Perlu dicek', hitung.cek], ['kurang', 'Data kurang', hitung.kurang], ['hp', 'Nomor HP', hitung.hp]].filter(function (o) { return o[0] === 'semua' || o[2]; });
      var nama = ['Hari ini', 'Minggu ini', 'Sebelumnya'];
      ctx.el.innerHTML = '<div class="ruang' + (ctx.arg[0] ? ' ada-rincian' : '') + '"><section class="panel panel-daftar" aria-label="Tugas Saya"><div class="panel-kepala"><h2>Tugas Saya</h2>' +
        '<button type="button" class="tb-ikon" data-a="segar" aria-label="Muat ulang">' + ikon('refresh-cw', 'kecil') + '</button><a class="tb-ikon" href="#/ultah" aria-label="Kalender ulang tahun">' + ikon('calendar', 'kecil') + '</a></div>' +
        '<div style="padding:0 16px 8px"><div class="seg" role="tablist">' + opsi.map(function (o) { return '<button type="button" data-a="saring" data-v="' + o[0] + '" class="' + (saring === o[0] ? 'aktif' : '') + '">' + o[1] + (o[2] ? ' · ' + o[2] : '') + '</button>'; }).join('') + '</div></div>' +
        '<div class="gulir" data-gulir>' + (jenis.length ? kel.map(function (k, i) {
          if (!k.length) return '';
          var tampil = i === 2 ? k.slice(0, ctx.st.lagi ? 400 : 40) : k;
          return '<div class="pemisah">' + nama[i] + ' · ' + k.length + '</div>' + tampil.map(function (x) { return kartuTugas(x, pilih); }).join('') + (i === 2 && k.length > tampil.length ? '<button type="button" class="btn kecil" style="width:100%" data-a="lagi">Tampilkan ' + (k.length - tampil.length) + ' lainnya</button>' : '');
        }).join('') : U.kosong('circle-check', 'Tidak ada tugas', 'Semua tugas sudah ditangani. Alhamdulillah.')) + '</div></section>' +
        '<section data-rincian-wadah></section></div>';
      if (Sesi.op()) U.fab('Tambah jamaah', function () { FormProfil.buka(null); });
      ctx.aksi({
        saring: function (b) { ctx.st.saring = b.dataset.v; MR.Router.segarkanDiam(); },
        lagi: function () { ctx.st.lagi = 1; MR.Router.segarkanDiam(); },
        segar: function (b) { MR.UI.kerja(b, function () { return Data.sinkron({ diam: true }); }).then(function () { MR.Router.muatUlang(); }).catch(function () { }); },
        tambah: function () { FormProfil.buka(null); }
      });
      ctx.on('click', '[data-wa]', function (b, ev) {
        ev.preventDefault(); ev.stopPropagation();
        var p = DB.t.Profil.get(b.dataset.wa); if (!p) return;
        if (b.dataset.jenis === 'ultah') Pesan.ultah(p); else Pesan.wa(p);
      });
      ctx.nanti(function () { Foto.isi(ctx.el.querySelector('[data-gulir]')); pasangRincian(ctx, pilih, 'beranda'); });
    },
    perbarui: function (ctx) {
      var id = ctx.arg[0] || '';
      if (!id && lebar()) { var k = ctx.el.querySelector('.kd[data-pilih-id]:not([data-pilih-id=""])'); if (k) id = k.getAttribute('data-pilih-id'); }
      pasangRincian(ctx, id, 'beranda');
      if (!ctx.arg[0]) ctx.el.querySelector('.ruang').classList.remove('ada-rincian');
    }
  });

  /* ================= Jamaah ================= */
  var SARING_KOSONG = { label: '', status: '', tahun: '', grup: '', kabupaten: '', jk: '', usiaMin: '', usiaMaks: '', bulan: '', paspor: '', kelengkapan: '', ulang: '', arsip: '' };
  function saringJamaah(st) {
    var t = Data.T(), s = st.saring || SARING_KOSONG, q = B.normTeks(st.q || '').replace(/\s+/g, ' '), out = [];
    DB.t.Profil.forEach(function (p) {
      if ((p.arsip === 'YA') !== (s.arsip === 'YA')) return;
      var inf = t.info.get(p.id); if (!inf) return;
      if (q && inf.cari.indexOf(q) < 0) return;
      if (s.label && inf.label.indexOf(s.label) < 0) return;
      if (s.status && p.statusData !== s.status) return;
      if (s.tahun && !inf.riwayat.some(function (r) { return String(r.tanggal).slice(0, 4) === s.tahun; })) return;
      if (s.grup && !inf.riwayat.some(function (r) { return r.s.grupId === s.grup; })) return;
      if (s.kabupaten && p.kabupaten !== s.kabupaten) return;
      if (s.jk && p.jk !== s.jk) return;
      if (s.usiaMin || s.usiaMaks) { var us = B.usia(p.tglLahir); if (us == null || (s.usiaMin && us < +s.usiaMin) || (s.usiaMaks && us > +s.usiaMaks)) return; }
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
    if (s.label) o.push(['label', s.label]); if (s.status) o.push(['status', B.NAMA_STATUS[s.status]]); if (s.tahun) o.push(['tahun', 'Tahun ' + s.tahun]);
    if (s.grup && (g = DB.t.Grup.get(s.grup))) o.push(['grup', g.nama]); if (s.kabupaten) o.push(['kabupaten', s.kabupaten]); if (s.jk) o.push(['jk', U.jk(s.jk)]);
    if (s.usiaMin || s.usiaMaks) o.push(['usia', 'Usia ' + (s.usiaMin || '0') + '–' + (s.usiaMaks || '∞')]); if (s.bulan) o.push(['bulan', 'Lahir ' + B.BULAN[+s.bulan - 1]]);
    if (s.paspor) o.push(['paspor', 'Paspor hampir habis']); if (s.kelengkapan) o.push(['kelengkapan', { rendah: 'Kelengkapan < 50', sedang: 'Kelengkapan 50–79', tinggi: 'Kelengkapan ≥ 80' }[s.kelengkapan]]);
    if (s.ulang) o.push(['ulang', 'Berangkat > 1 kali']); if (s.arsip) o.push(['arsip', 'Arsip']);
    return o;
  }
  function kartuOrang(p, pilihId) {
    var inf = Data.T().info.get(p.id) || { label: [] }, g = inf.terakhir ? inf.terakhir.g : null;
    return '<a class="kd' + (p.id === pilihId ? ' pilih' : '') + '" href="#/jamaah/' + e(p.id) + '" data-pilih-id="' + e(p.id) + '"><div class="kd-atas">' + U.avatar(p) +
      '<div class="tumbuh"><div class="baris renggang"><span class="kd-nama">' + e(p.nama) + '</span>' + U.status(p.statusData) + '</div><div class="kd-sub">' + e(p.id) + (g ? ' · ' + e(g.nama) : '') + '</div></div></div>' +
      (inf.label.length || inf.paspor ? '<div class="kd-bawah">' + U.chips(inf.label) + (inf.paspor ? '<span class="status kurang">Paspor</span>' : '') + '</div>' : '') + '</a>';
  }
  function barisOrang(p, pilihId) {
    var inf = Data.T().info.get(p.id) || { label: [] }, g = inf.terakhir ? inf.terakhir.g : null, st = p.statusData || '';
    return '<a class="br-orang' + (p.id === pilihId ? ' pilih' : '') + '" href="#/jamaah/' + e(p.id) + '" data-pilih-id="' + e(p.id) + '">' + U.avatar(p, 'kecil') +
      '<span class="tumbuh"><b>' + e(p.nama) + '</b><small>' + e(p.id) + (g ? ' · ' + e(g.nama) : '') + '</small></span>' +
      (inf.paspor ? '<span class="status kurang" title="Paspor hampir habis">Paspor</span>' : '') +
      '<span class="titik-status ' + (st === 'LENGKAP' ? 'lengkap' : st === 'PERLU_DICEK' ? 'cek' : 'kurang') + '" title="' + e(B.NAMA_STATUS[st] || 'Kurang') + '"></span></a>';
  }
  function tabelOrang(list) {
    var t = Data.T();
    return '<table class="tabel tabel-jamaah"><thead><tr><th>Jamaah</th><th class="k-nik">NIK</th><th class="k-hp">No. HP</th><th class="k-grup">Grup terakhir</th><th class="k-label">Label</th><th>Status</th><th class="c">Lengkap</th></tr></thead><tbody>' +
      list.map(function (p) {
        var inf = t.info.get(p.id) || { label: [] }, g = inf.terakhir ? inf.terakhir.g : null;
        return '<tr class="klik" data-buka="' + e(p.id) + '"><td class="utama-m"><a class="baris" href="#/jamaah/' + e(p.id) + '" data-pilih-id="' + e(p.id) + '">' + U.avatar(p, 'kecil') + '<span class="sel-nama"><b>' + e(p.nama) + '</b><small>' + e(p.id) + '</small></span></a></td>' +
          '<td class="k-nik angka">' + (p.nik ? e(B.samarkanNik(p.nik)) : '<span class="redup">—</span>') + '</td>' +
          '<td class="k-hp angka">' + (B.hpValid(p.hp) ? e(B.fmtHp(p.hp)) : '<span class="redup">—</span>') + '</td>' +
          '<td class="k-grup">' + (g ? e(g.nama) : '<span class="redup">—</span>') + '</td>' +
          '<td class="k-label"><span class="baris bungkus">' + (U.chips(inf.label) || '<span class="redup">—</span>') + '</span></td>' +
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
          'Status data': B.NAMA_STATUS[p.statusData] || '', 'Kelengkapan': +p.skor || 0, 'Grup terakhir': inf.terakhir ? inf.terakhir.g.nama : '', 'Berangkat (kali)': inf.kali };
      });
      var ws = X.utils.json_to_sheet(baris), wb = X.utils.book_new();
      ws['!cols'] = [10, 30, 5, 19, 14, 12, 40, 18, 14, 22, 11, 14, 12, 12, 16, 12, 11, 26, 10].map(function (w) { return { wch: w }; });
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
      var modeLebar = lebar() && !ctx.arg[0] && MR.Pref.ambil('jamaah_lebar', '0') === '1';
      var list = saringJamaah(ctx.st), tampil = list.slice(0, ctx.st.n), pilih = ctx.arg[0] || '';
      if (!pilih && lebar() && !modeLebar && tampil[0]) pilih = tampil[0].id;
      ctx.st._lebar = modeLebar;
      var aktif = labelSaring(Object.assign({}, SARING_KOSONG, ctx.st.saring || {}));
      ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Data Jamaah</h1><p>Satu profil untuk tiap orang: riwayat umrah, keluarga, berkas, dan kelengkapan data.</p></div><div class="aksi">' +
        (Sesi.op() ? '<button type="button" class="btn primer hanya-lebar" data-a="tambah" data-kunci="n">' + ikon('user-plus') + 'Tambah jamaah</button>' : '') +
        '<button type="button" class="btn" data-a="ekspor">' + ikon('download') + 'Unduh Excel</button>' +
        ((Sesi.op() || Sesi.rm()) ? '<a class="btn" href="#/kontak">' + ikon('contact-round') + 'Cocokkan Kontak</a>' : '') +
        '<span class="pisah-aksi"></span><div class="seg seg-ikon" role="group" aria-label="Tampilan daftar">' + [['kartu', 'Kartu', 'layout-grid'], ['baris', 'Baris', 'rows-3']].map(function (x) {
          return '<button type="button" data-a="tata" data-v="' + x[0] + '" class="' + (tata === x[0] ? 'aktif' : '') + '" aria-pressed="' + (tata === x[0]) + '" title="Tampilan ' + x[1].toLowerCase() + '">' + ikon(x[2], 'kecil') + '<span>' + x[1] + '</span></button>';
        }).join('') + '</div>' +
        '<button type="button" class="btn ikon hanya-ruang" data-a="lebar" aria-pressed="' + modeLebar + '" aria-label="' + (modeLebar ? 'Tampilkan rincian jamaah' : 'Tutup rincian, lebarkan daftar') + '" title="' + (modeLebar ? 'Tampilkan rincian jamaah' : 'Tutup rincian, lebarkan daftar') + '">' + ikon(modeLebar ? 'panel-right-open' : 'panel-right-close') + '</button></div></div>' +
        '<div class="ruang' + (ctx.arg[0] ? ' ada-rincian' : '') + (modeLebar ? ' lebar' : '') + '"><section class="panel panel-daftar tata-' + tata + '" aria-label="Daftar jamaah"><div style="padding:16px 16px 8px" class="tumpuk-8">' +
        '<div class="baris"><label class="cari"><span class="sr">Cari jamaah</span>' + ikon('search') + '<input type="search" data-f="q" value="' + e(ctx.st.q || '') + '" placeholder="Cari nama, NIK, paspor, HP, atau ID"></label>' +
        '<button type="button" class="tb-ikon' + (aktif.length ? ' aktif' : '') + '" data-a="saring" aria-label="Saring">' + ikon('list-filter') + '</button></div>' +
        (aktif.length ? '<div class="baris bungkus">' + aktif.map(function (x) { return '<button type="button" class="chip" data-a="hapus-saring" data-k="' + x[0] + '">' + e(x[1]) + ' ' + ikon('x', 'kecil') + '</button>'; }).join('') + '</div>' : '') +
        '<div class="baris renggang teks-kecil"><span class="redup">' + list.length.toLocaleString('id-ID') + ' jamaah</span><label class="baris redup">Urutkan <select class="inp" style="height:32px;width:auto;font-size:12.5px" data-urut>' +
        [['nama', 'Nama A–Z'], ['baru', 'Terbaru diubah'], ['skor', 'Kelengkapan terendah']].map(function (o) { return '<option value="' + o[0] + '"' + ((ctx.st.urut || 'nama') === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label></div></div>' +
        '<div class="gulir' + (modeLebar && tata === 'kartu' ? ' grid-orang' : '') + '" data-gulir>' + (tampil.length ? (modeLebar && tata === 'baris' ? tabelOrang(tampil) : tampil.map(function (p) { return tata === 'baris' ? barisOrang(p, pilih) : kartuOrang(p, pilih); }).join('')) +
          (list.length > tampil.length ? '<div class="baris renggang teks-kecil" style="padding:8px 2px"><span class="redup">' + tampil.length + ' dari ' + list.length + '</span><button type="button" class="btn kecil" data-a="lagi">Muat 50 berikutnya</button></div>' : '')
          : U.kosong('users', DB.t.Profil.size ? 'Tidak ada yang cocok' : 'Belum ada data jamaah', DB.t.Profil.size ? 'Ubah kata kunci atau saringan.' : 'Mulai dengan impor Excel manifest atau tambah jamaah satu per satu.', DB.t.Profil.size ? '' : (Sesi.op() ? '<a class="btn primer kecil" href="#/impor">' + ikon('file-up') + 'Impor Excel</a>' : ''))) + '</div></section>' +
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
        tata: function (b) { if (b.classList.contains('aktif')) return; MR.Pref.simpan('jamaah_tata', b.dataset.v); U.transisi(function () { MR.Router.tampilkan({ diam: true }); }, 'vt-ruang'); },
        lebar: function () { aturLebar(!ctx.st._lebar); }
      });
      /* mode lebar: klik jamaah membuka rincian dengan transisi */
      ctx.on('click', '.ruang.lebar [data-pilih-id], .ruang.lebar tr[data-buka]', function (el, ev) {
        if (ev.ctrlKey || ev.metaKey || ev.shiftKey || ev.button) return;
        var id = el.getAttribute('data-pilih-id') || el.getAttribute('data-buka'); if (!id) return;
        ev.preventDefault();
        U.transisi(function () { history.pushState(null, '', '#/jamaah/' + id); MR.Router.tampilkan({ diam: true }); }, 'vt-ruang');
      });
      ctx.nanti(function () {
        Foto.isi(ctx.el.querySelector('[data-gulir]'));
        if (!modeLebar) pasangRincian(ctx, pilih, 'jamaah', function () { aturLebar(true); });
        if (ctx.st._fokusCari) { var x = ctx.el.querySelector('[data-f=q]'); x.focus(); x.setSelectionRange(x.value.length, x.value.length); }
      });
      inp.addEventListener('focus', function () { ctx.st._fokusCari = 1; }); inp.addEventListener('blur', function () { ctx.st._fokusCari = 0; });
    },
    perbarui: function (ctx) {
      var id = ctx.arg[0] || '', ingin = lebar() && !id && MR.Pref.ambil('jamaah_lebar', '0') === '1';
      if (ingin !== !!ctx.st._lebar) return false;
      if (ingin) return;
      if (!id && lebar()) { var k = ctx.el.querySelector('[data-pilih-id]'); if (k) id = k.getAttribute('data-pilih-id'); }
      pasangRincian(ctx, id, 'jamaah', function () { aturLebar(true); });
      if (!ctx.arg[0]) ctx.el.querySelector('.ruang').classList.remove('ada-rincian');
    }
  });
  /* buka/tutup panel rincian (mode lebar) */
  function aturLebar(v) {
    MR.Pref.simpan('jamaah_lebar', v ? '1' : '0');
    U.transisi(function () {
      if (v) history.replaceState(null, '', '#/jamaah');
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
