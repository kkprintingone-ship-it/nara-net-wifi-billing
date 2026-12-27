# NARA NET – WIFI BILLING SYSTEM

Aplikasi penagihan pelanggan internet berbasis web. Frontend di-host di GitHub Pages, backend menggunakan Google Apps Script, dan data disimpan di Google Sheets.

## Fitur fondasi
- Dashboard ringkasan pelanggan, tagihan, pembayaran, dan tunggakan.
- Manajemen pelanggan dan paket internet.
- Pembuatan tagihan per periode dengan perlindungan duplikasi.
- Pencatatan pembayaran penuh/parsial dan metode pembayaran.
- Tautan WhatsApp Click-to-Chat (tidak mengklaim pesan terkirim otomatis).
- Laporan dan ekspor CSV.
- Pengaturan profil jaringan dan template pesan.
- Pencatatan aktivitas dasar.

## Struktur
- `index.html`, `styles.css`, `app.js`: frontend GitHub Pages.
- `google-apps-script/Code.gs`: backend.
- `google-apps-script/README.md`: instalasi backend dan konfigurasi.
- `docs/SECURITY.md`: catatan keamanan.

## Menjalankan
1. Buat Google Spreadsheet baru.
2. Buka Extensions → Apps Script, tempel isi `google-apps-script/Code.gs`.
3. Jalankan fungsi `setupDatabase` sekali, lalu izinkan akses.
4. Isi Script Properties sesuai petunjuk di `google-apps-script/README.md`.
5. Deploy Apps Script sebagai Web App dan salin URL deployment.
6. Isi URL backend pada pengaturan aplikasi frontend (lihat bagian konfigurasi di `app.js`).
7. Aktifkan GitHub Pages dari Settings → Pages, pilih branch `main` dan folder `/ (root)`.

> Penting: Apps Script Web App dan GitHub Pages perlu konfigurasi akses yang sesuai. Jangan menaruh password, token rahasia, atau kunci API di file frontend. Untuk penggunaan produksi, gunakan autentikasi server-side dan batasi akses data ke pengguna yang berwenang.

## Status
Fondasi awal proyek. Sebelum digunakan untuk penagihan riil, konfigurasi autentikasi, deployment Apps Script, dan uji coba alur tagihan/pembayaran harus diselesaikan.
