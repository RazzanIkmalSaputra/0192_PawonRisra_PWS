const swaggerDocument = {
  openapi: '3.0.0',
  info: {
    title: 'REST API Pawon Risra',
    version: '1.0.0',
    description:
      'Dokumentasi 26 endpoint REST API Pawon Risra (sesuai SRS) menggunakan autentikasi JWT Bearer Token.',
  },
  servers: [
    {
      url: '/',
      description: 'Host aktif otomatis (Lokal atau Vercel)',
    },
    {
      url: 'https://0192-pawon-risra-pws.vercel.app',
      description: 'Production (Vercel)',
    },
    {
      url: 'http://localhost:3001',
      description: 'Development Lokal',
    },
  ],
  tags: [
    { name: 'Auth', description: 'Registrasi, login, dan refresh JWT token' },
    { name: 'Categories', description: 'CRUDS kategori produk camilan' },
    { name: 'Products', description: 'CRUDS katalog produk & spesifikasi dinamis' },
    { name: 'Orders', description: 'CRUDS pesanan Customer & pengelolaan status Admin' },
    { name: 'Stock Movements', description: 'CRUDS mutasi stok MASUK/KELUAR (Admin)' },
    { name: 'Users', description: 'CRUDS akun pengguna (Admin)' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Masukkan access_token dari response POST /api/auth/login (tanpa kata "Bearer ").',
      },
    },
  },
  paths: {
    // ==================== AUTH (3) ====================
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Registrasi akun Customer baru',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', example: 'Budi Santoso' },
                  email: { type: 'string', example: 'budi@mail.com' },
                  password: { type: 'string', minLength: 6, example: 'rahasia123' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Registrasi akun Customer berhasil' },
          400: { description: 'Input tidak valid atau email sudah terdaftar' },
          500: { description: 'Kesalahan server' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login dan dapatkan JWT access_token & refresh_token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['email', 'password'],
                properties: {
                  email: { type: 'string', example: 'admin@pawonrisra.com' },
                  password: { type: 'string', example: 'admin123' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Login berhasil, mengembalikan token dan role' },
          400: { description: 'Email atau kata sandi kosong' },
          401: { description: 'Email atau kata sandi salah' },
          403: { description: 'Akun berstatus Nonaktif' },
        },
      },
    },
    '/api/auth/refresh': {
      post: {
        tags: ['Auth'],
        summary: 'Perbarui access_token menggunakan refresh_token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['refresh_token'],
                properties: {
                  refresh_token: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Access token berhasil diperbarui' },
          400: { description: 'Refresh token wajib disertakan' },
          401: { description: 'Refresh token tidak valid atau kedaluwarsa' },
        },
      },
    },

    // ==================== CATEGORIES (4) ====================
    '/api/categories': {
      get: {
        tags: ['Categories'],
        summary: 'Ambil semua kategori produk (Auth)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'query',
            name: 'search',
            schema: { type: 'string' },
            required: false,
            description: 'Cari kategori berdasarkan nama',
          },
        ],
        responses: {
          200: { description: 'Daftar kategori berhasil diambil' },
          401: { description: 'Token tidak valid atau tidak ditemukan' },
        },
      },
      post: {
        tags: ['Categories'],
        summary: 'Tambah kategori baru (Admin)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name'],
                properties: {
                  name: { type: 'string', example: 'Keripik Singkong' },
                  description: { type: 'string', example: 'Aneka olahan keripik singkong renyah' },
                  extra_attributes: {
                    type: 'array',
                    items: { type: 'object', additionalProperties: true },
                    example: [{ key: 'Level Pedas', value: 'Original - Extra Pedas' }],
                  },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Kategori baru berhasil ditambahkan' },
          400: { description: 'Nama kategori wajib diisi' },
          401: { description: 'Belum login' },
          403: { description: 'Hanya untuk Admin' },
        },
      },
    },
    '/api/categories/{id}': {
      put: {
        tags: ['Categories'],
        summary: 'Perbarui data kategori (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer' },
            description: 'ID kategori',
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string', example: 'Keripik Pedas' },
                  description: { type: 'string', example: 'Deskripsi diperbarui' },
                  extra_attributes: {
                    type: 'array',
                    items: { type: 'object', additionalProperties: true },
                    example: [],
                  },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Data kategori berhasil diperbarui' },
          400: { description: 'Nama kategori tidak boleh kosong' },
          403: { description: 'Hanya untuk Admin' },
          404: { description: 'Kategori tidak ditemukan' },
        },
      },
      delete: {
        tags: ['Categories'],
        summary: 'Hapus kategori (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer' },
            description: 'ID kategori',
          },
        ],
        responses: {
          200: { description: 'Kategori berhasil dihapus' },
          400: { description: 'Kategori masih digunakan oleh produk' },
          403: { description: 'Hanya untuk Admin' },
          404: { description: 'Kategori tidak ditemukan' },
        },
      },
    },

    // ==================== PRODUCTS (4) ====================
    '/api/products': {
      get: {
        tags: ['Products'],
        summary: 'Ambil semua produk (Auth)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'query',
            name: 'search',
            schema: { type: 'string' },
            required: false,
            description: 'Cari berdasarkan nama produk atau nama kategori',
          },
          {
            in: 'query',
            name: 'category_id',
            schema: { type: 'integer' },
            required: false,
            description: 'Filter berdasarkan ID kategori',
          },
        ],
        responses: {
          200: { description: 'Daftar produk berhasil diambil' },
          401: { description: 'Token tidak valid atau tidak ditemukan' },
        },
      },
      post: {
        tags: ['Products'],
        summary: 'Tambah produk baru (Admin)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['category_id', 'name', 'price', 'stock'],
                properties: {
                  category_id: { type: 'integer', example: 1 },
                  name: { type: 'string', example: 'Keripik Singkong Balado' },
                  description: { type: 'string', example: 'Keripik singkong pedas manis' },
                  price: { type: 'number', example: 15000 },
                  stock: { type: 'integer', example: 30 },
                  min_stock: { type: 'integer', example: 5 },
                  image: {
                    type: 'string',
                    format: 'binary',
                    description: 'File JPG/JPEG/PNG maksimal 2MB (opsional)',
                  },
                  attributes: {
                    type: 'string',
                    description: 'String JSON array spesifikasi dinamis',
                    example: '[{"attribute_key":"Berat","attribute_value":"250 gram"}]',
                  },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Produk baru berhasil ditambahkan' },
          400: { description: 'Validasi input atau file gambar gagal' },
          403: { description: 'Hanya untuk Admin' },
          404: { description: 'Kategori tidak ditemukan' },
        },
      },
    },
    '/api/products/{id}': {
      put: {
        tags: ['Products'],
        summary: 'Perbarui data produk (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer' },
            description: 'ID produk',
          },
        ],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                properties: {
                  category_id: { type: 'integer' },
                  name: { type: 'string' },
                  description: { type: 'string' },
                  price: { type: 'number' },
                  stock: { type: 'integer' },
                  min_stock: { type: 'integer' },
                  image: {
                    type: 'string',
                    format: 'binary',
                    description: 'Ganti foto JPG/JPEG/PNG maksimal 2MB (opsional)',
                  },
                  attributes: {
                    type: 'string',
                    example: '[{"attribute_key":"Berat","attribute_value":"500 gram"}]',
                  },
                },
              },
            },
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  category_id: { type: 'integer' },
                  name: { type: 'string' },
                  description: { type: 'string' },
                  price: { type: 'number' },
                  stock: { type: 'integer' },
                  min_stock: { type: 'integer' },
                  attributes: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        attribute_key: { type: 'string' },
                        attribute_value: { type: 'string' },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Data produk berhasil diperbarui' },
          400: { description: 'Validasi input atau file gambar gagal' },
          403: { description: 'Hanya untuk Admin' },
          404: { description: 'Produk atau kategori tidak ditemukan' },
        },
      },
      delete: {
        tags: ['Products'],
        summary: 'Hapus produk (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer' },
            description: 'ID produk',
          },
        ],
        responses: {
          200: { description: 'Produk berhasil dihapus' },
          400: { description: 'Produk sudah tercatat di riwayat pesanan atau mutasi stok' },
          403: { description: 'Hanya untuk Admin' },
          404: { description: 'Produk tidak ditemukan' },
        },
      },
    },

    // ==================== ORDERS (7) ====================
    '/api/orders': {
      get: {
        tags: ['Orders'],
        summary: 'Ambil seluruh daftar pesanan (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'query',
            name: 'search',
            schema: { type: 'string' },
            required: false,
            description: 'Cari berdasarkan nama pemesan',
          },
          {
            in: 'query',
            name: 'status',
            schema: {
              type: 'string',
              enum: ['Semua', 'Menunggu Konfirmasi', 'Diproses', 'Selesai', 'Dibatalkan'],
            },
            required: false,
            description: 'Filter berdasarkan status pesanan',
          },
        ],
        responses: {
          200: { description: 'Daftar pesanan berhasil diambil' },
          403: { description: 'Hanya untuk Admin' },
        },
      },
      post: {
        tags: ['Orders'],
        summary: 'Buat pesanan baru (Customer)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['shipping_address', 'items'],
                properties: {
                  shipping_address: { type: 'string', example: 'Jl. Brawijaya, Kasihan, Bantul' },
                  extra_attributes: {
                    type: 'object',
                    nullable: true,
                    additionalProperties: true,
                    example: { catatan: 'Kemas aman tanpa hancur' },
                  },
                  items: {
                    type: 'array',
                    items: {
                      type: 'object',
                      required: ['product_id', 'quantity'],
                      properties: {
                        product_id: { type: 'integer', example: 1 },
                        quantity: { type: 'integer', example: 2 },
                      },
                    },
                  },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Pesanan berhasil dibuat (Menunggu Konfirmasi)' },
          400: { description: 'Input tidak valid atau stok tidak mencukupi' },
          403: { description: 'Hanya untuk Customer' },
          404: { description: 'Produk tidak ditemukan' },
        },
      },
    },
    '/api/orders/my': {
      get: {
        tags: ['Orders'],
        summary: 'Ambil riwayat pesanan milik sendiri (Customer)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'query',
            name: 'search',
            schema: { type: 'string' },
            required: false,
            description: 'Cari berdasarkan status atau nama produk',
          },
        ],
        responses: {
          200: { description: 'Riwayat pesanan berhasil diambil' },
          403: { description: 'Hanya untuk Customer' },
        },
      },
    },
    '/api/orders/{id}/payment-proof': {
      post: {
        tags: ['Orders'],
        summary: 'Unggah bukti pembayaran Transfer Bank (Customer)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer' },
            description: 'ID pesanan',
          },
        ],
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['payment_proof'],
                properties: {
                  payment_proof: {
                    type: 'string',
                    format: 'binary',
                    description: 'File bukti transfer JPG/JPEG/PNG maksimal 2MB',
                  },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Bukti pembayaran berhasil diunggah' },
          400: { description: 'Status bukan Menunggu Konfirmasi atau file tidak valid' },
          403: { description: 'Hanya untuk Customer' },
          404: { description: 'Pesanan tidak ditemukan' },
        },
      },
    },
    '/api/orders/{id}/cancel': {
      put: {
        tags: ['Orders'],
        summary: 'Batalkan pesanan saat Menunggu Konfirmasi (Customer)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer' },
            description: 'ID pesanan',
          },
        ],
        responses: {
          200: { description: 'Pesanan berhasil dibatalkan' },
          400: { description: 'Pesanan tidak lagi berstatus Menunggu Konfirmasi' },
          403: { description: 'Hanya untuk Customer' },
          404: { description: 'Pesanan tidak ditemukan' },
        },
      },
    },
    '/api/orders/{id}/status': {
      put: {
        tags: ['Orders'],
        summary: 'Ubah status pesanan & sinkronisasi stok (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer' },
            description: 'ID pesanan',
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['status'],
                properties: {
                  status: {
                    type: 'string',
                    enum: ['Diproses', 'Selesai', 'Dibatalkan'],
                    example: 'Diproses',
                  },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Status pesanan dan stok berhasil diperbarui' },
          400: { description: 'Transisi status tidak valid atau stok tidak mencukupi' },
          403: { description: 'Hanya untuk Admin' },
          404: { description: 'Pesanan tidak ditemukan' },
        },
      },
    },
    '/api/orders/{id}': {
      delete: {
        tags: ['Orders'],
        summary: 'Hapus pesanan berstatus Dibatalkan (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer' },
            description: 'ID pesanan',
          },
        ],
        responses: {
          200: { description: 'Pesanan berhasil dihapus' },
          400: { description: 'Hanya pesanan berstatus Dibatalkan yang dapat dihapus' },
          403: { description: 'Hanya untuk Admin' },
          404: { description: 'Pesanan tidak ditemukan' },
        },
      },
    },

    // ==================== STOCK MOVEMENTS (4) ====================
    '/api/stock-movements': {
      get: {
        tags: ['Stock Movements'],
        summary: 'Ambil stok produk dan riwayat mutasi stok (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'query',
            name: 'search',
            schema: { type: 'string' },
            required: false,
            description: 'Cari berdasarkan nama produk atau catatan mutasi',
          },
        ],
        responses: {
          200: { description: 'Daftar stok dan riwayat mutasi berhasil diambil' },
          403: { description: 'Hanya untuk Admin' },
        },
      },
      post: {
        tags: ['Stock Movements'],
        summary: 'Catat mutasi stok MASUK/KELUAR (Admin)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['product_id', 'type', 'quantity'],
                properties: {
                  product_id: { type: 'integer', example: 1 },
                  type: { type: 'string', enum: ['MASUK', 'KELUAR'], example: 'MASUK' },
                  quantity: { type: 'integer', example: 10 },
                  notes: { type: 'string', example: 'Restock produksi harian' },
                  extra_attributes: {
                    type: 'object',
                    nullable: true,
                    additionalProperties: true,
                    example: { batch: 'PROD-01' },
                  },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Mutasi stok dicatat dan stok produk diperbarui' },
          400: { description: 'Input tidak valid atau stok KELUAR melebihi stok tersedia' },
          403: { description: 'Hanya untuk Admin' },
          404: { description: 'Produk tidak ditemukan' },
        },
      },
    },
    '/api/stock-movements/{id}': {
      put: {
        tags: ['Stock Movements'],
        summary: 'Perbarui catatan mutasi / batas minimum stok (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer' },
            description: 'ID riwayat mutasi stok',
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  notes: { type: 'string', example: 'Koreksi catatan produksi' },
                  min_stock: { type: 'integer', example: 5 },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Catatan mutasi atau min_stock berhasil diperbarui' },
          400: { description: 'Nilai min_stock tidak valid' },
          403: { description: 'Hanya untuk Admin' },
          404: { description: 'Riwayat mutasi tidak ditemukan' },
        },
      },
      delete: {
        tags: ['Stock Movements'],
        summary: 'Hapus riwayat mutasi dan sesuaikan stok produk (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer' },
            description: 'ID riwayat mutasi stok',
          },
        ],
        responses: {
          200: { description: 'Riwayat mutasi dihapus dan stok produk disesuaikan' },
          400: { description: 'Penghapusan akan membuat stok menjadi negatif' },
          403: { description: 'Hanya untuk Admin' },
          404: { description: 'Riwayat mutasi tidak ditemukan' },
        },
      },
    },

    // ==================== USERS (4) ====================
    '/api/users': {
      get: {
        tags: ['Users'],
        summary: 'Ambil daftar seluruh akun pengguna (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'query',
            name: 'search',
            schema: { type: 'string' },
            required: false,
            description: 'Cari berdasarkan nama atau email',
          },
        ],
        responses: {
          200: { description: 'Daftar pengguna berhasil diambil' },
          403: { description: 'Hanya untuk Admin' },
        },
      },
      post: {
        tags: ['Users'],
        summary: 'Tambah akun Admin baru (Admin)',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['name', 'email', 'password'],
                properties: {
                  name: { type: 'string', example: 'Admin Dua' },
                  email: { type: 'string', example: 'admin2@pawonrisra.com' },
                  password: { type: 'string', minLength: 6, example: 'admin123' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Akun Admin baru berhasil ditambahkan' },
          400: { description: 'Input tidak valid atau email sudah terdaftar' },
          403: { description: 'Hanya untuk Admin' },
        },
      },
    },
    '/api/users/{id}': {
      put: {
        tags: ['Users'],
        summary: 'Ubah status keaktifan akun pengguna (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer' },
            description: 'ID pengguna',
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['status'],
                properties: {
                  status: { type: 'string', enum: ['Aktif', 'Nonaktif'], example: 'Nonaktif' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Status keaktifan akun berhasil diperbarui' },
          400: { description: 'Status tidak valid atau mengubah akun yang sedang login' },
          403: { description: 'Hanya untuk Admin' },
          404: { description: 'Pengguna tidak ditemukan' },
        },
      },
      delete: {
        tags: ['Users'],
        summary: 'Hapus akun pengguna (Admin)',
        security: [{ bearerAuth: [] }],
        parameters: [
          {
            in: 'path',
            name: 'id',
            required: true,
            schema: { type: 'integer' },
            description: 'ID pengguna',
          },
        ],
        responses: {
          200: { description: 'Akun pengguna berhasil dihapus' },
          400: { description: 'Sedang login atau sudah memiliki riwayat pesanan' },
          403: { description: 'Hanya untuk Admin' },
          404: { description: 'Pengguna tidak ditemukan' },
        },
      },
    },
  },
};

module.exports = swaggerDocument;