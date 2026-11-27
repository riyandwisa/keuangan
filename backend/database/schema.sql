CREATE DATABASE IF NOT EXISTS db_dompet_keluarga
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE db_dompet_keluarga;

CREATE TABLE IF NOT EXISTS transaksi (
  id INT AUTO_INCREMENT PRIMARY KEY,
  tipe ENUM('pemasukan', 'pengeluaran') NOT NULL,
  nominal DECIMAL(15, 2) NOT NULL,
  kategori VARCHAR(50) NOT NULL,
  tanggal DATE NOT NULL,
  catatan TEXT,
  judul VARCHAR(100) NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS hutang (
  id INT AUTO_INCREMENT PRIMARY KEY,
  nama_pihak VARCHAR(100) NOT NULL,
  nominal DECIMAL(15, 2) NOT NULL,
  jatuh_tempo DATE NOT NULL,
  status ENUM('belum_lunas', 'lunas') DEFAULT 'belum_lunas',
  catatan TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS pengingat (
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

CREATE TABLE IF NOT EXISTS pengaturan (
  id TINYINT PRIMARY KEY,
  nama_keluarga VARCHAR(100) NOT NULL DEFAULT 'Keuangan Keluarga',
  nama_pengelola VARCHAR(100) NOT NULL DEFAULT 'Pengelola keuangan',
  tipe_default ENUM('pemasukan', 'pengeluaran') NOT NULL DEFAULT 'pengeluaran',
  sembunyikan_saldo BOOLEAN NOT NULL DEFAULT FALSE,
  pengingat_aktif BOOLEAN NOT NULL DEFAULT TRUE,
  ingat_hutang BOOLEAN NOT NULL DEFAULT TRUE,
  ingat_perawatan BOOLEAN NOT NULL DEFAULT TRUE,
  ingat_acara BOOLEAN NOT NULL DEFAULT TRUE,
  hari_pengingat INT NOT NULL DEFAULT 7
);

INSERT IGNORE INTO pengaturan (id) VALUES (1);
