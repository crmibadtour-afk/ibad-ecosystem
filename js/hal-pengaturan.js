/* =====================================================================
 * hal-pengaturan.js — Pengaturan: akun, pengguna, umum, daftar pilihan,
 * tampilan (5.16), dokumen & template, pesan & ulang tahun, WhatsApp, perangkat
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;
  var OP = ['OPERATIONAL'], SEMUA = ['OPERATIONAL', 'RM', 'DIREKTUR'];
  var BAGIAN = [
    ['akun', 'Akun saya', 'user', SEMUA], ['pengguna', 'Pengguna & peran', 'users', OP], ['umum', 'Umum', 'settings', OP], ['pilihan', 'Daftar pilihan', 'list', OP],
    ['tampilan', 'Tampilan', 'palette', OP], ['dokumen', 'Dokumen & template', 'file-text', ['OPERATIONAL', 'DIREKTUR']], ['pesan', 'Pesan & ulang tahun', 'message-circle', OP],
    ['whatsapp', 'WhatsApp otomatis', 'phone', OP], ['rilis', 'Aturan rilis berikutnya', 'hourglass', OP], ['perangkat', 'Data di perangkat', 'download', SEMUA]
  ];
  function boleh(b) { return b[3].indexOf(Sesi.peran()) > -1; }
  function simpanPengaturan(btn, data, form, pesan) {
    return MR.UI.kerja(btn, function () { return T('pengaturan.simpan', { data: data }); }, { form: form }).then(function (r) { MR.UI.toast(pesan || 'Pengaturan disimpan.', 'ok'); return r; });
  }

  MR.Router.daftar('pengaturan', {
    judul: 'Pengaturan',
    render: function (ctx) {
      var daftar = BAGIAN.filter(boleh), aktif = ctx.arg[0] || (W.innerWidth > 840 ? daftar[0][0] : '');
      if (aktif && !daftar.some(function (b) { return b[0] === aktif; })) aktif = daftar[0][0];
      ctx.el.innerHTML = '<div class="ruang' + (ctx.arg[0] ? ' ada-rincian' : '') + '" style="--lebar-daftar:280px"><section class="panel panel-daftar"><div class="panel-kepala"><h2>Pengaturan</h2></div><div class="gulir">' +
        daftar.map(function (b) { return '<a class="mn' + (b[0] === aktif ? ' aktif' : '') + '" href="#/pengaturan/' + b[0] + '" style="margin-bottom:2px" data-pilih-id="' + b[0] + '">' + ikon(b[2]) + '<span class="lbl">' + e(b[1]) + '</span>' + ikon('chevron-right', 'kecil') + '</a>'; }).join('') +
        '</div></section><section class="panel panel-rincian" data-isi></section></div>';
      ctx.nanti(function () { tampilBagian(ctx, aktif); });
    },
    perbarui: function (ctx) {
      var id = ctx.arg[0] || '';
      ctx.el.querySelector('.ruang').classList.toggle('ada-rincian', !!id);
      ctx.el.querySelectorAll('[data-pilih-id]').forEach(function (a) { a.classList.toggle('aktif', a.getAttribute('data-pilih-id') === id); });
      tampilBagian(ctx, id || (W.innerWidth > 840 ? BAGIAN.filter(boleh)[0][0] : ''));
    }
  });

  function tampilBagian(ctx, id) {
    var w = ctx.el.querySelector('[data-isi]'); if (!w || !id) return;
    var b = BAGIAN.filter(function (x) { return x[0] === id; })[0]; if (!b) return;
    w.innerHTML = '<a class="btn kecil kembali-hp" href="#/pengaturan" style="margin-bottom:12px">' + ikon('arrow-left') + 'Pengaturan</a><h1 style="margin-bottom:6px">' + e(b[1]) + '</h1><div data-bagian></div>';
    var isi = w.querySelector('[data-bagian]');
    ({ akun: akun, pengguna: pengguna, umum: umum, pilihan: pilihan, tampilan: tampilan, dokumen: dokumen, pesan: pesan, whatsapp: whatsapp, rilis: rilis, perangkat: perangkat })[id](isi, ctx);
  }

  /* ---------------- akun ---------------- */
  function akun(w) {
    var p = Sesi.pengguna;
    w.innerHTML = '<p class="redup" style="margin-bottom:16px">Informasi akun Anda di aplikasi ini.</p><div class="ki"><dl class="bi-dua"><dt>Nama</dt><dd>' + e(p.nama) + '</dd><dt>Username</dt><dd>' + e(p.username) + '</dd><dt>Peran</dt><dd>' + e(U.namaPeran(p.peran)) + '</dd>' +
      '<dt>Hak akses</dt><dd style="text-align:right;max-width:340px">' + e({ OPERATIONAL: 'Tambah, ubah, arsipkan; verifikasi; kelola akun, pengaturan, dan tampilan; pratinjau PDF', RM: 'Lihat Alumni dan Taklim, lengkapi nomor HP, kirim ucapan', DIREKTUR: 'Melihat semua data, laporan, log aktivitas, dan pratinjau PDF' }[p.peran] || '') + '</dd></dl>' +
      (p.darurat ? '<p class="pemberitahuan" style="margin-top:14px">' + ikon('info') + 'Akses darurat. Password hanya bisa diganti dari editor Apps Script.</p>' : '<button type="button" class="btn primer" style="margin-top:16px" data-s="sandi">' + ikon('key-round') + 'Ganti password</button>') + '</div>';
    w.onclick = function (ev) { if (ev.target.closest('[data-s=sandi]')) App.gantiSandi(); };
  }

  /* ---------------- pengguna ---------------- */
  function pengguna(w) {
    var list = Array.from(DB.t.Pengguna.values()).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; });
    w.innerHTML = '<div class="baris renggang bungkus" style="margin-bottom:14px"><p class="redup">Password awal dibuat di sini dan wajib diganti saat pertama kali masuk.</p><button type="button" class="btn primer" data-s="baru">' + ikon('user-plus') + 'Tambah pengguna</button></div>' +
      '<div class="ki" style="padding:4px 18px"><div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Nama</th><th>Username</th><th>Peran</th><th>Status</th><th>Terakhir masuk</th><th></th></tr></thead><tbody>' + list.map(function (u) {
        return '<tr><td class="utama-m" data-l="Nama"><b>' + e(u.nama) + '</b></td><td data-l="Username">' + e(u.username) + '</td><td data-l="Peran">' + e(U.namaPeran(u.peran)) + '</td><td data-l="Status">' + (u.aktif === 'YA' ? (u.wajibGanti === 'YA' ? '<span class="status cek">Belum ganti password</span>' : '<span class="status lengkap">Aktif</span>') : '<span class="status netral">Nonaktif</span>') + '</td>' +
          '<td data-l="Terakhir masuk">' + e(U.waktu(u.terakhirMasuk)) + '</td><td data-l=""><button type="button" class="btn kecil ikon" data-s="menu" data-u="' + e(u.username) + '" aria-label="Tindakan">' + ikon('ellipsis', 'kecil') + '</button></td></tr>';
      }).join('') + '</tbody></table></div></div>';
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-s]'); if (!b) return;
      if (b.dataset.s === 'baru') return formPengguna(null);
      if (b.dataset.s === 'menu') {
        var u = DB.t.Pengguna.get(b.dataset.u);
        U.menuTarik(b, [
          { label: 'Ubah nama & peran', ikon: 'pencil', fn: function () { formPengguna(u); } },
          { label: 'Reset password', ikon: 'key-round', fn: function () { resetSandi(u); } },
          { label: u.aktif === 'YA' ? 'Nonaktifkan' : 'Aktifkan', ikon: u.aktif === 'YA' ? 'lock' : 'check', mati: u.username === Sesi.pengguna.username, fn: function () {
            MR.UI.kerja(null, function () { return API.panggil('pengguna.simpan', { data: { username: u.username, nama: u.nama, peran: u.peran, aktif: u.aktif !== 'YA' } }); })
              .then(function () { return Data.sinkron({ diam: true }); }).then(function () { MR.UI.toast(u.aktif === 'YA' ? 'Akun dinonaktifkan; sesi aktifnya diakhiri.' : 'Akun diaktifkan.', 'ok'); MR.Router.muatUlang(); }).catch(function () { });
          } }
        ]);
      }
    };
  }
  function tampilSandi(u, sandi) {
    MR.UI.modal({ judul: 'Password sementara', sub: 'Untuk ' + u, sempit: true, isi: '<p>Berikan password ini kepada pemilik akun. Password hanya tampil sekali dan wajib diganti saat pertama masuk.</p><div class="wa-pratinjau angka" style="font-size:20px;text-align:center;letter-spacing:.06em;margin-top:12px" data-sandi>' + e(sandi) + '</div>',
      kaki: '<button type="button" class="btn" data-salin>' + ikon('copy') + 'Salin</button><button type="button" class="btn primer" data-tutup>Selesai</button>' })
      .el.querySelector('[data-salin]').onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(sandi) : Promise.reject()).then(function () { MR.UI.toast('Password disalin.', 'ok'); }, function () { }); };
  }
  function formPengguna(u) {
    var m = MR.UI.modal({ judul: u ? 'Ubah pengguna' : 'Tambah pengguna', sempit: true, isi: U.form([
      { k: 'username', label: 'Username', wajib: true, mati: !!u, bantu: 'Huruf kecil, angka, titik, atau garis bawah (3–24 karakter).' },
      { k: 'nama', label: 'Nama lengkap', wajib: true },
      { k: 'peran', label: 'Peran', jenis: 'pilih', opsi: [['OPERATIONAL', 'Operational'], ['RM', 'Relationship Manager'], ['DIREKTUR', 'Direktur']], kosong: false, wajib: true }], u || { peran: 'OPERATIONAL' }),
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>Simpan</button>' });
    var f = m.el.querySelector('form');
    m.el.querySelector('[data-ok]').onclick = function () {
      var d = U.bacaForm(f); if (u) d.username = u.username; else d.baru = true;
      d.username = String(d.username || '').toLowerCase(); d.aktif = u ? u.aktif === 'YA' : true;
      var gal = {}; if (!/^[a-z0-9._]{3,24}$/.test(d.username)) gal.username = 'Format username tidak sah.'; if (!d.nama) gal.nama = 'Nama wajib diisi.';
      if (Object.keys(gal).length) { MR.UI.tandaiGalat(f, gal); return; }
      MR.UI.kerja(this, function () { return API.panggil('pengguna.simpan', { data: d }); }, { form: f }).then(function (r) {
        m.tutup(true); return Data.sinkron({ diam: true }).then(function () { MR.Router.muatUlang(); if (r.sandiSementara) tampilSandi(r.username, r.sandiSementara); else MR.UI.toast('Pengguna disimpan.', 'ok'); });
      }).catch(function () { });
    };
  }
  function resetSandi(u) {
    MR.UI.konfirmasi({ judul: 'Reset password ' + u.nama + '?', pesan: 'Password lama tidak berlaku lagi dan semua sesinya berakhir. Password sementara baru akan ditampilkan.', ok: 'Reset password' }).then(function (ya) {
      if (!ya) return;
      MR.UI.kerja(null, function () { return API.panggil('pengguna.resetSandi', { username: u.username }); }).then(function (r) { Data.sinkron({ diam: true }); tampilSandi(r.username, r.sandiSementara); }).catch(function () { });
    });
  }

  /* ---------------- umum ---------------- */
  function umum(w) {
    var url = Data.pengaturan('urlAplikasi') || (location.origin + location.pathname.replace(/[^\/]*$/, ''));
    w.innerHTML = '<div class="ki">' + U.form([
      { k: 'namaAplikasi', label: 'Nama aplikasi', bantu: 'Tampil di judul tab dan halaman masuk.' },
      { k: 'batasPasporBulan', label: 'Batas peringatan paspor (bulan)', jenis: 'angka', lebar: 'l3', bantu: 'Peringatan bila paspor habis kurang dari N bulan dari tanggal berangkat.' },
      { k: 'urlAplikasi', label: 'Alamat App Kantor (GitHub Pages)', bantu: 'Dipakai untuk tautan QR verifikasi di PDF. Saran: ' + url }],
      { namaAplikasi: Data.pengaturan('namaAplikasi'), batasPasporBulan: Data.pengaturan('batasPasporBulan') || 6, urlAplikasi: Data.pengaturan('urlAplikasi') || url }) +
      '<button type="button" class="btn primer" style="margin-top:14px" data-s="simpan">' + ikon('save') + 'Simpan</button></div>';
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-s=simpan]'); if (!b) return;
      var f = w.querySelector('form'), d = U.bacaForm(f);
      simpanPengaturan(b, d, f).then(function () { Tema.namaAplikasi = d.namaAplikasi; Tema.muat(); }).catch(function () { });
    };
  }

  /* ---------------- daftar pilihan ---------------- */
  function pilihan(w) {
    var p = Data.pengaturanJson('pilihan', {}) || {};
    var daftar = [['jenisPaket', 'Jenis paket'], ['maskapai', 'Maskapai'], ['hotel', 'Hotel'], ['statusNikah', 'Status nikah'], ['pendidikan', 'Pendidikan'], ['kewarganegaraan', 'Kewarganegaraan']];
    w.innerHTML = '<p class="redup" style="margin-bottom:14px">Satu pilihan per baris. Dipakai sebagai daftar pilih di formulir.</p><div class="grid g2">' + daftar.map(function (x) {
      return '<div class="fld"><label for="pl-' + x[0] + '">' + e(x[1]) + '</label><textarea class="inp" id="pl-' + x[0] + '" rows="5" data-pl="' + x[0] + '">' + e((p[x[0]] || []).join('\n')) + '</textarea></div>';
    }).join('') + '</div><button type="button" class="btn primer" style="margin-top:14px" data-s="simpan">' + ikon('save') + 'Simpan</button>';
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-s=simpan]'); if (!b) return;
      var baru = Object.assign({}, p);
      w.querySelectorAll('[data-pl]').forEach(function (t) { baru[t.dataset.pl] = t.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean).filter(function (x, i, a) { return a.indexOf(x) === i; }); });
      simpanPengaturan(b, { pilihan: baru }).catch(function () { });
    };
  }

  /* ---------------- tampilan (5.16) ---------------- */
  var KARTU = [['kontak', 'Kontak'], ['langkah', 'Langkah Berikutnya'], ['kelengkapan', 'Kelengkapan'], ['paspor', 'Paspor dan Keberangkatan'], ['linimasa', 'Linimasa'], ['keluarga', 'Keluarga']];
  function tampilan(w) {
    var asal = Object.assign({}, Tema.BRAND, Data.pengaturanJson('tampilan', {}) || {}), t = JSON.parse(JSON.stringify(asal));
    t.urutanKartu = t.urutanKartu && t.urutanKartu.length ? t.urutanKartu : KARTU.map(function (k) { return k[0]; });
    KARTU.forEach(function (k) { if (t.urutanKartu.indexOf(k[0]) < 0) t.urutanKartu.push(k[0]); });
    t.sembunyiKartu = t.sembunyiKartu || []; t.sembunyiMenu = t.sembunyiMenu || [];
    var aset = Data.pengaturanJson('aset', {}) || {};
    function warna(k, label) { return '<div class="fld l3"><label>' + label + '</label><div class="baris"><input type="color" data-w="' + k + '" value="' + e(t[k]) + '" style="width:46px;height:42px;border:1px solid #D6D6D6;border-radius:12px;padding:3px;background:#fff"><input class="inp angka" data-wx="' + k + '" value="' + e(t[k]) + '" maxlength="7"></div></div>'; }
    function gambar() {
      var masalah = Tema.periksa(t);
      w.innerHTML = '<p class="redup" style="margin-bottom:14px">Perubahan dipratinjau dulu. Setelah disimpan, berlaku untuk semua pengguna di App Kantor, halaman masuk, dan PDF. Warna status (hijau, emas tua, merah) tetap.</p>' +
        '<div class="grid g-2-1"><div class="tumpuk-16">' +
        '<div class="ki"><div class="ki-kepala">' + ikon('palette') + '<h3>Warna</h3></div><div class="form">' + warna('aksen', 'Aksen') + warna('teks', 'Teks gelap') + warna('latar', 'Latar') + warna('gradasi', 'Gradasi panel rincian') + '</div>' +
        (masalah.length ? '<div class="pemberitahuan bahaya" style="margin-top:12px">' + ikon('triangle-alert') + '<div>' + masalah.map(e).join('<br>') + '</div></div>' : '<p class="teks-kecil redup" style="margin-top:10px">Teks di atas aksen otomatis: ' + (Tema.teksDiAtas(t.aksen) === '#282828' ? 'gelap' : 'terang') + ' (kontras ' + Tema.kontras(t.aksen, Tema.teksDiAtas(t.aksen)).toFixed(1) + ':1).</p>') + '</div>' +
        '<div class="ki"><div class="ki-kepala">' + ikon('type') + '<h3>Huruf</h3></div><div class="form"><div class="fld"><label>Jenis huruf</label><select class="inp" data-huruf>' + Object.keys(Tema.HURUF).map(function (k) { return '<option value="' + k + '"' + (t.huruf === k ? ' selected' : '') + (k === 'unggahan' && !aset.font ? ' disabled' : '') + '>' + e(Tema.HURUF[k].label) + '</option>'; }).join('') + '</select></div>' +
        '<div class="fld"><label>Ukuran teks</label><div><div class="seg">' + [['kecil', 'Kecil'], ['sedang', 'Sedang'], ['besar', 'Besar']].map(function (x) { return '<button type="button" data-ukuran="' + x[0] + '" class="' + (t.ukuran === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join('') + '</div></div></div></div>' +
        '<div class="baris bungkus" style="margin-top:12px"><button type="button" class="btn kecil" data-s="font">' + ikon('upload', 'kecil') + (aset.font ? 'Ganti berkas font' : 'Unggah berkas font berlisensi') + '</button>' + (aset.font ? '<span class="teks-kecil redup">' + e(aset.font.nama) + '</span><button type="button" class="btn kecil hantu" data-s="hapusFont">Hapus</button>' : '') + '</div>' +
        '<p class="teks-kecil redup" style="margin-top:8px">Avenir Next Arabic adalah font berbayar. iPhone/Mac menampilkan Avenir Next bawaan; Android/Windows menampilkan Nunito Sans kecuali berkas webfont berlisensi diunggah (.woff2, maks. 1 MB).</p></div>' +
        '<div class="ki"><div class="ki-kepala">' + ikon('image') + '<h3>Identitas</h3></div><div class="grid g3">' + [['logo', 'Logo aplikasi'], ['favicon', 'Favicon (PNG)'], ['latar', 'Latar halaman masuk']].map(function (x) {
          return '<div class="slot-berkas ' + (aset[x[0]] ? '' : 'kosong') + '"><b>' + x[1] + '</b><small>' + (aset[x[0]] ? e(aset[x[0]].nama) : 'Bawaan brand') + '</small><div class="baris"><button type="button" class="btn kecil" data-s="aset" data-j="' + x[0] + '">' + ikon('upload', 'kecil') + 'Unggah</button>' + (aset[x[0]] ? '<button type="button" class="btn kecil hantu" data-s="hapusAset" data-j="' + x[0] + '">Bawaan</button>' : '') + '</div></div>';
        }).join('') + '</div><p class="teks-kecil redup" style="margin-top:10px">Nama aplikasi diatur di Pengaturan → Umum.</p></div>' +
        '<div class="ki"><div class="ki-kepala">' + ikon('layout-dashboard') + '<h3>Tata letak</h3></div><div class="form"><div class="fld l3"><label>Kepadatan</label><div class="seg">' + [['lega', 'Lega'], ['rapat', 'Rapat']].map(function (x) { return '<button type="button" data-kepadatan="' + x[0] + '" class="' + (t.kepadatan === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join('') + '</div></div>' +
        '<div class="fld l3"><label>Sudut kartu: <b data-sudut-n>' + t.sudut + ' px</b></label><input type="range" min="8" max="28" step="2" value="' + t.sudut + '" data-sudut></div></div>' +
        '<div class="fld" style="margin-top:12px"><label>Urutan & tampil kartu rincian jamaah</label>' + t.urutanKartu.map(function (k, i) {
          var nm = (KARTU.filter(function (x) { return x[0] === k; })[0] || [k, k])[1], sem = t.sembunyiKartu.indexOf(k) > -1;
          return '<div class="arsip-baris" style="padding:8px 0">' + ikon('grip-vertical', 'kecil') + '<span class="tumbuh' + (sem ? ' redup' : '') + '">' + e(nm) + '</span><button type="button" class="btn kecil ikon" data-naik="' + i + '" aria-label="Naikkan"' + (i ? '' : ' disabled') + '>' + ikon('chevron-up', 'kecil') + '</button><button type="button" class="btn kecil ikon" data-turun="' + i + '" aria-label="Turunkan"' + (i < t.urutanKartu.length - 1 ? '' : ' disabled') + '>' + ikon('chevron-down', 'kecil') + '</button><button type="button" class="btn kecil ikon" data-mata="' + k + '" aria-label="' + (sem ? 'Tampilkan' : 'Sembunyikan') + '">' + ikon(sem ? 'eye-off' : 'eye', 'kecil') + '</button></div>';
        }).join('') + '</div>' +
        '<div class="fld" style="margin-top:12px"><label>Menu yang ditampilkan</label><div class="cek-pil">' + App.MENU.reduce(function (a, g) { return a.concat(g.item); }, []).filter(function (x) { return x[0] !== 'pengaturan' && x[0] !== 'beranda'; }).map(function (x) {
          return '<label><input type="checkbox" data-menu-tampil="' + x[0] + '"' + (t.sembunyiMenu.indexOf(x[0]) < 0 ? ' checked' : '') + '>' + e(x[1]) + '</label>';
        }).join('') + '</div></div></div>' +
        '<div class="ki"><div class="ki-kepala">' + ikon('file-text') + '<h3>Dokumen & pesan</h3></div><div class="baris bungkus"><a class="btn kecil" href="#/pengaturan/dokumen">Kop & kaki PDF (template)</a><a class="btn kecil" href="#/pengaturan/pesan">Teks ucapan & sapaan WhatsApp</a><span class="btn kecil" aria-disabled="true">Desain ID Card · Rilis 4</span></div></div></div>' +
        '<div><div class="ki" style="position:sticky;top:calc(var(--tinggi-atas) + 10px)"><div class="ki-kepala">' + ikon('eye') + '<h3>Pratinjau langsung</h3></div>' +
        '<div data-pratinjau style="border-radius:16px;padding:12px;background:' + e(t.latar) + ';border:1px solid #E5E5E5;font-family:' + e(Tema.HURUF[t.huruf] ? Tema.HURUF[t.huruf].css : '') + '">' +
        '<div style="background:#fff;border-radius:' + t.sudut + 'px;padding:12px;margin-bottom:10px;border:1px solid #E5E5E5"><b style="color:' + e(t.teks) + '">Tugas Saya</b><div style="margin-top:8px;padding:10px;border-radius:' + Math.max(6, t.sudut - 4) + 'px;background:' + e(Tema.teksDiAtas(t.aksen) === '#282828' ? mix(t.aksen) : t.aksen) + ';color:' + e(t.teks) + ';font-size:12px">Jamaah Contoh · Follow up</div></div>' +
        '<div style="border-radius:' + t.sudut + 'px;padding:12px;background:linear-gradient(180deg,' + e(t.gradasi) + ',#fff);border:1px solid #E5E5E5"><b style="color:' + e(t.teks) + ';font-size:16px">Jamaah Contoh</b><div style="margin-top:10px"><span style="display:inline-block;padding:8px 16px;border-radius:999px;background:' + e(t.aksen) + ';color:' + Tema.teksDiAtas(t.aksen) + ';font-weight:700;font-size:12px">Tombol utama</span> <span class="status lengkap">Lengkap</span></div></div></div>' +
        '<div class="tumpuk-8" style="margin-top:14px"><button type="button" class="btn primer" style="width:100%" data-s="simpan"' + (masalah.length ? ' disabled' : '') + '>' + ikon('save') + 'Simpan dan terapkan</button><button type="button" class="btn" style="width:100%" data-s="coba">Pratinjau di layar ini</button><button type="button" class="btn hantu" style="width:100%" data-s="brand">Kembalikan ke brand</button></div></div></div></div>';
    }
    function mix(h) { var r = parseInt(h.slice(1, 3), 16), g = parseInt(h.slice(3, 5), 16), b = parseInt(h.slice(5, 7), 16); return 'rgb(' + [r, g, b].map(function (x) { return Math.round(x + (255 - x) * 0.4); }).join(',') + ')'; }
    gambar();
    /* saat digeser hanya angka yang diperbarui; tampilan digambar ulang saat dilepas (agar pemilih warna/geser tidak tertutup) */
    w.oninput = function (ev) {
      var el = ev.target;
      if (el.dataset.w) { t[el.dataset.w] = el.value.toUpperCase(); var hx = w.querySelector('[data-wx="' + el.dataset.w + '"]'); if (hx) hx.value = el.value.toUpperCase(); }
      if (el.matches('[data-sudut]')) { t.sudut = +el.value; var lb = w.querySelector('[data-sudut-n]'); if (lb) lb.textContent = el.value + ' px'; }
    };
    w.onchange = function (ev) {
      var el = ev.target;
      if (el.dataset.w || el.matches('[data-sudut]')) return gambar();
      if (el.dataset.wx) { if (/^#[0-9a-fA-F]{6}$/.test(el.value)) { t[el.dataset.wx] = el.value.toUpperCase(); gambar(); } else { el.value = t[el.dataset.wx]; MR.UI.toast('Kode warna harus berbentuk #RRGGBB.', 'warn'); } return; }
      if (el.matches('[data-huruf]')) { t.huruf = el.value; gambar(); }
      if (el.dataset.menuTampil) { var k = el.dataset.menuTampil; t.sembunyiMenu = t.sembunyiMenu.filter(function (x) { return x !== k; }); if (!el.checked) t.sembunyiMenu.push(k); }
    };
    w.onclick = function (ev) {
      var b = ev.target.closest('button'); if (!b || !w.contains(b)) return;
      if (b.dataset.ukuran) { t.ukuran = b.dataset.ukuran; return gambar(); }
      if (b.dataset.kepadatan) { t.kepadatan = b.dataset.kepadatan; return gambar(); }
      if (b.dataset.naik) { var i = +b.dataset.naik, a = t.urutanKartu; a.splice(i - 1, 0, a.splice(i, 1)[0]); return gambar(); }
      if (b.dataset.turun) { var j = +b.dataset.turun, c = t.urutanKartu; c.splice(j + 1, 0, c.splice(j, 1)[0]); return gambar(); }
      if (b.dataset.mata) { var k = b.dataset.mata; if (t.sembunyiKartu.indexOf(k) > -1) t.sembunyiKartu = t.sembunyiKartu.filter(function (x) { return x !== k; }); else t.sembunyiKartu.push(k); return gambar(); }
      var s = b.dataset.s;
      if (s === 'coba') { Tema.terapkan(t, (JSON.parse(localStorage.getItem('ibad_tampilan') || '{}').aset)); MR.UI.toast('Pratinjau diterapkan di layar ini saja. Simpan agar berlaku untuk semua.', 'info'); }
      if (s === 'brand') { t = Object.assign(JSON.parse(JSON.stringify(Tema.BRAND)), { urutanKartu: KARTU.map(function (x) { return x[0]; }), sembunyiKartu: [], sembunyiMenu: [] }); gambar(); MR.UI.toast('Nilai brand dimuat. Tekan Simpan untuk menerapkan.', 'info'); }
      if (s === 'simpan') simpanPengaturan(b, { tampilan: t }, null, 'Tampilan disimpan dan berlaku untuk semua pengguna.').then(function () { return Tema.muat(); }).then(function () { Tema.terapkan(t, (JSON.parse(localStorage.getItem('ibad_tampilan') || '{}').aset)); MR.Router.muatUlang(); }).catch(function () { });
      if (s === 'aset') unggahAset(b.dataset.j, b);
      if (s === 'hapusAset' || s === 'hapusFont') hapusAset(s === 'hapusFont' ? 'font' : b.dataset.j, b);
      if (s === 'font') unggahFont(b);
    };
  }
  function unggahAset(j, b) {
    U.pilihBerkas({ accept: j === 'favicon' ? 'image/png' : 'image/png,image/jpeg,image/webp' }).then(function (f) {
      if (!f) return;
      var batas = { logo: 1024, favicon: 200, latar: 1536 }[j] * 1024;
      if (f.size > batas) { MR.UI.toast('Ukuran maksimal ' + Math.round(batas / 1024) + ' KB.', 'warn'); return; }
      MR.UI.kerja(b, function () { return U.base64(f).then(function (d) { return API.panggil('aset.unggah', { jenis: j, mime: f.type, data: d, nama: f.name }); }); })
        .then(function () { return Data.sinkron({ diam: true }); }).then(function () { localStorage.removeItem('ibad_tampilan'); return Tema.muat(); }).then(function () { MR.UI.toast('Aset disimpan.', 'ok'); MR.Router.muatUlang(); }).catch(function () { });
    });
  }
  function hapusAset(j, b) {
    MR.UI.kerja(b, function () { return API.panggil('aset.unggah', { jenis: j, hapus: true }); }).then(function () { return Data.sinkron({ diam: true }); })
      .then(function () { localStorage.removeItem('ibad_tampilan'); return Tema.muat(); }).then(function () { MR.UI.toast('Dikembalikan ke bawaan.', 'ok'); MR.Router.muatUlang(); }).catch(function () { });
  }
  function unggahFont(b) {
    U.pilihBerkas({ accept: '.woff2,.woff,.ttf,.otf' }).then(function (f) {
      if (!f) return;
      if (f.size > 1024 * 1024) { MR.UI.toast('Berkas font maksimal 1 MB. Gunakan format .woff2.', 'warn'); return; }
      var m = MR.UI.modal({ judul: 'Berkas font', sempit: true, isi: '<p style="margin-bottom:12px">Pastikan kantor memiliki lisensi webfont untuk berkas <b>' + e(f.name) + '</b>.</p>' + U.form([{ k: 'nama', label: 'Nama font', nilai: 'Avenir Next Arabic' }]),
        kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>Unggah</button>' });
      m.el.querySelector('[data-ok]').onclick = function () {
        var nm = m.el.querySelector('[name=nama]').value.trim();
        var mime = /\.woff2$/i.test(f.name) ? 'font/woff2' : /\.woff$/i.test(f.name) ? 'font/woff' : /\.otf$/i.test(f.name) ? 'font/otf' : 'font/ttf';
        MR.UI.kerja(this, function () { return U.base64(f).then(function (d) { return API.panggil('aset.unggah', { jenis: 'font', mime: mime, data: d, nama: f.name, namaFont: nm }); }); })
          .then(function () { m.tutup(true); return Data.sinkron({ diam: true }); }).then(function () { MR.UI.toast('Font diunggah. Pilih "Berkas font yang diunggah" lalu simpan.', 'ok'); MR.Router.muatUlang(); }).catch(function () { });
      };
      void b;
    });
  }

  /* ---------------- dokumen & template ---------------- */
  function dokumen(w) {
    var op = Sesi.op(), aset = Data.pengaturanJson('aset', {}) || {}, peta = Data.pengaturanJson('petaSiskopatuh', {}) || {};
    w.innerHTML = '<div class="ki"><div class="ki-kepala">' + ikon('file-text') + '<h3>Template Lembar Profil (Google Docs)</h3></div><div data-tpl>' + MR.htmlPemuat('Memeriksa template…') + '</div></div>' +
      '<div class="ki" style="margin-top:16px"><div class="ki-kepala">' + ikon('image') + '<h3>Logo di kop PDF</h3></div><p class="redup">' + (aset.logoDokumen ? 'Memakai ' + e(aset.logoDokumen.nama) + '.' : 'Belum ada; logo brand dikirim otomatis saat Operational masuk.') + '</p>' +
      (op ? '<button type="button" class="btn kecil" style="margin-top:10px" data-s="logoDok">' + ikon('upload', 'kecil') + 'Ganti logo dokumen</button>' : '') + '</div>' +
      '<div class="ki" style="margin-top:16px"><div class="ki-kepala">' + ikon('file-spreadsheet') + '<h3>Template SISKOPATUH</h3></div>' +
      '<p class="redup">' + (aset.siskopatuh ? 'Terpasang: <b>' + e(aset.siskopatuh.nama) + '</b> (' + e(aset.siskopatuh.waktu) + '). Pemetaan kolom tersimpan: ' + Object.keys(peta).length + ' kolom.' : 'Belum ada. Unggah template unggahan SISKOPATUH (.xlsx atau .xlsm). Kolom dikenali otomatis dan bisa diatur saat membuat manifest.') + '</p>' +
      (op ? '<div class="baris bungkus" style="margin-top:10px"><button type="button" class="btn kecil primer" data-s="sisko">' + ikon('upload', 'kecil') + (aset.siskopatuh ? 'Ganti template' : 'Unggah template') + '</button>' + (Object.keys(peta).length ? '<button type="button" class="btn kecil hantu" data-s="resetPeta">Atur ulang pemetaan</button>' : '') + '</div>' : '') + '</div>';
    var tpl = w.querySelector('[data-tpl]');
    API.Q('dokumen.template', {}, { umur: 60000 }).then(function (d) {
      if (!tpl.isConnected) return;
      var per = { gambar: [], teks: [], blok: [], kolom: [] }; d.placeholder.forEach(function (p) { (per[p.jenis] || (per[p.jenis] = [])).push(p.literal); });
      tpl.innerHTML = '<dl class="bi-dua"><dt>Nama</dt><dd>' + e(d.nama) + '</dd><dt>Versi</dt><dd>' + e(d.versi) + '</dd><dt>Placeholder</dt><dd>' + d.placeholder.length + ' ditemukan</dd></dl>' +
        (d.tidakDikenal.length ? '<div class="pemberitahuan" style="margin-top:10px">' + ikon('info') + '<div>Placeholder tidak dikenal (akan dikosongkan): ' + d.tidakDikenal.map(e).join(', ') + '</div></div>' : '') +
        '<details style="margin-top:10px"><summary style="cursor:pointer;font-weight:700">Lihat placeholder</summary><p class="teks-kecil angka" style="margin-top:8px;line-height:1.8">' + d.placeholder.map(function (p) { return '<span class="chip isi" style="margin:2px">' + e(p.literal) + '</span>'; }).join('') + '</p></details>' +
        '<p class="teks-kecil redup" style="margin-top:10px">Ubah kop, kaki halaman, warna, atau susunan langsung di Google Docs (akun kantor). Pengubah: |kapital, |kecil, |judul, |bawaan:teks, |tanggal:dd/MM/yyyy. Baris berulang: {{#KELUARGA}} dan {{#RIWAYAT}}.</p>' +
        '<div class="baris bungkus" style="margin-top:10px"><a class="btn kecil" target="_blank" rel="noopener" href="' + e(d.url) + '">' + ikon('external-link', 'kecil') + 'Buka template di Google Docs</a>' + (op ? '<button type="button" class="btn kecil hantu" data-s="tplBaru">Buat ulang template bawaan</button>' : '') + '</div>';
    }).catch(function (er) { if (tpl.isConnected) tpl.innerHTML = '<p class="redup">' + e(er.message) + '</p>'; });
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-s]'); if (!b) return;
      var s = b.dataset.s;
      if (s === 'logoDok') U.pilihBerkas({ accept: 'image/png,image/jpeg' }).then(function (f) {
        if (!f) return;
        MR.UI.kerja(b, function () { return U.base64(f).then(function (d) { return API.panggil('aset.unggah', { jenis: 'logoDokumen', mime: f.type, data: d, nama: f.name }); }); }).then(function () { return Data.sinkron({ diam: true }); }).then(function () { MR.UI.toast('Logo dokumen disimpan.', 'ok'); MR.Router.muatUlang(); }).catch(function () { });
      });
      if (s === 'sisko') U.pilihBerkas({ accept: '.xlsx,.xlsm' }).then(function (f) {
        if (!f) return;
        var mime = /\.xlsm$/i.test(f.name) ? 'application/vnd.ms-excel.sheet.macroEnabled.12' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
        MR.UI.kerja(b, function () { return U.base64(f).then(function (d) { return API.panggil('aset.unggah', { jenis: 'siskopatuh', mime: mime, data: d, nama: f.name }); }); }).then(function () { return Data.sinkron({ diam: true }); }).then(function () { MR.UI.toast('Template SISKOPATUH disimpan.', 'ok'); MR.Router.muatUlang(); }).catch(function () { });
      });
      if (s === 'resetPeta') simpanPengaturan(b, { petaSiskopatuh: {} }, null, 'Pemetaan kolom diatur ulang.').then(function () { MR.Router.muatUlang(); }).catch(function () { });
      if (s === 'tplBaru') MR.UI.konfirmasi({ judul: 'Buat ulang template bawaan?', pesan: 'Template baru dibuat dari desain bawaan. Template lama tidak dihapus dan tetap ada di folder Template.', ok: 'Buat ulang' }).then(function (ya) {
        if (ya) MR.UI.kerja(b, function () { return API.panggil('dokumen.templateBaru', {}, { batas: 120000 }); }).then(function () { API.lupakan('dokumen.template'); MR.UI.toast('Template baru dibuat.', 'ok'); MR.Router.muatUlang(); }).catch(function () { });
      });
    };
  }

  /* ---------------- pesan & ulang tahun ---------------- */
  function pesan(w) {
    w.innerHTML = '<div class="ki">' + U.form([
      { bagian: 'WhatsApp', ikon: 'message-circle' },
      { k: 'sapaanWa', label: 'Sapaan pembuka pesan', jenis: 'area', baris: 3, bantu: 'Variabel: {sapaan} (Bapak/Ibu), {nama}.' },
      { k: 'ucapanUltah', label: 'Ucapan ulang tahun', jenis: 'area', baris: 8, bantu: 'Variabel: {sapaan}, {nama}, {usia}.' },
      { bagian: 'Ringkasan email harian', ikon: 'mail' },
      { k: 'emailUltahAktif', label: 'Kirim ringkasan', jenis: 'saklar', teks: 'Setiap hari pukul 06.00 WIB', lebar: 'l3' },
      { k: 'emailKantor', label: 'Email penerima', jenis: 'email', lebar: 'l3' }],
      { sapaanWa: Data.pengaturan('sapaanWa'), ucapanUltah: Data.pengaturan('ucapanUltah'), emailUltahAktif: Data.pengaturan('emailUltahAktif'), emailKantor: Data.pengaturan('emailKantor') }) +
      '<div class="baris bungkus" style="margin-top:14px"><button type="button" class="btn primer" data-s="simpan">' + ikon('save') + 'Simpan</button><button type="button" class="btn" data-s="uji">' + ikon('mail') + 'Kirim email uji</button></div></div>';
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-s]'); if (!b) return;
      var f = w.querySelector('form');
      if (b.dataset.s === 'simpan') { var d = U.bacaForm(f); if (d.emailUltahAktif === 'YA' && !d.emailKantor) { MR.UI.tandaiGalat(f, { emailKantor: 'Isi email penerima.' }); return; } simpanPengaturan(b, d, f).catch(function () { }); }
      if (b.dataset.s === 'uji') MR.UI.kerja(b, function () { return API.panggil('ultah.uji', {}); }).then(function (r) { MR.UI.toast('Email uji dikirim ke ' + r.ke + ' (' + r.jumlah + ' ulang tahun dalam 7 hari).', 'ok'); }).catch(function () { });
    };
  }

  /* ---------------- WhatsApp otomatis (Fonnte, opsional) ---------------- */
  function whatsapp(w) {
    w.innerHTML = '<p class="redup" style="margin-bottom:14px">Bawaan aplikasi: tombol WhatsApp membuka pesan siap kirim, lalu dikirim manual. Bila token Fonnte diisi dan diaktifkan, pesan bisa diantrekan dan terkirim otomatis dalam ±1 menit. Token disimpan di Script Properties, tidak pernah tampil utuh.</p><div class="ki" data-wa>' + MR.htmlPemuat('Memeriksa…') + '</div>';
    var box = w.querySelector('[data-wa]');
    API.panggil('rahasia.status', {}, { diam: true }).then(function (st) {
      var tk = st.filter(function (x) { return x.kunci === 'FONNTE_TOKEN'; })[0] || {};
      box.innerHTML = '<dl class="bi-dua"><dt>Token Fonnte</dt><dd>' + (tk.ada ? '<span class="angka">' + e(tk.tersamar) + '</span>' : '<span class="redup">Belum diisi</span>') + '</dd></dl>' +
        U.form([{ k: 'token', label: tk.ada ? 'Ganti token' : 'Isi token', jenis: 'sandi', ph: 'Tempel token dari dashboard Fonnte', bantu: 'Kosongkan bila tidak ingin mengubah.' },
          { k: 'waAktif', label: 'Pengiriman otomatis', jenis: 'saklar', teks: 'Aktifkan antrean WhatsApp lewat Fonnte', nilai: Data.pengaturan('waAktif') }, { k: 'uji', label: 'Nomor untuk uji', jenis: 'hp', ph: '0812…' }]) +
        '<div class="baris bungkus" style="margin-top:14px"><button type="button" class="btn primer" data-s="simpan">' + ikon('save') + 'Simpan</button><button type="button" class="btn" data-s="uji">Kirim pesan uji</button>' + (tk.ada ? '<button type="button" class="btn bahaya" data-s="hapus">Hapus token</button>' : '') + '</div>';
    }).catch(function (er) { box.innerHTML = '<p class="redup">' + e(er.message) + '</p>'; });
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-s]'); if (!b) return;
      var f = w.querySelector('form'), d = f ? U.bacaForm(f) : {};
      if (b.dataset.s === 'simpan') MR.UI.kerja(b, function () {
        return (d.token ? API.panggil('rahasia.simpan', { kunci: 'FONNTE_TOKEN', nilai: d.token }) : Promise.resolve()).then(function () { return T('pengaturan.simpan', { data: { waAktif: d.waAktif === 'YA' ? 'YA' : 'TIDAK' } }); });
      }, { form: f }).then(function () { MR.UI.toast('Pengaturan WhatsApp disimpan.', 'ok'); MR.Router.muatUlang(); }).catch(function () { });
      if (b.dataset.s === 'uji') { if (!B.hpValid(d.uji)) { MR.UI.tandaiGalat(f, { uji: 'Isi nomor HP yang sah.' }); return; } MR.UI.kerja(b, function () { return API.panggil('wa.uji', { hp: d.uji }); }).then(function () { MR.UI.toast('Pesan uji terkirim.', 'ok'); }).catch(function () { }); }
      if (b.dataset.s === 'hapus') MR.UI.konfirmasi({ judul: 'Hapus token Fonnte?', pesan: 'Pengiriman otomatis berhenti. Tombol WhatsApp biasa tetap berfungsi.', ok: 'Hapus', bahaya: true }).then(function (ya) {
        if (ya) MR.UI.kerja(b, function () { return T('pengaturan.simpan', { data: { waAktif: 'TIDAK' } }).then(function () { return API.panggil('rahasia.simpan', { kunci: 'FONNTE_TOKEN', nilai: '__HAPUS__' }); }); }).then(function () { MR.Router.muatUlang(); }).catch(function () { });
      });
    };
  }

  function rilis(w) {
    w.innerHTML = '<p class="redup" style="margin-bottom:14px">Aturan berikut dipakai pada rilis berikutnya. Kantor dapat menyiapkan nilainya; isian aktif saat modulnya dirilis.</p>' +
      [['Syarat aktivasi tambahan', 'Rilis 4', 'Bawaan: NIK, nomor HP, rekening tabungan umrah BSI.'], ['Biaya pendaftaran Travelpreneur', 'Rilis 4', 'Belum ditetapkan kantor.'], ['Target bulanan Relationship Manager', 'Rilis 4', 'Belum ditetapkan kantor.'],
        ['Nilai poin & interval tabungan', 'Rilis 5', 'Hadir majelis, menabung, referal, repeat order.'], ['Titik lokasi & radius absensi', 'Rilis 5', 'Radius awal 100 meter.']].map(function (x) {
        return '<div class="arsip-baris"><span class="tanda-ada tidak">' + ikon('hourglass', 'kecil') + '</span><div class="tumbuh"><b>' + e(x[0]) + '</b><br><small class="redup">' + e(x[2]) + '</small></div><span class="chip redup">' + e(x[1]) + '</span></div>';
      }).join('');
  }
  function perangkat(w) {
    var n = {}; Object.keys(Data.KUNCI).forEach(function (t) { n[t] = DB.t[t].size; });
    w.innerHTML = '<p class="redup" style="margin-bottom:14px">Data disalin ke perangkat ini agar daftar dan pencarian tampil seketika. Data diperbarui otomatis saat aplikasi dibuka dan dihapus saat Anda keluar.</p>' +
      '<div class="ki"><dl class="bi-dua"><dt>Jamaah</dt><dd>' + n.Profil.toLocaleString('id-ID') + '</dd><dt>Grup</dt><dd>' + n.Grup + '</dd><dt>Keikutsertaan</dt><dd>' + n.Peserta.toLocaleString('id-ID') + '</dd><dt>Hubungan keluarga</dt><dd>' + n.Hubungan + '</dd><dt>Temuan</dt><dd>' + n.PerluDicek + '</dd>' +
      '<dt>Sinkron terakhir</dt><dd>' + (DB.waktuSinkron ? e(U.waktu(new Date(DB.waktuSinkron + 7 * 3600e3).toISOString().replace('T', ' ').slice(0, 16))) : '—') + '</dd><dt>Versi aplikasi</dt><dd>' + e(App.versi) + '</dd></dl>' +
      '<div class="baris bungkus" style="margin-top:14px"><button type="button" class="btn" data-s="muat">' + ikon('refresh-cw') + 'Muat ulang semua data</button><button type="button" class="btn bahaya" data-s="keluar">' + ikon('log-out') + 'Keluar & hapus data perangkat</button></div></div>';
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-s]'); if (!b) return;
      if (b.dataset.s === 'muat') MR.UI.kerja(b, function () { return Data.sinkron({ penuh: true, diam: false }); }).then(function () { MR.UI.toast('Data dimuat ulang.', 'ok'); MR.Router.muatUlang(); App.saatData(); }).catch(function () { });
      if (b.dataset.s === 'keluar') App.keluar();
    };
  }
})(window, document);
