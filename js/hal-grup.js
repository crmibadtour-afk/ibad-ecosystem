/* =====================================================================
 * hal-grup.js — Grup keberangkatan: daftar per tahun, peserta, manifest,
 * arsip dokumen (pemeriksaan Kementerian/akreditasi)
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;
  function lebar() { return W.innerWidth > 840; }

  function statusGrup(g, hari) {
    if (g.arsip === 'YA') return ['Diarsipkan', 'netral'];
    if (hari < g.tanggal) return B.selisihHari(hari, g.tanggal) <= 30 ? ['Segera berangkat', 'cek'] : ['Persiapan', 'netral'];
    if (hari <= (g.tanggalPulang || g.tanggal)) return ['Di Tanah Suci', 'lengkap'];
    return ['Selesai', 'netral'];
  }
  function kelengkapanGrup(g) {
    var t = Data.T(), ps = (t.pesertaGrup.get(g.id) || []), per = {}, lengkap = 0;
    B.BERKAS_UTAMA.forEach(function (j) { per[j] = 0; });
    ps.forEach(function (s) {
      var p = DB.t.Profil.get(s.profilId); if (!p) return;
      var ada = B.berkasAda(p), semua = true;
      B.BERKAS_UTAMA.forEach(function (j) { var ok = ada.indexOf(j) > -1 || (j === 'FOTO' && p.fotoId); if (ok) per[j]++; else semua = false; });
      if (semua) lengkap++;
    });
    return { total: ps.length, lengkap: lengkap, per: per, persen: ps.length ? Math.round(lengkap / ps.length * 100) : 0, jamaah: ps.filter(function (s) { return s.peran === 'JAMAAH'; }).length };
  }
  W.kelengkapanGrup = kelengkapanGrup;
  /* Tour Leader / Muthawwif: isian grup, atau peserta berperan sama bila belum diisi */
  var PERAN_PETUGAS = { tourLeader: 'TOUR LEADER', muthawwif: 'MUTHAWWIF' };
  function petugas(g, k) {
    var a = B.petugasGrup(g, k);
    if (a.length) return a;
    return (Data.T().pesertaGrup.get(g.id) || []).filter(function (s) { return s.peran === PERAN_PETUGAS[k]; })
      .map(function (s) { var p = DB.t.Profil.get(s.profilId); return p ? { id: p.id, nama: p.nama } : null; }).filter(Boolean);
  }
  W.petugasGrup = petugas;
  function htmlPetugas(daftar) {
    if (!daftar.length) return '<b>' + U.nilai('') + '</b>';
    return '<span class="petugas-nilai">' + daftar.map(function (x) {
      return x.id ? '<a class="tautan" href="#/jamaah/' + e(x.id) + '">' + e(B.judul(U.nm(DB.t.Profil.get(x.id)) || x.nama)) + '</a>' : '<span>' + e(B.judul(x.nama)) + (x.hp ? ' <small class="redup angka">' + e(B.fmtHp(x.hp)) + '</small>' : '') + '</span>';
    }).join('') + '</span>';
  }

  function kartuGrup(g, terdekat, hari) {
    var k = kelengkapanGrup(g), gelap = terdekat && g.id === terdekat.id, st = statusGrup(g, hari);
    var tb = jadwal(g, 'penerbanganTabel'), ht = jadwal(g, 'hotelTabel');
    var mas = tb.length ? tb.map(function (r) { return r.maskapai; }).filter(function (x, i, a) { return x && a.indexOf(x) === i; }).join(' / ') : g.maskapai;
    var htl = ht.length ? ht.length + ' hotel' : [g.hotelMakkah || g.hotel, g.hotelMadinah].filter(Boolean).join(' · ');
    return '<a class="kartu-grup besar' + (gelap ? ' gelap' : '') + '" href="#/grup/' + e(g.id) + '">' +
      '<div class="baris renggang"><span class="status ' + st[1] + '">' + e(st[0]) + '</span>' + (gelap ? '<span class="label-emas">Terdekat</span>' : '<small class="redup angka">' + e(g.id) + '</small>') + '</div>' +
      '<h3>' + e(g.nama) + '</h3>' +
      '<div class="kg-rinci">' + [['calendar', B.fmtTanggal(g.tanggal, 'pendek') + (g.tanggalPulang ? ' – ' + B.fmtTanggal(g.tanggalPulang, 'pendek') : '')],
        ['users', k.jamaah + ' jamaah' + (k.total > k.jamaah ? ' · ' + (k.total - k.jamaah) + ' petugas' : '')],
        ['plane', mas], ['hotel', htl]].filter(function (x) { return x[1]; }).map(function (x) {
        return '<span>' + ikon(x[0], 'kecil') + '<span>' + e(x[1]) + '</span></span>'; }).join('') + '</div>' +
      '<div class="baris-bawah"><span>Berkas lengkap ' + k.lengkap + ' dari ' + k.total + '</span><b>' + k.persen + '%</b></div>' + U.bilah(k.persen, gelap ? 'gelap' : '') + '</a>';
  }
  /* tabel maskapai & hotel (v2.2). Grup lama tanpa tabel memakai isian satu baris. */
  function jadwal(g, k) { try { var a = JSON.parse(g[k] || '[]'); return Array.isArray(a) ? a : []; } catch (x) { return []; } }
  function jam(v) { var t = String(v || '').trim(); if (!t) return '—'; var d = B.fmtTanggal(t.slice(0, 10), 'pendek'); return t.length > 10 ? d + ', ' + t.slice(11, 16) : d; }
  function malam(a, b) { var n = a && b ? B.selisihHari(String(a).slice(0, 10), String(b).slice(0, 10)) : 0; return n > 0 ? n + ' Malam' : '—'; }
  function tabelJadwal(g) {
    var tb = jadwal(g, 'penerbanganTabel'), ht = jadwal(g, 'hotelTabel'), h = '';
    if (tb.length) h += '<div class="ki jadwal-grup"><div class="ki-kepala">' + ikon('plane') + '<h3>Maskapai</h3></div><div class="tabel-wadah"><table class="tabel responsif tabel-jadwal">' +
      '<thead><tr><th class="c">No</th><th>Nama Maskapai</th><th>Nomor Penerbangan</th><th>Arah</th><th>Sektor</th><th>Berangkat</th><th>Tiba</th></tr></thead><tbody>' +
      tb.map(function (r, i) {
        return '<tr><td class="c" data-l="No">' + (i + 1) + '</td><td class="utama-m" data-l="Maskapai"><b>' + e(r.maskapai || '—') + '</b></td><td data-l="Nomor" class="angka">' + e(r.nomor || '—') + '</td>' +
          '<td data-l="Arah">' + (r.arah === 'KEMBALI' ? 'Kembali' : 'Berangkat') + '</td><td data-l="Sektor" class="angka">' + e(r.sektor || '—') + '</td>' +
          '<td data-l="Berangkat">' + e(jam(r.berangkat)) + '</td><td data-l="Tiba">' + e(jam(r.tiba)) + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
    if (ht.length) h += '<div class="ki jadwal-grup"><div class="ki-kepala">' + ikon('hotel') + '<h3>Hotel</h3></div><div class="tabel-wadah"><table class="tabel responsif tabel-jadwal">' +
      '<thead><tr><th class="c">No</th><th>Nama Hotel</th><th>Lokasi</th><th>Jumlah Malam</th><th>Check-In</th><th>Check-Out</th></tr></thead><tbody>' +
      ht.map(function (r, i) {
        return '<tr><td class="c" data-l="No">' + (i + 1) + '</td><td class="utama-m" data-l="Hotel"><b>' + e(r.nama || '—') + '</b></td><td data-l="Lokasi">' + e(r.lokasi || '—') + '</td>' +
          '<td data-l="Malam">' + e(malam(r.masuk, r.keluar)) + '</td><td data-l="Check-In">' + e(jam(r.masuk)) + '</td><td data-l="Check-Out">' + e(jam(r.keluar)) + '</td></tr>';
      }).join('') + '</tbody></table></div></div>';
    return h;
  }

  MR.Router.daftar('grup', {
    judul: 'Grup', kerangka: 'tabel',
    render: function (ctx) {
      if (ctx.arg[0]) return halamanDetail(ctx, ctx.arg[0]);
      if (ctx.q.periksa) { ctx.el.innerHTML = pemeriksaan(ctx.q.periksa); return; }
      halamanKartu(ctx);
    }
  });

  /* ---------------- halaman kartu: semua grup dalam satu halaman penuh ---------------- */
  function halamanKartu(ctx) {
    var hari = B.hariIni(), st = ctx.st;
    var semua = Array.from(DB.t.Grup.values()).filter(function (g) { return st.arsip ? g.arsip === 'YA' : g.arsip !== 'YA'; });
    var tahunAda = {}; semua.forEach(function (g) { if (g.tahun) tahunAda[g.tahun] = 1; });
    var daftarTahun = Object.keys(tahunAda).sort();
    var akanDatang = semua.filter(function (g) { return g.tanggal >= hari; }).sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : 1; });
    var terdekat = akanDatang[0] || null;
    if (!st.tahun) st.tahun = terdekat ? terdekat.tahun : daftarTahun[daftarTahun.length - 1] || hari.slice(0, 4);
    if (st.tahun !== 'semua' && daftarTahun.indexOf(st.tahun) < 0) st.tahun = 'semua';
    var q = B.normTeks(st.q || '').toUpperCase();
    var list = semua.filter(function (g) { return st.tahun === 'semua' || g.tahun === st.tahun; })
      .filter(function (g) { return !q || (B.normTeks(g.nama) + ' ' + g.id + ' ' + B.normTeks(g.maskapai)).toUpperCase().indexOf(q) > -1; })
      .sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; });
    if (terdekat) list.sort(function (a, b) { return a.id === terdekat.id ? -1 : b.id === terdekat.id ? 1 : 0; });
    ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Grup Keberangkatan</h1><p>' + semua.length + ' grup ' + (st.arsip ? 'diarsipkan' : 'aktif') + (terdekat ? ' · terdekat ' + e(B.fmtTanggal(terdekat.tanggal, 'pendek')) : '') + '</p></div>' +
      '<div class="aksi"><a class="btn" href="#/grup?periksa=' + e(st.tahun === 'semua' ? hari.slice(0, 4) : st.tahun) + '">' + ikon('list-checks') + 'Tampilan pemeriksaan</a>' +
      '<button type="button" class="btn" data-a="arsip">' + ikon('archive') + (st.arsip ? 'Grup aktif' : 'Arsip') + '</button>' +
      (Sesi.op() ? '<button type="button" class="btn primer" data-a="baru">' + ikon('plus') + 'Grup baru</button>' : '') + '</div></div>' +
      '<div class="baris renggang bungkus" style="margin-bottom:16px">' + Bar.html('tahun-grup', 'seg', daftarTahun.concat(['semua']).map(function (t) {
        return '<button type="button" data-a="tahun" data-v="' + t + '" class="' + (st.tahun === t ? 'aktif' : '') + '">' + (t === 'semua' ? 'Semua' : t) + '</button>'; }).join(''), { atr: 'role="group" aria-label="Tahun"' }) +
      '<div class="cari" style="max-width:320px"><span>' + ikon('search') + '</span><input type="search" data-f="q" placeholder="Cari nama grup atau maskapai" value="' + e(st.q || '') + '"></div></div>' +
      (list.length ? '<div class="grid-grup">' + list.map(function (g) { return kartuGrup(g, terdekat, hari); }).join('') + '</div>'
        : U.kosong('plane-takeoff', q ? 'Tidak ditemukan' : 'Belum ada grup', Sesi.op() ? 'Buat grup keberangkatan, lalu tambahkan peserta atau impor manifest.' : ''));
    var inp = ctx.el.querySelector('[data-f=q]');
    inp.addEventListener('input', MR.U.debounce(function () { st.q = inp.value; MR.Router.segarkanDiam(); }, 160));
    ctx.aksi({
      baru: function () { FormGrup.buka(null); },
      tahun: function (b) { st.tahun = b.dataset.v; MR.Router.segarkanDiam(); },
      arsip: function () { st.arsip = !st.arsip; st.tahun = ''; MR.Router.segarkanDiam(); }
    });
    ctx.on('click', '.kartu-grup', function () { st.gulir = W.scrollY; });
    if (st.gulir) ctx.nanti(function () { W.scrollTo(0, st.gulir); st.gulir = 0; });
  }

  /* ---------------- halaman rincian satu grup (layar penuh) ---------------- */
  function halamanDetail(ctx, id) {
    var g = DB.t.Grup.get(id);
    if (!g) { ctx.el.innerHTML = '<a class="btn kecil" href="#/grup" style="margin-bottom:12px">' + ikon('arrow-left') + 'Semua grup</a>' + U.kosong('plane-takeoff', 'Grup tidak ditemukan', 'Grup ini mungkin sudah dihapus.'); return; }
    var hari = B.hariIni(), st = statusGrup(g, hari), tab = ctx.st.tab || 'peserta';
    var tb = jadwal(g, 'penerbanganTabel'), ht = jadwal(g, 'hotelTabel');
    ctx.el.innerHTML = '<div class="hal-detail" data-grup="' + e(g.id) + '"><a class="btn kecil" href="#/grup" style="margin-bottom:12px">' + ikon('arrow-left') + 'Kembali ke semua grup</a>' +
      '<div class="baris renggang bungkus" style="align-items:flex-start"><div class="tumbuh" style="flex:1 1 260px"><div class="baris bungkus"><h1>' + e(g.nama) + '</h1><span class="status ' + st[1] + '">' + st[0] + '</span></div>' +
      '<p class="redup" style="margin-top:6px">' + e(Manifest.periode(g).replace('PERIODE ', '')) + ' · ' + e(g.id) + '</p></div><div class="baris bungkus">' +
      (g.linkOneDrive ? '<a class="btn kecil" target="_blank" rel="noopener" href="' + e(g.linkOneDrive) + '">' + ikon('external-link', 'kecil') + 'Dokumentasi OneDrive</a>' : '') +
      ((Sesi.op() || Sesi.dir()) ? '<button type="button" class="btn kecil" data-g="pdfgrup">' + ikon('file-text', 'kecil') + 'PDF grup</button>' : '') +
      (Sesi.op() ? '<button type="button" class="btn kecil" data-g="ubah">' + ikon('pencil', 'kecil') + 'Ubah grup</button><button type="button" class="btn kecil ikon" data-g="lain" aria-label="Lainnya">' + ikon('ellipsis', 'kecil') + '</button>' : '') + '</div></div>' +
      '<div class="info-grup" style="margin:18px 0"><div><small>Berangkat</small><b>' + e(U.tgl(g.tanggal)) + '</b></div><div><small>Pulang</small><b>' + e(U.tgl(g.tanggalPulang)) + '</b></div><div><small>Paket</small><b>' + U.nilai(g.jenisPaket) + '</b></div>' +
      (tb.length ? '' : '<div><small>Maskapai</small><b>' + U.nilai(g.maskapai) + '</b></div><div><small>Penerbangan</small><b>' + U.nilai(g.penerbangan) + '</b></div>') +
      (ht.length ? '' : '<div><small>Hotel Makkah</small><b>' + U.nilai(g.hotelMakkah || (!g.hotelMadinah ? g.hotel : '')) + '</b></div><div><small>Hotel Madinah</small><b>' + U.nilai(g.hotelMadinah) + '</b></div>') +
      '<div><small>Tour Leader</small>' + htmlPetugas(petugas(g, 'tourLeader')) + '</div><div><small>Muthawwif</small>' + htmlPetugas(petugas(g, 'muthawwif')) + '</div>' +
      (g.catatan ? '<div style="grid-column:1/-1"><small>Catatan</small><b>' + e(g.catatan) + '</b></div>' : '') + '</div>' + tabelJadwal(g) +
      Bar.html('tab-grup', 'tab-pil', [['peserta', 'Peserta'], ['manifest', 'Manifest'], ['arsip', 'Arsip dokumen']].map(function (x) { return '<button type="button" data-g="tab:' + x[0] + '" class="' + (tab === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join(''), { atr: 'aria-label="Rincian grup"' }) +
      '<div data-isi-tab></div></div>';
    isiTab(ctx.el, g, tab);
    var hitungPs = function () { var c = ctx.el.querySelectorAll('[data-ps]'), n = ctx.el.querySelectorAll('[data-ps]:checked').length, s = ctx.el.querySelector('[data-semua-ps]'); ctx.el.querySelector('[data-n-ps]').textContent = n ? n + ' dipilih' : 'Pilih semua'; ctx.el.querySelector('[data-aksi-ps]').hidden = !n; s.checked = !!n && n === c.length; };
    ctx.on('change', '[data-ps]', hitungPs); ctx.on('change', '[data-semua-ps]', function (s) { ctx.el.querySelectorAll('[data-ps]').forEach(function (c) { c.checked = s.checked; }); hitungPs(); });
    ctx.on('click', '[data-g]', function (b) {
      var G = DB.t.Grup.get(id); if (!G) return;
      aksiGrup(ctx, ctx.el, G, b.getAttribute('data-g'), b);
    });
  }

  function isiTab(w, g, tab) {
    var isi = w.querySelector('[data-isi-tab]');
    if (tab === 'manifest') isi.innerHTML = tabManifest(g);
    else if (tab === 'arsip') { isi.innerHTML = '<div data-arsip>' + MR.UI.kerangka('tabel') + '</div>'; muatArsip(isi.querySelector('[data-arsip]'), g); }
    else isi.innerHTML = tabPeserta(g);
    Foto.isi(isi);
  }
  function tabPeserta(g) {
    var t = Data.T(), k = kelengkapanGrup(g), rows = Manifest.barisGrup(g), op = Sesi.op();
    var h = '<div class="ki" style="margin-bottom:16px"><div class="ki-kepala">' + ikon('folder') + '<h3>Kelengkapan berkas (' + k.total + ' orang)</h3></div><div class="bilah-berkas">' +
      B.BERKAS_UTAMA.map(function (j) { var n = k.per[j], pr = k.total ? Math.round(n / k.total * 100) : 0; return '<div><div class="baris"><span>' + e(B.BERKAS_PROFIL[j]) + '</span><b class="angka">' + n + '/' + k.total + '</b></div>' + U.bilah(pr, pr === 100 ? 'ok' : '') + '</div>'; }).join('') + '</div></div>';
    h += '<div class="ki"><div class="ki-kepala">' + ikon('users') + '<h3>Peserta</h3>' + (rows.length ? '<span class="chip isi">' + rows.filter(function (r) { return r.s.lunas === 'YA'; }).length + ' dari ' + rows.length + ' lunas</span>' : '') + (op ? '<button type="button" class="btn kecil primer" data-g="tambah">' + ikon('plus', 'kecil') + 'Tambah peserta</button>' : '') + '</div>';
    if (!rows.length) return h + U.kosong('users', 'Belum ada peserta', 'Tambahkan dari database, buat profil baru, atau impor manifest Excel.', op ? '<a class="btn kecil" href="#/impor">' + ikon('file-up', 'kecil') + 'Impor manifest</a>' : '') + '</div>';
    var idGrup = {}; rows.forEach(function (r) { idGrup[r.p.id] = 1; });
    if (op) h += '<div class="bar-pilih" data-bar-peserta><label class="baris"><input type="checkbox" data-semua-ps><span data-n-ps>Pilih semua</span></label><div class="baris bungkus" data-aksi-ps hidden><button type="button" class="btn kecil primer" data-g="lunas-massal">' + ikon('check', 'kecil') + 'Tanda lunas</button><button type="button" class="btn kecil" data-g="referensi-massal">' + ikon('user-plus', 'kecil') + 'Pengajak</button></div></div>';
    h += '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Nama</th><th>Peran</th><th>Hubungan</th><th>No. paspor</th><th>Status</th><th>Lunas</th><th>Direferensikan oleh</th><th></th></tr></thead><tbody>' + rows.map(function (r) {
      var p = r.p, us = B.usia(p.tglLahir, g.tanggal), inf = t.info.get(p.id) || {};
      var rel = r.s.hubungan || ((t.hub.get(p.id) || []).filter(function (x) { return idGrup[x.lain]; }).map(function (x) { var o = DB.t.Profil.get(x.lain); return x.jenis + ' ' + (o ? B.judul(U.nm(o)).split(' ').slice(0, o.wafat === 'WAFAT' ? 2 : 1).join(' ') : ''); })[0]) || '';
      var jm = r.s.peran === 'JAMAAH' || !r.s.peran, pj = r.s.referensi && DB.t.Profil.get(r.s.referensi), tl = r.s.lunas === 'YA' ? '<span class="status lengkap">' + e(U.tgl(r.s.lunasTgl)) + '</span>' : '<span class="status netral">Belum</span>';
      return '<tr><td class="utama-m" data-l="Nama">' + (op ? '<div class="baris"><input type="checkbox" data-ps="' + e(r.s.id) + '" aria-label="Pilih ' + e(U.nm(p)) + '">' : '') + '<a class="baris" href="#/jamaah/' + e(p.id) + '">' + U.avatar(p, 'kecil') + '<span><b>' + e(U.nm(p)) + '</b><br><small class="redup">' + e(U.jk(p.jk)) + (us != null ? ' · ' + us + ' tahun' : '') + '</small></span>' + (p.wafatGrup === g.id && p.wafat === 'WAFAT' ? '<span class="chip wafat">Wafat saat perjalanan ini</span>' : Wafat.chip(p)) + '</a>' + (op ? '</div>' : '') + '</td>' +
        '<td data-l="Peran">' + e(U.peran(r.s.peran)) + '</td><td data-l="Hubungan">' + U.nilai(rel) + '</td><td data-l="Paspor" class="angka">' + U.nilai(p.paspor, 'Belum ada') + (inf.paspor ? ' <span class="status kurang" title="' + e(inf.paspor.pesan) + '">!</span>' : '') + '</td>' +
        '<td data-l="Status">' + U.status(p.statusData) + '</td><td data-l="Lunas">' + (op ? '<button type="button" class="tautan-polos" data-g="lunas:' + e(r.s.id) + '" aria-label="Tanda lunas ' + e(U.nm(p)) + '">' + tl + '</button>' : tl) + '</td><td data-l="Direferensikan oleh">' + (pj ? (op ? '<button type="button" class="tautan-polos rata-kiri" data-g="referensi:' + e(r.s.id) + '">' + e(U.nm(pj)) + '</button>' : e(U.nm(pj))) : op && jm ? '<button type="button" class="btn kecil" data-g="referensi:' + e(r.s.id) + '">Pilih</button>' : '<span class="redup">—</span>') + '</td><td data-l="">' + (op && Wafat.grupNanti(p).some(function (x) { return x.s.id === r.s.id; }) ? '<button type="button" class="btn kecil" data-g="wafat:' + e(r.s.id) + '">Tindak lanjuti</button> ' : '') + (op ? '<button type="button" class="btn kecil ikon" data-g="peserta:' + e(r.s.id) + '" aria-label="Data peserta">' + ikon('ellipsis', 'kecil') + '</button>' : '') + '</td></tr>';
    }).join('') + '</tbody></table></div></div>';
    return h;
  }
  function tabManifest(g) {
    var r = Manifest.ringkas(g), set = Data.pengaturanJson('berkasGrup', {}) || {};
    var aset = Data.pengaturanJson('aset', {}) || {}, op = Sesi.op();
    var kartu = Manifest.kartuAktif().map(function (j) {
      var k = Manifest.kartu(j), n = r.kurang[j];
      return '<div class="kartu-manifest"><div class="atas-m"><span class="ikon-dok">' + ikon('file-spreadsheet') + '</span>' + (n ? '<span class="status cek">' + n + ' data belum lengkap</span>' : '<span class="status lengkap">Lengkap</span>') + '</div>' +
        '<h3>' + e(k.nama) + '</h3><p>' + e(k.ket) + '</p><div class="baris"><button type="button" class="btn kecil" data-g="pratinjau:' + j + '">Pratinjau</button><button type="button" class="btn kecil primer" data-g="unduh:' + j + '">' + ikon('download', 'kecil') + 'Unduh</button></div></div>';
    });
    if ((set.siskopatuh || {}).aktif !== false) {
      var ks = Manifest.kartu('siskopatuh');
      kartu.push('<div class="kartu-manifest"><div class="atas-m"><span class="ikon-dok">' + ikon('file-spreadsheet') + '</span>' + (aset.siskopatuh ? (r.kurang.siskopatuh ? '<span class="status cek">' + r.kurang.siskopatuh + ' data belum lengkap</span>' : '<span class="status lengkap">Lengkap</span>') : '<span class="status netral">Template belum ada</span>') + '</div>' +
        '<h3>' + e((set.siskopatuh || {}).judul || 'SISKOPATUH') + '</h3><p>' + e((set.siskopatuh || {}).ket || 'Diisi ke template resmi kantor (.xlsx/.xlsm) sesuai pemetaan kolom.') + '</p>' +
        '<div class="baris"><button type="button" class="btn kecil primer" data-g="unduh:siskopatuh">' + ikon('download', 'kecil') + 'Unduh</button></div></div>');
    }
    if (!kartu.length) return U.kosong('file-spreadsheet', 'Semua kartu berkas disembunyikan', op ? 'Nyalakan kembali di Pengaturan → Berkas grup.' : 'Hubungi admin untuk menyalakannya kembali.',
      op ? '<a class="btn kecil" href="#/pengaturan/berkasgrup">' + ikon('settings', 'kecil') + 'Atur kartu berkas</a>' : '');
    return (r.rows.length ? '' : '<div class="pemberitahuan" style="margin-bottom:14px">' + ikon('info') + '<div>Grup ini belum punya peserta. Manifest akan kosong.</div></div>') +
      '<div class="grid-kartu">' + kartu.join('') + '</div>' +
      (op ? '<p class="redup teks-kecil" style="margin-top:12px">Kartu, judul, dan isian yang dihitung wajib diatur di <a class="tautan" href="#/pengaturan/berkasgrup">Pengaturan → Berkas grup</a>.</p>' : '');
  }
  function muatArsip(wadah, g, segar) {
    API.Q('berkas.daftar', { pemilik: 'GRUP', pemilikId: g.id }, { segar: segar, saatBerubah: function (d) { if (wadah.isConnected) gambarArsip(wadah, g, d); } })
      .then(function (d) { if (wadah.isConnected) gambarArsip(wadah, g, d); })
      .catch(function (er) { if (wadah.isConnected) wadah.innerHTML = U.kosong('triangle-alert', 'Arsip gagal dimuat', er.message); });
  }
  function gambarArsip(wadah, g, list) {
    var per = {}; list.filter(function (b) { return b.aktif === 'YA'; }).forEach(function (b) { (per[b.jenis] = per[b.jenis] || []).push(b); });
    wadah._list = list; wadah._grupId = g.id;
    var op = Sesi.op(), tanda = B.berkasTanda(g), kat = Object.keys(B.BERKAS_GRUP);
    var adaK = function (k) { return !!((per[k] || []).length || tanda[k] || (k === 'ALBUM' && g.linkOneDrive)); };
    var ada = kat.filter(adaK).length;
    wadah.innerHTML = '<div class="ki"><div class="ki-kepala">' + ikon('folder-open') + '<h3>Arsip dokumen grup</h3><span class="chip waktu">' + ada + ' dari ' + kat.length + ' ada</span></div>' +
      (op ? '<p class="redup teks-kecil" style="margin:-6px 0 6px">Dokumen yang memang tidak ada berkasnya bisa dicentang <b>Ada tanpa berkas</b> agar tetap terhitung, dengan catatan bila perlu.</p>' : '') +
      kat.map(function (k) {
        var f = per[k] || [], t = tanda[k], ya = adaK(k), hanyaTanda = !f.length && t && !(k === 'ALBUM' && g.linkOneDrive);
        var cek = op && k !== 'LAINNYA' && (!f.length || t) ? '<label class="cek-tanda"><input type="checkbox" data-tanda-grup="' + k + '"' + (t ? ' checked' : '') + '><span>Ada tanpa berkas</span></label>' : '';
        return '<div class="arsip-baris"><span class="tanda-ada ' + (hanyaTanda ? 'tanda' : ya ? 'ya' : 'tidak') + '">' + ikon(ya ? 'check' : 'x', 'kecil') + '</span><div class="tumbuh"><b>' + e(B.BERKAS_GRUP[k]) + '</b>' +
          (f.length ? '<div class="baris bungkus" style="margin-top:6px">' + f.map(function (b) { return '<button type="button" class="chip chip-berkas" data-g="lihat:' + e(b.id) + '">' + ikon(b.mime === 'application/pdf' ? 'file-text' : 'image', 'kecil') + '<span>' + e(String(b.nama).replace(/^[^-]+- /, '').slice(0, 42)) + '</span></button>'; }).join('') + '</div>'
            : k === 'ALBUM' && g.linkOneDrive ? '<br><a class="tautan teks-kecil" target="_blank" rel="noopener" href="' + e(g.linkOneDrive) + '">Tautan OneDrive</a>' : t ? '' : '<br><small class="redup">Belum ada</small>') +
          (t ? '<button type="button" class="catatan-tanda-tombol" data-g="tanda-catatan:' + k + '"' + (op ? '' : ' disabled') + '>' + U.htmlTanda(t) + '</button>' : '') + '</div>' +
          '<div class="aksi-arsip">' + cek + (op ? '<button type="button" class="btn kecil" data-g="unggah:' + k + '">' + ikon('upload', 'kecil') + 'Unggah</button>' : '') + '</div></div>';
      }).join('') + '</div>';
    if (!wadah._tandaTerpasang) {
      wadah._tandaTerpasang = true;
      wadah.addEventListener('click', function (ev) {
        var c = ev.target.closest('input[data-tanda-grup]'); if (!c) return;
        ev.preventDefault();
        var G = DB.t.Grup.get(wadah._grupId); if (!G) return;
        var k = c.getAttribute('data-tanda-grup'), t = B.berkasTanda(G)[k];
        U.tandaBerkas({ pemilik: 'GRUP', pemilikId: G.id, jenis: k, label: B.BERKAS_GRUP[k], tanda: t, ada: !t }).then(function (r) { if (r && wadah.isConnected) gambarArsip(wadah, DB.t.Grup.get(G.id), wadah._list || []); });
      });
    }
  }

  /* tampilan pemeriksaan: semua grup satu tahun × kategori dokumen */
  function pemeriksaan(tahun) {
    var grup = Array.from(DB.t.Grup.values()).filter(function (g) { return g.tahun === tahun && g.arsip !== 'YA'; }).sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : 1; });
    var kat = Object.keys(B.BERKAS_GRUP).filter(function (k) { return k !== 'LAINNYA'; });
    return '<div class="hal-detail"><a class="btn kecil" href="#/grup" style="margin-bottom:12px">' + ikon('arrow-left') + 'Kembali ke semua grup</a><div class="baris renggang bungkus"><div><h1>Pemeriksaan ' + e(tahun) + '</h1><p class="redup">Kelengkapan arsip dokumen tiap grup untuk pemeriksaan Kementerian atau akreditasi.</p></div>' +
      Bar.html('tahun-periksa', 'seg', [String(+tahun - 1), tahun, String(+tahun + 1)].map(function (t) { return '<a class="' + (t === tahun ? 'aktif' : '') + '" href="#/grup?periksa=' + t + '">' + t + '</a>'; }).join(''), { atr: 'role="group" aria-label="Tahun"' }) + '</div>' +
      (grup.length ? '<div class="ki" style="margin-top:16px;padding:0"><div class="tabel-wadah"><table class="tabel matriks"><thead><tr><th>Grup</th>' + kat.map(function (k) { return '<th class="c">' + e(B.BERKAS_GRUP[k].split(' ')[0]) + '</th>'; }).join('') + '<th class="c">Dokumentasi</th></tr></thead><tbody>' +
        grup.map(function (g) {
          var ada = B.berkasAda(g);
          return '<tr><td><a class="tautan" href="#/grup/' + e(g.id) + '"><b>' + e(g.nama) + '</b></a><br><small class="redup">' + e(B.fmtTanggal(g.tanggal, 'pendek')) + '</small></td>' +
            kat.map(function (k) { var ya = ada.indexOf(k) > -1 || (k === 'ALBUM' && g.linkOneDrive), t = B.berkasTanda(g)[k]; return '<td class="c"><span class="tanda-ada ' + (t && ya ? 'tanda' : ya ? 'ya' : 'tidak') + '" style="margin:auto"' + (t ? ' title="Ditandai ada tanpa berkas' + (t.c ? ': ' + e(t.c) : '') + '"' : '') + '>' + ikon(ya ? 'check' : 'x', 'kecil') + '</span></td>'; }).join('') +
            '<td class="c">' + (g.linkOneDrive ? '<a class="btn kecil" target="_blank" rel="noopener" href="' + e(g.linkOneDrive) + '">Buka</a>' : '—') + '</td></tr>';
        }).join('') + '</tbody></table></div></div>' : U.kosong('plane-takeoff', 'Tidak ada grup pada ' + tahun)) + '</div>';
  }

  function aksiGrup(ctx, w, g, a, el) {
    var j = a.split(':')[0], arg = a.split(':').slice(1).join(':');
    if (j === 'tab') { ctx.st.tab = arg; w.querySelectorAll('.tab-pil button').forEach(function (b) { b.classList.toggle('aktif', b.getAttribute('data-g') === a); }); isiTab(w, g, arg); return; }
    if (j === 'ubah') return FormGrup.buka(g);
    if (j === 'pdfgrup') {
      return U.menuTarik(el, [
        { label: 'Lembar Grup (ringkasan)', ikon: 'file-text', fn: function () { Dok.lembarGrup(g); } },
        { label: 'Lembar Profil semua peserta', ikon: 'users', fn: function () {
          var ids = (Data.T().pesertaGrup.get(g.id) || []).map(function (s) { return s.profilId; });
          if (!ids.length) { MR.UI.toast('Grup belum punya peserta.', 'warn'); return; }
          if (ids.length > 50) MR.UI.toast('PDF dibuat untuk 50 orang pertama (batas sekali buat).', 'warn');
          Dok.grup(g, ids);
        } }
      ]);
    }
    if (j === 'pratinjau') return Manifest.pratinjau(arg, g);
    if (j === 'unduh') return Manifest.unduh(arg, g);
    if (j === 'tambah') return tambahPeserta(g);
    if (j === 'peserta') return ubahPeserta(g, arg);
    var dipilih = function () { return Array.prototype.map.call(w.querySelectorAll('[data-ps]:checked'), function (c) { return c.getAttribute('data-ps'); }); };
    if (j === 'lunas') return Komisi.lunas([arg]); if (j === 'referensi') return Komisi.pengajak([arg]);
    if (j === 'lunas-massal') return Komisi.lunas(dipilih()); if (j === 'referensi-massal') return Komisi.pengajak(dipilih());
    if (j === 'wafat') { var sw = DB.t.Peserta.get(arg), pw = sw && DB.t.Profil.get(sw.profilId); return pw && Wafat.tindakPeserta(pw, arg); }
    if (j === 'lihat') { var list = (w.querySelector('[data-arsip]') || {})._list || [], b = list.filter(function (x) { return x.id === arg; })[0]; if (b) U.lihatBerkas(b); return; }
    if (j === 'unggah') return unggahArsip(w, g, arg);
    if (j === 'tanda-catatan') {
      if (!Sesi.op()) return;
      return U.tandaBerkas({ pemilik: 'GRUP', pemilikId: g.id, jenis: arg, label: B.BERKAS_GRUP[arg], tanda: B.berkasTanda(g)[arg], ada: true }).then(function (r) { var a = w.querySelector('[data-arsip]'); if (r && a) gambarArsip(a, DB.t.Grup.get(g.id), a._list || []); });
    }
    if (j === 'lain') {
      U.menuTarik(el, [
        { label: 'Ubah grup', ikon: 'pencil', fn: function () { FormGrup.buka(g); } },
        { label: g.arsip === 'YA' ? 'Pulihkan grup' : 'Arsipkan grup', ikon: 'archive', fn: function () {
          MR.UI.konfirmasi({ judul: g.arsip === 'YA' ? 'Pulihkan grup?' : 'Arsipkan grup?', pesan: 'Peserta dan dokumen tetap tersimpan.', ok: g.arsip === 'YA' ? 'Pulihkan' : 'Arsipkan' }).then(function (ya) {
            if (ya) MR.UI.kerja(null, function () { return T('grup.arsip', { id: g.id, arsip: g.arsip !== 'YA' }); }).then(function () { MR.Router.muatUlang(); }).catch(function () { });
          });
        } },
        '-',
        { label: 'Hapus grup permanen', ikon: 'trash-2', bahaya: true, fn: function () { hapusGrup(g); } }
      ]);
    }
  }
  /* hapus permanen: dipakai saat grup salah input. Peserta ikut dikeluarkan, profilnya tetap ada. */
  function hapusGrup(g) {
    var n = (Data.T().pesertaGrup.get(g.id) || []).length;
    var m = MR.UI.modal({ judul: 'Hapus grup permanen?', sempit: true,
      isi: '<p><b>' + e(g.nama) + '</b> beserta arsip dokumennya akan dihapus dari aplikasi dan Google Drive. <b>Tidak bisa dikembalikan.</b> Profil jamaah tidak ikut terhapus.</p>' +
        (n ? '<label class="baris" style="margin-top:12px;align-items:flex-start;gap:8px"><input type="checkbox" data-ikut style="margin-top:3px"><span>Saya mengerti ' + n + ' peserta akan dikeluarkan dari grup ini.</span></label>' : '') +
        '<p class="pemberitahuan" style="margin-top:12px">' + ikon('info') + '<span>Bila hanya ingin menyembunyikannya, pakai <b>Arsipkan grup</b>.</span></p>',
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn bahaya" data-ok' + (n ? ' disabled' : '') + '>' + ikon('trash-2') + 'Hapus permanen</button>' });
    var cek = m.el.querySelector('[data-ikut]'), tb = m.el.querySelector('[data-ok]');
    if (cek) cek.onchange = function () { tb.disabled = !cek.checked; };
    tb.onclick = function () {
      MR.UI.kerja(this, function () { return API.panggil('grup.hapus', { id: g.id, ikutPeserta: !!(cek && cek.checked) }, { batas: 180000 }); }).then(function (r) {
        Data.buang('Grup', [g.id]); API.lupakan(); Data.sinkron({ diam: true }).catch(function () { }); m.tutup(true);
        MR.UI.toast('Grup ' + g.nama + ' dihapus' + (r.peserta ? ' beserta ' + r.peserta + ' peserta' : '') + '.', 'ok');
        location.hash = '#/grup';
      }).catch(function () { });
    };
  }
  function tambahPeserta(g) {
    var sudah = (Data.T().pesertaGrup.get(g.id) || []).map(function (s) { return s.profilId; });
    U.pilihProfil({ judul: 'Tambah peserta', sub: g.nama + ' · pilih satu atau beberapa jamaah.', multi: true, baru: true, kecuali: sudah }).then(function (hasil) {
      if (!hasil) return;
      if (hasil.baru) { FormProfil.buka(null, { nama: hasil.nama }).then(function (p) { if (p) T('peserta.tambah', { grupId: g.id, profilIds: [p.id] }).then(function () { MR.UI.toast(U.nm(p) + ' ditambahkan ke grup.', 'ok'); location.hash = '#/grup/' + g.id; MR.Router.muatUlang(); }).catch(function (er) { MR.UI.galat(er); }); }); return; }
      if (!hasil.length) return;
      MR.UI.kerja(null, function () { return T('peserta.tambah', { grupId: g.id, profilIds: hasil.map(function (p) { return p.id; }) }); })
        .then(function (r) { MR.UI.toast(r.peserta.length + ' peserta ditambahkan.', 'ok'); MR.Router.muatUlang(); }).catch(function () { });
    });
  }
  function ubahPeserta(g, sid) {
    var s = DB.t.Peserta.get(sid); if (!s) return;
    var p = DB.t.Profil.get(s.profilId) || { nama: s.profilId };
    var m = MR.UI.laci({ judul: 'Data peserta', sub: e(U.nm(p)) + ' · ' + e(g.nama), isi: U.form([
      { k: 'peran', label: 'Peran', jenis: 'pilih', opsi: B.PERAN.map(function (x) { return [x, U.peran(x)]; }), kosong: false, lebar: 'l3' },
      { k: 'paket', label: 'Paket', lebar: 'l3' }, { k: 'kamar', label: 'Kamar', ph: 'Quad / Triple / Double', lebar: 'l3' },
      { k: 'hubungan', label: 'Hubungan di manifest', ph: 'Kosongkan agar diisi dari data keluarga', lebar: 'l3' },
      { k: 'visaNo', label: 'Nomor visa', lebar: 'l3' }, { k: 'visaTgl', label: 'Tanggal visa', jenis: 'tanggal', lebar: 'l3' },
      { k: 'siskopatuh', label: 'Data SISKOPATUH', lebar: 'l3' }, { k: 'polis', label: 'Nomor polis asuransi', lebar: 'l3' }, { k: 'icv', label: 'Nomor ICV (vaksin)', lebar: 'l3' },
      { k: 'diajakOleh', label: 'Diajak oleh (ID profil)', lebar: 'l3' },
      { k: 'hadir', label: 'Kehadiran', jenis: 'pilih', opsi: ['Hadir', 'Tidak hadir', 'Izin'], lebar: 'l2' }, { k: 'bagasi', label: 'Bagasi', lebar: 'l2' }, { k: 'kabin', label: 'Kabin', lebar: 'l2' },
      { k: 'keterangan', label: 'Keterangan', jenis: 'area', baris: 2 }], s),
      kaki: '<button type="button" class="btn bahaya" data-hapus>' + ikon('trash-2') + 'Keluarkan</button><span class="tumbuh"></span><button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>Simpan</button>' });
    var f = m.el.querySelector('form');
    m.el.querySelector('[data-ok]').onclick = function () {
      var d = U.bacaForm(f); d.id = s.id;
      if (d.diajakOleh && !DB.t.Profil.get(d.diajakOleh)) { MR.UI.tandaiGalat(f, { diajakOleh: 'ID profil tidak ditemukan.' }); return; }
      MR.UI.kerja(this, function () { return T('peserta.simpan', { data: d }); }, { form: f }).then(function () { m.tutup(true); MR.UI.toast('Data peserta disimpan.', 'ok'); MR.Router.muatUlang(); }).catch(function () { });
    };
    m.el.querySelector('[data-hapus]').onclick = function () {
      MR.UI.konfirmasi({ judul: 'Keluarkan dari grup?', pesan: U.nm(p) + ' dikeluarkan dari ' + g.nama + '. Profilnya tetap ada. Poin dan komisi umrahnya yang belum dibayar ikut batal.', ok: 'Keluarkan', bahaya: true }).then(function (ya) {
        if (!ya) return;
        MR.UI.kerja(null, function () { return T('peserta.hapus', { id: s.id }); }).then(function () { Data.buang('Peserta', [s.id]); m.tutup(true); MR.UI.toast('Peserta dikeluarkan.', 'ok'); MR.Router.muatUlang(); }).catch(function () { });
      });
    };
  }
  function unggahArsip(w, g, jenis) {
    U.pilihBerkas({}).then(function (f) {
      if (!f) return;
      var t = MR.UI.toast('Mengunggah ' + B.BERKAS_GRUP[jenis].toLowerCase() + '…', 'info', { durasi: 60000 });
      U.siapkanBerkas(f, { maks: 2400 }).then(function (b) { return T('berkas.unggah', { pemilik: 'GRUP', pemilikId: g.id, jenis: jenis, mime: b.mime, data: b.data, namaAsli: f.name }, { batas: 180000 }); })
        .then(function (r) { if (t) t.tutup(); API.lupakan('berkas.daftar'); MR.UI.toast(r.berkas.nama + ' tersimpan.', 'ok'); var a = w.querySelector('[data-arsip]'); if (a) muatArsip(a, DB.t.Grup.get(g.id), true); })
        .catch(function (er) { if (t) t.tutup(); MR.UI.galat(er, 'Unggah gagal'); });
    });
  }
})(window, document);
