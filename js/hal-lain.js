/* =====================================================================
 * hal-lain.js — Ringkasan, Ulang Tahun, Kinerja Tim, Log Aktivitas, Segera Hadir, Lainnya (HP)
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;

  /* ================= Ringkasan ================= */
  MR.Router.daftar('ringkasan', {
    judul: 'Ringkasan',
    render: function (ctx) {
      var t = Data.T(), hari = t.hari, th = hari.slice(0, 4);
      var aktif = 0, alumni = 0, lengkap = 0, wafat = 0, paspor = [], ultah = [];
      DB.t.Profil.forEach(function (p) {
        if (p.arsip === 'YA') return; if (p.wafat === 'WAFAT') { wafat++; return; } aktif++;          /* yang wafat ditulis terpisah */
        var inf = t.info.get(p.id); if (!inf) return;
        if (inf.label.indexOf('ALUMNI') > -1) alumni++;
        if (p.statusData === 'LENGKAP') lengkap++;
        if (inf.paspor && inf.mendatang) paspor.push({ p: p, inf: inf });
        if (p.tglLahir && !p.wafat) { var u = B.tglUltah(p.tglLahir, +th); if (u < hari) u = B.tglUltah(p.tglLahir, +th + 1); var d = B.selisihHari(hari, u); if (d <= 7) ultah.push({ p: p, u: u, d: d }); }
      });
      paspor.sort(function (a, b) { return a.inf.mendatang.tanggal < b.inf.mendatang.tanggal ? -1 : 1; });
      ultah.sort(function (a, b) { return a.d - b.d; });
      var cek = 0; DB.t.PerluDicek.forEach(function (c) { if (c.status === 'TERBUKA') cek++; });
      var grup = Array.from(DB.t.Grup.values()).filter(function (g) { return g.arsip !== 'YA'; });
      var tahunIni = grup.filter(function (g) { return g.tahun === th; });
      var datang = grup.filter(function (g) { return g.tanggal >= hari; }).sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : 1; });
      var aktifGrup = grup.filter(function (g) { return g.tanggal >= B.tambahHari(hari, -30); }).sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : 1; });
      var dir = Sesi.dir();
      var kpi = [['Total jamaah', aktif.toLocaleString('id-ID'), lengkap.toLocaleString('id-ID') + ' data lengkap' + (wafat ? ' · ' + wafat.toLocaleString('id-ID') + ' wafat (terpisah)' : '')], ['Grup tahun ' + th, tahunIni.length, datang.length + ' akan berangkat'],
        ['Alumni', alumni.toLocaleString('id-ID'), 'Berangkat bersama IBAD TOUR'], ['Perlu dicek', cek, 'Temuan data terbuka']];
      ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Ringkasan</h1><p>Pantauan jamaah, keberangkatan terdekat, dan kelengkapan berkas. Diperbarui ' + e(U.waktu(new Date(Date.now() + 7 * 3600e3).toISOString().replace('T', ' ').slice(0, 16))) + '.</p></div>' +
        '<div class="aksi"><button type="button" class="btn" data-a="cetak">' + ikon('printer') + 'Cetak / PDF</button><button type="button" class="btn" data-a="excel">' + ikon('download') + 'Unduh Excel</button></div></div>' +
        '<div class="grid g4 kpi-baris">' + kpi.map(function (k, i) { return '<div class="kpi' + (i ? ' masuk-' + Math.min(4, i + 1) : ' masuk') + '"><small>' + e(k[0]) + '</small><b class="angka">' + e(k[1]) + '</b><span>' + e(k[2]) + '</span></div>'; }).join('') + '</div>' +
        kpiLayanan(hari) +
        '<h2 style="margin:26px 0 12px">Keberangkatan terdekat</h2><div class="grid g3">' + (datang.slice(0, 3).map(function (g, i) {
          var k = kelengkapanGrup(g);
          return '<a class="kartu-grup' + (i === 0 ? ' gelap' : '') + '" href="#/grup/' + e(g.id) + '" style="margin:0">' + (i === 0 ? '<span class="label-emas">Terdekat · ' + B.selisihHari(hari, g.tanggal) + ' hari lagi</span>' : '<span class="redup teks-kecil">' + B.selisihHari(hari, g.tanggal) + ' hari lagi</span>') +
            '<h3>' + e(g.nama) + '</h3><div class="redup teks-kecil">' + e(B.fmtTanggal(g.tanggal, 'pendek')) + ' · ' + k.jamaah + ' jamaah</div><div class="baris-bawah"><span>Berkas lengkap ' + k.lengkap + ' dari ' + k.total + '</span><b>' + k.persen + '%</b></div>' + U.bilah(k.persen, i === 0 ? 'gelap' : '') + '</a>';
        }).join('') || '<div class="ki">' + U.kosong('plane-takeoff', 'Belum ada keberangkatan terjadwal') + '</div>') + '</div>' +
        '<div class="grid g2" style="margin-top:20px"><div class="ki"><div class="ki-kepala">' + ikon('triangle-alert') + '<h3>Peringatan paspor</h3>' + (paspor.length ? '<span class="status kurang">' + paspor.length + '</span>' : '') + '</div>' +
        (paspor.length ? paspor.slice(0, 8).map(function (x) { return '<a class="orang-mini" href="#/jamaah/' + e(x.p.id) + '">' + U.avatar(x.p, 'kecil') + '<span class="tumbuh"><b>' + e(U.nm(x.p)) + '</b><small>' + e(x.inf.mendatang.g.nama) + ' · habis ' + e(U.tgl(x.p.pasporHabis)) + '</small></span><span class="status kurang">' + (x.inf.paspor.tingkat === 'habis' ? 'Habis' : '< ' + t.batasPaspor + ' bln') + '</span></a>'; }).join('') + (paspor.length > 8 ? '<a class="btn kecil" href="#/jamaah?saring=1">Lihat semua</a>' : '') : '<p class="redup">Tidak ada paspor bermasalah untuk keberangkatan mendatang.</p>') + '</div>' +
        '<div class="ki"><div class="ki-kepala">' + ikon('cake') + '<h3>Ulang tahun 7 hari ke depan</h3><a class="btn kecil" href="#/ultah">Kalender</a></div>' +
        (ultah.length ? ultah.slice(0, 8).map(function (x) { return '<div class="orang-mini">' + U.avatar(x.p, 'kecil') + '<a class="tumbuh" href="#/jamaah/' + e(x.p.id) + '" style="color:inherit"><b>' + e(x.p.nama) + '</b><small>' + (x.d === 0 ? 'Hari ini' : e(B.fmtTanggal(x.u, 'pendek'))) + ' · ' + B.usia(x.p.tglLahir, x.u) + ' tahun</small></a>' + (B.hpValid(x.p.hp) ? '<button type="button" class="ikon-aksi emas" data-a="ucap" data-id="' + e(x.p.id) + '" data-u="' + x.u + '" aria-label="Kirim ucapan">' + ikon('message-circle', 'kecil') + '</button>' : '') + '</div>'; }).join('') : '<p class="redup">Tidak ada yang berulang tahun dalam 7 hari ke depan.</p>') + '</div></div>' +
        '<div class="grid g2" style="margin-top:20px"><div class="ki"><div class="ki-kepala">' + ikon('list-checks') + '<h3>Kelengkapan grup</h3></div>' +
        (aktifGrup.length ? aktifGrup.slice(0, 8).map(function (g) { var k = kelengkapanGrup(g); return '<a href="#/grup/' + e(g.id) + '" style="display:block;color:inherit;margin-bottom:12px"><div class="baris renggang teks-kecil"><span><b>' + e(g.nama) + '</b> · ' + e(B.fmtTanggal(g.tanggal, 'pendek')) + '</span><b>' + k.persen + '%</b></div>' + U.bilah(k.persen, k.persen === 100 ? 'ok' : '') + '</a>'; }).join('') : '<p class="redup">Belum ada grup aktif.</p>') + '</div>' +
        '<div class="ki"><div class="ki-kepala">' + ikon('folder') + '<h3>Folder dokumentasi grup</h3></div>' +
        (grup.filter(function (g) { return g.linkOneDrive; }).slice(0, 8).map(function (g) { return '<a class="orang-mini" target="_blank" rel="noopener" href="' + e(g.linkOneDrive) + '"><span class="av kecil emas">' + ikon('folder', 'kecil') + '</span><span class="tumbuh"><b>' + e(g.nama) + '</b><small>OneDrive · ' + e(B.fmtTanggal(g.tanggal, 'pendek')) + '</small></span>' + ikon('external-link', 'kecil') + '</a>'; }).join('') || '<p class="redup">Belum ada tautan OneDrive di grup.</p>') + '</div></div>' +
        '<div class="ki" style="margin-top:20px"><div class="ki-kepala">' + ikon('file-up') + '<h3>Berkas terakhir diunggah</h3></div><div data-terbaru>' + MR.UI.kerangka('tabel') + '</div></div>';
      Foto.isi(ctx.el);
      ctx.aksi({
        cetak: function () { W.print(); },
        excel: function () { eksporRingkasan(grup, paspor); },
        ucap: function (b) { var p = DB.t.Profil.get(b.dataset.id); if (p) Pesan.ultah(p, b.dataset.u); }
      });
      ctx.nanti(function () {
        var w = ctx.el.querySelector('[data-terbaru]');
        API.Q('berkas.terbaru', {}, { umur: 60000, saatBerubah: function (d) { if (w.isConnected) gambarTerbaru(w, d); } }).then(function (d) { if (w.isConnected) gambarTerbaru(w, d); }).catch(function (er) { if (w.isConnected) w.innerHTML = '<p class="redup">' + e(er.message) + '</p>'; });
        ctx.el.querySelectorAll('.bilah i').forEach(function (i) { var s = i.style.transform; i.style.transform = 'scaleX(0)'; requestAnimationFrame(function () { requestAnimationFrame(function () { i.style.transform = s; }); }); });
      });
    }
  });
  /* angka Rilis 4–6: anggota, follow up bulan ini vs target, poin, majelis */
  function kpiLayanan(hari) {
    var bulan = hari.slice(0, 7), n = { m: 0, t: 0, baru: 0 }, L = Data.L(), poin = 0, pemegang = 0, agenda = 0, hadir = 0;
    DB.t.Anggota.forEach(function (a) { if (a.status !== 'AKTIF') return; if (a.jenis === 'TRAVELPRENEUR') n.t++; else n.m++; if (String(a.tanggalAktif).slice(0, 7) === bulan) n.baru++; });
    L.poin.forEach(function (o) { poin += o.aktif; if (o.aktif) pemegang++; });
    DB.t.Agenda.forEach(function (a) { if (a.status !== 'BATAL' && a.tanggal.slice(0, 7) === bulan) agenda++; });
    DB.t.Kehadiran.forEach(function (k) { if (k.status === 'SAH' && String(k.waktu).slice(0, 7) === bulan) hadir++; });
    var k = W.Layanan ? Layanan.kinerja('', bulan) : { dihubungi: 0, aktif: 0 }, tg = { dihubungi: 0, aktif: 0 };
    DB.t.Pengguna.forEach(function (u) { if (u.peran === 'RM' && u.aktif === 'YA' && W.Layanan) { var x = Layanan.targetUser(u.username); tg.dihubungi += x.dihubungi; tg.aktif += x.aktif; } });
    var pj = L.pjMenunggu.length, nm = B.BULAN[+bulan.slice(5) - 1];
    var kartu = [
      ['#/anggota/membership', 'id-card', 'Anggota Shahib', U.angka(n.m + n.t), n.m + ' Membership · ' + n.t + ' Travelpreneur' + (n.baru ? ' · ' + n.baru + ' baru' : '')],
      ['#/followup', 'phone-call', 'Follow up ' + nm, U.angka(k.dihubungi) + (tg.dihubungi ? '<small> / ' + tg.dihubungi + '</small>' : ''), 'Dihubungi · ' + k.aktif + (tg.aktif ? ' dari target ' + tg.aktif : '') + ' aktif'],
      ['#/poin', 'award', 'Poin loyalitas', U.angka(poin), pemegang + ' anggota memiliki poin aktif'],
      ['#/majelis', 'calendar-check', 'Majelis ' + nm, U.angka(hadir), agenda + ' agenda · kehadiran sah' + (pj && Sesi.op() ? ' · ' + pj + ' pengajuan menunggu' : '')]
    ];
    return '<div class="grid g4 kpi-baris" style="margin-top:16px">' + kartu.map(function (x) { return '<a class="kpi kpi-tautan" href="' + x[0] + '"><small>' + ikon(x[1], 'kecil') + ' ' + e(x[2]) + '</small><b class="angka">' + x[3] + '</b><span>' + e(x[4]) + '</span></a>'; }).join('') + '</div>';
  }
  function gambarTerbaru(w, d) {
    if (!d.length) { w.innerHTML = '<p class="redup">Belum ada berkas.</p>'; return; }
    w.innerHTML = '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Jenis</th><th>Nama berkas</th><th>Waktu</th><th>Pengunggah</th></tr></thead><tbody>' + d.map(function (b) {
      var href = b.pemilik === 'GRUP' ? '#/grup/' + b.pemilikId : '#/jamaah/' + b.pemilikId;
      return '<tr><td data-l="Jenis"><span class="chip isi">' + e(B.BERKAS_PROFIL[b.jenis] || B.BERKAS_GRUP[b.jenis] || b.jenis) + '</span></td><td class="utama-m" data-l="Berkas"><a class="tautan" href="' + href + '">' + e(b.nama) + '</a></td><td data-l="Waktu">' + e(U.waktu(b.dibuat)) + '</td><td data-l="Oleh">' + e((DB.t.Pengguna.get(b.oleh) || {}).nama || b.oleh) + '</td></tr>';
    }).join('') + '</tbody></table></div>';
  }
  function eksporRingkasan(grup, paspor) {
    U.muatXlsx().then(function (X) {
      var wb = X.utils.book_new();
      var g = grup.sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; }).map(function (x) { var k = kelengkapanGrup(x); return { Grup: x.nama, 'Tanggal berangkat': x.tanggal, 'Tanggal pulang': x.tanggalPulang, Peserta: k.total, Jamaah: k.jamaah, 'Berkas lengkap': k.lengkap, 'Persen lengkap': k.persen, Maskapai: x.maskapai, Hotel: x.hotel, 'Arsip dokumen': B.berkasAda(x).length + '/' + Object.keys(B.BERKAS_GRUP).length }; });
      X.utils.book_append_sheet(wb, X.utils.json_to_sheet(g), 'Grup');
      X.utils.book_append_sheet(wb, X.utils.json_to_sheet(paspor.map(function (x) { return { ID: x.p.id, Nama: x.p.nama, Paspor: x.p.paspor, 'Berlaku hingga': x.p.pasporHabis, Grup: x.inf.mendatang.g.nama, Berangkat: x.inf.mendatang.tanggal, Masalah: x.inf.paspor.pesan }; })), 'Peringatan paspor');
      X.writeFile(wb, 'Ringkasan IBAD TOUR ' + B.hariIni() + '.xlsx', { compression: true });
    }).catch(function (er) { MR.UI.galat(er); });
  }

  /* ================= Ulang Tahun ================= */
  /* riwayat kiriman otomatis lewat Fonnte: terkirim, gagal, dilewati, kirim ulang */
  var ST_WA = { ANTRI: ['Menunggu', 'cek'], TERKIRIM: ['Terkirim', 'lengkap'], GAGAL: ['Gagal', 'kurang'], LEWATI: ['Dilewati', 'netral'] }, saringWa = '';
  function ultahOtomatis(w) {
    if (!w) return; var a = Data.pengaturanJson('ultahWa', {}) || {}, op = Sesi.op();
    var kepala = '<div class="ki" style="margin-top:16px"><div class="ki-kepala">' + ikon('send') + '<h3>Kiriman otomatis</h3>' + (op ? '<a class="btn kecil" style="margin-left:auto" href="#/pengaturan/ultahwa">' + ikon('settings', 'kecil') + 'Atur</a>' : '') + '</div>';
    function muat() {
      API.panggil('wa.riwayat', { jenis: 'ULTAH', status: saringWa }, { diam: true }).then(function (d) {
        if (!w.isConnected) return; var n = d.jumlah, ada = n.ANTRI + n.TERKIRIM + n.GAGAL + n.LEWATI;
        w.innerHTML = kepala + '<p class="redup teks-kecil">' + (a.aktif ? 'Menyala. Dikirim setiap hari sekitar pukul ' + ('0' + (a.jam || 8)).slice(-2) + '.00.' : 'Sedang mati. Ucapan dikirim manual lewat tombol WhatsApp.') + '</p>' + (ada ?
          Bar.html('status-ultah-wa', 'pil-saring', [['', 'Semua', ada]].concat(Object.keys(ST_WA).map(function (k) { return [k, ST_WA[k][0], n[k]]; })).map(function (x) { return '<button type="button" data-w="saring" data-v="' + x[0] + '" class="' + (saringWa === x[0] ? 'aktif' : '') + '">' + x[1] + ' <b class="angka">' + x[2] + '</b></button>'; }).join(''), { gaya: 'margin:10px 0' }) +
          (d.baris.length ? '<ul class="daftar-wa">' + d.baris.map(function (x) { var s = ST_WA[x.status] || [x.status, 'netral']; return '<li><span class="tumbuh"><b>' + e(U.nm(DB.t.Profil.get(String(x.refId || '').split('|')[1])) || x.nama) + '</b><small>' + e(U.waktu(x.dikirim || x.dibuat)) + (x.tujuan ? ' · ' + e(x.tujuan) : '') + (x.status !== 'TERKIRIM' && x.respon ? ' · ' + e(x.respon) : '') + '</small></span><span class="status ' + s[1] + '">' + s[0] + '</span>' + (op && (x.status === 'GAGAL' || x.status === 'LEWATI') ? '<button type="button" class="btn kecil" data-w="ulang" data-id="' + e(x.id) + '">Kirim ulang</button>' : '') + '</li>'; }).join('') + '</ul>' : '<p class="redup">Tidak ada.</p>') : '') + '</div>';
      }).catch(function () { });
    }
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-w]'); if (!b) return;
      if (b.dataset.w === 'saring') { saringWa = b.dataset.v; muat(); }
      else MR.UI.kerja(b, function () { return API.panggil('wa.ulang', { id: b.dataset.id }); }).then(function () { MR.UI.toast('Masuk antrean kirim.', 'ok'); muat(); }).catch(function () { });
    };
    muat();
  }
  MR.Router.daftar('ultah', {
    judul: 'Ulang Tahun',
    render: function (ctx) {
      var t = Data.T(), hari = t.hari, st = ctx.st;
      st.bulan = st.bulan || hari.slice(0, 7); st.pilih = st.pilih || hari; st.lb = st.lb || '';
      var y = +st.bulan.slice(0, 4), m = +st.bulan.slice(5, 7);
      var u = Sesi.pengguna.username, terkirim = {}; DB.t.TugasSelesai.forEach(function (x) { if (x.user === u || x.user === 'otomatis') terkirim[String(x.kunci).replace(/\|[^|]*$/, '')] = x.user === 'otomatis' ? 2 : 1; });
      var per = {}, thIni = +hari.slice(0, 4), tahunUltah = [y, thIni, thIni + 1].filter(function (v, i, a) { return a.indexOf(v) === i; });
      DB.t.Profil.forEach(function (p) {
        if (p.arsip === 'YA' || p.wafat || !p.tglLahir) return;
        var inf = t.info.get(p.id); if (st.lb && (!inf || inf.label.indexOf(st.lb) < 0)) return;
        tahunUltah.forEach(function (th) { var tg = B.tglUltah(p.tglLahir, th); (per[tg] = per[tg] || []).push(p); });
      });
      var awal = new Date(Date.UTC(y, m - 1, 1)), mulaiDow = awal.getUTCDay(), jHari = new Date(Date.UTC(y, m, 0)).getUTCDate();
      var sel = [];
      for (var i = 0; i < mulaiDow; i++) sel.push('<span></span>');
      for (var d = 1; d <= jHari; d++) {
        var iso = B.iso(y, m, d), n = (per[iso] || []).length;
        sel.push('<button type="button" data-a="tgl" data-v="' + iso + '" class="' + (iso === hari ? 'ini ' : '') + (iso === st.pilih ? 'pilih' : '') + '" aria-label="' + d + ' ' + B.BULAN[m - 1] + (n ? ', ' + n + ' ulang tahun' : '') + '">' + d + (n ? '<i>' + n + '</i>' : '') + '</button>');
      }
      var mode = st.mode || 'tanggal', daftar;
      if (mode === 'pekan') { daftar = []; for (var k = 0; k <= 7; k++) { var tg = B.tambahHari(hari, k); (per[tg] || []).forEach(function (p) { daftar.push({ p: p, tg: tg }); }); } }
      else if (mode === 'bulan') { daftar = []; Object.keys(per).sort().forEach(function (tg) { if (tg.slice(0, 7) === st.bulan) per[tg].forEach(function (p) { daftar.push({ p: p, tg: tg }); }); }); }
      else daftar = (per[st.pilih] || []).map(function (p) { return { p: p, tg: st.pilih }; });
      var judulKanan = mode === 'pekan' ? '7 hari ke depan' : mode === 'bulan' ? B.BULAN[m - 1] + ' ' + y : B.fmtTanggal(st.pilih) + (st.pilih === hari ? ' · Hari ini' : '');
      var opsiEmail = Sesi.op() ? '<label class="baris" style="margin-top:14px"><span class="saklar"><input type="checkbox" data-email' + (Data.pengaturan('emailUltahAktif') === 'YA' ? ' checked' : '') + '><i></i></span><span class="teks-kecil">Ringkasan email harian ke ' + e(Data.pengaturan('emailKantor') || 'email kantor') + '</span></label>' : '';
      ctx.el.innerHTML = '<div class="ruang"><section class="panel" style="padding:20px"><div class="baris renggang"><div><h2>' + B.BULAN[m - 1] + ' ' + y + '</h2><small class="redup">Kalender ulang tahun jamaah</small></div><div class="baris">' +
        '<button type="button" class="tb-ikon" data-a="geser" data-v="-1" aria-label="Bulan sebelumnya">' + ikon('chevron-left', 'kecil') + '</button><button type="button" class="tb-ikon" data-a="geser" data-v="1" aria-label="Bulan berikutnya">' + ikon('chevron-right', 'kecil') + '</button></div></div>' +
        '<div class="kalender" style="margin-top:14px">' + ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map(function (h) { return '<span class="hd">' + h + '</span>'; }).join('') + sel.join('') + '</div>' +
        '<div class="baris bungkus" style="margin-top:16px"><select class="inp" data-lb style="height:36px;width:auto"><option value="">Semua label</option>' + ['ALUMNI', 'TAKLIM', 'TABURAH', 'DP', 'AGEN'].map(function (l) { return '<option' + (st.lb === l ? ' selected' : '') + '>' + l + '</option>'; }).join('') + '</select>' +
        '<button type="button" class="btn kecil" data-a="hariini">Hari ini</button></div>' + opsiEmail + '</section>' +
        '<section class="panel panel-rincian"><div class="baris renggang bungkus"><div><h1>' + e(judulKanan) + '</h1><p class="redup">' + daftar.length + ' orang berulang tahun. Kirimkan doa terbaik dan ucapan hangat.</p></div>' +
        Bar.html('rentang-ultah', 'seg', [['tanggal', 'Tanggal'], ['pekan', '7 hari'], ['bulan', 'Bulan ini']].map(function (x) { return '<button type="button" data-a="mode" data-v="' + x[0] + '" class="' + (mode === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join(''), { atr: 'role="group" aria-label="Rentang"' }) + '</div>' +
        '<div style="margin-top:16px">' + (daftar.length ? daftar.map(function (x) {
          var inf = t.info.get(x.p.id) || { label: [] }, sudah = terkirim['ultah|' + x.p.id + '|' + x.tg];
          return '<div class="ki" style="margin-bottom:10px;padding:14px 16px"><div class="baris bungkus">' + U.avatar(x.p, 'sedang') + '<a class="tumbuh" href="#/jamaah/' + e(x.p.id) + '" style="color:inherit;min-width:160px"><b>' + e(x.p.nama) + '</b> <span class="redup">· ' + B.usia(x.p.tglLahir, x.tg) + ' tahun</span><div class="baris bungkus" style="margin-top:4px">' + U.chips(inf.label) + (mode !== 'tanggal' ? '<span class="chip waktu">' + e(B.fmtTanggal(x.tg, 'pendek')) + '</span>' : '') + '</div></a>' +
            (sudah ? '<span class="status lengkap">' + (sudah === 2 ? 'Terkirim otomatis' : 'Ucapan terkirim') + '</span>' : B.hpValid(x.p.hp) ? '<button type="button" class="btn primer" data-a="ucap" data-id="' + e(x.p.id) + '" data-u="' + x.tg + '">' + ikon('message-circle') + 'Kirim ucapan WhatsApp</button>' : '<span class="status netral">Nomor HP belum ada</span>') + '</div></div>';
        }).join('') : U.kosong('cake', 'Tidak ada ulang tahun', 'Pilih tanggal lain di kalender.')) + '</div>' +
        (daftar.length ? '<div class="ki" style="margin-top:16px"><div class="ki-kepala">' + ikon('message-circle') + '<h3>Pratinjau pesan</h3><small class="redup">Untuk ' + e(B.sapaan(daftar[0].p) + ' ' + B.judul(daftar[0].p.nama)) + '</small></div><div class="wa-pratinjau">' + e(B.isiTemplate(Data.pengaturan('ucapanUltah'), { sapaan: B.sapaan(daftar[0].p), nama: B.judul(daftar[0].p.nama), usia: B.usia(daftar[0].p.tglLahir, daftar[0].tg) })) + '</div>' + (Sesi.op() ? '<a class="btn kecil" style="margin-top:10px" href="#/pengaturan/pesan">' + ikon('pencil', 'kecil') + 'Ubah teks ucapan</a>' : '') + '</div>' : '') + '<div data-otomatis></div></section></div>';
      Foto.isi(ctx.el);
      ctx.nanti(function () { if (!Sesi.rm()) ultahOtomatis(ctx.el.querySelector('[data-otomatis]')); });
      ctx.aksi({
        tgl: function (b) { st.pilih = b.dataset.v; st.mode = 'tanggal'; MR.Router.segarkanDiam(); },
        geser: function (b) { var nb = m + (+b.dataset.v), ny = y; if (nb < 1) { nb = 12; ny--; } if (nb > 12) { nb = 1; ny++; } st.bulan = ny + '-' + (nb < 10 ? '0' : '') + nb; MR.Router.segarkanDiam(); },
        hariini: function () { st.bulan = hari.slice(0, 7); st.pilih = hari; st.mode = 'tanggal'; MR.Router.segarkanDiam(); },
        mode: function (b) { st.mode = b.dataset.v; MR.Router.segarkanDiam(); },
        ucap: function (b) { var p = DB.t.Profil.get(b.dataset.id); if (p) Pesan.ultah(p, b.dataset.u); }
      });
      ctx.on('change', '[data-lb]', function (el) { st.lb = el.value; MR.Router.segarkanDiam(); });
      ctx.on('change', '[data-email]', function (el) {
        var ya = el.checked;
        if (ya && !Data.pengaturan('emailKantor')) { el.checked = false; MR.UI.toast('Isi email kantor di Pengaturan → Pesan & ulang tahun.', 'warn'); return; }
        T('pengaturan.simpan', { data: { emailUltahAktif: ya ? 'YA' : 'TIDAK' } }).then(function () { MR.UI.toast(ya ? 'Ringkasan email harian dinyalakan (pukul 06.00 WIB).' : 'Ringkasan email harian dimatikan.', 'ok'); }).catch(function (er) { el.checked = !ya; MR.UI.galat(er); });
      });
    }
  });

  /* ================= Kinerja Tim (Direktur & Operational) ================= */
  function periodeKinerja(st) {
    var hari = B.hariIni(), ym = hari.slice(0, 7), akhir = function (y) { var d = new Date(+y.slice(0, 4), +y.slice(5, 7), 0); return y + '-' + ('0' + d.getDate()).slice(-2); };
    if (st.per === 'lalu') { var l = B.tambahBulan(ym + '-01', -1).slice(0, 7); return { dari: l + '-01', sampai: akhir(l) }; }
    if (st.per === 'rentang' && st.dari && st.sampai) return { dari: st.dari, sampai: st.sampai };
    return { dari: ym + '-01', sampai: akhir(ym) };
  }
  function fmtJam(j) { return j < 1 ? 'kurang dari 1 jam' : j < 24 ? String(Math.round(j * 10) / 10).replace('.', ',') + ' jam' : String(Math.round(j / 24 * 10) / 10).replace('.', ',') + ' hari'; }
  function grafikBatang(judul, data, kunci, satuan) {
    var maks = Math.max.apply(null, data.map(function (x) { return x[kunci]; }).concat([0]));
    if (!maks) return '<div class="ki"><div class="ki-kepala"><h3>' + e(judul) + '</h3></div><div class="gb-kosong">' + ikon('chart-column', 'kecil') + 'Belum ada data dalam 6 bulan terakhir.</div></div>';
    return '<div class="ki"><div class="ki-kepala"><h3>' + e(judul) + '</h3><span class="redup teks-kecil">tertinggi ' + maks + ' ' + e(satuan) + '</span></div>' +
      '<div class="grafik-batang" role="img" aria-label="' + e(judul + ': ' + data.map(function (x) { return B.BULAN[+x.bulan.slice(5) - 1] + ' ' + x[kunci]; }).join(', ')) + '">' +
      data.map(function (x, i) {
        var nm = B.BULAN[+x.bulan.slice(5) - 1], terakhir = i === data.length - 1;
        return '<div class="gb-kolom" tabindex="0" data-tip="' + e(nm + ' ' + x.bulan.slice(0, 4) + ': ' + x[kunci] + ' ' + satuan) + '">' +
          '<span class="gb-ruang">' + (terakhir ? '<span class="gb-nilai" style="bottom:calc(' + (x[kunci] / maks * 100).toFixed(1) + '% + 4px)">' + x[kunci] + '</span>' : '') + '<i style="transform:scaleY(' + (x[kunci] / maks).toFixed(3) + ')"></i></span><small>' + e(nm.slice(0, 3)) + '</small></div>';
      }).join('') + '</div></div>';
  }
  function excelKinerja(d) {
    var per = B.fmtTanggal(d.dari) + ' – ' + B.fmtTanggal(d.sampai), sub = 'IBAD TOUR · ' + per;
    var blob = XlsxTulis.buat({ lembar: [
      { sheet: 'Relationship Manager', judul: ['Kinerja Relationship Manager', sub], kolom: [['Peringkat', 10, 'angka'], ['Nama', 26], ['Dihubungi', 12, 'angka'], ['Target dihubungi', 14, 'angka'], ['Interaksi', 12, 'angka'], ['Bersedia', 12, 'angka'], ['Menolak/menunda', 15, 'angka'], ['Diajukan', 12, 'angka'], ['Menjadi anggota', 15, 'angka'], ['Target anggota', 14, 'angka'], ['Konversi (%)', 12, 'angka'], ['Terakhir masuk', 18]].map(function (k) { return { judul: k[0], lebar: k[1], jenis: k[2] || 'teks' }; }),
        baris: d.rm.map(function (r, i) { return [i + 1, r.nama, r.dihubungi, r.target ? r.target.dihubungi : '', r.interaksi, r.bersedia, r.menolak, r.diajukan, r.aktif, r.target ? r.target.aktif : '', r.konversi, r.terakhirMasuk]; }) },
      { sheet: 'Operational', judul: ['Kinerja Operational', sub], kolom: [['Nama', 26], ['Jamaah baru', 12, 'angka'], ['Data diperbarui', 14, 'angka'], ['Berkas', 10, 'angka'], ['Verifikasi', 11, 'angka'], ['Rata-rata verifikasi (jam)', 16, 'angka'], ['Setoran (transaksi)', 14, 'angka'], ['Setoran (Rp)', 16, 'angka'], ['Perlu Dicek selesai', 15, 'angka'], ['Aktivasi anggota', 14, 'angka'], ['Absensi majelis', 14, 'angka'], ['Total aktivitas', 14, 'angka'], ['Terakhir masuk', 18]].map(function (k) { return { judul: k[0], lebar: k[1], jenis: k[2] || 'teks' }; }),
        baris: d.op.map(function (o) { return [o.nama, o.jamaahBaru, o.dataDiubah, o.berkas, o.verifikasi, o.rataVerifikasiJam == null ? '' : o.rataVerifikasiJam, o.setoran, o.setoranNominal, o.cekSelesai, o.aktivasi, o.absensi, o.aktivitas, o.terakhirMasuk]; }) },
      { sheet: 'Tren 6 bulan', judul: ['Tren follow up 6 bulan', 'IBAD TOUR · sampai ' + B.fmtTanggal(d.sampai)], kolom: [{ judul: 'Bulan', lebar: 16 }, { judul: 'Jamaah dihubungi', lebar: 16, jenis: 'angka' }, { judul: 'Menjadi anggota', lebar: 16, jenis: 'angka' }],
        baris: d.tren.map(function (x) { return [B.BULAN[+x.bulan.slice(5) - 1] + ' ' + x.bulan.slice(0, 4), x.dihubungi, x.aktif]; }) }
    ] });
    U.unduh(blob, 'KINERJA TIM ' + d.dari + ' sd ' + d.sampai + '.xlsx');
  }
  MR.Router.daftar('kinerja', {
    judul: 'Kinerja Tim', kerangka: 'tabel',
    render: function (ctx) {
      var st = ctx.st; st.per = st.per || 'ini';
      var pr = periodeKinerja(st);
      return API.Q('kinerja.tim', pr, { umur: 60000, saatBerubah: function () { MR.Router.segarkanDiam(); } }).then(function (d) {
        if (ctx.basi()) return;
        var jml = function (arr, k) { return arr.reduce(function (s, x) { return s + (+x[k] || 0); }, 0); };
        var tDh = d.nBulan ? d.rm.reduce(function (s, r) { return s + (r.target ? r.target.dihubungi : 0); }, 0) : 0, tAk = d.nBulan ? d.rm.reduce(function (s, r) { return s + (r.target ? r.target.aktif : 0); }, 0) : 0;
        var dh = jml(d.rm, 'dihubungi'), ak = jml(d.rm, 'aktif'), vr = jml(d.op, 'verifikasi'), jamArr = d.op.filter(function (o) { return o.rataVerifikasiJam != null; });
        var rataJam = jamArr.length ? Math.round(jamArr.reduce(function (s, o) { return s + o.rataVerifikasiJam; }, 0) / jamArr.length * 10) / 10 : null;
        var kpi = [['Jamaah dihubungi', U.angka(dh), tDh ? 'Target ' + U.angka(tDh) + ' · ' + Math.round(dh / tDh * 100) + '%' : 'Oleh semua Relationship Manager'],
          ['Menjadi anggota', U.angka(ak), tAk ? 'Target ' + U.angka(tAk) + ' · ' + Math.round(ak / tAk * 100) + '%' : (dh ? 'Konversi ' + Math.round(ak / dh * 100) + '%' : 'Lewat follow up')],
          ['Verifikasi diproses', U.angka(vr), rataJam != null ? 'Rata-rata ' + fmtJam(rataJam) + ' sejak diajukan' : 'Oleh Operational'],
          ['Setoran dicatat', U.angka(jml(d.op, 'setoran')), U.rupiah(jml(d.op, 'setoranNominal'))]];
        var ukur = function (n, tg) { return '<span class="ukur-sel"><b class="angka">' + n + '</b>' + (tg ? '<small>/ ' + tg + '</small>' + U.bilah(Math.min(100, Math.round(n / tg * 100)), n >= tg ? 'ok' : '') : '') + '</span>'; };
        var mini = function (tr) { var m = Math.max.apply(null, tr.map(function (x) { return x.dihubungi; }).concat([1])); return '<span class="tren-mini" title="Dihubungi 6 bulan: ' + tr.map(function (x) { return x.dihubungi; }).join(', ') + '" aria-label="Dihubungi 6 bulan terakhir: ' + tr.map(function (x) { return x.dihubungi; }).join(', ') + '">' + tr.map(function (x) { return '<i style="transform:scaleY(' + Math.max(0.06, x.dihubungi / m).toFixed(3) + ')"></i>'; }).join('') + '</span>'; };
        var masuk = function (w) { return w ? 'Masuk ' + U.waktu(w) : 'Belum pernah masuk'; };
        ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Kinerja Tim</h1><p>Relationship Manager dan Operational · ' + e(B.fmtTanggal(d.dari, 'pendek')) + ' – ' + e(B.fmtTanggal(d.sampai, 'pendek')) + '</p></div>' +
          '<div class="aksi">' + Bar.html('periode-kinerja', 'seg', [['ini', 'Bulan ini'], ['lalu', 'Bulan lalu'], ['rentang', 'Rentang']].map(function (x) { return '<button type="button" role="tab" data-a="per" data-v="' + x[0] + '" class="' + (st.per === x[0] ? 'aktif' : '') + '" aria-selected="' + (st.per === x[0]) + '">' + x[1] + '</button>'; }).join(''), { atr: 'role="tablist" aria-label="Periode"' }) +
          '<button type="button" class="btn" data-a="excel">' + ikon('download') + 'Unduh Excel</button></div></div>' +
          (st.per === 'rentang' ? '<form class="ki saring-periode" data-rentang><div class="fld"><label for="kp-dari">Dari</label><input class="inp" type="date" id="kp-dari" name="dari" value="' + e(d.dari) + '" required></div><div class="fld"><label for="kp-sampai">Sampai</label><input class="inp" type="date" id="kp-sampai" name="sampai" value="' + e(d.sampai) + '" required></div><button type="submit" class="btn primer">Terapkan</button><span class="redup teks-kecil">Maksimal satu tahun. Target tampil bila periode berupa bulan penuh.</span></form>' : '') +
          '<div class="grid g4 kpi-baris">' + kpi.map(function (k, i) { return '<div class="kpi' + (i ? ' masuk-' + Math.min(4, i + 1) : ' masuk') + '"><small>' + e(k[0]) + '</small><b class="angka">' + e(k[1]) + '</b><span>' + e(k[2]) + '</span></div>'; }).join('') + '</div>' +
          '<section class="panel panel-kinerja"><div class="panel-kepala"><h2>Relationship Manager</h2><span class="redup teks-kecil">Diurutkan menurut jamaah yang menjadi anggota</span></div>' +
          (d.rm.length ? '<div class="tabel-wadah"><table class="tabel responsif tabel-kinerja"><thead><tr><th class="c">#</th><th>Nama</th><th>Dihubungi</th><th class="c k-interaksi" title="Jumlah catatan follow up">Interaksi</th><th class="c">Bersedia</th><th class="c k-menunda" title="Menolak atau menunda">Menunda</th><th class="c">Diajukan</th><th>Anggota</th><th class="c">Konversi</th><th class="k-tren" title="Jamaah dihubungi 6 bulan terakhir">Tren</th></tr></thead><tbody>' +
            d.rm.map(function (r, i) {
              return '<tr><td class="c peringkat-sel" data-l="Peringkat"><span class="peringkat-no' + (i < 3 && r.aktif + r.dihubungi ? ' atas' : '') + '">' + (i + 1) + '</span></td><td class="utama-m" data-l="RM"><b>' + e(r.nama) + '</b>' + (r.aktifAkun ? '' : ' <span class="chip redup">nonaktif</span>') + '<small class="redup sel-kecil">' + e(masuk(r.terakhirMasuk)) + '</small></td>' +
                '<td data-l="Dihubungi">' + ukur(r.dihubungi, r.target && r.target.dihubungi) + '</td><td class="c angka k-interaksi" data-l="Interaksi">' + r.interaksi + '</td><td class="c angka" data-l="Bersedia">' + r.bersedia + '</td><td class="c angka k-menunda" data-l="Menolak/menunda">' + r.menolak + '</td><td class="c angka" data-l="Diajukan">' + r.diajukan + '</td>' +
                '<td data-l="Menjadi anggota">' + ukur(r.aktif, r.target && r.target.aktif) + '</td><td class="c angka" data-l="Konversi">' + r.konversi + '%</td><td class="k-tren" data-l="Tren 6 bulan">' + mini(r.tren) + '</td></tr>';
            }).join('') + '</tbody></table></div>' : U.kosong('users', 'Belum ada akun Relationship Manager', 'Tambahkan di Pengaturan → Pengguna & peran.')) + '</section>' +
          '<div class="grid g2" style="margin-top:16px">' + grafikBatang('Jamaah dihubungi per bulan', d.tren, 'dihubungi', 'jamaah') + grafikBatang('Menjadi anggota per bulan', d.tren, 'aktif', 'anggota') + '</div>' +
          '<details class="lihat-angka"><summary>Lihat angka tren 6 bulan</summary><div class="tabel-wadah"><table class="tabel"><thead><tr><th>Bulan</th><th class="c">Dihubungi</th><th class="c">Menjadi anggota</th></tr></thead><tbody>' + d.tren.map(function (x) { return '<tr><td>' + e(B.BULAN[+x.bulan.slice(5) - 1] + ' ' + x.bulan.slice(0, 4)) + '</td><td class="c angka">' + x.dihubungi + '</td><td class="c angka">' + x.aktif + '</td></tr>'; }).join('') + '</tbody></table></div></details>' +
          '<section class="panel panel-kinerja"><div class="panel-kepala"><h2>Operational</h2><span class="redup teks-kecil">Dari Log Aktivitas, Pengajuan, dan Setoran</span></div>' +
          (d.op.length ? '<div class="tabel-wadah"><table class="tabel responsif tabel-kinerja"><thead><tr><th>Nama</th><th class="c">Jamaah baru</th><th class="c" title="Data jamaah, keluarga, peserta grup, dan kontak yang diperbarui">Data diubah</th><th class="c k-berkas">Berkas</th><th class="c">Verifikasi</th><th class="c">Setoran</th><th class="c k-cek" title="Temuan Perlu Dicek yang diselesaikan">Dicek</th><th class="c k-aktivasi">Aktivasi</th><th class="c k-absensi">Absensi</th><th class="c" title="Jumlah catatan di Log Aktivitas">Aktivitas</th></tr></thead><tbody>' +
            d.op.map(function (o) {
              return '<tr><td class="utama-m" data-l="Staf"><b>' + e(o.nama) + '</b>' + (o.aktifAkun ? '' : ' <span class="chip redup">nonaktif</span>') + '<small class="redup sel-kecil">' + e(masuk(o.terakhirMasuk)) + '</small></td>' +
                '<td class="c angka" data-l="Jamaah baru">' + U.angka(o.jamaahBaru) + '</td><td class="c angka" data-l="Data diperbarui">' + U.angka(o.dataDiubah) + '</td><td class="c angka k-berkas" data-l="Berkas">' + U.angka(o.berkas) + '</td>' +
                '<td class="c" data-l="Verifikasi"><span class="angka">' + o.verifikasi + '</span>' + (o.rataVerifikasiJam != null ? '<small class="redup sel-kecil">± ' + e(fmtJam(o.rataVerifikasiJam)) + '</small>' : '') + '</td>' +
                '<td class="c" data-l="Setoran"><span class="angka">' + o.setoran + '</span>' + (o.setoranNominal ? '<small class="redup sel-kecil">' + e(U.rupiah(o.setoranNominal)) + '</small>' : '') + '</td>' +
                '<td class="c angka k-cek" data-l="Perlu Dicek selesai">' + o.cekSelesai + '</td><td class="c angka k-aktivasi" data-l="Aktivasi">' + o.aktivasi + '</td><td class="c angka k-absensi" data-l="Absensi">' + o.absensi + '</td><td class="c" data-l="Total aktivitas"><b class="angka">' + U.angka(o.aktivitas) + '</b></td></tr>';
            }).join('') + '</tbody></table></div>' : U.kosong('users', 'Belum ada akun Operational')) + '</section>' +
          '<p class="redup teks-kecil catatan-kinerja">Menjadi anggota dihitung bila jamaah pernah di-follow up RM tersebut sebelum diaktifkan. Target tampil untuk periode bulan penuh. Data diperbarui ' + e(U.waktu(d.dibuat)) + '.</p>';
        ctx.aksi({
          per: function (b) { st.per = b.dataset.v; if (st.per === 'rentang' && !st.dari) { st.dari = pr.dari; st.sampai = pr.sampai; } MR.Router.muatUlang(); },
          excel: function () { excelKinerja(d); }
        });
        var f = ctx.el.querySelector('[data-rentang]');
        if (f) f.onsubmit = function (ev) {
          ev.preventDefault(); var a = f.dari.value, z = f.sampai.value;
          if (!a || !z || a > z) { MR.UI.toast('Tanggal awal harus sebelum atau sama dengan tanggal akhir.', 'warn'); return; }
          if (B.selisihHari(a, z) > 366) { MR.UI.toast('Periode maksimal satu tahun.', 'warn'); return; }
          st.dari = a; st.sampai = z; MR.Router.muatUlang();
        };
      });
    }
  });

  /* ================= Log Aktivitas ================= */
  MR.Router.daftar('log', {
    judul: 'Log Aktivitas', kerangka: 'tabel',
    render: function (ctx) {
      var st = ctx.st; st.hal = st.hal || 0; st.f = st.f || {};
      return API.Q('log.daftar', { halaman: st.hal, filter: st.f }, { umur: 15000, saatBerubah: function () { MR.Router.segarkanDiam(); } }).then(function (d) {
        if (ctx.basi()) return;
        var staf = Array.from(DB.t.Pengguna.values());
        ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Log Aktivitas</h1><p>Siapa mengubah apa dan kapan. ' + d.total.toLocaleString('id-ID') + ' catatan.</p></div></div>' +
          '<div class="panel" style="padding:18px"><div class="baris bungkus saring-log" style="margin-bottom:12px"><label class="cari"><span class="sr">Cari</span>' + ikon('search') + '<input type="search" data-q value="' + e(st.f.q || '') + '" placeholder="Cari ringkasan, ID, pengguna"></label>' +
          '<select class="inp" data-user><option value="">Semua pengguna</option>' + staf.map(function (u) { return '<option value="' + e(u.username) + '"' + (st.f.user === u.username ? ' selected' : '') + '>' + e(u.nama) + '</option>'; }).join('') + '</select>' +
          '<select class="inp" data-aksi><option value="">Semua aksi</option>' + [['PROFIL', 'Profil'], ['GRUP', 'Grup'], ['PESERTA', 'Peserta'], ['BERKAS', 'Berkas'], ['IMPOR', 'Impor'], ['PDF', 'PDF'], ['KONTAK', 'Kontak'], ['POIN', 'Poin'], ['KOMISI', 'Komisi'], ['KUPON', 'Kupon undian'], ['CEK', 'Perlu dicek'], ['PENGATURAN', 'Pengaturan'], ['PENGGUNA', 'Pengguna'], ['MASUK', 'Masuk']].map(function (o) { return '<option value="' + o[0] + '"' + (st.f.aksi === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>' +
          (d.baris.length ? '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Ringkasan</th><th>Rujukan</th></tr></thead><tbody>' + d.baris.map(function (l) {
            var ref = l.entitas === 'Profil' && l.entitasId ? '<a class="tautan" href="#/jamaah/' + e(l.entitasId) + '">' + e(l.entitasId) + '</a>' : l.entitas === 'Grup' && l.entitasId ? '<a class="tautan" href="#/grup/' + e(l.entitasId) + '">' + e(l.entitasId) + '</a>' : e(l.entitasId);
            return '<tr><td data-l="Waktu" class="angka" style="white-space:nowrap">' + e(U.waktu(l.waktu)) + '</td><td data-l="Pengguna">' + e((DB.t.Pengguna.get(l.user) || {}).nama || l.user) + '</td><td data-l="Aksi"><span class="chip isi">' + e(l.aksi) + '</span></td><td class="utama-m" data-l="Ringkasan">' + e(Wafat.teks(l.ringkasan, l.entitasId)) + '</td><td data-l="Rujukan">' + ref + '</td></tr>';
          }).join('') + '</tbody></table></div>' : U.kosong('scroll-text', 'Tidak ada catatan')) +
          '<div class="baris renggang halaman-log" style="margin-top:14px"><button type="button" class="btn kecil" data-a="mundur"' + (st.hal ? '' : ' disabled') + '>' + ikon('chevron-left', 'kecil') + 'Lebih baru</button><span class="redup teks-kecil">Halaman ' + (st.hal + 1) + '</span><button type="button" class="btn kecil" data-a="maju"' + (d.adaLagi ? '' : ' disabled') + '>Lebih lama ' + ikon('chevron-right', 'kecil') + '</button></div></div>';
        ctx.aksi({ mundur: function () { st.hal = Math.max(0, st.hal - 1); MR.Router.muatUlang(); }, maju: function () { st.hal++; MR.Router.muatUlang(); } });
        var q = ctx.el.querySelector('[data-q]');
        q.addEventListener('input', MR.U.debounce(function () { st.f.q = q.value.trim(); st.hal = 0; MR.Router.muatUlang(); }, 400));
        ctx.on('change', '[data-user]', function (el) { st.f.user = el.value; st.hal = 0; MR.Router.muatUlang(); });
        ctx.on('change', '[data-aksi]', function (el) { st.f.aksi = el.value; st.hal = 0; MR.Router.muatUlang(); });
      });
    }
  });

  /* ================= Segera hadir ================= */
  var SEGERA = {
    benefit: ['Benefit & Diskon', 'sparkles', 'Segera hadir', ['Keuntungan dan potongan khusus anggota Shahib Membership dan Travelpreneur'], 'Isinya sedang disiapkan oleh kantor IBAD TOUR.'],
    keuangan: ['Keuangan', 'banknote', 'Segera hadir', ['Belum termasuk rilis saat ini', 'Invoice dan tagihan tetap dikerjakan di ERA HAJJ']]
  };
  MR.Router.daftar('segera', {
    judul: 'Segera hadir',
    render: function (ctx) {
      var s = SEGERA[ctx.arg[0]] || ['Fitur', 'sparkle', 'Segera hadir', []];
      ctx.el.innerHTML = '<div class="segera-hadir"><span class="bulat-ikon">' + ikon(s[1], 'besar') + '</span><span class="chip waktu">' + e(s[2]) + '</span><h1 style="margin-top:12px">' + e(s[0]) + '</h1><p>' + e(s[4] || 'Menu ini disiapkan sesuai PRD dan aktif pada rilis berikutnya. Skema datanya sudah tersedia sehingga tidak perlu migrasi ulang.') + '</p>' +
        '<ul>' + s[3].map(function (x) { return '<li>' + e(x) + '</li>'; }).join('') + '</ul></div>';
    }
  });

  /* ================= Lainnya (menu HP) ================= */
  MR.Router.daftar('lainnya', {
    judul: 'Lainnya',
    render: function (ctx) {
      var bawah = Sesi.rm() ? ['beranda', 'jamaah', 'ultah'] : Sesi.dir() ? ['beranda', 'ringkasan', 'jamaah', 'grup'] : ['beranda', 'jamaah', 'grup'];
      var hm = App.hitungMenu();
      var p = Sesi.pengguna;
      ctx.el.innerHTML = '<h1 style="margin:14px 0 6px">Lainnya</h1><p class="redup" style="margin-bottom:16px">' + e(p.nama) + ' · ' + e(U.namaPeran(p.peran)) + '</p>' +
        App.MENU.map(function (g) {
          var it = g.item.filter(function (x) { return App.bolehMenu(x) && bawah.indexOf(x[0]) < 0; });
          if (!it.length) return '';
          return (g.item.length > 1 ? '<div class="menu-grup" style="padding-left:4px">' + e(g.grup) + '</div>' : '') + '<div class="panel" style="padding:4px 6px;margin-bottom:8px">' + it.map(function (x) {
            return '<a class="mn" href="#/' + x[0] + '" style="min-height:52px">' + ikon(x[2]) + '<span class="lbl">' + e(x[1]) + '</span>' + (x[4] ? '<span class="segera">Segera hadir</span>' : '') + (hm[x[0]] ? '<span class="hitung">' + hm[x[0]] + '</span>' : '') + ikon('chevron-right', 'kecil') + '</a>';
          }).join('') + '</div>';
        }).join('') +
        '<div class="menu-grup" style="padding-left:4px">Akun</div><div class="panel" style="padding:4px 6px"><button type="button" class="mn" style="width:100%;border:0;background:none;min-height:52px" data-a="sandi">' + ikon('key-round') + '<span class="lbl">Ganti password</span></button>' +
        '<button type="button" class="mn" style="width:100%;border:0;background:none;min-height:52px;color:#B91C1C" data-a="keluar">' + ikon('log-out') + '<span class="lbl">Keluar</span></button></div><p class="info-versi">v' + App.versi + '</p>';
      ctx.aksi({ sandi: function () { App.gantiSandi(); }, keluar: function () { App.keluar(); } });
    }
  });
})(window, document);
