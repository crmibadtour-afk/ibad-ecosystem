/* =====================================================================
 * hal-beranda.js — Beranda sebagai meja kerja harian (v2.2.2).
 * Sekali lihat tahu apa yang mendesak, satu klik ke menu penyelesaiannya.
 * Isi per peran: Operational · Relationship Manager · Direktur (hanya lihat).
 * Semua angka dari data di perangkat; satu-satunya panggilan server: 5 baris Log Aktivitas.
 * Rincian orang dibuka di laci dari kanan (#/beranda/<id>), memakai panel Rincian yang sama.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;
  var BATAS_TUGAS = 8;   /* jumlah baris tugas sebelum "Tampilkan semua" */

  function hitungMundur(hari, tgl) { var n = B.selisihHari(hari, tgl); return n === 0 ? 'Hari ini' : 'H-' + n; }

  /* ---------- hitungan: sama persis dengan menu tujuannya ---------- */
  function hitungProspek() { var a = []; DB.t.Prospek.forEach(function (x) { if (x.arsip !== 'YA' && !x.wafat && x.status === 'BELUM') a.push(x); }); return a.sort(function (x, y) { return (y.diubah || 0) - (x.diubah || 0); }); }
  function ulangTahun(hari) {
    var out = [], th = +hari.slice(0, 4);
    DB.t.Profil.forEach(function (p) {
      if (p.arsip === 'YA' || p.wafat || !p.tglLahir) return;
      var u = B.tglUltah(p.tglLahir, th); if (u < hari) u = B.tglUltah(p.tglLahir, th + 1);
      var d = B.selisihHari(hari, u); if (d <= 7) out.push({ p: p, u: u, d: d });
    });
    return out.sort(function (a, b) { return a.d - b.d || (a.p.nama < b.p.nama ? -1 : 1); });
  }
  function terkirim() { var u = Sesi.pengguna.username, o = {}; DB.t.TugasSelesai.forEach(function (x) { if (x.user === u) o[String(x.kunci).replace(/\|[^|]*$/, '')] = 1; }); return o; }

  /* ---------- tugas hari ini: gabungan follow up, verifikasi, paspor, data kurang ---------- */
  var JENIS = { fu: ['Follow up', 'phone-call'], verif: ['Verifikasi', 'shield-check'], paspor: ['Paspor', 'plane'], kurang: ['Data kurang', 'list-checks'], wafat: ['Jamaah wafat', 'flower-2'] };
  function daftarTugas(hari) {
    var t = Data.T(), out = [], ag = Layanan.agenda(false);   /* RM: miliknya saja; Operational: semua petugas */
    ag.telat.concat(ag.kini).forEach(function (x) {
      var d = B.selisihHari(hari, x.f.jadwalBerikutnya), pj = x.f.oleh !== Sesi.pengguna.username && DB.t.Pengguna.get(x.f.oleh);
      out.push({ jenis: 'fu', p: x.p, id: x.p.id, nama: U.nm(x.p), ket: (d < 0 ? 'Follow up terlambat ' + (-d) + ' hari' : 'Jadwal follow up hari ini') + (pj ? ' · ' + pj.nama : ''), mendesak: d < 0, urut: d < 0 ? d - 100 : 0, href: '#/followup/' + x.p.id });
    });
    if (Sesi.op()) {
      var batas = Data.batasTugas();   /* hari sebelum berangkat: Pengaturan → Beranda & kalender */
      Data.L().pjMenunggu.forEach(function (x) {
        var p = x.profilId ? DB.t.Profil.get(x.profilId) : null, nama = p ? U.nm(p) : x.id;
        if (!p) try { nama = JSON.parse(x.dataPemohon || '{}').nama || x.id; } catch (er) { }
        var lama = B.selisihHari(String(x.dibuat).slice(0, 10), hari);
        out.push({ jenis: 'verif', p: p || { nama: nama, hp: '' }, id: p ? p.id : '', nama: nama, ket: U.jenisAnggota(x.jenis) + (lama > 0 ? ' · menunggu ' + lama + ' hari' : ' · masuk hari ini'), mendesak: lama >= 2, urut: 1 - lama, href: '#/verifikasi/' + x.id });
      });
      DB.t.Profil.forEach(function (p) {
        var inf = p.arsip === 'YA' || p.wafat ? null : t.info.get(p.id); if (!inf || !inf.mendatang) return;
        var sisa = B.selisihHari(hari, inf.mendatang.tanggal), berangkat = ' · berangkat ' + hitungMundur(hari, inf.mendatang.tanggal);
        if (inf.paspor && sisa <= batas.paspor) out.push({ jenis: 'paspor', p: p, id: p.id, nama: p.nama, ket: (inf.paspor.tingkat === 'habis' ? 'Paspor sudah habis' : 'Paspor hampir habis') + berangkat, mendesak: sisa <= 30, urut: sisa, href: '#/beranda/' + p.id });
        if (p.statusData === 'KURANG' && sisa <= batas.kurang) out.push({ jenis: 'kurang', p: p, id: p.id, nama: p.nama, ket: 'Data belum lengkap' + berangkat, mendesak: sisa <= 21, urut: sisa + 1, href: '#/beranda/' + p.id });
      });
      out = out.concat(Wafat.tugas(hari));
    }
    return out.sort(function (a, b) { return (b.mendesak - a.mendesak) || a.urut - b.urut || (a.nama < b.nama ? -1 : 1); });
  }

  /* ---------- potongan tampilan ---------- */
  function kotak(id, ik, judul, isi, kanan) { return '<section class="ki brd-kotak" data-kotak="' + id + '"><div class="ki-kepala">' + ikon(ik) + '<h3>' + judul + '</h3>' + (kanan || '') + '</div>' + isi + '</section>'; }
  function kosong(ik, teks) { return '<p class="brd-kosong">' + ikon(ik) + '<span>' + e(teks) + '</span></p>'; }
  function namaOrang(id, nama) { return id ? '<a class="brd-nama" href="#/beranda/' + e(id) + '">' + e(nama) + '</a>' : '<b class="brd-nama">' + e(nama) + '</b>'; }
  function kartuAngka(x) {
    return '<a class="kpi kpi-tautan" href="#/' + x.ke + '" data-a="ke" data-v="' + x.k + '" data-angka="' + x.k + '"><small>' + ikon(x.ik, 'kecil') + ' ' + e(x.judul) + '</small><b class="angka">' + U.angka(x.n) + '</b><span>' + e(x.sub) + '</span></a>';
  }
  function ukuran(judul, n, target) {
    var ps = target ? Math.min(100, Math.round(n / target * 100)) : 0;
    return '<div class="brd-ukur"><div class="baris renggang"><span>' + e(judul) + '</span><b class="angka">' + U.angka(n) + (target ? '<small> / ' + U.angka(target) + '</small>' : '') + '</b></div>' + (target ? U.bilah(ps, ps >= 100 ? 'ok' : '') : '') + '</div>';
  }

  /* saringan yang dipasang di menu tujuan sebelum pindah halaman */
  var SARING = {
    cek: { status: 'TERBUKA', pri: '', kat: '' }, verifikasi: { status: 'MENUNGGU' }, followup: { v: 'agenda', q: '', saya: false }, prospek: { status: 'BELUM', q: '' },
    ultah: { mode: 'pekan', lb: '' }, jamaah: { q: '', saring: null }, anggota: { saring: 'semua', q: '' }
  };

  function htmlAngka(hari, ultah) {
    var ag = Layanan.agenda(false), jt = ag.telat.length + ag.kini.length, isi = [];
    var fu = { k: 'followup', ke: 'followup', ik: 'phone-call', judul: 'Follow up', n: jt, sub: ag.telat.length + ' terlambat · ' + ag.kini.length + ' hari ini' };
    var cek = 0, penting = 0; DB.t.PerluDicek.forEach(function (c) { if (c.status === 'TERBUKA') { cek++; if (+c.prioritas === 1) penting++; } });
    var kCek = { k: 'cek', ke: 'cek', ik: 'list-checks', judul: 'Perlu Dicek', n: cek, sub: penting ? penting + ' penting' : 'temuan terbuka' };
    var kPros = { k: 'prospek', ke: 'prospek', ik: 'user-search', judul: 'Cold Prospek', n: hitungProspek().length, sub: 'belum dihubungi' };
    if (Sesi.op()) isi = [kCek, { k: 'verifikasi', ke: 'verifikasi', ik: 'shield-check', judul: 'Verifikasi', n: Data.L().pjMenunggu.length, sub: 'menunggu disetujui' }, fu, kPros];
    else if (Sesi.rm()) isi = [fu, kPros, { k: 'ultah', ke: 'ultah', ik: 'cake', judul: 'Ulang tahun', n: ultah.length, sub: '7 hari ke depan' }];
    else {
      var jm = 0, wf = 0, ang = 0, st = 0; DB.t.Profil.forEach(function (p) { if (p.arsip === 'YA') return; if (p.wafat === 'WAFAT') wf++; else jm++; });
      DB.t.Anggota.forEach(function (a) { if (a.status === 'AKTIF' && DB.t.Profil.has(a.profilId)) { ang++; if (a.jenis === 'TRAVELPRENEUR') st++; } });
      isi = [{ k: 'jamaah', ke: 'jamaah', ik: 'users', judul: 'Jamaah', n: jm, sub: 'profil aktif' + (wf ? ' · ' + U.angka(wf) + ' wafat' : '') }, { k: 'anggota', ke: 'anggota/membership', ik: 'id-card', judul: 'Anggota Shahib', n: ang, sub: (ang - st) + ' Membership · ' + st + ' Travelpreneur' }, fu, kCek];
    }
    return Bar.html('angka-beranda', 'angka-bar', isi.map(kartuAngka).join(''), { atr: 'role="group" aria-label="Angka hari ini"' });
  }

  function htmlTarget(hari) {
    var bulan = hari.slice(0, 7), u = Sesi.pengguna.username, k = Layanan.kinerja(u, bulan), t = Layanan.targetUser(u);
    return kotak('target', 'target', 'Target ' + B.BULAN[+bulan.slice(5) - 1], '<div class="brd-dua">' + ukuran('Dihubungi', k.dihubungi, t.dihubungi) + ukuran('Menjadi anggota', k.aktif, t.aktif) + '</div>' +
      (t.dihubungi || t.aktif ? '' : '<p class="redup teks-kecil" style="margin-top:10px">Target bulan ini belum diatur Operational.</p>'));
  }
  function htmlTim(hari) {
    var bulan = hari.slice(0, 7), rm = Array.from(DB.t.Pengguna.values()).filter(function (u) { return u.peran === 'RM' && u.aktif === 'YA'; }).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; });
    return kotak('tim', 'target', 'Kinerja tim · ' + B.BULAN[+bulan.slice(5) - 1], rm.length ? '<div class="brd-tim">' + rm.map(function (u) {
      var k = Layanan.kinerja(u.username, bulan), t = Layanan.targetUser(u.username);
      return '<div><b>' + e(u.nama) + '</b><div class="brd-dua">' + ukuran('Dihubungi', k.dihubungi, t.dihubungi) + ukuran('Menjadi anggota', k.aktif, t.aktif) + '</div></div>';
    }).join('') + '</div>' : kosong('users', 'Belum ada Relationship Manager aktif.'), '<a class="btn kecil" href="#/kinerja">Lihat Kinerja Tim</a>');
  }

  function htmlBerangkat(hari) {
    var list = Array.from(DB.t.Grup.values()).filter(function (g) { return g.arsip !== 'YA' && g.tanggal >= hari; }).sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : a.tanggal > b.tanggal ? 1 : a.id < b.id ? -1 : 1; });
    if (!list.length) return kotak('berangkat', 'plane-takeoff', 'Keberangkatan terdekat', kosong('plane-takeoff', 'Belum ada keberangkatan terjadwal.'), '<a class="btn kecil" href="#/grup">Semua grup</a>');
    var g = list[0], k = kelengkapanGrup(g), t = Data.T(), kurang = 0, paspor = 0, batas = +(Data.pengaturan('batasPasporBulan') || 6);
    (t.pesertaGrup.get(g.id) || []).forEach(function (s) { var p = DB.t.Profil.get(s.profilId); if (!p) return; if (p.statusData === 'KURANG') kurang++; if (B.cekPaspor(p, g.tanggal, batas)) paspor++; });
    var fakta = function (ik, n, teks, aman) { return '<span class="' + (n ? 'ada' : '') + '">' + ikon(n ? ik : 'circle-check', 'kecil') + (n ? '<b>' + n + '</b> ' + teks : aman) + '</span>'; };
    return '<section class="brd-berangkat" data-kotak="berangkat"><div class="kartu-grup gelap brd-utama ada-hias" data-sampul="' + e(g.id) + '">' + Hiasan.html('keberangkatan') + '<div class="brd-mundur"><b>' + hitungMundur(hari, g.tanggal) + '</b><small>' + e(B.fmtTanggal(g.tanggal, 'pendek')) + '</small></div><div>' +
      '<span class="label-emas">Keberangkatan terdekat</span><h3>' + e(g.nama) + '</h3><div class="redup teks-kecil">' + k.jamaah + ' jamaah' + (g.maskapai ? ' · ' + e(g.maskapai) : '') + (g.tanggalPulang ? ' · pulang ' + e(B.fmtTanggal(g.tanggalPulang, 'pendek')) : '') + '</div>' +
      '<div class="baris-bawah"><span>Berkas lengkap ' + k.lengkap + ' dari ' + k.total + '</span><b>' + k.persen + '%</b></div>' + U.bilah(k.persen, 'gelap') +
      '<div class="brd-fakta">' + fakta('list-checks', kurang, 'data belum lengkap', 'Semua data lengkap') + fakta('triangle-alert', paspor, 'paspor bermasalah', 'Paspor aman') + '</div>' +
      '<div class="baris bungkus brd-aksi"><a class="btn kecil" href="#/grup/' + e(g.id) + '" data-a="grup" data-v="manifest">' + ikon('table', 'kecil') + 'Manifest</a><a class="btn kecil" href="#/grup/' + e(g.id) + '" data-a="grup" data-v="arsip">' + ikon('folder', 'kecil') + 'Arsip</a></div></div></div>' +
      (list.length > 1 ? '<div class="brd-dua">' + list.slice(1, 3).map(function (x) {
        var kx = kelengkapanGrup(x);
        return '<a class="kartu-grup" href="#/grup/' + e(x.id) + '" data-a="grup" data-v="peserta"><div class="baris renggang"><b class="brd-h">' + hitungMundur(hari, x.tanggal) + '</b><small class="redup">' + e(B.fmtTanggal(x.tanggal, 'pendek')) + '</small></div><h3>' + e(x.nama) + '</h3><div class="baris-bawah"><span>' + kx.jamaah + ' jamaah</span><b>' + kx.persen + '%</b></div>' + U.bilah(kx.persen) + '</a>';
      }).join('') + '</div>' : '') + '</section>';
  }

  function htmlTugas(tugas, st) {
    var n = {}; tugas.forEach(function (x) { n[x.jenis] = (n[x.jenis] || 0) + 1; });
    var ada = Object.keys(JENIS).filter(function (k) { return n[k]; }); if (st.jenis && !n[st.jenis]) st.jenis = '';
    var list = st.jenis ? tugas.filter(function (x) { return x.jenis === st.jenis; }) : tugas, tampil = st.semua ? list.slice(0, 300) : list.slice(0, BATAS_TUGAS);
    var isi = !tugas.length ? kosong('circle-check', Sesi.rm() ? 'Tidak ada jadwal follow up yang jatuh tempo. Alhamdulillah.' : 'Semua tugas hari ini sudah ditangani. Alhamdulillah.') :
      (ada.length > 1 ? Bar.html('jenis-tugas', 'pil-saring', [['', 'Semua', tugas.length]].concat(ada.map(function (k) { return [k, JENIS[k][0], n[k]]; })).map(function (x) {
        return '<button type="button" data-a="jenis" data-v="' + x[0] + '" class="' + ((st.jenis || '') === x[0] ? 'aktif' : '') + '">' + x[1] + ' <b class="angka">' + x[2] + '</b></button>'; }).join(''), { atr: 'role="group" aria-label="Jenis tugas"', gaya: 'margin-bottom:10px' }) : '') +
      '<ul class="brd-daftar">' + tampil.map(function (x) {
        return '<li data-tugas="' + x.jenis + '">' + U.avatar(x.p, 'kecil') + '<div class="tumbuh">' + namaOrang(x.id, x.nama) + '<small class="' + (x.mendesak ? 'mendesak' : '') + '">' + ikon(JENIS[x.jenis][1], 'kecil') + '<span>' + e(x.ket) + '</span></small></div>' +
          (x.id && B.hpValid(x.p.hp) ? '<button type="button" class="ikon-aksi emas" data-a="wa" data-id="' + e(x.id) + '" aria-label="WhatsApp ' + e(x.nama) + '" title="WhatsApp">' + ikon('message-circle', 'kecil') + '</button>' : '') +
          '<a class="btn kecil" href="' + e(x.href) + '" aria-label="Buka ' + e(x.nama) + '">Buka</a></li>';
      }).join('') + '</ul>' + (list.length > tampil.length ? '<button type="button" class="btn kecil lebar-penuh" data-a="semua">Tampilkan semua (' + list.length + ')</button>' : '');
    return kotak('tugas', 'list-checks', (Sesi.rm() ? 'Follow up saya hari ini' : 'Tugas hari ini') + (tugas.length ? ' <span class="angka-kecil" data-jumlah-tugas>' + tugas.length + '</span>' : ''), isi, Sesi.rm() ? '<a class="btn kecil" href="#/followup" data-a="ke" data-v="followup">Agenda</a>' : '');
  }

  function htmlProspek() {
    var list = hitungProspek();
    return kotak('prospek', 'user-search', 'Prospek belum dihubungi', list.length ? '<ul class="brd-daftar">' + list.slice(0, 5).map(function (x) {
      return '<li><span class="av kecil">' + e(B.inisial(x.nama)) + '</span><div class="tumbuh"><b class="brd-nama">' + e(x.nama) + '</b><small><span>' + e([x.kota, x.sumber].filter(Boolean).join(' · ') || x.id) + '</span></small></div><a class="btn kecil" href="#/prospek/' + e(x.id) + '" aria-label="Buka ' + e(x.nama) + '">Buka</a></li>';
    }).join('') + '</ul>' : kosong('user-round-plus', 'Semua prospek sudah dihubungi.'), '<a class="btn kecil" href="#/prospek" data-a="ke" data-v="prospek">Semua</a>');
  }

  function htmlUltah(list) {
    var kirim = terkirim();
    return kotak('ultah', 'cake', 'Ulang tahun', list.length ? '<ul class="brd-daftar">' + list.slice(0, 6).map(function (x) {
      return '<li class="' + (x.d === 0 ? 'kini' : '') + '">' + U.avatar(x.p, 'kecil') + '<div class="tumbuh">' + namaOrang(x.p.id, U.nm(x.p)) + '<small><span>' + (x.d === 0 ? '<b>Hari ini</b>' : x.d === 1 ? 'Besok' : e(B.fmtTanggal(x.u, 'pendek'))) + ' · ' + B.usia(x.p.tglLahir, x.u) + ' tahun</span></small></div>' +
        (Sesi.dir() ? '' : kirim['ultah|' + x.p.id + '|' + x.u] ? '<span class="status lengkap" title="Ucapan sudah dikirim">Terkirim</span>' : B.hpValid(x.p.hp) ? '<button type="button" class="ikon-aksi emas" data-a="ucap" data-id="' + e(x.p.id) + '" data-u="' + x.u + '" aria-label="Kirim ucapan ke ' + e(U.nm(x.p)) + '" title="Kirim ucapan">' + ikon('message-circle', 'kecil') + '</button>' : '') + '</li>';
    }).join('') + '</ul>' + (list.length > 6 ? '<a class="btn kecil lebar-penuh" href="#/ultah" data-a="ke" data-v="ultah">Lihat ' + (list.length - 6) + ' lainnya</a>' : '') : kosong('cake', 'Tidak ada yang berulang tahun dalam 7 hari ke depan.'), '<a class="btn kecil" href="#/ultah" data-a="ke" data-v="ultah">Kalender</a>');
  }

  /* info kegiatan majelis: semua peran. RM tidak menyimpan agenda di perangkat, jadi infonya diambil dari server */
  var infoRm = null;
  function dataMajelis() { return Sesi.rm() ? infoRm : InfoMajelis.dariDB(); }
  function opsiMajelis() { return Sesi.rm() ? {} : { kaki: function (a) { return '<a class="btn primer" data-tutup href="#/majelis' + (a.tanggal < B.hariIni() ? '/riwayat' : '') + '/' + e(a.id) + '">Buka agenda</a>'; } }; }
  function isiMajelis() {
    var d = dataMajelis(), tunggu = 0, a = d && d.datang[0]; DB.t.Kehadiran.forEach(function (k) { if (k.status === 'MENUNGGU') tunggu++; });
    if (!d) return [80, 60, 70].map(function (x) { return '<div class="kerangka teks" style="width:' + x + '%"></div>'; }).join('');
    return InfoMajelis.kartu(d, { aksi: a && Sesi.op() ? '<button type="button" class="btn kecil" style="margin-top:12px" data-a="qr" data-id="' + e(a.id) + '">' + ikon('qr-code', 'kecil') + 'QR absensi</button>' : '' }) +
      (tunggu && Sesi.op() ? '<a class="pemberitahuan" style="margin-top:12px;color:inherit" href="#/majelis/riwayat">' + ikon('user-check') + '<span><b>' + tunggu + ' kehadiran</b> menunggu dicocokkan</span></a>' : '');
  }
  function htmlMajelis() { return kotak('majelis', 'calendar-check', 'Majelis Taklim', '<div data-info-majelis>' + isiMajelis() + '</div>', Sesi.rm() ? '' : '<a class="btn kecil" href="#/majelis">Agenda</a>'); }
  function muatInfoRm(w) {
    if (!w || !Sesi.rm()) return;
    function isi(d) { infoRm = d; if (w.isConnected) w.innerHTML = isiMajelis(); }
    API.Q('majelis.info', {}, { umur: 300000, diam: true, saatBerubah: isi }).then(isi).catch(function (er) { if (w.isConnected && !infoRm) w.innerHTML = '<p class="redup">' + e(er.message) + '</p>'; });
  }

  function isiAktivitas(w, d) {
    var b = (d && d.baris) || [];
    w.innerHTML = b.length ? '<ul class="linimasa brd-log">' + b.slice(0, 5).map(function (l) { var u = DB.t.Pengguna.get(l.user); return '<li><b>' + e(Wafat.teks(l.ringkasan, l.entitasId) || l.aksi) + '</b><small>' + e(U.waktu(l.waktu)) + ' · ' + e(u ? u.nama : l.user) + '</small></li>'; }).join('') + '</ul>' : kosong('history', 'Belum ada aktivitas tercatat.');
  }
  function muatAktivitas(w) {
    if (!w) return;
    var isi = function (d) { if (w.isConnected) isiAktivitas(w, d); };
    API.Q('log.daftar', { ukuran: 5 }, { umur: 20000, saatBerubah: isi }).then(isi).catch(function () { if (w.isConnected) w.innerHTML = kosong('history', 'Aktivitas belum bisa dimuat. Coba muat ulang.'); });
  }
  function htmlTerakhir() {
    var a = Rincian.Pustaka.ambil('terakhir').map(function (id) { return DB.t.Profil.get(id); }).filter(Boolean).slice(0, 8);
    return kotak('terakhir', 'history', 'Terakhir dibuka', a.length ? Bar.html('terakhir-dibuka', 'pil-saring', a.map(function (p) { return '<a href="#/beranda/' + e(p.id) + '">' + e(B.judul(U.nm(p))) + '</a>'; }).join(''), { atr: 'role="group" aria-label="Terakhir dibuka"' }) : kosong('user', 'Profil yang Anda buka tampil di sini.'));
  }

  /* ---------- laci profil: alamatnya #/beranda/<id>, jadi tombol kembali di HP menutup laci ---------- */
  var laci = null, dorong = 0, menutup = false;   /* dorong = berapa alamat profil yang dibuka sejak dari Beranda; menutup = menunggu alamat kembali ke #/beranda */
  function isiLaci(id, tetap) {
    var g = laci.isi, y = tetap ? g.scrollTop : 0, w = g.querySelector('[data-laci-profil]'), p = DB.t.Profil.get(id);
    laci.idProfil = id;
    laci.el.querySelector('.ov-kepala p').innerHTML = p ? '<a class="tautan" href="#/jamaah/' + e(id) + '">Buka di Data Jamaah</a>' : '';
    Rincian.pasang(w, id, { kembali: function () { laci.tutup(); } });
    g.scrollTop = y;
  }
  function bukaLaci(id) {
    if (laci) { if (laci.idProfil !== id) isiLaci(id); return; }
    laci = MR.UI.laci({ judul: 'Profil jamaah', sub: ' ', lebar: true, kaki: false, isi: '<div data-laci-profil></div>', segarkan: function () { isiLaci(laci.idProfil, true); },
      saatTutup: function () {
        var n = dorong, r = MR.Router.parse(); laci = null; dorong = 0; U.lengket(null);
        if (r.id !== 'beranda' || !r.arg[0]) return;
        menutup = true; if (n === 1) history.back(); else MR.Router.ke('beranda', true);
      } });
    laci.el.classList.add('laci-profil');
    /* anggota keluarga dibuka di laci yang sama */
    laci.el.addEventListener('click', function (ev) {
      var a = ev.target.closest('.panel-rincian a[href^="#/jamaah/"]'); if (!a) return;
      ev.preventDefault(); location.hash = '#/beranda/' + a.getAttribute('href').slice(9);
    });
    isiLaci(id);
  }
  /* pindah ke menu lain dari dalam laci: tutup laci dulu, sebelum halaman baru digambar */
  W.addEventListener('hashchange', function () { if (laci && MR.Router.parse().id !== 'beranda') laci.tutup(); }, true);

  MR.Router.daftar('beranda', {
    judul: 'Beranda', kerangka: 'dashboard',
    render: function (ctx) {
      if (!ctx.arg[0]) menutup = false;
      var hari = Data.T().hari, st = ctx.st, op = Sesi.op(), rm = Sesi.rm(), dir = Sesi.dir(), ultah = ulangTahun(hari), tugas = dir ? [] : daftarTugas(hari), h = B.hijriah(hari, Data.pengaturanJson('hijriah', {}));
      var kiri = (rm ? htmlTarget(hari) : '') + htmlAngka(hari, ultah) + (dir ? htmlTim(hari) : '') + (rm ? '' : htmlBerangkat(hari)) + (dir ? '' : htmlTugas(tugas, st)) + (rm ? htmlProspek() : '');
      var kanan = htmlUltah(ultah) + htmlMajelis() + (rm ? '' : kotak('aktivitas', 'scroll-text', 'Aktivitas terakhir', '<div data-aktivitas>' + [80, 60, 70].map(function (x) { return '<div class="kerangka teks" style="width:' + x + '%"></div>'; }).join('') + '</div>', '<a class="btn kecil" href="#/log">Log</a>')) + htmlTerakhir();
      var musim = function () { return B.hijriBagian(B.hariIni(), Data.pengaturanJson('hijriah', {})); };
      ctx.el.innerHTML = '<div class="beranda"><header class="brd-salam ada-hias">' + Hiasan.sapaan(musim) + '<div class="tumbuh"><h1>Assalamu\'alaikum, ' + e(Sesi.pengguna.nama) + '</h1><p class="redup">' + e(B.fmtTanggal(hari, 'hari')) + (h ? ' · <span class="brd-hijri" title="Kalender Hijriah Indonesia (Kemenag)">' + h + '</span>' : op ? ' · <a class="tautan" href="#/pengaturan/beranda">Lengkapi kalender Hijriah</a>' : '') + '</p>' +
        '<p class="brd-ringkas">' + (dir ? 'Berikut ringkasan tim dan keberangkatan hari ini.' : tugas.length ? 'Ada <b>' + tugas.length + ' hal</b> yang perlu ditangani hari ini.' : 'Tidak ada hal mendesak hari ini. Alhamdulillah.') + '</p></div>' +
        '<button type="button" class="tb-ikon" data-a="segar" aria-label="Muat ulang" title="Muat ulang">' + ikon('refresh-cw', 'kecil') + '</button></header>' +
        '<div class="brd-kolom"><div class="brd-kiri">' + kiri + '</div><div class="brd-kanan">' + kanan + '</div></div></div>';
      if (op) U.fab('Tambah jamaah', function () { FormProfil.buka(null); });
      ctx.aksi({
        ke: function (b) { Object.assign(MR.Router.keadaan(b.dataset.v), SARING[b.dataset.v] || {}); location.hash = b.getAttribute('href'); },
        grup: function (b) { MR.Router.keadaan('grup').tab = b.dataset.v; location.hash = b.getAttribute('href'); },
        jenis: function (b) { st.jenis = b.dataset.v; st.semua = 0; MR.Router.segarkanDiam(); },
        semua: function () { st.semua = 1; MR.Router.segarkanDiam(); },
        wa: function (b) { var p = DB.t.Profil.get(b.dataset.id); if (p) Pesan.wa(p); },
        ucap: function (b) { var p = DB.t.Profil.get(b.dataset.id); if (p) Pesan.ultah(p, b.dataset.u); },
        qr: function (b) { var a = DB.t.Agenda.get(b.dataset.id); if (a) Majelis.tampilQr(a); },
        segar: function (b) { MR.UI.kerja(b, function () { API.lupakan('log.daftar'); return Data.sinkron({ diam: true }); }).then(function () { MR.Router.muatUlang(); }).catch(function () { }); }
      });
      ctx.on('click', '[data-mj]', function (b) { InfoMajelis.buka(dataMajelis() || {}, b.dataset.mj, opsiMajelis()); });
      ctx.nanti(function () { muatInfoRm(ctx.el.querySelector('[data-info-majelis]')); Foto.isi(ctx.el); var sp = ctx.el.querySelector('[data-sampul]'); if (sp) Hiasan.fotoGrup(sp.querySelector('.hias'), DB.t.Grup.get(sp.dataset.sampul)); muatAktivitas(ctx.el.querySelector('[data-aktivitas]')); if (!ctx.arg[0] || menutup) return; if (laci && laci.idProfil === ctx.arg[0]) isiLaci(ctx.arg[0], true); else bukaLaci(ctx.arg[0]); });
    },
    /* hanya laci yang berganti; halaman di belakangnya tetap */
    perbarui: function (ctx) {
      menutup = false;
      if (ctx.arg[0]) { dorong = laci ? dorong + 1 : 1; bukaLaci(ctx.arg[0]); return; }
      if (laci) laci.tutup();
      MR.Router.segarkanDiam();   /* "Terakhir dibuka" ikut berubah */
    }
  });
})(window, document);
