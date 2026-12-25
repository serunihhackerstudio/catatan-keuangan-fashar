// Google Sheet tiruan untuk menjalankan apps-script/BukuKas.gs tanpa Google.
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

export const KODE = 'ab'.repeat(16);
/** sel: baris-baris tab Transaksi; tanggal asli berupa Date, rumus berawalan "=". */
export function sheetTiruan(sel, id = 'sheet') {
  const prop = { KODE }, tampil = (x) => (x instanceof Date ? `${x.getUTCMonth() + 1}/${x.getUTCDate()}/${x.getUTCFullYear()}` : typeof x === 'number' ? (x ? `Rp${x.toLocaleString('en-US')}` : '-') : String(x).startsWith('=') ? '' : String(x).replace(/^'/, ''));
  const nilai = (x) => (typeof x === 'string' ? x.replace(/^'/, '') : x), tulis = [];
  const sh = { getLastRow: () => sel.length, getMaxRows: () => sel.length + 10, deleteRow: (r) => { sel.splice(r - 1, 1); },
    getRange: (r, c, n = 1, m = 1) => ({ getValues: () => sel.slice(r - 1, r - 1 + n).map((b) => b.slice(c - 1, c - 1 + m).map(nilai)), getDisplayValues: () => sel.slice(r - 1, r - 1 + n).map((b) => b.slice(c - 1, c - 1 + m).map(tampil)),
      getFormula: () => (String(sel[r - 1]?.[c - 1] ?? '').startsWith('=') ? sel[r - 1][c - 1] : ''), setValue: (v) => { tulis.push(`${'ABCDEF'[c - 1]}${r}`); sel[r - 1][c - 1] = v; } }) };
  const g = { console, PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => prop[k] ?? null, setProperty: (k, v) => { prop[k] = v; } }) },
    SpreadsheetApp: { flush() {}, getActiveSpreadsheet: () => ({ getId: () => id, getSpreadsheetTimeZone: () => 'UTC', getSheetByName: (n) => (n === 'Transaksi' ? sh : null) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }, Utilities: { parseDate: (s) => new Date(s), formatDate: (d) => d.toISOString().slice(0, 10) },
    ContentService: { MimeType: { JSON: 1 }, createTextOutput: (t) => ({ setMimeType: () => t }) } };
  runInNewContext(readFileSync(new URL('../apps-script/BukuKas.gs', import.meta.url), 'utf8'), g);
  return { sel, tulis, kirimTeks: (t) => g.doPost({ postData: { contents: t } }), csv: () => sel.map((b) => b.map((x) => `"${tampil(x).replace(/"/g, '""')}"`).join(',')).join('\r\n') };
}
