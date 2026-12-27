/* =====================================================================
 * masuk-google.js — v2.5.0: tombol "Masuk dengan Google" untuk staf (opsional).
 * Pustaka Google hanya dimuat bila admin menyalakannya. Browser menerima ID token dari Google
 * lalu mengirimnya ke server untuk diperiksa; token itu tidak disimpan di perangkat.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var _muat = null, _cid = '';
  function pustaka() {
    if (W.google && google.accounts && google.accounts.id) return Promise.resolve();
    if (_muat) return _muat;
    _muat = new Promise(function (ok, gagal) {
      var s = D.createElement('script'), tm = setTimeout(function () { batal(); }, 12000);
      function batal() { clearTimeout(tm); _muat = null; s.remove(); gagal(new Error('Tombol Google belum bisa dimuat. Periksa koneksi internet.')); }
      s.src = 'https://accounts.google.com/gsi/client'; s.async = true; s.onerror = batal;
      s.onload = function () { clearTimeout(tm); if (W.google && google.accounts && google.accounts.id) ok(); else batal(); };
      D.head.appendChild(s);
    });
    return _muat;
  }
  W.MasukGoogle = {
    /* memasang tombol di wadah; terima(idToken) dipanggil setelah pengguna memilih akunnya */
    pasang: function (wadah, clientId, terima) {
      wadah.innerHTML = '<span class="g-muat">' + ikon('loader', 'kecil') + 'Menyiapkan tombol Google…</span>';
      return pustaka().then(function () {
        if (!wadah.isConnected) return;
        W.MasukGoogle._terima = terima; _cid = clientId;
        google.accounts.id.initialize({ client_id: clientId, auto_select: false, callback: function (r) { if (r && r.credential) W.MasukGoogle._terima(r.credential); } });
        wadah.innerHTML = '';
        google.accounts.id.renderButton(wadah, { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', logo_alignment: 'left', locale: 'id', width: Math.max(200, Math.min(360, Math.floor(wadah.clientWidth || 300))) });
      }).catch(function (er) {
        if (!wadah.isConnected) return;
        wadah.innerHTML = '<p class="g-gagal">' + MR.U.e(er.message) + '</p><button type="button" class="btn">' + ikon('refresh-cw') + 'Coba lagi</button>';
        wadah.querySelector('button').onclick = function () { W.MasukGoogle.pasang(wadah, clientId, terima); };
      });
    },
    _terima: function () { },
    lupakan: function () { try { if (_cid) google.accounts.id.disableAutoSelect(); } catch (e) { } }
  };
})(window, document);
