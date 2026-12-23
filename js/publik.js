/* =====================================================================
 * publik.js — inti bersama untuk halaman anggota & publik:
 * Portal Anggota (portal/), Halaman Absensi (absen/), Formulir Travelpreneur (daftar/).
 * Memanggil backend Apps Script yang sama (js/config.js), tanpa data staf.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  function galat(kode, pesan, fields) { var e = new Error(pesan); e.code = kode; if (fields) e.fields = fields; return e; }
  function konfigSiap() { var u = (W.CONFIG && W.CONFIG.GAS_URL) || ''; return (/^https:\/\/script\.google\.com\/(a\/macros\/[^\/]+|macros)\/s\/[\w-]+\/exec$/.test(u) && u.indexOf('GANTI_DENGAN') < 0) || /^http:\/\/localhost(:\d+)?\//.test(u); }
  function pesanJaringan(er) {
    if (er && er.name === 'AbortError') return galat('WAKTU', 'Server terlalu lama menjawab. Periksa koneksi lalu coba lagi.');
    if (er && er.code) return er;
    return galat('JARINGAN', navigator.onLine === false ? 'Perangkat sedang offline.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet.');
  }
  function jawab(r) {
    return r.json().then(function (res) {
      if (!res || res.ok !== true) { var e = (res && res.error) || {}; throw galat(e.code || 'SERVER', e.message || 'Terjadi kesalahan.', e.fields); }
      return res.data;
    });
  }
  var P = {
    token: '',
    panggil: function (action, payload, o) {
      o = o || {};
      if (!konfigSiap()) return Promise.reject(galat('KONFIG', 'Alamat server belum diatur. Hubungi admin IBAD TOUR.'));
      var ac = W.AbortController ? new AbortController() : null, tm = setTimeout(function () { if (ac) ac.abort(); }, o.batas || 60000);
      if (!o.diam && W.MR) MR.Muat.mulai();
      return fetch(W.CONFIG.GAS_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow', signal: ac ? ac.signal : undefined,
        body: JSON.stringify({ action: action, payload: payload || {}, token: o.token !== undefined ? o.token : P.token }) })
        .then(function (r) { if (!r.ok) throw galat('JARINGAN', 'Server tidak dapat dihubungi (' + r.status + ').'); return jawab(r); })
        .then(function (d) { clearTimeout(tm); if (!o.diam && W.MR) MR.Muat.selesai(); return d; },
          function (er) { clearTimeout(tm); if (!o.diam && W.MR) MR.Muat.selesai(); var x = pesanJaringan(er); if ((x.code === 'AUTH' || x.code === 'GANTI_SANDI') && P.saatBerakhir) P.saatBerakhir(x.code); throw x; });
    },
    get: function (action, q) {
      if (!konfigSiap()) return Promise.reject(galat('KONFIG', 'Alamat server belum diatur. Hubungi admin IBAD TOUR.'));
      var u = W.CONFIG.GAS_URL + '?action=' + encodeURIComponent(action) + Object.keys(q || {}).map(function (k) { return '&' + k + '=' + encodeURIComponent(q[k]); }).join('');
      return fetch(u, { redirect: 'follow' }).then(jawab, function (er) { throw pesanJaringan(er); });
    },
    /* foto/berkas dikompres di perangkat → { data(base64), mime, nama } */
    siapkanGambar: function (file, maks, mutu) {
      return new Promise(function (ok, gagal) {
        if (!file) return gagal(galat('VALIDATION', 'Berkas belum dipilih.'));
        if (file.type === 'application/pdf') {
          if (file.size > 5 * 1024 * 1024) return gagal(galat('VALIDATION', 'Ukuran PDF melebihi 5 MB.'));
          var fr = new FileReader(); fr.onload = function () { ok({ data: String(fr.result).split(',')[1], mime: 'application/pdf', nama: file.name, url: '' }); }; fr.onerror = function () { gagal(fr.error); }; fr.readAsDataURL(file); return;
        }
        var url = URL.createObjectURL(file), img = new Image();
        img.onload = function () {
          var w = img.naturalWidth, h = img.naturalHeight, s = Math.min(1, (maks || 1280) / Math.max(w, h)), c = D.createElement('canvas');
          c.width = Math.round(w * s); c.height = Math.round(h * s);
          var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
          var du = c.toDataURL('image/jpeg', mutu || 0.82); URL.revokeObjectURL(url);
          ok({ data: du.split(',')[1], mime: 'image/jpeg', nama: (file.name || 'foto').replace(/\.[a-z0-9]+$/i, '') + '.jpg', url: du });
        };
        img.onerror = function () { URL.revokeObjectURL(url); gagal(galat('VALIDATION', 'Gambar tidak dapat dibaca. Gunakan JPG atau PNG.')); };
        img.src = url;
      });
    },
    pilihBerkas: function (accept, capture) {
      return new Promise(function (ok) {
        D.querySelectorAll('input[data-pilih-publik]').forEach(function (x) { x.remove(); });
        var i = D.createElement('input'); i.type = 'file'; i.accept = accept || 'image/*'; if (capture) i.setAttribute('capture', capture);
        i.style.display = 'none'; i.setAttribute('data-pilih-publik', '1'); D.body.appendChild(i);
        i.onchange = function () { var f = i.files && i.files[0]; i.remove(); ok(f || null); };
        i.click();
      });
    },
    e: function (s) { return s == null ? '' : String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); },
    salin: function (teks, pesan) {
      (navigator.clipboard ? navigator.clipboard.writeText(teks) : Promise.reject()).then(function () { MR.UI.toast(pesan || 'Disalin.', 'ok'); }, function () { MR.UI.toast('Salin manual: ' + teks, 'info'); });
    },
    /* ringkasan perangkat untuk catatan aktivitas, mis. "Android · Chrome" */
    perangkat: function () {
      var u = navigator.userAgent || '', os = /Android/.test(u) ? 'Android' : /iPhone|iPad|iPod/.test(u) ? 'iPhone' : /Windows/.test(u) ? 'Windows' : /Mac OS/.test(u) ? 'Mac' : /Linux/.test(u) ? 'Linux' : 'Perangkat lain';
      return os + ' · ' + (/SamsungBrowser/.test(u) ? 'Samsung Internet' : /Edg/.test(u) ? 'Edge' : /OPR|Opera/.test(u) ? 'Opera' : /Firefox|FxiOS/.test(u) ? 'Firefox' : /Chrome|CriOS/.test(u) ? 'Chrome' : /Safari/.test(u) ? 'Safari' : 'Peramban');
    },
    /* tombol mode terang/gelap */
    pasangTombolTema: function (el) {
      if (!el) return;
      el.innerHTML = ikon('moon', 'ik-terang') + ikon('sun', 'ik-gelap');
      el.onclick = function () { Tema.aturMode(Tema.gelap() ? 'terang' : 'gelap', el); };
    },
    mulai: function () {
      Tema.muat().then(function () { Tema.pasangLogo(); });
      Tema.pasangLogo();
      var l = D.getElementById('layar-awal'); if (l) setTimeout(function () { l.classList.add('hilang'); }, 40);
    }
  };
  W.Publik = P;
  W.API = { get: P.get };                          /* dipakai tema.js untuk membaca tampilan publik */
})(window, document);
