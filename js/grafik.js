/* =====================================================================
 * grafik.js — v2.3.0: grafik ringan tanpa pustaka (kolom & batang mendatar).
 * Satu warna untuk satu ukuran; angka selalu tertulis, jadi tidak bergantung warna.
 * ===================================================================== */
(function (W) {
  'use strict';
  var e = W.UIX.e, angka = W.UIX.angka;
  /* skala atas yang bulat: 7 → 8, 23 → 25, 140 → 150 */
  function atas(n) { if (n <= 5) return Math.max(1, n); var p = Math.pow(10, Math.floor(Math.log(n) / Math.LN10)), l = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]; for (var i = 0; i < l.length; i++) if (l[i] * p >= n) return l[i] * p; return n; }
  var Grafik = {
    /* data: [{ label, nilai, ket, href }] — kolom tegak; digeser bila tidak muat */
    kolom: function (data, o) {
      o = o || {}; if (!data.length) return '';
      var maks = atas(Math.max.apply(null, data.map(function (d) { return d.nilai; }))), rapat = data.length > 16, puncak = Math.max.apply(null, data.map(function (d) { return d.nilai; }));
      return '<div class="gf-kolom" role="img" aria-label="' + e(o.judul || 'Grafik') + ': ' + e(data.map(function (d) { return d.label + ' ' + d.nilai; }).join(', ')) + '"><div class="gf-sumbu"><span>' + angka(maks) + '</span><span>' + (maks % 2 === 0 || maks > 10 ? angka(maks / 2) : '') + '</span><span>0</span></div><div class="gf-area" data-gf>' +
        data.map(function (d, i) {
          var tinggi = maks ? d.nilai / maks * 100 : 0, tag = d.href ? 'a' : 'span';
          return '<' + tag + (d.href ? ' href="' + d.href + '"' : ' tabindex="0"') + ' class="gf-k" data-tip="' + e(d.ket || d.label) + ': ' + angka(d.nilai) + (o.satuan ? ' ' + o.satuan : '') + '"><b' + (rapat && d.nilai !== puncak && i !== data.length - 1 ? ' class="sr"' : '') + '>' + angka(d.nilai) + '</b><i style="height:' + tinggi.toFixed(1) + '%"></i><small>' + e(d.label) + '</small></' + tag + '>';
        }).join('') + '</div></div>';
    },
    /* data: [{ label, nilai, href, sub }] — batang mendatar dengan angka & persen */
    batang: function (data, o) {
      o = o || {}; var total = data.reduce(function (n, d) { return n + d.nilai; }, 0), maks = Math.max.apply(null, data.map(function (d) { return d.nilai; }).concat(1));
      return '<div class="gf-batang">' + data.map(function (d) {
        var tag = d.href ? 'a' : 'div';
        return '<' + tag + (d.href ? ' href="' + d.href + '"' : '') + ' class="gf-b"><span class="gf-l">' + (d.html || e(d.label)) + (d.sub ? '<small>' + e(d.sub) + '</small>' : '') + '</span><span class="gf-j"><i style="width:' + (d.nilai / maks * 100).toFixed(1) + '%"></i></span><b>' + angka(d.nilai) + (o.persen && total ? '<small>' + Math.round(d.nilai / total * 100) + '%</small>' : '') + '</b></' + tag + '>';
      }).join('') + '</div>';
    },
    /* geser ke data terbaru */
    pasang: function (el) { el.querySelectorAll('[data-gf]').forEach(function (g) { g.scrollLeft = g.scrollWidth; }); }
  };
  W.Grafik = Grafik;
})(window);
