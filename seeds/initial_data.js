exports.seed = async function (knex) {
  await knex('coupon_uses').del();
  await knex('coupons').del();
  await knex('master_brands').del();
  await knex('users').del();

  await knex('master_brands').insert([
    {
      name: 'Amazon',
      logo: 'https://img.icons8.com/color/96/000000/amazon.png',
      url: 'https://www.amazon.in',
      affiliate_url: 'https://www.amazon.in/?tag=affiliate-id'
    },
    {
      name: 'Flipkart',
      logo: 'https://img.icons8.com/color/96/000000/flipkart.png',
      url: 'https://www.flipkart.com',
      affiliate_url: 'https://www.flipkart.com/?affid=affiliate-id'
    },
    {
      name: 'Myntra',
      logo: 'https://img.icons8.com/color/96/000000/myntra.png',
      url: 'https://www.myntra.com',
      affiliate_url: 'https://www.myntra.com/?affid=affiliate-id'
    }
  ]);
};
