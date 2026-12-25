// Fungsi murni: tidak menyentuh halaman atau penyimpanan, supaya mudah diuji.
export const isDate = (s) => /^\d{4}-\d\d-\d\d$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s).toISOString().startsWith(s);
export const today = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const diffDays = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

const iso = (y, m, d) => { const s = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`; return isDate(s) ? s : null; };
/**
 * Tanggal dari sel. Sheet ini memakai pola Amerika (bulan/hari/tahun). Kalau tidak cocok, misalnya 26/11/2026,
 * Sheet menyimpannya sebagai teks; di sini dibaca hari/bulan/tahun dan ditandai teks: true.
 */
export function bacaTanggal(s) {
  s = String(s ?? '').trim();
  if (isDate(s)) return { tgl: s, teks: false };
  const m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(s);
  if (!m) return { tgl: null, teks: true };
  const us = s.includes('/') && iso(m[3], m[1], m[2]);
  return us ? { tgl: us, teks: false } : { tgl: iso(m[3], m[2], m[1]), teks: true };
}
/** Tanggal dengan hari dan bulan ditukar, atau null bila tidak mungkin tertukar. */
export function tukar(iso) {
  if (!iso) return null;
  const [y, b, h] = iso.split('-');
  return b !== h && Number(h) <= 12 ? `${y}-${h}-${b}` : null;
}

/** Jumlah seperti ditampilkan Sheet: "Rp227,250". Kosong dan "-" berarti 0. null = bukan angka, jadi Sheet pun tidak menghitungnya. */
export function bacaJumlah(s) {
  s = String(s ?? '').trim();
  if (!s || s === '-') return 0;
  const m = /^(-?)(?:Rp)?(\d{1,3}(?:,\d{3})+|\d+)(\.\d+)?$/.exec(s);
  return m ? Number(m[1] + m[2].replace(/,/g, '') + (m[3] || '')) : null;
}
export function bacaCSV(t) {
  const out = [[]]; let sel = '', kutip = false;
  t = t.replace(/^\uFEFF/, '');
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (kutip) { if (c !== '"') sel += c; else if (t[i + 1] === '"') { sel += c; i++; } else kutip = false; }
    else if (c === '"') kutip = true;
    else if (c === ',') { out.at(-1).push(sel); sel = ''; }
    else if (c === '\n') { out.at(-1).push(sel); sel = ''; out.push([]); }
    else if (c !== '\r') sel += c;
  }
  out.at(-1).push(sel);
  return out;
}
/** Isi tab Transaksi menjadi data aplikasi. null bila baris judulnya tidak ada. */
export function dariTabel(v, k = []) {
  const kepala = v.findIndex((b) => b[0].trim().toLowerCase() === 'tanggal'), awal = v.find((b) => b[0].trim().toLowerCase() === 'saldo awal');
  if (kepala < 0) return null;
  const judul = k.findIndex((b) => b[0].trim().toLowerCase() === 'kategori');
  return normalize({ kategori: judul < 0 ? [] : k.slice(judul + 1).map((b) => b[0]), saldoAwal: awal?.[1]?.trim() ? bacaJumlah(awal[1]) : null,
    baris: v.map(([t, ket, kat, masuk, keluar], i) => ({ r: i + 1, t, ket, kat, masuk, keluar })).slice(kepala + 1).filter((b) => [b.t, b.ket, b.kat, b.masuk, b.keluar].some((x) => x?.trim())) });
}

const teks = (x, n) => String(x ?? '').trim().slice(0, n);
/** Rapikan data dari Sheet atau penyimpanan. Yang rusak dibuang, bukan membuat aplikasi mati. null = bukan data buku kas. */
export function normalize(x) {
  if (!x || !Array.isArray(x.baris)) return null;
  const seen = new Set(), baris = [];
  for (const b of x.baris) {
    if (!b || !Number.isInteger(b.r) || b.r < 1 || seen.has(b.r)) continue;
    seen.add(b.r);
    baris.push({ r: b.r, t: teks(b.t, 40), ket: teks(b.ket, 300), kat: teks(b.kat, 80), masuk: teks(b.masuk, 40), keluar: teks(b.keluar, 40) });
  }
  return { v: 1, saldoAwal: Number.isFinite(x.saldoAwal) ? x.saldoAwal : null, baris, kategori: [...new Set((Array.isArray(x.kategori) ? x.kategori : []).map((k) => teks(k, 80)).filter(Boolean))], waktu: Number(x.waktu) || 0 };
}

/** Transaksi dari aplikasi yang belum sampai ke Sheet. */
export function rapikanAntre(a) {
  const seen = new Set();
  return (Array.isArray(a) ? a : []).filter((x) => x && typeof x.id === 'string' && !seen.has(x.id) && seen.add(x.id) && isDate(x.t) && teks(x.ket, 300) && Number.isSafeInteger(x.jumlah) && x.jumlah > 0 && (x.jenis === 'masuk' || x.jenis === 'keluar'))
    .map((x) => ({ id: x.id, t: x.t, ket: teks(x.ket, 300), kat: teks(x.kat, 80), jenis: x.jenis, jumlah: x.jumlah, galat: teks(x.galat, 300), ubah: !!x.ubah }));
}

/** Bentuk siap pakai: tanggal terbaca, jumlah berupa angka, dan saldo berjalan mengikuti urutan baris di Sheet. */
export function susun(d) {
  let saldo = d.saldoAwal || 0;
  return [...d.baris].sort((a, b) => a.r - b.r).map((b) => {
    const m = bacaJumlah(b.masuk), k = bacaJumlah(b.keluar), masuk = m ?? 0, keluar = k ?? 0;
    saldo += masuk - keluar;
    return { ...b, ...bacaTanggal(b.t), masuk, keluar, salahJumlah: m === null ? b.masuk : k === null ? b.keluar : '', saldo, lama: cocokan(b) };
  });
}
export const terbaru = (a) => [...a].sort((x, y) => (y.tgl || '').localeCompare(x.tgl || '') || y.r - x.r);
export const jumlah = (a) => a.reduce((s, b) => ({ masuk: s.masuk + b.masuk, keluar: s.keluar + b.keluar, n: s.n + 1 }), { masuk: 0, keluar: 0, n: 0 });
export const tahunAda = (a) => [...new Set(a.filter((b) => b.tgl).map((b) => b.tgl.slice(0, 4)))].sort().reverse();
export const perBulan = (a, y) => Array.from({ length: 12 }, (_, i) => { const b = `${y}-${String(i + 1).padStart(2, '0')}`; return { b, ...jumlah(a.filter((x) => x.tgl?.startsWith(b))) }; });
export function perKategori(a) {
  const m = new Map();
  for (const b of a) { const k = b.kat || 'Tanpa kategori'; m.set(k, [...(m.get(k) || []), b]); }
  return [...m].map(([kat, x]) => ({ kat, ...jumlah(x) })).filter((k) => k.masuk || k.keluar).sort((x, y) => y.keluar - x.keluar || y.masuk - x.masuk);
}
/** Batas atas sumbu grafik yang enak dibaca. */
export function batas(n) {
  if (!(n > 0)) return 1;
  const p = 10 ** Math.floor(Math.log10(n));
  return [1, 2, 3, 4, 5, 6, 8, 10].find((k) => k * p >= n) * p;
}
export const geserBulan = (b, n) => { const [y, m] = b.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); };

/* ---------- pemeriksaan ---------- */
const kata = (s) => new Set(s.toLowerCase().match(/[\p{L}\d]{3,}/gu) || []);
function mirip(a, b) {
  const x = kata(a), y = kata(b), k = Math.min(x.size, y.size);
  return k > 0 && [...x].filter((w) => y.has(w)).length / k >= 0.5;
}
const samaTanggal = (a, b) => a.tgl && b.tgl && (a.tgl === b.tgl || tukar(a.tgl) === b.tgl);

/** Isi baris untuk dicocokkan skrip sebelum mengubah atau menghapus. d: baris mentah dari Sheet. */
export function cocokan(d) {
  const { tgl, teks: t } = bacaTanggal(d.t), n = (s) => { const x = bacaJumlah(s); return x === null ? s : Math.round(x); };
  return [t ? d.t : tgl, d.ket, d.kat, n(d.masuk), n(d.keluar)];
}
/** Baris yang tidak bisa diwakili formulir: masuk dan keluar terisi bersamaan, negatif, atau berdesimal. */
export const rumit = (b) => !!(b.masuk && b.keluar) || [b.masuk, b.keluar].some((n) => n < 0 || !Number.isInteger(n));

/** Catatan yang sudah ada dan mirip dengan transaksi baru, supaya tidak tercatat dua kali. */
export const sudahAda = (a, x) => a.find((b) => b[x.jenis] === x.jumlah && samaTanggal(b, { tgl: x.t }) && mirip(b.ket, x.ket));

/**
 * Cari catatan yang perlu dilihat ulang. Hanya dugaan: data tidak pernah diubah.
 * Tertukar: hari & bulan bisa dibalik, dan hasil baliknya jauh lebih dekat ke tanggal-tanggal lain yang pasti.
 */
export function periksa(a, kini) {
  const out = [], pasti = a.filter((b) => b.tgl && !tukar(b.tgl)).map((b) => b.tgl).sort(), tengah = pasti.length >= 5 ? pasti[pasti.length >> 1] : null;
  const kunci = (j, ...b) => `${j}|${b.map((x) => [x.t, x.ket, x.masuk, x.keluar].join('~')).join('|')}`;
  for (const [i, b] of a.entries()) {
    for (const c of a.slice(i + 1)) if (b.masuk + b.keluar > 0 && b.masuk === c.masuk && b.keluar === c.keluar && samaTanggal(b, c) && mirip(b.ket, c.ket)) out.push({ jenis: 'ganda', baris: [b, c], id: kunci('ganda', b, c) });
    if (!b.tgl) out.push({ jenis: 'tanggal', baris: [b], id: kunci('tanggal', b) });
    else if (b.teks) out.push({ jenis: 'teks', baris: [b], usul: b.tgl, id: kunci('teks', b) });
    else {
      const s = tukar(b.tgl);
      if (s && tengah && s <= kini && Math.abs(diffDays(b.tgl, tengah)) - Math.abs(diffDays(s, tengah)) >= 30) out.push({ jenis: 'tertukar', baris: [b], usul: s, id: kunci('tertukar', b) });
    }
    if (b.salahJumlah) out.push({ jenis: 'jumlah', baris: [b], id: kunci('jumlah', b) });
    else if (!b.masuk && !b.keluar) out.push({ jenis: 'kosong', baris: [b], id: kunci('kosong', b) });
    // 150.000 diketik di Sheet berpola Amerika menjadi 150, karena titik dibaca sebagai desimal.
    else if (Math.max(b.masuk, b.keluar) < 1000) out.push({ jenis: 'kecil', baris: [b], id: kunci('kecil', b) });
  }
  const o = ['ganda', 'jumlah', 'kecil', 'tanggal', 'teks', 'tertukar', 'kosong'];
  return out.sort((x, y) => o.indexOf(x.jenis) - o.indexOf(y.jenis) || x.baris[0].r - y.baris[0].r);
}
