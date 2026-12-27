# Instalasi Google Apps Script

1. Buat Google Spreadsheet baru untuk database NARA NET.
2. Dari spreadsheet pilih **Extensions → Apps Script**.
3. Ganti isi file `Code.gs` dengan file pada folder ini.
4. Pilih fungsi `setupDatabase`, lalu klik **Run** dan setujui izin Google.
5. Pastikan tab PELANGGAN, PAKET, TAGIHAN, PEMBAYARAN, PENGATURAN, PETUGAS, dan LOG_AKTIVITAS sudah dibuat.
6. Pilih **Deploy → New deployment → Web app**.

## Pengaturan deployment dan keamanan

- Untuk database pelanggan, jangan memakai akses publik anonim.
- Batasi akun yang dapat mengakses web app sesuai pola deployment organisasi Google yang dipilih.
- Untuk akun Google pribadi, identitas pengguna pada Apps Script Web App tidak selalu tersedia secara andal. Sebelum produksi, implementasikan mekanisme autentikasi server-side yang tervalidasi dan allowlist akun petugas.
- Jangan menaruh APP_SECRET, password, token, atau kredensial Google di app.js atau HTML.
- Batasi akses spreadsheet hanya ke pemilik dan petugas yang memang membutuhkan.
- Deploy sebagai versi baru setiap kali memperbarui backend.

## Integrasi frontend

Salin URL Web App hasil deployment ke **Pengaturan → URL Web App Google Apps Script** pada NARA NET.
Klik **Uji Koneksi**. Jika gagal, periksa izin deployment, URL `/exec`, dan akses akun.

## Catatan status implementasi

Backend ini merupakan fondasi awal CRUD pelanggan/paket, generate tagihan dengan perlindungan duplikasi per pelanggan-periode, dan pencatatan pembayaran. Autentikasi petugas berbasis role, isolasi tenant, pembatalan/void transaksi, nota cetak, notifikasi WA, serta pengujian menyeluruh perlu diselesaikan sebelum pemakaian produksi.
