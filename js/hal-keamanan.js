/* =====================================================================
 * hal-keamanan.js — v2.5.0: Pengaturan → Login & keamanan.
 * Cara masuk staf (username / Google / keduanya), keluar otomatis, dan pembersihan
 * sisa data yang sudah dihapus permanen sebelum v2.5.0.
 * ===================================================================== */
(function (W) {
  'use strict';
  var U = W.UIX, e = U.e;
  var CARA = [['USERNAME', 'Username saja', 'Staf masuk dengan username dan password.'],
    ['KEDUANYA', 'Username atau Google', 'Staf bebas memilih. Cocok untuk masa peralihan.'],
    ['GOOGLE', 'Google saja', 'Password staf tidak dipakai lagi. Panitia dan akses darurat tetap memakai username.']];
  function origin() { return location.origin; }
  function langkah() {
    return '<details class="ki-lipat"' + '><summary>' + ikon('info', 'kecil') + '<span>Cara mendapatkan Client ID (sekali saja, ±5 menit)</span>' + ikon('chevron-down', 'kecil') + '</summary><ol class="langkah-angka">' +
      '<li>Buka <a class="tautan" href="https://console.cloud.google.com/projectcreate" target="_blank" rel="noopener">Google Cloud Console</a> dengan akun Google kantor, lalu buat proyek bernama <b>IBAD TOUR</b>.</li>' +
      '<li>Buka <a class="tautan" href="https://console.cloud.google.com/auth/branding" target="_blank" rel="noopener">Google Auth Platform → Branding</a> → <b>Get started</b>. Isi nama aplikasi dan email, pilih <b>External</b>, lalu simpan.</li>' +
      '<li>Buka <a class="tautan" href="https://console.cloud.google.com/auth/audience" target="_blank" rel="noopener">Audience</a> → <b>Publish app</b>. Aplikasi hanya meminta nama dan email.</li>' +
      '<li>Buka <a class="tautan" href="https://console.cloud.google.com/auth/clients/create" target="_blank" rel="noopener">Clients → Create client</a>, pilih <b>Web application</b>. Di <b>Authorized JavaScript origins</b> tambahkan alamat ini:<span class="salin-baris"><code data-origin>' + e(origin()) + '</code><button type="button" class="btn kecil" data-s="origin">' + ikon('copy', 'kecil') + 'Salin</button></span></li>' +
      '<li>Tekan <b>Create</b>, salin <b>Client ID</b>, lalu tempel di isian di atas. <b>Client secret tidak dibutuhkan</b>, jangan dimasukkan ke mana pun.</li></ol></details>';
  }
  W.Atur.keamanan = function (w) {
    w.innerHTML = '<div class="ki"><div class="kerangka teks" style="width:40%"></div><div class="kerangka teks" style="width:70%"></div><div class="kerangka teks" style="width:60%"></div></div>';
    var S = null, sisa = null;
    API.Q('login.status', {}, { segar: true }).then(function (d) { if (!w.isConnected) return; S = d; gambar(); })
      .catch(function (er) { if (w.isConnected) w.innerHTML = U.kosong('triangle-alert', 'Pengaturan belum bisa dimuat', er.message, '<button type="button" class="btn" data-s="ulang">Coba lagi</button>'); });
    function gambar() {
      var butir = function (ok, t) { return '<li class="' + (ok ? 'ok' : '') + '">' + ikon(ok ? 'circle-check' : 'circle-alert') + '<span>' + t + '</span></li>'; };
      w.innerHTML = '<div class="ki"><div class="ki-kepala">' + ikon('log-in') + '<h3>Cara masuk staf</h3></div><div class="pilih-cara" role="radiogroup" aria-label="Cara masuk staf">' +
        CARA.map(function (c) { return '<label><input type="radio" name="mode" value="' + c[0] + '"' + (S.mode === c[0] ? ' checked' : '') + '><span><b>' + c[1] + '</b><small>' + c[2] + '</small></span></label>'; }).join('') + '</div>' +
        '<div data-google-isi>' + U.form([{ k: 'clientId', label: 'Client ID Google', nilai: S.clientId, ph: '1234567890-abc….apps.googleusercontent.com', bantu: 'Disimpan di Script Properties. Bukan rahasia, tetapi harus persis sama.' }]) + langkah() +
        '<ul class="daftar-kurang" style="margin-top:12px">' + butir(!!S.clientId, S.clientId ? 'Client ID sudah tersimpan.' : 'Client ID belum diisi.') +
        butir(!S.tanpaEmail.length, S.tanpaEmail.length ? S.tanpaEmail.length + ' akun belum punya email Google: ' + e(S.tanpaEmail.slice(0, 6).join(', ')) + (S.tanpaEmail.length > 6 ? ', …' : '') + '. Isi di <a class="tautan" href="#/pengaturan/pengguna">Pengguna & peran</a>.' : 'Semua akun staf sudah punya email Google.') +
        butir(!!S.opTeruji.length, S.opTeruji.length ? 'Sudah teruji masuk dengan Google: ' + e(S.opTeruji.join(', ')) + '.' : 'Belum ada Operational yang mencoba masuk dengan Google. Pilih "Username atau Google" dulu, lalu coba.') + '</ul></div></div>' +
        '<div class="ki" style="margin-top:14px"><div class="ki-kepala">' + ikon('hourglass') + '<h3>Keluar otomatis</h3></div><p class="redup teks-kecil" style="margin-bottom:12px">Bila aplikasi ditinggal selama waktu ini, staf dikeluarkan dan salinan data di perangkatnya dihapus. Satu menit sebelumnya muncul peringatan.</p><div data-idle>' +
        U.form([{ k: 'idle', label: 'Aplikasi kantor (menit)', jenis: 'angka', nilai: S.keamanan.idle, lebar: 'l3', bantu: '5 sampai 240. Saran: 30.' }, { k: 'idleResepsi', label: 'Meja Resepsionis (menit)', jenis: 'angka', nilai: S.keamanan.idleResepsi, lebar: 'l3', bantu: '30 sampai 720. Lebih longgar supaya tidak keluar di tengah acara.' }]) + '</div></div>' +
        '<div class="baris bungkus" style="margin-top:14px"><button type="button" class="btn primer" data-s="simpan">' + ikon('save') + 'Simpan</button></div>' +
        '<div class="ki" style="margin-top:22px"><div class="ki-kepala">' + ikon('trash-2') + '<h3>Data yang sudah dihapus permanen</h3></div><p class="redup teks-kecil">Mulai versi ini, hapus permanen langsung membersihkan isi data dari Log Aktivitas dan Drive. Yang tersisa hanya catatan siapa yang menghapus, kapan, dan ID-nya. Di cadangan harian, data hilang sendiri setelah ±14 hari.</p>' +
        '<div data-sisa style="margin-top:12px">' + htmlSisa() + '</div></div>';
      tampilGoogle();
    }
    function tampilGoogle() { var m = w.querySelector('[name=mode]:checked'), g = w.querySelector('[data-google-isi]'); if (g) g.hidden = !m || (m.value === 'USERNAME' && !S.clientId); }
    function htmlSisa() {
      if (!sisa) return '<button type="button" class="btn" data-s="periksa">' + ikon('search') + 'Periksa penghapusan lama</button>';
      if (!sisa.baris) return '<p class="pemberitahuan ok">' + ikon('circle-check') + '<span>Log Aktivitas bersih. Tidak ada isi data terhapus yang tertinggal.</span></p>';
      return '<p class="pemberitahuan">' + ikon('info') + '<span><b>' + U.angka(sisa.baris) + ' baris log</b> masih menyimpan isi data yang dihapus sebelum versi ini' + (sisa.orang + sisa.grup ? ' (' + [sisa.orang ? sisa.orang + ' orang' : '', sisa.grup ? sisa.grup + ' grup' : ''].filter(Boolean).join(', ') + ')' : '') + '. Setelah dibersihkan, isinya tidak bisa dilihat lagi.</span></p>' +
        '<button type="button" class="btn primer" style="margin-top:10px" data-s="bersih">' + ikon('trash-2') + 'Bersihkan ' + U.angka(sisa.baris) + ' baris</button>';
    }
    w.onchange = function (ev) { if (ev.target.name === 'mode') tampilGoogle(); };
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-s]'); if (!b) return; var s = b.dataset.s;
      if (s === 'ulang') return W.Atur.keamanan(w);
      if (s === 'origin') return (navigator.clipboard ? navigator.clipboard.writeText(origin()) : Promise.reject()).then(function () { MR.UI.toast('Alamat disalin.', 'ok'); }, function () { MR.UI.toast('Salin manual: ' + origin(), 'info'); });
      if (s === 'periksa') return MR.UI.kerja(b, function () { return API.panggil('bersih.periksa', {}, { batas: 120000 }); }).then(function (d) { sisa = d; w.querySelector('[data-sisa]').innerHTML = htmlSisa(); }).catch(function () { });
      if (s === 'bersih') return MR.UI.konfirmasi({ judul: 'Bersihkan ' + U.angka(sisa.baris) + ' baris log?', pesan: 'Isi data yang sudah dihapus dihilangkan dari Log Aktivitas dan arsip log. Waktu, pengguna, dan ID-nya tetap ada. Data jamaah yang masih aktif tidak berubah.', ok: 'Bersihkan', bahaya: true }).then(function (y) {
        if (!y) return; return MR.UI.kerja(b, function () { return API.panggil('bersih.jalankan', {}, { batas: 300000 }); }).then(function (d) { API.lupakan('log.daftar'); sisa = { baris: 0 }; w.querySelector('[data-sisa]').innerHTML = htmlSisa(); MR.UI.toast(U.angka(d.baris) + ' baris log dibersihkan.', 'ok'); });
      }).catch(function () { });
      if (s === 'simpan') {
        var mode = (w.querySelector('[name=mode]:checked') || {}).value || 'USERNAME', d = { mode: mode, clientId: w.querySelector('[name=clientId]').value.trim(), idle: +w.querySelector('[name=idle]').value, idleResepsi: +w.querySelector('[name=idleResepsi]').value };
        var kirim = function () {
          return MR.UI.kerja(b, function () { return T('login.atur', d); }, { form: w }).then(function (r) { S = r; gambar(); Tema.muat(); if (W.Jaga) Jaga.periksa(); MR.UI.toast('Login & keamanan disimpan.', 'ok'); }).catch(function () { });
        };
        if (mode === 'GOOGLE' && S.mode !== 'GOOGLE') return MR.UI.konfirmasi({ judul: 'Matikan login username?', pesan: 'Staf hanya bisa masuk dengan akun Google yang emailnya terdaftar. Akun Panitia dan akses darurat tetap bisa memakai username.', ok: 'Pakai Google saja' }).then(function (y) { if (y) return kirim(); });
        kirim();
      }
    };
  };
})(window);
