/* =====================================================================
 * hal-klaim.js — v2.3.0: Katalog Klaim, Klaim Masuk, voucher, laporan klaim,
 * dan Pengaturan → Klaim poin.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e, R = W.Rapi;
  var JH = { BARANG: ['Barang', 'package'], VOUCHER: ['Voucher potongan umrah', 'ticket'], LAYANAN: ['Layanan', 'sparkles'], TIKET: ['Tiket event', 'calendar-check'], UNDIAN: ['Kupon undian', 'ticket'] };
  var SK = { DIAJUKAN: ['Diajukan', 'cek'], DISETUJUI: ['Disetujui', 'lengkap'], DIPROSES: ['Diproses', 'cek'], DIKIRIM: ['Dikirim', 'cek'], SIAP: ['Siap diambil', 'lengkap'], SELESAI: ['Selesai', 'lengkap'], DITOLAK: ['Ditolak', 'kurang'], DIBATALKAN: ['Dibatalkan', 'netral'] };
  var CARA = { AMBIL: 'Ambil di kantor', KIRIM: 'Dikirim', DIGITAL: 'Digital' }, KELOMPOK = { baru: ['Diajukan', ['DIAJUKAN']], jalan: ['Berjalan', ['DISETUJUI', 'DIPROSES', 'DIKIRIM', 'SIAP']], selesai: ['Selesai', ['SELESAI']], batal: ['Ditolak/batal', ['DITOLAK', 'DIBATALKAN']] };
  function aturan() { return Object.assign({ aktif: true, persetujuan: true, cara: ['AMBIL', 'KIRIM', 'DIGITAL'], batasBulan: 0, notifWa: false, nilaiPoin: 0 }, Data.pengaturanJson('klaim', {}) || {}); }
  function st1(x) { var s = SK[x.status] || [x.status, 'netral']; return '<span class="status ' + s[1] + '">' + (x.menang === 'YA' ? 'Pemenang undian' : x.status === 'SIAP' && x.jenis === 'VOUCHER' ? 'Voucher aktif' : x.status === 'SIAP' && x.jenis === 'UNDIAN' ? 'Kupon terbit' : s[0]) + '</span>'; }
  function hidup(x) { return x.status !== 'DITOLAK' && x.status !== 'DIBATALKAN'; }
  function hitung() { var o = {}; DB.t.Klaim.forEach(function (x) { if (hidup(x)) o[x.hadiahId] = (o[x.hadiahId] || 0) + 1; }); return o; }

  /* ================= Katalog ================= */
  Poin.sub.katalog = function (ctx) {
    var st = ctx.st, op = Sesi.op(), h = hitung(); st.kat = st.kat || 'AKTIF'; var semua = Array.from(DB.t.Hadiah.values()), nA = semua.filter(function (x) { return x.status === 'AKTIF'; }).length;
    var list = semua.filter(function (x) { return x.status === st.kat; }).sort(function (a, b) { return (+a.urutan || 0) - (+b.urutan || 0) || +a.poin - +b.poin; });
    ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Katalog Klaim</h1><p>Hadiah yang bisa ditukar anggota dengan poin di portal.</p></div><div class="aksi">' + (op ? '<a class="btn" href="#/pengaturan/klaim">' + ikon('settings') + 'Aturan klaim</a><button type="button" class="btn primer" data-a="baru">' + ikon('plus') + 'Tambah hadiah</button>' : '') + '</div></div>' +
      (aturan().aktif ? '' : '<p class="pemberitahuan" style="margin-bottom:12px">' + ikon('info') + '<span>Penukaran poin sedang ditutup di Pengaturan → Klaim poin.</span></p>') +
      Bar.html('status-hadiah', 'seg', [['AKTIF', 'Aktif', nA], ['DRAF', 'Draf', semua.length - nA]].map(function (x) { return '<button type="button" data-a="status" data-v="' + x[0] + '" class="' + (st.kat === x[0] ? 'aktif' : '') + '">' + x[1] + ' <span class="angka-kecil">' + x[2] + '</span></button>'; }).join(''), { atr: 'role="group" aria-label="Status hadiah"' }) +
      (list.length ? '<div class="kisi-kartu">' + list.map(function (x) {
        var j = JH[x.jenis] || JH.BARANG, tipis = x.stok !== '' && +x.stok <= 3;
        return '<article class="kt mt"><div class="mt-gambar">' + R.gambarDrive(x.gambarId, 480, x.nama, j[1]) + '</div><div class="kt-atas"><div class="tumbuh"><b>' + e(x.nama) + '</b><small>' + j[0] + ' · ' + R.kat(x.kategori) + '</small></div><span class="kt-poin">' + U.angka(x.poin) + '<small>poin</small></span></div>' +
          '<dl class="kt-info"><div><dt>Stok</dt><dd>' + (x.stok === '' ? 'Tanpa batas' : '<span class="' + (tipis ? 'teks-minus' : '') + '">' + U.angka(x.stok) + (+x.stok ? '' : ' (habis)') + '</span>') + '</dd></div><div><dt>Diklaim</dt><dd>' + U.angka(h[x.id] || 0) + ' kali</dd></div>' + (+x.nilaiRp ? '<div><dt>Nilai</dt><dd>' + U.rupiah(x.nilaiRp) + '</dd></div>' : '') + '<div><dt>Masa</dt><dd>' + e(R.masa(x.mulai, x.selesai)) + (R.lewat(x) ? ' <span class="status kurang">Berakhir</span>' : '') + '</dd></div></dl>' +
          '<div class="kt-kaki">' + (x.otomatis === 'YA' ? '<span class="chip isi">Langsung disetujui</span>' : '') + (op ? '<button type="button" class="btn kecil" style="margin-left:auto" data-a="ubah" data-id="' + e(x.id) + '">' + ikon('pencil', 'kecil') + 'Ubah</button>' : '') + '</div></article>';
      }).join('') + '</div>' : '<div class="ki" style="margin-top:14px">' + U.kosong('gift', st.kat === 'AKTIF' ? 'Katalog masih kosong' : 'Tidak ada draf', st.kat === 'AKTIF' ? 'Tambahkan barang, voucher potongan umrah, layanan, atau tiket event yang bisa ditukar poin.' : '') + '</div>');
    ctx.aksi({ status: function (b) { st.kat = b.dataset.v; MR.Router.segarkanDiam(); }, baru: function () { formHadiah(null); }, ubah: function (b) { formHadiah(DB.t.Hadiah.get(b.dataset.id)); } });
  };
  function formHadiah(x) {
    var d = x || { jenis: 'BARANG', status: 'DRAF', stok: '', batasAnggota: 0, masaVoucher: 180, nilaiRp: '' }, gb = null, pakai = x && Array.from(DB.t.Klaim.values()).some(function (k) { return k.hadiahId === x.id; }), a = aturan();
    var F = R.form(x ? 'Ubah hadiah' : 'Tambah hadiah', [
      { k: 'nama', label: 'Nama hadiah', wajib: true, maks: 100, nilai: d.nama }, { k: 'jenis', label: 'Jenis', jenis: 'pilih', kosong: false, opsi: Object.keys(JH).map(function (k) { return [k, JH[k][0]]; }), nilai: d.jenis, lebar: 'l2' }, { k: 'poin', label: 'Poin yang ditukar', jenis: 'angka', wajib: true, nilai: d.poin, lebar: 'l2' }, { k: 'stok', label: 'Stok', jenis: 'angka', nilai: d.stok, lebar: 'l2', bantu: 'Kosong = tanpa batas.' },
      { k: 'gambar', label: 'Foto', jenis: 'html', html: '<div class="baris bungkus"><button type="button" class="btn" data-gb>' + ikon('image') + (d.gambarId ? 'Ganti foto' : 'Pilih foto') + '</button><span class="redup teks-kecil" data-nama>JPG atau PNG. Dibagikan lewat link supaya tampil di portal.</span></div>' },
      { k: 'deskripsi', label: 'Deskripsi', jenis: 'area', baris: 3, maks: 1000, nilai: d.deskripsi }, { k: 'syarat', label: 'Syarat & ketentuan', jenis: 'area', baris: 2, maks: 1000, nilai: d.syarat },
      { k: 'nilaiRp', label: 'Nilai rupiah', jenis: 'angka', nilai: +d.nilaiRp || '', lebar: 'l3', bantu: 'Potongan voucher, atau harga barang untuk laporan.' }, { k: 'masaVoucher', label: 'Voucher berlaku (hari)', jenis: 'angka', nilai: d.masaVoucher || 180, lebar: 'l3' }, { k: 'batasAnggota', label: 'Maksimal per anggota', jenis: 'angka', nilai: d.batasAnggota || 0, lebar: 'l3', bantu: '0 = tanpa batas.' }, { k: 'kategori', label: 'Untuk siapa', jenis: 'pilih', kosong: false, opsi: R.KAT, nilai: d.kategori || '', lebar: 'l3' },
      { k: 'mulai', label: 'Mulai tampil', jenis: 'tanggal', nilai: d.mulai, lebar: 'l3' }, { k: 'selesai', label: 'Berakhir', jenis: 'tanggal', nilai: d.selesai, lebar: 'l3' }, { k: 'urutan', label: 'Urutan tampil', jenis: 'angka', nilai: d.urutan || 0, lebar: 'l3', bantu: 'Angka kecil tampil lebih dulu.' }, { k: 'status', label: 'Status', jenis: 'pilih', kosong: false, opsi: [['AKTIF', 'Aktif'], ['DRAF', 'Draf (belum tampil)']], nilai: d.status, lebar: 'l3' },
      { k: 'otomatis', label: 'Persetujuan', jenis: 'saklar', teks: a.persetujuan === false ? 'Semua klaim langsung disetujui (diatur di Pengaturan)' : 'Langsung disetujui tanpa admin', nilai: d.otomatis, mati: a.persetujuan === false }],
      function (v) { v.id = x ? x.id : ''; return (gb ? U.siapkanBerkas(gb, { maks: 1200 }) : Promise.resolve(null)).then(function (g) { return T('hadiah.simpan', { data: v, gambar: g ? { data: g.data, mime: g.mime } : null }, { batas: 120000 }); }); },
      { hapus: x && !pakai ? function () { return T('hadiah.hapus', { id: x.id }); } : null, pesanHapus: 'Hadiah "' + (x || {}).nama + '" belum pernah diklaim dan akan dihapus.' }), f = F.f;
    function atur() { f.querySelector('[data-k=masaVoucher]').hidden = f.jenis.value !== 'VOUCHER'; } f.jenis.onchange = atur; atur();
    f.querySelector('[data-gb]').onclick = function () { U.pilihBerkas({ accept: 'image/jpeg,image/png' }).then(function (fl) { if (fl) { gb = fl; f.querySelector('[data-nama]').textContent = fl.name; } }); };
  }

  /* ================= Klaim Masuk ================= */
  function kel(x) { return Object.keys(KELOMPOK).filter(function (k) { return KELOMPOK[k][1].indexOf(x.status) > -1; })[0]; }
  Poin.sub.klaim = {
    render: function (ctx) {
      var st = ctx.st, id = ctx.arg[1] || '', x0 = id && DB.t.Klaim.get(id), n = {}; Object.keys(KELOMPOK).forEach(function (k) { n[k] = 0; }); DB.t.Klaim.forEach(function (x) { n[kel(x)]++; });
      if (x0 && st._dariK !== id + x0.status) { st._dariK = id + x0.status; st.kkel = kel(x0); }       /* daftar mengikuti status klaim yang sedang dibuka */ st.kkel = st.kkel || (n.baru || !n.jalan ? 'baru' : 'jalan');
      st._kGambar = st.kkel; var q = B.normTeks(st.kq || '').toUpperCase(), T0 = Data.T(), list = Array.from(DB.t.Klaim.values()).filter(function (x) { var i = T0.info.get(x.profilId); return kel(x) === st.kkel && (!q || (x.id + ' ' + x.voucher + ' ' + (x.kupon || '') + ' ' + x.namaHadiah).toUpperCase().indexOf(q) > -1 || (i && i.cari.indexOf(q) > -1)); })
        .sort(function (a, b) { return st.kkel === 'baru' ? (a.dibuat < b.dibuat ? -1 : 1) : +b.diubah - +a.diubah; }), pilih = id || (W.innerWidth > 840 ? (list[0] || {}).id || '' : '');
      ctx.el.innerHTML = '<div class="ruang' + (id ? ' ada-rincian' : '') + '"><section class="panel panel-daftar"><div class="panel-kepala"><h2>Klaim Masuk</h2><button type="button" class="btn kecil ikon" data-a="excel" aria-label="Unduh Excel" title="Unduh Excel">' + ikon('download', 'kecil') + '</button></div><div class="tumpuk-8" style="padding:0 16px 10px"><div class="cari"><span>' + ikon('search') + '</span><input type="search" data-f="q" placeholder="Nama, hadiah, atau kode voucher" value="' + e(st.kq || '') + '"></div>' +
        Bar.html('status-klaim', 'seg', Object.keys(KELOMPOK).map(function (k) { return '<button type="button" data-a="kel" data-v="' + k + '" class="' + (st.kkel === k ? 'aktif' : '') + '">' + KELOMPOK[k][0] + (n[k] ? ' <span class="angka-kecil">' + n[k] + '</span>' : '') + '</button>'; }).join(''), { atr: 'role="group" aria-label="Status klaim"' }) + '</div><div class="gulir" data-gulir>' +
        (list.length ? list.slice(0, 200).map(function (x) { var p = DB.t.Profil.get(x.profilId) || { nama: x.profilId }; return '<a class="kd' + (x.id === pilih ? ' pilih' : '') + '" href="#/poin/klaim/' + e(x.id) + '" data-pilih-id="' + e(x.id) + '"><div class="kd-atas">' + U.avatar(p) + '<div class="tumbuh"><div class="kd-nama">' + e(U.nm(p)) + '</div><div class="kd-sub">' + e(x.namaHadiah) + '</div></div></div><div class="kd-bawah">' + st1(x) + '<span class="chip waktu">' + U.angka(x.poin) + ' poin · ' + e(U.waktu(x.dibuat)) + '</span></div></a>'; }).join('') : U.kosong('inbox', q ? 'Tidak ditemukan' : 'Tidak ada', st.kkel === 'baru' && !q ? 'Klaim yang diajukan anggota dari portal tampil di sini.' : '')) + '</div></section><section data-rincian-wadah></section></div>';
      ctx.el.querySelector('[data-f=q]').addEventListener('input', MR.U.debounce(function () { st.kq = this.value; MR.Router.segarkanDiam(); }, 180));
      ctx.aksi({ kel: function (b) { st.kkel = b.dataset.v; if (/klaim\/./.test(location.hash)) location.hash = '#/poin/klaim'; else MR.Router.segarkanDiam(); }, excel: excelKlaim });
      ctx.nanti(function () { Foto.isi(ctx.el); gambarKlaim(ctx, pilih); });
    },
    perbarui: function (ctx) { var id = ctx.arg[1] || ''; if (ctx.st._kGambar !== ctx.st.kkel) return false; if (id && DB.t.Klaim.get(id) && kel(DB.t.Klaim.get(id)) !== ctx.st.kkel) return false; ctx.el.querySelector('.ruang').classList.toggle('ada-rincian', !!id); gambarKlaim(ctx, id); }
  };
  function gambarKlaim(ctx, id) {
    var w = ctx.el.querySelector('[data-rincian-wadah]'); if (!w) return; ctx.el.querySelectorAll('[data-pilih-id]').forEach(function (k) { k.classList.toggle('pilih', k.getAttribute('data-pilih-id') === id); });
    var x = DB.t.Klaim.get(id); if (!x) { w.innerHTML = '<div class="panel panel-rincian">' + U.kosong('gift', 'Pilih klaim', 'Rincian dan tindakannya tampil di sini.') + '</div>'; return; }
    var p = DB.t.Profil.get(x.profilId) || { nama: x.profilId }, riw = [], g = x.dipakaiGrup && DB.t.Grup.get(x.dipakaiGrup), op = Sesi.op(), V = x.jenis === 'VOUCHER', lewat = V && x.voucherSampai && x.voucherSampai < B.hariIni() && x.status === 'SIAP'; try { riw = JSON.parse(x.riwayat || '[]'); } catch (er) { }
    var tb = function (s, ik, l, k) { return '<button type="button" class="btn kecil ' + (k || '') + '" data-k="' + s + '">' + ikon(ik, 'kecil') + l + '</button>'; }, info = function (l, v) { return '<div><small>' + l + '</small><b>' + v + '</b></div>'; }, aksi = '';
    if (op) {
      if (x.status === 'DIAJUKAN') aksi = tb('DISETUJUI', 'check', 'Setujui', 'primer') + tb('DITOLAK', 'x', 'Tolak', 'bahaya');
      else if (x.jenis === 'UNDIAN') aksi = x.status === 'SIAP' ? tb('kupon', 'ticket', 'Buka Kupon Undian', 'primer') + tb('DIBATALKAN', 'ban', 'Batalkan', 'bahaya') : '';
      else if (V && x.status === 'SIAP') aksi = tb('voucher', 'ticket-check', 'Tandai sudah dipakai', 'primer') + tb('DIBATALKAN', 'ban', 'Batalkan', 'bahaya');
      else if (x.status === 'DISETUJUI' || x.status === 'DIPROSES') aksi = (x.status === 'DISETUJUI' ? tb('DIPROSES', 'loader', 'Diproses') : '') + (x.cara === 'KIRIM' ? tb('DIKIRIM', 'truck', 'Dikirim', 'primer') : tb('SIAP', 'package-check', 'Siap diambil', 'primer')) + tb('SELESAI', 'circle-check', 'Selesai') + tb('DIBATALKAN', 'ban', 'Batalkan', 'bahaya');
      else if (x.status === 'DIKIRIM' || x.status === 'SIAP') aksi = tb('SELESAI', 'circle-check', 'Selesai diserahkan', 'primer') + tb('DIBATALKAN', 'ban', 'Batalkan', 'bahaya');
      if (hidup(x) && B.hpValid(p.hp)) aksi += tb('wa', 'message-circle', 'WhatsApp');
    }
    w.innerHTML = '<div class="panel panel-rincian"><a class="btn kecil kembali-hp" href="#/poin/klaim" style="margin-bottom:12px">' + ikon('arrow-left') + 'Kembali</a><div class="baris bungkus"><h1>' + e(x.namaHadiah) + '</h1>' + st1(x) + (lewat ? '<span class="status kurang">Kedaluwarsa</span>' : '') + '</div><p class="redup" style="margin-top:6px"><a href="#/poin/riwayat/' + e(x.profilId) + '">' + e(U.nm(p)) + '</a> · ' + e(Poin.ketAnggota(x.profilId)) + ' · ' + e(x.id) + '</p>' +
      (aksi ? '<div class="baris bungkus" style="margin:14px 0">' + aksi + '</div>' : '') + (x.alasan ? '<p class="pemberitahuan" style="margin:12px 0">' + ikon('info') + '<span>' + e(x.alasan) + '</span></p>' : '') +
      (x.voucher ? '<div class="voucher"><small>Kode voucher</small><b class="angka">' + e(x.voucher) + '</b><span>' + (+x.nilaiRp ? U.rupiah(x.nilaiRp) + ' · ' : '') + (x.dipakaiPada ? 'dipakai ' + e(U.waktu(x.dipakaiPada)) + (g ? ' untuk ' + e(g.nama) : '') : 'berlaku sampai ' + e(U.tgl(x.voucherSampai))) + '</span></div>' : '') +
      (x.kupon ? '<div class="voucher"><small>Nomor kupon undian</small><b class="angka">' + e(x.kupon) + '</b><span>' + (x.menang === 'YA' ? 'Pemenang, ditandai ' + e(U.waktu(x.menangPada)) : 'ikut diundi kantor') + '</span></div>' : '') +
      '<div class="info-grup" style="margin:14px 0">' + info('Poin', U.angka(x.poin)) + info('Jenis', (JH[x.jenis] || ['—'])[0]) + info('Cara serah', CARA[x.cara] || '—') + (x.resi ? info('Resi/kurir', e(x.resi)) : '') + info('Diajukan', e(U.waktu(x.dibuat))) + (x.buktiId ? info('Bukti serah', '<button type="button" class="tautan" data-k="bukti">Lihat</button>') : '') + '</div>' +
      (x.alamat ? '<div class="ki" style="margin-bottom:12px"><div class="ki-kepala">' + ikon('map-pin') + '<h3>Alamat kirim</h3></div><p>' + e(x.alamat) + '</p><p class="redup" style="margin-top:4px">' + e(U.nm(p)) + ' · ' + e(B.fmtHp(p.hp)) + '</p></div>' : '') + (x.catatan ? '<div class="ki" style="margin-bottom:12px"><div class="ki-kepala">' + ikon('sticky-note') + '<h3>Catatan anggota</h3></div><p>' + e(x.catatan) + '</p></div>' : '') +
      '<div class="ki"><div class="ki-kepala">' + ikon('history') + '<h3>Perjalanan klaim</h3></div><ul class="linimasa">' + riw.slice().reverse().map(function (r, i) { return '<li class="' + (i ? '' : 'utama') + '"><b>' + ((SK[r.s] || [r.s])[0]) + '</b><small>' + e(U.waktu(r.w)) + ' · ' + e(r.oleh === 'anggota' ? 'anggota' : r.oleh === 'otomatis' ? 'otomatis' : (DB.t.Pengguna.get(r.oleh) || {}).nama || r.oleh) + (r.ket ? ' · ' + e(r.ket) : '') + '</small></li>'; }).join('') + '</ul></div></div>';
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-k]'); if (!b) return; var s = b.dataset.k;
      if (s === 'bukti') U.lihatBerkas({ nama: 'Bukti serah', sub: e(x.namaHadiah), ambil: function () { return API.panggil('bukti.ambil', { sumber: 'KLAIM', id: x.id }); } });
      else if (s === 'wa' && p.wafat) Pesan.tulis(p, 'Kirim WhatsApp', U.pesanSapa(p, 'Mengenai klaim ' + x.namaHadiah + ' (' + x.id + '), '));
      else if (s === 'wa') U.bukaWa(p, U.pesanSapa(p, 'Mengenai klaim ' + x.namaHadiah + ' (' + x.id + '), '));
      else if (s === 'kupon') { location.hash = '#/poin/kupon'; }
      else if (s === 'voucher') pakaiVoucher(x, lewat);
      else if (s === 'DITOLAK' || s === 'DIBATALKAN') tanya(s === 'DITOLAK' ? 'Tolak klaim' : 'Batalkan klaim', 'Poin dan stok kembali. Alasan tampil di portal anggota.', [{ k: 'alasan', label: 'Alasan', jenis: 'area', baris: 3, wajib: true, maks: 300 }], s === 'DITOLAK' ? 'Tolak' : 'Batalkan klaim', true, function (v) { return ubah(x, s, v); });
      else if (s === 'DIKIRIM') tanya('Tandai dikirim', '', [{ k: 'resi', label: 'Nomor resi atau nama kurir', wajib: true, maks: 60 }], 'Simpan', false, function (v) { return ubah(x, s, v); });
      else if (s === 'SELESAI') { var bk = null, m = tanya('Selesai diserahkan', 'Foto bukti serah boleh dikosongkan.', [{ k: 'ket', label: 'Catatan (opsional)', maks: 200, ph: 'Diterima oleh…' }], 'Selesai', false, function (v) { return (bk ? U.siapkanBerkas(bk) : Promise.resolve(null)).then(function (g2) { v.bukti = g2 ? { data: g2.data, mime: g2.mime } : null; return ubah(x, s, v); }); }); var a = D.createElement('button'); a.type = 'button'; a.className = 'btn'; a.style.marginTop = '12px'; a.innerHTML = ikon('camera') + 'Foto bukti serah'; a.onclick = function () { U.pilihBerkas({ accept: 'image/jpeg,image/png' }).then(function (fl) { if (fl) { bk = fl; a.innerHTML = ikon('circle-check') + e(fl.name); } }); }; m.el.querySelector('.ov-isi').appendChild(a); }
      else MR.UI.kerja(b, function () { return ubah(x, s, {}); }).catch(function () { });
    };
  }
  function ubah(x, status, v) { return T('klaim.ubah', Object.assign({ id: x.id, status: status }, v), { batas: 120000 }).then(function (r) { MR.Router.segarkanDiam(); MR.UI.toast('Klaim ' + SK[r.klaim[0].status][0].toLowerCase() + '.', 'ok'); return r; }); }
  function tanya(judul, sub, defs, ok, bahaya, fn) {
    var m = MR.UI.modal({ judul: judul, sub: sub, sempit: true, isi: U.form(defs), kaki: '<button type="button" class="btn" data-tutup>Kembali</button><button type="button" class="btn ' + (bahaya ? 'bahaya' : 'primer') + '" data-ok>' + ok + '</button>' });
    m.el.querySelector('[data-ok]').onclick = function () { var f = m.el.querySelector('form'); MR.UI.kerja(this, function () { return fn(U.bacaForm(f)); }, { form: f }).then(function () { m.tutup(); MR.Router.segarkanDiam(); }).catch(function () { }); };
    return m;
  }
  function pakaiVoucher(x, lewat) {
    var hari = B.hariIni(), g = Array.from(DB.t.Grup.values()).filter(function (y) { return y.arsip !== 'YA' && y.tanggal >= B.tambahHari(hari, -30); }).sort(function (a, b) { return a.tanggal < b.tanggal ? -1 : 1; });
    if (!g.length) { MR.UI.toast('Belum ada grup keberangkatan mendatang.', 'warn'); return; }
    tanya('Voucher sudah dipakai', e(x.voucher) + (lewat ? ' · masa berlakunya sudah habis' : ''), [{ k: 'grupId', label: 'Untuk grup keberangkatan', jenis: 'pilih', wajib: true, opsi: g.map(function (y) { return [y.id, U.tgl(y.tanggal) + ' · ' + y.nama]; }) }], lewat ? 'Tetap tandai dipakai' : 'Tandai dipakai', false, function (v) { return T('klaim.voucher', { id: x.id, grupId: v.grupId, tetap: lewat }).then(function (r) { MR.UI.toast('Voucher ditandai sudah dipakai.', 'ok'); return r; }); });
  }
  function excelKlaim() {
    U.excel('Laporan klaim poin', 'Klaim', 'LAPORAN KLAIM POIN', [['Nomor', 12], ['Diajukan', 18], ['Nama', 30], ['Kode anggota', 15], ['Hadiah', 28], ['Jenis', 20], ['Poin', 10, 'angka'], ['Nilai (Rp)', 14, 'angka'], ['Status', 14], ['Cara serah', 16], ['Resi', 16], ['Voucher / kupon', 20], ['Berlaku s.d.', 13, 'tanggal'], ['Dipakai grup', 26], ['Alasan', 26]],
      Array.from(DB.t.Klaim.values()).sort(function (a, b) { return a.dibuat < b.dibuat ? 1 : -1; }).map(function (x) { return [x.id, x.dibuat, U.nm(DB.t.Profil.get(x.profilId)), B.kodeAnggota(Data.T().agt.get(x.profilId) || {}), x.namaHadiah, (JH[x.jenis] || [''])[0], +x.poin, +x.nilaiRp || '', (SK[x.status] || [''])[0], CARA[x.cara] || '', x.resi, x.voucher || x.kupon, x.voucherSampai, (DB.t.Grup.get(x.dipakaiGrup) || {}).nama || '', x.alasan]; }));
  }

  /* ================= laporan klaim di Ringkasan Poin ================= */
  Poin.laporanKlaim = function () {
    var hari = B.hariIni(), per = {}, bln = [], sum = {}, tipis = [], nilai = 0; for (var i = 5; i >= 0; i--) { var b = B.tambahBulan(hari.slice(0, 7) + '-01', -i).slice(0, 7); bln.push(b); sum[b] = 0; }
    DB.t.Klaim.forEach(function (x) { if (!hidup(x)) return; per[x.namaHadiah] = (per[x.namaHadiah] || 0) + 1; var b2 = String(x.dibuat).slice(0, 7); if (sum[b2] !== undefined) sum[b2] += +x.poin || 0; nilai += +x.nilaiRp || 0; });
    DB.t.Hadiah.forEach(function (x) { if (x.status === 'AKTIF' && x.stok !== '' && +x.stok <= 3) tipis.push(x); });
    var laris = Object.keys(per).sort(function (a, b) { return per[b] - per[a]; }).slice(0, 5); if (!laris.length && !tipis.length) return '';
    return '<div class="grid g2" style="margin-top:14px"><div class="ki"><div class="ki-kepala">' + ikon('chart-column') + '<h3>Poin ditukar per bulan</h3></div>' + Grafik.kolom(bln.map(function (x) { return { label: B.BULAN[+x.slice(5) - 1].slice(0, 3), nilai: sum[x], ket: B.BULAN[+x.slice(5) - 1] + ' ' + x.slice(0, 4) }; }), { judul: 'Poin ditukar', satuan: 'poin' }) + (nilai ? '<p class="redup teks-kecil" style="margin-top:8px">Nilai semua hadiah yang diklaim: ' + U.rupiah(nilai) + '</p>' : '') + '</div>' +
      '<div class="ki"><div class="ki-kepala">' + ikon('gift') + '<h3>Hadiah paling diminati</h3><a class="btn kecil" style="margin-left:auto" href="#/poin/klaim">Klaim Masuk</a></div>' + (laris.length ? Grafik.batang(laris.map(function (k) { return { label: k, nilai: per[k] }; })) : '<p class="redup">Belum ada klaim.</p>') + (tipis.length ? '<p class="pemberitahuan" style="margin-top:12px">' + ikon('triangle-alert') + '<span>Stok menipis: ' + tipis.slice(0, 5).map(function (x) { return '<a href="#/poin/katalog">' + e(x.nama) + '</a> (' + x.stok + ')'; }).join(', ') + '</span></p>' : '') + '</div></div>';
  };

  /* ================= Pengaturan → Klaim poin ================= */
  W.Atur.klaim = function (w) {
    var a = aturan(), wa = Data.pengaturan('waAktif') === 'YA';
    w.innerHTML = '<p class="redup" style="margin-bottom:14px">Klaim hanya untuk anggota aktif. Poin dipotong saat diajukan dan kembali utuh bila ditolak atau dibatalkan.</p><div class="ki">' + U.form([
      { k: 'aktif', label: 'Penukaran poin', jenis: 'saklar', teks: 'Dibuka di portal', nilai: a.aktif, lebar: 'l3' }, { k: 'persetujuan', label: 'Persetujuan', jenis: 'saklar', teks: 'Klaim menunggu persetujuan admin', nilai: a.persetujuan, lebar: 'l3' }, { k: 'cara', label: 'Cara serah yang bisa dipilih', jenis: 'cek', opsi: [['AMBIL', CARA.AMBIL], ['KIRIM', CARA.KIRIM]], nilai: a.cara.join(','), bantu: 'Voucher dan kupon undian selalu digital.' },
      { k: 'batasBulan', label: 'Batas klaim per bulan', jenis: 'angka', nilai: a.batasBulan, lebar: 'l3', bantu: 'Per anggota. 0 = tanpa batas.' }, { k: 'nilaiPoin', label: 'Perkiraan nilai 1 poin (Rp)', jenis: 'angka', nilai: a.nilaiPoin, lebar: 'l3', bantu: 'Hanya untuk laporan. 0 = tidak ditampilkan.' }, { k: 'notifWa', label: 'Kabar WhatsApp', jenis: 'saklar', teks: 'Beri tahu anggota tiap status berubah', nilai: a.notifWa, bantu: wa ? '' : 'Butuh token Fonnte di WhatsApp otomatis.' }]) + '</div><div class="baris bungkus" style="margin-top:14px"><button type="button" class="btn primer" data-s="simpan">' + ikon('save') + 'Simpan</button><a class="btn" href="#/poin/katalog">' + ikon('gift') + 'Buka katalog</a></div>';
    w.onclick = function (ev) { var b = ev.target.closest('[data-s=simpan]'); if (!b) return; var f = w.querySelector('form'), d = U.bacaForm(f); if (!d.cara) { MR.UI.tandaiGalat(f, { cara: 'Pilih minimal satu.' }); return; } W.PengaturanUmum.simpan(b, { klaim: { aktif: d.aktif === 'YA', persetujuan: d.persetujuan === 'YA', cara: d.cara.split(',').concat('DIGITAL'), batasBulan: +d.batasBulan || 0, nilaiPoin: +d.nilaiPoin || 0, notifWa: d.notifWa === 'YA' } }, null, 'Aturan klaim disimpan.').catch(function () { }); };
  };
})(window, document);
