# Memperbaiki koneksi GitHub Pages ke Google Apps Script

Browser biasanya memblokir pembacaan respons langsung dari Google Apps Script karena redirect/CORS. NARA NET sekarang memakai Cloudflare Worker sebagai jembatan HTTP.

## 1. Buat Cloudflare Worker

1. Masuk ke https://dash.cloudflare.com/ dan buka **Workers & Pages**.
2. Pilih **Create** → **Create Worker**.
3. Beri nama, misalnya `nara-net-api`.
4. Buka **Edit code**.
5. Ganti seluruh kode contoh dengan isi file `cloudflare-worker/worker.js` dari repository ini.
6. Klik **Deploy**.

## 2. Atur URL Google Apps Script di Worker

1. Buka Worker yang baru dibuat → **Settings** → **Variables and Secrets**.
2. Tambahkan variable bernama persis `GAS_WEB_APP_URL`.
3. Isi nilainya dengan URL deployment Apps Script terbaru yang berakhiran `/exec`.
4. Simpan. Jika diminta, redeploy Worker.

URL Apps Script adalah tujuan internal Worker. Jangan masukkan URL Apps Script langsung ke kolom aplikasi.

## 3. Periksa deployment Apps Script

Worker harus dapat memanggil Web App Apps Script. Pada **Deploy → Manage deployments → Edit**:
- Execute as: **Me** (akun pemilik spreadsheet).
- Who has access: **Anyone**.

Peringatan: opsi Anyone membuat endpoint dapat dijangkau publik. Aksi data tetap harus melewati pemeriksaan login/token di kode server. Jangan gunakan untuk data pelanggan sungguhan sebelum autentikasi diperkuat (pembatasan percobaan login, masa berlaku sesi, dan audit keamanan). Batasi akses spreadsheet hanya untuk akun yang berwenang. Jangan pernah membagikan password admin.

## 4. Masukkan URL Worker ke NARA NET

1. Buka situs GitHub Pages NARA NET.
2. Di kolom **URL API Proxy**, masukkan URL Worker, misalnya `https://nara-net-api.<nama-akun>.workers.dev`.
3. Masukkan email dan password admin, lalu klik **Masuk**.

URL Worker dapat diuji dari aplikasi melalui tombol **Uji Koneksi** setelah login.

## Catatan

- Jangan isi kolom aplikasi dengan URL `script.google.com`; gunakan URL `workers.dev`.
- Jika masih gagal, pastikan URL Worker aktif dan variable `GAS_WEB_APP_URL` benar.
- Worker ini hanya meneruskan request POST dan menambahkan header CORS; autentikasi dan otorisasi tetap dilakukan oleh Apps Script.
- Sebelum produksi, tambahkan rate limiting pada Worker dan penguatan autentikasi pada Apps Script.
