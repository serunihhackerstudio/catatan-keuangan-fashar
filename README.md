# Buku Kas Fashar

Aplikasi web yang menampilkan catatan uang masuk dan keluar dari Google Sheet: saldo, pengeluaran per bulan dan kategori, serta catatan yang perlu diperiksa (mungkin ganda, tanggal tertukar, jumlah kosong).

- **Sumber data:** tab `Transaksi`, dibaca langsung setiap aplikasi dibuka.
- **Mencatat, mengubah, menghapus:** lewat `apps-script/BukuKas.gs` yang dipasang di Sheet. Sebelum mengubah atau menghapus, skrip mencocokkan isi baris dengan yang tampil di aplikasi. Kalau skripnya diganti, perbarui lewat Kelola deployment > Edit > Versi baru supaya alamatnya tetap. Kode rahasianya disimpan di Script Properties dan di perangkat pemakai, jangan ditulis di repo.
- **Syarat:** Sheet dibagikan sebagai "Siapa saja yang memiliki link" (Pelihat). Alamatnya ada di `js/sync.js`, jadi siapa pun yang membuka repo atau situs ini bisa melihat isi Sheet.
- **Pola tanggal:** aplikasi menganggap lokal Sheet adalah Amerika Serikat (bulan/hari/tahun). Kalau lokalnya diganti, sesuaikan `bacaTanggal` di `js/logic.js`.

Jalankan di komputer: `npm start`, lalu buka http://localhost:8080. Uji: `npm test`.

Setiap mengubah JS atau CSS, naikkan `?v=N` di `index.html` dan `js/`, serta nama cache di `sw.js`.
