/* =====================================================================
 * alat/bangun-foto.js — mengolah foto tema (v3.0.0).
 *  Masukan : img/tema/<slot>.png|jpg|webp, atau <slot>-desktop dan <slot>-hp bila bentuknya berbeda.
 *  Hasil   : img/tema/jadi/<slot>-hp.<sidik>.webp (≤ 80 KB) dan -desktop (≤ 150 KB), duotone charcoal–emas,
 *            js/tema-foto.js (daftar foto yang ada), dan sidik di kedua sw.js supaya HP mengambil foto baru.
 *  Dijalankan otomatis oleh Vercel setiap kali repository diperbarui (vercel.json), dengan --publik:
 *            situsnya disalin ke folder public/ tanpa berkas mentah.
 *  Foto yang gagal diolah dilewati; situs tetap terbit memakai gradasi cadangan.
 * ===================================================================== */
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const AKAR = path.join(__dirname, '..'), TEMA = path.join(AKAR, 'img', 'tema'), JADI = path.join(TEMA, 'jadi'), PUBLIK = process.argv.includes('--publik');
const sapa = { desktop: [1200, 400], hp: [800, 500] }, SLOT = { masuk: { desktop: [1920, 1080], hp: [1080, 1920] } };
['subuh', 'siang', 'sore', 'malam', 'ramadhan', 'dzulhijjah', 'muharram'].forEach(n => { SLOT['sapaan-' + n] = sapa; });
SLOT.keberangkatan = { desktop: [800, 450], hp: [640, 360] }; SLOT['portal-header'] = { desktop: [1080, 720], hp: [810, 540] }; SLOT['absensi-header'] = SLOT['formulir-header'] = { desktop: [1080, 600], hp: [810, 450] };
const BATAS = { hp: 80 * 1024, desktop: 150 * 1024 };
/* tangga warna duotone: gelap charcoal → emas → emas muda */
const NADA = [[0, [18, 17, 16]], [.25, [50, 44, 37]], [.5, [112, 92, 62]], [.75, [190, 158, 103]], [1, [250, 240, 214]]];
const LUT = Array.from({ length: 256 }, (_, i) => { const t = i / 255, k = NADA.findIndex(x => x[0] >= t), b = NADA[k], a = NADA[Math.max(0, k - 1)], f = b[0] === a[0] ? 0 : (t - a[0]) / (b[0] - a[0]); return a[1].map((v, n) => Math.round(v + (b[1][n] - v) * f)); });

/* "Sapaan Subuh_HP 800x500.PNG" → { slot: 'sapaan-subuh', ukuran: 'hp' } */
function kenali(nama) {
  const m = nama.match(/^(.*)\.(png|jpe?g|webp)$/i); if (!m) return null;
  let n = m[1].toLowerCase().trim().replace(/[\s_]+/g, '-').replace(/-?\(?\d{3,4}\s*[x×]\s*\d{3,4}\)?/g, '').replace(/-+$/, '').replace(/-+/g, '-'), uk = '';
  const u = n.match(/^(.*)-(desktop|laptop|hp|mobile)$/); if (u) { n = u[1]; uk = /desktop|laptop/.test(u[2]) ? 'desktop' : 'hp'; }
  return SLOT[n] ? { slot: n, ukuran: uk } : { salah: true };
}
async function olah(sharp, sumber, [w, h], batas) {
  const m = await sharp(sumber).metadata(), putar90 = m.orientation >= 5, besar = Math.max(w / (putar90 ? m.height : m.width), h / (putar90 ? m.width : m.height));
  if (besar > 1) { w = Math.round(w / besar); h = Math.round(h / besar); }          /* foto kecil tidak diperbesar: mutunya lebih baik pada batas KB yang sama */
  let img = sharp(sumber).rotate().resize(w, h, { fit: 'cover', position: 'centre' }).flatten({ background: '#161514' }).greyscale().normalise({ lower: 1, upper: 99 }).toColourspace('b-w');
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true }), out = Buffer.alloc(w * h * 3);
  for (let i = 0; i < w * h; i++) { const c = LUT[data[i * info.channels]]; out[i * 3] = c[0]; out[i * 3 + 1] = c[1]; out[i * 3 + 2] = c[2]; }
  let lw = w, lh = h;
  for (let putar = 0; putar < 9; putar++) {
    for (const q of [80, 72, 64, 56, 48, 40, 32]) {
      const buf = await sharp(out, { raw: { width: w, height: h, channels: 3 } }).resize(lw, lh).webp({ quality: q, effort: 6, smartSubsample: true }).toBuffer();
      if (buf.length <= batas) return { buf, w: lw, h: lh };
    }
    lw = Math.round(lw * .85); lh = Math.round(lh * .85);          /* foto sangat rinci: ukurannya dikecilkan sedikit */
  }
  throw new Error('tidak bisa dikecilkan di bawah ' + Math.round(batas / 1024) + ' KB');
}
function salin(dari, ke, tapis) { fs.readdirSync(dari, { withFileTypes: true }).forEach(f => { const a = path.join(dari, f.name), r = path.relative(AKAR, a).split(path.sep).join('/'); if (!tapis(r, f)) return; const b = path.join(ke, f.name); if (f.isDirectory()) { fs.mkdirSync(b, { recursive: true }); salin(a, b, tapis); } else fs.copyFileSync(a, b); }); }

(async () => {
  let sharp = null; try { sharp = require('sharp'); } catch (e) { console.warn('⚠️  Pengolah gambar (sharp) tidak tersedia: ' + e.message.split('\n')[0]); }
  const ada = fs.existsSync(TEMA) ? fs.readdirSync(TEMA).filter(n => fs.statSync(path.join(TEMA, n)).isFile()) : [], masuk = {};
  ada.forEach(n => { const k = kenali(n); if (!k) return; if (k.salah) { console.warn('⚠️  ' + n + ' dilewati: namanya bukan nama slot. Slot: ' + Object.keys(SLOT).join(', ')); return; } (masuk[k.slot] = masuk[k.slot] || {})[k.ukuran || 'semua'] = path.join(TEMA, n); });
  const daftar = {}, simpan = [];
  if (sharp) for (const slot of Object.keys(masuk)) {
    try {
      const o = {}, m = masuk[slot];
      for (const uk of ['hp', 'desktop']) { const s = m[uk] || m.semua || m[uk === 'hp' ? 'desktop' : 'hp'], r = await olah(sharp, s, SLOT[slot][uk], BATAS[uk]), nama = slot + '-' + uk + '.' + crypto.createHash('sha1').update(r.buf).digest('hex').slice(0, 8) + '.webp'; o[uk] = [nama, r.w, r.h]; simpan.push([nama, r.buf]); console.log('✅ ' + nama + ' ' + r.w + '×' + r.h + ' ' + Math.round(r.buf.length / 1024) + ' KB'); }
      daftar[slot] = o;
    } catch (e) { console.warn('⚠️  ' + slot + ' dilewati: ' + e.message); }
  }
  const js = path.join(AKAR, 'js', 'tema-foto.js');
  if (sharp || !fs.existsSync(js)) {          /* tanpa pengolah gambar, hasil olahan sebelumnya dibiarkan */
    fs.mkdirSync(JADI, { recursive: true }); fs.readdirSync(JADI).filter(n => /\.webp$/.test(n)).forEach(n => fs.unlinkSync(path.join(JADI, n))); simpan.forEach(x => fs.writeFileSync(path.join(JADI, x[0]), x[1]));
    const v = Object.keys(daftar).length ? crypto.createHash('sha1').update(JSON.stringify(daftar)).digest('hex').slice(0, 8) : '';
    fs.writeFileSync(js, '/* tema-foto.js — dibuat otomatis oleh alat/bangun-foto.js. Jangan diubah dengan tangan. */\nwindow.TEMA_FOTO = ' + JSON.stringify({ v, slot: daftar }) + ';\n');
    ['sw.js', 'portal/sw.js'].forEach(f => { const p = path.join(AKAR, f), s = fs.readFileSync(p, 'utf8'), b = s.replace(/var FOTO = '[^']*'/, "var FOTO = '" + (v ? '-' + v : '') + "'"); if (b !== s) fs.writeFileSync(p, b); });
  }
  if (!sharp) { console.warn('⚠️  Foto tidak diolah kali ini; hasil olahan sebelumnya tetap dipakai.'); return; }
  const kosong = Object.keys(SLOT).filter(s => !daftar[s]); console.log(Object.keys(daftar).length + ' slot terisi' + (kosong.length ? '. Memakai gradasi: ' + kosong.join(', ') : '') + '.');
})().catch(e => { console.warn('⚠️  Foto tidak diolah: ' + e.message); }).then(() => {
  if (!PUBLIK) return;
  const T = path.join(AKAR, 'public'); fs.rmSync(T, { recursive: true, force: true }); fs.mkdirSync(T);
  salin(AKAR, T, (r, f) => !/^(public|node_modules|alat|package(-lock)?\.json|vercel\.json|\.git|\.vercel|\.gitignore)(\/|$)/.test(r) && !(/^img\/tema\/[^/]+$/.test(r) && f.isFile())); console.log('✅ Situs disalin ke public/.');
});
