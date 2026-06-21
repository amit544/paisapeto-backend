require('dotenv').config();
const { Sequelize } = require('sequelize');

const DB_CLIENT = process.env.DB_CLIENT || 'postgresql';
const dialect = DB_CLIENT === 'postgresql' ? 'postgres' : DB_CLIENT;
const isSqlite = dialect === 'sqlite';
const useSsl = process.env.DB_SSL === 'true';

let sequelize;

if (process.env.DATABASE_URL) {
  sequelize = new Sequelize(process.env.DATABASE_URL, {
    dialect,
    logging: false,
    // Keep the pool small: serverless functions are short-lived and Aiven's
    // free tier caps total connections. Each warm function instance holds <= 2.
    pool: { max: 2, min: 0, idle: 10000, acquire: 30000 },
    dialectOptions: useSsl
      ? {
          ssl: {
            require: true,
            rejectUnauthorized: false
          }
        }
      : {}
  });
} else if (isSqlite) {
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: process.env.DB_FILENAME || 'dev.sqlite3',
    logging: false
  });
} else {
  sequelize = new Sequelize(
    process.env.DB_NAME || 'paisapeeto_dev',
    process.env.DB_USER || 'postgres',
    process.env.DB_PASSWORD || '',
    {
      host: process.env.DB_HOST || '127.0.0.1',
      port: process.env.DB_PORT || 5432,
      dialect,
      dialectOptions: useSsl
        ? {
            ssl: {
              require: true,
              rejectUnauthorized: false
            }
          }
        : {},
      logging: false
    }
  );
}

module.exports = sequelize;
