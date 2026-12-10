/*
 * Applies every db/migrations/*.sql file in order. Run before the server on
 * Render (render.yaml startCommand), where the free plan has no pre-deploy
 * step and nobody should have to run psql by hand.
 *
 * Every migration is written to be re-runnable (IF NOT EXISTS, CREATE OR
 * REPLACE), so all files run on every start: no bookkeeping table needed.
 * An advisory lock keeps two instances starting at once from interleaving.
 *
 *   npm run migrate        (uses DATABASE_URL, like the server)
 */
const fs = require('fs');
const path = require('path');
const pool = require('../server/db/pool');

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');
const LOCK_ID = 5007; // any constant shared by all instances of this app

async function migrate() {
  const files = fs.readdirSync(MIGRATIONS_DIR).filter((f) => f.endsWith('.sql')).sort();
  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock($1)', [LOCK_ID]);
    for (const file of files) {
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        err.message = `${file}: ${err.message}`;
        throw err;
      }
      console.log(`Applied ${file}`);
    }
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [LOCK_ID]).catch(() => {});
    client.release();
  }
}

migrate()
  .then(() => pool.end())
  .catch((err) => {
    console.error('Migration failed:', err.message);
    process.exit(1);
  });
