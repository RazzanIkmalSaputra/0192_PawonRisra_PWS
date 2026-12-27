const swaggerDocument = {
  openapi: '3.0.0',
  info: {
    title: 'REST API Pawon Risra',
    version: '1.0.0',
    description: 'Dokumentasi REST API E-Commerce & Manajemen Produk Pawon Risra (Final Project PWS).',
  },
  servers: [
    {
      url: 'http://localhost:3001',
      description: 'Server Lokal (Development)',
    },
    {
      url: '/',
      description: 'Server Vercel (Production)',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
  },
  paths: {
    '/api': {
      get: {
        tags: ['Health Check'],
        summary: 'Cek status API',
        responses: {
          200: { description: 'REST API Pawon Risra berjalan normal' },
        },
      },
    },
    '/api/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Registrasi akun pengguna baru',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  name: { type: 'string', example: 'Budi Santoso' },
                  email: { type: 'string', example: 'budi@example.com' },
                  password: { type: 'string', example: 'password123' },
                },
              },
            },
          },
        },
        responses: {
          201: { description: 'Registrasi berhasil' },
          400: { description: 'Validasi gagal' },
        },
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Login dan dapatkan JWT Token',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                properties: {
                  email: { type: 'string', example: 'admin@pawonrisra.com' },
                  password: { type: 'string', example: 'admin123' },
                },
              },
            },
          },
        },
        responses: {
          200: { description: 'Login berhasil' },
          401: { description: 'Email atau password salah' },
        },
      },
    },
    '/api/categories': {
      get: {
        tags: ['Categories'],
        summary: 'Ambil semua kategori produk',
        responses: { 200: { description: 'Daftar kategori berhasil diambil' } },
      },
      post: {
        tags: ['Categories'],
        summary: 'Tambah kategori baru (Admin)',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Kategori berhasil dibuat' } },
      },
    },
    '/api/products': {
      get: {
        tags: ['Products'],
        summary: 'Ambil semua produk',
        responses: { 200: { description: 'Daftar produk berhasil diambil' } },
      },
      post: {
        tags: ['Products'],
        summary: 'Tambah produk baru (Admin)',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Produk berhasil ditambahkan' } },
      },
    },
    '/api/orders': {
      get: {
        tags: ['Orders'],
        summary: 'Ambil daftar pesanan',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Daftar pesanan berhasil diambil' } },
      },
      post: {
        tags: ['Orders'],
        summary: 'Buat pesanan baru',
        security: [{ bearerAuth: [] }],
        responses: { 201: { description: 'Pesanan berhasil dibuat' } },
      },
    },
    '/api/stock-movements': {
      get: {
        tags: ['Stock Movements'],
        summary: 'Ambil riwayat pergerakan stok',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Riwayat stok berhasil diambil' } },
      },
    },
    '/api/users': {
      get: {
        tags: ['Users'],
        summary: 'Ambil daftar pengguna (Admin)',
        security: [{ bearerAuth: [] }],
        responses: { 200: { description: 'Daftar pengguna berhasil diambil' } },
      },
    },
  },
};

module.exports = swaggerDocument;