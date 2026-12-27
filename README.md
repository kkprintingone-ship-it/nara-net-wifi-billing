# NARA NET – WIFI BILLING SYSTEM

Aplikasi penagihan pelanggan internet berbasis web. Frontend di-host di GitHub Pages, backend menggunakan Google Apps Script, dan data disimpan di Google Sheets.

## Fitur fondasi
- Dashboard ringkasan pelanggan, tagihan, pembayaran, dan tunggakan.
- Manajemen pelanggan dan paket internet.
- Pembuatan tagihan per periode dengan perlindungan duplikasi.
- Pencatatan pembayaran penuh/parsial dan metode pembayaran.
- Pengaturan profil jaringan dan template pesan.
- Pencatatan aktivitas dasar.

## Struktur
- `index.html`, `styles.css`, `app.js`: frontend GitHub Pages.
- `google-apps-script/Code.gs`: backend Google Apps Script.
- `cloudflare-worker/worker.js`: jembatan CORS antara browser dan Apps Script.
- `docs/CORS-PROXY.md`: panduan memasang Worker.
- `docs/SECURITY.md`: catatan keamanan.

## Menjalankan
1. Siapkan Google Sheets dan Apps Script sesuai panduan di `google-apps-script/README.md`.
2. Deploy Apps Script sebagai Web App.
3. Deploy `cloudflare-worker/worker.js` ke Cloudflare Workers dan atur variable `GAS_WEB_APP_URL` berisi URL Apps Script yang berakhiran `/exec`.
4. Buka GitHub Pages NARA NET. Di kolom **URL API Proxy**, masukkan URL Worker (bukan URL Apps Script).
5. Aktifkan GitHub Pages dari Settings → Pages, pilih branch `main` dan folder `/(root)`.

Panduan lengkap: [docs/CORS-PROXY.md](docs/CORS-PROXY.md).

## Keamanan dan status
Endpoint Apps Script yang diatur agar dapat dipanggil Worker dapat dijangkau publik. Aksi data harus selalu melewati pemeriksaan autentikasi server-side. Jangan masukkan password/token ke frontend atau membagikan kredensial. Implementasi saat ini masih fondasi awal; penguatan autentikasi, rate limiting, dan pengujian menyeluruh wajib dilakukan sebelum dipakai untuk data pelanggan dan transaksi riil.
