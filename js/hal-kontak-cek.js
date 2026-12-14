/* =====================================================================
 * hal-kontak-cek.js — Cocokkan Kontak (nomor HP & foto dari Google Kontak)
 * dan Perlu Dicek (temuan data berprioritas)
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;
  function lebar() { return W.innerWidth > 840; }

  /* ================= Cocokkan Kontak ================= */
  var K = null;   /* { kontak, label, hasil:{cocok, mirip, tidak}, tab, ambilFoto } */
  function cocokkan(data) {
    var t = Data.T(), tokenIdx = {}, namaIdx = {};
    data.kontak.forEach(function (k, i) {
      k.nn = B.normNama(k.n); k.i = i;
      (namaIdx[k.nn] = namaIdx[k.nn] || []).push(k);
      k.nn.split(' ').forEach(function (tok) { if (tok.length >= 3) (tokenIdx[tok] = tokenIdx[tok] || []).push(k); });
    });
    var cocok = [], mirip = [], tidak = [];
    DB.t.Profil.forEach(function (p) {
      if (p.arsip === 'YA' || B.hpValid(p.hp)) return;
      var inf = t.info.get(p.id) || { riwayat: [] }, nn = B.normNama(p.nama);
      var labelGrup = inf.riwayat.map(function (r) { var d = B.keDate(r.tanggal); return d ? d.getUTCFullYear() + '|' + (d.getUTCMonth() + 1) : ''; });
      var persis = (namaIdx[nn] || []).filter(function (k) { return k.hp.length; });
      if (persis.length === 1 && persis[0].hp.length === 1) { cocok.push({ p: p, k: persis[0], hp: persis[0].hp[0], pilih: true }); return; }
      var calon = {};
      persis.forEach(function (k) { calon[k.i] = { k: k, s: 1 }; });
      nn.split(' ').forEach(function (tok) {
        (tokenIdx[tok] || []).forEach(function (k) {
          if (calon[k.i] || !k.hp.length) return;
          var s = B.kemiripan(p.nama, k.n);
          var lb = (k.l || []).some(function (l) { var x = B.bacaLabelBerangkat(l); return x && labelGrup.indexOf(x.th + '|' + x.bl) > -1; });
          if (lb) s += 0.12;
          if (s >= 0.72) calon[k.i] = { k: k, s: s };
        });
      });
      var c = Object.keys(calon).map(function (i) { return calon[i]; }).sort(function (a, b) { return b.s - a.s; }).slice(0, 4);
      if (c.length) mirip.push({ p: p, calon: c, labelGrup: labelGrup });
      else tidak.push({ p: p, labelGrup: labelGrup });
    });
    var urut = function (a, b) { return a.p.nama < b.p.nama ? -1 : 1; };
    cocok.sort(urut); mirip.sort(urut); tidak.sort(urut);
    return { cocok: cocok, mirip: mirip, tidak: tidak };
  }
  function grupTerakhir(p) { var i = Data.T().info.get(p.id); return i && i.terakhir ? i.terakhir.g.nama || '' : ''; }
  function fotoKontak(k) { return k.f ? '<span class="av kecil"><img alt="" loading="lazy" referrerpolicy="no-referrer" src="' + e(k.f.replace(/=s\d+(-c)?$/, '=s96-c')) + '"></span>' : '<span class="av kecil">' + e(B.inisial(k.n)) + '</span>'; }
  function terapkan(items, tombol) {
    var bagian = []; for (var i = 0; i < items.length; i += 20) bagian.push(items.slice(i, i + 20));
    var jumlah = 0;
    return MR.UI.kerja(tombol, function () {
      return bagian.reduce(function (j, isi) {
        return j.then(function () { return API.panggil('kontak.terapkan', { items: isi }, { batas: 180000 }).then(function (r) { Data.terapkan('Profil', r.profil); jumlah += r.profil.length; }); });
      }, Promise.resolve());
    }).then(function () { MR.UI.toast(jumlah + ' profil diperbarui dari Google Kontak.', 'ok'); return jumlah; });
  }
  MR.Router.daftar('kontak', {
    judul: 'Cocokkan Kontak',
    render: function (ctx) {
      var op = Sesi.op();
      var h = '<div class="kepala-hal"><div class="judul"><h1>Cocokkan Kontak (Nomor HP)</h1><p>Sumber: Google Kontak akun kantor, label Alumni Jamaah Umrah dan label per keberangkatan. Google Kontak hanya dibaca, tidak pernah diubah.</p></div>' +
        '<div class="aksi">' + (op ? '<button type="button" class="btn" data-a="sinkronFoto">' + ikon('image') + 'Sinkron foto</button>' : '') + '<button type="button" class="btn primer" data-a="muat">' + ikon('refresh-cw') + (K ? 'Ambil ulang' : 'Ambil dari Google Kontak') + '</button></div></div>';
      if (!K) {
        h += '<div class="panel" style="padding:8px">' + U.kosong('contact-round', 'Belum mengambil kontak', 'Tekan "Ambil dari Google Kontak". Nama yang sama dengan satu nomor bisa disetujui sekaligus; nama mirip dipilih satu per satu.') + '</div>';
        ctx.el.innerHTML = h;
      } else {
        var tab = K.tab || 'cocok', H = K.hasil;
        h += '<div class="panel" style="padding:20px"><div class="baris renggang bungkus" style="margin-bottom:14px"><div class="seg">' + [['cocok', 'Cocok', H.cocok.length], ['mirip', 'Mirip', H.mirip.length], ['tidak', 'Tidak ditemukan', H.tidak.length]].map(function (x) {
          return '<button type="button" data-a="tab" data-v="' + x[0] + '" class="' + (tab === x[0] ? 'aktif' : '') + '">' + x[1] + ' (' + x[2] + ')</button>';
        }).join('') + '</div><span class="redup teks-kecil">' + K.kontak.length.toLocaleString('id-ID') + ' kontak berlabel terbaca · ' + e(U.waktu(new Date(K.waktu + 7 * 3600e3).toISOString().replace('T', ' ').slice(0, 16))) + '</span></div>' +
          (op ? '<label class="baris" style="margin-bottom:12px"><span class="saklar"><input type="checkbox" data-foto' + (K.ambilFoto !== false ? ' checked' : '') + '><i></i></span><span>Ambil juga foto dari kontak bila profil belum punya foto</span></label>' : '');
        if (tab === 'cocok') {
          var dipilih = H.cocok.filter(function (x) { return x.pilih; }).length;
          h += '<div class="baris renggang" style="margin-bottom:8px"><span><b>' + H.cocok.length + '</b> nama cocok persis dengan satu nomor</span><button type="button" class="btn primer kecil" data-a="setujuiCocok"' + (dipilih ? '' : ' disabled') + '>' + ikon('check', 'kecil') + 'Setujui yang dipilih (' + dipilih + ')</button></div>' +
            (H.cocok.length ? '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th><input type="checkbox" data-semua aria-label="Pilih semua"' + (dipilih === H.cocok.length ? ' checked' : '') + '></th><th>Jamaah</th><th>Grup</th><th>Nama di kontak</th><th>Nomor HP</th></tr></thead><tbody>' +
              H.cocok.map(function (x, i) { return '<tr><td data-l="Pilih"><input type="checkbox" data-i="' + i + '"' + (x.pilih ? ' checked' : '') + '></td><td class="utama-m" data-l="Jamaah"><a class="baris" href="#/jamaah/' + e(x.p.id) + '">' + U.avatar(x.p, 'kecil') + '<b>' + e(x.p.nama) + '</b></a></td><td data-l="Grup">' + U.nilai(grupTerakhir(x.p)) + '</td><td data-l="Kontak"><span class="baris">' + fotoKontak(x.k) + e(x.k.n) + '</span></td><td data-l="Nomor" class="angka"><b>' + e(B.fmtHp(x.hp)) + '</b></td></tr>'; }).join('') + '</tbody></table></div>' : U.kosong('check', 'Tidak ada nama yang cocok persis'));
        } else if (tab === 'mirip') {
          h += H.mirip.length ? H.mirip.slice(0, 150).map(function (x, i) {
            return '<div class="kd-hasil"><div class="tumbuh"><a class="baris" href="#/jamaah/' + e(x.p.id) + '">' + U.avatar(x.p, 'kecil') + '<span><b>' + e(x.p.nama) + '</b><br><small class="redup">' + e(grupTerakhir(x.p) || x.p.id) + '</small></span></a>' +
              '<div class="konflik">' + x.calon.map(function (c, ci) {
                return c.k.hp.map(function (n, ni) { return '<label style="margin:4px 0"><input type="radio" name="m' + i + '" data-mirip="' + i + '|' + ci + '|' + ni + '"' + (ci === 0 && ni === 0 ? ' checked' : '') + '>' + fotoKontak(c.k) + '<span class="tumbuh"><b>' + e(c.k.n) + '</b> · <span class="angka">' + e(B.fmtHp(n)) + '</span><br><small class="redup">' + e((c.k.l || []).join(', ')) + ' · kemiripan ' + Math.round(Math.min(1, c.s) * 100) + '%</small></span></label>'; }).join('');
              }).join('') + '</div></div><button type="button" class="btn kecil primer" data-a="setujuiMirip" data-i="' + i + '">Setujui</button></div>';
          }).join('') + (H.mirip.length > 150 ? '<p class="redup">+' + (H.mirip.length - 150) + ' lainnya. Setujui yang di atas terlebih dahulu.</p>' : '') : U.kosong('check', 'Tidak ada nama mirip');
        } else {
          h += H.tidak.length ? '<p class="redup teks-kecil" style="margin-bottom:8px">Banyak kontak disimpan dengan nama panggilan. Cari manual di antara kontak berlabel keberangkatan yang sama.</p>' + H.tidak.slice(0, 200).map(function (x, i) {
            return '<div class="kd-hasil"><a class="baris tumbuh" href="#/jamaah/' + e(x.p.id) + '">' + U.avatar(x.p, 'kecil') + '<span><b>' + e(x.p.nama) + '</b><br><small class="redup">' + e(grupTerakhir(x.p) || 'Belum ada grup') + '</small></span></a><button type="button" class="btn kecil" data-a="cariManual" data-i="' + i + '">' + ikon('search', 'kecil') + 'Cari di kontak</button></div>';
          }).join('') : U.kosong('check', 'Semua jamaah tanpa nomor sudah punya kandidat');
        }
        h += '</div>';
        ctx.el.innerHTML = h;
      }
      Foto.isi(ctx.el);
      ctx.aksi({
        muat: function (b) {
          MR.UI.kerja(b, function () { return API.panggil('kontak.muat', { segar: !!K }, { batas: 120000 }); }).then(function (d) {
            K = { kontak: d.kontak, label: d.label, waktu: d.waktu, hasil: cocokkan(d), tab: 'cocok', ambilFoto: K ? K.ambilFoto : true };
            MR.Router.segarkanDiam();
          }).catch(function () { });
        },
        tab: function (b) { K.tab = b.dataset.v; MR.Router.segarkanDiam(); },
        setujuiCocok: function (b) {
          var it = K.hasil.cocok.filter(function (x) { return x.pilih; });
          terapkan(it.map(function (x) { return { profilId: x.p.id, hp: x.hp, kontakId: x.k.r, foto: x.k.f, ambilFoto: K.ambilFoto !== false }; }), b).then(function () { K.hasil = cocokkan({ kontak: K.kontak }); MR.Router.segarkanDiam(); }).catch(function () { });
        },
        setujuiMirip: function (b) {
          var i = +b.dataset.i, x = K.hasil.mirip[i], r = ctx.el.querySelector('input[name="m' + i + '"]:checked'); if (!x || !r) return;
          var a = r.dataset.mirip.split('|'), c = x.calon[+a[1]];
          terapkan([{ profilId: x.p.id, hp: c.k.hp[+a[2]], kontakId: c.k.r, foto: c.k.f, ambilFoto: K.ambilFoto !== false }], b).then(function () { K.hasil.mirip.splice(i, 1); MR.Router.segarkanDiam(); }).catch(function () { });
        },
        cariManual: function (b) { cariManual(K.hasil.tidak[+b.dataset.i], +b.dataset.i); },
        sinkronFoto: function (b) {
          var total = 0;
          function putar(lanjut) { return API.panggil('kontak.sinkronFoto', { lanjut: lanjut }, { batas: 300000 }).then(function (r) { Data.terapkan('Profil', r.profil); total += r.profil.length; return r.sisa > 0 && r.profil.length ? putar(true) : null; }); }
          MR.UI.kerja(b, function () { return putar(false); }).then(function () { MR.UI.toast(total ? total + ' foto diperbarui dari Google Kontak.' : 'Foto sudah sama dengan Google Kontak.', 'ok'); MR.Router.segarkanDiam(); }).catch(function () { });
        }
      });
      ctx.on('change', '[data-i]', function (el) { if (el.type !== 'checkbox') return; K.hasil.cocok[+el.dataset.i].pilih = el.checked; MR.Router.segarkanDiam(); });
      ctx.on('change', '[data-semua]', function (el) { K.hasil.cocok.forEach(function (x) { x.pilih = el.checked; }); MR.Router.segarkanDiam(); });
      ctx.on('change', '[data-foto]', function (el) { K.ambilFoto = el.checked; });
    }
  });
  function cariManual(x, i) {
    var sama = K.kontak.filter(function (k) { return (k.l || []).some(function (l) { var b = B.bacaLabelBerangkat(l); return b && x.labelGrup.indexOf(b.th + '|' + b.bl) > -1; }) && k.hp.length; });
    var m = MR.UI.modal({ judul: 'Cari nomor untuk ' + B.judul(x.p.nama), sub: sama.length ? sama.length + ' kontak berlabel keberangkatan yang sama. Ketik untuk mencari semua kontak.' : 'Ketik nama panggilan atau sebagian nama.', lebar: true,
      isi: '<div class="cari">' + ikon('search') + '<input type="search" data-q placeholder="Cari nama di kontak…"></div><div class="palet-hasil" data-h></div>', kaki: '<button type="button" class="btn" data-tutup>Tutup</button>' });
    var q = m.el.querySelector('[data-q]'), h = m.el.querySelector('[data-h]');
    function gambar() {
      var t = B.normTeks(q.value), list = t.length >= 2 ? K.kontak.filter(function (k) { return k.hp.length && B.normTeks(k.n).indexOf(t) > -1; }).slice(0, 60) : sama.slice(0, 80);
      h.innerHTML = list.length ? list.map(function (k) { return k.hp.map(function (n) { return '<button type="button" class="orang-mini" data-k="' + k.i + '" data-n="' + e(n) + '">' + fotoKontak(k) + '<span class="tumbuh"><b>' + e(k.n) + '</b><small>' + e(B.fmtHp(n)) + ' · ' + e((k.l || []).join(', ')) + '</small></span>' + ikon('check', 'kecil') + '</button>'; }).join(''); }).join('') : U.kosong('search', 'Tidak ada kontak');
    }
    q.addEventListener('input', MR.U.debounce(gambar, 120)); gambar();
    h.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-k]'); if (!b) return;
      var k = K.kontak[+b.dataset.k];
      terapkan([{ profilId: x.p.id, hp: b.dataset.n, kontakId: k.r, foto: k.f, ambilFoto: K.ambilFoto !== false }], null).then(function () { m.tutup(true); K.hasil.tidak.splice(i, 1); MR.Router.segarkanDiam(); }).catch(function () { });
    });
  }

  /* ================= Perlu Dicek ================= */
  var CARA = {
    NIK: 'Periksa kembali KTP atau Kartu Keluarga jamaah. NIK harus 16 angka; digit 7–12 memuat tanggal lahir (ditambah 40 untuk perempuan).',
    PASPOR: 'Cocokkan dengan halaman biodata paspor: nomor, tanggal terbit, dan tanggal habis. Masa berlaku minimal 6 bulan dari tanggal berangkat.',
    IMPOR: 'Baris impor ini ditahan karena identitasnya meragukan atau tidak lengkap. Lengkapi datanya, lalu masukkan sebagai profil baru atau gabungkan ke profil yang sudah ada.',
    DATA: 'Periksa data di berkas asli (KTP, KK, paspor), lalu perbaiki isian di profil.',
    KONTAK: 'Lengkapi nomor HP dari Google Kontak atau konfirmasi langsung ke jamaah.',
    BEDA: 'Data dari dua sumber berbeda. Pilih nilai yang benar sesuai dokumen asli.'
  };
  function namaCek(c) {
    var p = c.profilId ? DB.t.Profil.get(c.profilId) : null; if (p) return p.nama;
    try { return (JSON.parse(c.data || '{}').data || {}).nama || 'Baris impor tanpa nama'; } catch (x) { return 'Baris impor'; }
  }
  var PRI = { 1: ['Penting', 'kurang'], 2: ['Perlu dicek', 'cek'], 3: ['Info', 'netral'] };
  MR.Router.daftar('cek', {
    judul: 'Perlu Dicek',
    render: function (ctx) {
      var st = ctx.st, status = st.status || 'TERBUKA', pri = st.pri || '';
      var semua = Array.from(DB.t.PerluDicek.values());
      var total = semua.length, selesai = semua.filter(function (c) { return c.status === 'SELESAI'; }).length;
      var hit = { 1: 0, 2: 0, 3: 0 }; semua.forEach(function (c) { if (c.status === 'TERBUKA') hit[+c.prioritas || 2]++; });
      var list = semua.filter(function (c) { return c.status === status && (!pri || String(c.prioritas) === pri) && (!st.kat || c.kategori === st.kat); })
        .sort(function (a, b) { return (+a.prioritas - +b.prioritas) || (String(a.dibuat) < String(b.dibuat) ? 1 : -1); });
      var tampil = list.slice(0, st.n || 60), pilih = ctx.arg[0] || (lebar() && tampil[0] ? tampil[0].id : '');
      var kat = {}; semua.forEach(function (c) { kat[c.kategori] = 1; });
      ctx.el.innerHTML = '<div class="ruang' + (ctx.arg[0] ? ' ada-rincian' : '') + '"><section class="panel panel-daftar"><div class="panel-kepala"><h2>Perlu Dicek</h2></div><div style="padding:0 16px 10px" class="tumpuk-8">' +
        '<div class="baris bungkus">' + [['1', 'Penting'], ['2', 'Perlu dicek'], ['3', 'Info']].map(function (x) { return '<button type="button" class="chip ' + (pri === x[0] ? 'gelap' : '') + '" data-a="pri" data-v="' + x[0] + '">' + x[1] + ' · ' + hit[x[0]] + '</button>'; }).join('') + '</div>' +
        '<div class="baris"><select class="inp" data-kat style="height:34px"><option value="">Semua kategori</option>' + Object.keys(kat).sort().map(function (k) { return '<option' + (st.kat === k ? ' selected' : '') + '>' + e(k) + '</option>'; }).join('') + '</select>' +
        '<select class="inp" data-status style="height:34px"><option value="TERBUKA"' + (status === 'TERBUKA' ? ' selected' : '') + '>Terbuka</option><option value="SELESAI"' + (status === 'SELESAI' ? ' selected' : '') + '>Selesai</option></select></div>' +
        '<div><div class="baris renggang teks-kecil"><span class="redup">Progres pemeriksaan</span><b>Selesai ' + selesai + ' dari ' + total + '</b></div>' + U.bilah(total ? selesai / total * 100 : 0) + '</div></div>' +
        '<div class="gulir" data-gulir>' + (tampil.length ? tampil.map(function (c) {
          var p = PRI[+c.prioritas] || PRI[2], g = DB.t.Grup.get(c.grupId) || (c.profilId && Data.T().info.get(c.profilId) && Data.T().info.get(c.profilId).terakhir ? Data.T().info.get(c.profilId).terakhir.g : null);
          return '<a class="kd' + (c.id === pilih ? ' pilih' : '') + '" href="#/cek/' + e(c.id) + '" data-pilih-id="' + e(c.id) + '"><div class="baris renggang"><span class="status ' + p[1] + '">' + p[0] + '</span><small class="redup">' + e(c.kategori) + '</small></div>' +
            '<div class="kd-nama" style="margin-top:8px">' + e(namaCek(c)) + '</div><div class="kd-sub">' + (g ? e(g.nama) + ' · ' : '') + e(c.masalah) + '</div></a>';
        }).join('') + (list.length > tampil.length ? '<button type="button" class="btn kecil" style="width:100%" data-a="lagi">Tampilkan lagi (' + (list.length - tampil.length) + ')</button>' : '') : U.kosong('circle-check', status === 'TERBUKA' ? 'Tidak ada temuan terbuka' : 'Belum ada yang selesai')) + '</div></section>' +
        '<section data-rincian-wadah></section></div>';
      ctx.aksi({
        pri: function (b) { st.pri = st.pri === b.dataset.v ? '' : b.dataset.v; MR.Router.segarkanDiam(); },
        lagi: function () { st.n = (st.n || 60) + 60; MR.Router.segarkanDiam(); }
      });
      ctx.on('change', '[data-kat]', function (el) { st.kat = el.value; MR.Router.segarkanDiam(); });
      ctx.on('change', '[data-status]', function (el) { st.status = el.value; MR.Router.segarkanDiam(); });
      ctx.nanti(function () { Foto.isi(ctx.el); rincianCek(ctx, pilih); });
    },
    perbarui: function (ctx) { var id = ctx.arg[0] || ''; ctx.el.querySelector('.ruang').classList.toggle('ada-rincian', !!id); rincianCek(ctx, id || (lebar() ? (ctx.el.querySelector('[data-pilih-id]') || { getAttribute: function () { return ''; } }).getAttribute('data-pilih-id') : '')); }
  });
  function rincianCek(ctx, id) {
    var w = ctx.el.querySelector('[data-rincian-wadah]'); if (!w) return;
    ctx.el.querySelectorAll('[data-pilih-id]').forEach(function (k) { k.classList.toggle('pilih', k.getAttribute('data-pilih-id') === id); });
    var c = DB.t.PerluDicek.get(id);
    if (!c) { w.innerHTML = '<div class="panel panel-rincian">' + U.kosong('list-checks', 'Pilih temuan', 'Rincian temuan dan isian perbaikan tampil di sini.') + '</div>'; return; }
    var p = c.profilId ? DB.t.Profil.get(c.profilId) : null, pr = PRI[+c.prioritas] || PRI[2], op = Sesi.op(), data = {};
    try { data = JSON.parse(c.data || '{}'); } catch (x) { }
    var g = DB.t.Grup.get(c.grupId);
    var h = '<div class="panel panel-rincian"><a class="btn kecil kembali-hp" href="#/cek" style="margin-bottom:12px">' + ikon('arrow-left') + 'Kembali</a>' +
      '<div class="baris renggang bungkus"><div class="baris bungkus"><span class="status ' + pr[1] + '">' + pr[0] + '</span><span class="redup">' + e(c.kategori) + (g ? ' · ' + e(g.nama) : '') + '</span>' + (c.status === 'SELESAI' ? '<span class="status lengkap">Selesai</span>' : '') + '</div>' +
      (p ? '<a class="btn kecil" href="#/jamaah/' + e(p.id) + '">' + ikon('external-link', 'kecil') + 'Buka profil</a>' : '') + '</div>' +
      '<h1 style="margin:12px 0 16px">' + e(namaCek(c)) + '</h1>' +
      '<div class="ki" style="margin-bottom:14px"><small class="redup">Temuan</small><div class="baris renggang" style="margin-top:4px"><b style="font-size:16px">' + e(c.masalah) + '</b>' + ikon('circle-alert') + '</div>' + (c.nilai ? '<p style="margin-top:6px">Nilai ditemukan: <b class="angka" style="color:#B91C1C">' + e(c.nilai) + '</b></p>' : '') +
      '<p class="teks-kecil redup" style="margin-top:6px">Dicatat ' + e(U.waktu(c.dibuat)) + (c.selesaiOleh ? ' · selesai oleh ' + e(c.selesaiOleh) + ' ' + e(U.waktu(c.selesaiPada)) : '') + '</p></div>' +
      '<div class="ki" style="margin-bottom:14px"><div class="ki-kepala">' + ikon('info') + '<h3>Cara memeriksa</h3></div><p>' + e(CARA[c.kategori] || CARA.DATA) + '</p></div>';
    if (op && c.status === 'TERBUKA') {
      if (c.kategori === 'IMPOR') {
        var d = data.data || {}, ps = data.peserta || {};
        h += '<div class="ki"><div class="ki-kepala">' + ikon('pencil') + '<h3>Lengkapi & masukkan</h3></div>' + U.form([
          { k: 'nama', label: 'Nama lengkap', wajib: true, lebar: 'l4' }, { k: 'jk', label: 'Jenis kelamin', jenis: 'pilih', opsi: [['L', 'Laki-laki'], ['P', 'Perempuan']], lebar: 'l2' },
          { k: 'nik', label: 'NIK (16 angka)', jenis: 'nik', lebar: 'l3' }, { k: 'tglLahir', label: 'Tanggal lahir', jenis: 'tanggal', lebar: 'l3' },
          { k: 'tempatLahir', label: 'Tempat lahir', lebar: 'l3' }, { k: 'paspor', label: 'Nomor paspor', lebar: 'l3' },
          { k: 'pasporTerbit', label: 'Paspor terbit', jenis: 'tanggal', lebar: 'l3' }, { k: 'pasporHabis', label: 'Paspor habis', jenis: 'tanggal', lebar: 'l3' },
          { k: 'alamat', label: 'Alamat', jenis: 'area', baris: 2 }], d) +
          (ps.peran && ps.peran !== 'JAMAAH' ? '<p class="teks-kecil" style="margin-top:8px">Peran di grup: <b>' + e(U.peran(ps.peran)) + '</b></p>' : '') +
          '<div class="baris bungkus" style="margin-top:14px"><button type="button" class="btn primer" data-c="masukkan">' + ikon('user-plus') + 'Masukkan sebagai profil baru</button><button type="button" class="btn" data-c="gabungke">' + ikon('git-merge') + 'Masukkan ke profil yang ada…</button><button type="button" class="btn hantu" data-c="selesai">Abaikan & tandai selesai</button></div></div>';
      } else if (p) {
        var f = c.kategori === 'NIK' ? [{ k: 'nik', label: 'NIK (16 digit)', jenis: 'nik', lebar: 'l3' }, { k: 'jk', label: 'Jenis kelamin', jenis: 'pilih', opsi: [['L', 'Laki-laki'], ['P', 'Perempuan']], lebar: 'l3' }, { k: 'tglLahir', label: 'Tanggal lahir', jenis: 'tanggal', lebar: 'l3' }]
          : c.kategori === 'PASPOR' ? [{ k: 'paspor', label: 'Nomor paspor', lebar: 'l3' }, { k: 'pasporTerbit', label: 'Tanggal terbit', jenis: 'tanggal', lebar: 'l3' }, { k: 'pasporHabis', label: 'Berlaku hingga', jenis: 'tanggal', lebar: 'l3' }]
            : c.kategori === 'KONTAK' ? [{ k: 'hp', label: 'Nomor HP', jenis: 'hp', lebar: 'l3' }] : [];
        h += '<div class="ki"><div class="ki-kepala">' + ikon('pencil') + '<h3>Perbaiki data</h3></div>' + (f.length ? U.form(f, p) : '<p class="redup">Perbaiki lewat formulir profil.</p>') +
          '<div class="baris bungkus" style="margin-top:14px">' + (f.length ? '<button type="button" class="btn primer" data-c="simpan">' + ikon('save') + 'Simpan & tandai selesai</button>' : '<button type="button" class="btn primer" data-c="ubah">' + ikon('pencil') + 'Ubah profil</button>') +
          '<button type="button" class="btn" data-c="selesai">Tandai selesai</button></div></div>';
      } else h += '<button type="button" class="btn" data-c="selesai">Tandai selesai</button>';
    } else if (op && c.status === 'SELESAI' && c.kategori !== 'IMPOR') h += '<button type="button" class="btn" data-c="buka">' + ikon('rotate-ccw') + 'Buka lagi</button>';
    w.innerHTML = h + '</div>';
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-c]'); if (!b) return;
      var a = b.dataset.c, form = w.querySelector('form');
      if (a === 'ubah') return FormProfil.buka(p);
      if (a === 'selesai' || a === 'buka') return MR.UI.kerja(b, function () { return T('cek.simpan', { id: c.id, status: a === 'buka' ? 'TERBUKA' : 'SELESAI' }); }).then(function () { MR.UI.toast(a === 'buka' ? 'Temuan dibuka lagi.' : 'Temuan ditandai selesai.', 'ok'); App.saatData(); MR.Router.muatUlang(); }).catch(function () { });
      if (a === 'simpan') {
        var dd = U.bacaForm(form), v = B.validasiProfil(Object.assign({}, p, dd, { nik: B.normNik(dd.nik || p.nik || '') }));
        var gal = {}; Object.keys(dd).forEach(function (k) { if (v.galat[k]) gal[k] = v.galat[k]; });
        if (Object.keys(gal).length) { MR.UI.tandaiGalat(form, gal); return; }
        return MR.UI.kerja(b, function () { return T('cek.simpan', { id: c.id, perbaikan: dd, status: 'SELESAI' }); }, { form: form }).then(function () { MR.UI.toast('Data diperbaiki dan temuan selesai.', 'ok'); App.saatData(); MR.Router.muatUlang(); }).catch(function () { });
      }
      if (a === 'masukkan') {
        var d2 = U.bacaForm(form);
        if (!d2.nama) { MR.UI.tandaiGalat(form, { nama: 'Nama wajib diisi.' }); return; }
        var v2 = B.validasiProfil(Object.assign({}, d2, { nik: B.normNik(d2.nik) })); if (!v2.sah) { MR.UI.tandaiGalat(form, v2.galat); return; }
        if (!B.nikValid(d2.nik) && !B.pasporValid(d2.paspor) && !d2.tglLahir) { MR.UI.toast('Isi minimal NIK, nomor paspor, atau tanggal lahir yang sah.', 'warn'); return; }
        return MR.UI.kerja(b, function () { return T('cek.masukkan', { id: c.id, data: d2 }); }, { form: form }).then(function (r) { MR.UI.toast(r.profil.nama + ' dimasukkan (' + r.profil.id + ').', 'ok'); App.saatData(); location.hash = '#/jamaah/' + r.profil.id; }).catch(function () { });
      }
      if (a === 'gabungke') {
        var d3 = U.bacaForm(form);
        return U.pilihProfil({ judul: 'Masukkan ke profil yang ada', sub: 'Isian kosong di profil itu dilengkapi dari baris ini, lalu ditambahkan ke grup.' }).then(function (x) {
          if (!x || x.baru) return;
          MR.UI.kerja(b, function () { return T('cek.masukkan', { id: c.id, data: d3, targetId: x.id }); }).then(function () { MR.UI.toast('Dimasukkan ke ' + x.nama + '.', 'ok'); App.saatData(); MR.Router.muatUlang(); }).catch(function () { });
        });
      }
    };
  }
})(window, document);
