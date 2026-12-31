/* =====================================================================
 * hal-peta.js — v2.8.0: Peta Sebaran. Atlas Indonesia yang memperlihatkan sebaran jamaah menurut isian domisili (Kabupaten/Kota).
 * - Batas 514 kabupaten/kota ada di assets/peta-indonesia.json (±57 KB terkirim), baru dimuat saat halaman ini dibuka.
 * - Semua hitungan dari replika di perangkat; perubahan data dari server langsung tampil dan ditandai denyut.
 * - Isian yang tidak dikenali tidak ditebak: dikumpulkan di "Belum terpetakan" supaya bisa diperbaiki.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;

  /* ================= 1. Isian domisili → kode wilayah ================= */
  /* singkatan dan nama lama yang lazim ditulis */
  var SINONIM = { SOLO: '3372', JOGJA: '3471', YOGYA: '3471', JOGJAKARTA: '3471', JAKPUS: '3171', JAKUT: '3172', JAKBAR: '3173', JAKSEL: '3174', JAKTIM: '3175', TANGSEL: '3674', UJUNGPANDANG: '7371', PANGKEP: '7310', PANGKAJENEKEPULAUAN: '7310',
    TOBASAMOSIR: '1212', MAMUJUUTARA: '7601', MALUKUTENGGARABARAT: '8103', MAHAKAMHULU: '6411', LIMAPULUHKOTO: '1307', SIANTAR: '1272', KUTAIKERTANEGARA: '6402', KUKAR: '6402' };
  var SINGKAT_PROV = { JATIM: '35', JATENG: '33', JABAR: '32', DKI: '31', JAKARTA: '31', DKIJAKARTA: '31', DIY: '34', NTB: '52', NTT: '53', KALBAR: '61', KALTENG: '62', KALSEL: '63', KALTIM: '64', KALTARA: '65', SULUT: '71', SULTENG: '72', SULSEL: '73', SULTRA: '74', SULBAR: '76', SUMUT: '12', SUMBAR: '13', SUMSEL: '16', KEPRI: '21', BABEL: '19' };
  var AWALAN = /^(KABUPATEN ADMINISTRASI|KABUPATEN|KAB|KOTA ADMINISTRASI|KOTA ADM|KOTAMADYA|KOTAMADIA|KODYA|KOTIF|KOTA)\b[.:\s]*(.+)$/;
  function kunci(s) { return String(s || '').toUpperCase().replace(/[^A-Z]/g, ''); }
  function siapkanIndeks(d) {
    var ix = { d: d, nama: {}, prov: Object.assign({}, SINGKAT_PROV), daftar: [] };
    Object.keys(d.kab).forEach(function (k) { var n = d.kab[k][0], x = kunci(n.replace(/^(Kab\.|Kota) /, '')); (ix.nama[x] = ix.nama[x] || {})[n.indexOf('Kota ') === 0 ? 'kota' : 'kab'] = k; });
    Object.keys(SINONIM).forEach(function (s) { var k = SINONIM[s]; if (d.kab[k] && !ix.nama[s]) { ix.nama[s] = {}; ix.nama[s][d.kab[k][0].indexOf('Kota ') === 0 ? 'kota' : 'kab'] = k; } });
    Object.keys(d.prov).forEach(function (k) { ix.prov[kunci(d.prov[k])] = k; });
    ix.daftar = Object.keys(ix.nama).filter(function (x) { return x.length >= 6; });
    return ix;
  }
  /* beda satu huruf: hilang, lebih, atau tertukar satu */
  function satuHuruf(a, b) {
    if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
    var i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++;
    return a.length === b.length ? a.slice(i + 1) === b.slice(i + 1) : a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  }
  /* → { kode } | { sebab: KOSONG | PROVINSI | TIDAK_DIKENAL }; ragu = ditulis tanpa Kab./Kota padahal keduanya ada, dihitung sebagai yang di `kode` */
  function cariKota(ix, p) {
    var teks = String(p.kabupaten || '').toUpperCase().replace(/[_]/g, ' ').replace(/\s+/g, ' ').trim(); if (!teks || !/[A-Z]/.test(teks)) return { sebab: 'KOSONG' };
    var prov = false;
    function pasangan(isi, jenis) {
      var x = kunci(isi), h = ix.nama[x]; if (!h && x.length >= 6) { var m = ix.daftar.filter(function (y) { return satuHuruf(x, y); }); if (m.length === 1) h = ix.nama[m[0]]; }
      if (!h) return null;
      if (jenis) return { kode: h[jenis] || h.kab || h.kota };
      if (!h.kab || !h.kota) return { kode: h.kab || h.kota };
      /* Malang, Kediri, Bandung, …: NIK lalu provinsi yang menentukan; bila tetap tidak jelas dihitung kabupaten dan ditandai */
      var n4 = String(p.nik || '').replace(/\D/g, '').slice(0, 4); if (n4 === h.kab || n4 === h.kota) return { kode: n4 };
      var pv = ix.prov[kunci(p.provinsi)]; if (pv && h.kab.slice(0, 2) !== h.kota.slice(0, 2)) return { kode: h.kota.slice(0, 2) === pv ? h.kota : h.kab };
      return { kode: h.kab, ragu: true };
    }
    var potong = [teks].concat(teks.split(/\s*[,;\/()|]\s*|\s+-\s+/)).filter(Boolean);
    for (var i = 0; i < potong.length; i++) {
      var s = potong[i].trim(), m = s.match(AWALAN), r = m ? pasangan(m[2], /^KO/.test(m[1]) ? 'kota' : 'kab') || pasangan(s, '') : pasangan(s, '');
      if (r) return r;
      if (ix.prov[kunci(s.replace(/^(PROVINSI|PROPINSI|PROV)\b\.?/, ''))]) prov = true;
    }
    /* "AMBULU KAB JEMBER", "JEMBER JAWA TIMUR" */
    var t = teks.match(/\b(KABUPATEN|KAB|KOTA)\b[.:\s]+([A-Z .'-]+)$/), r2 = t && pasangan(t[2], t[1] === 'KOTA' ? 'kota' : 'kab'); if (r2) return r2;
    var kata = teks.replace(/[^A-Z ]/g, ' ').split(' ').filter(Boolean);
    for (var j = kata.length - 1; j > 0; j--) { var ekor = kunci(kata.slice(j).join('')); if (ix.prov[ekor]) { var dp = kata.slice(0, j).join(' '), md = dp.match(AWALAN), r3 = md ? pasangan(md[2], /^KO/.test(md[1]) ? 'kota' : 'kab') : pasangan(dp, ''); if (r3) return r3; } }
    return { sebab: prov ? 'PROVINSI' : 'TIDAK_DIKENAL' };
  }

  /* ================= 2. Hitungan ================= */
  var WILAYAH = [['', 'Seluruh Indonesia', ''], ['1', 'Sumatra', '12'], ['3', 'Jawa', '3'], ['5', 'Bali & Nusa Tenggara', '5'], ['6', 'Kalimantan', '6'], ['7', 'Sulawesi', '7'], ['8', 'Maluku & Papua', '89']];
  var LABEL = [['ALUMNI', 'Alumni'], ['TAKLIM', 'Taklim'], ['TABURAH', 'Taburah'], ['DP', 'DP'], ['AGEN', 'Agen']];
  var _tempat = null, _hitung = {};
  /* profil → kode wilayah, dihitung sekali per perubahan data */
  function tempat(ix) {
    if (_tempat && _tempat.versi === DB.versi) return _tempat;
    var o = { versi: DB.versi, m: new Map(), wafat: [] };          /* yang wafat ditulis terpisah, tidak ikut titik di peta */ DB.t.Profil.forEach(function (p) { if (p.arsip === 'YA') return; if (p.wafat === 'WAFAT') o.wafat.push(p.id); else o.m.set(p.id, cariKota(ix, p)); }); _hitung = {}; return (_tempat = o);
  }
  function hitung(ix, label) {
    var t = tempat(ix), k0 = label || ''; if (_hitung[k0]) return _hitung[k0];
    var info = Data.T().info, h = { kab: {}, prov: {}, total: 0, semua: 0, belum: [], ragu: 0, wafat: [] };
    t.m.forEach(function (r, id) {
      if (label && ((info.get(id) || { label: [] }).label || []).indexOf(label) < 0) return;
      h.semua++; if (!r.kode) { h.belum.push({ id: id, sebab: r.sebab }); return; }
      (h.kab[r.kode] = h.kab[r.kode] || []).push(id); var p = r.kode.slice(0, 2); h.prov[p] = (h.prov[p] || 0) + 1; h.total++; if (r.ragu) h.ragu++;
    });
    h.wafat = t.wafat.filter(function (id) { return !label || ((info.get(id) || { label: [] }).label || []).indexOf(label) > -1; });
    return (_hitung[k0] = h);
  }
  function tangga(maks) { var a = [1, 2, 5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000].filter(function (x) { return x <= Math.max(1, maks); }), n = Math.min(5, a.length), o = []; for (var i = 0; i < n; i++) o.push(a[n === 1 ? 0 : Math.round(i * (a.length - 1) / (n - 1))]); return o; }
  function kelas(ambang, n) { var i = ambang.length - 1; while (i > 0 && n < ambang[i]) i--; return i; }

  /* ================= 3. Atlas (kanvas + titik) ================= */
  var NAMA_LAUT = [['Samudra Hindia', 101.4, -7.6], ['Laut Jawa', 110.6, -5.1], ['Laut Natuna Utara', 107.6, 4.9], ['Selat Makassar', 118.1, -2.4], ['Laut Banda', 127.6, -5.6], ['Laut Arafura', 135.2, -8.9], ['Samudra Pasifik', 135.4, 3.1], ['Laut Sulawesi', 122.4, 3.5]];
  var NAMA_DARAT = [['SUMATRA', 101.9, -0.9], ['JAWA', 109.9, -7.25], ['KALIMANTAN', 113.8, -0.6], ['SULAWESI', 120.9, -1.9], ['PAPUA', 138.2, -4.3], ['MALUKU', 129.4, -3.1]];
  var NAMA_TETANGGA = [['Malaysia', 114.3, 3.4], ['Australia', 132.6, -13.4], ['Papua Nugini', 143.4, -6.0], ['Timor Leste', 125.9, -8.8], ['Filipina', 125.1, 7.4]];
  var KANTOR = '3509', HURUF = 'Nunito, "Avenir Next", system-ui, sans-serif';
  function kotakJalur(s) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, x = 0, y = 0;
    s.split('M').forEach(function (r) { if (!r) return; var a = r.match(/-?\d+/g); for (var i = 0; i < a.length; i += 2) { if (i) { x += +a[i]; y += +a[i + 1]; } else { x = +a[0]; y = +a[1]; } if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } });
    return [x0, y0, x1, y1];
  }
  function gabungKotak(l) { return l.reduce(function (a, b) { return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]; }); }
  function buatAtlas(d) {
    var LB = d.ukuran[0], TG = d.ukuran[1], akar = D.createElement('div');
    akar.className = 'atlas'; akar.tabIndex = 0; akar.setAttribute('role', 'group'); akar.setAttribute('aria-label', 'Peta Indonesia. Panah untuk menggeser, tambah dan kurang untuk memperbesar. Daftar kota di sampingnya berisi angka yang sama.');
    akar.innerHTML = '<canvas aria-hidden="true"></canvas><div class="atl-titik"></div><div class="atl-tombol"><button type="button" class="btn ikon" data-z="1" aria-label="Perbesar">' + ikon('plus') + '</button><button type="button" class="btn ikon" data-z="-1" aria-label="Perkecil">' + ikon('minus') + '</button><button type="button" class="btn ikon" data-z="0" aria-label="Lihat seluruh Indonesia">' + ikon('maximize') + '</button></div>' +
      '<div class="atl-tip" hidden></div><div class="atl-kabar" role="status" aria-live="polite"></div>';
    var kv = akar.querySelector('canvas'), g = kv.getContext('2d'), wt = akar.querySelector('.atl-titik'), tip = akar.querySelector('.atl-tip'), kabar = akar.querySelector('.atl-kabar');
    var L = 0, T = 0, dpr = 1, V = { x: LB / 2, y: TG / 2, k: 0 }, warna = null, minta = 0, gerak = 0, masuk = 1, pilih = '', sorot = '', ambang = [1], total = 1, tombol = new Map(), jari = new Map(), diseret = false;
    var kab = Object.keys(d.kab).map(function (k) { var a = d.kab[k]; return { k: k, nama: a[0], x: a[1], y: a[2], jalur: new Path2D(a[3]), kotak: kotakJalur(a[3]), n: 0, jeda: 0 }; }), peta = {}, darat = new Path2D(), garis = new Path2D(d.garis), tetangga = new Path2D(d.tetangga);
    kab.forEach(function (x) { peta[x.k] = x; darat.addPath(x.jalur); });
    var pusat = peta[KANTOR], jauh = 0; kab.forEach(function (x) { x.jeda = Math.hypot(x.x - pusat.x, x.y - pusat.y); jauh = Math.max(jauh, x.jeda); }); kab.forEach(function (x) { x.jeda = Math.sqrt(x.jeda / jauh); });
    function kecil() { return Math.min(L / (LB + 260), T / (TG + 260)); }
    function layar(x, y) { return [L / 2 + (x - V.x) * V.k, T / 2 + (y - V.y) * V.k]; }
    function dunia(px, py) { return [V.x + (px - L / 2) / V.k, V.y + (py - T / 2) / V.k]; }
    function lon(x) { return (x - d.asal[0]) * d.skala; } function lat(y) { return (d.asal[1] - y) * d.skala; }
    function jepit() {
      V.k = Math.max(kecil(), Math.min(5, V.k)); var sx = L / 2 / V.k, sy = T / 2 / V.k, tx = sx * .3, ty = sy * .3;
      V.x = 2 * sx >= LB ? LB / 2 : Math.max(sx - tx, Math.min(LB - sx + tx, V.x)); V.y = 2 * sy >= TG ? TG / 2 : Math.max(sy - ty, Math.min(TG - sy + ty, V.y));
      akar.classList.toggle('dekat', V.k > kecil() * 1.02);
    }
    function bacaWarna() { var s = getComputedStyle(akar), v = function (n) { return s.getPropertyValue(n).trim(); }; warna = { darat: v('--atl-darat'), batas: v('--atl-batas'), prov: v('--atl-prov'), tetangga: v('--atl-tetangga'), kisi: v('--atl-kisi'), teks: v('--atl-teks'), laut: v('--atl-teks-laut'), pilih: v('--atl-pilih'), skala: [1, 2, 3, 4, 5].map(function (i) { return v('--atl-' + i); }) }; }
    /* warna kelas memakai ujung skala: 1 kelas → tengah, 5 kelas → semua */
    function warnaKelas(i) { var n = ambang.length; return warna.skala[n === 1 ? 2 : Math.round(i * 4 / (n - 1))]; }
    function ukur() {
      var r = akar.getBoundingClientRect(); if (r.width < 20 || r.height < 20) return false;
      var baru = !L, lama = V.k / (kecil() || 1); L = r.width; T = r.height; dpr = Math.min(2, W.devicePixelRatio || 1); kv.width = Math.round(L * dpr); kv.height = Math.round(T * dpr); kv.style.width = L + 'px'; kv.style.height = T + 'px';
      if (baru) V.k = kecil(); else V.k = kecil() * Math.max(1, lama); jepit(); lukisNanti(); return true;
    }
    function lukisNanti() { if (!minta) minta = requestAnimationFrame(function () { minta = 0; lukis(); }); }
    function teks(t, x, y, warnaTeks, font, jarak) { g.font = font; if ('letterSpacing' in g) g.letterSpacing = (jarak || 0) + 'px'; g.lineWidth = 3; g.strokeStyle = warna.darat; g.fillStyle = warnaTeks; g.fillText(t, x, y); if ('letterSpacing' in g) g.letterSpacing = '0px'; }
    function lukis() {
      if (!L || !akar.isConnected) return; if (!warna) bacaWarna();
      var k = V.k, a = dunia(0, 0), z = dunia(L, T), i, x, y;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, L, T);
      /* garis lintang & bujur seperti di atlas */
      var lompat = k > .5 ? 1 : k > .16 ? 2 : 5; g.lineWidth = 1; g.strokeStyle = warna.kisi; g.beginPath();
      for (i = 80; i <= 155; i += lompat) { x = layar(lon(i), 0)[0]; if (x > 0 && x < L) { g.moveTo(Math.round(x) + .5, 0); g.lineTo(Math.round(x) + .5, T); } }
      for (i = -25; i <= 20; i += lompat) { y = layar(0, lat(i))[1]; if (y > 0 && y < T) { g.moveTo(0, Math.round(y) + .5); g.lineTo(L, Math.round(y) + .5); } } g.stroke();
      y = layar(0, lat(0))[1]; g.textBaseline = 'middle'; g.textAlign = 'right'; if (y > 12 && y < T) { g.setLineDash([5, 4]); g.strokeStyle = warna.laut; g.beginPath(); g.moveTo(0, Math.round(y) + .5); g.lineTo(L, Math.round(y) + .5); g.stroke(); g.setLineDash([]); teks('Khatulistiwa', L - 10, y - 8, warna.laut, 'italic 600 10.5px ' + HURUF); }
      g.setTransform(dpr * k, 0, 0, dpr * k, dpr * (L / 2 - V.x * k), dpr * (T / 2 - V.y * k)); g.lineJoin = 'round';
      g.fillStyle = g.strokeStyle = warna.tetangga; g.lineWidth = 1 / k; g.fill(tetangga); g.stroke(tetangga);
      g.fillStyle = g.strokeStyle = warna.darat; g.fill(darat); g.stroke(darat);
      kab.forEach(function (x) {
        if (!x.n || x.kotak[2] < a[0] || x.kotak[0] > z[0] || x.kotak[3] < a[1] || x.kotak[1] > z[1]) return;
        g.globalAlpha = masuk >= 1 ? 1 : Math.max(0, Math.min(1, masuk * 1.8 - x.jeda * .8)); g.fillStyle = warnaKelas(kelas(ambang, x.n)); g.fill(x.jalur);
      });
      g.globalAlpha = 1;
      if (k > .13) { g.globalAlpha = Math.min(1, (k - .13) / .12); g.strokeStyle = warna.batas; g.lineWidth = .7 / k; g.stroke(darat); g.globalAlpha = 1; }
      g.strokeStyle = warna.prov; g.lineWidth = (k > .3 ? 1.4 : .8) / k; g.stroke(garis);
      [sorot, pilih].forEach(function (q, i) { if (peta[q]) { g.strokeStyle = warna.pilih; g.lineWidth = (i ? 2.4 : 1.4) / k; g.stroke(peta[q].jalur); } });
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      var isi = susun(), bebas = function (x, y, w, h) { return x > 2 && y > 2 && x + w < L - 2 && y + h < T - 2 && !isi.some(function (b) { return x < b[2] && x + w > b[0] && y < b[3] && y + h > b[1]; }); };
      g.textAlign = 'center';
      if (k < .5) {
        [[NAMA_LAUT, warna.laut, 'italic 600 11px ', .05, 0], [NAMA_TETANGGA, warna.laut, '600 11px ', .05, 0], [NAMA_DARAT, warna.teks, '700 11px ', .03, 2]].forEach(function (x) {
          if (k < x[3]) return; g.font = x[2] + HURUF;
          x[0].forEach(function (n) { var p = layar(lon(n[1]), lat(n[2])), w = g.measureText(n[0]).width + x[4] * n[0].length; if (bebas(p[0] - w / 2, p[1] - 7, w, 14)) { teks(n[0], p[0], p[1], x[1], x[2] + HURUF, x[4]); isi.push([p[0] - w / 2, p[1] - 7, p[0] + w / 2, p[1] + 7]); } });
        });
      } else {
        g.font = '600 10.5px ' + HURUF;
        kab.forEach(function (x) { if ((x.kotak[2] - x.kotak[0]) * k < 44 || x.kotak[2] < a[0] || x.kotak[0] > z[0] || x.kotak[3] < a[1] || x.kotak[1] > z[1]) return; var n = x.nama.replace('Kab. ', ''), p = layar(x.x, x.y), w = g.measureText(n).width; if (!x.n && w < (x.kotak[2] - x.kotak[0]) * k * 1.1 && bebas(p[0] - w / 2, p[1] - 7, w, 14)) { teks(n, p[0], p[1], warna.teks, '600 10.5px ' + HURUF); isi.push([p[0] - w / 2, p[1] - 7, p[0] + w / 2, p[1] + 7]); } });
      }
    }
    /* titik jumlah. Kota yang berdekatan di layar digabung, lalu terurai saat diperbesar. → kotak yang sudah terisi (untuk nama di kanvas) */
    var JARI = function (n) { return 9 + 17 * Math.sqrt(n / total); };
    function susun() {
      var kel = [], isi = [], batas = L < 560 ? 24 : 28;
      kab.filter(function (x) { return x.n; }).sort(function (a, b) { return b.n - a.n; }).forEach(function (x) {
        var p = layar(x.x, x.y), c = kel.filter(function (c) { return Math.hypot(c.p[0] - p[0], c.p[1] - p[1]) < batas; })[0];
        if (c) { c.a.push(x); c.n += x.n; } else kel.push({ k: x.k, p: p, n: x.n, a: [x] });
      });
      /* gelembung besar yang masih menindih tetangganya ikut digabung, sampai tidak ada yang bertumpuk */
      for (var lagi = true; lagi;) { lagi = false; for (var i = 0; i < kel.length && !lagi; i++) for (var j = i + 1; j < kel.length; j++) if (Math.hypot(kel[i].p[0] - kel[j].p[0], kel[i].p[1] - kel[j].p[1]) < (JARI(kel[i].n) + JARI(kel[j].n)) * .86) { kel[i].a = kel[i].a.concat(kel[j].a); kel[i].n += kel[j].n; kel.splice(j, 1); kel.sort(function (a, b) { return b.n - a.n; }); lagi = true; break; } }
      kel = kel.filter(function (c) { return c.p[0] > -30 && c.p[0] < L + 30 && c.p[1] > -30 && c.p[1] < T + 30; }); var ada = {};
      kel.forEach(function (c) { c.r = JARI(c.n); isi.push([c.p[0] - c.r, c.p[1] - c.r, c.p[0] + c.r, c.p[1] + c.r]); });
      g.font = '700 12px ' + HURUF;
      kel.forEach(function (c, i) {
        ada[c.k] = 1; var b = tombol.get(c.k); if (!b) { b = D.createElement('button'); b.type = 'button'; b.className = 'atl-b'; b.innerHTML = '<i></i><span></span>'; b.dataset.k = c.k; if (masuk < 1) b.style.setProperty('--jeda', Math.round(peta[c.k].jeda * 620) + 'ms'); wt.appendChild(b); tombol.set(c.k, b); }
        var nm = namaKelompok(c), w = g.measureText(nm).width + 14, kt = [c.p[0] - w / 2, c.p[1] + c.r + 2, c.p[0] + w / 2, c.p[1] + c.r + 20], tampil = kt[0] > 0 && kt[2] < L && kt[3] < T && !isi.some(function (q, j) { return j !== i && kt[0] < q[2] && kt[2] > q[0] && kt[1] < q[3] && kt[3] > q[1]; }), angka = U.angka(c.n);
        if (tampil) isi.push(kt);
        b._c = c; b.style.transform = 'translate(' + c.p[0].toFixed(1) + 'px,' + c.p[1].toFixed(1) + 'px)';
        var it = b.children[0], jb = b.children[1], uk = Math.round(c.r * 2) + 'px'; if (it.style.width !== uk) it.style.width = it.style.height = uk; jb.style.top = (c.r + 19).toFixed(1) + 'px';
        var isiTitik = c.r * 2 > angka.length * 7 + 6 ? angka : ''; if (it.textContent !== isiTitik) it.textContent = isiTitik; if (jb.textContent !== nm) jb.textContent = nm; jb.classList.toggle('sembunyi', !tampil); b.classList.toggle('aktif', c.k === pilih && c.a.length === 1);
        var ar = nm + ', ' + angka + ' jamaah' + (c.a.length > 1 ? ', ' + c.a.length + ' kota. Perbesar' : ''); if (b.getAttribute('aria-label') !== ar) b.setAttribute('aria-label', ar);
      });
      tombol.forEach(function (b, k) { if (!ada[k]) { b.remove(); tombol.delete(k); } });
      return isi;
    }
    function namaKelompok(c) { if (c.a.length === 1) return c.a[0].nama; var u = c.k.slice(0, 2), pv = {}; c.a.forEach(function (x) { if (x.k.slice(0, 2) !== u) pv[x.k.slice(0, 2)] = 1; }); var l = Object.keys(pv); return d.prov[u] + (l.length === 1 ? ' & ' + d.prov[l[0]] : l.length ? ' +' + l.length + ' provinsi' : ''); }
    /* ---------- gerak ---------- */
    function animasi(ms, tiap, akhir) { cancelAnimationFrame(gerak); if (MR.U.gerakDikurangi()) { tiap(1); if (akhir) akhir(); return; } var t0 = performance.now(); (function maju(t) { var p = Math.min(1, Math.max(0, (t - t0) / ms)); tiap(p < 1 ? 1 - Math.pow(1 - p, 3) : 1); if (p < 1) gerak = requestAnimationFrame(maju); else if (akhir) akhir(); })(t0); }
    function terbang(kotak, ms) {
      if (!L) return; var w = Math.max(60, kotak[2] - kotak[0]), h = Math.max(60, kotak[3] - kotak[1]), k = Math.max(kecil(), Math.min(5, Math.min(L * .78 / w, T * .74 / h))), a = { x: V.x, y: V.y, k: V.k }, tx = (kotak[0] + kotak[2]) / 2, ty = (kotak[1] + kotak[3]) / 2;
      /* titik tujuan bergerak lurus di layar walau skalanya berubah berlipat */
      animasi(ms || 750, function (p) { var kk = a.k * Math.pow(k / a.k, p), q = Math.abs(k - a.k) < 1e-6 ? p : (1 / a.k - 1 / kk) / (1 / a.k - 1 / k); V.k = kk; V.x = a.x + (tx - a.x) * q; V.y = a.y + (ty - a.y) * q; jepit(); lukis(); });
    }
    function zoomDi(px, py, f) { cancelAnimationFrame(gerak); var w = dunia(px, py); V.k = Math.max(kecil(), Math.min(5, V.k * f)); V.x = w[0] - (px - L / 2) / V.k; V.y = w[1] - (py - T / 2) / V.k; jepit(); lukisNanti(); }
    function zoomTombol(f) { var k0 = V.k, k1 = Math.max(kecil(), Math.min(5, k0 * f)); animasi(260, function (p) { V.k = k0 * Math.pow(k1 / k0, p); jepit(); lukis(); }); }
    function kena(px, py) { var w = dunia(px, py), h = ''; g.setTransform(1, 0, 0, 1, 0, 0); for (var i = 0; i < kab.length && !h; i++) { var x = kab[i], q = x.kotak; if (w[0] >= q[0] && w[0] <= q[2] && w[1] >= q[1] && w[1] <= q[3] && g.isPointInPath(x.jalur, w[0], w[1])) h = x.k; } return h; }
    function posisi(ev) { var r = akar.getBoundingClientRect(); return [ev.clientX - r.left, ev.clientY - r.top]; }
    function tutupTip() { tip.hidden = true; if (sorot) { sorot = ''; lukisNanti(); } }
    function tampilTip(p, h) { tip.innerHTML = h; tip.hidden = false; var w = tip.offsetWidth, t = tip.offsetHeight; tip.style.transform = 'translate(' + Math.round(Math.max(6, Math.min(L - w - 6, p[0] + 14))) + 'px,' + Math.round(p[1] + t + 22 > T ? Math.max(6, p[1] - t - 12) : p[1] + 16) + 'px)'; }
    function isiTip(x) { return '<b>' + e(x.nama) + '</b><small>' + e(d.prov[x.k.slice(0, 2)]) + '</small><span>' + (x.n ? U.angka(x.n) + ' jamaah' : 'Belum ada jamaah') + '</span>'; }
    function isiTipKelompok(c) { return c.a.length === 1 ? isiTip(c.a[0]) : '<b>' + e(namaKelompok(c)) + '</b><small>' + U.angka(c.n) + ' jamaah di ' + c.a.length + ' kota/kabupaten</small>' + c.a.slice(0, 4).map(function (x) { return '<span class="atl-br"><em>' + e(x.nama) + '</em>' + U.angka(x.n) + '</span>'; }).join('') + (c.a.length > 4 ? '<small>dan ' + (c.a.length - 4) + ' lainnya</small>' : ''); }
    akar.addEventListener('pointerdown', function (ev) { if (ev.target.closest('.atl-tombol') || (ev.pointerType === 'mouse' && ev.button)) return; cancelAnimationFrame(gerak); jari.set(ev.pointerId, posisi(ev)); diseret = false; });
    akar.addEventListener('pointermove', function (ev) {
      var p = posisi(ev), l = jari.get(ev.pointerId);
      if (!l) { if (ev.pointerType !== 'mouse' || ev.target.closest('.atl-tombol')) return tutupTip(); var b = ev.target.closest('.atl-b'), k = b ? '' : kena(p[0], p[1]); if (k !== sorot) { sorot = k; lukisNanti(); } if (b) tampilTip(p, isiTipKelompok(b._c)); else if (k) tampilTip(p, isiTip(peta[k])); else tip.hidden = true; return; }
      if (jari.size === 1) {
        if (!diseret && Math.hypot(p[0] - l[0], p[1] - l[1]) < 5) return;
        if (!diseret) { diseret = true; try { akar.setPointerCapture(ev.pointerId); } catch (x) { } akar.classList.add('seret'); tutupTip(); }
        V.x -= (p[0] - l[0]) / V.k; V.y -= (p[1] - l[1]) / V.k; jari.set(ev.pointerId, p); jepit(); lukisNanti(); return;
      }
      /* dua jari: perbesar di titik tengahnya sambil bergeser */
      var a = Array.from(jari.values()), j0 = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), t0 = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2]; jari.set(ev.pointerId, p); a = Array.from(jari.values());
      var j1 = Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]), t1 = [(a[0][0] + a[1][0]) / 2, (a[0][1] + a[1][1]) / 2]; diseret = true; V.x -= (t1[0] - t0[0]) / V.k; V.y -= (t1[1] - t0[1]) / V.k; zoomDi(t1[0], t1[1], j0 > 10 ? j1 / j0 : 1);
    });
    ['pointerup', 'pointercancel'].forEach(function (n) { akar.addEventListener(n, function (ev) { jari.delete(ev.pointerId); if (!jari.size) akar.classList.remove('seret'); }); });
    akar.addEventListener('pointerleave', function () { if (!jari.size) tutupTip(); });
    akar.addEventListener('touchmove', function (ev) { if (ev.touches.length > 1) ev.preventDefault(); }, { passive: false });
    akar.addEventListener('wheel', function (ev) { var f = Math.exp(-ev.deltaY * (ev.deltaMode ? 24 : 1) * (ev.ctrlKey ? .01 : .0018)); if (f < 1 && V.k <= kecil() * 1.001) return; ev.preventDefault(); tutupTip(); var p = posisi(ev); zoomDi(p[0], p[1], Math.max(.5, Math.min(2, f))); }, { passive: false });
    akar.addEventListener('dblclick', function (ev) { if (ev.target.closest('button')) return; var p = posisi(ev), w = dunia(p[0], p[1]), s = L / 2 / (V.k * 2.2), t = T / 2 / (V.k * 2.2); terbang([w[0] - s, w[1] - t, w[0] + s, w[1] + t], 320); });
    akar.addEventListener('click', function (ev) {
      var z = ev.target.closest('[data-z]'), b = ev.target.closest('.atl-b'); if (z) { tutupTip(); if (z.dataset.z === '0') { terbang([0, 0, LB, TG]); if (api.saatWilayah) api.saatWilayah(''); } else zoomTombol(z.dataset.z === '1' ? 1.8 : 1 / 1.8); return; }
      if (diseret) { diseret = false; return; }
      if (b && b._c.a.length > 1) { tutupTip(); terbang(gabungKotak(b._c.a.map(function (x) { return [x.x - 30, x.y - 30, x.x + 30, x.y + 30]; }))); return; }
      var p = posisi(ev), k = b ? b._c.k : kena(p[0], p[1]); if (k && api.saatPilih) api.saatPilih(k); });
    akar.addEventListener('keydown', function (ev) {
      if (ev.target !== akar || ev.metaKey || ev.ctrlKey || ev.altKey) return; var s = 60 / V.k, x = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s], ArrowDown: [0, s] }[ev.key];
      if (x) { V.x += x[0]; V.y += x[1]; jepit(); lukisNanti(); } else if (ev.key === '+' || ev.key === '=') zoomTombol(1.6); else if (ev.key === '-') zoomTombol(1 / 1.6); else if (ev.key === '0') terbang([0, 0, LB, TG]); else return; ev.preventDefault(); });
    if (W.ResizeObserver) new ResizeObserver(function () { ukur(); }).observe(akar);
    new MutationObserver(function () { warna = null; lukisNanti(); }).observe(D.documentElement, { attributes: true, attributeFilter: ['data-tema', 'style'] });
    var tKabar = 0, api = {
      akar: akar, saatPilih: null, saatWilayah: null, ukur: ukur, terbang: terbang, pandang: function () { return { x: V.x, y: V.y, k: V.k, kecil: kecil() }; },
      kotakKab: function (k) { var q = peta[k].kotak, m = Math.max(80, (q[2] - q[0]) * .35); return [q[0] - m, q[1] - m, q[2] + m, q[3] + m]; },
      kotakAwalan: function (a) { return !a ? [0, 0, LB, TG] : gabungKotak(kab.filter(function (x) { return a.indexOf(x.k[0]) > -1; }).map(function (x) { return x.kotak; })); },
      kotakProv: function (p) { return gabungKotak(kab.filter(function (x) { return x.k.slice(0, 2) === p; }).map(function (x) { return x.kotak; })); },
      pilih: function (k) { pilih = k || ''; lukisNanti(); },
      /* n: { kode: jumlah }; denyut = tandai kota yang jumlahnya berubah (data baru masuk) */
      isi: function (n, t, amb, denyut) {
        var ubah = []; kab.forEach(function (x) { var b = n[x.k] || 0; if (denyut && b !== x.n) ubah.push([x, b - x.n]); x.n = b; }); total = Math.max(1, t); ambang = amb; if (L) lukis();
        ubah.forEach(function (u) { var c = tombol.get(u[0].k), q = c; if (!q) tombol.forEach(function (b) { if (b._c.a.indexOf(u[0]) > -1) q = b; }); if (!q) return; var s = D.createElement('u'); s.textContent = (u[1] > 0 ? '+' : '−') + Math.abs(u[1]); s.className = u[1] > 0 ? 'tambah' : ''; q.appendChild(s); q.classList.remove('denyut'); void q.offsetWidth; q.classList.add('denyut'); setTimeout(function () { s.remove(); q.classList.remove('denyut'); }, 4200); });
        if (ubah.length) { var u = ubah.sort(function (a, b) { return Math.abs(b[1]) - Math.abs(a[1]); })[0]; kabar.textContent = u[0].nama + (u[1] > 0 ? ' bertambah ' : ' berkurang ') + Math.abs(u[1]) + ' jamaah' + (ubah.length > 1 ? ', dan ' + (ubah.length - 1) + ' kota lain berubah' : ''); kabar.classList.add('tampil'); clearTimeout(tKabar); tKabar = setTimeout(function () { kabar.classList.remove('tampil'); }, 5200); }
      },
      /* pembuka: warna menyebar dari Jember, titik muncul satu per satu */
      mulai: function () { if (!L && !ukur()) return; tombol.forEach(function (b) { b.remove(); }); tombol.clear(); masuk = MR.U.gerakDikurangi() ? 1 : 0; if (masuk) return lukis(); lukis(); animasi(1100, function (p) { masuk = p; lukis(); }, function () { masuk = 1; lukis(); }); }
    };
    return api;
  }

  /* ================= 4. Halaman ================= */
  var _peta = null, _atlas = null, _ix = null, _janji = null, _sebelum = null, _jam = 0;
  function muatPeta() {
    if (_peta) return Promise.resolve(_peta); if (_janji) return _janji;
    var v = (D.querySelector('script[src*="hal-peta.js"]') || { src: '' }).src.split('?')[1] || '';
    return (_janji = fetch('assets/peta-indonesia.json' + (v ? '?' + v : '')).then(function (r) { if (!r.ok) throw new Error('kode ' + r.status); return r.json(); }).then(function (d) { _peta = d; _ix = siapkanIndeks(d); return d; }, function () { throw new Error('Gambar peta belum bisa dimuat. Periksa koneksi, lalu coba lagi.'); }).then(function (d) { _janji = null; return d; }, function (er) { _janji = null; throw er; }));
  }
  function namaKab(k) { return _peta.kab[k][0]; }
  function persen(a, b) { var p = b ? a / b * 100 : 0; return (p > 0 && p < .1 ? '<0,1' : p.toLocaleString('id-ID', { maximumFractionDigits: 1 })) + '%'; }
  function orang(id, kanan) { var p = DB.t.Profil.get(id), i = Data.T().info.get(id) || { label: [] }; return '<a class="orang-mini" href="#/jamaah/' + e(id) + '">' + U.avatar(p, 'kecil') + '<span class="tumbuh"><b>' + e(U.nm(p)) + '</b><small>' + (kanan || e(i.terakhir ? i.terakhir.g.nama : id)) + '</small></span>' + ikon('chevron-right', 'kecil') + '</a>'; }
  function urutNama(l) { return l.slice().sort(function (a, b) { return DB.t.Profil.get(a).nama < DB.t.Profil.get(b).nama ? -1 : 1; }); }
  function modalOrang(judul, sub, ids) {
    var semua = urutNama(ids), n = 60, m = MR.UI.modal({ judul: judul, sub: sub, lebar: true, isi: '<div class="cari">' + ikon('search') + '<input type="search" data-q placeholder="Cari nama…" aria-label="Cari nama"></div><div class="palet-hasil" data-h></div>' }), q = m.el.querySelector('[data-q]'), h = m.el.querySelector('[data-h]');
    function gambar() { var t = B.normTeks(q.value), l = t ? semua.filter(function (id) { return B.normTeks(DB.t.Profil.get(id).nama).indexOf(t) > -1; }) : semua; h.innerHTML = l.slice(0, n).map(function (id) { return orang(id); }).join('') + (l.length > n ? '<button type="button" class="btn lebar-penuh" data-lagi>Tampilkan ' + Math.min(60, l.length - n) + ' lagi (' + (l.length - n) + ' tersisa)</button>' : l.length ? '' : '<p class="redup" style="padding:14px 12px">Tidak ditemukan.</p>'); Foto.isi(h); }
    q.addEventListener('input', MR.U.debounce(function () { n = 60; gambar(); }, 120)); h.addEventListener('click', function (ev) { if (ev.target.closest('[data-lagi]')) { n += 60; gambar(); } else if (ev.target.closest('a')) m.tutup(); }); gambar();
  }
  var SEBAB = { KOSONG: 'Domisili belum diisi', PROVINSI: 'Baru tertulis provinsinya', TIDAK_DIKENAL: 'Bukan nama kabupaten/kota yang dikenal' };
  function modalBelum(h) {
    var op = Sesi.op(), n = 80, l = h.belum.slice().sort(function (a, b) { return a.sebab === b.sebab ? (DB.t.Profil.get(a.id).nama < DB.t.Profil.get(b.id).nama ? -1 : 1) : a.sebab < b.sebab ? 1 : -1; });
    var m = MR.UI.modal({ judul: U.angka(l.length) + ' jamaah belum terpetakan', sub: 'Isian Kabupaten/Kota-nya kosong atau tidak dikenali. Tulis misalnya "Kab. Jember" atau "Kota Surabaya".', lebar: true, isi: '<div data-h></div>' }), w = m.el.querySelector('[data-h]');
    function gambar() {
      w.innerHTML = l.slice(0, n).map(function (x) {
        var p = DB.t.Profil.get(x.id), nk = _peta.kab[String(p.nik || '').replace(/\D/g, '').slice(0, 4)];
        return '<div class="kd-hasil"><a class="baris tumbuh" href="#/jamaah/' + e(x.id) + '">' + U.avatar(p, 'kecil') + '<span><b>' + e(U.nm(p)) + '</b><br><small class="redup">' + (x.sebab === 'KOSONG' ? SEBAB.KOSONG : 'Tertulis "' + e(p.kabupaten) + '" · ' + SEBAB[x.sebab].toLowerCase()) + (nk ? ' · NIK terbit di ' + e(nk[0]) : '') + '</small></span></a>' + (op ? '<button type="button" class="btn kecil" data-ubah="' + e(x.id) + '">' + ikon('pencil', 'kecil') + 'Isi</button>' : '') + '</div>';
      }).join('') + (l.length > n ? '<button type="button" class="btn lebar-penuh" data-lagi>Tampilkan ' + Math.min(80, l.length - n) + ' lagi (' + (l.length - n) + ' tersisa)</button>' : ''); Foto.isi(w);
    }
    w.addEventListener('click', function (ev) { var b = ev.target.closest('[data-ubah]'); if (b) { m.tutup(); FormProfil.buka(DB.t.Profil.get(b.dataset.ubah)); } else if (ev.target.closest('[data-lagi]')) { n += 80; gambar(); } else if (ev.target.closest('a')) m.tutup(); }); gambar();
  }
  function htmlLive() { var s = DB.waktuSinkron ? Math.round((Date.now() - DB.waktuSinkron) / 1000) : -1, putus = navigator.onLine === false || s < 0 || s > 300; return '<i class="' + (putus ? 'putus' : '') + '"></i>' + (putus ? 'Menunggu koneksi' : 'Langsung') + (s < 0 ? '' : ' · data ' + (s < 10 ? 'baru saja' : s < 90 ? s + ' detik lalu' : Math.round(s / 60) + ' menit lalu')); }

  MR.Router.daftar('peta', {
    judul: 'Peta Sebaran', kerangka: 'dashboard',
    render: function (ctx) {
      return muatPeta().then(function () {
        if (ctx.basi()) return;
        var st = ctx.st, label = st.label || '', h = hitung(_ix, label), jml = {}, urut = Object.keys(h.kab).map(function (k) { jml[k] = h.kab[k].length; return [k, jml[k]]; }).sort(function (a, b) { return b[1] - a[1] || (namaKab(a[0]) < namaKab(b[0]) ? -1 : 1); }), ambang = tangga(urut.length ? urut[0][1] : 1), kunjungan = !_atlas || !_atlas.akar.isConnected;
        if (st.pilih && !_peta.kab[st.pilih]) st.pilih = '';
        var kpi = [['Jamaah di peta', U.angka(h.total), 'dari ' + U.angka(h.semua) + ' jamaah'], ['Kabupaten/<wbr>kota', U.angka(urut.length), 'dari 514 se-Indonesia'], ['Provinsi', U.angka(Object.keys(h.prov).length), 'dari 38 provinsi']];
        ctx.el.innerHTML = '<div class="kepala-hal"><div class="judul"><h1>Peta Sebaran</h1><p>Sebaran jamaah menurut isian domisili Kabupaten/Kota di datanya.</p></div><span class="pt-live" data-live>' + htmlLive() + '</span></div>' +
          Bar.html('peta-label', 'pil-saring', App.KELOMPOK.map(function (k) { return '<button type="button" data-a="label" data-v="' + k[2] + '" class="' + (label === k[2] ? 'aktif' : '') + '" aria-pressed="' + (label === k[2]) + '">' + e(k[1]) + '</button>'; }).join(''), { atr: 'role="group" aria-label="Kelompok jamaah"' }) +
          '<div class="grid g4 kpi-baris pt-kpi">' + kpi.map(function (k) { return '<div class="kpi"><small>' + k[0] + '</small><b class="angka">' + k[1] + '</b><span>' + k[2] + '</span></div>'; }).join('') + '<button type="button" class="kpi kpi-tautan" data-a="belum"' + (h.belum.length ? '' : ' disabled') + '><small>Belum terpetakan</small><b class="angka">' + U.angka(h.belum.length) + '</b><span>' + (h.belum.length ? 'Lihat dan lengkapi' : 'Semua domisili dikenali') + '</span></button></div>' + (h.wafat.length ? '<p class="pt-wafat">' + ikon('flower-2', 'kecil') + '<span><b class="angka">' + U.angka(h.wafat.length) + '</b> jamaah telah wafat, dihitung terpisah dan tidak ikut di peta.</span> <button type="button" class="tautan" data-a="wafat">Lihat daftarnya</button></p>' : '') +
          '<div class="pt-grid"><section class="panel pt-peta">' + Bar.html('peta-wilayah', 'pil-saring', WILAYAH.map(function (w) { var n = w[0] ? Object.keys(h.prov).reduce(function (a, p) { return a + (w[2].indexOf(p[0]) > -1 ? h.prov[p] : 0); }, 0) : h.total; return '<button type="button" data-a="wilayah" data-v="' + w[0] + '" class="' + ((st.wilayah || '') === w[0] ? 'aktif' : '') + '">' + e(w[1]) + ' <span class="angka-kecil">' + U.angka(n) + '</span></button>'; }).join(''), { atr: 'role="group" aria-label="Lompat ke wilayah"' }) +
          '<div data-atlas></div><div class="pt-kaki"><div class="pt-legenda" aria-label="Arti warna">' + (urut.length ? '<span>Jamaah per kota</span>' + ambang.map(function (a, i) { var b = i + 1 < ambang.length ? ambang[i + 1] - 1 : 0, c = ambang.length === 1 ? 3 : Math.round(i * 4 / (ambang.length - 1)) + 1; return '<span class="pt-lg"><i style="background:var(--atl-' + c + ')"></i>' + (b && b === a ? U.angka(a) : b ? U.angka(a) + '–' + U.angka(b) : U.angka(a) + '+') + '</span>'; }).join('') : '') + '</div><small class="redup" title="' + e(_peta.sumber) + '">Batas wilayah: BPS/OCHA lewat geoBoundaries (CC BY 3.0 IGO), disederhanakan</small></div></section>' +
          '<section class="panel pt-sisi" data-sisi></section></div>' + (h.ragu ? '<p class="redup teks-kecil" style="margin-top:12px">' + U.angka(h.ragu) + ' jamaah menulis nama yang dipakai kabupaten sekaligus kota (misalnya "Malang") tanpa Kab./Kota. Mereka dihitung sebagai kabupaten.</p>' : '');
        if (!_atlas) _atlas = buatAtlas(_peta);
        ctx.el.querySelector('[data-atlas]').replaceWith(_atlas.akar);
        /* hanya data baru yang ditandai denyut; ganti kelompok atau kunjungan baru tidak */
        var tanda = label + '|' + Sesi.peran(), baru = !kunjungan && _sebelum && _sebelum.tanda === tanda && _sebelum.versi !== DB.versi; _sebelum = { tanda: tanda, versi: DB.versi };
        function sisi() {
          var w = ctx.el.querySelector('[data-sisi]'), k = st.pilih, ids = k ? h.kab[k] || [] : [];
          if (k) {
            var info = Data.T().info, lb = LABEL.map(function (x) { return [x[1], ids.filter(function (id) { return ((info.get(id) || {}).label || []).indexOf(x[0]) > -1; }).length]; }).filter(function (x) { return x[1]; }), ke = urut.findIndex(function (x) { return x[0] === k; }) + 1;
            w.innerHTML = '<div class="pt-rinci"><button type="button" class="btn kecil" data-a="tutup">' + ikon('arrow-left', 'kecil') + 'Semua kota</button><h2>' + e(namaKab(k)) + '</h2><p class="redup">' + e(_peta.prov[k.slice(0, 2)]) + (ke ? ' · urutan ke-' + ke + ' dari ' + urut.length : '') + '</p><div class="pt-besar"><b class="angka">' + U.angka(ids.length) + '</b><span>jamaah' + (h.total ? '<br>' + persen(ids.length, h.total) + ' dari yang ada di peta' : '') + '</span></div>' +
              (lb.length ? '<div class="pt-label">' + lb.map(function (x) { return '<span>' + x[0] + ' <b class="angka">' + U.angka(x[1]) + '</b></span>'; }).join('') + '</div>' : '') + (ids.length ? '<div class="pt-orang">' + urutNama(ids).slice(0, 5).map(function (id) { return orang(id); }).join('') + '</div>' + (ids.length > 5 ? '<button type="button" class="btn lebar-penuh" data-a="semua">Lihat semua ' + U.angka(ids.length) + ' jamaah</button>' : '') : '<p class="redup">Belum ada jamaah yang domisilinya di sini.</p>') + '</div>';
            Foto.isi(w); return;
          }
          var pv = st.tab === 'prov', l = pv ? Object.keys(h.prov).map(function (p) { return [p, h.prov[p]]; }).sort(function (a, b) { return b[1] - a[1]; }) : urut, q = B.normTeks(st.q || ''), s = q ? l.filter(function (x) { return B.normTeks(pv ? _peta.prov[x[0]] : namaKab(x[0]) + ' ' + _peta.prov[x[0].slice(0, 2)]).indexOf(q) > -1; }) : l, maks = l.length ? l[0][1] : 1, n = st.n || 12;
          w.innerHTML = '<div class="pt-atas">' + Bar.html('peta-tab', 'seg', [['', 'Kota/Kabupaten'], ['prov', 'Provinsi']].map(function (x) { return '<button type="button" data-a="tab" data-v="' + x[0] + '" class="' + ((st.tab || '') === x[0] ? 'aktif' : '') + '">' + x[1] + '</button>'; }).join(''), { atr: 'role="group" aria-label="Urutan menurut"' }) + (l.length > 8 ? '<div class="cari"><span>' + ikon('search') + '</span><input type="search" data-f="q" placeholder="Cari ' + (pv ? 'provinsi' : 'kota') + '" aria-label="Cari wilayah" value="' + e(st.q || '') + '"></div>' : '') + '</div>' +
            (s.length ? '<ol class="pt-daftar">' + s.slice(0, n).map(function (x) { return '<li><button type="button" data-a="' + (pv ? 'prov' : 'kota') + '" data-v="' + x[0] + '"><span class="pt-nm"><b>' + e(pv ? _peta.prov[x[0]] : namaKab(x[0])) + '</b>' + (pv ? '' : '<small>' + e(_peta.prov[x[0].slice(0, 2)]) + '</small>') + '</span><span class="pt-n"><b class="angka">' + U.angka(x[1]) + '</b><small>' + persen(x[1], h.total) + '</small></span><i style="transform:scaleX(' + (x[1] / maks).toFixed(3) + ')"></i></button></li>'; }).join('') + '</ol>' + (s.length > n ? '<button type="button" class="btn lebar-penuh" data-a="lagi">Tampilkan lagi (' + (s.length - n) + ')</button>' : '') : U.kosong('map', q ? 'Tidak ditemukan' : 'Belum ada domisili yang dikenali', q ? 'Belum ada jamaah dari wilayah itu.' : 'Isi Kabupaten/Kota di data jamaah, lalu petanya terisi sendiri.'));
          var inp = w.querySelector('[data-f=q]'); if (inp) inp.addEventListener('input', MR.U.debounce(function () { st.q = inp.value; st.n = 12; var c = inp.selectionStart; sisi(); var i2 = ctx.el.querySelector('[data-sisi] [data-f=q]'); if (i2) { i2.focus({ preventScroll: true }); try { i2.setSelectionRange(c, c); } catch (x) { } } }, 140));
        }
        function pilihKota(k, terbang) { st.pilih = k; _atlas.pilih(k); if (terbang) _atlas.terbang(_atlas.kotakKab(k)); sisi(); if (k && W.innerWidth <= 1100) { var s = ctx.el.querySelector('[data-sisi]').getBoundingClientRect(); if (terbang) _atlas.akar.scrollIntoView({ block: 'nearest', behavior: MR.U.gerakDikurangi() ? 'auto' : 'smooth' }); else if (s.top > W.innerHeight - 120) W.scrollBy({ top: Math.min(s.top - W.innerHeight + 260, 260), behavior: MR.U.gerakDikurangi() ? 'auto' : 'smooth' }); } }
        function tandaiWilayah(v) { st.wilayah = v; ctx.el.querySelectorAll('[data-a=wilayah]').forEach(function (b) { b.classList.toggle('aktif', b.dataset.v === v); }); }
        _atlas.saatPilih = function (k) { pilihKota(k, false); }; _atlas.saatWilayah = tandaiWilayah;
        sisi();
        ctx.aksi({
          label: function (b) { st.label = b.dataset.v; st.n = 12; MR.Router.segarkanDiam(); },
          wilayah: function (b) { var w = WILAYAH.filter(function (x) { return x[0] === b.dataset.v; })[0]; tandaiWilayah(w[0]); _atlas.terbang(_atlas.kotakAwalan(w[2])); },
          belum: function () { modalBelum(h); }, wafat: function () { modalOrang('Jamaah yang telah wafat', U.angka(h.wafat.length) + ' jamaah, tidak ikut di peta', h.wafat); }, tutup: function () { pilihKota('', false); }, semua: function () { modalOrang(namaKab(st.pilih), U.angka((h.kab[st.pilih] || []).length) + ' jamaah', h.kab[st.pilih] || []); },
          tab: function (b) { st.tab = b.dataset.v; st.q = ''; st.n = 12; sisi(); }, lagi: function () { st.n = (st.n || 12) + 30; sisi(); },
          kota: function (b) { pilihKota(b.dataset.v, true); }, prov: function (b) { _atlas.terbang(_atlas.kotakProv(b.dataset.v)); if (W.innerWidth <= 1100) _atlas.akar.scrollIntoView({ block: 'nearest', behavior: MR.U.gerakDikurangi() ? 'auto' : 'smooth' }); }
        });
        ctx.nanti(function () {
          _atlas.ukur(); _atlas.pilih(st.pilih); _atlas.isi(jml, h.total, ambang, baru); if (kunjungan) _atlas.mulai();
          /* selama halaman ini terbuka data disinkronkan tiap ±20 detik walau layarnya didiamkan, mis. dipajang di TV kantor */
          clearInterval(_jam); _jam = setInterval(function () { var l = ctx.el.isConnected && ctx.el.querySelector('[data-live]'); if (!l) { if (!D.querySelector('[data-live]')) clearInterval(_jam); return; } l.innerHTML = htmlLive(); Data.Pengulang.aktifTerakhir = Date.now(); }, 5000);
        });
      });
    }
  });
  W.PetaSebaran = { siapkanIndeks: siapkanIndeks, cariKota: cariKota, tangga: tangga, kelas: kelas, hitung: function (l) { return hitung(_ix, l); }, atlas: function () { return _atlas; } };
})(window, document);
