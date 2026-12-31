/* =====================================================================
 * hal-majelis.js — Majelis Taklim Ibadurrahman: Agenda (kalender, berulang,
 * titik lokasi, radius, jam absen), Riwayat Agenda, daftar hadir, foto absen,
 * QR absensi mandiri, pindai ID Card, absen manual, cocokkan nomor baru.
 * Laporan & Analitik: hal-majelis-laporan.js · Meja Resepsionis: resepsi.js · Poin: hal-poin.js
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;
  function lebar() { return W.innerWidth > 840; }
  var CARA = { MANDIRI: 'Mandiri', MANUAL: 'Manual', KARTU: 'Kartu', NFC: 'Kartu NFC', TAMU: 'Peserta baru', IMPOR: 'Data lama' };
  var ASAL = { MANDIRI: '', KANTOR: '', RESEPSIONIS: 'resepsionis', IMPOR: '' };
  var JENIS = { RUTIN: 'Rutin', INSIDENTAL: 'Insidental', EVENT: 'Event' };
  function aturanMajelis() { var o = Data.pengaturanJson('majelis', {}) || {}; o.radius = +o.radius || 100; o.lokasi = Array.isArray(o.lokasi) ? o.lokasi : []; return o; }
  function aturanPoin() { return B.aturanPoin(Data.pengaturanJson('poin', {})); }
  function statusAgenda(a) {
    if (a.status === 'BATAL') return ['Dibatalkan', 'kurang'];
    var now = B.hariIni() + ' ' + new Date().toTimeString().slice(0, 5);
    if (now < a.tanggal + ' ' + (a.jamBuka || '00:00')) return ['Akan datang', 'cek'];
    if (now <= a.tanggal + ' ' + (a.jamTutup || '23:59')) return ['Absen dibuka', 'lengkap'];
    return ['Selesai', 'netral'];
  }
  /* yang ditulis "Tidak hadir": peserta majelis yang tidak absen di agenda yang sudah selesai → [profilId] */
  function agendaSelesai(a) { return B.agendaSelesai(a, B.hariIni(), new Date().toTimeString().slice(0, 5)); }
  function tidakHadir(a) {
    if (a.status === 'BATAL' || !agendaSelesai(a)) return [];
    var L = Data.L(), ada = {}; (L.hadir.get(a.id) || []).forEach(function (k) { if (k.status !== 'BATAL') ada[k.profilId] = 1; });
    return Object.keys(L.mulaiMajelis).filter(function (id) { return !ada[id] && L.mulaiMajelis[id] <= a.tanggal && !B.sesudahWafat(DB.t.Profil.get(id), a.tanggal); });
  }
  /* kehadiran satu orang di satu agenda → [tulisan, warna] */
  function kehadiran(pid, a, k) {
    if (k) return [k.cara === 'IMPOR' ? 'Hadir' : 'Hadir ' + String(k.waktu).slice(11, 16), 'lengkap'];          /* data lama: jam datangnya tidak diketahui */
    if (B.sesudahWafat(DB.t.Profil.get(pid), a.tanggal)) return ['Telah wafat', 'netral'];
    if (!agendaSelesai(a)) return ['Belum absen', 'cek'];
    return Data.L().mulaiMajelis[pid] > a.tanggal ? ['Belum terdaftar', 'netral'] : ['Tidak hadir', 'kurang'];
  }
  /* ['2026-12-02','2026-12-09'] → "2, 9 Des" */
  function tglKajian(l) {
    return (l || []).map(function (t, i) { var bl = B.BULAN[+t.slice(5, 7) - 1].slice(0, 3), lanjut = l[i + 1] && l[i + 1].slice(0, 7) === t.slice(0, 7); return (+t.slice(8, 10)) + (lanjut ? '' : ' ' + bl); }).join(', ');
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
  function tautanPoster(v) { return !v ? '' : /^https?:/.test(v) ? v : 'https://drive.google.com/thumbnail?id=' + v + '&sz=w1200'; }
  /* isian yang pernah dipakai, untuk saran ketikan (terbaru dulu) */
  function pernah(k) { var ada = {}; return Array.from(DB.t.Agenda.values()).sort(function (x, y) { return x.waktu < y.waktu ? 1 : -1; }).map(function (x) { return String(x[k] || '').trim(); }).filter(function (v) { if (!v || ada[v.toLowerCase()]) return false; return ada[v.toLowerCase()] = 1; }).slice(0, 30); }
  /* tombol unggah di bawah kolom poster/materi: berkas naik dulu, tautannya mengisi kolom */
  function tombolUnggah(f, k, id) {
    var w = f.querySelector('[data-k=' + k + ']'), x = D.createElement('div'), po = k === 'poster'; x.className = 'mj-unggah'; w.insertBefore(x, w.querySelector('.galat'));
    function gambar() { x.innerHTML = (po && f.poster.value.trim() ? InfoMajelis.gambar(f.poster.value.trim(), 200) : '') + '<button type="button" class="btn kecil" data-u>' + ikon('upload', 'kecil') + (po ? 'Unggah gambar' : 'Unggah berkas') + '</button>'; }
    gambar(); if (po) f.poster.addEventListener('change', gambar);
    x.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-u]'); if (!b) return;
      U.pilihBerkas({ accept: po ? 'image/jpeg,image/png' : 'application/pdf,image/jpeg,image/png' }).then(function (file) {
        if (!file) return;
        MR.UI.kerja(b, function () { return U.siapkanBerkas(file, { maks: 1600 }).then(function (bk) { if (po && bk.mime === 'application/pdf') throw new Error('Poster harus berupa gambar JPG atau PNG.'); return API.panggil('agenda.berkas', { jenis: po ? 'POSTER' : 'MATERI', id: id || '', nama: f.nama.value.trim(), berkas: { data: bk.data, mime: bk.mime } }, { batas: 120000 }).then(function (r) { r.nama = file.name; return r; }); }); }).then(function (r) {
          f[k].value = r.url; if (!po && !f.materiNama.value.trim()) f.materiNama.value = r.nama.replace(/\.[a-z0-9]+$/i, '').slice(0, 100); gambar();
          MR.UI.toast(r.pesan || ((po ? 'Poster' : 'Materi') + ' terunggah. Tekan Simpan untuk memakainya.'), r.pesan ? 'warn' : 'ok');
        }).catch(function () { });
      });
    });
  }
  function formAgenda(lama, salin, tglAwal) {
    var am = aturanMajelis(), a = lama || {}, koord = a.lat && a.lng ? a.lat + ', ' + a.lng : '';
    var tgl = salin ? B.tambahHari(a.tanggal, 7) : (a.tanggal || tglAwal || B.hariIni());
    var m = MR.UI.modal({ judul: lama && !salin ? 'Ubah agenda' : salin ? 'Duplikat agenda' : 'Agenda baru', lebar: true,
      isi: U.form([
        { bagian: 'Info kegiatan (tampil di semua beranda)', ikon: 'megaphone' },
        { k: 'nama', label: 'Judul kegiatan', nilai: a.nama || '', wajib: true, maks: 120, ph: 'Majelis Taklim Bulanan Ke-8' },
        { k: 'tanggal', label: 'Tanggal', jenis: 'tanggal', nilai: tgl, wajib: true, lebar: 'l3' },
        { k: 'jamMulai', label: 'Jam mulai', nilai: a.waktu ? String(a.waktu).slice(11, 16) : '07:00', ph: '07:00', lebar: 'l3' },
        { k: 'lokasi', label: 'Lokasi', nilai: a.lokasi || '', maks: 120, ph: 'Masjid Ibadurrahman', saran: am.lokasi.map(function (l) { return l.nama; }) },
        { k: 'narasumber', label: 'Narasumber', nilai: a.narasumber || '', maks: 120, ph: 'Ust. Fulan, M.Pd.I', saran: pernah('narasumber'), lebar: 'l3' },
        { k: 'kategori', label: 'Kategori kegiatan', nilai: a.kategori || '', maks: 40, ph: 'Tematik', saran: pernah('kategori'), bantu: 'Samakan untuk kegiatan yang sejenis.', lebar: 'l3' },
        { k: 'deskripsi', label: 'Deskripsi', jenis: 'area', baris: 3, nilai: a.deskripsi || '', maks: 1500, ph: 'Tema dan isi kajian' },
        { k: 'poster', label: 'Poster', nilai: salin ? '' : tautanPoster(a.poster), ph: 'Unggah gambar, atau tempel tautan', lebar: 'l3' },
        { k: 'materi', label: 'Materi', nilai: salin ? '' : a.materi || '', ph: 'Unggah PDF, atau tempel tautan', lebar: 'l3' },
        { k: 'materiNama', label: 'Nama materi', nilai: salin ? '' : a.materiNama || '', maks: 100, ph: 'Mis. Ringkasan kajian (PDF)', bantu: 'Tulisan di tombol materi.' },
        { bagian: 'Absensi', ikon: 'calendar-check' },
        { k: 'jenis', label: 'Jenis', jenis: 'pilih', kosong: false, opsi: [['RUTIN', 'Rutin'], ['INSIDENTAL', 'Insidental'], ['EVENT', 'Event']], nilai: a.jenis || 'RUTIN', lebar: 'l2' },
        { k: 'jamBuka', label: 'Absen dibuka', nilai: a.jamBuka || '06:30', ph: '06:30', lebar: 'l2' },
        { k: 'jamTutup', label: 'Absen ditutup', nilai: a.jamTutup || '09:00', ph: '09:00', lebar: 'l2' },
        { k: 'poinKhusus', label: 'Poin khusus event ini', jenis: 'saklar', teks: 'Beri poin berbeda dari aturan', nilai: String(a.poinHadir === undefined ? '' : a.poinHadir) !== '', lebar: 'l3', bantu: 'Mati: hadir mendapat ' + aturanPoin().hadir + ' poin sesuai Aturan Poin.' },
        { k: 'poinHadir', label: 'Poin per orang yang hadir', jenis: 'angka', nilai: a.poinHadir === undefined ? '' : a.poinHadir, lebar: 'l3', bantu: 'Dipakai persis, 0 = tanpa poin. Berlaku untuk kehadiran berikutnya.' }
      ].concat(lama && !salin ? [] : [
        { k: 'ulang', label: 'Berulang', jenis: 'pilih', kosong: 'Tidak berulang', opsi: [['PEKAN', 'Setiap pekan'], ['DUA_PEKAN', 'Setiap dua pekan'], ['BULAN', 'Setiap bulan (hari dan pekan yang sama)']], lebar: 'l3' },
        { k: 'ulangSampai', label: 'Berulang sampai', jenis: 'tanggal', nilai: B.tambahBulan(tgl, 3), lebar: 'l3' }
      ]).concat([
        { bagian: 'Titik lokasi absen mandiri', ikon: 'map-pin' },
        { k: 'koordinat', label: 'Titik lokasi (lintang, bujur)', nilai: koord, ph: '-8.1201, 113.7442 atau tautan Google Maps', bantu: 'Kosongkan bila absen mandiri tidak perlu memeriksa lokasi.' },
        { k: 'radius', label: 'Radius (meter)', jenis: 'angka', nilai: a.radius || am.radius, lebar: 'l3' },
        { k: 'gps', label: ' ', jenis: 'html', html: '<button type="button" class="btn lebar-penuh" data-gps>' + ikon('locate-fixed') + 'Pakai lokasi saya</button>', lebar: 'l3' },
        { k: 'catatan', label: 'Catatan kantor (tidak tampil di beranda)', jenis: 'area', baris: 2, nilai: a.catatan || '', maks: 300 }
      ])) + (lama && !salin && a.seri ? '<label class="baris" style="margin-top:14px"><span class="saklar"><input type="checkbox" data-berikutnya><i></i></span><span>Terapkan juga ke agenda berikutnya dalam seri ini (tanggal, poster, narasumber, deskripsi, dan materinya tetap)</span></label>' : ''),
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>Simpan</button>' });
    var f = m.el.querySelector('form');
    var kh = function () { f.querySelector('[data-k=poinHadir]').hidden = !f.poinKhusus.checked; }; f.poinKhusus.onchange = function () { kh(); if (this.checked) f.poinHadir.focus(); }; kh();
    tombolUnggah(f, 'poster', a.id); tombolUnggah(f, 'materi', a.id);
    f.lokasi.addEventListener('change', function () { var l = am.lokasi.filter(function (x) { return x.nama === f.lokasi.value; })[0]; if (l) f.koordinat.value = l.lat + ', ' + l.lng; });
    /* keterangan jumlah tanggal agenda berulang */
    if (f.ulang) {
      var ketUlang = function () {
        var w = f.querySelector('[data-k=ulangSampai]'), on = !!f.ulang.value; w.hidden = !on;
        var b = f.querySelector('[data-k=ulang] .bantu') || f.querySelector('[data-k=ulang]').insertBefore(D.createElement('span'), f.querySelector('[data-k=ulang] .galat')); b.className = 'bantu';
        var l = on && f.tanggal.value && f.ulangSampai.value >= f.tanggal.value ? B.tanggalBerulang(f.tanggal.value, f.ulang.value, f.ulangSampai.value) : [];
        b.textContent = !on ? 'Cocok untuk kajian rutin.' : l.length > 1 ? l.length + ' tanggal: ' + l.slice(0, 3).map(function (x) { return B.fmtTanggal(x, 'pendek'); }).join(', ') + (l.length > 3 ? ', …' : '') : 'Isi tanggal akhir sesudah tanggal agenda.';
      };
      ['ulang', 'ulangSampai', 'tanggal'].forEach(function (k) { f[k].addEventListener('change', ketUlang); }); ketUlang();
    }
    m.el.querySelector('[data-gps]').onclick = function () {
      var b = this; if (!navigator.geolocation) { MR.UI.toast('Perangkat ini tidak mendukung lokasi.', 'warn'); return; }
      MR.UI.kerja(b, function () { return new Promise(function (ok, gagal) { navigator.geolocation.getCurrentPosition(ok, function () { gagal(new Error('Lokasi tidak dapat dibaca. Izinkan akses lokasi.')); }, { enableHighAccuracy: true, timeout: 15000 }); }); })
        .then(function (pos) { f.koordinat.value = pos.coords.latitude.toFixed(6) + ', ' + pos.coords.longitude.toFixed(6); MR.UI.toast('Lokasi terbaca (akurasi ± ' + Math.round(pos.coords.accuracy) + ' m).', 'ok'); }).catch(function () { });
    };
    m.el.querySelector('[data-ok]').onclick = function () {
      var d = U.bacaForm(f), k = bacaKoordinat(d.koordinat);
      if (d.koordinat && !k) { MR.UI.tandaiGalat(f, { koordinat: 'Format tidak dikenali. Contoh: -8.1201, 113.7442' }); return; }
      d.lat = k ? k.lat : ''; d.lng = k ? k.lng : ''; delete d.koordinat; delete d.gps;
      if (d.poinKhusus === 'YA' && d.poinHadir === '') { MR.UI.tandaiGalat(f, { poinHadir: 'Isi jumlah poinnya, atau matikan saklarnya.' }); return; }
      if (d.poinKhusus !== 'YA') d.poinHadir = ''; delete d.poinKhusus;
      if (lama && !salin) d.id = lama.id;
      var ikut = m.el.querySelector('[data-berikutnya]');
      MR.UI.kerja(this, function () { return T('agenda.simpan', { data: d, berikutnya: !!(ikut && ikut.checked) }); }, { form: f }).then(function (r) { m.tutup(); MR.UI.toast((r.lain || []).length ? (r.lain.length + 1) + ' agenda disimpan.' : 'Agenda disimpan.', 'ok'); if (r.pesan) MR.UI.toast(r.pesan, 'warn'); location.hash = '#/majelis/' + r.agenda.id; MR.Router.segarkanDiam(); }).catch(function () { });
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
    var m = MR.UI.modal({ judul: 'Cocokkan kehadiran', sub: k.hp ? 'Nomor ' + e(B.fmtHp(k.hp)) + ' belum terdaftar' : 'Peserta tanpa nomor HP', sempit: true,
      isi: '<dl class="bi-dua"><dt>Nama diisi</dt><dd>' + U.nilai(tamu.nama) + '</dd><dt>Tanggal lahir</dt><dd>' + U.nilai(tamu.tglLahir ? U.tgl(tamu.tglLahir, 'panjang') : '') + '</dd>' + (tamu.kota ? '<dt>Domisili</dt><dd>' + e(tamu.kota) + '</dd>' : '') + '<dt>Waktu</dt><dd>' + e(U.waktu(k.waktu)) + '</dd>' + (k.catatan ? '<dt>Catatan</dt><dd>' + e(k.catatan) + '</dd>' : '') + '</dl>' +
        '<div class="tumpuk-8" style="margin-top:16px"><button type="button" class="btn lebar-penuh" data-pilih>' + ikon('search') + 'Pilih profil yang sudah ada</button>' +
        '<div class="form-bagian">Atau buat profil Taklim baru</div>' + U.form([{ k: 'nama', label: 'Nama lengkap', nilai: tamu.nama || '', wajib: true }, { k: 'jk', label: 'Jenis kelamin', jenis: 'pilih', opsi: [['L', 'Laki-laki'], ['P', 'Perempuan']], lebar: 'l3' }, { k: 'tglLahir', label: 'Tanggal lahir', jenis: 'tanggal', nilai: tamu.tglLahir || '', lebar: 'l3' }]) + '</div>',
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>' + ikon('user-plus') + 'Buat profil & sahkan</button>' });
    var selesai = function (r) { m.tutup(); MR.UI.toast('Kehadiran ' + (r.profil ? U.nm(r.profil) : '') + ' disahkan.', 'ok'); MR.Router.segarkanDiam(); };
    m.el.querySelector('[data-pilih]').onclick = function () {
      U.pilihProfil({ judul: 'Profil untuk ' + (k.hp ? B.fmtHp(k.hp) : tamu.nama || 'peserta ini'), awal: false }).then(function (p) {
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
  function kartuAgenda(a, pilih, awalan) {
    var h = Data.L().hadir.get(a.id) || [], sah = h.filter(function (k) { return k.status === 'SAH'; }).length, tunggu = h.filter(function (k) { return k.status === 'MENUNGGU'; }).length, s = statusAgenda(a);
    return '<a class="kd' + (a.id === pilih ? ' pilih' : '') + '" href="#/' + awalan + '/' + e(a.id) + '" data-pilih-id="' + e(a.id) + '"><div class="kd-atas"><span class="tgl-kotak"><b>' + e(a.tanggal.slice(8, 10)) + '</b><small>' + e(B.BULAN[+a.tanggal.slice(5, 7) - 1].slice(0, 3)) + '</small></span>' +
      '<div class="tumbuh"><div class="kd-nama">' + e(a.nama) + '</div><div class="kd-sub">' + ikon('clock', 'kecil') + ' ' + e(String(a.waktu).slice(11, 16)) + (a.lokasi ? ' · ' + e(a.lokasi) : '') + '</div></div></div>' +
      '<div class="kd-bawah"><span class="status ' + s[1] + '">' + s[0] + '</span><span class="chip isi">' + (JENIS[a.jenis] || '') + '</span>' + (a.seri ? ikon('repeat', 'kecil') : '') + '<span class="kanan angka-kecil">' + sah + ' hadir' + (tunggu ? ' · ' + tunggu + ' menunggu' : '') + '</span></div></a>';
  }
  function kalender(st, per) {
    var y = +st.bulan.slice(0, 4), m = +st.bulan.slice(5, 7), hari = B.hariIni(), dow = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(), j = new Date(Date.UTC(y, m, 0)).getUTCDate(), sel = [], i;
    for (i = 0; i < dow; i++) sel.push('<span></span>');
    for (i = 1; i <= j; i++) {
      var iso = B.iso(y, m, i), n = per[iso] || [];
      sel.push('<button type="button" data-a="tgl" data-v="' + iso + '" class="' + (iso === hari ? 'ini ' : '') + (iso === st.tgl ? 'pilih ' : '') + (n.length ? 'ada' : '') + '" aria-label="' + i + ' ' + B.BULAN[m - 1] + (n.length ? ', ' + n.length + ' agenda' : '') + '">' + i + (n.length ? '<span class="titik-agenda">' + n.slice(0, 3).map(function (a) { return '<i class="' + a.jenis.toLowerCase() + '"></i>'; }).join('') + '</span>' : '') + '</button>');
    }
    return '<div class="kalender kal-agenda">' + ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'].map(function (h) { return '<span class="hd">' + h + '</span>'; }).join('') + sel.join('') + '</div>' +
      '<div class="legenda-agenda">' + Object.keys(JENIS).map(function (k) { return '<span><i class="' + k.toLowerCase() + '"></i>' + JENIS[k] + '</span>'; }).join('') + '</div>';
  }
  /* Agenda: kalender bulan + daftar (hari terpilih, atau seluruh bulan yang belum lewat) */
  function halAgenda(ctx) {
    var st = ctx.st, hari = B.hariIni(), id = ctx.arg[0] || '', terpilih = DB.t.Agenda.get(id);
    if (terpilih && st._id !== id) { st._id = id; st.bulan = terpilih.tanggal.slice(0, 7); }
    st.bulan = st.bulan || hari.slice(0, 7);
    var per = {}; DB.t.Agenda.forEach(function (a) { if (a.status !== 'BATAL' && a.tanggal.slice(0, 7) === st.bulan) (per[a.tanggal] = per[a.tanggal] || []).push(a); });
    var semua = Array.from(DB.t.Agenda.values()), list;
    if (st.tgl && st.tgl.slice(0, 7) === st.bulan) list = semua.filter(function (a) { return a.tanggal === st.tgl; });
    else { st.tgl = ''; list = st.bulan === hari.slice(0, 7) ? semua.filter(function (a) { return a.tanggal >= hari; }).slice() : semua.filter(function (a) { return a.tanggal.slice(0, 7) === st.bulan; }); }
    list.sort(function (a, b) { return a.waktu < b.waktu ? -1 : 1; });
    var pilih = id || (lebar() ? (list[0] || {}).id || '' : ''), y = +st.bulan.slice(0, 4), m = +st.bulan.slice(5, 7);
    ctx.el.innerHTML = '<div class="ruang' + (id ? ' ada-rincian' : '') + '"><section class="panel panel-daftar"><div class="panel-kepala"><h2>Agenda</h2>' + (Sesi.op() ? '<button type="button" class="btn primer kecil" data-a="baru">' + ikon('plus', 'kecil') + 'Tambah Agenda</button>' : '') + '</div>' +
      '<div class="gulir" data-gulir><div class="kal-kepala"><button type="button" class="tb-ikon" data-a="geser" data-v="-1" aria-label="Bulan sebelumnya">' + ikon('chevron-left', 'kecil') + '</button><b>' + B.BULAN[m - 1] + ' ' + y + '</b><button type="button" class="tb-ikon" data-a="geser" data-v="1" aria-label="Bulan berikutnya">' + ikon('chevron-right', 'kecil') + '</button></div>' + kalender(st, per) +
      '<div class="pemisah-daftar"><span>' + (st.tgl ? e(B.fmtTanggal(st.tgl, 'hari')) : st.bulan === hari.slice(0, 7) ? 'Hari ini & mendatang' : 'Bulan ini') + '</span><b>' + list.length + '</b></div>' +
      (list.length ? list.slice(0, 60).map(function (a) { return kartuAgenda(a, pilih, 'majelis'); }).join('') : U.kosong('calendar-days', 'Tidak ada agenda', Sesi.op() ? 'Ketuk Tambah Agenda, atau pilih tanggal lain di kalender.' : 'Pilih tanggal lain di kalender.')) + '</div></section><section data-rincian-wadah></section></div>';
    ctx.aksi({
      baru: function () { formAgenda(null, false, st.tgl); },
      geser: function (b) { st.bulan = B.tambahBulan(st.bulan + '-01', +b.dataset.v).slice(0, 7); st.tgl = ''; MR.Router.segarkanDiam(); },
      tgl: function (b) { st.tgl = st.tgl === b.dataset.v ? '' : b.dataset.v; MR.Router.segarkanDiam(); }
    });
    ctx.nanti(function () { gambarAgenda(ctx, pilih); });
  }
  /* Riwayat Agenda: yang sudah lewat, terbaru di atas */
  function halRiwayat(ctx) {
    var st = ctx.st, hari = B.hariIni(), id = ctx.arg[1] || '', q = B.normTeks(st.q || ''); st.jenis = st.jenis || '';
    var tunggu = {}; DB.t.Kehadiran.forEach(function (k) { if (k.status === 'MENUNGGU') tunggu[k.agendaId] = 1; });
    var list = Array.from(DB.t.Agenda.values()).filter(function (a) {
      if (a.tanggal > hari || (a.tanggal === hari && !tunggu[a.id] && statusAgenda(a)[0] !== 'Selesai')) return false;
      if (st.jenis === 'tunggu' ? !tunggu[a.id] : st.jenis && a.jenis !== st.jenis) return false;
      return !q || B.normTeks(a.nama + ' ' + a.lokasi).indexOf(q) > -1;
    }).sort(function (a, b) { return a.waktu < b.waktu ? 1 : -1; });
    var pilih = id || (lebar() ? (list[0] || {}).id || '' : ''), n = Object.keys(tunggu).length;
    ctx.el.innerHTML = '<div class="ruang' + (id ? ' ada-rincian' : '') + '"><section class="panel panel-daftar"><div class="panel-kepala"><h2>Riwayat Agenda</h2></div><div class="tumpuk-8" style="padding:0 16px 10px"><div class="cari"><span>' + ikon('search') + '</span><input type="search" data-f="q" placeholder="Cari nama agenda atau tempat" value="' + e(st.q || '') + '"></div>' +
      Bar.html('jenis-riwayat-agenda', 'seg', [['', 'Semua']].concat(n ? [['tunggu', 'Menunggu <span class="angka-kecil">' + n + '</span>']] : []).concat(Object.keys(JENIS).map(function (k) { return [k, JENIS[k]]; })).map(function (x) { return '<button type="button" data-a="jenis" data-v="' + x[0] + '" class="' + (st.jenis === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join(''), { atr: 'role="group" aria-label="Saring riwayat"' }) + '</div>' +
      '<div class="gulir" data-gulir>' + (list.length ? list.slice(0, st.batas || 60).map(function (a) { return kartuAgenda(a, pilih, 'majelis/riwayat'); }).join('') + (list.length > (st.batas || 60) ? '<button type="button" class="btn lebar-penuh" data-a="lagi">Tampilkan 60 lagi</button>' : '') : U.kosong('calendar-check', q ? 'Tidak ditemukan' : 'Belum ada agenda yang lewat', '')) + '</div></section><section data-rincian-wadah></section></div>';
    var inp = ctx.el.querySelector('[data-f=q]'); inp.addEventListener('input', MR.U.debounce(function () { st.q = inp.value; MR.Router.segarkanDiam(); }, 160));
    ctx.aksi({ jenis: function (b) { st.jenis = b.dataset.v; MR.Router.segarkanDiam(); }, lagi: function () { st.batas = (st.batas || 60) + 60; MR.Router.segarkanDiam(); } });
    ctx.nanti(function () { gambarAgenda(ctx, pilih); });
  }
  var SUB = { riwayat: 1, laporan: 1, analitik: 1, impor: 1 };
  MR.Router.daftar('majelis', {
    judul: 'Majelis Taklim', kerangka: 'tabel',
    render: function (ctx) {
      var s = SUB[ctx.arg[0]] ? ctx.arg[0] : ''; ctx.st._sub = s;
      if (ctx.arg[0] === 'poin') { location.replace('#/poin' + (ctx.arg[1] ? '/riwayat/' + ctx.arg[1] : '')); return; }          /* alamat lama v2.2 */
      if (s === 'riwayat') return halRiwayat(ctx);
      if (s === 'laporan') return MajelisLaporan.laporan(ctx);
      if (s === 'analitik') return MajelisLaporan.analitik(ctx);
      if (s === 'impor') return HadirLama.impor(ctx);
      halAgenda(ctx);
    },
    perbarui: function (ctx) {
      var s = SUB[ctx.arg[0]] ? ctx.arg[0] : '';
      if (s !== ctx.st._sub || s === 'laporan' || s === 'analitik' || s === 'impor' || ctx.arg[0] === 'poin') return false;
      var id = (s ? ctx.arg[1] : ctx.arg[0]) || '', a = DB.t.Agenda.get(id);
      if (!s && a && a.tanggal.slice(0, 7) !== ctx.st.bulan) return false;
      ctx.el.querySelector('.ruang').classList.toggle('ada-rincian', !!id); gambarAgenda(ctx, id);
    }
  });

  function gambarAgenda(ctx, id) {
    var w = ctx.el.querySelector('[data-rincian-wadah]'); if (!w) return;
    ctx.el.querySelectorAll('[data-pilih-id]').forEach(function (k) { k.classList.toggle('pilih', k.getAttribute('data-pilih-id') === id); });
    var a = DB.t.Agenda.get(id);
    if (!a) { w.innerHTML = '<div class="panel panel-rincian">' + U.kosong('calendar-days', 'Pilih agenda', 'Daftar hadir, foto absen, dan QR absensi tampil di sini.') + '</div>'; return; }
    var L = Data.L(), h = L.hadir.get(id) || [], s = statusAgenda(a), tab = ctx.st.tabAgenda || 'hadir', op = Sesi.op();
    var sah = h.filter(function (k) { return k.status === 'SAH'; }).sort(function (x, y) { return x.waktu < y.waktu ? 1 : -1; }), tunggu = h.filter(function (k) { return k.status === 'MENUNGGU'; }), batal = h.filter(function (k) { return k.status === 'BATAL'; });
    var absen = tidakHadir(a), bisaAbsen = a.status !== 'BATAL' && agendaSelesai(a);
    if ((tab === 'tunggu' && !tunggu.length) || (tab === 'absen' && !bisaAbsen)) tab = 'hadir';
    var baris = function (k) {
      var p = k.profilId ? DB.t.Profil.get(k.profilId) : null, tamu = {}; try { tamu = JSON.parse(k.dataTamu || '{}'); } catch (x) { }
      var nama = p ? U.nm(p) : (tamu.nama || B.fmtHp(k.hp)), ag = p ? Data.T().agt.get(p.id) : null;
      return '<div class="hadir-baris">' + U.avatar(p || { nama: nama }, p ? 'kecil' : 'kecil emas') + '<div class="tumbuh"><b>' + (p ? '<a href="#/jamaah/' + e(p.id) + '">' + e(nama) + '</a>' : e(nama)) + '</b><small>' + (k.cara === 'IMPOR' ? '' : e(String(k.waktu).slice(11, 16)) + ' · ') + e(CARA[k.cara] || k.cara) + (ASAL[k.sumber] ? ' · ' + ASAL[k.sumber] : '') +
        (k.cara === 'MANDIRI' && +k.jarak ? ' · ' + U.angka(k.jarak) + ' m' : '') + (ag && ag.status === 'AKTIF' ? ' · ' + e(B.kodeAnggota(ag)) : '') + (k.status === 'MENUNGGU' ? (k.hp ? ' · ' + e(B.fmtHp(k.hp)) : '') + (tamu.kota ? ' · ' + e(tamu.kota) : '') + (tamu.tglLahir ? ' · lahir ' + e(U.tgl(tamu.tglLahir)) : '') : '') + (k.pengajak && DB.t.Profil.get(k.pengajak) ? ' · diajak ' + e(U.nm(DB.t.Profil.get(k.pengajak))) : '') + (k.status === 'BATAL' ? ' · ' + e(k.catatan) : '') + '</small></div>' +
        '<div class="baris">' + (k.fotoId ? '<button type="button" class="btn kecil ikon" data-m="foto" data-id="' + e(k.id) + '" aria-label="Lihat foto absen" title="Foto absen">' + ikon('camera', 'kecil') + '</button>' : '') +
        (op && k.status === 'MENUNGGU' ? '<button type="button" class="btn kecil primer" data-m="cocok" data-id="' + e(k.id) + '">Cocokkan</button>' : '') +
        (op && k.status === 'SAH' ? '<button type="button" class="btn kecil ikon" data-m="batal" data-id="' + e(k.id) + '" aria-label="Batalkan kehadiran" title="Batalkan">' + ikon('x', 'kecil') + '</button>' : '') + '</div></div>';
    };
    var barisAbsen = function (p) { var ag = Data.T().agt.get(p.id); return '<div class="hadir-baris">' + U.avatar(p, 'kecil') + '<div class="tumbuh"><b><a href="#/jamaah/' + e(p.id) + '">' + e(U.nm(p)) + '</a></b><small>' + e(ag && ag.status === 'AKTIF' ? B.kodeAnggota(ag) : p.id) + '</small></div><span class="status kurang">Tidak hadir</span></div>'; };
    if (tab === 'absen') absen = absen.map(function (x) { return DB.t.Profil.get(x); }).filter(Boolean).sort(function (x, y) { return x.nama < y.nama ? -1 : 1; });
    var isiTab = tab === 'tunggu' ? tunggu : tab === 'batal' ? batal : tab === 'absen' ? absen : sah, maks = 100;
    w.innerHTML = '<div class="panel panel-rincian"><a class="btn kecil kembali-hp" href="#/majelis' + (ctx.st._sub ? '/' + ctx.st._sub : '') + '" style="margin-bottom:12px">' + ikon('arrow-left') + 'Kembali</a>' +
      '<div class="baris renggang bungkus" style="align-items:flex-start"><div class="tumbuh" style="flex:1 1 240px"><div class="baris bungkus"><h1>' + e(a.nama) + '</h1><span class="status ' + s[1] + '">' + s[0] + '</span></div>' +
      '<p class="redup" style="margin-top:6px">' + e(U.tgl(a.tanggal, 'panjang')) + ' · ' + e(String(a.waktu).slice(11, 16)) + ' · ' + (JENIS[a.jenis] || '') + (a.seri ? ' (berulang)' : '') + ' · ' + e(a.id) + '</p></div>' +
      '<div class="baris bungkus">' + (op && a.status !== 'BATAL' ? '<a class="btn kecil primer" href="#/resepsi/' + e(a.id) + '">' + ikon('scan-line', 'kecil') + 'Meja Resepsionis</a><button type="button" class="btn kecil" data-m="pindai">' + ikon('qr-code', 'kecil') + 'Pindai kartu</button><button type="button" class="btn kecil" data-m="manual">' + ikon('user-check', 'kecil') + 'Absen manual</button>' : '') +
      (a.status !== 'BATAL' ? '<button type="button" class="btn kecil" data-m="qr">' + ikon('qr-code', 'kecil') + 'QR absensi</button>' : '') +
      '<button type="button" class="btn kecil ikon" data-m="lain" aria-label="Lainnya">' + ikon('ellipsis', 'kecil') + '</button></div></div>' +
      (a.poster || a.narasumber || a.kategori || a.deskripsi || a.materi ? '<button type="button" class="mj-kecil" style="margin-top:14px" data-m="info">' + InfoMajelis.gambar(a.poster, 200) + '<span class="tumbuh"><b>' + e(a.narasumber || a.kategori || 'Info kegiatan') + '</b>' + (a.narasumber && a.kategori ? '<small>' + e(a.kategori) + '</small>' : '') + '<small>' + e(a.deskripsi || 'Lihat info yang tampil di beranda') + '</small></span>' + ikon('chevron-right', 'kecil') + '</button>' : '') +
      '<div class="info-grup" style="margin:16px 0"><div><small>Hadir</small><b>' + sah.length + '</b></div>' + (bisaAbsen ? '<div><small>Tidak hadir</small><b>' + absen.length + '</b></div>' : '') + '<div><small>Menunggu dicocokkan</small><b>' + tunggu.length + '</b></div><div><small>Jam absen</small><b>' + e(a.jamBuka) + '–' + e(a.jamTutup) + '</b></div>' +
      '<div><small>Tempat</small><b>' + U.nilai(a.lokasi) + '</b></div><div><small>Poin hadir</small><b>' + (String(a.poinHadir === undefined ? '' : a.poinHadir) === '' ? U.angka(aturanPoin().hadir) + ' <small>(aturan)</small>' : +a.poinHadir ? U.angka(a.poinHadir) + ' <small>(khusus)</small>' : 'Tanpa poin') + '</b></div><div><small>Titik lokasi</small><b>' + (a.lat && a.lng ? '<a target="_blank" rel="noopener" href="https://www.google.com/maps?q=' + e(a.lat) + ',' + e(a.lng) + '">' + e((+a.lat).toFixed(5) + ', ' + (+a.lng).toFixed(5)) + '</a>' : '<span class="redup">Tanpa pemeriksaan lokasi</span>') + '</b></div><div><small>Radius</small><b>' + U.angka(a.radius) + ' m</b></div>' +
      (a.catatan ? '<div style="grid-column:1/-1"><small>Catatan</small><b>' + e(a.catatan) + '</b></div>' : '') + '</div>' +
      Bar.html('tab-agenda', 'tab-pil', [['hadir', 'Hadir (' + sah.length + ')'], ['absen', 'Tidak hadir (' + absen.length + ')'], ['tunggu', 'Menunggu (' + tunggu.length + ')'], ['batal', 'Dibatalkan (' + batal.length + ')']].filter(function (x) { return x[0] === 'tunggu' ? tunggu.length : x[0] !== 'absen' || bisaAbsen; }).map(function (x) { return '<button type="button" data-m="tab:' + x[0] + '" class="' + (tab === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join(''), { atr: 'aria-label="Daftar hadir"' }) +
      '<div class="ki" style="padding:6px 14px">' + (isiTab.length ? (tab === 'absen' ? isiTab.slice(0, maks).map(barisAbsen).join('') + (isiTab.length > maks ? '<p class="redup teks-kecil" style="padding:10px 0">+' + (isiTab.length - maks) + ' orang lainnya, lengkapnya di Excel.</p>' : '') : isiTab.map(baris).join('')) : U.kosong(tab === 'hadir' ? 'users' : 'circle-check', tab === 'hadir' ? 'Belum ada yang hadir' : 'Kosong', tab === 'hadir' ? 'Kehadiran dari absen mandiri, pindai kartu, dan absen manual tampil di sini.' : '')) + '</div></div>';
    Foto.isi(w);
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-m]'); if (!b) return;
      var A = DB.t.Agenda.get(id), act = b.getAttribute('data-m'), K = b.getAttribute('data-id') ? DB.t.Kehadiran.get(b.getAttribute('data-id')) : null;
      if (act.indexOf('tab:') === 0) { ctx.st.tabAgenda = act.slice(4); gambarAgenda(ctx, id); return; }
      if (act === 'info') InfoMajelis.rincian(A);
      else if (act === 'qr') tampilQr(A);
      else if (act === 'foto') Keanggotaan.lihatBukti('KEHADIRAN', K.id, 'Foto absen ' + String(K.waktu).slice(11, 16));
      else if (act === 'cocok') cocokkan(K);
      else if (act === 'batal') batalHadir(K, K.profilId && DB.t.Profil.get(K.profilId) ? U.nm(DB.t.Profil.get(K.profilId)) : K.hp);
      else if (act === 'pindai') Pindai.buka({ judul: 'Pindai ID Card', sub: e(A.nama), saatKode: function (kode) { return T('hadir.catat', { agendaId: A.id, kode: kode }, { diam: true }); }, saatSelesai: function () { MR.Router.segarkanDiam(); } });
      else if (act === 'manual') U.pilihProfil({ judul: 'Absen manual', sub: 'Cari jamaah yang hadir di ' + A.nama }).then(function (p) {
        if (!p || !p.id) return;
        T('hadir.catat', { agendaId: A.id, profilId: p.id }).then(function (r) { MR.UI.toast(r.sudah ? U.nm(p) + ' sudah tercatat hadir.' : U.nm(p) + ' tercatat hadir.', 'ok'); MR.Router.segarkanDiam(); }, function (er) { MR.UI.galat(er); });
      });
      else if (act === 'lain') U.menuTarik(b, [
        op ? { label: 'Ubah agenda', ikon: 'pencil', fn: function () { formAgenda(A); } } : null,
        op && A.status !== 'BATAL' ? { label: 'Atur poin event ini', ikon: 'award', fn: function () { HadirLama.aturPoin([A.id]); } } : null,
        op ? { label: 'Duplikat ke pekan depan', ikon: 'copy', fn: function () { formAgenda(A, true); } } : null,
        { label: 'Unduh daftar hadir (Excel)', ikon: 'download', fn: function () { excelHadir(A); } },
        op && A.status !== 'BATAL' ? { label: 'Buat QR baru (QR lama tidak berlaku)', ikon: 'refresh-cw', fn: function () { MR.UI.konfirmasi({ judul: 'Buat QR baru?', pesan: 'QR yang sudah dicetak atau dibagikan tidak bisa dipakai lagi.', ok: 'Buat QR baru' }).then(function (y) { if (y) T('agenda.status', { id: A.id, kunciBaru: true }).then(function (r) { tampilQr(r.agenda); }, function (er) { MR.UI.galat(er); }); }); } } : null,
        { label: 'Laporan kehadiran (PDF ber-QR)', ikon: 'file-text', fn: function () { Dok.laporanHadir({ agendaId: A.id }, A.nama); } },
        op && A.seri && A.status !== 'BATAL' ? { label: 'Batalkan ini dan semua berikutnya', ikon: 'ban', fn: function () { MR.UI.konfirmasi({ judul: 'Batalkan agenda berulang?', pesan: A.nama + ' tanggal ' + B.fmtTanggal(A.tanggal) + ' dan semua tanggal sesudahnya dibatalkan. Kehadiran yang sudah tercatat tidak hilang.', ok: 'Batalkan semua', bahaya: true }).then(function (y) { if (y) T('agenda.status', { id: A.id, batal: true, berikutnya: true }).then(function (r) { MR.UI.toast((r.lain || []).length + ' agenda dibatalkan.', 'ok'); MR.Router.segarkanDiam(); }, function (er) { MR.UI.galat(er); }); }); } } : null,
        op ? { label: A.status === 'BATAL' ? 'Aktifkan kembali' : 'Batalkan agenda', ikon: A.status === 'BATAL' ? 'rotate-ccw' : 'ban', fn: function () { T('agenda.status', { id: A.id, batal: A.status !== 'BATAL' }).then(function () { MR.Router.segarkanDiam(); }, function (er) { MR.UI.galat(er); }); } } : null
      ].filter(Boolean));
    };
  }
  function excelHadir(a) {
    var baris = (Data.L().hadir.get(a.id) || []).sort(function (x, y) { return x.waktu < y.waktu ? -1 : 1; }).map(function (k, i) {
      var p = k.profilId ? DB.t.Profil.get(k.profilId) : null, tamu = {}; try { tamu = JSON.parse(k.dataTamu || '{}'); } catch (x) { }
      var ag = p ? Data.T().agt.get(p.id) : null;
      return [i + 1, p ? U.nm(p) : tamu.nama || '', p ? p.id : '', ag && ag.status === 'AKTIF' ? B.kodeAnggota(ag) : '', B.fmtHp(k.hp || (p && p.hp) || ''), k.cara === 'IMPOR' ? '' : String(k.waktu).slice(11, 16), CARA[k.cara] || k.cara, { SAH: 'Hadir', MENUNGGU: 'Menunggu dicocokkan', BATAL: 'Dibatalkan' }[k.status], k.cara === 'MANDIRI' ? +k.jarak || 0 : '', k.catatan || ''];
    });
    tidakHadir(a).map(function (id) { return DB.t.Profil.get(id); }).filter(Boolean).sort(function (x, y) { return x.nama < y.nama ? -1 : 1; }).forEach(function (p) {
      var ag = Data.T().agt.get(p.id); baris.push([baris.length + 1, U.nm(p), p.id, ag && ag.status === 'AKTIF' ? B.kodeAnggota(ag) : '', B.fmtHp(p.hp || ''), '', '', 'Tidak hadir', '', '']);
    });
    U.excel('Daftar hadir ' + a.nama + ' ' + a.tanggal, 'Daftar hadir', 'DAFTAR HADIR ' + a.nama.toUpperCase() + ' · ' + B.fmtTanggal(a.tanggal), [['No', 5, 'angka'], ['Nama', 30], ['ID profil', 12], ['Kode anggota', 15], ['Nomor HP', 16], ['Jam', 8], ['Cara', 10], ['Kehadiran', 14], ['Jarak (m)', 10, 'angka'], ['Catatan', 26]], baris);
  }

  /* ---------- riwayat kehadiran lengkap satu orang (dari profil jamaah) ---------- */
  function riwayatOrang(pid) {
    var L = Data.L(), kh = {}, mulai = L.mulaiMajelis[pid], h = B.hariIni(), n = 0; (L.hadirProfil.get(pid) || []).forEach(function (k) { kh[k.agendaId] = k; });
    var poin = {}; ((L.poin.get(pid) || {}).list || []).forEach(function (x) { if (/^HADIR\|/.test(x.refId) && x.status !== 'BATAL') poin[x.refId.slice(6)] = +x.jumlah || 0; });
    var l = Array.from(DB.t.Agenda.values()).filter(function (a) { return a.status !== 'BATAL' && a.tanggal <= h && (kh[a.id] || (mulai && mulai <= a.tanggal && agendaSelesai(a) && !B.sesudahWafat(DB.t.Profil.get(pid), a.tanggal))); }).sort(function (x, y) { return x.waktu < y.waktu ? 1 : -1; });
    return { daftar: l.map(function (a) { var k = kh[a.id], s = kehadiran(pid, a, k); if (k) n++; return { a: a, k: k, teks: s[0], warna: s[1], poin: k ? poin[k.id] || 0 : 0 }; }), hadir: n };
  }
  function tampilRiwayat(pid) {
    var p = DB.t.Profil.get(pid), r = riwayatOrang(pid), th = '', tidak = r.daftar.filter(function (x) { return x.teks === 'Tidak hadir'; }).length, jml = r.daftar.reduce(function (s, x) { return s + x.poin; }, 0);
    var m = MR.UI.modal({ judul: 'Riwayat kehadiran', sub: e(U.nm(p)) + (Data.L().mulaiMajelis[pid] ? ' · peserta sejak ' + e(U.tgl(Data.L().mulaiMajelis[pid])) : ''), lebar: true,
      isi: MajelisLaporan.kpi([['Hadir', r.hadir, 'dari ' + r.daftar.length + ' kegiatan'], ['Tidak hadir', tidak, 'kegiatan'], ['Persentase', (r.hadir + tidak ? Math.round(r.hadir / (r.hadir + tidak) * 100) : 0) + '%', 'kehadiran'], ['Poin hadir', U.angka(jml), 'dari kehadiran']]) +
        (r.daftar.length ? '<ul class="daftar-poin mj-riwayat" style="margin-top:14px">' + r.daftar.map(function (x) { var t = x.a.tanggal.slice(0, 4), kepala = t !== th ? '<li><b class="redup">' + t + '</b></li>' : ''; th = t; return kepala + '<li><span class="tumbuh"><a href="#/majelis/riwayat/' + e(x.a.id) + '">' + e(x.a.nama) + '</a><small>' + e(B.fmtTanggal(x.a.tanggal, 'hari')) + (x.a.narasumber ? ' · ' + e(x.a.narasumber) : '') + (x.k ? ' · ' + e(CARA[x.k.cara] || x.k.cara) : '') + (x.poin ? ' · +' + U.angka(x.poin) + ' poin' : '') + '</small></span><span class="status ' + x.warna + '">' + e(x.teks) + '</span></li>'; }).join('') + '</ul>' : U.kosong('calendar-check', 'Belum ada kegiatan', 'Kehadiran di majelis taklim tampil di sini.')),
      kaki: '<button type="button" class="btn" data-xl>' + ikon('download') + 'Unduh Excel</button><button type="button" class="btn primer" data-tutup>Tutup</button>' });
    m.el.addEventListener('click', function (ev) { if (ev.target.closest('a[href^="#/"]')) m.tutup(); });
    m.el.querySelector('[data-xl]').onclick = function () { U.excel('Riwayat hadir ' + p.nama, 'Riwayat', 'RIWAYAT KEHADIRAN ' + U.nm(p), [['Tanggal', 13, 'tanggal'], ['Kegiatan', 34], ['Jenis', 12], ['Narasumber', 28], ['Kehadiran', 14], ['Cara', 12], ['Poin', 8, 'angka']], r.daftar.map(function (x) { return [x.a.tanggal, x.a.nama, JENIS[x.a.jenis] || '', x.a.narasumber || '', x.k ? 'Hadir' : x.teks, x.k ? CARA[x.k.cara] || x.k.cara : '', x.poin]; })); };
  }

  W.Majelis = { riwayatOrang: riwayatOrang, tampilRiwayat: tampilRiwayat, tampilQr: tampilQr, statusAgenda: statusAgenda, aturanPoin: aturanPoin, agendaSelesai: agendaSelesai, tidakHadir: tidakHadir, kehadiran: kehadiran, tglKajian: tglKajian, JENIS: JENIS, CARA: CARA };
})(window, document);
