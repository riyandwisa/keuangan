# Product Requirements Document (PRD)
**Nama Produk:** Dompet & Pengingat Keluarga  
**Versi:** 1.0 (MVP)  
**Arsitektur:** Full-Stack Web App (Mobile-First)  
**Database:** MySQL  
**Integrasi Eksternal:** Google Calendar (URL Template Integration)

---

## 1. Ringkasan Produk (Product Overview)
**Dompet & Pengingat Keluarga** adalah aplikasi web *mobile-first* yang dirancang khusus untuk membantu pengelolaan arus kas (pemasukan dan pengeluaran) keluarga secara sederhana, sekaligus berfungsi sebagai asisten pengingat anti-lupa untuk kewajiban hutang, perawatan rutin (seperti jadwal ganti oli kendaraan), dan acara/hal penting lainnya dengan dukungan sinkronisasi instan ke Google Calendar.

### Tujuan Utama
1. Memberikan visibilitas penuh terhadap kondisi keuangan keluarga setiap bulan secara cepat dan mudah dipahami.
2. Mencegah keterlambatan pembayaran hutang atau tagihan melalui indikator jatuh tempo visual.
3. Menghilangkan kebiasaan lupa terhadap jadwal perawatan berkala (ganti oli/servis) dengan perhitungan otomatis jadwal berikutnya dan pengingat langsung di kalender HP (Google Calendar).

---

## 2. Arsitektur & Tech Stack
* **Frontend:** React.js (Vite), Tailwind CSS, Lucide React (Icons), Axios.
* **Backend:** Node.js + Express.js (REST API).
* **Database:** MySQL (menggunakan driver `mysql2/promise` dengan konfigurasi `dateStrings: true` untuk mencegah pergeseran zona waktu/timezone).
* **Integrasi Kalender:** Google Calendar Web Intent (`https://calendar.google.com/calendar/render?action=TEMPLATE...`) — 100% gratis tanpa API Key, OAuth, maupun biaya langganan.

---

## 3. Spesifikasi Fitur Fungsional

### 3.1 Navigasi Utama
Aplikasi menggunakan *Bottom Navigation Bar* (khusus tampilan mobile/HP) dengan 3 menu utama:
1. **Keuangan** (Default landing page)
2. **Hutang**
3. **Pengingat**

---

### 3.2 Modul 1: Keuangan Keluarga (Cashflow Tracker)
* **Ringkasan Keuangan (Dashboard Card):**
  * Menampilkan **Saldo Total** (seluruh akumulasi pemasukan dikurangi pengeluaran).
  * Menampilkan **Total Pemasukan** dan **Total Pengeluaran** berdasarkan bulan & tahun yang dipilih.
  * Format mata uang Rupiah (`Rp 1.500.000`).
* **Filter Periode:** Dropdown filter Bulan dan Tahun (default ke bulan dan tahun berjalan).
* **Tambah Transaksi (`+ Catat Transaksi`):**
  * Input: Tipe (`Pemasukan` / `Pengeluaran`), Nominal, Kategori (*Gaji, Usaha, Belanja Dapur, Tagihan Listrik/Air, Transportasi/Bensin, Jajan, Kesehatan, Lainnya*), Tanggal, dan Catatan opsional.
* **Riwayat Transaksi:**
  * Menampilkan daftar transaksi terurut dari tanggal terbaru.
  * Indikator warna hijau untuk pemasukan dan merah untuk pengeluaran.
  * Aksi: Hapus transaksi (dengan konfirmasi).

---

### 3.3 Modul 2: Catatan Hutang (Debt Tracker)
* **Ringkasan Hutang:** Menampilkan total nominal hutang yang berstatus **Belum Lunas**.
* **Tambah Catatan Hutang (`+ Catat Hutang`):**
  * Input: Nama Pihak / Pemberi Hutang, Nominal, Tanggal Jatuh Tempo, dan Catatan.
* **Daftar & Status Hutang:**
  * Menampilkan daftar hutang aktif di bagian atas dan hutang lunas di bagian bawah.
  * **Sistem Peringatan Visual:** Jika status `belum_lunas` dan selisih jatuh tempo $\le 3$ hari (atau sudah melewati tanggal jatuh tempo), kartu ditandai dengan highlight border/badge berwarna merah.
  * **Aksi Cepat:**
    1. Tombol **"Tandai Lunas"** untuk mengubah status hutang menjadi `lunas`.
    2. Tombol **"Simpan ke Google Calendar"** untuk menjadwalkan pengingat jatuh tempo langsung ke kalender HP.
    3. Tombol **"Hapus"**.

---

### 3.4 Modul 3: Pengingat & Jadwal (Smart Reminders)
Dibagi menjadi dua sub-tab atau kategori filter: **Perawatan Rutin** dan **Acara & Hal Penting**.

#### A. Kategori Perawatan Rutin (Contoh: Ganti Oli / Servis)
* **Tambah Jadwal Perawatan (`+ Tambah Perawatan`):**
  * Input: Nama Barang/Kendaraan (misal: *Ganti Oli Motor Vario*), Tanggal Terakhir Dilakukan, Interval Pengingat (pilihan cepat: *30 hari, 60 hari, 90 hari, 180 hari*, atau input angka hari kustom), dan Catatan (misal: *Oli MPX2 + Gardan*).
* **Kalkulasi Otomatis:**
  * Sistem otomatis menghitung `tanggal_target = tanggal_terakhir + interval_hari`.
  * Menampilkan hitung mundur (*"14 hari lagi"*, *"Hari ini!"*, atau *"Terlewat 2 hari"*).
* **Aksi Cepat:**
  1. Tombol **"Sudah Diganti Hari Ini"**: Otomatis memperbarui `tanggal_terakhir` menjadi tanggal hari ini dan menghitung ulang `tanggal_target` berikutnya sesuai `interval_hari`.
  2. Tombol **"Simpan ke Google Calendar"**: Membuka Google Calendar untuk menyimpan jadwal target berikutnya.

#### B. Kategori Acara & Hal Penting
* **Tambah Acara (`+ Tambah Acara`):**
  * Input: Judul Acara/Hal Penting (misal: *Bayar Pajak STNK*, *Ulang Tahun Anak*), Tanggal Target, dan Catatan.
* **Daftar Acara:**
  * Menampilkan badge hitung mundur menuju hari H.
  * **Aksi Cepat:** Tombol centang **"Selesai"**, tombol **"Simpan ke Google Calendar"**, dan tombol **"Hapus"**.

---

### 3.5 Spesifikasi Integrasi Google Calendar
Setiap item pada modul **Hutang** dan **Pengingat** memiliki tombol ikon kalender dengan perilaku sebagai berikut:
* Membuka tab baru ke URL `https://calendar.google.com/calendar/render` dengan parameter query:
  * `action=TEMPLATE`
  * `text=[Judul Pengingat / Bayar Hutang ke {Nama}]`
  * `dates={YYYYMMDD}/{YYYYMMDD+1}` (format event *all-day*)
  * `details={Catatan + Nominal jika ada}`

---

## 4. Desain Skema Database (MySQL)

```sql
CREATE DATABASE IF NOT EXISTS db_dompet_keluarga;
USE db_dompet_keluarga;

-- Tabel 1: Transaksi Keuangan
CREATE TABLE transaksi (
    id INT AUTO_INCREMENT PRIMARY KEY,
    tipe ENUM('pemasukan', 'pengeluaran') NOT NULL,
    nominal DECIMAL(15, 2) NOT NULL,
    kategori VARCHAR(50) NOT NULL,
    tanggal DATE NOT NULL,
    catatan TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel 2: Catatan Hutang
CREATE TABLE hutang (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nama_pihak VARCHAR(100) NOT NULL,
    nominal DECIMAL(15, 2) NOT NULL,
    jatuh_tempo DATE NOT NULL,
    status ENUM('belum_lunas', 'lunas') DEFAULT 'belum_lunas',
    catatan TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Tabel 3: Pengingat (Perawatan & Acara Penting)
CREATE TABLE pengingat (
    id INT AUTO_INCREMENT PRIMARY KEY,
    jenis ENUM('perawatan', 'acara') NOT NULL,
    judul VARCHAR(100) NOT NULL,
    tanggal_terakhir DATE NULL,
    interval_hari INT NULL,
    tanggal_target DATE NOT NULL,
    catatan TEXT,
    selesai BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

---

## 5. Spesifikasi Endpoint REST API (Backend)

| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `GET` | `/api/transaksi?bulan=MM&tahun=YYYY` | Mengambil daftar transaksi per bulan/tahun beserta ringkasan saldo total. |
| `POST` | `/api/transaksi` | Menambah data pemasukan atau pengeluaran baru. |
| `DELETE` | `/api/transaksi/:id` | Menghapus data transaksi berdasarkan ID. |
| `GET` | `/api/hutang` | Mengambil semua daftar hutang (diurutkan: belum lunas & jatuh tempo terdekat). |
| `POST` | `/api/hutang` | Menambah catatan hutang baru. |
| `PATCH` | `/api/hutang/:id/lunas` | Mengubah status hutang menjadi `lunas`. |
| `DELETE` | `/api/hutang/:id` | Menghapus data hutang. |
| `GET` | `/api/pengingat` | Mengambil daftar pengingat perawatan dan acara penting. |
| `POST` | `/api/pengingat` | Menambah pengingat baru (menghitung `tanggal_target` jika jenis = `perawatan`). |
| `PUT` | `/api/pengingat/:id/reset` | Mereset `tanggal_terakhir` ke `CURDATE()` dan memperbarui `tanggal_target` untuk perawatan rutin. |
| `PATCH` | `/api/pengingat/:id/selesai` | Menandai acara penting sebagai selesai (`selesai = TRUE`). |
| `DELETE` | `/api/pengingat/:id` | Menghapus item pengingat. |

---

## 6. Panduan Desain UI/UX (Mobile-First)
* **Palet Warna:**
  * Primary: Emerald / Hijau Sage (`#059669` / `#10B981`) untuk kesan tenang dan finansial yang sehat.
  * Background: Abu-abu sangat terang (`#F8FAFC`) dengan kartu putih bersih (`#FFFFFF`) dan bayangan halus.
  * Semantic Colors: Hijau (Pemasukan/Lunas), Merah (Pengeluaran/Jatuh Tempo Mendesak), Amber/Kuning (Pengingat H-7).
* **Responsivitas:** Layout dibatasi maksimal lebar `480px` di tengah layar jika dibuka lewat desktop (menyerupai tampilan aplikasi mobile), dan penuh `100%` saat dibuka melalui browser smartphone.

---

## 7. Prompt Eksekusi Vibe Coding (Siap Pakai)
Salin teks di bawah ini beserta seluruh isi PRD di atas ke dalam AI Coding Assistant Anda (Cursor, Windsurf, atau VS Code AI) untuk memulai pembuatan kode:

> *"Berdasarkan dokumen PRD di atas, buatkan struktur proyek lengkap dengan dua folder utama: `/backend` (Node.js + Express + mysql2) dan `/frontend` (React + Vite + Tailwind CSS + Lucide Icons). Implementasikan seluruh skema database MySQL, endpoint REST API, perhitungan otomatis jadwal perawatan rutin, serta tombol integrasi Google Calendar sesuai spesifikasi PRD. Pastikan kode bersih, modular, bebas error timezone tanggal, dan siap dijalankan secara lokal."*