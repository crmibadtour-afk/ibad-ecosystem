/* =====================================================================
 * kartu.js — ID Card Shahib (dua sisi, tanpa foto) dengan QR atau barcode Code 128.
 * v2.3.0: memakai template 85 × 54 mm dari pemilik (Pengaturan → Kartu Anggota); nomor dan QR
 * ditempel di posisi yang diatur. Selama template belum ada, dipakai desain bawaan (tegak 54 × 85,6 mm).
 * v2.5.0: dua desain, Shahib Membership dan Shahib Travelpreneur. Selama desain Travelpreneur belum
 * lengkap, kartunya memakai desain Membership.
 * Digambar di perangkat (canvas), lalu diunduh sebagai PDF/PNG atau dicetak. Dipakai App Kantor & Portal.
 * Isi QR = kode anggota + akhiran acak (mis. ITI-SM-00001-7K3Q), untuk absensi majelis.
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
    teksTengah(g, d.kodeIti || 'ITI-SM-00000', 832, '800 ' + (String(d.kodeIti || '').length > 9 ? 54 : 66) + 'px ' + HURUF, EMAS_MUDA, String(d.kodeIti || '').length > 9 ? 3 : 6);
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

  /* ---------------- template pemilik (85 × 54 mm) ----------------
   * Kartu.sumber: { aturan() → {posisi, huruf, st: {posisi, huruf}}, aset() → {kartuDepan, kartuBelakang, kartuDepanSt, kartuBelakangSt}, ambil(jenis) → Promise<dataURL> } */
  var DESAIN = { MEMBERSHIP: ['kartuDepan', 'kartuBelakang'], TRAVELPRENEUR: ['kartuDepanSt', 'kartuBelakangSt'] };
  var FONT_NOMOR = { nunito: HURUF, arial: 'Arial, Helvetica, sans-serif', georgia: 'Georgia, "Times New Roman", serif', mesin: '"Courier New", Courier, monospace' };
  function satuDesain(jenis) {
    var s = Kartu.sumber, semua = (s && s.aturan()) || {}, a = jenis === 'TRAVELPRENEUR' ? semua.st || {} : semua, as = (s && s.aset()) || {}, p = a.posisi || {}, k = DESAIN[jenis];
    return p.nomor && p.qr && as[k[0]] && as[k[1]] ? { posisi: p, huruf: Object.assign({ jenis: 'nunito', ukuran: 80, warna: '#FFFFFF', jarak: 2, rata: 'tengah' }, a.huruf || {}), berkas: k } : null;
  }
  function aturanTemplate(jenis) { return (jenis === 'TRAVELPRENEUR' && satuDesain('TRAVELPRENEUR')) || satuDesain('MEMBERSHIP'); }
  /* img + pengaturan → kanvas satu sisi. Dipakai juga oleh pratinjau di Pengaturan. */
  function sisiTemplate(img, sisi, d, at, qr) {
    var tegak = img.height > img.width, w = Math.max(tegak ? 638 : 1004, Math.min(tegak ? 1276 : 2008, img.width)), h = Math.round(w * (tegak ? 85 / 54 : 54 / 85));
    var c = D.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.imageSmoothingQuality = 'high';
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.drawImage(img, 0, 0, w, h);
    var kotak = function (p) { return { x: p.x / 100 * w, y: p.y / 100 * h, w: p.w / 100 * w, h: p.h / 100 * h }; };
    if (at.posisi.nomor && at.posisi.nomor.sisi === sisi) {
      var k = kotak(at.posisi.nomor), hf = at.huruf, uk = k.h * (+hf.ukuran || 80) / 100, teks = d.kodeIti || 'ITI-SM-00000', sp = (+hf.jarak || 0) * w / 1004;
      if ('letterSpacing' in g) g.letterSpacing = sp + 'px'; else sp = 0;
      do { g.font = '800 ' + uk + 'px ' + (FONT_NOMOR[hf.jenis] || HURUF); uk *= .96; } while (g.measureText(teks).width > k.w && uk > 6);
      g.fillStyle = hf.warna || '#FFFFFF'; g.textBaseline = 'middle'; g.textAlign = hf.rata === 'kiri' ? 'left' : hf.rata === 'kanan' ? 'right' : 'center';
      g.fillText(teks, hf.rata === 'kiri' ? k.x : hf.rata === 'kanan' ? k.x + k.w : k.x + k.w / 2 + sp / 2, k.y + k.h / 2 + uk * .04);
      if ('letterSpacing' in g) g.letterSpacing = '0px';
    }
    if (at.posisi.qr && at.posisi.qr.sisi === sisi && qr) {
      var q = kotak(at.posisi.qr), n = qr.getModuleCount(), sel = Math.max(1, Math.floor(Math.min(q.w, q.h) / (n + 4))), luas = sel * n, qx = Math.round(q.x + (q.w - luas) / 2), qy = Math.round(q.y + (q.h - luas) / 2);
      /* latar putih + tepi kosong 2 modul supaya selalu terbaca kamera */
      g.fillStyle = '#FFFFFF'; g.fillRect(qx - sel * 2, qy - sel * 2, luas + sel * 4, luas + sel * 4); g.fillStyle = '#000000';
      for (var r = 0; r < n; r++) for (var i = 0; i < n; i++) if (qr.isDark(r, i)) g.fillRect(qx + i * sel, qy + r * sel, sel, sel);
    }
    return c;
  }
  /* isi QR kartu: alamat masuk portal di situs ini + kode anggota */
  function isiKartu(d) { return Bersama.alamatQr(new URL('portal/', D.baseURI).href, d.isiQr || d.kodeIti || 'ITI-SM-00000'); }
  function buatQr(isi) { return muatQr().then(function (qrcode) { var q = qrcode(0, 'M'); q.addData(isi); q.make(); return q; }); }
  function gambarTemplate(d, at) {
    return Promise.all([siapHuruf(), Kartu.sumber.ambil(at.berkas[0]).then(muatGambar), Kartu.sumber.ambil(at.berkas[1]).then(muatGambar), buatQr(isiKartu(d))]).then(function (h) {
      if (!h[1] || !h[2]) throw new Error('Template kartu gagal dimuat.');
      return { depan: sisiTemplate(h[1], 'depan', d, at, h[3]), belakang: sisiTemplate(h[2], 'belakang', d, at, h[3]) };
    });
  }

  /* ---------------- API ---------------- */
  function gambar(d) {
    var at = d.bawaan ? null : aturanTemplate(d.jenis);
    if (at) return gambarTemplate(d, at).catch(function (er) { if (W.console) console.warn('Template kartu: ' + er.message); return gambarBawaan(d); });
    return gambarBawaan(d);
  }
  function gambarBawaan(d) {
    var b = Kartu.basis || '';
    return Promise.all([siapHuruf(), muatGambar(b + 'assets/logo-emas.png'), muatGambar(b + 'assets/lengkung-emas.webp'), muatGambar(b + 'assets/ikon-emas.png'),
      d.kode === 'BARCODE' ? Promise.resolve(null) : buatQr(isiKartu(d))]).then(function (h) {
      var aset = { logo: h[1], foil: h[2], ikon: h[3], qr: h[4] };
      return { depan: depan(d, aset), belakang: belakang(d, aset) };
    });
  }
  function namaBerkas(d, akhir) { return 'ID Card ' + (d.kodeIti || '') + ' ' + String(d.nama || '').replace(/[^\w\s-]+/g, '').trim() + akhir; }
  function keBlob(c, mime, mutu) { return new Promise(function (ok) { if (c.toBlob) c.toBlob(ok, mime, mutu); else ok(UIX.blobDari(c.toDataURL(mime, mutu).split(',')[1], mime)); }); }
  function ukuranMm(c) { return c.width === LEBAR && c.height === TINGGI ? [54, 85.6] : c.height > c.width ? [54, 85] : [85, 54]; }
  function keJpg(c, mutu) { var bin = atob(c.toDataURL('image/jpeg', mutu || 0.93).split(',')[1]), u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return { u: u, w: c.width, h: c.height }; }
  /* halaman: [{ w, h (mm), gambar: [{ jpg, x, y, w, h (mm, dari kiri atas) }], garis: [[x1,y1,x2,y2]] }] → Blob PDF */
  function buatPdf(halaman) {
    var P = 72 / 25.4, enc = new TextEncoder(), bagian = [], panjang = 0, ofs = [], no = 2, tulisObj = [], kids = [], f = function (x) { return (Math.round(x * P * 100) / 100).toString(); };
    function tulis(x) { var u = typeof x === 'string' ? enc.encode(x) : x; bagian.push(u); panjang += u.length; }
    halaman.forEach(function (h) {
      var hal = ++no, isi = ++no, xo = [], ops = [];
      h.gambar.forEach(function (x, i) {
        var id = ++no; xo.push('/Im' + i + ' ' + id + ' 0 R'); ops.push('q ' + f(x.w) + ' 0 0 ' + f(x.h) + ' ' + f(x.x) + ' ' + f(h.h - x.y - x.h) + ' cm /Im' + i + ' Do Q');
        tulisObj.push([id, '<< /Type /XObject /Subtype /Image /Width ' + x.jpg.w + ' /Height ' + x.jpg.h + ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' + x.jpg.u.length + ' >>', x.jpg.u]);
      });
      (h.garis || []).forEach(function (l) { ops.push('0.5 w 0.4 G ' + f(l[0]) + ' ' + f(h.h - l[1]) + ' m ' + f(l[2]) + ' ' + f(h.h - l[3]) + ' l S'); });
      var s = ops.join('\n'); kids.push(hal + ' 0 R');
      tulisObj.push([hal, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + f(h.w) + ' ' + f(h.h) + '] /Resources << /XObject << ' + xo.join(' ') + ' >> >> /Contents ' + isi + ' 0 R >>']);
      tulisObj.push([isi, '<< /Length ' + s.length + ' >>', enc.encode(s)]);
    });
    tulisObj.push([1, '<< /Type /Catalog /Pages 2 0 R >>'], [2, '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + kids.length + ' >>']);
    tulis('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
    tulisObj.sort(function (x, y) { return x[0] - y[0]; }).forEach(function (o) { ofs[o[0]] = panjang; tulis(o[0] + ' 0 obj\n' + o[1]); if (o[2]) { tulis('\nstream\n'); tulis(o[2]); tulis('\nendstream'); } tulis('\nendobj\n'); });
    var total = no + 1, xref = panjang, t = 'xref\n0 ' + total + '\n0000000000 65535 f \n';
    for (var k = 1; k < total; k++) t += ('0000000000' + ofs[k]).slice(-10) + ' 00000 n \n';
    tulis(t + 'trailer\n<< /Size ' + total + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF');
    return new Blob(bagian, { type: 'application/pdf' });
  }
  /* PDF 2 halaman seukuran kartu */
  function pdf(kanvasList) { return buatPdf(kanvasList.map(function (c) { var u = ukuranMm(c); return { w: u[0], h: u[1], gambar: [{ jpg: keJpg(c), x: 0, y: 0, w: u[0], h: u[1] }] }; })); }
  /* PDF A4 banyak kartu dengan tanda potong. sisi: dua | depan | belakang. Halaman belakang dicerminkan agar pas saat cetak bolak-balik. */
  function pdfMassal(list, sisi, maju) {
    var hal = [], A = [210, 297];
    function lembar(kartu, u, balik) {
      var kol = Math.floor(190 / u[0]), brs = Math.floor(280 / u[1]), x0 = (A[0] - kol * u[0]) / 2, y0 = (A[1] - brs * u[1]) / 2, gr = [], i;
      for (i = 0; i <= kol; i++) { var x = x0 + i * u[0]; gr.push([x, y0 - 6, x, y0 - 1.5], [x, y0 + brs * u[1] + 1.5, x, y0 + brs * u[1] + 6]); }
      for (i = 0; i <= brs; i++) { var y = y0 + i * u[1]; gr.push([x0 - 6, y, x0 - 1.5, y], [x0 + kol * u[0] + 1.5, y, x0 + kol * u[0] + 6, y]); }
      return { w: A[0], h: A[1], garis: gr, gambar: kartu.map(function (j, n) { var c = n % kol; return { jpg: j, x: x0 + (balik ? kol - 1 - c : c) * u[0], y: y0 + Math.floor(n / kol) * u[1], w: u[0], h: u[1] }; }) };
    }
    var dep = [], bel = [], u = null;
    function buang() { if (!dep.length && !bel.length) return; if (sisi !== 'belakang') hal.push(lembar(dep, u, false)); if (sisi !== 'depan') hal.push(lembar(bel, u, sisi === 'dua')); dep = []; bel = []; }
    return list.reduce(function (pr, d, i) {
      return pr.then(function () { return gambar(d); }).then(function (k) {
        /* desain Membership dan Travelpreneur bisa berbeda arah (mendatar/tegak): mulai lembar baru */
        var uk = ukuranMm(k.depan); if (u && (uk[0] !== u[0] || uk[1] !== u[1])) buang(); u = uk; if (sisi !== 'belakang') dep.push(keJpg(k.depan)); if (sisi !== 'depan') bel.push(keJpg(k.belakang));
        if (Math.max(dep.length, bel.length) >= Math.floor(190 / u[0]) * Math.floor(280 / u[1])) buang();
        if (maju) maju(i + 1);
        return new Promise(function (r) { setTimeout(r, 0); });
      });
    }, Promise.resolve()).then(function () { buang(); return buatPdf(hal); });
  }
  function putar(list, tiap, maju) { return list.reduce(function (pr, d, i) { return pr.then(function () { return gambar(d); }).then(function (k) { tiap(k, d); if (maju) maju(i + 1); return new Promise(function (r) { setTimeout(r, 0); }); }); }, Promise.resolve()); }
  function sisiDari(sisi) { return sisi === 'dua' ? ['depan', 'belakang'] : [sisi]; }
  /* v2.7.0: satu PDF, satu sisi kartu per halaman seukuran kartu */
  function pdfHalaman(list, sisi, maju) {
    var hal = []; return putar(list, function (k) { sisiDari(sisi).forEach(function (s) { var u = ukuranMm(k[s]); hal.push({ w: u[0], h: u[1], gambar: [{ jpg: keJpg(k[s], 0.95), x: 0, y: 0, w: u[0], h: u[1] }] }); }); }, maju).then(function () { return buatPdf(hal); });
  }
  function denganDpi(j, dpi) { dpi = Math.round(dpi); if (j[6] === 0x4A && j[7] === 0x46) { j[13] = 1; j[14] = j[16] = dpi >> 8; j[15] = j[17] = dpi & 255; } return j; }
  /* v2.7.0: satu file JPG per sisi kartu → [{ nama, isi }]. Resolusi ditulis di berkas supaya terbuka 85×54 mm di program percetakan. */
  function berkasGambar(list, sisi, maju) {
    var f = []; return putar(list, function (k, d) {
      sisiDari(sisi).forEach(function (s) {
        var j = denganDpi(keJpg(k[s], 0.95).u, k[s].width / ukuranMm(k[s])[0] * 25.4);
        f.push({ nama: (sisi === 'dua' ? (s === 'depan' ? 'Depan/' : 'Belakang/') : '') + namaBerkas(d, ' ' + s + '.jpg').replace('ID Card ', ''), isi: j });
      });
    }, maju).then(function () { return f; });
  }
  /* ---------------- v2.8.0: stiker QR ----------------
   * o: { mm = sisi kotak QR, tulis = kode anggota ikut di stiker }. Isi QR sama persis dengan QR di kartu. Tepi putih 4 modul ada di dalam kotak,
   * jadi stiker tetap terbaca di atas kartu gelap. Tiap modul bulat piksel dan minimal 600 dpi supaya tajam. */
  var KODE_MM = 4, KET_MM = 6.5, SELA_MM = 3;
  function pasTeks(g, teks, tebal, tinggi, lebar) { var u = tinggi; do { g.font = tebal + ' ' + u + 'px ' + HURUF; u *= .94; } while (g.measureText(teks).width > lebar && u > tinggi * .45); while (g.measureText(teks).width > lebar && teks.length > 4) teks = teks.replace(/.…?$/, '…'); return teks; }
  function stiker(d, o, ket) {
    return Promise.all([buatQr(isiKartu(d)), siapHuruf()]).then(function (h) {
      var q = h[0], n = q.getModuleCount(), sel = Math.ceil(o.mm / 25.4 * 600 / (n + 8)), w = sel * (n + 8), px = w / o.mm, c = D.createElement('canvas'), g = c.getContext('2d');
      c.width = w; c.height = Math.round(w + ((o.tulis ? KODE_MM : 0) + (ket ? KET_MM : 0)) * px); g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, c.height); g.fillStyle = '#000000';
      for (var r = 0; r < n; r++) for (var i = 0; i < n; i++) if (q.isDark(r, i)) g.fillRect((i + 4) * sel, (r + 4) * sel, sel, sel);
      g.textAlign = 'center'; g.textBaseline = 'middle';
      if (o.tulis) g.fillText(pasTeks(g, d.kodeIti || '', 800, 3 * px, w - 2 * px), w / 2, w + 1.2 * px);
      if (ket) { var y = w + (o.tulis ? KODE_MM : 0) * px; g.fillStyle = '#444444'; g.fillText(pasTeks(g, d.kodeIti || '', 800, 2.3 * px, w), w / 2, y + 2.2 * px); g.fillText(pasTeks(g, Bersama.judul(d.nama || ''), 600, 2.1 * px, w), w / 2, y + 4.7 * px); }
      return c;
    });
  }
  function lembarStiker(o) { var h = o.mm + (o.tulis ? KODE_MM : 0) + KET_MM; return { w: o.mm, h: h, kol: Math.max(1, Math.floor((190 + SELA_MM) / (o.mm + SELA_MM))), brs: Math.max(1, Math.floor((277 + SELA_MM) / (h + SELA_MM))) }; }
  function putarStiker(list, o, ket, tiap, maju) { return list.reduce(function (pr, d, i) { return pr.then(function () { return stiker(d, o, ket); }).then(function (c) { tiap(c, d, i); if (maju) maju(i + 1); return new Promise(function (r) { setTimeout(r, 0); }); }); }, Promise.resolve()); }
  /* A4 dengan garis potong; nama & kode tertulis di luar garis supaya stiker tidak tertukar */
  function stikerA4(list, o, maju) {
    var L = lembarStiker(o), hal = [], x0 = (210 - L.kol * L.w - (L.kol - 1) * SELA_MM) / 2, y0 = 10, tinggi = o.mm + (o.tulis ? KODE_MM : 0);
    return putarStiker(list, o, true, function (c, d, i) {
      var k = i % (L.kol * L.brs); if (!k) hal.push({ w: 210, h: 297, gambar: [], garis: [] });
      var h = hal[hal.length - 1], x = x0 + (k % L.kol) * (L.w + SELA_MM), y = y0 + Math.floor(k / L.kol) * (L.h + SELA_MM), x2 = x + L.w, y2 = y + tinggi;
      h.gambar.push({ jpg: keJpg(c, 0.95), x: x, y: y, w: L.w, h: L.h }); h.garis.push([x, y, x2, y], [x2, y, x2, y2], [x2, y2, x, y2], [x, y2, x, y]);
    }, maju).then(function () { return buatPdf(hal); });
  }
  function stikerHalaman(list, o, maju) { var hal = [], h = o.mm + (o.tulis ? KODE_MM : 0); return putarStiker(list, o, false, function (c) { hal.push({ w: o.mm, h: h, gambar: [{ jpg: keJpg(c, 0.95), x: 0, y: 0, w: o.mm, h: h }] }); }, maju).then(function () { return buatPdf(hal); }); }
  function stikerBerkas(list, o, maju) { var f = []; return putarStiker(list, o, false, function (c, d) { f.push({ nama: namaBerkas(d, ' QR.jpg').replace('ID Card ', ''), isi: denganDpi(keJpg(c, 0.95).u, c.width / o.mm * 25.4) }); }, maju).then(function () { return f; }); }
  /* sisi kotak QR (mm) pada desain kartu yang diunggah; 0 = memakai desain bawaan */
  function kotakQr(jenis) {
    var at = aturanTemplate(jenis); if (!at || !at.posisi.qr) return Promise.resolve(0);
    var p = at.posisi.qr; return Kartu.sumber.ambil(at.berkas[p.sisi === 'belakang' ? 1 : 0]).then(muatGambar).then(function (g) { if (!g) return 0; var t = g.height > g.width; return Math.floor(Math.min(p.w / 100 * (t ? 54 : 85), p.h / 100 * (t ? 85 : 54))); }, function () { return 0; });
  }
  function unduh(blob, nama) {
    var u = URL.createObjectURL(blob), a = D.createElement('a'); a.href = u; a.download = nama; D.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 30000);
  }
  var Kartu = {
    basis: '', sumber: null, code128: code128, gambar: gambar, sisiTemplate: sisiTemplate, buatQr: buatQr, isiKartu: isiKartu, pdf: pdf, pdfMassal: pdfMassal, pdfHalaman: pdfHalaman, berkasGambar: berkasGambar, stiker: stiker, stikerA4: stikerA4, stikerHalaman: stikerHalaman, stikerBerkas: stikerBerkas, lembarStiker: lembarStiker, kotakQr: kotakQr, namaBerkas: namaBerkas, adaTemplate: function (jenis) { return jenis ? !!satuDesain(jenis) : !!aturanTemplate('MEMBERSHIP') || !!satuDesain('TRAVELPRENEUR'); },
    /* pratinjau: isi elemen dengan dua gambar kartu */
    pratinjau: function (el, d) {
      if (!el) return Promise.resolve();
      el.innerHTML = '<div class="kartu-id-muat"><span class="kerangka" style="width:100%;height:100%;border-radius:18px"></span></div>';
      return gambar(d).then(function (k) {
        if (!el.isConnected) return k;
        el.classList.toggle('mendatar', k.depan.width > k.depan.height);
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
        var u = ukuranMm(k.depan), uk = u[0] + 'mm ' + u[1] + 'mm';
        doc.write('<!DOCTYPE html><html><head><title>' + namaBerkas(d, '') + '</title><style>@page{size:' + uk + ';margin:0}html,body{margin:0}img{display:block;width:' + u[0] + 'mm;height:' + u[1] + 'mm;page-break-after:always}</style></head><body><img src="' + k.depan.toDataURL('image/png') + '"><img src="' + k.belakang.toDataURL('image/png') + '"></body></html>');
        doc.close();
        setTimeout(function () { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { } setTimeout(function () { f.remove(); }, 60000); }, 400);
      });
    }
  };
  W.Kartu = Kartu;
})(window, document);
