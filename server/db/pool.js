const { Pool, types } = require('pg');
const config = require('../config');

// Return DATE (1082) as YYYY-MM-DD string instead of JS Date object
types.setTypeParser(1082, (val) => val);

const poolConfig = {
  connectionString: config.databaseUrl,
  // Give up on a new connection after 5 s instead of waiting for the OS TCP
  // timeout, so /api/health answers 503 quickly when the database is down.
  connectionTimeoutMillis: 5000,
};

if (config.databaseSsl) {
  poolConfig.ssl = { rejectUnauthorized: false };
}

const pool = new Pool(poolConfig);

// An idle connection can be closed by the server (database restart, idle
// timeout). Without a listener this 'error' event would crash the process;
// the pool drops the dead connection by itself.
pool.on('error', (err) => {
  console.error('Idle PostgreSQL client error:', err.message);
});

module.exports = pool;
