# Absensi CKM2 (versi VS Code)

Aplikasi absensi sekolah: status Hadir, Izin, SDC, Sakit, Alfa; kelas dan murid; scan barcode (scanner USB atau kamera HP); impor murid dari CSV; laporan harian, mingguan, bulanan, rentang tanggal; PDF; login username dan password.

## Cara menjalankan
1. Buka folder ini di VS Code.
2. Pasang ekstensi **Live Server** (Ritwick Dey), lalu klik kanan `index.html` > **Open with Live Server**.
3. Buka alamat yang muncul (mis. `http://127.0.0.1:5500`). Kamera HP butuh `localhost` atau HTTPS, jadi jangan buka lewat `file://`.

Tanpa Live Server, bisa juga: `python -m http.server 8000` lalu buka `http://localhost:8000`.

## Struktur
- `index.html` : kerangka halaman
- `style.css` : tampilan
- `app.js` : seluruh logika (absensi, laporan, PDF, login, impor CSV)

## Catatan penting
- Versi ini berjalan **mode lokal**: data (kelas, murid, absensi, akun) tersimpan di `localStorage` browser dan **tidak tersinkron antar guru**. Sinkron antar guru hanya aktif pada versi yang berjalan di claude.ai (memakai `window.claude`), kode untuk itu tetap ada di `app.js` dan tidak aktif di luar claude.ai.
- Hapus data browser = data hilang. Untuk sinkron antar perangkat di luar claude.ai, butuh backend sendiri (mis. Firebase, Supabase, atau server Node/PHP); bagian penyimpanan ada di fungsi `putItem`, `rmItem`, `putAtt`, `purge`.
- Login memeriksa password di browser (hash PBKDF2). Cukup untuk memisahkan peran, bukan pengaman setingkat server.
- Library dimuat dari CDN (html5-qrcode, jsPDF, jsPDF-AutoTable), jadi perlu internet saat pertama dibuka.
