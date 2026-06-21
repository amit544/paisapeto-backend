require('dotenv').config();

const isProduction = process.env.NODE_ENV === 'production';

// In production we refuse to start with insecure defaults. These would
// otherwise let anyone forge tokens (known JWT secret) or hit the API from
// any origin (open CORS), so fail loudly instead of silently degrading.
function requireInProduction(name, value) {
  if (isProduction && !value) {
    throw new Error(
      `Missing required environment variable "${name}" in production. ` +
        'Refusing to start with an insecure default.'
    );
  }
  return value;
}

const JWT_SECRET = requireInProduction('JWT_SECRET', process.env.JWT_SECRET);
const corsOriginRaw = requireInProduction('CORS_ORIGIN', process.env.CORS_ORIGIN);

const allowedOrigins = (corsOriginRaw || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

module.exports = {
  isProduction,
  PORT: process.env.PORT || 4000,
  // Only used outside production; production hard-fails above if unset.
  JWT_SECRET: JWT_SECRET || 'paisapeeto_secret_key',
  TOKEN_EXPIRY: '7d',
  allowedOrigins
};
