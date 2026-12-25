// Membaca tab Transaksi dari Google Sheet yang dibagikan lewat link. Aplikasi hanya membaca, tidak pernah menulis.
import { bacaCSV, dariTabel } from './logic.js?v=1';

const ID = '1tByqN_88RBNBeOsUO_pwQb1dDZFXeCI6OpAUTUT15xQ', GID = 582764587;
export const alamat = (r) => `https://docs.google.com/spreadsheets/d/${ID}/edit#gid=${GID}${r ? `&range=A${r}` : ''}`;

export async function ambil() {
  let teks;
  try {
    // Ekspor CSV dipakai karena gviz mengosongkan tanggal yang tertulis sebagai teks.
    const r = await fetch(`https://docs.google.com/spreadsheets/d/${ID}/export?format=csv&gid=${GID}`, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(30000) });
    if (!r.ok) throw new Error(r.status);
    teks = await r.text();
  } catch { throw new Error('Google Sheet tidak bisa dibuka. Periksa internet, dan pastikan aksesnya "Siapa saja yang memiliki link".'); }
  const d = dariTabel(bacaCSV(teks));
  if (!d) throw new Error('Baris judul "Tanggal" tidak ditemukan di tab Transaksi.');
  return { ...d, waktu: Date.now() };
}
