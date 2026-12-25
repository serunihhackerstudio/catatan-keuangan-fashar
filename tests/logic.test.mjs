import test from 'node:test';
import assert from 'node:assert/strict';
import { bacaTanggal, bacaJumlah, bacaCSV, dariTabel, normalize, susun, tukar, periksa, perBulan, perKategori, batas, geserBulan, rapikanAntre, sudahAda } from '../js/logic.js';

// Data karangan, bukan data asli.
const csv = `JUDUL,,,,,\r
,,,,,\r
Saldo Awal,"Rp1,000,000",Total Masuk,-,,\r
Tanggal,Keterangan,Kategori,Uang Masuk,Uang Keluar,Saldo\r
11/16/2026,"Kertas ""A4"", dua rim",Belanja,,"Rp100,000",\r
,,,,,\r
26/11/2026,Langganan,Pekerjaan,"Rp50,000",,\r
11/8/2026,Kirim alat ukur,Transportasi,,"Rp30,000",\r
8/11/2026,Pengiriman alat ukur,Transportasi,,"Rp30,000",\r
11/17/2026,Rapat,Belanja,,-,\r
11/18/2026,Parkir,Belanja,,Rp150,\r
11/19/2026,Tol,Belanja,,Rp 20.000,\r
11/20/2026,Tinta,Belanja,,"Rp5,000",`;
const rows = susun(dariTabel(bacaCSV(csv)));

test('tanggal pola Amerika, dan teks hari/bulan', () => {
  assert.deepEqual(bacaTanggal('11/8/2026'), { tgl: '2026-11-08', teks: false });
  assert.deepEqual(bacaTanggal('26/11/2026'), { tgl: '2026-11-26', teks: true });
  assert.deepEqual(bacaTanggal('2026-12-02'), { tgl: '2026-12-02', teks: false });
  assert.equal(bacaTanggal('kemarin').tgl, null); assert.equal(bacaTanggal('31/31/2026').tgl, null);
  assert.equal(tukar('2026-08-11'), '2026-11-08'); assert.equal(tukar('2026-11-16'), null); assert.equal(tukar('2026-11-11'), null);
});
test('jumlah', () => {
  for (const [s, n] of [['Rp227,250', 227250], ['-', 0], ['', 0], ['150000', 150000], ['-Rp1,000', -1000], ['Rp 20.000', null], ['dua ribu', null]]) assert.equal(bacaJumlah(s), n, s);
});
test('tabel: nomor baris, kutip, dan saldo berjalan', () => {
  assert.deepEqual(rows.map((b) => b.r), [5, 7, 8, 9, 10, 11, 12, 13]);
  assert.equal(rows[0].ket, 'Kertas "A4", dua rim');
  assert.deepEqual(rows.slice(0, 3).map((b) => b.saldo), [900000, 950000, 920000]);
  assert.equal(dariTabel([['x']]), null);
});
test('data rusak dibuang', () => {
  assert.equal(normalize(null), null); assert.equal(normalize({}), null);
  assert.equal(normalize({ baris: [null, { r: 0 }, { r: 2 }, { r: 2 }] }).baris.length, 1);
});
test('periksa', () => {
  const t = periksa(rows, '2026-12-25').map((x) => `${x.jenis}:${x.baris.map((b) => b.r)}`);
  assert.deepEqual(t, ['ganda:8,9', 'jumlah:12', 'kecil:11', 'teks:7', 'tertukar:9', 'kosong:10']);
});
test('pengeluaran rutin di tanggal berbeda bukan ganda', () => {
  const a = susun({ saldoAwal: 0, baris: ['10/8/2026', '10/9/2026'].map((t, i) => ({ r: i + 1, t, ket: 'Dinas ke kota', kat: '', masuk: '', keluar: 'Rp300,000' })) });
  assert.deepEqual(periksa(a, '2026-12-25'), []);
});
test('ringkasan', () => {
  const m = perBulan(rows, '2026'); assert.equal(m[10].keluar, 135150); assert.equal(m[10].masuk, 50000); assert.equal(m[7].keluar, 30000);
  assert.equal(perKategori(rows)[0].kat, 'Belanja');
  assert.equal(batas(9935531), 10000000); assert.equal(batas(0), 1); assert.equal(geserBulan('2026-01', -1), '2025-12');
});
test('kategori dari tab Kategori, dan antrean yang rusak dibuang', () => {
  assert.deepEqual(dariTabel(bacaCSV(csv), bacaCSV('DAFTAR\r\nPetunjuk\r\nKategori\r\nGaji\r\n\r\nMakan & Minum')).kategori, ['Gaji', 'Makan & Minum']);
  const x = { id: 'a', t: '2026-12-25', ket: 'Kopi', kat: 'Belanja', jenis: 'keluar', jumlah: 5000 };
  assert.equal(rapikanAntre([x, x, null, { ...x, id: 'b', jumlah: -1 }, { ...x, id: 'c', t: '2026-02-30' }, { ...x, id: 'd', jenis: 'x' }]).length, 1);
  assert.deepEqual(rapikanAntre('rusak'), []);
});
test('peringatan sebelum mencatat ganda', () => {
  assert.equal(sudahAda(rows, { t: '2026-11-08', ket: 'kirim alat ukur', jenis: 'keluar', jumlah: 30000 }).r, 8);
  assert.equal(sudahAda(rows, { t: '2026-11-08', ket: 'kirim alat ukur', jenis: 'masuk', jumlah: 30000 }), undefined);
  assert.equal(sudahAda(rows, { t: '2026-11-09', ket: 'kirim alat ukur', jenis: 'keluar', jumlah: 30000 }), undefined);
});
