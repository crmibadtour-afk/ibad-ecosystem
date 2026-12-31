/* =====================================================================
 * ui.js — komponen tampilan bersama: avatar, label, status, skor, formulir,
 * pilih berkas & kompres foto, unduh, menu tarik, pemilih jamaah, pratinjau berkas
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, e = function (s) { return MR.U.e(s); };
  var UI = {};

  UI.e = e;
  UI.tgl = function (iso, gaya) { return iso ? B.fmtTanggal(iso, gaya || 'pendek') : '—'; };
  UI.waktu = function (stempel) {
    if (!stempel) return '—';
    var s = String(stempel), hari = B.hariIni(), tg = s.slice(0, 10), jam = s.slice(11, 16);
    if (tg === hari) return 'Hari ini' + (jam ? ', ' + jam : '');
    if (tg === B.tambahHari(hari, -1)) return 'Kemarin' + (jam ? ', ' + jam : '');
    return B.fmtTanggal(tg, 'pendek') + (jam ? ', ' + jam : '');
  };
  UI.nilai = function (v, cadangan) { v = v == null ? '' : String(v).trim(); return v ? e(v) : '<span class="redup">' + (cadangan || '—') + '</span>'; };
  /* "KTP, KK, Paspor" → "KTP, KK, dan paspor" (singkatan tetap kapital) */
  UI.daftarTeks = function (a) {
    a = a.map(function (x, i) { return /^[A-Z]{2,4}$/.test(x) ? x : (i === 0 ? x.charAt(0).toLowerCase() + x.slice(1) : x.toLowerCase()); });
    return a.length > 1 ? a.slice(0, -1).join(', ') + ', dan ' + a[a.length - 1] : (a[0] || '');
  };
  /* alamat huruf kapital → huruf judul, RT/RW/angka romawi tetap kapital */
  UI.alamat = function (s) {
    return B.judul(s).replace(/\b(Rt|Rw|Ii|Iii|Iv|Vi|Vii|Viii|Ix|Xi|Xii|Dki|Diy|Ntb|Ntt)\b/g, function (m) { return m.toUpperCase(); });
  };
  UI.jk = function (j) { return j === 'L' ? 'Laki-laki' : j === 'P' ? 'Perempuan' : '—'; };
  UI.peran = function (p) { return { JAMAAH: 'Jamaah', 'TOUR LEADER': 'Tour Leader', MUTHAWWIF: 'Muthawwif', PEMBIMBING: 'Pembimbing', PETUGAS: 'Petugas' }[p] || p || 'Jamaah'; };
  UI.namaPeran = function (p) { return { OPERATIONAL: 'Operational', RM: 'Relationship Manager', DIREKTUR: 'Direktur', PANITIA: 'Panitia' }[p] || p; };

  /* v2.9.0: nama di layar. Alm./Almh. di depan nama jamaah yang wafat; kolom nama di database tidak berubah */
  UI.nm = B.namaTampil;
  UI.avatar = function (p, kelas) {
    p = p || {}; var f = p.fotoKecilId || p.fotoId || '';
    return '<span class="av ' + (kelas || '') + (p.wafat === 'WAFAT' ? ' alm' : '') + '"' + (f ? ' data-foto="' + e(f) + '"' : '') + '>' + e(B.inisial(p.nama || '?')) + '</span>';
  };
  UI.chip = function (label) {
    var k = { ALUMNI: '', TAKLIM: '', TABURAH: 'isi', DP: 'isi', AGEN: 'isi', MEMBERSHIP: 'shahib', TRAVELPRENEUR: 'shahib' }[label];
    return '<span class="chip ' + (k || '') + '">' + e(label) + '</span>';
  };
  UI.chips = function (labels) { return (labels || []).map(UI.chip).join(''); };
  /* unduh tabel sebagai Excel: kolom = [[judul, lebar, jenis]] */
  UI.excel = function (namaBerkas, sheet, judul, kolom, baris) {
    UI.unduh(XlsxTulis.buat({ sheet: sheet, judul: [judul, 'IBAD TOUR · ' + B.fmtTanggal(B.hariIni())], kolom: kolom.map(function (k) { return { judul: k[0], lebar: k[1] || 16, jenis: k[2] || 'teks' }; }), baris: baris }), namaBerkas + ' ' + B.hariIni() + '.xlsx');
  };
  UI.rupiah = function (n) { n = Math.round(+n || 0); return 'Rp' + n.toLocaleString('id-ID'); };
  UI.jenisAnggota = function (j) { return j === 'TRAVELPRENEUR' ? 'Shahib Travelpreneur' : j === 'MEMBERSHIP' ? 'Shahib Membership' : j || '—'; };
  UI.angka = function (n) { return (+n || 0).toLocaleString('id-ID'); };
  UI.status = function (st) {
    var k = { LENGKAP: 'lengkap', PERLU_DICEK: 'cek', KURANG: 'kurang' }[st] || 'kurang';
    return '<span class="status ' + k + '">' + e(B.NAMA_STATUS[st] || 'Kurang') + '</span>';
  };
  UI.skor = function (n) {
    n = Math.max(0, Math.min(100, +n || 0)); var kel = n >= 80 ? 'tinggi' : n >= 50 ? 'sedang' : 'rendah', k = 2 * Math.PI * 17;
    return '<span class="skor ' + kel + '" title="Kelengkapan ' + n + ' dari 100"><svg viewBox="0 0 42 42"><circle class="jalur" cx="21" cy="21" r="17"/><circle class="busur" cx="21" cy="21" r="17" stroke-dasharray="' + k.toFixed(2) + '" stroke-dashoffset="' + (k * (1 - n / 100)).toFixed(2) + '"/></svg><b>' + n + '</b></span>';
  };
  UI.bilah = function (persen, kelas) { var p = Math.max(0, Math.min(100, +persen || 0)); return '<div class="bilah ' + (kelas || '') + '"><i style="transform:scaleX(' + (p / 100).toFixed(3) + ')"></i></div>'; };
  UI.kosong = function (ikonNama, judul, sub, aksi) {
    return '<div class="kosong">' + ((W.Hiasan && Hiasan.kosong(ikonNama)) || '<span class="bulat-ikon">' + ikon(ikonNama || 'info') + '</span>') + '<b>' + e(judul) + '</b>' + (sub ? '<p>' + e(sub) + '</p>' : '') + (aksi || '') + '</div>';
  };

  /* ---------- WhatsApp ---------- */
  UI.waUrl = function (hp, pesan) { var n = B.hp62(hp); return n ? 'https://wa.me/' + n + (pesan ? '?text=' + encodeURIComponent(pesan) : '') : ''; };
  UI.pesanSapa = function (p, isi) {
    if (p.wafat) return 'Assalamu\'alaikum warahmatullahi wabarakatuh.\n\n' + (isi || '');          /* yang membaca keluarganya */
    var t = Data.pengaturan('sapaanWa') || "Assalamu'alaikum warahmatullahi wabarakatuh, {sapaan} {nama}.\n\n";
    return B.isiTemplate(t, { sapaan: B.sapaan(p), nama: B.judul(p.nama || '') }) + (isi || '');
  };
  UI.bukaWa = function (p, pesan) {
    var u = UI.waUrl(p && p.hp, pesan);
    if (!u) { MR.UI.toast('Nomor HP belum ada atau tidak sah.', 'warn'); return false; }
    W.open(u, '_blank', 'noopener'); return true;
  };

  /* ---------- formulir ----------
   * def: { k, label, jenis: teks|angka|tanggal|pilih|area|email|hp|sandi|cek, opsi:[...]|[[nilai,label]], lebar: 'l2'|'l3'|'l4', wajib, bantu, ph, nilai, mati } */
  UI.form = function (defs, data) {
    data = data || {};
    var lipat = false, tutupLipat = function () { var x = lipat ? '</div></details>' : ''; lipat = false; return x; };
    return '<form class="form" novalidate autocomplete="off">' + defs.map(function (d) {
      /* bagian ber-lipat: tertutup sampai diklik (mis. Paspor bagi yang belum berangkat) */
      if (d.bagian && d.lipat) { var x = tutupLipat(); lipat = true; return x + '<details class="form-lipat"' + (d.buka ? ' open' : '') + '><summary class="form-bagian">' + (d.ikon ? ikon(d.ikon, 'kecil') : '') + '<span>' + e(d.bagian) + '</span><small>' + e(d.lipat) + '</small>' + ikon('chevron-down', 'kecil') + '</summary><div class="form-dalam">'; }
      if (d.bagian) return tutupLipat() + '<div class="form-bagian">' + (d.ikon ? ikon(d.ikon, 'kecil') : '') + e(d.bagian) + '</div>';
      var v = data[d.k] != null ? data[d.k] : (d.nilai != null ? d.nilai : ''), id = 'f-' + d.k + '-' + Math.random().toString(36).slice(2, 6), inp;
      if (d.jenis === 'html') return '<div class="fld ' + (d.lebar || '') + '" data-k="' + d.k + '"><span class="label-fld">' + e(d.label) + '</span>' + (d.html || '') + (d.bantu ? '<span class="bantu">' + e(d.bantu) + '</span>' : '') + '<span class="galat"></span></div>';
      var atr = ' id="' + id + '" name="' + d.k + '"' + (d.mati ? ' disabled' : '') + (d.ph ? ' placeholder="' + e(d.ph) + '"' : '') + (d.maks ? ' maxlength="' + d.maks + '"' : '') + (d.saran ? ' list="' + id + '-saran"' : '');
      if (d.jenis === 'pilih') {
        inp = '<select class="inp"' + atr + '>' + (d.kosong !== false ? '<option value="">' + e(d.kosong || '— Pilih —') + '</option>' : '') + (d.opsi || []).map(function (o) {
          var nv = Array.isArray(o) ? o[0] : o, lb = Array.isArray(o) ? o[1] : o;
          return '<option value="' + e(nv) + '"' + (String(nv) === String(v) ? ' selected' : '') + '>' + e(lb) + '</option>';
        }).join('') + (v && !(d.opsi || []).some(function (o) { return String(Array.isArray(o) ? o[0] : o) === String(v); }) ? '<option value="' + e(v) + '" selected>' + e(v) + '</option>' : '') + '</select>';
      } else if (d.jenis === 'area') inp = '<textarea class="inp"' + atr + ' rows="' + (d.baris || 3) + '">' + e(v) + '</textarea>';
      else if (d.jenis === 'cek') inp = '<div class="cek-pil">' + (d.opsi || []).map(function (o) {
        var nv = Array.isArray(o) ? o[0] : o, lb = Array.isArray(o) ? o[1] : o, on = String(v).split(',').indexOf(nv) > -1;
        return '<label><input type="checkbox" name="' + d.k + '" value="' + e(nv) + '"' + (on ? ' checked' : '') + (d.mati ? ' disabled' : '') + '>' + e(lb) + '</label>';
      }).join('') + '</div>';
      else if (d.jenis === 'saklar') inp = '<label class="baris"><span class="saklar"><input type="checkbox"' + atr + (v === 'YA' || v === true ? ' checked' : '') + '><i></i></span><span>' + e(d.teks || '') + '</span></label>';
      else {
        var tipe = { tanggal: 'date', email: 'email', angka: 'number', sandi: 'password', hp: 'tel' }[d.jenis] || 'text';
        var mode = d.jenis === 'nik' ? ' inputmode="numeric" maxlength="16"' : d.jenis === 'hp' ? ' inputmode="tel"' : '';
        inp = '<input class="inp" type="' + tipe + '"' + atr + mode + ' value="' + e(v) + '"' + (d.jenis === 'sandi' ? ' autocomplete="new-password"' : '') + (d.jenis === 'tanggal' ? ' max="2099-12-31"' : '') + '>' +   /* max: tahun berhenti di 4 angka */
          (d.saran && d.saran.length ? '<datalist id="' + id + '-saran">' + d.saran.map(function (x) { return '<option value="' + e(x) + '">'; }).join('') + '</datalist>' : '');
      }
      return '<div class="fld ' + (d.lebar || '') + '" data-k="' + d.k + '"><label for="' + id + '">' + e(d.label) + (d.wajib ? ' <span class="wajib">*</span>' : '') + '</label>' + inp +
        (d.bantu ? '<span class="bantu">' + e(d.bantu) + '</span>' : '') + '<span class="galat"></span></div>';
    }).join('') + tutupLipat() + '</form>';
  };
  /* isian yang salah di bagian terlipat: bagiannya dibuka dulu */
  var tandaiAsli = MR.UI.tandaiGalat;
  MR.UI.tandaiGalat = function (form, fields) {
    Object.keys(fields || {}).forEach(function (k) { var f = form.querySelector('.fld[data-k="' + k + '"]'), d = f && f.closest('details'); if (d) d.open = true; });
    return tandaiAsli(form, fields);
  };
  UI.bacaForm = function (form) {
    var o = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || el.disabled) return;
      if (el.type === 'checkbox') {
        if (el.closest('.saklar')) o[el.name] = el.checked ? 'YA' : 'TIDAK';
        else { var a = o[el.name] ? o[el.name].split(',').filter(Boolean) : []; if (el.checked) a.push(el.value); o[el.name] = a.join(','); }
      } else o[el.name] = el.value.trim();
    });
    return o;
  };

  /* ---------- berkas ---------- */
  UI.pilihBerkas = function (o) {
    o = o || {};
    return new Promise(function (ok) {
      var i = D.createElement('input'); i.type = 'file'; i.accept = o.accept || 'image/jpeg,image/png,application/pdf';
      if (o.kamera) i.setAttribute('capture', 'environment');
      i.style.display = 'none'; D.body.appendChild(i);
      i.onchange = function () { var f = i.files && i.files[0]; i.remove(); ok(f || null); };
      /* bila dibatalkan, janji dibiarkan menggantung (tidak ada aksi); elemen lama dibersihkan saat memilih berikutnya */
      D.querySelectorAll('input[data-pilih-berkas]').forEach(function (x) { x.remove(); });
      i.setAttribute('data-pilih-berkas', '1');
      i.click();
    });
  };
  UI.base64 = function (blob) {
    return new Promise(function (ok, gagal) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(',')[1]); }; r.onerror = function () { gagal(r.error); }; r.readAsDataURL(blob); });
  };
  function kanvas(img, maks, kotak) {
    var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height, c = D.createElement('canvas'), x = 0, y = 0, sw = w, sh = h;
    if (kotak) { var m = Math.min(w, h); x = (w - m) / 2; y = (h - m) / 2; sw = sh = m; c.width = c.height = maks; }
    else { var s = Math.min(1, maks / Math.max(w, h)); c.width = Math.round(w * s); c.height = Math.round(h * s); }
    var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, x, y, sw, sh, 0, 0, c.width, c.height);
    return c;
  }
  /* foto dikompres di perangkat sebelum diunggah (maks. 1600 px) + versi kecil 256 px untuk avatar */
  UI.siapkanBerkas = function (file, o) {
    o = o || {};
    if (!file) return Promise.reject(new Error('Berkas belum dipilih.'));
    var boleh = ['image/jpeg', 'image/png', 'application/pdf'];
    if (boleh.indexOf(file.type) < 0 && !/\.(jpe?g|png|pdf|heic)$/i.test(file.name)) return Promise.reject(new Error('Format berkas harus JPG, PNG, atau PDF.'));
    if (file.type === 'application/pdf') {
      if (file.size > 10 * 1024 * 1024) return Promise.reject(new Error('Ukuran PDF melebihi 10 MB.'));
      return UI.base64(file).then(function (d) { return { data: d, mime: 'application/pdf', nama: file.name, ukuran: file.size }; });
    }
    return new Promise(function (ok, gagal) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        try {
          var besar = kanvas(img, o.maks || 1600).toDataURL('image/jpeg', 0.85).split(',')[1];
          var kecil = o.kecil ? kanvas(img, 256, true).toDataURL('image/jpeg', 0.82).split(',')[1] : '';
          URL.revokeObjectURL(url);
          if (besar.length * 0.75 > 10 * 1024 * 1024) return gagal(new Error('Ukuran gambar melebihi 10 MB.'));
          ok({ data: besar, mime: 'image/jpeg', nama: file.name.replace(/\.[a-z0-9]+$/i, '') + '.jpg', kecil: kecil, ukuran: Math.round(besar.length * 0.75) });
        } catch (er) { gagal(er); }
      };
      img.onerror = function () { URL.revokeObjectURL(url); gagal(new Error('Gambar tidak dapat dibaca. Gunakan JPG atau PNG.')); };
      img.src = url;
    });
  };
  UI.blobDari = function (b64, mime) {
    var bin = atob(b64), n = bin.length, u = new Uint8Array(n);
    for (var i = 0; i < n; i++) u[i] = bin.charCodeAt(i);
    return new Blob([u], { type: mime || 'application/octet-stream' });
  };
  UI.unduh = function (blobAtauB64, nama, mime) {
    var blob = typeof blobAtauB64 === 'string' ? UI.blobDari(blobAtauB64, mime) : blobAtauB64;
    var u = URL.createObjectURL(blob), a = D.createElement('a');
    a.href = u; a.download = nama || 'berkas'; D.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(u); }, 30000);
  };
  /* memuat SheetJS hanya saat dibutuhkan (impor & manifest) */
  var _xlsx = null;
  UI.muatXlsx = function () {
    if (W.XLSX) return Promise.resolve(W.XLSX);
    if (_xlsx) return _xlsx;
    _xlsx = new Promise(function (ok, gagal) {
      var s = D.createElement('script'); s.src = 'js/vendor/xlsx.full.min.js'; s.async = true;
      s.onload = function () { ok(W.XLSX); }; s.onerror = function () { _xlsx = null; gagal(new Error('Pustaka Excel gagal dimuat. Periksa koneksi.')); };
      D.head.appendChild(s);
    });
    return _xlsx;
  };

  /* ---------- menu tarik (⋯) ---------- */
  UI.menuTarik = function (jangkar, items) {
    D.querySelectorAll('.menu-tarik').forEach(function (m) { m.remove(); });
    var m = D.createElement('div'); m.className = 'menu-tarik'; m.setAttribute('role', 'menu');
    m.innerHTML = items.map(function (it, i) {
      if (it === '-') return '<hr>';
      if (it.html) return '<div data-html="' + i + '">' + it.html + '</div>';
      return '<button type="button" role="menuitem" data-i="' + i + '"' + (it.mati ? ' disabled' : '') + (it.bahaya ? ' class="bahaya"' : '') + '>' + (it.ikon ? ikon(it.ikon) : '') + '<span>' + e(it.label) + '</span></button>';
    }).join('');
    D.body.appendChild(m);
    var r = jangkar.getBoundingClientRect(), lebar = m.offsetWidth, tinggi = m.offsetHeight;
    var kiri = Math.min(W.innerWidth - lebar - 8, Math.max(8, r.right - lebar)), atas = r.bottom + 6;
    if (atas + tinggi > W.innerHeight - 8) atas = Math.max(8, r.top - tinggi - 6);
    m.style.left = kiri + 'px'; m.style.top = atas + 'px';
    function tutup() { m.remove(); D.removeEventListener('pointerdown', luar, true); W.removeEventListener('resize', tutup); }
    function luar(ev) { if (!m.contains(ev.target)) tutup(); }
    setTimeout(function () { D.addEventListener('pointerdown', luar, true); W.addEventListener('resize', tutup); }, 0);
    m.addEventListener('click', function (ev) {
      var h = ev.target.closest('[data-html]'); if (h) { var ih = items[+h.dataset.html]; if (ih && ih.klik && ih.klik(ev, tutup) === true) tutup(); return; }
      var b = ev.target.closest('button[data-i]'); if (!b) return; tutup(); var it = items[+b.dataset.i]; if (it && it.fn) it.fn();
    });
    var pertama = m.querySelector('button:not([disabled])'); if (pertama) pertama.focus();
    m.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') { tutup(); jangkar.focus(); } });
  };

  /* ---------- pemilih jamaah (cari dari replika) ---------- */
  UI.pilihProfil = function (o) {
    o = o || {};
    return new Promise(function (selesai) {
      var dipilih = {}, hasil = [];
      var m = MR.UI.modal({ judul: o.judul || 'Pilih jamaah', sub: o.sub || 'Cari dengan nama, NIK, nomor paspor, atau HP.', lebar: !!o.multi,
        isi: '<div class="cari"><span>' + ikon('search') + '</span><input type="search" placeholder="Ketik minimal 2 huruf…" data-cari></div><div class="palet-hasil" data-hasil></div>',
        kaki: (o.baru ? '<button type="button" class="btn" data-baru>' + ikon('user-plus') + 'Profil baru</button><span class="tumbuh"></span>' : '') +
          '<button type="button" class="btn" data-tutup>Batal</button>' + (o.multi ? '<button type="button" class="btn primer" data-ok>Tambahkan <span data-n>0</span></button>' : ''),
        saatTutup: function (v) { selesai(v || null); } });
      var inp = m.el.querySelector('[data-cari]'), wadah = m.el.querySelector('[data-hasil]');
      function gambar() {
        var q = B.normTeks(inp.value), t = Data.T(), out = [];
        if (q.length >= 2 || o.awal) {
          DB.t.Profil.forEach(function (p) {
            if (out.length >= 40 || p.arsip === 'YA') return;
            if ((o.kecuali && o.kecuali.indexOf(p.id) > -1) || (o.saring && !o.saring(p))) return;
            var inf = t.info.get(p.id);
            if (q && (!inf || inf.cari.indexOf(q.replace(/\s+/g, ' ')) < 0)) return;
            out.push(p);
          });
        }
        hasil = out;
        wadah.innerHTML = out.length ? out.map(function (p, i) {
          var inf = t.info.get(p.id) || {};
          return '<button type="button" class="orang-mini' + (i === 0 ? ' fokus' : '') + '" data-id="' + e(p.id) + '">' + UI.avatar(p, 'kecil') +
            '<span class="tumbuh"><b>' + e(UI.nm(p)) + '</b><small>' + e(p.id) + (p.tglLahir ? ' · ' + UI.tgl(p.tglLahir) : '') + (inf.terakhir ? ' · ' + e(inf.terakhir.g.nama || '') : '') + '</small></span>' + (W.Wafat ? Wafat.chip(p) : '') +
            (o.multi ? '<span class="saklar"><input type="checkbox" tabindex="-1"' + (dipilih[p.id] ? ' checked' : '') + '><i></i></span>' : ikon('chevron-right')) + '</button>';
        }).join('') : (q.length >= 2 ? UI.kosong('search', 'Tidak ditemukan', o.baru ? 'Periksa ejaan, atau buat profil baru.' : 'Periksa ejaannya.') : '');
        Foto.isi(wadah);
      }
      inp.addEventListener('input', MR.U.debounce(gambar, 90));
      inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); var b = wadah.querySelector('.orang-mini'); if (b) b.click(); } });
      wadah.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-id]'); if (!b) return;
        if (!o.multi) { m.tutup(DB.t.Profil.get(b.dataset.id)); return; }
        dipilih[b.dataset.id] = !dipilih[b.dataset.id]; if (!dipilih[b.dataset.id]) delete dipilih[b.dataset.id];
        b.querySelector('input').checked = !!dipilih[b.dataset.id];
        m.el.querySelector('[data-n]').textContent = Object.keys(dipilih).length;
      });
      var ok = m.el.querySelector('[data-ok]'); if (ok) ok.onclick = function () { m.tutup(Object.keys(dipilih).map(function (id) { return DB.t.Profil.get(id); })); };
      var bb = m.el.querySelector('[data-baru]'); if (bb) bb.onclick = function () { m.tutup({ baru: true, nama: inp.value }); };
      if (o.awal) gambar();
      setTimeout(function () { inp.focus(); }, 80);
    });
  };

  /* ---------- pratinjau berkas tanpa unduh ---------- */
  UI.lihatBerkas = function (b) {
    var m = MR.UI.modal({ judul: b.nama, sub: b.sub || ((B.BERKAS_PROFIL[b.jenis] || B.BERKAS_GRUP[b.jenis] || b.jenis) + ' · versi ' + (b.versi || 1) + ' · ' + UI.waktu(b.dibuat)), lebar: true,
      isi: '<div data-wadah style="min-height:240px;display:grid;place-items:center">' + MR.htmlPemuat('Memuat berkas…') + '</div>',
      kaki: '<button type="button" class="btn" data-tutup>Tutup</button><button type="button" class="btn primer" data-unduh disabled>' + ikon('download') + 'Unduh</button>' });
    var wadah = m.el.querySelector('[data-wadah]'), data = null;
    (b.ambil ? b.ambil() : API.panggil('berkas.ambil', { id: b.id })).then(function (d) {
      data = d; if (!m.el.isConnected) return;
      var blob = UI.blobDari(d.data, d.mime), u = URL.createObjectURL(blob);
      m.el.querySelector('[data-unduh]').disabled = false;
      if (/^image\//.test(d.mime)) wadah.innerHTML = '<img alt="" src="' + u + '" style="max-width:100%;max-height:72vh;border-radius:12px">';
      else if (navigator.pdfViewerEnabled !== false && W.innerWidth > 760) wadah.innerHTML = '<iframe class="pdf-bingkai" title="Pratinjau" src="' + u + '"></iframe>';
      else wadah.innerHTML = UI.kosong('file-text', 'Pratinjau PDF tidak didukung di perangkat ini', 'Buka PDF di tab baru atau unduh.', '<a class="btn primer" target="_blank" rel="noopener" href="' + u + '">' + ikon('external-link') + 'Buka PDF</a>');
    }).catch(function (er) { wadah.innerHTML = UI.kosong('triangle-alert', 'Berkas gagal dimuat', er.message); });
    m.el.querySelector('[data-unduh]').onclick = function () { if (!data) return; if (!b.ambil) API.panggil('berkas.ambil', { id: b.id, unduh: true }, { diam: true }).catch(function () { }); UI.unduh(data.data, data.nama, data.mime); };
  };

  /* ---------- pratinjau PDF dokumen (Lembar Profil) ---------- */
  UI.tampilPdf = function (o) {
    var blob = UI.blobDari(o.data, 'application/pdf'), u = URL.createObjectURL(blob), dalam = navigator.pdfViewerEnabled !== false && W.innerWidth > 760;
    var m = MR.UI.modal({ judul: o.judul || 'Pratinjau PDF', sub: o.sub || '', lebar: true,
      isi: dalam ? '<iframe class="pdf-bingkai" title="Pratinjau PDF" src="' + u + '"></iframe>' :
        '<div class="tumpuk-12" style="text-align:center;padding:18px 4px">' + (o.ringkas || '') + '<p class="redup">Perangkat ini tidak menampilkan PDF di dalam halaman. Buka di tab baru untuk melihat atau mencetak.</p><a class="btn primer" target="_blank" rel="noopener" href="' + u + '">' + ikon('external-link') + 'Buka PDF</a></div>',
      kaki: '<button type="button" class="btn" data-tutup>Tutup</button>' + (dalam ? '<button type="button" class="btn" data-cetak>' + ikon('printer') + 'Cetak</button>' : '') + '<button type="button" class="btn primer" data-unduh>' + ikon('download') + 'Unduh</button>',
      saatTutup: function () { setTimeout(function () { URL.revokeObjectURL(u); }, 60000); } });
    m.el.querySelector('[data-unduh]').onclick = function () { UI.unduh(blob, o.nama || 'dokumen.pdf'); };
    var c = m.el.querySelector('[data-cetak]');
    if (c) c.onclick = function () { var f = m.el.querySelector('iframe'); try { f.contentWindow.focus(); f.contentWindow.print(); } catch (er) { W.open(u, '_blank'); } };
    return m;
  };

  /* tutup panel bawah HP saat pindah halaman */
  UI.lengket = function (html) {
    var ada = D.querySelector('.lengket-bawah'); if (ada) ada.remove();
    D.body.classList.toggle('ada-lengket', !!html);
    if (!html) return null;
    var el = D.createElement('div'); el.className = 'lengket-bawah'; el.innerHTML = html; D.body.appendChild(el); return el;
  };

  /* lapisan kemajuan untuk proses massal: atur(n, total) memperbarui bilah */
  UI.progres = function (judul) {
    var el = D.createElement('div'); el.className = 'proses-lapis';
    el.innerHTML = '<div class="proses-kartu progres-kartu" role="status" aria-live="polite"><b class="progres-judul"></b><div class="bilah"><i></i></div><div class="baris renggang teks-kecil"><span class="redup" data-teks>Menyiapkan…</span><span class="angka" data-persen>0%</span></div><p class="redup teks-kecil">Jangan tutup halaman ini sampai selesai.</p></div>';
    el.querySelector('.progres-judul').textContent = judul;
    D.body.appendChild(el);
    var bar = el.querySelector('.bilah i');
    return {
      atur: function (n, total, teks) { var p = total ? Math.round(n / total * 100) : 0; bar.style.transform = 'scaleX(' + (p / 100) + ')'; el.querySelector('[data-persen]').textContent = p + '%'; el.querySelector('[data-teks]').textContent = teks || (n + ' dari ' + total); },
      tutup: function () { el.style.transition = 'opacity .25s'; el.style.opacity = 0; setTimeout(function () { el.remove(); }, 260); }
    };
  };
  /* tandai berkas "ada" tanpa unggahan (catatan opsional) atau batalkan tandanya */
  UI.tandaBerkas = function (o) {
    var dasar = { pemilik: o.pemilik, pemilikId: o.pemilikId, jenis: o.jenis };
    if (o.ada === false) {
      return MR.UI.konfirmasi({ judul: 'Batalkan tanda ' + o.label + '?', pesan: o.label + ' tidak lagi dihitung ada, kecuali sudah ada berkas yang diunggah.', ok: 'Batalkan tanda', bahaya: true })
        .then(function (ya) { if (!ya) return null; return MR.UI.kerja(null, function () { return T('berkas.tandai', Object.assign({ ada: false }, dasar)); }).then(function (r) { MR.UI.toast('Tanda ' + o.label + ' dibatalkan.', 'ok'); return r; }); })
        .catch(function () { return null; });
    }
    return new Promise(function (selesai) {
      var m = MR.UI.modal({ judul: 'Tandai ' + o.label + ' sudah ada', sub: 'Dihitung lengkap walau berkasnya tidak diunggah. Tanda bisa dibatalkan kapan saja.', sempit: true,
        isi: UI.form([{ k: 'catatan', label: 'Catatan (opsional)', jenis: 'area', baris: 3, maks: 300, ph: 'Mis. asli disimpan di kantor, salinan dikirim lewat email', nilai: (o.tanda || {}).c || '' }]),
        kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>' + ikon('check') + (o.tanda ? 'Simpan catatan' : 'Tandai ada') + '</button>',
        saatTutup: function (v) { selesai(v && v !== true ? v : null); } });
      m.el.querySelector('[data-ok]').onclick = function () {
        var c = m.el.querySelector('[name=catatan]').value.trim();
        MR.UI.kerja(this, function () { return T('berkas.tandai', Object.assign({ ada: true, catatan: c }, dasar)); })
          .then(function (r) { MR.UI.toast(o.label + ' ditandai ada.', 'ok'); m.tutup(r); }).catch(function () { });
      };
    });
  };
  UI.htmlTanda = function (t) {
    if (!t) return '';
    return '<span class="catatan-tanda">' + ikon('sticky-note', 'kecil') + '<span>Ditandai ada tanpa berkas' + (t.c ? ': ' + e(t.c) : '') + '<small> · ' + e(t.u || '') + (t.w ? ', ' + e(UI.waktu(new Date(+t.w + 7 * 3600e3).toISOString().replace('T', ' ').slice(0, 16))) : '') + '</small></span></span>';
  };
  /* transisi tata letak halus (View Transitions). kelas = penanda di <html> selama transisi
     agar hanya elemen terkait yang diberi view-transition-name. Tanpa dukungan → langsung. */
  UI.transisi = function (fn, kelas) {
    var html = D.documentElement, boleh = D.startViewTransition && !D.hidden && html.dataset.animasi !== 'mati' && !(W.matchMedia && W.matchMedia('(prefers-reduced-motion: reduce)').matches);
    if (!boleh) { fn(); return; }
    if (kelas) html.classList.add(kelas);
    var vt = D.startViewTransition(function () { fn(); return new Promise(function (r) { setTimeout(r, 0); }); });
    var akhir = function () { if (kelas) html.classList.remove(kelas); };
    vt.finished.then(akhir, akhir);
  };
  /* tombol tambah melayang (HP). Dipasang di body agar tidak terpengaruh animasi halaman. */
  UI.fab = function (label, fn) {
    var ada = D.querySelector('body > .fab'); if (ada) ada.remove();
    if (!label) return null;
    var b = D.createElement('button'); b.type = 'button'; b.className = 'fab'; b.setAttribute('aria-label', label); b.innerHTML = ikon('plus'); b.onclick = fn;
    D.body.appendChild(b); return b;
  };
  W.UIX = UI;
})(window, document);
