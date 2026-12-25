// Membaca Google Sheet lewat link, dan menambah transaksi lewat Apps Script (apps-script/BukuKas.gs).
import { bacaCSV, dariTabel } from './logic.js?v=3';

const ID = '1tByqN_88RBNBeOsUO_pwQb1dDZFXeCI6OpAUTUT15xQ', GID = 582764587, GID_KATEGORI = 2139615670;
export const alamat = (r) => `https://docs.google.com/spreadsheets/d/${ID}/edit#gid=${GID}${r ? `&range=A${r}` : ''}`;

/* ---------- baca ---------- */
async function csv(gid) {
  // Ekspor CSV dipakai karena gviz mengosongkan tanggal yang tertulis sebagai teks.
  const r = await fetch(`https://docs.google.com/spreadsheets/d/${ID}/export?format=csv&gid=${gid}`, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(r.status);
  return bacaCSV(await r.text());
}
export async function ambil() {
  let v, k;
  try { [v, k] = await Promise.all([csv(GID), csv(GID_KATEGORI).catch(() => [])]); } catch { throw new Error('Google Sheet tidak bisa dibuka. Periksa internet, dan pastikan aksesnya "Siapa saja yang memiliki link".'); }
  const d = dariTabel(v, k);
  if (!d) throw new Error('Baris judul "Tanggal" tidak ditemukan di tab Transaksi.');
  return { ...d, waktu: Date.now() };
}

/* ---------- tulis ---------- */
export const validUrl = (u) => /^https:\/\/script\.google\.com\/(?:a\/)?(?:macros\/)?(?:[\w.-]+\/)?(?:macros\/)?s\/[\w-]+\/exec$/.test(u);
export const validCode = (c) => /^[0-9a-f]{32}$/.test(c);
export const makeLink = (base, { url, kode }) => `${base}#sambung=${btoa(`${url}|${kode}`).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}`;
export function readLink(hash) {
  const m = /^#sambung=([\w-]+)$/.exec(hash);
  if (!m) return null;
  try { const [url, kode] = atob(m[1].replace(/-/g, '+').replace(/_/g, '/')).split('|'); return validUrl(url) && validCode(kode) ? { url, kode } : null; } catch { return null; }
}

const MSG = {
  kode: 'Kode rahasia salah. Periksa kode di Log eksekusi Apps Script.',
  jaringan: 'Tidak bisa menghubungi skrip. Periksa internet, dan pastikan akses deployment diatur ke "Siapa saja".',
  balasan: 'Balasan skrip tidak dikenali. Pastikan alamat berasal dari deployment Aplikasi web yang terbaru.',
  isi: 'Isian ditolak skrip. Hapus lalu catat ulang.',
  permintaan: 'Skrip di Google Sheet masih versi lama dan perlu diperbarui.',
  berubah: 'Isi baris ini di Sheet sudah berbeda, jadi tidak ada yang diubah. Data terbaru sedang dimuat, silakan ulangi.',
  penuh: 'Baris di tab Transaksi sudah habis. Tambah baris dan salin rumus Saldo ke bawah, lalu kirim lagi.',
  sheet: 'Skrip ini menempel di Sheet lain. Pasang lewat menu Ekstensi di Sheet Catatan Keuangan Fashar.',
};
const gagal = (code, detail) => Object.assign(new Error(MSG[code] || `Skrip di Google Sheet bermasalah${detail ? `: ${detail}` : '.'}`), { code });
async function panggil({ url, kode }, isi) {
  let res, j;
  // text/plain menghindari preflight CORS yang tidak didukung Apps Script.
  try { res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ kode, ...isi }), signal: AbortSignal.timeout(45000) }); } catch { throw gagal('jaringan'); }
  try { j = await res.json(); } catch { throw gagal('balasan'); }
  if (!j || typeof j.ok !== 'boolean') throw gagal('balasan');
  if (!j.ok) throw gagal(j.error, j.message);
  return j;
}
/** Pastikan alamat, kode, dan Sheet-nya benar. Tidak menulis apa pun. Mengembalikan versi skrip (2 = bisa mengubah dan menghapus). */
export async function cekSkrip(cfg) { const j = await panggil(cfg, { aksi: 'cek' }); if (j.id !== ID) throw gagal('sheet'); return j.versi || 1; }
/** Tambah satu transaksi. id yang sama tidak dicatat dua kali. Mengembalikan nomor barisnya; ulang: true berarti sudah tercatat sebelumnya. */
export async function tambah(cfg, { id, t, ket, kat, jenis, jumlah }) {
  const { r, ulang } = await panggil(cfg, { aksi: 'tambah', data: { id, tanggal: t, ket, kat, jenis, jumlah } });
  if (!Number.isInteger(r)) throw gagal('balasan');
  return { r, ulang: !!ulang };
}
/** Ubah atau hapus satu baris. lama: isi baris yang dilihat pemakai; skrip menolak bila isinya sudah berbeda. */
export const ubahBaris = (cfg, id, r, lama, { t, ket, kat, jenis, jumlah }) => panggil(cfg, { aksi: 'ubah', data: { id, r, lama, tanggal: t, ket, kat, jenis, jumlah } });
export const hapusBaris = (cfg, id, r, lama) => panggil(cfg, { aksi: 'hapus', data: { id, r, lama } });
