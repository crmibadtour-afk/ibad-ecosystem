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
  /* poin menabung seorang jamaah menurut aturan sekarang (hitungan sama persis dengan backend) */
  function poinTabungan(pid, rows) {
    var a = Majelis.aturanPoin(), ag = Data.T().agt.get(pid), aktif = !!(ag && ag.status === 'AKTIF'); var kali = ag ? +(a.pengali || {})[ag.jenis] : 1; if (!(kali >= 0)) kali = 1; var satu = ag && !B.sumberBerlaku(a, 'MENABUNG', ag.jenis) ? 0 : +a.menabung || 0;
    var h = B.hitungKelipatan(rows, a.tabunganKelipatan, a.tabunganDasar === 'ANGGOTA' && aktif ? ag.tanggalAktif : '');
    return { aktif: aktif, beku: !!ag && !aktif, sesudahAnggota: a.tabunganDasar === 'ANGGOTA', nyala: satu > 0 && +a.tabunganKelipatan > 0, poin: h.daftar.reduce(function (n, x) { return n + Math.round(satu * (x.kali || 0) * kali); }, 0), kurang: a.tabunganKelipatan - h.sisa, total: h.total };
  }
  function catatSetoran(p, lama) {
    var bukti = null;
    var m = MR.UI.modal({ judul: lama ? 'Ubah setoran' : 'Catat setoran', sub: e(U.nm(p)) + ' · ' + e(p.id), sempit: true,
      isi: U.form([
        { k: 'jenis', label: 'Jenis', jenis: 'pilih', kosong: false, opsi: [['TABUNGAN', 'Tabungan umrah'], ['DP', 'DP (titip dana tanpa program tabungan)']], nilai: lama ? lama.jenis : 'TABUNGAN' },
        { k: 'tanggal', label: 'Tanggal setor', jenis: 'tanggal', nilai: lama ? lama.tanggal : B.hariIni(), wajib: true },
        { k: 'nominal', label: 'Nominal (Rp)', nilai: lama ? (+lama.nominal).toLocaleString('id-ID') : '', ph: '500.000', wajib: true },
        { k: 'keterangan', label: 'Keterangan (opsional)', maks: 200, nilai: lama ? lama.keterangan : '' },
        { k: 'bukti', label: 'Bukti setor (opsional)', jenis: 'html', html: '<div class="baris bungkus"><button type="button" class="btn kecil" data-bukti>' + ikon('paperclip', 'kecil') + 'Pilih berkas</button><span class="redup teks-kecil" data-nama-bukti>' + (lama && lama.buktiId ? 'Sudah ada bukti' : 'JPG, PNG, atau PDF') + '</span></div>' }
      ]) + '<p class="pemberitahuan" style="margin-top:12px" data-poin hidden></p><p class="redup teks-kecil" style="margin-top:10px">Catatan ini bukan akuntansi. Invoice dan tagihan tetap di ERA HAJJ.</p>',
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>Simpan</button>' });
    var inpN = m.el.querySelector('[name=nominal]'); inpN.setAttribute('inputmode', 'numeric');
    inpN.addEventListener('input', function () { var d = inpN.value.replace(/\D/g, ''); inpN.value = d ? (+d).toLocaleString('id-ID') : ''; });
    /* pratinjau: berapa poin yang didapat dari setoran ini */
    var fm = m.el.querySelector('form'), kotak = m.el.querySelector('[data-poin]'), asal = Data.L().setoran.get(p.id) || [], dulu = poinTabungan(p.id, asal);
    function pratinjau() {
      var n = +inpN.value.replace(/\D/g, '') || 0; kotak.hidden = !dulu.nyala || fm.jenis.value !== 'TABUNGAN' || !n; if (kotak.hidden) return;
      var kini = poinTabungan(p.id, asal.filter(function (x) { return !lama || x.id !== lama.id; }).concat([{ id: lama ? lama.id : '~', dibuat: lama ? lama.dibuat : '~', status: 'SAH', jenis: 'TABUNGAN', tanggal: fm.tanggal.value, nominal: n }])), beda = kini.poin - dulu.poin;
      kotak.innerHTML = ikon('award') + '<span>' + (dulu.beku ? 'Keanggotaan sedang nonaktif. Setoran tetap dicatat, dan poinnya dihitung saat ia aktif kembali.' : !dulu.aktif && dulu.sesudahAnggota ? 'Belum menjadi anggota Shahib. Setoran tetap dicatat, tetapi menurut aturan poin dihitung dari setoran sesudah menjadi anggota.' :
        '<b>' + (beda < 0 ? '−' : '+') + U.angka(Math.abs(beda)) + ' poin</b> · total tabungan ' + e(U.rupiah(kini.total)) + '. Kurang ' + e(U.rupiah(kini.kurang)) + ' lagi untuk poin berikutnya.' + (dulu.aktif ? '' : ' Belum anggota: poinnya tertahan dan aktif saat menjadi Shahib.')) + '</span>';
    }
    fm.addEventListener('input', pratinjau); fm.addEventListener('change', pratinjau); pratinjau();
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
        Bar.html('jenis-setoran', 'seg', [['semua', 'Semua'], ['TABUNGAN', 'Tabungan'], ['DP', 'DP']].map(function (x) { return '<button type="button" data-a="jenis" data-v="' + x[0] + '" class="' + (st.jenis === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join(''), { atr: 'role="group" aria-label="Jenis setoran"' }) + '</div>' +
        '<div class="gulir" data-gulir>' + (orang.length ? orang.slice(0, st.batas || 100).map(function (o) {
          return '<a class="kd' + (o.p.id === pilih ? ' pilih' : '') + '" href="#/setoran/' + e(o.p.id) + '" data-pilih-id="' + e(o.p.id) + '"><div class="kd-atas">' + U.avatar(o.p) + '<div class="tumbuh"><div class="kd-nama">' + e(U.nm(o.p)) + '</div><div class="kd-sub">' + ikon('wallet', 'kecil') + ' ' + o.r.n + ' setoran · terakhir ' + e(U.tgl(o.r.akhir)) + '</div></div></div>' +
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
    var list = Data.L().setoran.get(pid) || [], r = ringkasSetoran(list), inf = Data.T().info.get(pid), pt = poinTabungan(pid, list), poinStr = {}, jmlPoin = 0;
    ((Data.L().poin.get(pid) || {}).list || []).forEach(function (x) { if (x.sumber === 'MENABUNG') { poinStr[String(x.refId).slice(4)] = x.jumlah; jmlPoin += +x.jumlah || 0; } });
    w.innerHTML = '<div class="panel panel-rincian"><a class="btn kecil kembali-hp" href="#/setoran" style="margin-bottom:12px">' + ikon('arrow-left') + 'Kembali</a>' +
      '<div class="baris renggang bungkus" style="align-items:flex-start"><div class="baris" style="gap:12px;flex:1 1 240px">' + U.avatar(p) + '<div class="tumbuh"><h1>' + e(U.nm(p)) + '</h1><p class="redup"><a href="#/jamaah/' + e(p.id) + '">' + e(p.id) + '</a>' + (inf ? ' · ' + inf.label.join(', ') : '') + '</p></div></div>' +
      (Sesi.op() ? '<button type="button" class="btn kecil primer" data-s="baru">' + ikon('plus', 'kecil') + 'Catat setoran</button>' : '') + '</div>' +
      '<div class="info-grup" style="margin:16px 0"><div><small>Total tabungan</small><b>' + e(U.rupiah(r.tab)) + '</b></div><div><small>Total DP</small><b>' + e(U.rupiah(r.dp)) + '</b></div><div><small>Jumlah setoran</small><b>' + r.n + '</b></div><div><small>Terakhir</small><b>' + e(U.tgl(r.akhir)) + '</b></div><div><small>Poin menabung</small><b>' + U.angka(jmlPoin) + '</b></div></div>' +
      (pt.nyala && r.tab ? '<p class="pemberitahuan" style="margin-bottom:14px">' + ikon('award') + '<span>' + (pt.aktif ? 'Kurang ' + e(U.rupiah(pt.kurang)) + ' lagi untuk poin menabung berikutnya.' : pt.beku ? 'Keanggotaan nonaktif: poin dibekukan dan dihitung lagi saat aktif kembali.' : pt.sesudahAnggota ? 'Belum menjadi anggota Shahib: poin dihitung dari setoran sesudah menjadi anggota.' : 'Belum menjadi anggota Shahib: poin menabung dicatat tertahan dan menjadi aktif saat aktivasi.') + '</span></p>' : '') +
      '<div class="ki" style="padding:4px 18px"><div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Tanggal</th><th>Jenis</th><th>Nominal</th><th>Poin</th><th>Keterangan</th><th>Status</th><th></th></tr></thead><tbody>' +
      (list.length ? list.map(function (s) {
        return '<tr class="' + (s.status === 'BATAL' ? 'redup coret' : '') + '"><td class="utama-m" data-l="Tanggal"><b>' + e(U.tgl(s.tanggal)) + '</b></td><td data-l="Jenis">' + e(JENIS[s.jenis] || s.jenis) + '</td><td data-l="Nominal" class="angka">' + e(U.rupiah(s.nominal)) + '</td><td data-l="Poin" class="angka">' + (poinStr[s.id] ? '<b>+' + U.angka(poinStr[s.id]) + '</b>' : '—') + '</td>' +
          '<td data-l="Keterangan">' + U.nilai(s.status === 'BATAL' ? 'Dibatalkan: ' + s.alasanBatal : s.keterangan) + '</td><td data-l="Status">' + (s.status === 'SAH' ? '<span class="status lengkap">Sah</span>' : '<span class="status kurang">Batal</span>') + '</td>' +
          '<td data-l=""><div class="baris" style="justify-content:flex-end">' + (s.buktiId ? '<button type="button" class="btn kecil ikon" data-s="bukti" data-id="' + e(s.id) + '" aria-label="Lihat bukti" title="Lihat bukti">' + ikon('image', 'kecil') + '</button>' : '') +
          (Sesi.op() && s.status === 'SAH' ? '<button type="button" class="btn kecil ikon" data-s="menu" data-id="' + e(s.id) + '" aria-label="Tindakan">' + ikon('ellipsis', 'kecil') + '</button>' : '') + '</div></td></tr>';
      }).join('') : '<tr><td colspan="7">' + U.kosong('wallet', 'Belum ada setoran', '') + '</td></tr>') + '</tbody></table></div></div></div>';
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
      return [s.tanggal, U.nm(p) || s.profilId, s.profilId, JENIS[s.jenis] || s.jenis, +s.nominal || 0, s.status === 'SAH' ? 'Sah' : 'Batal', s.status === 'BATAL' ? s.alasanBatal : s.keterangan, (DB.t.Pengguna.get(s.oleh) || {}).nama || s.oleh];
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
          DB.t.Anggota.forEach(function (a) { [a.kodeIti, a.kode].concat(String(a.kodeLama || '').split(','), a.nomorLama ? [String(a.nomorLama).toUpperCase()] : []).forEach(function (k) { if (k) indeks.iti[k] = DB.t.Profil.get(a.profilId); }); });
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
            var d = { i: baris, profilId: p ? p.id : '', jenis: /DP|TITIP/.test(jn) ? 'DP' : 'TABUNGAN', tanggal: B.parseTanggal(ambil('tanggal')), nominal: String(ambil('nominal')).replace(/[^\d]/g, ''), keterangan: String(ambil('ket') || '').slice(0, 200), nama: p ? U.nm(p) : String(ambil('nama') || ambil('nik') || '') };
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

  /* ================= Follow Up (CRM Relationship) ================= */
  var STATUS = { BELUM: 'Belum dihubungi', DIHUBUNGI: 'Sudah dihubungi', BERSEDIA: 'Bersedia', DIAJUKAN: 'Diajukan', MENOLAK: 'Menolak / menunda', AKTIF: 'Aktif' };
  /* jalur tahapan menuju Shahib Membership; Menolak/menunda berada di luar jalur */
  var TAHAP = [['BELUM', 'Belum dihubungi', 'Belum'], ['DIHUBUNGI', 'Dihubungi'], ['BERSEDIA', 'Bersedia'], ['DIAJUKAN', 'Diajukan'], ['AKTIF', 'Aktif']];
  var TEMPLATE_BAWAAN = [
    { judul: 'Silaturahmi alumni', isi: 'Assalamu\'alaikum warahmatullahi wabarakatuh, {sapaan} {nama}.\n\nSemoga {sapaan} sekeluarga senantiasa dalam keadaan sehat dan penuh keberkahan. Kami dari IBAD TOUR ingin bersilaturahmi dengan alumni jamaah {grup}.\n\nWassalamu\'alaikum warahmatullahi wabarakatuh.\n{rm} · IBAD TOUR' },
    { judul: 'Pengenalan Shahib Membership', isi: 'Assalamu\'alaikum warahmatullahi wabarakatuh, {sapaan} {nama}.\n\nTerima kasih telah mempercayakan perjalanan ibadah bersama IBAD TOUR. Kami ingin mengenalkan program Shahib Membership untuk alumni jamaah. Bolehkah kami menjelaskannya sebentar, melalui pesan ini atau telepon?\n\n{rm} · IBAD TOUR' }
  ];
  function statusFu(pid) {
    var ag = Data.T().agt.get(pid); if (ag && ag.status === 'AKTIF') return 'AKTIF';
    var pj = (Data.L().pjProfil.get(pid) || [])[0]; if (pj && pj.status === 'MENUNGGU') return 'DIAJUKAN';
    var f = (Data.L().fu.get(pid) || [])[0]; return f ? f.status : 'BELUM';
  }
  function kelasStatus(s) { return s === 'AKTIF' || s === 'BERSEDIA' ? 'lengkap' : s === 'MENOLAK' ? 'kurang' : 'cek'; }
  function templateWa() { var t = Data.pengaturanJson('followup', {}) || {}; return Array.isArray(t.template) ? t.template : TEMPLATE_BAWAAN; }
  function targetUser(u) {
    /* target hanya berlaku untuk Relationship Manager; follow up Operational adalah tugas tambahan */
    if (u && (DB.t.Pengguna.get(u) || {}).peran !== 'RM') return { dihubungi: 0, aktif: 0 };
    var t = Data.pengaturanJson('followup', {}) || {}, d = t.target || {}, x = (t.perUser || {})[u] || {};
    return { dihubungi: +(x.dihubungi || d.dihubungi || 0), aktif: +(x.aktif || d.aktif || 0) };
  }
  /* kinerja bulan berjalan untuk satu RM (atau semua bila u kosong) */
  function kinerja(u, bulan) {
    var L = Data.L(), T0 = Data.T(), o = { dihubungi: {}, bersedia: {}, menolak: {}, aktif: {} }, pernah = {};
    var hitung = function (list, pid, pakaiAktif) {
      list.forEach(function (f) {
        if (u && f.oleh !== u) return;
        if (pakaiAktif) pernah[pid] = 1;
        if (String(f.tanggal).slice(0, 7) !== bulan) return;
        o.dihubungi[pid] = 1; if (f.status === 'BERSEDIA') o.bersedia[pid] = 1; if (f.status === 'MENOLAK') o.menolak[pid] = 1;
      });
    };
    L.fu.forEach(function (list, pid) { hitung(list, pid, true); });
    L.fuProspek.forEach(function (list, pid) { hitung(list, 'P' + pid, false); });
    T0.agt.forEach(function (a, pid) { if (a.status === 'AKTIF' && String(a.tanggalAktif).slice(0, 7) === bulan && pernah[pid]) o.aktif[pid] = 1; });
    return { dihubungi: Object.keys(o.dihubungi).length, bersedia: Object.keys(o.bersedia).length, menolak: Object.keys(o.menolak).length, aktif: Object.keys(o.aktif).length };
  }
  function kartuKinerja(st) {
    var rm = Array.from(DB.t.Pengguna.values()).filter(function (u) { return u.peran === 'RM' && u.aktif === 'YA'; });
    if (Sesi.op()) rm = [{ username: Sesi.pengguna.username, nama: 'Saya (tugas tambahan)' }].concat(rm);
    var u = Sesi.rm() ? Sesi.pengguna.username : (st.rm || ''), bulan = B.hariIni().slice(0, 7), k = kinerja(u, bulan);
    var t = u ? targetUser(u) : rm.reduce(function (a, x) { var y = targetUser(x.username); return { dihubungi: a.dihubungi + y.dihubungi, aktif: a.aktif + y.aktif }; }, { dihubungi: 0, aktif: 0 });
    var ukur = function (judul, n, tg) { var p = tg ? Math.min(100, Math.round(n / tg * 100)) : 0; return '<div class="kinerja-ukur"><span>' + e(judul) + '</span><b class="angka">' + n + (tg ? '<small> / ' + tg + '</small>' : '') + '</b>' + (tg ? U.bilah(p, p >= 100 ? 'ok' : '') : '') + '</div>'; };
    return '<div class="ki kinerja"><div class="ki-kepala">' + ikon('target') + '<h3>Kinerja ' + e((!Sesi.rm() && rm.length ? B.BULAN[+bulan.slice(5) - 1].slice(0, 3) : B.BULAN[+bulan.slice(5) - 1]) + ' ' + bulan.slice(0, 4)) + '</h3>' +
      (!Sesi.rm() && rm.length ? '<select class="inp kecil" data-f="rm" aria-label="Pilih RM"><option value="">Semua RM</option>' + rm.map(function (x) { return '<option value="' + e(x.username) + '"' + (x.username === u ? ' selected' : '') + '>' + e(x.nama) + '</option>'; }).join('') + '</select>' : '') + '</div>' +
      '<div class="kinerja-dua">' + ukur('Dihubungi', k.dihubungi, t.dihubungi) + ukur('Anggota baru', k.aktif, t.aktif) + '</div>' +
      '<p class="kinerja-catatan">Bersedia ' + k.bersedia + ' · Menolak/menunda ' + k.menolak + '</p></div>';
  }
  /* jamaah yang bisa di-follow up: Alumni & Taklim yang belum anggota, ditambah siapa pun yang pernah di-follow up */
  function calonFu() {
    var t = Data.T(), L = Data.L(), out = [];
    DB.t.Profil.forEach(function (p) {
      if (p.arsip === 'YA' || p.wafat) return;                    /* v2.9.0: berhenti sejak dilaporkan wafat */
      var inf = t.info.get(p.id); if (!inf) return;
      var calon = inf.label.indexOf('ALUMNI') > -1 || inf.label.indexOf('TAKLIM') > -1, adaFu = L.fu.has(p.id);
      if (!calon && !adaFu) return;
      var s = statusFu(p.id); if (s === 'AKTIF' && !adaFu) return;
      out.push({ p: p, inf: inf, s: s, f: (L.fu.get(p.id) || [])[0] || null });
    });
    return out;
  }
  function urutNama(a, b) { return a.p.nama < b.p.nama ? -1 : a.p.nama > b.p.nama ? 1 : 0; }
  /* agenda: jadwal follow up berikutnya (RM hanya miliknya sendiri) */
  function agendaFu(list, hanyaSaya) {
    var hari = Data.T().hari, u = (Sesi.rm() || hanyaSaya) ? Sesi.pengguna.username : '', batas = B.tambahHari(hari, 7), o = { telat: [], kini: [], nanti: [] };
    list.forEach(function (x) {
      var f = x.f; if (!f || !f.jadwalBerikutnya || x.s === 'AKTIF' || x.s === 'DIAJUKAN') return;
      if (u && f.oleh !== u) return;
      var j = f.jadwalBerikutnya; if (j > batas) return;
      (j < hari ? o.telat : j === hari ? o.kini : o.nanti).push(x);
    });
    var urut = function (a, b) { return a.f.jadwalBerikutnya < b.f.jadwalBerikutnya ? -1 : a.f.jadwalBerikutnya > b.f.jadwalBerikutnya ? 1 : urutNama(a, b); };
    o.telat.sort(urut); o.kini.sort(urutNama); o.nanti.sort(urut);
    return o;
  }
  /* dikelompokkan per grup keberangkatan (terbaru di atas); Taklim tanpa grup di akhir */
  function grupFu(list) {
    var t = Data.T(), per = {}, hasil = [], tanpa = [];
    list.forEach(function (x) { per[x.p.id] = x; });
    DB.t.Grup.forEach(function (g) {
      if (g.arsip === 'YA') return;
      var isi = [], ada = {};
      (t.pesertaGrup.get(g.id) || []).forEach(function (s) { var x = per[s.profilId]; if (x && !ada[x.p.id]) { ada[x.p.id] = 1; isi.push(x); } });
      if (isi.length) hasil.push({ g: g, list: isi.sort(urutNama) });
    });
    hasil.sort(function (a, b) { return (a.g.tanggal || '') < (b.g.tanggal || '') ? 1 : (a.g.tanggal || '') > (b.g.tanggal || '') ? -1 : 0; });
    list.forEach(function (x) { if (!(t.pesertaProfil.get(x.p.id) || []).some(function (s) { var g = DB.t.Grup.get(s.grupId); return g && g.arsip !== 'YA'; })) tanpa.push(x); });
    if (tanpa.length) hasil.push({ g: { id: '_taklim', nama: 'Taklim (belum berangkat)', tanggal: '' }, list: tanpa.sort(urutNama) });
    return hasil;
  }
  function namaRm(u) { return (DB.t.Pengguna.get(u) || {}).nama || u || ''; }
  function kartuFu(x, pilih, sub) {
    return '<a class="kd' + (x.p.id === pilih ? ' pilih' : '') + '" href="#/followup/' + e(x.p.id) + '" data-pilih-id="' + e(x.p.id) + '"><div class="kd-atas">' + U.avatar(x.p) + '<div class="tumbuh"><div class="kd-nama">' + e(U.nm(x.p)) + '</div><div class="kd-sub">' + sub + '</div></div></div>' +
      '<div class="kd-bawah"><span class="status ' + kelasStatus(x.s) + '">' + e(STATUS[x.s]) + '</span>' + U.chips(x.inf.label.filter(function (l) { return l === 'ALUMNI' || l === 'TAKLIM'; })) + '</div></a>';
  }
  function subFu(x) {
    return x.f ? e(x.f.cara) + ' · ' + e(U.tgl(x.f.tanggal)) + ' · ' + e(namaRm(x.f.oleh)) : (B.hpValid(x.p.hp) ? ikon('phone', 'kecil') + ' ' + e(B.fmtHp(x.p.hp)) : 'Nomor HP belum ada');
  }
  function htmlAgenda(o, pilih) {
    var hari = Data.T().hari;
    var bagian = function (judul, arr, kls) {
      if (!arr.length) return '';
      return '<div class="pemisah-daftar ' + (kls || '') + '"><span>' + e(judul) + '</span><b>' + arr.length + '</b></div>' + arr.map(function (x) {
        var j = x.f.jadwalBerikutnya, d = B.selisihHari(hari, j);
        var waktu = d < 0 ? 'Terlambat ' + (-d) + ' hari' : d === 0 ? 'Hari ini' : B.fmtTanggal(j, 'pendek');
        return kartuFu(x, pilih, '<span class="' + (d < 0 ? 'teks-telat' : '') + '">' + ikon('calendar-clock', 'kecil') + ' ' + e(waktu) + '</span> · ' + e(STATUS[x.f.status] || '') + (Sesi.rm() ? '' : ' · ' + e(namaRm(x.f.oleh))));
      }).join('');
    };
    var isi = bagian('Terlambat', o.telat, 'telat') + bagian('Hari ini', o.kini, 'kini') + bagian('7 hari ke depan', o.nanti);
    return isi || U.kosong('calendar-check', 'Tidak ada jadwal follow up', 'Isi "Jadwal berikutnya" saat mencatat follow up agar muncul di agenda.');
  }
  function htmlGrup(daftar, st, pilih, cari) {
    if (!daftar.length) return U.kosong('plane-takeoff', cari ? 'Tidak ditemukan' : 'Belum ada jamaah untuk di-follow up', 'Alumni dan Taklim yang belum menjadi anggota tampil per grup keberangkatan.');
    return daftar.map(function (d) {
      var n = { BELUM: 0, DIHUBUNGI: 0, BERSEDIA: 0, DIAJUKAN: 0, MENOLAK: 0, AKTIF: 0 };
      d.list.forEach(function (x) { n[x.s]++; });
      var sudah = d.list.length - n.BELUM, p = Math.round(sudah / d.list.length * 100), buka = !!(cari || st.grupBuka[d.g.id]);
      var rinci = [['BERSEDIA', 'bersedia'], ['DIAJUKAN', 'diajukan'], ['AKTIF', 'aktif'], ['MENOLAK', 'menolak']].filter(function (k) { return n[k[0]]; }).map(function (k) { return n[k[0]] + ' ' + k[1]; }).join(' · ');
      return '<div class="fu-grup' + (buka ? ' buka' : '') + '"><button type="button" class="fu-grup-kepala" data-a="grup" data-v="' + e(d.g.id) + '" aria-expanded="' + buka + '">' +
        '<span class="fu-grup-judul"><b>' + e(d.g.nama) + '</b><small>' + (d.g.tanggal ? 'Berangkat ' + e(B.fmtTanggal(d.g.tanggal, 'pendek')) + ' · ' : '') + d.list.length + ' jamaah</small></span>' + ikon('chevron-down', 'kecil') +
        '<span class="fu-grup-progres"><span class="baris renggang"><span>' + sudah + ' dari ' + d.list.length + ' sudah dihubungi</span><b class="angka">' + p + '%</b></span>' + U.bilah(p, p >= 100 ? 'ok' : '') + (rinci ? '<small>' + e(rinci) + '</small>' : '') + '</span></button>' +
        (buka ? '<div class="fu-grup-isi">' + d.list.map(function (x) {
          return '<a class="fu-baris' + (x.p.id === pilih ? ' pilih' : '') + '" href="#/followup/' + e(x.p.id) + '" data-pilih-id="' + e(x.p.id) + '">' + U.avatar(x.p, 'kecil') + '<span class="tumbuh"><b>' + e(U.nm(x.p)) + '</b><small>' + (x.f ? e(U.tgl(x.f.tanggal)) + ' · ' + e(namaRm(x.f.oleh)) : (B.hpValid(x.p.hp) ? e(B.fmtHp(x.p.hp)) : 'Nomor HP belum ada')) + '</small></span><span class="status ' + kelasStatus(x.s) + '">' + e(x.s === 'MENOLAK' ? 'Menunda' : STATUS[x.s]) + '</span></a>';
        }).join('') + '</div>' : '') + '</div>';
    }).join('');
  }
  function htmlTahap(list, n, st, pilih, cari) {
    var jalur = Bar.html('jalur-followup', 'jalur-fu', TAHAP.map(function (t) {
      return '<button type="button" role="tab" data-a="status" data-v="' + t[0] + '" class="' + (st.status === t[0] ? 'aktif' : '') + '" aria-selected="' + (st.status === t[0]) + '" title="' + t[1] + '"><b class="angka">' + n[t[0]] + '</b><span>' + (t[2] || t[1]) + '</span></button>';
    }).join(''), { atr: 'role="tablist" aria-label="Tahapan follow up"' }) + Bar.html('menunda-followup', 'pil-saring', '<button type="button" class="' + (st.status === 'MENOLAK' ? 'aktif' : '') + '" data-a="status" data-v="MENOLAK">' + ikon('clock', 'kecil') + 'Menolak / menunda <b class="angka">' + n.MENOLAK + '</b></button>');
    var arr = list.filter(function (x) { return x.s === st.status; }).sort(function (a, b) {
      var ja = a.f && a.f.jadwalBerikutnya || '9999', jb = b.f && b.f.jadwalBerikutnya || '9999'; return ja < jb ? -1 : ja > jb ? 1 : urutNama(a, b);
    });
    return { atas: jalur, isi: arr.length ? arr.slice(0, st.batas || 100).map(function (x) { return kartuFu(x, pilih, subFu(x)); }).join('') + (arr.length > (st.batas || 100) ? '<button type="button" class="btn lebar-penuh" data-a="lagi">Tampilkan 100 lagi</button>' : '')
      : U.kosong('phone-call', cari ? 'Tidak ditemukan' : 'Tidak ada jamaah di tahap ini', st.status === 'BELUM' ? 'Alumni dan Taklim yang belum menjadi anggota tampil di sini.' : '') };
  }

  /* ---------------- Laporan follow up: tersusun sendiri dari catatan ---------------- */
  function periodeFu(st) {
    var hari = B.hariIni(), ym = hari.slice(0, 7);
    var akhirBulan = function (y) { var d = new Date(+y.slice(0, 4), +y.slice(5, 7), 0); return y + '-' + ('0' + d.getDate()).slice(-2); };
    if (st.per === 'minggu') return { dari: B.tambahHari(hari, -6), sampai: hari, judul: '7 hari terakhir' };
    if (st.per === 'lalu') { var l = B.tambahBulan(ym + '-01', -1).slice(0, 7); return { dari: l + '-01', sampai: akhirBulan(l), judul: B.BULAN[+l.slice(5) - 1] + ' ' + l.slice(0, 4) }; }
    if (st.per === 'rentang' && st.dari && st.sampai) return { dari: st.dari, sampai: st.sampai, judul: U.tgl(st.dari) + ' – ' + U.tgl(st.sampai) };
    return { dari: ym + '-01', sampai: akhirBulan(ym), judul: B.BULAN[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4) };
  }
  /* semua catatan follow up (jamaah + cold prospek) dalam satu periode */
  function barisLaporan(p, oleh) {
    var out = [], L = Data.L();
    var masuk = function (f, nama, sumber, tautan) {
      var t = String(f.tanggal).slice(0, 10);
      if (t < p.dari || t > p.sampai || (oleh && f.oleh !== oleh)) return;
      out.push({ f: f, nama: nama, sumber: sumber, tautan: tautan });
    };
    L.fu.forEach(function (list, pid) {
      var pr = DB.t.Profil.get(pid); if (!pr) return;
      list.forEach(function (f) { masuk(f, U.nm(pr), 'Jamaah', '#/followup/' + pid); });
    });
    L.fuProspek.forEach(function (list, pid) {
      var x = DB.t.Prospek.get(pid); if (!x) return;
      list.forEach(function (f) { masuk(f, x.nama, 'Cold prospek', '#/prospek/' + pid); });
    });
    out.sort(function (a, b) { return a.f.tanggal < b.f.tanggal ? 1 : a.f.tanggal > b.f.tanggal ? -1 : 0; });
    return out;
  }
  function htmlLaporan(st) {
    var p = periodeFu(st), oleh = Sesi.rm() ? Sesi.pengguna.username : (st.lapRm || '');
    var baris = barisLaporan(p, oleh), r = B.ringkasFollowUp(baris.map(function (x) { return x.f; }), p.dari, p.sampai);
    var petugas = Array.from(DB.t.Pengguna.values()).filter(function (u) { return u.peran === 'RM' || u.peran === 'OPERATIONAL'; });
    var maksHari = r.perHari.reduce(function (m, d) { return Math.max(m, d.orang); }, 0);
    var ubin = function (judul, n, sub) { return '<div class="ukur-sel"><small>' + e(judul) + '</small><b class="angka">' + n + '</b>' + (sub ? '<span class="redup teks-kecil">' + e(sub) + '</span>' : '') + '</div>'; };
    return '<div class="lap-atas">' + Bar.html('periode-laporan', 'seg', [['bulan', 'Bulan ini'], ['lalu', 'Bulan lalu'], ['minggu', '7 hari'], ['rentang', 'Rentang']].map(function (x) {
        return '<button type="button" data-a="lapPer" data-v="' + x[0] + '" class="' + ((st.per || 'bulan') === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join(''), { atr: 'role="group" aria-label="Periode laporan"' }) +
      ((st.per === 'rentang') ? '<div class="baris bungkus" style="margin-top:8px"><input class="inp kecil" type="date" data-f="dari" value="' + e(st.dari || p.dari) + '" aria-label="Tanggal awal">' +
        '<input class="inp kecil" type="date" data-f="sampai" value="' + e(st.sampai || p.sampai) + '" aria-label="Tanggal akhir"></div>' : '') +
      (Sesi.rm() ? '' : '<select class="inp kecil" data-f="lapRm" aria-label="Pilih petugas" style="margin-top:8px"><option value="">Semua petugas</option>' +
        petugas.map(function (u) { return '<option value="' + e(u.username) + '"' + (u.username === oleh ? ' selected' : '') + '>' + e(u.nama) + (u.peran === 'OPERATIONAL' ? ' · Operational' : '') + '</option>'; }).join('') + '</select>') +
      '<div class="baris bungkus" style="margin-top:10px"><button type="button" class="btn kecil" data-a="lapExcel">' + ikon('download', 'kecil') + 'Excel</button>' +
      ((Sesi.op() || Sesi.dir()) ? '<button type="button" class="btn kecil" data-a="lapPdf">' + ikon('file-text', 'kecil') + 'PDF</button>' : '') + '</div></div>' +
      '<div class="lap-isi"><div class="ki"><div class="ki-kepala">' + ikon('chart-column') + '<h3>' + e(p.judul) + '</h3></div>' +
      '<div class="lap-ubin">' + ubin('Orang dihubungi', r.orang) + ubin('Interaksi', r.interaksi) + ubin('Bersedia', r.bersedia) + ubin('Menolak / menunda', r.menolak) + ubin('Dari cold prospek', r.prospek) + '</div></div>' +
      (r.perUser.length ? '<div class="ki"><div class="ki-kepala">' + ikon('users') + '<h3>Per petugas</h3></div><div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Petugas</th><th class="c">Orang</th><th class="c">Interaksi</th><th class="c">Bersedia</th><th class="c">Menolak</th></tr></thead><tbody>' +
        r.perUser.map(function (u) {
          return '<tr><td class="utama-m" data-l="Petugas"><b>' + e(namaRm(u.oleh)) + '</b></td><td class="c" data-l="Orang"><b class="angka">' + u.orang + '</b></td><td class="c" data-l="Interaksi" class="angka">' + u.interaksi + '</td>' +
            '<td class="c" data-l="Bersedia" class="angka">' + u.bersedia + '</td><td class="c" data-l="Menolak" class="angka">' + u.menolak + '</td></tr>';
        }).join('') + '</tbody></table></div></div>' : '') +
      (r.perHari.length ? '<div class="ki"><div class="ki-kepala">' + ikon('calendar-days') + '<h3>Aktivitas harian</h3></div><div class="lap-hari">' +
        r.perHari.slice(-31).map(function (d) {
          return '<div class="lap-hari-baris"><span>' + e(B.fmtTanggal(d.tanggal, 'pendek')) + '</span>' + U.bilah(maksHari ? d.orang / maksHari * 100 : 0) + '<b class="angka">' + d.orang + '</b></div>';
        }).join('') + '</div></div>' : '') +
      '<div class="ki"><div class="ki-kepala">' + ikon('list') + '<h3>Rincian</h3><span class="angka-kecil">' + baris.length + '</span></div>' +
      (baris.length ? '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Tanggal</th><th>Nama</th><th>Sumber</th><th>Cara</th><th>Hasil</th><th>Petugas</th><th>Catatan</th></tr></thead><tbody>' +
        baris.slice(0, 200).map(function (x) {
          return '<tr><td data-l="Tanggal"><b>' + e(U.tgl(x.f.tanggal)) + '</b></td><td class="utama-m" data-l="Nama"><a class="tautan" href="' + e(x.tautan) + '">' + e(x.nama) + '</a></td>' +
            '<td data-l="Sumber">' + e(x.sumber) + '</td><td data-l="Cara">' + e(x.f.cara) + '</td><td data-l="Hasil"><span class="status ' + kelasStatus(x.f.status) + '">' + e(STATUS[x.f.status] || x.f.status) + '</span></td>' +
            '<td data-l="Petugas">' + e(namaRm(x.f.oleh)) + '</td><td data-l="Catatan">' + U.nilai(x.f.catatan || x.f.alasan) + '</td></tr>';
        }).join('') + '</tbody></table></div>' + (baris.length > 200 ? '<p class="redup teks-kecil" style="padding:8px 0">200 baris teratas ditampilkan. Unduh Excel untuk daftar penuh.</p>' : '')
        : U.kosong('phone-call', 'Belum ada follow up pada periode ini', 'Catatan follow up akan tersusun di sini dengan sendirinya.')) + '</div></div>';
  }
  function excelLaporan(st) {
    var p = periodeFu(st), oleh = Sesi.rm() ? Sesi.pengguna.username : (st.lapRm || '');
    var baris = barisLaporan(p, oleh).map(function (x) {
      return [x.f.tanggal, x.nama, x.sumber, x.f.cara, STATUS[x.f.status] || x.f.status, namaRm(x.f.oleh), x.f.alasan || '', x.f.catatan || '', x.f.jadwalBerikutnya || ''];
    });
    U.excel('Laporan Follow Up ' + p.dari + ' sd ' + p.sampai, 'Follow Up', 'LAPORAN FOLLOW UP · ' + p.judul.toUpperCase(),
      [['Tanggal', 13, 'tanggal'], ['Nama', 30], ['Sumber', 14], ['Cara', 12], ['Hasil', 18], ['Petugas', 20], ['Alasan', 26], ['Catatan', 40], ['Jadwal berikutnya', 15, 'tanggal']], baris);
  }

  /* tombol & pilihan yang sama dipakai tampilan daftar dan tampilan laporan */
  function pasangAksiFu(ctx, st) {
    var sel = ctx.el.querySelector('[data-f=rm]'); if (sel) sel.onchange = function () { st.rm = sel.value; MR.Router.segarkanDiam(); };
    var lap = ctx.el.querySelector('[data-f=lapRm]'); if (lap) lap.onchange = function () { st.lapRm = lap.value; MR.Router.segarkanDiam(); };
    var saya = ctx.el.querySelector('[data-f=saya]'); if (saya) saya.onchange = function () { st.saya = saya.checked; MR.Router.segarkanDiam(); };
    ['dari', 'sampai'].forEach(function (k) {
      var i = ctx.el.querySelector('[data-f=' + k + ']');
      if (i) i.onchange = function () { st[k] = i.value; MR.Router.segarkanDiam(); };
    });
    ctx.aksi({
      tampil: function (b) { st.v = b.dataset.v; st.batas = 0; MR.Router.segarkanDiam(); },
      status: function (b) { st.status = b.dataset.v; st.batas = 0; MR.Router.segarkanDiam(); },
      grup: function (b) { var id = b.dataset.v; if (st.grupBuka[id]) delete st.grupBuka[id]; else st.grupBuka[id] = 1; MR.Router.segarkanDiam(); },
      lagi: function () { st.batas = (st.batas || 100) + 100; MR.Router.segarkanDiam(); },
      lapPer: function (b) { st.per = b.dataset.v; MR.Router.segarkanDiam(); },
      lapExcel: function () { excelLaporan(st); },
      lapPdf: function () { var p = periodeFu(st); Dok.laporanFu(p.dari, p.sampai, Sesi.rm() ? Sesi.pengguna.username : (st.lapRm || ''), p.judul); }
    });
  }

  /* dari Majelis: tidak hadir 3 agenda Rutin berturut-turut (dihitung server; hilang setelah di-follow up atau hadir lagi) */
  var _mangkir = null;
  function muatMangkir() {
    var isi = function (d) { d = Object.assign({}, d, { daftar: (d.daftar || []).filter(function (x) { return !(DB.t.Profil.get(x.profilId) || {}).wafat; }) }); var s = JSON.stringify(d); if (!_mangkir || _mangkir.s !== s) { _mangkir = { s: s, daftar: d.daftar, kajian: d.kajian }; if (/^#\/followup/.test(location.hash)) MR.Router.segarkanDiam(); } };
    API.Q('majelis.mangkir', {}, { umur: 30000, diam: true, saatBerubah: isi }).then(isi).catch(function () { });
  }
  function htmlMangkir(pilih, q) {
    var l = ((_mangkir || {}).daftar || []).filter(function (x) { var i = Data.T().info.get(x.profilId); return i && (!q || i.cari.indexOf(q) > -1); }); if (!l.length) return '';
    return '<div class="pemisah-daftar"><span>Tidak hadir 3 kajian terakhir</span><b>' + l.length + '</b></div>' + l.slice(0, 40).map(function (x) {
      var p = DB.t.Profil.get(x.profilId); return kartuFu({ p: p, inf: Data.T().info.get(p.id), s: statusFu(p.id) }, pilih, ikon('calendar-x', 'kecil') + ' Tidak hadir ' + e(Majelis.tglKajian(_mangkir.kajian)) + ' · terakhir hadir ' + e(U.tgl(x.terakhir)) + (x.pj && !Sesi.rm() ? ' · ' + e(namaRm(x.pj)) : ''));
    }).join('');
  }
  MR.Router.daftar('followup', {
    judul: 'Follow Up', kerangka: 'tabel',
    render: function (ctx) {
      muatMangkir();
      var st = ctx.st; st.status = st.status || 'BELUM'; st.grupBuka = st.grupBuka || null;
      var semua = calonFu(), q = B.normTeks(st.q || '').toUpperCase(), n = { BELUM: 0, DIHUBUNGI: 0, BERSEDIA: 0, DIAJUKAN: 0, MENOLAK: 0, AKTIF: 0 };
      semua.forEach(function (x) { n[x.s]++; });
      var cocok = function (x) { return !q || x.inf.cari.indexOf(q) > -1; };
      var ag = agendaFu(semua, st.saya), jmlMangkir = ((_mangkir || {}).daftar || []).length, jmlAgenda = ag.telat.length + ag.kini.length + jmlMangkir;
      if (!st.v) st.v = jmlAgenda ? 'agenda' : 'grup';
      var pilih = ctx.arg[0] || '', atas = '', isi = '';
      var tabs = Bar.html('tampilan-followup', 'seg seg-penuh', [['agenda', 'Agenda', jmlAgenda], ['grup', 'Per grup', 0], ['tahap', 'Tahapan', 0], ['laporan', 'Laporan', 0]].map(function (x) {
        return '<button type="button" role="tab" data-a="tampil" data-v="' + x[0] + '" class="' + (st.v === x[0] ? 'aktif' : '') + '" aria-selected="' + (st.v === x[0]) + '">' + x[1] + (x[2] ? ' <span class="angka-kecil">' + x[2] + '</span>' : '') + '</button>';
      }).join(''), { atr: 'role="tablist" aria-label="Tampilan"' });
      if (st.v === 'laporan') {
        /* kartu kinerja disembunyikan di sini: laporan sudah memuat angkanya, agar tidak ada dua pilihan petugas */
        ctx.el.innerHTML = '<div class="hal-detail"><div class="fu-atas">' + tabs + '</div>' + htmlLaporan(st) + '</div>';
        pasangAksiFu(ctx, st);
        return;
      }
      if (st.v === 'agenda') {
        isi = htmlAgenda({ telat: ag.telat.filter(cocok), kini: ag.kini.filter(cocok), nanti: ag.nanti.filter(cocok) }, pilih); var mk = htmlMangkir(pilih, q); if (mk) isi = (ag.telat.length + ag.kini.length + ag.nanti.length ? isi : '') + mk;
      } else if (st.v === 'grup') {
        var dg = grupFu(semua);
        if (!st.grupBuka) { st.grupBuka = {}; if (dg[0]) st.grupBuka[dg[0].g.id] = 1; }
        if (q) dg = dg.map(function (d) { return B.normTeks(d.g.nama).toUpperCase().indexOf(q) > -1 ? d : { g: d.g, list: d.list.filter(cocok) }; }).filter(function (d) { return d.list.length; });
        isi = htmlGrup(dg, st, pilih, !!q);
      } else {
        var th = htmlTahap(semua.filter(cocok), n, st, pilih, !!q); atas = th.atas; isi = th.isi;
      }
      ctx.el.innerHTML = '<div class="ruang' + (ctx.arg[0] ? ' ada-rincian' : '') + '"><section class="panel panel-daftar panel-fu"><div class="panel-kepala"><h2>Follow Up</h2></div>' +
        '<div class="fu-atas">' + kartuKinerja(st) + tabs +
        (st.v === 'agenda' && Sesi.op() ? '<label class="baris teks-kecil" style="gap:8px"><span class="saklar"><input type="checkbox" data-f="saya"' + (st.saya ? ' checked' : '') + '><i></i></span><span>Hanya jadwal follow up saya</span></label>' : '') +
        '<div class="cari"><span>' + ikon('search') + '</span><input type="search" data-f="q" placeholder="' + (st.v === 'grup' ? 'Cari nama, HP, atau grup' : 'Cari nama, HP, ID') + '" value="' + e(st.q || '') + '"></div>' + atas + '</div>' +
        '<div class="gulir" data-gulir>' + isi + '</div></section><section data-rincian-wadah></section></div>';
      var inp = ctx.el.querySelector('[data-f=q]');
      inp.addEventListener('input', MR.U.debounce(function () { st.q = inp.value; MR.Router.segarkanDiam(); }, 160));
      pasangAksiFu(ctx, st);
      ctx.nanti(function () { Foto.isi(ctx.el); gambarFu(ctx, pilih); });
    },
    perbarui: function (ctx) { ctx.el.querySelector('.ruang').classList.toggle('ada-rincian', !!ctx.arg[0]); gambarFu(ctx, ctx.arg[0] || ''); }
  });
  /* pesan WhatsApp dari template (diatur di Pengaturan → Follow up & target RM) */
  function kirimWa(P, jangkar) {
    var daftar = templateWa();
    if (!daftar.length) { Pesan.wa(P); return; }
    var inf = Data.T().info.get(P.id), g = inf && inf.terakhir ? inf.terakhir.g : null;
    var isi = function (tpl) { return B.isiTemplate(tpl.isi, { sapaan: B.sapaan(P), nama: B.judul(P.nama), grup: g && g.nama ? g.nama : 'IBAD TOUR', rm: Sesi.pengguna.nama || '' }); };
    U.menuTarik(jangkar, daftar.map(function (tpl) { return { label: tpl.judul, ikon: 'message-square-text', fn: function () { Pesan.tulis(P, tpl.judul, isi(tpl)); } }; })
      .concat(['-', { label: 'Tulis pesan sendiri', ikon: 'pencil', fn: function () { Pesan.wa(P); } }]));
  }
  function gambarFu(ctx, pid) {
    var w = ctx.el.querySelector('[data-rincian-wadah]'); if (!w) return;
    ctx.el.querySelectorAll('[data-pilih-id]').forEach(function (k) { k.classList.toggle('pilih', k.getAttribute('data-pilih-id') === pid); });
    var p = DB.t.Profil.get(pid);
    if (!p) { w.innerHTML = '<div class="panel panel-rincian">' + U.kosong('phone-call', 'Pilih jamaah', 'Pilih dari agenda, grup, atau tahapan untuk mencatat hasil follow up dan menjadwalkan langkah berikutnya.') + '</div>'; return; }
    var inf = Data.T().info.get(pid), L = Data.L(), riw = L.fu.get(pid) || [], s = statusFu(pid), ag = Data.T().agt.get(pid), pj = (L.pjProfil.get(pid) || [])[0];
    var menunggu = pj && pj.status === 'MENUNGGU', bisaFu = (Sesi.op() || Sesi.rm()) && !p.wafat;
    var idx = s === 'MENOLAK' ? 1 : TAHAP.map(function (t) { return t[0]; }).indexOf(s);
    w.innerHTML = '<div class="panel panel-rincian"><a class="btn kecil kembali-hp" href="#/followup" style="margin-bottom:12px">' + ikon('arrow-left') + 'Kembali</a>' +
      '<div class="fu-kepala">' + U.avatar(p) + '<div class="fu-id"><h1>' + e(U.nm(p)) + '</h1>' +
      '<p class="redup"><a href="#/jamaah/' + e(p.id) + '">' + e(p.id) + '</a> · ' + (B.hpValid(p.hp) ? e(B.fmtHp(p.hp)) : 'Nomor HP belum ada') + (inf && inf.terakhir && inf.terakhir.g.nama ? ' · ' + e(inf.terakhir.g.nama) : '') + '</p>' +
      '<div class="baris bungkus"><span class="status ' + kelasStatus(s) + '">' + e(STATUS[s]) + '</span>' + (inf ? U.chips(inf.label) : '') + '</div></div>' +
      '<div class="fu-aksi">' + (B.hpValid(p.hp) ? '<button type="button" class="btn kecil" data-f="wa" aria-haspopup="menu">' + ikon('message-circle', 'kecil') + 'WhatsApp</button>' : '') +
      (s !== 'AKTIF' && !menunggu && bisaFu && Sesi.rm() ? '<button type="button" class="btn kecil primer" data-f="ajukan">' + ikon('send', 'kecil') + 'Ajukan aktivasi</button>' : '') +
      (s !== 'AKTIF' && bisaFu && Sesi.op() ? '<button type="button" class="btn kecil primer" data-f="aktifkan">' + ikon('badge-check', 'kecil') + 'Aktifkan</button>' : '') + '</div></div>' +
      Bar.html('tahapan-followup', 'tahapan fu-tahapan', TAHAP.map(function (t, i) {
        var k = i < idx ? 'lewat' : i === idx ? 'kini' : '';
        return '<div class="thp ' + k + '" title="' + e(t[1]) + '">' + (i <= idx ? ikon('circle-check', 'kecil') : '') + (t[2] ? '<span class="thp-pjg">' + e(t[1]) + '</span><span class="thp-pdk">' + e(t[2]) + '</span>' : e(t[1])) + '</div>';
      }).join(''), { atr: 'role="group" aria-label="Tahapan follow up"' }) +
      (p.wafat ? '<p class="pemberitahuan">' + ikon('flower-2') + '<span>' + (p.wafat === 'WAFAT' ? 'Telah wafat' + (p.wafatTgl ? ' ' + e(B.fmtWafat(p.wafatTgl)) : '') : 'Dilaporkan wafat') + '. Follow up dihentikan; riwayatnya tetap tersimpan.</span></p>' : '') +
      (menunggu ? '<p class="pemberitahuan">' + ikon('hourglass') + 'Pengajuan ' + e(pj.id) + ' menunggu verifikasi Operational (' + e(U.waktu(pj.dibuat)) + ').</p>' : '') +
      (pj && pj.status === 'DITOLAK' ? '<p class="pemberitahuan">' + ikon('circle-x') + 'Pengajuan terakhir ditolak: ' + e(pj.catatan) + '</p>' : '') +
      (ag && ag.status === 'AKTIF' ? '<p class="pemberitahuan ok">' + ikon('badge-check') + 'Aktif sebagai ' + e(U.jenisAnggota(ag.jenis)) + ' · ' + e(B.kodeAnggota(ag)) + ' sejak ' + e(U.tgl(ag.tanggalAktif)) + '.</p>' : '') +
      '<div class="grid-kartu dua" style="margin-top:16px">' +
      (bisaFu ? '<div class="ki"><div class="ki-kepala">' + ikon('notebook-pen') + '<h3>Catat follow up</h3></div>' + U.form([
        { k: 'tanggal', label: 'Tanggal', jenis: 'tanggal', nilai: B.hariIni(), lebar: 'l3' },
        { k: 'cara', label: 'Cara', jenis: 'pilih', kosong: false, opsi: ['WhatsApp', 'Telepon', 'Kunjungan', 'Majelis', 'Lainnya'], lebar: 'l3' },
        { k: 'status', label: 'Hasil', jenis: 'pilih', opsi: [['DIHUBUNGI', 'Sudah dihubungi'], ['BERSEDIA', 'Bersedia'], ['MENOLAK', 'Menolak / menunda']], wajib: true },
        { k: 'alasan', label: 'Alasan (wajib bila menolak/menunda)', maks: 200 },
        { k: 'catatan', label: 'Catatan', jenis: 'area', baris: 2, maks: 500 },
        { k: 'jadwalBerikutnya', label: 'Jadwal berikutnya (opsional)', jenis: 'tanggal' }
      ]) + '<div class="baris" style="justify-content:flex-end;margin-top:12px"><button type="button" class="btn primer" data-f="simpan">Simpan</button></div></div>' : '') +
      '<div class="ki"><div class="ki-kepala">' + ikon('history') + '<h3>Riwayat interaksi</h3>' + (riw.length ? '<span class="angka-kecil">' + riw.length + '</span>' : '') + '</div>' + (riw.length ? '<ul class="linimasa">' + riw.map(function (f, i) {
        return '<li class="' + (i === 0 ? 'utama' : '') + '"><div class="baris renggang"><b>' + e(STATUS[f.status] || f.status) + ' · ' + e(f.cara) + '</b>' +
          (Sesi.op() ? '<button type="button" class="btn kecil ikon hantu" data-f="hapusfu" data-id="' + e(f.id) + '" aria-label="Hapus catatan ' + e(U.tgl(f.tanggal)) + '" title="Hapus catatan">' + ikon('trash-2', 'kecil') + '</button>' : '') + '</div>' +
          '<small>' + e(U.tgl(f.tanggal)) + ' · ' + e(namaRm(f.oleh)) + (f.alasan ? ' · ' + e(f.alasan) : '') + '</small>' +
          (f.catatan ? '<p class="teks-kecil" style="margin-top:4px">' + e(f.catatan) + '</p>' : '') + (f.jadwalBerikutnya ? '<small class="redup">Jadwal berikutnya ' + e(U.tgl(f.jadwalBerikutnya)) + '</small>' : '') + '</li>';
      }).join('') + '</ul>' : '<p class="redup">Belum pernah di-follow up.</p>') + '</div></div></div>';
    Foto.isi(w);
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-f]'); if (!b || b.tagName === 'SELECT' || b.tagName === 'INPUT') return;
      var P = DB.t.Profil.get(pid), act = b.getAttribute('data-f');
      if (act === 'wa') kirimWa(P, b);
      else if (act === 'ajukan') Keanggotaan.ajukan(P);
      else if (act === 'aktifkan') Keanggotaan.aktifkan(P);
      else if (act === 'hapusfu') {
        var id = b.getAttribute('data-id');
        MR.UI.konfirmasi({ judul: 'Hapus catatan follow up?', pesan: 'Catatan ini dihapus permanen dan tidak bisa dikembalikan. Dipakai bila salah input.', ok: 'Hapus', bahaya: true }).then(function (ya) {
          if (!ya) return;
          MR.UI.kerja(null, function () { return API.panggil('followup.hapus', { id: id }); }).then(function () {
            Data.buang('FollowUp', [id]); MR.UI.toast('Catatan dihapus.', 'ok'); MR.Router.segarkanDiam();
          }).catch(function () { });
        });
      }
      else if (act === 'simpan') {
        var f = w.querySelector('form'), d = U.bacaForm(f); d.profilId = pid;
        MR.UI.kerja(b, function () { return T('followup.catat', d); }, { form: f }).then(function () { MR.UI.toast('Follow up tercatat.', 'ok'); MR.Router.segarkanDiam(); }).catch(function () { });
      }
    };
  }
  W.Layanan = { agenda: function (hanyaSaya) { return agendaFu(calonFu(), hanyaSaya); }, catatSetoran: catatSetoran, statusFu: statusFu, STATUS_FU: STATUS, kinerja: kinerja, targetUser: targetUser, templateWa: templateWa, TEMPLATE_BAWAAN: TEMPLATE_BAWAAN };
})(window, document);
