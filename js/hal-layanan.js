/* =====================================================================
 * hal-layanan.js — Rilis 4: Setoran (tabungan & DP, bukan akuntansi)
 * dan Follow Up Relationship Manager (status, jadwal, kinerja vs target).
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;
  function lebar() { return W.innerWidth > 840; }
  var JENIS = { TABUNGAN: 'Tabungan umrah', DP: 'DP' };

  /* ================= Setoran ================= */
  function ringkasSetoran(list) {
    var o = { tab: 0, dp: 0, n: 0, akhir: '' };
    (list || []).forEach(function (s) { if (s.status !== 'SAH') return; o.n++; if (s.jenis === 'TABUNGAN') o.tab += +s.nominal || 0; else o.dp += +s.nominal || 0; if (s.tanggal > o.akhir) o.akhir = s.tanggal; });
    return o;
  }
  function catatSetoran(p, lama) {
    var bukti = null;
    var m = MR.UI.modal({ judul: lama ? 'Ubah setoran' : 'Catat setoran', sub: e(p.nama) + ' · ' + e(p.id), sempit: true,
      isi: U.form([
        { k: 'jenis', label: 'Jenis', jenis: 'pilih', kosong: false, opsi: [['TABUNGAN', 'Tabungan umrah'], ['DP', 'DP (titip dana tanpa program tabungan)']], nilai: lama ? lama.jenis : 'TABUNGAN' },
        { k: 'tanggal', label: 'Tanggal setor', jenis: 'tanggal', nilai: lama ? lama.tanggal : B.hariIni(), wajib: true },
        { k: 'nominal', label: 'Nominal (Rp)', nilai: lama ? (+lama.nominal).toLocaleString('id-ID') : '', ph: '500.000', wajib: true },
        { k: 'keterangan', label: 'Keterangan (opsional)', maks: 200, nilai: lama ? lama.keterangan : '' },
        { k: 'bukti', label: 'Bukti setor (opsional)', jenis: 'html', html: '<div class="baris bungkus"><button type="button" class="btn kecil" data-bukti>' + ikon('paperclip', 'kecil') + 'Pilih berkas</button><span class="redup teks-kecil" data-nama-bukti>' + (lama && lama.buktiId ? 'Sudah ada bukti' : 'JPG, PNG, atau PDF') + '</span></div>' }
      ]) + '<p class="redup teks-kecil" style="margin-top:10px">Catatan ini bukan akuntansi. Invoice dan tagihan tetap di ERA HAJJ.</p>',
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>Simpan</button>' });
    var inpN = m.el.querySelector('[name=nominal]'); inpN.setAttribute('inputmode', 'numeric');
    inpN.addEventListener('input', function () { var d = inpN.value.replace(/\D/g, ''); inpN.value = d ? (+d).toLocaleString('id-ID') : ''; });
    m.el.querySelector('[data-bukti]').onclick = function () {
      U.pilihBerkas({}).then(function (f) { return U.siapkanBerkas(f); }).then(function (b) { bukti = b; m.el.querySelector('[data-nama-bukti]').textContent = b.nama; }).catch(function (er) { MR.UI.galat(er); });
    };
    return new Promise(function (selesai) {
      m.el.querySelector('[data-ok]').onclick = function () {
        var f = m.el.querySelector('form'), d = U.bacaForm(f);
        d.profilId = p.id; if (lama) d.id = lama.id; d.nominal = d.nominal.replace(/\D/g, '');
        MR.UI.kerja(this, function () { return T('setoran.simpan', { data: d, bukti: bukti ? { data: bukti.data, mime: bukti.mime, nama: bukti.nama } : null }); }, { form: f }).then(function (r) {
          m.tutup(); MR.UI.toast('Setoran ' + U.rupiah(r.setoran.nominal) + ' tercatat.', 'ok'); MR.Router.segarkanDiam(); selesai(r);
        }).catch(function () { });
      };
    });
  }
  function batalSetoran(s) {
    var m = MR.UI.modal({ judul: 'Batalkan setoran', sub: U.rupiah(s.nominal) + ' · ' + U.tgl(s.tanggal), sempit: true, isi: U.form([{ k: 'alasan', label: 'Alasan pembatalan', jenis: 'area', baris: 2, wajib: true, maks: 200 }]),
      kaki: '<button type="button" class="btn" data-tutup>Kembali</button><button type="button" class="btn bahaya" data-ok>Batalkan setoran</button>' });
    m.el.querySelector('[data-ok]').onclick = function () {
      var f = m.el.querySelector('form'), d = U.bacaForm(f);
      MR.UI.kerja(this, function () { return T('setoran.batal', { id: s.id, alasan: d.alasan }); }, { form: f }).then(function () { m.tutup(); MR.UI.toast('Setoran dibatalkan.', 'ok'); MR.Router.segarkanDiam(); }).catch(function () { });
    };
  }
  MR.Router.daftar('setoran', {
    judul: 'Setoran', kerangka: 'tabel',
    render: function (ctx) {
      var st = ctx.st; st.jenis = st.jenis || 'semua';
      var L = Data.L(), q = B.normTeks(st.q || '').toUpperCase(), bulan = B.hariIni().slice(0, 7), totalBulan = 0, nBulan = {};
      var orang = [];
      L.setoran.forEach(function (list, pid) {
        var p = DB.t.Profil.get(pid); if (!p) return;
        list.forEach(function (s) { if (s.status === 'SAH' && s.tanggal.slice(0, 7) === bulan) { totalBulan += +s.nominal || 0; nBulan[pid] = 1; } });
        var r = ringkasSetoran(list);
        if (st.jenis === 'TABUNGAN' && !r.tab) return; if (st.jenis === 'DP' && !r.dp) return;
        if (q && (B.normTeks(p.nama) + ' ' + p.id + ' ' + (p.nik || '')).toUpperCase().indexOf(q) < 0) return;
        orang.push({ p: p, r: r });
      });
      orang.sort(function (a, b) { return a.r.akhir < b.r.akhir ? 1 : -1; });
      var pilih = ctx.arg[0] || (lebar() ? (orang[0] || { p: {} }).p.id || '' : '');
      ctx.el.innerHTML = '<div class="ruang' + (ctx.arg[0] ? ' ada-rincian' : '') + '"><section class="panel panel-daftar"><div class="panel-kepala"><h2>Setoran</h2><div class="baris">' +
        '<button type="button" class="btn kecil ikon" data-a="excel" aria-label="Unduh Excel" title="Unduh Excel">' + ikon('download', 'kecil') + '</button>' +
        (Sesi.op() ? '<button type="button" class="btn kecil ikon" data-a="impor" aria-label="Impor Excel" title="Impor dari Excel">' + ikon('file-up', 'kecil') + '</button><button type="button" class="btn primer kecil" data-a="baru">' + ikon('plus', 'kecil') + 'Catat</button>' : '') + '</div></div>' +
        '<div class="tumpuk-8" style="padding:0 16px 10px"><div class="ringkas-mini"><div><small>Bulan ini</small><b>' + e(U.rupiah(totalBulan)) + '</b></div><div><small>Penyetor bulan ini</small><b>' + Object.keys(nBulan).length + '</b></div></div>' +
        '<div class="cari"><span>' + ikon('search') + '</span><input type="search" data-f="q" placeholder="Cari nama, ID, NIK" value="' + e(st.q || '') + '"></div>' +
        '<div class="seg">' + [['semua', 'Semua'], ['TABUNGAN', 'Tabungan'], ['DP', 'DP']].map(function (x) { return '<button type="button" data-a="jenis" data-v="' + x[0] + '" class="' + (st.jenis === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join('') + '</div></div>' +
        '<div class="gulir" data-gulir>' + (orang.length ? orang.slice(0, st.batas || 100).map(function (o) {
          return '<a class="kd' + (o.p.id === pilih ? ' pilih' : '') + '" href="#/setoran/' + e(o.p.id) + '" data-pilih-id="' + e(o.p.id) + '"><div class="kd-atas">' + U.avatar(o.p) + '<div class="tumbuh"><div class="kd-nama">' + e(o.p.nama) + '</div><div class="kd-sub">' + ikon('wallet', 'kecil') + ' ' + o.r.n + ' setoran · terakhir ' + e(U.tgl(o.r.akhir)) + '</div></div></div>' +
            '<div class="kd-bawah">' + (o.r.tab ? '<span class="chip isi">Tabungan ' + e(U.rupiah(o.r.tab)) + '</span>' : '') + (o.r.dp ? '<span class="chip isi">DP ' + e(U.rupiah(o.r.dp)) + '</span>' : '') + '</div></a>';
        }).join('') + (orang.length > (st.batas || 100) ? '<button type="button" class="btn lebar-penuh" data-a="lagi">Tampilkan 100 lagi</button>' : '') :
          U.kosong('wallet', q ? 'Tidak ditemukan' : 'Belum ada setoran', Sesi.op() ? 'Catat setoran tabungan umrah atau DP, atau impor dari Excel.' : '')) + '</div></section><section data-rincian-wadah></section></div>';
      var inp = ctx.el.querySelector('[data-f=q]');
      inp.addEventListener('input', MR.U.debounce(function () { st.q = inp.value; MR.Router.segarkanDiam(); }, 160));
      ctx.aksi({
        jenis: function (b) { st.jenis = b.dataset.v; MR.Router.segarkanDiam(); },
        lagi: function () { st.batas = (st.batas || 100) + 100; MR.Router.segarkanDiam(); },
        baru: function () { U.pilihProfil({ judul: 'Setoran untuk siapa?' }).then(function (p) { if (p && p.id) catatSetoran(p).then(function () { location.hash = '#/setoran/' + p.id; }); }); },
        impor: function () { imporSetoran(); },
        excel: function () { excelSetoran(); }
      });
      ctx.nanti(function () { Foto.isi(ctx.el); gambarSetoran(ctx, pilih); });
    },
    perbarui: function (ctx) { ctx.el.querySelector('.ruang').classList.toggle('ada-rincian', !!ctx.arg[0]); gambarSetoran(ctx, ctx.arg[0] || ''); }
  });
  function gambarSetoran(ctx, pid) {
    var w = ctx.el.querySelector('[data-rincian-wadah]'); if (!w) return;
    ctx.el.querySelectorAll('[data-pilih-id]').forEach(function (k) { k.classList.toggle('pilih', k.getAttribute('data-pilih-id') === pid); });
    var p = DB.t.Profil.get(pid);
    if (!p) { w.innerHTML = '<div class="panel panel-rincian">' + U.kosong('wallet', 'Pilih jamaah', 'Riwayat dan bukti setoran tampil di sini.') + '</div>'; return; }
    var list = Data.L().setoran.get(pid) || [], r = ringkasSetoran(list), inf = Data.T().info.get(pid);
    w.innerHTML = '<div class="panel panel-rincian"><a class="btn kecil kembali-hp" href="#/setoran" style="margin-bottom:12px">' + ikon('arrow-left') + 'Kembali</a>' +
      '<div class="baris renggang bungkus" style="align-items:flex-start"><div class="baris" style="gap:12px;flex:1 1 240px">' + U.avatar(p) + '<div class="tumbuh"><h1>' + e(p.nama) + '</h1><p class="redup"><a href="#/jamaah/' + e(p.id) + '">' + e(p.id) + '</a>' + (inf ? ' · ' + inf.label.join(', ') : '') + '</p></div></div>' +
      (Sesi.op() ? '<button type="button" class="btn kecil primer" data-s="baru">' + ikon('plus', 'kecil') + 'Catat setoran</button>' : '') + '</div>' +
      '<div class="info-grup" style="margin:16px 0"><div><small>Total tabungan</small><b>' + e(U.rupiah(r.tab)) + '</b></div><div><small>Total DP</small><b>' + e(U.rupiah(r.dp)) + '</b></div><div><small>Jumlah setoran</small><b>' + r.n + '</b></div><div><small>Terakhir</small><b>' + e(U.tgl(r.akhir)) + '</b></div></div>' +
      '<div class="ki" style="padding:4px 18px"><div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Tanggal</th><th>Jenis</th><th>Nominal</th><th>Keterangan</th><th>Status</th><th></th></tr></thead><tbody>' +
      (list.length ? list.map(function (s) {
        return '<tr class="' + (s.status === 'BATAL' ? 'redup coret' : '') + '"><td class="utama-m" data-l="Tanggal"><b>' + e(U.tgl(s.tanggal)) + '</b></td><td data-l="Jenis">' + e(JENIS[s.jenis] || s.jenis) + '</td><td data-l="Nominal" class="angka">' + e(U.rupiah(s.nominal)) + '</td>' +
          '<td data-l="Keterangan">' + U.nilai(s.status === 'BATAL' ? 'Dibatalkan: ' + s.alasanBatal : s.keterangan) + '</td><td data-l="Status">' + (s.status === 'SAH' ? '<span class="status lengkap">Sah</span>' : '<span class="status kurang">Batal</span>') + '</td>' +
          '<td data-l=""><div class="baris" style="justify-content:flex-end">' + (s.buktiId ? '<button type="button" class="btn kecil ikon" data-s="bukti" data-id="' + e(s.id) + '" aria-label="Lihat bukti" title="Lihat bukti">' + ikon('image', 'kecil') + '</button>' : '') +
          (Sesi.op() && s.status === 'SAH' ? '<button type="button" class="btn kecil ikon" data-s="menu" data-id="' + e(s.id) + '" aria-label="Tindakan">' + ikon('ellipsis', 'kecil') + '</button>' : '') + '</div></td></tr>';
      }).join('') : '<tr><td colspan="6">' + U.kosong('wallet', 'Belum ada setoran', '') + '</td></tr>') + '</tbody></table></div></div></div>';
    Foto.isi(w);
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-s]'); if (!b) return;
      var act = b.getAttribute('data-s'), s = DB.t.Setoran.get(b.getAttribute('data-id'));
      if (act === 'baru') catatSetoran(DB.t.Profil.get(pid));
      else if (act === 'bukti') Keanggotaan.lihatBukti('SETORAN', s.id, 'Bukti setoran ' + U.tgl(s.tanggal));
      else if (act === 'menu') U.menuTarik(b, [{ label: 'Ubah', ikon: 'pencil', fn: function () { catatSetoran(DB.t.Profil.get(pid), s); } }, { label: 'Batalkan', ikon: 'x', fn: function () { batalSetoran(s); } }]);
    };
  }
  function excelSetoran() {
    var baris = Array.from(DB.t.Setoran.values()).sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; }).map(function (s) {
      var p = DB.t.Profil.get(s.profilId) || {};
      return [s.tanggal, p.nama || s.profilId, s.profilId, JENIS[s.jenis] || s.jenis, +s.nominal || 0, s.status === 'SAH' ? 'Sah' : 'Batal', s.status === 'BATAL' ? s.alasanBatal : s.keterangan, (DB.t.Pengguna.get(s.oleh) || {}).nama || s.oleh];
    });
    U.excel('Setoran IBAD TOUR', 'Setoran', 'DAFTAR SETORAN TABUNGAN & DP', [['Tanggal', 13, 'tanggal'], ['Nama', 30], ['ID profil', 12], ['Jenis', 16], ['Nominal', 15, 'angka'], ['Status', 9], ['Keterangan', 30], ['Dicatat oleh', 18]], baris);
  }
  /* impor setoran dari Excel: kolom dikenali dari judulnya, baris dicocokkan ke profil di perangkat */
  function imporSetoran() {
    U.pilihBerkas({ accept: '.xlsx,.xls,.csv' }).then(function (file) {
      return U.muatXlsx().then(function (X) {
        return file.arrayBuffer().then(function (buf) {
          var wb = X.read(buf, { type: 'array', cellDates: true }), ws = wb.Sheets[wb.SheetNames[0]];
          var rows = X.utils.sheet_to_json(ws, { header: 1, raw: true, defval: '' });
          var hi = -1, peta = {};
          for (var i = 0; i < Math.min(rows.length, 15) && hi < 0; i++) {
            var p2 = {};
            rows[i].forEach(function (v, c) {
              var t = B.normTeks(String(v)).toUpperCase();
              if (/^(KODE ?ITI|ITI|NO ?ANGGOTA)/.test(t)) p2.iti = c; else if (/^(ID ?PROFIL|ID ?JAMAAH)/.test(t)) p2.id = c; else if (/^NIK/.test(t)) p2.nik = c;
              else if (/^(NO ?HP|HP|NOMOR ?HP|WA|NO ?WA|TELEPON)/.test(t)) p2.hp = c; else if (/^NAMA/.test(t)) p2.nama = c; else if (/^(TANGGAL|TGL)/.test(t)) p2.tanggal = c;
              else if (/^(NOMINAL|JUMLAH|SETORAN|BESAR)/.test(t)) p2.nominal = c; else if (/^(JENIS|TIPE|KATEGORI)/.test(t)) p2.jenis = c; else if (/^(KET|CATATAN)/.test(t)) p2.ket = c;
            });
            if (p2.tanggal !== undefined && p2.nominal !== undefined && (p2.nama !== undefined || p2.nik !== undefined || p2.iti !== undefined || p2.id !== undefined)) { hi = i; peta = p2; }
          }
          if (hi < 0) throw new Error('Kolom tidak dikenali. Excel wajib punya kolom Tanggal, Nominal, dan salah satu dari Nama, NIK, ID profil, atau Kode ITI.');
          var indeks = { nik: {}, hp: {}, nama: {}, id: {}, iti: {} };
          DB.t.Profil.forEach(function (p) { if (p.arsip === 'YA') return; indeks.id[p.id] = p; if (p.nik) indeks.nik[p.nik] = p; if (p.hp) indeks.hp[B.normHp(p.hp)] = p; var nm = B.normNama(p.nama); indeks.nama[nm] = indeks.nama[nm] === undefined ? p : null; });
          DB.t.Anggota.forEach(function (a) { indeks.iti[a.kodeIti] = DB.t.Profil.get(a.profilId); });
          var cocok = [], gagal = [];
          rows.slice(hi + 1).forEach(function (r, k) {
            if (!r.some(function (v) { return String(v).trim(); })) return;
            var ambil = function (n) { return peta[n] !== undefined ? r[peta[n]] : ''; }, p = null;
            if (ambil('iti')) p = indeks.iti[String(ambil('iti')).trim().toUpperCase()];
            if (!p && ambil('id')) p = indeks.id[String(ambil('id')).trim().toUpperCase()];
            if (!p && ambil('nik')) p = indeks.nik[B.normNik(ambil('nik'))];
            if (!p && ambil('hp')) p = indeks.hp[B.normHp(ambil('hp'))];
            if (!p && ambil('nama')) p = indeks.nama[B.normNama(ambil('nama'))] || null;
            var jn = B.normTeks(String(ambil('jenis'))).toUpperCase(), baris = hi + 2 + k;
            var d = { i: baris, profilId: p ? p.id : '', jenis: /DP|TITIP/.test(jn) ? 'DP' : 'TABUNGAN', tanggal: B.parseTanggal(ambil('tanggal')), nominal: String(ambil('nominal')).replace(/[^\d]/g, ''), keterangan: String(ambil('ket') || '').slice(0, 200), nama: p ? p.nama : String(ambil('nama') || ambil('nik') || '') };
            if (!p) gagal.push({ i: baris, pesan: 'Jamaah tidak ditemukan: ' + d.nama }); else cocok.push(d);
          });
          return { cocok: cocok, gagal: gagal, nama: file.name };
        });
      });
    }).then(function (h) {
      var m = MR.UI.modal({ judul: 'Impor setoran', sub: e(h.nama), lebar: true,
        isi: '<div class="info-grup" style="margin-bottom:14px"><div><small>Siap diimpor</small><b>' + h.cocok.length + ' baris</b></div><div><small>Tidak cocok</small><b>' + h.gagal.length + ' baris</b></div></div>' +
          (h.gagal.length ? '<details class="ki"><summary style="cursor:pointer;font-weight:700">Baris yang dilewati</summary><ul class="daftar-kurang" style="margin-top:10px">' + h.gagal.slice(0, 50).map(function (g) { return '<li>' + ikon('circle-alert') + '<span>Baris ' + g.i + ': ' + e(g.pesan) + '</span></li>'; }).join('') + '</ul></details>' : '') +
          '<div class="tabel-wadah" style="max-height:320px;margin-top:12px"><table class="tabel"><thead><tr><th>Baris</th><th>Jamaah</th><th>Tanggal</th><th>Jenis</th><th>Nominal</th></tr></thead><tbody>' + h.cocok.slice(0, 200).map(function (d) {
            return '<tr><td>' + d.i + '</td><td>' + e(d.nama) + '</td><td>' + e(d.tanggal ? U.tgl(d.tanggal) : '—') + '</td><td>' + e(JENIS[d.jenis]) + '</td><td class="angka">' + e(U.rupiah(d.nominal)) + '</td></tr>';
          }).join('') + '</tbody></table></div><p class="redup teks-kecil" style="margin-top:10px">Setoran yang tanggal, jenis, dan nominalnya sama untuk jamaah yang sama dilewati otomatis.</p>',
        kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok' + (h.cocok.length ? '' : ' disabled') + '>Impor ' + h.cocok.length + ' setoran</button>' });
      m.el.querySelector('[data-ok]').onclick = function () {
        var btn = this, idImpor = 'IMS-' + Date.now().toString(36).toUpperCase(), masuk = 0, lewat = [];
        MR.UI.kerja(btn, function () {
          var bagian = []; for (var i = 0; i < h.cocok.length; i += 400) bagian.push(h.cocok.slice(i, i + 400));
          return bagian.reduce(function (pr, b) { return pr.then(function () { return T('setoran.impor', { baris: b, imporId: idImpor }).then(function (r) { masuk += r.setoran.length; lewat = lewat.concat(r.galat); }); }); }, Promise.resolve());
        }).then(function () {
          m.tutup(); MR.Router.segarkanDiam();
          MR.UI.toast(masuk + ' setoran diimpor' + (lewat.length ? ', ' + lewat.length + ' dilewati' : '') + '.', 'ok', { judul: 'Impor selesai' });
        }).catch(function () { });
      };
    }).catch(function (er) { if (er) MR.UI.galat(er); });
  }

  /* ================= Follow Up ================= */
  var STATUS = { BELUM: 'Belum dihubungi', DIHUBUNGI: 'Sudah dihubungi', BERSEDIA: 'Bersedia', MENOLAK: 'Menolak / menunda', AKTIF: 'Aktif' };
  function statusFu(pid) {
    var ag = Data.T().agt.get(pid); if (ag && ag.status === 'AKTIF') return 'AKTIF';
    var f = (Data.L().fu.get(pid) || [])[0]; return f ? f.status : 'BELUM';
  }
  function targetUser(u) {
    var t = Data.pengaturanJson('followup', {}) || {}, d = t.target || {}, x = (t.perUser || {})[u] || {};
    return { dihubungi: +(x.dihubungi || d.dihubungi || 0), aktif: +(x.aktif || d.aktif || 0) };
  }
  /* kinerja bulan berjalan untuk satu RM (atau semua bila u kosong) */
  function kinerja(u, bulan) {
    var L = Data.L(), T0 = Data.T(), o = { dihubungi: {}, bersedia: {}, menolak: {}, aktif: {} }, pernah = {};
    L.fu.forEach(function (list, pid) {
      list.forEach(function (f) {
        if (u && f.oleh !== u) return;
        pernah[pid] = 1;
        if (String(f.tanggal).slice(0, 7) !== bulan) return;
        o.dihubungi[pid] = 1; if (f.status === 'BERSEDIA') o.bersedia[pid] = 1; if (f.status === 'MENOLAK') o.menolak[pid] = 1;
      });
    });
    T0.agt.forEach(function (a, pid) { if (a.status === 'AKTIF' && String(a.tanggalAktif).slice(0, 7) === bulan && pernah[pid]) o.aktif[pid] = 1; });
    return { dihubungi: Object.keys(o.dihubungi).length, bersedia: Object.keys(o.bersedia).length, menolak: Object.keys(o.menolak).length, aktif: Object.keys(o.aktif).length };
  }
  function kartuKinerja(st) {
    var rm = Array.from(DB.t.Pengguna.values()).filter(function (u) { return u.peran === 'RM' && u.aktif === 'YA'; });
    var u = Sesi.rm() ? Sesi.pengguna.username : (st.rm || ''), bulan = B.hariIni().slice(0, 7), k = kinerja(u, bulan);
    var t = u ? targetUser(u) : rm.reduce(function (a, x) { var y = targetUser(x.username); return { dihubungi: a.dihubungi + y.dihubungi, aktif: a.aktif + y.aktif }; }, { dihubungi: 0, aktif: 0 });
    var batang = function (judul, n, tg) { var p = tg ? Math.min(100, Math.round(n / tg * 100)) : 0; return '<div class="kinerja-baris"><div class="baris renggang"><span>' + e(judul) + '</span><b class="angka">' + n + (tg ? ' / ' + tg : '') + '</b></div>' + (tg ? U.bilah(p, p >= 100 ? 'penuh' : '') : '') + '</div>'; };
    return '<div class="ki kinerja"><div class="ki-kepala">' + ikon('target') + '<h3>Kinerja ' + e(B.BULAN[+bulan.slice(5) - 1] + ' ' + bulan.slice(0, 4)) + '</h3>' +
      (!Sesi.rm() && rm.length ? '<select class="inp kecil" data-f="rm" aria-label="Pilih RM"><option value="">Semua RM</option>' + rm.map(function (x) { return '<option value="' + e(x.username) + '"' + (x.username === u ? ' selected' : '') + '>' + e(x.nama) + '</option>'; }).join('') + '</select>' : '') + '</div>' +
      batang('Dihubungi', k.dihubungi, t.dihubungi) + batang('Aktif menjadi anggota', k.aktif, t.aktif) +
      '<div class="baris bungkus" style="margin-top:8px"><span class="chip isi">Bersedia ' + k.bersedia + '</span><span class="chip isi">Menolak/menunda ' + k.menolak + '</span></div></div>';
  }
  MR.Router.daftar('followup', {
    judul: 'Follow Up', kerangka: 'tabel',
    render: function (ctx) {
      var st = ctx.st; st.status = st.status || 'BELUM';
      var t = Data.T(), L = Data.L(), hari = t.hari, q = B.normTeks(st.q || '').toUpperCase(), n = { BELUM: 0, DIHUBUNGI: 0, BERSEDIA: 0, MENOLAK: 0, AKTIF: 0 }, list = [];
      DB.t.Profil.forEach(function (p) {
        if (p.arsip === 'YA') return;
        var inf = t.info.get(p.id); if (!inf) return;
        var calon = inf.label.indexOf('ALUMNI') > -1 || inf.label.indexOf('TAKLIM') > -1;
        if (!calon && !L.fu.has(p.id)) return;
        var s = statusFu(p.id); if (s === 'AKTIF' && !L.fu.has(p.id)) return;
        n[s]++;
        if (s !== st.status) return;
        if (q && inf.cari.indexOf(q) < 0) return;
        var f = (L.fu.get(p.id) || [])[0];
        list.push({ p: p, inf: inf, f: f, jadwal: f && f.jadwalBerikutnya ? f.jadwalBerikutnya : '' });
      });
      list.sort(function (a, b) { var ja = a.jadwal || '9999', jb = b.jadwal || '9999'; return ja < jb ? -1 : ja > jb ? 1 : (a.p.nama < b.p.nama ? -1 : 1); });
      var pilih = ctx.arg[0] || (lebar() ? (list[0] || { p: {} }).p.id || '' : '');
      ctx.el.innerHTML = '<div class="ruang' + (ctx.arg[0] ? ' ada-rincian' : '') + '"><section class="panel panel-daftar"><div class="panel-kepala"><h2>Follow Up</h2></div>' +
        '<div class="tumpuk-8" style="padding:0 16px 10px">' + kartuKinerja(st) + '<div class="cari"><span>' + ikon('search') + '</span><input type="search" data-f="q" placeholder="Cari nama, HP, ID" value="' + e(st.q || '') + '"></div>' +
        '<div class="seg seg-bungkus">' + Object.keys(STATUS).map(function (k) { return '<button type="button" data-a="status" data-v="' + k + '" class="' + (st.status === k ? 'aktif' : '') + '">' + e(STATUS[k]) + ' <span class="angka-kecil">' + n[k] + '</span></button>'; }).join('') + '</div></div>' +
        '<div class="gulir" data-gulir>' + (list.length ? list.slice(0, st.batas || 100).map(function (x) {
          var lewat = x.jadwal && x.jadwal <= hari;
          return '<a class="kd' + (x.p.id === pilih ? ' pilih' : '') + '" href="#/followup/' + e(x.p.id) + '" data-pilih-id="' + e(x.p.id) + '"><div class="kd-atas">' + U.avatar(x.p) + '<div class="tumbuh"><div class="kd-nama">' + e(x.p.nama) + '</div><div class="kd-sub">' + ikon('phone-call', 'kecil') + ' ' +
            (x.f ? e(x.f.cara) + ' · ' + e(U.tgl(x.f.tanggal)) + ' · ' + e((DB.t.Pengguna.get(x.f.oleh) || {}).nama || x.f.oleh) : (B.hpValid(x.p.hp) ? e(B.fmtHp(x.p.hp)) : 'Nomor HP belum ada')) + '</div></div></div>' +
            '<div class="kd-bawah">' + U.chips(x.inf.label) + (x.jadwal ? '<span class="chip ' + (lewat ? 'telat' : 'waktu') + '">' + (lewat ? 'Jadwal ' : 'Berikutnya ') + e(U.tgl(x.jadwal)) + '</span>' : '') + '</div></a>';
        }).join('') + (list.length > (st.batas || 100) ? '<button type="button" class="btn lebar-penuh" data-a="lagi">Tampilkan 100 lagi</button>' : '') :
          U.kosong('phone-call', q ? 'Tidak ditemukan' : 'Tidak ada jamaah di status ini', st.status === 'BELUM' ? 'Alumni dan Taklim yang belum menjadi anggota tampil di sini.' : '')) + '</div></section><section data-rincian-wadah></section></div>';
      var inp = ctx.el.querySelector('[data-f=q]');
      inp.addEventListener('input', MR.U.debounce(function () { st.q = inp.value; MR.Router.segarkanDiam(); }, 160));
      var sel = ctx.el.querySelector('[data-f=rm]'); if (sel) sel.onchange = function () { st.rm = sel.value; MR.Router.segarkanDiam(); };
      ctx.aksi({ status: function (b) { st.status = b.dataset.v; st.batas = 0; MR.Router.segarkanDiam(); }, lagi: function () { st.batas = (st.batas || 100) + 100; MR.Router.segarkanDiam(); } });
      ctx.nanti(function () { Foto.isi(ctx.el); gambarFu(ctx, pilih); });
    },
    perbarui: function (ctx) { ctx.el.querySelector('.ruang').classList.toggle('ada-rincian', !!ctx.arg[0]); gambarFu(ctx, ctx.arg[0] || ''); }
  });
  function gambarFu(ctx, pid) {
    var w = ctx.el.querySelector('[data-rincian-wadah]'); if (!w) return;
    ctx.el.querySelectorAll('[data-pilih-id]').forEach(function (k) { k.classList.toggle('pilih', k.getAttribute('data-pilih-id') === pid); });
    var p = DB.t.Profil.get(pid);
    if (!p) { w.innerHTML = '<div class="panel panel-rincian">' + U.kosong('phone-call', 'Pilih jamaah', 'Catat hasil follow up dan jadwalkan langkah berikutnya.') + '</div>'; return; }
    var inf = Data.T().info.get(pid), L = Data.L(), riw = L.fu.get(pid) || [], s = statusFu(pid), ag = Data.T().agt.get(pid), pj = (L.pjProfil.get(pid) || [])[0];
    var menunggu = pj && pj.status === 'MENUNGGU', bisaFu = Sesi.op() || Sesi.rm();
    w.innerHTML = '<div class="panel panel-rincian"><a class="btn kecil kembali-hp" href="#/followup" style="margin-bottom:12px">' + ikon('arrow-left') + 'Kembali</a>' +
      '<div class="baris renggang bungkus" style="align-items:flex-start"><div class="baris" style="gap:12px;flex:1 1 240px">' + U.avatar(p) + '<div class="tumbuh"><div class="baris bungkus"><h1>' + e(p.nama) + '</h1><span class="status ' + (s === 'AKTIF' || s === 'BERSEDIA' ? 'lengkap' : s === 'MENOLAK' ? 'kurang' : 'cek') + '">' + e(STATUS[s]) + '</span></div>' +
      '<p class="redup"><a href="#/jamaah/' + e(p.id) + '">' + e(p.id) + '</a> · ' + (B.hpValid(p.hp) ? e(B.fmtHp(p.hp)) : 'Nomor HP belum ada') + '</p><div class="baris bungkus" style="margin-top:6px">' + (inf ? U.chips(inf.label) : '') + '</div></div></div>' +
      '<div class="baris bungkus">' + (B.hpValid(p.hp) ? '<button type="button" class="btn kecil" data-f="wa">' + ikon('message-circle', 'kecil') + 'WhatsApp</button>' : '') +
      (s !== 'AKTIF' && !menunggu && Sesi.rm() ? '<button type="button" class="btn kecil primer" data-f="ajukan">' + ikon('send', 'kecil') + 'Ajukan aktivasi</button>' : '') +
      (s !== 'AKTIF' && Sesi.op() ? '<button type="button" class="btn kecil primer" data-f="aktifkan">' + ikon('badge-check', 'kecil') + 'Aktifkan</button>' : '') + '</div></div>' +
      (menunggu ? '<p class="pemberitahuan" style="margin-top:14px">' + ikon('hourglass') + 'Pengajuan ' + e(pj.id) + ' menunggu verifikasi Operational (' + e(U.waktu(pj.dibuat)) + ').</p>' : '') +
      (pj && pj.status === 'DITOLAK' ? '<p class="pemberitahuan" style="margin-top:14px">' + ikon('circle-x') + 'Pengajuan terakhir ditolak: ' + e(pj.catatan) + '</p>' : '') +
      (ag && ag.status === 'AKTIF' ? '<p class="pemberitahuan ok" style="margin-top:14px">' + ikon('badge-check') + 'Aktif sebagai ' + e(U.jenisAnggota(ag.jenis)) + ' · ' + e(ag.kodeIti) + ' sejak ' + e(U.tgl(ag.tanggalAktif)) + '.</p>' : '') +
      '<div class="grid-kartu dua" style="margin-top:16px">' +
      (bisaFu ? '<div class="ki"><div class="ki-kepala">' + ikon('notebook-pen') + '<h3>Catat follow up</h3></div>' + U.form([
        { k: 'tanggal', label: 'Tanggal', jenis: 'tanggal', nilai: B.hariIni(), lebar: 'l3' },
        { k: 'cara', label: 'Cara', jenis: 'pilih', kosong: false, opsi: ['WhatsApp', 'Telepon', 'Kunjungan', 'Majelis', 'Lainnya'], lebar: 'l3' },
        { k: 'status', label: 'Hasil', jenis: 'pilih', opsi: [['DIHUBUNGI', 'Sudah dihubungi'], ['BERSEDIA', 'Bersedia'], ['MENOLAK', 'Menolak / menunda']], wajib: true },
        { k: 'alasan', label: 'Alasan (wajib bila menolak/menunda)', maks: 200 },
        { k: 'catatan', label: 'Catatan', jenis: 'area', baris: 2, maks: 500 },
        { k: 'jadwalBerikutnya', label: 'Jadwal berikutnya (opsional)', jenis: 'tanggal' }
      ]) + '<div class="baris" style="justify-content:flex-end;margin-top:12px"><button type="button" class="btn primer" data-f="simpan">Simpan</button></div></div>' : '') +
      '<div class="ki"><div class="ki-kepala">' + ikon('history') + '<h3>Riwayat</h3></div>' + (riw.length ? '<ul class="linimasa">' + riw.map(function (f, i) {
        return '<li class="' + (i === 0 ? 'utama' : '') + '"><b>' + e(STATUS[f.status] || f.status) + ' · ' + e(f.cara) + '</b><small>' + e(U.tgl(f.tanggal)) + ' · ' + e((DB.t.Pengguna.get(f.oleh) || {}).nama || f.oleh) + (f.alasan ? ' · ' + e(f.alasan) : '') + '</small>' +
          (f.catatan ? '<p class="teks-kecil" style="margin-top:4px">' + e(f.catatan) + '</p>' : '') + (f.jadwalBerikutnya ? '<small class="redup">Jadwal berikutnya ' + e(U.tgl(f.jadwalBerikutnya)) + '</small>' : '') + '</li>';
      }).join('') + '</ul>' : '<p class="redup">Belum pernah di-follow up.</p>') + '</div></div></div>';
    Foto.isi(w);
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-f]'); if (!b || b.tagName === 'SELECT' || b.tagName === 'INPUT') return;
      var P = DB.t.Profil.get(pid), act = b.getAttribute('data-f');
      if (act === 'wa') Pesan.wa(P);
      else if (act === 'ajukan') Keanggotaan.ajukan(P);
      else if (act === 'aktifkan') Keanggotaan.aktifkan(P);
      else if (act === 'simpan') {
        var f = w.querySelector('form'), d = U.bacaForm(f); d.profilId = pid;
        MR.UI.kerja(b, function () { return T('followup.catat', d); }, { form: f }).then(function () { MR.UI.toast('Follow up tercatat.', 'ok'); MR.Router.segarkanDiam(); }).catch(function () { });
      }
    };
  }
  W.Layanan = { catatSetoran: catatSetoran, statusFu: statusFu, STATUS_FU: STATUS, kinerja: kinerja, targetUser: targetUser };
})(window, document);
