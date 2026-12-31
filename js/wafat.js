/* =====================================================================
 * wafat.js — v2.9.0: penanganan jamaah wafat di App Kantor.
 * Lapor (RM/Operational) → sahkan/tolak (Operational) → batalkan bila salah · tindak lanjut peserta grup & dana ·
 * pindah nomor HP ke ahli waris · peringatan sebelum WhatsApp · tandai massal dari Excel · awalan Alm./Almh. di Log.
 * Awalan nama sendiri ada di Bersama.namaTampil (dipakai semua layar lewat UIX.nm).
 * ===================================================================== */
(function (W) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;
  var LOKASI = ['Dimakamkan di Makkah', 'Dimakamkan di Madinah'];
  function data(p) { var d = {}; try { d = JSON.parse(p.wafatData || '{}') || {}; } catch (x) { } d.riwayat = d.riwayat || []; d.tindak = d.tindak || {}; return d; }
  function pengguna(u) { var x = DB.t.Pengguna.get(u); return x ? x.nama : u || ''; }
  function langkahAkhir(p, aksi) { return data(p).riwayat.filter(function (r) { return r.aksi === aksi; }).pop() || {}; }
  function segar() { API.lupakan('log.daftar'); MR.Router.muatUlang(); if (W.App && App.saatData) App.saatData(); }
  function kirim(btn, aksi, isi, m, pesan, form) { return MR.UI.kerja(btn, function () { return T(aksi, isi, { batas: 120000 }); }, form ? { form: form } : {}).then(function (r) { if (m) m.tutup(true); if (pesan) MR.UI.toast(typeof pesan === 'function' ? pesan(r) : pesan, 'ok', { durasi: 5000 }); segar(); return r; }).catch(function () { }); }

  /* ---------- tanda di kepala profil ---------- */
  function kepala(p) {
    var op = Sesi.op(), rm = Sesi.rm(), d = data(p), akhir = d.riwayat[d.riwayat.length - 1] || {};
    if (!p.wafat) return akhir.aksi === 'TOLAK' && (op || rm) && B.selisihHari(String(akhir.w).slice(0, 10), B.hariIni()) <= 14 ? '<p class="pemberitahuan">' + ikon('circle-x') + '<span>Laporan wafat ditolak ' + e(pengguna(akhir.oleh)) + ': ' + e(akhir.ket) + '</span></p>' : '';
    var g = p.wafatGrup ? DB.t.Grup.get(p.wafatGrup) : null, us = B.usiaOrang(p), sah = p.wafat === 'WAFAT', tgl = p.wafatTgl ? B.fmtWafat(p.wafatTgl) : '';
    var baris = sah ? (tgl ? 'Wafat ' + tgl + (us != null && us >= 0 ? ', usia ' + us + ' tahun' : '') : 'Tanggal wafat belum diketahui') : (tgl ? 'Kabar wafat ' + tgl : 'Tanggal wafat belum diketahui');
    var ket = [p.wafatJalan === 'YA' ? 'Saat perjalanan' + (g ? ' ' + g.nama : '') : '', p.wafatLokasi].filter(Boolean).join(' · ');
    var asal = 'Kabar dari ' + String(B.SUMBER_WAFAT[p.wafatSumber] || 'sumber lain').replace(/^(Keluarga|Berita|Lainnya)$/, function (x) { return x === 'Lainnya' ? 'sumber lain' : x.toLowerCase(); }) + (sah ? ' · disahkan ' + pengguna(langkahAkhir(p, 'SAH').oleh) + ', ' + U.waktu(p.wafatSah) : ' · dilaporkan ' + pengguna(p.wafatOleh) + ', ' + U.waktu(p.wafatPada));
    var tb = !sah && op ? '<button type="button" class="btn kecil gelap" data-ra="wafat-sah">' + ikon('check', 'kecil') + 'Sahkan</button><button type="button" class="btn kecil" data-ra="wafat-tolak">Tolak</button>' : '';
    if (op || (rm && !sah && p.wafatOleh === Sesi.pengguna.username)) tb += '<button type="button" class="btn kecil" data-ra="wafat-ubah">' + ikon('pencil', 'kecil') + (sah || op ? 'Ubah' : 'Ubah laporan') + '</button>';
    return '<section class="wafat-ket' + (sah ? '' : ' lapor') + '" aria-label="Status wafat"><span class="wafat-ik">' + ikon(sah ? 'flower-2' : 'hourglass') + '</span><div class="tumbuh"><b>' + (sah ? B.sebutanWafat(p) : 'Dilaporkan wafat') + '</b><p>' + e(baris) + '</p>' + (ket ? '<p>' + e(ket) + '</p>' : '') +
      (p.wafatCatatan ? '<p class="wafat-cat">' + e(p.wafatCatatan) + '</p>' : '') + '<small>' + e(asal) + '</small>' + (sah ? '' : '<small>Menunggu pengesahan Operational. Pesan otomatis, follow up, dan tugasnya sudah dihentikan.</small>') + '</div>' + (tb ? '<div class="wafat-tb">' + tb + '</div>' : '') + '</section>';
  }
  function chip(p) { return !p || !p.wafat ? '' : p.wafat === 'WAFAT' ? '<span class="chip wafat">Wafat</span>' : '<span class="chip wafat lapor">Dilaporkan wafat</span>'; }

  /* ---------- yang perlu ditindaklanjuti Operational ---------- */
  function grupNanti(p) {
    if (p.wafat !== 'WAFAT') return []; var inf = Data.T().info.get(p.id), sejak = String(p.wafatSah).slice(0, 10), hari = Data.T().hari; if (!sejak || sejak > hari) sejak = hari;
    return ((inf || {}).riwayat || []).filter(function (r) { return r.tanggal && r.tanggal >= sejak && r.s.grupId !== p.wafatGrup; });
  }
  function dana(p) {
    if (p.wafat !== 'WAFAT' || data(p).tindak.dana) return null; var o = { TABUNGAN: 0, DP: 0, n: 0 };
    (Data.L().setoran.get(p.id) || []).forEach(function (x) { if (x.status === 'SAH') { o[x.jenis] = (o[x.jenis] || 0) + (+x.nominal || 0); o.n++; } });
    var lab = String(p.label || '').split(',').filter(function (x) { return x === 'TABURAH' || x === 'DP'; });
    return o.n || lab.length ? { teks: o.n ? [o.TABUNGAN ? 'tabungan ' + U.rupiah(o.TABUNGAN) : '', o.DP ? 'DP ' + U.rupiah(o.DP) : ''].filter(Boolean).join(', ') : 'berlabel ' + lab.map(function (x) { return x === 'DP' ? 'DP' : 'Taburah'; }).join(' dan ') } : null;
  }
  /* langkah di rincian profil */
  function langkah(p) {
    var out = [], op = Sesi.op();
    if (p.wafat !== 'WAFAT') return op ? [{ judul: 'Sahkan atau tolak laporan wafat', sub: 'Dilaporkan ' + pengguna(p.wafatOleh) + '. Pastikan kabarnya ke keluarga sebelum disahkan.', aksi: [['Sahkan', 'wafat-sah', 'gelap'], ['Tolak', 'wafat-tolak']] }] : [];
    if (op) {
      grupNanti(p).forEach(function (r) { out.push({ judul: 'Tindak lanjut peserta: ' + (r.g.nama || r.s.grupId), sub: 'Masih terdaftar untuk ' + U.tgl(r.tanggal) + '. Tentukan diganti, dibatalkan, atau dialihkan.', aksi: [['Tindak lanjuti', 'wafat-peserta:' + r.s.id, 'gelap']] }); });
      var d = dana(p); if (d) out.push({ judul: 'Tindak lanjut dana bersama ahli waris', sub: 'Tercatat ' + d.teks + '. Keuangannya tetap diproses di ERA HAJJ.', aksi: [['Catat hasilnya', 'wafat-dana', 'gelap']] });
    }
    if ((op || Sesi.rm()) && B.hpValid(p.hp)) out.push({ judul: 'Pindahkan nomor HP ke ahli waris', sub: 'Bila ' + B.fmtHp(p.hp) + ' sekarang dipakai keluarganya.', aksi: [['Pilih ahli waris', 'wafat-hp', 'gelap']] });
    return out;
  }
  /* tugas di Beranda (Operational) */
  function tugas(hari) {
    var out = [];
    DB.t.Profil.forEach(function (p) {
      if (!p.wafat || p.gabungKe) return; var dasar = { jenis: 'wafat', p: p, id: p.id, nama: U.nm(p), href: '#/beranda/' + p.id };
      if (p.wafat === 'DILAPORKAN') { out.push(Object.assign({ ket: 'Laporan wafat menunggu pengesahan · dari ' + pengguna(p.wafatOleh), mendesak: true, urut: -200 }, dasar)); return; }
      grupNanti(p).forEach(function (r) { var n = B.selisihHari(hari, r.tanggal); out.push(Object.assign({ ket: 'Tindak lanjut peserta (diganti, dibatalkan, atau dialihkan) · ' + (r.g.nama || r.s.grupId) + (n > 0 ? ' berangkat H-' + n : n === 0 ? ' berangkat hari ini' : ' sudah berangkat'), mendesak: n <= 30, urut: n - 1 }, dasar)); });
      var d = dana(p); if (d) out.push(Object.assign({ ket: 'Tindak lanjut dana bersama ahli waris · ' + d.teks, mendesak: false, urut: 5 }, dasar));
    });
    return out;
  }

  /* ---------- lapor & ubah ---------- */
  function lapor(p) {
    var baru = !p.wafat, op = Sesi.op(), t = String(p.wafatTgl || ''), kini = +B.hariIni().slice(0, 4), inf = Data.T().info.get(p.id) || { riwayat: [] }, th = [], ikut = {};
    for (var y = kini; y >= kini - 40; y--) th.push(String(y)); if (t && th.indexOf(t.slice(0, 4)) < 0) th.push(t.slice(0, 4));
    var g1 = inf.riwayat.filter(function (r) { return r.g.id && !ikut[r.g.id] && (ikut[r.g.id] = 1); }).map(function (r) { return r.g; }), g2 = Array.from(DB.t.Grup.values()).filter(function (g) { return !ikut[g.id] && g.arsip !== 'YA'; }).sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; });
    var m = MR.UI.modal({ judul: baru ? 'Laporkan wafat' : 'Ubah data wafat', sub: e(p.nama) + ' · ' + e(p.id), isi: (baru ? '<p class="redup teks-kecil" style="margin-bottom:14px">Datanya tidak dihapus. Sejak dilaporkan, ucapan ulang tahun, follow up, dan tugasnya langsung berhenti' + (op ? '.' : ', lalu Operational mengesahkan.') + '</p>' : '') + U.form([
      { k: 'hr', label: 'Tanggal wafat', jenis: 'pilih', kosong: 'Tanggal', opsi: Array.from({ length: 31 }, function (_, i) { return [(i < 9 ? '0' : '') + (i + 1), String(i + 1)]; }), nilai: t.slice(8, 10), lebar: 'l2', bantu: 'Boleh hanya bulan dan tahun.' },
      { k: 'bl', label: 'Bulan', jenis: 'pilih', kosong: 'Bulan', opsi: B.BULAN.map(function (b, i) { return [(i < 9 ? '0' : '') + (i + 1), b]; }), nilai: t.slice(5, 7), lebar: 'l2' },
      { k: 'th', label: 'Tahun', jenis: 'pilih', kosong: 'Belum diketahui', opsi: th, nilai: t.slice(0, 4), lebar: 'l2' },
      { k: 'sumber', label: 'Sumber informasi', jenis: 'pilih', opsi: Object.keys(B.SUMBER_WAFAT).map(function (k) { return [k, B.SUMBER_WAFAT[k]]; }), nilai: p.wafatSumber || (baru && Sesi.rm() ? 'RM' : ''), wajib: true },
      { k: 'jalan', label: 'Tempat wafat', jenis: 'saklar', teks: 'Wafat saat perjalanan', nilai: p.wafatJalan },
      { k: 'grup', label: 'Grup keberangkatan', jenis: 'pilih', kosong: '— Pilih grup —', opsi: g1.concat(g2).map(function (g) { return [g.id, g.nama + (g.tanggal ? ' · ' + B.fmtTanggal(g.tanggal, 'pendek') : '')]; }), nilai: p.wafatGrup || '', lebar: 'l3' },
      { k: 'lokasi', label: 'Lokasi', nilai: p.wafatLokasi || '', maks: 120, saran: LOKASI, ph: 'Mis. Dimakamkan di Makkah', lebar: 'l3' },
      { k: 'catatan', label: 'Catatan (opsional)', jenis: 'area', baris: 2, maks: 500, nilai: p.wafatCatatan || '' }]),
      kaki: '<button type="button" class="btn" data-tutup>Batal</button>' + (op && p.wafat !== 'WAFAT' ? '<button type="button" class="btn" data-ok>' + (baru ? 'Laporkan saja' : 'Simpan') + '</button><button type="button" class="btn primer" data-sah>' + ikon('check') + (baru ? 'Laporkan & sahkan' : 'Simpan & sahkan') + '</button>' : '<button type="button" class="btn primer" data-ok>' + (baru ? 'Laporkan' : 'Simpan') + '</button>') });
    var f = m.el.querySelector('form'), buka = function () { ['grup', 'lokasi'].forEach(function (k) { f.querySelector('[data-k=' + k + ']').hidden = !f.jalan.checked; }); }; f.jalan.onchange = buka; buka();
    function simpan(btn, sahkan) {
      var d = U.bacaForm(f), g = {}; if ((d.hr || d.bl) && !d.th) g.th = 'Isi tahunnya juga.'; else if (d.hr && !d.bl) g.bl = 'Isi bulannya juga.'; else if (d.hr && !B.parseTanggal(d.th + '-' + d.bl + '-' + d.hr)) g.hr = 'Tanggal ini tidak ada di bulan itu.';
      if (!d.sumber) g.sumber = 'Pilih sumber informasinya.'; if (d.jalan === 'YA' && !d.grup && !d.lokasi) g.lokasi = 'Isi grup atau lokasinya.'; if (Object.keys(g).length) { MR.UI.tandaiGalat(f, g); return; }
      var isi = { id: p.id, versi: p.versi, sahkan: !!sahkan, data: { tgl: d.th ? d.th + (d.bl ? '-' + d.bl + (d.hr ? '-' + d.hr : '') : '') : '', sumber: d.sumber, jalan: d.jalan === 'YA' ? 'YA' : '', grup: d.grup, lokasi: d.lokasi, catatan: d.catatan } };
      var jalan = function (b) { MR.UI.kerja(b, function () { return T('wafat.simpan', isi, { batas: 120000 }); }, {}).then(function () { m.tutup(true); MR.UI.toast(sahkan ? 'Status wafat disahkan.' : baru ? 'Laporan wafat tersimpan' + (op ? '.' : ' dan menunggu pengesahan Operational.') : 'Data wafat disimpan.', 'ok', { durasi: 5000 }); segar(); }).catch(function (er) { if (er && er.fields) MR.UI.tandaiGalat(f, er.fields.tgl ? Object.assign({ hr: er.fields.tgl }, er.fields) : er.fields); }); };
      if (sahkan) konfirmasiSah(p, function (b, mk) { mk.tutup(true); jalan(btn); void b; }); else jalan(btn);
    }
    m.el.querySelector('[data-ok]').onclick = function () { simpan(this, false); }; var s = m.el.querySelector('[data-sah]'); if (s) s.onclick = function () { simpan(this, true); };
  }

  /* ---------- sahkan, tolak, batal ---------- */
  function akibat(p) {
    var ag = Data.T().agt.get(p.id), L = Data.L(), ak = DB.t.AkunPortal.get(p.id), tp = DB.t.TautanPortal.get(p.id), pn = L.poin.get(p.id), kl = 0, o = [], hari = Data.T().hari; DB.t.Klaim.forEach(function (k) { if (k.profilId === p.id && ['DIAJUKAN', 'DISETUJUI', 'DIPROSES', 'DIKIRIM', 'SIAP'].indexOf(k.status) > -1) kl++; });
    if (ag && ag.status === 'AKTIF') o.push('Keanggotaan ' + B.kodeAnggota(ag) + ' menjadi Nonaktif dan keluar dari leaderboard. Kodenya tidak dipakai ulang.');
    if ((ak && ak.aktif === 'YA') || (tp && tp.status === 'AKTIF')) o.push('Akses portal ditutup' + (tp && tp.status === 'AKTIF' ? ', kartu dan magic link dicabut' : '') + '.');
    if (kl) o.push(kl + ' klaim poin yang masih berjalan dibatalkan, poinnya kembali.'); if (pn && (pn.aktif || pn.tertahan)) o.push('Poin dibekukan: tidak hangus dan tidak dialihkan.');
    var n = (Data.T().info.get(p.id) || { riwayat: [] }).riwayat.filter(function (r) { return r.tanggal >= hari && r.s.grupId !== p.wafatGrup; }).length; if (n) o.push('Tugas baru di Beranda: tindak lanjut peserta di ' + n + ' grup yang akan berangkat.');
    if (dana(Object.assign({}, p, { wafat: 'WAFAT', wafatData: '' }))) o.push('Tugas baru di Beranda: tindak lanjut dana bersama ahli waris.');
    o.push('Namanya tampil dengan ' + (B.awalanWafat(Object.assign({}, p, { wafat: 'WAFAT' })).trim() || 'Alm.') + ' di aplikasi. Manifest dan berkas resmi tetap memakai nama asli.');
    return o;
  }
  function konfirmasiSah(p, ya) {
    var m = MR.UI.modal({ judul: 'Sahkan status wafat?', sub: e(p.nama) + ' · ' + e(p.id), sempit: true, isi: '<ul class="daftar-kurang">' + akibat(p).map(function (x) { return '<li class="netral">' + ikon('circle-dot') + '<span>' + e(x) + '</span></li>'; }).join('') + '</ul><p class="redup teks-kecil" style="margin-top:12px">Bila ternyata salah, statusnya bisa dibatalkan dari profil.</p>',
      kaki: '<button type="button" class="btn" data-tutup>Kembali</button><button type="button" class="btn primer" data-ok>' + ikon('check') + 'Sahkan</button>' });
    m.el.querySelector('[data-ok]').onclick = function () { ya(this, m); };
  }
  function sahkan(p) { konfirmasiSah(p, function (b, m) { kirim(b, 'wafat.putuskan', { id: p.id, sah: true }, m, 'Status wafat disahkan.'); }); }
  function beralasan(p, o) {
    var m = MR.UI.modal({ judul: o.judul, sub: e(U.nm(p)), sempit: true, isi: (o.ket ? '<p class="redup teks-kecil" style="margin-bottom:12px">' + o.ket + '</p>' : '') + U.form([{ k: 'alasan', label: 'Alasan', jenis: 'area', baris: 3, maks: 200, wajib: true, ph: o.ph }]), kaki: '<button type="button" class="btn" data-tutup>Kembali</button><button type="button" class="btn bahaya" data-ok>' + o.ok + '</button>' }), f = m.el.querySelector('form');
    m.el.querySelector('[data-ok]').onclick = function () { var a = f.alasan.value.trim(); if (a.length < 5) { MR.UI.tandaiGalat(f, { alasan: 'Tulis alasannya (minimal 5 huruf).' }); return; } kirim(this, o.aksi, Object.assign({ id: p.id, alasan: a }, o.isi || {}), m, o.pesan, f); };
  }
  function tolak(p) { beralasan(p, { judul: 'Tolak laporan wafat', ket: 'Pesan otomatis dan follow up-nya berjalan lagi. Alasan ini terlihat oleh pelapor.', ph: 'Mis. salah orang, jamaahnya sehat', ok: 'Tolak laporan', aksi: 'wafat.putuskan', isi: { sah: false }, pesan: 'Laporan wafat ditolak.' }); }
  function batal(p) {
    var sah = p.wafat === 'WAFAT';
    beralasan(p, { judul: 'Batalkan status wafat', ket: sah ? 'Keanggotaan, akses portal, kartu, dan poin yang ditutup karena wafat dikembalikan. Klaim yang sudah dibatalkan dan peserta yang sudah dikeluarkan dari grup tidak kembali otomatis.' : 'Pesan otomatis, follow up, dan tugasnya berjalan lagi.', ph: 'Mis. ternyata orang lain dengan nama yang sama', ok: 'Batalkan status', aksi: 'wafat.batal', pesan: function (r) { return 'Status wafat dibatalkan' + (r.pulih && r.pulih.length ? ': ' + r.pulih.join(', ') : '') + '.'; } });
  }

  /* ---------- tindak lanjut ---------- */
  function tindakPeserta(p, id) {
    var s = DB.t.Peserta.get(id), g = s && DB.t.Grup.get(s.grupId), ganti = null; if (!s || !g) { MR.UI.toast('Peserta ini sudah tidak ada di grup.', 'warn'); MR.Router.segarkanDiam(); return; }
    var PIL = [['DIGANTI', 'Diganti', 'Orang lain berangkat di tempatnya.'], ['DIBATALKAN', 'Dibatalkan', 'Tempatnya dikosongkan.'], ['DIALIHKAN', 'Dialihkan', 'Haknya dipakai ahli waris di keberangkatan lain.']];
    var m = MR.UI.modal({ judul: 'Tindak lanjut peserta', sub: e(U.nm(p)) + ' · ' + e(g.nama) + ' · ' + e(U.tgl(g.tanggal)), sempit: true, isi: '<form class="form" novalidate onsubmit="return false"><div class="fld" data-k="hasil"><span class="label-fld">Hasil pembicaraan dengan keluarga</span><div class="wafat-pil" role="radiogroup">' + PIL.map(function (x) { return '<label><input type="radio" name="hasil" value="' + x[0] + '"><span><b>' + x[1] + '</b><small>' + x[2] + '</small></span></label>'; }).join('') + '</div><span class="galat"></span></div>' +
      '<div class="fld" data-k="penggantiId" hidden><span class="label-fld">Penggantinya</span><button type="button" class="btn lebar-penuh" data-orang>' + ikon('user-plus') + '<span data-nm>Pilih orang…</span></button><span class="galat"></span></div>' + '<div class="fld" data-k="catatan"><label for="wf-cat">Catatan</label><textarea class="inp" id="wf-cat" name="catatan" rows="2" maxlength="300" placeholder="Mis. digantikan anaknya, sudah disepakati keluarga"></textarea><span class="galat"></span></div></form>' +
      '<p class="redup teks-kecil" style="margin-top:12px">' + e(U.nm(p)) + ' dikeluarkan dari peserta grup ini, jadi tidak ikut di manifest. Hasilnya tercatat di Log.</p>', kaki: '<button type="button" class="btn" data-tutup>Kembali</button><button type="button" class="btn primer" data-ok>Simpan</button>' }), f = m.el.querySelector('form'), fg = f.querySelector('[data-k=penggantiId]');
    f.onchange = function (ev) { if (ev.target.name === 'hasil') fg.hidden = ev.target.value !== 'DIGANTI'; };
    f.querySelector('[data-orang]').onclick = function () { U.pilihProfil({ judul: 'Pilih pengganti', kecuali: (Data.T().pesertaGrup.get(g.id) || []).map(function (q) { return q.profilId; }).concat(Array.from(DB.t.Profil.values()).filter(function (q) { return q.wafat; }).map(function (q) { return q.id; })) }).then(function (x) { if (!x || !x.id) return; ganti = x; f.querySelector('[data-nm]').textContent = U.nm(x) + ' · ' + x.id; }); };
    m.el.querySelector('[data-ok]').onclick = function () {
      var h = (f.querySelector('[name=hasil]:checked') || {}).value, c = f.catatan.value.trim(), gl = {}; if (!h) gl.hasil = 'Pilih salah satu.'; if (h === 'DIGANTI' && !ganti) gl.penggantiId = 'Pilih orangnya.'; if (h === 'DIALIHKAN' && c.length < 5) gl.catatan = 'Tulis dialihkan ke siapa atau ke keberangkatan mana.'; if (Object.keys(gl).length) { MR.UI.tandaiGalat(f, gl); return; }
      kirim(this, 'wafat.tindak', { id: p.id, jenis: 'PESERTA', pesertaId: s.id, hasil: h, penggantiId: ganti ? ganti.id : '', catatan: c }, m, h === 'DIGANTI' ? U.nm(ganti) + ' menggantikan di ' + g.nama + '.' : 'Tindak lanjut peserta tersimpan.', f);
    };
  }
  function tindakDana(p) {
    var d = dana(p), m = MR.UI.modal({ judul: 'Tindak lanjut dana', sub: e(U.nm(p)), sempit: true, isi: (d ? '<p style="margin-bottom:12px">Tercatat di aplikasi: <b>' + e(d.teks) + '</b>.</p>' : '') + '<p class="redup teks-kecil" style="margin-bottom:12px">Pengembalian atau pengalihan uangnya tetap diproses di ERA HAJJ. Di sini cukup dicatat hasilnya supaya tugasnya selesai.</p>' + U.form([{ k: 'catatan', label: 'Hasil pembicaraan dengan ahli waris', jenis: 'area', baris: 3, maks: 300, wajib: true, ph: 'Mis. dikembalikan ke istri tanggal 5 Januari' }]), kaki: '<button type="button" class="btn" data-tutup>Kembali</button><button type="button" class="btn primer" data-ok>Tandai selesai</button>' }), f = m.el.querySelector('form');
    m.el.querySelector('[data-ok]').onclick = function () { var c = f.catatan.value.trim(); if (c.length < 5) { MR.UI.tandaiGalat(f, { catatan: 'Tulis hasilnya (minimal 5 huruf).' }); return; } kirim(this, 'wafat.tindak', { id: p.id, jenis: 'DANA', catatan: c }, m, 'Tindak lanjut dana selesai.', f); };
  }
  function pindahHp(p) {
    var kel = (Data.T().hub.get(p.id) || []).map(function (r) { return { r: r, x: DB.t.Profil.get(r.lain) }; }).filter(function (o) { return o.x && !o.x.wafat && o.x.arsip !== 'YA'; });
    if (!kel.length) { MR.UI.konfirmasi({ judul: 'Belum ada keluarga yang tertaut', pesan: 'Nomor HP hanya bisa dipindahkan ke keluarga yang sudah ditautkan di profil ini.' + (Sesi.op() ? '' : ' Minta Operational menautkannya dulu.'), ok: Sesi.op() ? 'Tautkan keluarga' : 'Mengerti' }).then(function (y) { if (y && Sesi.op()) Rincian.tautkan(p); }); return; }
    var m = MR.UI.modal({ judul: 'Pindahkan nomor HP', sub: e(B.fmtHp(p.hp)) + ' dari ' + e(U.nm(p)), sempit: true, isi: '<form class="form" onsubmit="return false"><div class="fld" data-k="keId"><span class="label-fld">Pindahkan ke</span><div class="wafat-pil">' + kel.map(function (o, i) { return '<label><input type="radio" name="ke" value="' + e(o.x.id) + '"' + (kel.length === 1 && !i ? ' checked' : '') + '><span><b>' + e(o.x.nama) + '</b><small>' + e(o.r.jenis) + ' · ' + (o.x.hp ? 'nomornya sekarang ' + e(B.fmtHp(o.x.hp)) : 'belum punya nomor') + '</small></span></label>'; }).join('') + '</div><span class="galat"></span></div></form><p class="pemberitahuan" data-ganti hidden style="margin-top:12px"></p>', kaki: '<button type="button" class="btn" data-tutup>Kembali</button><button type="button" class="btn primer" data-ok>Pindahkan</button>' }), f = m.el.querySelector('form'), w = m.el.querySelector('[data-ganti]');
    function pilih() { var i = (f.querySelector('[name=ke]:checked') || {}).value; return i && DB.t.Profil.get(i); }
    function info() { var x = pilih(), ada = x && x.hp && B.normHp(x.hp) !== B.normHp(p.hp); w.hidden = !ada; if (ada) w.innerHTML = ikon('info') + '<span>Nomor lama ' + e(x.nama) + ' (' + e(B.fmtHp(x.hp)) + ') akan diganti. Nomor lamanya tetap tercatat di Log.</span>'; return ada; }
    f.onchange = info; info();
    m.el.querySelector('[data-ok]').onclick = function () { var x = pilih(); if (!x) { MR.UI.tandaiGalat(f, { keId: 'Pilih ahli warisnya.' }); return; } kirim(this, 'wafat.pindahHp', { id: p.id, keId: x.id, ganti: !!info() }, m, 'Nomor dipindahkan ke ' + x.nama + '.', f); };
  }

  /* ---------- peringatan sebelum WhatsApp ---------- */
  function izinWa(p) {
    if (!p || !p.wafat) return Promise.resolve(true);
    return MR.UI.konfirmasi({ judul: p.wafat === 'WAFAT' ? 'Jamaah ini telah wafat' : 'Jamaah ini dilaporkan wafat', pesan: (p.wafat === 'WAFAT' ? 'Jamaah ini telah wafat; nomor mungkin dipakai keluarga.' : 'Jamaah ini dilaporkan wafat; nomor mungkin dipakai keluarga.') + ' Lanjutkan hanya bila pesannya memang untuk keluarganya.', ok: 'Tulis ke keluarga', batal: 'Batal' });
  }

  /* ---------- awalan di tulisan Log ----------
   * Log menyimpan nama asli. Awalan ditambahkan saat tampil bila log itu tentang orangnya (atau keluarganya), atau namanya hanya dimiliki satu orang. */
  var _alm = null;
  function teks(t, id) {
    t = String(t || ''); if (!t) return t;
    if (!_alm || _alm.versi !== DB.versi) { var n = {}, l = []; DB.t.Profil.forEach(function (p) { n[p.nama] = (n[p.nama] || 0) + 1; if (B.awalanWafat(p)) l.push(p); }); _alm = { versi: DB.versi, n: n, l: l.sort(function (a, b) { return b.nama.length - a.nama.length; }) }; }
    var pr = id && DB.t.Prospek.get(id), inti = pr ? pr.wafat || pr.profilId : id;          /* log Cold Prospek menunjuk ke orang yang sama */
    _alm.l.forEach(function (p) {
      if (p.nama.length < 3) return; var milik = p.id === inti || (inti && (Data.T().hub.get(inti) || []).some(function (h) { return h.lain === p.id; })); if (!milik && (_alm.n[p.nama] > 1 || p.nama.indexOf(' ') < 0)) return;
      t = t.replace(new RegExp(p.nama.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), milik ? 'gi' : 'g'), function (nm, i, semua) {
        var kiri = semua.slice(0, i), kanan = semua.slice(i + nm.length); if (/[A-Za-z']$|Almh?\. $/i.test(kiri) || /^[A-Za-z']/.test(kanan)) return nm;
        return !milik && (/(^|[^A-Z])[A-Z']{2,} $/.test(kiri) || /^ [A-Z']{2,}/.test(kanan)) ? nm : B.awalanWafat(p) + nm;          /* bagian dari nama orang lain yang lebih panjang */
      });
    });
    return t;
  }
  /* rincian perubahan di Log memakai nama kolom database → tulisan biasa */
  var KOLOM = { wafat: 'Status wafat', wafatTgl: 'Tanggal wafat', wafatSumber: 'Sumber kabar', wafatCatatan: 'Catatan wafat', wafatJalan: 'Saat perjalanan', wafatGrup: 'Grup saat wafat', wafatLokasi: 'Lokasi' };
  function kolom(k) { return KOLOM[k] || ''; }

  /* ================= Tandai massal dari Excel ================= */
  var KOL = [['nama', /^NAMA/], ['id', /^(ID ?PROFIL|ID ?JAMAAH|ID$)/], ['nik', /^(NIK|NO ?KTP)/], ['hp', /^(NO ?HP|HP|NOMOR ?HP|WA|NO ?WA|TELEPON)/], ['lahir', /^(TGL ?LAHIR|TANGGAL ?LAHIR|LAHIR)/], ['tgl', /(WAFAT|MENINGGAL|ALMARHUM)/], ['sumber', /^SUMBER/], ['catatan', /^(CATATAN|KETERANGAN|KET$)/]];
  function bacaExcel(X, buf) {
    var wb = X.read(buf, { type: 'array' }), rows = X.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], { header: 1, raw: true, defval: '' });
    for (var i = 0; i < Math.min(rows.length, 15); i++) { var peta = {}; rows[i].forEach(function (v, c) { var t = B.normTeks(String(v)); if (!t) return; KOL.some(function (k) { if (peta[k[0]] === undefined && k[1].test(t)) { peta[k[0]] = c; return true; } return false; }); }); if ((peta.nama !== undefined || peta.nik !== undefined) && peta.tgl !== undefined) return { rows: rows, awal: i + 1, peta: peta }; }
    throw new Error('Kolom tidak dikenali. Excel wajib punya baris judul dengan kolom Nama atau NIK, dan kolom Tanggal wafat.');
  }
  function siapkan(x) {
    var idx = { id: {}, nik: {}, nama: {} }, semua = [], out = [], dipakai = {};
    DB.t.Profil.forEach(function (p) { if (p.gabungKe || p.arsip === 'YA') return; semua.push(p); idx.id[p.id] = p; if (p.nik) idx.nik[p.nik] = p; var n = B.normNama(p.nama); (idx.nama[n] = idx.nama[n] || []).push(p); });
    x.rows.slice(x.awal).forEach(function (r, k) {
      var a = function (n) { return x.peta[n] === undefined ? '' : r[x.peta[n]]; }, nama = String(a('nama')).replace(/\s+/g, ' ').trim(), nik = B.normNik(a('nik')), id = String(a('id')).trim().toUpperCase(), hp = B.normHp(a('hp')), lahir = B.parseTanggal(a('lahir')); if (nama.length < 2 && !nik && !idx.id[id]) return;
      var mentah = String(a('tgl')).trim(), w = B.bacaWafat(a('tgl')); if (mentah && !w) return;          /* kolomnya berisi "tidak" / "hidup" */
      var sb = B.normTeks(String(a('sumber'))), b = { no: x.awal + 1 + k, nama: nama || nik, nik: nik, tgl: w ? w.tgl : '', tulis: w && w.tgl ? B.fmtWafat(w.tgl, 'pendek') : w && w.ragu ? mentah : '', sumber: /KELUARGA|ANAK|ISTRI|SUAMI/.test(sb) ? 'KELUARGA' : /^RM|RELATION/.test(sb) ? 'RM' : /BERITA|KORAN|MEDIA/.test(sb) ? 'BERITA' : 'LAINNYA', catatan: String(a('catatan')).trim().slice(0, 300), calon: [], cara: '' };
      if (idx.id[id]) { b.calon = [idx.id[id]]; b.cara = 'ID'; } else if (nik && idx.nik[nik]) { b.calon = [idx.nik[nik]]; b.cara = 'NIK'; }
      else if (nama) {
        var l = idx.nama[B.normNama(nama)] || [], tepat = l.filter(function (p) { return (hp && B.normHp(p.hp) === hp) || (lahir && p.tglLahir === lahir); }); if (tepat.length === 1) l = tepat;
        if (l.length) { b.calon = l; b.cara = 'nama'; } else { b.calon = semua.map(function (p) { return [B.miripNama(nama, p.nama), p]; }).filter(function (y) { return y[0] >= 0.82; }).sort(function (p, q) { return q[0] - p[0]; }).slice(0, 6).map(function (y) { return y[1]; }); b.mirip = b.calon.length > 0; }
        if (b.calon.length === 1 && nik && b.calon[0].nik && b.calon[0].nik !== nik) b.mirip = true;          /* NIK di Excel lain: orangnya harus dipastikan */
      }
      b.pid = b.calon.length === 1 && !b.mirip ? b.calon[0].id : ''; nilai(b, dipakai); b.ikut = b.st === 'COCOK'; if (b.pid) dipakai[b.pid] = b.no; out.push(b);
    });
    return out;
  }
  function nilai(b, dipakai) { var p = b.pid && DB.t.Profil.get(b.pid); b.st = p && p.wafat === 'WAFAT' ? 'SUDAH' : p && dipakai && dipakai[p.id] && dipakai[p.id] !== b.no ? 'GANDA' : b.tulis && !b.tgl ? 'TANGGAL' : p ? 'COCOK' : b.calon.length ? 'PILIH' : 'TIDAK'; }
  var ST = { COCOK: ['Cocok', 'lengkap'], PILIH: ['Pilih orangnya', 'cek'], TANGGAL: ['Tanggal belum terbaca', 'cek'], SUDAH: ['Sudah ditandai', 'netral'], GANDA: ['Dobel di Excel', 'kurang'], TIDAK: ['Tidak ditemukan', 'kurang'] };
  function massal() {
    var ok = function (x) { return '<li class="ok">' + ikon('circle-check') + '<span>' + x + '</span></li>'; };
    var m0 = MR.UI.modal({ judul: 'Tandai wafat dari Excel', sub: 'Untuk banyak jamaah sekaligus. Hasilnya diperiksa dulu sebelum disimpan.', sempit: true, isi: '<p>Siapkan Excel dengan baris judul. Kolom yang dibaca:</p><ul class="daftar-kurang" style="margin:10px 0">' + ok('<b>Nama</b> atau <b>NIK</b> (NIK lebih pasti)') + ok('<b>Tanggal wafat</b>, boleh hanya bulan dan tahun') + ok('<b>Tanggal lahir</b> atau <b>HP</b> bila ada, untuk membedakan nama yang sama') + ok('<b>Sumber</b> dan <b>Catatan</b> (boleh kosong)') + '</ul>',
      kaki: '<button type="button" class="btn" data-contoh>' + ikon('download') + 'Contoh Excel</button><button type="button" class="btn primer" data-ok>' + ikon('file-up') + 'Pilih berkas</button>' });
    m0.el.querySelector('[data-contoh]').onclick = function () { U.excel('Contoh tandai wafat', 'Wafat', 'CONTOH TANDAI WAFAT (hapus baris ini dan baris contoh)', [['Nama', 30], ['NIK', 20], ['Tanggal lahir', 15], ['Tanggal wafat', 18], ['Sumber', 14], ['Catatan', 30]], [['FULAN BIN FULAN', '', '01/02/1950', '12/03/2025', 'Keluarga', ''], ['FULANAH', '', '', 'Maret 2024', '', 'Hanya tahu bulannya']]); };
    m0.el.querySelector('[data-ok]').onclick = function () {
      U.pilihBerkas({ accept: '.xlsx,.xls,.csv' }).then(function (f) { return U.muatXlsx().then(function (X) { return f.arrayBuffer().then(function (buf) { return siapkan(bacaExcel(X, buf)); }); }); })
        .then(function (l) { if (!l.length) throw new Error('Tidak ada baris wafat yang bisa dibaca.'); m0.tutup(); tinjau(l); }).catch(function (er) { if (er) MR.UI.galat(er); });
    };
  }
  function tinjau(list) {
    var m = MR.UI.modal({ judul: 'Periksa sebelum ditandai', sub: 'Belum ada yang disimpan. Pastikan orangnya benar, lalu tandai.', lebar: true, isi: '<div data-isi></div>', kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok></button>' }), isi = m.el.querySelector('[data-isi]'), ok = m.el.querySelector('[data-ok]');
    function ulang() { var d = {}; list.forEach(function (b) { nilai(b, d); if (b.pid && !d[b.pid]) d[b.pid] = b.no; if (b.st !== 'COCOK') b.ikut = false; }); }
    function gambar() {
      var n = {}; list.forEach(function (b) { n[b.st] = (n[b.st] || 0) + 1; });
      isi.innerHTML = '<div class="info-grup" style="margin-bottom:12px">' + Object.keys(ST).filter(function (k) { return n[k]; }).map(function (k) { return '<div><small>' + ST[k][0] + '</small><b>' + n[k] + '</b></div>'; }).join('') + '</div><div class="tabel-wadah" style="max-height:400px"><table class="tabel responsif"><thead><tr><th>Ikut</th><th>Di Excel</th><th>Tanggal wafat</th><th>Data jamaah</th><th>Hasil</th></tr></thead><tbody>' + list.map(function (b, i) {
        var p = b.pid ? DB.t.Profil.get(b.pid) : null, g = p && (Data.T().info.get(p.id) || {}).terakhir, bisa = b.st === 'COCOK', opsi = b.calon.length > 1 || (b.mirip && b.calon.length);
        return '<tr class="' + (b.st === 'SUDAH' || b.st === 'GANDA' ? 'redup' : '') + '"><td data-l="Ikut"><input type="checkbox" data-ikut="' + i + '"' + (b.ikut ? ' checked' : '') + (bisa ? '' : ' disabled') + ' aria-label="Ikutkan ' + e(b.nama) + '"></td><td class="utama-m" data-l="Di Excel"><b>' + e(b.nama) + '</b><small class="redup" style="display:block">Baris ' + b.no + (b.nik ? ' · NIK ' + e(B.samarkanNik(b.nik)) : '') + '</small></td><td data-l="Tanggal wafat"><input class="inp kecil" data-tgl="' + i + '" value="' + e(b.tulis) + '" placeholder="Belum diketahui" aria-label="Tanggal wafat ' + e(b.nama) + '" style="width:138px' + (b.tulis && !b.tgl ? ';border-color:var(--bahaya)' : '') + '"></td><td data-l="Data jamaah">' +
          (opsi ? '<select class="inp kecil" data-calon="' + i + '" aria-label="Pilih orang"><option value="">Pilih…</option>' + b.calon.map(function (c) { return '<option value="' + e(c.id) + '"' + (c.id === b.pid ? ' selected' : '') + '>' + e(U.nm(c)) + ' · ' + e(c.id) + (c.tglLahir ? ' · lahir ' + e(U.tgl(c.tglLahir)) : '') + (c.kabupaten ? ' · ' + e(c.kabupaten) : '') + '</option>'; }).join('') + '</select>' : p ? '<span><a class="tautan" href="#/jamaah/' + e(p.id) + '" target="_blank" rel="noopener">' + e(U.nm(p)) + '</a><small class="redup" style="display:block">' + e([p.id, p.tglLahir ? 'lahir ' + U.tgl(p.tglLahir) : '', g ? g.g.nama : ''].filter(Boolean).join(' · ')) + '</small></span>' : '<button type="button" class="btn kecil" data-cari="' + i + '">' + ikon('search', 'kecil') + 'Cari orang</button>') +
          '</td><td data-l="Hasil"><span class="status ' + ST[b.st][1] + '">' + ST[b.st][0] + '</span></td></tr>';
      }).join('') + '</tbody></table></div>';
      var j = list.filter(function (b) { return b.ikut; }).length; ok.innerHTML = ikon('check') + 'Tandai ' + j + ' jamaah wafat'; ok.disabled = !j;
    }
    function lagi() { ulang(); var y = isi.querySelector('.tabel-wadah').scrollTop; gambar(); isi.querySelector('.tabel-wadah').scrollTop = y; }
    gambar();
    isi.addEventListener('change', function (ev) {
      var t = ev.target, b; if (t.hasAttribute('data-ikut')) list[+t.dataset.ikut].ikut = t.checked;
      else if (t.hasAttribute('data-calon')) { b = list[+t.dataset.calon]; b.pid = t.value; nilai(b); b.ikut = b.st === 'COCOK'; }
      else if (t.hasAttribute('data-tgl')) { b = list[+t.dataset.tgl]; b.tgl = B.parseWafat(t.value.trim()); b.tulis = b.tgl ? B.fmtWafat(b.tgl, 'pendek') : t.value.trim(); var dulu = b.st; nilai(b); if (dulu === 'TANGGAL' && b.st === 'COCOK') b.ikut = true; }
      lagi();
    });
    isi.addEventListener('click', function (ev) { var c = ev.target.closest('[data-cari]'); if (!c) return; var b = list[+c.dataset.cari]; U.pilihProfil({ judul: 'Siapa ' + b.nama + '?', sub: 'Cari orangnya di data jamaah.' }).then(function (p) { if (!p || !p.id) return; b.calon = [p]; b.mirip = false; b.pid = p.id; nilai(b); b.ikut = b.st === 'COCOK'; lagi(); }); });
    ok.onclick = function () {
      var kr = list.filter(function (b) { return b.ikut; });
      MR.UI.konfirmasi({ judul: 'Tandai ' + kr.length + ' jamaah wafat?', pesan: 'Statusnya langsung disahkan: pesan otomatis dan follow up berhenti, keanggotaan menjadi Nonaktif, dan akses portal ditutup. Datanya tidak dihapus dan tiap orang bisa dibatalkan dari profilnya.', ok: 'Tandai' }).then(function (ya) {
        if (!ya) return; m.tutup(); var pg = U.progres('Menandai ' + kr.length + ' jamaah');
        kirimMassal(kr.map(function (b) { return { no: b.no, id: b.pid, tgl: b.tgl, sumber: b.sumber, catatan: b.catatan }; }), '', function (n) { pg.atur(n, kr.length); }).then(function (h) {
          pg.tutup(); segar(); var gg = h.filter(function (x) { return x.status === 'GAGAL'; }), nm = {}; kr.forEach(function (b) { nm[b.no] = b.nama; });
          MR.UI.modal({ judul: 'Penandaan selesai', sempit: true, isi: '<p><b>' + h.filter(function (x) { return x.status === 'OK'; }).length + '</b> jamaah ditandai wafat' + (gg.length ? ', <b>' + gg.length + '</b> tidak berhasil:' : '. Lihat di Data Jamaah dengan saringan Status: Wafat.') + '</p>' + (gg.length ? '<ul class="daftar-kurang" style="margin-top:10px">' + gg.map(function (x) { return '<li>' + ikon('circle-alert') + '<span>' + e(nm[x.no]) + ' (baris ' + x.no + '): ' + e(x.pesan) + '</span></li>'; }).join('') + '</ul>' : '') });
        }).catch(function (er) { pg.tutup(); MR.UI.galat(er, 'Penandaan terhenti'); segar(); });
      });
    };
  }
  /* 10 orang sekali kirim supaya staf lain tidak menunggu lama */
  function kirimMassal(baris, imporId, maju) {
    var bagian = [], hasil = []; for (var i = 0; i < baris.length; i += 10) bagian.push(baris.slice(i, i + 10));
    return bagian.reduce(function (j, b) { return j.then(function () { return T('wafat.massal', { baris: b, imporId: imporId || undefined }, { diam: true, batas: 180000 }).then(function (r) { hasil = hasil.concat(r.hasil); if (maju) maju(hasil.length); }); }); }, Promise.resolve()).then(function () { return hasil; });
  }

  W.Wafat = { kepala: kepala, chip: chip, langkah: langkah, tugas: tugas, grupNanti: grupNanti, lapor: lapor, sahkan: sahkan, tolak: tolak, batal: batal, tindakPeserta: tindakPeserta, tindakDana: tindakDana, pindahHp: pindahHp, izinWa: izinWa, teks: teks, kolom: kolom, massal: massal, kirimMassal: kirimMassal };
})(window);
