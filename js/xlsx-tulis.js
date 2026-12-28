/* =====================================================================
 * xlsx-tulis.js — penulis .xlsx kecil berformat (judul, garis, tebal, tanggal)
 * Tanpa pustaka luar. Berkas ZIP disusun langsung (tanpa kompresi).
 * buat({ sheet, judul:[teks...], info:[teks...], kolom:[{judul, lebar, jenis:'teks'|'tanggal'|'angka', tengah}], baris:[[...]] }) → Blob
 * buat({ lembar: [ {sheet, judul, kolom, baris}, ... ] }) → Blob berisi beberapa sheet
 * ===================================================================== */
(function (W) {
  'use strict';
  var CRC = (function () { var t = [], c; for (var n = 0; n < 256; n++) { c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  function crc32(u8) { var c = 0xFFFFFFFF; for (var i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
  var enc = new TextEncoder();
  function zip(files, mime) {
    var lokal = [], pusat = [], off = 0;
    files.forEach(function (f) {
      var nama = enc.encode(f.nama), data = typeof f.isi === 'string' ? enc.encode(f.isi) : f.isi, crc = crc32(data);
      var h = new DataView(new ArrayBuffer(30));
      h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x0800, true); h.setUint16(8, 0, true);
      h.setUint16(10, 0, true); h.setUint16(12, 0x21, true); h.setUint32(14, crc, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true);
      h.setUint16(26, nama.length, true); h.setUint16(28, 0, true);
      lokal.push(new Uint8Array(h.buffer), nama, data);
      var c = new DataView(new ArrayBuffer(46));
      c.setUint32(0, 0x02014b50, true); c.setUint16(4, 20, true); c.setUint16(6, 20, true); c.setUint16(8, 0x0800, true); c.setUint16(10, 0, true);
      c.setUint16(12, 0, true); c.setUint16(14, 0x21, true); c.setUint32(16, crc, true); c.setUint32(20, data.length, true); c.setUint32(24, data.length, true);
      c.setUint16(28, nama.length, true); c.setUint32(42, off, true);
      pusat.push(new Uint8Array(c.buffer), nama);
      off += 30 + nama.length + data.length;
    });
    var ukPusat = pusat.reduce(function (s, x) { return s + x.length; }, 0), e = new DataView(new ArrayBuffer(22));
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, ukPusat, true); e.setUint32(16, off, true);
    return new Blob(lokal.concat(pusat, [new Uint8Array(e.buffer)]), { type: mime || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }
  function x(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); }
  function kolHuruf(i) { var s = ''; i++; while (i > 0) { var m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function serial(iso) { var p = String(iso).split('-'); if (p.length !== 3) return null; return Math.round((Date.UTC(+p[0], +p[1] - 1, +p[2]) - Date.UTC(1899, 11, 30)) / 864e5); }
  /* gaya: 0 biasa · 1 judul kolom · 2 sel · 3 tanggal · 4 judul besar · 5 subjudul · 6 sel tengah · 7 info kiri */
  var STYLES = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
    '<numFmts count="1"><numFmt numFmtId="164" formatCode="dd\\-mm\\-yyyy"/></numFmts>' +
    '<fonts count="4"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><name val="Arial"/></font><font><b/><sz val="13"/><name val="Arial"/></font><font><b/><sz val="11"/><name val="Arial"/></font></fonts>' +
    '<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFF7E9A9"/><bgColor indexed="64"/></patternFill></fill></fills>' +
    '<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FF8C8C8C"/></left><right style="thin"><color rgb="FF8C8C8C"/></right><top style="thin"><color rgb="FF8C8C8C"/></top><bottom style="thin"><color rgb="FF8C8C8C"/></bottom><diagonal/></border></borders>' +
    '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="8">' +
    '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>' +
    '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>' +
    '<xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyNumberFormat="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>' +
    '<xf numFmtId="164" fontId="0" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="49" fontId="0" fillId="0" borderId="1" xfId="0" applyBorder="1" applyNumberFormat="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>' +
    '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>' +
    '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';

  function satuLembar(o) {
    var kol = o.kolom, n = kol.length, rows = [], merges = [], r = 0;
    function sel(c, v, s) {
      var ref = kolHuruf(c) + (r + 1);
      if (v === null || v === undefined || v === '') return '<c r="' + ref + '" s="' + s + '"/>';
      if (typeof v === 'number') return '<c r="' + ref + '" s="' + s + '"><v>' + v + '</v></c>';
      return '<c r="' + ref + '" s="' + s + '" t="inlineStr"><is><t xml:space="preserve">' + x(v) + '</t></is></c>';
    }
    (o.judul || []).forEach(function (t, i) { rows.push('<row r="' + (r + 1) + '" ht="' + (i ? 18 : 22) + '" customHeight="1">' + sel(0, t, i ? 5 : 4) + '</row>'); merges.push('A' + (r + 1) + ':' + kolHuruf(n - 1) + (r + 1)); r++; });
    (o.info || []).forEach(function (t) { rows.push('<row r="' + (r + 1) + '">' + sel(0, t, 7) + '</row>'); r++; });
    if ((o.judul || []).length || (o.info || []).length) { rows.push('<row r="' + (r + 1) + '"/>'); r++; }
    var barisJudul = r + 1;
    rows.push('<row r="' + (r + 1) + '" ht="22" customHeight="1">' + kol.map(function (k, c) { return sel(c, k.judul, 1); }).join('') + '</row>'); r++;
    (o.baris || []).forEach(function (b) {
      rows.push('<row r="' + (r + 1) + '">' + kol.map(function (k, c) {
        var v = b[c];
        if (k.jenis === 'tanggal') { var sv = v ? serial(v) : null; return sv != null && !isNaN(sv) ? sel(c, sv, 3) : sel(c, v || '', 6); }
        if (k.jenis === 'angka' && v !== '' && v != null && !isNaN(+v)) return sel(c, +v, 6);
        return sel(c, v, k.tengah ? 6 : 2);
      }).join('') + '</row>');
      r++;
    });
    var sheet = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><dimension ref="A1:' + kolHuruf(n - 1) + Math.max(1, r) + '"/>' +
      '<sheetViews><sheetView workbookViewId="0"><pane ySplit="' + barisJudul + '" topLeftCell="A' + (barisJudul + 1) + '" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="15"/>' +
      '<cols>' + kol.map(function (k, c) { return '<col min="' + (c + 1) + '" max="' + (c + 1) + '" width="' + (k.lebar || 14) + '" customWidth="1"/>'; }).join('') + '</cols>' +
      '<sheetData>' + rows.join('') + '</sheetData>' + (merges.length ? '<mergeCells count="' + merges.length + '">' + merges.map(function (m) { return '<mergeCell ref="' + m + '"/>'; }).join('') + '</mergeCells>' : '') +
      '<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>';
    var nama = x(String(o.sheet || 'Manifest').replace(/[\\\/?*\[\]:]/g, ' ').slice(0, 31));
    return { xml: sheet, nama: nama, barisJudul: barisJudul };
  }
  function buat(o) {
    var daftar = (o.lembar || [o]).map(satuLembar), CT = 'application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml';
    var ws = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet';
    return zip([
      { nama: '[Content_Types].xml', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        daftar.map(function (l, i) { return '<Override PartName="/xl/worksheets/sheet' + (i + 1) + '.xml" ContentType="' + CT + '"/>'; }).join('') + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>' },
      { nama: '_rels/.rels', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { nama: 'xl/workbook.xml', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
        daftar.map(function (l, i) { return '<sheet name="' + l.nama + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>'; }).join('') + '</sheets><definedNames>' +
        daftar.map(function (l, i) { return '<definedName name="_xlnm.Print_Titles" localSheetId="' + i + '">\'' + l.nama.replace(/'/g, "''") + '\'!$' + l.barisJudul + ':$' + l.barisJudul + '</definedName>'; }).join('') + '</definedNames></workbook>' },
      { nama: 'xl/_rels/workbook.xml.rels', isi: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        daftar.map(function (l, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + ws + '" Target="worksheets/sheet' + (i + 1) + '.xml"/>'; }).join('') + '<Relationship Id="rId' + (daftar.length + 1) + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>' },
      { nama: 'xl/styles.xml', isi: STYLES }
    ].concat(daftar.map(function (l, i) { return { nama: 'xl/worksheets/sheet' + (i + 1) + '.xml', isi: l.xml }; })));
  }
  W.XlsxTulis = { buat: buat, zip: zip };       /* zip: [{ nama, isi: teks|Uint8Array }] → Blob (dipakai Cetak Kartu) */
})(window);
