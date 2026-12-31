/* =====================================================================
 * daftar.js — Formulir Shahib Travelpreneur untuk pendaftar luar (tanpa login).
 * Pengajuan masuk antrean Verifikasi; profil baru dibuat setelah disetujui.
 * Juga: cek status pengajuan dengan nomor pengajuan + nomor HP.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var P = W.Publik, e = P.e, B = W.Bersama;
  var st = { info: null, tab: /status/.test(location.search) ? 'status' : 'daftar', bukti: null };
  var akar = function () { return D.getElementById('akar'); };
  function rupiah(n) { return 'Rp' + (+n || 0).toLocaleString('id-ID'); }
  function kepala() {
    return '<header class="pub-atas ada-hias">' + Hiasan.html('formulir-header', { utama: true }) + '<div class="pub-atas-isi"><div class="pub-baris"><img class="pub-logo" src="assets/logo-putih.png" alt="IBAD TOUR"><button type="button" class="tb-ikon tb-tema" data-tombol-tema aria-label="Mode terang atau gelap"></button></div>' +
      '<h1>Shahib Travelpreneur</h1><p>Bergabung menjadi mitra IBAD TOUR dan antarkan lebih banyak keluarga menuju Baitullah.</p></div></header>';
  }
  function kaki() { return '<p class="pub-kaki">PT. Ibadurrahman Tur Indonesia · <a href="https://www.ibadtour.com" target="_blank" rel="noopener">www.ibadtour.com</a><br>0811 355 567 (Admin 1) · 0811 315 446 (Admin 2)</p>'; }
  function fld(k, label, o) {
    o = o || {};
    var id = 'd-' + k, inp;
    if (o.pilih) inp = '<select class="inp" id="' + id + '" name="' + k + '"><option value="">— Pilih —</option>' + o.pilih.map(function (x) { return '<option value="' + x[0] + '">' + e(x[1]) + '</option>'; }).join('') + '</select>';
    else if (o.area) inp = '<textarea class="inp" id="' + id + '" name="' + k + '" rows="3"' + (o.maks ? ' maxlength="' + o.maks + '"' : '') + '></textarea>';
    else inp = '<input class="inp" id="' + id + '" name="' + k + '" type="' + (o.tipe || 'text') + '"' + (o.mode ? ' inputmode="' + o.mode + '"' : '') + (o.maks ? ' maxlength="' + o.maks + '"' : '') + (o.ac ? ' autocomplete="' + o.ac + '"' : '') + (o.ph ? ' placeholder="' + e(o.ph) + '"' : '') + '>';
    return '<div class="fld ' + (o.lebar || '') + '" data-k="' + k + '"><label for="' + id + '">' + e(label) + (o.wajib ? ' <span class="wajib">*</span>' : '') + '</label>' + inp + (o.bantu ? '<span class="bantu">' + e(o.bantu) + '</span>' : '') + '<span class="galat"></span></div>';
  }
  function gambar() {
    var i = st.info, h = kepala() + '<main class="pub-isi">' + Bar.html('formulir', 'pub-tab', '<button type="button" data-tab="daftar" class="' + (st.tab === 'daftar' ? 'aktif' : '') + '">Daftar</button><button type="button" data-tab="status" class="' + (st.tab === 'status' ? 'aktif' : '') + '">Cek status</button>', { atr: 'role="tablist" aria-label="Formulir"' });
    if (st.tab === 'status') {
      h += '<section class="pub-kartu"><h2>Cek status pengajuan</h2><p class="redup">Masukkan nomor pengajuan dan nomor HP yang dipakai saat mendaftar.</p><form class="form" data-status novalidate>' +
        fld('nomor', 'Nomor pengajuan', { ph: 'PJN-00001', wajib: true, maks: 9 }) + fld('hp', 'Nomor HP', { tipe: 'tel', mode: 'tel', ph: '0812 3456 7890', wajib: true }) + '</form>' +
        '<button type="button" class="btn primer lebar-penuh" style="margin-top:14px;height:46px" data-a="cek">' + ikon('search') + 'Cek status</button><div data-hasil-status></div></section>';
    } else if (!i.aktif) {
      h += '<section class="pub-kartu"><div class="kosong"><span class="bulat-ikon">' + ikon('clock') + '</span><b>Pendaftaran sedang ditutup</b><p>Silakan hubungi admin IBAD TOUR untuk informasi pendaftaran Shahib Travelpreneur.</p></div></section>';
    } else {
      h += '<section class="pub-kartu"><h2>Data diri</h2><p class="redup teks-kecil">Isi sesuai KTP. Data hanya dipakai untuk pendaftaran dan dijaga kerahasiaannya.</p><form class="form" data-daftar novalidate autocomplete="on">' +
        fld('nama', 'Nama lengkap', { wajib: true, ac: 'name', maks: 80 }) + fld('nik', 'NIK', { wajib: true, mode: 'numeric', maks: 16, ph: '16 angka' }) +
        fld('hp', 'Nomor HP / WhatsApp', { wajib: true, tipe: 'tel', mode: 'tel', ac: 'tel', ph: '0812 3456 7890' }) +
        fld('jk', 'Jenis kelamin', { wajib: true, pilih: [['L', 'Laki-laki'], ['P', 'Perempuan']], lebar: 'l3' }) + fld('tglLahir', 'Tanggal lahir', { wajib: true, tipe: 'date', lebar: 'l3' }) +
        fld('tempatLahir', 'Tempat lahir', { wajib: true, lebar: 'l3' }) + fld('kabupaten', 'Kabupaten / kota', { wajib: true, lebar: 'l3' }) +
        fld('alamat', 'Alamat lengkap', { wajib: true, area: true, maks: 300 }) + fld('email', 'Email (opsional)', { tipe: 'email', ac: 'email', lebar: 'l3' }) + fld('pekerjaan', 'Pekerjaan (opsional)', { lebar: 'l3' }) +
        fld('pengajak', 'Diajak oleh (opsional)', { bantu: 'Nama agen atau anggota yang mengenalkan Anda ke IBAD TOUR.' }) +
        '<div class="jebakan" aria-hidden="true"><label>Situs<input name="situs" tabindex="-1" autocomplete="off"></label></div></form></section>';
      if (+i.biaya > 0) {
        var r = i.rekeningTujuan || {};
        h += '<section class="pub-kartu"><h2>Biaya pendaftaran</h2><div class="pub-bayar"><b style="font-size:22px">' + e(rupiah(i.biaya)) + '</b><dl class="bi-dua"><dt>Bank</dt><dd>' + e(r.bank || '—') + '</dd><dt>Nomor rekening</dt><dd><button type="button" class="tautan" data-a="salin-rek" style="border:0;background:none;padding:0;font:inherit;font-weight:700;cursor:pointer">' + e(r.nomor || '—') + ' ' + ikon('copy', 'kecil') + '</button></dd><dt>Atas nama</dt><dd>' + e(r.atasNama || '—') + '</dd></dl></div>' +
          '<div class="fld" data-k="bukti" style="margin-top:14px"><span class="label-fld">Bukti transfer <span class="wajib">*</span></span><div class="baris bungkus"><button type="button" class="btn" data-a="bukti">' + ikon('paperclip') + (st.bukti ? 'Ganti berkas' : 'Pilih foto / PDF') + '</button><span class="redup teks-kecil">' + e(st.bukti ? st.bukti.nama : 'JPG, PNG, atau PDF, maks. 5 MB') + '</span></div>' +
          (st.bukti && st.bukti.url ? '<div class="pub-foto" style="width:140px;height:auto;aspect-ratio:3/4"><img alt="Bukti transfer" src="' + st.bukti.url + '"></div>' : '') + '<span class="galat"></span></div></section>';
      }
      h += '<section class="pub-kartu"><label class="cek-setuju" data-k="setuju"><input type="checkbox" name="setuju"><span>Saya menyatakan data di atas benar dan bersedia dihubungi IBAD TOUR untuk proses verifikasi.</span></label>' +
        '<button type="button" class="btn primer lebar-penuh" style="margin-top:16px;height:48px" data-a="kirim">' + ikon('send') + 'Kirim pendaftaran</button></section>';
    }
    akar().innerHTML = h + kaki() + '</main>';
    P.pasangTombolTema(D.querySelector('[data-tombol-tema]'));
  }
  function nilaiForm(f) { var o = {}; Array.prototype.forEach.call(f.elements, function (x) { if (x.name) o[x.name] = x.value.trim(); }); return o; }
  function sukses(r) {
    akar().innerHTML = kepala() + '<main class="pub-isi"><section class="pub-kartu pub-sukses"><span class="centang">' + ikon('circle-check') + '</span><h2>Pendaftaran terkirim</h2><p>' + e(r.pesan) + '</p>' +
      '<div class="pub-nomor">' + e(r.nomor) + '</div><p class="teks-kecil">Simpan nomor pengajuan ini untuk mengecek status.</p>' +
      '<div class="baris bungkus" style="justify-content:center;margin-top:16px"><button type="button" class="btn" data-a="salin-nomor" data-n="' + e(r.nomor) + '">' + ikon('copy') + 'Salin nomor</button><button type="button" class="btn primer" data-tab="status">Cek status</button></div></section>' + kaki() + '</main>';
    P.pasangTombolTema(D.querySelector('[data-tombol-tema]'));
  }
  D.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-tab]'); if (t) { st.tab = t.getAttribute('data-tab'); gambar(); return; }
    var b = ev.target.closest('[data-a]'); if (!b) return;
    var act = b.getAttribute('data-a');
    if (act === 'salin-rek') P.salin(String((st.info.rekeningTujuan || {}).nomor || ''), 'Nomor rekening disalin.');
    else if (act === 'salin-nomor') P.salin(b.getAttribute('data-n'), 'Nomor pengajuan disalin.');
    else if (act === 'bukti') {
      var f0 = D.querySelector('[data-daftar]'), simpan = f0 ? nilaiForm(f0) : {};
      P.pilihBerkas('image/jpeg,image/png,application/pdf').then(function (f) { if (!f) return; return P.siapkanGambar(f, 1600, 0.85).then(function (x) { st.bukti = x; gambar(); var f2 = D.querySelector('[data-daftar]'); Object.keys(simpan).forEach(function (k) { if (f2[k]) f2[k].value = simpan[k]; }); }); }).catch(function (er) { MR.UI.galat(er); });
    } else if (act === 'kirim') {
      var f = D.querySelector('[data-daftar]'), d = nilaiForm(f), setuju = D.querySelector('[name=setuju]').checked, gal = {};
      if (d.nama.length < 3) gal.nama = 'Isi nama lengkap.';
      if (!B.nikValid(d.nik)) gal.nik = 'NIK harus 16 angka.';
      if (!B.hpValid(d.hp)) gal.hp = 'Nomor HP tidak sah.';
      if (!d.jk) gal.jk = 'Pilih jenis kelamin.'; if (!d.tglLahir) gal.tglLahir = 'Isi tanggal lahir.'; if (!d.tempatLahir) gal.tempatLahir = 'Isi tempat lahir.';
      if (!d.kabupaten) gal.kabupaten = 'Isi kabupaten/kota.'; if (d.alamat.length < 8) gal.alamat = 'Isi alamat lengkap.';
      if (Object.keys(gal).length) { MR.UI.tandaiGalat(f, gal); return; }
      if (+st.info.biaya > 0 && !st.bukti) { MR.UI.toast('Unggah bukti transfer terlebih dahulu.', 'warn'); D.querySelector('[data-k=bukti]').scrollIntoView({ block: 'center', behavior: 'smooth' }); return; }
      if (!setuju) { MR.UI.toast('Centang pernyataan terlebih dahulu.', 'warn'); return; }
      var situs = d.situs; delete d.situs;
      MR.UI.kerja(b, function () { return P.panggil('publik.daftar', { data: d, setuju: true, situs: situs, bukti: st.bukti ? { data: st.bukti.data, mime: st.bukti.mime, nama: st.bukti.nama } : null }, { batas: 90000 }); }, { form: f })
        .then(sukses).catch(function () { });
    } else if (act === 'cek') {
      var fs = D.querySelector('[data-status]'), ds = nilaiForm(fs), wadah = D.querySelector('[data-hasil-status]');
      MR.UI.kerja(b, function () { return P.panggil('publik.status', { nomor: ds.nomor, hp: ds.hp }); }, { form: fs }).then(function (r) {
        var nm = { MENUNGGU: ['Menunggu verifikasi', 'cek', 'Admin IBAD TOUR sedang memeriksa pendaftaran Anda.'], DISETUJUI: ['Disetujui', 'lengkap', 'Selamat bergabung sebagai Shahib Travelpreneur. Kode anggota Anda: ' + r.kodeIti + '. Admin akan menghubungi Anda untuk akun Portal Anggota.'], DITOLAK: ['Ditolak', 'kurang', 'Catatan admin: ' + (r.catatan || '-')] }[r.status];
        wadah.innerHTML = '<div class="pemberitahuan" style="margin-top:16px;display:block"><div class="baris bungkus"><b>' + e(r.nomor) + '</b><span class="status ' + nm[1] + '">' + nm[0] + '</span></div><p style="margin-top:8px">' + e(nm[2]) + '</p></div>';
      }).catch(function () { wadah.innerHTML = ''; });
    }
  });
  function mulai() {
    P.mulai();
    akar().innerHTML = kepala() + '<main class="pub-isi"><section class="pub-kartu"><div class="kerangka judul"></div><div class="kerangka blok" style="height:180px;margin-top:12px"></div></section></main>';
    P.pasangTombolTema(D.querySelector('[data-tombol-tema]'));
    P.get('publik.infoDaftar', {}).then(function (d) { st.info = d; gambar(); }).catch(function (er) {
      akar().innerHTML = kepala() + '<main class="pub-isi"><section class="pub-kartu"><div class="kosong"><span class="bulat-ikon">' + ikon('triangle-alert') + '</span><b>Formulir gagal dimuat</b><p>' + e(er.message) + '</p></div></section>' + kaki() + '</main>';
      P.pasangTombolTema(D.querySelector('[data-tombol-tema]'));
    });
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', mulai); else mulai();
})(window, document);
