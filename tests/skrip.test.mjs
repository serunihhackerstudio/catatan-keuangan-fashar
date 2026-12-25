// Menjalankan apps-script/BukuKas.gs dengan Google Sheet tiruan.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const KODE = 'a'.repeat(32), F = '=rumus';
export function tiruan(isi = [['Saldo Awal', 1000, '', '', '', ''], ['Tanggal', 'Keterangan', 'Kategori', 'Uang Masuk', 'Uang Keluar', 'Saldo'], ['2026-11-01', 'Lama', 'Belanja', '', 100, F], ['', '', '', '', '', F], ['', '', '', '', '', F], ['', '', '', '', '', F]]) {
  const prop = { KODE }, sel = isi.map((b) => [...b]);
  const sh = { getLastRow: () => sel.length, getMaxRows: () => sel.length + 10,
    getRange: (r, c, n = 1, m = 1) => ({ getValues: () => sel.slice(r - 1, r - 1 + n).map((b) => b.slice(c - 1, c - 1 + m)), getFormula: () => (String(sel[r - 1]?.[c - 1] ?? '').startsWith('=') ? sel[r - 1][c - 1] : ''), setValues: (v) => v.forEach((b, i) => b.forEach((x, j) => { sel[r - 1 + i][c - 1 + j] = x; })) }) };
  const g = { console, PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => prop[k] ?? null, setProperty: (k, v) => { prop[k] = v; } }) },
    SpreadsheetApp: { flush() {}, getActiveSpreadsheet: () => ({ getId: () => 'sheet', getSpreadsheetTimeZone: () => 'UTC', getSheetByName: (n) => (n === 'Transaksi' ? sh : null) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }, Utilities: { parseDate: (s) => s },
    ContentService: { MimeType: { JSON: 1 }, createTextOutput: (t) => ({ setMimeType: () => t }) } };
  runInNewContext(readFileSync(new URL('../apps-script/BukuKas.gs', import.meta.url), 'utf8'), g);
  return { sel, kirim: (x) => JSON.parse(g.doPost({ postData: { contents: typeof x === 'string' ? x : JSON.stringify(x) } })) };
}
const data = (x) => ({ kode: KODE, aksi: 'tambah', data: { id: 'transaksi-1', tanggal: '2026-12-25', ket: 'Kopi tim', kat: 'Makan & Minum', jenis: 'keluar', jumlah: 25000, ...x } });

test('menambah di bawah catatan terakhir tanpa mengubah yang lama atau rumus', () => {
  const s = tiruan(), awal = JSON.stringify(s.sel.slice(0, 3)), h = s.kirim(data());
  assert.equal(h.ok, true); assert.equal(h.r, 4);
  assert.deepEqual([...s.sel[3]], ['2026-12-25', 'Kopi tim', 'Makan & Minum', '', 25000, F]);
  assert.equal(JSON.stringify(s.sel.slice(0, 3)), awal);
  assert.equal(s.kirim(data({ id: 'transaksi-2', jenis: 'masuk' })).r, 5); assert.equal(s.sel[4][3], 25000); assert.equal(s.sel[4][4], '');
});
test('kiriman ulang tidak dicatat dua kali', () => {
  const s = tiruan(); s.kirim(data()); const h = s.kirim(data());
  assert.equal(h.r, 4); assert.equal(h.ulang, true); assert.equal(s.sel[4][0], '');
});
test('kode salah dan isian buruk ditolak tanpa menulis', () => {
  const s = tiruan(), awal = JSON.stringify(s.sel);
  assert.equal(s.kirim({ ...data(), kode: 'x' }).error, 'kode'); assert.equal(s.kirim('bukan json').error, 'server');
  for (const x of [{ jumlah: 0 }, { jumlah: '5' }, { jumlah: 1.5 }, { ket: ' ' }, { tanggal: '25/12/2026' }, { jenis: 'x' }, { id: '' }]) assert.equal(s.kirim(data(x)).error, 'isi', JSON.stringify(x));
  assert.equal(JSON.stringify(s.sel), awal);
});
test('teks tidak menjadi rumus, dan baris tanpa rumus Saldo ditolak', () => {
  const s = tiruan(); s.kirim(data({ ket: '=HAPUS()' })); assert.equal(s.sel[3][1], "'=HAPUS()");
  s.kirim(data({ id: 'transaksi-2' })); s.kirim(data({ id: 'transaksi-3' }));
  assert.equal(s.kirim(data({ id: 'transaksi-4' })).error, 'penuh');
});
