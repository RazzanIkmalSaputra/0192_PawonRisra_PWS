const express = require('express');
const cors = require('cors');
const path = require('path');
const swaggerUi = require('swagger-ui-express');
require('dotenv').config();

const { sequelize } = require('./models');
const seedDefaultUsers = require('./config/seedDefaultUsers');
const swaggerDocument = require('./config/swagger');
const authRoutes = require('./routes/authRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const stockMovementRoutes = require('./routes/stockMovementRoutes');
const userRoutes = require('./routes/userRoutes');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Dokumentasi Swagger UI (menggunakan CDN agar aset tampil di Vercel)
const SWAGGER_CSS_URL =
  'https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.11.0/swagger-ui.min.css';

app.use(
  '/api-docs',
  swaggerUi.serve,
  swaggerUi.setup(swaggerDocument, {
    customCssUrl: SWAGGER_CSS_URL,
    customJs: [
      'https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.11.0/swagger-ui-bundle.js',
      'https://cdnjs.cloudflare.com/ajax/libs/swagger-ui/5.11.0/swagger-ui-standalone-preset.js',
    ],
  })
);

app.get('/', (req, res) => {
  res.status(200).json({
    message: 'REST API Pawon Risra berjalan normal',
    docs: '/api-docs',
    version: '1.0',
  });
});

app.get('/api', (req, res) => {
  res.status(200).json({
    message: 'REST API Pawon Risra berjalan normal',
    docs: '/api-docs',
    version: '1.0',
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/stock-movements', stockMovementRoutes);
app.use('/api/users', userRoutes);

const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('Koneksi ke PostgreSQL (pawon_risra) berhasil.');

    await sequelize.sync({ alter: true });
    console.log('Seluruh 7 tabel ERD berhasil disinkronkan.');

    await seedDefaultUsers();

    app.listen(PORT, () => {
      console.log(`Server Pawon Risra berjalan di http://localhost:${PORT}/api`);
      console.log(`Dokumentasi Swagger di http://localhost:${PORT}/api-docs`);
    });
  } catch (error) {
    console.error('Gagal menghubungkan ke database:', error.message);
  }
};

// Hanya jalankan app.listen() saat di lokal, bukan di Vercel
if (!process.env.VERCEL) {
  startServer();
}

// Wajib di-export untuk Vercel Serverless
module.exports = app;