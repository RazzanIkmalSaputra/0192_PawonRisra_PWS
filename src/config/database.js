const { Sequelize } = require('sequelize');
require('dotenv').config();
require('pg');

const sequelize = new Sequelize(
  process.env.DB_NAME,
  process.env.DB_USER,
  process.env.DB_PASS,
  {
    host: process.env.DB_HOST,
    port: process.env.DB_PORT || 5432,
    dialect: 'postgres',
    logging: false, // Supaya terminal tidak penuh log query SQL mentah
  }
);

module.exports = sequelize;