import { normalize, susun, terbaru, jumlah, tahunAda, perBulan, perKategori, periksa, batas, geserBulan, today, isDate, rapikanAntre, sudahAda, rumit } from './logic.js?v=3';
import { ambil, alamat, tambah, ubahBaris, hapusBaris, cekSkrip, validUrl, validCode, makeLink, readLink } from './sync.js?v=3';

const KUNCI = 'bukukas.v1';
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const num = (n) => n.toLocaleString('id-ID');
const rp = (n) => `${n < 0 ? '−' : ''}Rp${num(Math.abs(n))}`;
const ringkas = (n) => (n >= 1e9 ? `${num(n / 1e9)} M` : n >= 1e6 ? `${num(n / 1e6)} jt` : n >= 1e3 ? `${num(n / 1e3)} rb` : num(n));
const fmt = (s, o) => new Date(s).toLocaleDateString('id-ID', { ...o, timeZone: 'UTC' });
const tgl = (s) => fmt(s, { day: 'numeric', month: 'short', year: 'numeric' });
const bulan = (b) => fmt(`${b}-01`, { month: 'long', year: 'numeric' });

/* ---------- data: salinan terakhir dari Sheet, disimpan hanya di perangkat ini ---------- */
function load() {
  let x; try { x = JSON.parse(localStorage.getItem(KUNCI)); } catch { x = null; }
  const c = x?.cfg;
  return { cfg: c && validUrl(c.url) && validCode(c.kode) ? { url: c.url, kode: c.kode } : null, antre: rapikanAntre(x?.antre), data: normalize(x?.data), abai: Array.isArray(x?.abai) ? x.abai.filter((i) => typeof i === 'string') : [] };
}
let state = load(), rows, temuan;
function hitung() { rows = state.data ? susun(state.data) : []; temuan = periksa(rows, today()).filter((t) => !state.abai.includes(t.id)); }
hitung();
function ganti(baru) {
  try { localStorage.setItem(KUNCI, JSON.stringify(baru)); } catch { toast('Penyimpanan perangkat penuh, data belum tersimpan.'); return false; }
  state = baru; hitung(); return true;
}
addEventListener('storage', (e) => { if (e.key === 'bukukas.tema') window.tema(); if (e.key === KUNCI) { state = load(); hitung(); render(); } });

/* ---------- ikon ---------- */
const P = { plus: '<path d="M12 5v14M5 12h14"/>', kirim: '<path d="M12 19V6M6.500 11.500L12 6l5.500 5.500"/>', rumah: '<path d="M4 11l8-7 8 7v8.5H4zM10 19.500v-5h4v5"/>', daftar: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.1M4.5 12h.1M4.5 18h.1"/>', grafik: '<path d="M4 20h16M7 16v-5M12 16V5M17 16V9"/>', cek: '<path d="M5 12.500l4.5 4.500L19 7.5"/>',
  atur: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', tema: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.500v17a8.5 8.5 0 0 0 0-17z" fill="currentColor"/>',
  berkas: '<path d="M12 4v10M8 10.500l4 4 4-4M5 19.500h14"/>', catat: '<path d="M6 3.500h12v17l-3-2-3 2-3-2-3 2zM9 8.500h6M9 12.500h6"/>', awas: '<path d="M12 4l9 15.500H3zM12 10v4M12 16.700v.1"/>', cari: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
  sheet: '<rect x="4.500" y="3.500" width="15" height="17" rx="2"/><path d="M4.500 9h15M4.500 14.500h15M10.500 9v11.500"/>', kiri: '<path d="M14.500 6l-6 6 6 6"/>', kanan: '<path d="M9.500 6l6 6-6 6"/>' };
const svg = (p) => `<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const badge = (p, cls = '') => `<span class="bdg ${cls}" aria-hidden="true">${svg(p)}</span>`;

/* ---------- halaman ---------- */
const MENU = [['beranda', 'Beranda', P.rumah], ['catatan', 'Catatan', P.daftar], ['ringkasan', 'Ringkasan', P.grafik], ['cek', 'Periksa', P.cek]];
let galat = '', page = '', filter = '', cari = '', pilih = '';
const keFilter = (j, x) => `#catatan/${j}:${encodeURIComponent(x)}`;
const uang = (b) => (b.masuk ? `<b class="amt in num">+${rp(b.masuk)}</b>` : b.keluar ? `<b class="amt num">−${rp(b.keluar)}</b>` : '<b class="amt mute">Belum diisi</b>');
const bermasalah = (b) => temuan.some((t) => t.baris.some((x) => x.r === b.r));
const card = (b, n) => `<li class="card" data-card="${b.r}" style="--n:${n}"><span class="day" aria-hidden="true">${b.tgl ? `<b class="num">${Number(b.tgl.slice(8))}</b>${fmt(b.tgl, { month: 'short' })}` : '<b>?</b>'}</span><div class="isi"><h3>${esc(b.ket || 'Tanpa keterangan')}</h3><p class="bar"><span class="mute small">${esc(b.kat || 'Tanpa kategori')}${bermasalah(b) ? ' · <span class="t-awas">Perlu dicek</span>' : ''}</span>${uang(b)}</p></div><button class="open" data-act="rincian" data-r="${b.r}" aria-label="Rincian ${esc(b.ket)}, ${b.tgl ? tgl(b.tgl) : 'tanpa tanggal'}"></button></li>`;
const antrean = () => (state.antre.length ? `<section class="antre"><div class="head"><h2>Belum terkirim ke Sheet</h2><button class="btn" data-act="kirim">Kirim lagi</button></div><ul class="cards">${state.antre.map((x) => `<li class="card" data-card="a${esc(x.id)}"><span class="day" aria-hidden="true"><b class="num">${Number(x.t.slice(8))}</b>${fmt(x.t, { month: 'short' })}</span><div class="isi"><h3>${esc(x.ket)}</h3><p class="bar"><span class="t-awas small">${esc(x.galat || 'Menunggu dikirim')}</span>${uang({ masuk: 0, keluar: 0, [x.jenis]: x.jumlah })}</p></div><button class="open" data-act="antre" data-id="${esc(x.id)}" aria-label="Ubah ${esc(x.ket)}, belum terkirim"></button></li>`).join('')}</ul><p class="mute small">Belum terhitung di saldo.</p></section>` : '');
const cards = (a) => `<ul class="cards">${a.map((b, i) => card(b, Math.min(i, 8))).join('')}</ul>`;
const pembuka = () => (galat ? `<div class="empty">${badge(P.awas, 'amber')}<h1>Data belum bisa dimuat</h1><p>${esc(galat)}</p><button class="btn pri" data-act="muat">Coba lagi</button></div>`
  : '<div class="panel buku tunggu" role="status"><p class="lab">Mengambil catatan dari Google Sheet...</p><i></i><i></i><i></i></div>');
function beranda() {
  if (!state.data) return pembuka();
  const j = jumlah(rows), awal = state.data.saldoAwal, akhir = (awal || 0) + j.masuk - j.keluar, kini = today().slice(0, 7), lalu = geserBulan(kini, -1);
  const k = (b) => jumlah(rows.filter((x) => x.tgl?.startsWith(b)));
  const stat = (b, l) => { const x = k(b); return `<a class="stat" href="${keFilter('b', b)}"><span class="mute">${l}, ${bulan(b)}</span><b class="num">${x.keluar ? rp(x.keluar) : 'Belum ada'}</b><span class="mute small">keluar dalam ${x.n} catatan${x.masuk ? `, masuk ${rp(x.masuk)}` : ''}</span></a>`; };
  const g = temuan.filter((t) => t.jenis === 'ganda').length;
  return `<div class="panel buku"><p class="lab">Saldo sekarang</p><h1 class="big num">${akhir < 0 ? '−' : ''}Rp<span data-count="${Math.abs(akhir)}">${num(Math.abs(akhir))}</span></h1>
    <dl class="kertas num"><div><dt>Saldo awal</dt><dd>${awal === null ? 'Belum diisi' : rp(awal)}</dd></div><div><dt>Uang masuk</dt><dd>${j.masuk ? `+${rp(j.masuk)}` : 'Belum ada'}</dd></div><div><dt>Uang keluar</dt><dd>${j.keluar ? `−${rp(j.keluar)}` : 'Belum ada'}</dd></div><div class="tot"><dt>Saldo akhir</dt><dd>${rp(akhir)}</dd></div></dl><button class="btn lit" data-act="catat">${svg(P.plus)}Catat transaksi</button></div>
  <p class="mute small waktu" id="waktu">${waktu()}</p>${antrean()}
  ${temuan.length ? `<a class="alert" href="#cek">${badge(P.awas, 'amber')}<span><b>${temuan.length} hal perlu diperiksa</b><span class="mute small">${g ? `${g} catatan mungkin tertulis dua kali` : 'Tanggal atau jumlah belum pas'}</span></span>${svg(P.kanan)}</a>` : ''}
  <div class="stats">${stat(kini, 'Bulan ini')}${stat(lalu, 'Bulan lalu')}</div>
  <section><div class="head"><h2>Catatan terbaru</h2><a href="#catatan">Lihat semua</a></div>${rows.length ? cards(terbaru(rows).slice(0, 4)) : '<p class="empty">Belum ada catatan di tab Transaksi.</p>'}</section>`;
}
const cocok = () => {
  const q = cari.trim().toLowerCase(), j = filter[0], x = filter.slice(2);
  return terbaru(rows).filter((b) => (filter === 'semua' || (j === 'k' ? (b.kat || 'Tanpa kategori') === x : (b.tgl || '').startsWith(x))) && `${b.ket} ${b.kat}`.toLowerCase().includes(q));
};
function baris() {
  const a = cocok(), j = jumlah(a), grup = new Map(); let n = 0;
  if (!a.length) return '<p class="empty">Tidak ada catatan yang cocok.</p>';
  for (const b of a) { const k = b.tgl?.slice(0, 7) || ''; grup.set(k, [...(grup.get(k) || []), b]); }
  return `<p class="mute num">${a.length} catatan, keluar <b>${rp(j.keluar)}</b>${j.masuk ? `, masuk <b>${rp(j.masuk)}</b>` : ''}</p>${[...grup].map(([k, x]) => `<h2 class="gh">${k ? bulan(k) : 'Tanggal tidak terbaca'}</h2><ul class="cards">${x.map((b) => card(b, Math.min(n++, 8))).join('')}</ul>`).join('')}`;
}
function catatan() {
  if (!state.data) return pembuka();
  const kat = [...new Set(rows.map((b) => b.kat || 'Tanpa kategori'))].sort((a, b) => a.localeCompare(b, 'id'));
  const chip = (f, l, h) => `<a href="${h}" ${f === filter ? 'aria-current="true"' : ''}>${esc(l)}</a>`;
  return `<div class="head"><h1>Catatan</h1><button class="btn pri" data-act="catat">${svg(P.plus)}Catat</button></div>${antrean()}
  <label class="find">${svg(P.cari)}<input type="search" id="q" placeholder="Cari keterangan" aria-label="Cari keterangan" value="${esc(cari)}"></label>
  <div class="chips">${chip('semua', 'Semua', '#catatan')}${filter[0] === 'b' ? chip(filter, bulan(filter.slice(2)), keFilter('b', filter.slice(2))) : ''}${kat.map((k) => chip(`k:${k}`, k, keFilter('k', k))).join('')}</div><div id="rows">${baris()}</div>`;
}
const linkSheet = (l, cls = '', r = 0) => `<a class="btn ${cls}" target="_blank" rel="noopener" href="${alamat(r)}">${l}</a>`;

const tahun = () => (/^\d{4}$/.test(filter) ? filter : tahunAda(rows)[0]);
function grafik(m, adaMasuk) {
  const max = batas(Math.max(...m.map((x) => Math.max(x.masuk, x.keluar))));
  return `<div class="plot" role="img" aria-label="Uang keluar${adaMasuk ? ' dan masuk' : ''} per bulan. Angkanya ada di tabel di bawah."><div class="grid" aria-hidden="true">${[1, .5].map((k) => `<span style="bottom:${k * 100}%">${ringkas(max * k)}</span>`).join('')}</div>${m.map((x, i) => `<div class="col ${x.b === pilih ? 'on' : ''}" data-act="bulan" data-b="${x.b}" style="--n:${i}"><i class="out" style="height:${x.keluar / max * 100}%"></i>${adaMasuk ? `<i class="in" style="height:${x.masuk / max * 100}%"></i>` : ''}</div>`).join('')}</div>
  <div class="bln" aria-hidden="true">${m.map((x) => { const s = fmt(`${x.b}-01`, { month: 'short' }); return `<span>${s[0]}<em>${s.slice(1)}</em></span>`; }).join('')}</div>`;
}
const infoBulan = (x) => `<button class="iconbtn" data-act="geser" data-n="-1" aria-label="Bulan sebelumnya" ${pilih.endsWith('-01') ? 'disabled' : ''}>${svg(P.kiri)}</button><div aria-live="polite"><h3>${bulan(x.b)}</h3><p class="num">${x.n ? `Keluar <b>${rp(x.keluar)}</b>${x.masuk ? `, masuk <b>${rp(x.masuk)}</b>` : ''}` : 'Tidak ada catatan'}</p>${x.n ? `<a class="small" href="${keFilter('b', x.b)}">Lihat ${x.n} catatan</a>` : ''}</div><button class="iconbtn" data-act="geser" data-n="1" aria-label="Bulan berikutnya" ${pilih.endsWith('-12') ? 'disabled' : ''}>${svg(P.kanan)}</button>`;
function ringkasan() {
  if (!state.data) return pembuka();
  const y = tahun();
  if (!y) return '<div class="head"><h1>Ringkasan</h1></div><p class="empty">Belum ada catatan bertanggal.</p>';
  const a = rows.filter((b) => b.tgl?.startsWith(y)), m = perBulan(rows, y), j = jumlah(a), kat = perKategori(a), max = Math.max(1, ...kat.map((k) => k.keluar)), adaMasuk = j.masuk > 0;
  if (!pilih.startsWith(y)) pilih = [...m].reverse().find((x) => x.n).b;
  const teks = a.filter((b) => b.teks).reduce((s, b) => s + b.keluar, 0);
  return `<div class="head"><h1>Ringkasan ${y}</h1></div>${tahunAda(rows).length > 1 ? `<div class="chips">${tahunAda(rows).map((t) => `<a href="#ringkasan/${t}" ${t === y ? 'aria-current="true"' : ''}>${t}</a>`).join('')}</div>` : ''}
  <div class="duo"><div class="bk"><div class="kh"><h2>Uang keluar per bulan</h2><p class="tb num">${rp(j.keluar)}</p>${adaMasuk ? `<p class="leg small"><span><i class="out"></i>Keluar</span><span><i class="in"></i>Masuk ${rp(j.masuk)}</span></p>` : '<p class="mute small">Belum ada uang masuk tercatat tahun ini.</p>'}</div>
    <div>${grafik(m, adaMasuk)}</div><div class="step" id="bulan">${infoBulan(m.find((x) => x.b === pilih))}</div>
    <details><summary>Lihat sebagai tabel</summary><table class="num"><thead><tr><th scope="col">Bulan</th><th scope="col">Masuk</th><th scope="col">Keluar</th></tr></thead><tbody>${m.map((x) => `<tr><th scope="row">${fmt(`${x.b}-01`, { month: 'long' })}</th><td>${x.masuk ? num(x.masuk) : '-'}</td><td>${x.keluar ? num(x.keluar) : '-'}</td></tr>`).join('')}</tbody></table></details>
    ${teks ? `<p class="mute small">Lebih besar ${rp(teks)} dari tab Ringkasan di Sheet, karena tanggal yang berupa teks tidak terhitung di sana. <a href="#cek">Lihat yang perlu dibetulkan</a></p>` : ''}</div>
  <div class="bk"><div class="kh"><h2>Uang keluar per kategori</h2><p class="mute small">Ketuk untuk melihat catatannya dari semua tahun.</p></div><ul class="kat">${kat.filter((k) => k.keluar).map((k, i) => `<li><a href="${keFilter('k', k.kat)}" style="--n:${Math.min(i, 8)}"><span>${esc(k.kat)}</span><b class="num">${rp(k.keluar)}</b><span class="trk"><i style="width:${k.keluar / max * 100}%"></i></span><span class="mute small num">${num(Math.round(k.keluar / j.keluar * 1000) / 10)}% dari ${y}, ${k.n} catatan</span></a></li>`).join('') || '<li class="mute">Belum ada uang keluar.</li>'}</ul></div></div>`;
}
const JENIS = {
  ganda: ['Mungkin tercatat dua kali', () => 'Jumlah dan isinya mirip, dan tanggalnya sama, atau sama bila hari dan bulannya dibalik. Kalau memang satu transaksi, buka salah satunya lalu hapus. Saldo akan ikut naik.'],
  jumlah: ['Jumlah tidak terbaca', (t) => `Tertulis "${esc(t.baris[0].salahJumlah)}". Ubah jumlahnya supaya ikut terhitung.`],
  tanggal: ['Tanggal tidak terbaca', (t) => `Tertulis "${esc(t.baris[0].t || 'kosong')}". Ubah catatannya dan pilih tanggal yang benar.`],
  kecil: ['Jumlah terlalu kecil', (t) => `Tercatat ${rp(Math.max(t.baris[0].masuk, t.baris[0].keluar))}. Kalau mengetik 150.000, Sheet membacanya 150. Ubah kalau jumlahnya keliru.`],
  teks: ['Tanggal belum dikenali Sheet', (t) => `Tertulis "${esc(t.baris[0].t)}", jadi tidak terhitung di tab Ringkasan. Kalau maksudnya ${tgl(t.usul)}, tekan Betulkan tanggal.`],
  tertukar: ['Hari dan bulan mungkin tertukar', (t) => `Sheet membacanya ${tgl(t.baris[0].tgl)}. Kalau maksudnya ${tgl(t.usul)}, tekan Betulkan tanggal.`],
  kosong: ['Jumlah belum diisi', () => 'Uang masuk dan keluarnya masih kosong atau 0.'],
};
function cek() {
  if (!state.data) return pembuka();
  const kartu = (t, n) => `<li class="bk" data-card="t${t.baris.map((b) => b.r).join('-')}${t.jenis}" style="--n:${Math.min(n, 8)}"><ul class="kembar">${t.baris.map((b) => `<li><span class="mute small num">Baris ${b.r}, ${b.tgl ? tgl(b.tgl) : esc(b.t || 'tanpa tanggal')}</span><h3>${esc(b.ket || 'Tanpa keterangan')}</h3>${uang(b)}</li>`).join('')}</ul><p>${JENIS[t.jenis][1](t)}</p><div class="aks">${t.usul ? `<button class="btn pri" data-act="ubah" data-r="${t.baris[0].r}" data-t="${t.usul}">Betulkan tanggal</button>` : t.baris.length < 2 ? `<button class="btn pri" data-act="ubah" data-r="${t.baris[0].r}">Ubah</button>` : t.baris.map((b) => `<button class="btn" data-act="rincian" data-r="${b.r}">Lihat baris ${b.r}</button>`).join('')}<button class="btn" data-act="abai" data-id="${esc(t.id)}">Sudah benar</button></div></li>`;
  let n = 0; const grup = Object.entries(JENIS).map(([k, [l]]) => [l, temuan.filter((t) => t.jenis === k)]).filter(([, a]) => a.length);
  return `<div class="head"><h1>Periksa</h1></div><p class="mute lead">${temuan.length ? 'Ini dugaan aplikasi, bukan kepastian. Data di Sheet baru berubah kalau Anda membetulkannya.' : ''}</p>
  ${grup.map(([l, a]) => `<section><h2 class="gh">${l} <span class="mute num">${a.length}</span></h2><ul class="cards">${a.map((t) => kartu(t, n++)).join('')}</ul></section>`).join('') || `<div class="empty">${badge(P.cek, 'soft')}<h2>Tidak ada yang perlu diperiksa</h2><p>Tanggal, jumlah, dan catatan ganda sudah diperiksa.</p></div>`}
  ${state.abai.length ? `<p class="lagi"><button class="btn" data-act="lagi">Tampilkan lagi yang ditandai benar (${state.abai.length})</button></p>` : ''}`;
}
const PAGES = { beranda, catatan, ringkasan, cek };

/* ---------- rute dan transisi ---------- */
const pos = (p) => MENU.findIndex((m) => m[0] === p);
function route() {
  const [p, f = ''] = location.hash.slice(1).split('/'); let x; try { x = decodeURIComponent(f); } catch { x = ''; }
  return { p: Object.hasOwn(PAGES, p) ? p : 'beranda', f: (p === 'catatan' ? /^(k:.+|b:\d{4}-(0[1-9]|1[0-2]))$/ : /^\d{4}$/).test(x) ? x : 'semua' };
}
$('#nav').innerHTML = `<span class="ind"></span>${MENU.map(([k, l, p]) => `<a href="#${k}">${svg(p)}${l}</a>`).join('')}`;
$('#nav').style.setProperty('--m', MENU.length);

function render(enter = false) {
  $('#nav').style.setProperty('--i', pos(page));
  $('#nav').querySelectorAll('a').forEach((a, i) => (i === pos(page) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
  const m = $('#main'); m.innerHTML = PAGES[page](); m.classList.toggle('enter', enter);
  if (enter && !calm()) m.querySelectorAll('[data-count]').forEach(countUp);
}
function countUp(e) {
  const to = Number(e.dataset.count), t0 = performance.now(); if (!to) return;
  const step = (t) => { const k = Math.min(1, Math.max(0, (t - t0) / 1100)); e.textContent = num(Math.round(to * (1 - (1 - k) ** 3))); if (k < 1 && e.isConnected) requestAnimationFrame(step); };
  step(t0); requestAnimationFrame(step);
}
function navigate() {
  document.documentElement.classList.toggle('kosong', !state.data);
  const { p, f } = route(), moved = p !== page; if (!moved && f === filter) return;
  const geser = $('.chips')?.scrollLeft || 0, awal = !page;
  document.documentElement.dataset.go = moved ? (pos(p) > pos(page) ? 'maju' : 'mundur') : 'saring';
  page = p; filter = f;
  const swap = () => {
    if (moved) cari = '';
    render(moved);
    if (moved) { scrollTo(0, 0); if (!awal) $('#main').focus({ preventScroll: true }); } else if ($('.chips')) $('.chips').scrollLeft = geser;
    const c = $('.chips [aria-current]'); if (c) { if (!moved) c.focus({ preventScroll: true }); c.parentElement.scrollLeft = Math.min(c.parentElement.scrollLeft, c.offsetLeft - 8); if (c.offsetLeft + c.offsetWidth > c.parentElement.scrollLeft + c.parentElement.clientWidth) c.parentElement.scrollLeft = c.offsetLeft - 8; }
  };
  if (awal || !document.startViewTransition || calm()) swap(); else transit(swap, !moved);
}
/** luncur: tiap kartu bergerak dari posisi lama ke posisi barunya. */
let running = null, dropped = false;
function transit(swap, luncur) {
  const all = () => document.querySelectorAll('[data-card]');
  const tag = () => all().forEach((e) => { const b = e.getBoundingClientRect(); if (b.bottom > 0 && b.top < innerHeight) { e.style.viewTransitionName = `kartu-${e.dataset.card}`; e.style.viewTransitionClass = 'kartu'; } });
  if (luncur) tag();
  const vt = running = document.startViewTransition(() => { swap(); if (luncur) tag(); });
  vt.ready.catch(() => {});
  vt.finished.catch(() => {}).finally(() => { if (running === vt) { running = null; all().forEach((e) => { e.style.viewTransitionName = ''; }); } });
}
// Selama transisi, sentuhan ditangkap lapisan transisi. Teruskan ke tombol di bawahnya supaya tidak ada ketukan yang hilang.
addEventListener('pointerdown', (e) => { dropped = !!running && e.target === document.documentElement; if (dropped) running.skipTransition(); }, true);
addEventListener('click', (e) => { if (dropped && e.target === document.documentElement) { dropped = false; document.elementFromPoint(e.clientX, e.clientY)?.closest('a,button,summary,input,label')?.click(); } }, true);
addEventListener('hashchange', () => { if (!sambungDariTautan()) navigate(); });
/** Gambar ulang setelah data berubah; kartu yang pindah tempat meluncur. */
const refresh = () => { document.documentElement.dataset.go = 'saring'; if (!document.startViewTransition || calm()) render(); else transit(() => render(), true); };

/* ---------- toast dan dialog ---------- */
let tt;
function toast(m) { const t = $('#toast'); $('span', t).textContent = m; if (t.matches(':popover-open')) t.hidePopover(); t.showPopover(); requestAnimationFrame(() => t.classList.add('show')); clearTimeout(tt); tt = setTimeout(() => { t.classList.remove('show'); setTimeout(() => { if (!t.classList.contains('show') && t.matches(':popover-open')) t.hidePopover(); }, 400); }, 3200); }

const dlg = $('#dlg'), askDlg = $('#ask');
let onSubmit = null, dirty = false, answer = null;
function open(title, icon, body, foot, submit) {
  onSubmit = submit; dirty = false; dlg.style.transform = '';
  dlg.innerHTML = `<form novalidate><div class="dh"><i class="grab" aria-hidden="true"></i>${badge(icon)}<h2 id="dlg-title">${esc(title)}</h2><button type="button" class="iconbtn x" data-act="tutup" aria-label="Tutup">${svg('<path d="M7 7l10 10M17 7L7 17"/>')}</button></div><div class="db">${body}<p class="err" role="alert"></p></div>${foot ? `<div class="df">${foot}</div>` : ''}</form>`;
  if (!dlg.open) dlg.showModal();
}
const fail = (m) => { const e = $('.err', dlg); e.textContent = m; e.scrollIntoView({ block: 'nearest' }); if (!calm()) $('.df', dlg)?.animate([0, -7, 6, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 340, easing: 'ease-out' }); };
/** Pengganti confirm() bawaan browser. */
function ask(title, text, yes, icon) {
  answer?.(false);
  askDlg.innerHTML = `${badge(icon || P.awas, icon ? '' : 'red')}<h2 id="ask-title">${esc(title)}</h2><p id="ask-text">${esc(text)}</p><div class="ab"><button class="btn" data-act="tidak">Batal</button><button class="btn ${icon ? 'pri' : 'red'}" data-act="ya">${esc(yes)}</button></div>`;
  if (!askDlg.open) askDlg.showModal();
  return new Promise((ok) => { answer = ok; });
}
const reply = (v) => { const f = answer; answer = null; askDlg.close(); f?.(v); };
askDlg.addEventListener('cancel', (e) => { e.preventDefault(); reply(false); });
askDlg.addEventListener('click', (e) => { if (e.target === askDlg) reply(false); });
async function dismiss() { if (dirty && !(await ask('Buang isian ini?', 'Perubahan yang belum disimpan akan hilang.', 'Buang'))) { dlg.style.transform = ''; return; } shut(); }
const shut = () => { dirty = false; dlg.style.transform = ''; dlg.close(); };
dlg.addEventListener('submit', (e) => { e.preventDefault(); onSubmit?.(new FormData(e.target)); });
dlg.addEventListener('cancel', (e) => { e.preventDefault(); dismiss(); });
dlg.addEventListener('input', (e) => { if (e.target.name) dirty = true; });
let luar = false, drag = null;
dlg.addEventListener('pointerdown', (e) => { luar = e.target === dlg; const h = e.target.closest('.dh'); if (h && !e.target.closest('button') && innerWidth < 760) { drag = { y: e.clientY, t: e.timeStamp, d: 0 }; h.setPointerCapture(e.pointerId); dlg.classList.add('drag'); } });
dlg.addEventListener('pointermove', (e) => { if (drag) { drag.d = Math.max(0, e.clientY - drag.y); dlg.style.transform = `translateY(${drag.d}px)`; } });
const drop = (e) => { if (!drag) return; const { d, t } = drag; drag = null; dlg.classList.remove('drag'); if (e.type === 'pointerup' && (d > 130 || (d > 30 && d / (e.timeStamp - t) > 0.6))) dismiss(); else dlg.style.transform = ''; };
dlg.addEventListener('pointerup', drop); dlg.addEventListener('pointercancel', drop);
dlg.addEventListener('click', (e) => { if (e.target === dlg && luar) dismiss(); });

/* Tema: hanya untuk perangkat ini, langsung berlaku. Mode baru membuka sebagai lingkaran dari tombol yang diketuk. */
const TEMA = { auto: 'Otomatis', terang: 'Terang', gelap: 'Gelap' };
function pilihTema(t, b) {
  const root = document.documentElement, r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, gelap = t === 'gelap' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  const swap = () => { window.tema(t); document.querySelectorAll('.tm button').forEach((e) => e.setAttribute('aria-pressed', e.dataset.t === t)); };
  if (root.hasAttribute('data-gelap') === gelap || !document.startViewTransition || calm()) return swap();
  root.dataset.go = 'tema'; transit(swap);
  running.ready.then(() => root.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px at ${x}px ${y}px)`] }, { duration: 550, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' })).catch(() => {});
}
/* ---------- mengambil data ---------- */
let memuat = false, terkirim = 0;
const waktu = () => (memuat ? 'Mengambil data terbaru dari Sheet...' : state.data ? `Data Sheet per ${new Date(state.data.waktu).toLocaleString('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}` : '');
const tandai = () => { $('#muat').classList.toggle('putar', memuat); if ($('#waktu')) $('#waktu').textContent = waktu(); };
/** Ambil data terbaru. diam: dijalankan sendiri oleh aplikasi, jadi hanya kegagalan yang diberitahukan. */
async function muat(diam) {
  if (memuat) return;
  const n0 = terkirim, tuntas = sibuk ? [] : [...operasi.keys()]; memuat = true; if (galat) { galat = ''; render(); } tandai();
  try {
    const d = await ambil(), basi = n0 !== terkirim, isi = (x) => JSON.stringify({ ...x, waktu: 0 }), beda = isi(d) !== isi(state.data);
    tuntas.forEach((k) => operasi.delete(k)); // hasil perintah sebelumnya sudah terlihat di data ini
    if (basi) return; // ada transaksi yang masuk selagi data diambil; pengambilan berikutnya memuatnya
    if (ganti({ ...state, data: d })) { if (beda) { document.documentElement.classList.remove('kosong'); refresh(); } if (!diam) toast(beda ? 'Data terbaru dimuat.' : 'Sudah yang terbaru.'); }
  } catch (e) { if (state.data) toast(e.message); else { galat = e.message; render(); } } finally { memuat = false; tandai(); }
}

/* ---------- mencatat transaksi ---------- */
let mengirim = false;
/** Kirim semua yang mengantre, satu per satu. Yang gagal tetap tersimpan di perangkat ini. */
async function kirim(diam) {
  if (mengirim || !state.antre.length) return;
  if (!state.cfg) { if (!diam) sambung(); return; }
  mengirim = true; let ok = 0, pesan = '', pesanUlang = false, putus = false;
  for (const { id } of [...state.antre]) {
    const x = state.antre.find((a) => a.id === id); if (!x) continue;
    try {
      const { r, ulang } = await tambah(state.cfg, x); terkirim++; ok++;
      // Kiriman sebelumnya ternyata sudah sampai, jadi perubahan sesudahnya tidak ikut tercatat.
      if (ulang) { ganti({ ...state, antre: state.antre.filter((a) => a.id !== id) }); if (x.ubah) pesanUlang = true; continue; }
      const b = { r, t: x.t, ket: x.ket, kat: x.kat, masuk: '', keluar: '', [x.jenis]: String(x.jumlah) };
      ganti({ ...state, antre: state.antre.filter((a) => a.id !== id), data: state.data && { ...state.data, baris: [...state.data.baris.filter((o) => o.r !== r), b] } });
    } catch (e) {
      pesan = e.message; putus = e.code === 'jaringan'; ganti({ ...state, antre: state.antre.map((a) => (a.id === id ? { ...a, galat: e.code === 'jaringan' ? 'Menunggu internet' : e.message } : a)) });
      if (e.code !== 'isi') break; // sisanya akan gagal dengan sebab yang sama
    }
  }
  mengirim = false; refresh();
  if (pesan) { if (!diam) toast(putus ? 'Belum terkirim. Tersimpan di perangkat ini dan dikirim lagi saat internet kembali.' : `Belum terkirim, tersimpan di perangkat ini. ${pesan}`); } else if (pesanUlang) toast('Transaksi ini sudah masuk sebelumnya dengan isi lama. Buka catatannya untuk mengubah.'); else if (ok) toast(ok > 1 ? `${ok} transaksi masuk ke Sheet.` : 'Transaksi masuk ke Sheet.');
  if (ok) setTimeout(() => muat(true), 2500);
}
const JUMLAH = (s) => Number(String(s).replace(/\D/g, '')) || 0;
/** x: isi awal. belum: transaksi masih mengantre di perangkat. b: baris Sheet yang sedang diubah. */
function catat(x, b0) {
  if (!state.cfg) return sambung();
  const kat = state.data?.kategori.length ? state.data.kategori : [...new Set(rows.map((b) => b.kat).filter(Boolean))], opsi = x?.kat && !kat.includes(x.kat) ? [x.kat, ...kat] : kat, j = x?.jenis || 'keluar';
  const saldo = (rows.at(-1)?.saldo ?? state.data?.saldoAwal ?? 0) - (b0 ? b0.masuk - b0.keluar : 0);
  open(b0 ? 'Ubah catatan' : x ? 'Ubah sebelum dikirim' : 'Catat transaksi', P.catat, `<div class="bk"><fieldset class="tm two seg"><legend class="sr">Jenis</legend>${[['keluar', 'Uang keluar'], ['masuk', 'Uang masuk']].map(([k, l]) => `<label class="btn"><input type="radio" class="sr" name="jenis" value="${k}" ${k === j ? 'checked' : ''}>${l}</label>`).join('')}</fieldset>
    <label class="f">Jumlah<span class="rpi"><span aria-hidden="true">Rp</span><input name="jumlah" id="jumlah" class="num" inputmode="numeric" autocomplete="off" placeholder="0" maxlength="17" value="${x?.jumlah ? num(x.jumlah) : ''}"></span></label><p class="mute small num" id="nanti" data-saldo="${saldo}" aria-live="polite"></p></div>
    <div class="bk"><label class="f">Keterangan<input name="ket" maxlength="300" autocomplete="off" value="${esc(x?.ket)}"></label>
    <label class="f">Kategori<select name="kat"><option value="">Pilih kategori</option>${opsi.map((k) => `<option ${k === x?.kat ? 'selected' : ''}>${esc(k)}</option>`).join('')}</select></label>
    <label class="f">Tanggal<input type="date" name="t" value="${x ? x.t : today()}"></label></div>`,
    `${x && !b0 ? `<button type="button" class="btn bad" data-act="buang" data-id="${esc(x.id)}">Hapus</button>` : ''}<button class="btn pri">${b0 ? 'Simpan perubahan' : 'Simpan ke Sheet'}</button>`, async (fd) => {
      const g = (k) => String(fd.get(k) || '').trim(), b = { id: x?.id || crypto.randomUUID(), t: g('t'), ket: g('ket'), kat: g('kat'), jenis: g('jenis'), jumlah: JUMLAH(g('jumlah')), galat: '', ubah: !!x };
      if (!b.jumlah && !(b0 && !b0.masuk && !b0.keluar && !b0.salahJumlah)) return fail('Isi jumlahnya dulu.');
      if (!b.ket) return fail('Isi keterangannya dulu.');
      if (!b.kat && !(b0 && !b0.kat)) return fail('Pilih kategorinya dulu.');
      if (!isDate(b.t)) return fail('Tanggalnya belum benar.');
      if (b0) return kerjakan('ubah', b0, b);
      if (x && !state.antre.some((a) => a.id === x.id)) { shut(); return toast('Transaksi ini sudah masuk ke Sheet.'); }
      if (mengirim && x) return fail('Sedang dikirim. Tunggu sebentar.');
      const k = sudahAda(rows, b);
      if (k && !(await ask('Sudah pernah dicatat?', `Mirip dengan baris ${k.r}: ${k.ket}, ${tgl(k.tgl)}, ${rp(b.jumlah)}.`, 'Tetap catat', P.catat))) return;
      if (ganti({ ...state, antre: x ? state.antre.map((a) => (a.id === x.id ? b : a)) : [...state.antre, b] })) { shut(); refresh(); kirim(); }
    });
  nanti();
}
function nanti() {
  const e = $('#nanti'); if (!e) return;
  const n = JUMLAH($('#jumlah').value), s = Number(e.dataset.saldo) + (dlg.querySelector('[name=jenis]:checked').value === 'masuk' ? n : -n);
  e.textContent = n ? `Saldo setelah ini ${rp(s)}` : `Saldo sekarang ${rp(s)}`;
}

/* ---------- mengubah dan menghapus baris Sheet ---------- */
let versi = 0; // versi skrip di Sheet; 0 = belum diketahui
const operasi = new Map(); // id perintah yang belum pasti hasilnya, supaya percobaan ulang tidak dikerjakan dua kali
let sibuk = false;
const siap = () => { if (!state.cfg) sambung(); else if (versi === 1) perbarui(); else return true; return false; };
function ubah(d) {
  const b = rows.find((x) => x.r === Number(d.r)); if (!b || !siap()) return;
  if (rumit(b)) return toast('Baris ini tidak bisa diubah di aplikasi karena jumlahnya tidak biasa. Ubah langsung di Sheet.');
  catat({ id: '', t: d.t || b.tgl || '', ket: b.ket, kat: b.kat, jenis: b.masuk ? 'masuk' : 'keluar', jumlah: b.masuk || b.keluar }, b);
}
async function hapus(d) {
  const b = rows.find((x) => x.r === Number(d.r)); if (!b || !siap()) return;
  const n = b.masuk - b.keluar;
  if (await ask('Hapus catatan ini?', `"${b.ket || 'Tanpa keterangan'}"${n ? ` sebesar ${rp(Math.abs(n))}` : ''} akan dihapus dari Google Sheet.${n ? ` Saldo menjadi ${rp(rows.at(-1).saldo - n)}.` : ''}`, 'Hapus')) await kerjakan('hapus', b);
}
/** Kirim perintah ke Sheet. Dialog tetap terbuka sampai Sheet memastikan berhasil. */
async function kerjakan(aksi, b, x) {
  const f = $('.df', dlg), tb = f ? [...f.querySelectorAll('button')] : [], utama = tb.find((e) => (aksi === 'hapus' ? e.dataset.act === 'hapus' : e.matches('.pri'))), label = utama?.textContent;
  if (sibuk) return;
  const { lama } = b, kunci = JSON.stringify([aksi, b.r, lama, x && [x.t, x.ket, x.kat, x.jenis, x.jumlah]]);
  if (!operasi.has(kunci)) operasi.set(kunci, crypto.randomUUID());
  sibuk = true; tb.forEach((e) => { e.disabled = true; }); if (utama) utama.textContent = aksi === 'hapus' ? 'Menghapus...' : 'Menyimpan...'; $('.err', dlg).textContent = '';
  try {
    const { r } = aksi === 'hapus' ? await hapusBaris(state.cfg, operasi.get(kunci), b.r, lama) : await ubahBaris(state.cfg, operasi.get(kunci), b.r, lama, x);
    operasi.delete(kunci); terkirim++;
    const baris = aksi === 'hapus' ? state.data.baris.filter((o) => o.r !== b.r).map((o) => (o.r > b.r ? { ...o, r: o.r - 1 } : o))
      : state.data.baris.map((o) => (o.r === r ? { r, t: x.t, ket: x.ket, kat: x.kat, masuk: '', keluar: '', [x.jenis]: String(x.jumlah) } : o));
    ganti({ ...state, data: { ...state.data, baris } });
    if (utama?.isConnected && dlg.open) shut();
    refresh(); toast(aksi === 'hapus' ? 'Catatan dihapus dari Sheet.' : 'Perubahan tersimpan di Sheet.'); setTimeout(() => muat(true), 2500);
  } catch (e) {
    if (e.code === 'permintaan') { versi = 1; dirty = false; return perbarui(); }
    if (e.code === 'berubah') { operasi.delete(kunci); muat(true); }
    const m = e.code === 'jaringan' ? 'Belum berhasil karena internet terputus. Coba lagi.' : e.message;
    if (utama?.isConnected && dlg.open) fail(m); else toast(m);
  } finally { sibuk = false; tb.forEach((e) => { e.disabled = false; }); if (utama) utama.textContent = label; }
}
function perbarui() {
  open('Perbarui skrip', P.sheet, `<div class="bk"><h3>Satu langkah lagi supaya bisa mengubah dan menghapus</h3><p class="mute small">Lakukan di komputer dengan akun pemilik Sheet. Alamat dan kode rahasianya tetap sama.</p><ol class="lgk">
    <li>Buka Google Sheet, pilih <b>Ekstensi</b> lalu <b>Apps Script</b>.${linkSheet('Buka Google Sheet')}</li>
    <li>Hapus semua isi editornya, lalu tempel skrip yang baru. Tekan ikon <b>Simpan</b>.<button type="button" class="btn" data-act="salin">Salin skrip baru</button></li>
    <li>Pilih <b>Terapkan</b>, lalu <b>Kelola deployment</b>.</li>
    <li>Tekan ikon pensil. Di bagian <b>Versi</b> pilih <b>Versi baru</b>, lalu tekan <b>Terapkan</b>.</li></ol><p class="mute small">Jangan memilih Deployment baru, karena alamatnya akan berganti.</p></div>`,
    '<button class="btn pri">Sudah, periksa lagi</button>', async () => {
      const b = $('.df .pri', dlg); if (b.disabled) return; b.disabled = true; b.textContent = 'Memeriksa...';
      try { versi = await cekSkrip(state.cfg); if (versi < 2) fail('Skripnya masih versi lama. Pastikan Versi baru sudah dipilih di Kelola deployment.'); else if (b.isConnected) { shut(); toast('Skrip sudah terbaru.'); } } catch (e) { if (b.isConnected) fail(e.message); } finally { b.disabled = false; b.textContent = 'Sudah, periksa lagi'; }
    });
}

/* ---------- menyambungkan skrip penyimpan ---------- */
function sambung() {
  open('Aktifkan pencatatan', P.sheet, `<div class="bk"><h3>Siapkan sekali saja, di komputer</h3><p class="mute small">Google perlu izin dari pemilik Sheet sebelum aplikasi boleh menambah catatan.</p><ol class="lgk">
    <li>Buka Google Sheet, pilih <b>Ekstensi</b> lalu <b>Apps Script</b>.${linkSheet('Buka Google Sheet')}</li>
    <li>Hapus isi editornya, lalu tempel skrip ini.<button type="button" class="btn" data-act="salin">Salin skrip</button></li>
    <li>Tekan ikon <b>Simpan</b>. Pilih fungsi <b>pasang</b> di bagian atas, lalu <b>Jalankan</b> dan izinkan aksesnya. Kalau muncul peringatan, pilih <b>Lanjutan</b> lalu buka proyeknya.</li>
    <li>Salin kode setelah tulisan KODE RAHASIA di <b>Log eksekusi</b>.</li>
    <li>Pilih <b>Terapkan</b>, <b>Deployment baru</b>, jenis <b>Aplikasi web</b>. Jalankan sebagai <b>Saya</b>, akses <b>Siapa saja</b>. Tekan <b>Terapkan</b>, lalu salin alamat yang berakhiran /exec.</li></ol></div>
    <div class="bk"><label class="f">Alamat aplikasi web<input name="url" inputmode="url" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="https://script.google.com/.../exec" value="${esc(state.cfg?.url)}"></label><label class="f">Kode rahasia<input name="kode" autocomplete="off" autocapitalize="off" spellcheck="false"></label><p class="mute small">Siapa pun yang punya alamat dan kode ini bisa menambah, mengubah, dan menghapus catatan di Sheet Anda.</p></div>`,
    '<button class="btn pri">Sambungkan</button>', async (fd) => {
      const b = $('.df .pri', dlg), cfg = { url: String(fd.get('url')).trim(), kode: String(fd.get('kode')).trim().toLowerCase() };
      if (b.disabled) return;
      if (!validUrl(cfg.url)) return fail('Alamatnya harus diawali https://script.google.com/ dan diakhiri /exec.');
      if (!validCode(cfg.kode)) return fail('Kode rahasia terdiri dari 32 huruf dan angka. Salin lagi dari Log eksekusi.');
      b.disabled = true; b.textContent = 'Menyambungkan...'; $('.err', dlg).textContent = '';
      try { await pakai(cfg); if (b.isConnected && dlg.open) { shut(); if (!state.antre.length) catat(); } } catch (e) { if (b.isConnected) fail(e.message); else toast(e.message); } finally { b.disabled = false; b.textContent = 'Sambungkan'; }
    });
}
async function pakai(cfg) { versi = await cekSkrip(cfg); if (ganti({ ...state, cfg })) { toast('Pencatatan aktif.'); kirim(); } }
/** Tautan dari perangkat lain. Kode langsung dibuang dari bilah alamat. */
function sambungDariTautan() {
  if (!location.hash.startsWith('#sambung=')) return false;
  const cfg = readLink(location.hash);
  history.replaceState(null, '', '#beranda'); navigate();
  if (!cfg) { toast('Tautan tidak lengkap. Salin lagi dari perangkat asal.'); return true; }
  ask('Aktifkan pencatatan di sini?', 'Perangkat ini akan bisa menambah, mengubah, dan menghapus transaksi di Google Sheet.', 'Aktifkan', P.sheet).then((y) => y && pakai(cfg).catch((e) => toast(e.message)));
  return true;
}
const salinTeks = async (t, m) => { try { await navigator.clipboard.writeText(t); toast(m); } catch { toast('Tidak bisa menyalin otomatis di browser ini.'); } };

/* ---------- rincian dan pengaturan ---------- */
function rincian(d) {
  const b = rows.find((x) => x.r === Number(d.r)); if (!b) return;
  const t = temuan.filter((x) => x.baris.some((y) => y.r === b.r)), li = (k, v) => `<div><dt>${k}</dt><dd>${v}</dd></div>`;
  open('Rincian catatan', P.catat, `<div class="bk"><h3>${esc(b.ket || 'Tanpa keterangan')}</h3><p class="tb">${uang(b)}</p><dl class="rinci num">${li('Tanggal', b.tgl ? fmt(b.tgl, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : esc(b.t || 'Belum diisi'))}${li('Kategori', esc(b.kat || 'Belum diisi'))}${li('Saldo setelahnya', rp(b.saldo))}${li('Letak di Sheet', `<a href="${alamat(b.r)}" target="_blank" rel="noopener">Baris ${b.r}</a>`)}</dl></div>
    ${t.map((x) => `<div class="bk"><h3>${badge(P.awas)}${JENIS[x.jenis][0]}</h3><p>${JENIS[x.jenis][1](x)}</p></div>`).join('')}`, `<button type="button" class="btn bad" data-act="hapus" data-r="${b.r}">Hapus</button><button type="button" class="btn pri" data-act="ubah" data-r="${b.r}" ${t.find((x) => x.usul) ? `data-t="${t.find((x) => x.usul).usul}"` : ''}>${t.some((x) => x.usul) ? 'Betulkan atau ubah' : 'Ubah'}</button>`);
}
function pengaturan() {
  const t = window.tema();
  open('Pengaturan', P.atur, `<div class="bk"><h3>${badge(P.tema)}Tampilan</h3><div class="tm" role="group" aria-label="Mode tampilan">${Object.entries(TEMA).map(([k, l]) => `<button type="button" class="btn" data-act="tema" data-t="${k}" aria-pressed="${k === t}">${l}</button>`).join('')}</div></div>
    <div class="bk"><h3>${badge(P.sheet)}Google Sheet</h3><p class="mute small">Catatan baru dari aplikasi masuk ke tab Transaksi. Ketuk sebuah catatan untuk mengubah atau menghapusnya.</p>${linkSheet('Buka Google Sheet')}</div>
    <div class="bk"><h3>${badge(P.kirim)}Pencatatan</h3><p class="mute small">${state.cfg ? versi === 1 ? 'Skrip di Sheet perlu diperbarui supaya bisa mengubah dan menghapus.' : 'Aktif. Tautan untuk HP lain berisi kode rahasia, jadi kirim hanya ke orang yang boleh mencatat.' : 'Belum aktif di perangkat ini.'}</p><div class="${state.cfg ? 'tm two' : 'tm one'}">${state.cfg ? '<button type="button" class="btn" data-act="tautan">Salin tautan</button><button type="button" class="btn" data-act="lepas">Lepas</button>' + (versi === 1 ? '<button type="button" class="btn pri lebar" data-act="perbarui">Perbarui skrip</button>' : '') : '<button type="button" class="btn" data-act="sambung">Aktifkan</button>'}</div></div>
    ${state.data ? `<div class="bk"><h3>${badge(P.berkas)}Salinan data</h3><p class="mute small">Unduh catatan yang sedang tampil sebagai cadangan.</p><button type="button" class="btn" data-act="unduh">Unduh salinan</button></div>` : ''}`);
}

/* ---------- aksi ---------- */
function pilihBulan(b) {
  if (b === pilih) return; pilih = b;
  document.querySelectorAll('.col').forEach((e) => e.classList.toggle('on', e.dataset.b === b));
  const f = document.activeElement?.dataset?.n; $('#bulan').innerHTML = infoBulan(perBulan(rows, b.slice(0, 4)).find((x) => x.b === b));
  if (f) ($(`#bulan [data-n="${f}"]:not(:disabled)`) || $('#bulan button:not(:disabled)')).focus();
}
const ACT = {
  rincian, ubah, hapus, perbarui, settings: pengaturan, tutup: dismiss, ya: () => reply(true), tidak: () => reply(false), sambung, catat: () => catat(), kirim: () => kirim(), antre: (d) => catat(state.antre.find((a) => a.id === d.id)),
  buang: async (d) => { if (mengirim) return fail('Sedang dikirim. Tunggu sebentar.'); if (!(await ask('Hapus transaksi ini?', 'Transaksi ini dihapus dari perangkat ini dan tidak akan dikirim.', 'Hapus'))) return; if (ganti({ ...state, antre: state.antre.filter((a) => a.id !== d.id) })) { shut(); refresh(); toast('Transaksi dihapus.'); } },
  lepas: async () => { if (!(await ask('Lepas dari perangkat ini?', 'Kode rahasia dihapus dari perangkat ini. Data di Sheet dan transaksi yang belum terkirim tetap ada.', 'Lepas'))) return; if (ganti({ ...state, cfg: null })) { shut(); toast('Pencatatan dilepas.'); } },
  salin: async () => { let t; try { const r = await fetch('apps-script/BukuKas.gs'); if (!r.ok) throw 0; t = await r.text(); } catch { return toast('Skrip gagal dimuat. Periksa internet lalu coba lagi.'); } salinTeks(t, 'Skrip disalin.'); },
  tautan: () => salinTeks(makeLink(location.href.split('#')[0], state.cfg), 'Tautan disalin.'),
  tema: (d, b) => pilihTema(d.t, b), muat: () => muat(),
  bulan: (d) => pilihBulan(d.b), geser: (d) => pilihBulan(geserBulan(pilih, Number(d.n))),
  abai: (d) => { if (ganti({ ...state, abai: [...state.abai, d.id] })) { refresh(); toast('Ditandai sudah benar.'); } },
  lagi: () => { if (ganti({ ...state, abai: [] })) refresh(); },
  unduh: () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(state.data, null, 2)], { type: 'application/json' })); a.download = `buku-kas-${today()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); },
};
addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b) ACT[b.dataset.act]?.(b.dataset, b); });
addEventListener('pointerover', (e) => { const c = e.pointerType === 'mouse' && e.target.closest('.col'); if (c) pilihBulan(c.dataset.b); });
addEventListener('input', (e) => {
  if (e.target.id === 'jumlah') { const i = e.target, kanan = i.value.slice(i.selectionEnd).replace(/\D/g, '').length, n = i.value.replace(/\D/g, '').slice(0, 13); i.value = n ? num(Number(n)) : ''; let p = i.value.length; for (let k = kanan; k > 0 && p > 0; p--) if (/\d/.test(i.value[p - 1])) k--; i.setSelectionRange(p, p); }
  if (e.target.id === 'jumlah' || e.target.name === 'jenis') nanti();
  if (e.target.id === 'q') { cari = e.target.value; $('#main').classList.remove('enter'); $('#rows').innerHTML = baris(); } });
// Kembali ke aplikasi setelah mengubah Sheet: ambil lagi bila data sudah lebih dari 30 detik.
document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - (state.data?.waktu || 0) > 3e4) muat(true); if (!document.hidden) kirim(true); });
addEventListener('online', () => kirim(true));

if (!sambungDariTautan()) navigate();
tandai(); muat(true); kirim(true);
if (state.cfg) cekSkrip(state.cfg).then((v) => { versi = v; }).catch(() => {});
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
