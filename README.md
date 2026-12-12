# Absensi CKM2

Aplikasi web absensi sekolah (**Hadir · Izin · SDC · Sakit · Alfa**) yang ringan, responsif, dan siap dijalankan langsung melalui **GitHub Pages** tanpa memerlukan server backend.

## Fitur Utama

- **Absensi Harian & Scan Barcode**: Catat kehadiran lewat tombol status, scanner barcode USB, atau kamera HP (menggunakan `html5-qrcode`). Mendukung mode **Masuk** dan **Pulang**.
- **Kelola Kelas & Murid**: Tambah kelas, tambah murid satuan, atau impor banyak murid sekaligus dari file CSV / tempel langsung dari Excel.
- **Laporan & Unduh PDF**: Rekap harian, mingguan, bulanan, maupun rentang tanggal tertentu beserta persentase tiap status dan tombol **Unduh PDF** (`jsPDF` + `autoTable`).
- **Manajemen Akun**: Login dengan hashing password (`PBKDF2` + kode pemulihan) dengan peran **Admin** dan **Guru**.

## Struktur File

- `index.html` — Aplikasi utama (HTML, CSS, dan JavaScript dalam satu file).
- `.nojekyll` — Memastikan GitHub Pages menyajikan file statis apa adanya tanpa proses Jekyll.
- `.gitignore` — Mengabaikan file sistem/editor yang tidak perlu di-commit.
- `README.md` — Dokumentasi repositori.

## Cara Upload ke GitHub & Aktifkan GitHub Pages

1. Buat repositori baru di [GitHub](https://github.com/new) (misalnya `absensi-ckm2`).
2. Ekstrak seluruh isi file ZIP ini, lalu upload semua file (`index.html`, `README.md`, `.nojekyll`, `.gitignore`) ke branch `main`.
   - Bisa langsung lewat web GitHub (**Add file → Upload files**), atau lewat Git CLI:
     ```bash
     git init
     git add .
     git commit -m "Initial commit: Absensi CKM2"
     git branch -M main
     git remote add origin https://github.com/USERNAME/absensi-ckm2.git
     git push -u origin main
     ```
3. Buka **Settings → Pages** di repositori GitHub Anda.
4. Pada bagian **Build and deployment**, pilih **Source: Deploy from a branch**, lalu pilih branch `main` dan folder `/ (root)`, kemudian klik **Save**.
5. Setelah 1–2 menit, aplikasi dapat diakses di `https://USERNAME.github.io/absensi-ckm2/`.

> **Catatan Penyimpanan & Kamera:**
> - GitHub Pages menyediakan **HTTPS** secara otomatis sehingga fitur **kamera HP** untuk scan barcode dapat berjalan di browser.
> - Saat dijalankan di GitHub Pages (tanpa backend cloud), aplikasi berjalan dalam **Mode Lokal** yang menyimpan data kelas, murid, absensi, dan akun di `localStorage` masing-masing browser/perangkat.
