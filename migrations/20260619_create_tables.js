exports.up = function (knex) {
  return knex.schema
    .createTable('users', function (table) {
      table.increments('id').primary();
      table.string('mobile').notNullable().unique();
      table.string('password').notNullable();
      table.string('name');
      table.string('role').notNullable().defaultTo('user');
      table.timestamp('created_at').defaultTo(knex.fn.now());
    })
    .createTable('master_brands', function (table) {
      table.increments('id').primary();
      table.string('name').notNullable().unique();
      table.string('logo');
      table.string('url');
      table.string('affiliate_url');
      table.boolean('active').defaultTo(true);
      table.timestamp('created_at').defaultTo(knex.fn.now());
    })
    .createTable('coupons', function (table) {
      table.increments('id').primary();
      table.string('title').notNullable();
      table.string('code').notNullable();
      table.string('brand').notNullable();
      table.integer('brand_id').unsigned().references('id').inTable('master_brands').onDelete('SET NULL');
      table.text('description');
      table.string('logo');
      table.string('affiliateUrl');
      table.boolean('public').defaultTo(false);
      table.boolean('exclusive').defaultTo(false);
      table.string('expiry');
      table.integer('user_id').unsigned().references('id').inTable('users').onDelete('CASCADE');
      table.boolean('used').defaultTo(false);
      table.timestamp('created_at').defaultTo(knex.fn.now());
    })
    .createTable('coupon_uses', function (table) {
      table.increments('id').primary();
      table.integer('coupon_id').unsigned().references('id').inTable('coupons').onDelete('CASCADE');
      table.integer('user_id').unsigned().references('id').inTable('users').onDelete('CASCADE');
      table.timestamp('used_at').defaultTo(knex.fn.now());
    });
};

exports.down = function (knex) {
  return knex.schema
    .dropTableIfExists('coupon_uses')
    .dropTableIfExists('coupons')
    .dropTableIfExists('master_brands')
    .dropTableIfExists('users');
};
