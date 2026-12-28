/* =====================================================================
 * hal-atur.js — v2.3.0: bagian Pengaturan baru: Kartu Anggota (template),
 * Ulang Tahun otomatis, Magic Link & NFC, Klaim poin, Peringatan Monitoring.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e, Atur = {};
  function simpan(b, data, form, pesan) { return W.PengaturanUmum.simpan(b, data, form, pesan); }

  /* ================= template kartu di App Kantor ================= */
  Kartu.sumber = {
    aturan: function () { return Data.pengaturanJson('kartuAnggota', {}) || {}; }, aset: function () { return Data.pengaturanJson('aset', {}) || {}; },
    ambil: function (jenis) { return API.Q('aset.ambil', { jenis: jenis, id: ((Data.pengaturanJson('aset', {}) || {})[jenis] || {}).id }, { umur: 3600e3, diam: true }).then(function (d) { return 'data:' + d.mime + ';base64,' + d.data; }); }
  };
  /* kotak pembatas warna penanda (magenta = nomor, cyan = QR) dalam persen ukuran kartu */
  function cariTanda(img) {
    var w = Math.min(1000, img.width), h = Math.round(w * img.height / img.width), c = D.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, w, h);
    var d = g.getImageData(0, 0, w, h).data, hasil = {};
    [['nomor', function (r, gr, b) { return r > 200 && gr < 70 && b > 200; }], ['qr', function (r, gr, b) { return r < 70 && gr > 200 && b > 200; }]].forEach(function (k) {
      /* proyeksi baris & kolom: titik nyasar (tepi halus, kompresi) diabaikan */
      var kol = new Uint32Array(w), brs = new Uint32Array(h), n = 0;
      for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) { var i = (y * w + x) * 4; if (k[1](d[i], d[i + 1], d[i + 2])) { kol[x]++; brs[y]++; n++; } }
      if (n < w * h * 0.0008) return;
      var tepi = function (a) { var m = 0, i, p = -1, q = -1; for (i = 0; i < a.length; i++) m = Math.max(m, a[i]); for (i = 0; i < a.length; i++) if (a[i] >= m * 0.35) { if (p < 0) p = i; q = i; } return [p, q + 1]; };
      var a = tepi(kol), b = tepi(brs), bul = function (v) { return Math.round(v * 100) / 100; };
      hasil[k[0]] = { x: bul(a[0] / w * 100), y: bul(b[0] / h * 100), w: bul((a[1] - a[0]) / w * 100), h: bul((b[1] - b[0]) / h * 100) };
    });
    return hasil;
  }
  function gambarDari(file) { return new Promise(function (ok, gagal) { var u = URL.createObjectURL(file), i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { gagal(new Error('Gambar tidak dapat dibaca. Gunakan PNG atau JPG.')); }; i.src = u; }); }
  function periksaUkuran(img) {
    var tegak = img.height > img.width, p = tegak ? img.height : img.width, l = tegak ? img.width : img.height, ras = p / l, dpi = Math.round(p / (85 / 25.4));
    if (Math.abs(ras - 85 / 54) > 0.05) throw new Error('Perbandingan gambar ' + img.width + '×' + img.height + ' tidak sama dengan kartu 85×54 mm. Ekspor desain tepat seukuran kartu, tanpa garis potong.');
    if (dpi < 290) throw new Error('Gambar hanya ' + dpi + ' dpi. Minimal 300 dpi (1004×638 piksel).');
    return dpi;
  }
  /* v2.5.0: dua desain. Membership memakai isian lama (tidak berpindah), Travelpreneur disimpan di "st" */
  var _desain = 'MEMBERSHIP', NAMA_DESAIN = { MEMBERSHIP: 'Shahib Membership', TRAVELPRENEUR: 'Shahib Travelpreneur' };
  Atur.kartu = function (w) {
    var st = _desain === 'TRAVELPRENEUR', semua = Data.pengaturanJson('kartuAnggota', {}) || {}, contoh = st ? 'ITI-ST-00001' : 'ITI-SM-00001', akh = st ? 'St' : '';
    var a = Object.assign({ posisi: {}, huruf: {} }, st ? semua.st || {} : semua), aset = Data.pengaturanJson('aset', {}) || {};
    var pos = JSON.parse(JSON.stringify(a.posisi || {})), hf = Object.assign({ jenis: 'nunito', ukuran: 80, warna: '#FFFFFF', jarak: 2, rata: 'tengah' }, a.huruf || {}), img = {}, qr = null, awal = JSON.stringify([pos, hf]);
    var SISI = [['depan', 'Depan', 'kartuDepan' + akh], ['belakang', 'Belakang', 'kartuBelakang' + akh]], NM = { nomor: 'Nomor', qr: 'QR' };
    w.innerHTML = '<p class="redup" style="margin-bottom:12px">Kartu 85×54 mm dari desain Anda. Nomor anggota dan QR ditempel otomatis di posisi yang ditandai. Tiap jenis anggota punya desain sendiri.</p>' +
      Bar.html('desain-kartu', 'seg', ['MEMBERSHIP', 'TRAVELPRENEUR'].map(function (j) { return '<button type="button" data-s="desain" data-v="' + j + '" class="' + (j === _desain ? 'aktif' : '') + '" aria-pressed="' + (j === _desain) + '">' + NAMA_DESAIN[j] + '</button>'; }).join(''), { atr: 'role="group" aria-label="Desain kartu"' }) +
      '<p class="pemberitahuan ' + (Kartu.adaTemplate(_desain) ? 'ok' : '') + '" style="margin:12px 0 14px">' + ikon(Kartu.adaTemplate(_desain) ? 'circle-check' : 'info') + '<span>' + (Kartu.adaTemplate(_desain) ? 'Desain <b>' + NAMA_DESAIN[_desain] + '</b> lengkap dan dipakai di kartunya.' : 'Desain <b>' + NAMA_DESAIN[_desain] + '</b> belum lengkap. Sementara kartunya memakai ' + (st && Kartu.adaTemplate('MEMBERSHIP') ? 'desain Shahib Membership' : 'desain bawaan') + '.') + '</span></p>' +
      '<div class="ki"><div class="ki-kepala">' + ikon('images') + '<h3>1. Unggah desain</h3></div><p class="redup teks-kecil" style="margin-bottom:12px">Tiap sisi butuh dua gambar (PNG/JPG, minimal 300 dpi): versi <b>bertanda</b> dengan kotak magenta <code>#FF00FF</code> untuk nomor dan cyan <code>#00FFFF</code> untuk QR (minimal 18×18 mm), dan versi <b>bersih</b> tanpa kotak itu. Versi bertanda hanya dibaca posisinya dan tidak disimpan.</p><div class="grid g2" data-unggah></div></div>' +
      '<div class="ki" style="margin-top:14px"><div class="ki-kepala">' + ikon('move') + '<h3>2. Posisi</h3></div><p class="redup teks-kecil" style="margin-bottom:12px">Geser kotak untuk memindahkan, tarik sudut kanan bawah untuk mengubah ukuran. Keyboard: panah untuk menggeser.</p><div class="grid g2" data-editor></div></div>' +
      '<div class="ki" style="margin-top:14px"><div class="ki-kepala">' + ikon('palette') + '<h3>3. Huruf nomor</h3></div>' + U.form([
        { k: 'jenis', label: 'Jenis huruf', jenis: 'pilih', kosong: false, opsi: [['nunito', 'Nunito Sans (brand)'], ['arial', 'Arial'], ['georgia', 'Georgia'], ['mesin', 'Courier (lebar sama)']], nilai: hf.jenis, lebar: 'l2' },
        { k: 'ukuran', label: 'Ukuran (%)', jenis: 'angka', nilai: hf.ukuran, lebar: 'l2' }, { k: 'jarak', label: 'Jarak antarhuruf', jenis: 'angka', nilai: hf.jarak, lebar: 'l2' },
        { k: 'rata', label: 'Perataan', jenis: 'pilih', kosong: false, opsi: [['tengah', 'Tengah'], ['kiri', 'Kiri'], ['kanan', 'Kanan']], nilai: hf.rata, lebar: 'l2' },
        { k: 'warna', label: 'Warna nomor', jenis: 'html', html: '<div class="baris"><input type="color" name="warna" value="' + e(hf.warna) + '" style="width:52px;height:38px;border:0;background:none"><span class="angka" data-hex>' + e(hf.warna) + '</span></div>', lebar: 'l2' }]) + '</div>' +
      '<div class="baris bungkus" style="margin-top:14px"><button type="button" class="btn primer" data-s="simpan">' + ikon('save') + 'Simpan posisi & huruf</button><button type="button" class="btn" data-s="uji">' + ikon('file-down') + 'Unduh contoh PDF</button>' + (aset[SISI[0][2]] || aset[SISI[1][2]] ? '<button type="button" class="btn bahaya" data-s="hapus">Hapus desain ini</button>' : '') + (st && Kartu.adaTemplate('MEMBERSHIP') && !Object.keys(pos).length ? '<button type="button" class="btn" data-s="tiru">' + ikon('copy') + 'Tiru posisi dari Membership</button>' : '') + '</div>';
    var wu = w.querySelector('[data-unggah]'), we = w.querySelector('[data-editor]'), f = w.querySelector('form');
    function gambarUnggah() {
      aset = Data.pengaturanJson('aset', {}) || {};
      wu.innerHTML = SISI.map(function (s) {
        var ada = aset[s[2]], tn = Object.keys(pos).filter(function (k) { return pos[k] && pos[k].sisi === s[0]; });
        return '<div class="atur-sisi"><b>' + s[1] + '</b><div class="baris bungkus"><button type="button" class="btn kecil" data-s="tanda" data-v="' + s[0] + '">' + ikon('scan-line', 'kecil') + 'Versi bertanda</button><button type="button" class="btn kecil' + (ada ? '' : ' primer') + '" data-s="bersih" data-v="' + s[0] + '">' + ikon('upload', 'kecil') + 'Versi bersih</button></div>' +
          '<ul class="daftar-kurang"><li class="' + (ada ? 'ok' : '') + '">' + ikon(ada ? 'circle-check' : 'circle-alert') + '<span>' + (ada ? 'Bersih: ' + e(ada.nama) : 'Versi bersih belum diunggah') + '</span></li><li class="' + (tn.length ? 'ok' : '') + '">' + ikon(tn.length ? 'circle-check' : 'info') + '<span>' + (tn.length ? 'Di sisi ini: ' + tn.map(function (k) { return NM[k]; }).join(' dan ') : 'Tidak ada nomor atau QR di sisi ini') + '</span></li></ul></div>';
      }).join('');
    }
    function gambarEditor() {
      we.innerHTML = SISI.map(function (s) {
        return '<div class="editor-kartu" data-sisi="' + s[0] + '"><div class="ek-gambar">' + (img[s[0]] ? '' : '<p class="redup">' + s[1] + ': unggah versi bersih dulu</p>') + Object.keys(pos).filter(function (k) { return pos[k] && pos[k].sisi === s[0]; }).map(function (k) { var p = pos[k]; return '<div class="ek-kotak ' + k + '" tabindex="0" data-kotak="' + k + '" style="left:' + p.x + '%;top:' + p.y + '%;width:' + p.w + '%;height:' + p.h + '%" aria-label="Kotak ' + NM[k] + '"><span>' + NM[k] + '</span><i data-ukur></i></div>'; }).join('') + '</div>' +
          '<div class="baris bungkus teks-kecil"><span class="redup">' + s[1] + '</span>' + ['nomor', 'qr'].map(function (k) { return pos[k] && pos[k].sisi === s[0] ? '' : '<button type="button" class="btn kecil" data-s="taruh" data-k="' + k + '" data-v="' + s[0] + '">Taruh ' + NM[k] + ' di sini</button>'; }).join('') + '</div></div>';
      }).join('');
      SISI.forEach(function (s) { lukis(s[0]); });
    }
    function lukis(sisi) {
      if (!img[sisi]) return; var el = we.querySelector('[data-sisi=' + sisi + '] .ek-gambar'); if (!el) return;
      var c = Kartu.sisiTemplate(img[sisi], sisi, { kodeIti: contoh }, { posisi: pos, huruf: hf }, qr), lama = el.querySelector('canvas'); if (lama) lama.replaceWith(c); else el.insertBefore(c, el.firstChild); el.style.aspectRatio = c.width + ' / ' + c.height;
    }
    var lukisNanti = MR.U.debounce(function () { SISI.forEach(function (s) { lukis(s[0]); }); }, 90);
    gambarUnggah(); gambarEditor();
    Kartu.buatQr(Kartu.isiKartu({ isiQr: contoh + '-AB12' })).then(function (q) { qr = q; lukisNanti(); }).catch(function () { });
    SISI.forEach(function (s) { if (aset[s[2]]) Kartu.sumber.ambil(s[2]).then(function (u) { var i = new Image(); i.onload = function () { img[s[0]] = i; if (w.isConnected) gambarEditor(); }; i.src = u; }).catch(function () { }); });
    /* geser & ubah ukuran kotak */
    var tarik = null;
    we.addEventListener('pointerdown', function (ev) {
      var k = ev.target.closest('[data-kotak]'); if (!k) return; ev.preventDefault(); k.focus(); k.setPointerCapture(ev.pointerId);
      var r = k.parentNode.getBoundingClientRect(), n = k.getAttribute('data-kotak'); tarik = { k: k, n: n, r: r, x: ev.clientX, y: ev.clientY, p: Object.assign({}, pos[n]), ukur: !!ev.target.closest('[data-ukur]') };
    });
    we.addEventListener('pointermove', function (ev) {
      if (!tarik) return; var dx = (ev.clientX - tarik.x) / tarik.r.width * 100, dy = (ev.clientY - tarik.y) / tarik.r.height * 100, p = pos[tarik.n], q = tarik.p, jaga = function (v, a, b) { return Math.round(Math.max(a, Math.min(b, v)) * 100) / 100; };
      if (tarik.ukur) { p.w = jaga(q.w + dx, 4, 100 - q.x); p.h = jaga(q.h + dy, 4, 100 - q.y); } else { p.x = jaga(q.x + dx, 0, 100 - q.w); p.y = jaga(q.y + dy, 0, 100 - q.h); }
      taruhKotak(tarik.k, p); lukisNanti();
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { we.addEventListener(n, function () { tarik = null; }); });
    function taruhKotak(k, p) { k.style.left = p.x + '%'; k.style.top = p.y + '%'; k.style.width = p.w + '%'; k.style.height = p.h + '%'; }
    we.addEventListener('keydown', function (ev) {
      var k = ev.target.closest('[data-kotak]'), g = { ArrowLeft: [-.25, 0], ArrowRight: [.25, 0], ArrowUp: [0, -.4], ArrowDown: [0, .4] }[ev.key]; if (!k || !g) return; ev.preventDefault();
      var p = pos[k.getAttribute('data-kotak')], m = ev.shiftKey ? 4 : 1; p.x = Math.max(0, Math.min(100 - p.w, Math.round((p.x + g[0] * m) * 100) / 100)); p.y = Math.max(0, Math.min(100 - p.h, Math.round((p.y + g[1] * m) * 100) / 100)); taruhKotak(k, p); lukisNanti();
    });
    f.addEventListener('input', function () { hf = { jenis: f.jenis.value, ukuran: +f.ukuran.value || 80, jarak: +f.jarak.value || 0, rata: f.rata.value, warna: f.warna.value.toUpperCase() }; w.querySelector('[data-hex]').textContent = hf.warna; lukisNanti(); });
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-s]'); if (!b) return; var s = b.dataset.s, sisi = b.dataset.v;
      if (s === 'desain') {
        if (sisi === _desain) return; var pindah = function () { _desain = sisi; Atur.kartu(w); };
        if (JSON.stringify([pos, hf]) === awal) return pindah();
        MR.UI.konfirmasi({ judul: 'Perubahan belum disimpan', pesan: 'Posisi atau huruf desain ' + NAMA_DESAIN[_desain] + ' belum disimpan. Tetap pindah?', ok: 'Pindah tanpa menyimpan' }).then(function (y) { if (y) pindah(); }); return;
      }
      if (s === 'tiru') { pos = JSON.parse(JSON.stringify(semua.posisi || {})); hf = Object.assign({}, hf, semua.huruf || {}); ['jenis', 'ukuran', 'jarak', 'rata', 'warna'].forEach(function (k) { f[k].value = hf[k]; }); w.querySelector('[data-hex]').textContent = hf.warna; b.remove(); gambarUnggah(); gambarEditor(); MR.UI.toast('Posisi disalin dari desain Membership. Periksa lalu simpan.', 'ok'); return; }
      if (s === 'tanda') U.pilihBerkas({ accept: 'image/png,image/jpeg' }).then(function (fl) { return fl && gambarDari(fl); }).then(function (i) {
        if (!i) return; periksaUkuran(i); var h = cariTanda(i), dapat = Object.keys(h);
        if (!dapat.length) throw new Error('Kotak magenta #FF00FF atau cyan #00FFFF tidak ditemukan. Pakai warna polos tanpa transparansi, lalu ekspor sebagai PNG.');
        Object.keys(pos).forEach(function (k) { if (pos[k] && pos[k].sisi === sisi && !h[k]) delete pos[k]; }); dapat.forEach(function (k) { pos[k] = Object.assign({ sisi: sisi }, h[k]); });
        gambarUnggah(); gambarEditor(); MR.UI.toast('Posisi ' + dapat.map(function (k) { return NM[k]; }).join(' dan ') + ' terbaca. Periksa lalu simpan.', 'ok');
      }).catch(function (er) { MR.UI.galat(er); });
      else if (s === 'bersih') U.pilihBerkas({ accept: 'image/png,image/jpeg' }).then(function (fl) {
        if (!fl) return; return gambarDari(fl).then(function (i) {
          periksaUkuran(i); if (Object.keys(cariTanda(i)).length) throw new Error('Gambar ini masih berisi kotak penanda magenta atau cyan. Unggah versi bersih.');
          /* dikecilkan ke ±600 dpi supaya ringan dibuka, tetap tajam saat dicetak */
          var tegak = i.height > i.width, l = Math.min(i.width, tegak ? 1276 : 2008), c = D.createElement('canvas'); c.width = l; c.height = Math.round(l * i.height / i.width); var g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(i, 0, 0, c.width, c.height);
          return MR.UI.kerja(b, function () { return T('aset.unggah', { jenis: (sisi === 'depan' ? 'kartuDepan' : 'kartuBelakang') + akh, mime: 'image/jpeg', data: c.toDataURL('image/jpeg', 0.93).split(',')[1], nama: fl.name.replace(/\.[a-z]+$/i, '') + '.jpg' }); }).then(function () { return Data.sinkron({ diam: true }); }).then(function () { img[sisi] = i; API.lupakan('aset.ambil'); gambarUnggah(); gambarEditor(); MR.UI.toast('Template ' + sisi + ' tersimpan.', 'ok'); });
        });
      }).catch(function (er) { if (er && !er.code) MR.UI.galat(er); });
      else if (s === 'taruh') { pos[b.dataset.k] = b.dataset.k === 'qr' ? { sisi: sisi, x: 38, y: 30, w: 24, h: 38 } : { sisi: sisi, x: 25, y: 70, w: 50, h: 12 }; gambarUnggah(); gambarEditor(); }
      else if (s === 'simpan') simpan(b, { kartuAnggota: st ? Object.assign({}, semua, { st: { posisi: pos, huruf: hf } }) : Object.assign({}, semua, { posisi: pos, huruf: hf }) }, f, 'Desain ' + NAMA_DESAIN[_desain] + ' disimpan.').then(function () { if (w.isConnected) Atur.kartu(w); }).catch(function () { });
      else if (s === 'uji') {
        if (!img.depan || !img.belakang || !pos.nomor || !pos.qr) { MR.UI.toast('Lengkapi dulu versi bersih depan & belakang serta posisi nomor dan QR.', 'warn'); return; }
        MR.UI.kerja(b, function () { var at = { posisi: pos, huruf: hf }, d = { kodeIti: contoh }; return Promise.resolve(U.unduh(Kartu.pdf([Kartu.sisiTemplate(img.depan, 'depan', d, at, qr), Kartu.sisiTemplate(img.belakang, 'belakang', d, at, qr)]), 'Contoh kartu ' + NAMA_DESAIN[_desain] + '.pdf')); }).catch(function () { });
      } else if (s === 'hapus') MR.UI.konfirmasi({ judul: 'Hapus desain ' + NAMA_DESAIN[_desain] + '?', pesan: 'Gambar depan dan belakangnya dihapus. Posisi dan huruf tetap tersimpan. Kartu ' + (st ? 'Travelpreneur kembali memakai desain Membership.' : 'kembali memakai desain bawaan.'), ok: 'Hapus desain', bahaya: true }).then(function (y) { if (!y) return; return MR.UI.kerja(b, function () { return T('aset.unggah', { jenis: 'kartuDepan' + akh, hapus: true }).then(function () { return T('aset.unggah', { jenis: 'kartuBelakang' + akh, hapus: true }); }).then(function () { return Data.sinkron({ diam: true }); }); }).then(function () { MR.Router.muatUlang(); }); }).catch(function () { });
    };
  };

  /* ================= ulang tahun otomatis ================= */
  Atur.ultahWa = function (w) {
    var a = Object.assign({ aktif: false, jam: 8, penerima: 'SEMUA', label: [], jedaMin: 5, jedaMaks: 20, template: [] }, Data.pengaturanJson('ultahWa', {}) || {}), tpl = (a.template || []).slice(), siap = Data.pengaturan('waAktif') === 'YA';
    if (!tpl.length) tpl = [Data.pengaturan('ucapanUltah')];
    w.innerHTML = '<p class="redup" style="margin-bottom:14px">Ucapan dikirim otomatis lewat Fonnte setiap hari pada jam yang Anda pilih. Satu orang satu ucapan per tahun; yang sudah dikirimi manual dilewati.</p>' +
      (siap ? '' : '<div class="pemberitahuan" style="margin-bottom:14px">' + ikon('info') + '<span>Isi token Fonnte dan nyalakan pengiriman di <a class="tautan" href="#/pengaturan/whatsapp">WhatsApp otomatis</a> dulu.</span></div>') +
      '<div class="ki">' + U.form([
        { k: 'aktif', label: 'Pengiriman otomatis', jenis: 'saklar', teks: 'Kirim ucapan ulang tahun otomatis', nilai: a.aktif, lebar: 'l3' }, { k: 'jam', label: 'Jam kirim (WIB)', jenis: 'pilih', kosong: false, opsi: [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20].map(function (j) { return [String(j), ('0' + j).slice(-2) + '.00']; }), nilai: String(a.jam), lebar: 'l3', bantu: 'Google menjalankan pada jam itu, bisa lewat beberapa menit.' },
        { k: 'penerima', label: 'Penerima', jenis: 'pilih', kosong: false, opsi: [['SEMUA', 'Semua jamaah dan anggota ber-HP sah'], ['LABEL', 'Hanya label tertentu']], nilai: a.penerima, lebar: 'l3' },
        { k: 'label', label: 'Label penerima', jenis: 'cek', opsi: [['MEMBERSHIP', 'Shahib Membership'], ['TRAVELPRENEUR', 'Shahib Travelpreneur'], ['ALUMNI', 'Alumni'], ['TAKLIM', 'Taklim'], ['TABURAH', 'Taburah'], ['DP', 'DP'], ['AGEN', 'Agen']], nilai: (a.label || []).join(',') },
        { k: 'jedaMin', label: 'Jeda tercepat (detik)', jenis: 'angka', nilai: a.jedaMin, lebar: 'l3' }, { k: 'jedaMaks', label: 'Jeda terlama (detik)', jenis: 'angka', nilai: a.jedaMaks, lebar: 'l3', bantu: 'Jeda antarpesan dipilih acak di antara keduanya, untuk melindungi nomor kantor dari pemblokiran WhatsApp.' }]) + '<p class="redup teks-kecil" style="margin-top:10px">Orang yang tidak bersedia menerima pesan otomatis: buka data jamaahnya, nyalakan "Jangan kirim pesan otomatis".</p></div>' +
      '<div class="ki" style="margin-top:14px"><div class="ki-kepala">' + ikon('message-square-text') + '<h3>Template bergilir</h3><button type="button" class="btn kecil" style="margin-left:auto" data-s="tambah">' + ikon('plus', 'kecil') + 'Tambah</button></div><p class="redup teks-kecil" style="margin-bottom:10px">Dipakai bergantian. Penanda: <code>{sapaan}</code> (Bapak/Ibu), <code>{nama}</code>, <code>{usia}</code>.</p><div class="tumpuk-12" data-tpl></div></div>' +
      '<div class="baris bungkus" style="margin-top:14px"><button type="button" class="btn primer" data-s="simpan">' + ikon('save') + 'Simpan</button><button type="button" class="btn" data-s="uji">' + ikon('send') + 'Kirim uji</button><a class="btn" href="#/ultah">' + ikon('history') + 'Riwayat kiriman</a></div>';
    var f = w.querySelector('form'), wt = w.querySelector('[data-tpl]');
    function baca() { wt.querySelectorAll('textarea').forEach(function (x, i) { tpl[i] = x.value.trim(); }); }
    function gambar() { wt.innerHTML = tpl.map(function (x, i) { return '<div class="tpl-baris"><div class="baris renggang"><small class="redup">Template ' + (i + 1) + '</small>' + (tpl.length > 1 ? '<button type="button" class="btn kecil ikon bahaya" data-s="hapus" data-i="' + i + '" aria-label="Hapus template ' + (i + 1) + '">' + ikon('trash-2', 'kecil') + '</button>' : '') + '</div><textarea class="inp" rows="5" maxlength="2000" aria-label="Isi template ' + (i + 1) + '">' + e(x) + '</textarea></div>'; }).join(''); }
    function lab() { f.querySelector('[data-k=label]').hidden = f.penerima.value !== 'LABEL'; } f.penerima.onchange = lab; lab(); gambar();
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-s]'); if (!b) return; var s = b.dataset.s; baca();
      if (s === 'tambah') { if (tpl.length < 12) { tpl.push(''); gambar(); wt.lastElementChild.querySelector('textarea').focus(); } }
      else if (s === 'hapus') { tpl.splice(+b.dataset.i, 1); gambar(); }
      else if (s === 'simpan') { var d = U.bacaForm(f); simpan(b, { ultahWa: { aktif: d.aktif === 'YA', jam: +d.jam, penerima: d.penerima, label: d.label ? d.label.split(',') : [], jedaMin: +d.jedaMin, jedaMaks: +d.jedaMaks, template: tpl.filter(Boolean) } }, null, d.aktif === 'YA' ? 'Ucapan otomatis menyala.' : 'Disimpan. Ucapan otomatis masih mati.').catch(function (er) { void er; }); }
      else if (s === 'uji') {
        var m = MR.UI.modal({ judul: 'Kirim uji', sempit: true, isi: U.form([{ k: 'hp', label: 'Nomor WhatsApp penerima uji', jenis: 'hp', ph: '0812…', wajib: true }, { k: 'no', label: 'Template', jenis: 'pilih', kosong: false, opsi: tpl.map(function (x, i) { return [String(i), 'Template ' + (i + 1)]; }) }]), kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>' + ikon('send') + 'Kirim</button>' });
        m.el.querySelector('[data-ok]').onclick = function () { var x = m.el.querySelector('form'), d2 = U.bacaForm(x); if (!B.hpValid(d2.hp)) { MR.UI.tandaiGalat(x, { hp: 'Isi nomor HP yang sah.' }); return; } MR.UI.kerja(this, function () { return API.panggil('ultahWa.uji', { hp: d2.hp, pesan: tpl[+d2.no] }); }, { form: x }).then(function () { m.tutup(); MR.UI.toast('Pesan uji terkirim.', 'ok'); }).catch(function () { }); };
      }
    };
  };
  W.Atur = Atur;
})(window, document);
