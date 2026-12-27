# Keamanan dan data pelanggan

Data nama, alamat, nomor WhatsApp, lokasi pemasangan, tagihan, dan pembayaran adalah data pelanggan yang harus dijaga.

- Jangan mengaktifkan akses publik anonim untuk spreadsheet atau Apps Script yang berisi data pelanggan.
- Jangan menaruh kunci rahasia atau password di file frontend.
- Batasi editor spreadsheet dan deployment Apps Script hanya untuk petugas berwenang.
- Terapkan autentikasi server-side dan pemeriksaan role untuk setiap aksi sebelum pemakaian produksi.
- Gunakan LockService untuk operasi yang dapat berjalan bersamaan; backend awal sudah menggunakannya pada pembuatan tagihan dan pembayaran.
- Cadangkan spreadsheet secara rutin dan uji pemulihan.
- Catat koreksi transaksi sebagai aktivitas audit; jangan menghapus histori pembayaran tanpa jejak.
- Pesan WhatsApp dari frontend harus menggunakan Click-to-Chat dan tidak boleh dinyatakan terkirim sampai ada integrasi resmi yang benar-benar mengonfirmasi pengiriman.

Starter ini belum merupakan sistem produksi yang sudah diaudit.
