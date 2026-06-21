const sequelize = require('./db');
const { User, Brand, Coupon, CouponUse } = require('./models');

async function syncDatabase() {
  await sequelize.authenticate();

  const isProduction = process.env.NODE_ENV === 'production';
  const forceSync = process.env.DB_FORCE_SYNC === 'true';

  // `sync({ alter })` lets Sequelize infer and mutate the live schema, which can
  // silently drop columns and lose data. Never run it against production — use
  // the knex migrations in /migrations there. `force` drops every table, so it
  // is doubly forbidden in production.
  if (isProduction) {
    if (forceSync) {
      throw new Error('DB_FORCE_SYNC is not allowed in production — it drops all tables.');
    }
    await sequelize.sync();
    console.log('Database synced (no alter; run migrations for schema changes)');
    return;
  }

  await sequelize.sync({ force: forceSync, alter: !forceSync });
  console.log(`Database synced${forceSync ? ' with force' : ''}`);
}

syncDatabase().catch((error) => {
  console.error('Failed to sync database:', error);
  process.exit(1);
});
