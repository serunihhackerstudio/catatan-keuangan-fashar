/**
 * Buku Kas Fashar: menambah, mengubah, dan menghapus transaksi di tab "Transaksi" sesuai perintah dari aplikasi.
 * Sebelum mengubah atau menghapus, isi baris dicocokkan dulu dengan yang dilihat pemakai. Kalau berbeda, dibatalkan.
 * Rumus Saldo dan tab lain tidak pernah ditulis.
 *
 * @OnlyCurrentDoc
 */
var VERSI = 2;
var TAB = 'Transaksi';

/** Jalankan fungsi ini sekali. Kode rahasia muncul di "Log eksekusi" di bawah editor. */
function pasang() {
  var p = PropertiesService.getScriptProperties();
  if (!p.getProperty('KODE')) return gantiKode();
  SpreadsheetApp.getActiveSpreadsheet().getName(); // memicu izin akses ke spreadsheet
  console.log('KODE RAHASIA: ' + p.getProperty('KODE'));
}

/** Jalankan bila kode bocor. Semua perangkat harus disambungkan ulang dengan kode baru. */
function gantiKode() {
  var kode = Utilities.getUuid().replace(/-/g, '');
  PropertiesService.getScriptProperties().setProperty('KODE', kode);
  SpreadsheetApp.getActiveSpreadsheet().getName();
  console.log('KODE RAHASIA: ' + kode);
}

function doGet() {
  return ContentService.createTextOutput('Buku Kas Fashar aktif. Tempel alamat halaman ini di aplikasi.');
}

function doPost(e) {
  var hasil;
  try { hasil = proses(JSON.parse(e.postData.contents)); }
  catch (err) { hasil = { ok: false, error: 'server', message: String(err && err.message || err) }; }
  return ContentService.createTextOutput(JSON.stringify(hasil)).setMimeType(ContentService.MimeType.JSON);
}

function proses(req) {
  var p = PropertiesService.getScriptProperties(), kode = p.getProperty('KODE');
  if (!kode || req.kode !== kode) return { ok: false, error: 'kode' };
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(TAB);
  if (!sh) return { ok: false, error: 'server', message: 'tab "' + TAB + '" tidak ditemukan' };
  if (req.aksi === 'cek') return { ok: true, versi: VERSI, id: ss.getId() };
  if (['tambah', 'ubah', 'hapus'].indexOf(req.aksi) < 0) return { ok: false, error: 'permintaan' };

  var x = req.data || {}, baru = req.aksi === 'tambah', jumlah = x.jumlah;
  if (typeof x.id !== 'string' || !/^[\w-]{8,64}$/.test(x.id)) return { ok: false, error: 'isi' };
  if (req.aksi !== 'hapus' && (!/^\d{4}-\d\d-\d\d$/.test(x.tanggal) ||
      typeof jumlah !== 'number' || !(jumlah > 0 || (!baru && jumlah === 0)) || jumlah > 1e13 || Math.floor(jumlah) !== jumlah ||
      (x.jenis !== 'masuk' && x.jenis !== 'keluar') || !String(x.ket || '').trim())) return { ok: false, error: 'isi' };
  if (!baru && (typeof x.r !== 'number' || Math.floor(x.r) !== x.r || !Array.isArray(x.lama) || x.lama.length !== 5)) return { ok: false, error: 'isi' };

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    // Kiriman yang diulang karena internet putus tidak dikerjakan dua kali.
    var sudah = JSON.parse(p.getProperty('TERKIRIM') || '[]');
    for (var i = 0; i < sudah.length; i++) if (sudah[i][0] === x.id) return { ok: true, versi: VERSI, r: sudah[i][1], ulang: true };

    var letak = susunan(sh), r = baru ? letak.akhir + 1 : x.r, zona = ss.getSpreadsheetTimeZone();
    if (baru) {
      if (r > sh.getMaxRows() || !sh.getRange(r, 6).getFormula()) return { ok: false, error: 'penuh' };
    } else if (r <= letak.kepala || r > letak.akhir || !sama(sh, r, x.lama, zona)) return { ok: false, error: 'berubah' };

    if (req.aksi === 'hapus') {
      sh.deleteRow(r);
      sudah = sudah.map(function (s) { return [s[0], s[1] === r ? 0 : s[1] > r ? s[1] - 1 : s[1]]; });
    } else {
      var isi = [x.tanggal, teks(x.ket, 300), teks(x.kat, 80), x.jenis === 'masuk' ? jumlah : '', x.jenis === 'keluar' ? jumlah : ''];
      var kini = baru ? null : bacaBaris(sh, r, zona), pembanding = [x.tanggal, bersih(x.ket, 300), bersih(x.kat, 80), isi[3] || 0, isi[4] || 0];
      // Saat mengubah, hanya sel yang isinya berbeda yang ditulis.
      for (var k = 0; k < 5; k++) if (baru || kini[k] !== pembanding[k]) sh.getRange(r, k + 1).setValue(k ? isi[k] : Utilities.parseDate(x.tanggal, zona, 'yyyy-MM-dd'));
    }
    SpreadsheetApp.flush();
    sudah.push([x.id, req.aksi === 'hapus' ? 0 : r]);
    p.setProperty('TERKIRIM', JSON.stringify(sudah.slice(-100)));
    return { ok: true, versi: VERSI, r: r };
  } finally { lock.releaseLock(); }
}

/** Baris judul, dan baris catatan terakhir. Rumus di kolom Saldo diabaikan. */
function susunan(sh) {
  var v = sh.getRange(1, 1, sh.getLastRow(), 5).getValues(), akhir = 0, kepala = 0;
  for (var i = 0; i < v.length; i++) {
    if (!kepala && String(v[i][0]).trim().toLowerCase() === 'tanggal') kepala = i + 1;
    if (v[i].some(function (x) { return String(x).trim() !== ''; })) akhir = i + 1;
  }
  if (!kepala) throw new Error('baris judul "Tanggal" tidak ditemukan');
  return { kepala: kepala, akhir: akhir };
}

/** Isi satu baris dalam bentuk yang bisa dibandingkan: [tanggal, keterangan, kategori, masuk, keluar]. */
function bacaBaris(sh, r, zona) {
  var b = sh.getRange(r, 1, 1, 5).getValues()[0];
  var t = Object.prototype.toString.call(b[0]) === '[object Date]' ? Utilities.formatDate(b[0], zona, 'yyyy-MM-dd') : String(b[0]).trim();
  return [t, bersih(b[1], 300), bersih(b[2], 80), angka(b[3]), angka(b[4])];
}

/** Benar bila baris r masih berisi catatan yang dilihat pemakai di aplikasi. */
function sama(sh, r, lama, zona) {
  var b = bacaBaris(sh, r, zona), tampil = String(sh.getRange(r, 1, 1, 1).getDisplayValues()[0][0]).trim();
  return (lama[0] === b[0] || lama[0] === tampil) && [1, 2, 3, 4].every(function (k) { return lama[k] === b[k]; });
}

function angka(x) {
  if (typeof x === 'number') return Math.round(x);
  var s = String(x).trim(), m = /^(-?)(?:Rp)?(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?$/.exec(s);
  return !s || s === '-' ? 0 : m ? Math.round(Number(m[1] + m[2].replace(/,/g, '') + (m[3] || ''))) : s;
}

function bersih(s, n) { return String(s == null ? '' : s).trim().slice(0, n).trim(); }

function teks(s, n) {
  s = bersih(s, n);
  return /^[=+\-@']/.test(s) ? "'" + s : s; // cegah teks menjadi rumus
}
