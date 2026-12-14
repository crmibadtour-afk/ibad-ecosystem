/* =====================================================================
 * tema.js — pengaturan tampilan (warna, huruf, identitas, tata letak)
 * Berlaku untuk semua pengguna. Warna status (hijau, emas tua, merah) tetap.
 * Teks di atas aksen dipilih otomatis gelap/terang; kombinasi sulit dibaca ditolak.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var BRAND = { aksen: '#D9BB45', teks: '#282828', latar: '#F2F2F2', gradasi: '#F5EAC0', huruf: 'avenir', ukuran: 'sedang', kepadatan: 'lega', sudut: 20 };
  var HURUF = {
    avenir: { label: 'Avenir Next Arabic (cadangan Nunito Sans)', css: '"Avenir Next Arabic", "Avenir Next", Avenir, "Nunito Sans", system-ui, sans-serif' },
    nunito: { label: 'Nunito Sans', css: '"Nunito Sans", system-ui, sans-serif' },
    jakarta: { label: 'Plus Jakarta Sans', css: '"Plus Jakarta Sans", system-ui, sans-serif', gf: 'Plus+Jakarta+Sans:wght@400;600;700;800' },
    inter: { label: 'Inter', css: '"Inter", system-ui, sans-serif', gf: 'Inter:wght@400;600;700;800' },
    source: { label: 'Source Sans 3', css: '"Source Sans 3", system-ui, sans-serif', gf: 'Source+Sans+3:wght@400;600;700;800' },
    unggahan: { label: 'Berkas font yang diunggah', css: '"Huruf Kantor", "Nunito Sans", system-ui, sans-serif' }
  };
  function hexRgb(h) { h = String(h || '').replace('#', ''); if (!/^[0-9a-f]{6}$/i.test(h)) return null; return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; }
  function rgbHex(c) { return '#' + c.map(function (x) { return ('0' + Math.round(Math.max(0, Math.min(255, x))).toString(16)).slice(-2); }).join('').toUpperCase(); }
  function campur(a, b, t) { var x = hexRgb(a), y = hexRgb(b); return rgbHex(x.map(function (v, i) { return v + (y[i] - v) * t; })); }
  function lum(h) { var c = hexRgb(h).map(function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; }
  function kontras(a, b) { var x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); }
  function teksDiAtas(bg) { return kontras(bg, '#282828') >= kontras(bg, '#FFFFFF') ? '#282828' : '#FFFFFF'; }

  /* periksa kombinasi; kembalikan daftar masalah (kosong = aman) */
  function periksa(t) {
    var m = [];
    ['aksen', 'teks', 'latar', 'gradasi'].forEach(function (k) { if (t[k] && !hexRgb(t[k])) m.push('Kode warna ' + k + ' harus berbentuk #RRGGBB.'); });
    if (m.length) return m;
    var aksen = t.aksen || BRAND.aksen, teks = t.teks || BRAND.teks, latar = t.latar || BRAND.latar;
    if (kontras(teks, '#FFFFFF') < 7) m.push('Teks gelap kurang kontras di atas kartu putih. Pilih warna teks yang lebih gelap.');
    if (kontras(teks, latar) < 4.5) m.push('Teks sulit dibaca di atas warna latar.');
    if (kontras(aksen, teksDiAtas(aksen)) < 4.5) m.push('Warna aksen tidak cukup kontras dengan teks di atasnya.');
    if (kontras(latar, '#FFFFFF') > 1.6) m.push('Latar terlalu gelap; kartu putih menjadi terlalu mencolok.');
    return m;
  }

  function muatGoogleFont(gf) {
    if (!gf || D.querySelector('link[data-gf="' + gf + '"]')) return;
    var l = D.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=' + gf + '&display=swap'; l.setAttribute('data-gf', gf); D.head.appendChild(l);
  }
  function pasangFontUnggahan(f) {
    if (!f || !f.data) return;
    var gaya = D.getElementById('font-unggahan') || D.head.appendChild(Object.assign(D.createElement('style'), { id: 'font-unggahan' }));
    var fmt = /woff2/i.test(f.nama) ? 'woff2' : /woff/i.test(f.nama) ? 'woff' : /otf/i.test(f.nama) ? 'opentype' : 'truetype';
    gaya.textContent = '@font-face{font-family:"Huruf Kantor";src:url(data:' + (f.mime || 'font/' + fmt) + ';base64,' + f.data + ') format("' + fmt + '");font-display:swap;font-weight:100 900;}';
  }

  function terapkan(t, aset) {
    t = Object.assign({}, BRAND, t || {});
    if (periksa(t).length) t = Object.assign({}, BRAND, { huruf: t.huruf, ukuran: t.ukuran, kepadatan: t.kepadatan, sudut: t.sudut });
    var r = D.documentElement.style, rgb = hexRgb(t.aksen);
    r.setProperty('--merek', t.aksen); r.setProperty('--merek-rgb', rgb.join(', '));
    r.setProperty('--merek-hover', campur(t.aksen, '#FFFFFF', 0.18)); r.setProperty('--merek-tua', campur(t.aksen, '#000000', 0.22));
    r.setProperty('--merek-teks', teksDiAtas(t.aksen));
    r.setProperty('--emas-muda', campur(t.aksen, '#FFFFFF', 0.4)); r.setProperty('--emas-lembut', campur(t.aksen, '#FFFFFF', 0.82)); r.setProperty('--emas-sangat', campur(t.aksen, '#FFFFFF', 0.9));
    r.setProperty('--emas-tua', campur(t.aksen, '#000000', 0.22));
    r.setProperty('--tinta', t.teks); r.setProperty('--gelap', t.teks); r.setProperty('--latar', t.latar);
    r.setProperty('--gradasi-rincian', 'linear-gradient(180deg, ' + t.gradasi + ' 0%, ' + campur(t.gradasi, '#FFFFFF', 0.55) + ' 180px, #FFFFFF 460px)');
    r.setProperty('--r-kartu', Math.max(8, Math.min(28, +t.sudut || 20)) + 'px');
    var h = HURUF[t.huruf] || HURUF.avenir; muatGoogleFont(h.gf);
    r.setProperty('--f-judul', h.css); r.setProperty('--f-isi', h.css);
    D.documentElement.dataset.ukuran = t.ukuran || 'sedang';
    D.documentElement.dataset.kepadatan = t.kepadatan || 'lega';
    var meta = D.querySelector('meta[name="theme-color"]'); if (meta) meta.content = t.latar;
    aset = aset || {};
    Tema.logo = aset.logo ? aset.logo.url : 'assets/logo-hitam.png';
    D.querySelectorAll('img[data-logo]').forEach(function (i) { i.src = Tema.logo; });
    var fav = D.querySelector('link[rel="icon"]'); if (fav) fav.href = aset.favicon ? aset.favicon.url : 'assets/favicon.png';
    Tema.latarMasuk = aset.latar ? aset.latar.url : '';
    Tema.aktif = t;
    MR.logo = 'assets/ikon-emas.png';
  }

  /* publik.tampilan disimpan di perangkat agar tampil seketika, lalu diperbarui diam-diam */
  function muat() {
    var simpan = null;
    try { simpan = JSON.parse(localStorage.getItem('ibad_tampilan') || 'null'); } catch (e) { }
    if (simpan) { terapkan(simpan.tampilan, simpan.aset); if (simpan.namaAplikasi) Tema.namaAplikasi = simpan.namaAplikasi; }
    else terapkan(null, null);
    return API.get('publik.tampilan').then(function (d) {
      Tema.namaAplikasi = d.namaAplikasi || 'IBAD TOUR Ecosystem';
      var beda = !simpan || simpan.rev !== d.rev;
      try { localStorage.setItem('ibad_tampilan', JSON.stringify(d)); } catch (e) { }
      if (beda) terapkan(d.tampilan, d.aset);
      if (d.aset && d.aset.font && (d.tampilan || {}).huruf === 'unggahan') muatFont(d.aset.font.waktu);
      return beda;
    }).catch(function () { return false; });
  }
  function muatFont(waktu) {
    var kunci = 'ibad_font_' + waktu;
    try { var ada = localStorage.getItem(kunci); if (ada) { pasangFontUnggahan(JSON.parse(ada)); return; } } catch (e) { }
    API.get('publik.font').then(function (f) {
      if (!f) return; pasangFontUnggahan(f);
      try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('ibad_font_') === 0) localStorage.removeItem(k); }); localStorage.setItem(kunci, JSON.stringify(f)); } catch (e) { }
    }).catch(function () { });
  }

  var Tema = { BRAND: BRAND, HURUF: HURUF, terapkan: terapkan, periksa: periksa, kontras: kontras, teksDiAtas: teksDiAtas, muat: muat, muatFont: muatFont, pasangFontUnggahan: pasangFontUnggahan, logo: 'assets/logo-hitam.png', latarMasuk: '', namaAplikasi: 'IBAD TOUR Ecosystem', aktif: BRAND };
  W.Tema = Tema;
})(window, document);
