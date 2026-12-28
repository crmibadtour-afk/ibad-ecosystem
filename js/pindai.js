/* =====================================================================
 * pindai.js — pemindai barcode/QR ID Card untuk absensi majelis.
 * Kamera HP/laptop: BarcodeDetector bawaan peramban; bila tidak ada (mis. iPhone),
 * pustaka ZXing dimuat saat dibutuhkan. Alat pemindai barcode USB/Bluetooth
 * (yang mengetik kode lalu Enter) juga diterima lewat kolom isian.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var U = W.UIX, e = U.e;
  var _zx = null;
  function muatZxing() {
    if (W.ZXing) return Promise.resolve(W.ZXing);
    if (_zx) return _zx;
    _zx = new Promise(function (ok, gagal) {
      var s = D.createElement('script'); s.src = 'js/vendor/zxing.min.js'; s.async = true;
      s.onload = function () { ok(W.ZXing); }; s.onerror = function () { _zx = null; gagal(new Error('Pustaka pemindai gagal dimuat.')); };
      D.head.appendChild(s);
    });
    return _zx;
  }
  /* pembaca kode dari bingkai video → Promise<teks|null> */
  function buatPembaca() {
    if (W.BarcodeDetector) {
      return Promise.resolve(W.BarcodeDetector.getSupportedFormats ? W.BarcodeDetector.getSupportedFormats() : ['qr_code', 'code_128']).then(function (f) {
        var pakai = ['qr_code', 'code_128'].filter(function (x) { return f.indexOf(x) > -1; });
        if (!pakai.length) throw new Error('tidak didukung');
        var det = new W.BarcodeDetector({ formats: pakai });
        return function (video) { return det.detect(video).then(function (h) { return h && h[0] ? h[0].rawValue : null; }); };
      }).catch(function () { return pembacaZxing(); });
    }
    return pembacaZxing();
  }
  function pembacaZxing() {
    return muatZxing().then(function (Z) {
      var hint = new Map(); hint.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.QR_CODE, Z.BarcodeFormat.CODE_128]); hint.set(Z.DecodeHintType.TRY_HARDER, true);
      /* pembaca dipanggil langsung: MultiFormatReader.decode() mengabaikan batas format, mencoba belasan jenis kode, dan memenuhi konsol */
      var qr = new Z.QRCodeReader(), garis = new Z.MultiFormatOneDReader(hint), c = D.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }), t = D.createElement('canvas'), gt = t.getContext('2d', { willReadFrequently: true });
      function baca(pembaca, kanvas, Pemisah) { try { return pembaca.decode(new Z.BinaryBitmap(new Pemisah(new Z.HTMLCanvasElementLuminanceSource(kanvas))), hint).getText(); } catch (x) { return null; } }
      return function (video) {
        var w = video.videoWidth, h = video.videoHeight; if (!w || !h) return Promise.resolve(null);
        var s = Math.min(1, 960 / Math.max(w, h)); c.width = Math.round(w * s); c.height = Math.round(h * s);
        g.drawImage(video, 0, 0, c.width, c.height);
        /* v2.7.0: kartu berdesain gelap sering tidak terbaca dengan cara pertama saja, jadi dicoba juga ambang seluruh gambar lalu bagian tengahnya */
        var hasil = baca(qr, c, Z.HybridBinarizer) || baca(qr, c, Z.GlobalHistogramBinarizer) || baca(garis, c, Z.HybridBinarizer);
        if (!hasil) { var k = Math.round(Math.min(c.width, c.height) * 0.7); t.width = t.height = k; gt.drawImage(c, Math.round((c.width - k) / 2), Math.round((c.height - k) / 2), k, k, 0, 0, k, k); hasil = baca(qr, t, Z.HybridBinarizer); }
        return Promise.resolve(hasil);
      };
    });
  }
  function bunyi(ok) {
    try {
      var A = W.AudioContext || W.webkitAudioContext; if (!A) return;
      var a = bunyi.a || (bunyi.a = new A()), o = a.createOscillator(), gn = a.createGain();
      o.frequency.value = ok ? 1046 : 220; gn.gain.value = 0.08; o.connect(gn); gn.connect(a.destination); o.start(); o.stop(a.currentTime + (ok ? 0.12 : 0.25));
    } catch (x) { }
    if (navigator.vibrate) navigator.vibrate(ok ? 60 : [80, 60, 80]);
  }

  /* o: { judul, sub, saatKode(kode) → Promise<{nama, sudah}> } */
  function buka(o) {
    var aliran = null, berhenti = false, terakhir = { k: '', t: 0 }, sibuk = false, jumlah = 0;
    var m = MR.UI.modal({ judul: o.judul || 'Pindai ID Card', sub: o.sub || '', lebar: false,
      isi: '<div class="pindai"><div class="pindai-video"><video playsinline muted></video><span class="pindai-bingkai" aria-hidden="true"></span><p class="pindai-status">Menyalakan kamera…</p></div>' +
        '<form class="pindai-manual" novalidate><label for="pindai-kode">Kode dari alat pemindai atau ketik manual</label><div class="baris"><input class="inp" id="pindai-kode" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ITI-SM-00001"><button type="submit" class="btn">Catat</button></div></form>' +
        '<div class="pindai-hasil" aria-live="polite"><p class="redup teks-kecil">Arahkan kamera ke barcode atau QR di sisi belakang ID Card.</p></div></div>',
      kaki: '<span class="redup teks-kecil tumbuh" data-jumlah>0 tercatat</span><button type="button" class="btn primer" data-tutup>Selesai</button>',
      saatTutup: function () { berhenti = true; if (aliran) aliran.getTracks().forEach(function (t) { t.stop(); }); if (o.saatSelesai) o.saatSelesai(jumlah); }
    });
    var el = m.el, video = el.querySelector('video'), status = el.querySelector('.pindai-status'), hasil = el.querySelector('.pindai-hasil'), inp = el.querySelector('#pindai-kode');
    function tampil(ok, judul, sub) {
      var p = hasil.querySelector('p.redup'); if (p) p.remove();
      var row = D.createElement('div'); row.className = 'pindai-baris ' + (ok ? 'ok' : 'gagal');
      row.innerHTML = ikon(ok ? 'circle-check' : 'circle-x') + '<div class="tumbuh"><b>' + e(judul) + '</b>' + (sub ? '<small>' + e(sub) + '</small>' : '') + '</div><small class="redup">' + new Date().toTimeString().slice(0, 5) + '</small>';
      hasil.insertBefore(row, hasil.firstChild);
      while (hasil.children.length > 6) hasil.lastChild.remove();
    }
    function proses(kode) {
      kode = W.Bersama.kodeDariQr(kode); if (!kode || sibuk) return;
      var now = Date.now(); if (kode === terakhir.k && now - terakhir.t < 3500) return;
      terakhir = { k: kode, t: now }; sibuk = true;
      Promise.resolve(o.saatKode(kode)).then(function (r) {
        bunyi(true);
        if (r && r.sudah) tampil(true, r.nama || kode, 'Sudah tercatat sebelumnya');
        else { jumlah++; el.querySelector('[data-jumlah]').textContent = jumlah + ' tercatat'; tampil(true, (r && r.nama) || kode, 'Hadir · ' + kode.toUpperCase()); }
      }, function (er) { bunyi(false); tampil(false, kode.toUpperCase(), er && er.message ? er.message : 'Gagal mencatat'); })
        .then(function () { sibuk = false; });
    }
    el.querySelector('.pindai-manual').onsubmit = function (ev) { ev.preventDefault(); var v = inp.value; inp.value = ''; terakhir = { k: '', t: 0 }; proses(v); inp.focus(); };
    setTimeout(function () { if (W.innerWidth > 860) inp.focus(); }, 120);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { status.textContent = 'Kamera tidak tersedia di peramban ini. Gunakan alat pemindai atau ketik kode.'; return m; }
    navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }).then(function (s) {
      if (berhenti) { s.getTracks().forEach(function (t) { t.stop(); }); return; }
      aliran = s; video.srcObject = s; return video.play().then(function () { return buatPembaca(); }).then(function (baca) {
        status.textContent = 'Kamera siap';
        el.querySelector('.pindai-video').classList.add('siap');
        (function ulang() {
          if (berhenti) return;
          baca(video).then(function (t) { if (t) proses(t); }).catch(function () { }).then(function () { setTimeout(ulang, 220); });
        })();
      });
    }).catch(function (er) {
      status.textContent = er && er.name === 'NotAllowedError' ? 'Izin kamera ditolak. Izinkan kamera di pengaturan peramban, atau gunakan alat pemindai.' : 'Kamera tidak dapat dibuka. Gunakan alat pemindai atau ketik kode.';
      el.querySelector('.pindai-video').classList.add('mati');
    });
    return m;
  }
  /* kamera belakang → saatKode(teks) berulang. Mengembalikan { berhenti() }; galat bila kamera tidak bisa dibuka. */
  function kamera(video, saatKode) {
    var aliran = null, mati = false, api = { berhenti: function () { mati = true; if (aliran) aliran.getTracks().forEach(function (t) { t.stop(); }); aliran = null; } };
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return Promise.reject(new Error('Kamera tidak tersedia di peramban ini.'));
    return navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false }).then(function (s) {
      if (mati) { s.getTracks().forEach(function (t) { t.stop(); }); return api; }
      aliran = s; api.aliran = s; video.srcObject = s;
      return video.play().then(buatPembaca).then(function (baca) {
        (function ulang() { if (mati) return; baca(video).then(function (t) { if (t && !mati) saatKode(t); }).catch(function () { }).then(function () { setTimeout(ulang, 160); }); })();
        return api;
      }).catch(function (er) { api.berhenti(); throw er; });
    }, function (er) { throw new Error(er && er.name === 'NotAllowedError' ? 'Izin kamera ditolak. Izinkan kamera di pengaturan peramban.' : 'Kamera tidak dapat dibuka.'); });
  }
  W.Pindai = { buka: buka, kamera: kamera, bunyi: bunyi };
})(window, document);
