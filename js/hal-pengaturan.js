/* =====================================================================
 * hal-pengaturan.js — Pengaturan: akun, pengguna, umum, daftar pilihan,
 * tampilan (5.16), dokumen & template, pesan & ulang tahun, WhatsApp, perangkat
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;
  var OP = ['OPERATIONAL'], SEMUA = ['OPERATIONAL', 'RM', 'DIREKTUR'];
  var BAGIAN = [
    ['akun', 'Akun saya', 'user', SEMUA], ['pengguna', 'Pengguna & peran', 'users', OP], ['keamanan', 'Login & keamanan', 'lock', OP], ['umum', 'Umum', 'settings', OP], ['beranda', 'Beranda & kalender', 'house', OP], ['pilihan', 'Daftar pilihan', 'list', OP],
    ['tampilan', 'Tampilan', 'palette', OP], ['peran', 'Aturan peran', 'shield', SEMUA], ['berkasgrup', 'Berkas grup', 'file-spreadsheet', OP], ['dokumen', 'Dokumen & template', 'file-text', ['OPERATIONAL', 'DIREKTUR']], ['pesan', 'Pesan & ulang tahun', 'message-circle', OP],
    ['whatsapp', 'WhatsApp otomatis', 'phone', OP], ['ultahwa', 'Ulang Tahun otomatis', 'cake', OP], ['keanggotaan', 'Keanggotaan', 'badge-check', OP], ['kartu', 'Kartu Anggota', 'id-card', OP], ['magiclink', 'Magic Link & NFC', 'nfc', OP], ['targetrm', 'Follow up & target RM', 'target', OP],
    ['poin', 'Poin loyalitas', 'award', OP], ['klaim', 'Klaim poin', 'gift', OP], ['majelis', 'Majelis & absensi', 'map-pin', OP], ['portal', 'Portal & formulir', 'globe', OP], ['media', 'Portal & Media', 'images', OP], ['monitor', 'Peringatan Monitoring', 'bell', OP], ['perangkat', 'Data di perangkat', 'download', SEMUA]
  ];
  function boleh(b) { return b[3].indexOf(Sesi.peran()) > -1; }
  function simpanPengaturan(btn, data, form, pesan) {
    return MR.UI.kerja(btn, function () { return T('pengaturan.simpan', { data: data }); }, { form: form }).then(function (r) { MR.UI.toast(pesan || 'Pengaturan disimpan.', 'ok'); return r; });
  }

  W.PengaturanUmum = { simpan: simpanPengaturan, poin: function (w) { poin(w); } };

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
    var b = BAGIAN.filter(function (x) { return x[0] === id; })[0]; if (!b) return; if (!boleh(b)) { b = BAGIAN.filter(boleh)[0]; id = b[0]; }      /* alamat diketik langsung untuk bagian di luar perannya */
    w.innerHTML = '<a class="btn kecil kembali-hp" href="#/pengaturan" style="margin-bottom:12px">' + ikon('arrow-left') + 'Pengaturan</a><h1 style="margin-bottom:6px">' + e(b[1]) + '</h1><div data-bagian></div>';
    var isi = w.querySelector('[data-bagian]');
    ({ akun: akun, pengguna: pengguna, umum: umum, beranda: beranda, pilihan: pilihan, tampilan: tampilan, peran: peran, berkasgrup: berkasGrup, dokumen: dokumen, pesan: pesan, whatsapp: whatsapp, keanggotaan: keanggotaan, targetrm: targetRm, poin: poin, majelis: majelis, portal: portal, perangkat: perangkat,
      keamanan: Atur.keamanan, kartu: Atur.kartu, ultahwa: Atur.ultahWa, magiclink: Atur.magicLink, klaim: Atur.klaim, monitor: Atur.monitor, media: Atur.media })[id](isi, ctx);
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
    w.innerHTML = '<div class="baris renggang bungkus" style="margin-bottom:14px"><p class="redup">Password awal dibuat di sini dan wajib diganti saat pertama kali masuk. Email Google dipakai bila login Google dinyalakan di <a class="tautan" href="#/pengaturan/keamanan">Login & keamanan</a>.</p><button type="button" class="btn primer" data-s="baru">' + ikon('user-plus') + 'Tambah pengguna</button></div>' +
      '<div class="ki" style="padding:4px 18px"><div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Nama</th><th>Username</th><th>Email Google</th><th>Peran</th><th>Status</th><th>Terakhir masuk</th><th></th></tr></thead><tbody>' + list.map(function (u) {
        return '<tr><td class="utama-m" data-l="Nama"><b>' + e(u.nama) + '</b></td><td data-l="Username">' + e(u.username) + '</td><td data-l="Email Google" class="putus">' + (u.email ? e(u.email) : '<span class="redup">—</span>') + '</td><td data-l="Peran">' + e(U.namaPeran(u.peran)) + '</td><td data-l="Status">' + (u.aktif === 'YA' ? (u.wajibGanti === 'YA' ? '<span class="status cek">Belum ganti password</span>' : '<span class="status lengkap">Aktif</span>') : '<span class="status netral">Nonaktif</span>') + '</td>' +
          '<td data-l="Terakhir masuk">' + e(U.waktu(u.terakhirMasuk)) + '</td><td data-l=""><button type="button" class="btn kecil ikon" data-s="menu" data-u="' + e(u.username) + '" aria-label="Tindakan">' + ikon('ellipsis', 'kecil') + '</button></td></tr>';
      }).join('') + '</tbody></table></div></div>';
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-s]'); if (!b) return;
      if (b.dataset.s === 'baru') return formPengguna(null);
      if (b.dataset.s === 'menu') {
        var u = DB.t.Pengguna.get(b.dataset.u);
        U.menuTarik(b, [
          { label: 'Ubah nama, email & peran', ikon: 'pencil', fn: function () { formPengguna(u); } },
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
      { k: 'email', label: 'Email Google (opsional)', jenis: 'email', ph: 'nama@gmail.com', bantu: 'Untuk masuk dengan akun Google. Isi alamat Gmail atau Google Workspace milik orangnya.' },
      { k: 'peran', label: 'Peran', jenis: 'pilih', opsi: [['OPERATIONAL', 'Operational'], ['RM', 'Relationship Manager'], ['DIREKTUR', 'Direktur'], ['PANITIA', 'Panitia (hanya Meja Resepsionis)']], kosong: false, wajib: true }], u || { peran: 'OPERATIONAL' }),
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>Simpan</button>' });
    var f = m.el.querySelector('form');
    m.el.querySelector('[data-ok]').onclick = function () {
      var d = U.bacaForm(f); if (u) d.username = u.username; else d.baru = true;
      d.username = String(d.username || '').toLowerCase(); d.aktif = u ? u.aktif === 'YA' : true;
      var gal = {}; if (!/^[a-z0-9._]{3,24}$/.test(d.username)) gal.username = 'Format username tidak sah.'; if (!d.nama) gal.nama = 'Nama wajib diisi.'; d.email = String(d.email || '').trim().toLowerCase(); if (d.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.email)) gal.email = 'Alamat email tidak sah.';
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

  /* ---------------- beranda & kalender Hijriah ---------------- */
  function beranda(w) {
    var batas = Data.batasTugas(), ubahan = Object.assign({}, Data.pengaturanJson('hijriah', {})), hari = B.hariIni(), tambahan = [];
    function gambar() {
      var semua = B.daftarHijri(ubahan), kini = 0, akhir = semua[semua.length - 1]; semua.forEach(function (x, i) { if (x.mulai <= hari) kini = i; });
      var list = semua.slice(kini).concat(tambahan.map(function (k) { return { kunci: k, mulai: '', bawaan: '' }; })), h = B.hijriah(hari, ubahan);
      w.innerHTML = '<p class="redup" style="margin-bottom:14px">Mengatur kapan tugas muncul di Beranda Operational dan tanggal Hijriah di salam pembuka.</p>' +
        '<div class="ki"><div class="ki-kepala">' + ikon('list-checks') + '<h3>Tugas hari ini</h3></div>' + U.form([
          { k: 'paspor', label: 'Paspor bermasalah (hari sebelum berangkat)', jenis: 'angka', nilai: batas.paspor, lebar: 'l3', bantu: 'Muncul bila keberangkatan tinggal sekian hari atau kurang.' },
          { k: 'kurang', label: 'Data belum lengkap (hari sebelum berangkat)', jenis: 'angka', nilai: batas.kurang, lebar: 'l3', bantu: 'Muncul bila keberangkatan tinggal sekian hari atau kurang.' }
        ]).replace('<form class="form"', '<form class="form rata" data-batas') + '<button type="button" class="btn primer" style="margin-top:14px" data-s="batas">' + ikon('save') + 'Simpan</button></div>' +
        '<div class="ki" style="margin-top:14px"><div class="ki-kepala">' + ikon('calendar') + '<h3>Kalender Hijriah</h3></div>' +
        '<p class="pemberitahuan" style="margin-bottom:14px">' + ikon('info') + '<span>Hari ini <b>' + (h || 'belum ada di tabel') + '</b>. Sumber: Kalender Hijriah Indonesia terbitan Kemenag, terisi sampai awal ' + e(B.namaBulanHijri(akhir.kunci)) + '.</span></p>' +
        '<p class="redup" style="margin-bottom:12px">Ganti tanggalnya hanya bila hasil sidang isbat berbeda. Bila Kemenag menerbitkan kalender tahun berikutnya, tambahkan bulannya di sini.</p>' +
        U.form(list.map(function (x) {
          var ubah = x.bawaan && x.mulai !== x.bawaan, isbat = [9, 10, 12].indexOf(+x.kunci.slice(5)) > -1 && x.mulai > hari;
          return { k: x.kunci, label: '1 ' + B.namaBulanHijri(x.kunci), jenis: 'tanggal', nilai: x.mulai, lebar: 'l2', bantu: ubah ? 'Diganti admin. Tabel Kemenag: ' + B.fmtTanggal(x.bawaan) : !x.bawaan ? 'Diisi admin' : isbat ? 'Menunggu sidang isbat' : 'Tabel Kemenag' };
        })).replace('<form class="form"', '<form class="form rata" data-hijri') +
        '<div class="baris bungkus" style="margin-top:14px"><button type="button" class="btn primer" data-s="hijri">' + ikon('save') + 'Simpan kalender</button><button type="button" class="btn" data-s="tambah">' + ikon('plus') + 'Tambah bulan</button>' +
        (Object.keys(ubahan).length ? '<button type="button" class="btn" data-s="pulih">' + ikon('history') + 'Kembali ke tabel Kemenag</button>' : '') + '</div></div>';
    }
    /* hanya yang berbeda dari tabel Kemenag yang disimpan; bulan lampau yang pernah diganti tetap dipertahankan */
    function baca() {
      var d = U.bacaForm(w.querySelector('[data-hijri]')), u = Object.assign({}, ubahan), bawaan = {};
      B.daftarHijri({}).forEach(function (x) { bawaan[x.kunci] = x.mulai; });
      Object.keys(d).forEach(function (k) { if ((!d[k] && !bawaan[k]) || d[k] === bawaan[k]) delete u[k]; else u[k] = d[k]; });
      return u;
    }
    gambar();
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-s]'); if (!b) return; var a = b.dataset.s, f, d, g;
      if (a === 'batas') {
        f = w.querySelector('[data-batas]'); d = U.bacaForm(f); g = {};
        ['paspor', 'kurang'].forEach(function (k) { if (!/^\d+$/.test(d[k]) || +d[k] < 1 || +d[k] > 365) g[k] = 'Isi angka 1 sampai 365.'; });
        if (Object.keys(g).length) { MR.UI.tandaiGalat(f, g); return; }
        simpanPengaturan(b, { beranda: { paspor: +d.paspor, kurang: +d.kurang } }, f, 'Batas tugas disimpan.').then(function () { batas = Data.batasTugas(); }).catch(function () { });
      } else if (a === 'hijri') {
        f = w.querySelector('[data-hijri]'); d = baca(); g = B.cekHijri(d);
        if (g) { var t = {}; t[g.kunci] = g.pesan; if (f.querySelector('[data-k="' + g.kunci + '"]')) MR.UI.tandaiGalat(f, t); else MR.UI.toast(g.pesan, 'warn'); return; }
        simpanPengaturan(b, { hijriah: d }, null, 'Kalender Hijriah disimpan.').then(function () { ubahan = d; tambahan = []; gambar(); }).catch(function () { });
      } else if (a === 'tambah') {
        d = U.bacaForm(w.querySelector('[data-hijri]')); g = Object.keys(d).sort().pop(); tambahan.push(B.bulanHijriSesudah(g)); gambar();
        f = w.querySelector('[data-hijri]'); Object.keys(d).forEach(function (k) { if (f.elements[k]) f.elements[k].value = d[k]; }); f.elements[f.elements.length - 1].focus();
      } else if (a === 'pulih') {
        MR.UI.konfirmasi({ judul: 'Kembali ke tabel Kemenag?', pesan: 'Semua tanggal yang diganti atau ditambahkan admin dihapus.', ok: 'Kembalikan' }).then(function (ya) {
          if (ya) simpanPengaturan(b, { hijriah: {} }, null, 'Kalender kembali ke tabel Kemenag.').then(function () { ubahan = {}; tambahan = []; gambar(); }).catch(function () { });
        });
      }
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
        '<div class="fld"><label>Ukuran teks</label>' + Bar.html('ukuran-teks', 'seg', [['kecil', 'Kecil'], ['sedang', 'Sedang'], ['besar', 'Besar']].map(function (x) { return '<button type="button" data-ukuran="' + x[0] + '" class="' + (t.ukuran === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join(''), { atr: 'role="group" aria-label="Ukuran teks"' }) + '</div></div>' +
        '<div class="baris bungkus" style="margin-top:12px"><button type="button" class="btn kecil" data-s="font">' + ikon('upload', 'kecil') + (aset.font ? 'Ganti berkas font' : 'Unggah berkas font berlisensi') + '</button>' + (aset.font ? '<span class="teks-kecil redup">' + e(aset.font.nama) + '</span><button type="button" class="btn kecil hantu" data-s="hapusFont">Hapus</button>' : '') + '</div>' +
        '<p class="teks-kecil redup" style="margin-top:8px">Avenir Next Arabic adalah font berbayar. iPhone/Mac menampilkan Avenir Next bawaan; Android/Windows menampilkan Nunito Sans kecuali berkas webfont berlisensi diunggah (.woff2, maks. 1 MB).</p></div>' +
        '<div class="ki"><div class="ki-kepala">' + ikon('image') + '<h3>Identitas</h3></div><div class="grid g3">' + [['logo', 'Logo aplikasi'], ['favicon', 'Favicon (PNG)'], ['latar', 'Latar halaman masuk']].map(function (x) {
          return '<div class="slot-berkas ' + (aset[x[0]] ? '' : 'kosong') + '"><b>' + x[1] + '</b><small>' + (aset[x[0]] ? e(aset[x[0]].nama) : 'Bawaan brand') + '</small><div class="baris"><button type="button" class="btn kecil" data-s="aset" data-j="' + x[0] + '">' + ikon('upload', 'kecil') + 'Unggah</button>' + (aset[x[0]] ? '<button type="button" class="btn kecil hantu" data-s="hapusAset" data-j="' + x[0] + '">Bawaan</button>' : '') + '</div></div>';
        }).join('') + '</div><p class="teks-kecil redup" style="margin-top:10px">Nama aplikasi diatur di Pengaturan → Umum.</p></div>' +
        '<div class="ki"><div class="ki-kepala">' + ikon('layout-dashboard') + '<h3>Tata letak</h3></div><div class="form"><div class="fld l3"><label>Kepadatan</label>' + Bar.html('kepadatan', 'seg', [['lega', 'Lega'], ['rapat', 'Rapat']].map(function (x) { return '<button type="button" data-kepadatan="' + x[0] + '" class="' + (t.kepadatan === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join(''), { atr: 'role="group" aria-label="Kepadatan"' }) + '</div>' +
        '<div class="fld l3"><label>Sudut kartu: <b data-sudut-n>' + t.sudut + ' px</b></label><input type="range" min="8" max="28" step="2" value="' + t.sudut + '" data-sudut></div></div>' +
        '<div class="fld" style="margin-top:12px"><label>Urutan & tampil kartu rincian jamaah</label>' + t.urutanKartu.map(function (k, i) {
          var nm = (KARTU.filter(function (x) { return x[0] === k; })[0] || [k, k])[1], sem = t.sembunyiKartu.indexOf(k) > -1;
          return '<div class="arsip-baris" style="padding:8px 0">' + ikon('grip-vertical', 'kecil') + '<span class="tumbuh' + (sem ? ' redup' : '') + '">' + e(nm) + '</span><button type="button" class="btn kecil ikon" data-naik="' + i + '" aria-label="Naikkan"' + (i ? '' : ' disabled') + '>' + ikon('chevron-up', 'kecil') + '</button><button type="button" class="btn kecil ikon" data-turun="' + i + '" aria-label="Turunkan"' + (i < t.urutanKartu.length - 1 ? '' : ' disabled') + '>' + ikon('chevron-down', 'kecil') + '</button><button type="button" class="btn kecil ikon" data-mata="' + k + '" aria-label="' + (sem ? 'Tampilkan' : 'Sembunyikan') + '">' + ikon(sem ? 'eye-off' : 'eye', 'kecil') + '</button></div>';
        }).join('') + '</div>' +
        '<div class="fld" style="margin-top:12px"><label>Menu yang ditampilkan</label><div class="cek-pil">' + App.MENU.reduce(function (a, g) { return a.concat(g.item); }, []).filter(function (x) { return x[0] !== 'pengaturan' && x[0] !== 'beranda'; }).map(function (x) {
          return '<label><input type="checkbox" data-menu-tampil="' + x[0] + '"' + (t.sembunyiMenu.indexOf(x[0]) < 0 ? ' checked' : '') + '>' + e(x[1]) + '</label>';
        }).join('') + '</div></div></div>' +
        '<div class="ki"><div class="ki-kepala">' + ikon('file-text') + '<h3>Dokumen & pesan</h3></div><div class="baris bungkus"><a class="btn kecil" href="#/pengaturan/dokumen">Kop & kaki PDF (template)</a><a class="btn kecil" href="#/pengaturan/pesan">Teks ucapan & sapaan WhatsApp</a><a class="btn kecil" href="#/pengaturan/keanggotaan">Desain ID Card</a></div></div></div>' +
        '<div><div class="ki" style="position:sticky;top:calc(var(--tinggi-atas) + 10px)"><div class="ki-kepala">' + ikon('eye') + '<h3>Pratinjau langsung</h3></div>' +
        '<div data-pratinjau style="border-radius:16px;padding:12px;background:' + e(t.latar) + ';border:1px solid #E5E5E5;font-family:' + e(Tema.HURUF[t.huruf] ? Tema.HURUF[t.huruf].css : '') + '">' +
        '<div style="background:#fff;border-radius:' + t.sudut + 'px;padding:12px;margin-bottom:10px;border:1px solid #E5E5E5"><b style="color:' + e(t.teks) + '">Tugas Saya</b><div style="margin-top:8px;padding:10px;border-radius:' + Math.max(6, t.sudut - 4) + 'px;background:' + e(Tema.teksDiAtas(t.aksen) === '#282828' ? mix(t.aksen) : t.aksen) + ';color:' + e(t.teks) + ';font-size:12px">Jamaah Contoh · Follow up</div></div>' +
        '<div style="border-radius:' + t.sudut + 'px;padding:12px;background:linear-gradient(180deg,' + e(t.gradasi) + ',#fff);border:1px solid #E5E5E5"><b style="color:' + e(t.teks) + ';font-size:16px">Jamaah Contoh</b><div style="margin-top:10px"><span style="display:inline-block;padding:8px 16px;border-radius:999px;background:' + e(t.aksen) + ';color:' + Tema.teksDiAtas(t.aksen) + ';font-weight:700;font-size:12px">Tombol utama</span> <span class="status lengkap" style="background:#DCFCE7;color:#166534">Lengkap</span></div></div></div>' +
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
  /* ---------------- aturan peran (hanya dibaca) ---------------- */
  var ATURAN_PERAN = [
    ['Data Jamaah', 'Lihat semua, tambah, ubah', 'Lihat Alumni & Taklim saja', 'Lihat semua'],
    ['Hapus jamaah permanen', 'Ya, dengan konfirmasi', '—', '—'],
    ['Nomor HP jamaah', 'Isi & ubah', 'Isi & ubah', 'Lihat'],
    ['Grup Keberangkatan', 'Buat, ubah, arsipkan, hapus', 'Tidak ada akses', 'Lihat'],
    ['Peserta grup', 'Tambah, ubah, keluarkan', '—', 'Lihat'],
    ['Berkas & arsip dokumen', 'Unggah & tandai', '—', 'Lihat'],
    ['Cocokkan Kontak', 'Nomor HP & foto', 'Nomor HP saja', '—'],
    ['Perlu Dicek', 'Selesaikan temuan', '—', 'Lihat'],
    ['Impor Data', 'Ya', '—', '—'],
    ['Follow Up', 'Ya, tugas tambahan tanpa target', 'Ya, dengan target bulanan', 'Lihat & laporan'],
    ['Hapus catatan follow up', 'Ya', '—', '—'],
    ['Cold Prospek', 'Tambah, impor, konversi, hapus', 'Tambah, impor, konversi', '—'],
    ['Keanggotaan Shahib', 'Aktifkan & verifikasi', 'Ajukan aktivasi', 'Lihat'],
    ['Setoran', 'Catat, ubah, batalkan', '—', 'Lihat'],
    ['Majelis & absensi', 'Kelola agenda & kehadiran', '—', 'Lihat'],
    ['Poin loyalitas', 'Hitung ulang', '—', 'Lihat'],
    ['Kinerja Tim & Ringkasan', 'Ya', '—', 'Ya'],
    ['Log Aktivitas', 'Ya', '—', 'Ya'],
    ['Dokumen PDF ber-QR', 'Buat', '—', 'Buat'],
    ['Pengaturan aplikasi', 'Ubah semua', 'Akun sendiri', 'Akun sendiri & dokumen'],
    ['Pengguna & peran', 'Kelola', '—', '—']
  ];
  function peran(w) {
    w.innerHTML = '<p class="redup" style="margin-bottom:14px">Hak akses tiap peran sudah ditetapkan dan diperiksa ulang di server, jadi tidak bisa diubah dari layar ini. Peran pengguna diatur di <a class="tautan" href="#/pengaturan/pengguna">Pengguna &amp; peran</a>.</p>' +
      '<div class="ki" style="padding:4px 18px"><div class="tabel-wadah"><table class="tabel responsif tabel-peran"><thead><tr><th>Bagian</th><th>Operational</th><th>Relationship Manager</th><th>Direktur</th></tr></thead><tbody>' +
      ATURAN_PERAN.map(function (r) {
        return '<tr><td class="utama-m" data-l="Bagian"><b>' + e(r[0]) + '</b></td>' +
          ['Operational', 'Relationship Manager', 'Direktur'].map(function (p, i) {
            var v = r[i + 1];
            return '<td data-l="' + e(p) + '">' + (v === '—' ? '<span class="redup">—</span>' : e(v)) + '</td>';
          }).join('') + '</tr>';
      }).join('') + '</tbody></table></div></div>' +
      '<div class="ki" style="margin-top:16px"><div class="ki-kepala">' + ikon('info') + '<h3>Catatan</h3></div>' +
      '<ul class="daftar-titik"><li><b>Anggota</b> hanya masuk lewat Portal Anggota di HP masing-masing: melihat kartu, poin, dan riwayatnya sendiri.</li>' +
      '<li><b>Panitia</b> hanya membuka Meja Resepsionis. Agenda mana yang bisa dibuka dan apakah nomor HP disamarkan diatur di <a class="tautan" href="#/pengaturan/majelis">Majelis &amp; absensi</a>.</li>' +
      '<li>Halaman Absensi dan Formulir Travelpreneur terbuka tanpa akun, tetapi hanya bisa mengirim data, tidak membacanya.</li>' +
      '<li>Setiap penghapusan permanen tercatat di <a class="tautan" href="#/log">Log Aktivitas</a> beserta isi datanya.</li></ul></div>';
  }

  /* ---------------- kartu berkas Grup Keberangkatan ---------------- */
  function berkasGrup(w) {
    var set = Data.pengaturanJson('berkasGrup', {}) || {}, isian = Manifest.isianWajib();
    var daftar = Object.keys(Manifest.JENIS).map(function (j) { return [j, Manifest.JENIS[j]]; });
    daftar.push(['siskopatuh', { nama: 'SISKOPATUH', ket: 'Diisi ke template resmi kantor (.xlsx/.xlsm) sesuai pemetaan kolom.', wajib: Manifest.JENIS.general.wajib }]);
    w.innerHTML = '<p class="redup" style="margin-bottom:14px">Kartu yang tampil di tab <b>Manifest</b> tiap grup. Matikan kartu yang tidak dipakai kantor, ubah judul dan keterangannya, serta pilih isian mana yang dihitung wajib untuk status "Lengkap".</p>' +
      daftar.map(function (x) {
        var j = x[0], def = x[1], a = set[j] || {}, aktif = a.aktif !== false;
        var wajib = Array.isArray(a.wajib) && a.wajib.length ? a.wajib : (def.wajib || []);
        return '<div class="ki kartu-atur' + (aktif ? '' : ' mati') + '" data-kartu="' + e(j) + '" style="margin-bottom:14px">' +
          '<div class="baris renggang bungkus"><label class="baris" style="gap:10px"><span class="saklar"><input type="checkbox" data-k="aktif"' + (aktif ? ' checked' : '') + '><i></i></span><b>' + e(def.nama) + '</b></label>' +
          '<small class="redup">' + (j === 'siskopatuh' ? 'Memakai isian General' : 'Kode ' + e(j)) + '</small></div>' +
          '<div class="form" style="margin-top:12px"><div class="fld l3"><label>Judul kartu</label><input class="inp" data-k="judul" maxlength="40" value="' + e(a.judul || def.nama) + '"></div>' +
          '<div class="fld l3"><label>Keterangan</label><input class="inp" data-k="ket" maxlength="160" value="' + e(a.ket === undefined ? def.ket : a.ket) + '"></div></div>' +
          (j === 'siskopatuh' ? '' : '<details class="atur-isian" style="margin-top:10px"><summary><span>' + wajib.length + ' isian dihitung wajib</span><small class="redup">' +
            e(wajib.slice(0, 4).map(function (k) { return (isian.filter(function (i) { return i[0] === k; })[0] || [k, k])[1]; }).join(', ') + (wajib.length > 4 ? ', …' : '')) + '</small></summary>' +
            '<div class="baris bungkus pilih-isian" style="margin-top:8px">' +
            isian.map(function (i) { return '<label class="chip-pilih' + (wajib.indexOf(i[0]) > -1 ? ' aktif' : '') + '"><input type="checkbox" data-wajib="' + e(i[0]) + '"' + (wajib.indexOf(i[0]) > -1 ? ' checked' : '') + '><span>' + e(i[1]) + '</span></label>'; }).join('') +
            '</div></details>') + '</div>';
      }).join('') +
      '<div class="baris bungkus" style="margin-top:4px"><button type="button" class="btn primer" data-s="simpan">' + ikon('save') + 'Simpan</button>' +
      '<button type="button" class="btn hantu" data-s="bawaan">Kembalikan ke bawaan</button></div>';
    w.addEventListener('change', function (ev) {
      var c = ev.target.closest('[data-k=aktif]'); if (c) c.closest('.kartu-atur').classList.toggle('mati', !c.checked);
      var p = ev.target.closest('.chip-pilih'); if (p) p.classList.toggle('aktif', p.querySelector('input').checked);
    });
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-s]'); if (!b) return;
      if (b.dataset.s === 'bawaan') {
        MR.UI.konfirmasi({ judul: 'Kembalikan ke bawaan?', pesan: 'Semua kartu dinyalakan kembali dengan judul, keterangan, dan isian wajib bawaan.', ok: 'Kembalikan' }).then(function (ya) {
          if (ya) simpanPengaturan(b, { berkasGrup: {} }, null, 'Kartu berkas dikembalikan ke bawaan.').then(function () { MR.Router.muatUlang(); }).catch(function () { });
        });
        return;
      }
      var out = {};
      w.querySelectorAll('[data-kartu]').forEach(function (el) {
        var j = el.getAttribute('data-kartu'), def = j === 'siskopatuh' ? { nama: 'SISKOPATUH', ket: 'Diisi ke template resmi kantor (.xlsx/.xlsm) sesuai pemetaan kolom.' } : Manifest.JENIS[j];
        var o = { aktif: el.querySelector('[data-k=aktif]').checked };
        var judul = el.querySelector('[data-k=judul]').value.trim(), ket = el.querySelector('[data-k=ket]').value.trim();
        if (judul && judul !== def.nama) o.judul = judul;
        if (ket !== (def.ket || '')) o.ket = ket;
        var wajib = Array.from(el.querySelectorAll('[data-wajib]')).filter(function (c) { return c.checked; }).map(function (c) { return c.getAttribute('data-wajib'); });
        if (wajib.length && j !== 'siskopatuh' && wajib.join(',') !== (def.wajib || []).join(',')) o.wajib = wajib;
        if (!o.aktif || o.judul || o.ket !== undefined || o.wajib) out[j] = o;
      });
      simpanPengaturan(b, { berkasGrup: out }, null, 'Kartu berkas disimpan.').catch(function () { });
    };
  }

  /* ---------------- dokumen: susunan (diatur di aplikasi) + template Google Docs ---------------- */
  var DOK_JENIS = [['LEMBAR_PROFIL', 'profil', 'Lembar Profil'], ['LEMBAR_GRUP', 'grup', 'Lembar Grup'], ['LAPORAN_FU', 'followup', 'Laporan Follow Up'], ['LAPORAN_HADIR', 'kehadiran', 'Laporan Kehadiran']];
  function dokumen(w, ctx) {
    var op = Sesi.op(), aset = Data.pengaturanJson('aset', {}) || {}, peta = Data.pengaturanJson('petaSiskopatuh', {}) || {};
    var st = ctx && ctx.st ? ctx.st : {};
    st.dok = st.dok || 'LEMBAR_PROFIL';
    w.innerHTML = Bar.html('jenis-dokumen', 'seg seg-penuh', DOK_JENIS.map(function (x) {
        return '<button type="button" data-s="jenis" data-v="' + x[0] + '" class="' + (st.dok === x[0] ? 'aktif' : '') + '">' + e(x[2]) + '</button>'; }).join(''), { atr: 'role="group" aria-label="Jenis dokumen"', gaya: 'margin-bottom:14px' }) +
      '<div data-susun>' + MR.htmlPemuat('Memuat susunan dokumen…') + '</div>' +
      '<div class="ki" style="margin-top:16px"><div class="ki-kepala">' + ikon('image') + '<h3>Logo di kop PDF</h3></div><p class="redup">' + (aset.logoDokumen ? 'Memakai ' + e(aset.logoDokumen.nama) + '.' : 'Belum ada; logo brand dikirim otomatis saat Operational masuk.') + '</p>' +
      (op ? '<button type="button" class="btn kecil" style="margin-top:10px" data-s="logoDok">' + ikon('upload', 'kecil') + 'Ganti logo dokumen</button>' : '') + '</div>' +
      '<div class="ki" style="margin-top:16px"><div class="ki-kepala">' + ikon('file-spreadsheet') + '<h3>Template SISKOPATUH</h3></div>' +
      '<p class="redup">' + (aset.siskopatuh ? 'Terpasang: <b>' + e(aset.siskopatuh.nama) + '</b> (' + e(aset.siskopatuh.waktu) + '). Pemetaan kolom tersimpan: ' + Object.keys(peta).length + ' kolom.' : 'Belum ada. Unggah template unggahan SISKOPATUH (.xlsx atau .xlsm). Kolom dikenali otomatis dan bisa diatur saat membuat manifest.') + '</p>' +
      (op ? '<div class="baris bungkus" style="margin-top:10px"><button type="button" class="btn kecil primer" data-s="sisko">' + ikon('upload', 'kecil') + (aset.siskopatuh ? 'Ganti template' : 'Unggah template') + '</button>' + (Object.keys(peta).length ? '<button type="button" class="btn kecil hantu" data-s="resetPeta">Atur ulang pemetaan</button>' : '') + '</div>' : '') + '</div>';
    muatSusunan(w, st, op);
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-s]'); if (!b) return;
      var s = b.dataset.s;
      if (s === 'jenis') { st.dok = b.dataset.v; dokumen(w, ctx); return; }
      if (s === 'simpanSusun') return simpanSusunan(w, st, b);
      if (s === 'bawaanSusun') {
        return MR.UI.konfirmasi({ judul: 'Kembalikan susunan ke bawaan?', pesan: 'Semua bagian dinyalakan kembali dengan judul dan isian bawaan untuk ketiga dokumen. Template Google Docs dibuat ulang.', ok: 'Kembalikan' }).then(function (ya) {
          if (ya) simpanPengaturan(b, { dokumen: {} }, null, 'Susunan dokumen dikembalikan ke bawaan.').then(function () { API.lupakan('dokumen.template'); MR.Router.muatUlang(); }).catch(function () { });
        });
      }
      if (s === 'tplBaru') return MR.UI.konfirmasi({ judul: 'Buat ulang template?', pesan: 'Template dibuat ulang dari susunan di atas. Perubahan yang Anda ketik langsung di Google Docs akan hilang.', ok: 'Buat ulang' }).then(function (ya) {
        if (ya) MR.UI.kerja(b, function () { return API.panggil('dokumen.templateBaru', { kode: st.dok }, { batas: 120000 }); }).then(function () { API.lupakan('dokumen.template'); MR.UI.toast('Template baru dibuat.', 'ok'); dokumen(w, ctx); }).catch(function () { });
      });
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
    };
  }
  function muatSusunan(w, st, op) {
    var wadah = w.querySelector('[data-susun]'), jenis = DOK_JENIS.filter(function (x) { return x[0] === st.dok; })[0];
    API.Q('dokumen.template', { kode: st.dok }, { umur: 60000 }).then(function (d) {
      if (!wadah.isConnected) return;
      var cfg = d.konfig[jenis[1]] || {}, bidang = d.bidang[jenis[1]] || {}, r = d.rinci || {};
      var urutBidang = Object.keys(bidang);
      wadah.innerHTML = '<div class="ki" data-susunan><div class="ki-kepala">' + ikon('layout-list') + '<h3>Susunan ' + e(jenis[2]) + '</h3>' +
        '<span class="chip waktu">Versi ' + e(r.versi || 1) + '</span></div>' +
        '<p class="redup teks-kecil">Matikan bagian yang tidak dipakai, ubah judulnya, dan pilih isian yang tampil. Urutan isian mengikuti daftar di bawah.</p>' +
        '<div class="form" style="margin-top:12px"><div class="fld l3"><label>Judul dokumen</label><input class="inp" data-d="judul" maxlength="60" value="' + e(cfg.judul || '') + '"' + (op ? '' : ' disabled') + '></div>' +
        '<div class="fld l3"><label>Teks kecil di bawah judul</label><input class="inp" data-d="tagline" maxlength="60" value="' + e(cfg.tagline || '') + '"' + (op ? '' : ' disabled') + '></div></div>' +
        '<div style="margin-top:14px">' + (cfg.bagian || []).map(function (b) {
          return '<div class="ki kartu-atur' + (b.aktif ? '' : ' mati') + '" data-bagian="' + e(b.id) + '" style="margin-bottom:10px">' +
            '<div class="baris renggang bungkus"><label class="baris bagian-judul"><span class="saklar"><input type="checkbox" data-b="aktif"' + (b.aktif ? ' checked' : '') + (op ? '' : ' disabled') + '><i></i></span>' +
            '<input class="inp kecil" data-b="judul" maxlength="60" value="' + e(b.judul) + '" aria-label="Judul bagian"' + (op ? '' : ' disabled') + '></label></div>' +
            (b.kolom ? '<details class="atur-isian" style="margin-top:8px"><summary><span>' + b.kolom.length + ' isian dipilih</span><small class="redup">' + e(b.kolom.slice(0, 4).map(function (k) { return bidang[k]; }).join(', ') + (b.kolom.length > 4 ? ', …' : '')) + '</small></summary>' +
              '<div class="baris bungkus pilih-isian" style="margin-top:8px">' +
              urutBidang.map(function (k) { return '<label class="chip-pilih' + (b.kolom.indexOf(k) > -1 ? ' aktif' : '') + '"><input type="checkbox" data-kol="' + e(k) + '"' + (b.kolom.indexOf(k) > -1 ? ' checked' : '') + (op ? '' : ' disabled') + '><span>' + e(bidang[k]) + '</span></label>'; }).join('') +
              '</div></details>' : '<p class="redup teks-kecil" style="margin-top:6px">Tabel otomatis, isinya mengikuti data.</p>') + '</div>';
        }).join('') + '</div>' +
        '<div class="form rata"><div class="fld l2"><label>Nama institusi</label><input class="inp" data-i="nama" maxlength="240" value="' + e(d.konfig.institusi.nama) + '"' + (op ? '' : ' disabled') + '></div>' +
        '<div class="fld l2"><label>Alamat</label><input class="inp" data-i="alamat" maxlength="240" value="' + e(d.konfig.institusi.alamat) + '"' + (op ? '' : ' disabled') + '></div>' +
        '<div class="fld l2"><label>Kontak di kaki halaman</label><input class="inp" data-i="kontak" maxlength="240" value="' + e(d.konfig.institusi.kontak) + '"' + (op ? '' : ' disabled') + '></div></div>' +
        (op ? '<div class="baris bungkus" style="margin-top:14px"><button type="button" class="btn primer" data-s="simpanSusun">' + ikon('save') + 'Simpan susunan</button>' +
          '<button type="button" class="btn hantu" data-s="bawaanSusun">Kembalikan ke bawaan</button></div>' +
          '<p class="redup teks-kecil" style="margin-top:8px">Menyimpan susunan akan membuat template Google Docs baru. Perubahan yang diketik langsung di Google Docs akan hilang.</p>' : '') + '</div>' +
        '<div class="ki" style="margin-top:14px"><div class="ki-kepala">' + ikon('file-text') + '<h3>Template Google Docs</h3></div>' +
        '<dl class="bi-dua"><dt>Nama</dt><dd>' + e(r.nama || jenis[2]) + '</dd><dt>Versi</dt><dd>' + e(r.versi || 1) + '</dd><dt>Placeholder</dt><dd>' + ((r.placeholder || []).length) + ' ditemukan</dd></dl>' +
        ((r.tidakDikenal || []).length ? '<div class="pemberitahuan" style="margin-top:10px">' + ikon('info') + '<div>Placeholder tidak dikenal (akan dikosongkan): ' + r.tidakDikenal.map(e).join(', ') + '</div></div>' : '') +
        '<details style="margin-top:10px"><summary style="cursor:pointer;font-weight:700">Lihat placeholder</summary><p class="baris bungkus daftar-placeholder" style="margin-top:8px">' + (r.placeholder || []).map(function (x) { return '<span class="chip isi">' + e(x.literal) + '</span>'; }).join('') + '</p></details>' +
        '<p class="teks-kecil redup" style="margin-top:10px">Untuk perubahan halus (warna, jarak, kop), buka template di Google Docs. Pengubah: |kapital, |kecil, |judul, |bawaan:teks, |tanggal:dd/MM/yyyy.</p>' +
        '<div class="baris bungkus" style="margin-top:10px"><a class="btn kecil" target="_blank" rel="noopener" href="' + e(r.url || '#') + '">' + ikon('external-link', 'kecil') + 'Buka di Google Docs</a>' +
        (op ? '<button type="button" class="btn kecil hantu" data-s="tplBaru">Buat ulang dari susunan</button>' : '') + '</div></div>';
      wadah.addEventListener('change', function (ev) {
        var c = ev.target.closest('[data-b=aktif]'); if (c) c.closest('.kartu-atur').classList.toggle('mati', !c.checked);
        var p2 = ev.target.closest('.chip-pilih'); if (p2) p2.classList.toggle('aktif', p2.querySelector('input').checked);
      });
    }).catch(function (er) { if (wadah.isConnected) wadah.innerHTML = '<p class="redup">' + e(er.message) + '</p>'; });
  }
  function simpanSusunan(w, st, btn) {
    var jenis = DOK_JENIS.filter(function (x) { return x[0] === st.dok; })[0], akar = w.querySelector('[data-susunan]');
    if (!akar) return;
    var lama = Data.pengaturanJson('dokumen', {}) || {};
    var o = { judul: akar.querySelector('[data-d=judul]').value.trim(), tagline: akar.querySelector('[data-d=tagline]').value.trim(), bagian: [] };
    akar.querySelectorAll('[data-bagian]').forEach(function (el) {
      var b = { id: el.getAttribute('data-bagian'), aktif: el.querySelector('[data-b=aktif]').checked, judul: el.querySelector('[data-b=judul]').value.trim() };
      var kol = Array.from(el.querySelectorAll('[data-kol]')).filter(function (c) { return c.checked; }).map(function (c) { return c.getAttribute('data-kol'); });
      if (el.querySelector('[data-kol]')) {
        if (!kol.length) { MR.UI.toast('Bagian "' + b.judul + '" belum punya isian yang dipilih.', 'warn'); throw 0; }
        b.kolom = kol;
      }
      o.bagian.push(b);
    });
    var data = Object.assign({}, lama);
    data[jenis[1]] = o;
    data.institusi = { nama: akar.querySelector('[data-i=nama]').value.trim(), alamat: akar.querySelector('[data-i=alamat]').value.trim(), kontak: akar.querySelector('[data-i=kontak]').value.trim() };
    simpanPengaturan(btn, { dokumen: data }, null, 'Susunan disimpan. Template dibuat ulang saat dokumen berikutnya dibuat.').then(function () {
      API.lupakan('dokumen.template'); muatSusunan(w, st, true);
    }).catch(function () { });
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

  /* ---------------- Rilis 4–6: keanggotaan & ID Card ---------------- */
  function keanggotaan(w) {
    var a = Keanggotaan.aturan(), rt = a.rekeningTujuan || {};
    w.innerHTML = '<p class="redup" style="margin-bottom:14px">Aturan aktivasi Shahib Membership dan Travelpreneur, biaya pendaftaran, dan tampilan ID Card.</p>' +
      '<div class="ki"><div class="ki-kepala">' + ikon('badge-check') + '<h3>Syarat aktivasi</h3></div><p class="redup teks-kecil" style="margin-bottom:10px">Bawaan: admin cukup mengaktifkan. Nyalakan syarat bila ingin sistem menolak aktivasi yang belum lengkap.</p>' + U.form([
        { k: 'nik', jenis: 'saklar', label: 'NIK', teks: 'Wajib NIK 16 angka', nilai: a.syarat.nik ? 'YA' : '', lebar: 'l2' },
        { k: 'hp', jenis: 'saklar', label: 'Nomor HP', teks: 'Wajib nomor HP', nilai: a.syarat.hp ? 'YA' : '', lebar: 'l2' },
        { k: 'bsi', jenis: 'saklar', label: 'Rekening BSI', teks: 'Wajib rekening BSI', nilai: a.syarat.bsi ? 'YA' : '', lebar: 'l2' },
        { k: 'syaratLain', label: 'Syarat tambahan (satu per baris, dicentang admin saat aktivasi)', jenis: 'area', baris: 3, nilai: (a.syaratLain || []).join('\n'), ph: 'Mis. Sudah mengikuti orientasi anggota' }
      ]).replace('<form', '<form data-bagian-form="syarat"') + '</div>' +
      '<div class="ki" style="margin-top:14px"><div class="ki-kepala">' + ikon('banknote') + '<h3>Biaya pendaftaran Travelpreneur</h3></div>' + U.form([
        { k: 'biaya', label: 'Biaya (Rp)', nilai: a.biayaTravelpreneur ? (+a.biayaTravelpreneur).toLocaleString('id-ID') : '0', bantu: 'Isi 0 bila tanpa biaya.', lebar: 'l3' },
        { k: 'agenBayar', jenis: 'saklar', label: 'Agen IBAD TOUR', teks: 'Agen yang mengajukan lewat portal ikut membayar', nilai: a.agenBayar ? 'YA' : '', lebar: 'l3' },
        { k: 'bank', label: 'Bank tujuan', nilai: rt.bank || '', ph: 'BSI', lebar: 'l2' },
        { k: 'nomor', label: 'Nomor rekening', nilai: rt.nomor || '', lebar: 'l2' },
        { k: 'atasNama', label: 'Atas nama', nilai: rt.atasNama || '', ph: 'PT Ibadurrahman Tur Indonesia', lebar: 'l2' },
        { k: 'daftarLuarAktif', jenis: 'saklar', label: 'Formulir pendaftar luar', teks: 'Formulir Shahib Travelpreneur dibuka untuk umum', nilai: a.daftarLuarAktif !== false ? 'YA' : '' }
      ]).replace('<form', '<form data-bagian-form="biaya"') + '</div>' +
      '<div class="ki" style="margin-top:14px"><div class="ki-kepala">' + ikon('id-card') + '<h3>ID Card desain bawaan</h3></div><p class="redup teks-kecil" style="margin-bottom:10px">Dipakai selama template 85×54 mm di <a class="tautan" href="#/pengaturan/kartu">Kartu Anggota</a> belum diunggah.</p><div class="atur-kartu"><div>' + U.form([
        { k: 'kode', label: 'Kode di sisi belakang', jenis: 'pilih', kosong: false, opsi: [['QR', 'QR code'], ['BARCODE', 'Barcode (Code 128)']], nilai: a.kartu.kode, bantu: 'Dipindai petugas untuk absensi Majelis Taklim Ibadurrahman. QR juga membuka halaman masuk portal bila dipindai HP anggota; barcode hanya untuk absen.' },
        { k: 'catatan', label: 'Catatan di sisi belakang', jenis: 'area', baris: 3, maks: 220, nilai: a.kartu.catatan }
      ]).replace('<form', '<form data-bagian-form="kartu"') + '</div><div class="kartu-id mini" data-contoh></div></div></div>' +
      '<button type="button" class="btn primer" style="margin-top:14px" data-s="simpan">' + ikon('save') + 'Simpan aturan keanggotaan</button>';
    var contoh = function () { var f = w.querySelector('[data-bagian-form=kartu]'), d = U.bacaForm(f); Kartu.pratinjau(w.querySelector('[data-contoh]'), { nama: 'Jamaah Contoh Satu', jenis: 'MEMBERSHIP', kodeIti: 'ITI-SM-00001', isiQr: 'ITI-SM-00001-AB12', bawaan: true, tanggalAktif: B.hariIni(), kode: d.kode, catatan: d.catatan }).catch(function () { }); };
    contoh();
    w.querySelector('[data-bagian-form=kartu]').addEventListener('change', contoh);
    var inpB = w.querySelector('[name=biaya]'); inpB.setAttribute('inputmode', 'numeric');
    inpB.addEventListener('input', function () { var d = inpB.value.replace(/\D/g, ''); inpB.value = d ? (+d).toLocaleString('id-ID') : ''; });
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-s=simpan]'); if (!b) return;
      var s1 = U.bacaForm(w.querySelector('[data-bagian-form=syarat]')), s2 = U.bacaForm(w.querySelector('[data-bagian-form=biaya]')), s3 = U.bacaForm(w.querySelector('[data-bagian-form=kartu]'));
      var v = { syarat: { nik: s1.nik === 'YA', hp: s1.hp === 'YA', bsi: s1.bsi === 'YA' }, syaratLain: s1.syaratLain.split('\n').map(function (x) { return x.trim(); }).filter(Boolean),
        biayaTravelpreneur: +String(s2.biaya).replace(/\D/g, '') || 0, agenBayar: s2.agenBayar === 'YA', rekeningTujuan: { bank: s2.bank, nomor: s2.nomor.replace(/[\s.-]/g, ''), atasNama: s2.atasNama },
        daftarLuarAktif: s2.daftarLuarAktif === 'YA', kartu: { kode: s3.kode, catatan: s3.catatan } };
      simpanPengaturan(b, { keanggotaan: v }, null, 'Aturan keanggotaan disimpan.').catch(function () { });
    };
  }
  function targetRm(w) {
    var t = Data.pengaturanJson('followup', {}) || {}, d = t.target || {}, per = t.perUser || {};
    var rm = Array.from(DB.t.Pengguna.values()).filter(function (u) { return u.peran === 'RM'; }).sort(function (a, b) { return a.nama < b.nama ? -1 : 1; });
    w.innerHTML = '<p class="redup" style="margin-bottom:14px">Target bulanan dipakai di menu Follow Up dan Ringkasan. Kosongkan target per RM untuk memakai target bawaan.</p>' +
      '<div class="ki"><div class="ki-kepala">' + ikon('target') + '<h3>Target bawaan per RM</h3></div>' + U.form([
        { k: 'dihubungi', label: 'Jamaah dihubungi per bulan', jenis: 'angka', nilai: d.dihubungi || 0, lebar: 'l3' },
        { k: 'aktif', label: 'Menjadi anggota per bulan', jenis: 'angka', nilai: d.aktif || 0, lebar: 'l3' }]).replace('<form', '<form data-bawaan') + '</div>' +
      '<div class="ki" style="margin-top:14px;padding:4px 18px"><div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Relationship Manager</th><th>Dihubungi</th><th>Menjadi anggota</th></tr></thead><tbody>' +
      (rm.length ? rm.map(function (u) { var x = per[u.username] || {}; return '<tr data-u="' + e(u.username) + '"><td class="utama-m" data-l="RM"><b>' + e(u.nama) + '</b>' + (u.aktif === 'YA' ? '' : ' <span class="chip redup">nonaktif</span>') + '</td>' +
        '<td data-l="Dihubungi"><input class="inp kecil angka" type="number" min="0" data-t="dihubungi" value="' + e(x.dihubungi || '') + '" placeholder="' + e(d.dihubungi || 0) + '" aria-label="Target dihubungi"></td><td data-l="Anggota"><input class="inp kecil angka" type="number" min="0" data-t="aktif" value="' + e(x.aktif || '') + '" placeholder="' + e(d.aktif || 0) + '" aria-label="Target anggota"></td></tr>'; }).join('') :
        '<tr><td colspan="3">' + U.kosong('users', 'Belum ada akun Relationship Manager', 'Tambahkan di Pengguna & peran.') + '</td></tr>') + '</tbody></table></div></div>' +
      '<button type="button" class="btn primer" style="margin-top:14px" data-s="simpan">' + ikon('save') + 'Simpan target</button>' +
      '<div class="ki" style="margin-top:24px"><div class="ki-kepala">' + ikon('message-square-text') + '<h3>Template pesan WhatsApp</h3><button type="button" class="btn kecil" data-s="tpl-tambah">' + ikon('plus', 'kecil') + 'Tambah</button></div>' +
      '<p class="redup teks-kecil" style="margin-bottom:12px">Dipilih RM dari tombol WhatsApp di Follow Up. Penanda yang terisi otomatis: <code>{sapaan}</code> (Bapak/Ibu), <code>{nama}</code>, <code>{grup}</code> (grup keberangkatan terakhir), <code>{rm}</code> (nama pengirim). Maksimal 10 template.</p>' +
      '<div class="tumpuk-12" data-tpl-daftar></div><button type="button" class="btn primer" style="margin-top:14px" data-s="tpl-simpan">' + ikon('save') + 'Simpan template</button></div>';
    var tpl = Layanan.templateWa().map(function (x) { return { judul: x.judul, isi: x.isi }; });
    var daftarTpl = w.querySelector('[data-tpl-daftar]');
    function gambarTpl() {
      daftarTpl.innerHTML = tpl.length ? tpl.map(function (x, i) {
        return '<div class="tpl-baris" data-tpl="' + i + '"><div class="baris" style="gap:8px"><input class="inp" data-tpl-judul maxlength="40" placeholder="Judul template" value="' + e(x.judul) + '" aria-label="Judul template ' + (i + 1) + '">' +
          '<button type="button" class="btn kecil ikon bahaya" data-s="tpl-hapus" aria-label="Hapus template ' + (i + 1) + '">' + ikon('trash-2', 'kecil') + '</button></div>' +
          '<textarea class="inp" data-tpl-isi rows="5" maxlength="1000" placeholder="Isi pesan" aria-label="Isi template ' + (i + 1) + '">' + e(x.isi) + '</textarea></div>';
      }).join('') : '<p class="redup">Belum ada template. Tombol WhatsApp di Follow Up akan membuka pesan sapaan biasa.</p>';
      w.querySelector('[data-s=tpl-tambah]').disabled = tpl.length >= 10;
    }
    function bacaTpl() { daftarTpl.querySelectorAll('[data-tpl]').forEach(function (r) { var i = +r.dataset.tpl; tpl[i] = { judul: r.querySelector('[data-tpl-judul]').value.trim(), isi: r.querySelector('[data-tpl-isi]').value.trim() }; }); }
    gambarTpl();
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-s]'); if (!b) return;
      var lama = Data.pengaturanJson('followup', {}) || {}, s = b.dataset.s;
      if (s === 'tpl-tambah') { bacaTpl(); tpl.push({ judul: '', isi: '' }); gambarTpl(); var r = daftarTpl.lastElementChild; if (r) r.querySelector('input').focus(); return; }
      if (s === 'tpl-hapus') { bacaTpl(); tpl.splice(+b.closest('[data-tpl]').dataset.tpl, 1); gambarTpl(); return; }
      if (s === 'tpl-simpan') {
        bacaTpl();
        var kurang = tpl.filter(function (x) { return !x.judul || !x.isi; }).length;
        if (kurang) { MR.UI.toast('Lengkapi judul dan isi setiap template, atau hapus yang kosong.', 'warn'); return; }
        simpanPengaturan(b, { followup: Object.assign({}, lama, { template: tpl }) }, null, 'Template pesan disimpan.').catch(function () { });
        return;
      }
      if (s !== 'simpan') return;
      var f = w.querySelector('[data-bawaan]'), dd = U.bacaForm(f), v = { target: { dihubungi: +dd.dihubungi || 0, aktif: +dd.aktif || 0 }, perUser: {} };
      if (Array.isArray(lama.template)) v.template = lama.template;
      w.querySelectorAll('tr[data-u]').forEach(function (r) { var o = {}; r.querySelectorAll('[data-t]').forEach(function (i) { if (i.value !== '') o[i.dataset.t] = +i.value || 0; }); if (Object.keys(o).length) v.perUser[r.dataset.u] = o; });
      simpanPengaturan(b, { followup: v }, f, 'Target disimpan.').catch(function () { });
    };
  }
  /* v3.0.0: tabel sumber poin & komisi, pemicu, masa tukar. Bagian Menabung selalu mengikuti aturan yang sedang berlaku, jadi perubahannya langsung menghitung ulang. */
  function poin(w) {
    var a = Majelis.aturanPoin(), S = B.SUMBER_ATURAN, rp = function (v) { return +String(v).replace(/\D/g, '') || 0; }, ribu = function (n) { return (+n || 0).toLocaleString('id-ID'); };
    var sk = function (nama, on, label) { return '<label class="saklar"><input type="checkbox" name="' + nama + '"' + (on ? ' checked' : '') + ' aria-label="' + e(label) + '"><i></i></label>'; };
    w.innerHTML = '<p class="redup" style="margin-bottom:14px">Poin aktif hanya untuk anggota. Taburah, DP, Alumni, dan Taklim yang belum aktivasi mendapat catatan poin kehadiran dan setoran (tertahan) yang menjadi aktif saat menjadi anggota.</p>' +
      '<div class="ki"><div class="ki-kepala">' + ikon('award') + '<h3>Sumber poin & komisi</h3></div><form data-sumber novalidate><div class="tabel-wadah"><table class="tabel responsif tabel-aturan"><thead><tr><th>Sumber</th><th>Poin</th><th>Komisi (Rp)</th><th>SM</th><th>ST</th><th>Aktif</th></tr></thead><tbody>' + Object.keys(S).map(function (k) {
        var x = a.sumber[k], n = S[k].nama; return '<tr data-src="' + k + '"><td class="utama-m" data-l="Sumber"><b>' + e(n) + '</b><small class="redup">' + e(S[k].ket) + '</small></td><td data-l="Poin"><input class="inp angka" type="number" inputmode="numeric" min="0" max="100000" name="poin" value="' + x.poin + '" aria-label="Poin ' + e(n) + '"></td>' +
          '<td data-l="Komisi (Rp)">' + (S[k].komisi === undefined ? '<span class="redup">—</span>' : '<input class="inp angka" type="text" inputmode="numeric" name="komisi" value="' + ribu(x.komisi) + '" aria-label="Komisi ' + e(n) + '">') + '</td><td data-l="Shahib Membership">' + sk('sm', x.sm, n + ' berlaku untuk SM') + '</td><td data-l="Shahib Travelpreneur">' + sk('st', x.st, n + ' berlaku untuk ST') + '</td><td data-l="Aktif">' + sk('aktif', x.aktif, n + ' aktif') + '</td></tr>';
      }).join('') + '</tbody></table></div></form><p class="redup teks-kecil" style="margin-top:12px">Tugas, materi, ajak taklim, dan poin khusus per event tidak ada di tabel ini: poinnya diatur lewat saklar di tiap item dan bawaannya mati. Perubahan nilai berlaku untuk perolehan berikutnya, kecuali Tabungan yang dihitung ulang.</p></div>' +
      '<div class="ki" style="margin-top:14px"><div class="ki-kepala">' + ikon('plane-takeoff') + '<h3>Poin & komisi umrah</h3><a class="btn kecil" style="margin-left:auto" href="#/poin/komisi">' + ikon('hand-coins', 'kecil') + 'Buka Komisi</a></div>' + U.form([
        { k: 'pemicu', label: 'Dihitung saat', jenis: 'pilih', kosong: false, opsi: [['LUNAS', 'Lunas (ditandai di peserta grup)'], ['TERCATAT', 'Tercatat di grup keberangkatan']], nilai: a.pemicu, lebar: 'l3', bantu: 'Tanda lunas dicentang Operational di halaman grup.' },
        { k: 'mulai', label: 'Untuk keberangkatan sejak', jenis: 'tanggal', nilai: a.mulai, lebar: 'l3', bantu: 'Kosong = tanpa batas. Keberangkatan sebelum aktivasi tetap tidak dihitung.' },
        { k: 'sesama', label: 'Sesama anggota', jenis: 'saklar', teks: 'Pengajak tetap mendapat referensi bila yang diajak juga anggota aktif', nilai: a.sesama }
      ]).replace('<form class="form"', '<form class="form" data-umrah') + '</div>' +
      '<div class="ki" style="margin-top:14px"><div class="ki-kepala">' + ikon('wallet') + '<h3>Poin menabung</h3><a class="btn kecil" style="margin-left:auto" href="#/setoran">' + ikon('arrow-up-right', 'kecil') + 'Buka Setoran</a></div>' +
      '<p class="redup" style="margin-bottom:12px">Lihat setoran yang masuk di akun bank, lalu catat nominalnya di menu Setoran. Poin dihitung otomatis.</p>' + U.form([
        { k: 'tabunganKelipatan', label: 'Kelipatan setoran (Rp)', nilai: ribu(a.tabunganKelipatan), lebar: 'l3', bantu: 'Tiap kelipatan ini mendapat poin sesuai baris Tabungan di atas.' },
        { k: 'tabunganDasar', label: 'Setoran yang dihitung', jenis: 'pilih', kosong: false, opsi: [['SEMUA', 'Semua setoran tabungan'], ['ANGGOTA', 'Sejak menjadi anggota']], nilai: a.tabunganDasar, lebar: 'l3', bantu: 'DP tidak dihitung.' }
      ]).replace('<form class="form"', '<form class="form rata" data-menabung') + '<p class="pemberitahuan" style="margin-top:12px" data-contoh></p></div>' +
      '<div class="ki" style="margin-top:14px"><div class="ki-kepala">' + ikon('sliders-horizontal') + '<h3>Pengali kategori</h3></div>' + U.form([
        { k: 'pm', label: 'Shahib Membership ×', nilai: a.pengali.MEMBERSHIP, lebar: 'l3', bantu: 'Mis. 1 = poin normal.' }, { k: 'pt', label: 'Shahib Travelpreneur ×', nilai: a.pengali.TRAVELPRENEUR, lebar: 'l3', bantu: 'Mis. 2 = poin dua kali lipat.' }
      ]).replace('<form class="form"', '<form class="form rata" data-pengali') + '<p class="redup teks-kecil" style="margin-top:10px">Hanya untuk poin hadir majelis dan tabungan. Daftar umrah, mereferensikan, dan aktivasi selalu memakai angka di tabel.</p></div>' +
      '<div class="ki" style="margin-top:14px"><div class="ki-kepala">' + ikon('calendar-clock') + '<h3>Masa tukar poin</h3></div>' + U.form([
        { k: 'mode', label: 'Cara poin berakhir', jenis: 'pilih', kosong: false, opsi: [['SIKLUS', 'Siklus sejak aktivasi'], ['BULAN', 'Hangus per poin (cara lama)'], ['TIDAK', 'Tidak pernah hangus']], nilai: a.hangus.mode, lebar: 'l3' },
        { k: 'siklus', label: 'Lama satu siklus (bulan)', jenis: 'angka', nilai: a.hangus.siklus, lebar: 'l3', bantu: 'Mis. 24 = dua tahun.' }, { k: 'bulan', label: 'Hangus setelah (bulan)', jenis: 'angka', nilai: a.hangus.bulan, lebar: 'l3', bantu: 'Dihitung sejak poin diperoleh.' }
      ]).replace('<form class="form"', '<form class="form" data-hangus') + '<p class="redup teks-kecil" style="margin-top:10px" data-ket-hangus></p></div>' +
      '<div class="ki" style="margin-top:14px"><div class="ki-kepala">' + ikon('trophy') + '<h3>Periode leaderboard</h3><button type="button" class="btn kecil" style="margin-left:auto" data-s="pr-tambah">' + ikon('plus', 'kecil') + 'Periode</button></div><p class="redup teks-kecil" style="margin-bottom:10px">"Selama ini", "Bulan ini", dan "Tahun ini" selalu ada. Tambahkan periode sendiri, misalnya lomba Ramadan. Di periode itu peringkat mulai dari nol; saldo poin tidak berubah.</p><div class="tumpuk-8" data-periode></div>' +
      U.form([{ k: 'papan', label: 'Periode yang tampil di portal', jenis: 'pilih', kosong: false, opsi: [], lebar: 'l3' }]).replace('<form class="form"', '<form class="form" style="margin-top:12px" data-papan') + '</div>' +
      '<div class="baris bungkus" style="margin-top:14px"><button type="button" class="btn primer" data-s="simpan">' + ikon('save') + 'Simpan</button><button type="button" class="btn" data-s="hitung">' + ikon('refresh-cw') + 'Hitung ulang poin sekarang</button></div>';
    var f1 = w.querySelector('[data-sumber]'), f0 = w.querySelector('[data-umrah]'), f2 = w.querySelector('[data-menabung]'), m = f2.querySelector('[name=tabunganKelipatan]'), f4 = w.querySelector('[data-hangus]'), bar = function (k) { return f1.querySelector('[data-src=' + k + ']'); };
    [m].concat(Array.prototype.slice.call(f1.querySelectorAll('[name=komisi]'))).forEach(function (i) { i.setAttribute('inputmode', 'numeric'); i.addEventListener('input', function () { var d = rp(i.value); i.value = d ? ribu(d) : ''; }); });
    [f1, f0, f2, f4].forEach(function (f) { f.addEventListener('submit', function (ev) { ev.preventDefault(); }); });
    function contoh() {
      var k = rp(m.value), b = bar('MENABUNG'), n = b.querySelector('[name=aktif]').checked ? +b.querySelector('[name=poin]').value || 0 : 0, total = k * 3 + Math.round(k / 2);
      w.querySelector('[data-contoh]').innerHTML = ikon('info') + '<span>' + (k && n ? 'Contoh: total tabungan ' + e(U.rupiah(total)) + ' = 3 kelipatan = <b>' + U.angka(3 * n) + ' poin</b>. Sisa ' + e(U.rupiah(total - 3 * k)) + ' digabung dengan setoran berikutnya.' : 'Poin menabung mati.') + '</span>';
      f1.querySelectorAll('[data-src]').forEach(function (r) { r.classList.toggle('mati', !r.querySelector('[name=aktif]').checked); });
    }
    f1.addEventListener('input', contoh); f2.addEventListener('input', contoh); contoh();
    function ketHangus() {
      var md = f4.mode.value; f4.querySelector('[data-k=siklus]').hidden = md !== 'SIKLUS'; f4.querySelector('[data-k=bulan]').hidden = md !== 'BULAN';
      w.querySelector('[data-ket-hangus]').textContent = md === 'SIKLUS' ? 'Dihitung per anggota sejak tanggal aktivasi pertamanya. Di akhir siklus saldo yang bisa ditukar kembali ke nol, lalu siklus baru mulai. Naik ke ST atau aktif kembali tidak memulai ulang, dan peringkat "Selama ini" tidak turun. Anggota diingatkan 90, 30, dan 7 hari sebelumnya.' :
        md === 'BULAN' ? 'Poin terlama terpakai dulu, dan anggota diberi tahu di portal 30 hari sebelumnya. Saat pertama dinyalakan, masa berlaku dihitung dari hari itu, jadi poin lama tidak langsung hangus.' + (a.hangus.mode === 'BULAN' && a.hangus.mulai ? ' Aktif sejak ' + B.fmtTanggal(a.hangus.mulai) + '.' : '') : 'Poin bisa ditukar kapan saja.';
    }
    f4.mode.onchange = ketHangus; ketHangus();
    var f3 = w.querySelector('[data-pengali]'), f5 = w.querySelector('[data-papan]'), wp = w.querySelector('[data-periode]'), pr = (a.periode || []).map(function (x) { return Object.assign({}, x); });
    [f3.pm, f3.pt].forEach(function (i) { i.setAttribute('inputmode', 'decimal'); });
    function bacaPr() { wp.querySelectorAll('[data-pr]').forEach(function (r) { var x = pr[+r.getAttribute('data-pr')]; ['nama', 'dari', 'sampai'].forEach(function (k) { x[k] = r.querySelector('[data-k=' + k + ']').value.trim(); }); }); }
    function gambarPr() {
      wp.innerHTML = pr.length ? pr.map(function (x, i) { return '<div class="baris-periode" data-pr="' + i + '"><input class="inp" data-k="nama" maxlength="60" placeholder="Nama periode, mis. Ramadan 1448 H" value="' + e(x.nama) + '" aria-label="Nama periode"><input class="inp" type="date" data-k="dari" value="' + e(x.dari) + '" aria-label="Mulai"><input class="inp" type="date" data-k="sampai" value="' + e(x.sampai) + '" aria-label="Sampai"><button type="button" class="btn kecil ikon bahaya" data-s="pr-hapus" aria-label="Hapus periode">' + ikon('trash-2', 'kecil') + '</button></div>'; }).join('') : '<p class="redup teks-kecil">Belum ada periode buatan sendiri.</p>';
      var pil = f5.papan.value || a.papan; f5.papan.innerHTML = [['semua', 'Selama ini'], ['bulan', 'Bulan ini'], ['tahun', 'Tahun ini']].concat(pr.filter(function (x) { return x.nama; }).map(function (x) { return [x.id, x.nama]; })).map(function (o) { return '<option value="' + e(o[0]) + '"' + (o[0] === pil ? ' selected' : '') + '>' + e(o[1]) + '</option>'; }).join('');
    }
    gambarPr();
    function hitung(b) { return MR.UI.kerja(b, function () { return T('poin.hitung', {}); }).then(function (r) { MR.UI.toast(r.jumlah ? r.jumlah + ' perubahan poin.' : 'Poin sudah sesuai aturan.', 'ok'); }); }
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-s]'); if (!b) return;
      if (b.dataset.s === 'hitung') { hitung(b).catch(function () { }); return; }
      if (b.dataset.s === 'pr-tambah') { bacaPr(); pr.push({ id: 'p' + Date.now().toString(36), nama: '', dari: B.hariIni(), sampai: B.tambahBulan(B.hariIni(), 1) }); gambarPr(); wp.lastElementChild.querySelector('input').focus(); return; }
      if (b.dataset.s === 'pr-hapus') { bacaPr(); pr.splice(+b.closest('[data-pr]').getAttribute('data-pr'), 1); gambarPr(); return; }
      var t = U.bacaForm(f2), u = U.bacaForm(f0), lama = Majelis.aturanPoin(), h = U.bacaForm(f4), k = U.bacaForm(f3), des = function (x) { return Number(String(x).replace(',', '.')); }, salahK = {}, kurang = ''; bacaPr();
      var v = { sumber: {}, pemicu: u.pemicu, mulai: u.mulai, sesama: u.sesama === 'YA', tabunganKelipatan: rp(t.tabunganKelipatan), tabunganDasar: t.tabunganDasar };
      f1.querySelectorAll('[data-src]').forEach(function (r) { var c = function (n) { var i = r.querySelector('[name=' + n + ']'); return i ? (i.type === 'checkbox' ? i.checked : i.value) : 0; }, n0 = r.getAttribute('data-src'), x = v.sumber[n0] = { poin: Math.max(0, Math.round(+c('poin') || 0)), komisi: rp(c('komisi')), sm: c('sm'), st: c('st'), aktif: c('aktif') }; if (x.aktif && !x.sm && !x.st) kurang = S[n0].nama; });
      if (kurang) { MR.UI.toast(kurang + ': nyalakan SM, ST, atau keduanya. Untuk mematikannya, matikan saklar Aktif.', 'warn'); return; }
      ['pm', 'pt'].forEach(function (x) { if (k[x] === '' || !(des(k[x]) >= 0 && des(k[x]) <= 10)) salahK[x] = 'Angka 0 sampai 10.'; }); if (Object.keys(salahK).length) { MR.UI.tandaiGalat(f3, salahK); return; }
      if (h.mode !== 'TIDAK') { var kb = h.mode === 'SIKLUS' ? 'siklus' : 'bulan', gb = {}; if (!(+h[kb] >= 1 && +h[kb] <= 120)) { gb[kb] = 'Isi 1 sampai 120 bulan.'; MR.UI.tandaiGalat(f4, gb); return; } }
      if (pr.some(function (x) { return !x.nama || !x.dari || !x.sampai || x.dari > x.sampai; })) { MR.UI.toast('Lengkapi nama dan tanggal tiap periode (tanggal awal sebelum tanggal akhir).', 'warn'); return; }
      v.pengali = { MEMBERSHIP: des(k.pm), TRAVELPRENEUR: des(k.pt) }; v.hangus = { mode: h.mode, siklus: +h.siklus || a.hangus.siklus, bulan: +h.bulan || a.hangus.bulan }; v.periode = pr; v.papan = f5.papan.value || 'semua';
      if (v.tabunganKelipatan < 1000) { MR.UI.tandaiGalat(f2, { tabunganKelipatan: 'Kelipatan minimal Rp1.000.' }); return; }
      var ubah = ['tabunganKelipatan', 'tabunganDasar'].some(function (k) { return String(v[k]) !== String(lama[k]); }) || JSON.stringify(v.sumber.MENABUNG) !== JSON.stringify(lama.sumber.MENABUNG) || JSON.stringify(v.pengali) !== JSON.stringify({ MEMBERSHIP: +lama.pengali.MEMBERSHIP, TRAVELPRENEUR: +lama.pengali.TRAVELPRENEUR });
      /* siklus baru yang membuat sebagian poin langsung berakhir diberi tahu dulu */
      var habis = 0, orang = 0; if (v.hangus.mode === 'SIKLUS' && (lama.hangus.mode !== 'SIKLUS' || lama.hangus.siklus !== v.hangus.siklus)) Data.L().poin.forEach(function (o, pid) { var g = Data.T().agt.get(pid); if (!g || g.status !== 'AKTIF') return; var n = B.siklusLewat(o.list, g, v.hangus, B.hariIni()).reduce(function (s, x) { return s + x.jumlah; }, 0); if (n > 0 && o.tersedia > 0) { habis += Math.min(n, o.tersedia); orang++; } });
      var tanya = [];
      if (habis) tanya.push(['Sebagian poin langsung berakhir', U.angka(habis) + ' poin milik ' + orang + ' anggota berasal dari siklus yang sudah lewat dan tidak bisa ditukar lagi begitu aturan ini disimpan.', 'Tetap simpan', true]);
      if (ubah) tanya.push(['Hitung ulang poin menabung?', 'Aturan menabung berubah. Poin menabung semua anggota akan dihitung ulang memakai aturan baru, termasuk dari setoran yang sudah tercatat. Saldo anggota bisa naik atau turun.', 'Simpan & hitung ulang']);
      tanya.reduce(function (p, x) { return p.then(function (ya) { return ya && MR.UI.konfirmasi({ judul: x[0], pesan: x[1], ok: x[2], bahaya: x[3] }); }); }, Promise.resolve(true)).then(function (ya) {
        if (!ya) return;
        return simpanPengaturan(b, { poin: v }, f2, 'Aturan poin disimpan.').then(function () { if (ubah) return hitung(b); });
      }).catch(function () { });
    };
  }
  function majelis(w) {
    var a = Data.pengaturanJson('majelis', {}) || {}, lok = Array.isArray(a.lokasi) ? a.lokasi.slice() : [], pn = Object.assign({ sebelum: 1, sesudah: 1, samarHp: true }, a.panitia || {});
    function gambar() {
      w.innerHTML = '<p class="redup" style="margin-bottom:14px">Radius bawaan dan titik lokasi yang sering dipakai. Saat membuat agenda, pilih nama tempat agar titik lokasinya terisi otomatis.</p>' +
        '<div class="ki">' + U.form([{ k: 'radius', label: 'Radius bawaan (meter)', jenis: 'angka', nilai: a.radius || 100, lebar: 'l3', bantu: 'Peserta harus berada dalam radius ini saat absen mandiri.' }]).replace('<form', '<form data-radius') + '</div>' +
        '<div class="ki" style="margin-top:14px"><div class="ki-kepala">' + ikon('map-pin') + '<h3>Titik lokasi tersimpan</h3><button type="button" class="btn kecil" style="margin-left:auto" data-s="tambah">' + ikon('plus', 'kecil') + 'Tambah</button></div>' +
        (lok.length ? lok.map(function (l, i) { return '<div class="arsip-baris"><span class="tanda-ada">' + ikon('map-pin', 'kecil') + '</span><div class="tumbuh"><b>' + e(l.nama) + '</b><br><small class="redup">' + e((+l.lat).toFixed(6) + ', ' + (+l.lng).toFixed(6)) + '</small></div>' +
          '<a class="btn kecil ikon" target="_blank" rel="noopener" href="https://www.google.com/maps?q=' + e(l.lat) + ',' + e(l.lng) + '" aria-label="Buka peta">' + ikon('external-link', 'kecil') + '</a><button type="button" class="btn kecil ikon" data-s="hapus" data-i="' + i + '" aria-label="Hapus">' + ikon('trash-2', 'kecil') + '</button></div>'; }).join('') : '<p class="redup">Belum ada titik lokasi.</p>') + '</div>' +
        '<div class="ki" style="margin-top:14px"><div class="ki-kepala">' + ikon('scan-line') + '<h3>Akses Panitia di Meja Resepsionis</h3></div>' + U.form([
          { k: 'sebelum', label: 'Agenda yang sudah lewat (hari)', jenis: 'angka', nilai: pn.sebelum, lebar: 'l3', bantu: '1 = bisa membuka agenda kemarin. 0 = tidak bisa.' },
          { k: 'sesudah', label: 'Agenda yang akan datang (hari)', jenis: 'angka', nilai: pn.sesudah, lebar: 'l3', bantu: '1 = bisa membuka agenda besok. 0 = tidak bisa.' },
          { k: 'samarHp', label: 'Nomor HP', jenis: 'saklar', teks: 'Samarkan nomor HP saat mencari nama (0812••••890)', nilai: pn.samarHp }
        ]).replace('<form', '<form data-panitia') + '<p class="redup teks-kecil" style="margin-top:10px">Agenda hari ini selalu bisa dibuka. Batas hari hanya untuk Panitia; Operational bebas membuka semua agenda.</p></div>' +
        '<button type="button" class="btn primer" style="margin-top:14px" data-s="simpan">' + ikon('save') + 'Simpan</button>';
    }
    gambar();
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-s]'); if (!b) return;
      a.radius = +U.bacaForm(w.querySelector('[data-radius]')).radius || a.radius;
      var fp = w.querySelector('[data-panitia]'), dp = U.bacaForm(fp); pn = { sebelum: dp.sebelum, sesudah: dp.sesudah, samarHp: dp.samarHp === 'YA' };
      if (b.dataset.s === 'hapus') { lok.splice(+b.dataset.i, 1); gambar(); return; }
      if (b.dataset.s === 'tambah') {
        var m = MR.UI.modal({ judul: 'Titik lokasi', sempit: true, isi: U.form([{ k: 'nama', label: 'Nama tempat', wajib: true, ph: 'Masjid Ibadurrahman' }, { k: 'koordinat', label: 'Lintang, bujur', ph: '-8.1201, 113.7442 atau tautan Google Maps', wajib: true }]) + '<button type="button" class="btn lebar-penuh" style="margin-top:10px" data-gps>' + ikon('locate-fixed') + 'Pakai lokasi saya sekarang</button>',
          kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>Tambahkan</button>' });
        var f = m.el.querySelector('form');
        m.el.querySelector('[data-gps]').onclick = function () { var bb = this; MR.UI.kerja(bb, function () { return new Promise(function (ok, gagal) { if (!navigator.geolocation) return gagal(new Error('Perangkat tidak mendukung lokasi.')); navigator.geolocation.getCurrentPosition(ok, function () { gagal(new Error('Lokasi tidak dapat dibaca. Izinkan akses lokasi.')); }, { enableHighAccuracy: true, timeout: 15000 }); }); }).then(function (pos) { f.koordinat.value = pos.coords.latitude.toFixed(6) + ', ' + pos.coords.longitude.toFixed(6); }).catch(function () { }); };
        m.el.querySelector('[data-ok]').onclick = function () {
          var d = U.bacaForm(f), t = String(d.koordinat), mm = t.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) || t.match(/(-?\d{1,2}\.\d+)\s*[,;\s]\s*(-?\d{1,3}\.\d+)/);
          var g2 = {}; if (!d.nama) g2.nama = 'Isi nama tempat.'; if (!mm) g2.koordinat = 'Format tidak dikenali.';
          if (Object.keys(g2).length) { MR.UI.tandaiGalat(f, g2); return; }
          lok.push({ nama: d.nama, lat: +(+mm[1]).toFixed(6), lng: +(+mm[2]).toFixed(6) }); m.tutup(); gambar();
        };
        return;
      }
      var salah = {}; ['sebelum', 'sesudah'].forEach(function (k) { var n = Number(pn[k]); if (String(pn[k]).trim() === '' || !(n >= 0 && n <= 365)) salah[k] = 'Isi 0 sampai 365.'; });
      if (Object.keys(salah).length) { MR.UI.tandaiGalat(fp, salah); return; }
      simpanPengaturan(b, { majelis: { radius: a.radius, lokasi: lok, panitia: pn } }, w.querySelector('[data-radius]'), 'Pengaturan majelis disimpan.').catch(function () { });
    };
  }
  function portal(w) {
    var basis = Keanggotaan.basisUrl(), a = Keanggotaan.aturan();
    var item = [['Portal Anggota', basis + 'portal/', 'Anggota dan agen masuk dengan nomor HP. Akun dibuat di rincian anggota (tab Keanggotaan & poin).', 'smartphone'],
      ['Formulir Shahib Travelpreneur', basis + 'daftar/', a.daftarLuarAktif !== false ? 'Bagikan ke calon Travelpreneur. Pengajuan masuk ke menu Verifikasi.' : 'Formulir sedang ditutup (Pengaturan → Keanggotaan).', 'globe'],
      ['Halaman Absensi', basis + 'absen/', 'Dibuka lewat QR tiap agenda (menu Agenda → QR absensi). Tidak perlu dibagikan langsung.', 'map-pin']];
    w.innerHTML = '<p class="redup" style="margin-bottom:14px">Tiga halaman untuk anggota dan publik, berada di alamat GitHub Pages yang sama dengan App Kantor.</p>' + item.map(function (x, i) {
      return '<div class="ki" style="margin-bottom:12px"><div class="ki-kepala">' + ikon(x[3]) + '<h3>' + e(x[0]) + '</h3></div><p class="redup teks-kecil" style="margin-bottom:10px">' + e(x[2]) + '</p>' +
        '<div class="cari"><span>' + ikon('link') + '</span><input readonly value="' + e(x[1]) + '" aria-label="Alamat ' + e(x[0]) + '"></div>' +
        '<div class="baris bungkus" style="margin-top:10px"><button type="button" class="btn kecil" data-s="salin" data-i="' + i + '">' + ikon('copy', 'kecil') + 'Salin</button><a class="btn kecil" target="_blank" rel="noopener" href="' + e(x[1]) + '">' + ikon('external-link', 'kecil') + 'Buka</a>' +
        (i < 2 ? '<button type="button" class="btn kecil" data-s="qr" data-i="' + i + '">' + ikon('qr-code', 'kecil') + 'Unduh QR</button>' : '') + '</div></div>';
    }).join('');
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-s]'); if (!b) return;
      var x = item[+b.dataset.i];
      if (b.dataset.s === 'salin') (navigator.clipboard ? navigator.clipboard.writeText(x[1]) : Promise.reject()).then(function () { MR.UI.toast('Alamat disalin.', 'ok'); }, function () { MR.UI.toast('Salin manual dari kotak alamat.', 'warn'); });
      else Kartu.qrKanvas(x[1], 720, x[0]).then(function (c) { c.toBlob(function (bl) { U.unduh(bl, 'QR ' + x[0] + '.png'); }); }).catch(function (er) { MR.UI.galat(er); });
    };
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
