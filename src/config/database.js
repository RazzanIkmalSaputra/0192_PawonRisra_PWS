const { Sequelize } = require('sequelize');
require('dotenv').config();
require('pg');

const connectionUrl = process.env.DATABASE_URL || process.env.POSTGRES_URL;
const useSsl =
  process.env.DB_SSL === 'true' ||
  Boolean(
    connectionUrl &&
      !connectionUrl.includes('localhost') &&
      !connectionUrl.includes('127.0.0.1')
  );

const commonOptions = {
  dialect: 'postgres',
  logging: false, // Supaya terminal tidak penuh log query SQL mentah
  ...(useSsl
    ? {
        dialectOptions: {
          ssl: {
            require: true,
            rejectUnauthorized: false,
          },
        },
      }
    : {}),
};

const sequelize = connectionUrl
  ? new Sequelize(connectionUrl, commonOptions)
  : new Sequelize(
      process.env.DB_NAME,
      process.env.DB_USER,
      process.env.DB_PASS,
      {
        host: process.env.DB_HOST,
        port: process.env.DB_PORT || 5432,
        ...commonOptions,
      }
    );

module.exports = sequelize;