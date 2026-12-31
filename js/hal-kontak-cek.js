/* =====================================================================
 * hal-kontak-cek.js — Cocokkan Kontak (nomor HP & foto dari Google Kontak)
 * dan Perlu Dicek (temuan data berprioritas)
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;
  function lebar() { return W.innerWidth > 840; }

  /* ================= Cocokkan Kontak =================
   * v2.5.0: yang dicari nomor HP DAN foto. Kontak tanpa nomor HP tetap dicocokkan bila punya foto, dan jamaah
   * yang nomornya sudah ada tetap dicarikan fotonya. Tiap pasangan hanya mengisi yang masih kosong. */
  var K = null;   /* { kontak, label, hasil:{cocok, mirip, tidak}, tab, cari } */
  /* kata yang dipakai banyak kontak (SITI, MUHAMMAD) tidak cukup khas untuk mencocokkan sendirian */
  var KHAS_MAKS = 8;
  /* yang dibutuhkan jamaah ini dan bisa diisi oleh kontak itu */
  function isiDari(p, k, butuh) {
    var o = { hp: butuh.hp && k.hp.length > 0, foto: butuh.foto && !!k.f };
    return o.hp || o.foto ? o : null;
  }
  function cocokkan(data) {
    var t = Data.T(), tokenIdx = {}, namaIdx = {}, hpIdx = {}, bolehFoto = !Sesi.rm() && data.cari !== 'hp', bolehHp = data.cari !== 'foto';
    var khasKata = function (w) { return w.length >= 4 && (tokenIdx[w] || []).length <= KHAS_MAKS; };
    data.kontak.forEach(function (k, i) {
      k.nn = B.normNama(k.n); k.i = i; if (!k.nn) return;
      (namaIdx[k.nn] = namaIdx[k.nn] || []).push(k);
      k.hp.forEach(function (h) { (hpIdx[h] = hpIdx[h] || []).push(k); });
      k.nn.split(' ').forEach(function (tok) { if (tok.length >= 3) (tokenIdx[tok] = tokenIdx[tok] || []).push(k); });
    });
    /* nama yang dipakai lebih dari satu jamaah: satu kontak tidak boleh otomatis masuk ke semuanya */
    var kembar = {}; DB.t.Profil.forEach(function (p) { if (p.arsip !== 'YA') { var n = B.normNama(p.nama); kembar[n] = (kembar[n] || 0) + 1; } });
    var cocok = [], mirip = [], tidak = [];
    DB.t.Profil.forEach(function (p) {
      if (p.arsip === 'YA') return;
      var hpAda = B.hpValid(p.hp), butuh = { hp: bolehHp && !hpAda, foto: bolehFoto && !p.fotoId };
      if (!butuh.hp && !butuh.foto) return;
      var inf = t.info.get(p.id) || { riwayat: [] }, nn = B.normNama(p.nama), hpP = hpAda ? B.normHp(p.hp) : '';
      var labelGrup = inf.riwayat.map(function (r) { var d = B.keDate(r.tanggal); return d ? d.getUTCFullYear() + '|' + (d.getUTCMonth() + 1) : ''; });
      var samaLabel = function (k) { return (k.l || []).some(function (l) { var x = B.bacaLabelBerangkat(l); return x && labelGrup.indexOf(x.th + '|' + x.bl) > -1; }); };
      /* nomornya sudah diketahui: kontak dengan nama sama tetapi nomor lain bukan orang ini */
      var bedaNomor = function (k) { return hpP && k.hp.length > 0 && k.hp.indexOf(hpP) < 0; };
      var persis = (namaIdx[nn] || []).filter(function (k) { return isiDari(p, k, butuh); });
      var yakin = persis.filter(function (k) { return !bedaNomor(k); });
      /* nama kembar di kontak: nomor yang sama, lalu label keberangkatan yang sama, menentukan orangnya */
      if (yakin.length > 1 && hpP) { var n = yakin.filter(function (k) { return k.hp.indexOf(hpP) > -1; }); if (n.length) yakin = n; }
      if (yakin.length > 1) { var lb = yakin.filter(samaLabel); if (lb.length === 1) yakin = lb; }
      /* satu orang disimpan dua kali: satu berisi nomor, satu lagi hanya foto */
      var utama = yakin.filter(function (k) { return k.hp.length; }), hanyaFoto = yakin.filter(function (k) { return !k.hp.length; });
      if (butuh.hp && utama.length === 1 && hanyaFoto.length === 1 && yakin.length === 2) { hanyaFoto = utama[0].f ? null : hanyaFoto[0]; yakin = utama; } else hanyaFoto = null;
      var ragu = yakin.length === 1 && kembar[nn] > 1 && !(hpP && yakin[0].hp.indexOf(hpP) > -1) && !samaLabel(yakin[0]);
      if (yakin.length === 1 && !ragu && (!butuh.hp || yakin[0].hp.length <= 1)) {
        var k0 = yakin[0]; cocok.push({ p: p, k: k0, hp: butuh.hp ? k0.hp[0] || '' : '', kf: hanyaFoto || k0, isi: isiDari(p, hanyaFoto ? { hp: k0.hp, f: hanyaFoto.f } : k0, butuh), pilih: true }); return;
      }
      /* nomor sama dan namanya mirip: nama di kontak sering ditulis berbeda */
      if (hpP) {
        var hs = (hpIdx[hpP] || []).filter(function (k) { return isiDari(p, k, butuh) && (B.kemiripan(p.nama, k.n) >= 0.6 || B.kataSama(p.nama, k.n).kata.length); });
        if (hs.length === 1) { cocok.push({ p: p, k: hs[0], hp: '', kf: hs[0], isi: isiDari(p, hs[0], butuh), lewatHp: true, pilih: true }); return; }
      }
      var calon = {};
      persis.forEach(function (k) { calon[k.i] = { k: k, s: 1, urut: bedaNomor(k) ? 0.7 : 1, beda: bedaNomor(k) }; });
      nn.split(' ').forEach(function (tok) {
        (tokenIdx[tok] || []).forEach(function (k) {
          if (calon[k.i] || !isiDari(p, k, butuh) || bedaNomor(k)) return;
          var s = B.kemiripan(p.nama, k.n), lb = samaLabel(k);
          if (lb) s += 0.12;
          if (s >= 0.72) { calon[k.i] = { k: k, s: s, urut: s }; return; }
          /* nama di Google Kontak sesuai KTP, nama di aplikasi punya tambahan (atau sebaliknya):
             semua kata nama terpendek termuat di nama terpanjang, dan kata itu cukup khas */
          var ks = B.kataSama(p.nama, k.n), khas = ks.kata.filter(khasKata);
          if (!ks.kata.length) return;
          if (!(ks.semua && (ks.kata.length >= 2 || khas.length)) && !(ks.kata.length >= 2 && khas.length)) return;
          calon[k.i] = { k: k, s: s, urut: 0.6 + 0.02 * ks.kata.length + (lb ? 0.01 : 0), kata: ks.kata };
        });
      });
      var c = Object.keys(calon).map(function (i) { return calon[i]; }).sort(function (a, b) { return b.urut - a.urut; }).slice(0, 4);
      if (c.length) mirip.push({ p: p, calon: c, labelGrup: labelGrup, butuh: butuh });
      else tidak.push({ p: p, labelGrup: labelGrup, butuh: butuh });
    });
    var urut = function (a, b) { return a.p.nama < b.p.nama ? -1 : 1; };
    cocok.sort(urut); mirip.sort(urut); tidak.sort(urut);
    return { cocok: cocok, mirip: mirip, tidak: tidak };
  }
  /* tanda kecil: apa yang akan diisi dari kontak ini */
  function tandaIsi(o) { return '<span class="isi-kontak">' + (o.hp ? '<span>' + ikon('phone', 'kecil') + 'Nomor HP</span>' : '') + (o.foto ? '<span>' + ikon('image', 'kecil') + 'Foto</span>' : '') + '</span>'; }
  function grupTerakhir(p) { var i = Data.T().info.get(p.id); return i && i.terakhir ? i.terakhir.g.nama || '' : ''; }
  /* foto yang gagal dimuat diganti inisial, bukan ikon gambar rusak */
  document.addEventListener('error', function (ev) { var x = ev.target; if (x && x.tagName === 'IMG' && x.dataset.ini) x.parentNode.textContent = x.dataset.ini; }, true);
  function fotoKontak(k) { return k.f ? '<span class="av kecil"><img data-ini="' + e(B.inisial(k.n)) + '" alt="" loading="lazy" referrerpolicy="no-referrer" src="' + e(k.f.replace(/=s\d+(-c)?$/, '=s96-c')) + '"></span>' : '<span class="av kecil">' + e(B.inisial(k.n)) + '</span>'; }
  function ringkasIsi(items) { var h = items.filter(function (x) { return x.hp; }).length, f = items.filter(function (x) { return x.ambilFoto; }).length; return [h ? h + ' nomor HP' : '', f ? f + ' foto' : ''].filter(Boolean).join(' dan ') || items.length + ' tautan kontak'; }
  function alasanCalon(c) { return c.kata ? 'nama sebagian sama: ' + c.kata.join(' ') : 'kemiripan ' + Math.round(Math.min(1, c.s) * 100) + '%'; }
  /* kirim persetujuan per 20 (batas server 25), dengan bilah kemajuan; berhenti di galat pertama */
  function terapkan(items, judul) {
    /* foto diunduh lalu disimpan ke Drive: bagiannya lebih kecil supaya server tidak melewati batas waktu */
    var adaFoto = items.some(function (x) { return x.ambilFoto; }), n = adaFoto ? 10 : 20, bagian = []; for (var i = 0; i < items.length; i += n) bagian.push(items.slice(i, i + n));
    var jumlah = 0, selesai = 0, pg = items.length > 1 ? U.progres(judul || 'Menyimpan data kontak') : null;
    if (pg) pg.atur(0, items.length, 'Mengirim ' + items.length + ' kontak…');
    else MR.Muat.mulai();
    return bagian.reduce(function (j, isi) {
      return j.then(function () {
        return API.panggil('kontak.terapkan', { items: isi }, { batas: 180000, diam: true }).then(function (r) {
          Data.terapkan('Profil', r.profil); jumlah += r.profil.length; selesai += isi.length;
          if (pg) pg.atur(selesai, items.length, selesai + ' dari ' + items.length + ' diproses');
        });
      });
    }, Promise.resolve()).then(function () {
      if (pg) pg.tutup(); else MR.Muat.selesai();
      MR.UI.toast(jumlah ? jumlah + ' profil diperbarui dari Google Kontak.' : 'Tidak ada perubahan; datanya sudah sama.', 'ok');
      return jumlah;
    }, function (er) {
      if (pg) pg.tutup(); else MR.Muat.selesai();
      MR.UI.toast((selesai ? selesai + ' kontak tersimpan. ' : '') + 'Sisanya belum tersimpan: ' + (er && er.message ? er.message : 'gagal terhubung') + ' Tekan Setujui lagi untuk melanjutkan.', 'bahaya', { durasi: 9000 });
      throw er;
    });
  }
  /* kf = kontak yang fotonya diambil (bila berbeda dari kontak bernomor); hp kosong = nomornya sudah ada atau kontak tidak punya nomor */
  function itemKontak(p, k, hp, kf) { var f = (kf || k).f, mau = !Sesi.rm() && K.cari !== 'hp' && !p.fotoId && !!f; return { profilId: p.id, hp: K.cari === 'foto' ? '' : hp || '', kontakId: k.r, foto: mau ? f : '', ambilFoto: mau }; }
  /* hitung ulang pasangan; pilihan & kandidat yang dipilih bertahan per profil */
  function hitungUlang() {
    K.hasil = cocokkan({ kontak: K.kontak, cari: K.cari });
    K.hasil.cocok.forEach(function (x) { x.pilih = K.pilihCocok[x.p.id] !== false; });
    K.hasil.mirip.forEach(function (x) {
      var c = (K.calon[x.p.id] || '0|0').split('|');
      x.ci = Math.min(+c[0] || 0, x.calon.length - 1); x.ni = Math.max(0, Math.min(+c[1] || 0, x.calon[x.ci].k.hp.length - 1));
      x.pilih = !!K.pilihMirip[x.p.id];
    });
  }
  function bilahMassal(tab, list) {
    var n = list.filter(function (x) { return x.pilih; }).length, semua = list.length > 0 && n === list.length, sebagian = n > 0 && !semua;
    return '<div class="bilah-massal" data-bilah-massal><label class="cek-semua"><input type="checkbox" data-semua="' + tab + '"' + (semua ? ' checked' : '') + (sebagian ? ' data-sebagian' : '') + '><span>Pilih semua <b class="angka">' + list.length.toLocaleString('id-ID') + '</b></span></label>' +
      '<span class="redup teks-kecil angka" data-jumlah-pilih>' + n.toLocaleString('id-ID') + ' dipilih</span><span class="tumbuh"></span>' +
      (n ? '<button type="button" class="btn hantu kecil" data-a="batalPilih" data-v="' + tab + '">Batal pilih</button>' : '') +
      '<button type="button" class="btn primer kecil" data-a="setujuiMassal" data-v="' + tab + '"' + (n ? '' : ' disabled') + '>' + ikon('check-check', 'kecil') + 'Setujui <span class="angka">' + n.toLocaleString('id-ID') + '</span> kontak</button></div>';
  }
  function tandaiSebagian(akar) { akar.querySelectorAll('[data-semua]').forEach(function (c) { c.indeterminate = c.hasAttribute('data-sebagian'); }); }
  MR.Router.daftar('kontak', {
    judul: 'Cocokkan Kontak',
    render: function (ctx) {
      var op = Sesi.op();
      var h = '<div class="kepala-hal"><div class="judul"><h1>Cocokkan Kontak</h1><p>' + (Sesi.rm() ? 'Melengkapi nomor HP jamaah' : 'Melengkapi nomor HP dan foto jamaah') + ' dari Google Kontak akun kantor (label Alumni Jamaah Umrah dan label per keberangkatan). Google Kontak hanya dibaca, tidak pernah diubah.</p></div>' +
        '<div class="aksi">' + (op ? '<button type="button" class="btn" data-a="sinkronFoto">' + ikon('image') + 'Sinkron foto</button>' : '') + '<button type="button" class="btn primer" data-a="muat">' + ikon('refresh-cw') + (K ? 'Ambil ulang' : 'Ambil dari Google Kontak') + '</button></div></div>';
      if (!K) {
        h += '<div class="panel" style="padding:8px">' + U.kosong('contact-round', 'Belum mengambil kontak', 'Tekan "Ambil dari Google Kontak". Nama yang sama bisa disetujui sekaligus; nama mirip dipilih satu per satu. Kontak tanpa nomor HP tetap dicocokkan untuk fotonya.') + '</div>';
        ctx.el.innerHTML = h;
      } else {
        var tab = K.tab || 'cocok', H = K.hasil, taut = op ? daftarTertaut() : null;
        h += '<div class="panel" style="padding:20px"><div class="baris renggang bungkus" style="margin-bottom:14px">' + Bar.html('cocok-kontak', 'seg', [['cocok', 'Cocok', H.cocok.length], ['mirip', 'Mirip', H.mirip.length], ['tidak', 'Tidak ditemukan', H.tidak.length]].concat(taut ? [['tertaut', 'Tertaut', taut.length]] : []).map(function (x) {
          return '<button type="button" data-a="tab" data-v="' + x[0] + '" class="' + (tab === x[0] ? 'aktif' : '') + '">' + x[1] + ' (' + x[2] + ')</button>';
        }).join(''), { atr: 'role="group" aria-label="Hasil pencocokan"' }) + '<span class="redup teks-kecil">' + K.kontak.length.toLocaleString('id-ID') + ' kontak berlabel terbaca · ' + e(U.waktu(new Date(K.waktu + 7 * 3600e3).toISOString().replace('T', ' ').slice(0, 16))) + '</span></div>' +
          (op && tab !== 'tertaut' ? '<div class="baris bungkus" style="margin-bottom:12px"><span class="redup teks-kecil">Yang dilengkapi</span>' + Bar.html('cari-kontak', 'pil-saring', [['', 'Nomor HP & foto'], ['hp', 'Nomor HP saja'], ['foto', 'Foto saja']].map(function (x) { return '<button type="button" data-a="cari" data-v="' + x[0] + '" class="' + ((K.cari || '') === x[0] ? 'aktif' : '') + '" aria-pressed="' + ((K.cari || '') === x[0]) + '">' + x[1] + '</button>'; }).join(''), { atr: 'role="group" aria-label="Yang dilengkapi"' }) + '</div>' : '');
        if (tab === 'tertaut' && taut) h += htmlTertaut(taut);
        else if (tab === 'cocok') {
          h += '<p class="redup teks-kecil" style="margin-bottom:10px">Nama sama persis, atau nomor HP-nya sama. Semua sudah dicentang; hapus centang yang tidak sesuai, lalu setujui sekaligus. Data yang sudah ada tidak ditimpa.</p>';
          h += H.cocok.length ? (op ? bilahMassal('cocok', H.cocok) : '') + '<div class="daftar-pilih">' + H.cocok.slice(0, K.n).map(function (x, i) {
            return '<label class="kd-pilih' + (x.pilih ? ' dipilih' : '') + '">' + (op ? '<input type="checkbox" data-pilih-cocok="' + i + '"' + (x.pilih ? ' checked' : '') + ' aria-label="Pilih ' + e(U.nm(x.p)) + '">' : '') +
              '<span class="kd-pilih-isi"><span class="baris">' + U.avatar(x.p, 'kecil') + '<span class="tumbuh"><b>' + e(U.nm(x.p)) + '</b><small>' + e(grupTerakhir(x.p) || x.p.id) + '</small></span></span>' +
              '<span class="panah-cocok" aria-hidden="true">' + ikon('arrow-left', 'kecil') + '</span><span class="baris">' + fotoKontak(x.kf) + '<span class="tumbuh"><b>' + e(x.k.n) + '</b><small class="angka">' + e(x.hp ? B.fmtHp(x.hp) : x.k.hp.length ? (x.lewatHp ? 'Nomor sama · ' : '') + B.fmtHp(x.k.hp[0]) : 'Tanpa nomor HP') + '</small>' + tandaIsi(x.isi) + '</span></span></span>' +
              '<a class="ikon-aksi" href="#/jamaah/' + e(x.p.id) + '" aria-label="Buka profil ' + e(U.nm(x.p)) + '" title="Buka profil" data-buka-profil>' + ikon('arrow-up-right', 'kecil') + '</a></label>';
          }).join('') + '</div>' + (H.cocok.length > K.n ? '<button type="button" class="btn kecil lebar-penuh" data-a="lagi">Tampilkan ' + Math.min(100, H.cocok.length - K.n) + ' lagi (' + (H.cocok.length - K.n) + ' tersisa)</button>' : '')
            : U.kosong('check', 'Tidak ada nama yang cocok persis');
        } else if (tab === 'mirip') {
          h += '<p class="redup teks-kecil" style="margin-bottom:10px">Nama mirip atau sebagian sama, misalnya kontak "Suparto" dengan jamaah "Suparto Sudiman". Belum tentu orang yang sama. Kandidat teratas sudah terpilih; ganti bila perlu, centang barisnya, lalu setujui sekaligus.</p>';
          h += H.mirip.length ? (op ? bilahMassal('mirip', H.mirip) : '') + '<div class="daftar-pilih">' + H.mirip.slice(0, K.n).map(function (x, i) {
            return '<div class="kd-pilih mirip' + (x.pilih ? ' dipilih' : '') + '">' + (op ? '<input type="checkbox" data-pilih-mirip="' + i + '"' + (x.pilih ? ' checked' : '') + ' aria-label="Pilih ' + e(U.nm(x.p)) + '">' : '') +
              '<div class="kd-pilih-isi"><a class="baris" href="#/jamaah/' + e(x.p.id) + '">' + U.avatar(x.p, 'kecil') + '<span class="tumbuh"><b>' + e(U.nm(x.p)) + '</b><small>' + e(grupTerakhir(x.p) || x.p.id) + '</small></span></a>' +
              '<div class="konflik">' + x.calon.map(function (c, ci) {
                return (x.butuh.hp && c.k.hp.length ? c.k.hp : ['']).map(function (n, ni) { return '<label><input type="radio" name="m' + i + '" data-calon="' + i + '|' + ci + '|' + ni + '"' + (ci === x.ci && ni === x.ni ? ' checked' : '') + (op ? '' : ' disabled') + '>' + fotoKontak(c.k) + '<span class="tumbuh"><b>' + e(c.k.n) + '</b><span class="angka">' + e(n ? B.fmtHp(n) : c.k.hp.length ? B.fmtHp(c.k.hp[0]) : 'tanpa nomor HP') + '</span><br><small class="redup">' + e((c.k.l || []).join(', ')) + ' · ' + e(alasanCalon(c)) + (c.beda ? ' · nomornya berbeda' : '') + '</small>' + tandaIsi(isiDari(x.p, c.k, x.butuh) || {}) + '</span></label>'; }).join('');
              }).join('') + '</div></div></div>';
          }).join('') + '</div>' + (H.mirip.length > K.n ? '<button type="button" class="btn kecil lebar-penuh" data-a="lagi">Tampilkan ' + Math.min(100, H.mirip.length - K.n) + ' lagi (' + (H.mirip.length - K.n) + ' tersisa)</button>' : '')
            : U.kosong('check', 'Tidak ada nama mirip');
        } else {
          h += H.tidak.length ? '<p class="redup teks-kecil" style="margin-bottom:8px">Banyak kontak disimpan dengan nama panggilan. Cari manual di antara kontak berlabel keberangkatan yang sama.</p>' + H.tidak.slice(0, 200).map(function (x, i) {
            return '<div class="kd-hasil"><a class="baris tumbuh" href="#/jamaah/' + e(x.p.id) + '">' + U.avatar(x.p, 'kecil') + '<span><b>' + e(U.nm(x.p)) + '</b><br><small class="redup">' + e(grupTerakhir(x.p) || 'Belum ada grup') + ' · perlu ' + [x.butuh.hp ? 'nomor HP' : '', x.butuh.foto ? 'foto' : ''].filter(Boolean).join(' dan ') + '</small></span></a><button type="button" class="btn kecil" data-a="cariManual" data-i="' + i + '">' + ikon('search', 'kecil') + 'Cari di kontak</button></div>';
          }).join('') : U.kosong('check', 'Semua jamaah yang datanya kurang sudah punya kandidat');
        }
        h += '</div>';
        ctx.el.innerHTML = h;
      }
      Foto.isi(ctx.el);
      ctx.aksi({
        muat: function (b) {
          MR.UI.kerja(b, function () { return API.panggil('kontak.muat', { segar: !!K }, { batas: 120000 }); }).then(function (d) {
            K = { kontak: d.kontak, label: d.label, waktu: d.waktu, tab: K ? K.tab : 'cocok', cari: K ? K.cari : '', n: 100,
              pilihCocok: K ? K.pilihCocok : {}, pilihMirip: K ? K.pilihMirip : {}, calon: K ? K.calon : {} };
            hitungUlang();
            MR.Router.segarkanDiam();
          }).catch(function () { });
        },
        tab: function (b) { K.tab = b.dataset.v; K.n = 100; MR.Router.segarkanDiam(); },
        cari: function (b) { if (K.sibuk) return; K.cari = b.dataset.v; K.n = 100; K.calon = {}; hitungUlang(); MR.Router.segarkanDiam(); },
        lagi: function () { K.n += 100; MR.Router.segarkanDiam(); },
        batalPilih: function (b) {
          if (b.dataset.v === 'cocok') K.hasil.cocok.forEach(function (x) { x.pilih = false; K.pilihCocok[x.p.id] = false; });
          else { K.hasil.mirip.forEach(function (x) { x.pilih = false; }); K.pilihMirip = {}; }
          MR.Router.segarkanDiam();
        },
        setujuiMassal: function (b) {
          var tab = b.dataset.v, list = (tab === 'cocok' ? K.hasil.cocok : K.hasil.mirip).filter(function (x) { return x.pilih; });
          if (!list.length || K.sibuk) return;
          var items = list.map(function (x) {
            if (tab === 'cocok') return itemKontak(x.p, x.k, x.hp, x.kf);
            var c = x.calon[x.ci]; return itemKontak(x.p, c.k, x.butuh.hp ? c.k.hp[x.ni] : '');
          });
          var lanjut = tab === 'mirip' ? MR.UI.konfirmasi({ judul: 'Setujui ' + items.length + ' pasangan nama mirip?', pesan: 'Isian yang masih kosong di ' + items.length + ' profil dilengkapi dari kontak yang dipilih (' + ringkasIsi(items) + '). Google Kontak tidak diubah.', ok: 'Setujui ' + items.length }) : Promise.resolve(true);
          lanjut.then(function (ya) {
            if (!ya || K.sibuk) return;
            K.sibuk = true; b.disabled = true;
            var akhir = function () {
              K.sibuk = false;
              items.forEach(function (it) { delete K.pilihMirip[it.profilId]; delete K.calon[it.profilId]; });
              hitungUlang(); MR.Router.segarkanDiam();
            };
            terapkan(items, 'Menyimpan ' + ringkasIsi(items)).then(akhir, akhir);
          });
        },
        ubahTaut: function (b) { ubahTautan(DB.t.Profil.get(b.dataset.id)); },
        cariManual: function (b) { cariManual(K.hasil.tidak[+b.dataset.i], +b.dataset.i); },
        sinkronFoto: function (b) {
          var total = 0;
          function putar(lanjut) { return API.panggil('kontak.sinkronFoto', { lanjut: lanjut }, { batas: 300000 }).then(function (r) { Data.terapkan('Profil', r.profil); total += r.profil.length; return r.sisa > 0 && r.profil.length ? putar(true) : null; }); }
          MR.UI.kerja(b, function () { return putar(false); }).then(function () { MR.UI.toast(total ? total + ' foto diperbarui dari Google Kontak.' : 'Foto sudah sama dengan Google Kontak.', 'ok'); MR.Router.segarkanDiam(); }).catch(function () { });
        }
      });
      function perbaruiBilah(tab, el) {
        if (el) { var kd = el.closest('.kd-pilih'), c = kd && kd.querySelector('input[type=checkbox]'); if (kd && c) kd.classList.toggle('dipilih', c.checked); }
        var lama = ctx.el.querySelector('[data-bilah-massal]'); if (!lama) return;
        var w = D.createElement('div'); w.innerHTML = bilahMassal(tab, tab === 'cocok' ? K.hasil.cocok : K.hasil.mirip);
        lama.replaceWith(w.firstChild); tandaiSebagian(ctx.el);
      }
      ctx.on('change', '[data-pilih-cocok]', function (el) { var x = K.hasil.cocok[+el.dataset.pilihCocok]; if (!x) return; x.pilih = el.checked; K.pilihCocok[x.p.id] = el.checked; perbaruiBilah('cocok', el); });
      ctx.on('change', '[data-pilih-mirip]', function (el) { var x = K.hasil.mirip[+el.dataset.pilihMirip]; if (!x) return; x.pilih = el.checked; if (el.checked) K.pilihMirip[x.p.id] = 1; else delete K.pilihMirip[x.p.id]; perbaruiBilah('mirip', el); });
      ctx.on('change', '[data-calon]', function (el) {
        var a = el.dataset.calon.split('|'), x = K.hasil.mirip[+a[0]]; if (!x) return;
        x.ci = +a[1]; x.ni = +a[2]; K.calon[x.p.id] = a[1] + '|' + a[2];
        var c = ctx.el.querySelector('[data-pilih-mirip="' + a[0] + '"]');
        if (!x.pilih) { x.pilih = true; K.pilihMirip[x.p.id] = 1; if (c) c.checked = true; }
        perbaruiBilah('mirip', c || el);
      });
      ctx.on('change', '[data-semua]', function (el) {
        var tab = el.dataset.semua;
        (tab === 'cocok' ? K.hasil.cocok : K.hasil.mirip).forEach(function (x) {
          x.pilih = el.checked;
          if (tab === 'cocok') K.pilihCocok[x.p.id] = el.checked; else if (el.checked) K.pilihMirip[x.p.id] = 1; else delete K.pilihMirip[x.p.id];
        });
        ctx.el.querySelectorAll(tab === 'cocok' ? '[data-pilih-cocok]' : '[data-pilih-mirip]').forEach(function (c) { c.checked = el.checked; c.closest('.kd-pilih').classList.toggle('dipilih', el.checked); });
        perbaruiBilah(tab);
      });
      var qt = ctx.el.querySelector('[data-q-taut]'); if (qt) qt.addEventListener('input', MR.U.debounce(function () { K.qTaut = qt.value; K.n = 100; MR.Router.segarkanDiam(); }, 160));
      /* tautan profil di dalam baris tidak ikut mencentang */
      ctx.on('click', '[data-buka-profil]', function (el, ev) { ev.stopPropagation(); });
      ctx.nanti(function () { tandaiSebagian(ctx.el); });
    }
  });
  function cariManual(x, i) {
    var bisa = function (k) { return !!isiDari(x.p, k, x.butuh); }, perlu = [x.butuh.hp ? 'nomor HP' : '', x.butuh.foto ? 'foto' : ''].filter(Boolean).join(' dan ');
    var sama = K.kontak.filter(function (k) { return bisa(k) && (k.l || []).some(function (l) { var b = B.bacaLabelBerangkat(l); return b && x.labelGrup.indexOf(b.th + '|' + b.bl) > -1; }); });
    var m = MR.UI.modal({ judul: 'Cari ' + perlu + ' untuk ' + B.judul(U.nm(x.p)), sub: sama.length ? sama.length + ' kontak berlabel keberangkatan yang sama. Ketik untuk mencari semua kontak.' : 'Ketik nama panggilan atau sebagian nama.', lebar: true,
      isi: '<div class="cari">' + ikon('search') + '<input type="search" data-q placeholder="Cari nama di kontak…"></div><div class="palet-hasil" data-h></div>', kaki: '<button type="button" class="btn" data-tutup>Tutup</button>' });
    var q = m.el.querySelector('[data-q]'), h = m.el.querySelector('[data-h]');
    function gambar() {
      var t = B.normTeks(q.value), list = t.length >= 2 ? K.kontak.filter(function (k) { return bisa(k) && B.normTeks(k.n).indexOf(t) > -1; }).slice(0, 60) : sama.slice(0, 80);
      h.innerHTML = list.length ? list.map(function (k) { return (x.butuh.hp && k.hp.length ? k.hp : ['']).map(function (n) { return '<button type="button" class="orang-mini" data-k="' + k.i + '" data-n="' + e(n) + '">' + fotoKontak(k) + '<span class="tumbuh"><b>' + e(k.n) + '</b><small>' + e(n ? B.fmtHp(n) : k.hp.length ? B.fmtHp(k.hp[0]) : 'Tanpa nomor HP') + ' · ' + e((k.l || []).join(', ')) + '</small>' + tandaIsi(isiDari(x.p, k, x.butuh)) + '</span>' + ikon('check', 'kecil') + '</button>'; }).join(''); }).join('') : U.kosong('search', 'Tidak ada kontak');
    }
    /* diisi dengan kata terpanjang dari nama jamaah, agar kontak bernama sebagian langsung terlihat */
    q.value = B.normNama(x.p.nama).split(' ').filter(Boolean).sort(function (a, b) { return b.length - a.length; })[0] || '';
    q.addEventListener('input', MR.U.debounce(gambar, 120)); gambar();
    h.addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-k]'); if (!b) return;
      var k = K.kontak[+b.dataset.k];
      terapkan([itemKontak(x.p, k, b.dataset.n)], null).then(function () { m.tutup(true); hitungUlang(); MR.Router.segarkanDiam(); }).catch(function () { });
    });
  }

  /* ================= Tautan Google Kontak (v2.8.0) =================
   * Jamaah yang salah ditautkan dibetulkan di sini, berikut nomor HP dan foto yang terlanjur terbawa. Nomor yang sama dengan kontak lama
   * dianggap bawaan salah pilih. Isian lain dan foto unggahan sendiri tidak berubah tanpa dipilih. Google Kontak tidak diubah. */
  var _kon = null;                                            /* daftar kontak bila halaman Cocokkan Kontak belum dibuka */
  function kontakKantor() {
    if (K) return Promise.resolve(K.kontak);
    if (_kon && _kon.sesi === Sesi.token && Date.now() - _kon.waktu < 1800e3) return Promise.resolve(_kon.kontak);
    return API.panggil('kontak.muat', {}, { batas: 120000 }).then(function (d) { _kon = { kontak: d.kontak, waktu: Date.now(), sesi: Sesi.token }; return d.kontak; });
  }
  function pemakai(rn, id) { var o = []; DB.t.Profil.forEach(function (x) { if (x.kontakId === rn && x.id !== id && x.arsip !== 'YA') o.push(x); }); return o; }
  /* tanda baris yang patut dicurigai: BEDA = tidak ada kata nama yang sama, GANDA = satu kontak dipakai beberapa jamaah, HILANG = kontaknya sudah tidak ada */
  function daftarTertaut() {
    var peta = {}, jml = {}, URUT = { BEDA: 0, GANDA: 1, HILANG: 2, '': 3 }; K.kontak.forEach(function (k) { peta[k.r] = k; });
    var l = Array.from(DB.t.Profil.values()).filter(function (p) { return p.kontakId && p.arsip !== 'YA'; }); l.forEach(function (p) { jml[p.kontakId] = (jml[p.kontakId] || 0) + 1; });
    return l.map(function (p) {
      var k = peta[p.kontakId];
      return { p: p, k: k, tanda: !k ? 'HILANG' : B.kemiripan(p.nama, k.n) < 0.72 && !B.kataSama(p.nama, k.n).kata.length ? 'BEDA' : jml[p.kontakId] > 1 ? 'GANDA' : '', n: jml[p.kontakId] };
    }).sort(function (a, b) { return URUT[a.tanda] - URUT[b.tanda] || (a.p.nama < b.p.nama ? -1 : 1); });
  }
  function htmlTertaut(semua) {
    var q = B.normTeks(K.qTaut || ''), list = q ? semua.filter(function (x) { return (B.normTeks(x.p.nama) + ' ' + B.normTeks(x.k ? x.k.n : '')).indexOf(q) > -1 || (/^\d{3,}$/.test(q.replace(/ /g, '')) && String(x.p.hp || '').indexOf(q.replace(/ /g, '')) > -1); }) : semua, curiga = semua.filter(function (x) { return x.tanda; }).length;
    var T = { BEDA: ['kurang', 'Nama berbeda'], GANDA: ['cek', ''], HILANG: ['netral', 'Kontak tidak ditemukan'] };
    return '<p class="redup teks-kecil" style="margin-bottom:10px">Jamaah yang sudah tertaut ke Google Kontak. ' + (curiga ? '<b>' + U.angka(curiga) + ' patut diperiksa</b> dan tampil paling atas.' : 'Tidak ada yang tampak janggal.') + ' Bila salah orang, tekan "Ubah".</p>' +
      '<div class="cari" style="margin-bottom:12px"><span>' + ikon('search') + '</span><input type="search" data-f="q" data-q-taut placeholder="Cari nama jamaah, nama kontak, atau nomor" aria-label="Cari yang tertaut" value="' + e(K.qTaut || '') + '"></div>' +
      (list.length ? '<div class="daftar-pilih">' + list.slice(0, K.n).map(function (x) {
        var t = T[x.tanda], k = x.k;
        return '<div class="kd-pilih kd-taut"><span class="kd-pilih-isi"><a class="baris" href="#/jamaah/' + e(x.p.id) + '">' + U.avatar(x.p, 'kecil') + '<span class="tumbuh"><b>' + e(U.nm(x.p)) + '</b><small class="angka">' + e(x.p.hp ? B.fmtHp(x.p.hp) : 'Belum ada nomor') + '</small></span></a>' +
          '<span class="panah-cocok" aria-hidden="true">' + ikon('link-2', 'kecil') + '</span><span class="baris">' + (k ? fotoKontak(k) : '<span class="av kecil">?</span>') + '<span class="tumbuh"><b>' + e(k ? k.n : 'Kontak lama') + '</b><small class="angka">' + e(k ? (k.hp.length ? k.hp.map(B.fmtHp).join(', ') : 'Tanpa nomor HP') : 'Mungkin dihapus atau labelnya dilepas') + '</small>' +
          (t ? '<span class="status ' + t[0] + '">' + (x.tanda === 'GANDA' ? 'Dipakai ' + x.n + ' jamaah' : t[1]) + '</span>' : '') + '</span></span></span><button type="button" class="btn kecil" data-a="ubahTaut" data-id="' + e(x.p.id) + '" aria-label="Ubah tautan ' + e(U.nm(x.p)) + '">' + ikon('pencil', 'kecil') + 'Ubah</button></div>';
      }).join('') + '</div>' + (list.length > K.n ? '<button type="button" class="btn kecil lebar-penuh" data-a="lagi">Tampilkan ' + Math.min(100, list.length - K.n) + ' lagi (' + (list.length - K.n) + ' tersisa)</button>' : '') : U.kosong('link-2', q ? 'Tidak ditemukan' : 'Belum ada jamaah yang tertaut'));
  }
  function ubahTautan(p) {
    if (!Sesi.op()) return;
    var m = MR.UI.modal({ judul: (p.kontakId ? 'Ubah tautan ' : 'Tautkan ') + B.judul(U.nm(p)), sub: 'Google Kontak hanya dibaca, tidak pernah diubah.', lebar: true, isi: '<div class="taut-muat"><span class="cincin-muat"></span>Mengambil daftar kontak…</div>', kaki: '<button type="button" class="btn" data-tutup>Batal</button>' });
    var isi = m.el.querySelector('.ov-isi'), kaki = m.el.querySelector('.ov-kaki'), semua = [], lamaK = null, hpP = B.normHp(p.hp) || '', salah = false, q0 = null;
    function orang(k) { return fotoKontak(k) + '<span class="tumbuh"><b>' + e(k.n) + '</b><small class="angka">' + e((k.hp.length ? k.hp.map(B.fmtHp).join(', ') : 'Tanpa nomor HP') + (k.l && k.l.length ? ' · ' + k.l.join(', ') : '')) + '</small></span>'; }
    function pilih() {
      isi.innerHTML = (p.kontakId ? '<h3 class="ck-sub">Tertaut sekarang</h3><div class="taut-kini">' + (lamaK ? orang(lamaK) : '<span class="av kecil">?</span><span class="tumbuh"><b>Kontak tidak ditemukan</b><small>Mungkin sudah dihapus atau labelnya dilepas di Google Kontak.</small></span>') + '<button type="button" class="btn kecil" data-lepas>' + ikon('unlink', 'kecil') + 'Lepas</button></div>' : '') +
        '<h3 class="ck-sub">' + (p.kontakId ? 'Ganti dengan kontak yang benar' : 'Pilih kontaknya') + '</h3><div class="cari">' + ikon('search') + '<input type="search" data-q placeholder="Cari nama atau nomor di kontak…" aria-label="Cari kontak"></div><div class="palet-hasil" data-h></div>';
      kaki.innerHTML = '<button type="button" class="btn" data-tutup>Batal</button>';
      var q = isi.querySelector('[data-q]'), h = isi.querySelector('[data-h]');
      var gambar = function () {
        q0 = q.value; var t = B.normTeks(q.value), d = q.value.replace(/\D/g, '').replace(/^(62|0)/, ''), l = t.length < 2 ? [] : semua.filter(function (k) { return k.r !== p.kontakId && (B.normTeks(k.n).indexOf(t) > -1 || (d.length > 3 && k.hp.some(function (n) { return n.indexOf(d) > -1; }))); });
        h.innerHTML = l.length ? l.slice(0, 60).map(function (k) { var dp = pemakai(k.r, p.id); return '<button type="button" class="orang-mini" data-k="' + semua.indexOf(k) + '">' + orang(k) + (dp.length ? '<span class="status cek">Dipakai ' + e(B.judul(U.nm(dp[0]))) + '</span>' : '') + ikon('chevron-right', 'kecil') + '</button>'; }).join('') + (l.length > 60 ? '<p class="redup teks-kecil" style="padding:8px 12px">Tampil 60 dari ' + l.length + '. Ketik lebih lengkap.</p>' : '') : '<p class="redup" style="padding:14px 12px">' + (t.length < 2 ? 'Ketik minimal 2 huruf.' : 'Tidak ada kontak berlabel keberangkatan dengan nama atau nomor itu.') + '</p>';
      };
      q.value = q0 !== null ? q0 : B.normNama(p.nama).split(' ').filter(Boolean).sort(function (a, b) { return b.length - a.length; })[0] || '';
      q.addEventListener('input', MR.U.debounce(gambar, 120)); gambar();
      h.onclick = function (ev) { var b = ev.target.closest('[data-k]'); if (b) atur(semua[+b.dataset.k]); };
      var lp = isi.querySelector('[data-lepas]'); if (lp) lp.onclick = function () { atur(null); };
    }
    /* k kosong = lepas tautan */
    function atur(k) {
      var manual = p.fotoId && p.fotoSumber !== 'KONTAK', hp = [], ft = [], ak = DB.t.AkunPortal.get(p.id), sama = k && k.hp.indexOf(hpP) > -1;
      if (k && !sama) k.hp.forEach(function (n) { hp.push(['GANTI|' + n, (hpP ? 'Ganti ke ' : 'Isi ') + B.fmtHp(n), 'Nomor di kontak ' + k.n]); });
      if (hpP && !sama) { hp.push(['TETAP|', 'Biarkan ' + B.fmtHp(hpP), salah ? 'Nomor ini sama dengan nomor di kontak lama' : 'Nomor ini tidak berasal dari kontak lama']); hp.push(['KOSONG|', 'Kosongkan nomor HP', 'Diisi lagi nanti']); }
      if (!manual) { if (k && k.f) ft.push(['GANTI', p.fotoId ? 'Ganti dengan foto kontak ini' : 'Pakai foto kontak ini', '']); if (p.fotoId) ft.push(['HAPUS', 'Lepas foto yang sekarang', 'Foto lama tetap tersimpan sebagai versi lama di tab Berkas']); if (ft.length) ft.push(['TETAP', p.fotoId ? 'Biarkan foto yang sekarang' : 'Jangan pakai foto', '']); }
      var dHp = sama ? 'TETAP|' : k && k.hp.length && (!hpP || salah) ? 'GANTI|' + k.hp[0] : salah ? 'KOSONG|' : 'TETAP|', dFt = manual ? 'TETAP' : k && k.f ? 'GANTI' : p.fotoId ? 'HAPUS' : 'TETAP';
      var kel = function (nama, judul, l, v, kosong) { return '<h3 class="ck-sub">' + judul + '</h3>' + (l.length ? '<div class="pilih-cara" role="radiogroup" aria-label="' + judul + '">' + l.map(function (x) { return '<label><input type="radio" name="' + nama + '" value="' + e(x[0]) + '"' + (x[0] === v ? ' checked' : '') + '><span><b>' + e(x[1]) + '</b>' + (x[2] ? '<small>' + e(x[2]) + '</small>' : '') + '</span></label>'; }).join('') + '</div>' : '<p class="redup" style="margin-bottom:14px">' + kosong + '</p>'); };
      var dp = k ? pemakai(k.r, p.id) : [];
      isi.innerHTML = '<form novalidate>' + (k ? '<div class="taut-kini">' + orang(k) + '</div>' : '<p style="margin-bottom:14px">Tautan ke ' + (lamaK ? 'kontak <b>' + e(lamaK.n) + '</b>' : 'Google Kontak') + ' dilepas. Fotonya tidak lagi ikut kontak itu.</p>') +
        (dp.length ? '<div class="pemberitahuan" style="margin-bottom:14px">' + ikon('triangle-alert') + '<span>Kontak ini juga tertaut ke <b>' + e(dp.slice(0, 2).map(function (x) { return B.judul(U.nm(x)); }).join(', ')) + '</b>' + (dp.length > 2 ? ' dan ' + (dp.length - 2) + ' lainnya' : '') + '. Tautan mereka tidak berubah.</span></div>' : '') +
        kel('hp', 'Nomor HP', hp, dHp, sama ? 'Nomor HP di aplikasi sudah sama dengan kontak ini.' : k ? 'Kontak ini tidak punya nomor HP.' : 'Belum ada nomor HP.') + kel('foto', 'Foto', ft, dFt, manual ? 'Foto di aplikasi diunggah sendiri, jadi tidak diubah.' : 'Kontak ini tidak punya foto.') +
        (ak && ak.aktif === 'YA' && !sama ? '<div class="pemberitahuan">' + ikon('info') + '<span>Akun Portal ' + e(B.judul(U.nm(p))) + ' masuk memakai <b class="angka">' + e(B.fmtHp(ak.hp)) + '</b> dan tidak ikut berubah. Bila nomor itu salah, atur ulang sandinya di kartu Akun Portal supaya memakai nomor yang baru.</span></div>' : '') + '</form>';
      kaki.innerHTML = '<button type="button" class="btn" data-kembali>' + ikon('arrow-left') + 'Kembali</button><button type="button" class="btn ' + (k ? 'primer' : 'bahaya') + '" data-ok>' + ikon(k ? 'link-2' : 'unlink') + (k ? 'Simpan tautan' : 'Lepas tautan') + '</button>'; isi.scrollTop = 0;
      kaki.querySelector('[data-kembali]').onclick = pilih;
      kaki.querySelector('[data-ok]').onclick = function () {
        var nilai = function (n, v) { var x = isi.querySelector('[name=' + n + ']:checked'); return x ? x.value : v; }, h = nilai('hp', 'TETAP|').split('|'), f = nilai('foto', 'TETAP');
        MR.UI.kerja(this, function () { return T('kontak.tautan', { profilId: p.id, kontakId: k ? k.r : '', hp: h[0], nomor: h[1], foto: f, versi: p.versi }, { batas: 120000 }); }).then(function (r) {
          m.tutup(true); if (K) hitungUlang(); API.lupakan('berkas.daftar'); API.lupakan('log.daftar');
          MR.UI.toast(r.fotoGagal ? 'Tautan tersimpan, tetapi fotonya gagal diunduh. Tekan Sinkron foto di halaman Cocokkan Kontak.' : k ? B.judul(U.nm(p)) + ' sekarang tertaut ke ' + k.n + '.' : 'Tautan ' + B.judul(U.nm(p)) + ' dilepas.', r.fotoGagal ? 'warn' : 'ok', { durasi: 6000 }); MR.Router.segarkanDiam();
        }).catch(function () { });
      };
    }
    kontakKantor().then(function (l) {
      if (m.tertutup) return; semua = l; lamaK = p.kontakId ? l.filter(function (k) { return k.r === p.kontakId; })[0] || null : null; salah = !!(hpP && lamaK && lamaK.hp.indexOf(hpP) > -1); pilih();
    }, function (er) { if (!m.tertutup) isi.innerHTML = U.kosong('contact-round', 'Kontak belum terbaca', er && er.message ? er.message : 'Periksa koneksi, lalu coba lagi.'); });
  }
  /* nama kontak yang tertaut; kosong bila daftar kontaknya belum diambil */
  W.TautanKontak = { buka: ubahTautan, nama: function (rn) { var l = K ? K.kontak : _kon ? _kon.kontak : [], k = l.filter(function (x) { return x.r === rn; })[0]; return k ? k.n : ''; } };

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
    var p = c.profilId ? DB.t.Profil.get(c.profilId) : null; if (p) return U.nm(p);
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
        Bar.html('prioritas-cek', 'pil-saring', [['1', 'Penting'], ['2', 'Perlu dicek'], ['3', 'Info']].map(function (x) { return '<button type="button" class="' + (pri === x[0] ? 'aktif' : '') + '" data-a="pri" data-v="' + x[0] + '">' + x[1] + ' · ' + hit[x[0]] + '</button>'; }).join(''), { atr: 'role="group" aria-label="Prioritas"' }) +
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
        return MR.UI.kerja(b, function () { return T('cek.masukkan', { id: c.id, data: d2 }); }, { form: form }).then(function (r) { MR.UI.toast(U.nm(r.profil) + ' dimasukkan (' + r.profil.id + ').', 'ok'); App.saatData(); location.hash = '#/jamaah/' + r.profil.id; }).catch(function () { });
      }
      if (a === 'gabungke') {
        var d3 = U.bacaForm(form);
        return U.pilihProfil({ judul: 'Masukkan ke profil yang ada', sub: 'Isian kosong di profil itu dilengkapi dari baris ini, lalu ditambahkan ke grup.' }).then(function (x) {
          if (!x || x.baru) return;
          MR.UI.kerja(b, function () { return T('cek.masukkan', { id: c.id, data: d3, targetId: x.id }); }).then(function () { MR.UI.toast('Dimasukkan ke ' + U.nm(x) + '.', 'ok'); App.saatData(); MR.Router.muatUlang(); }).catch(function () { });
        });
      }
    };
  }
})(window, document);
