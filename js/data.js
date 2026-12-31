/* =====================================================================
 * data.js — sesi, panggilan API, replika data di perangkat, sinkron delta
 * Kontrak rasa instan:
 *  - halaman membaca dari replika lokal (seketika, tanpa skeleton)
 *  - sinkron delta berjalan diam di latar; bila ada perubahan → segarkanDiam
 *  - setelah tulis, baris dari server langsung diterapkan ke replika
 * ===================================================================== */
(function (W) {
  'use strict';
  var AW = 'ibad_';
  var KUNCI = { Profil: 'id', Grup: 'id', Peserta: 'id', Hubungan: 'id', PerluDicek: 'id', Pengguna: 'username', Pengaturan: 'kunci', TugasSelesai: 'kunci', Impor: 'id',
    Anggota: 'kodeIti', Pengajuan: 'id', Setoran: 'id', FollowUp: 'id', Agenda: 'id', Kehadiran: 'id', Poin: 'id', AkunPortal: 'profilId', Prospek: 'id',
    TautanPortal: 'profilId', Tugas: 'id', TugasKirim: 'id', Materi: 'id', Hadiah: 'id', Klaim: 'id', Banner: 'id', CetakKartu: 'id', Komisi: 'id' };
  var TABEL = Object.keys(KUNCI);

  /* ---------------- sesi ---------------- */
  var Sesi = {
    token: '', pengguna: null,
    muat: function () {
      try {
        var s = JSON.parse(localStorage.getItem(AW + 'sesi') || 'null');
        if (s && s.token && s.exp > Date.now()) { this.token = s.token; this.pengguna = s.pengguna; return true; }
      } catch (e) { }
      return false;
    },
    simpan: function (res) {
      this.token = res.token; this.pengguna = res.pengguna;
      try { localStorage.setItem(AW + 'sesi', JSON.stringify({ token: res.token, pengguna: res.pengguna, exp: Date.now() + 11.5 * 3600e3 })); } catch (e) { }
    },
    hapus: function () { this.token = ''; this.pengguna = null; try { localStorage.removeItem(AW + 'sesi'); } catch (e) { } },
    peran: function () { return this.pengguna ? this.pengguna.peran : ''; },
    op: function () { return this.peran() === 'OPERATIONAL'; },
    rm: function () { return this.peran() === 'RM'; },
    dir: function () { return this.peran() === 'DIREKTUR'; },
    saatBerakhir: null
  };

  /* ---------------- API ---------------- */
  var _jalan = {};
  function galat(kode, pesan, fields) { var e = new Error(pesan); e.code = kode; if (fields) e.fields = fields; return e; }
  function panggil(action, payload, o) {
    o = o || {};
    var tulis = !/^(sync\.|berkas\.daftar|berkas\.ambil|berkas\.terbaru|foto\.|log\.|kontak\.muat|aset\.ambil|dokumen\.template|rahasia\.status|auth\.saya|poin\.papan|majelis\.mangkir|resepsi\.(data|cari)|ultahWa\.info|wa\.riwayat|kode\.pratinjau|bersih\.periksa|login\.status|aktivitas\.|monitor\.status|media\.ambil)/.test(action);
    var kunci = !tulis ? action + '|' + JSON.stringify(payload || {}) : '';
    if (kunci && _jalan[kunci]) return _jalan[kunci];
    if (tulis && !o.latar && W.Jaga && action.indexOf('auth.') !== 0) Jaga.catat();          /* impor atau penyimpanan yang masih berjalan dihitung sedang dipakai; kirim ulang antrean (latar) tidak */
    if (!konfigSiap()) return Promise.reject(galat('KONFIG', 'Konfigurasi belum lengkap: alamat server di js/config.js belum diisi URL /exec dari Apps Script.'));
    if (!o.diam && W.MR) MR.Muat.mulai();
    var batas = o.batas || 60000, ac = W.AbortController ? new AbortController() : null;
    var tm = setTimeout(function () { if (ac) ac.abort(); }, batas);
    function sekali() {
      return fetch(W.CONFIG.GAS_URL, {
        method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow', signal: ac ? ac.signal : undefined,
        body: JSON.stringify({ action: action, payload: payload || {}, token: Sesi.token })
      }).then(function (r) {
        if (!r.ok) throw galat('JARINGAN', 'Server tidak dapat dihubungi (' + r.status + ').');
        return r.json();
      });
    }
    var p = sekali().catch(function (er) {
      /* baca: coba sekali lagi bila jaringan putus sesaat */
      if (!tulis && er.code !== 'JARINGAN' && er.name !== 'AbortError') return new Promise(function (ok) { setTimeout(ok, 900); }).then(sekali);
      throw er;
    }).then(function (res) {
      clearTimeout(tm); if (!o.diam && W.MR) MR.Muat.selesai();
      if (!res || res.ok !== true) {
        var e = (res && res.error) || {};
        var er = galat(e.code || 'SERVER', e.message || 'Terjadi kesalahan.', e.fields);
        if ((e.code === 'AUTH' || e.code === 'GANTI_SANDI') && action !== 'auth.masuk' && action !== 'auth.google' && Sesi.token && Sesi.saatBerakhir) Sesi.saatBerakhir(e.code);
        throw er;
      }
      return res.data;
    }, function (er) {
      clearTimeout(tm); if (!o.diam && W.MR) MR.Muat.selesai();
      if (er && er.name === 'AbortError') throw galat('WAKTU', 'Server terlalu lama menjawab. Periksa koneksi lalu coba lagi.');
      if (er && er.code) throw er;
      throw galat('JARINGAN', navigator.onLine === false ? 'Perangkat sedang offline.' : 'Tidak dapat terhubung ke server. Periksa koneksi internet.');
    });
    if (kunci) { _jalan[kunci] = p; p.then(function () { delete _jalan[kunci]; }, function () { delete _jalan[kunci]; }); }
    return p;
  }
  function konfigSiap() { var u = (W.CONFIG && W.CONFIG.GAS_URL) || ''; return /^https:\/\/script\.google\.com\/(a\/macros\/[^\/]+|macros)\/s\/[\w-]+\/exec$/.test(u) && u.indexOf('GANTI_DENGAN') < 0 || /^http:\/\/localhost(:\d+)?\//.test(u); }
  function ambilGet(action, q) {
    if (!konfigSiap()) return Promise.reject(galat('KONFIG', 'Konfigurasi belum lengkap: alamat server di js/config.js belum diisi URL /exec dari Apps Script.'));
    var u = W.CONFIG.GAS_URL + '?action=' + encodeURIComponent(action) + Object.keys(q || {}).map(function (k) { return '&' + k + '=' + encodeURIComponent(q[k]); }).join('');
    return fetch(u, { redirect: 'follow' }).then(function (r) { return r.json(); }).then(function (res) { if (!res.ok) throw galat(res.error.code, res.error.message); return res.data; });
  }
  /* cache baca singkat (SWR) untuk data yang tidak direplikasi: berkas, log */
  var Simpanan = {};
  function Q(action, payload, o) {
    o = o || {};
    var k = action + '|' + JSON.stringify(payload || {}), c = Simpanan[k];
    if (c && !o.segar) {
      if (Date.now() - c.t > (o.umur || 30000)) panggil(action, payload, { diam: true }).then(function (d) {
        var h = JSON.stringify(d); Simpanan[k] = { d: d, t: Date.now(), h: h };
        if (h !== c.h && o.saatBerubah) o.saatBerubah(d);
      }).catch(function () { });
      return Promise.resolve(c.d);
    }
    return panggil(action, payload, o).then(function (d) { Simpanan[k] = { d: d, t: Date.now(), h: JSON.stringify(d) }; return d; });
  }
  function lupakanSimpanan(awalan) { Object.keys(Simpanan).forEach(function (k) { if (!awalan || k.indexOf(awalan) === 0) delete Simpanan[k]; }); }

  /* ---------------- replika (IndexedDB) ---------------- */
  var DB = { t: {}, rev: {}, sejak: {}, versi: 0, siap: false, waktuSinkron: 0, pemilik: '' };
  TABEL.forEach(function (t) { DB.t[t] = new Map(); });
  var _idb = null;
  function idb() {
    if (_idb) return _idb;
    _idb = new Promise(function (ok) {
      if (!W.indexedDB) return ok(null);
      try {
        var rq = indexedDB.open('ibad-ecosystem', 1);
        rq.onupgradeneeded = function () { var d = rq.result; if (!d.objectStoreNames.contains('replika')) d.createObjectStore('replika'); if (!d.objectStoreNames.contains('foto')) d.createObjectStore('foto'); };
        rq.onsuccess = function () { ok(rq.result); };
        rq.onerror = function () { ok(null); };
        rq.onblocked = function () { ok(null); };
      } catch (e) { ok(null); }
    });
    return _idb;
  }
  function idbOp(store, mode, fn) {
    return idb().then(function (d) {
      if (!d) return null;
      return new Promise(function (ok) {
        try { var tx = d.transaction(store, mode), st = tx.objectStore(store), r = fn(st); tx.oncomplete = function () { ok(r && 'result' in r ? r.result : null); }; tx.onerror = function () { ok(null); }; tx.onabort = function () { ok(null); }; }
        catch (e) { ok(null); }
      });
    });
  }
  function muatLokal(pemilik) {
    DB.pemilik = pemilik;
    return idbOp('replika', 'readonly', function (st) { return st.get(pemilik); }).then(function (rec) {
      if (!rec || rec.skema !== 2) return false;
      TABEL.forEach(function (t) { var m = new Map(); (rec.tabel[t] || []).forEach(function (o) { m.set(o[KUNCI[t]], o); }); DB.t[t] = m; });
      DB.rev = rec.rev || {}; DB.sejak = rec.sejak || {}; DB.versi++; DB.siap = true; DB.waktuSinkron = rec.waktu || 0;
      return true;
    });
  }
  var _tSimpan = null;
  function simpanLokal() {
    clearTimeout(_tSimpan);
    _tSimpan = setTimeout(function () {
      if (!DB.pemilik) return;
      var rec = { skema: 2, rev: DB.rev, sejak: DB.sejak, waktu: DB.waktuSinkron, tabel: {} };
      TABEL.forEach(function (t) { rec.tabel[t] = Array.from(DB.t[t].values()); });
      idbOp('replika', 'readwrite', function (st) { return st.put(rec, DB.pemilik); });
    }, 500);
  }
  function kosongkanLokal() {
    TABEL.forEach(function (t) { DB.t[t] = new Map(); });
    DB.rev = {}; DB.sejak = {}; DB.versi++; DB.siap = false; DB.pemilik = ''; _turunan = null; _layanan = null; Foto.mem = {};
    lupakanSimpanan(); if (W.MR) MR.Router.lupakan(); if (W.Jaga) Jaga.bersih();
    return idb().then(function (d) {
      if (!d) return;
      return Promise.all([idbOp('replika', 'readwrite', function (st) { return st.clear(); }), idbOp('foto', 'readwrite', function (st) { return st.clear(); })]);
    });
  }
  /* terapkan baris dari server ke replika */
  function terapkan(tabel, baris) {
    if (!baris) return;
    var k = KUNCI[tabel], m = DB.t[tabel];
    (Array.isArray(baris) ? baris : [baris]).forEach(function (o) { if (o && o[k] != null) m.set(o[k], o); });
    DB.versi++; simpanLokal();
  }
  function buang(tabel, ids) { (ids || []).forEach(function (id) { DB.t[tabel].delete(id); }); DB.versi++; simpanLokal(); }
  /* terapkan respons tulis yang berisi {profil, grup, peserta, cek, hubungan, ...} */
  function terapkanRespons(d) {
    if (!d) return d;
    if (d.profil) terapkan('Profil', d.profil);
    if (d.utama) terapkan('Profil', d.utama);
    if (d.ganda) terapkan('Profil', d.ganda);
    if (d.grup) terapkan('Grup', d.grup);
    if (d.peserta) terapkan('Peserta', d.peserta);
    if (d.hubungan) terapkan('Hubungan', d.hubungan);
    if (d.cek) terapkan('PerluDicek', d.cek);
    if (d.pengaturan) terapkan('Pengaturan', d.pengaturan);
    if (d.anggota) terapkan('Anggota', d.anggota);
    if (d.pengajuan) terapkan('Pengajuan', d.pengajuan);
    if (d.setoran) terapkan('Setoran', d.setoran);
    if (d.followup) terapkan('FollowUp', d.followup);
    if (d.agenda) terapkan('Agenda', d.agenda);
    if (d.agenda && d.lain) terapkan('Agenda', d.lain);
    if (d.kehadiran) terapkan('Kehadiran', d.kehadiran);
    if (d.poin && d.poin.length) terapkan('Poin', d.poin);
    if (d.akunPortal) terapkan('AkunPortal', d.akunPortal);
    if (d.prospek) terapkan('Prospek', d.prospek);
    if (d.tautanPortal) terapkan('TautanPortal', d.tautanPortal);
    if (d.hapus && typeof d.hapus === 'object') Object.keys(d.hapus).forEach(function (t) { if (DB.t[t]) buang(t, d.hapus[t]); });
    if (d.tugasPoin) terapkan('Tugas', d.tugasPoin);
    if (d.tugasKirim) terapkan('TugasKirim', d.tugasKirim);
    if (d.materi) terapkan('Materi', d.materi);
    if (d.hadiah) terapkan('Hadiah', d.hadiah);
    if (d.klaim) terapkan('Klaim', d.klaim);
    if (d.banner) terapkan('Banner', d.banner);
    if (d.cetakKartu) terapkan('CetakKartu', d.cetakKartu);
    if (d.komisi && d.komisi.length) terapkan('Komisi', d.komisi);
    return d;
  }

  /* ---------------- sinkron delta ---------------- */
  var _sinkron = null;
  function sinkron(o) {
    o = o || {};
    if (!Sesi.token) return Promise.resolve(false);
    if (_sinkron) return _sinkron;
    var kirimRev = {}; Object.keys(DB.rev).forEach(function (t) { kirimRev[t] = DB.rev[t]; });
    if (o.penuh) { kirimRev = {}; }
    _sinkron = panggil('sync.tarik', { rev: kirimRev, sejak: o.penuh ? {} : DB.sejak }, { diam: o.diam !== false, batas: 120000 }).then(function (res) {
      _sinkron = null;
      if (!Sesi.token) return false;          /* sudah keluar saat jawaban datang: jangan simpan lagi di perangkat */
      DB.waktuSinkron = Date.now();
      if (res.sama) { DB.siap = true; return false; }
      Object.keys(res.tabel).forEach(function (t) {
        var d = res.tabel[t], k = KUNCI[t]; if (!k) return;
        var objs = d.baris.map(function (r) { var x = {}; d.kolom.forEach(function (c, i) { x[c] = r[i]; }); return x; });
        if (d.penuh) { var m = new Map(); objs.forEach(function (x) { m.set(x[k], x); }); DB.t[t] = m; }
        else objs.forEach(function (x) { DB.t[t].set(x[k], x); });
        DB.sejak[t] = res.waktu;
      });
      Object.keys(res.hapus || {}).forEach(function (t) { if (DB.t[t]) res.hapus[t].forEach(function (id) { DB.t[t].delete(id); }); });
      DB.rev = res.rev; DB.versi++; DB.siap = true; simpanLokal();
      return true;
    }, function (er) { _sinkron = null; throw er; });
    return _sinkron;
  }
  /* pengulang sinkron adaptif: aktif 20 dtk, diam 75 dtk, berhenti saat tab tersembunyi */
  var Pengulang = {
    t: null, aktifTerakhir: Date.now(), jalan: false,
    mulai: function () {
      if (this.jalan) return; this.jalan = true;
      var self = this;
      ['pointerdown', 'keydown', 'scroll'].forEach(function (ev) { W.addEventListener(ev, function () { self.aktifTerakhir = Date.now(); }, { passive: true }); });
      document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') self.sekarang(); });
      W.addEventListener('online', function () { self.sekarang(); });
      this.jadwal();
    },
    berhenti: function () { clearTimeout(this.t); this.jalan = false; },
    jadwal: function () {
      var self = this; clearTimeout(this.t);
      var jeda = Date.now() - this.aktifTerakhir < 120000 ? 20000 : 75000;
      this.t = setTimeout(function () { if (document.visibilityState === 'visible') self.sekarang(); else self.jadwal(); }, jeda);
    },
    sekarang: function () {
      var self = this; clearTimeout(this.t);
      if (!Sesi.token) return;
      sinkron({ diam: true }).then(function (berubah) { if (berubah && W.MR) { MR.Router.segarkanDiam(); if (W.App && App.saatData) App.saatData(); } })
        .catch(function () { }).then(function () { if (self.jalan) self.jadwal(); });
    }
  };

  /* ---------------- data turunan (dihitung ulang bila replika berubah) ---------------- */
  var _turunan = null;
  function T() {
    if (_turunan && _turunan.versi === DB.versi) return _turunan;
    var B = Bersama, hari = B.hariIni(), P = DB.t.Profil, G = DB.t.Grup;
    var batas = +(pengaturan('batasPasporBulan') || 6);
    var pesertaProfil = new Map(), pesertaGrup = new Map(), hub = new Map(), cek = new Map(), diajak = new Map(), info = new Map();
    DB.t.Peserta.forEach(function (s) {
      (pesertaProfil.get(s.profilId) || pesertaProfil.set(s.profilId, []).get(s.profilId)).push(s);
      (pesertaGrup.get(s.grupId) || pesertaGrup.set(s.grupId, []).get(s.grupId)).push(s);
    });
    DB.t.Hubungan.forEach(function (h) {
      var a = P.get(h.profilId), b = P.get(h.terkaitId);
      (hub.get(h.profilId) || hub.set(h.profilId, []).get(h.profilId)).push({ hubId: h.id, lain: h.terkaitId, jenis: h.jenis, ket: h.keterangan });
      (hub.get(h.terkaitId) || hub.set(h.terkaitId, []).get(h.terkaitId)).push({ hubId: h.id, lain: h.profilId, jenis: B.kebalikan(h.jenis, a ? a.jk : ''), ket: h.keterangan });
      void b;
    });
    DB.t.PerluDicek.forEach(function (c) { if (c.status === 'TERBUKA') (cek.get(c.profilId || '') || cek.set(c.profilId || '', []).get(c.profilId || '')).push(c); });
    /* keanggotaan: satu baris per profil (yang aktif didahulukan) */
    var agt = new Map();
    DB.t.Anggota.forEach(function (a) { var x = agt.get(a.profilId); if (!x || (a.status === 'AKTIF' && x.status !== 'AKTIF')) agt.set(a.profilId, a); });
    P.forEach(function (p) {
      if (p.diajakOleh) (diajak.get(p.diajakOleh) || diajak.set(p.diajakOleh, []).get(p.diajakOleh)).push(p.id);
      var riw = (pesertaProfil.get(p.id) || []).map(function (s) { var g = G.get(s.grupId) || {}; return { s: s, g: g, tanggal: g.tanggal || '', peran: s.peran }; })
        .sort(function (a, b) { return a.tanggal < b.tanggal ? 1 : a.tanggal > b.tanggal ? -1 : 0; });
      var mendatang = null, terakhir = null;
      riw.forEach(function (r) { if (r.tanggal >= hari) { if (!mendatang || r.tanggal < mendatang.tanggal) mendatang = r; } else if (!terakhir) terakhir = r; });
      var ag = agt.get(p.id) || null, label = B.labelAnggota(B.labelProfil(p, riw, hari), ag);
      /* kelengkapan mengikuti keperluan orangnya (Taklim, DP/Taburah/Agen, atau sudah masuk grup) */
      var perlu = B.kebutuhan(p, pesertaProfil.has(p.id));
      p.skor = B.hitungSkor(p, perlu); p.statusData = B.statusData(p, (cek.get(p.id) || []).length, perlu);
      var paspor = p.wafat ? null : B.cekPaspor(p, mendatang ? mendatang.tanggal : null, batas);
      info.set(p.id, {
        riwayat: riw, mendatang: mendatang, terakhir: terakhir || mendatang, label: label, paspor: paspor, anggota: ag, perlu: perlu,
        kali: riw.filter(function (r) { return r.peran === 'JAMAAH'; }).length,
        cari: (B.normTeks(p.nama) + ' ' + (p.wafat === 'WAFAT' ? B.normTeks(B.namaTampil(p)) + ' ' : '') + p.id + ' ' + (p.nik || '') + ' ' + (p.paspor || '') + ' ' + (p.hp || '') + ' ' + B.hp62(p.hp) + ' ' + (ag ? [B.kodeAnggota(ag), ag.kodeIti, ag.kodeLama, ag.nomorLama].join(' ') : '')).toUpperCase()
      });
    });
    _turunan = { versi: DB.versi, hari: hari, pesertaProfil: pesertaProfil, pesertaGrup: pesertaGrup, hub: hub, cek: cek, diajak: diajak, info: info, batasPaspor: batas, agt: agt };
    return _turunan;
  }
  /* data turunan Rilis 4–6: poin, follow up, setoran, kehadiran, pengajuan */
  var _layanan = null;
  function L() {
    if (_layanan && _layanan.versi === DB.versi) return _layanan;
    var poin = new Map(), fu = new Map(), setoran = new Map(), hadir = new Map(), hadirProfil = new Map(), pjMenunggu = [], pjProfil = new Map();
    function dorong(m, k, v) { (m.get(k) || m.set(k, []).get(k)).push(v); }
    DB.t.Poin.forEach(function (x) {
      if (x.status === 'BATAL') return;
      (poin.get(x.profilId) || poin.set(x.profilId, { list: [] }).get(x.profilId)).list.push(x);
    });
    var agt = T().agt, hangus = Bersama.aturanPoin(pengaturanJson('poin', {})).hangus;
    poin.forEach(function (o, pid) { var a = agt.get(pid); Object.assign(o, Bersama.ringkasPoin(o.list, a ? a.status : '', Bersama.hariIni(), hangus, a)); });
    var fuProspek = new Map();
    DB.t.FollowUp.forEach(function (x) { if (x.prospekId) dorong(fuProspek, x.prospekId, x); else dorong(fu, x.profilId, x); });
    var urutBaru = function (a) { a.sort(function (x, y) { return (x.tanggal + x.dibuat) < (y.tanggal + y.dibuat) ? 1 : -1; }); };
    fu.forEach(urutBaru); fuProspek.forEach(urutBaru);
    DB.t.Setoran.forEach(function (x) { dorong(setoran, x.profilId, x); });
    setoran.forEach(function (a) { a.sort(function (x, y) { return x.tanggal < y.tanggal ? 1 : -1; }); });
    DB.t.Kehadiran.forEach(function (x) { dorong(hadir, x.agendaId, x); if (x.profilId && x.status === 'SAH') dorong(hadirProfil, x.profilId, x); });
    var tglAgenda = {}; DB.t.Agenda.forEach(function (a) { tglAgenda[a.id] = a.tanggal; });
    var mulaiMajelis = Bersama.pesertaMajelis(DB.t.Profil, DB.t.Anggota, DB.t.Kehadiran, tglAgenda);
    DB.t.Pengajuan.forEach(function (x) { if (x.status === 'MENUNGGU') pjMenunggu.push(x); if (x.profilId) dorong(pjProfil, x.profilId, x); });
    pjProfil.forEach(function (a) { a.sort(function (x, y) { return x.dibuat < y.dibuat ? 1 : -1; }); });
    pjMenunggu.sort(function (a, b) { return a.dibuat < b.dibuat ? -1 : 1; });
    _layanan = { versi: DB.versi, poin: poin, fu: fu, fuProspek: fuProspek, setoran: setoran, hadir: hadir, hadirProfil: hadirProfil, mulaiMajelis: mulaiMajelis, pjMenunggu: pjMenunggu, pjProfil: pjProfil };
    return _layanan;
  }
  function pengaturan(k) { var r = DB.t.Pengaturan.get(k); return r ? r.nilai : ''; }
  function batasTugas() { return Object.assign({ paspor: 90, kurang: 60 }, pengaturanJson('beranda', {})); }
  function pengaturanJson(k, d) { try { return JSON.parse(pengaturan(k) || 'null') || d; } catch (e) { return d; } }

  /* ---------------- foto kecil (avatar) dengan cache perangkat ---------------- */
  var Foto = {
    mem: {}, antre: {}, t: null, tunggu: {},
    simpanan: function (k) { return idbOp('foto', 'readonly', function (st) { return st.get(k); }); },
    simpan: function (k, u) { this.mem[k] = u; return idbOp('foto', 'readwrite', function (st) { return st.put(u, k); }); },
    ambil: function (fileId) {
      if (!fileId) return Promise.resolve(null);
      if (this.mem[fileId]) return Promise.resolve(this.mem[fileId]);
      var self = this;
      if (this.tunggu[fileId]) return this.tunggu[fileId];
      this.tunggu[fileId] = idbOp('foto', 'readonly', function (st) { return st.get(fileId); }).then(function (u) {
        if (u) { self.mem[fileId] = u; return u; }
        return new Promise(function (ok) { (self.antre[fileId] = self.antre[fileId] || []).push(ok); clearTimeout(self.t); self.t = setTimeout(function () { self.kirim(); }, 60); });
      });
      return this.tunggu[fileId];
    },
    kirim: function () {
      var self = this, ids = Object.keys(this.antre).slice(0, 40), cb = {};
      ids.forEach(function (i) { cb[i] = self.antre[i]; delete self.antre[i]; });
      if (Object.keys(this.antre).length) { clearTimeout(this.t); this.t = setTimeout(function () { self.kirim(); }, 60); }
      panggil('foto.ambil', { ids: ids }, { diam: true }).then(function (d) {
        ids.forEach(function (i) {
          var u = d[i] || null; if (u) { self.mem[i] = u; idbOp('foto', 'readwrite', function (st) { return st.put(u, i); }); }
          delete self.tunggu[i]; cb[i].forEach(function (f) { f(u); });
        });
      }).catch(function () { ids.forEach(function (i) { delete self.tunggu[i]; cb[i].forEach(function (f) { f(null); }); }); });
    },
    /* isi semua <span data-foto="fileId"> di dalam wadah */
    isi: function (wadah) {
      if (!wadah) return;
      var self = this;
      Array.prototype.forEach.call(wadah.querySelectorAll('[data-foto]'), function (el) {
        var id = el.getAttribute('data-foto'); if (!id || el.dataset.terisi) return;
        el.dataset.terisi = '1';
        if (self.mem[id]) { el.innerHTML = '<img alt="" src="' + self.mem[id] + '">'; return; }
        self.ambil(id).then(function (u) { if (u && el.isConnected) el.innerHTML = '<img alt="" src="' + u + '">'; });
      });
    }
  };

  W.Sesi = Sesi; W.API = { panggil: panggil, get: ambilGet, Q: Q, lupakan: lupakanSimpanan };
  W.DB = DB; W.Data = { muatLokal: muatLokal, simpanLokal: simpanLokal, kosongkan: kosongkanLokal, terapkan: terapkan, buang: buang, terapkanRespons: terapkanRespons,
    sinkron: sinkron, Pengulang: Pengulang, T: T, L: L, pengaturan: pengaturan, pengaturanJson: pengaturanJson, batasTugas: batasTugas, KUNCI: KUNCI };
  W.Foto = Foto;
  /* tulis ke server lalu terapkan baris yang dikembalikan ke replika */
  W.T = function (action, payload, o) { return panggil(action, payload, o).then(function (d) { terapkanRespons(d); if (W.App && App.saatData) setTimeout(App.saatData, 0); return d; }); };   /* angka di menu ikut menyesuaikan */
})(window);
