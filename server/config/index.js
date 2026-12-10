require('dotenv').config({ quiet: true });

const isProd = process.env.NODE_ENV === 'production';
if (isProd && (!process.env.JWT_SECRET || process.env.JWT_SECRET === 'change-me')) {
  throw new Error('JWT_SECRET must be set to a strong random value in production');
}

const nodeEnv = process.env.NODE_ENV || 'development';

// Reads a non-negative integer from the environment; 0 is a valid value.
function intFromEnv(name, fallback) {
  const value = parseInt(process.env[name], 10);
  return Number.isInteger(value) && value >= 0 ? value : fallback;
}

const config = {
  port: parseInt(process.env.PORT, 10) || 3000,
  nodeEnv,
  databaseUrl: process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/crewdo',
  databaseSsl: process.env.DATABASE_SSL === 'true',
  jwtSecret: process.env.JWT_SECRET || 'crewdo-default-secret-key-change-in-production',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS, 10) || 10,
  // Brute-force protection for /api/auth, per client IP and 15-minute window.
  // 0 turns a limit off. Off by default under NODE_ENV=test, where the test
  // suites register and log in far more often than a person would.
  loginFailureLimit: intFromEnv('LOGIN_FAILURE_LIMIT', nodeEnv === 'test' ? 0 : 10),
  registerLimit: intFromEnv('REGISTER_LIMIT', nodeEnv === 'test' ? 0 : 20),
  // Origins of a frontend hosted elsewhere (e.g. https://crewdo.vercel.app),
  // comma-separated. Trailing slashes are ignored.
  corsOrigins: (process.env.CORS_ORIGIN || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean),
};

module.exports = config;
