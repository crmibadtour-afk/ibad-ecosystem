/* =====================================================================
 * portal-kabar.js — v2.6.0: Portal & Media di Portal Anggota.
 * Banner, paket umrah terdekat, berita, dan video di Beranda, serta halaman
 * "Kabar IBAD TOUR". Isinya disiapkan server (37_Media.gs), disimpan di HP
 * (IndexedDB), dan selalu ditulis sebagai teks biasa. Gambar baru dimuat saat
 * terlihat; pemutar YouTube baru dimuat saat video diketuk.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var O = W.Portal, P = W.Publik, B = W.Bersama, e = P.e, st = O.st, angka = O.angka, tgl = O.tgl;
  var BAWAAN = ['banner', 'ringkas', 'paket', 'berita', 'video', 'majelis', 'papan'], HARI = 864e5, TUTUP = 'ibad_banner_tutup';
  var JENIS = { paket: ['Paket umrah terdekat', 'Paket', 'plane'], berita: ['Berita terbaru', 'Berita', 'megaphone'], video: ['Video terbaru', 'Video', 'play'] };
  var K = O.kabar = { data: null }, tJemput = 0;

  /* beberapa permintaan dalam satu saat dikirim sebagai satu panggilan ke server */
  var antre = null;
  O.sekaligus = function (aksi, payload) {
    return new Promise(function (ok, gagal) { if (!antre) { antre = []; setTimeout(kirim, 40); } antre.push({ a: aksi, p: payload || {}, ok: ok, gagal: gagal }); });
  };
  function kirim() {
    var q = antre; antre = null;
    P.panggil('batch', { calls: q.map(function (x) { return { action: x.a, payload: x.p }; }) }, { diam: true }).then(function (r) { q.forEach(function (x, i) { if (r[i] && r[i].ok) x.ok(r[i].data); else x.gagal((r[i] || {}).error || {}); }); }, function (er) { q.forEach(function (x) { x.gagal(er); }); });
  }

  /* ---------------- simpanan di HP ---------------- */
  var _db = null;
  function idb() {
    return _db || (_db = new Promise(function (ok) {
      try { var r = indexedDB.open('ibad-portal', 1); r.onupgradeneeded = function () { r.result.createObjectStore('kabar'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = r.onblocked = function () { ok(null); }; } catch (x) { ok(null); }
    }));
  }
  function op(mode, fn) {
    return idb().then(function (d) { return d && new Promise(function (ok) { try { var t = d.transaction('kabar', mode), r = fn(t.objectStore('kabar')); t.oncomplete = function () { ok(r.result); }; t.onerror = t.onabort = function () { ok(null); }; } catch (x) { ok(null); } }); });
  }
  function kunci() { return ((st.data || {}).profil || {}).id || ''; }
  K.lupa = function () { K.data = null; tJemput = 0; op('readwrite', function (s) { return s.clear(); }); };
  K.urutan = function () { return (K.data && K.data.bagian) || BAWAAN; };

  /* ---------------- gambar: baru dimuat saat terlihat ---------------- */
  function gambar(u, ik) { return u ? '<img alt="" data-src="' + e(u) + '" decoding="async" referrerpolicy="no-referrer">' : kosongGbr(ik); }
  function kosongGbr(ik) { return '<span class="pt-kosong">' + ikon(ik || 'image') + '</span>'; }
  function drive(id, uk) { return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(id) + '&sz=w' + uk; }
  function muat(i) {
    var u = i.getAttribute('data-src'); if (!u) return; i.removeAttribute('data-src');
    i.onload = function () { i.classList.add('siap'); }; i.onerror = function () { var s = D.createElement('span'); s.className = 'pt-kosong'; s.innerHTML = ikon('image'); i.replaceWith(s); };
    i.src = u;
  }
  var io = 'IntersectionObserver' in W ? new IntersectionObserver(function (l) { l.forEach(function (x) { if (x.isIntersecting) { io.unobserve(x.target); muat(x.target); } }); }, { rootMargin: '160px 0px' }) : null;
  function tulis(el, h) { if (!el || el._h === h) return; el._h = h; el.innerHTML = h; el.querySelectorAll('img[data-src]').forEach(function (i) { if (io) io.observe(i); else muat(i); }); }

  /* ---------------- kartu ---------------- */
  function luar(u, isi, kelas) { return '<a class="' + kelas + '" target="_blank" rel="noopener noreferrer" href="' + e(u) + '">' + isi + '</a>'; }
  function kartuPaket(x) {
    var habis = x.sisa === 0;
    return luar(x.tautan, '<span class="kb-gbr b43">' + gambar(x.gambar, 'plane') + (habis ? '<span class="kb-cap">Penuh</span>' : '') + '</span><span class="kb-isi"><b class="kb-judul">' + e(x.nama) + '</b><span class="kb-baris">' + ikon('calendar', 'kecil') + e(tgl(x.tanggal[0], true)) + (x.tanggal.length > 1 ? ' <i>+' + (x.tanggal.length - 1) + ' tanggal</i>' : '') + '</span>' +
      (x.sisa !== null && !habis ? '<span class="kb-baris">' + ikon('users', 'kecil') + 'Sisa ' + angka(x.sisa) + ' seat</span>' : '') + '<span class="kb-harga"><small>Mulai</small> Rp' + angka(x.harga) + '</span></span>', 'kb-kartu paket');
  }
  function kartuBerita(x, penuh) {
    return luar(x.tautan, '<span class="kb-gbr ' + (penuh ? 'b11' : 'b1610') + '">' + gambar(x.gambar, 'megaphone') + '</span><span class="kb-isi"><small class="kb-ket">' + (x.kategori[0] ? '<span>' + e(x.kategori[0]) + '</span>' : '') + (x.tanggal ? e(tgl(x.tanggal, true)) : '') + '</small><b class="kb-judul">' + e(x.judul) + '</b>' + (penuh && x.cuplikan ? '<span class="kb-cuplik">' + e(x.cuplikan) + '</span>' : '') + '</span>', 'kb-kartu berita' + (penuh ? ' baris-penuh' : ''));
  }
  function kartuVideo(x) {
    return '<button type="button" class="kb-kartu video' + (x.pendek ? '' : ' lebar') + '" data-kb="putar" data-id="' + e(x.id) + '" aria-label="Putar video ' + e(x.judul) + '"><span class="kb-gbr ' + (x.pendek ? 'b916' : 'b169') + '">' + gambar('https://i.ytimg.com/vi/' + x.id + '/hqdefault.jpg', 'play') + '<span class="kb-putar">' + ikon('play') + '</span></span><span class="kb-isi"><b class="kb-judul">' + e(x.judul) + '</b>' + (x.tanggal ? '<small class="kb-ket">' + e(tgl(x.tanggal, true)) + '</small>' : '') + '</span></button>';
  }
  function siaran(x) {
    return x ? '<button type="button" class="kb-siaran" data-kb="putar" data-id="' + e(x.id) + '" data-siaran="1"><span class="kb-gbr b169">' + gambar('https://i.ytimg.com/vi/' + x.id + '/mqdefault.jpg', 'play') + '</span><span class="tumbuh"><span class="kb-live">Sedang tayang langsung</span><b>' + e(x.judul) + '</b></span>' + ikon('play') + '</button>' : '';
  }
  /* belum pernah terbaca, atau memang belum ada isinya: arahkan ke situs aslinya */
  function bukaAsli(j, x) {
    var yt = j === 'video', t = x.ada ? (j === 'paket' ? ['Belum ada jadwal yang pasti', 'Lihat semua paket di website IBAD TOUR.'] : ['Belum ada ' + (yt ? 'video' : 'berita') + ' baru', 'Lihat yang lain di ' + (yt ? 'channel YouTube' : 'website') + ' IBAD TOUR.']) :
      [{ paket: 'Paket umrah', berita: 'Berita', video: 'Video' }[j] + ' belum bisa ditampilkan di sini', 'Buka langsung di ' + (yt ? 'channel YouTube' : 'website') + ' IBAD TOUR.'];
    return '<div class="kb-asli"><span class="bulat-ikon">' + ikon(JENIS[j][2]) + '</span><span class="tumbuh"><b>' + t[0] + '</b><small>' + t[1] + '</small></span>' + luar(x.url, ikon('external-link', 'kecil') + (yt ? 'Buka YouTube' : 'Buka website'), 'btn kecil') + '</div>';
  }
  var KARTU = { paket: kartuPaket, berita: kartuBerita, video: kartuVideo };
  function deret(j) {
    var x = K.data[j], l = x.daftar.slice(0, K.data.jumlah || 6);
    return '<section class="kb-bagian"><div class="kb-kepala"><h2>' + JENIS[j][0] + '</h2>' + (l.length ? '<button type="button" class="tautan" data-kb="semua" data-v="' + j + '">Lihat semua' + ikon('chevron-right', 'kecil') + '</button>' : '') + '</div>' +
      (l.length ? Bar.html('kabar-' + j, 'kb-geser', l.map(function (y) { return KARTU[j](y); }).join(''), { atr: 'data-roda-bebas role="group" aria-label="' + JENIS[j][0] + '"' }) : bukaAsli(j, x)) + '</section>';
  }

  /* ---------------- banner ---------------- */
  function perangkat() { var u = navigator.userAgent || ''; return /Android/i.test(u) ? 'android' : /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? 'ios' : 'lain'; }
  function ditutup() { var o = {}; try { o = JSON.parse(localStorage.getItem(TUTUP) || '{}') || {}; } catch (x) { } Object.keys(o).forEach(function (k) { if (!(Date.now() - o[k] < 30 * HARI)) delete o[k]; }); return o; }
  function aksiBanner(b, kelas) {
    if (b.jenis !== 'APLIKASI') return b.tautan ? luar(b.tautan, ikon('external-link', 'kecil') + 'Buka', kelas + ' primer') : '';
    var a = K.data.aplikasi || {}, h = perangkat(), t = function (u, nama, satu) { return luar(u, ikon('download', 'kecil') + (satu ? 'Unduh di ' : '') + nama, kelas + ' primer'); };
    return (h !== 'ios' ? t(a.android, 'Google Play', h === 'android') : '') + (h !== 'android' ? t(a.ios, 'App Store', h === 'ios') : '');
  }
  function banner() {
    var tt = ditutup(), l = (K.data.banner || []).filter(function (b) { return !tt[b.id]; }), isi = l.map(function (b) {
      return '<article class="kb-banner"><button type="button" class="kb-gbr b169" data-kb="poster" data-id="' + e(b.id) + '" aria-label="Lihat poster ' + e(b.judul) + '">' + gambar(drive(b.gambarId, 900), 'image') + '</button><button type="button" class="kb-tutup" data-kb="tutup" data-id="' + e(b.id) + '" aria-label="Tutup banner ' + e(b.judul) + '">' + ikon('x', 'kecil') + 'Tutup</button>' +
        '<div class="kb-banner-isi"><b>' + e(b.judul) + '</b><div class="kb-aksi">' + aksiBanner(b, 'btn kecil') + '</div></div></article>';
    });
    return !l.length ? '' : l.length === 1 ? isi[0] : Bar.html('kabar-banner', 'kb-geser kb-deret-banner', isi.join(''), { atr: 'data-roda-bebas role="group" aria-label="Banner"' });
  }
  function poster(b) {
    MR.UI.modal({ judul: b.judul, sempit: true, isi: '<div class="pt-besar"><img alt="Poster ' + e(b.judul) + '" referrerpolicy="no-referrer" src="' + e(drive(b.gambarId, 1600)) + '"></div>',
      kaki: aksiBanner(b, 'btn') + '<a class="btn" target="_blank" rel="noopener noreferrer" href="https://drive.google.com/uc?export=download&id=' + e(b.gambarId) + '">' + ikon('download') + 'Simpan gambar</a><button type="button" class="btn" data-tutup>Tutup</button>' });
  }
  /* pemutar baru dibuat di sini, sesudah diketuk. Alamat halaman tidak dikirim, hanya nama situs (YouTube menolak pemutar tanpa itu) */
  function putar(x, langsung) {
    MR.UI.modal({ judul: x.judul, sempit: !!x.pendek, lebar: !x.pendek, isi: '<div class="kb-layar' + (x.pendek ? ' tegak' : '') + '"><iframe title="' + e(x.judul) + '" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" referrerpolicy="strict-origin-when-cross-origin" src="https://www.youtube-nocookie.com/embed/' + e(x.id) + '?autoplay=1&playsinline=1&rel=0"></iframe></div>',
      kaki: luar('https://www.youtube.com/' + (x.pendek ? 'shorts/' : langsung ? 'live/' : 'watch?v=') + x.id, ikon('external-link') + 'Buka di YouTube', 'btn') + '<button type="button" class="btn" data-tutup>Tutup</button>' });
  }

  /* ---------------- Beranda ---------------- */
  function rangka(el, j) { tulis(el, '<section class="kb-bagian"><div class="kb-kepala"><h2>' + JENIS[j][0] + '</h2></div><div class="kb-rangka"><div class="kerangka"></div><div class="kerangka"></div></div></section>'); }
  function gambarBeranda(w) {
    w.querySelectorAll('[data-kabar]').forEach(function (el) { var j = el.getAttribute('data-kabar'); tulis(el, j === 'siaran' ? siaran(K.data.siaran) : j === 'banner' ? banner() : K.data[j] ? deret(j) : ''); });
  }
  K.isi = function (w) {
    var tunggu = null;
    if (K.data) gambarBeranda(w);
    else {
      tunggu = setTimeout(function () { if (!K.data) ['paket', 'berita', 'video'].forEach(function (j) { rangka(w.querySelector('[data-kabar=' + j + ']'), j); }); }, 90);
      var pid = kunci();
      op('readonly', function (s) { return s.get(pid); }).then(function (d) { if (!d || K.data || pid !== kunci()) return; d.siaran = null; pakai(d); clearTimeout(tunggu); jemput(); }, function () { }).then(function () { if (!K.data) jemput(); });
      tugasRingkas(w); return;
    }
    tugasRingkas(w); jemput();
  };
  /* data baru: gambar ulang hanya bagian yang berubah; susunan berubah = Beranda digambar ulang */
  function pakai(d) {
    var susun = K.urutan().join(); K.data = d; var w = D.querySelector('[data-tab-isi]'); if (!w) return;
    if (st.tab === 'kabar') isiKabar(w);
    else if (st.tab === 'beranda') { if (K.urutan().join() !== susun) O.gambarTab(); else gambarBeranda(w); }
  }
  function jemput() {
    if (K.data && Date.now() - tJemput < 60000) return; tJemput = Date.now();
    var pid = kunci();
    O.sekaligus('portal.kabar', { v: K.data ? K.data.v : '' }).then(function (d) {
      if (pid !== kunci()) return;
      var baru = d.sama ? Object.assign({}, K.data, { waktu: d.waktu, siaran: d.siaran }) : d; delete baru.sama; pakai(baru);
      op('readwrite', function (s) { return s.put(baru, pid); });
    }, function () { tJemput = 0; if (K.data) return; var w = D.querySelector('[data-tab-isi]'); if (w && st.tab === 'beranda') w.querySelectorAll('[data-kabar]').forEach(function (el) { tulis(el, ''); }); else if (w && st.tab === 'kabar') isiKabar(w, true); });
  }
  function tugasRingkas(w) {
    var el = w.querySelector('[data-tugas-ringkas]'); if (!el) return;
    function isi(d) {
      var l = d.daftar.filter(function (t) { return !t.halangan; }), n = l.reduce(function (a, t) { return a + (+t.poin || 0); }, 0);
      tulis(el, '<button type="button" class="kb-tugas" data-p="ke" data-v="tugas"><span class="bulat-ikon">' + ikon('clipboard-list') + '</span><span class="tumbuh"><b>' + (l.length ? angka(l.length) + ' tugas bisa dikerjakan' : 'Belum ada tugas baru') + '</b><small>' + (l.length ? 'Kumpulkan sampai ' + angka(n) + ' poin' : 'Tugas baru akan tampil di sini') + '</small></span>' + ikon('chevron-right') + '</button>');
    }
    if (st.simpanan.tugas) isi(st.simpanan.tugas); else tulis(el, '<div class="kb-tugas kerangka"></div>');
    O.sekaligus('portal.tugas').then(function (d) { st.simpanan.tugas = d; if (el.isConnected) isi(d); }, function () { if (!st.simpanan.tugas) tulis(el, ''); });
  }

  /* ---------------- halaman Kabar IBAD TOUR ---------------- */
  function jam(ms) { var d = new Date(ms + 7 * 3600e3).toISOString(); return tgl(d.slice(0, 10), true) + ', ' + d.slice(11, 16).replace(':', '.') + ' WIB'; }
  function tabKabar() { return ['paket', 'berita', 'video'].filter(function (j) { return K.urutan().indexOf(j) > -1; }); }
  O.tab.kabar = function (w) {
    w.innerHTML = '<div class="pt-kepala"><button type="button" class="btn kecil" data-p="ke" data-v="beranda">' + ikon('arrow-left', 'kecil') + 'Beranda</button><h2>Kabar IBAD TOUR</h2></div><div data-kabar-tab></div><div data-kabar-isi class="kb-halaman"></div>';
    isiKabar(w); jemput();
  };
  function isiKabar(w, gagal) {
    var isi = w.querySelector('[data-kabar-isi]'), t = tabKabar(); if (!isi) return;
    if (!K.data) { tulis(isi, gagal ? '<section class="pub-kartu"><div class="kosong"><span class="bulat-ikon">' + ikon('triangle-alert') + '</span><b>Kabar belum bisa dimuat</b><p>Periksa koneksi internet Anda.</p><button type="button" class="btn primer" data-kb="ulang">Coba lagi</button></div></section>' : '<div class="kb-rangka"><div class="kerangka"></div><div class="kerangka"></div></div>'); return; }
    st.kabar = t.indexOf(st.kabar) > -1 ? st.kabar : t[0];
    tulis(w.querySelector('[data-kabar-tab]'), t.length > 1 ? Bar.html('tab-kabar', 'seg seg-penuh', t.map(function (j) { return '<button type="button" data-kb="tab" data-v="' + j + '" class="' + (st.kabar === j ? 'aktif' : '') + '" aria-pressed="' + (st.kabar === j) + '">' + JENIS[j][1] + '</button>'; }).join(''), { atr: 'role="group" aria-label="Jenis kabar"' }) : '');
    var j = st.kabar, x = K.data[j], yt = j === 'video', ms = (K.data.waktu || {})[j];
    tulis(isi, !j ? '' : (yt ? siaran(K.data.siaran) : '') + (x.daftar.length ? '<div class="kb-daftar ' + j + '">' + x.daftar.map(function (y) { return KARTU[j](y, true); }).join('') + '</div><div class="kb-kaki">' + (ms ? '<small>Diperbarui ' + e(jam(ms)) + '</small>' : '') + luar(x.url, ikon('external-link', 'kecil') + (yt ? 'Buka channel YouTube' : 'Buka website'), 'btn kecil') + '</div>' : bukaAsli(j, x)));
  }

  D.addEventListener('visibilitychange', function () { if (D.visibilityState === 'visible' && st.sesi && st.data && (st.tab === 'beranda' || st.tab === 'kabar')) jemput(); });
  D.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-kb]'); if (!b) return; var a = b.getAttribute('data-kb'), id = b.getAttribute('data-id'), d = K.data;
    if (a === 'ulang') { isiKabar(D.querySelector('[data-tab-isi]')); jemput(); return; }
    if (!d) return;
    if (a === 'semua') { st.kabar = b.getAttribute('data-v'); O.ke('kabar'); }
    else if (a === 'tab') { st.kabar = b.getAttribute('data-v'); isiKabar(D.querySelector('[data-tab-isi]')); }
    else if (a === 'putar') { var s = b.hasAttribute('data-siaran') ? d.siaran : null, v = s || d.video.daftar.filter(function (x) { return x.id === id; })[0]; if (v) putar(v, !!s); }
    else {
      var x = (d.banner || []).filter(function (y) { return y.id === id; })[0]; if (!x) return;
      if (a === 'poster') poster(x);
      else if (a === 'tutup') { var o = ditutup(); o[id] = Date.now(); try { localStorage.setItem(TUTUP, JSON.stringify(o)); } catch (y) { } tulis(D.querySelector('[data-kabar=banner]'), banner()); MR.UI.toast('Banner disembunyikan 30 hari di perangkat ini.', 'ok'); }
    }
  });
})(window, document);
