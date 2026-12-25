import test from 'node:test';
import assert from 'node:assert/strict';
import { sheetTiruan, KODE } from './sheet-tiruan.mjs';
import { bacaCSV, dariTabel, susun } from '../js/logic.js';

const F = '=rumus', D = (s) => new Date(s);
function buat() {
  const s = sheetTiruan([['Saldo Awal', 1000, '', '', '', ''], ['Tanggal', 'Keterangan', 'Kategori', 'Uang Masuk', 'Uang Keluar', 'Saldo'],
    [D('2026-11-01'), 'Lama ', 'Belanja', '', 100, F], ['26/11/2026', 'Teks', 'Belanja', '', 200, F], [D('2026-11-05'), 'Kembar', 'Belanja', '', 300, F], [D('2026-11-05'), 'Kembar', 'Belanja', '', 300, F], ['', '', '', '', '', F], ['', '', '', '', '', F]]);
  return { ...s, kirim: (x) => JSON.parse(s.kirimTeks(typeof x === 'string' ? x : JSON.stringify(x))), rows: () => susun(dariTabel(bacaCSV(s.csv()))) };
}
const baru = (x) => ({ kode: KODE, aksi: 'tambah', data: { id: 'transaksi-1', tanggal: '2026-12-25', ket: 'Kopi tim', kat: 'Makan & Minum', jenis: 'keluar', jumlah: 25000, ...x } });
const ubah = (b, x) => ({ kode: KODE, aksi: 'ubah', data: { id: 'perintah-1', r: b.r, lama: b.lama, tanggal: b.tgl, ket: b.ket, kat: b.kat, jenis: 'keluar', jumlah: b.keluar, ...x } });
const hapus = (b, x) => ({ kode: KODE, aksi: 'hapus', data: { id: 'perintah-1', r: b.r, lama: b.lama, ...x } });

test('menambah di bawah catatan terakhir tanpa mengubah yang lama atau rumus', () => {
  const s = buat(), awal = JSON.stringify(s.sel.slice(0, 6)), h = s.kirim(baru());
  assert.equal(h.r, 7); assert.deepEqual(s.sel[6].slice(1), ['Kopi tim', 'Makan & Minum', '', 25000, F]); assert.equal(+s.sel[6][0], +D('2026-12-25'));
  assert.equal(JSON.stringify(s.sel.slice(0, 6)), awal);
  assert.equal(s.kirim(baru()).ulang, true); assert.equal(s.sel[7][1], '');
  s.kirim(baru({ id: 'transaksi-2', jenis: 'masuk', ket: '=HAPUS()' })); assert.deepEqual(s.sel[7].slice(1), ["'=HAPUS()", 'Makan & Minum', 25000, '', F]);
  assert.equal(s.kirim(baru({ id: 'transaksi-3' })).error, 'penuh');
});
test('kode salah dan isian buruk ditolak tanpa menulis', () => {
  const s = buat(), awal = JSON.stringify(s.sel), b = s.rows()[0];
  assert.equal(s.kirim({ ...baru(), kode: 'x' }).error, 'kode'); assert.equal(s.kirim('bukan json').error, 'server'); assert.equal(s.kirim({ kode: KODE, aksi: 'x' }).error, 'permintaan');
  for (const x of [{ jumlah: 0 }, { jumlah: '5' }, { jumlah: 1.5 }, { ket: ' ' }, { tanggal: '25/12/2026' }, { jenis: 'x' }, { id: '' }]) assert.equal(s.kirim(baru(x)).error, 'isi', JSON.stringify(x));
  for (const x of [{ lama: null }, { r: 1.5 }, { r: '3' }]) assert.equal(s.kirim(hapus(b, x)).error, 'isi');
  for (const r of [1, 2, 7, 99, -1]) assert.equal(s.kirim(hapus(b, { r })).error, 'berubah', `baris ${r}`);
  assert.equal(JSON.stringify(s.sel), awal);
});
test('mengubah hanya menulis sel yang berbeda', () => {
  const s = buat(), [a, t] = s.rows();
  assert.equal(s.kirim(ubah(a, { jumlah: 150 })).ok, true); assert.deepEqual(s.tulis, ['E3']); assert.equal(s.sel[2][1], 'Lama '); assert.equal(s.sel[2][5], F);
  assert.equal(s.kirim(ubah(t, { id: 'perintah-2' })).ok, true); assert.deepEqual(s.tulis, ['E3', 'A4']); assert.equal(+s.sel[3][0], +D('2026-11-26'));
  assert.equal(s.kirim(ubah(s.rows()[0], { id: 'perintah-3', jenis: 'masuk' })).ok, true); assert.deepEqual(s.sel[2].slice(3, 5), [150, '']);
});
test('baris yang sudah berbeda di Sheet tidak disentuh', () => {
  const s = buat(), b = s.rows()[0]; s.sel[2][4] = 999; const awal = JSON.stringify(s.sel);
  assert.equal(s.kirim(ubah(b, { jumlah: 5 })).error, 'berubah'); assert.equal(s.kirim(hapus(b)).error, 'berubah'); assert.equal(JSON.stringify(s.sel), awal);
});
test('menghapus satu baris saja, juga bila kiriman terulang dan isinya kembar', () => {
  const s = buat(), b = s.rows()[2];
  assert.equal(s.kirim(hapus(b)).ok, true); assert.equal(s.kirim(hapus(b)).ulang, true);
  assert.deepEqual(s.rows().map((x) => x.ket), ['Lama', 'Teks', 'Kembar']);
  assert.equal(s.kirim(baru()).r, 6);
});
