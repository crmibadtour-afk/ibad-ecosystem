/* =====================================================================
 * rincian.js — panel rincian jamaah (dipakai Beranda, Jamaah, Terakhir, Disematkan)
 * Semua data diambil dari replika lokal → tampil seketika.
 * Hanya daftar berkas & log perubahan yang diambil dari server (dengan cache).
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e;
  var R = { tab: 'ringkasan', nikTerbuka: false };
  var KARTU = ['kontak', 'langkah', 'kelengkapan', 'paspor', 'linimasa', 'keluarga'];

  function profil(id) { return DB.t.Profil.get(id); }
  function pengguna(u) { var x = DB.t.Pengguna.get(u); return x ? x.nama : u; }

  /* ---------- Pustaka: kenangan "terakhir dibuka" & "disematkan" (per pengguna, per perangkat) ---------- */
  var Pustaka = {
    k: function (j) { return 'ibad_' + j + '_' + (Sesi.pengguna ? Sesi.pengguna.username : ''); },
    ambil: function (j) { try { return JSON.parse(localStorage.getItem(this.k(j)) || '[]'); } catch (x) { return []; } },
    simpan: function (j, a) { try { localStorage.setItem(this.k(j), JSON.stringify(a)); } catch (x) { } },
    buka: function (id) { var a = this.ambil('terakhir').filter(function (x) { return x !== id; }); a.unshift(id); this.simpan('terakhir', a.slice(0, 40)); },
    disematkan: function (id) { return this.ambil('sematan').indexOf(id) > -1; },
    sematkan: function (id) { var a = this.ambil('sematan'), i = a.indexOf(id); if (i > -1) a.splice(i, 1); else a.unshift(id); this.simpan('sematan', a); return i < 0; }
  };
  R.Pustaka = Pustaka;

  /* ---------- langkah berikutnya (dihitung dari data) ---------- */
  function langkah(p, inf) {
    if (p.wafat) return Wafat.langkah(p);                         /* paspor, data kurang, dan ulang tahun tidak ditagih lagi */
    var out = [], t = Data.T();
    (t.cek.get(p.id) || []).sort(function (a, b) { return a.prioritas - b.prioritas; }).forEach(function (c) {
      out.push({ judul: 'Periksa: ' + c.masalah, sub: c.nilai ? 'Nilai: ' + c.nilai : 'Temuan prioritas ' + c.prioritas, aksi: [['Buka temuan', 'cek:' + c.id, 'gelap']] });
    });
    if (inf.paspor) {
      var tgl = inf.mendatang ? U.tgl(inf.mendatang.tanggal) : '';
      out.push({ judul: inf.paspor.tingkat === 'habis' ? 'Paspor sudah habis masa berlakunya' : 'Paspor hampir habis', sub: inf.paspor.pesan + (tgl ? ' (' + tgl + ')' : '') + '. Berlaku hingga ' + U.tgl(p.pasporHabis) + '.', aksi: [['Kirim WhatsApp', 'wa', 'gelap'], ['Ubah data paspor', 'ubah']] });
    }
    if (!B.hpValid(p.hp)) out.push({ judul: 'Lengkapi nomor HP', sub: 'Nomor dibutuhkan untuk WhatsApp dan pengingat.', aksi: [['Isi nomor HP', 'hp', 'gelap'], ['Cari di Google Kontak', 'kontak']] });
    var butuh = B.KEBUTUHAN[inf.perlu] || B.KEBUTUHAN.PENUH;
    var kurangIsi = B.ISIAN_LENGKAP.filter(function (x) { return butuh.isian.indexOf(x[0]) > -1 && !(x[0] === 'nik' ? B.nikValid(p.nik) : String(p[x[0]] || '').trim()); }).map(function (x) { return x[1]; });
    if (kurangIsi.length) out.push({ judul: 'Lengkapi ' + U.daftarTeks(kurangIsi.slice(0, 3)) + (kurangIsi.length > 3 ? ', dan lainnya' : ''), sub: kurangIsi.length + ' isian wajib masih kosong.', aksi: [['Ubah data', 'ubah', 'gelap']] });
    var ada = B.berkasAda(p), kurangB = butuh.berkas.filter(function (j) { return ada.indexOf(j) < 0 && !(j === 'FOTO' && p.fotoId); });
    if (kurangB.length) out.push({ judul: 'Unggah ' + U.daftarTeks(kurangB.map(function (j) { return B.BERKAS_PROFIL[j]; })), sub: 'Berkas utama untuk kelengkapan data.', aksi: [['Buka berkas', 'tab:berkas', 'gelap']] });
    if (p.tglLahir) {
      var th = +t.hari.slice(0, 4), u = B.tglUltah(p.tglLahir, th); if (u < t.hari) u = B.tglUltah(p.tglLahir, th + 1);
      var sel = B.selisihHari(t.hari, u);
      if (sel <= 7) out.push({ judul: sel === 0 ? 'Berulang tahun hari ini' : 'Ulang tahun ' + B.fmtTanggal(u, 'pendek'), sub: 'Milad ke-' + B.usia(p.tglLahir, u) + '. Kirim ucapan lewat WhatsApp.', aksi: [['Kirim ucapan', 'ultah', 'gelap']] });
    }
    return out;
  }

  /* ---------- kepala & kerangka ---------- */
  R.html = function (id, o) {
    o = o || {};
    var p = profil(id);
    if (!p) return '<div class="panel panel-rincian">' + U.kosong('user', 'Profil tidak ditemukan', 'Profil ini mungkin sudah digabung, dihapus, atau di luar akses Anda.') + '</div>';
    var t = Data.T(), inf = t.info.get(p.id) || { label: [], riwayat: [] }, op = Sesi.op(), bisaPdf = Sesi.op() || Sesi.dir();
    var thp = B.tahapan(p, inf.riwayat), pjAkhir = (Data.L().pjProfil.get(p.id) || [])[0];
    var agtAktif = inf.anggota && inf.anggota.status === 'AKTIF';
    if (thp.jenis === 'agen') { if (agtAktif && inf.anggota.jenis === 'TRAVELPRENEUR') thp.selesai = [true, true, true, true]; else if (pjAkhir && pjAkhir.status === 'MENUNGGU') thp.selesai[1] = true; }
    var kini = thp.selesai.lastIndexOf(true);
    var grup = inf.terakhir ? inf.terakhir.g : null;
    var h = '<div class="panel panel-rincian" data-rincian="' + e(p.id) + '">';
    h += '<button type="button" class="btn kecil kembali-hp" data-ra="kembali" style="margin-bottom:12px">' + ikon('arrow-left') + 'Kembali</button>';
    h += '<div class="aksi-rincian">' +
      (op ? '<button type="button" class="btn primer" data-ra="ubah">' + ikon('pencil') + 'Ubah data</button><button type="button" class="btn" data-ra="tambah">' + ikon('plus') + 'Tambah</button>' +
        '<button type="button" class="btn" data-ra="arsip">' + ikon(p.arsip === 'YA' ? 'archive-restore' : 'archive') + (p.arsip === 'YA' ? 'Pulihkan' : 'Arsipkan') + '</button>' : '') +
      '<button type="button" class="btn" data-ra="muat">' + ikon('refresh-cw') + 'Muat ulang</button>' +
      (bisaPdf ? '<button type="button" class="btn" data-ra="pdf">' + ikon('file-text') + 'Pratinjau PDF</button>' : '') +
      (inf.anggota && inf.anggota.status === 'AKTIF' ? '<button type="button" class="btn" data-ra="idcard">' + ikon('id-card') + 'ID Card</button>' : '') +
      '<button type="button" class="btn" data-ra="wa">' + ikon('message-circle') + 'WhatsApp</button>' +
      '<button type="button" class="btn ikon" data-ra="lain" aria-label="Tindakan lain">' + ikon('ellipsis') + '</button>' +
      (o.tutup ? '<button type="button" class="btn ikon tutup-rincian" data-ra="tutup" aria-label="Tutup rincian" title="Tutup rincian, lebarkan daftar">' + ikon('panel-right-close') + '</button>' : '') + '</div>';
    h += '<div class="kepala-profil' + (p.wafat === 'WAFAT' ? ' alm' : '') + '">' + U.avatar(p, 'besar') + '<div class="tumbuh"><h1>' + e(U.nm(p)) + '</h1><div class="chips">' + Wafat.chip(p) + U.chips(inf.label) +
      (p.arsip === 'YA' ? '<span class="chip gelap">DIARSIPKAN' + (p.gabungKe ? ' · digabung ke ' + e(p.gabungKe) : '') + '</span>' : '') +
      (Pustaka.disematkan(p.id) ? '<span class="chip waktu">' + ikon('pin', 'kecil') + 'Disematkan</span>' : '') + '</div></div></div>' + Wafat.kepala(p);
    h += '<div class="meta-profil"><div><small>ID profil</small><b class="angka">' + e(p.id) + (agtAktif ? ' · ' + e(B.kodeAnggota(inf.anggota)) : '') + '</b></div><div><small>Grup terakhir</small><b>' + (grup ? '<a class="tautan" href="#/grup/' + e(grup.id) + '">' + e(grup.nama) + '</a>' : '—') + '</b></div>' +
      '<div><small>Status data</small>' + U.status(p.statusData) + '</div><div><small>Penanggung jawab</small><b>' + (p.pj ? e(pengguna(p.pj)) : '—') + '</b></div></div>';
    h += Bar.html('tahapan-profil', 'tahapan', thp.langkah.map(function (l, i) {
      var k = i === kini ? 'kini' : thp.selesai[i] ? 'lewat' : '';
      return '<div class="thp ' + k + '">' + (thp.selesai[i] ? ikon('circle-check', 'kecil') : '') + e(l) + '</div>';
    }).join('') + (thp.jenis === 'jamaah' || agtAktif ? '<div class="thp thp-anggota' + (agtAktif ? ' lewat' : '') + '">' + ikon('id-card', 'kecil') + (agtAktif ? e(U.jenisAnggota(inf.anggota.jenis)) : inf.anggota ? 'Keanggotaan nonaktif' : 'Belum anggota Shahib') + '</div>' : ''), { atr: 'role="group" aria-label="Tahapan"' });
    var tabs = [['ringkasan', 'Ringkasan'], ['keluarga', 'Keluarga'], ['riwayat', 'Riwayat'], ['berkas', 'Berkas'], ['anggota', 'Keanggotaan & poin']];
    if (Sesi.op() || Sesi.dir()) tabs.push(['perubahan', 'Perubahan']);
    if (!tabs.some(function (x) { return x[0] === R.tab; })) R.tab = 'ringkasan';
    h += Bar.html('tab-profil', 'tab-pil', tabs.map(function (x) { return '<button type="button" role="tab" data-ra="tab:' + x[0] + '" class="' + (R.tab === x[0] ? 'aktif' : '') + '" aria-selected="' + (R.tab === x[0]) + '">' + x[1] + '</button>'; }).join(''), { atr: 'role="tablist" aria-label="Rincian profil"' });
    h += '<div data-tab-isi>' + isiTab(p, inf) + '</div></div>';
    return h;
  };

  function isiTab(p, inf) {
    switch (R.tab) {
      case 'keluarga': return tabKeluarga(p);
      case 'riwayat': return tabRiwayat(p, inf);
      case 'berkas': return '<div data-berkas>' + MR.UI.kerangka('tabel') + '</div>';
      case 'anggota': return tabAnggota(p, inf);
      case 'perubahan': return '<div data-log>' + MR.UI.kerangka('tabel') + '</div>';
      default: return tabRingkasan(p, inf);
    }
  }

  /* ---------- tab Ringkasan ---------- */
  function tabRingkasan(p, inf) {
    var t = Data.T(), tampil = Data.pengaturanJson('tampilan', {}) || {};
    var urut = (tampil.urutanKartu && tampil.urutanKartu.length ? tampil.urutanKartu : KARTU).filter(function (k) { return KARTU.indexOf(k) > -1; });
    KARTU.forEach(function (k) { if (urut.indexOf(k) < 0) urut.push(k); });
    var sembunyi = tampil.sembunyiKartu || [];
    var kartu = {
      kontak: function () {
        var nik = p.nik ? (R.nikTerbuka ? e(p.nik) : e(B.samarkanNik(p.nik))) : '';
        return '<div class="ki"><div class="ki-kepala">' + ikon('phone') + '<h3>Kontak</h3>' + ((Sesi.op() || Sesi.rm()) ? '<button type="button" class="ikon-aksi" data-ra="hp" aria-label="Ubah nomor HP">' + ikon('pencil', 'kecil') + '</button>' : '') + '</div>' +
          '<div class="bi"><small>Nomor HP / WhatsApp</small><div class="nilai fleks">' + (p.hp ? '<span class="tumbuh angka">' + e(B.fmtHp(p.hp)) + '</span><a class="ikon-aksi" href="tel:' + e(B.normHp(p.hp)) + '" aria-label="Telepon">' + ikon('phone', 'kecil') + '</a><button type="button" class="ikon-aksi emas" data-ra="wa" aria-label="WhatsApp">' + ikon('message-circle', 'kecil') + '</button>' : '<span class="redup">Belum ada</span>') + '</div></div>' +
          '<div class="bi"><small>NIK</small><div class="nilai fleks">' + (p.nik ? '<span class="angka tumbuh">' + nik + '</span><button type="button" class="ikon-aksi" data-ra="nik" aria-label="' + (R.nikTerbuka ? 'Samarkan' : 'Tampilkan') + ' NIK">' + ikon(R.nikTerbuka ? 'eye-off' : 'eye', 'kecil') + '</button>' : '<span class="redup">Belum ada</span>') + '</div></div>' +
          '<div class="bi"><small>Tempat & tanggal lahir</small><div class="nilai">' + (p.tglLahir || p.tempatLahir ? e((p.tempatLahir ? B.judul(p.tempatLahir) + ', ' : '') + (p.tglLahir ? B.fmtTanggal(p.tglLahir) : '')) + (B.usiaOrang(p) != null ? ' <span class="redup">(' + B.usiaOrang(p) + ' th' + (p.wafat === 'WAFAT' ? ' saat wafat' : '') + ')</span>' : '') : '<span class="redup">Belum ada</span>') + '</div></div>' +
          '<div class="bi"><small>Alamat</small><div class="nilai">' + (p.alamat ? e(U.alamat(p.alamat)) + (p.kabupaten && U.alamat(p.alamat).toUpperCase().indexOf(p.kabupaten.replace(/^(Kab\.|Kota) /, '').toUpperCase()) < 0 ? ', ' + e(p.kabupaten) : '') : '<span class="redup">Belum ada</span>') + '</div></div>' +
          (Sesi.op() ? '<div class="bi"><small>Google Kontak</small><div class="nilai fleks"><span class="tumbuh">' + (p.kontakId ? e(TautanKontak.nama(p.kontakId) || 'Tertaut') : '<span class="redup">Belum tertaut</span>') + '</span><button type="button" class="btn kecil" data-ra="tautan">' + ikon(p.kontakId ? 'pencil' : 'link-2', 'kecil') + (p.kontakId ? 'Ubah tautan' : 'Tautkan') + '</button></div></div>' : '') + '</div>';
      },
      langkah: function () {
        var L = langkah(p, inf);
        var h = '<div class="ki"><div class="ki-kepala">' + ikon('circle-check') + '<h3>Langkah Berikutnya</h3>' + (L.length ? '<span class="chip waktu">' + L.length + '</span>' : '') + '</div>';
        if (!L.length) return h + '<p class="redup">Tidak ada yang perlu ditindaklanjuti.' + (p.wafat ? '' : ' Data jamaah ini sudah rapi.') + '</p></div>';
        var a = L[0];
        h += '<div class="langkah-utama"><b>' + e(a.judul) + '</b><small>' + e(a.sub) + '</small>' + a.aksi.map(function (x) { return '<button type="button" class="btn ' + (x[2] || '') + '" data-ra="' + x[1] + '">' + e(x[0]) + '</button>'; }).join('') + '</div>';
        L.slice(1, 4).forEach(function (x) { h += '<button type="button" class="langkah-lain" data-ra="' + x.aksi[0][1] + '"><span class="tumbuh"><b>' + e(x.judul) + '</b><small>' + e(x.sub) + '</small></span>' + ikon('chevron-right') + '</button>'; });
        if (L.length > 4) h += '<p class="redup teks-kecil" style="margin-top:10px">+' + (L.length - 4) + ' langkah lain</p>';
        return h + '</div>';
      },
      kelengkapan: function () {
        var k = B.daftarKurang(p, inf.perlu), n = +p.skor || 0, kel = 2 * Math.PI * 56;
        return '<div class="ki"><div class="ki-kepala">' + ikon('badge-check') + '<h3>Kelengkapan</h3></div>' +
          '<div class="gauge-besar"><svg viewBox="0 0 132 132"><circle class="jalur" cx="66" cy="66" r="56"/><circle class="busur" data-gauge="' + n + '" cx="66" cy="66" r="56" stroke-dasharray="' + kel.toFixed(1) + '" stroke-dashoffset="' + kel.toFixed(1) + '"/></svg><div><span><b>' + n + '</b><small>dari 100</small></span></div></div>' +
          (k.length ? '<small class="redup">Yang masih kurang:</small><ul class="daftar-kurang">' + k.slice(0, 6).map(function (x) { return '<li>' + ikon('circle-alert') + '<span>' + e(x) + '</span></li>'; }).join('') + (k.length > 6 ? '<li class="redup">+' + (k.length - 6) + ' lainnya</li>' : '') + '</ul>' : '<ul class="daftar-kurang"><li class="ok">' + ikon('circle-check') + '<span>' + (inf.perlu === 'TAKLIM' ? 'Data peserta taklim lengkap.' : 'Isian wajib dan berkas yang diminta lengkap.') + '</span></li></ul>') +
          (inf.perlu !== 'PENUH' ? '<p class="redup teks-kecil" style="margin-top:10px">' + (inf.perlu === 'TAKLIM' ? 'Peserta taklim cukup nama, HP, jenis kelamin, dan tanggal lahir.' : 'Paspor dan vaksin baru diminta setelah masuk grup keberangkatan.') + '</p>' : '') + '</div>';
      },
      paspor: function () {
        var g = inf.mendatang ? inf.mendatang.g : inf.terakhir ? inf.terakhir.g : null;
        return '<div class="ki"><div class="ki-kepala">' + ikon('plane') + '<h3>Paspor dan Keberangkatan</h3></div><dl class="bi-dua">' +
          '<dt>Nomor paspor</dt><dd class="angka">' + U.nilai(p.paspor) + '</dd><dt>Kota terbit</dt><dd>' + U.nilai(p.pasporKota && B.judul(p.pasporKota)) + '</dd>' +
          '<dt>Berlaku hingga</dt><dd>' + (p.pasporHabis ? e(U.tgl(p.pasporHabis)) : '<span class="redup">—</span>') + '</dd>' +
          (inf.paspor ? '<dt></dt><dd><span class="status kurang">' + e(inf.paspor.tingkat === 'habis' ? 'Sudah habis' : 'Kurang dari ' + Data.T().batasPaspor + ' bulan') + '</span></dd>' : '') +
          '<dt>' + (inf.mendatang ? 'Akan berangkat' : 'Grup terakhir') + '</dt><dd>' + (g ? '<a class="tautan" href="#/grup/' + e(g.id) + '">' + e(g.nama) + '</a>' : '<span class="redup">—</span>') + '</dd>' +
          (g ? '<dt>Tanggal</dt><dd>' + e(U.tgl(g.tanggal)) + '</dd>' + (g.maskapai ? '<dt>Maskapai</dt><dd>' + e(g.maskapai) + (g.penerbangan ? ' · ' + e(g.penerbangan) : '') + '</dd>' : '') + (g.hotelMakkah ? '<dt>Hotel Makkah</dt><dd>' + e(g.hotelMakkah) + '</dd>' : '') + (g.hotelMadinah ? '<dt>Hotel Madinah</dt><dd>' + e(g.hotelMadinah) + '</dd>' : '') + (!g.hotelMakkah && !g.hotelMadinah && g.hotel ? '<dt>Hotel</dt><dd>' + e(g.hotel) + '</dd>' : '') : '') +
          '<dt>Berangkat</dt><dd>' + inf.kali + ' kali</dd></dl></div>';
      },
      linimasa: function () {
        var ev = [];
        inf.riwayat.forEach(function (r) { ev.push({ t: r.tanggal, b: (r.tanggal >= Data.T().hari ? 'Akan berangkat: ' : 'Berangkat Umrah: ') + (r.g.nama || r.s.grupId), s: U.tgl(r.tanggal) + ' · ' + U.peran(r.peran), u: r.tanggal >= Data.T().hari }); });
        if (p.dibuat) ev.push({ t: String(p.dibuat).slice(0, 10), b: 'Profil dibuat', s: U.waktu(p.dibuat) + (p.dibuatOleh ? ' · ' + pengguna(p.dibuatOleh) : '') });
        ev.sort(function (a, b) { return a.t < b.t ? 1 : -1; });
        if (p.diubah && p.diubahOleh) ev.unshift({ t: '', b: 'Terakhir diubah', s: U.waktu(new Date(+p.diubah + 7 * 3600e3).toISOString().replace('T', ' ').slice(0, 16)) + ' · ' + pengguna(p.diubahOleh) });
        return '<div class="ki"><div class="ki-kepala">' + ikon('history') + '<h3>Linimasa</h3>' + ((Sesi.op() || Sesi.dir()) ? '<button type="button" class="btn kecil" data-ra="tab:perubahan">Semua</button>' : '') + '</div><ul class="linimasa">' +
          ev.slice(0, 6).map(function (x, i) { return '<li class="' + (i === 0 || x.u ? 'utama' : '') + '"><b>' + e(x.b) + '</b><small>' + e(x.s) + '</small></li>'; }).join('') + '</ul></div>';
      },
      keluarga: function () {
        var t2 = Data.T(), rel = t2.hub.get(p.id) || [], aj = p.diajakOleh ? profil(p.diajakOleh) : null, diajak = (t2.diajak.get(p.id) || []).map(profil).filter(Boolean);
        var h = '<div class="ki"><div class="ki-kepala">' + ikon('users') + '<h3>Keluarga</h3>' + (Sesi.op() ? '<button type="button" class="ikon-aksi" data-ra="tautkan" aria-label="Tautkan keluarga">' + ikon('plus', 'kecil') + '</button>' : '') + '</div>';
        h += rel.length ? rel.slice(0, 4).map(function (r) { var x = profil(r.lain); return orangMini(x, r.jenis, r.lain); }).join('') : '<p class="redup teks-kecil">Belum ada keluarga yang ditautkan.</p>';
        if (rel.length > 4) h += '<button type="button" class="btn kecil" data-ra="tab:keluarga">Lihat semua (' + rel.length + ')</button>';
        h += '<div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--garis)"><small class="redup">Diajak oleh</small>' + (aj ? orangMini(aj, aj.id, aj.id) : '<p class="teks-kecil redup">—</p>') + '</div>';
        if (diajak.length) h += '<small class="redup">Mengajak ' + diajak.length + ' jamaah</small><div class="baris bungkus" style="margin-top:6px">' + diajak.slice(0, 6).map(function (x) { return '<a class="chip" href="#/jamaah/' + e(x.id) + '">' + e(B.judul(U.nm(x)).split(' ').slice(0, x.wafat === 'WAFAT' ? 3 : 2).join(' ')) + '</a>'; }).join('') + '</div>';
        return h + '</div>';
      }
    };
    return '<div class="grid-kartu">' + urut.filter(function (k) { return sembunyi.indexOf(k) < 0; }).map(function (k) { return kartu[k](); }).join('') + '</div>';
  }
  function orangMini(x, sub, id) {
    if (!x) return '<div class="orang-mini">' + U.avatar({ nama: '?' }, 'kecil') + '<span class="tumbuh"><b>Profil tidak tersedia</b><small>' + e(id) + '</small></span></div>';
    return '<a class="orang-mini" href="#/jamaah/' + e(x.id) + '">' + U.avatar(x, 'kecil') + '<span class="tumbuh"><b>' + e(U.nm(x)) + '</b><small>' + e(sub) + '</small></span>' + ikon('chevron-right', 'kecil') + '</a>';
  }

  /* ---------- tab Keluarga ---------- */
  function tabKeluarga(p) {
    var rel = Data.T().hub.get(p.id) || [];
    var h = '<div class="ki"><div class="ki-kepala">' + ikon('users') + '<h3>Anggota keluarga</h3>' + (Sesi.op() ? '<button type="button" class="btn kecil primer" data-ra="tautkan">' + ikon('plus') + 'Tautkan keluarga</button>' : '') + '</div>';
    if (!rel.length) return h + U.kosong('users', 'Belum ada keluarga yang ditautkan', 'Hubungan cukup diisi sekali. Profil yang ditautkan otomatis menampilkan hubungan kebalikannya.') + '</div>';
    h += '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Nama</th><th>Hubungan</th><th>ID profil</th><th>Keterangan</th><th></th></tr></thead><tbody>' + rel.map(function (r) {
      var x = profil(r.lain);
      return '<tr><td class="utama-m" data-l="Nama"><a class="baris" href="#/jamaah/' + e(r.lain) + '">' + U.avatar(x || { nama: '?' }, 'kecil') + '<b>' + e(x ? U.nm(x) : r.lain) + '</b></a></td><td data-l="Hubungan">' + e(r.jenis) + '</td><td data-l="ID" class="angka">' + e(r.lain) + '</td><td data-l="Keterangan">' + U.nilai(r.ket) + '</td>' +
        '<td data-l="">' + (Sesi.op() ? '<button type="button" class="btn kecil bahaya" data-ra="lepas:' + e(r.hubId) + '">' + ikon('unlink', 'kecil') + 'Lepas</button>' : '') + '</td></tr>';
    }).join('') + '</tbody></table></div></div>';
    return h;
  }

  /* ---------- tab Riwayat ---------- */
  function tabRiwayat(p, inf) {
    var h = '<div class="ki"><div class="ki-kepala">' + ikon('plane-takeoff') + '<h3>Riwayat keberangkatan</h3>' + (Sesi.op() ? '<button type="button" class="btn kecil primer" data-ra="kegrup">' + ikon('plus') + 'Tambahkan ke grup</button>' : '') + '</div>';
    if (!inf.riwayat.length) return h + U.kosong('plane', 'Belum pernah tercatat berangkat', 'Tambahkan ke grup keberangkatan bila jamaah sudah mendaftar.') + '</div>';
    h += '<div class="tabel-wadah"><table class="tabel responsif"><thead><tr><th>Grup</th><th>Tanggal</th><th>Peran</th><th>Paket</th><th>Kamar</th><th>Hubungan di manifest</th></tr></thead><tbody>' + inf.riwayat.map(function (r) {
      return '<tr><td class="utama-m" data-l="Grup"><a class="tautan" href="#/grup/' + e(r.g.id || r.s.grupId) + '"><b>' + e(r.g.nama || r.s.grupId) + '</b></a></td><td data-l="Tanggal">' + e(U.tgl(r.tanggal)) + (r.tanggal >= Data.T().hari ? ' <span class="chip waktu">Akan datang</span>' : '') + '</td>' +
        '<td data-l="Peran">' + e(U.peran(r.peran)) + '</td><td data-l="Paket">' + U.nilai(r.s.paket) + '</td><td data-l="Kamar">' + U.nilai(r.s.kamar) + '</td><td data-l="Hubungan">' + U.nilai(r.s.hubungan) + '</td></tr>';
    }).join('') + '</tbody></table></div></div>';
    return h;
  }

  /* ---------- tab Keanggotaan & poin (Rilis 4–6) ---------- */
  function tabAnggota(p, inf) {
    var L = Data.L(), ag = inf.anggota, aktif = ag && ag.status === 'AKTIF', op = Sesi.op(), rm = Sesi.rm(), dir = Sesi.dir();
    var pj = (L.pjProfil.get(p.id) || [])[0], menunggu = pj && pj.status === 'MENUNGGU';
    var calon = inf.label.indexOf('ALUMNI') > -1 || inf.label.indexOf('TAKLIM') > -1, agen = inf.label.indexOf('AGEN') > -1;
    var pn = L.poin.get(p.id) || { aktif: 0, tertahan: 0, list: [] }, st = L.setoran.get(p.id) || [], fu = (L.fu.get(p.id) || [])[0];
    var ak = DB.t.AkunPortal.get(p.id);
    var h = '<div class="grid-kartu dua">';
    /* keanggotaan */
    h += '<div class="ki"><div class="ki-kepala">' + ikon('id-card') + '<h3>Keanggotaan Shahib</h3>' + (ag && !rm ? '<a class="btn kecil" style="margin-left:auto" href="#/anggota/' + e(ag.kodeIti) + '">Buka</a>' : '') + '</div>';
    if (ag) {
      h += '<dl class="bi-dua"><dt>Kode anggota</dt><dd class="angka">' + e(B.kodeAnggota(ag)) + '</dd>' + (ag.kodeLama || ag.nomorLama ? '<dt>Kode/nomor lama</dt><dd class="angka">' + e([ag.kodeLama.split(',').join(', '), ag.nomorLama].filter(Boolean).join(' · ')) + '</dd>' : '') + '<dt>Jenis</dt><dd>' + e(U.jenisAnggota(ag.jenis)) + '</dd><dt>Status</dt><dd>' + (aktif ? '<span class="status lengkap">Aktif</span>' : '<span class="status kurang">Nonaktif</span>' + (p.wafat === 'WAFAT' ? ' <span class="redup teks-kecil">karena wafat</span>' : '')) + '</dd>' +
        '<dt>Bergabung</dt><dd>' + e(U.tgl(ag.tanggalAktif)) + '</dd>' + (op || dir ? '<dt>Rekening BSI</dt><dd>' + U.nilai(ag.rekeningBsi, 'Belum diisi') + '</dd>' : '') + '</dl>';
      if (op) h += '<div class="baris bungkus" style="margin-top:12px">' + (aktif && ag.jenis === 'MEMBERSHIP' ? '<button type="button" class="btn kecil" data-ra="agt-jenis">' + ikon('repeat', 'kecil') + 'Ubah ke Travelpreneur</button>' : '') +
        '<button type="button" class="btn kecil" data-ra="agt-rekening">' + ikon('landmark', 'kecil') + 'Rekening BSI</button>' + (!aktif && !p.wafat ? '<button type="button" class="btn kecil primer" data-ra="agt-aktifkan">Aktifkan kembali</button>' : '') + '</div>';
    } else {
      h += '<p class="redup" style="margin-bottom:12px">' + (calon ? 'Alumni atau Taklim ini dapat menjadi Shahib Membership.' : agen ? 'Agen ini dapat diaktifkan menjadi Shahib Travelpreneur.' : 'Shahib Membership untuk Alumni dan Taklim; Shahib Travelpreneur untuk agen.') + '</p>';
      if (menunggu) h += '<p class="pemberitahuan">' + ikon('hourglass') + 'Pengajuan ' + e(pj.id) + ' (' + e(U.jenisAnggota(pj.jenis)) + ') menunggu verifikasi.' + (op ? ' <a href="#/verifikasi/' + e(pj.id) + '">Buka</a>' : '') + '</p>';
      else if (pj && pj.status === 'DITOLAK') h += '<p class="pemberitahuan">' + ikon('circle-x') + 'Pengajuan terakhir ditolak: ' + e(pj.catatan) + '</p>';
      h += '<div class="baris bungkus" style="margin-top:12px">' + (op && !p.wafat ? '<button type="button" class="btn kecil primer" data-ra="agt-aktifkan">' + ikon('badge-check', 'kecil') + 'Aktifkan</button>' : '') +
        (rm && calon && !menunggu && !p.wafat ? '<button type="button" class="btn kecil primer" data-ra="agt-ajukan">' + ikon('send', 'kecil') + 'Ajukan aktivasi</button>' : '') + '</div>';
    }
    h += '</div>';
    /* ID Card */
    if (aktif) h += '<div class="ki"><div class="ki-kepala">' + ikon('badge') + '<h3>ID Card</h3><button type="button" class="btn kecil" style="margin-left:auto" data-ra="idcard">' + ikon('download', 'kecil') + 'Unduh</button></div><div class="kartu-id mini" data-kartu-mini></div></div>';
    /* poin */
    h += '<div class="ki"><div class="ki-kepala">' + ikon('award') + '<h3>Poin loyalitas</h3>' + (pn.list.length && !rm ? '<a class="btn kecil" style="margin-left:auto" href="#/poin/riwayat/' + e(p.id) + '">Rincian</a>' : '') + '</div>' +
      '<div class="ringkas-mini"><div><small>' + (pn.beku ? 'Dibekukan' : 'Aktif') + '</small><b>' + U.angka(pn.beku || pn.aktif) + '</b></div><div><small>Tertahan</small><b>' + U.angka(pn.tertahan) + '</b></div></div>' +
      (pn.siklus && aktif && !rm ? '<p class="redup teks-kecil" style="margin-top:8px">Masa tukar berakhir ' + e(U.tgl(pn.siklus.akhir)) + ' · sisa ' + U.angka(pn.siklus.sisa) + ' hari.</p>' : '') +
      (pn.beku ? '<p class="redup teks-kecil" style="margin-top:8px">' + (p.wafat === 'WAFAT' ? 'Poin dibekukan: tidak hangus dan tidak dialihkan.' : 'Keanggotaan nonaktif: poin dibekukan, tidak hilang.') + '</p>' : '') +
      (pn.tertahan && !aktif && !p.wafat ? '<p class="redup teks-kecil" style="margin-top:8px">Poin tertahan menjadi aktif saat menjadi anggota.</p>' : '') +
      (pn.list.length ? '<ul class="daftar-poin">' + pn.list.slice().sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; }).slice(0, 4).map(function (x) { return '<li><span class="tumbuh">' + e(B.SUMBER_POIN[x.sumber] || x.sumber) + '<small>' + e(U.tgl(x.tanggal)) + (x.keterangan ? ' · ' + e(x.keterangan) : '') + '</small></span><b>' + (+x.jumlah > 0 ? '+' : '') + U.angka(x.jumlah) + '</b></li>'; }).join('') + '</ul>' : '<p class="redup teks-kecil" style="margin-top:8px">Belum ada poin.</p>') + '</div>';
    /* follow up */
    h += '<div class="ki"><div class="ki-kepala">' + ikon('phone-call') + '<h3>Follow up</h3><a class="btn kecil" style="margin-left:auto" href="#/followup/' + e(p.id) + '">' + ((op || rm) && !p.wafat ? 'Catat' : 'Buka') + '</a></div>' +
      (fu ? '<p><b>' + e((W.Layanan && Layanan.STATUS_FU[fu.status]) || fu.status) + '</b> · ' + e(fu.cara) + '</p><p class="redup teks-kecil">' + e(U.tgl(fu.tanggal)) + ' · ' + e(pengguna(fu.oleh)) + (fu.jadwalBerikutnya ? ' · berikutnya ' + e(U.tgl(fu.jadwalBerikutnya)) : '') + '</p>' : '<p class="redup">Belum pernah di-follow up.</p>') + '</div>';
    /* setoran */
    if (!rm) {
      var tot = { TABUNGAN: 0, DP: 0 }; st.forEach(function (x) { if (x.status === 'SAH') tot[x.jenis] = (tot[x.jenis] || 0) + (+x.nominal || 0); });
      h += '<div class="ki"><div class="ki-kepala">' + ikon('wallet') + '<h3>Setoran</h3>' + (op ? '<button type="button" class="btn kecil" style="margin-left:auto" data-ra="setoran-baru">' + ikon('plus', 'kecil') + 'Catat</button>' : '') + '</div>' +
        '<div class="ringkas-mini"><div><small>Tabungan</small><b>' + e(U.rupiah(tot.TABUNGAN)) + '</b></div><div><small>DP</small><b>' + e(U.rupiah(tot.DP)) + '</b></div></div>' +
        (st.length ? '<a class="tautan teks-kecil" style="display:inline-block;margin-top:8px" href="#/setoran/' + e(p.id) + '">' + st.length + ' setoran · lihat riwayat</a>' : '<p class="redup teks-kecil" style="margin-top:8px">Belum ada setoran.</p>') + '</div>';
      /* kehadiran majelis */
      var rh = Majelis.riwayatOrang(p.id);
      h += '<div class="ki"><div class="ki-kepala">' + ikon('calendar-check') + '<h3>Kehadiran majelis</h3><span class="chip isi" style="margin-left:auto">Hadir ' + rh.hadir + ' dari ' + rh.daftar.length + '</span></div>' +
        (rh.daftar.length ? '<ul class="daftar-poin">' + rh.daftar.slice(0, 5).map(function (x) { return '<li><span class="tumbuh"><a href="#/majelis/' + e(x.a.id) + '">' + e(x.a.nama) + '</a><small>' + e(U.tgl(x.a.tanggal)) + '</small></span><span class="status ' + x.warna + '">' + e(x.teks) + '</span></li>'; }).join('') + '</ul><button type="button" class="btn kecil lebar-penuh" style="margin-top:10px" data-ra="riwayat-hadir">' + ikon('history', 'kecil') + 'Lihat semua riwayat</button>' : '<p class="redup teks-kecil">Belum pernah tercatat hadir.</p>') + '</div>';
    }
    /* akun portal */
    if (op && (aktif || agen) && p.wafat !== 'WAFAT') {
      h += '<div class="ki"><div class="ki-kepala">' + ikon('smartphone') + '<h3>Akun Portal Anggota</h3></div>' +
        (ak ? '<p>' + (ak.aktif === 'YA' ? '<span class="status lengkap">Aktif</span>' : '<span class="status kurang">Nonaktif</span>') + ' <span class="redup teks-kecil">' + (ak.terakhirMasuk ? 'Terakhir masuk ' + e(U.waktu(ak.terakhirMasuk)) : 'Belum pernah masuk') + '</span></p>' +
          '<div class="baris bungkus" style="margin-top:10px"><button type="button" class="btn kecil" data-ra="portal-reset">' + ikon('key-round', 'kecil') + 'Reset password</button><button type="button" class="btn kecil" data-ra="portal-status">' + (ak.aktif === 'YA' ? 'Nonaktifkan' : 'Aktifkan') + '</button></div>' :
          '<p class="redup teks-kecil" style="margin-bottom:10px">Anggota masuk portal dengan nomor HP. Password sementara dibuat di sini.</p><button type="button" class="btn kecil primer" data-ra="portal-buat"' + (B.hpValid(p.hp) ? '' : ' disabled title="Lengkapi nomor HP dulu"') + '>' + ikon('user-round-plus', 'kecil') + 'Buat akun portal</button>') + '</div>';
    }
    return h + '</div>';
  }

  /* ---------- isian yang dimuat dari server ---------- */
  function muatBerkas(wadah, p, segar) {
    API.Q('berkas.daftar', { pemilik: 'PROFIL', pemilikId: p.id }, { segar: segar, umur: 15000, saatBerubah: function (d) { if (wadah.isConnected) gambarBerkas(wadah, p, d); } })
      .then(function (d) { if (wadah.isConnected) gambarBerkas(wadah, p, d); })
      .catch(function (er) { if (wadah.isConnected) wadah.innerHTML = U.kosong('triangle-alert', 'Daftar berkas gagal dimuat', er.message, '<button type="button" class="btn kecil" data-ra="tab:berkas">Coba lagi</button>'); });
  }
  function gambarBerkas(wadah, p, list) {
    var aktif = {}, lama = [];
    list.forEach(function (b) { if (b.aktif === 'YA') (aktif[b.jenis] = aktif[b.jenis] || []).push(b); else lama.push(b); });
    var op = Sesi.op(), tanda = B.berkasTanda(p);
    function slot(j) {
      var b = (aktif[j] || [])[0], label = B.BERKAS_PROFIL[j], t = tanda[j], fotoAda = j === 'FOTO' && (p.fotoKecilId || p.fotoId);
      var cek = op && (!b || t) && !fotoAda ? '<label class="cek-tanda" title="' + (t ? 'Batalkan tanda' : 'Hitung ada walau berkas tidak diunggah') + '"><input type="checkbox" data-tanda="' + j + '"' + (t ? ' checked' : '') + '><span>Ada tanpa berkas</span></label>' : '';
      return '<div class="slot-berkas ' + (b || fotoAda ? '' : t ? 'tanda' : 'kosong') + '"><div class="pratinjau">' + (fotoAda ? '<span class="av sedang" data-foto="' + e(p.fotoKecilId || p.fotoId) + '">' + e(B.inisial(p.nama)) + '</span>' : ikon(b ? (b.mime === 'application/pdf' ? 'file-text' : 'image') : t ? 'circle-check' : 'upload', 'besar')) + '</div>' +
        '<div><b>' + e(label) + '</b><br><small>' + (b ? 'Versi ' + (b.versi || 1) + ' · ' + e(U.waktu(b.dibuat)) : t ? 'Ada (tanpa berkas)' : 'Belum diunggah') + '</small>' +
        (t ? '<button type="button" class="catatan-tanda-tombol" data-ra="tanda-catatan:' + j + '"' + (op ? '' : ' disabled') + '>' + U.htmlTanda(t) + '</button>' : '') + '</div>' + cek +
        '<div class="baris">' + (b ? '<button type="button" class="btn kecil" data-ra="lihat:' + e(b.id) + '">' + ikon('eye', 'kecil') + 'Lihat</button>' : '') +
        (op ? '<button type="button" class="btn kecil ' + (b ? 'ikon' : 'primer') + '" data-ra="unggah:' + j + '" aria-label="Unggah ' + e(label) + '" title="' + (b ? 'Ganti (versi lama disimpan)' : 'Unggah') + '">' + ikon(b ? 'refresh-cw' : 'upload', 'kecil') + (b ? '' : 'Unggah') + '</button>' +
          '<button type="button" class="btn kecil ikon" data-ra="kamera:' + j + '" aria-label="Ambil dari kamera">' + ikon('camera', 'kecil') + '</button>' : '') + '</div></div>';
    }
    var h = '<div class="ki"><div class="ki-kepala">' + ikon('folder') + '<h3>Berkas utama</h3><span class="redup teks-kecil">JPG, PNG, atau PDF · maks. 10 MB</span></div><div class="grid-berkas">' + B.BERKAS_UTAMA.map(slot).join('') + '</div></div>';
    h += '<div class="ki" style="margin-top:16px"><div class="ki-kepala">' + ikon('folder-open') + '<h3>Berkas opsional</h3></div><div class="grid-berkas">' + slot('PERJANJIAN') + slot('TABUNGAN') +
      (aktif.LAINNYA || []).map(function (b) { return '<div class="slot-berkas"><div class="pratinjau">' + ikon('file', 'besar') + '</div><div><b>' + e(b.keterangan || 'Lainnya') + '</b><br><small>' + e(U.waktu(b.dibuat)) + '</small></div><div class="baris"><button type="button" class="btn kecil" data-ra="lihat:' + e(b.id) + '">' + ikon('eye', 'kecil') + 'Lihat</button>' + (op ? '<button type="button" class="btn kecil ikon" data-ra="nonaktif:' + e(b.id) + '" aria-label="Arsipkan berkas">' + ikon('archive', 'kecil') + '</button>' : '') + '</div></div>'; }).join('') +
      (op ? '<button type="button" class="slot-berkas kosong" data-ra="unggah:LAINNYA" style="cursor:pointer;align-items:center;justify-content:center;font:inherit">' + ikon('plus', 'besar') + '<b>Tambah berkas lain</b></button>' : '') + '</div></div>';
    if (lama.length) h += '<details class="ki" style="margin-top:16px"><summary style="cursor:pointer;font-weight:700">Versi lama (' + lama.length + ')</summary><div style="margin-top:10px">' + lama.map(function (b) {
      return '<div class="arsip-baris"><span class="tanda-ada tidak">' + ikon('history', 'kecil') + '</span><span class="tumbuh"><b>' + e(b.nama) + '</b><br><small class="redup">' + e(U.waktu(b.dibuat)) + ' · ' + e(pengguna(b.oleh)) + '</small></span><button type="button" class="btn kecil" data-ra="lihat:' + e(b.id) + '">Lihat</button>' + (op ? '<button type="button" class="btn kecil ikon bahaya" data-ra="hapus-berkas:' + e(b.id) + '" aria-label="Hapus permanen ' + e(b.nama) + '" title="Hapus permanen">' + ikon('trash-2', 'kecil') + '</button>' : '') + '</div>';
    }).join('') + '</div></details>';
    wadah.innerHTML = h; wadah._list = list;
    Foto.isi(wadah);
    if (!wadah._tandaTerpasang) {
      wadah._tandaTerpasang = true;
      wadah.addEventListener('click', function (ev) {
        var c = ev.target.closest('input[data-tanda]'); if (!c) return;
        ev.preventDefault();
        var P = profil(p.id); if (!P) return;
        var j = c.getAttribute('data-tanda'), t = B.berkasTanda(P)[j];
        U.tandaBerkas({ pemilik: 'PROFIL', pemilikId: P.id, jenis: j, label: B.BERKAS_PROFIL[j], tanda: t, ada: !t }).then(function (r) { if (r) MR.Router.segarkanDiam(); });
      });
    }
  }
  function muatLog(wadah, p) {
    API.Q('log.daftar', { filter: { entitasId: p.id } }, { umur: 20000 }).then(function (d) {
      if (!wadah.isConnected) return;
      if (!d.baris.length) { wadah.innerHTML = '<div class="ki">' + U.kosong('history', 'Belum ada perubahan tercatat') + '</div>'; return; }
      wadah.innerHTML = '<div class="ki"><ul class="linimasa">' + d.baris.map(function (l) {
        var detail = '';
        try { var a = JSON.parse(l.lama || '{}'), b = JSON.parse(l.baru || '{}'); detail = Object.keys(b).map(function (k) { return (Wafat.kolom(k) || B.BIDANG[k] || k) + ': ' + (a[k] || '—') + ' → ' + (b[k] || '—'); }).join(' · '); } catch (x) { }
        return '<li><b>' + e(Wafat.teks(l.ringkasan, p.id) || l.aksi) + '</b><small>' + e(U.waktu(l.waktu)) + ' · ' + e(pengguna(l.user)) + ' · ' + e(l.aksi) + '</small>' + (detail ? '<div class="teks-kecil" style="margin-top:4px">' + e(detail) + '</div>' : '') + '</li>';
      }).join('') + '</ul></div>';
    }).catch(function (er) { if (wadah.isConnected) wadah.innerHTML = U.kosong('triangle-alert', 'Log gagal dimuat', er.message); });
  }

  /* ---------- pasang ke DOM & tangani aksi ---------- */
  R.pasang = function (wadah, id, o) {
    o = o || {};
    wadah.innerHTML = R.html(id, o);
    var p = profil(id); if (!p) return;
    Pustaka.buka(id);
    selesaiGambar(wadah, p);
    wadah._rincianOpsi = o;
    if (wadah._rincianTerpasang) return;
    wadah._rincianTerpasang = true;
    wadah.addEventListener('click', function (ev) {
      var t = ev.target.closest('[data-ra]'); if (!t || !wadah.contains(t)) return;
      var root = t.closest('[data-rincian]'), pid = root ? root.getAttribute('data-rincian') : id, P = profil(pid); if (!P) return;
      ev.preventDefault();
      aksi(t.getAttribute('data-ra'), P, t, wadah, wadah._rincianOpsi || o);
    });
  };
  function selesaiGambar(wadah, p) {
    Foto.isi(wadah);
    var g = wadah.querySelector('[data-gauge]');
    if (g) requestAnimationFrame(function () { requestAnimationFrame(function () { var k = 2 * Math.PI * 56; g.style.strokeDashoffset = String(k * (1 - (+g.getAttribute('data-gauge')) / 100)); }); });
    var bk = wadah.querySelector('[data-berkas]'); if (bk) muatBerkas(bk, p);
    var lg = wadah.querySelector('[data-log]'); if (lg) muatLog(lg, p);
    var km = wadah.querySelector('[data-kartu-mini]'), agm = Data.T().agt.get(p.id);
    if (km && agm) Kartu.pratinjau(km, Keanggotaan.kartuData(agm, p)).catch(function () { });
    var lengket = W.innerWidth < 600 ? U.lengket('<button type="button" class="btn primer" data-lk="wa">' + ikon('message-circle') + 'WhatsApp</button>' +
      ((Sesi.op() || Sesi.dir()) ? '<button type="button" class="btn" data-lk="pdf">' + ikon('file-text') + 'PDF</button>' : '') +
      (Sesi.op() ? '<button type="button" class="btn" data-lk="ubah">' + ikon('pencil') + 'Ubah</button><button type="button" class="btn ikon" data-lk="lain" aria-label="Tindakan lain">' + ikon('ellipsis') + '</button>' : '<button type="button" class="btn" data-lk="lain">' + ikon('ellipsis') + 'Lainnya</button>')) : null;
    if (lengket) lengket.onclick = function (ev) { var b = ev.target.closest('[data-lk]'); if (b) aksi(b.getAttribute('data-lk'), profil(p.id), b, wadah, {}); };
  }
  R.gambarUlangTab = function (wadah, id) {
    var p = profil(id), isi = wadah.querySelector('[data-tab-isi]'); if (!p || !isi) return;
    isi.innerHTML = isiTab(p, Data.T().info.get(p.id) || { label: [], riwayat: [] });
    wadah.querySelectorAll('.tab-pil button').forEach(function (b) { var on = b.getAttribute('data-ra') === 'tab:' + R.tab; b.classList.toggle('aktif', on); b.setAttribute('aria-selected', on); });
    selesaiGambar(wadah, p);
  };

  function aksi(a, p, el, wadah, o) {
    var bagian = a.split(':'), j = bagian[0], arg = bagian.slice(1).join(':');
    switch (j) {
      case 'riwayat-hadir': Majelis.tampilRiwayat(p.id); break;
      case 'tab': R.tab = arg; R.gambarUlangTab(wadah, p.id); break;
      case 'kembali': if (o.kembali) o.kembali(); else history.back(); break;
      case 'tutup': if (o.tutup) o.tutup(); break;
      case 'ubah': W.FormProfil.buka(p); break;
      case 'tambah': W.FormProfil.buka(null); break;
      case 'arsip': arsipkan(p); break;
      case 'muat': Data.sinkron({ diam: false }).then(function () { API.lupakan('berkas.daftar'); API.lupakan('log.daftar'); MR.Router.muatUlang(); MR.UI.toast('Data diperbarui.', 'ok'); }).catch(function (er) { MR.UI.galat(er); }); break;
      case 'pdf': W.Dok.lembarProfil(p); break;
      case 'wa': W.Pesan.wa(p); break;
      case 'ultah': W.Pesan.ultah(p); break;
      case 'hp': ubahHp(p); break;
      case 'kontak': location.hash = '#/kontak'; break;
      case 'nik': R.nikTerbuka = !R.nikTerbuka; R.gambarUlangTab(wadah, p.id); break;
      case 'cek': location.hash = '#/cek/' + arg; break;
      case 'tautkan': tautkan(p); break;
      case 'lepas': lepas(p, arg); break;
      case 'kegrup': keGrup(p); break;
      case 'unggah': case 'kamera': unggah(p, arg, j === 'kamera', wadah); break;
      case 'lihat': var list = (wadah.querySelector('[data-berkas]') || {})._list || [], b = list.filter(function (x) { return x.id === arg; })[0]; if (b) U.lihatBerkas(b); break;
      case 'nonaktif': nonaktifBerkas(p, arg, wadah); break;
      case 'hapus-berkas': hapusBerkas(p, arg, wadah); break;
      case 'idcard': var agx = Data.T().agt.get(p.id); if (agx && agx.status === 'AKTIF') Keanggotaan.menuKartu(el, agx, p); break;
      case 'agt-aktifkan': Keanggotaan.aktifkan(p); break;
      case 'agt-ajukan': Keanggotaan.ajukan(p); break;
      case 'agt-jenis': Keanggotaan.ubahJenis(Data.T().agt.get(p.id), p); break;
      case 'agt-rekening': Keanggotaan.rekening(Data.T().agt.get(p.id)); break;
      case 'portal-buat': Keanggotaan.akunPortal(p, false); break;
      case 'portal-reset': Keanggotaan.akunPortal(p, true); break;
      case 'portal-status': var akx = DB.t.AkunPortal.get(p.id); Keanggotaan.akunStatus(p, !(akx && akx.aktif === 'YA')); break;
      case 'setoran-baru': Layanan.catatSetoran(p); break;
      case 'tanda-catatan': if (Sesi.op()) U.tandaBerkas({ pemilik: 'PROFIL', pemilikId: p.id, jenis: arg, label: B.BERKAS_PROFIL[arg], tanda: B.berkasTanda(p)[arg], ada: true }).then(function (r) { if (r) MR.Router.segarkanDiam(); }); break;
      case 'tautan': TautanKontak.buka(p); break;
      case 'wafat-lapor': case 'wafat-ubah': Wafat.lapor(p); break;
      case 'wafat-sah': Wafat.sahkan(p); break;
      case 'wafat-tolak': Wafat.tolak(p); break;
      case 'wafat-peserta': Wafat.tindakPeserta(p, arg); break;
      case 'wafat-dana': Wafat.tindakDana(p); break;
      case 'wafat-hp': Wafat.pindahHp(p); break;
      case 'lain': menuLain(p, el); break;
    }
  }
  function menuLain(p, el) {
    var sem = Pustaka.disematkan(p.id), op = Sesi.op();
    U.menuTarik(el, [
      { label: sem ? 'Lepas sematan' : 'Sematkan', ikon: 'pin', fn: function () { var on = Pustaka.sematkan(p.id); MR.UI.toast(on ? 'Profil disematkan.' : 'Sematan dilepas.', 'ok'); MR.Router.segarkanDiam(); } },
      { label: 'Salin ID profil', ikon: 'copy', fn: function () { salin(p.id); } },
      { label: 'Salin nomor HP', ikon: 'phone', mati: !p.hp, fn: function () { salin(B.normHp(p.hp)); } },
      '-',
      { label: 'Ubah data', ikon: 'pencil', mati: !op, fn: function () { W.FormProfil.buka(p); } },
      { label: 'Gabungkan profil ganda…', ikon: 'git-merge', mati: !op, fn: function () { gabung(p); } },
      { label: 'Pratinjau PDF', ikon: 'file-text', mati: !(op || Sesi.dir()), fn: function () { W.Dok.lembarProfil(p); } },
      '-',
      (function () { var ag = Data.T().agt.get(p.id); return ag && ag.status === 'AKTIF' ? { label: 'Lihat di Anggota (' + B.kodeAnggota(ag) + ')', ikon: 'id-card', fn: function () { location.hash = '#/anggota/' + ag.kodeIti; } } : { label: 'Aktifkan keanggotaan…', ikon: 'badge-check', mati: !op || !!p.wafat, fn: function () { Keanggotaan.aktifkan(p); } }; })(),
      { label: 'Catat follow up', ikon: 'phone-call', mati: !(op || Sesi.rm()) || !!p.wafat, fn: function () { location.hash = '#/followup/' + p.id; } },
      { label: 'Catat setoran…', ikon: 'wallet', mati: !op, fn: function () { Layanan.catatSetoran(p); } },
      '-',
    ].concat(menuWafat(p), [
      { label: p.arsip === 'YA' ? 'Pulihkan' : 'Arsipkan', ikon: 'archive', mati: !op, fn: function () { arsipkan(p); } },
      { label: 'Hapus profil permanen', ikon: 'trash-2', bahaya: true, mati: !op, fn: function () { hapusProfil(p); } }
    ]));
  }
  function menuWafat(p) {
    var op = Sesi.op(), rm = Sesi.rm(); if (!op && !rm) return [];
    if (!p.wafat) return [{ label: 'Laporkan wafat…', ikon: 'flower-2', fn: function () { Wafat.lapor(p); } }, '-'];
    if (p.wafat === 'DILAPORKAN') return (op ? [{ label: 'Sahkan laporan wafat…', ikon: 'flower-2', fn: function () { Wafat.sahkan(p); } }, { label: 'Tolak laporan wafat…', ikon: 'circle-x', fn: function () { Wafat.tolak(p); } }] : [{ label: 'Ubah laporan wafat…', ikon: 'flower-2', mati: p.wafatOleh !== Sesi.pengguna.username, fn: function () { Wafat.lapor(p); } }]).concat('-');
    return (op ? [{ label: 'Ubah data wafat…', ikon: 'flower-2', fn: function () { Wafat.lapor(p); } }] : []).concat([{ label: 'Pindahkan nomor HP ke ahli waris…', ikon: 'user-check', mati: !B.hpValid(p.hp), fn: function () { Wafat.pindahHp(p); } }], op ? [{ label: 'Batalkan status wafat…', ikon: 'undo-2', bahaya: true, fn: function () { Wafat.batal(p); } }] : [], ['-']);
  }
  /* hapus permanen: untuk membetulkan salah input. Arsipkan tetap jalan untuk menyembunyikan. */
  function hapusProfil(p) {
    var t = Data.T(), L = Data.L(), ag = t.agt.get(p.id);
    var ikut = [[(t.pesertaProfil.get(p.id) || []).length, 'keikutsertaan grup'], [(L.fu.get(p.id) || []).length, 'catatan follow up'],
      [(L.setoran.get(p.id) || []).length, 'catatan setoran'], [(t.hub.get(p.id) || []).length, 'hubungan keluarga']]
      .filter(function (x) { return x[0]; }).map(function (x) { return x[0] + ' ' + x[1]; });
    var anggotaAktif = ag && ag.status === 'AKTIF';
    var m = MR.UI.modal({ judul: 'Hapus profil permanen?', sempit: true,
      isi: '<p><b>' + e(U.nm(p)) + '</b> (' + e(p.id) + ') dan berkasnya akan dihapus dari aplikasi, Log Aktivitas, dan Google Drive. <b>Tidak bisa dikembalikan.</b></p>' +
        (ikut.length ? '<p class="redup teks-kecil" style="margin-top:8px">Ikut terhapus: ' + e(ikut.join(', ')) + '.</p>' : '') +
        (anggotaAktif ? '<label class="baris" style="margin-top:12px;align-items:flex-start;gap:8px"><input type="checkbox" data-ikut style="margin-top:3px"><span>Saya mengerti keanggotaan aktif <b>' + e(B.kodeAnggota(ag)) + '</b> ikut terhapus.</span></label>' : '') +
        '<p class="pemberitahuan" style="margin-top:12px">' + ikon('info') + '<span>Bila hanya ingin menyembunyikannya, pakai <b>Arsipkan</b>.</span></p>',
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn bahaya" data-ok' + (anggotaAktif ? ' disabled' : '') + '>' + ikon('trash-2') + 'Hapus permanen</button>' });
    var cek = m.el.querySelector('[data-ikut]'), tb = m.el.querySelector('[data-ok]');
    if (cek) cek.onchange = function () { tb.disabled = !cek.checked; };
    tb.onclick = function () {
      MR.UI.kerja(this, function () { return API.panggil('profil.hapus', { id: p.id, ikutAnggota: !!(cek && cek.checked) }, { batas: 180000 }); }).then(function () {
        Data.buang('Profil', [p.id]); API.lupakan(); Data.sinkron({ diam: true }).catch(function () { }); m.tutup(true); MR.UI.toast(U.nm(p) + ' dihapus permanen.', 'ok'); location.hash = '#/jamaah';
      }).catch(function () { });
    };
  }
  function salin(t) {
    (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(function () { MR.UI.toast('Disalin: ' + t, 'ok'); }, function () { MR.UI.toast(t, 'info', { judul: 'Salin manual' }); });
  }
  function arsipkan(p) {
    var pulih = p.arsip === 'YA';
    MR.UI.konfirmasi({ judul: pulih ? 'Pulihkan profil?' : 'Arsipkan profil?', pesan: pulih ? U.nm(p) + ' akan kembali tampil di daftar jamaah.' : U.nm(p) + ' disembunyikan dari daftar. Data dan riwayat tetap tersimpan dan bisa dipulihkan.', ok: pulih ? 'Pulihkan' : 'Arsipkan', bahaya: !pulih })
      .then(function (ya) { if (!ya) return; return MR.UI.kerja(null, function () { return T('profil.arsip', { id: p.id, arsip: !pulih }); }).then(function () { MR.UI.toast(pulih ? 'Profil dipulihkan.' : 'Profil diarsipkan.', 'ok'); MR.Router.muatUlang(); }); })
      .catch(function () { });
  }
  function ubahHp(p) {
    var m = MR.UI.modal({ judul: 'Nomor HP / WhatsApp', sub: e(U.nm(p)), sempit: true, isi: U.form([{ k: 'hp', label: 'Nomor HP', jenis: 'hp', ph: '0812 3456 7890', bantu: 'Boleh diawali 0, 62, atau +62.' }], { hp: p.hp }),
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>Simpan</button>' });
    m.el.querySelector('[data-ok]').onclick = function () {
      var hp = m.el.querySelector('[name=hp]').value.trim(), f = m.el.querySelector('form');
      if (hp && !B.hpValid(hp)) { MR.UI.tandaiGalat(f, { hp: 'Nomor HP tidak sah. Contoh: 0812 3456 7890.' }); return; }
      MR.UI.kerja(this, function () { return T('profil.hp', { id: p.id, hp: hp }); }, { form: f }).then(function () { m.tutup(true); MR.UI.toast('Nomor HP disimpan.', 'ok'); MR.Router.muatUlang(); }).catch(function () { });
    };
  }
  function tautkan(p) {
    U.pilihProfil({ judul: 'Tautkan anggota keluarga', sub: 'Pilih orang dari database.', kecuali: [p.id] }).then(function (x) {
      if (!x || x.baru) return;
      var m = MR.UI.modal({ judul: 'Hubungan keluarga', sempit: true,
        isi: '<p style="margin-bottom:14px"><b>' + e(U.nm(x)) + '</b> adalah … dari <b>' + e(U.nm(p)) + '</b></p>' + U.form([
          { k: 'jenis', label: 'Hubungan', jenis: 'pilih', opsi: B.HUBUNGAN, wajib: true },
          { k: 'keterangan', label: 'Keterangan (opsional)', ph: 'Mis. mahram, saudara kandung' }]),
        kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>Tautkan</button>' });
      m.el.querySelector('[data-ok]').onclick = function () {
        var d = U.bacaForm(m.el.querySelector('form'));
        if (!d.jenis) { MR.UI.tandaiGalat(m.el.querySelector('form'), { jenis: 'Pilih hubungan.' }); return; }
        MR.UI.kerja(this, function () { return T('hubungan.tambah', { profilId: p.id, terkaitId: x.id, jenis: d.jenis, keterangan: d.keterangan }); })
          .then(function () { m.tutup(true); MR.UI.toast('Keluarga ditautkan. Profil ' + B.judul(U.nm(x)) + ' ikut menampilkan hubungannya.', 'ok'); MR.Router.muatUlang(); }).catch(function () { });
      };
    });
  }
  function lepas(p, hubId) {
    MR.UI.konfirmasi({ judul: 'Lepas hubungan keluarga?', pesan: 'Tautan dilepas dari kedua profil. Profilnya sendiri tidak dihapus.', ok: 'Lepas', bahaya: true }).then(function (ya) {
      if (!ya) return;
      MR.UI.kerja(null, function () { return API.panggil('hubungan.hapus', { id: hubId }); }).then(function () { Data.buang('Hubungan', [hubId]); MR.UI.toast('Hubungan dilepas.', 'ok'); MR.Router.muatUlang(); }).catch(function () { });
    });
  }
  function keGrup(p) {
    var grup = Array.from(DB.t.Grup.values()).filter(function (g) { return g.arsip !== 'YA'; }).sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : -1; });
    if (!grup.length) { MR.UI.toast('Belum ada grup. Buat grup keberangkatan terlebih dahulu.', 'warn'); return; }
    var m = MR.UI.modal({ judul: 'Tambahkan ke grup', sub: e(U.nm(p)), sempit: true, isi: U.form([
      { k: 'grupId', label: 'Grup keberangkatan', jenis: 'pilih', opsi: grup.map(function (g) { return [g.id, g.nama + ' · ' + B.fmtTanggal(g.tanggal, 'pendek')]; }), wajib: true },
      { k: 'peran', label: 'Peran', jenis: 'pilih', opsi: B.PERAN.map(function (x) { return [x, U.peran(x)]; }), kosong: false, nilai: 'JAMAAH' }]),
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>Tambahkan</button>' });
    m.el.querySelector('[data-ok]').onclick = function () {
      var d = U.bacaForm(m.el.querySelector('form'));
      if (!d.grupId) { MR.UI.tandaiGalat(m.el.querySelector('form'), { grupId: 'Pilih grup.' }); return; }
      MR.UI.kerja(this, function () { return T('peserta.tambah', { grupId: d.grupId, profilIds: [p.id], peran: d.peran }); }).then(function (r) {
        m.tutup(true); MR.UI.toast(r.peserta.length ? 'Ditambahkan ke grup.' : 'Jamaah sudah ada di grup itu.', r.peserta.length ? 'ok' : 'warn'); MR.Router.muatUlang();
      }).catch(function () { });
    };
  }
  function unggah(p, jenis, kamera, wadah) {
    var ket = '';
    var mulai = function () {
      U.pilihBerkas({ kamera: kamera, accept: jenis === 'FOTO' ? 'image/jpeg,image/png' : 'image/jpeg,image/png,application/pdf' }).then(function (f) {
        if (!f) return;
        var toast = MR.UI.toast('Mengunggah ' + (B.BERKAS_PROFIL[jenis] || jenis).toLowerCase() + '…', 'info', { durasi: 60000 });
        U.siapkanBerkas(f, { kecil: jenis === 'FOTO' }).then(function (b) {
          return T('berkas.unggah', { pemilik: 'PROFIL', pemilikId: p.id, jenis: jenis, mime: b.mime, data: b.data, kecil: b.kecil, namaAsli: b.nama, keterangan: ket }, { batas: 180000 });
        }).then(function (r) {
          if (toast) toast.tutup();
          API.lupakan('berkas.daftar');
          if (jenis === 'FOTO' && r.profil && r.profil.fotoKecilId) delete Foto.mem[r.profil.fotoKecilId];
          MR.UI.toast((r.berkas.nama || 'Berkas') + ' tersimpan.', 'ok');
          var bk = wadah.querySelector('[data-berkas]'); if (bk) muatBerkas(bk, profil(p.id), true);
          MR.Router.segarkanDiam();
        }).catch(function (er) { if (toast) toast.tutup(); MR.UI.galat(er, 'Unggah gagal'); });
      });
    };
    if (jenis !== 'LAINNYA') return mulai();
    var m = MR.UI.modal({ judul: 'Berkas lain', sempit: true, isi: U.form([{ k: 'ket', label: 'Nama berkas', ph: 'Mis. Surat izin suami', wajib: true }]),
      kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>Pilih berkas</button>' });
    m.el.querySelector('[data-ok]').onclick = function () { ket = m.el.querySelector('[name=ket]').value.trim(); if (!ket) { MR.UI.tandaiGalat(m.el.querySelector('form'), { ket: 'Isi nama berkas.' }); return; } m.tutup(true); mulai(); };
  }
  function nonaktifBerkas(p, id, wadah) {
    MR.UI.konfirmasi({ judul: 'Arsipkan berkas?', pesan: 'Berkas dipindah ke versi lama dan tidak dihitung lagi. Berkas tidak dihapus dari Drive.', ok: 'Arsipkan' }).then(function (ya) {
      if (!ya) return;
      MR.UI.kerja(null, function () { return T('berkas.nonaktif', { id: id }); }).then(function () { API.lupakan('berkas.daftar'); var bk = wadah.querySelector('[data-berkas]'); if (bk) muatBerkas(bk, profil(p.id), true); }).catch(function () { });
    });
  }
  /* satu versi lama dihapus selamanya, mis. berkas orang lain yang salah unggah */
  function hapusBerkas(p, id, wadah) {
    MR.UI.konfirmasi({ judul: 'Hapus berkas ini permanen?', pesan: 'Versi lama ini dihapus dari aplikasi dan Google Drive, dan tidak bisa dikembalikan. Versi yang sedang dipakai tidak berubah.', ok: 'Hapus permanen', bahaya: true }).then(function (ya) {
      if (!ya) return;
      return MR.UI.kerja(null, function () { return API.panggil('berkas.hapus', { id: id }, { batas: 90000 }); }).then(function () { API.lupakan('berkas.daftar'); API.lupakan('log.daftar'); MR.UI.toast('Berkas dihapus permanen.', 'ok'); var bk = wadah.querySelector('[data-berkas]'); if (bk) muatBerkas(bk, profil(p.id), true); });
    }).catch(function () { });
  }
  function gabung(p) {
    U.pilihProfil({ judul: 'Gabungkan profil ganda', sub: 'Pilih profil GANDA yang akan digabung ke ' + U.nm(p) + '. Riwayat, keluarga, dan berkasnya pindah ke profil ini.', kecuali: [p.id] }).then(function (g) {
      if (!g || g.baru) return;
      MR.UI.konfirmasi({ judul: 'Gabungkan ' + g.id + ' ke ' + p.id + '?', pesan: U.nm(g) + ' (' + g.id + ') akan diarsipkan setelah semua riwayat, keluarga, berkas, dan temuannya dipindah ke ' + U.nm(p) + ' (' + p.id + '). Isian kosong di profil utama diisi dari profil ganda.', ok: 'Gabungkan', bahaya: true })
        .then(function (ya) {
          if (!ya) return;
          MR.UI.kerja(null, function () { return T('profil.gabung', { utamaId: p.id, gandaId: g.id }); })
            .then(function () { return Data.sinkron({ diam: true }); }).then(function () { MR.UI.toast('Profil digabung.', 'ok'); MR.Router.muatUlang(); }).catch(function () { });
        });
    });
  }

  R.tautkan = tautkan;
  W.Rincian = R;
})(window, document);
