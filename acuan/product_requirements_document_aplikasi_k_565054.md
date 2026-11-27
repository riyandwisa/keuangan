# Product Requirements Document (PRD)
**Nama Proyek:** Family Finance Tracker (MVP)  
**Versi:** 1.0  
**Status:** Draft / Ready for Vibe Coding  
**Tech Stack:** React (Frontend), Node.js + Express (Backend), MySQL (Database)

---

## 1. Latar Belakang & Tujuan Produk
Aplikasi ini bertujuan untuk membantu kepala/pengelola keuangan keluarga dalam mencatat, memantau, dan mengevaluasi arus kas (pemasukan dan pengeluaran) rumah tangga secara sederhana, cepat, dan terpusat.

**Fokus MVP (Minimum Viable Product):**
* **Single-User Access:** Hanya diakses oleh 1 akun admin/pengelola utama (tanpa fitur *multi-user* atau pembagian *role* yang rumit di awal).
* **Core Tracking:** Pencatatan pemasukan dan pengeluaran yang cepat dan intuitif.
* **Visualisasi Harian:** *Dashboard* ringkas untuk memantau pengeluaran harian.
* **Pelaporan:** Fitur ekspor data transaksi harian dan bulanan untuk kebutuhan arsip atau analisis lanjutan.

---

## 2. Target Pengguna
* **Pengguna Utama (1 Orang):** Pengelola keuangan keluarga (Ayah/Ibu) yang membutuhkan alat pencatatan praktis melalui *browser* (desktop maupun *mobile web*).

---

## 3. Fitur Utama (Functional Requirements)

### 3.1. Autentikasi Sederhana (Single User)
* Halaman **Login** sederhana menggunakan `username` dan `password`.
* Kredensial akun utama dapat di-*seed* langsung ke dalam database saat inisialisasi awal (tidak perlu halaman registrasi publik demi keamanan dan kesederhanaan).
* Menggunakan **JWT (JSON Web Token)** untuk menjaga sesi login.

### 3.2. Manajemen Transaksi (Pemasukan & Pengeluaran)
* **Tambah Transaksi:** Input nominal (Rp), jenis transaksi (`Pemasukan` atau `Pengeluaran`), kategori (contoh: Gaji, Belanja Dapur, Listrik/Air, Pendidikan, Lainnya), tanggal transaksi, dan catatan/deskripsi singkat.
* **Lihat Daftar Transaksi:** Tabel/list riwayat transaksi dengan filter berdasarkan tanggal, bulan, atau jenis transaksi.
* **Edit & Hapus Transaksi:** Kemampuan untuk mengubah atau menghapus data jika terjadi kesalahan input.

### 3.3. Dashboard Laporan Pengeluaran Harian
* **Summary Cards (Kartu Ringkasan):**
  * Total Pemasukan (Bulan Ini).
  * Total Pengeluaran (Hari Ini & Bulan Ini).
  * Sisa Saldo (Pemasukan - Pengeluaran).
* **Grafik Pengeluaran Harian:** *Bar chart* atau *Line chart* yang menampilkan tren pengeluaran per hari dalam bulan berjalan agar pengguna tahu hari apa saja pengeluaran membengkak.
* **Transaksi Terbaru:** Menampilkan 5–10 transaksi terakhir yang baru saja dicatat.

### 3.4. Export Laporan (Harian & Bulanan)
* Pengguna dapat memilih rentang laporan: **Harian** (pilih tanggal spesifik) atau **Bulanan** (pilih bulan & tahun).
* Format ekspor: **CSV / Excel (`.xlsx`)** (direkomendasikan agar mudah dibuka di Excel/Google Sheets) dan opsional **PDF**.
* Isi laporan mencakup: Tanggal, Kategori, Deskripsi, Jenis (Masuk/Keluar), Nominal, dan Ringkasan Total di bagian bawah.

---

## 4. Arsitektur Teknis & Tech Stack

* **Frontend:**
  * **React** (menggunakan Vite untuk *setup* yang cepat).
  * **Tailwind CSS** (untuk *styling* yang bersih, responsif, dan cepat saat *vibe coding*).
  * **Lucide React** (untuk ikon-ikon UI).
  * **Recharts** atau **Chart.js** (untuk grafik pengeluaran harian).
  * **Axios** (untuk komunikasi API).
* **Backend:**
  * **Node.js** dengan framework **Express.js**.
  * **JSON Web Token (jsonwebtoken)** & **bcrypt** (untuk keamanan autentikasi).
  * **ExcelJS** atau **json2csv** (untuk fitur export laporan di sisi server/client).
* **Database:**
  * **MySQL** (Relational Database).

---

## 5. Desain Database (MySQL Schema)

Karena hanya digunakan oleh 1 orang, struktur database dibuat sangat ramping namun tetap rapi dan skalabel.

### Tabel `users`
Menyimpan kredensial 1 pengguna utama.
```sql
CREATE TABLE users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### Tabel `categories`
Menyimpan daftar kategori agar input konsisten (bisa di-*seed* di awal).
```sql
CREATE TABLE categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    type ENUM('income', 'expense') NOT NULL
);
```

### Tabel `transactions`
Menyimpan seluruh catatan pemasukan dan pengeluaran keluarga.
```sql
CREATE TABLE transactions (
    id INT AUTO_INCREMENT PRIMARY KEY,
    category_id INT,
    type ENUM('income', 'expense') NOT NULL,
    amount DECIMAL(15, 2) NOT NULL,
    description VARCHAR(255),
    transaction_date DATE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE SET NULL
);
```

---

## 6. Desain API Endpoints (REST API)

| Method | Endpoint | Deskripsi |
| :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Login pengguna & mendapatkan token JWT |
| `GET` | `/api/categories` | Mengambil daftar kategori pemasukan & pengeluaran |
| `GET` | `/api/transactions` | Mengambil daftar transaksi (support query `?month=MM&year=YYYY` atau `?date=YYYY-MM-DD`) |
| `POST` | `/api/transactions` | Menambah transaksi baru |
| `PUT` | `/api/transactions/:id` | Mengedit transaksi |
| `DELETE` | `/api/transactions/:id` | Menghapus transaksi |
| `GET` | `/api/dashboard/summary` | Mengambil data ringkasan saldo & data grafik pengeluaran harian |
| `GET` | `/api/reports/export` | Mengunduh laporan harian/bulanan (`?type=daily&date=...` atau `?type=monthly&month=...`) |

---

## 7. Panduan Eksekusi (Vibe Coding Roadmap)
Jika kamu ingin mulai mengeksekusi proyek ini secara bertahap menggunakan bantuan AI, gunakan urutan *prompt* berikut:

1. **Tahap 1: Setup Database & Backend**
   * Buat struktur folder `backend/` dan `frontend/`.
   * Jalankan query SQL di atas pada MySQL lokal.
   * Minta AI membuatkan server Express dasar, koneksi MySQL (`mysql2`), dan *seeder* untuk membuat 1 user default + beberapa kategori awal.
2. **Tahap 2: API Transaksi & Dashboard**
   * Buat endpoint CRUD `/api/transactions` dan agregasi SQL (`SUM`, `GROUP BY transaction_date`) untuk `/api/dashboard/summary`.
3. **Tahap 3: Frontend Setup & UI Dashboard**
   * Inisialisasi React + Vite + Tailwind CSS.
   * Buat halaman Login dan layout utama (Sidebar/Navbar + Konten).
   * Integrasikan grafik pengeluaran harian dan form tambah transaksi cepat (bisa berupa Modal/Popup agar praktis).
4. **Tahap 4: Fitur Export Laporan**
   * Tambahkan tombol "Export Laporan" dengan pilihan Harian/Bulanan yang men-generate file `.xlsx` atau `.csv` langsung terunduh ke perangkat.