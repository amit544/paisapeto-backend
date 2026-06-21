const bcrypt = require('bcryptjs');
const { User, Brand, Coupon } = require('./models');

async function seedDatabase() {
  const adminPassword = await bcrypt.hash('admin1234', 10);
  const [admin] = await User.findOrCreate({
    where: { mobile: '9999999999' },
    defaults: {
      password: adminPassword,
      name: 'Admin',
      role: 'admin'
    }
  });

  const brandSeeds = [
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
    },
    {
      name: 'Ajio',
      logo: null,
      url: 'https://www.ajio.com',
      affiliate_url: 'https://www.ajio.com/?affid=affiliate-id'
    },
    {
      name: 'Tata CLiQ',
      logo: null,
      url: 'https://www.tatacliq.com',
      affiliate_url: 'https://www.tatacliq.com/?affid=affiliate-id'
    },
    {
      name: 'Nykaa',
      logo: null,
      url: 'https://www.nykaa.com',
      affiliate_url: 'https://www.nykaa.com/?affid=affiliate-id'
    }
  ];

  for (const brandSeed of brandSeeds) {
    await Brand.findOrCreate({
      where: { name: brandSeed.name },
      defaults: brandSeed
    });
  }

  if (admin) {
    const amazon = await Brand.findOne({ where: { name: 'Amazon' } });
    const flipkart = await Brand.findOne({ where: { name: 'Flipkart' } });
    const myntra = await Brand.findOne({ where: { name: 'Myntra' } });

    await Coupon.findOrCreate({
      where: { code: 'AMZ270' },
      defaults: {
        title: 'Up to 70% OFF',
        code: 'AMZ270',
        brand: 'Amazon',
        brand_id: amazon?.id || null,
        description: 'Get exclusive discounts on electronics, fashion, and more',
        logo: amazon?.logo || null,
        affiliateUrl: amazon?.affiliate_url || null,
        public: true,
        exclusive: true,
        user_id: admin.id
      }
    });

    await Coupon.findOrCreate({
      where: { code: 'FLIP80' },
      defaults: {
        title: 'Up to 80% OFF',
        code: 'FLIP80',
        brand: 'Flipkart',
        brand_id: flipkart?.id || null,
        description: 'Shop from thousands of brands with amazing discounts',
        logo: flipkart?.logo || null,
        affiliateUrl: flipkart?.affiliate_url || null,
        public: true,
        user_id: admin.id
      }
    });

    await Coupon.findOrCreate({
      where: { code: 'MYN60' },
      defaults: {
        title: 'Up to 80% OFF',
        code: 'MYN60',
        brand: 'Myntra',
        brand_id: myntra?.id || null,
        description: 'Fashion, footwear, and accessories at unbeatable prices',
        logo: myntra?.logo || null,
        affiliateUrl: myntra?.affiliate_url || null,
        public: true,
        user_id: admin.id
      }
    });

    const masterBrands = await Brand.findAll();
    for (const masterBrand of masterBrands) {
      await Coupon.update(
        {
          brand_id: masterBrand.id,
          logo: masterBrand.logo || null,
          affiliateUrl: masterBrand.affiliate_url || masterBrand.url || null
        },
        {
          where: {
            brand: masterBrand.name,
            brand_id: null
          }
        }
      );
    }
  }

  console.log('Seed data created. Admin mobile: 9999999999 password: admin1234');
}

seedDatabase().catch((error) => {
  console.error('Failed to seed database:', error);
  process.exit(1);
});
