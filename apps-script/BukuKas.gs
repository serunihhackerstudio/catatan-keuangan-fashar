/**
 * Buku Kas Fashar: menerima transaksi dari aplikasi dan menambahkannya ke tab "Transaksi".
 * Skrip ini hanya MENAMBAH baris baru di bawah catatan terakhir (kolom Tanggal sampai Uang Keluar).
 * Catatan yang sudah ada, rumus Saldo, dan tab lain tidak pernah diubah.
 *
 * @OnlyCurrentDoc
 */
var VERSI = 1;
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
  if (req.aksi !== 'tambah') return { ok: false, error: 'permintaan' };

  var x = req.data || {}, jumlah = x.jumlah;
  if (typeof x.id !== 'string' || !/^[\w-]{8,64}$/.test(x.id) || !/^\d{4}-\d\d-\d\d$/.test(x.tanggal) ||
      typeof jumlah !== 'number' || !(jumlah > 0) || jumlah > 1e13 || Math.floor(jumlah) !== jumlah ||
      (x.jenis !== 'masuk' && x.jenis !== 'keluar') || !String(x.ket || '').trim()) return { ok: false, error: 'isi' };

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    // Kiriman yang diulang karena internet putus tidak dicatat dua kali.
    var sudah = JSON.parse(p.getProperty('TERKIRIM') || '[]');
    for (var i = 0; i < sudah.length; i++) if (sudah[i][0] === x.id) return { ok: true, versi: VERSI, r: sudah[i][1], ulang: true };

    var r = barisBaru(sh);
    if (r > sh.getMaxRows() || !sh.getRange(r, 6).getFormula()) return { ok: false, error: 'penuh' };
    var tgl = Utilities.parseDate(x.tanggal, ss.getSpreadsheetTimeZone(), 'yyyy-MM-dd');
    sh.getRange(r, 1, 1, 5).setValues([[tgl, teks(x.ket, 300), teks(x.kat, 80), x.jenis === 'masuk' ? jumlah : '', x.jenis === 'keluar' ? jumlah : '']]);
    SpreadsheetApp.flush();
    sudah.push([x.id, r]);
    p.setProperty('TERKIRIM', JSON.stringify(sudah.slice(-100)));
    return { ok: true, versi: VERSI, r: r };
  } finally { lock.releaseLock(); }
}

/** Baris pertama di bawah catatan terakhir. Rumus di kolom Saldo diabaikan. */
function barisBaru(sh) {
  var v = sh.getRange(1, 1, sh.getLastRow(), 5).getValues(), akhir = 0, kepala = 0;
  for (var i = 0; i < v.length; i++) {
    if (!kepala && String(v[i][0]).trim().toLowerCase() === 'tanggal') kepala = i + 1;
    if (v[i].some(function (x) { return String(x).trim() !== ''; })) akhir = i + 1;
  }
  if (!kepala) throw new Error('baris judul "Tanggal" tidak ditemukan');
  return akhir + 1;
}

function teks(s, n) {
  s = String(s == null ? '' : s).trim().slice(0, n);
  return /^[=+\-@']/.test(s) ? "'" + s : s; // cegah teks menjadi rumus
}
