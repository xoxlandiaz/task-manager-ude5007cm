const pool = require('../db/pool');
const { hashPassword, comparePassword } = require('../utils/password');
const { signToken } = require('../utils/jwt');
const { SESSION_ENDED } = require('../middleware/auth');

// { token, user } for a users row; token_version goes into the token only.
function session(row) {
  const user = { id: row.id, name: row.name, email: row.email };
  return { token: signToken({ ...user, ver: row.token_version }), user };
}

// Both updates below run only while the request's token version is still the
// current one (AND token_version = $n). The middleware checked it a moment
// earlier, but a password change may commit in between: without this a stolen
// token could rename the user at that instant and get back a fresh token with
// the new version, surviving the password change.

// PUT /api/users/me — change the display name. The name is also inside the
// JWT, so a fresh token comes back for the client to store.
async function updateProfile(req, res, next) {
  try {
    const name = req.body.name.trim();
    const result = await pool.query(
      `UPDATE users SET name = $1 WHERE id = $2 AND token_version = $3
       RETURNING id, name, email, token_version`,
      [name, req.user.id, req.user.ver || 0]
    );
    if (result.rows.length === 0) {
      return res.status(401).json(SESSION_ENDED);
    }
    return res.json(session(result.rows[0]));
  } catch (err) {
    next(err);
  }
}

// PUT /api/users/me/password — needs the current password. A wrong one is a
// 400 on the field, not a 401: the session itself is still valid.
// Raising token_version ends every other session (a stolen token included);
// this browser gets a new token and stays logged in.
async function changePassword(req, res, next) {
  try {
    const { current_password: currentPassword, new_password: newPassword } = req.body;
    const result = await pool.query('SELECT id, password_hash FROM users WHERE id = $1', [req.user.id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found', details: [] });
    }
    if (!(await comparePassword(currentPassword, result.rows[0].password_hash))) {
      return res.status(400).json({
        error: 'Validation failed',
        details: [{ field: 'current_password', message: 'Current password is incorrect' }],
      });
    }
    const passwordHash = await hashPassword(newPassword);
    const updated = await pool.query(
      `UPDATE users SET password_hash = $1, token_version = token_version + 1
       WHERE id = $2 AND token_version = $3 RETURNING id, name, email, token_version`,
      [passwordHash, req.user.id, req.user.ver || 0]
    );
    if (updated.rows.length === 0) {
      return res.status(401).json(SESSION_ENDED);
    }
    return res.json(session(updated.rows[0]));
  } catch (err) {
    next(err);
  }
}

// GET /api/users/me/tasks — tasks assigned to me in projects I am still a
// member of: open ones first, then by due date (no date last).
async function listMyTasks(req, res, next) {
  try {
    const result = await pool.query(
      `SELECT t.id, t.project_id, p.name AS project_name, t.title, t.status,
              t.priority, t.due_date, t.created_at, t.updated_at
       FROM tasks t
       JOIN projects p ON p.id = t.project_id
       JOIN project_members pm ON pm.project_id = t.project_id AND pm.user_id = t.assignee_id
       WHERE t.assignee_id = $1
       ORDER BY (t.status = 'done'), t.due_date ASC NULLS LAST, t.created_at ASC`,
      [req.user.id]
    );
    return res.json(result.rows);
  } catch (err) {
    next(err);
  }
}

module.exports = { updateProfile, changePassword, listMyTasks };
