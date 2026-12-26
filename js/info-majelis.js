/* =====================================================================
 * info-majelis.js — v2.4.0: info kegiatan Majelis Taklim (poster, narasumber,
 * kategori, deskripsi, materi). Satu tampilan untuk Beranda kantor, Meja
 * Resepsionis (Panitia), dan Portal Anggota. Hanya informasi: tanpa daftar hadir.
 * Data: { hari, datang: [...], lalu: [...] } dari server (majelis.info / portal.saya)
 * atau dari salinan di perangkat (dariDB).
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, e = W.MR.U.e;
  function jamKini() { return new Date().toTimeString().slice(0, 5); }
  function status(a) { var h = B.hariIni(); return B.agendaSelesai(a, h, jamKini()) ? ['Selesai', 'netral'] : a.tanggal === h ? ['Hari ini', 'lengkap'] : ['Akan datang', 'cek']; }
  function jam(a) { var j = a.jamMulai || String(a.waktu || '').slice(11, 16); return j ? j.replace(':', '.') + ' WIB' : ''; }
  function sumber(v, w) { return !v ? '' : /^https?:/.test(v) ? v : 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(v) + '&sz=w' + w; }
  /* gambar yang gagal dimuat diganti ikon, bukan kotak rusak */
  var GAGAL = " onerror=\"var p=this.closest('[data-gambar]');if(p)p.classList.add('gagal');this.remove()\"";
  function gambar(v, w, kelas) { return '<span class="mj-gambar ' + (kelas || '') + (v ? '' : ' gagal') + '" data-gambar>' + ikon('calendar-days') + (v ? '<img alt="" loading="lazy" referrerpolicy="no-referrer" src="' + e(sumber(v, w)) + '"' + GAGAL + '>' : '') + '</span>'; }
  /* poster utuh (tidak terpotong) di atas versi buramnya */
  function poster(a, w) { return a.poster ? '<span class="mj-poster" data-gambar>' + ikon('calendar-days', 'besar') + '<img class="buram" alt="" aria-hidden="true" referrerpolicy="no-referrer" src="' + e(sumber(a.poster, 120)) + '" onerror="this.remove()"><img alt="Poster ' + e(a.nama) + '" loading="lazy" referrerpolicy="no-referrer" src="' + e(sumber(a.poster, w || 800)) + '"' + GAGAL + '></span>' : ''; }
  function baris(ik, t) { return t ? '<li>' + ikon(ik, 'kecil') + '<span>' + e(t) + '</span></li>' : ''; }
  function fakta(a, tgl) { return '<ul class="mj-fakta">' + (tgl ? baris('calendar', B.fmtTanggal(a.tanggal, 'hari') + (jam(a) ? ' · ' + jam(a) : '')) : baris('clock', jam(a))) + baris('map-pin', a.lokasi) + baris('user-round', a.narasumber) + '</ul>'; }

  /* ringkas: di kartu beranda, kegiatan mendatang tidak perlu ditulis lagi "Akan datang" */
  function kecil(a, ringkas) {
    var s = status(a); ringkas = ringkas === true && s[0] === 'Akan datang';
    return '<button type="button" class="mj-kecil" data-mj="' + e(a.id) + '">' + gambar(a.poster, 160) + '<span class="tumbuh"><b>' + e(a.nama) + '</b><small>' + e(B.fmtTanggal(a.tanggal, 'pendek') + (jam(a) ? ' · ' + jam(a) : '')) + '</small>' + (a.narasumber ? '<small>' + e(a.narasumber) + '</small>' : '') + '</span>' + (ringkas ? '' : '<span class="status ' + s[1] + '">' + s[0] + '</span>') + '</button>';
  }
  /* isi kartu beranda: kegiatan terdekat (atau yang terakhir) + dua berikutnya. o: { aksi: html, lain: jumlah } */
  function kartu(d, o) {
    o = o || {}; var l = d.datang || [], u = l[0] || (d.lalu || [])[0];
    if (!u) return '<div class="kosong"><span class="bulat-ikon">' + ikon('calendar-days') + '</span><b>Belum ada kegiatan</b><p>Jadwal Majelis Taklim tampil di sini.</p></div>';
    var s = status(u), lain = l.slice(1, 1 + (o.lain == null ? 2 : o.lain));
    return (l[0] ? '' : '<p class="redup teks-kecil" style="margin-bottom:8px">Belum ada jadwal berikutnya. Kegiatan terakhir:</p>') +
      '<button type="button" class="mj-utama" data-mj="' + e(u.id) + '">' + poster(u, 800) + '<span class="mj-isi"><span class="mj-chip"><span class="status ' + s[1] + '">' + s[0] + '</span>' + (u.kategori ? '<span class="chip isi">' + e(u.kategori) + '</span>' : '') + '</span><b>' + e(u.nama) + '</b>' + fakta(u, true) + (u.deskripsi ? '<span class="mj-ket">' + e(u.deskripsi) + '</span>' : '') + '</span></button>' + (o.aksi || '') +
      (lain.length ? '<div class="mj-lain">' + lain.map(function (x) { return kecil(x, true); }).join('') + '</div>' : '') +
      (l.length + (d.lalu || []).length > 1 ? '<button type="button" class="btn kecil lebar-penuh" style="margin-top:10px" data-mj="semua">Semua kegiatan</button>' : '');
  }
  function rincian(a, o) {
    o = o || {}; var s = status(a);
    var m = MR.UI.modal({ judul: a.nama, sub: e(B.fmtTanggal(a.tanggal, 'hari')), isi: '<div class="mj-rincian">' + (a.poster ? '<a href="' + e(sumber(a.poster, 1600)) + '" target="_blank" rel="noopener" aria-label="Buka poster ukuran penuh">' + poster(a, 1200) + '</a>' : '') +
      '<div class="mj-chip"><span class="status ' + s[1] + '">' + s[0] + '</span>' + (a.kategori ? '<span class="chip isi">' + e(a.kategori) + '</span>' : '') + '</div>' + fakta(a) + (a.deskripsi ? '<p class="mj-desk">' + e(a.deskripsi) + '</p>' : '') +
      '<h3>Materi</h3>' + (a.materi && /^https?:/.test(a.materi) ? '<a class="btn" target="_blank" rel="noopener" href="' + e(a.materi) + '">' + ikon('file-text') + '<span class="potong">' + e(a.materiNama || 'Buka materi') + '</span></a>' : '<p class="redup">Materi belum diunggah.</p>') + '</div>',
      kaki: (o.kaki || '') + '<button type="button" class="btn" data-tutup>Tutup</button>' });
    return m;
  }
  function semua(d, o) {
    var m = MR.UI.modal({ judul: 'Kegiatan Majelis Taklim', isi: '<div data-tab></div><div class="mj-lain" data-isi></div>' }), tab = (d.datang || []).length ? 'datang' : 'lalu';
    function gambarTab() {
      m.el.querySelector('[data-tab]').innerHTML = Bar.html('tab-info-majelis', 'seg', [['datang', 'Akan datang', (d.datang || []).length], ['lalu', 'Sudah selesai', (d.lalu || []).length]].map(function (x) { return '<button type="button" data-v="' + x[0] + '" class="' + (tab === x[0] ? 'aktif' : '') + '">' + x[1] + ' <span class="angka-kecil">' + x[2] + '</span></button>'; }).join(''), { atr: 'role="group" aria-label="Kegiatan"' });
      var l = d[tab] || []; m.el.querySelector('[data-isi]').innerHTML = l.length ? l.map(function (x) { return kecil(x); }).join('') : '<p class="redup" style="padding:20px 4px;text-align:center">Belum ada kegiatan.</p>';
    }
    gambarTab();
    m.el.addEventListener('click', function (ev) { var t = ev.target.closest('[data-tab] [data-v]'), k = ev.target.closest('[data-mj]'); if (t) { tab = t.dataset.v; gambarTab(); } else if (k) buka(d, k.dataset.mj, o); });
    return m;
  }
  /* satu pintu untuk tombol data-mj. o.kaki(a) = tombol tambahan di rincian */
  function buka(d, id, o) {
    if (id === 'semua') return semua(d, o);
    var a = (d.datang || []).concat(d.lalu || []).filter(function (x) { return x.id === id; })[0]; if (!a) return null;
    return rincian(a, { kaki: o && o.kaki ? o.kaki(a) : '' });
  }
  function pasang(el, d, o) { if (el) el.addEventListener('click', function (ev) { var b = ev.target.closest('[data-mj]'); if (b && el.contains(b)) buka(d, b.dataset.mj, o); }); }
  function dariDB() {
    var h = B.hariIni(), l = Array.from(DB.t.Agenda.values()).filter(function (a) { return a.status !== 'BATAL' && a.tanggal; });
    return { hari: h, datang: l.filter(function (a) { return a.tanggal >= h; }).sort(function (x, y) { return x.waktu < y.waktu ? -1 : 1; }).slice(0, 12), lalu: l.filter(function (a) { return a.tanggal < h; }).sort(function (x, y) { return x.waktu < y.waktu ? 1 : -1; }).slice(0, 24) };
  }
  W.InfoMajelis = { kartu: kartu, rincian: rincian, semua: semua, buka: buka, pasang: pasang, dariDB: dariDB, poster: poster, gambar: gambar, sumber: sumber, status: status, jam: jam };
})(window, document);
