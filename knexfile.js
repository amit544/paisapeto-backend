require('dotenv').config();
const path = require('path');

const isSqlite = process.env.DB_CLIENT === 'sqlite3';
const useSsl = process.env.DB_SSL === 'true';
let connection;

if (process.env.DATABASE_URL) {
  connection = process.env.DATABASE_URL;
} else if (isSqlite) {
  connection = {
    filename: path.resolve(__dirname, process.env.DB_FILENAME || 'dev.sqlite3')
  };
} else {
  connection = {
    host: process.env.DB_HOST || '127.0.0.1',
    port: process.env.DB_PORT || '5432',
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'paisapeeto_dev'
  };

  if (useSsl) {
    connection.ssl = { rejectUnauthorized: false };
  }
}

module.exports = {
  development: {
    client: process.env.DB_CLIENT || 'postgresql',
    connection,
    ...(isSqlite ? { useNullAsDefault: true } : {}),
    pool: {
      min: 2,
      max: 10
    },
    migrations: {
      directory: path.resolve(__dirname, 'migrations')
    },
    seeds: {
      directory: path.resolve(__dirname, 'seeds')
    }
  }
};
