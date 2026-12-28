/* =====================================================================
 * bar.js — satu komponen untuk SEMUA bar kategori (v2.2.2): tab, pill saringan,
 * toggle segmen, dan bar tahapan. Selalu satu baris; bila tidak muat, digeser.
 *   HP      : usap (momentum bawaan perangkat + berhenti di item)
 *   Desktop : roda mouse/trackpad, seret, panah bundar, fokus keyboard
 * Pakai: Bar.html('nama-unik', 'seg', isiHtml, { atr: 'role="tablist"', gaya: 'margin-top:8px' })
 * Item aktif dikenali dari kelas "aktif" atau "kini". Perilaku terpasang sendiri
 * begitu bar masuk ke halaman, jadi halaman cukup menulis HTML-nya.
 * Tampilan: css/bar.css.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var MR = W.MR, keadaan = new WeakMap(), ingat = {};   /* ingat[nama] = posisi & item aktif terakhir, supaya tetap di tempat saat halaman digambar ulang */
  var TEPI = 1.5;   /* toleransi pembulatan piksel saat zoom */

  function html(nama, kelas, isi, o) {
    o = o || {};
    var panah = function (sisi, ik) { return '<button type="button" class="bar-panah ' + sisi + '" tabindex="-1" aria-hidden="true">' + W.ikon(ik) + '</button>'; };
    return '<div class="bar b-' + kelas.split(' ')[0] + '" data-bar="' + nama + '"' + (o.gaya ? ' style="' + o.gaya + '"' : '') + '><div class="bar-rel ' + kelas + '"' + (o.atr ? ' ' + o.atr : '') + '>' + isi + '</div>' +
      panah('kiri', 'chevron-left') + panah('kanan', 'chevron-right') + '</div>';
  }

  function batas(s) { return Math.max(0, s.rel.scrollWidth - s.rel.clientWidth); }
  function itemAktif(s) { return s.rel.querySelector(':scope > .aktif, :scope > .kini'); }
  function kunciAktif(s) { var a = itemAktif(s); return a ? Array.prototype.indexOf.call(s.rel.children, a) : -1; }

  /* panah & tepi memudar mengikuti isi yang masih tersembunyi */
  function hitung(s) {
    var maks = batas(s), x = s.rel.scrollLeft, geser = maks > TEPI;
    s.el.classList.toggle('geser', geser);
    s.el.classList.toggle('ada-kiri', geser && x > TEPI);
    s.el.classList.toggle('ada-kanan', geser && maks - x > TEPI);
    /* bar tanpa tombol (tahapan) tetap bisa digeser dengan tombol panah keyboard */
    if (!s.adaFokus) { if (geser) s.rel.tabIndex = 0; else s.rel.removeAttribute('tabindex'); }
    if (s.rel.isConnected && s.rel.clientWidth) ingat[s.nama].x = x;
  }

  /* ---------- gerak halus: satu penggerak untuk panah, roda, seret, dan fokus ---------- */
  function berhenti(s) { if (s.raf) cancelAnimationFrame(s.raf); s.raf = 0; s.tujuan = null; s.rel.classList.remove('jalan'); }
  function geserKe(s, x, halus) {
    x = Math.max(0, Math.min(batas(s), x));
    if (!halus || MR.U.gerakDikurangi() || Math.abs(x - s.rel.scrollLeft) < 1) { berhenti(s); s.rel.scrollLeft = x; hitung(s); return; }
    s.tujuan = x;
    if (s.raf) return;
    var pos = s.rel.scrollLeft, lalu = performance.now();
    s.rel.classList.add('jalan');   /* jepitan item dimatikan selama bergerak */
    s.raf = requestAnimationFrame(function langkah(kini) {
      if (!s.rel.isConnected || s.tujuan == null) { berhenti(s); return; }
      var dt = Math.min(48, Math.max(1, kini - lalu)); lalu = kini;
      pos += (s.tujuan - pos) * (1 - Math.exp(-dt / 85));
      if (Math.abs(s.tujuan - pos) < 0.6) { x = s.tujuan; berhenti(s); s.rel.scrollLeft = x; hitung(s); return; }
      s.rel.scrollLeft = pos;
      s.raf = requestAnimationFrame(langkah);
    });
  }
  function tengah(s, item, halus) {
    if (!item || !s.rel.clientWidth) return;
    var a = item.getBoundingClientRect(), b = s.rel.getBoundingClientRect();
    geserKe(s, s.rel.scrollLeft + (a.left + a.width / 2) - (b.left + b.width / 2), halus);
  }
  function posisi(s) { return s.tujuan == null ? s.rel.scrollLeft : s.tujuan; }

  /* ---------- masukan pengguna ---------- */
  function pasangMasukan(s) {
    var el = s.el, rel = s.rel;
    rel.addEventListener('scroll', function () { hitung(s); }, { passive: true });
    rel.addEventListener('touchstart', function () { berhenti(s); s.manual = true; }, { passive: true });

    /* roda vertikal dialihkan ke samping; di ujung bar, halaman kembali yang bergulir. Ctrl+roda = zoom browser, dibiarkan */
    el.addEventListener('wheel', function (ev) {
      if (ev.ctrlKey || !el.classList.contains('geser') || rel.hasAttribute('data-roda-bebas')) return;      /* deretan kartu tinggi: roda tetap menggulir halaman */
      s.manual = true;
      if (Math.abs(ev.deltaX) >= Math.abs(ev.deltaY)) { berhenti(s); return; }
      var d = ev.deltaY * (ev.deltaMode === 1 ? 20 : ev.deltaMode === 2 ? rel.clientWidth : 1), x = posisi(s), maks = batas(s);
      if (!ev.cancelable || (d > 0 ? x >= maks - TEPI : x <= TEPI)) return;
      ev.preventDefault();
      geserKe(s, x + d, Math.abs(d) >= 30);
    }, { passive: false });

    /* seret dengan mouse; klik tidak ikut terpicu setelah menyeret */
    rel.addEventListener('pointerdown', function (ev) {
      s.terseret = false;
      if (ev.pointerType !== 'mouse' || ev.button !== 0 || !el.classList.contains('geser')) return;
      berhenti(s);
      var x0 = ev.clientX, awal = rel.scrollLeft, xAkhir = x0, tAkhir = ev.timeStamp, laju = 0;
      function gerak(e) {
        if (!s.terseret && Math.abs(e.clientX - x0) < 5) return;
        s.terseret = true; s.manual = true; el.classList.add('seret');
        var dt = e.timeStamp - tAkhir; if (dt > 0) laju = (e.clientX - xAkhir) / dt;
        xAkhir = e.clientX; tAkhir = e.timeStamp;
        rel.scrollLeft = awal - (e.clientX - x0);
      }
      function lepas(e) {
        W.removeEventListener('pointermove', gerak); W.removeEventListener('pointerup', lepas); W.removeEventListener('pointercancel', lepas);
        el.classList.remove('seret');
        if (s.terseret && e.timeStamp - tAkhir < 60 && Math.abs(laju) > 0.2) geserKe(s, rel.scrollLeft - laju * 160, true);
        setTimeout(function () { s.terseret = false; }, 0);
      }
      W.addEventListener('pointermove', gerak); W.addEventListener('pointerup', lepas); W.addEventListener('pointercancel', lepas);
    });
    rel.addEventListener('dragstart', function (ev) { ev.preventDefault(); });
    el.addEventListener('click', function (ev) {
      if (s.terseret) { ev.preventDefault(); ev.stopPropagation(); return; }
      var p = ev.target.closest('.bar-panah'); if (!p) return;
      ev.preventDefault(); ev.stopPropagation(); s.manual = true;
      geserKe(s, posisi(s) + (p.classList.contains('kiri') ? -1 : 1) * Math.max(60, rel.clientWidth * 0.7), true);
    }, true);

    /* Tab di keyboard: item yang mendapat fokus digeser ke tengah */
    rel.addEventListener('focusin', function (ev) { var i = ev.target; if (i !== rel && i.matches(':focus-visible')) tengah(s, i, true); });
  }

  /* ---------- lebar berubah: zoom browser, ukuran huruf, panel dibuka/ditutup, font selesai dimuat ---------- */
  var pengamatUkuran = W.ResizeObserver ? new ResizeObserver(function (daftar) {
    var kena = new Set();
    daftar.forEach(function (d) { var s = keadaan.get(d.target) || keadaan.get(d.target.parentElement); if (s) kena.add(s); });
    kena.forEach(function (s) {
      var w = s.rel.clientWidth, muncul = !s.lebar && w; s.lebar = w; if (!w) return;
      if (muncul || !s.manual) tengah(s, itemAktif(s), false);
      hitung(s);
    });
  }) : null;
  function amati(s) { if (!pengamatUkuran) return; pengamatUkuran.observe(s.rel); Array.prototype.forEach.call(s.rel.children, function (c) { pengamatUkuran.observe(c); }); }

  function pasang(el) {
    var rel = el.querySelector('.bar-rel'); if (!rel || keadaan.has(rel)) return;
    var nama = el.getAttribute('data-bar') || 'bar', lama = ingat[nama];
    var s = { el: el, rel: rel, nama: nama, raf: 0, tujuan: null, manual: false, terseret: false, lebar: rel.clientWidth, adaFokus: !!rel.querySelector('a[href], button, input') };
    keadaan.set(rel, s);
    var aktif = kunciAktif(s), lanjut = lama && Date.now() - lama.hilang < 1500;   /* halaman digambar ulang, bukan dibuka baru */
    ingat[nama] = { x: 0, aktif: aktif, hilang: 0 };
    pasangMasukan(s);
    if (lanjut) { rel.scrollLeft = lama.x; s.manual = lama.manual && lama.aktif === aktif; if (lama.aktif !== aktif) tengah(s, itemAktif(s), true); }
    else tengah(s, itemAktif(s), false);
    hitung(s); amati(s);
    /* item aktif berganti tanpa gambar ulang */
    new MutationObserver(function (m) {
      if (m.some(function (x) { return x.type === 'childList' && x.target === rel; })) amati(s);
      var k = kunciAktif(s); if (k !== ingat[nama].aktif) { ingat[nama].aktif = k; s.manual = false; tengah(s, itemAktif(s), true); }
      hitung(s);
    }).observe(rel, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  }
  function cari(n) { return n.nodeType !== 1 ? [] : (n.classList.contains('bar') ? [n] : []).concat(Array.prototype.slice.call(n.getElementsByClassName('bar'))); }
  function mulai() {
    cari(D.body).forEach(pasang);
    new MutationObserver(function (daftar) {
      daftar.forEach(function (m) { m.removedNodes.forEach(function (n) { cari(n).forEach(function (el) {
        var s = keadaan.get(el.querySelector('.bar-rel')); if (s && !el.isConnected && ingat[s.nama]) { ingat[s.nama].hilang = Date.now(); ingat[s.nama].manual = s.manual; }
      }); }); });
      daftar.forEach(function (m) { m.addedNodes.forEach(function (n) { if (n.isConnected) cari(n).forEach(pasang); }); });
    }).observe(D.body, { childList: true, subtree: true });
  }
  W.Bar = { html: html };
  if (D.body) mulai(); else D.addEventListener('DOMContentLoaded', mulai);
})(window, document);
