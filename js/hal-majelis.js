/* =====================================================================
 * hal-majelis.js — Rilis 5: Majelis Taklim Ibadurrahman & Poin loyalitas.
 * Agenda (rutin/insidental, titik lokasi, radius, jam absen), daftar hadir,
 * foto absen, QR absensi mandiri, pindai ID Card, absen manual, cocokkan
 * nomor baru, dan papan poin.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;
  function lebar() { return W.innerWidth > 840; }
  var CARA = { MANDIRI: 'Mandiri', MANUAL: 'Manual', KARTU: 'Kartu' };
  var SUMBER = { HADIR: 'Hadir majelis', MENABUNG: 'Menabung', REFERAL: 'Referal', REPEAT: 'Repeat order' };
  function aturanMajelis() { var o = Data.pengaturanJson('majelis', {}) || {}; o.radius = +o.radius || 100; o.lokasi = Array.isArray(o.lokasi) ? o.lokasi : []; return o; }
  function aturanPoin() { return Object.assign({ hadir: 10, menabung: 1, referal: 50, repeat: 100, tabunganKelipatan: 100000, tabunganDasar: 'SEMUA' }, Data.pengaturanJson('poin', {}) || {}); }
  function statusAgenda(a) {
    if (a.status === 'BATAL') return ['Dibatalkan', 'kurang'];
    var now = B.hariIni() + ' ' + new Date().toTimeString().slice(0, 5);
    if (now < a.tanggal + ' ' + (a.jamBuka || '00:00')) return ['Akan datang', 'cek'];
    if (now <= a.tanggal + ' ' + (a.jamTutup || '23:59')) return ['Absen dibuka', 'lengkap'];
    return ['Selesai', 'netral'];
  }
  function urlAbsen(a) { return Keanggotaan.basisUrl() + 'absen/?a=' + encodeURIComponent(a.id) + '&k=' + encodeURIComponent(a.kunci || ''); }
  /* "lat, lng" atau tautan Google Maps → {lat, lng} */
  function bacaKoordinat(t) {
    t = String(t || '').trim(); if (!t) return null;
    var m = t.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || t.match(/[?&](?:q|query|ll)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/) || t.match(/(-?\d{1,2}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)/);
    if (!m) return null;
    var lat = +m[1], lng = +m[2];
    return Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat: lat, lng: lng } : null;
  }

  /* ---------- form agenda ---------- */
  function formAgenda(lama, salin) {
    var am = aturanMajelis(), a = lama || {}, koord = a.lat && a.lng ? a.lat + ', ' + a.lng : '';
    var tgl = salin ? B.tambahHari(a.tanggal, 7) : (a.tanggal || B.hariIni());
    var m = MR.UI.modal({ judul: lama && !salin ? 'Ubah agenda' : salin ? 'Duplikat agenda' : 'Agenda baru', lebar: true,
      isi: U.form([
        { k: 'jenis', label: 'Jenis', jenis: 'pilih', kosong: false, opsi: [['RUTIN', 'Rutin'], ['INSIDENTAL', 'Insidental']], nilai: a.jenis || 'RUTIN', lebar: 'l2' },
        { k: 'nama', label: 'Nama agenda', nilai: a.nama || '', wajib: true, maks: 120, ph: 'Kajian Ahad Pagi', lebar: 'l4' },
        { k: 'tanggal', label: 'Tanggal', jenis: 'tanggal', nilai: tgl, wajib: true, lebar: 'l2' },
        { k: 'jamMulai', label: 'Jam mulai', nilai: a.waktu ? String(a.waktu).slice(11, 16) : '07:00', ph: '07:00', lebar: 'l2' },
        { k: 'jamBuka', label: 'Absen dibuka', nilai: a.jamBuka || '06:30', ph: '06:30', lebar: 'l1' },
        { k: 'jamTutup', label: 'Absen ditutup', nilai: a.jamTutup || '09:00', ph: '09:00', lebar: 'l1' },
        { bagian: 'Lokasi absensi', ikon: 'map-pin' },
        { k: 'lokasi', label: 'Nama tempat', nilai: a.lokasi || '', maks: 120, ph: 'Masjid Ibadurrahman', saran: am.lokasi.map(function (l) { return l.nama; }), lebar: 'l3' },
        { k: 'radius', label: 'Radius (meter)', jenis: 'angka', nilai: a.radius || am.radius, lebar: 'l3' },
        { k: 'koordinat', label: 'Titik lokasi (lintang, bujur)', nilai: koord, ph: '-8.1201, 113.7442 atau tautan Google Maps', bantu: 'Kosongkan bila absen mandiri tidak perlu memeriksa lokasi.', lebar: 'l4' },
        { k: 'gps', label: ' ', jenis: 'html', html: '<button type="button" class="btn lebar-penuh" data-gps>' + ikon('locate-fixed') + 'Pakai lokasi saya</button>', lebar: 'l2' },
        { k: 'catatan', label: 'Catatan (opsional)', jenis: 'area', baris: 2, nilai: a.catatan || '', maks: 300 }
      ]),
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>Simpan</button>' });
    var f = m.el.querySelector('form');
    f.lokasi.addEventListener('change', function () { var l = am.lokasi.filter(function (x) { return x.nama === f.lokasi.value; })[0]; if (l) f.koordinat.value = l.lat + ', ' + l.lng; });
    m.el.querySelector('[data-gps]').onclick = function () {
      var b = this; if (!navigator.geolocation) { MR.UI.toast('Perangkat ini tidak mendukung lokasi.', 'warn'); return; }
      MR.UI.kerja(b, function () { return new Promise(function (ok, gagal) { navigator.geolocation.getCurrentPosition(ok, function () { gagal(new Error('Lokasi tidak dapat dibaca. Izinkan akses lokasi.')); }, { enableHighAccuracy: true, timeout: 15000 }); }); })
        .then(function (pos) { f.koordinat.value = pos.coords.latitude.toFixed(6) + ', ' + pos.coords.longitude.toFixed(6); MR.UI.toast('Lokasi terbaca (akurasi ± ' + Math.round(pos.coords.accuracy) + ' m).', 'ok'); }).catch(function () { });
    };
    m.el.querySelector('[data-ok]').onclick = function () {
      var d = U.bacaForm(f), k = bacaKoordinat(d.koordinat);
      if (d.koordinat && !k) { MR.UI.tandaiGalat(f, { koordinat: 'Format tidak dikenali. Contoh: -8.1201, 113.7442' }); return; }
      d.lat = k ? k.lat : ''; d.lng = k ? k.lng : ''; delete d.koordinat; delete d.gps;
      if (lama && !salin) d.id = lama.id;
      MR.UI.kerja(this, function () { return T('agenda.simpan', { data: d }); }, { form: f }).then(function (r) { m.tutup(); MR.UI.toast('Agenda disimpan.', 'ok'); location.hash = '#/majelis/' + r.agenda.id; MR.Router.segarkanDiam(); }).catch(function () { });
    };
  }
  function tampilQr(a) {
    var url = urlAbsen(a);
    var m = MR.UI.modal({ judul: 'QR absensi', sub: e(a.nama) + ' · ' + e(U.tgl(a.tanggal)), sempit: true,
      isi: '<div class="qr-absen" data-qr>' + MR.htmlPemuat('Menyiapkan QR…') + '</div><p class="redup teks-kecil" style="margin-top:10px">Cetak atau tampilkan QR ini di lokasi. Peserta memindai dengan kamera HP, mengisi nomor HP, mengizinkan lokasi, lalu berfoto.</p>' +
        '<div class="cari" style="margin-top:10px"><span>' + ikon('link') + '</span><input readonly value="' + e(url) + '" aria-label="Tautan absensi"></div>',
      kaki: '<button type="button" class="btn" data-salin>' + ikon('copy') + 'Salin tautan</button><button type="button" class="btn primer" data-unduh>' + ikon('download') + 'Unduh QR</button>' });
    var kanvas = null;
    Kartu.qrKanvas(url, 720, a.nama).then(function (c) { kanvas = c; var w = m.el.querySelector('[data-qr]'); if (w) w.innerHTML = '<img alt="QR absensi" src="' + c.toDataURL('image/png') + '">'; }).catch(function (er) { MR.UI.galat(er); });
    m.el.querySelector('[data-salin]').onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(url) : Promise.reject()).then(function () { MR.UI.toast('Tautan disalin.', 'ok'); }, function () { MR.UI.toast('Salin manual dari kotak tautan.', 'warn'); }); };
    m.el.querySelector('[data-unduh]').onclick = function () { if (kanvas) kanvas.toBlob(function (b) { U.unduh(b, 'QR absensi ' + a.nama + ' ' + a.tanggal + '.png'); }); };
  }
  function cocokkan(k) {
    var tamu = {}; try { tamu = JSON.parse(k.dataTamu || '{}'); } catch (x) { }
    var m = MR.UI.modal({ judul: 'Cocokkan kehadiran', sub: 'Nomor ' + e(B.fmtHp(k.hp)) + ' belum terdaftar', sempit: true,
      isi: '<dl class="bi-dua"><dt>Nama diisi</dt><dd>' + U.nilai(tamu.nama) + '</dd><dt>Tanggal lahir</dt><dd>' + U.nilai(tamu.tglLahir ? U.tgl(tamu.tglLahir, 'panjang') : '') + '</dd><dt>Waktu</dt><dd>' + e(U.waktu(k.waktu)) + '</dd></dl>' +
        '<div class="tumpuk-8" style="margin-top:16px"><button type="button" class="btn lebar-penuh" data-pilih>' + ikon('search') + 'Pilih profil yang sudah ada</button>' +
        '<div class="form-bagian">Atau buat profil Taklim baru</div>' + U.form([{ k: 'nama', label: 'Nama lengkap', nilai: tamu.nama || '', wajib: true }, { k: 'jk', label: 'Jenis kelamin', jenis: 'pilih', opsi: [['L', 'Laki-laki'], ['P', 'Perempuan']], lebar: 'l3' }, { k: 'tglLahir', label: 'Tanggal lahir', jenis: 'tanggal', nilai: tamu.tglLahir || '', lebar: 'l3' }]) + '</div>',
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>' + ikon('user-plus') + 'Buat profil & sahkan</button>' });
    var selesai = function (r) { m.tutup(); MR.UI.toast('Kehadiran ' + (r.profil ? r.profil.nama : '') + ' disahkan.', 'ok'); MR.Router.segarkanDiam(); };
    m.el.querySelector('[data-pilih]').onclick = function () {
      U.pilihProfil({ judul: 'Profil untuk ' + B.fmtHp(k.hp), awal: false }).then(function (p) {
        if (!p || !p.id) return;
        T('hadir.cocokkan', { id: k.id, profilId: p.id }).then(function (r) { r.profil = r.profil || p; selesai(r); }, function (er) { MR.UI.galat(er); });
      });
    };
    m.el.querySelector('[data-ok]').onclick = function () {
      var f = m.el.querySelector('form'), d = U.bacaForm(f); d.id = k.id;
      MR.UI.kerja(this, function () { return T('hadir.cocokkan', d); }, { form: f }).then(selesai).catch(function () { });
    };
  }
  function batalHadir(k, nama) {
    var m = MR.UI.modal({ judul: 'Batalkan kehadiran', sub: e(nama), sempit: true, isi: U.form([{ k: 'alasan', label: 'Alasan', jenis: 'area', baris: 2, wajib: true, maks: 200, ph: 'Mis. foto bukan orang yang bersangkutan' }]) + '<p class="redup teks-kecil" style="margin-top:8px">Poin kehadiran ikut dibatalkan.</p>',
      kaki: '<button type="button" class="btn" data-tutup>Kembali</button><button type="button" class="btn bahaya" data-ok>Batalkan kehadiran</button>' });
    m.el.querySelector('[data-ok]').onclick = function () {
      var f = m.el.querySelector('form'), d = U.bacaForm(f);
      MR.UI.kerja(this, function () { return T('hadir.batal', { id: k.id, alasan: d.alasan }); }, { form: f }).then(function () { m.tutup(); MR.UI.toast('Kehadiran dibatalkan.', 'ok'); MR.Router.segarkanDiam(); }).catch(function () { });
    };
  }

  /* ================= halaman ================= */
  MR.Router.daftar('majelis', {
    judul: 'Majelis dan Poin', kerangka: 'tabel',
    render: function (ctx) {
      var poin = ctx.arg[0] === 'poin';
      ctx.el.innerHTML = '<div class="ruang' + ((poin ? ctx.arg[1] : ctx.arg[0]) ? ' ada-rincian' : '') + '"><section class="panel panel-daftar"><div class="panel-kepala"><h2>Majelis dan Poin</h2><div class="baris">' +
        (poin ? '<button type="button" class="btn kecil ikon" data-a="excel-poin" aria-label="Unduh Excel" title="Unduh Excel">' + ikon('download', 'kecil') + '</button>' + (Sesi.op() ? '<button type="button" class="btn kecil" data-a="hitung">' + ikon('refresh-cw', 'kecil') + 'Hitung ulang</button>' : '') :
          (Sesi.op() ? '<button type="button" class="btn primer kecil" data-a="baru">' + ikon('plus', 'kecil') + 'Agenda</button>' : '')) + '</div></div>' +
        '<div class="tumpuk-8" style="padding:0 16px 10px">' + Bar.html('majelis-poin', 'seg', '<a href="#/majelis" class="' + (poin ? '' : 'aktif') + '">Agenda</a><a href="#/majelis/poin" class="' + (poin ? 'aktif' : '') + '">Poin loyalitas</a>', { atr: 'role="group" aria-label="Majelis dan poin"' }) + (poin ? daftarPoinAtas(ctx) : '') + '</div>' +
        '<div class="gulir" data-gulir>' + (poin ? daftarPoin(ctx) : daftarAgenda(ctx)) + '</div></section><section data-rincian-wadah></section></div>';
      var inp = ctx.el.querySelector('[data-f=q]');
      if (inp) inp.addEventListener('input', MR.U.debounce(function () { ctx.st.qPoin = inp.value; MR.Router.segarkanDiam(); }, 160));
      ctx.aksi({
        baru: function () { formAgenda(null); },
        hitung: function (b) { MR.UI.kerja(b, function () { return T('poin.hitung', {}); }).then(function (r) { MR.UI.toast(r.jumlah ? r.jumlah + ' perubahan poin.' : 'Poin sudah sesuai aturan.', 'ok'); MR.Router.segarkanDiam(); }).catch(function () { }); },
        'excel-poin': function () { excelPoin(); },
        saringPoin: function (b) { ctx.st.saringPoin = b.dataset.v; MR.Router.segarkanDiam(); },
        lalu: function () { ctx.st.lalu = !ctx.st.lalu; MR.Router.segarkanDiam(); }
      });
      ctx.nanti(function () { Foto.isi(ctx.el); if (poin) gambarPoin(ctx, ctx.arg[1] || (lebar() ? ctx._pertama || '' : '')); else gambarAgenda(ctx, ctx.arg[0] || (lebar() ? ctx._pertama || '' : '')); });
    },
    perbarui: function (ctx) {
      if ((ctx.arg[0] === 'poin') !== !!ctx.el.querySelector('[data-f=q]')) return false;
      var poin = ctx.arg[0] === 'poin', id = poin ? ctx.arg[1] : ctx.arg[0];
      ctx.el.querySelector('.ruang').classList.toggle('ada-rincian', !!id);
      if (poin) gambarPoin(ctx, id || ''); else gambarAgenda(ctx, id || '');
    }
  });

  /* ---------- agenda ---------- */
  function daftarAgenda(ctx) {
    var hari = B.hariIni(), L = Data.L(), semua = Array.from(DB.t.Agenda.values());
    var datang = semua.filter(function (a) { return a.tanggal >= hari; }).sort(function (a, b) { return a.waktu < b.waktu ? -1 : 1; });
    var lalu = semua.filter(function (a) { return a.tanggal < hari; }).sort(function (a, b) { return a.waktu < b.waktu ? 1 : -1; });
    var list = datang.concat(ctx.st.lalu ? lalu : lalu.slice(0, 12));
    ctx._pertama = (list[0] || {}).id || '';
    var pilih = ctx.arg[0] || (lebar() ? ctx._pertama : '');
    if (!list.length) return U.kosong('calendar-days', 'Belum ada agenda', Sesi.op() ? 'Buat agenda Majelis Taklim Ibadurrahman, lalu bagikan QR absensinya.' : '');
    var kartu = function (a) {
      var h = (L.hadir.get(a.id) || []), sah = h.filter(function (k) { return k.status === 'SAH'; }).length, tunggu = h.filter(function (k) { return k.status === 'MENUNGGU'; }).length, s = statusAgenda(a);
      return '<a class="kd' + (a.id === pilih ? ' pilih' : '') + '" href="#/majelis/' + e(a.id) + '" data-pilih-id="' + e(a.id) + '"><div class="kd-atas"><span class="tgl-kotak"><b>' + e(a.tanggal.slice(8, 10)) + '</b><small>' + e(B.BULAN[+a.tanggal.slice(5, 7) - 1].slice(0, 3)) + '</small></span>' +
        '<div class="tumbuh"><div class="kd-nama">' + e(a.nama) + '</div><div class="kd-sub">' + ikon('clock', 'kecil') + ' ' + e(String(a.waktu).slice(11, 16)) + (a.lokasi ? ' · ' + e(a.lokasi) : '') + '</div></div></div>' +
        '<div class="kd-bawah"><span class="status ' + s[1] + '">' + s[0] + '</span><span class="chip isi">' + (a.jenis === 'RUTIN' ? 'Rutin' : 'Insidental') + '</span><span class="kanan angka-kecil">' + sah + ' hadir' + (tunggu ? ' · ' + tunggu + ' menunggu' : '') + '</span></div></a>';
    };
    return (datang.length ? '<div class="menu-grup" style="padding:4px 18px">Mendatang & hari ini</div>' + datang.map(kartu).join('') : '') +
      (lalu.length ? '<div class="menu-grup" style="padding:10px 18px 4px">Sudah lewat</div>' + (ctx.st.lalu ? lalu : lalu.slice(0, 12)).map(kartu).join('') + (lalu.length > 12 ? '<button type="button" class="btn lebar-penuh" data-a="lalu">' + (ctx.st.lalu ? 'Ringkas' : 'Tampilkan semua (' + lalu.length + ')') + '</button>' : '') : '');
  }
  function gambarAgenda(ctx, id) {
    var w = ctx.el.querySelector('[data-rincian-wadah]'); if (!w) return;
    ctx.el.querySelectorAll('[data-pilih-id]').forEach(function (k) { k.classList.toggle('pilih', k.getAttribute('data-pilih-id') === id); });
    var a = DB.t.Agenda.get(id);
    if (!a) { w.innerHTML = '<div class="panel panel-rincian">' + U.kosong('calendar-days', 'Pilih agenda', 'Daftar hadir, foto absen, dan QR absensi tampil di sini.') + '</div>'; return; }
    var L = Data.L(), h = L.hadir.get(id) || [], s = statusAgenda(a), tab = ctx.st.tabAgenda || 'hadir', op = Sesi.op();
    var sah = h.filter(function (k) { return k.status === 'SAH'; }).sort(function (x, y) { return x.waktu < y.waktu ? 1 : -1; }), tunggu = h.filter(function (k) { return k.status === 'MENUNGGU'; }), batal = h.filter(function (k) { return k.status === 'BATAL'; });
    if (tab === 'tunggu' && !tunggu.length) tab = 'hadir';
    var baris = function (k) {
      var p = k.profilId ? DB.t.Profil.get(k.profilId) : null, tamu = {}; try { tamu = JSON.parse(k.dataTamu || '{}'); } catch (x) { }
      var nama = p ? p.nama : (tamu.nama || B.fmtHp(k.hp)), ag = p ? Data.T().agt.get(p.id) : null;
      return '<div class="hadir-baris">' + U.avatar(p || { nama: nama }, p ? 'kecil' : 'kecil emas') + '<div class="tumbuh"><b>' + (p ? '<a href="#/jamaah/' + e(p.id) + '">' + e(nama) + '</a>' : e(nama)) + '</b><small>' + e(String(k.waktu).slice(11, 16)) + ' · ' + e(CARA[k.cara] || k.cara) +
        (k.cara === 'MANDIRI' && +k.jarak ? ' · ' + U.angka(k.jarak) + ' m' : '') + (ag && ag.status === 'AKTIF' ? ' · ' + e(ag.kodeIti) : '') + (k.status === 'MENUNGGU' ? ' · ' + e(B.fmtHp(k.hp)) + (tamu.tglLahir ? ' · lahir ' + e(U.tgl(tamu.tglLahir)) : '') : '') + (k.status === 'BATAL' ? ' · ' + e(k.catatan) : '') + '</small></div>' +
        '<div class="baris">' + (k.fotoId ? '<button type="button" class="btn kecil ikon" data-m="foto" data-id="' + e(k.id) + '" aria-label="Lihat foto absen" title="Foto absen">' + ikon('camera', 'kecil') + '</button>' : '') +
        (op && k.status === 'MENUNGGU' ? '<button type="button" class="btn kecil primer" data-m="cocok" data-id="' + e(k.id) + '">Cocokkan</button>' : '') +
        (op && k.status === 'SAH' ? '<button type="button" class="btn kecil ikon" data-m="batal" data-id="' + e(k.id) + '" aria-label="Batalkan kehadiran" title="Batalkan">' + ikon('x', 'kecil') + '</button>' : '') + '</div></div>';
    };
    var isiTab = tab === 'tunggu' ? tunggu : tab === 'batal' ? batal : sah;
    w.innerHTML = '<div class="panel panel-rincian"><a class="btn kecil kembali-hp" href="#/majelis" style="margin-bottom:12px">' + ikon('arrow-left') + 'Kembali</a>' +
      '<div class="baris renggang bungkus" style="align-items:flex-start"><div class="tumbuh" style="flex:1 1 240px"><div class="baris bungkus"><h1>' + e(a.nama) + '</h1><span class="status ' + s[1] + '">' + s[0] + '</span></div>' +
      '<p class="redup" style="margin-top:6px">' + e(U.tgl(a.tanggal, 'panjang')) + ' · ' + e(String(a.waktu).slice(11, 16)) + ' · ' + (a.jenis === 'RUTIN' ? 'Rutin' : 'Insidental') + ' · ' + e(a.id) + '</p></div>' +
      '<div class="baris bungkus">' + (op && a.status !== 'BATAL' ? '<button type="button" class="btn kecil primer" data-m="pindai">' + ikon('scan-line', 'kecil') + 'Pindai kartu</button><button type="button" class="btn kecil" data-m="manual">' + ikon('user-check', 'kecil') + 'Absen manual</button>' : '') +
      (a.status !== 'BATAL' ? '<button type="button" class="btn kecil" data-m="qr">' + ikon('qr-code', 'kecil') + 'QR absensi</button>' : '') +
      '<button type="button" class="btn kecil ikon" data-m="lain" aria-label="Lainnya">' + ikon('ellipsis', 'kecil') + '</button></div></div>' +
      '<div class="info-grup" style="margin:16px 0"><div><small>Hadir sah</small><b>' + sah.length + '</b></div><div><small>Menunggu dicocokkan</small><b>' + tunggu.length + '</b></div><div><small>Jam absen</small><b>' + e(a.jamBuka) + '–' + e(a.jamTutup) + '</b></div>' +
      '<div><small>Tempat</small><b>' + U.nilai(a.lokasi) + '</b></div><div><small>Titik lokasi</small><b>' + (a.lat && a.lng ? '<a target="_blank" rel="noopener" href="https://www.google.com/maps?q=' + e(a.lat) + ',' + e(a.lng) + '">' + e((+a.lat).toFixed(5) + ', ' + (+a.lng).toFixed(5)) + '</a>' : '<span class="redup">Tanpa pemeriksaan lokasi</span>') + '</b></div><div><small>Radius</small><b>' + U.angka(a.radius) + ' m</b></div>' +
      (a.catatan ? '<div style="grid-column:1/-1"><small>Catatan</small><b>' + e(a.catatan) + '</b></div>' : '') + '</div>' +
      Bar.html('tab-agenda', 'tab-pil', [['hadir', 'Hadir (' + sah.length + ')'], ['tunggu', 'Menunggu (' + tunggu.length + ')'], ['batal', 'Dibatalkan (' + batal.length + ')']].filter(function (x) { return x[0] !== 'tunggu' || tunggu.length; }).map(function (x) { return '<button type="button" data-m="tab:' + x[0] + '" class="' + (tab === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join(''), { atr: 'aria-label="Daftar hadir"' }) +
      '<div class="ki" style="padding:6px 14px">' + (isiTab.length ? isiTab.map(baris).join('') : U.kosong(tab === 'hadir' ? 'users' : 'circle-check', tab === 'hadir' ? 'Belum ada yang hadir' : 'Kosong', tab === 'hadir' ? 'Kehadiran dari absen mandiri, pindai kartu, dan absen manual tampil di sini.' : '')) + '</div></div>';
    Foto.isi(w);
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-m]'); if (!b) return;
      var A = DB.t.Agenda.get(id), act = b.getAttribute('data-m'), K = b.getAttribute('data-id') ? DB.t.Kehadiran.get(b.getAttribute('data-id')) : null;
      if (act.indexOf('tab:') === 0) { ctx.st.tabAgenda = act.slice(4); gambarAgenda(ctx, id); return; }
      if (act === 'qr') tampilQr(A);
      else if (act === 'foto') Keanggotaan.lihatBukti('KEHADIRAN', K.id, 'Foto absen ' + String(K.waktu).slice(11, 16));
      else if (act === 'cocok') cocokkan(K);
      else if (act === 'batal') batalHadir(K, K.profilId && DB.t.Profil.get(K.profilId) ? DB.t.Profil.get(K.profilId).nama : K.hp);
      else if (act === 'pindai') Pindai.buka({ judul: 'Pindai ID Card', sub: e(A.nama), saatKode: function (kode) { return T('hadir.catat', { agendaId: A.id, kode: kode }, { diam: true }); }, saatSelesai: function () { MR.Router.segarkanDiam(); } });
      else if (act === 'manual') U.pilihProfil({ judul: 'Absen manual', sub: 'Cari jamaah yang hadir di ' + A.nama }).then(function (p) {
        if (!p || !p.id) return;
        T('hadir.catat', { agendaId: A.id, profilId: p.id }).then(function (r) { MR.UI.toast(r.sudah ? p.nama + ' sudah tercatat hadir.' : p.nama + ' tercatat hadir.', 'ok'); MR.Router.segarkanDiam(); }, function (er) { MR.UI.galat(er); });
      });
      else if (act === 'lain') U.menuTarik(b, [
        op ? { label: 'Ubah agenda', ikon: 'pencil', fn: function () { formAgenda(A); } } : null,
        op ? { label: 'Duplikat ke pekan depan', ikon: 'copy', fn: function () { formAgenda(A, true); } } : null,
        { label: 'Unduh daftar hadir (Excel)', ikon: 'download', fn: function () { excelHadir(A); } },
        op && A.status !== 'BATAL' ? { label: 'Buat QR baru (QR lama tidak berlaku)', ikon: 'refresh-cw', fn: function () { MR.UI.konfirmasi({ judul: 'Buat QR baru?', pesan: 'QR yang sudah dicetak atau dibagikan tidak bisa dipakai lagi.', ok: 'Buat QR baru' }).then(function (y) { if (y) T('agenda.status', { id: A.id, kunciBaru: true }).then(function (r) { tampilQr(r.agenda); }, function (er) { MR.UI.galat(er); }); }); } } : null,
        op ? { label: A.status === 'BATAL' ? 'Aktifkan kembali' : 'Batalkan agenda', ikon: A.status === 'BATAL' ? 'rotate-ccw' : 'ban', fn: function () { T('agenda.status', { id: A.id, batal: A.status !== 'BATAL' }).then(function () { MR.Router.segarkanDiam(); }, function (er) { MR.UI.galat(er); }); } } : null
      ].filter(Boolean));
    };
  }
  function excelHadir(a) {
    var baris = (Data.L().hadir.get(a.id) || []).sort(function (x, y) { return x.waktu < y.waktu ? -1 : 1; }).map(function (k, i) {
      var p = k.profilId ? DB.t.Profil.get(k.profilId) : null, tamu = {}; try { tamu = JSON.parse(k.dataTamu || '{}'); } catch (x) { }
      var ag = p ? Data.T().agt.get(p.id) : null;
      return [i + 1, p ? p.nama : tamu.nama || '', p ? p.id : '', ag && ag.status === 'AKTIF' ? ag.kodeIti : '', B.fmtHp(k.hp || (p && p.hp) || ''), String(k.waktu).slice(11, 16), CARA[k.cara] || k.cara, { SAH: 'Sah', MENUNGGU: 'Menunggu', BATAL: 'Batal' }[k.status], k.cara === 'MANDIRI' ? +k.jarak || 0 : '', k.catatan || ''];
    });
    U.excel('Daftar hadir ' + a.nama + ' ' + a.tanggal, 'Daftar hadir', 'DAFTAR HADIR ' + a.nama.toUpperCase() + ' · ' + B.fmtTanggal(a.tanggal), [['No', 5, 'angka'], ['Nama', 30], ['ID profil', 12], ['Kode ITI', 12], ['Nomor HP', 16], ['Jam', 8], ['Cara', 10], ['Status', 10], ['Jarak (m)', 10, 'angka'], ['Catatan', 26]], baris);
  }

  /* ---------- poin ---------- */
  function daftarPoinAtas(ctx) {
    var a = aturanPoin(), st = ctx.st; st.saringPoin = st.saringPoin || 'aktif';
    return '<div class="ringkas-mini poin-aturan"><div><small>Hadir</small><b>' + U.angka(a.hadir) + '</b></div><div title="Per kelipatan ' + e(U.rupiah(a.tabunganKelipatan)) + '"><small>Menabung</small><b>' + U.angka(a.menabung) + '</b></div><div><small>Referal</small><b>' + U.angka(a.referal) + '</b></div><div><small>Repeat</small><b>' + U.angka(a.repeat) + '</b></div></div>' +
      '<div class="cari"><span>' + ikon('search') + '</span><input type="search" data-f="q" placeholder="Cari nama, kode ITI" value="' + e(st.qPoin || '') + '"></div>' +
      Bar.html('status-poin', 'seg', '<button type="button" data-a="saringPoin" data-v="aktif" class="' + (st.saringPoin === 'aktif' ? 'aktif' : '') + '">Poin aktif</button><button type="button" data-a="saringPoin" data-v="tertahan" class="' + (st.saringPoin === 'tertahan' ? 'aktif' : '') + '">Tertahan</button>', { atr: 'role="group" aria-label="Status poin"' });
  }
  function daftarPoin(ctx) {
    var L = Data.L(), T0 = Data.T(), q = B.normTeks(ctx.st.qPoin || '').toUpperCase(), k = ctx.st.saringPoin === 'tertahan' ? 'tertahan' : 'aktif', list = [];
    L.poin.forEach(function (o, pid) {
      if (!o[k]) return; var p = DB.t.Profil.get(pid); if (!p) return;
      var inf = T0.info.get(pid); if (q && inf && inf.cari.indexOf(q) < 0) return;
      list.push({ p: p, o: o, ag: T0.agt.get(pid) });
    });
    list.sort(function (a, b) { return b.o[k] - a.o[k] || (a.p.nama < b.p.nama ? -1 : 1); });
    ctx._pertama = (list[0] || { p: {} }).p.id || '';
    var pilih = ctx.arg[1] || (lebar() ? ctx._pertama : '');
    if (!list.length) return U.kosong('award', 'Belum ada poin', k === 'aktif' ? 'Poin dari kehadiran majelis, menabung, referal, dan repeat order tampil di sini.' : 'Catatan poin kehadiran non-anggota tampil di sini.');
    return list.slice(0, 200).map(function (x, i) {
      return '<a class="kd' + (x.p.id === pilih ? ' pilih' : '') + '" href="#/majelis/poin/' + e(x.p.id) + '" data-pilih-id="' + e(x.p.id) + '"><div class="kd-atas"><span class="peringkat">' + (i + 1) + '</span>' + U.avatar(x.p) +
        '<div class="tumbuh"><div class="kd-nama">' + e(x.p.nama) + '</div><div class="kd-sub">' + (x.ag && x.ag.status === 'AKTIF' ? e(x.ag.kodeIti) + ' · ' + e(U.jenisAnggota(x.ag.jenis)) : 'Belum menjadi anggota') + '</div></div><b class="poin-angka">' + U.angka(x.o[k]) + '</b></div></a>';
    }).join('');
  }
  function gambarPoin(ctx, pid) {
    var w = ctx.el.querySelector('[data-rincian-wadah]'); if (!w) return;
    ctx.el.querySelectorAll('[data-pilih-id]').forEach(function (k) { k.classList.toggle('pilih', k.getAttribute('data-pilih-id') === pid); });
    var p = DB.t.Profil.get(pid), o = Data.L().poin.get(pid);
    if (!p || !o) { w.innerHTML = '<div class="panel panel-rincian">' + U.kosong('award', 'Pilih jamaah', 'Rincian perolehan poin tampil di sini.') + '</div>'; return; }
    var ag = Data.T().agt.get(pid), list = o.list.slice().sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; });
    w.innerHTML = '<div class="panel panel-rincian"><a class="btn kecil kembali-hp" href="#/majelis/poin" style="margin-bottom:12px">' + ikon('arrow-left') + 'Kembali</a>' +
      '<div class="baris" style="gap:12px">' + U.avatar(p) + '<div class="tumbuh"><h1>' + e(p.nama) + '</h1><p class="redup"><a href="#/jamaah/' + e(p.id) + '">' + e(p.id) + '</a>' + (ag && ag.status === 'AKTIF' ? ' · ' + e(ag.kodeIti) : ' · belum menjadi anggota') + '</p></div></div>' +
      '<div class="info-grup" style="margin:16px 0"><div><small>Poin aktif</small><b>' + U.angka(o.aktif) + '</b></div><div><small>Poin tertahan</small><b>' + U.angka(o.tertahan) + '</b></div><div><small>Perolehan</small><b>' + list.length + '</b></div></div>' +
      (o.tertahan && !(ag && ag.status === 'AKTIF') ? '<p class="pemberitahuan">' + ikon('info') + 'Poin tertahan menjadi aktif saat ' + e(p.nama) + ' diaktifkan sebagai anggota.</p>' : '') +
      '<div class="ki" style="padding:4px 18px;margin-top:12px"><div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Tanggal</th><th>Sumber</th><th>Keterangan</th><th>Poin</th><th>Status</th></tr></thead><tbody>' + list.map(function (x) {
        return '<tr><td class="utama-m" data-l="Tanggal"><b>' + e(U.tgl(x.tanggal)) + '</b></td><td data-l="Sumber">' + e(SUMBER[x.sumber] || x.sumber) + '</td><td data-l="Keterangan">' + U.nilai(x.keterangan) + '</td><td data-l="Poin" class="angka">' + U.angka(x.jumlah) + '</td><td data-l="Status">' + (x.status === 'AKTIF' ? '<span class="status lengkap">Aktif</span>' : '<span class="status cek">Tertahan</span>') + '</td></tr>';
      }).join('') + '</tbody></table></div></div></div>';
    Foto.isi(w);
  }
  function excelPoin() {
    var L = Data.L(), T0 = Data.T(), baris = [];
    L.poin.forEach(function (o, pid) { var p = DB.t.Profil.get(pid); if (!p) return; var ag = T0.agt.get(pid); baris.push([p.nama, pid, ag && ag.status === 'AKTIF' ? ag.kodeIti : '', ag && ag.status === 'AKTIF' ? U.jenisAnggota(ag.jenis) : 'Belum anggota', o.aktif, o.tertahan, o.list.length]); });
    baris.sort(function (a, b) { return b[4] - a[4]; });
    U.excel('Poin loyalitas IBAD TOUR', 'Poin', 'POIN LOYALITAS', [['Nama', 30], ['ID profil', 12], ['Kode ITI', 12], ['Keanggotaan', 22], ['Poin aktif', 11, 'angka'], ['Poin tertahan', 13, 'angka'], ['Perolehan', 11, 'angka']], baris);
  }
  W.Majelis = { tampilQr: tampilQr, statusAgenda: statusAgenda, aturanPoin: aturanPoin };
})(window, document);
