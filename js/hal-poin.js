/* =====================================================================
 * hal-poin.js — v2.3.0: kelompok menu Poin Loyalitas.
 * Di berkas ini: Ringkasan, Leaderboard, Riwayat & Penyesuaian, Aturan & Periode.
 * Tugas & Verifikasi: hal-tugas.js · Katalog & Klaim: hal-klaim.js (mendaftar lewat Poin.sub).
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;
  function lebar() { return W.innerWidth > 840; }
  function agt(pid) { return Data.T().agt.get(pid) || null; }
  function ketAnggota(pid) { var a = agt(pid); return a ? B.kodeAnggota(a) + ' · ' + (a.status === 'AKTIF' ? U.jenisAnggota(a.jenis) : 'Nonaktif') : 'Belum menjadi anggota'; }
  function tandaJumlah(n) { return (+n > 0 ? '+' : '') + U.angka(n); }
  function statusBaris(x, o) { return x.status === 'TERTAHAN' ? '<span class="status cek">Tertahan</span>' : x.status === 'BATAL' ? '<span class="status netral">Batal</span>' : o && o.beku ? '<span class="status netral">Dibekukan</span>' : '<span class="status lengkap">Aktif</span>'; }
  var Poin = { sub: {}, ketAnggota: ketAnggota, tandaJumlah: tandaJumlah };

  MR.Router.daftar('poin', {
    judul: 'Poin Loyalitas', kerangka: 'tabel',
    render: function (ctx) { var s = Poin.sub[ctx.arg[0]] ? ctx.arg[0] : ''; ctx.st._sub = s; return (Poin.sub[s] || ringkasan).render ? Poin.sub[s].render(ctx) : (Poin.sub[s] || ringkasan)(ctx); },
    perbarui: function (ctx) { var s = Poin.sub[ctx.arg[0]] ? ctx.arg[0] : ''; if (s !== ctx.st._sub || !Poin.sub[s] || !Poin.sub[s].perbarui) return false; return Poin.sub[s].perbarui(ctx); }
  });

  /* ================= Ringkasan ================= */
  function ringkasan(ctx) {
    var L = Data.L(), hari = B.hariIni(), bln = hari.slice(0, 7), at = Majelis.aturanPoin(), kl = Data.pengaturanJson('klaim', {}) || {}, t = { aktif: 0, tertahan: 0, beku: 0, orang: 0, hangus: 0, sk: 0, skP: 0 }, sumber = {}, dapat = 0, pakai = 0, akhir = [];
    var st = ctx.st; st.rentang = st.rentang || 'bulan'; var pr = B.periodePoin(st.rentang, [], hari);
    L.poin.forEach(function (o, pid) {
      if (!DB.t.Profil.has(pid)) return; t.aktif += o.aktif; t.tertahan += o.tertahan; t.beku += o.beku; t.hangus += o.akanHangus; if (o.tersedia) t.orang++; if (o.siklus && o.tersedia > 0 && o.siklus.sisa <= 90) { t.sk++; t.skP += o.tersedia; }
      o.list.forEach(function (x) { if (x.status !== 'AKTIF') return; var n = +x.jumlah || 0, tg = String(x.tanggal).slice(0, 10); if (tg >= pr.dari && tg <= pr.sampai) { if (n > 0) { dapat += n; sumber[x.sumber] = (sumber[x.sumber] || 0) + n; } else pakai -= n; } akhir.push(x); });
    });
    akhir.sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : (+b.diubah || 0) - (+a.diubah || 0); });
    var urut = Object.keys(sumber).sort(function (a, b) { return sumber[b] - sumber[a]; });
    ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Poin Loyalitas</h1><p>Poin beredar, asal perolehan, dan penukaran.</p></div><div class="aksi">' + Bar.html('rentang-poin', 'seg', [['bulan', 'Bulan ini'], ['tahun', 'Tahun ini']].map(function (x) { return '<button type="button" data-a="rentang" data-v="' + x[0] + '" class="' + (st.rentang === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join(''), { atr: 'role="group" aria-label="Rentang"' }) + '<button type="button" class="btn" data-a="excel">' + ikon('download') + 'Unduh Excel</button></div></div>' +
      MajelisLaporan.kpi([['Poin aktif beredar', U.angka(t.aktif), +kl.nilaiPoin ? 'Perkiraan ' + e(U.rupiah(t.aktif * kl.nilaiPoin)) : t.orang + ' anggota memegang poin'], ['Tertahan', U.angka(t.tertahan), 'cair saat menjadi anggota'], ['Diperoleh', U.angka(dapat), e(pr.nama)], ['Dipakai & hangus', U.angka(pakai), e(pr.nama) + (t.beku ? ' · ' + U.angka(t.beku) + ' dibekukan' : '')]]) +
      (at.hangus.aktif && t.hangus ? '<p class="pemberitahuan" style="margin-top:14px">' + ikon('clock') + '<span><b>' + U.angka(t.hangus) + ' poin</b> akan hangus dalam 30 hari ke depan bila tidak dipakai.</span></p>' : '') +
      (t.sk ? '<p class="pemberitahuan" style="margin-top:14px">' + ikon('calendar-clock') + '<span>Masa tukar <b>' + t.sk + ' anggota</b> berakhir dalam 90 hari, dengan <b>' + U.angka(t.skP) + ' poin</b> yang belum ditukar.</span></p>' : '') +
      '<div class="grid g2" style="margin-top:16px"><div class="ki"><div class="ki-kepala">' + ikon('award') + '<h3>Asal poin, ' + e(pr.nama) + '</h3></div>' + (urut.length ? Grafik.batang(urut.map(function (k) { return { label: B.SUMBER_POIN[k] || k, nilai: sumber[k] }; }), { persen: true }) : '<p class="redup">Belum ada perolehan.</p>') + '</div>' +
      '<div class="ki"><div class="ki-kepala">' + ikon('trophy') + '<h3>5 besar, ' + e(pr.nama) + '</h3><a class="btn kecil" style="margin-left:auto" href="#/poin/papan">Leaderboard</a></div><div data-papan><p class="redup">Memuat…</p></div></div></div>' +
      (Poin.laporanKlaim ? Poin.laporanKlaim() : '') +
      '<h3 style="margin:22px 0 10px">Mutasi terbaru</h3>' + tabelMutasi(akhir.slice(0, 12)) + (akhir.length > 12 ? '<a class="btn" style="margin-top:12px" href="#/poin/riwayat">Semua riwayat</a>' : '');
    ctx.aksi({ rentang: function (b) { st.rentang = b.dataset.v; MR.Router.segarkanDiam(); }, excel: excelSaldo });
    ctx.nanti(function () {
      var w = ctx.el.querySelector('[data-papan]');
      API.Q('poin.papan', { periode: st.rentang }, { umur: 60000, diam: true, saatBerubah: isi }).then(isi).catch(function (er) { if (w.isConnected) w.innerHTML = '<p class="redup">' + e(er.message) + '</p>'; });
      function isi(d) { if (w.isConnected) w.innerHTML = d.daftar.length ? Grafik.batang(d.daftar.slice(0, 5).map(function (x) { return { label: x.peringkat + '. ' + x.nama, sub: x.kode, nilai: x.poin, href: '#/poin/riwayat/' + x.profilId }; })) : '<p class="redup">Belum ada perolehan pada periode ini.</p>'; }
    });
  }
  function tabelMutasi(list, orang) {
    if (!list.length) return '<p class="redup">Belum ada mutasi poin.</p>';
    var o = orang && Data.L().poin.get(orang);
    return MajelisLaporan.tabel(orang ? ['Tanggal', 'Sumber', 'Keterangan', 'Poin', 'Status'] : ['Nama', 'Tanggal', 'Sumber', 'Keterangan', 'Poin', 'Status'], list.map(function (x) {
      var p = DB.t.Profil.get(x.profilId) || {}, oleh = x.oleh && x.oleh !== 'sistem' ? (DB.t.Pengguna.get(x.oleh) || {}).nama || x.oleh : '';
      var ekor = [e(B.SUMBER_POIN[x.sumber] || x.sumber), U.nilai(x.keterangan) + (oleh ? '<small class="redup" style="display:block">oleh ' + e(oleh) + '</small>' : ''), '<b class="angka ' + (+x.jumlah < 0 ? 'teks-minus' : '') + '">' + tandaJumlah(x.jumlah) + '</b>', statusBaris(x, o || Data.L().poin.get(x.profilId))];
      return orang ? [['<b>' + e(U.tgl(x.tanggal)) + '</b>']].concat(ekor) : [['<b><a href="#/poin/riwayat/' + e(x.profilId) + '">' + e(U.nm(p) || x.profilId) + '</a></b>'], e(U.tgl(x.tanggal))].concat(ekor);
    }));
  }
  function excelSaldo() {
    var baris = []; Data.L().poin.forEach(function (o, pid) { var p = DB.t.Profil.get(pid), a = agt(pid); if (p) baris.push([U.nm(p), pid, a ? B.kodeAnggota(a) : '', a ? (a.status === 'AKTIF' ? U.jenisAnggota(a.jenis) : 'Nonaktif') : 'Belum anggota', o.aktif, o.tertahan, o.beku, o.akanHangus, o.list.length]); });
    baris.sort(function (a, b) { return b[4] - a[4]; });
    U.excel('Poin loyalitas IBAD TOUR', 'Saldo poin', 'SALDO POIN LOYALITAS', [['Nama', 30], ['ID profil', 12], ['Kode anggota', 15], ['Keanggotaan', 22], ['Poin aktif', 11, 'angka'], ['Tertahan', 11, 'angka'], ['Dibekukan', 11, 'angka'], ['Hangus ≤ 30 hari', 15, 'angka'], ['Jumlah mutasi', 13, 'angka']], baris);
  }

  /* ================= Leaderboard ================= */
  Poin.sub.papan = function (ctx) {
    var at = Majelis.aturanPoin(), st = ctx.st; st.papan = st.papan || at.papan || 'semua';
    var pil = [['semua', 'Selama ini'], ['bulan', 'Bulan ini'], ['tahun', 'Tahun ini']].concat((at.periode || []).slice().reverse().map(function (x) { return [x.id, x.nama]; })); if (!pil.some(function (x) { return x[0] === st.papan; })) st.papan = 'semua';
    ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Leaderboard</h1><p>Peringkat anggota aktif menurut poin yang diperoleh selama ini, termasuk penyesuaian dari kantor. Menukar poin tidak menurunkan peringkat.</p></div><div class="aksi">' + (Sesi.op() ? '<a class="btn" href="#/poin/aturan">' + ikon('calendar-days') + 'Atur periode</a>' : '') + '<button type="button" class="btn" data-a="excel">' + ikon('download') + 'Unduh Excel</button></div></div>' +
      Bar.html('periode-papan', 'pil-saring', pil.map(function (x) { return '<button type="button" data-a="pilih" data-v="' + e(x[0]) + '" class="' + (st.papan === x[0] ? 'aktif' : '') + '">' + e(x[1]) + '</button>'; }).join(''), { atr: 'role="group" aria-label="Periode"' }) + '<div data-isi style="margin-top:16px">' + MR.UI.kerangka('tabel') + '</div>';
    var data = null, w = ctx.el.querySelector('[data-isi]');
    function isi(d) {
      if (!w.isConnected && ctx.el.isConnected) return; data = d; var n = d.daftar.length;
      w.innerHTML = '<p class="redup" style="margin-bottom:12px">' + e(d.periode.nama) + (d.periode.dari ? ' · ' + e(U.tgl(d.periode.dari)) + ' – ' + e(U.tgl(d.periode.sampai)) : '') + ' · ' + n + ' anggota</p>' + (n ? '<div class="podium">' + d.daftar.slice(0, 3).map(function (x) { return '<a class="kpi" href="#/poin/riwayat/' + e(x.profilId) + '"><span class="peringkat">' + x.peringkat + '</span>' + U.avatar(DB.t.Profil.get(x.profilId) || { nama: x.nama }, 'sedang') + '<b class="potong">' + e(x.nama) + '</b><small>' + e(x.kode) + '</small><strong class="angka">' + U.angka(x.poin) + '</strong></a>'; }).join('') + '</div>' +
        (n > 3 ? MajelisLaporan.tabel(['Peringkat', 'Nama', 'Kode', 'Keanggotaan', 'Poin'], d.daftar.slice(3, 200).map(function (x) { return [x.peringkat, ['<b><a href="#/poin/riwayat/' + e(x.profilId) + '">' + e(x.nama) + '</a></b>'], e(x.kode), e(U.jenisAnggota(x.jenis)), '<b class="angka">' + U.angka(x.poin) + '</b>']; })) : '') : U.kosong('trophy', 'Belum ada perolehan poin', 'Poin dari daftar umrah, mereferensikan, menabung, dan hadir majelis akan tampil di sini.'));
      Foto.isi(w);
    }
    ctx.aksi({ pilih: function (b) { st.papan = b.dataset.v; MR.Router.segarkanDiam(); }, excel: function () { if (data) U.excel('Leaderboard ' + data.periode.nama, 'Leaderboard', 'LEADERBOARD POIN · ' + data.periode.nama.toUpperCase(), [['Peringkat', 10, 'angka'], ['Nama', 30], ['Kode anggota', 15], ['Keanggotaan', 22], ['Poin', 10, 'angka']], data.daftar.map(function (x) { return [x.peringkat, x.nama, x.kode, U.jenisAnggota(x.jenis), x.poin]; })); } });
    return API.Q('poin.papan', { periode: st.papan }, { umur: 45000, diam: true, saatBerubah: isi }).then(isi, function (er) { w.innerHTML = '<p class="redup">' + e(er.message) + '</p>'; });
  };

  /* ================= Riwayat & Penyesuaian ================= */
  var SARING = [['aktif', 'Aktif'], ['tertahan', 'Tertahan'], ['beku', 'Dibekukan'], ['mutasi', 'Semua mutasi']];
  function gambarOrang(ctx, pid) {
    var w = ctx.el.querySelector('[data-rincian-wadah]'); if (!w) return;
    ctx.el.querySelectorAll('[data-pilih-id]').forEach(function (k) { k.classList.toggle('pilih', k.getAttribute('data-pilih-id') === pid); });
    var p = DB.t.Profil.get(pid), o = Data.L().poin.get(pid) || { list: [], aktif: 0, tertahan: 0, beku: 0, akanHangus: 0 }, a = agt(pid), sk = a && a.status === 'AKTIF' ? B.siklusPoin(a, Majelis.aturanPoin().hangus) : null;
    if (!p) { w.innerHTML = '<div class="panel panel-rincian">' + U.kosong('award', 'Pilih orang', 'Rincian perolehan dan pemakaian poin tampil di sini.') + '</div>'; return; }
    w.innerHTML = '<div class="panel panel-rincian"><a class="btn kecil kembali-hp" href="#/poin/riwayat" style="margin-bottom:12px">' + ikon('arrow-left') + 'Kembali</a>' +
      '<div class="baris renggang bungkus"><div class="baris" style="gap:12px;flex:1 1 240px">' + U.avatar(p) + '<div class="tumbuh"><h1>' + e(U.nm(p)) + '</h1><p class="redup"><a href="#/jamaah/' + e(pid) + '">' + e(pid) + '</a> · ' + e(ketAnggota(pid)) + '</p></div></div>' + (Sesi.op() && p.wafat !== 'WAFAT' ? '<button type="button" class="btn kecil primer" data-o="sesuai">' + ikon('arrow-up-down', 'kecil') + 'Sesuaikan poin</button>' : '') + '</div>' +
      '<div class="info-grup" style="margin:16px 0"><div><small>' + (o.beku ? 'Dibekukan' : 'Poin aktif') + '</small><b>' + U.angka(o.beku || o.aktif) + '</b></div><div><small>Tertahan</small><b>' + U.angka(o.tertahan) + '</b></div><div><small>Mutasi</small><b>' + o.list.length + '</b></div>' + (o.akanHangus ? '<div><small>Akan hangus</small><b>' + U.angka(o.akanHangus) + ' · mulai ' + e(U.tgl(o.tglHangus)) + '</b></div>' : '') + (sk ? '<div><small>Masa tukar berakhir</small><b>' + e(U.tgl(sk.akhir)) + ' · sisa ' + U.angka(sk.sisa) + ' hari</b></div>' : '') + '</div>' +
      (o.tertahan && !a ? '<p class="pemberitahuan" style="margin-bottom:12px">' + ikon('info') + '<span>Poin tertahan menjadi aktif saat ' + e(U.nm(p)) + ' menjadi Shahib Membership atau Travelpreneur.</span></p>' : '') + (o.beku ? '<p class="pemberitahuan" style="margin-bottom:12px">' + ikon('info') + '<span>' + (p.wafat === 'WAFAT' ? 'Telah wafat: poin dibekukan, tidak hangus dan tidak dialihkan.' : 'Keanggotaan nonaktif: poin dibekukan, dan bisa dipakai lagi saat aktif kembali.') + '</span></p>' : '') +
      tabelMutasi(o.list.slice().sort(function (x, y) { return x.tanggal < y.tanggal ? 1 : x.tanggal > y.tanggal ? -1 : (+y.diubah || 0) - (+x.diubah || 0); }), pid) + '</div>';
    Foto.isi(w); w.onclick = function (ev) { if (ev.target.closest('[data-o=sesuai]')) sesuaikan([p]); };
  }
  Poin.sub.riwayat = {
    render: function (ctx) {
      var st = ctx.st, id = ctx.arg[1] || '', q = B.normTeks(st.q || '').toUpperCase(), L = Data.L(), T0 = Data.T(); st.saring = st.saring || 'aktif';
      if (id && !st._dariId) { st._dariId = id; var x0 = L.poin.get(id); if (x0 && st.saring !== 'mutasi') st.saring = x0.beku ? 'beku' : x0.aktif || !x0.tertahan ? 'aktif' : 'tertahan'; }
      st._gambar = st.saring; var kepala = '<div class="panel-kepala"><h2>Riwayat Poin</h2><div class="baris">' + (Sesi.op() ? '<button type="button" class="btn primer kecil" data-a="sesuai">' + ikon('arrow-up-down', 'kecil') + 'Penyesuaian</button>' : '') + '<button type="button" class="btn kecil ikon" data-a="excel" aria-label="Unduh Excel" title="Unduh Excel">' + ikon('download', 'kecil') + '</button></div></div>';
      var bar = Bar.html('saring-riwayat-poin', 'seg', SARING.map(function (x) { return '<button type="button" data-a="saring" data-v="' + x[0] + '" class="' + (st.saring === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join(''), { atr: 'role="group" aria-label="Saring poin"' });
      if (st.saring === 'mutasi') {
        st.sumber = st.sumber || ''; var all = []; L.poin.forEach(function (o, pid) { var inf = T0.info.get(pid); if (!inf || (q && inf.cari.indexOf(q) < 0)) return; o.list.forEach(function (x) { if (!st.sumber || x.sumber === st.sumber) all.push(x); }); });
        all.sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : (+b.diubah || 0) - (+a.diubah || 0); });
        ctx.el.innerHTML = '<section class="panel" style="padding-bottom:18px">' + kepala + '<div class="tumpuk-8" style="padding:0 20px 14px">' + bar + '<div class="saring-baris"><label class="lebar">Cari<input class="inp" type="search" data-f="q" placeholder="Nama atau kode" value="' + e(st.q || '') + '"></label><label>Sumber<select class="inp" data-f="sumber"><option value="">Semua sumber</option>' + Object.keys(B.SUMBER_POIN).map(function (k) { return '<option value="' + k + '"' + (st.sumber === k ? ' selected' : '') + '>' + B.SUMBER_POIN[k] + '</option>'; }).join('') + '</select></label></div><small class="redup">' + U.angka(all.length) + ' mutasi</small></div><div style="padding:0 20px">' + tabelMutasi(all.slice(0, st.batas || 100)) + (all.length > (st.batas || 100) ? '<button type="button" class="btn lebar-penuh" style="margin-top:10px" data-a="lagi">Tampilkan 100 lagi</button>' : '') + '</div></section>';
      } else {
        var k = st.saring, list = []; L.poin.forEach(function (o, pid) { var p = DB.t.Profil.get(pid), inf = T0.info.get(pid); if (!p || !inf || (!o[k] && !(k === 'aktif' && pid === id)) || (q && inf.cari.indexOf(q) < 0)) return; list.push({ p: p, n: o[k] }); });
        list.sort(function (a, b) { return b.n - a.n || (a.p.nama < b.p.nama ? -1 : 1); }); var pilih = id || (lebar() ? ((list[0] || {}).p || {}).id || '' : '');
        ctx.el.innerHTML = '<div class="ruang' + (id ? ' ada-rincian' : '') + '"><section class="panel panel-daftar">' + kepala + '<div class="tumpuk-8" style="padding:0 16px 10px"><div class="cari"><span>' + ikon('search') + '</span><input type="search" data-f="q" placeholder="Cari nama atau kode" value="' + e(st.q || '') + '"></div>' + bar + '</div><div class="gulir" data-gulir>' +
          (list.length ? list.slice(0, st.batas || 100).map(function (x) { return '<a class="kd' + (x.p.id === pilih ? ' pilih' : '') + '" href="#/poin/riwayat/' + e(x.p.id) + '" data-pilih-id="' + e(x.p.id) + '"><div class="kd-atas">' + U.avatar(x.p) + '<div class="tumbuh"><div class="kd-nama">' + e(U.nm(x.p)) + '</div><div class="kd-sub">' + e(ketAnggota(x.p.id)) + '</div></div><b class="poin-angka">' + U.angka(x.n) + '</b></div></a>'; }).join('') + (list.length > (st.batas || 100) ? '<button type="button" class="btn lebar-penuh" data-a="lagi">Tampilkan 100 lagi</button>' : '') :
            U.kosong('award', q ? 'Tidak ditemukan' : 'Belum ada poin', { aktif: 'Poin dari daftar umrah, mereferensikan, menabung, dan hadir majelis tampil di sini.', tertahan: 'Poin kehadiran dan setoran orang yang belum menjadi anggota tampil di sini.', beku: 'Poin anggota nonaktif tampil di sini.' }[k])) + '</div></section><section data-rincian-wadah></section></div>';
        ctx.nanti(function () { Foto.isi(ctx.el); gambarOrang(ctx, pilih); });
      }
      ctx.el.querySelectorAll('[data-f]').forEach(function (i) { i.addEventListener(i.tagName === 'SELECT' ? 'change' : 'input', MR.U.debounce(function () { st[i.getAttribute('data-f')] = i.value; st.batas = 100; MR.Router.segarkanDiam(); }, 180)); });
      ctx.aksi({ saring: function (b) { st.saring = b.dataset.v; st.batas = 100; if (/riwayat\/./.test(location.hash)) location.hash = '#/poin/riwayat'; else MR.Router.segarkanDiam(); }, lagi: function () { st.batas = (st.batas || 100) + 100; MR.Router.segarkanDiam(); }, sesuai: function () { sesuaikan(null); }, excel: excelMutasi });
    },
    perbarui: function (ctx) { if (ctx.st._gambar === 'mutasi' && ctx.arg[1]) { ctx.st.saring = 'aktif'; ctx.st._dariId = ''; return false; } if (ctx.st._gambar !== ctx.st.saring) return false; var id = ctx.arg[1] || ''; ctx.el.querySelector('.ruang').classList.toggle('ada-rincian', !!id); gambarOrang(ctx, id); }
  };
  function excelMutasi() {
    var baris = []; Data.L().poin.forEach(function (o, pid) { var p = DB.t.Profil.get(pid), a = agt(pid); if (p) o.list.forEach(function (x) { baris.push([x.tanggal, U.nm(p), pid, a ? B.kodeAnggota(a) : '', B.SUMBER_POIN[x.sumber] || x.sumber, +x.jumlah || 0, x.status === 'AKTIF' ? 'Aktif' : 'Tertahan', x.keterangan, x.oleh && x.oleh !== 'sistem' ? x.oleh : '']); }); });
    baris.sort(function (a, b) { return a[0] < b[0] ? 1 : -1; });
    U.excel('Riwayat poin IBAD TOUR', 'Mutasi poin', 'RIWAYAT MUTASI POIN', [['Tanggal', 13, 'tanggal'], ['Nama', 30], ['ID profil', 12], ['Kode anggota', 15], ['Sumber', 16], ['Poin', 10, 'angka'], ['Status', 11], ['Keterangan', 36], ['Oleh', 14]], baris);
  }
  /* penyesuaian manual: orang terpilih atau satu kelompok; alasan wajib */
  function sesuaikan(orang) {
    var KEL = { MEMBERSHIP: 'Semua Shahib Membership aktif', TRAVELPRENEUR: 'Semua Shahib Travelpreneur aktif', ANGGOTA: 'Semua anggota aktif' }, dipilih = orang || [];
    var m = MR.UI.modal({ judul: 'Penyesuaian poin', sub: orang ? e(U.nm(orang[0])) + ' · ' + e(ketAnggota(orang[0].id)) : 'Untuk satu orang atau banyak sekaligus.', sempit: true, isi: (orang ? '' : '<div class="tumpuk-8" style="margin-bottom:14px" data-siapa></div>') +
      U.form([{ k: 'arah', label: 'Tindakan', jenis: 'pilih', kosong: false, opsi: [['1', 'Tambah poin'], ['-1', 'Kurangi poin']], lebar: 'l3' }, { k: 'jumlah', label: 'Jumlah poin', jenis: 'angka', wajib: true, lebar: 'l3' }, { k: 'alasan', label: 'Alasan', jenis: 'area', baris: 2, wajib: true, maks: 200, ph: 'Mis. saldo awal dari sistem sebelumnya' }]) + '<p class="redup teks-kecil" style="margin-top:10px">Tercatat di riwayat beserta nama Anda dan tidak bisa dihapus. Bila keliru, buat penyesuaian kebalikannya.</p>',
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>' + ikon('check') + 'Simpan</button>' });
    var w = m.el.querySelector('[data-siapa]'), kel = '';
    function daftar() { if (!kel) return dipilih.map(function (p) { return p.id; }); var o = []; Data.T().agt.forEach(function (a) { if (a.status === 'AKTIF' && DB.t.Profil.has(a.profilId) && (kel === 'ANGGOTA' || a.jenis === kel)) o.push(a.profilId); }); return o; }
    function gambar() { if (!w) return; var n = daftar().length; w.innerHTML = '<label class="fld"><span class="label-fld">Untuk siapa</span><select class="inp" data-kel><option value="">Orang yang dipilih</option>' + Object.keys(KEL).map(function (k) { return '<option value="' + k + '"' + (k === kel ? ' selected' : '') + '>' + KEL[k] + '</option>'; }).join('') + '</select></label>' + (kel ? '<p class="redup">' + n + ' orang</p>' : '<button type="button" class="btn" data-pilih>' + ikon('user-plus') + (n ? n + ' orang dipilih · ubah' : 'Pilih orang') + '</button>' + (n ? '<p class="redup teks-kecil">' + e(dipilih.slice(0, 5).map(function (p) { return U.nm(p); }).join(', ')) + (n > 5 ? ', +' + (n - 5) + ' lainnya' : '') + '</p>' : '')); }
    gambar();
    if (w) { w.onchange = function (ev) { if (ev.target.hasAttribute('data-kel')) { kel = ev.target.value; gambar(); } }; w.onclick = function (ev) { if (ev.target.closest('[data-pilih]')) U.pilihProfil({ judul: 'Pilih orang', multi: true }).then(function (l) { if (l && l.length) { dipilih = l; gambar(); } }); }; }
    m.el.querySelector('[data-ok]').onclick = function () {
      var f = m.el.querySelector('form'), d = U.bacaForm(f), ids = daftar(), n = Math.abs(+d.jumlah || 0) * +d.arah, b = this, g = {};
      if (!ids.length) { MR.UI.toast('Pilih orangnya dulu.', 'warn'); return; } if (!n) g.jumlah = 'Isi angka lebih dari 0.'; if (d.alasan.length < 5) g.alasan = 'Tuliskan alasan (minimal 5 huruf).'; if (Object.keys(g).length) { MR.UI.tandaiGalat(f, g); return; }
      (ids.length > 1 ? MR.UI.konfirmasi({ judul: (n > 0 ? 'Tambah ' : 'Kurangi ') + U.angka(Math.abs(n)) + ' poin?', pesan: 'Berlaku untuk ' + ids.length + ' orang sekaligus.', ok: 'Ya, simpan' }) : Promise.resolve(true)).then(function (y) {
        if (!y) return; var lewat = [], jadi = 0, bagian = []; for (var i = 0; i < ids.length; i += 200) bagian.push(ids.slice(i, i + 200));
        return MR.UI.kerja(b, function () { return bagian.reduce(function (pr, x) { return pr.then(function () { return T('poin.sesuaikan', { profilIds: x, jumlah: n, alasan: d.alasan }).then(function (r) { jadi += r.poin.length; lewat = lewat.concat(r.lewat); }); }); }, Promise.resolve()); }, { form: f }).then(function () {
          m.tutup(); MR.Router.segarkanDiam(); MR.UI.toast(jadi + ' orang disesuaikan' + (lewat.length ? ', ' + lewat.length + ' dilewati: ' + lewat.slice(0, 2).map(function (x) { return (U.nm(DB.t.Profil.get(x.profilId)) || x.nama) + ' (' + x.sebab + ')'; }).join(', ') : '') + '.', lewat.length ? 'warn' : 'ok', { durasi: lewat.length ? 8000 : 0 });
        });
      }).catch(function () { });
    };
  }

  /* ================= Aturan & Periode ================= */
  Poin.sub.aturan = function (ctx) {
    ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Aturan & Periode Poin</h1><p>Poin dan komisi per sumber, pemicu, masa tukar, dan periode leaderboard.</p></div></div><div class="sempit-baca" data-isi></div>';
    if (!Sesi.op()) { ctx.el.querySelector('[data-isi]').innerHTML = U.kosong('shield', 'Khusus Operational', ''); return; }
    W.PengaturanUmum.poin(ctx.el.querySelector('[data-isi]'));
  };
  W.Poin = Poin;
})(window, document);
