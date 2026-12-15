/* =====================================================================
 * kartu.js — ID Card Shahib (dua sisi, tanpa foto) dengan barcode Code 128 atau QR.
 * Digambar di perangkat (canvas, 300 dpi, ukuran kartu 54 × 85,6 mm tegak),
 * lalu bisa diunduh sebagai PDF/PNG atau dicetak. Dipakai App Kantor & Portal.
 * Isi kode = kode ITI (mis. ITI00001), sehingga bisa dipindai kamera HP
 * maupun alat pemindai barcode untuk absensi majelis.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var LEBAR = 638, TINGGI = 1011;                          /* 54 × 85,6 mm pada 300 dpi */
  var EMAS = '#D9BB45', EMAS_MUDA = '#E6D285', ARANG = '#262626';
  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];

  /* ---------------- Code 128 (set B) ---------------- */
  var POLA = ['212222', '222122', '222221', '121223', '121322', '131222', '122213', '122312', '132212', '221213', '221312', '231212', '112232', '122132', '122231', '113222', '123122', '123221', '223211', '221132', '221231', '213212', '223112', '312131', '311222', '321122', '321221', '312212', '322112', '322211', '212123', '212321', '232121', '111323', '131123', '131321', '112313', '132113', '132311', '211313', '231113', '231311', '112133', '112331', '132131', '113123', '113321', '133121', '313121', '211331', '231131', '213113', '213311', '213131', '311123', '311321', '331121', '312113', '312311', '332111', '314111', '221411', '431111', '111224', '111422', '121124', '121421', '141122', '141221', '112214', '112412', '122114', '122411', '142112', '142211', '241211', '221114', '413111', '241112', '134111', '111242', '121142', '121241', '114212', '124112', '124211', '411212', '421112', '421211', '212141', '214121', '412121', '111143', '111341', '131141', '114113', '114311', '411113', '411311', '113141', '114131', '311141', '411131', '211412', '211214', '211232', '2331112'];
  function code128(teks) {
    var kode = [104], jumlah = 104;
    for (var i = 0; i < teks.length; i++) {
      var c = teks.charCodeAt(i) - 32;
      if (c < 0 || c > 94) throw new Error('Karakter tidak didukung barcode.');
      kode.push(c); jumlah += c * (i + 1);
    }
    kode.push(jumlah % 103); kode.push(106);
    var modul = [];                                       /* lebar batang/spasi bergantian, dimulai batang */
    kode.forEach(function (k) { POLA[k].split('').forEach(function (n) { modul.push(+n); }); });
    return modul;
  }

  /* ---------------- pemuat gambar & huruf ---------------- */
  var _gbr = {};
  function muatGambar(src) {
    if (_gbr[src]) return _gbr[src];
    _gbr[src] = new Promise(function (ok) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; });
    return _gbr[src];
  }
  function siapHuruf() {
    if (!D.fonts || !D.fonts.load) return Promise.resolve();
    return Promise.all(['800 60px "Nunito Sans"', '700 30px "Nunito Sans"', '600 24px "Nunito Sans"', '400 22px "Nunito Sans"'].map(function (f) { return D.fonts.load(f).catch(function () { }); }));
  }
  var _qr = null;
  function muatQr() {
    if (W.qrcode) return Promise.resolve(W.qrcode);
    if (_qr) return _qr;
    _qr = new Promise(function (ok, gagal) {
      var s = D.createElement('script'); s.src = (Kartu.basis || '') + 'js/vendor/qrcode.js'; s.async = true;
      s.onload = function () { ok(W.qrcode); }; s.onerror = function () { _qr = null; gagal(new Error('Pustaka QR gagal dimuat. Periksa koneksi.')); };
      D.head.appendChild(s);
    });
    return _qr;
  }
  var HURUF = '"Nunito Sans", "Avenir Next", Avenir, system-ui, sans-serif';

  /* ---------------- pembantu gambar ---------------- */
  function kanvas() { var c = D.createElement('canvas'); c.width = LEBAR; c.height = TINGGI; return c; }
  function latarArang(g) {
    var gr = g.createLinearGradient(0, 0, 0, TINGGI); gr.addColorStop(0, '#2C2C2B'); gr.addColorStop(1, '#1F1F1E');
    g.fillStyle = gr; g.fillRect(0, 0, LEBAR, TINGGI);
    /* pola lingkaran bertumpuk khas brand, sangat samar */
    g.save(); g.strokeStyle = 'rgba(255,255,255,0.035)'; g.lineWidth = 2;
    for (var y = 0; y < 5; y++) for (var x = 0; x < 5; x++) { g.beginPath(); g.arc(x * 160 - 20 + (y % 2) * 80, TINGGI - 300 + y * 80, 80, 0, Math.PI * 2); g.stroke(); }
    g.restore();
  }
  /* cincin foil emas (tekstur dari aset lengkung) yang terpotong tepi kartu */
  function cincinFoil(g, foil, cx, cy, r1, r2) {
    g.save(); g.beginPath(); g.arc(cx, cy, r1, 0, Math.PI * 2); g.arc(cx, cy, r2, 0, Math.PI * 2, true); g.closePath(); g.clip();
    if (foil) g.drawImage(foil, cx - r1, cy - r1, r1 * 2, r1 * 2.2);
    else { var gr = g.createLinearGradient(cx - r1, cy - r1, cx + r1, cy + r1); gr.addColorStop(0, EMAS_MUDA); gr.addColorStop(.55, EMAS); gr.addColorStop(1, '#A98E23'); g.fillStyle = gr; g.fillRect(cx - r1, cy - r1, r1 * 2, r1 * 2); }
    g.restore();
  }
  function pendar(g, x, y, r) {
    var gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(217,187,69,0.28)'); gr.addColorStop(1, 'rgba(217,187,69,0)');
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function teksTengah(g, t, y, font, warna, spasi) {
    g.font = font; g.fillStyle = warna; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    if ('letterSpacing' in g) { g.letterSpacing = (spasi || 0) + 'px'; g.fillText(t, LEBAR / 2 + (spasi || 0) / 2, y); g.letterSpacing = '0px'; }
    else g.fillText(t, LEBAR / 2, y);
  }
  /* bungkus teks per kata ke beberapa baris */
  function bungkus(g, t, maks) {
    var kata = String(t || '').split(/\s+/).filter(Boolean), baris = [], b = '';
    kata.forEach(function (k) { var c = b ? b + ' ' + k : k; if (g.measureText(c).width > maks && b) { baris.push(b); b = k; } else b = c; });
    if (b) baris.push(b);
    return baris;
  }
  function kotakBulat(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function lubangTali(g) { g.save(); kotakBulat(g, LEBAR / 2 - 62, 34, 124, 20, 10); g.fillStyle = 'rgba(0,0,0,0.38)'; g.fill(); g.strokeStyle = 'rgba(255,255,255,0.06)'; g.lineWidth = 2; g.stroke(); g.restore(); }

  /* ---------------- sisi depan ---------------- */
  function depan(d, aset) {
    var c = kanvas(), g = c.getContext('2d');
    latarArang(g);
    pendar(g, LEBAR, 0, 420); pendar(g, 0, TINGGI, 380);
    cincinFoil(g, aset.foil, LEBAR + 30, -40, 300, 268);
    cincinFoil(g, aset.foil, -70, TINGGI + 40, 230, 206);
    lubangTali(g);
    if (aset.logo) { var lw = 430, lh = lw * aset.logo.height / aset.logo.width; g.drawImage(aset.logo, (LEBAR - lw) / 2, 150, lw, lh); }
    teksTengah(g, 'KARTU ANGGOTA', 330, '700 22px ' + HURUF, 'rgba(255,255,255,0.55)', 6);
    g.fillStyle = EMAS; g.fillRect(LEBAR / 2 - 36, 356, 72, 3);
    teksTengah(g, d.jenis === 'TRAVELPRENEUR' ? 'SHAHIB TRAVELPRENEUR' : 'SHAHIB MEMBERSHIP', 440, '800 30px ' + HURUF, EMAS, 4);
    /* nama: dikecilkan otomatis sampai muat (maks. 3 baris) */
    var uk = 60, baris;
    do { g.font = '800 ' + uk + 'px ' + HURUF; baris = bungkus(g, String(d.nama || '').toUpperCase(), 540); uk -= 4; } while ((baris.length > 3 || baris.some(function (b) { return g.measureText(b).width > 540; })) && uk > 26);
    uk += 4;
    var tinggiBaris = uk * 1.12, y0 = 560 - (baris.length - 1) * tinggiBaris / 2 + uk * 0.35;
    baris.forEach(function (b, i) { teksTengah(g, b, y0 + i * tinggiBaris, '800 ' + uk + 'px ' + HURUF, '#FFFFFF'); });
    teksTengah(g, 'KODE ANGGOTA', 760, '700 20px ' + HURUF, 'rgba(255,255,255,0.55)', 5);
    teksTengah(g, d.kodeIti || 'ITI00000', 832, '800 66px ' + HURUF, EMAS_MUDA, 6);
    if (d.tanggalAktif) { var t = String(d.tanggalAktif); teksTengah(g, 'Anggota sejak ' + BULAN[+t.slice(5, 7) - 1] + ' ' + t.slice(0, 4), 884, '600 22px ' + HURUF, 'rgba(255,255,255,0.72)'); }
    teksTengah(g, 'Perjalanan Penuh Cinta', 962, 'italic 600 24px ' + HURUF, EMAS);
    return c;
  }

  /* ---------------- sisi belakang ---------------- */
  function belakang(d, aset) {
    var c = kanvas(), g = c.getContext('2d');
    latarArang(g);
    pendar(g, LEBAR, TINGGI, 380);
    cincinFoil(g, aset.foil, LEBAR + 120, TINGGI + 70, 210, 188);
    lubangTali(g);
    if (aset.ikon) { var ih = 92, iw = ih * aset.ikon.width / aset.ikon.height; g.drawImage(aset.ikon, (LEBAR - iw) / 2, 92, iw, ih); }
    teksTengah(g, 'IBAD TOUR', 236, '800 30px ' + HURUF, '#FFFFFF', 6);
    /* panel putih berisi kode */
    var qr = d.kode !== 'BARCODE', pw = 450, ph = qr ? 430 : 290, px = (LEBAR - pw) / 2, py = 272;
    g.save(); g.shadowColor = 'rgba(0,0,0,0.35)'; g.shadowBlur = 24; g.shadowOffsetY = 8; kotakBulat(g, px, py, pw, ph, 30); g.fillStyle = '#FFFFFF'; g.fill(); g.restore();
    g.fillStyle = '#1F1F1F';
    if (qr && aset.qr) {
      var q = aset.qr, n = q.getModuleCount(), luas = 312, sel = Math.floor(luas / n), lebarQr = sel * n, qx = (LEBAR - lebarQr) / 2, qy = py + 30;
      for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect(qx + k * sel, qy + r * sel, sel, sel);
      teksTengah(g, d.kodeIti, py + ph - 32, '800 38px ' + HURUF, '#1F1F1F', 4);
    } else {
      var modul = code128(d.kodeIti || 'ITI00000'), total = modul.reduce(function (a, b) { return a + b; }, 0), m = Math.max(2, Math.floor(pw / (total + 20))), bx = (LEBAR - total * m) / 2, x = bx;
      modul.forEach(function (w, i) { if (i % 2 === 0) g.fillRect(x, py + 38, w * m, 160); x += w * m; });
      teksTengah(g, d.kodeIti, py + ph - 34, '800 38px ' + HURUF, '#1F1F1F', 8);
    }
    var y = py + ph + 58, batasBawah = TINGGI - 150;
    g.font = '600 23px ' + HURUF;
    bungkus(g, 'Tunjukkan kartu ini kepada petugas saat absensi Majelis Taklim Ibadurrahman.', 520).forEach(function (b) { teksTengah(g, b, y, '600 23px ' + HURUF, '#FFFFFF'); y += 32; });
    y += 10; g.font = '400 19px ' + HURUF;
    bungkus(g, d.catatan || '', 520).forEach(function (b) { if (y > batasBawah) return; teksTengah(g, b, y, '400 19px ' + HURUF, 'rgba(255,255,255,0.62)'); y += 26; });
    g.fillStyle = 'rgba(217,187,69,0.55)'; g.fillRect(LEBAR / 2 - 140, TINGGI - 124, 280, 2);
    teksTengah(g, 'www.ibadtour.com', TINGGI - 86, '700 22px ' + HURUF, EMAS);
    teksTengah(g, '0811 355 567 (Admin 1) · 0811 315 446 (Admin 2)', TINGGI - 52, '600 19px ' + HURUF, 'rgba(255,255,255,0.78)');
    return c;
  }

  /* ---------------- API ---------------- */
  function gambar(d) {
    var b = Kartu.basis || '';
    return Promise.all([siapHuruf(), muatGambar(b + 'assets/logo-emas.png'), muatGambar(b + 'assets/lengkung-emas.webp'), muatGambar(b + 'assets/ikon-emas.png'),
      d.kode === 'BARCODE' ? Promise.resolve(null) : muatQr()]).then(function (h) {
      var aset = { logo: h[1], foil: h[2], ikon: h[3], qr: null };
      if (h[4]) { var q = h[4](0, 'M'); q.addData(d.kodeIti || 'ITI00000'); q.make(); aset.qr = q; }
      return { depan: depan(d, aset), belakang: belakang(d, aset) };
    });
  }
  function namaBerkas(d, akhir) { return 'ID Card ' + (d.kodeIti || '') + ' ' + String(d.nama || '').replace(/[^\w\s-]+/g, '').trim() + akhir; }
  function keBlob(c, mime, mutu) { return new Promise(function (ok) { if (c.toBlob) c.toBlob(ok, mime, mutu); else ok(UIX.blobDari(c.toDataURL(mime, mutu).split(',')[1], mime)); }); }
  /* PDF 2 halaman seukuran kartu (54 × 85,6 mm), gambar JPEG penuh */
  function pdf(kanvasList) {
    var w = 153.07, h = 242.65, enc = new TextEncoder(), bagian = [], panjang = 0, ofs = [];
    function tulis(x) { var u = typeof x === 'string' ? enc.encode(x) : x; bagian.push(u); panjang += u.length; }
    function obj(n, isi) { ofs[n] = panjang; tulis(n + ' 0 obj\n'); isi(); tulis('\nendobj\n'); }
    var jpg = kanvasList.map(function (c) { var b64 = c.toDataURL('image/jpeg', 0.93).split(',')[1], bin = atob(b64), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return u; });
    var n = kanvasList.length, kids = [];
    for (var i = 0; i < n; i++) kids.push((3 + i * 3) + ' 0 R');
    tulis('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    obj(1, function () { tulis('<< /Type /Catalog /Pages 2 0 R >>'); });
    obj(2, function () { tulis('<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + n + ' >>'); });
    jpg.forEach(function (u, i) {
      var p = 3 + i * 3, isi = 'q ' + w + ' 0 0 ' + h + ' 0 0 cm /Im' + i + ' Do Q';
      obj(p, function () { tulis('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + w + ' ' + h + '] /Resources << /XObject << /Im' + i + ' ' + (p + 1) + ' 0 R >> >> /Contents ' + (p + 2) + ' 0 R >>'); });
      obj(p + 1, function () { tulis('<< /Type /XObject /Subtype /Image /Width ' + LEBAR + ' /Height ' + TINGGI + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + u.length + ' >>\nstream\n'); tulis(u); tulis('\nendstream'); });
      obj(p + 2, function () { tulis('<< /Length ' + isi.length + ' >>\nstream\n' + isi + '\nendstream'); });
    });
    var total = 3 + n * 3, xref = panjang, t = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
    for (var k = 1; k < total; k++) t += ('0000000000' + ofs[k]).slice(-10) + ' 00000 n \n';
    tulis(t + 'trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF');
    return new Blob(bagian, { type: 'application/pdf' });
  }
  function unduh(blob, nama) {
    var u = URL.createObjectURL(blob), a = D.createElement('a'); a.href = u; a.download = nama; D.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 30000);
  }
  var Kartu = {
    basis: '', code128: code128, gambar: gambar,
    /* pratinjau: isi elemen dengan dua gambar kartu */
    pratinjau: function (el, d) {
      if (!el) return Promise.resolve();
      el.innerHTML = '<div class="kartu-id-muat"><span class="kerangka" style="width:100%;height:100%;border-radius:18px"></span></div>';
      return gambar(d).then(function (k) {
        if (!el.isConnected) return k;
        el.innerHTML = '<figure class="sisi-kartu"><img alt="ID Card sisi depan" src="' + k.depan.toDataURL('image/png') + '"><figcaption>Depan</figcaption></figure>' +
          '<figure class="sisi-kartu"><img alt="ID Card sisi belakang" src="' + k.belakang.toDataURL('image/png') + '"><figcaption>Belakang</figcaption></figure>';
        return k;
      });
    },
    /* kanvas QR sederhana (dipakai QR absensi agenda) */
    qrKanvas: function (teks, ukuran, judul) {
      return muatQr().then(function (qrcode) {
        var q = qrcode(0, 'M'); q.addData(teks); q.make();
        var n = q.getModuleCount(), tepi = 4, s = Math.max(4, Math.floor((ukuran || 720) / (n + tepi * 2))), atas = judul ? 90 : 0;
        var c = D.createElement('canvas'); c.width = (n + tepi * 2) * s; c.height = c.width + atas + (judul ? 40 : 0);
        var g = c.getContext('2d'); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, c.width, c.height); g.fillStyle = '#1F1F1F';
        for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) g.fillRect((k + tepi) * s, atas + (r + tepi) * s, s, s);
        if (judul) { g.font = '800 34px ' + HURUF; g.textAlign = 'center'; g.fillText(judul.slice(0, 40), c.width / 2, 60); g.font = '600 24px ' + HURUF; g.fillStyle = '#625F58'; g.fillText('Pindai untuk absen · IBAD TOUR', c.width / 2, c.height - 22); }
        return c;
      });
    },
    unduhPdf: function (d) { return gambar(d).then(function (k) { unduh(pdf([k.depan, k.belakang]), namaBerkas(d, '.pdf')); }); },
    unduhPng: function (d, sisi) { return gambar(d).then(function (k) { return keBlob(k[sisi], 'image/png').then(function (b) { unduh(b, namaBerkas(d, sisi === 'depan' ? ' depan.png' : ' belakang.png')); }); }); },
    cetak: function (d) {
      return gambar(d).then(function (k) {
        var f = D.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; D.body.appendChild(f);
        var doc = f.contentWindow.document;
        doc.open();
        doc.write('<!DOCTYPE html><html><head><title>' + namaBerkas(d, '') + '</title><style>@page{size:54mm 85.6mm;margin:0}html,body{margin:0}img{display:block;width:54mm;height:85.6mm;page-break-after:always}</style></head><body><img src="' + k.depan.toDataURL('image/png') + '"><img src="' + k.belakang.toDataURL('image/png') + '"></body></html>');
        doc.close();
        setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { } setTimeout(function () { f.remove(); }, 60000); }, 400);
      });
    }
  };
  W.Kartu = Kartu;
})(window, document);
