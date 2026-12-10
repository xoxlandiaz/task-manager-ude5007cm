const pool = require('../db/pool');
const { verifyToken } = require('../utils/jwt');

const SESSION_ENDED = {
  error: 'Your session has ended. Please log in again.',
  details: [],
};

// Checks the JWT, then that it is still current: a password change raises
// users.token_version, which ends every token issued before it. Tokens from
// before migration 006 carry no "ver" and count as version 0.
async function auth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Authentication token required',
      details: [],
    });
  }

  const token = authHeader.slice(7).trim();
  let payload;
  try {
    payload = verifyToken(token);
  } catch (err) {
    return res.status(401).json({
      error: 'Invalid or expired token',
      details: [],
    });
  }

  try {
    const result = await pool.query('SELECT token_version FROM users WHERE id = $1', [payload.id]);
    if (result.rows.length === 0 || result.rows[0].token_version !== (payload.ver || 0)) {
      return res.status(401).json(SESSION_ENDED);
    }
  } catch (err) {
    return next(err);
  }

  req.user = payload;
  next();
}

module.exports = auth;
module.exports.SESSION_ENDED = SESSION_ENDED;
