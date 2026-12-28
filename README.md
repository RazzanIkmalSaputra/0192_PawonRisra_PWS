Progress Mingguan (Weekly Progress)

Berikut adalah linimasa pengembangan proyek Pawon Risra (0192_PawonRisra_PWS) yang disusun berdasarkan riwayat git commit.

📅 Minggu 1 (9 Desember 2026): Fondasi Proyek & Basis Data
Inisialisasi & Setup Lingkungan (4ad9680, 253988d): Inisialisasi struktur proyek backend dan dependensi Node.js/Express, serta konfigurasi koneksi database PostgreSQL (pawon_risra).
Model Basis Data & Relasi ERD (ffa8468, 44c4d8a, 202cd33, 82faa7d, eab1cf6, 9d6caa9, 8827a80, 47b104b): Pembuatan tujuh model tabel (users, products, categories dengan kolom atribut dinamis, product_attributes, orders, order_items, stock_movements) beserta relasi antar tabel sesuai ERD.
Server Utama & Sinkronisasi Basis Data (e6feae3): Pembuatan titik masuk Express (src/index.js) dan sinkronisasi otomatis tujuh tabel ke PostgreSQL.


📅 Minggu 2 (10 Desember 2026): Autentikasi & Kategori
Autentikasi, RBAC & Akun Bawaan (8c13f74, c9511db, a97b045, e8fa4bc, dfe97fa, ee3b7b3): Implementasi middleware validasi token JWT dan peran pengguna (authMiddleware.js), controller autentikasi (registrasi, login, refresh token), rute /api/auth, seeder akun bawaan Admin & Customer, serta refaktor impor dan inisialisasi server.
Manajemen Kategori Camilan (CRUDS 1) (cbe3036, 483d389, efe20f1, 731a36c): Implementasi controller CRUD kategori dengan validasi relasi produk, rute /api/categories yang dilindungi autentikasi Admin, serta pendaftaran endpoint ke server utama.


📅 Minggu 3 (20 Desember 2026): Fitur Utama API
Manajemen Produk & Upload Foto (4a9342e, 9e13067, d26a025, 40c2070, 672a640): Implementasi CRUD /api/products dengan unggah foto produk (multipart/form-data) via Multer dan relasi atribut dinamis (attribute_key, attribute_value), disesuaikan dengan spesifikasi SRS.
Manajemen Pesanan & Verifikasi Pembayaran (7c56012): Implementasi 7 endpoint /api/orders, termasuk unggah bukti pembayaran, pembatalan pesanan, dan transaksi Sequelize untuk pengurangan/pengembalian stok otomatis.
Manajemen Stok & Riwayat Mutasi (29ace0c): Implementasi CRUD /api/stock-movements khusus Admin untuk pencatatan mutasi MASUK/KELUAR dan penyesuaian stok otomatis.
Manajemen Akun Pengguna (bd8a4c4, 57a3a81): Implementasi CRUD /api/users khusus Admin dengan validasi status Aktif/Nonaktif, serta penghapusan kolom createdAt/updatedAt pada respons GET /api/users sesuai SRS.
Pengujian & Dokumentasi (0495774, d817390): Pengujian endpoint melalui Postman dan penyusunan dokumentasi REST API serta progress mingguan di README.md.


📅 Minggu 4 (28 Desember 2026): Dokumentasi Swagger, Deployment & Penyempurnaan
Dokumentasi Swagger (f46049c, 9191cd5, c186404, d548885, 84a2906, 1ebc202, f00f9ed): Penambahan dependensi dan konfigurasi Swagger, integrasi Swagger UI, pembaruan penjelasan dan endpoint, serta penggunaan CDN untuk aset Swagger UI di Vercel.
Deployment Vercel & Koneksi Database (e2d5080, bf36e3a, 2b1715b, 051b06b, b8d93d2): Konfigurasi deployment Vercel, pemanggilan pg secara eksplisit untuk serverless, penggunaan /tmp/uploads di Vercel, serta perapian koneksi database dengan URL koneksi dan dukungan SSL.
Peningkatan Validasi (cc4a7f3, eacda3f, 1fca9e6, fb78eb6, 4f393b8, 9bf3710):
Validasi dan normalisasi email pada registrasi, login, dan pembuatan akun oleh Admin.
Validasi produk, termasuk pemeriksaan mutasi stok saat produk dihapus.
Validasi alamat pengiriman dan jumlah produk pada pesanan, serta perbaikan logika penghapusan file bukti pembayaran.
Validasi input dan pesan kesalahan pada mutasi stok.
Pembatasan tipe file unggahan hanya JPEG, JPG, dan PNG.
Hak Akses & Pencarian (2b9ae6b, faa61b1, 2dd2c3c): Kewajiban login untuk mengakses kategori, verifikasi pelanggan pada rute pesanan, serta pembaruan fitur pencarian dan persyaratan request kategori.
Penanganan Kesalahan Global (b7786b6): Penanganan terpusat untuk kesalahan Multer dan format JSON yang tidak valid.