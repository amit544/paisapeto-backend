const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { Op } = require('sequelize');
const { User, Brand, Coupon, CouponUse } = require('./models');
const { PORT, JWT_SECRET, TOKEN_EXPIRY, allowedOrigins } = require('./config');

const app = express();

app.use(helmet());

// Restrict CORS to the deployed frontend(s). Set CORS_ORIGIN to a
// comma-separated list of allowed origins (e.g. your Railway URL). When unset,
// all origins are allowed — convenient for local dev. In production the config
// module hard-fails if CORS_ORIGIN is missing, so this is never open in prod.
app.use(
  cors(
    allowedOrigins.length
      ? {
          origin(origin, callback) {
            // Allow non-browser clients (curl, health checks) with no Origin.
            if (!origin || allowedOrigins.includes(origin)) {
              return callback(null, true);
            }
            return callback(new Error(`Origin ${origin} not allowed by CORS`));
          }
        }
      : {}
  )
);
app.use(express.json());

// Wraps an async route handler so rejected promises flow to the error
// middleware instead of becoming unhandled rejections.
const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

// Throttle auth endpoints to blunt brute-force and registration spam.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many attempts, please try again later' }
});

const textLikeOperator = Brand.sequelize.getDialect() === 'postgres' ? Op.iLike : Op.like;

function textLike(value) {
  return { [textLikeOperator]: `%${value}%` };
}

function generateToken(user) {
  return jwt.sign(
    { id: user.id, mobile: user.mobile, role: user.role || 'user' },
    JWT_SECRET,
    { expiresIn: TOKEN_EXPIRY }
  );
}

async function authenticate(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing authorization token' });
  }

  const token = authHeader.slice(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findByPk(decoded.id);
    if (!user) {
      return res.status(401).json({ error: 'Invalid token user' });
    }
    req.user = { id: user.id, mobile: user.mobile, role: user.role };
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

async function authenticateOptional(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next();
  }

  const token = authHeader.slice(7);
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await User.findByPk(decoded.id);
    if (user) {
      req.user = { id: user.id, mobile: user.mobile, role: user.role };
    }
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
  next();
}

app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

app.post('/auth/register', authLimiter, asyncHandler(async (req, res) => {
  const { mobile, password, name } = req.body;
  if (!mobile || !password) {
    return res.status(400).json({ error: 'mobile and password are required' });
  }

  const existingUser = await User.findOne({ where: { mobile } });
  if (existingUser) {
    return res.status(409).json({ error: 'Mobile number already registered' });
  }

  const hashedPassword = await bcrypt.hash(password, 10);
  const user = await User.create({
    mobile,
    password: hashedPassword,
    name: name || null,
    role: 'user'
  });
  return res.status(201).json({
    message: 'Registration successful',
    token: generateToken(user),
    user: { id: user.id, mobile: user.mobile, name: user.name, role: user.role }
  });
}));

app.post('/auth/login', authLimiter, asyncHandler(async (req, res) => {
  const { mobile, password } = req.body;
  if (!mobile || !password) {
    return res.status(400).json({ error: 'mobile and password are required' });
  }

  const user = await User.findOne({ where: { mobile } });
  if (!user) {
    return res.status(401).json({ error: 'Invalid mobile or password' });
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid mobile or password' });
  }

  return res.json({
    token: generateToken(user),
    user: { id: user.id, mobile: user.mobile, name: user.name, role: user.role }
  });
}));

app.get('/me', authenticate, asyncHandler(async (req, res) => {
  const user = await User.findByPk(req.user.id);
  if (!user) {
    return res.status(404).json({ error: 'User not found' });
  }
  return res.json({ id: user.id, mobile: user.mobile, name: user.name, role: user.role });
}));

app.post('/coupons', authenticate, asyncHandler(async (req, res) => {
  const {
    title,
    code,
    brand,
    brandId,
    description,
    logo,
    affiliateUrl,
    expiry,
    public: isPublic,
    exclusive
  } = req.body;

  if (!code) {
    return res.status(400).json({ error: 'coupon code is required' });
  }

  const isAdmin = req.user.role === 'admin';
  let masterBrand = null;
  if (brandId) {
    masterBrand = await Brand.findOne({ where: { id: brandId, active: true } });
    if (!masterBrand) {
      return res.status(400).json({ error: 'Selected brand was not found' });
    }
  }

  if (!isAdmin && !masterBrand) {
    return res.status(400).json({ error: 'Please choose a listed brand for your personal coupon' });
  }

  const couponBrand = masterBrand?.name || brand || 'Personal';
  const coupon = await Coupon.create({
    title: title || `${couponBrand} coupon`,
    code,
    brand: couponBrand,
    brand_id: masterBrand?.id || null,
    description: description || null,
    logo: masterBrand?.logo || (isAdmin ? logo || null : null),
    affiliateUrl: masterBrand?.affiliate_url || masterBrand?.url || (isAdmin ? affiliateUrl || null : null),
    expiry: expiry || null,
    public: isAdmin ? Boolean(isPublic) : false,
    exclusive: isAdmin ? Boolean(exclusive) : false,
    user_id: req.user.id,
    used: false
  });
  return res.status(201).json(coupon);
}));

app.get('/coupons', authenticateOptional, asyncHandler(async (req, res) => {
  const { q, mine, brand } = req.query;
  const where = {};

  if (mine === 'true') {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required to view your coupons' });
    }
    where.user_id = req.user.id;
  } else if (req.user) {
    where[Op.or] = [{ public: true }, { user_id: req.user.id }];
  } else {
    where.public = true;
  }

  if (brand) {
    where.brand = textLike(brand);
  }

  const searchWhere = q
    ? {
        [Op.or]: [
          { title: textLike(q) },
          { code: textLike(q) },
          { brand: textLike(q) },
          { description: textLike(q) }
        ]
      }
    : null;

  const coupons = await Coupon.findAll({
    where: searchWhere ? { [Op.and]: [where, searchWhere] } : where,
    include: [{ model: Brand, required: false }]
  });

  res.json(coupons);
}));

app.post('/coupons/:id/use', authenticate, asyncHandler(async (req, res) => {
  const { id } = req.params;
  const coupon = await Coupon.findByPk(id);
  if (!coupon) {
    return res.status(404).json({ error: 'Coupon not found' });
  }

  if (coupon.user_id !== req.user.id && !coupon.public) {
    return res.status(403).json({ error: 'You can only use your own private coupons or public coupons' });
  }

  await CouponUse.create({ coupon_id: id, user_id: req.user.id });
  coupon.used = true;
  await coupon.save();

  return res.json({ message: 'Coupon used', couponId: id });
}));

app.get('/search', authenticateOptional, asyncHandler(async (req, res) => {
  const q = req.query.q || '';
  const searchWhere = q
    ? {
        [Op.or]: [
          { title: textLike(q) },
          { code: textLike(q) },
          { brand: textLike(q) },
          { description: textLike(q) }
        ]
      }
    : {};

  const couponWhere = req.user
    ? { [Op.or]: [{ public: true }, { user_id: req.user.id }] }
    : { public: true };

  const coupons = await Coupon.findAll({
    where: { [Op.and]: [couponWhere, searchWhere] },
    include: [{ model: Brand, required: false }]
  });

  const brands = await Brand.findAll({
    where: q
      ? {
          [Op.or]: [
            { name: textLike(q) },
            { affiliate_url: textLike(q) },
            { url: textLike(q) }
          ]
        }
      : { active: true }
  });

  res.json({ coupons, brands });
}));

app.post('/brands', authenticate, asyncHandler(async (req, res) => {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only admin can add affiliate brands' });
  }

  const { name, logo, url, affiliate_url, active } = req.body;
  if (!name) {
    return res.status(400).json({ error: 'name is required' });
  }

  const brand = await Brand.create({
    name,
    logo: logo || null,
    url: url || null,
    affiliate_url: affiliate_url || url || null,
    active: active !== false
  });
  res.status(201).json(brand);
}));

app.get('/brands', asyncHandler(async (req, res) => {
  const q = req.query.q || '';
  const brands = await Brand.findAll({
    where: q
      ? {
          [Op.or]: [
            { name: textLike(q) },
            { affiliate_url: textLike(q) },
            { url: textLike(q) }
          ]
        }
      : { active: true },
    order: [['name', 'ASC']]
  });
  res.json(brands);
}));

app.use((req, res) => {
  res.status(404).json({ error: 'Not found' });
});

// Centralised error handler: async handlers funnel rejections here via
// asyncHandler, so a DB failure returns a clean 500 instead of crashing the
// process or hanging the request.
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err && err.message && err.message.includes('not allowed by CORS')) {
    return res.status(403).json({ error: err.message });
  }
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Only start a long-running server when run directly (local dev).
// When required by a serverless function (Netlify), we just export the app.
if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`Backend listening on http://localhost:${PORT}`);
  });
}

module.exports = app;
