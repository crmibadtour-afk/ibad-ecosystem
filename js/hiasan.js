/* =====================================================================
 * hiasan.js — v3.0.0: gambar bertema umrah (dipakai App Kantor, Portal, Absensi, Formulir).
 *  Foto per slot : img/tema/<slot> diolah alat/bangun-foto.js menjadi WebP dua ukuran, daftarnya di tema-foto.js.
 *                  Slot tanpa foto memakai gradasi charcoal–emas (css/hiasan.css), jadi tampilannya tidak pernah kosong.
 *  Ilustrasi     : enam gambar garis untuk keadaan kosong, warnanya mengikuti token tema.
 *  Tampilan ringan: foto dimatikan. Otomatis bila Save-Data aktif atau koneksi lambat; bisa diatur per perangkat.
 * ===================================================================== */
(function (W, D) {
  'use strict';
  var KUNCI = 'ibad_ringan', F = W.TEMA_FOTO || {}, akar = D.documentElement;

  /* ---------------- Tampilan ringan ---------------- */
  function pilihan() { try { var v = localStorage.getItem(KUNCI); return v === '1' || v === '0' ? v : ''; } catch (e) { return ''; } }
  function lambat() { var c = navigator.connection || {}; return !!c.saveData || /^(slow-2g|2g|3g)$/.test(c.effectiveType || ''); }
  function ringan() { var p = pilihan(); return p ? p === '1' : lambat(); }
  function atur(v) { try { if (v === '') localStorage.removeItem(KUNCI); else localStorage.setItem(KUNCI, v); } catch (e) { } tandai(); }
  function tandai() { var r = ringan(), dulu = akar.dataset.ringan === '1'; akar.dataset.ringan = r ? '1' : '0'; if (r !== dulu) segarkan(); }

  /* ---------------- foto per slot ---------------- */
  function berkas(slot) { return (F.slot || {})[slot] || null; }
  /* isi elemen hiasan: <picture> bila fotonya ada, selain itu dibiarkan kosong (gradasi CSS). utama = berada di layar pertama. */
  function gambar(slot, utama) {
    var f = berkas(slot); if (!f || ringan()) return '';
    var u = function (x) { return 'img/tema/jadi/' + x[0]; };
    return '<picture><source media="(max-width: 720px)" srcset="' + u(f.hp) + '" width="' + f.hp[1] + '" height="' + f.hp[2] + '"><img src="' + u(f.desktop) + '" width="' + f.desktop[1] + '" height="' + f.desktop[2] + '" alt="" decoding="async" ' + (utama ? 'fetchpriority="high"' : 'loading="lazy"') + '></picture>';
  }
  /* nada = gradasi cadangan yang dipakai selama fotonya belum ada atau belum selesai dimuat */
  function html(slot, o) { o = o || {}; return '<div class="hias" data-slot="' + slot + '" data-nada="' + (o.nada || slot) + '"' + (o.utama ? ' data-utama' : '') + ' aria-hidden="true">' + gambar(slot, o.utama) + '</div>'; }
  function segarkan() { D.querySelectorAll('.hias[data-slot]').forEach(function (x) { if (!x.dataset.khusus) x.innerHTML = gambar(x.dataset.slot, x.hasAttribute('data-utama')); }); }

  /* ---------------- kartu sapaan: mengikuti jam perangkat dan musim Hijriah ---------------- */
  function waktu(d) { var j = (d || new Date()).getHours(); return j >= 3 && j < 6 ? 'subuh' : j >= 6 && j < 15 ? 'siang' : j >= 15 && j < 18 ? 'sore' : 'malam'; }
  /* h = { hari, bulan } dari Bersama.hijriBagian */
  function musim(h) { return !h ? '' : h.bulan === 9 ? 'ramadhan' : h.bulan === 12 && h.hari <= 13 ? 'dzulhijjah' : h.bulan === 1 && h.hari <= 10 ? 'muharram' : ''; }
  /* musim yang fotonya belum ada tetap memakai foto waktu; bila keduanya belum ada, gradasi musimnya yang tampil */
  function slotSapaan(h, d) { var m = musim(h), t = waktu(d); return { slot: 'sapaan-' + (m && (berkas('sapaan-' + m) || !berkas('sapaan-' + t)) ? m : t), nada: m || t }; }
  var hijriKini = null;
  function sapaan(h) { hijriKini = h; var s = slotSapaan(typeof h === 'function' ? h() : h); return html(s.slot, { nada: s.nada, utama: true }); }
  function periksaWaktu() {
    var x = D.querySelector('.hias[data-slot^="sapaan-"]'); if (!x || D.hidden) return;
    var s = slotSapaan(typeof hijriKini === 'function' ? hijriKini() : hijriKini); if (x.dataset.slot !== s.slot || x.dataset.nada !== s.nada) x.outerHTML = sapaan(hijriKini);
  }
  setInterval(periksaWaktu, 60000); D.addEventListener('visibilitychange', periksaWaktu);

  /* ---------------- enam ilustrasi garis ---------------- */
  var G = {
    koper: '<path class="em-isi" d="M30 40h66a8 8 0 0 1 8 8v36a8 8 0 0 1-8 8H30a8 8 0 0 1-8-8V48a8 8 0 0 1 8-8Z"/><path d="M30 40h66a8 8 0 0 1 8 8v36a8 8 0 0 1-8 8H30a8 8 0 0 1-8-8V48a8 8 0 0 1 8-8Z"/><path d="M49 40V29a7 7 0 0 1 7-7h14a7 7 0 0 1 7 7v11"/><path class="em" d="M40 40v52M86 40v52"/><path class="em" d="M35 60h10M81 60h10"/><path d="M34 92v4M92 92v4"/><path class="em" d="m63 57 3.2 4.6 5.4-1.6-1.6 5.4 4.6 3.2-4.6 3.2 1.6 5.4-5.4-1.6L63 80.2l-3.2-4.6-5.4 1.6 1.6-5.4-4.6-3.2 4.6-3.2-1.6-5.4 5.4 1.6Z"/><path d="M104 52h5a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4h-1l-4-4"/>',
    sajadah: '<path class="em-isi" d="M42 14h48v76H42z"/><path d="M42 14h48v76H42z"/><path class="em" d="M48 20h36v64H48z"/><path class="em" d="M54 84V50c0-9 7-11 12-20 5 9 12 11 12 20v34"/><path d="M66 38v7M62.5 48.5h7L68 56h-4Z"/><path d="M46 14V9M52 14V9M58 14V9M66 14V9M74 14V9M80 14V9M86 14V9M46 95v-5M52 95v-5M58 95v-5M66 95v-5M74 95v-5M80 95v-5M86 95v-5"/><path class="em" d="M57 70h18M57 76h18"/>',
    tasbih: '<path class="benang" d="M66 78C44 78 26 64 26 46S44 14 66 14s40 14 40 32-18 32-40 32Z"/><g class="butir"><circle cx="66" cy="14" r="4.5"/><circle cx="80" cy="16" r="4.5"/><circle cx="92.5" cy="22.5" r="4.5"/><circle cx="102" cy="32" r="4.5"/><circle cx="106" cy="45" r="4.5"/><circle cx="103" cy="58" r="4.5"/><circle cx="94.5" cy="68" r="4.5"/><circle cx="82" cy="75" r="4.5"/><circle cx="52" cy="16" r="4.5"/><circle cx="39.5" cy="22.5" r="4.5"/><circle cx="30" cy="32" r="4.5"/><circle cx="26" cy="45" r="4.5"/><circle cx="29" cy="58" r="4.5"/><circle cx="37.5" cy="68" r="4.5"/><circle cx="50" cy="75" r="4.5"/></g><path class="em em-tutup" d="M66 72.5c3.600 0 6 2.600 6 6.200 0 3.800-2.600 5.800-6 8.300-3.400-2.5-6-4.5-6-8.300 0-3.600 2.400-6.200 6-6.200Z"/><path class="em" d="M66 87v5M61 92h10M61.5 92 60 101M66 92v9M70.5 92 72 101"/>',
    kurma: '<path class="em-isi" d="M14 62h62c0 16-12 27-31 27S14 78 14 62Z"/><path d="M14 62h62c0 16-12 27-31 27S14 78 14 62Z"/><path d="M34 89h22v5H34z"/><path class="em" d="M22 71c7 4 39 4 46 0"/><ellipse class="tutup" cx="31" cy="54" rx="11" ry="6.5" transform="rotate(-18 31 54)"/><ellipse class="tutup" cx="58" cy="54" rx="11" ry="6.5" transform="rotate(16 58 54)"/><ellipse class="em em-tutup" cx="45" cy="47" rx="11" ry="6.5" transform="rotate(-4 45 47)"/><path d="M27 55.5c2.5-1.600 5-2.300 7.5-2.5M54 52.5c2.800.3 5.300 1.200 7.5 2.600M41 47.5c2.800-.8 5.400-.9 8-.4"/><path class="tutup" d="M92 32h18v9c0 3 6 5 6 12v35a6 6 0 0 1-6 6H92a6 6 0 0 1-6-6V53c0-7 6-9 6-12Z"/><path d="M90 24h22v8H90z"/><path class="em" d="M86 62h30M86 82h30"/><path class="em" d="M101 66.5c3 3.600 4.300 5.600 4.300 7.5a4.300 4.300 0 0 1-8.600 0c0-1.900 1.300-3.900 4.300-7.5Z"/>',
    paspor: '<path d="m62 24 48-9.5a4 4 0 0 1 4.700 3.100L125 68a4 4 0 0 1-3.100 4.700L92 78.600"/><path class="em" d="m99 24.5 9 45.5" stroke-dasharray="3 4"/><path d="m82 31 11-2.200M84 39l9-1.800M113 32l5-1M115 41l5-1"/><path class="em-isi" d="M26 22h50a7 7 0 0 1 7 7v58a7 7 0 0 1-7 7H26Z"/><path class="tutup" d="M26 22h50a7 7 0 0 1 7 7v58a7 7 0 0 1-7 7H26a4 4 0 0 1-4-4V26a4 4 0 0 1 4-4Z"/><path d="M30 22v72"/><circle class="em" cx="56.5" cy="50" r="14"/><path class="em" d="M42.5 50h28M56.5 36c5 4 7 9 7 14s-2 10-7 14c-5-4-7-9-7-14s2-10 7-14Z"/><path d="M46 76h21M50 83h13"/>',
    lentera: '<path class="em" d="M66 5a5 5 0 1 1 0 10 5 5 0 0 1 0-10Z"/><path d="M66 15v5M56 28c0-5 4-8 10-8s10 3 10 8"/><path class="em-isi" d="M46 38h40l5 36H41Z"/><path d="M50 28h32l6 10H44Z"/><path class="tutup" d="M46 38h40l5 36H41Z"/><path d="M59 38 57 74M73 38l2 36"/><path class="em em-tutup" d="M66 46c4.5 5.600 7 9 7 13a7 7 0 0 1-14 0c0-4 2.5-7.400 7-13Z"/><path class="em" d="M66 56c1.800 2.300 2.700 3.600 2.700 5.100a2.700 2.700 0 0 1-5.400 0c0-1.5.9-2.800 2.700-5.100Z"/><path d="M38 74h56v6H38zM46 80h40l4 10H42Z"/><path class="em" d="M27 48l-9-3M26 60h-9M105 48l9-3M106 60h9"/>'
  };
  /* ikon keadaan kosong → ilustrasi. Yang tidak terdaftar (galat, pencarian, akses) tetap memakai ikonnya. */
  var PETA = { 'plane-takeoff': 'koper', plane: 'koper', users: 'koper', folder: 'koper', 'calendar-days': 'sajadah', 'calendar-check': 'sajadah', 'calendar-clock': 'sajadah', award: 'tasbih', trophy: 'tasbih', 'badge-check': 'tasbih', 'clipboard-list': 'tasbih',
    gift: 'kurma', 'hand-coins': 'kurma', wallet: 'kurma', ticket: 'paspor', 'id-card': 'paspor', 'file-text': 'paspor', 'file-up': 'paspor', printer: 'paspor', 'shield-check': 'paspor', cake: 'lentera', 'phone-call': 'lentera', inbox: 'lentera', images: 'lentera', image: 'lentera', history: 'lentera', pin: 'lentera', activity: 'lentera', 'user-search': 'lentera' };
  function ilustrasi(nama) { return G[nama] ? '<svg class="ilus" viewBox="0 0 132 104" aria-hidden="true" focusable="false">' + G[nama] + '</svg>' : ''; }
  function kosong(ikonNama) { return ilustrasi(PETA[ikonNama]); }

  /* ---------------- foto Album Umrah milik grup (dari Arsip), dikecilkan sekali lalu disimpan di perangkat ---------------- */
  function kecilkan(b64, mime, w, h) {
    return new Promise(function (ok) {
      var i = new Image(); i.onerror = function () { ok(''); };
      i.onload = function () { var s = Math.max(w / i.naturalWidth, h / i.naturalHeight), c = D.createElement('canvas'), lw = w / s, lh = h / s; c.width = w; c.height = h; c.getContext('2d').drawImage(i, (i.naturalWidth - lw) / 2, (i.naturalHeight - lh) / 2, lw, lh, 0, 0, w, h); var u = ''; [.72, .55, .4].some(function (q) { u = c.toDataURL('image/webp', q); return u.length < 110 * 1365; }); ok(u.length > 200 ? u : ''); };
      i.src = 'data:' + mime + ';base64,' + b64;
    });
  }
  function fotoGrup(el, g) {
    if (!el || !g || ringan() || String(g.berkasAda || '').indexOf('ALBUM') < 0 || !W.API) return;
    var pasang = function (u) { if (!u || !el.isConnected || ringan()) return; el.dataset.khusus = '1'; el.classList.add('duotone'); el.innerHTML = '<img alt="" width="800" height="450" src="' + u + '">'; };
    API.Q('berkas.daftar', { pemilik: 'GRUP', pemilikId: g.id }, { umur: 6 * 3600e3, diam: true }).then(function (l) {
      var b = l.filter(function (x) { return x.aktif === 'YA' && x.jenis === 'ALBUM' && /^image\/(jpeg|png|webp)$/.test(x.mime) && (+x.ukuran || 0) < 4e6; })[0]; if (!b) return;
      var k = 'sampul|' + b.id; if (Foto.mem[k]) return pasang(Foto.mem[k]);
      return Foto.simpanan(k).then(function (u) { if (u) { Foto.mem[k] = u; return pasang(u); } return API.panggil('berkas.ambil', { id: b.id }, { diam: true, batas: 60000 }).then(function (r) { return kecilkan(r.data, r.mime, 800, 450); }).then(function (x) { if (x) { Foto.simpan(k, x); pasang(x); } }); });
    }).catch(function () { });
  }

  W.Hiasan = { html: html, sapaan: sapaan, slotSapaan: slotSapaan, waktu: waktu, musim: musim, berkas: berkas, kosong: kosong, ilustrasi: ilustrasi, daftarIlustrasi: Object.keys(G), fotoGrup: fotoGrup, ringan: ringan, pilihan: pilihan, lambat: lambat, atur: atur };
  akar.dataset.ringan = ringan() ? '1' : '0';
  if (navigator.connection && navigator.connection.addEventListener) navigator.connection.addEventListener('change', tandai);
})(window, document);
