/* =====================================================================
 * hal-prospek.js — Cold Prospek (database mentah): calon di luar database
 * jamaah. Masuk lewat input manual, impor Excel/CSV, atau Google Kontak,
 * lalu di-follow up sampai bersedia dan dijadikan jamaah.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;
  function lebar() { return W.innerWidth > 840; }
  var STATUS = { BELUM: 'Belum dihubungi', DIHUBUNGI: 'Sudah dihubungi', BERSEDIA: 'Bersedia', MENOLAK: 'Menolak / menunda', JAMAAH: 'Sudah jadi jamaah' };
  var MINAT = { MEMBERSHIP: 'Shahib Membership', TRAVELPRENEUR: 'Shahib Travelpreneur', UMRAH: 'Umrah / Haji' };
  var SUMBER = ['Pameran', 'Iklan', 'Rekomendasi', 'Majelis', 'Google Kontak', 'Impor Excel', 'Lainnya'];
  var TAHAP = [['BELUM', 'Belum dihubungi', 'Belum'], ['DIHUBUNGI', 'Dihubungi'], ['BERSEDIA', 'Bersedia'], ['JAMAAH', 'Jadi jamaah', 'Jamaah']];
  function kelas(s) { return s === 'JAMAAH' || s === 'BERSEDIA' ? 'lengkap' : s === 'MENOLAK' ? 'kurang' : 'cek'; }
  function namaRm(u) { return (DB.t.Pengguna.get(u) || {}).nama || u || ''; }
  function namaPros(x) { var p = x.profilId && DB.t.Profil.get(x.profilId); return p && p.wafat === 'WAFAT' ? U.nm(p) : x.nama; }
  function riwayat(id) { return Data.L().fuProspek.get(id) || []; }

  function daftar(st) {
    var q = B.normTeks(st.q || '').toUpperCase(), out = [];
    DB.t.Prospek.forEach(function (x) {
      if (x.arsip === 'YA' || (x.wafat && x.status !== 'JAMAAH')) return;          /* orangnya tercatat wafat di data jamaah */
      if (st.status && x.status !== st.status) return;
      if (q && (B.normTeks(x.nama) + ' ' + x.id + ' ' + (x.hp || '') + ' ' + B.normTeks(x.kota) + ' ' + B.normTeks(x.sumber)).toUpperCase().indexOf(q) < 0) return;
      out.push(x);
    });
    out.sort(function (a, b) { return (b.diubah || 0) - (a.diubah || 0); });
    return out;
  }
  function kartu(x, pilih) {
    var r = riwayat(x.id)[0];
    return '<a class="kd' + (x.id === pilih ? ' pilih' : '') + '" href="#/prospek/' + e(x.id) + '" data-pilih-id="' + e(x.id) + '"><div class="kd-atas"><span class="av kecil">' + e(B.inisial(x.nama)) + '</span>' +
      '<div class="tumbuh"><div class="kd-nama">' + e(namaPros(x)) + '</div><div class="kd-sub">' + (B.hpValid(x.hp) ? ikon('phone', 'kecil') + ' ' + e(B.fmtHp(x.hp)) : 'Nomor HP belum ada') +
      (x.kota ? ' · ' + e(x.kota) : '') + '</div></div></div>' +
      '<div class="kd-bawah"><span class="status ' + kelas(x.status) + '">' + e(STATUS[x.status] || x.status) + '</span>' +
      (x.minat ? '<span class="chip">' + e(MINAT[x.minat] || x.minat) + '</span>' : '') + (x.sumber ? '<span class="chip">' + e(x.sumber) + '</span>' : '') +
      (r ? '<span class="chip">' + e(U.tgl(r.tanggal)) + ' · ' + e(namaRm(r.oleh)) + '</span>' : '') + '</div></a>';
  }

  MR.Router.daftar('prospek', {
    judul: 'Cold Prospek', kerangka: 'tabel',
    render: function (ctx) {
      var st = ctx.st, bisa = Sesi.op() || Sesi.rm();
      var semua = daftar({ q: st.q, status: '' }), list = daftar(st);
      var n = { BELUM: 0, DIHUBUNGI: 0, BERSEDIA: 0, MENOLAK: 0, JAMAAH: 0 };
      semua.forEach(function (x) { n[x.status] = (n[x.status] || 0) + 1; });
      var pilih = ctx.arg[0] || (lebar() ? (list[0] || {}).id || '' : '');
      ctx.el.innerHTML = '<div class="ruang' + (ctx.arg[0] ? ' ada-rincian' : '') + '"><section class="panel panel-daftar"><div class="panel-kepala"><h2>Cold Prospek</h2>' +
        (bisa ? '<div class="baris"><button type="button" class="btn kecil ikon" data-a="impor" aria-label="Impor Excel" title="Impor dari Excel">' + ikon('file-up', 'kecil') + '</button>' +
          '<button type="button" class="btn primer kecil" data-a="baru">' + ikon('plus', 'kecil') + 'Prospek</button></div>' : '') + '</div>' +
        '<div class="tumpuk-8" style="padding:0 16px 10px">' +
        '<p class="redup teks-kecil" style="margin:0">Calon di luar database jamaah. Setelah bersedia, dibuatkan profil jamaah lalu dilanjutkan ke Shahib Membership atau Travelpreneur.</p>' +
        '<div class="cari"><span>' + ikon('search') + '</span><input type="search" data-f="q" placeholder="Cari nama, HP, kota, sumber" value="' + e(st.q || '') + '"></div>' +
        Bar.html('jalur-prospek', 'jalur-fu', TAHAP.map(function (t) {
          return '<button type="button" role="tab" data-a="status" data-v="' + t[0] + '" class="' + (st.status === t[0] ? 'aktif' : '') + '" aria-selected="' + (st.status === t[0]) + '" title="' + t[1] + '"><b class="angka">' + (n[t[0]] || 0) + '</b><span>' + (t[2] || t[1]) + '</span></button>';
        }).join(''), { atr: 'role="tablist" aria-label="Tahapan prospek"' }) +
        Bar.html('menunda-prospek', 'pil-saring', '<button type="button" class="' + (st.status === 'MENOLAK' ? 'aktif' : '') + '" data-a="status" data-v="MENOLAK">' + ikon('clock', 'kecil') + 'Menolak / menunda <b class="angka">' + (n.MENOLAK || 0) + '</b></button>' +
        (st.status ? '<button type="button" data-a="status" data-v="">Semua</button>' : '')) + '</div>' +
        '<div class="gulir" data-gulir>' + (list.length ? list.slice(0, st.batas || 100).map(function (x) { return kartu(x, pilih); }).join('') +
          (list.length > (st.batas || 100) ? '<button type="button" class="btn lebar-penuh" data-a="lagi">Tampilkan 100 lagi</button>' : '')
          : U.kosong('user-round-plus', st.q || st.status ? 'Tidak ditemukan' : 'Belum ada prospek', bisa ? 'Tambahkan satu per satu, impor dari Excel, atau ambil dari Google Kontak.' : '')) +
        '</div></section><section data-rincian-wadah></section></div>';
      var inp = ctx.el.querySelector('[data-f=q]');
      inp.addEventListener('input', MR.U.debounce(function () { st.q = inp.value; MR.Router.segarkanDiam(); }, 160));
      ctx.aksi({
        baru: function () { formProspek(null); },
        status: function (b) { st.status = b.dataset.v === st.status ? '' : b.dataset.v; st.batas = 0; MR.Router.segarkanDiam(); },
        lagi: function () { st.batas = (st.batas || 100) + 100; MR.Router.segarkanDiam(); },
        impor: function () { imporProspek(); }
      });
      ctx.nanti(function () { gambarRincian(ctx, pilih); });
    },
    perbarui: function (ctx) { ctx.el.querySelector('.ruang').classList.toggle('ada-rincian', !!ctx.arg[0]); gambarRincian(ctx, ctx.arg[0] || ''); }
  });

  function gambarRincian(ctx, id) {
    var w = ctx.el.querySelector('[data-rincian-wadah]'); if (!w) return;
    ctx.el.querySelectorAll('[data-pilih-id]').forEach(function (k) { k.classList.toggle('pilih', k.getAttribute('data-pilih-id') === id); });
    var x = DB.t.Prospek.get(id);
    if (!x) { w.innerHTML = '<div class="panel panel-rincian">' + U.kosong('user-round-plus', 'Pilih prospek', 'Catat hasil follow up dan jadikan jamaah dari sini.') + '</div>'; return; }
    var riw = riwayat(x.id), bisa = (Sesi.op() || Sesi.rm()) && x.status !== 'JAMAAH';
    var idx = x.status === 'MENOLAK' ? 1 : TAHAP.map(function (t) { return t[0]; }).indexOf(x.status);
    var prof = x.profilId ? DB.t.Profil.get(x.profilId) : null;
    w.innerHTML = '<div class="panel panel-rincian"><a class="btn kecil kembali-hp" href="#/prospek" style="margin-bottom:12px">' + ikon('arrow-left') + 'Kembali</a>' +
      '<div class="fu-kepala"><span class="av">' + e(B.inisial(x.nama)) + '</span><div class="fu-id"><h1>' + e(namaPros(x)) + '</h1>' +
      '<p class="redup">' + e(x.id) + ' · ' + (B.hpValid(x.hp) ? e(B.fmtHp(x.hp)) : 'Nomor HP belum ada') + (x.kota ? ' · ' + e(x.kota) : '') + '</p>' +
      '<div class="baris bungkus"><span class="status ' + kelas(x.status) + '">' + e(STATUS[x.status] || x.status) + '</span>' +
      (x.minat ? '<span class="chip">' + e(MINAT[x.minat] || x.minat) + '</span>' : '') + (x.sumber ? '<span class="chip">' + e(x.sumber) + '</span>' : '') + '</div></div>' +
      '<div class="fu-aksi">' + (B.hpValid(x.hp) && x.status !== 'JAMAAH' ? '<button type="button" class="btn kecil" data-p="wa">' + ikon('message-circle', 'kecil') + 'WhatsApp</button>' : '') +
      (bisa ? '<button type="button" class="btn kecil" data-p="ubah">' + ikon('pencil', 'kecil') + 'Ubah</button>' : '') +
      (bisa && x.status === 'BERSEDIA' ? '<button type="button" class="btn kecil primer" data-p="konversi">' + ikon('user-plus', 'kecil') + 'Jadikan jamaah</button>' : '') +
      (Sesi.op() ? '<button type="button" class="btn kecil ikon" data-p="lain" aria-label="Lainnya">' + ikon('ellipsis', 'kecil') + '</button>' : '') + '</div></div>' +
      Bar.html('tahapan-prospek', 'tahapan fu-tahapan', TAHAP.map(function (t, i) {
        var k = i < idx ? 'lewat' : i === idx ? 'kini' : '';
        return '<div class="thp ' + k + '" title="' + e(t[1]) + '">' + (i <= idx ? ikon('circle-check', 'kecil') : '') + (t[2] ? '<span class="thp-pjg">' + e(t[1]) + '</span><span class="thp-pdk">' + e(t[2]) + '</span>' : e(t[1])) + '</div>';
      }).join(''), { atr: 'role="group" aria-label="Tahapan prospek"' }) +
      (prof ? '<p class="pemberitahuan ok">' + ikon('badge-check') + 'Sudah menjadi jamaah <a class="tautan" href="#/jamaah/' + e(prof.id) + '">' + e(U.nm(prof)) + ' · ' + e(prof.id) + '</a>. Lanjutkan pengajuan keanggotaan dari halaman Follow Up.</p>' : '') +
      (x.catatan ? '<div class="ki" style="margin-top:14px"><div class="ki-kepala">' + ikon('sticky-note') + '<h3>Catatan</h3></div><p>' + e(x.catatan) + '</p></div>' : '') +
      '<div class="grid-kartu dua" style="margin-top:16px">' +
      (bisa ? '<div class="ki"><div class="ki-kepala">' + ikon('notebook-pen') + '<h3>Catat follow up</h3></div>' + U.form([
        { k: 'tanggal', label: 'Tanggal', jenis: 'tanggal', nilai: B.hariIni(), lebar: 'l3' },
        { k: 'cara', label: 'Cara', jenis: 'pilih', kosong: false, opsi: ['WhatsApp', 'Telepon', 'Kunjungan', 'Majelis', 'Lainnya'], lebar: 'l3' },
        { k: 'status', label: 'Hasil', jenis: 'pilih', opsi: [['DIHUBUNGI', 'Sudah dihubungi'], ['BERSEDIA', 'Bersedia'], ['MENOLAK', 'Menolak / menunda']], wajib: true },
        { k: 'alasan', label: 'Alasan (wajib bila menolak/menunda)', maks: 200 },
        { k: 'catatan', label: 'Catatan', jenis: 'area', baris: 2, maks: 500 },
        { k: 'jadwalBerikutnya', label: 'Jadwal berikutnya (opsional)', jenis: 'tanggal' }
      ]) + '<div class="baris" style="justify-content:flex-end;margin-top:12px"><button type="button" class="btn primer" data-p="simpan">Simpan</button></div></div>' : '') +
      '<div class="ki"><div class="ki-kepala">' + ikon('history') + '<h3>Riwayat interaksi</h3>' + (riw.length ? '<span class="angka-kecil">' + riw.length + '</span>' : '') + '</div>' +
      (riw.length ? '<ul class="linimasa">' + riw.map(function (f, i) {
        return '<li class="' + (i === 0 ? 'utama' : '') + '"><b>' + e(STATUS[f.status] || f.status) + ' · ' + e(f.cara) + '</b><small>' + e(U.tgl(f.tanggal)) + ' · ' + e(namaRm(f.oleh)) + (f.alasan ? ' · ' + e(f.alasan) : '') + '</small>' +
          (f.catatan ? '<p class="teks-kecil" style="margin-top:4px">' + e(f.catatan) + '</p>' : '') + (f.jadwalBerikutnya ? '<small class="redup">Jadwal berikutnya ' + e(U.tgl(f.jadwalBerikutnya)) + '</small>' : '') + '</li>';
      }).join('') + '</ul>' : '<p class="redup">Belum pernah dihubungi.</p>') + '</div></div></div>';
    w.onclick = function (ev) {
      var b = ev.target.closest('[data-p]'); if (!b || b.tagName === 'SELECT' || b.tagName === 'INPUT') return;
      var X = DB.t.Prospek.get(id), act = b.getAttribute('data-p');
      if (act === 'wa' && X.wafat) Wafat.izinWa({ wafat: (DB.t.Profil.get(X.wafat) || {}).wafat || 'DILAPORKAN' }).then(function (ya) { if (ya) U.bukaWa({ hp: X.hp }, U.pesanSapa({ wafat: 'WAFAT' }, '')); });
      else if (act === 'wa') U.bukaWa({ hp: X.hp, nama: X.nama }, U.pesanSapa({ nama: X.nama, jk: '' }, ''));
      else if (act === 'ubah') formProspek(X);
      else if (act === 'konversi') konversi(X);
      else if (act === 'lain') U.menuTarik(b, [{ label: 'Hapus prospek', ikon: 'trash-2', bahaya: true, fn: function () { hapus(X); } }]);
      else if (act === 'simpan') {
        var f = w.querySelector('form'), d = U.bacaForm(f); d.prospekId = id;
        MR.UI.kerja(b, function () { return T('followup.catat', d); }, { form: f }).then(function () { MR.UI.toast('Follow up tercatat.', 'ok'); MR.Router.segarkanDiam(); }).catch(function () { });
      }
    };
  }

  function formProspek(x) {
    var baru = !x;
    var m = MR.UI.modal({ judul: baru ? 'Prospek baru' : 'Ubah prospek', sub: baru ? 'Calon di luar database jamaah.' : e(x.id), sempit: true,
      isi: U.form([
        { k: 'nama', label: 'Nama', wajib: true, maks: 80 },
        { k: 'hp', label: 'Nomor HP', jenis: 'hp', lebar: 'l3' }, { k: 'kota', label: 'Kota / daerah', maks: 60, lebar: 'l3' },
        { k: 'sumber', label: 'Sumber', jenis: 'pilih', opsi: SUMBER, lebar: 'l3' },
        { k: 'minat', label: 'Minat', jenis: 'pilih', opsi: Object.keys(MINAT).map(function (k) { return [k, MINAT[k]]; }), lebar: 'l3' },
        { k: 'catatan', label: 'Catatan', jenis: 'area', baris: 2, maks: 500 }
      ], x || { sumber: 'Lainnya' }),
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>Simpan</button>' });
    m.el.querySelector('[data-ok]').onclick = function () {
      var f = m.el.querySelector('form'), d = U.bacaForm(f); if (!baru) d.id = x.id;
      MR.UI.kerja(this, function () { return T('prospek.simpan', { data: d }); }, { form: f }).then(function (r) {
        m.tutup(true);
        if (r.peringatan) {
          var p = String(r.peringatan).split(':');
          MR.UI.toast('Nomor HP ini sudah ada di data ' + (p[0] === 'JAMAAH' ? 'jamaah' : 'prospek') + ': ' + p[2] + ' (' + p[1] + ').', 'warn', { durasi: 8000 });
        } else MR.UI.toast(baru ? 'Prospek ditambahkan.' : 'Prospek disimpan.', 'ok');
        if (baru) location.hash = '#/prospek/' + r.prospek.id; else MR.Router.segarkanDiam();
      }).catch(function () { });
    };
  }

  function konversi(x) {
    var m = MR.UI.modal({ judul: 'Jadikan jamaah', sub: e(x.nama), sempit: true,
      isi: '<p class="redup" style="margin-bottom:12px">Profil jamaah baru dibuat dengan nama dan nomor HP prospek ini. Riwayat follow up ikut pindah.</p>' +
        U.form([{ k: 'jk', label: 'Jenis kelamin', jenis: 'pilih', opsi: [['L', 'Laki-laki'], ['P', 'Perempuan']], lebar: 'l3' },
          { k: 'tglLahir', label: 'Tanggal lahir', jenis: 'tanggal', lebar: 'l3' },
          { k: 'alamat', label: 'Alamat', jenis: 'area', baris: 2, nilai: x.kota || '' }]),
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>' + ikon('user-plus') + 'Buat profil jamaah</button>' });
    m.el.querySelector('[data-ok]').onclick = function () {
      var f = m.el.querySelector('form'), d = U.bacaForm(f);
      MR.UI.kerja(this, function () { return T('prospek.konversi', { id: x.id, data: d }); }, { form: f }).then(function (r) {
        m.tutup(true); MR.UI.toast(r.profil.nama + ' kini ada di data jamaah (' + r.profil.id + ').', 'ok');
        MR.Router.segarkanDiam();
      }).catch(function () { });
    };
  }

  function hapus(x) {
    MR.UI.konfirmasi({ judul: 'Hapus prospek?', pesan: e(x.nama) + ' beserta riwayat follow up-nya dihapus permanen dan tidak bisa dikembalikan.', ok: 'Hapus permanen', bahaya: true }).then(function (ya) {
      if (!ya) return;
      MR.UI.kerja(null, function () { return API.panggil('prospek.hapus', { id: x.id }); }).then(function () {
        Data.buang('Prospek', [x.id]); MR.UI.toast('Prospek dihapus.', 'ok'); location.hash = '#/prospek';
      }).catch(function () { });
    });
  }

  /* impor Excel/CSV: kolom nama & HP dikenali dari judulnya */
  function imporProspek() {
    U.pilihBerkas({ accept: '.xlsx,.xls,.csv' }).then(function (file) {
      return U.muatXlsx().then(function (X) {
        return file.arrayBuffer().then(function (buf) {
          var wb = X.read(buf, { type: 'array', cellDates: false }), ws = wb.Sheets[wb.SheetNames[0]];
          var rows = X.utils.sheet_to_json(ws, { header: 1, raw: false, defval: '' });
          var hi = -1, peta = {};
          for (var i = 0; i < Math.min(rows.length, 15) && hi < 0; i++) {
            var p2 = {};
            rows[i].forEach(function (v, c) {
              var t = B.normTeks(String(v)).toUpperCase();
              if (/^NAMA/.test(t)) p2.nama = c;
              else if (/^(NO ?HP|HP|NOMOR ?HP|WA|NO ?WA|TELEPON|TELP)/.test(t)) p2.hp = c;
              else if (/^(KOTA|DAERAH|ALAMAT|DOMISILI)/.test(t)) p2.kota = c;
              else if (/^(SUMBER|ASAL)/.test(t)) p2.sumber = c;
              else if (/^(KET|CATATAN)/.test(t)) p2.catatan = c;
            });
            if (p2.nama !== undefined) { hi = i; peta = p2; }
          }
          if (hi < 0) throw new Error('Kolom "Nama" tidak ditemukan pada 15 baris pertama berkas.');
          var baris = [];
          rows.slice(hi + 1).forEach(function (r, i) {
            var nama = String(r[peta.nama] || '').trim(); if (!nama) return;
            baris.push({ i: hi + 2 + i, nama: nama, hp: peta.hp !== undefined ? String(r[peta.hp] || '') : '',
              kota: peta.kota !== undefined ? String(r[peta.kota] || '') : '', sumber: peta.sumber !== undefined ? String(r[peta.sumber] || '') : '',
              catatan: peta.catatan !== undefined ? String(r[peta.catatan] || '') : '' });
          });
          if (!baris.length) throw new Error('Tidak ada baris berisi nama.');
          return baris;
        });
      });
    }).then(function (baris) {
      if (!baris) return;
      var m = MR.UI.modal({ judul: 'Impor prospek', sub: baris.length + ' baris terbaca', sempit: true,
        isi: '<p class="redup">Nomor HP yang sudah ada di data jamaah atau prospek akan dilewati.</p>' +
          '<div class="ki" style="margin-top:12px;max-height:220px;overflow:auto">' + baris.slice(0, 50).map(function (b) {
            return '<div class="baris renggang teks-kecil" style="padding:3px 0"><b>' + e(b.nama) + '</b><span class="redup angka">' + e(b.hp || '—') + '</span></div>'; }).join('') +
          (baris.length > 50 ? '<p class="redup teks-kecil">… dan ' + (baris.length - 50) + ' baris lagi.</p>' : '') + '</div>',
        kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>' + ikon('file-up') + 'Impor ' + baris.length + ' baris</button>' });
      m.el.querySelector('[data-ok]').onclick = function () {
        var btn = this, masuk = 0, lewat = [];
        var bagian = []; for (var i = 0; i < baris.length; i += 200) bagian.push(baris.slice(i, i + 200));
        MR.UI.kerja(btn, function () {
          return bagian.reduce(function (j, isi) {
            return j.then(function () {
              return T('prospek.impor', { baris: isi, sumber: 'Impor Excel' }, { batas: 180000 }).then(function (r) { masuk += r.prospek.length; lewat = lewat.concat(r.galat); });
            });
          }, Promise.resolve());
        }).then(function () {
          m.tutup(true); MR.Router.segarkanDiam();
          MR.UI.toast(masuk + ' prospek masuk' + (lewat.length ? ', ' + lewat.length + ' dilewati' : '') + '.', 'ok', { judul: 'Impor selesai' });
        }).catch(function () { });
      };
    }).catch(function (er) { if (er) MR.UI.galat(er); });
  }

  W.Prospek = { STATUS: STATUS, MINAT: MINAT, formProspek: formProspek };
})(window, document);
