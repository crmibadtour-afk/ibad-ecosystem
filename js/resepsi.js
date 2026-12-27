/* =====================================================================
 * resepsi.js — v2.3.0: Meja Resepsionis, layar penuh untuk panitia.
 * Pindai QR dengan kamera HP (alat pemindai USB/Bluetooth dan tempel kartu NFC di
 * Chrome Android juga jalan). Hijau = tercatat, kuning = sudah absen, merah = tidak dikenal.
 * Tanda tampil seketika dari daftar ringkas di HP; catatannya masuk antrean yang tersimpan
 * di perangkat dan dikirim di latar, sehingga tetap jalan saat sinyal lemah.
 * v2.5.0: selama meja dibuka, kartu NFC yang ditempel ke HP ini (tanpa menekan tombol apa pun) dicatat
 * hadir oleh portal/k.html; agenda yang sedang dibuka ditandai lewat ibad_resepsi_aktif.
 * v2.5.1: dua mode, Pindai QR dan Tap kartu NFC. Banyak HP Android mematikan pembaca NFC selama kamera
 * menyala, jadi mode tap mematikan kamera. Pilihannya diingat di HP itu.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var B = W.Bersama, U = W.UIX, e = U.e, KUNCI = 'ibad_resepsi_antre', K_MEJA = 'ibad_resepsi_aktif', K_TAP = 'ibad_resepsi_tap';
  var R = null;                                               /* keadaan layar yang sedang terbuka */
  var HURUF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  function kid() { var a = new Uint8Array(12), s = ''; (W.crypto || W.msCrypto).getRandomValues(a); a.forEach(function (x) { s += HURUF[x % 32]; }); return s; }
  function jam(t) { return new Date(t || Date.now()).toTimeString().slice(0, 5); }

  /* ---------- antrean di perangkat ---------- */
  function antre() { try { return JSON.parse(localStorage.getItem(KUNCI) || '[]'); } catch (x) { return []; } }
  function simpanAntre(a) { try { localStorage.setItem(KUNCI, JSON.stringify(a)); } catch (x) { } if (R) gambarAntre(); }
  var _kirim = null;
  function kirim() {
    if (_kirim) return _kirim;
    var a = antre(); if (!a.length || !W.Sesi || !Sesi.token) return Promise.resolve();
    var ag = a[0].ag, bagian = a.filter(function (x) { return x.ag === ag; }).slice(0, 25);
    _kirim = API.panggil('resepsi.catat', { agendaId: ag, items: bagian.map(function (x) { return x.it; }) }, { diam: true, latar: true, batas: 45000 }).then(function (r) {
      var per = {}; r.hasil.forEach(function (h) { per[h.kid] = h; });
      simpanAntre(antre().filter(function (x) { return !per[x.it.kid]; }));
      if (R && R.ag === ag) { R.jumlah = r.jumlah; r.hasil.forEach(terima); gambarJumlah(); }
      _kirim = null; if (antre().length) return kirim();
    }, function (er) {
      _kirim = null;
      /* agenda dibatalkan/di luar hari: catatannya tidak akan pernah diterima → dikeluarkan dan diberi tahu */
      if (er && (er.code === 'NOT_FOUND' || er.code === 'FORBIDDEN')) { simpanAntre(antre().filter(function (x) { return x.ag !== ag; })); MR.UI.toast(er.message, 'bahaya', { judul: bagian.length + ' catatan tidak terkirim' }); return; }
      if (R) gambarAntre();
    });
    return _kirim;
  }
  /* jawaban server untuk catatan yang tadi sudah ditandai */
  function terima(h) {
    var l = R.log.filter(function (x) { return x.kid === h.kid; })[0]; if (!l) return;
    if (h.tanda === 'HIJAU') { l.simpan = 1; if (h.nama) l.nama = h.nama; if (h.kode) l.kode = h.kode; if (h.profilId) R.hadir[h.profilId] = l.jam; if (l.tunggu) { l.tunggu = 0; l.ket = h.pesan; tanda('HIJAU', l.nama, h.pesan, l.kode); } }
    else { var beda = l.tanda !== h.tanda; l.tanda = h.tanda; l.ket = h.pesan; l.nama = h.nama || l.nama; l.simpan = 1; l.tunggu = 0; if (h.profilId && h.jam) R.hadir[h.profilId] = h.jam; else if (l.pid && h.tanda === 'MERAH') delete R.hadir[l.pid]; if (beda) tanda(h.tanda, l.nama, h.pesan, l.kode); }
    gambarLog();
  }
  function masuk(it, l) {
    l.kid = it.kid = it.kid || kid(); it.waktu = Date.now();          /* kid yang sudah ada dipakai lagi: bila kiriman pertama ternyata sampai, tidak tercatat dua kali */ l.jam = jam(it.waktu);
    R.log.unshift(l); R.log = R.log.slice(0, 40);
    simpanAntre(antre().concat({ ag: R.ag, it: it })); gambarLog(); gambarJumlah(); if (W.Jaga) Jaga.catat(); kirim();
  }

  /* ---------- satu kode masuk (kamera, alat pemindai, NFC, ketik) ---------- */
  var akhir = { t: 0, k: '' };
  function kode(teks, cara) {
    teks = String(teks || '').trim(); if (!teks || !R) return; if (W.Jaga) Jaga.catat();
    var now = Date.now(); if (teks === akhir.k && now - akhir.t < 4000) { akhir.t = now; return; }
    akhir = { t: now, k: teks };
    var k = B.bacaKode(teks), x = k && R.peta[k.kode];
    if (x) {
      var kini = x[2] === k.kode;
      if (k.sisa && kini && k.akhiran !== x[3]) return salah(k.kode, 'Kartu tidak sah: akhiran QR tidak cocok.');
      if (!x[6]) return salah(x[1], 'Keanggotaan sedang nonaktif. Pakai Absen manual bila orangnya hadir.');
      return hadirkan(x[0], x[1], x[2], x[5], { kode: teks, cara: cara || 'KARTU' }, kini ? '' : 'Kartu lama (' + k.kode + ')');
    }
    if (/\/k\/[\w-]{20,}|[#?&]k[=\/][\w-]{20,}/.test(teks)) {          /* kartu NFC / magic link: dikenali server */
      masuk({ kode: teks, cara: 'NFC' }, { tanda: 'HIJAU', nama: 'Kartu NFC', kode: '', ket: navigator.onLine === false ? 'Disimpan, menunggu sinyal' : 'Memeriksa kartu…', tunggu: 1 });
      return tanda('TUNGGU', 'Kartu NFC', navigator.onLine === false ? 'Disimpan. Namanya muncul saat sinyal kembali.' : 'Memeriksa kartu…');
    }
    salah(k ? k.kode : teks.slice(0, 40), k ? 'Kode tidak terdaftar.' : 'Bukan kartu IBAD TOUR.');
  }
  function hadirkan(pid, nama, kd, jenis, it, ket) {
    if (R.hadir[pid]) { tanda('KUNING', nama, 'Sudah absen pukul ' + R.hadir[pid], kd); return; }
    var l = { tanda: 'HIJAU', nama: nama, kode: kd, pid: pid, ket: ket || '' };
    R.hadir[pid] = jam(); R.jumlah++; masuk(it, l);
    tanda('HIJAU', nama, ket || (jenis === 'ST' ? 'Shahib Travelpreneur' : jenis === 'SM' ? 'Shahib Membership' : 'Tercatat hadir'), kd);
  }
  function salah(judul, ket) { R.log.unshift({ tanda: 'MERAH', nama: judul, ket: ket, jam: jam(), simpan: 1 }); R.log = R.log.slice(0, 40); gambarLog(); tanda('MERAH', judul, ket); }
  var IK = { HIJAU: 'circle-check', KUNING: 'clock', MERAH: 'circle-x', TUNGGU: 'hourglass' };
  function tanda(t, judul, ket, kd) {
    var el = R.el.querySelector('[data-tanda]'); clearTimeout(R.tm);
    el.className = 'rsp-tanda tampil ' + t.toLowerCase();
    el.innerHTML = ikon(IK[t]) + '<b>' + e(judul) + '</b>' + (kd ? '<span class="angka">' + e(kd) + '</span>' : '') + '<small>' + e(ket || '') + '</small>';
    if (t !== 'TUNGGU' && !R.bisu) Pindai.bunyi(t === 'HIJAU'); else if (navigator.vibrate) navigator.vibrate(60);
    R.tm = setTimeout(function () { if (R) el.classList.remove('tampil'); }, t === 'HIJAU' ? 2200 : 3600);
  }

  /* ---------- gambar ---------- */
  function gambarJumlah() { var n = R.el.querySelector('[data-n]'); if (n) n.textContent = U.angka(R.jumlah); }
  function gambarAntre() {
    var el = R.el.querySelector('[data-antre]'); if (!el) return; var n = antre().length, off = navigator.onLine === false;
    el.hidden = !n && !off; el.className = 'rsp-antre' + (off ? ' off' : ''); el.innerHTML = ikon(off ? 'wifi-off' : 'cloud-upload', 'kecil') + '<span>' + (off ? 'Sinyal putus. ' : '') + (n ? n + ' menunggu dikirim' : 'Tetap bisa memindai') + '</span>';
  }
  function gambarLog() {
    var el = R.el.querySelector('[data-log]'); if (!el) return;
    el.innerHTML = R.log.length ? R.log.map(function (l) { return '<div class="rsp-baris ' + l.tanda.toLowerCase() + '">' + ikon(IK[l.tanda] || 'info') + '<span class="tumbuh"><b>' + e(l.nama) + '</b><small>' + e([l.kode, l.ket].filter(Boolean).join(' · ')) + '</small></span><small class="angka">' + e(l.jam) + '</small>' + (l.simpan ? '' : ikon('cloud-upload', 'kecil')) + '</div>'; }).join('') : '<p class="redup" style="padding:10px 4px">Yang baru dipindai tampil di sini.</p>';
  }
  function html() {
    var a = R.agenda;
    return '<header class="rsp-atas"><div class="tumbuh"><b class="potong">' + e(a.nama) + '</b><small>' + e(B.fmtTanggal(a.tanggal, 'pendek') + ' · ' + a.jamMulai + (a.lokasi ? ' · ' + a.lokasi : '')) + '</small></div><div class="rsp-jumlah"><b class="angka" data-n>0</b><small>hadir</small></div>' +
      '<button type="button" class="tb-ikon" data-r="menu" aria-label="Pilihan">' + ikon('ellipsis') + '</button></header>' +
      '<div class="rsp-isi"><section class="rsp-kamera"><video playsinline muted></video><span class="rsp-bingkai" aria-hidden="true"></span><p class="rsp-status" data-status>Menyalakan kamera…</p><div class="rsp-tap" data-tap hidden></div><div class="rsp-tanda" data-tanda role="status" aria-live="assertive"></div></section>' +
      '<section class="rsp-panel"><div data-antre class="rsp-antre" hidden></div><div class="rsp-aksi"><button type="button" class="btn" data-r="cari">' + ikon('user-check') + 'Absen manual</button><button type="button" class="btn" data-r="tamu">' + ikon('user-plus') + 'Peserta baru</button>' + (bisaTap() ? '<button type="button" class="btn" data-r="nfc">' + ikon('nfc') + 'Tap kartu NFC</button>' : '') + '</div>' +
      '<form class="rsp-ketik" novalidate><input class="inp" name="kode" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Ketik kode, mis. ITI-SM-00001" aria-label="Kode anggota"><button type="submit" class="btn">Catat</button></form><div class="rsp-log" data-log></div></section></div>';
  }
  function kosong(judul, sub, aksi) { return '<div class="rsp-kosong">' + U.kosong('calendar-days', judul, sub, aksi) + '</div>'; }

  /* ---------- buka satu agenda ---------- */
  function buka(el, agendaId, o) {
    tutup();
    R = { el: el, o: o || {}, hadir: {}, peta: {}, log: [], jumlah: 0, ag: agendaId, mode: 'qr', noKam: 0, bisu: MR.Pref.ambil('resepsi_bisu', '0') === '1' };
    var saya = R; el.className = 'rsp'; el.innerHTML = '<div class="rsp-kosong">' + MR.htmlPemuat('Menyiapkan daftar anggota…') + '</div>';
    return muat(agendaId).then(function (d) {
      if (R !== saya) return;
      R.agenda = d.agenda.filter(function (a) { return a.id === agendaId; })[0]; if (!R.agenda) throw new Error('Agenda tidak ditemukan.');
      R.semua = d.agenda; terapkan(d);
      try { localStorage.setItem(K_MEJA, JSON.stringify({ id: agendaId, nama: R.agenda.nama, hari: B.hariIni() })); } catch (x) { }
      el.innerHTML = html(); gambarJumlah(); gambarAntre(); gambarLog(); kunciLayar(); if (bisaTap() && MR.Pref.ambil('resepsi_mode', 'qr') === 'tap') modeTap(); else { kamera(); nfcOtomatis(); }
      el.onclick = klik; el.querySelector('.rsp-ketik').onsubmit = function (ev) { ev.preventDefault(); var i = this.kode, v = i.value; i.value = ''; akhir.k = ''; kode(v, 'KARTU'); };
      D.addEventListener('keydown', alat, true); W.addEventListener('online', saatSinyal); W.addEventListener('offline', gambarAntreAman);
      R.ulang = setInterval(function () { if (antre().length) kirim(); }, 12000);
      /* petugas lain di meja lain: daftar hadir disegarkan */
      R.segar = setInterval(function () { if (D.visibilityState === 'visible' && navigator.onLine !== false && !antre().length) muat(agendaId, true).then(function (x) { if (R === saya) { terapkan(x); gambarJumlah(); } }).catch(function () { }); }, 45000);
      kirim();
    }).catch(function (er) { if (R !== saya) return; el.innerHTML = kosong('Belum bisa dibuka', er.message, '<button type="button" class="btn primer" data-r="ulang">Coba lagi</button> <button type="button" class="btn" data-r="keluar">Kembali</button>'); el.onclick = klik; });
  }
  /* data terakhir disimpan: bila halaman dimuat ulang saat sinyal putus, meja tetap bisa dipakai */
  function muat(id, diam) {
    return API.panggil('resepsi.data', { agendaId: id }, { diam: !!diam }).then(function (d) { try { localStorage.setItem('ibad_resepsi_data', JSON.stringify({ id: id, d: d, hari: B.hariIni() })); } catch (x) { } return d; }, function (er) {
      var s = null; try { s = JSON.parse(localStorage.getItem('ibad_resepsi_data') || 'null'); } catch (x) { }
      if (s && s.id === id && s.hari === B.hariIni() && (er.code === 'JARINGAN' || er.code === 'WAKTU')) return s.d;
      throw er;
    });
  }
  function terapkan(d) {
    R.anggota = d.anggota || []; R.peta = {};
    R.anggota.forEach(function (x) { String(x[4] || '').split(',').forEach(function (k) { if (k) R.peta[k] = x; }); R.peta[x[2]] = x; });
    var h = {}, tamu = 0; (d.hadir || []).forEach(function (x) { if (x[0]) h[x[0]] = x[1]; else tamu++; });
    antre().forEach(function (a) { if (a.ag !== R.ag) return; if (a.it.tamu) tamu++; else { var k = a.it.kode && B.bacaKode(a.it.kode), p = a.it.profilId || (k && R.peta[k.kode] && R.peta[k.kode][0]); if (p) h[p] = h[p] || jam(a.it.waktu); } });
    R.hadir = h; R.jumlah = Object.keys(h).length + tamu;
  }
  function kamera() {
    var v = R.el.querySelector('video'), st = R.el.querySelector('[data-status]'), wk = R.el.querySelector('.rsp-kamera'), saya = R, no = ++R.noKam;
    wk.classList.remove('mati', 'siap'); st.textContent = 'Menyalakan kamera…';
    R.tungguKam = Pindai.kamera(v, function (t) { if (R === saya && !MR.UI.adaLapis()) kode(t, 'KARTU'); }).then(function (k) { if (R !== saya || saya.noKam !== no) { k.berhenti(); return; } R.kam = k; st.textContent = 'Arahkan kamera ke QR kartu'; wk.classList.add('siap'); })
      .catch(function (er) { if (R !== saya || saya.noKam !== no) return; st.textContent = er.message + ' Alat pemindai, NFC, dan absen manual tetap bisa dipakai.'; wk.classList.add('mati'); });
  }
  function matikanKamera() { R.noKam++; if (R.kam) R.kam.berhenti(); R.kam = null; R.el.querySelector('video').srcObject = null; R.el.querySelector('.rsp-kamera').classList.remove('mati', 'siap'); }
  function kunciLayar() { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (l) { if (R) R.kunci = l; else l.release(); }).catch(function () { }); }
  function saatSinyal() { if (R) { gambarAntre(); kirim(); } }
  function gambarAntreAman() { if (R) gambarAntre(); }
  /* alat pemindai USB/Bluetooth mengetik cepat lalu Enter */
  var ketikan = '', tKetik = 0;
  function alat(ev) {
    if (!R || MR.UI.adaLapis() || /INPUT|TEXTAREA|SELECT/.test((ev.target || {}).tagName)) return;
    /* memakai waktu tombolnya ditekan, bukan waktu diproses: pembacaan kamera bisa menunda proses lebih dari 0,1 detik */
    if (ev.timeStamp - tKetik > 400) ketikan = ''; tKetik = ev.timeStamp;
    if (ev.key === 'Enter') { if (ketikan.length >= 6) { ev.preventDefault(); ev.stopPropagation(); kode(ketikan, 'KARTU'); } ketikan = ''; return; }
    if (ev.key && ev.key.length === 1) { ketikan += ev.key; if (ketikan.length > 3) ev.stopPropagation(); }
  }
  function tutup() {
    if (!R) return; var r = R; R = null; try { localStorage.removeItem(K_MEJA); } catch (x) { } clearTimeout(r.tm); clearTimeout(r.tmTap); clearInterval(r.ulang); clearInterval(r.segar);
    if (r.kam) r.kam.berhenti(); if (r.nfc) r.nfc.abort(); if (r.kunci) r.kunci.release().catch(function () { });
    D.removeEventListener('keydown', alat, true); W.removeEventListener('online', saatSinyal); W.removeEventListener('offline', gambarAntreAman);
  }

  /* ---------- tindakan ---------- */
  function klik(ev) {
    var b = ev.target.closest('[data-r]'); if (!b || !R) return; var a = b.getAttribute('data-r');
    if (a === 'cari') cari(); else if (a === 'tamu') tamu(''); else if (a === 'nfc') { if (R.mode === 'tap') modeQr(); else modeTap(); } else if (a === 'nyala') modeTap(); else if (a === 'ulang') buka(R.el, R.ag, R.o); else if (a === 'keluar') R.o.kembali();
    else if (a === 'menu') U.menuTarik(b, [{ label: R.bisu ? 'Nyalakan suara' : 'Matikan suara', ikon: R.bisu ? 'volume-2' : 'volume-x', fn: function () { R.bisu = !R.bisu; MR.Pref.simpan('resepsi_bisu', R.bisu ? '1' : '0'); } },
      { label: 'Segarkan daftar', ikon: 'refresh-cw', fn: function () { var s = R; MR.UI.kerja(null, function () { return muat(s.ag); }).then(function (d) { if (R === s) { terapkan(d); gambarJumlah(); MR.UI.toast('Daftar diperbarui.', 'ok'); } }).catch(function () { }); } }]
      .concat(D.documentElement.requestFullscreen ? [{ label: D.fullscreenElement ? 'Keluar layar penuh' : 'Layar penuh', ikon: D.fullscreenElement ? 'minimize' : 'maximize', fn: function () { if (D.fullscreenElement) D.exitFullscreen(); else D.documentElement.requestFullscreen().catch(function () { }); } }] : [])
      .concat([{ label: 'Info kegiatan', ikon: 'megaphone', fn: function () { MR.UI.kerja(null, function () { return API.Q('majelis.info', {}, { umur: 300000 }); }).then(function (d) { InfoMajelis.semua(d); }).catch(function () { }); } }, { label: 'Ganti agenda', ikon: 'calendar-days', fn: function () { R.o.pilih(); } }, { label: 'Bantuan', ikon: 'circle-help', fn: function () { Bantuan.modal('resepsi'); } }, '-', { label: R.o.labelKeluar || 'Tutup', ikon: R.o.labelKeluar ? 'log-out' : 'x', fn: function () { selesai(R.o.kembali); } }]));
  }
  /* jangan sampai keluar dengan catatan yang belum terkirim tanpa sadar */
  function selesai(fn) {
    var n = antre().length; if (!n) return fn();
    MR.UI.konfirmasi({ judul: n + ' catatan belum terkirim', pesan: 'Catatan tersimpan di HP ini dan dikirim otomatis saat Meja Resepsionis dibuka lagi dengan sinyal. Jangan hapus data peramban sebelum terkirim.', ok: 'Tetap tutup' }).then(function (y) { if (y) fn(); });
  }
  function cari() {
    var m = MR.UI.modal({ judul: 'Absen manual', sub: 'Untuk peserta yang lupa membawa kartu. Cari nama, nomor HP, atau kode anggota, lalu ketuk namanya.', isi: '<div class="cari"><span>' + ikon('search') + '</span><input type="search" data-q placeholder="Ketik minimal 3 huruf…" autocomplete="off"></div><div class="palet-hasil" data-h></div>', kaki: '<button type="button" class="btn" data-baru>' + ikon('user-plus') + 'Peserta baru</button><button type="button" class="btn primer" data-tutup>Tutup</button>' });
    var q = m.el.querySelector('[data-q]'), h = m.el.querySelector('[data-h]'), no = 0;
    function gambar(l, lagi, ket) {
      h.innerHTML = l.length ? l.map(function (x) { var s = R.hadir[x.profilId]; return '<button type="button" class="orang-mini" data-pid="' + e(x.profilId) + '" data-nama="' + e(x.nama) + '" data-kode="' + e(x.kode || '') + '">' + U.avatar({ nama: x.nama }, 'kecil') + '<span class="tumbuh"><b>' + e(x.nama) + '</b><small>' + e([x.kode, x.hp, x.kota].filter(Boolean).join(' · ')) + '</small></span>' + (s ? '<span class="status cek">Sudah ' + e(s) + '</span>' : ikon('check')) + '</button>'; }).join('') + (lagi ? '<p class="redup teks-kecil" style="padding:8px">+' + lagi + ' lainnya. Tulis nama lebih lengkap.</p>' : '') : U.kosong('search', 'Nama belum ada di data', ket || 'Bila baru pertama kali ikut, daftarkan sebagai peserta baru.') + '<button type="button" class="btn lebar-penuh" data-daftar>' + ikon('user-plus') + 'Daftarkan "' + e(q.value.trim()) + '"</button>';
    }
    q.addEventListener('input', MR.U.debounce(function () {
      var t = q.value.trim(), n = ++no; if (t.length < 3) { h.innerHTML = ''; return; }
      API.panggil('resepsi.cari', { q: t }, { diam: true }).then(function (d) { if (n === no) gambar(d.daftar, d.lagi); }, function () {
        if (n !== no || !R) return; var s = B.normTeks(t).toUpperCase();                       /* tanpa sinyal: cari di daftar anggota di HP */
        gambar(R.anggota.filter(function (x) { return (B.normTeks(x[1]) + ' ' + x[2]).toUpperCase().indexOf(s) > -1; }).slice(0, 15).map(function (x) { return { profilId: x[0], nama: x[1], kode: x[2] }; }), 0, 'Sinyal putus: hanya anggota Shahib yang bisa dicari.');
      });
    }, 260));
    function daftarkan() { var v = q.value.trim(); m.tutup(); tamu(/\d{4,}/.test(v) ? '' : v); }
    h.onclick = function (ev) { if (ev.target.closest('[data-daftar]')) return daftarkan(); var b = ev.target.closest('[data-pid]'); if (!b) return; m.tutup(); hadirkan(b.dataset.pid, b.dataset.nama, b.dataset.kode, '', { profilId: b.dataset.pid, cara: 'MANUAL' }, ''); };
    m.el.querySelector('[data-baru]').onclick = daftarkan;
    setTimeout(function () { q.focus(); }, 80);
  }
  /* domisili yang baru saja diketik di HP ini, supaya tidak mengetik berulang */
  function kotaDipakai() { try { return JSON.parse(localStorage.getItem('ibad_resepsi_kota') || '[]'); } catch (x) { return []; } }
  function ingatKota(v) { var l = kotaDipakai().filter(function (x) { return x.toLowerCase() !== v.toLowerCase(); }); l.unshift(v); try { localStorage.setItem('ibad_resepsi_kota', JSON.stringify(l.slice(0, 12))); } catch (x) { } }
  function tamu(nama) {
    var kota = kotaDipakai();
    var m = MR.UI.modal({ judul: 'Peserta baru', sub: 'Untuk yang baru pertama kali ikut. Langsung tersimpan sebagai peserta Taklim.', sempit: true, isi: U.form([{ k: 'nama', label: 'Nama lengkap', nilai: nama, wajib: true, maks: 80 }, { k: 'kota', label: 'Domisili', wajib: true, maks: 60, ph: 'Mis. Kaliwates, Jember', saran: kota },
      { k: 'hp', label: 'Nomor HP / WhatsApp (opsional)', jenis: 'hp', ph: '0812 3456 7890' }, { k: 'pengajak', label: 'Kode pengajak (opsional)', ph: 'ITI-SM-00001', bantu: 'Kode anggota orang yang mengajak. Poinnya masuk ke pengajak.' }]), kaki: '<button type="button" class="btn" data-tutup>Batal</button><button type="button" class="btn primer" data-ok>' + ikon('check') + 'Catat hadir</button>' });
    m.el.querySelector('[data-ok]').onclick = function () {
      var f = m.el.querySelector('form'), d = U.bacaForm(f), g = {}, kp = d.pengajak && B.bacaKode(d.pengajak);
      if (d.nama.length < 3) g.nama = 'Nama minimal 3 huruf.'; if (d.kota.length < 2) g.kota = 'Isi domisili, mis. nama kota atau kecamatan.'; if (d.hp && !B.hpValid(d.hp)) g.hp = 'Nomor HP tidak sah. Kosongkan bila tidak ada.';
      if (d.pengajak && !(kp && R.peta[kp.kode] && R.peta[kp.kode][6])) g.pengajak = 'Kode tidak ditemukan.';
      if (Object.keys(g).length) { MR.UI.tandaiGalat(f, g); return; }
      var it = { kid: kid(), waktu: Date.now(), tamu: { nama: d.nama, kota: d.kota, hp: d.hp, pengajak: kp ? kp.kode : '' } }, simpan = function (tetap) { it.tetap = tetap; m.tutup(); R.jumlah++; masuk(it, { tanda: 'HIJAU', nama: d.nama.toUpperCase(), kode: '', ket: 'Peserta baru' }); tanda('HIJAU', d.nama, 'Peserta baru tercatat'); };
      ingatKota(d.kota);
      /* ada sinyal: periksa dulu apakah nama atau nomornya sudah ada di data */
      MR.UI.kerja(this, function () { return API.panggil('resepsi.catat', { agendaId: R.ag, items: [it] }, { diam: true, batas: 9000 }).catch(function (er) { if (er.code === 'JARINGAN' || er.code === 'WAKTU') return null; throw er; }); }, { form: f }).then(function (r) {
        if (!r) return simpan('ANTRE');          /* tanpa sinyal: server yang memeriksa saat terkirim */
        var h = r.hasil[0]; R.jumlah = r.jumlah;
        if (h.tanda === 'MERAH') { if (h.fields) MR.UI.tandaiGalat(f, h.fields); else MR.UI.toast(h.pesan, 'warn'); return; }
        if (h.tanda === 'TANYA') return tanya(m, h, simpan);
        if (h.profilId) R.hadir[h.profilId] = h.jam;
        m.tutup(); gambarJumlah(); R.log.unshift({ tanda: h.tanda, nama: h.nama, ket: h.pesan, jam: h.jam, simpan: 1, kid: h.kid }); gambarLog(); tanda(h.tanda, h.nama, h.pesan);
      }).catch(function () { });
    };
  }
  function tanya(m, h, simpan) {
    var w = m.el.querySelector('.ov-isi'), k = m.el.querySelector('.ov-kaki');
    w.innerHTML = '<p>' + e(h.pesan || 'Data ini sudah ada') + '. Apakah yang hadir salah satu dari ini?</p><div class="palet-hasil" style="margin-top:10px">' + h.calon.map(function (c) { return '<button type="button" class="orang-mini" data-pid="' + e(c.profilId) + '" data-nama="' + e(c.nama) + '">' + U.avatar({ nama: c.nama }, 'kecil') + '<span class="tumbuh"><b>' + e(c.nama) + '</b><small>' + e([c.kota, c.hp].filter(Boolean).join(' · ') || 'Catat sebagai orang ini') + '</small></span>' + ikon('chevron-right', 'kecil') + '</button>'; }).join('') + '</div>';
    k.innerHTML = '<button type="button" class="btn" data-lain>Bukan, ini orang baru</button>'; k.querySelector('[data-lain]').onclick = function () { simpan(true); };
    w.onclick = function (ev) { var b = ev.target.closest('[data-pid]'); if (!b) return; m.tutup(); hadirkan(b.dataset.pid, b.dataset.nama, '', '', { profilId: b.dataset.pid, cara: 'MANUAL' }, ''); };
  }
  /* ---------- tap kartu NFC ---------- */
  /* Chrome Android membaca kartu di layar ini. HP lain (Samsung Internet lama, iPhone) membuka tautan kartunya di portal/k.html */
  function bisaTap() { return 'NDEFReader' in W || /Android|iPhone/i.test(navigator.userAgent); }
  /* mode QR di HP yang NFC-nya tetap jalan selama kamera menyala: bila izinnya sudah ada, dua-duanya aktif */
  function nfcOtomatis() {
    if (!('NDEFReader' in W) || !navigator.permissions) return; var saya = R;
    try { navigator.permissions.query({ name: 'nfc' }).then(function (s) { if (R === saya && s.state === 'granted' && saya.mode === 'qr' && !saya.nfc) bacaNfc().catch(function () { }); }, function () { }); } catch (x) { }
  }
  function lepasNfc() { if (R.nfc) R.nfc.abort(); R.nfc = null; }
  function bacaNfc() {
    var c = new AbortController(), r = new W.NDEFReader(), saya = R; R.nfc = c;
    r.onreading = function (ev) {
      if (R !== saya || c.signal.aborted) return; var ada = false; terbaca();
      ev.message.records.forEach(function (x) { if (ada || (x.recordType !== 'url' && x.recordType !== 'text')) return; ada = true; akhir.k = ''; kode(new TextDecoder(x.encoding || 'utf-8').decode(x.data), 'NFC'); });
      if (!ada) salah('Kartu NFC', 'Kartu masih kosong atau bukan kartu IBAD TOUR.');
    };
    r.onreadingerror = function () { if (R !== saya || c.signal.aborted) return; terbaca(); salah('Kartu tidak terbaca', 'Tempelkan sekali lagi. Bila tetap sama, HP ini tidak mendukung jenis kartunya: pakai Pindai QR atau Absen manual.'); };
    return r.scan({ signal: c.signal }).catch(function (er) { if (saya.nfc === c) saya.nfc = null; throw er; });
  }
  function terbaca() { clearTimeout(R.tmTap); var x = R.el.querySelector('[data-lama]'); if (x) x.hidden = true; }
  function gambarMode() {
    var tap = R.mode === 'tap', b = R.el.querySelector('[data-r=nfc]'); R.el.querySelector('.rsp-kamera').classList.toggle('tap', tap); R.el.querySelector('[data-tap]').hidden = !tap;
    if (b) b.innerHTML = tap ? ikon('scan-line') + 'Pindai QR' : ikon('nfc') + 'Tap kartu NFC';
  }
  var TAP = {
    mulai: ['Menyalakan pembaca kartu…', 'Kamera dimatikan dulu supaya NFC bisa membaca.'],
    nyala: ['Tempelkan kartu ke belakang HP', 'Pembaca menyala. Tahan 1–2 detik sampai namanya muncul.'],
    tautan: ['Tempelkan kartu ke belakang HP', 'HP membuka halaman baru yang langsung mencatat hadir. Bila muncul tautan atau notifikasi, ketuk.'],
    izin: ['Pembaca belum menyala', 'Tekan tombol di bawah, lalu pilih Izinkan. Bila tidak ada pertanyaan, ketuk ikon di sebelah kiri alamat situs → Izin → NFC → Izinkan.', 'Nyalakan pembaca'],
    mati: ['NFC di HP ini mati', 'Nyalakan NFC di Pengaturan HP, lalu tekan tombol di bawah.', 'Coba lagi'],
    tidakAda: ['HP ini tidak punya NFC', 'Pakai Pindai QR atau Absen manual, atau pindah ke HP lain.', 'Coba lagi']
  };
  function gambarTap(k) {
    var el = R.el.querySelector('[data-tap]'), t = TAP[k], hidup = k === 'nyala' || k === 'tautan'; clearTimeout(R.tmTap);
    el.className = 'rsp-tap' + (hidup ? ' jalan' : ''); el.setAttribute('data-tap', k);
    el.innerHTML = '<span class="nfc-ikon">' + ikon(t[2] ? 'triangle-alert' : 'nfc') + '</span><b>' + t[0] + '</b><p>' + t[1] + '</p>' + (t[2] ? '<button type="button" class="btn primer" data-r="nyala">' + t[2] + '</button>' : '') +
      (hidup ? '<p class="rsp-lama" data-lama hidden>Belum terbaca? Geser kartu pelan-pelan dari tengah ke dekat kamera belakang, dan lepas casing yang tebal. Bila tetap tidak terbaca, pakai Pindai QR atau Absen manual.</p>' : '');
    if (hidup) R.tmTap = setTimeout(function () { var x = el.querySelector('[data-lama]'); if (x) x.hidden = false; }, 15000);
  }
  function modeTap() {
    var saya = R, no; R.mode = 'tap'; MR.Pref.simpan('resepsi_mode', 'tap'); var kam = !!R.kam || !!R.tungguKam; matikanKamera(); no = R.noKam; lepasNfc(); gambarMode();
    if (!('NDEFReader' in W)) return gambarTap('tautan');
    gambarTap('mulai'); var jeda = function (ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); };
    /* pembaca dinyalakan sesudah kamera benar-benar dilepas */
    Promise.race([Promise.resolve(R.tungguKam), jeda(1500)]).then(function () { return jeda(kam ? 500 : 0); }).then(function () {
      if (R !== saya || saya.noKam !== no) return; saya.tungguKam = null;
      return bacaNfc().then(function () { if (R === saya && saya.noKam === no) gambarTap('nyala'); }, function (er) { if (R !== saya || saya.noKam !== no) return; var n = er && er.name; if (n !== 'AbortError') gambarTap(n === 'NotAllowedError' ? 'izin' : n === 'NotReadableError' ? 'mati' : 'tidakAda'); });
    });
  }
  function modeQr() { R.mode = 'qr'; MR.Pref.simpan('resepsi_mode', 'qr'); clearTimeout(R.tmTap); gambarMode(); kamera(); }
  /* kartu ditap di luar layar ini (tab baru portal/k.html): hasilnya ikut tampil di sini */
  W.addEventListener('storage', function (ev) {
    if (ev.key !== K_TAP || !ev.newValue || !R) return; var x = null; try { x = JSON.parse(ev.newValue); } catch (er) { } if (!x || x.ag !== R.ag || !x.h) return;
    var h = x.h; if (x.jumlah != null) R.jumlah = x.jumlah; if (h.profilId && h.jam) R.hadir[h.profilId] = h.jam;
    R.log.unshift({ tanda: h.tanda, nama: h.nama || 'Kartu NFC', kode: h.kode, ket: h.pesan, jam: h.jam || jam(), simpan: 1, kid: h.kid }); R.log = R.log.slice(0, 40); gambarJumlah(); gambarAntre(); gambarLog();
  });
  /* catatan yang belum terkirim dikirim dulu sebelum keluar otomatis (paling lama 8 detik) */
  function kirimSisa() { return antre().length ? Promise.race([Promise.resolve(kirim()).catch(function () { }), new Promise(function (ok) { setTimeout(ok, 8000); })]) : Promise.resolve(); }

  /* ---------- memilih agenda ---------- */
  function pilihAgenda(el, o, otomatis) {
    tutup(); el.className = 'rsp'; el.innerHTML = '<div class="rsp-kosong">' + MR.htmlPemuat('Memuat agenda…') + '</div>';
    API.panggil('resepsi.data', {}).then(function (d) {
      var l = d.agenda.filter(function (a) { return a.tanggal === d.hari; });
      if (otomatis && l.length === 1) return o.buka(l[0].id);
      var tomb = '<button type="button" class="btn" data-keluar>' + ikon(o.labelKeluar ? 'log-out' : 'x') + (o.labelKeluar || 'Tutup') + '</button>';
      el.innerHTML = '<div class="rsp-pilih"><h1>Meja Resepsionis</h1><p class="redup">' + e(B.fmtTanggal(d.hari, 'hari')) + '</p>' + (d.agenda.length ? '<div class="tumpuk-8" style="margin:18px 0">' + d.agenda.map(function (a) { return '<button type="button" class="kd" data-ag="' + e(a.id) + '"><div class="kd-atas"><span class="tgl-kotak"><b>' + e(a.tanggal.slice(8, 10)) + '</b><small>' + e(B.BULAN[+a.tanggal.slice(5, 7) - 1].slice(0, 3)) + '</small></span><div class="tumbuh"><div class="kd-nama">' + e(a.nama) + '</div><div class="kd-sub">' + (a.tanggal === d.hari ? '<b>Hari ini</b> · ' : '') + e(a.jamMulai + (a.lokasi ? ' · ' + a.lokasi : '')) + '</div></div>' + ikon('chevron-right') + '</div></button>'; }).join('') + '</div>' : kosong('Tidak ada agenda yang bisa dibuka hari ini', 'Minta admin menambah agenda di menu Majelis Taklim.')) + (d.info && (d.info.datang.length || d.info.lalu.length) ? '<section class="mj-blok" data-info-majelis><h2>Info kegiatan</h2>' + InfoMajelis.kartu(d.info) + '</section>' : '') + tomb + '</div>';
      el.onclick = function (ev) { var b = ev.target.closest('[data-ag]'), mj = ev.target.closest('[data-mj]'); if (mj) InfoMajelis.buka(d.info, mj.dataset.mj); else if (b) o.buka(b.dataset.ag); else if (ev.target.closest('[data-keluar]')) o.kembali(); };
    }).catch(function (er) {
      var s = null; try { s = JSON.parse(localStorage.getItem('ibad_resepsi_data') || 'null'); } catch (x) { }
      if (s && s.hari === B.hariIni() && er.code === 'JARINGAN') return o.buka(s.id);
      el.innerHTML = kosong('Belum bisa dibuka', er.message, '<button type="button" class="btn primer" data-lagi>Coba lagi</button> <button type="button" class="btn" data-keluar>' + (o.labelKeluar || 'Kembali') + '</button>');
      el.onclick = function (ev) { if (ev.target.closest('[data-lagi]')) pilihAgenda(el, o, otomatis); else if (ev.target.closest('[data-keluar]')) o.kembali(); };
    });
  }
  /* peran Panitia: seluruh aplikasi hanya layar ini */
  function mandiri(akar, x) {
    D.title = 'Meja Resepsionis · IBAD TOUR'; akar.innerHTML = '<div></div>'; var el = akar.firstChild;
    var o = { labelKeluar: 'Keluar', kembali: function () { tutup(); try { localStorage.removeItem('ibad_resepsi_data'); } catch (er) { } x.keluar(); }, pilih: function () { pilihAgenda(el, o, false); }, buka: function (id) { buka(el, id, o); } };
    pilihAgenda(el, o, true);
  }
  /* App Kantor: #/resepsi atau #/resepsi/<agenda>. Layar dipasang langsung di body: di dalam halaman yang
     sedang beranimasi, position:fixed ikut terkurung dan layarnya terpotong. */
  function layar(pasang) { var x = D.getElementById('layar-resepsi'); if (x) x.remove(); D.body.classList.toggle('ada-resepsi', !!pasang); if (!pasang) return null; x = D.createElement('div'); x.id = 'layar-resepsi'; D.body.appendChild(x); return x; }
  MR.Router.daftar('resepsi', {
    judul: 'Meja Resepsionis', tetap: true,
    render: function (ctx) {
      var id = ctx.arg[0] || '';
      var o = { kembali: function () { tutup(); location.hash = '#/majelis' + (id ? '/' + id : ''); }, pilih: function () { tutup(); location.hash = '#/resepsi'; }, buka: function (x) { location.replace('#/resepsi/' + x); } };
      ctx.nanti(function () { var el = layar(true); if (id) buka(el, id, o); else pilihAgenda(el, o, false); });
    },
    perbarui: function () { tutup(); return false; }
  });
  W.addEventListener('hashchange', function () { if (!/^#\/resepsi/.test(location.hash)) { tutup(); layar(false); } });
  W.Resepsi = { mandiri: mandiri, terbuka: function () { return !!R; }, tutup: tutup, lepas: function () { tutup(); layar(false); }, kirimSisa: kirimSisa };
})(window, document);
