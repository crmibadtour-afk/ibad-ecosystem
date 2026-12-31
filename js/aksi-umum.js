/* =====================================================================
 * aksi-umum.js — formulir profil & grup, pesan WhatsApp, dokumen PDF
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;

  /* ---------------- Formulir profil ---------------- */
  var FormProfil = {
    defs: function (p) {
      var pil = Data.pengaturanJson('pilihan', {}) || {};
      var staf = Array.from(DB.t.Pengguna.values()).filter(function (u) { return u.aktif === 'YA' && u.peran !== 'PANITIA'; }).map(function (u) { return [u.username, u.nama + ' (' + U.namaPeran(u.peran) + ')']; });
      return [
        { bagian: 'Identitas', ikon: 'user' },
        { k: 'nama', label: 'Nama lengkap (sesuai paspor)', wajib: true, lebar: 'l4' },
        { k: 'jk', label: 'Jenis kelamin', jenis: 'pilih', opsi: [['L', 'Laki-laki'], ['P', 'Perempuan']], lebar: 'l2' },
        { k: 'nik', label: 'NIK', jenis: 'nik', ph: '16 angka', lebar: 'l3' },
        { k: 'namaAyah', label: 'Nama ayah', lebar: 'l3' },
        { k: 'tempatLahir', label: 'Tempat lahir', lebar: 'l2' },
        { k: 'tglLahir', label: 'Tanggal lahir', jenis: 'tanggal', lebar: 'l2' },
        { k: 'kewarganegaraan', label: 'Kewarganegaraan', jenis: 'pilih', opsi: pil.kewarganegaraan || ['Indonesia'], kosong: false, lebar: 'l2' },
        { bagian: 'Kontak & alamat', ikon: 'map-pin' },
        { k: 'hp', label: 'Nomor HP / WhatsApp', jenis: 'hp', ph: '0812 3456 7890', lebar: 'l3' },
        { k: 'email', label: 'Email', jenis: 'email', lebar: 'l3' },
        { k: 'alamat', label: 'Alamat lengkap', jenis: 'area', baris: 2 },
        { k: 'kabupaten', label: 'Kabupaten/Kota', lebar: 'l3', bantu: 'Kosongkan untuk diisi otomatis dari alamat/NIK.' },
        { k: 'provinsi', label: 'Provinsi', lebar: 'l3' },
        { bagian: 'Paspor', ikon: 'plane', lipat: 'Isi bila sudah punya', buka: !!(p && (p.paspor || (Data.T().pesertaProfil.get(p.id) || []).length)) },
        { k: 'paspor', label: 'Nomor paspor', lebar: 'l3', ph: 'Mis. X5842387' },
        { k: 'pasporKota', label: 'Kota terbit', lebar: 'l3' },
        { k: 'pasporTerbit', label: 'Tanggal terbit', jenis: 'tanggal', lebar: 'l3' },
        { k: 'pasporHabis', label: 'Berlaku hingga', jenis: 'tanggal', lebar: 'l3' },
        { bagian: 'Data lain', ikon: 'list' },
        { k: 'statusNikah', label: 'Status nikah', jenis: 'pilih', opsi: pil.statusNikah || [], lebar: 'l2' },
        { k: 'pendidikan', label: 'Pendidikan', jenis: 'pilih', opsi: pil.pendidikan || [], lebar: 'l2' },
        { k: 'pekerjaan', label: 'Pekerjaan', lebar: 'l2' },
        { k: 'bpjs', label: 'Nomor BPJS', lebar: 'l3' },
        { bagian: 'Label & keterkaitan', ikon: 'badge-check' },
        { k: 'label', label: 'Label (diisi manual)', jenis: 'cek', opsi: [['TABURAH', 'Taburah'], ['DP', 'DP'], ['AGEN', 'Agen']], bantu: 'ALUMNI dihitung otomatis dari riwayat keberangkatan.' },
        { k: 'anggotaMajelis', label: 'Majelis Taklim', jenis: 'saklar', teks: 'Terdaftar di Majelis Taklim Ibadurrahman', lebar: 'l3' },
        { k: 'pj', label: 'Penanggung jawab', jenis: 'pilih', opsi: staf, lebar: 'l3' },
        { k: 'diajakOleh', label: 'Diajak oleh', jenis: 'teks', ph: 'ID profil, mis. JMH-0012', lebar: 'l3', bantu: 'Ketuk "Cari" untuk memilih dari database.' },
        { k: 'optOut', label: 'Pesan WhatsApp otomatis', jenis: 'saklar', teks: 'Jangan kirim pesan otomatis', lebar: 'l3', bantu: 'Untuk yang tidak bersedia menerima ucapan otomatis.' },
        { k: 'catatan', label: 'Catatan', jenis: 'area', baris: 2 }
      ];
    },
    buka: function (p, awal) {
      if (!Sesi.op()) { MR.UI.toast('Hanya Operational yang dapat mengubah data.', 'warn'); return Promise.resolve(null); }
      var baru = !p, data = Object.assign({}, p || {}, awal || {});
      return new Promise(function (selesai) {
        var m = MR.UI.laci({ judul: baru ? 'Jamaah baru' : 'Ubah data jamaah', sub: baru ? 'Satu orang cukup punya satu profil. Sistem memeriksa NIK dan paspor ganda.' : e(p.id) + ' · ' + e(U.nm(p)), lebar: true,
          isi: U.form(FormProfil.defs(p), data),
          kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-simpan>' + ikon('save') + 'Simpan</button>',
          saatTutup: function (v) { selesai(v || null); } });
        var f = m.el.querySelector('form');
        /* tombol cari untuk "Diajak oleh" */
        var fa = f.querySelector('[data-k="diajakOleh"]');
        if (fa) {
          var btn = D.createElement('button'); btn.type = 'button'; btn.className = 'btn kecil'; btn.style.marginTop = '6px'; btn.innerHTML = ikon('search', 'kecil') + 'Cari';
          var info = D.createElement('span'); info.className = 'bantu';
          function tulisInfo() { var x = DB.t.Profil.get(f.diajakOleh.value.trim()); info.textContent = x ? U.nm(x) : (f.diajakOleh.value.trim() ? 'ID tidak ditemukan' : ''); }
          btn.onclick = function () { U.pilihProfil({ judul: 'Diajak oleh', kecuali: p ? [p.id] : [] }).then(function (x) { if (x && !x.baru) { f.diajakOleh.value = x.id; tulisInfo(); } }); };
          f.diajakOleh.addEventListener('input', tulisInfo); fa.appendChild(btn); fa.appendChild(info); tulisInfo();
        }
        /* NIK → saran JK & tanggal lahir saat masih kosong */
        f.nik.addEventListener('change', function () {
          var inf = B.nikInfo(f.nik.value); if (!inf || !inf.sah) return;
          if (!f.jk.value) f.jk.value = inf.jk;
          if (!f.tglLahir.value) { var y = B.parseTanggal(inf.dd + '/' + inf.mm + '/' + inf.yy); if (y) f.tglLahir.value = y; }
        });
        m.el.querySelector('[data-simpan]').onclick = function () {
          var d = U.bacaForm(f);
          d.anggotaMajelis = d.anggotaMajelis === 'YA' ? 'YA' : ''; d.optOut = d.optOut === 'YA' ? 'YA' : '';
          if (!baru) d.id = p.id;
          /* pemeriksaan cepat di perangkat (server tetap memeriksa ulang) */
          var uji = Object.assign({}, d, { nik: B.normNik(d.nik), paspor: B.normPaspor(d.paspor) }), v = B.validasiProfil(uji);
          var gal = Object.assign({}, v.galat);
          DB.t.Profil.forEach(function (x) {
            if (baru || x.id !== p.id) {
              if (uji.nik && x.nik === uji.nik) gal.nik = 'NIK sudah dipakai ' + x.id + ' ' + U.nm(x) + (x.arsip === 'YA' ? ' (diarsipkan)' : '') + '.';
              if (uji.paspor && x.paspor === uji.paspor) gal.paspor = 'Nomor paspor sudah dipakai ' + x.id + ' ' + U.nm(x) + '.';
            }
          });
          if (d.diajakOleh && !DB.t.Profil.get(d.diajakOleh)) gal.diajakOleh = 'ID profil tidak ditemukan.';
          if (Object.keys(gal).length) { MR.UI.tandaiGalat(f, gal); MR.UI.toast('Periksa kembali isian yang ditandai.', 'warn'); return; }
          MR.UI.kerja(this, function () { return T('profil.simpan', { data: d, versi: baru ? null : p.versi }); }, { form: f }).then(function (r) {
            m.tutup(r.profil);
            var cek = (r.cek || []).filter(function (c) { return c.status === 'TERBUKA'; });
            MR.UI.toast(baru ? 'Profil ' + r.profil.id + ' dibuat.' : 'Perubahan disimpan.', cek.length ? 'warn' : 'ok', cek.length ? { judul: 'Tersimpan dengan catatan', durasi: 6000 } : {});
            if (cek.length) MR.UI.toast(cek.map(function (c) { return c.masalah; }).join('; '), 'warn', { judul: 'Masuk Perlu Dicek' });
            if (baru && !awal) location.hash = '#/jamaah/' + r.profil.id; else MR.Router.muatUlang();
          }).catch(function () { });
        };
      });
    }
  };

  /* ---------------- Tour Leader / Muthawwif: dari data jamaah atau dari luar ---------------- */
  function EditorPetugas(el, awal, label) {
    var daftar = (awal || []).map(function (x) { return Object.assign({}, x); }), MAKS = 6;
    el.innerHTML = '<div data-daftar></div><div class="baris bungkus petugas-tombol"><button type="button" class="btn kecil" data-pilih>' + ikon('users', 'kecil') + 'Dari data jamaah</button>' +
      '<button type="button" class="btn kecil" data-luar>' + ikon('user-round-plus', 'kecil') + 'Dari luar</button></div>' +
      '<div class="petugas-luar tersembunyi" data-form-luar><input class="inp" data-nama maxlength="80" placeholder="Nama ' + e(label) + '" autocomplete="off"><input class="inp" data-hp inputmode="tel" placeholder="No. HP (opsional)" autocomplete="off">' +
      '<div class="baris"><button type="button" class="btn kecil primer" data-simpan-luar>' + ikon('plus', 'kecil') + 'Tambah</button><button type="button" class="btn kecil hantu" data-batal-luar>Batal</button></div><span class="galat-luar" data-galat-luar></span></div>';
    var wDaftar = el.querySelector('[data-daftar]'), fl = el.querySelector('[data-form-luar]'), inNama = el.querySelector('[data-nama]'), inHp = el.querySelector('[data-hp]'), galat = el.querySelector('[data-galat-luar]');
    function gambar() {
      wDaftar.innerHTML = daftar.length ? daftar.map(function (x, i) {
        var p = x.id ? DB.t.Profil.get(x.id) : null;
        return '<div class="petugas-item">' + (p ? U.avatar(p, 'kecil') : '<span class="av kecil">' + e(B.inisial(x.nama)) + '</span>') +
          '<span class="tumbuh"><b>' + e(B.judul(p ? U.nm(p) : x.nama)) + '</b><small>' + (x.id ? 'Data jamaah · ' + e(x.id) : 'Dari luar' + (x.hp ? ' · ' + e(B.fmtHp(x.hp)) : '')) + '</small></span>' +
          '<button type="button" class="btn kecil ikon hantu" data-hapus="' + i + '" aria-label="Hapus ' + e(x.nama) + '">' + ikon('x', 'kecil') + '</button></div>';
      }).join('') : '<p class="petugas-kosong">Belum ada ' + e(label) + '.</p>';
      el.querySelector('[data-pilih]').disabled = el.querySelector('[data-luar]').disabled = daftar.length >= MAKS;
      Foto.isi(wDaftar);
    }
    function tutupLuar() { fl.classList.add('tersembunyi'); inNama.value = ''; inHp.value = ''; galat.textContent = ''; }
    function simpanLuar() {
      var nama = inNama.value.replace(/\s+/g, ' ').trim(), hp = inHp.value.trim();
      if (!nama) { galat.textContent = 'Isi nama ' + label + '.'; inNama.focus(); return; }
      if (hp && !B.hpValid(hp)) { galat.textContent = 'Nomor HP tidak valid (contoh 0812xxxxxxx).'; inHp.focus(); return; }
      if (daftar.some(function (x) { return !x.id && B.normNama(x.nama) === B.normNama(nama); })) { galat.textContent = nama + ' sudah ada di daftar.'; return; }
      daftar.push({ nama: nama.toUpperCase(), hp: hp ? B.normHp(hp) : '' }); tutupLuar(); gambar();
    }
    el.addEventListener('click', function (ev) {
      var t = ev.target.closest('button'); if (!t || !el.contains(t)) return;
      if (t.hasAttribute('data-hapus')) { daftar.splice(+t.getAttribute('data-hapus'), 1); gambar(); }
      else if (t.hasAttribute('data-luar')) { fl.classList.remove('tersembunyi'); inNama.focus(); }
      else if (t.hasAttribute('data-batal-luar')) tutupLuar();
      else if (t.hasAttribute('data-simpan-luar')) simpanLuar();
      else if (t.hasAttribute('data-pilih')) {
        U.pilihProfil({ judul: 'Pilih ' + label, sub: 'Dari data jamaah. Pilih satu atau beberapa orang.', multi: true, kecuali: daftar.filter(function (x) { return x.id; }).map(function (x) { return x.id; }) }).then(function (list) {
          if (!list || !list.length) return;
          list.forEach(function (p) { if (p && daftar.length < MAKS) daftar.push({ id: p.id, nama: p.nama }); });
          gambar();
        });
      }
    });
    [inNama, inHp].forEach(function (i) { i.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); simpanLuar(); } else if (ev.key === 'Escape') { ev.stopPropagation(); tutupLuar(); } }); i.addEventListener('input', function () { galat.textContent = ''; }); });
    gambar();
    return { nilai: function () { return daftar.map(function (x) { return x.id ? { id: x.id, nama: x.nama } : { nama: x.nama, hp: x.hp || '' }; }); } };
  }

  /* Editor tabel berbaris: jadwal penerbangan & hotel di formulir grup (v2.2).
   * kolom: [kunci, label, jenis, lebar]. jenis: teks | pilih | waktu (tanggal + jam). */
  var _nTabel = 0;
  function EditorTabel(el, awal, kolom, o) {
    var MAKS = o.maks || 8, baris = (awal || []).map(function (x) { return Object.assign({}, x); }), uid = 'tb' + (++_nTabel);
    var daftarSaran = kolom.filter(function (c) { return (c[5] || []).length; }).map(function (c) {
      return '<datalist id="' + uid + '-' + c[0] + '">' + c[5].map(function (x) { return '<option value="' + e(x) + '">'; }).join('') + '</datalist>';
    }).join('');
    function sel(k, v) {
      var c = kolom.filter(function (x) { return x[0] === k; })[0];
      if (c[2] === 'pilih') return '<select class="inp kecil" data-k="' + k + '">' + c[4].map(function (p) { return '<option value="' + e(p[0]) + '"' + (v === p[0] ? ' selected' : '') + '>' + e(p[1]) + '</option>'; }).join('') + '</select>';
      if (c[2] === 'waktu') return '<span class="sel-waktu"><input class="inp kecil" type="date" min="2000-01-01" max="2099-12-31" data-k="' + k + '" value="' + e(String(v || '').slice(0, 10)) + '" aria-label="Tanggal ' + e(c[1]) + '">' +
        '<input class="inp kecil" type="time" data-k="' + k + '-jam" value="' + e(String(v || '').slice(11, 16)) + '" aria-label="Jam ' + e(c[1]) + '"></span>';
      return '<input class="inp kecil" data-k="' + k + '" value="' + e(v == null ? '' : v) + '" maxlength="' + (c[4] || 60) + '" placeholder="' + e(c[3] || '') + '" autocomplete="off"' + ((c[5] || []).length ? ' list="' + uid + '-' + k + '"' : '') + '>';
    }
    function gambar() {
      el.innerHTML = daftarSaran + (baris.length ? '<div class="tabel-isi">' + baris.map(function (r, i) {
        var kol = function (waktu) { return kolom.filter(function (c) { return (c[2] === 'waktu') === waktu; }).map(function (c) {
          /* dua isian (tanggal + jam) memakai div: <label> hanya boleh membungkus satu isian */
          return waktu ? '<div class="tib-kolom"><small>' + e(c[1]) + '</small>' + sel(c[0], r[c[0]]) + '</div>' : '<label class="tib-kolom"><small>' + e(c[1]) + '</small>' + sel(c[0], r[c[0]]) + '</label>'; }).join(''); };
        return '<div class="tabel-isi-baris"><span class="tib-no">' + (i + 1) + '</span><div class="tib-sel">' + kol(false) + '<div class="tib-waktu">' + kol(true) + '</div></div>' +
          '<button type="button" class="btn kecil ikon hantu" data-hapus="' + i + '" aria-label="Hapus baris ' + (i + 1) + '">' + ikon('x', 'kecil') + '</button></div>';
      }).join('') + '</div>' : '<p class="petugas-kosong">' + e(o.kosong || 'Belum ada baris.') + '</p>') +
        '<button type="button" class="btn kecil" data-tambah' + (baris.length >= MAKS ? ' disabled' : '') + '>' + ikon('plus', 'kecil') + (o.tombol || 'Tambah baris') + '</button>';
    }
    function baca() {
      var out = [];
      el.querySelectorAll('.tabel-isi-baris').forEach(function (b) {
        var r = {};
        kolom.forEach(function (c) {
          var i = b.querySelector('[data-k="' + c[0] + '"]');
          if (c[2] === 'waktu') { var j = b.querySelector('[data-k="' + c[0] + '-jam"]'); r[c[0]] = i.value ? (i.value + (j.value ? ' ' + j.value : '')) : ''; }
          else r[c[0]] = i.value.trim();
        });
        out.push(r);
      });
      return out;
    }
    el.addEventListener('click', function (ev) {
      var t = ev.target.closest('button'); if (!t || !el.contains(t)) return;
      ev.preventDefault();
      baris = baca();
      if (t.hasAttribute('data-hapus')) baris.splice(+t.getAttribute('data-hapus'), 1);
      else if (t.hasAttribute('data-tambah') && baris.length < MAKS) baris.push(Object.assign({}, o.baru || {}));
      gambar();
    });
    gambar();
    return { nilai: function () { return baca().filter(function (r) { return kolom.some(function (c) { return String(r[c[0]] || '').trim() && c[2] !== 'pilih'; }); }); } };
  }

  /* grup lama hanya punya isian satu baris; dipakai sebagai baris pertama tabel agar tidak hilang */
  function bacaTabel(g, k) { try { var a = JSON.parse((g || {})[k] || '[]'); return Array.isArray(a) ? a : []; } catch (x) { return []; } }
  function awalTerbang(g) {
    var a = bacaTabel(g, 'penerbanganTabel');
    if (a.length || !g) return a;
    return (g.maskapai || g.penerbangan) ? [{ maskapai: g.maskapai || '', nomor: g.penerbangan || '', arah: 'BERANGKAT', sektor: '', berangkat: g.tanggal || '', tiba: '' }] : [];
  }
  function awalHotel(g) {
    var a = bacaTabel(g, 'hotelTabel');
    if (a.length || !g) return a;
    var out = [];
    if (g.hotelMadinah) out.push({ nama: g.hotelMadinah, lokasi: 'Madinah', masuk: '', keluar: '' });
    if (g.hotelMakkah || (!g.hotelMadinah && g.hotel)) out.push({ nama: g.hotelMakkah || g.hotel, lokasi: 'Makkah', masuk: '', keluar: '' });
    return out;
  }

  /* ---------------- Formulir grup ---------------- */
  var FormGrup = {
    buka: function (g) {
      if (!Sesi.op()) return;
      var pil = Data.pengaturanJson('pilihan', {}) || {}, baru = !g;
      var hotel = pil.hotel || [];
      var awalPetugas = function (k, peran) {
        var a = B.petugasGrup(g || {}, k);
        if (a.length || !g) return { daftar: a, dariPeserta: false };
        var dariPs = (Data.T().pesertaGrup.get(g.id) || []).filter(function (s) { return s.peran === peran; }).map(function (s) { var p = DB.t.Profil.get(s.profilId); return p ? { id: p.id, nama: p.nama } : null; }).filter(Boolean);
        return { daftar: dariPs, dariPeserta: dariPs.length > 0 };
      };
      var tl = awalPetugas('tourLeader', 'TOUR LEADER'), mu = awalPetugas('muthawwif', 'MUTHAWWIF');
      var m = MR.UI.laci({ judul: baru ? 'Grup keberangkatan baru' : 'Ubah grup', sub: baru ? 'Peserta ditambahkan sesudah grup dibuat.' : e(g.id), isi: U.form([
        { k: 'nama', label: 'Nama grup', wajib: true, ph: 'Mis. Umrah Syawal 2026', lebar: 'l4' },
        { k: 'jenisPaket', label: 'Jenis paket', jenis: (pil.jenisPaket || []).length ? 'pilih' : 'teks', opsi: pil.jenisPaket, lebar: 'l2' },
        { k: 'tanggal', label: 'Tanggal berangkat', jenis: 'tanggal', wajib: true, lebar: 'l3' },
        { k: 'tanggalPulang', label: 'Tanggal pulang', jenis: 'tanggal', lebar: 'l3' },
        { k: 'penerbanganTabel', label: 'Maskapai & penerbangan', jenis: 'html', html: '<div data-tabel="terbang"></div>', bantu: 'Satu baris untuk tiap penerbangan, berangkat maupun kembali.' },
        { k: 'hotelTabel', label: 'Hotel', jenis: 'html', html: '<div data-tabel="hotel"></div>', bantu: 'Jumlah malam dihitung otomatis dari tanggal check-in dan check-out.' },
        { k: 'tourLeader', label: 'Tour Leader', jenis: 'html', lebar: 'l3', html: '<div class="petugas" data-petugas="tourLeader"></div>', bantu: tl.dariPeserta ? 'Diisi dari peserta berperan Tour Leader. Simpan untuk menetapkan.' : '' },
        { k: 'muthawwif', label: 'Muthawwif', jenis: 'html', lebar: 'l3', html: '<div class="petugas" data-petugas="muthawwif"></div>', bantu: mu.dariPeserta ? 'Diisi dari peserta berperan Muthawwif. Simpan untuk menetapkan.' : '' },
        { k: 'linkOneDrive', label: 'Tautan dokumentasi OneDrive', ph: 'https://…', bantu: 'Foto dan video dokumentasi cukup berupa tautan.' },
        { k: 'catatan', label: 'Catatan', jenis: 'area', baris: 2 }], g || {}),
        kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-simpan>' + ikon('save') + 'Simpan</button>' });
      var f = m.el.querySelector('form');
      var edTl = EditorPetugas(f.querySelector('[data-petugas="tourLeader"]'), tl.daftar, 'Tour Leader');
      var edMu = EditorPetugas(f.querySelector('[data-petugas="muthawwif"]'), mu.daftar, 'Muthawwif');
      var edTerbang = EditorTabel(f.querySelector('[data-tabel="terbang"]'), awalTerbang(g), [
        ['maskapai', 'Nama Maskapai', 'teks', 'Lion Air', 40, pil.maskapai || []], ['nomor', 'Nomor Penerbangan', 'teks', 'JT104', 14],
        ['arah', 'Arah', 'pilih', '', [['BERANGKAT', 'Berangkat'], ['KEMBALI', 'Kembali']]],
        ['sektor', 'Sektor', 'teks', 'SUB - JED', 24], ['berangkat', 'Berangkat', 'waktu'], ['tiba', 'Tiba', 'waktu']
      ], { kosong: 'Belum ada jadwal penerbangan.', tombol: 'Tambah penerbangan', baru: { arah: 'BERANGKAT' } });
      var edHotel = EditorTabel(f.querySelector('[data-tabel="hotel"]'), awalHotel(g), [
        ['nama', 'Nama Hotel', 'teks', 'Nama hotel', 80, hotel], ['lokasi', 'Lokasi', 'teks', 'Makkah / Madinah', 40, ['Makkah', 'Madinah', 'Jeddah', 'Thaif', 'Transit']],
        ['masuk', 'Check-In', 'waktu'], ['keluar', 'Check-Out', 'waktu']
      ], { kosong: 'Belum ada hotel.', tombol: 'Tambah hotel', maks: 6 });
      m.el.querySelector('[data-simpan]').onclick = function () {
        var d = U.bacaForm(f); if (!baru) d.id = g.id;
        d.tourLeader = edTl.nilai(); d.muthawwif = edMu.nilai();
        d.penerbanganTabel = edTerbang.nilai(); d.hotelTabel = edHotel.nilai();
        var gal = {};
        if (!d.nama) gal.nama = 'Nama grup wajib diisi.'; if (!d.tanggal) gal.tanggal = 'Tanggal berangkat wajib diisi.';
        if (d.tanggalPulang && d.tanggal && d.tanggalPulang < d.tanggal) gal.tanggalPulang = 'Tanggal pulang tidak boleh sebelum tanggal berangkat.';
        if (Object.keys(gal).length) { MR.UI.tandaiGalat(f, gal); return; }
        MR.UI.kerja(this, function () { return T('grup.simpan', { data: d, versi: baru ? null : g.versi }); }, { form: f }).then(function (r) {
          m.tutup(true); MR.UI.toast(baru ? 'Grup dibuat.' : 'Grup disimpan.', 'ok');
          if (baru) location.hash = '#/grup/' + r.grup.id; else MR.Router.muatUlang();
        }).catch(function () { });
      };
    }
  };

  /* ---------------- Pesan WhatsApp ---------------- */
  var Pesan = {
    tulis: function (p, judul, isi, kunciTugas, izin) {
      if (p.wafat && !izin && B.hpValid(p.hp)) { Wafat.izinWa(p).then(function (ya) { if (ya) Pesan.tulis(p, judul, isi, kunciTugas, true); }); return; }
      if (!B.hpValid(p.hp)) { MR.UI.toast('Nomor HP ' + B.judul(U.nm(p)) + ' belum ada. Lengkapi dahulu.', 'warn'); return; }
      var otomatis = Data.pengaturan('waAktif') === 'YA';
      var m = MR.UI.modal({ judul: judul || 'Kirim WhatsApp', sub: 'Untuk ' + (p.wafat ? 'keluarga ' : B.sapaan(p) + ' ') + e(B.judul(U.nm(p))) + ' · ' + B.fmtHp(p.hp),
        isi: '<div class="fld"><label for="wa-isi">Pesan</label><textarea class="inp" id="wa-isi" rows="9">' + e(isi) + '</textarea><span class="bantu">Pesan dibuka di WhatsApp; Anda tetap menekan tombol kirim di sana.</span></div>',
        kaki: '<button type="button" class="btn" data-tutup>Batal</button>' + (otomatis ? '<button type="button" class="btn" data-fonnte>' + ikon('clock') + 'Kirim otomatis</button>' : '') +
          '<button type="button" class="btn primer" data-buka>' + ikon('message-circle') + 'Buka WhatsApp</button>' });
      var ta = m.el.querySelector('textarea');
      m.el.querySelector('[data-buka]').onclick = function () {
        if (U.bukaWa(p, ta.value)) { m.tutup(true); if (kunciTugas) API.panggil('tugas.tandai', { kunci: kunciTugas }, { diam: true }).then(function (r) { Data.terapkan('TugasSelesai', { kunci: r.kunci, user: Sesi.pengguna.username, waktu: '', diubah: Date.now() }); MR.Router.segarkanDiam(); }).catch(function () { }); }
      };
      var fo = m.el.querySelector('[data-fonnte]');
      if (fo) fo.onclick = function () {
        MR.UI.kerja(this, function () { return API.panggil('wa.kirim', { profilId: p.id, hp: p.hp, pesan: ta.value, keluarga: !!p.wafat }); }).then(function () {
          m.tutup(true); MR.UI.toast('Pesan masuk antrean dan terkirim dalam ±1 menit.', 'ok');
          if (kunciTugas) API.panggil('tugas.tandai', { kunci: kunciTugas }, { diam: true }).then(function (r) { Data.terapkan('TugasSelesai', { kunci: r.kunci, user: Sesi.pengguna.username, diubah: Date.now() }); MR.Router.segarkanDiam(); }).catch(function () { });
        }).catch(function () { });
      };
    },
    wa: function (p) { Pesan.tulis(p, 'Kirim WhatsApp', U.pesanSapa(p, '')); },
    ultah: function (p, tanggal) {
      if (p.wafat) { MR.UI.toast('Ucapan ulang tahun tidak dikirim lagi untuk jamaah yang telah atau dilaporkan wafat.', 'warn'); return; }
      var t = Data.T(), th = +t.hari.slice(0, 4), u = tanggal || B.tglUltah(p.tglLahir, th);
      if (u < t.hari && !tanggal) u = B.tglUltah(p.tglLahir, th + 1);
      var teks = B.isiTemplate(Data.pengaturan('ucapanUltah') || '', { sapaan: B.sapaan(p), nama: B.judul(p.nama), usia: B.usia(p.tglLahir, u) });
      Pesan.tulis(p, 'Ucapan ulang tahun', teks, 'ultah|' + p.id + '|' + u);
    }
  };

  /* ---------------- Dokumen PDF (doc-engine di server) ---------------- */
  var Dok = {
    basis: function () { return location.origin + location.pathname; },
    lembarProfil: function (p) {
      if (!(Sesi.op() || Sesi.dir())) { MR.UI.toast('Pratinjau PDF hanya untuk Operational dan Direktur.', 'warn'); return; }
      var m = MR.UI.modal({ judul: 'Pratinjau PDF', sub: 'Lembar Profil · ' + e(U.nm(p)), sempit: true,
        isi: '<label class="baris renggang" style="padding:6px 0 14px"><span><b>Samarkan NIK dan nomor paspor</b><br><small class="redup">Untuk dibagikan ke pihak luar.</small></span><span class="saklar"><input type="checkbox" data-samar><i></i></span></label>' +
          '<p class="redup teks-kecil">Dokumen dibuat dari template Google Docs, diberi nomor dan kode QR verifikasi, lalu dicatat di Log.</p>',
        kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-buat>' + ikon('file-text') + 'Buat pratinjau</button>' });
      m.el.querySelector('[data-buat]').onclick = function () {
        var samar = m.el.querySelector('[data-samar]').checked;
        MR.UI.kerja(this, function () { return API.panggil('dokumen.lembarProfil', { profilId: p.id, samarkan: samar, basisUrl: Dok.basis() }, { batas: 120000 }); }).then(function (d) {
          m.tutup(true);
          U.tampilPdf({ judul: 'Lembar Profil', sub: e(d.nomor) + ' · kode verifikasi ' + e(d.kode), data: d.data, nama: d.nama,
            ringkas: '<div class="ki" style="text-align:left">' + U.avatar(p, 'sedang') + '<h3 style="margin-top:10px">' + e(U.nm(p)) + '</h3><p class="redup">' + e(d.nomor) + '</p></div>' });
        }).catch(function () { });
      };
    },
    /* ringkasan satu grup: informasi, maskapai, hotel, dan daftar peserta */
    lembarGrup: function (g) {
      MR.UI.kerja(null, function () { return API.panggil('dokumen.lembarGrup', { grupId: g.id, basisUrl: Dok.basis() }, { batas: 120000 }); }).then(function (d) {
        U.tampilPdf({ judul: 'Lembar Grup', sub: e(d.nomor) + ' · kode verifikasi ' + e(d.kode), data: d.data, nama: d.nama });
      }).catch(function () { });
    },
    /* laporan kehadiran majelis: { agendaId } | { profilId, dari, sampai } | { dari, sampai, jenis } */
    laporanHadir: function (p, judul) {
      return MR.UI.kerja(null, function () { return API.panggil('dokumen.laporanHadir', Object.assign({ basisUrl: Dok.basis() }, p), { batas: 180000 }); }).then(function (d) {
        U.tampilPdf({ judul: 'Laporan Kehadiran', sub: e(judul) + ' · ' + e(d.nomor), data: d.data, nama: d.nama });
      }).catch(function () { });
    },
    /* laporan follow up satu periode */
    laporanFu: function (dari, sampai, oleh, judul) {
      MR.UI.kerja(null, function () { return API.panggil('dokumen.laporanFu', { dari: dari, sampai: sampai, oleh: oleh || '', basisUrl: Dok.basis() }, { batas: 120000 }); }).then(function (d) {
        U.tampilPdf({ judul: 'Laporan Follow Up', sub: e(judul || (dari + ' s.d. ' + sampai)) + ' · ' + e(d.nomor), data: d.data, nama: d.nama });
      }).catch(function () { });
    },
    /* PDF gabungan satu grup (maks. 50 per sekali buat), diproses bertahap */
    grup: function (g, ids) {
      ids = ids.slice(0, 50);
      var m = MR.UI.modal({ judul: 'Lembar Profil grup', sub: e(g.nama) + ' · ' + ids.length + ' orang', sempit: true,
        isi: '<label class="baris renggang" style="padding:6px 0 14px"><span><b>Samarkan NIK dan nomor paspor</b></span><span class="saklar"><input type="checkbox" data-samar><i></i></span></label><div data-prog class="tersembunyi"><div class="baris renggang teks-kecil"><span data-tk>Menyiapkan…</span><span data-pr>0%</span></div>' + U.bilah(0) + '</div>',
        kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-buat>' + ikon('file-text') + 'Buat PDF</button>', tanpaTutupLuar: true });
      var btn = m.el.querySelector('[data-buat]'), prog = m.el.querySelector('[data-prog]');
      btn.onclick = function () {
        var samar = m.el.querySelector('[data-samar]').checked;
        prog.classList.remove('tersembunyi'); btn.classList.add('memuat');
        function maju(n, t) { var pr = Math.round(n / t * 100); m.el.querySelector('[data-pr]').textContent = pr + '%'; m.el.querySelector('.bilah i').style.transform = 'scaleX(' + pr / 100 + ')'; m.el.querySelector('[data-tk]').textContent = 'Memproses ' + n + ' dari ' + t + ' jamaah…'; }
        API.panggil('dokumen.grupMulai', { grupId: g.id, profilIds: ids, samarkan: samar, basisUrl: Dok.basis() }, { batas: 90000 }).then(function (j) {
          function lanjut() {
            return API.panggil('dokumen.grupLanjut', { jobId: j.jobId }, { batas: 120000, diam: true }).then(function (r) { maju(r.proses, r.total); return r.selesai ? r : lanjut(); });
          }
          return lanjut();
        }).then(function (r) {
          btn.classList.remove('memuat'); m.tutup(true);
          U.tampilPdf({ judul: 'Lembar Profil grup', sub: e(g.nama), data: r.data, nama: r.nama });
        }).catch(function (er) { btn.classList.remove('memuat'); MR.UI.galat(er, 'PDF gagal dibuat'); });
      };
    }
  };

  W.FormProfil = FormProfil; W.FormGrup = FormGrup; W.Pesan = Pesan; W.Dok = Dok;
})(window, document);
