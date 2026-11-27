# Dompet & Pengingat Keluarga

Aplikasi full-stack mobile-first: React/Vite/Tailwind dan REST API Express/MySQL sesuai `KEUANGANKELUARGA.md`.

## Kebutuhan

- Node.js 20 atau lebih baru (lingkungan saat ini memakai Node.js 24)
- MySQL 8 atau kompatibel

## Persiapan

1. Aktifkan MySQL melalui XAMPP/Laragon atau layanan MySQL yang Anda gunakan.
2. Salin `backend/.env.example` menjadi `backend/.env`. Isi `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, dan `DB_NAME`. File `.env` diabaikan Git. Password yang mengandung `#` perlu diapit tanda petik.
3. Dependensi telah dipasang. Pada checkout baru, jalankan `npm.cmd run install:all` dari folder utama.
4. Jalankan `npm.cmd --prefix backend run db:init` dari folder utama. Perintah ini membuat database/tabel yang belum ada dan menambahkan kolom opsional `transaksi.judul` untuk nama transaksi di UI. Data lama dipertahankan. Jalankan ulang perintah ini jika sebelumnya Anda telah mengimpor skema PRD tanpa kolom `judul`.
5. Salin `frontend/.env.example` menjadi `frontend/.env` hanya jika alamat API berbeda dari `http://localhost:3000/api`. Jika port frontend berubah, sesuaikan `FRONTEND_ORIGIN` di backend.
6. Jalankan `npm.cmd run dev` untuk membuka frontend di `http://localhost:5173` dan API di `http://localhost:3000`.

Perintah memakai `npm.cmd` agar bisa berjalan di PowerShell yang memblokir `npm.ps1`. Di terminal lain dapat memakai `npm`.

API default mendengarkan `127.0.0.1` untuk pengembangan lokal. Konfigurasi `.env` dimuat dari folder backend, termasuk saat server dijalankan dari folder utama. Setelah mengubah `.env`, mulai ulang backend.

## REST API

Semua body menggunakan `Content-Type: application/json`. Respons daftar berupa `{ "data": [...] }`; respons tambah/perbarui berupa `{ "data": {...} }`. Respons kesalahan berupa `{ "message": "..." }` dengan status 400, 404, 413, 500, atau 503. Penghapusan berhasil mengembalikan status 204 tanpa body.

| Method | Endpoint | Fungsi |
| --- | --- | --- |
| GET | `/api/health` | Status API dan koneksi database (200 siap / 503 belum terhubung) |
| GET | `/api/transaksi?bulan=11&tahun=2026` | Transaksi periode terpilih, urut tanggal terbaru; `periode` dan `ringkasan` |
| GET | `/api/transaksi/grafik?skala=mingguan&tanggal=2026-11-27` | Grafik harian, mingguan (7 hari hingga tanggal pilihan), atau bulanan (seluruh bulan) |
| POST | `/api/transaksi` | Catat transaksi |
| DELETE | `/api/transaksi/:id` | Hapus transaksi |
| GET | `/api/hutang` | Hutang belum lunas di atas, urut jatuh tempo; `ringkasan.total_belum_lunas` |
| POST | `/api/hutang` | Catat hutang |
| PATCH | `/api/hutang/:id/lunas` | Tandai lunas |
| DELETE | `/api/hutang/:id` | Hapus hutang |
| GET | `/api/pengingat` | Pengingat belum selesai di atas, urut tanggal target |
| POST | `/api/pengingat` | Tambah acara/perawatan |
| PUT | `/api/pengingat/:id/reset` | Perbarui tanggal terakhir perawatan ke hari ini dan hitung target berikutnya |
| PATCH | `/api/pengingat/:id/selesai` | Tandai acara selesai |
| DELETE | `/api/pengingat/:id` | Hapus pengingat |
| GET | `/api/pengaturan` | Profil keluarga dan preferensi aplikasi |
| PUT | `/api/pengaturan` | Simpan sebagian pengaturan yang diubah |

Contoh body transaksi:

```json
{
  "tipe": "pengeluaran",
  "nominal": 10000,
  "kategori": "Jajan",
  "tanggal": "2026-11-27",
  "judul": "Kopi pagi",
  "catatan": "Opsional"
}
```

Contoh body hutang:

```json
{
  "nama_pihak": "Ibu",
  "nominal": 500000,
  "jatuh_tempo": "2026-12-10",
  "catatan": "Keperluan rumah"
}
```

Contoh body perawatan:

```json
{
  "jenis": "perawatan",
  "judul": "Ganti oli motor",
  "tanggal_terakhir": "2026-11-27",
  "interval_hari": 90,
  "catatan": "Oli mesin dan gardan"
}
```

Untuk acara, kirim `jenis: "acara"`, `judul`, `tanggal_target`, dan opsional `catatan`. Target perawatan dihitung backend dari tanggal terakhir + interval, dan tidak mengikuti nilai target yang dikirim client. Reset hanya berlaku pada perawatan; selesai hanya berlaku pada acara. Menandai hutang lunas tidak membuat transaksi pengeluaran otomatis.

Nominal disimpan sebagai `DECIMAL(15,2)`. Kirim `10000`, bukan `"10.000"`; pemisah ribuan hanya digunakan pada tampilan. API menerima angka positif atau string desimal tanpa pemisah ribuan, maksimal 13 digit dan 2 angka desimal. Ringkasan dihitung MySQL: `saldo_total` mencakup seluruh transaksi, sedangkan `total_pemasukan` dan `total_pengeluaran` mengikuti bulan/tahun yang dipilih. Jika filter tidak diisi, API memakai bulan/tahun berjalan di Jakarta.

Tanggal API berupa `YYYY-MM-DD`, dibaca MySQL menggunakan `dateStrings: true`. Perhitungan tanggal memakai kalender UTC untuk penambahan hari, dengan hari ini mengacu ke `Asia/Jakarta` agar tanggal tidak bergeser mengikuti zona waktu mesin.

## Frontend dan pemeriksaan

Frontend telah menggunakan API untuk mengambil, menambah, menghapus, dan memperbarui data. Data contoh sudah dihapus; saat database kosong, daftar akan kosong. Bila API/database belum siap, aplikasi menampilkan pesan kesalahan dan tombol coba lagi. Form transaksi, hutang, dan pengingat menampilkan kesalahan dari API dan hanya ditutup setelah penyimpanan berhasil.

Menu Profil menyediakan edit nama keluarga/pengelola, preferensi tipe transaksi awal, sembunyikan saldo ringkasan di beranda, pengaturan peringatan di aplikasi, dan pusat bantuan. Preferensi disimpan pada satu baris tabel `pengaturan` dan tetap tersedia setelah memuat ulang halaman. `db:init` menambahkan tabel/default ini tanpa mengganti pengaturan yang sudah disimpan.

Dropdown grafik di Beranda dan Laporan menyediakan Harian, Mingguan, dan Bulanan. Harian memilih satu tanggal; mingguan memilih tanggal akhir dan mencakup 7 hari, termasuk data bulan sebelumnya jika rentang melewati awal bulan. Bulanan mengikuti bulan/tahun pada filter periode utama. API grafik mengelompokkan nominal di MySQL berdasarkan tanggal dan mengisi hari tanpa transaksi dengan nol. Total legenda mengikuti rentang grafik; ringkasan laporan dan ekspor CSV mengikuti periode bulan utama.

Pengaturan peringatan menentukan kategori (hutang, perawatan, acara) dan rentang 1–30 hari sebelum target. Item yang sudah terlewat tetap ditampilkan sampai dilunasi/diselesaikan/reset. Tombol lonceng di beranda menampilkan daftar yang sesuai pengaturan. Peringatan ini ditampilkan saat aplikasi dibuka; notifikasi HP saat aplikasi ditutup mengikuti pengaturan acara yang disimpan ke Google Calendar.

- `npm.cmd --prefix backend test`: pengujian validasi dan kontrak HTTP dengan database tiruan; tidak mengubah MySQL Anda.
- `npm.cmd --prefix backend run test:mysql`: pengujian seluruh alur dengan MySQL sebenarnya. Memerlukan izin membuat database sementara; script membuat nama unik `dompet_verify_*` lalu membersihkan database tersebut. Database aplikasi tidak dipakai untuk pengujian.
- `npm.cmd --prefix frontend run build`: build produksi frontend.
- `npm.cmd --prefix frontend test`: pengujian aturan peringatan.
- `npm.cmd --prefix frontend run test:e2e`: pengujian menu Profil di browser Microsoft Edge dengan ukuran layar mobile dan desktop. API dicegat menggunakan data uji; pengaturan MySQL Anda tidak diubah.
- Buka `http://localhost:3000/api/health` setelah mengisi `.env` dan menjalankan inisialisasi untuk memeriksa MySQL sebenarnya.

Pemeriksaan penyimpanan di MySQL memakai konfigurasi `.env` milik Anda, atau nilai default `.env.example` jika file belum dibuat. Skema tersedia juga di `backend/database/schema.sql` bila ingin diimpor lewat phpMyAdmin; script `db:init` diperlukan untuk memperbarui instalasi lama yang belum memiliki kolom `judul`.
