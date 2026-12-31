/* =====================================================================
 * hal-majelis-laporan.js — v2.3.0: Laporan Kehadiran (agenda / anggota / periode,
 * Excel & PDF ber-QR) dan Analitik Majelis Taklim (tren, komposisi, paling rajin,
 * tidak hadir 3 kajian terakhir).
 * ===================================================================== */
(function (W) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;
  var KAT = { sm: 'Shahib Membership', st: 'Shahib Travelpreneur', non: 'Bukan anggota', tamu: 'Peserta baru' };
  function kategori(k) { if (!k.profilId) return 'tamu'; var a = Data.T().agt.get(k.profilId); return !a || a.status !== 'AKTIF' ? 'non' : a.jenis === 'TRAVELPRENEUR' ? 'st' : 'sm'; }
  function nmPid(x) { return (x.pid && U.nm(DB.t.Profil.get(x.pid))) || x.nama; }          /* x.nama dipakai mengurutkan, ini yang ditampilkan */
  function namaHadir(k) { var p = k.profilId && DB.t.Profil.get(k.profilId); if (p) return p.nama; try { return JSON.parse(k.dataTamu || '{}').nama || B.fmtHp(k.hp) || 'Tamu'; } catch (x) { return 'Tamu'; } }
  /* rekap untuk daftar agenda → { agenda:[{a, n, tidak, sm, st, non, tamu}], orang: yang pernah hadir, semua: + yang tidak pernah hadir, total, tidak, kat } */
  function rekap(agenda) {
    var L = Data.L(), per = {}, total = 0, tidak = 0, kat = { sm: 0, st: 0, non: 0, tamu: 0 };
    var baris = agenda.map(function (a) {
      var o = { a: a, n: 0, tidak: 0, sm: 0, st: 0, non: 0, tamu: 0 };
      (L.hadir.get(a.id) || []).forEach(function (k) {
        if (k.status === 'BATAL') return; var j = kategori(k), kunci = k.profilId || k.id; o[j]++; o.n++; total++;
        var x = per[kunci] || (per[kunci] = { pid: k.profilId, nama: namaHadir(k), j: j, n: 0, tidak: 0, k: k, akhir: '' }); x.n++; if (a.tanggal > x.akhir) x.akhir = a.tanggal;
      });
      Majelis.tidakHadir(a).forEach(function (pid) {
        var p = DB.t.Profil.get(pid); if (!p) return; o.tidak++; tidak++;
        var x = per[pid] || (per[pid] = { pid: pid, nama: p.nama, j: kategori({ profilId: pid }), n: 0, tidak: 0, k: null, akhir: '' }); x.tidak++;
      });
      return o;
    });
    var semua = Object.keys(per).map(function (k) { return per[k]; }).sort(function (a, b) { return b.n - a.n || (a.nama < b.nama ? -1 : 1); }), orang = semua.filter(function (x) { return x.n; });
    orang.forEach(function (x) { kat[x.j]++; });
    return { agenda: baris, orang: orang, semua: semua, total: total, tidak: tidak, kat: kat };
  }
  function agendaPeriode(dari, sampai, jenis) { var hari = B.hariIni(); if (sampai > hari) sampai = hari; return Array.from(DB.t.Agenda.values()).filter(function (a) { return a.status !== 'BATAL' && a.tanggal >= dari && a.tanggal <= sampai && (!jenis || a.jenis === jenis); }).sort(function (a, b) { return a.waktu < b.waktu ? -1 : 1; }); }
  function kode(pid) { var a = pid && Data.T().agt.get(pid); return a && a.status === 'AKTIF' ? B.kodeAnggota(a) : ''; }

  function tanda(x) { return '<span class="status ' + x[1] + '">' + e(x[0]) + '</span>'; }

  /* ================= Laporan ================= */
  function laporan(ctx) {
    var st = ctx.st, hari = B.hariIni(); st.mode = st.mode || 'periode'; st.dari = st.dari || hari.slice(0, 7) + '-01'; st.sampai = st.sampai || hari; st.jns = st.jns || '';
    var lewat = Array.from(DB.t.Agenda.values()).filter(function (a) { return a.status !== 'BATAL' && a.tanggal <= hari; }).sort(function (a, b) { return a.waktu < b.waktu ? 1 : -1; });
    if (!DB.t.Agenda.has(st.agenda)) st.agenda = (lewat[0] || {}).id || '';
    var orang = DB.t.Profil.get(st.orang), ag = DB.t.Agenda.get(st.agenda);
    var isi = '', bisa = false, r = null;
    if (st.mode === 'agenda') { if (ag) { r = rekap([ag]); bisa = true; } }
    else if (st.mode === 'periode' && st.dari <= st.sampai) { r = rekap(agendaPeriode(st.dari, st.sampai, st.jns)); bisa = r.agenda.length > 0; }
    else if (st.mode === 'anggota' && orang && st.dari <= st.sampai) { bisa = true; r = rekap(agendaPeriode(st.dari, st.sampai, st.jns)); }
    if (!r) isi = U.kosong('file-text', st.mode === 'anggota' ? 'Pilih anggota' : 'Belum ada agenda', st.mode === 'anggota' ? 'Pilih orang yang kehadirannya ingin dilihat.' : '');
    else if (st.mode === 'anggota') {
      var saya = {}; (Data.L().hadirProfil.get(orang.id) || []).forEach(function (k) { saya[k.agendaId] = k; });
      var n = 0, tidak = 0; r.agenda.forEach(function (x) { if (saya[x.a.id]) n++; else if (Majelis.kehadiran(orang.id, x.a)[0] === 'Tidak hadir') tidak++; });
      isi = kpi([['Hadir', n, 'dari ' + (n + tidak) + ' agenda'], ['Tidak hadir', tidak, 'agenda'], ['Persentase', (n + tidak ? Math.round(n / (n + tidak) * 100) : 0) + '%', 'kehadiran'], ['Kode anggota', e(kode(orang.id) || '—'), e(KAT[kategori({ profilId: orang.id })])]]) +
        tabel(['Tanggal', 'Agenda', 'Jenis', 'Kehadiran'], r.agenda.slice().reverse().map(function (x) { var k = saya[x.a.id]; return [['<b>' + e(U.tgl(x.a.tanggal)) + '</b>'], '<a class="tautan" href="#/majelis/riwayat/' + e(x.a.id) + '">' + e(x.a.nama) + '</a>', e(Majelis.JENIS[x.a.jenis]), tanda(Majelis.kehadiran(orang.id, x.a, k))]; }));
    } else {
      var perAgenda = st.mode === 'agenda', list = r.semua.filter(function (x) { return !st.saring || (st.saring === 'hadir' ? x.n : x.tidak); }), batas = st.batas || 100;
      isi = kpi([['Hadir', U.angka(r.total), perAgenda ? 'orang' : 'dari ' + r.agenda.length + ' agenda'], ['Tidak hadir', U.angka(r.tidak), perAgenda && !Majelis.agendaSelesai(ag) ? 'dihitung setelah absen ditutup' : 'anggota & peserta terdaftar'], [perAgenda ? 'Anggota Shahib' : 'Orang yang hadir', U.angka(perAgenda ? r.kat.sm + r.kat.st : r.orang.length), r.kat.sm + ' Membership · ' + r.kat.st + ' Travelpreneur'], ['Bukan anggota', U.angka(r.kat.non + r.kat.tamu), r.kat.tamu + ' peserta baru belum dicocokkan']]) +
        (perAgenda ? '' : '<h3 style="margin:22px 0 10px">Per agenda</h3>' + tabel(['Tanggal', 'Agenda', 'Hadir', 'Tidak hadir', 'SM', 'ST', 'Bukan anggota', 'Tamu'], r.agenda.slice().reverse().map(function (x) { return [['<b>' + e(U.tgl(x.a.tanggal)) + '</b>'], '<a class="tautan" href="#/majelis/riwayat/' + e(x.a.id) + '">' + e(x.a.nama) + '</a>', '<b>' + x.n + '</b>', x.tidak, x.sm, x.st, x.non, x.tamu]; }))) +
        '<h3 style="margin:22px 0 10px">Per orang</h3>' + Bar.html('saring-laporan-hadir', 'pil-saring', [['', 'Semua', r.semua.length], ['hadir', 'Hadir', r.orang.length], ['tidak', 'Tidak hadir', r.semua.filter(function (x) { return x.tidak; }).length]].map(function (x) { return '<button type="button" data-a="saring" data-v="' + x[0] + '" class="' + ((st.saring || '') === x[0] ? 'aktif' : '') + '">' + x[1] + ' (' + U.angka(x[2]) + ')</button>'; }).join(''), { atr: 'role="group" aria-label="Saring kehadiran"' }) + '<div style="height:10px"></div>' +
        tabel(perAgenda ? ['Nama', 'Kode', 'Kategori', 'Kehadiran', 'Cara'] : ['Nama', 'Kode', 'Kategori', 'Hadir', 'Tidak hadir', 'Terakhir hadir'], list.slice(0, batas).map(function (x) {
          var awal = [['<b>' + (x.pid ? '<a href="#/jamaah/' + e(x.pid) + '">' + e(nmPid(x)) + '</a>' : e(x.nama)) + '</b>'], e(kode(x.pid) || '—'), e(KAT[x.j])];
          return awal.concat(perAgenda ? [tanda(Majelis.kehadiran(x.pid, ag, x.k)), x.k ? e(Majelis.CARA[x.k.cara] || x.k.cara) : '—'] : [x.n + ' kali', x.tidak + ' kali', x.akhir ? e(U.tgl(x.akhir)) : '—']);
        })) + (list.length > batas ? '<button type="button" class="btn lebar-penuh" style="margin-top:10px" data-a="lagi">Tampilkan 100 lagi (dari ' + list.length + ')</button>' : '');
    }
    ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Laporan Kehadiran</h1><p>Rekap absensi Majelis Taklim untuk satu agenda, satu orang, atau satu periode.</p></div><div class="aksi"><button type="button" class="btn" data-a="excel"' + (bisa ? '' : ' disabled') + '>' + ikon('download') + 'Unduh Excel</button><button type="button" class="btn primer" data-a="pdf"' + (bisa ? '' : ' disabled') + '>' + ikon('file-text') + 'PDF ber-QR</button></div></div>' +
      '<div class="ki" style="margin-bottom:16px">' + Bar.html('mode-laporan-hadir', 'seg', [['periode', 'Per periode'], ['agenda', 'Per agenda'], ['anggota', 'Per orang']].map(function (x) { return '<button type="button" data-a="mode" data-v="' + x[0] + '" class="' + (st.mode === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join(''), { atr: 'role="group" aria-label="Jenis laporan"' }) +
      '<div class="saring-baris">' + (st.mode === 'agenda' ? '<label>Agenda<select class="inp" data-f="agenda">' + lewat.slice(0, 200).map(function (a) { return '<option value="' + e(a.id) + '"' + (a.id === st.agenda ? ' selected' : '') + '>' + e(U.tgl(a.tanggal)) + ' · ' + e(a.nama) + '</option>'; }).join('') + '</select></label>' :
        (st.mode === 'anggota' ? '<label>Orang<button type="button" class="btn" data-a="orang">' + ikon('user') + '<span class="potong">' + e(orang ? U.nm(orang) : 'Pilih orang…') + '</span></button></label>' : '') +
        '<label>Dari<input class="inp" type="date" data-f="dari" value="' + e(st.dari) + '"></label><label>Sampai<input class="inp" type="date" data-f="sampai" value="' + e(st.sampai) + '"></label>' +
        '<label>Jenis agenda<select class="inp" data-f="jns"><option value="">Semua</option>' + Object.keys(Majelis.JENIS).map(function (k) { return '<option value="' + k + '"' + (st.jns === k ? ' selected' : '') + '>' + Majelis.JENIS[k] + '</option>'; }).join('') + '</select></label>') + '</div>' +
      (st.mode !== 'agenda' && st.dari > st.sampai ? '<p class="pemberitahuan bahaya" style="margin-top:12px">' + ikon('triangle-alert') + 'Tanggal awal harus sebelum tanggal akhir.</p>' : '') + '</div>' + isi;
    ctx.on('change', '[data-f]', function (el) { st[el.getAttribute('data-f')] = el.value; st.batas = 100; MR.Router.segarkanDiam(); });
    ctx.aksi({
      mode: function (b) { st.mode = b.dataset.v; st.batas = 100; MR.Router.segarkanDiam(); }, saring: function (b) { st.saring = b.dataset.v; st.batas = 100; MR.Router.segarkanDiam(); }, lagi: function () { st.batas = (st.batas || 100) + 100; MR.Router.segarkanDiam(); },
      orang: function () { U.pilihProfil({ judul: 'Laporan kehadiran siapa?' }).then(function (p) { if (p && p.id) { st.orang = p.id; MR.Router.segarkanDiam(); } }); },
      pdf: function () { Dok.laporanHadir(st.mode === 'agenda' ? { agendaId: st.agenda } : { dari: st.dari, sampai: st.sampai, jenis: st.jns, profilId: st.mode === 'anggota' ? st.orang : '' }, st.mode === 'agenda' ? ag.nama : st.mode === 'anggota' ? U.nm(orang) : U.tgl(st.dari) + ' – ' + U.tgl(st.sampai)); },
      excel: function () { excel(st, r, ag, orang); }
    });
  }
  function excel(st, r, ag, orang) {
    if (st.mode === 'anggota') {
      var saya = {}; (Data.L().hadirProfil.get(orang.id) || []).forEach(function (k) { saya[k.agendaId] = k; });
      U.excel('Kehadiran ' + orang.nama, 'Kehadiran', 'KEHADIRAN ' + U.nm(orang) + ' · ' + st.dari + ' s.d. ' + st.sampai, [['Tanggal', 13, 'tanggal'], ['Agenda', 34], ['Jenis', 12], ['Kehadiran', 14], ['Jam', 8], ['Cara', 12]], r.agenda.map(function (x) { var k = saya[x.a.id]; return [x.a.tanggal, x.a.nama, Majelis.JENIS[x.a.jenis], k ? 'Hadir' : Majelis.kehadiran(orang.id, x.a)[0], k && k.cara !== 'IMPOR' ? String(k.waktu).slice(11, 16) : '', k ? Majelis.CARA[k.cara] || k.cara : '']; }));
      return;
    }
    var judul = st.mode === 'agenda' ? ag.nama + ' ' + ag.tanggal : st.dari + ' sd ' + st.sampai;
    /* satu baris per orang per agenda, hadir maupun tidak hadir: bisa disaring dan dijumlah lagi di Excel */
    var baris = []; r.agenda.forEach(function (x) { (Data.L().hadir.get(x.a.id) || []).forEach(function (k) { if (k.status === 'BATAL') return; var p = DB.t.Profil.get(k.profilId) || {}; baris.push([x.a.tanggal, x.a.nama, Majelis.JENIS[x.a.jenis], nmPid({ pid: k.profilId, nama: namaHadir(k) }), kode(k.profilId), k.profilId, KAT[kategori(k)], B.fmtHp(p.hp || k.hp), 'Hadir', k.cara === 'IMPOR' ? '' : String(k.waktu).slice(11, 16), Majelis.CARA[k.cara] || k.cara, { RESEPSIONIS: 'Resepsionis', MANDIRI: 'Mandiri', KANTOR: 'Kantor', IMPOR: 'Impor data lama' }[k.sumber] || (k.cara === 'MANDIRI' ? 'Mandiri' : 'Kantor')]); });
      Majelis.tidakHadir(x.a).forEach(function (pid) { var p = DB.t.Profil.get(pid); if (p) baris.push([x.a.tanggal, x.a.nama, Majelis.JENIS[x.a.jenis], U.nm(p), kode(pid), pid, KAT[kategori({ profilId: pid })], B.fmtHp(p.hp), 'Tidak hadir', '', '', '']); });
    });
    U.excel('Laporan kehadiran ' + judul, 'Kehadiran', 'LAPORAN KEHADIRAN · ' + judul.toUpperCase(), [['Tanggal', 13, 'tanggal'], ['Agenda', 30], ['Jenis', 12], ['Nama', 30], ['Kode anggota', 15], ['ID profil', 12], ['Kategori', 22], ['Nomor HP', 16], ['Kehadiran', 12], ['Jam', 8], ['Cara', 12], ['Sumber absen', 14]], baris);
  }
  function kpi(list) { return '<div class="grid g4 kpi-baris">' + list.map(function (k) { return '<div class="kpi"><small>' + k[0] + '</small><b class="angka">' + k[1] + '</b><span>' + k[2] + '</span></div>'; }).join('') + '</div>'; }
  /* sel berbentuk array = judul baris pada tampilan HP */
  function tabel(kepala, baris) {
    if (!baris.length) return '<p class="redup">Belum ada data.</p>';
    return '<div class="ki" style="padding:4px 18px"><div class="tabel-wadah"><table class="tabel responsif"><thead><tr>' + kepala.map(function (k) { return '<th>' + k + '</th>'; }).join('') + '</tr></thead><tbody>' + baris.map(function (b) { return '<tr>' + b.map(function (s, i) { return Array.isArray(s) ? '<td class="utama-m" data-l="' + kepala[i] + '">' + s[0] + '</td>' : '<td data-l="' + kepala[i] + '"' + (typeof s === 'number' ? ' class="angka"' : '') + '>' + s + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div></div>';
  }

  /* ================= Analitik ================= */
  function analitik(ctx) {
    var st = ctx.st, hari = B.hariIni(); st.bln = st.bln || 3;
    var list = agendaPeriode(B.tambahBulan(hari, -st.bln), hari), r = rekap(list), rutin = r.agenda.filter(function (x) { return x.a.jenis === 'RUTIN'; }), rata = rutin.length ? Math.round(rutin.reduce(function (n, x) { return n + x.n; }, 0) / rutin.length) : 0;
    /* agenda yang diikuti orang yang sama dihitung satu orang */
    var rajin = r.orang.filter(function (x) { return x.pid; }).slice(0, 10);
    ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Analitik Majelis</h1><p>Siapa yang hadir, seberapa rajin, dan siapa yang mulai jarang datang.</p></div><div class="aksi">' +
      Bar.html('rentang-analitik', 'seg', [[3, '3 bulan'], [6, '6 bulan'], [12, '1 tahun']].map(function (x) { return '<button type="button" data-a="bln" data-v="' + x[0] + '" class="' + (st.bln === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join(''), { atr: 'role="group" aria-label="Rentang waktu"' }) + '</div></div>' +
      kpi([['Rata-rata hadir', U.angka(rata), 'per agenda rutin (' + rutin.length + ' agenda)'], ['Total kehadiran', U.angka(r.total), list.length + ' agenda'], ['Jumlah orang', U.angka(r.orang.length), 'orang berbeda'], ['Tamu baru', U.angka(r.kat.tamu), 'belum dicocokkan']]) +
      '<div class="ki" style="margin-top:16px"><div class="ki-kepala">' + ikon('chart-line') + '<h3>Tren hadir per agenda</h3></div>' + (r.agenda.length ? Grafik.kolom(r.agenda.slice(-26).map(function (x) { return { label: (+x.a.tanggal.slice(8, 10)) + '/' + (+x.a.tanggal.slice(5, 7)), nilai: x.n, ket: x.a.nama + ', ' + B.fmtTanggal(x.a.tanggal, 'pendek'), href: '#/majelis/riwayat/' + x.a.id }; }), { judul: 'Tren hadir', satuan: 'hadir' }) : U.kosong('calendar-days', 'Belum ada agenda pada rentang ini', '')) + '</div>' +
      '<div class="grid g2" style="margin-top:16px"><div class="ki"><div class="ki-kepala">' + ikon('users') + '<h3>Komposisi yang hadir</h3></div>' + (r.orang.length ? Grafik.batang(Object.keys(KAT).map(function (k) { return { label: KAT[k], nilai: r.kat[k] }; }), { persen: true }) + '<p class="redup teks-kecil" style="margin-top:10px">Dihitung per orang, bukan per kehadiran.</p>' : '<p class="redup">Belum ada data.</p>') + '</div>' +
      '<div class="ki"><div class="ki-kepala">' + ikon('award') + '<h3>Paling rajin</h3></div>' + (rajin.length ? Grafik.batang(rajin.map(function (x) { return { label: nmPid(x), sub: kode(x.pid) || KAT[x.j], nilai: x.n, href: '#/jamaah/' + x.pid }; })) : '<p class="redup">Belum ada data.</p>') + '</div></div>' +
      '<div class="ki" style="margin-top:16px"><div class="ki-kepala">' + ikon('phone-call') + '<h3>Tidak hadir 3 kajian terakhir</h3><a class="btn kecil" style="margin-left:auto" href="#/followup">Buka Follow Up</a></div><p class="redup teks-kecil" style="margin-bottom:10px">Orang yang biasanya hadir, tetapi tidak hadir di 3 kajian Rutin terakhir. Otomatis muncul di Follow Up sampai dihubungi atau hadir lagi.</p><div data-mangkir><p class="redup">Memuat…</p></div></div>';
    ctx.aksi({ bln: function (b) { st.bln = +b.dataset.v; MR.Router.segarkanDiam(); } });
    ctx.nanti(function () {
      Grafik.pasang(ctx.el); var w = ctx.el.querySelector('[data-mangkir]');
      var isi = function (d) { if (!w.isConnected) return; w.innerHTML = d.jumlah ? '<div class="daftar-orang">' + d.daftar.slice(0, 30).map(function (x) { var p = DB.t.Profil.get(x.profilId); return p ? '<a class="orang-mini" href="#/followup/' + e(p.id) + '">' + U.avatar(p, 'kecil') + '<span class="tumbuh"><b>' + e(U.nm(p)) + '</b><small>Tidak hadir ' + e(Majelis.tglKajian(d.kajian)) + ' · terakhir hadir ' + e(U.tgl(x.terakhir)) + '</small></span>' + ikon('chevron-right', 'kecil') + '</a>' : ''; }).join('') + '</div>' + (d.jumlah > 30 ? '<p class="redup teks-kecil">+' + (d.jumlah - 30) + ' orang lainnya</p>' : '') : '<p class="redup">Tidak ada. Semua yang biasa hadir masih datang, atau sudah di-follow up.</p>'; Foto.isi(w); };
      API.Q('majelis.mangkir', {}, { umur: 60000, saatBerubah: isi, diam: true }).then(isi).catch(function (er) { if (w.isConnected) w.innerHTML = '<p class="redup">' + e(er.message) + '</p>'; });
    });
  }
  W.MajelisLaporan = { laporan: laporan, analitik: analitik, tabel: tabel, kpi: kpi };
})(window);
