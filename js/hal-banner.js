/* =====================================================================
 * hal-banner.js — v2.6.0: Banner Portal (tambah, ubah, hapus) dan
 * Pengaturan → Portal & Media (sumber YouTube/website, bagian Beranda portal).
 * ===================================================================== */
(function (W) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e, R = W.Rapi;
  var JB = { GAMBAR: ['Gambar', 'image'], APLIKASI: ['Unduh aplikasi', 'smartphone'] };
  function keadaan(b, hari) { return b.status !== 'AKTIF' ? (b.gambarId ? '' : ['cek', 'Menunggu gambar']) : b.selesai && b.selesai < hari ? ['kurang', 'Sudah berakhir'] : b.mulai && b.mulai > hari ? ['cek', 'Tayang ' + U.tgl(b.mulai)] : ['lengkap', 'Sedang tayang']; }

  /* ================= Banner Portal ================= */
  MR.Router.daftar('banner', {
    judul: 'Banner Portal', kerangka: 'tabel',
    render: function (ctx) {
      var st = ctx.st, op = Sesi.op(), hari = B.hariIni(), semua = Array.from(DB.t.Banner.values()), nA = semua.filter(function (b) { return b.status === 'AKTIF'; }).length;
      st.status = st.status || (nA || !semua.length ? 'AKTIF' : 'DRAF');
      var list = semua.filter(function (b) { return b.status === st.status; }).sort(function (a, b) { return (+a.urutan || 0) - (+b.urutan || 0) || (a.id < b.id ? -1 : 1); });
      ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Banner Portal</h1><p>Poster dan pengumuman yang tampil di Beranda Portal Anggota, di bawah kartu.</p></div><div class="aksi">' + (op ? '<a class="btn" href="#/pengaturan/media">' + ikon('settings') + 'Portal & Media</a><button type="button" class="btn primer" data-a="baru">' + ikon('plus') + 'Tambah banner</button>' : '') + '</div></div>' +
        Bar.html('status-banner', 'seg', [['AKTIF', 'Tampil', nA], ['DRAF', 'Draf', semua.length - nA]].map(function (x) { return '<button type="button" data-a="status" data-v="' + x[0] + '" class="' + (st.status === x[0] ? 'aktif' : '') + '">' + x[1] + ' <span class="angka-kecil">' + x[2] + '</span></button>'; }).join(''), { atr: 'role="group" aria-label="Status banner"' }) +
        (list.length ? '<div class="kisi-kartu">' + list.map(function (b) {
          var j = JB[b.jenis] || JB.GAMBAR, k = keadaan(b, hari);
          return '<article class="kt mt"><div class="mt-gambar">' + R.gambarDrive(b.gambarId, 480, b.judul, j[1]) + '</div><div class="kt-atas"><div class="tumbuh"><b>' + e(b.judul) + '</b><small>' + j[0] + ' · ' + R.kat(b.kategori) + '</small></div></div>' + (k ? '<p><span class="status ' + k[0] + '">' + e(k[1]) + '</span></p>' : '') +
            '<dl class="kt-info"><div><dt>Tayang</dt><dd>' + e(R.masa(b.mulai, b.selesai)) + '</dd></div><div><dt>Urutan</dt><dd>' + U.angka(b.urutan) + '</dd></div></dl><div class="kt-kaki">' + (b.tautan ? '<a class="btn kecil" target="_blank" rel="noopener noreferrer" href="' + e(b.tautan) + '">' + ikon('external-link', 'kecil') + 'Buka tautan</a>' : '') + (op ? '<button type="button" class="btn kecil" style="margin-left:auto" data-a="ubah" data-id="' + e(b.id) + '">' + ikon('pencil', 'kecil') + 'Ubah</button>' : '') + '</div></article>';
        }).join('') + '</div>' : '<div class="ki" style="margin-top:14px">' + U.kosong('image', st.status === 'AKTIF' ? 'Belum ada banner yang tampil' : 'Tidak ada draf', st.status === 'AKTIF' ? 'Tambahkan poster, atau unggah gambar untuk banner yang masih draf.' : '') + '</div>');
      ctx.aksi({ status: function (b) { st.status = b.dataset.v; MR.Router.segarkanDiam(); }, baru: function () { form(null, st); }, ubah: function (b) { form(DB.t.Banner.get(b.dataset.id), st); } });
    }
  });
  function form(b, st) {
    var d = b || { jenis: 'GAMBAR', status: 'AKTIF', urutan: 5 }, berkas = null, url = '';
    var x = R.form(b ? 'Ubah banner' : 'Tambah banner', [
      { k: 'judul', label: 'Judul', wajib: true, maks: 80, nilai: d.judul }, { k: 'jenis', label: 'Jenis', jenis: 'pilih', kosong: false, opsi: Object.keys(JB).map(function (k) { return [k, JB[k][0]]; }), nilai: d.jenis, lebar: 'l3' }, { k: 'kategori', label: 'Untuk siapa', jenis: 'pilih', kosong: false, opsi: R.KAT, nilai: d.kategori || '', lebar: 'l3' },
      { k: 'gambar', label: 'Gambar poster', jenis: 'html', html: '<div class="bn-pratinjau" data-lihat></div><div class="baris bungkus"><button type="button" class="btn" data-gb>' + ikon('image') + (d.gambarId ? 'Ganti gambar' : 'Pilih gambar') + '</button><span class="redup teks-kecil" data-nama>JPG atau PNG. Di Beranda tampil bagian atasnya (16:9), lalu utuh saat diketuk.</span></div>' },
      { k: 'info', label: 'Tombol unduh', jenis: 'html', html: '<p class="pemberitahuan">' + ikon('info') + '<span>Tombol muncul sendiri: Google Play di HP Android, App Store di iPhone, keduanya di laptop.</span></p>' }, { k: 'tautan', label: 'Tautan', nilai: d.tautan, ph: 'https://', bantu: 'Boleh kosong. Bila diisi, muncul tombol Buka.' },
      { k: 'mulai', label: 'Mulai tayang', jenis: 'tanggal', nilai: d.mulai, lebar: 'l3', bantu: 'Kosong = langsung.' }, { k: 'selesai', label: 'Terakhir tayang', jenis: 'tanggal', nilai: d.selesai, lebar: 'l3', bantu: 'Kosong = tanpa batas.' }, { k: 'urutan', label: 'Urutan tampil', jenis: 'angka', nilai: d.urutan || 0, lebar: 'l3', bantu: 'Angka kecil tampil lebih dulu.' }, { k: 'status', label: 'Status', jenis: 'pilih', kosong: false, opsi: [['AKTIF', 'Tampil'], ['DRAF', 'Draf (belum tampil)']], nilai: d.status, lebar: 'l3' }],
      function (v) { v.id = b ? b.id : ''; delete v.gambar; delete v.info; return (berkas ? U.siapkanBerkas(berkas, { maks: 1800 }) : Promise.resolve(null)).then(function (g) { return T('banner.simpan', { data: v, gambar: g ? { data: g.data, mime: g.mime } : null }, { batas: 180000 }); }).then(function (r) { if (url) URL.revokeObjectURL(url); if (r.banner) st.status = r.banner[0].status; return r; }); },
      { hapus: b ? function () { return T('banner.hapus', { id: b.id }); } : null, pesanHapus: 'Banner "' + (b || {}).judul + '" hilang dari portal dan gambarnya masuk Sampah Drive.' }), f = x.f, lihat = f.querySelector('[data-lihat]');
    lihat.innerHTML = d.gambarId ? R.gambarDrive(d.gambarId, 640, d.judul, 'image') : ''; lihat.hidden = !d.gambarId;
    function atur() { var a = f.jenis.value === 'APLIKASI'; f.querySelector('[data-k=tautan]').hidden = a; f.querySelector('[data-k=info]').hidden = !a; } f.jenis.onchange = atur; atur();
    f.querySelector('[data-gb]').onclick = function () {
      U.pilihBerkas({ accept: 'image/jpeg,image/png' }).then(function (fl) {
        if (!fl) return; if (!/^image\/(jpeg|png)$/.test(fl.type)) { MR.UI.toast('Gunakan gambar JPG atau PNG. Poster PDF disimpan dulu sebagai gambar.', 'warn', { durasi: 6000 }); return; }
        berkas = fl; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(fl); lihat.hidden = false; lihat.innerHTML = '<img alt="Pratinjau gambar" src="' + url + '">'; f.querySelector('[data-nama]').textContent = fl.name; f.querySelector('[data-k=gambar]').classList.remove('salah');
        if (!d.gambarId) f.status.value = 'AKTIF';                   /* draf yang menunggu gambar langsung siap ditampilkan */
      });
    };
  }

  /* ================= Pengaturan → Portal & Media ================= */
  var BAGIAN = { banner: ['Banner', 'Poster dari menu Banner Portal'], ringkas: ['Poin & tugas', 'Selalu tampil'], paket: ['Paket umrah terdekat', 'Dari website'], berita: ['Berita terbaru', 'Dari website'], video: ['Video terbaru', 'Dari YouTube, termasuk siaran langsung'], majelis: ['Majelis Taklim', 'Jadwal dari menu Agenda'], papan: ['Leaderboard', 'Tiga besar dan peringkat sendiri'] };
  var JEDA = [[15, '15 menit'], [30, '30 menit'], [60, '1 jam'], [120, '2 jam'], [180, '3 jam'], [360, '6 jam'], [720, '12 jam'], [1440, '1 hari']], ST = { OK: ['lengkap', 'Terbaca'], GAGAL: ['kurang', 'Gagal'], MENUNGGU: ['cek', 'Belum dibaca'], MATI: ['netral', 'Dimatikan'] };
  function waktu(ms) { if (!ms) return ''; var d = new Date(ms + 7 * 3600e3).toISOString(); return U.waktu(d.slice(0, 10) + ' ' + d.slice(11, 16)); }
  /* dipakai juga oleh halaman Monitoring */
  W.MediaStatus = {
    daftar: function (l) {
      return '<ul class="md-daftar">' + l.map(function (x) {
        var s = ST[x.status] || ST.MENUNGGU, isi = x.kunci === 'live' ? (x.jumlah ? 'Sedang tayang' : 'Tidak sedang tayang') : U.angka(x.jumlah) + (x.kunci === 'paket' ? ' paket siap tampil' : x.kunci === 'berita' ? ' berita' : ' video');
        return '<li><div class="tumbuh"><b>' + e(x.nama) + '</b><small>' + (x.berhasil ? 'Terakhir berhasil ' + e(waktu(x.berhasil)) + ' · ' + isi : x.status === 'MATI' ? 'Bagiannya dimatikan di Pengaturan' : 'Belum pernah berhasil') + '</small>' + (x.pesan ? '<small class="mtr-pesan">' + e(x.pesan) + '</small>' : '') + '</div><span class="status ' + s[0] + '">' + s[1] + '</span></li>';
      }).join('') + '</ul>';
    }
  };
  function aturan() {
    var a = Object.assign({ youtube: 'https://www.youtube.com/@IbadTourOfficial', website: 'https://www.ibadtour.com', jumlah: 6, jeda: 60, bagian: [] }, Data.pengaturanJson('portalMedia', {}) || {}), l = (a.bagian || []).filter(function (x) { return x && BAGIAN[x.id]; }).map(function (x) { return { id: x.id, aktif: x.aktif !== false }; });
    Object.keys(BAGIAN).forEach(function (id) { if (!l.some(function (x) { return x.id === id; })) l.push({ id: id, aktif: true }); }); a.bagian = l; return a;
  }
  W.Atur.media = function (w) {
    var a = aturan(), bg = a.bagian;
    w.innerHTML = '<p class="redup" style="margin-bottom:14px">Paket, berita, dan video dibaca server secara berkala, lalu dikirim ke Portal Anggota. Bila sumbernya sedang tidak bisa dibuka, portal menampilkan data terakhir.</p>' +
      '<div class="ki"><div class="ki-kepala">' + ikon('globe') + '<h3>Sumber</h3></div>' + U.form([{ k: 'youtube', label: 'Channel YouTube', nilai: a.youtube, wajib: true, ph: 'https://www.youtube.com/@NamaChannel' }, { k: 'website', label: 'Alamat website', nilai: a.website, wajib: true, ph: 'https://www.ibadtour.com', bantu: 'Website IBAD TOUR buatan ERA HAJJ. Tulis alamat depannya saja.' },
        { k: 'jeda', label: 'Diperbarui setiap', jenis: 'pilih', kosong: false, opsi: JEDA.map(function (x) { return [String(x[0]), x[1]]; }), nilai: String(a.jeda), lebar: 'l3', bantu: 'Siaran langsung selalu diperiksa tiap 15 menit.' }, { k: 'jumlah', label: 'Jumlah per bagian', jenis: 'pilih', kosong: false, opsi: [['4', '4 item'], ['5', '5 item'], ['6', '6 item']], nilai: String(a.jumlah), lebar: 'l3', bantu: 'Selebihnya ada di halaman Kabar IBAD TOUR.' }]) + '</div>' +
      '<div class="ki" style="margin-top:14px"><div class="ki-kepala">' + ikon('layout-list') + '<h3>Bagian Beranda portal</h3></div><p class="redup teks-kecil">Salam dan kartu anggota selalu paling atas. Sisanya mengikuti urutan ini.</p><div data-bagian-media></div></div>' +
      '<div class="baris bungkus" style="margin-top:14px"><button type="button" class="btn primer" data-s="simpan">' + ikon('save') + 'Simpan</button><a class="btn" href="#/banner">' + ikon('image') + 'Banner Portal</a></div>' +
      '<div class="ki" style="margin-top:22px"><div class="ki-kepala">' + ikon('activity') + '<h3>Keadaan sumber</h3><button type="button" class="btn kecil" data-s="perbarui">' + ikon('refresh-cw', 'kecil') + 'Perbarui sekarang</button></div><div data-status><div class="kerangka teks" style="width:60%"></div><div class="kerangka teks" style="width:45%"></div></div></div>';
    var f = w.querySelector('form'), elB = w.querySelector('[data-bagian-media]'), elS = w.querySelector('[data-status]');
    function gambarBagian() {
      elB.innerHTML = bg.map(function (x, i) {
        var n = BAGIAN[x.id], kunci = x.id === 'ringkas'; return '<div class="arsip-baris md-bagian"><span class="saklar"><input type="checkbox" data-nyala="' + i + '" aria-label="Tampilkan ' + e(n[0]) + '"' + (x.aktif || kunci ? ' checked' : '') + (kunci ? ' disabled' : '') + '><i></i></span><span class="tumbuh' + (x.aktif || kunci ? '' : ' redup') + '"><b>' + e(n[0]) + '</b><small>' + e(n[1]) + '</small></span>' +
          '<button type="button" class="btn kecil ikon" data-naik="' + i + '" aria-label="Naikkan ' + e(n[0]) + '"' + (i ? '' : ' disabled') + '>' + ikon('chevron-up', 'kecil') + '</button><button type="button" class="btn kecil ikon" data-turun="' + i + '" aria-label="Turunkan ' + e(n[0]) + '"' + (i < bg.length - 1 ? '' : ' disabled') + '>' + ikon('chevron-down', 'kecil') + '</button></div>';
      }).join('');
    }
    function gambarStatus(d) { elS.innerHTML = W.MediaStatus.daftar(d.media); }
    function perbarui(b) {
      return MR.UI.kerja(b, function () { return API.panggil('media.perbarui', {}, { batas: 300000 }); }).then(function (d) {
        if (w.isConnected) gambarStatus(d); API.lupakan('monitor.status'); var g = d.media.filter(function (x) { return x.status === 'GAGAL'; }).length;
        MR.UI.toast(g ? g + ' sumber belum bisa dibaca. Penyebabnya tertulis di Keadaan sumber.' : 'Semua sumber terbaca.', g ? 'warn' : 'ok', { durasi: g ? 7000 : 0 });
      }).catch(function () { });
    }
    gambarBagian();
    API.panggil('media.status', {}, { diam: true }).then(function (d) { if (w.isConnected) gambarStatus(d); }, function (er) { if (w.isConnected) elS.innerHTML = '<p class="redup">' + e(er.message) + '</p>'; });
    w.onchange = function (ev) { var i = ev.target.getAttribute && ev.target.getAttribute('data-nyala'); if (i !== null && i !== undefined) { bg[+i].aktif = ev.target.checked; gambarBagian(); var y = elB.querySelector('[data-nyala="' + i + '"]'); if (y) y.focus({ preventScroll: true }); } };
    w.onclick = function (ev) {
      var g = ev.target.closest('[data-naik],[data-turun]'); if (g) { var i = +(g.dataset.naik || g.dataset.turun), ke = g.dataset.naik ? i - 1 : i + 1; bg.splice(ke, 0, bg.splice(i, 1)[0]); gambarBagian(); return; }
      var b = ev.target.closest('[data-s]'); if (!b) return; if (b.dataset.s === 'perbarui') return perbarui(b);
      var d = U.bacaForm(f), lama = aturan(), v = { youtube: d.youtube.trim(), website: d.website.trim(), jumlah: +d.jumlah, jeda: +d.jeda, bagian: bg }, gal = {};
      if (!/^https:\/\/(www\.|m\.)?youtube\.com\/(@|channel\/|c\/|user\/)/i.test(v.youtube)) gal.youtube = 'Salin link channel dari YouTube, seperti https://www.youtube.com/@NamaChannel.'; if (!/^https:\/\/[^\s\/]+\.[a-z]{2,}\/?$/i.test(v.website)) gal.website = 'Tulis alamat depannya saja, seperti https://www.ibadtour.com.';
      if (Object.keys(gal).length) { MR.UI.tandaiGalat(f, gal); return; }
      W.PengaturanUmum.simpan(b, { portalMedia: v }, null, 'Portal & Media disimpan.').then(function () {
        var kini = aturan(); f.youtube.value = kini.youtube; f.website.value = kini.website;
        /* sumber baru, atau bagian yang baru dinyalakan: langsung dibaca */
        if (kini.youtube !== lama.youtube || kini.website !== lama.website || kini.bagian.some(function (x) { return x.aktif && lama.bagian.some(function (y) { return y.id === x.id && !y.aktif; }); })) return perbarui(w.querySelector('[data-s=perbarui]'));
        return API.panggil('media.status', {}, { diam: true }).then(function (r) { if (w.isConnected) gambarStatus(r); });
      }).catch(function () { });
    };
  };
})(window);
