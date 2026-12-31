/* =====================================================================
 * hal-anggota.js — Anggota (Shahib Membership, Travelpreneur, Nonaktif; ID Card)
 * dan Verifikasi (antrean pengajuan). Juga tindakan keanggotaan yang dipakai
 * di rincian profil (W.Keanggotaan).
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;
  function lebar() { return W.innerWidth > 840; }
  function aturan() {
    var d = { syarat: {}, syaratLain: [], biayaTravelpreneur: 0, agenBayar: false, rekeningTujuan: {}, daftarLuarAktif: true, kartu: { kode: 'QR', catatan: '' } };
    var v = Data.pengaturanJson('keanggotaan', {}) || {};
    var o = Object.assign({}, d, v); o.kartu = Object.assign({}, d.kartu, v.kartu || {}); o.syarat = Object.assign({}, v.syarat || {}); o.rekeningTujuan = Object.assign({}, v.rekeningTujuan || {});
    return o;
  }
  function basisUrl() { return location.href.replace(/[#?].*$/, '').replace(/[^\/]*$/, ''); }
  function anggotaDari(pid) { return Data.T().agt.get(pid) || null; }
  function labelManual(p) { return String(p.label || '').split(',').map(function (x) { return x.trim(); }); }
  function kartuData(a, p) {
    var at = aturan();
    return { nama: p ? U.nm(p) : '', jenis: a.jenis, kodeIti: B.kodeAnggota(a), isiQr: B.isiQr(a), tanggalAktif: a.tanggalAktif, kode: at.kartu.kode === 'BARCODE' ? 'BARCODE' : 'QR', catatan: at.kartu.catatan };
  }
  /* submenu tempat seorang anggota berada: membership | travelpreneur | nonaktif */
  var KELOMPOK = { membership: 'Shahib Membership', travelpreneur: 'Shahib Travelpreneur', nonaktif: 'Nonaktif' };
  function kelompok(arg) {
    if (KELOMPOK[arg]) return arg;
    var a = arg && DB.t.Anggota.get(arg);
    return !a ? 'membership' : a.status !== 'AKTIF' ? 'nonaktif' : a.jenis === 'TRAVELPRENEUR' ? 'travelpreneur' : 'membership';
  }
  var SUMBER = { RM: 'Relationship Manager', KANTOR: 'Kantor', PORTAL: 'Portal agen', LUAR: 'Formulir luar' };

  /* ================= tindakan keanggotaan (dipakai di banyak halaman) ================= */
  var K = {
    aturan: aturan, basisUrl: basisUrl, kartuData: kartuData, kelompok: kelompok,
    aktifkan: function (p, jenisAwal) {
      var at = aturan(), agen = labelManual(p).indexOf('AGEN') > -1, lama = anggotaDari(p.id);
      var jenis = jenisAwal || (agen ? 'TRAVELPRENEUR' : 'MEMBERSHIP');
      var syarat = [];
      if (at.syarat.nik) syarat.push(['NIK 16 angka', B.nikValid(p.nik)]);
      if (at.syarat.hp) syarat.push(['Nomor HP', B.hpValid(p.hp)]);
      var m = MR.UI.modal({ judul: 'Aktifkan keanggotaan', sub: e(U.nm(p)) + ' · ' + e(p.id), sempit: true,
        isi: U.form([
          { k: 'jenis', label: 'Jenis keanggotaan', jenis: 'pilih', kosong: false, opsi: [['MEMBERSHIP', 'Shahib Membership'], ['TRAVELPRENEUR', 'Shahib Travelpreneur']], nilai: jenis },
          { k: 'tanggalGabung', label: 'Tanggal bergabung', jenis: 'tanggal', nilai: lama && lama.status === 'AKTIF' ? lama.tanggalAktif : B.hariIni(), lebar: 'l3', bantu: 'Ubah untuk anggota yang sudah bergabung sebelum aplikasi ini.' },
          { k: 'nomorLama', label: 'Nomor anggota lama (opsional)', nilai: lama ? lama.nomorLama : '', maks: 40, lebar: 'l3', ph: 'Nomor di sistem sebelumnya', bantu: 'Bisa dicari kapan saja.' },
          { k: 'rekeningBsi', label: 'Nomor rekening tabungan umrah BSI' + (at.syarat.bsi ? '' : ' (opsional)'), ph: 'Diisi kantor bila rekening sudah ada', nilai: lama ? lama.rekeningBsi : '', wajib: !!at.syarat.bsi, bantu: 'Pembukaan rekening dilakukan di BSI, di luar aplikasi.' },
          { k: 'catatan', label: 'Catatan (opsional)', jenis: 'area', baris: 2, maks: 300 }
        ]) + (syarat.length ? '<ul class="daftar-kurang" style="margin-top:12px">' + syarat.map(function (s) { return '<li class="' + (s[1] ? 'ok' : '') + '">' + ikon(s[1] ? 'circle-check' : 'circle-alert') + '<span>' + e(s[0]) + '</span></li>'; }).join('') + '</ul>' : '') +
          (at.syaratLain.length ? '<div class="form-bagian" style="margin-top:14px">Syarat tambahan</div><div class="cek-pil tumpuk">' + at.syaratLain.map(function (s, i) { return '<label><input type="checkbox" data-syarat="' + i + '">' + e(s) + '</label>'; }).join('') + '</div>' : '') +
          '<p class="redup teks-kecil" style="margin-top:12px">' + '<span data-ket-kode></span> Poin tertahan menjadi aktif.</p>',
        kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>' + ikon('badge-check') + 'Aktifkan</button>' });
      var fj = m.el.querySelector('[name=jenis]'), ketKode = function () {
        m.el.querySelector('[data-ket-kode]').textContent = lama && lama.jenis === fj.value ? 'Kode ' + B.kodeAnggota(lama) + ' tetap dipakai.' : (lama ? 'Mendapat nomor baru sesuai jenisnya; kode ' + B.kodeAnggota(lama) + ' disimpan sebagai kode lama.' : 'Kode anggota dibuat otomatis dan berurutan (' + (fj.value === 'TRAVELPRENEUR' ? 'ITI-ST' : 'ITI-SM') + ').');
      };
      fj.onchange = ketKode; ketKode();
      return new Promise(function (selesai) {
        m.el.querySelector('[data-ok]').onclick = function () {
          var f = m.el.querySelector('form'), d = U.bacaForm(f);
          var belum = Array.prototype.some.call(m.el.querySelectorAll('[data-syarat]'), function (c) { return !c.checked; });
          if (belum) { MR.UI.toast('Centang semua syarat tambahan terlebih dahulu.', 'warn'); return; }
          MR.UI.kerja(this, function () { return T('anggota.aktifkan', { profilId: p.id, jenis: d.jenis, rekeningBsi: d.rekeningBsi, catatan: d.catatan, tanggalGabung: d.tanggalGabung, nomorLama: d.nomorLama }); }, { form: f }).then(function (r) {
            m.tutup(); MR.UI.toast(U.nm(p) + ' aktif sebagai ' + U.jenisAnggota(r.anggota.jenis) + ' · ' + B.kodeAnggota(r.anggota), 'ok', { judul: 'Keanggotaan aktif' });
            MR.Router.segarkanDiam(); selesai(r);
          }).catch(function () { });
        };
      });
    },
    ubahJenis: function (a, p) {
      return MR.UI.konfirmasi({ judul: 'Ubah ke Travelpreneur?', pesan: (p ? U.nm(p) : B.kodeAnggota(a)) + ' akan menjadi Shahib Travelpreneur dan mendapat nomor ITI-ST baru. Kode ' + B.kodeAnggota(a) + ' dipensiunkan (tetap bisa dicari) dan poinnya tetap. Kartu baru perlu dicetak.', ok: 'Ubah' }).then(function (y) {
        if (!y) return;
        return T('anggota.simpan', { kodeIti: a.kodeIti, jenis: 'TRAVELPRENEUR', alasan: 'Diubah Operational' }).then(function (r) { MR.UI.toast('Kode baru: ' + B.kodeAnggota(r.anggota), 'ok', { judul: 'Menjadi Travelpreneur' }); MR.Router.segarkanDiam(); }, function (er) { MR.UI.galat(er); });
      });
    },
    rekening: function (a) {
      var m = MR.UI.modal({ judul: 'Rekening tabungan BSI', sub: B.kodeAnggota(a), sempit: true, isi: U.form([{ k: 'rekeningBsi', label: 'Nomor rekening', nilai: a.rekeningBsi, ph: 'Kosongkan bila belum ada', bantu: 'Hanya angka. Rekening dibuka langsung di BSI.' }]),
        kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>Simpan</button>' });
      m.el.querySelector('[data-ok]').onclick = function () {
        var f = m.el.querySelector('form'), d = U.bacaForm(f);
        MR.UI.kerja(this, function () { return T('anggota.simpan', { kodeIti: a.kodeIti, rekeningBsi: d.rekeningBsi }); }, { form: f }).then(function () { m.tutup(); MR.UI.toast('Rekening disimpan.', 'ok'); MR.Router.segarkanDiam(); }).catch(function () { });
      };
    },
    status: function (a) {
      if (a.status !== 'AKTIF') return T('anggota.simpan', { kodeIti: a.kodeIti, status: 'AKTIF', alasan: 'Diaktifkan kembali' }).then(function () { MR.UI.toast('Keanggotaan aktif kembali.', 'ok'); MR.Router.segarkanDiam(); }, function (er) { MR.UI.galat(er); });
      var m = MR.UI.modal({ judul: 'Nonaktifkan keanggotaan', sub: B.kodeAnggota(a), sempit: true, isi: U.form([{ k: 'alasan', label: 'Alasan', jenis: 'area', baris: 2, wajib: true, maks: 200 }]) + '<p class="redup teks-kecil" style="margin-top:10px">Kode anggota tetap tersimpan dan poin dibekukan (tidak hilang). Magic link, kartu NFC, dan akun portal tidak bisa dipakai selama nonaktif.</p>',
        kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn bahaya" data-ok>Nonaktifkan</button>' });
      m.el.querySelector('[data-ok]').onclick = function () {
        var f = m.el.querySelector('form'), d = U.bacaForm(f);
        MR.UI.kerja(this, function () { return T('anggota.simpan', { kodeIti: a.kodeIti, status: 'NONAKTIF', alasan: d.alasan }); }, { form: f }).then(function () { m.tutup(); MR.UI.toast('Keanggotaan dinonaktifkan.', 'ok'); MR.Router.segarkanDiam(); }).catch(function () { });
      };
    },
    data: function (a) {
      var m = MR.UI.modal({ judul: 'Data keanggotaan', sub: B.kodeAnggota(a), sempit: true, isi: U.form([
        { k: 'tanggalGabung', label: 'Tanggal bergabung', jenis: 'tanggal', nilai: a.tanggalAktif, bantu: 'Tampil di profil dan portal. Poin umrah dan masa tukar dihitung dari tanggal aktivasi.' },
        { k: 'nomorLama', label: 'Nomor anggota lama', nilai: a.nomorLama, maks: 40 }]),
        kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>Simpan</button>' });
      m.el.querySelector('[data-ok]').onclick = function () {
        var f = m.el.querySelector('form'), d = U.bacaForm(f);
        MR.UI.kerja(this, function () { return T('anggota.simpan', { kodeIti: a.kodeIti, tanggalGabung: d.tanggalGabung, nomorLama: d.nomorLama }); }, { form: f }).then(function () { m.tutup(); MR.UI.toast('Data keanggotaan disimpan.', 'ok'); MR.Router.segarkanDiam(); }).catch(function () { });
      };
    },
    akunPortal: function (p, reset) {
      var jalan = function () {
        return API.panggil('portalAkun.buat', { profilId: p.id, reset: !!reset }).then(function (r) {
          Data.terapkanRespons(r); MR.Router.segarkanDiam();
          var url = basisUrl() + 'portal/', pesan = U.pesanSapa(p, 'Akun Portal Anggota IBAD TOUR Anda sudah aktif.\n\nAlamat: ' + url + '\nNomor HP: ' + B.fmtHp(r.hp) + '\nPassword sementara: ' + r.sandiSementara + '\n\nSilakan masuk lalu ganti password Anda. Salam hangat penuh cinta dari keluarga besar IBAD TOUR.');
          var m = MR.UI.modal({ judul: reset ? 'Password portal direset' : 'Akun portal dibuat', sub: e(U.nm(p)), sempit: true,
            isi: '<div class="pemberitahuan">' + ikon('key-round') + 'Password sementara hanya tampil sekali. Sampaikan ke anggota; password wajib diganti saat pertama masuk.</div>' +
              '<dl class="bi-dua" style="margin-top:14px"><dt>Alamat portal</dt><dd class="putus">' + e(url) + '</dd><dt>Nomor HP</dt><dd>' + e(B.fmtHp(r.hp)) + '</dd><dt>Password sementara</dt><dd><code class="sandi-besar">' + e(r.sandiSementara) + '</code></dd></dl>',
            kaki: '<button type="button" class="btn" data-salin>' + ikon('copy') + 'Salin</button>' + (p.wafat ? '' : '<a class="btn primer" target="_blank" rel="noopener" href="' + e(U.waUrl(p.hp, pesan)) + '">' + ikon('message-circle') + 'Kirim WhatsApp</a>') });
          m.el.querySelector('[data-salin]').onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(pesan) : Promise.reject()).then(function () { MR.UI.toast('Pesan disalin.', 'ok'); }, function () { MR.UI.toast('Salin manual dari kotak di atas.', 'warn'); }); };
        });
      };
      if (!reset) return jalan().catch(function (er) { MR.UI.galat(er); });
      return MR.UI.konfirmasi({ judul: 'Reset password portal?', pesan: 'Password lama ' + U.nm(p) + ' tidak berlaku lagi dan sesi portalnya berakhir.', ok: 'Reset' }).then(function (y) { if (y) return jalan().catch(function (er) { MR.UI.galat(er); }); });
    },
    akunStatus: function (p, aktif) {
      return T('portalAkun.status', { profilId: p.id, aktif: aktif }).then(function () { MR.UI.toast('Akun portal ' + (aktif ? 'diaktifkan.' : 'dinonaktifkan.'), 'ok'); MR.Router.segarkanDiam(); }, function (er) { MR.UI.galat(er); });
    },
    ajukan: function (p) {
      var m = MR.UI.modal({ judul: 'Ajukan Shahib Membership', sub: e(U.nm(p)), sempit: true, isi: U.form([{ k: 'catatan', label: 'Catatan untuk verifikator (opsional)', jenis: 'area', baris: 3, maks: 500, ph: 'Mis. sudah bersedia saat dihubungi lewat WhatsApp.' }]),
        kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>' + ikon('send') + 'Ajukan</button>' });
      m.el.querySelector('[data-ok]').onclick = function () {
        var f = m.el.querySelector('form'), d = U.bacaForm(f);
        MR.UI.kerja(this, function () { return T('pengajuan.buat', { profilId: p.id, jenis: 'MEMBERSHIP', catatan: d.catatan }); }, { form: f }).then(function () { m.tutup(); MR.UI.toast('Pengajuan dikirim ke Operational untuk diverifikasi.', 'ok'); MR.Router.segarkanDiam(); }).catch(function () { });
      };
    },
    lihatBukti: function (sumber, id, judul) {
      U.lihatBerkas({ id: id, nama: judul || 'Bukti', sub: { PENGAJUAN: 'Bukti pembayaran', SETORAN: 'Bukti setoran', KEHADIRAN: 'Foto absen' }[sumber], ambil: function () { return API.panggil('bukti.ambil', { sumber: sumber, id: id }); } });
    },
    menuKartu: function (jangkar, a, p) {
      var d = kartuData(a, p), sibuk = function (pr) { return pr.catch(function (er) { MR.UI.galat(er); }); };
      U.menuTarik(jangkar, [
        { label: 'Unduh PDF (2 sisi)', ikon: 'file-down', fn: function () { sibuk(Kartu.unduhPdf(d)); } },
        { label: 'Unduh gambar depan', ikon: 'image', fn: function () { sibuk(Kartu.unduhPng(d, 'depan')); } },
        { label: 'Unduh gambar belakang', ikon: 'image', fn: function () { sibuk(Kartu.unduhPng(d, 'belakang')); } },
        { label: 'Cetak', ikon: 'printer', fn: function () { sibuk(Kartu.cetak(d)); } }
      ]);
    }
  };
  W.Keanggotaan = K;

  /* ================= Anggota ================= */
  function kartuAnggota(a, p, pilih) {
    var pn = Data.L().poin.get(a.profilId) || {}, tp = DB.t.TautanPortal.get(a.profilId);
    return '<a class="kd' + (a.kodeIti === pilih ? ' pilih' : '') + '" href="#/anggota/' + e(a.kodeIti) + '" data-pilih-id="' + e(a.kodeIti) + '"><div class="kd-atas">' + U.avatar(p) +
      '<div class="tumbuh"><div class="kd-nama">' + e(U.nm(p)) + '</div><div class="kd-sub">' + ikon('id-card', 'kecil') + ' ' + e(B.kodeAnggota(a)) + (a.kodeLama ? ' <span class="redup">· dulu ' + e(a.kodeLama.split(',').pop()) + '</span>' : '') + '</div></div></div>' +
      '<div class="kd-bawah"><span class="chip waktu">Sejak ' + e(U.tgl(a.tanggalAktif)) + '</span>' + (tp && tp.status === 'AKTIF' && tp.kartu === 'AKTIF' ? '<span class="chip isi">Kartu NFC</span>' : '') + '<span class="kanan angka-kecil">' + U.angka(pn.beku || pn.aktif) + ' poin' + (pn.beku ? ' beku' : '') + '</span></div></a>';
  }
  MR.Router.daftar('anggota', {
    judul: 'Anggota', kerangka: 'tabel',
    render: function (ctx) {
      var st = ctx.st, kel = kelompok(ctx.arg[0]), id0 = KELOMPOK[ctx.arg[0]] ? '' : ctx.arg[0] || '', q = B.normTeks(st.q || '').toUpperCase(); st.kel = kel;
      var semua = Array.from(DB.t.Anggota.values()).filter(function (a) { return DB.t.Profil.has(a.profilId); }), belum = semua.filter(function (a) { return !a.kode; }).length;
      var list = semua.filter(function (a) {
        if (kelompok(a.kodeIti) !== kel) return false;
        if (!q) return true;
        var inf = Data.T().info.get(a.profilId); return inf && inf.cari.indexOf(q) > -1;
      }).sort(function (a, b) { return B.kodeAnggota(a) < B.kodeAnggota(b) ? 1 : -1; });
      var pilih = id0 || (lebar() ? (list[0] || {}).kodeIti || '' : ''), tampil = list.slice(0, st.batas || 100), op = Sesi.op();
      ctx.el.innerHTML = (belum && op ? '<div class="pemberitahuan" style="margin-bottom:14px">' + ikon('info') + '<span><b>' + belum + ' anggota masih memakai kode lama.</b> Susun kode ITI-SM dan ITI-ST sesuai urutan bergabung. Pratinjaunya ditampilkan dulu.</span><button type="button" class="btn kecil primer" data-a="susun">Pratinjau</button></div>' : '') +
        '<div class="ruang' + (id0 ? ' ada-rincian' : '') + '"><section class="panel panel-daftar"><div class="panel-kepala"><h2>' + KELOMPOK[kel] + '</h2><div class="baris">' +
        (op ? '<button type="button" class="btn primer kecil" data-a="baru">' + ikon('badge-check', 'kecil') + 'Aktifkan</button>' : '') + '<button type="button" class="btn kecil ikon" data-a="menu" aria-label="Pilihan lain" title="Pilihan lain">' + ikon('ellipsis', 'kecil') + '</button></div></div>' +
        '<div class="tumpuk-8" style="padding:0 16px 10px"><div class="cari"><span>' + ikon('search') + '</span><input type="search" data-f="q" placeholder="Cari nama, kode, nomor lama, HP" value="' + e(st.q || '') + '"></div>' +
        Bar.html('kelompok-anggota', 'seg', Object.keys(KELOMPOK).map(function (k) { return '<a href="#/anggota/' + k + '" class="' + (k === kel ? 'aktif' : '') + '">' + KELOMPOK[k].replace('Shahib ', '') + '</a>'; }).join(''), { atr: 'role="group" aria-label="Kelompok anggota"' }).replace('class="bar ', 'class="bar hanya-sempit ') +
        '<small class="redup">' + U.angka(list.length) + ' anggota</small></div>' +
        '<div class="gulir" data-gulir>' + (tampil.length ? tampil.map(function (a) { return kartuAnggota(a, DB.t.Profil.get(a.profilId), pilih); }).join('') + (list.length > tampil.length ? '<button type="button" class="btn lebar-penuh" data-a="lagi">Tampilkan 100 lagi</button>' : '') :
          U.kosong('id-card', q ? 'Tidak ditemukan' : 'Belum ada anggota', q ? 'Periksa ejaan atau kode, atau cari di kelompok lain.' : { membership: 'Aktifkan Alumni atau Taklim menjadi Shahib Membership.', travelpreneur: 'Aktifkan agen menjadi Shahib Travelpreneur.', nonaktif: 'Anggota yang dinonaktifkan tampil di sini. Poinnya dibekukan, tidak hilang.' }[kel])) + '</div></section>' +
        '<section data-rincian-wadah></section></div>';
      var inp = ctx.el.querySelector('[data-f=q]');
      inp.addEventListener('input', MR.U.debounce(function () { st.q = inp.value; st.batas = 0; MR.Router.segarkanDiam(); }, 160));
      ctx.aksi({
        lagi: function () { st.batas = (st.batas || 100) + 100; MR.Router.segarkanDiam(); },
        baru: function () { U.pilihProfil({ judul: 'Pilih jamaah yang diaktifkan', awal: false }).then(function (p) { if (p && p.id) K.aktifkan(p, kel === 'travelpreneur' ? 'TRAVELPRENEUR' : ''); }); },
        susun: function () { AnggotaMassal.susunKode(); },
        menu: function (b) {
          U.menuTarik(b, [{ label: 'Unduh daftar (Excel)', ikon: 'download', fn: function () { unduhExcel(list, KELOMPOK[kel]); } }].concat(op ? [
            { label: 'Aktivasi massal dari Excel…', ikon: 'file-up', fn: function () { AnggotaMassal.impor(); } },
            { label: 'Buat magic link untuk semua…', ikon: 'link', mati: kel === 'nonaktif' || !list.length, fn: function () { Tautan.massal(list, KELOMPOK[kel]); } },
            { label: 'Isi kartu NFC berurutan…', ikon: 'nfc', mati: kel === 'nonaktif' || !list.length, fn: function () { Tautan.isiBerurutan(list.slice().reverse(), KELOMPOK[kel]); } },
            { label: 'Cetak kartu…', ikon: 'printer', mati: kel === 'nonaktif' || !list.length, fn: function () { location.hash = '#/cetak-kartu?jenis=' + (kel === 'travelpreneur' ? 'TRAVELPRENEUR' : 'MEMBERSHIP'); } }] : []));
        }
      });
      ctx.nanti(function () { Foto.isi(ctx.el); gambarAnggota(ctx, pilih); });
    },
    perbarui: function (ctx) {
      if (kelompok(ctx.arg[0]) !== ctx.st.kel) { ctx.st.batas = 0; return false; }
      var id = KELOMPOK[ctx.arg[0]] ? '' : ctx.arg[0] || '';
      ctx.el.querySelector('.ruang').classList.toggle('ada-rincian', !!id); gambarAnggota(ctx, id);
    }
  });
  function unduhExcel(list, judul) {
    var t = Data.L(), baris = list.map(function (a) {
      var p = DB.t.Profil.get(a.profilId) || {}, pn = t.poin.get(a.profilId) || {}, ak = DB.t.AkunPortal.get(a.profilId);
      return [B.kodeAnggota(a), a.kodeLama.split(',').join(', '), a.nomorLama, U.nm(p), a.profilId, U.jenisAnggota(a.jenis), a.status === 'AKTIF' ? 'Aktif' : p.wafat === 'WAFAT' ? 'Nonaktif (wafat)' : 'Nonaktif', a.tanggalAktif, B.fmtHp(p.hp), a.rekeningBsi, pn.aktif || 0, pn.tertahan || 0, ak ? (ak.aktif === 'YA' ? 'Aktif' : 'Nonaktif') : 'Belum'];
    });
    U.excel('Anggota ' + judul, 'Anggota', 'DAFTAR ANGGOTA · ' + judul.toUpperCase(), [['Kode anggota', 15], ['Kode lama', 16], ['Nomor lama', 14], ['Nama', 30], ['ID profil', 12], ['Jenis', 22], ['Status', 11], ['Bergabung', 13, 'tanggal'], ['Nomor HP', 16], ['Rekening BSI', 18], ['Poin aktif', 11, 'angka'], ['Poin tertahan', 13, 'angka'], ['Akun portal', 12]], baris);
  }
  function gambarAnggota(ctx, kode) {
    var w = ctx.el.querySelector('[data-rincian-wadah]'); if (!w) return;
    ctx.el.querySelectorAll('[data-pilih-id]').forEach(function (k) { k.classList.toggle('pilih', k.getAttribute('data-pilih-id') === kode); });
    var a = DB.t.Anggota.get(kode), p = a ? DB.t.Profil.get(a.profilId) : null;
    if (!a || !p) { w.innerHTML = '<div class="panel panel-rincian">' + U.kosong('id-card', 'Pilih anggota', 'ID Card, poin, rekening, dan akun portal tampil di sini.') + '</div>'; return; }
    var L = Data.L(), pn = L.poin.get(p.id) || { aktif: 0, tertahan: 0 }, ak = DB.t.AkunPortal.get(p.id), riw = [];
    try { riw = JSON.parse(a.riwayat || '[]'); } catch (x) { }
    var nm = { AKTIF: 'Diaktifkan', UBAH_JENIS: 'Jenis diubah', NONAKTIF: 'Dinonaktifkan', AKTIF_KEMBALI: 'Aktif kembali' };
    w.innerHTML = '<div class="panel panel-rincian"><a class="btn kecil kembali-hp" href="#/anggota/' + kelompok(kode) + '" style="margin-bottom:12px">' + ikon('arrow-left') + 'Kembali</a>' +
      '<div class="baris renggang bungkus" style="align-items:flex-start"><div class="tumbuh" style="flex:1 1 240px"><div class="baris bungkus"><h1>' + e(U.nm(p)) + '</h1><span class="status ' + (a.status === 'AKTIF' ? 'lengkap' : 'kurang') + '">' + (a.status === 'AKTIF' ? 'Aktif' : 'Nonaktif') + '</span></div>' +
      '<p class="redup" style="margin-top:6px">' + e(B.kodeAnggota(a)) + ' · ' + e(U.jenisAnggota(a.jenis)) + ' · <a href="#/jamaah/' + e(p.id) + '">' + e(p.id) + '</a></p></div>' +
      '<div class="baris bungkus"' + (p.wafat === 'WAFAT' ? ' hidden' : '') + '><button type="button" class="btn kecil primer" data-k="pdf">' + ikon('file-down', 'kecil') + 'Unduh ID Card</button><button type="button" class="btn kecil" data-k="cetak">' + ikon('printer', 'kecil') + 'Cetak</button>' +
      '<button type="button" class="btn kecil ikon" data-k="menu-kartu" aria-label="Pilihan ID Card">' + ikon('ellipsis', 'kecil') + '</button></div></div>' +
      (p.wafat === 'WAFAT' ? '<span class="kepala-anggota-alm"></span>' : '<div class="kartu-id" data-kartu></div>') +          /* kartunya sudah tidak berlaku */
      '<div class="info-grup" style="margin:6px 0 18px"><div><small>Bergabung</small><b>' + e(U.tgl(a.tanggalAktif)) + '</b></div><div><small>' + (pn.beku ? 'Poin dibekukan' : 'Poin aktif') + '</small><b><a href="#/poin/riwayat/' + e(p.id) + '">' + U.angka(pn.beku || pn.aktif) + '</a></b></div><div><small>Poin tertahan</small><b>' + U.angka(pn.tertahan) + '</b></div>' +
      (a.kodeLama || a.nomorLama ? '<div><small>Kode/nomor lama</small><b>' + e([a.kodeLama.split(',').join(', '), a.nomorLama].filter(Boolean).join(' · ')) + '</b></div>' : '') +
      '<div><small>Kartu dicetak</small><b>' + (CetakKartu.terakhir(a) ? e(CetakKartu.terakhir(a)) : '<span class="redup">Belum</span>') + '</b></div><div><small>Rekening BSI</small><b>' + U.nilai(a.rekeningBsi, 'Belum diisi') + '</b></div><div><small>Nomor HP</small><b>' + U.nilai(p.hp ? B.fmtHp(p.hp) : '') + '</b></div>' +
      '<div><small>Akun portal</small><b>' + (ak ? (ak.aktif === 'YA' ? (ak.terakhirMasuk ? 'Aktif · masuk ' + e(U.waktu(ak.terakhirMasuk)) : 'Aktif · belum pernah masuk') : 'Nonaktif') : '<span class="redup">Belum dibuat</span>') + '</b></div></div>' +
      (p.wafat === 'WAFAT' ? '<p class="pemberitahuan" style="margin-bottom:18px">' + ikon('flower-2') + '<span>Keanggotaan berakhir karena wafat' + (p.wafatTgl ? ' ' + e(B.fmtWafat(p.wafatTgl)) : '') + '. Kodenya tidak dipakai ulang dan poinnya dibekukan. Bila ternyata salah, batalkan status wafat dari <a class="tautan" href="#/jamaah/' + e(p.id) + '">profilnya</a>.</span></p>' : Sesi.op() ? '<div class="baris bungkus" style="margin-bottom:18px">' + (a.status === 'AKTIF' && a.jenis === 'MEMBERSHIP' ? '<button type="button" class="btn kecil" data-k="jenis">' + ikon('repeat', 'kecil') + 'Ubah ke Travelpreneur</button>' : '') +
        '<button type="button" class="btn kecil" data-k="data">' + ikon('pencil', 'kecil') + 'Tanggal & nomor lama</button><button type="button" class="btn kecil" data-k="rekening">' + ikon('landmark', 'kecil') + 'Rekening BSI</button>' +
        (ak ? '<button type="button" class="btn kecil" data-k="reset">' + ikon('key-round', 'kecil') + 'Reset password portal</button><button type="button" class="btn kecil" data-k="akun">' + (ak.aktif === 'YA' ? 'Nonaktifkan portal' : 'Aktifkan portal') + '</button>' :
          '<button type="button" class="btn kecil" data-k="buat-akun"' + (B.hpValid(p.hp) ? '' : ' disabled title="Lengkapi nomor HP dulu"') + '>' + ikon('user-round-plus', 'kecil') + 'Buat akun portal</button>') +
        '<button type="button" class="btn kecil ' + (a.status === 'AKTIF' ? 'bahaya' : '') + '" data-k="status">' + (a.status === 'AKTIF' ? 'Nonaktifkan' : 'Aktifkan kembali') + '</button></div>' : '') +
      (W.Tautan ? Tautan.htmlPanel(a, p) : '') +
      '<div class="ki"><div class="ki-kepala">' + ikon('history') + '<h3>Riwayat keanggotaan</h3></div>' + (riw.length ? '<ul class="linimasa">' + riw.slice().reverse().map(function (r, i) {
        return '<li class="' + (i === 0 ? 'utama' : '') + '"><b>' + e(nm[r.aksi] || r.aksi) + ' · ' + e(U.jenisAnggota(r.jenis)) + '</b><small>' + e(U.waktu(r.w)) + ' · ' + e((DB.t.Pengguna.get(r.oleh) || {}).nama || r.oleh) + (r.ket ? ' · ' + e(r.ket) : '') + '</small></li>';
      }).join('') + '</ul>' : '<p class="redup">Belum ada riwayat.</p>') + '</div></div>';
    if (p.wafat !== 'WAFAT') Kartu.pratinjau(w.querySelector('[data-kartu]'), kartuData(a, p)).catch(function () { });
    if (W.Tautan) Tautan.pasang(w, kode);
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-k]'); if (!b) return;
      var A = DB.t.Anggota.get(kode), P = DB.t.Profil.get(A.profilId), act = b.getAttribute('data-k');
      if (act === 'pdf') MR.UI.kerja(b, function () { return Kartu.unduhPdf(kartuData(A, P)); }).catch(function () { });
      else if (act === 'cetak') Kartu.cetak(kartuData(A, P)).catch(function (er) { MR.UI.galat(er); });
      else if (act === 'menu-kartu') K.menuKartu(b, A, P);
      else if (act === 'jenis') K.ubahJenis(A, P);
      else if (act === 'data') K.data(A);
      else if (act === 'rekening') K.rekening(A);
      else if (act === 'status') K.status(A);
      else if (act === 'buat-akun') K.akunPortal(P, false);
      else if (act === 'reset') K.akunPortal(P, true);
      else if (act === 'akun') { var ak2 = DB.t.AkunPortal.get(P.id); K.akunStatus(P, !(ak2 && ak2.aktif === 'YA')); }
    };
  }

  /* ================= Verifikasi ================= */
  function namaPengajuan(x) {
    if (x.profilId && DB.t.Profil.get(x.profilId)) return U.nm(DB.t.Profil.get(x.profilId));
    try { return JSON.parse(x.dataPemohon || '{}').nama || x.id; } catch (er) { return x.id; }
  }
  MR.Router.daftar('verifikasi', {
    judul: 'Verifikasi', kerangka: 'tabel',
    render: function (ctx) {
      var st = ctx.st; st.status = st.status || 'MENUNGGU';
      var semua = Array.from(DB.t.Pengajuan.values()), n = { MENUNGGU: 0, DISETUJUI: 0, DITOLAK: 0 };
      semua.forEach(function (x) { n[x.status] = (n[x.status] || 0) + 1; });
      var list = semua.filter(function (x) { return x.status === st.status; }).sort(function (a, b) { return st.status === 'MENUNGGU' ? (a.dibuat < b.dibuat ? -1 : 1) : (a.diubah < b.diubah ? 1 : -1); }).slice(0, 300);
      var pilih = ctx.arg[0] || (lebar() ? (list[0] || {}).id || '' : '');
      ctx.el.innerHTML = '<div class="ruang' + (ctx.arg[0] ? ' ada-rincian' : '') + '"><section class="panel panel-daftar"><div class="panel-kepala"><h2>Verifikasi</h2></div>' +
        '<div style="padding:0 16px 10px">' + Bar.html('status-verifikasi', 'seg', [['MENUNGGU', 'Menunggu'], ['DISETUJUI', 'Disetujui'], ['DITOLAK', 'Ditolak']].map(function (x) { return '<button type="button" data-a="status" data-v="' + x[0] + '" class="' + (st.status === x[0] ? 'aktif' : '') + '">' + x[1] + ' <span class="angka-kecil">' + (n[x[0]] || 0) + '</span></button>'; }).join(''), { atr: 'role="group" aria-label="Status pengajuan"' }) + '</div>' +
        '<div class="gulir" data-gulir>' + (list.length ? list.map(function (x) {
          var p = x.profilId ? DB.t.Profil.get(x.profilId) : null;
          return '<a class="kd' + (x.id === pilih ? ' pilih' : '') + '" href="#/verifikasi/' + e(x.id) + '" data-pilih-id="' + e(x.id) + '"><div class="kd-atas">' + U.avatar(p || { nama: namaPengajuan(x) }, p ? '' : 'emas') +
            '<div class="tumbuh"><div class="kd-nama">' + e(namaPengajuan(x)) + '</div><div class="kd-sub">' + ikon(x.sumber === 'LUAR' ? 'globe' : x.sumber === 'PORTAL' ? 'smartphone' : 'user-check', 'kecil') + ' ' + e(U.jenisAnggota(x.jenis)) + '</div></div></div>' +
            '<div class="kd-bawah"><span class="chip isi">' + e(SUMBER[x.sumber] || x.sumber) + '</span>' + (+x.nominal ? '<span class="chip">' + e(U.rupiah(x.nominal)) + '</span>' : '') + '<span class="chip waktu">' + e(U.waktu(x.dibuat)) + '</span></div></a>';
        }).join('') : U.kosong('shield-check', st.status === 'MENUNGGU' ? 'Tidak ada antrean' : 'Belum ada data', st.status === 'MENUNGGU' ? 'Pengajuan dari RM, portal agen, dan formulir luar tampil di sini.' : '')) + '</div></section>' +
        '<section data-rincian-wadah></section></div>';
      ctx.aksi({ status: function (b) { st.status = b.dataset.v; MR.Router.segarkanDiam(); } });
      ctx.nanti(function () { Foto.isi(ctx.el); gambarPengajuan(ctx, pilih); });
    },
    perbarui: function (ctx) { ctx.el.querySelector('.ruang').classList.toggle('ada-rincian', !!ctx.arg[0]); gambarPengajuan(ctx, ctx.arg[0] || ''); }
  });
  function gambarPengajuan(ctx, id) {
    var w = ctx.el.querySelector('[data-rincian-wadah]'); if (!w) return;
    ctx.el.querySelectorAll('[data-pilih-id]').forEach(function (k) { k.classList.toggle('pilih', k.getAttribute('data-pilih-id') === id); });
    var x = DB.t.Pengajuan.get(id);
    if (!x) { w.innerHTML = '<div class="panel panel-rincian">' + U.kosong('shield-check', 'Pilih pengajuan', 'Data pemohon, bukti bayar, dan tombol Setujui atau Tolak tampil di sini.') + '</div>'; return; }
    var p = x.profilId ? DB.t.Profil.get(x.profilId) : null, d = {};
    try { d = JSON.parse(x.dataPemohon || '{}'); } catch (er) { }
    var inf = p ? Data.T().info.get(p.id) : null, ag = p ? Data.T().agt.get(p.id) : null, menunggu = x.status === 'MENUNGGU' && Sesi.op();
    var baris = function (k, v) { return '<dt>' + e(k) + '</dt><dd>' + U.nilai(v) + '</dd>'; };
    w.innerHTML = '<div class="panel panel-rincian"><a class="btn kecil kembali-hp" href="#/verifikasi" style="margin-bottom:12px">' + ikon('arrow-left') + 'Kembali</a>' +
      '<div class="baris bungkus"><h1>' + e(namaPengajuan(x)) + '</h1><span class="status ' + (x.status === 'DISETUJUI' ? 'lengkap' : x.status === 'DITOLAK' ? 'kurang' : 'cek') + '">' + ({ MENUNGGU: 'Menunggu', DISETUJUI: 'Disetujui', DITOLAK: 'Ditolak' }[x.status]) + '</span></div>' +
      '<p class="redup" style="margin:6px 0 16px">' + e(x.id) + ' · ' + e(U.jenisAnggota(x.jenis)) + ' · ' + e(SUMBER[x.sumber] || x.sumber) + ' · ' + e(U.waktu(x.dibuat)) + (x.oleh && x.oleh !== 'publik' && !/^agt:/.test(x.oleh) ? ' · oleh ' + e((DB.t.Pengguna.get(x.oleh) || {}).nama || x.oleh) : '') + '</p>' +
      '<div class="grid-kartu dua">' +
      (p ? '<div class="ki"><div class="ki-kepala">' + ikon('user') + '<h3>Profil</h3><a class="btn kecil" href="#/jamaah/' + e(p.id) + '" style="margin-left:auto">Buka profil</a></div><div class="baris" style="gap:12px;margin-bottom:10px">' + U.avatar(p) + '<div><b>' + e(U.nm(p)) + '</b><br><small class="redup">' + e(p.id) + '</small></div></div>' +
        (inf ? U.chips(inf.label) : '') + '<dl class="bi-dua" style="margin-top:12px">' + baris('NIK', p.nik ? B.samarkanNik(p.nik) : '') + baris('Nomor HP', p.hp ? B.fmtHp(p.hp) : '') + baris('Keanggotaan', ag ? B.kodeAnggota(ag) + ' · ' + U.jenisAnggota(ag.jenis) + (ag.status !== 'AKTIF' ? ' (nonaktif)' : '') : 'Belum') + '</dl></div>' : '') +
      (x.sumber === 'LUAR' ? '<div class="ki"><div class="ki-kepala">' + ikon('globe') + '<h3>Data dari formulir</h3></div><dl class="bi-dua">' + baris('Nama', d.nama) + baris('NIK', d.nik) + baris('Nomor HP', d.hp ? B.fmtHp(d.hp) : '') + baris('Jenis kelamin', U.jk(d.jk)) +
        baris('Tempat, tanggal lahir', (d.tempatLahir ? B.judul(d.tempatLahir) + ', ' : '') + (d.tglLahir ? U.tgl(d.tglLahir, 'panjang') : '')) + baris('Alamat', d.alamat) + baris('Kabupaten/kota', d.kabupaten ? B.judul(d.kabupaten) : '') + baris('Email', d.email) + baris('Pekerjaan', d.pekerjaan) + baris('Diajak oleh', d.pengajak) + '</dl></div>' : '') +
      '<div class="ki"><div class="ki-kepala">' + ikon('receipt') + '<h3>Pembayaran & catatan</h3></div><dl class="bi-dua">' + baris('Biaya', +x.nominal ? U.rupiah(x.nominal) : 'Tanpa biaya') + baris('Catatan', x.catatan) +
        (x.status !== 'MENUNGGU' ? baris('Diverifikasi', (x.diverifikasiPada ? U.waktu(x.diverifikasiPada) : '') + (x.verifikator ? ' · ' + ((DB.t.Pengguna.get(x.verifikator) || {}).nama || x.verifikator) : '')) + baris('Kode ITI', x.kodeIti) : '') + '</dl>' +
        (x.buktiBayarId ? '<button type="button" class="btn kecil" data-v="bukti" style="margin-top:12px">' + ikon('image', 'kecil') + 'Lihat bukti bayar</button>' : (+x.nominal ? '<p class="pemberitahuan" style="margin-top:12px">' + ikon('triangle-alert') + 'Bukti bayar tidak ada.</p>' : '')) + '</div></div>' +
      (menunggu ? '<div class="ki" style="margin-top:16px" data-putusan><div class="ki-kepala">' + ikon('gavel') + '<h3>Putusan</h3></div>' +
        (x.sumber === 'LUAR' && !x.profilId ? '<div data-calon class="tumpuk-8" style="margin-bottom:12px"><p class="redup teks-kecil">Memeriksa profil dengan NIK atau HP yang sama…</p></div>' : '') +
        U.form([{ k: 'rekeningBsi', label: 'Rekening tabungan BSI (opsional)', ph: 'Isi bila rekening sudah ada' }, { k: 'catatan', label: 'Catatan (wajib bila ditolak)', jenis: 'area', baris: 2, maks: 500 }]) +
        '<div class="baris bungkus" style="margin-top:12px;justify-content:flex-end"><button type="button" class="btn bahaya" data-v="tolak">' + ikon('x', 'kecil') + 'Tolak</button><button type="button" class="btn primer" data-v="setujui">' + ikon('check', 'kecil') + 'Setujui & aktifkan</button></div></div>' : '') + '</div>';
    if (menunggu && x.sumber === 'LUAR' && !x.profilId) {
      API.panggil('pengajuan.calon', { id: x.id }, { diam: true }).then(function (r) {
        var c = w.querySelector('[data-calon]'); if (!c) return;
        c.innerHTML = r.calon.length ? '<b>Ditemukan profil yang mungkin sama</b><div class="cek-pil tumpuk">' + r.calon.map(function (k, i) { return '<label><input type="radio" name="calon" value="' + e(k.id) + '"' + (i === 0 ? ' checked' : '') + '>' + e(k.nama) + ' · ' + e(k.id) + ' <span class="chip isi">' + e(k.alasan) + '</span></label>'; }).join('') +
          '<label><input type="radio" name="calon" value="">Buat profil baru (bukan orang yang sama)</label></div>' : '<p class="redup teks-kecil">' + ikon('circle-check', 'kecil') + ' Tidak ada profil dengan NIK atau HP yang sama. Profil baru akan dibuat.</p>';
      }).catch(function (er) { var c = w.querySelector('[data-calon]'); if (c) c.innerHTML = '<p class="redup teks-kecil">' + e(er.message) + '</p>'; });
    }
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-v]'); if (!b) return;
      var X = DB.t.Pengajuan.get(id), act = b.getAttribute('data-v'), f = w.querySelector('[data-putusan] form'), dd = f ? U.bacaForm(f) : {};
      if (act === 'bukti') K.lihatBukti('PENGAJUAN', X.id, 'Bukti bayar ' + X.id);
      else if (act === 'tolak') MR.UI.kerja(b, function () { return T('pengajuan.tolak', { id: X.id, catatan: dd.catatan }); }, { form: f }).then(function () { MR.UI.toast('Pengajuan ditolak.', 'ok'); MR.Router.segarkanDiam(); }).catch(function () { });
      else if (act === 'setujui') {
        var pilihCalon = w.querySelector('input[name=calon]:checked'), body = { id: X.id, rekeningBsi: dd.rekeningBsi, catatan: dd.catatan };
        if (pilihCalon) { if (pilihCalon.value) body.profilId = pilihCalon.value; else body.buatBaru = true; } else if (X.sumber === 'LUAR' && !X.profilId) body.buatBaru = true;
        MR.UI.kerja(b, function () { return T('pengajuan.setujui', body); }, { form: f }).then(function (r) {
          MR.UI.toast(namaPengajuan(X) + ' aktif · ' + B.kodeAnggota(r.anggota), 'ok', { judul: 'Pengajuan disetujui' }); MR.Router.segarkanDiam();
        }).catch(function () { });
      }
    };
  }
})(window, document);
