const pool = require('../db/pool');
const { hashPassword, comparePassword } = require('../utils/password');
const { signToken } = require('../utils/jwt');

// PUT /api/users/me — change the display name. The name is also inside the
// JWT, so a fresh token comes back for the client to store.
async function updateProfile(req, res, next) {
  try {
    const name = req.body.name.trim();
    const result = await pool.query(
      'UPDATE users SET name = $1 WHERE id = $2 RETURNING id, name, email',
      [name, req.user.id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'User not found', details: [] });
    }
    const user = result.rows[0];
    const token = signToken({ id: user.id, email: user.email, name: user.name });
    return res.json({ token, user });
  } catch (err) {
    next(err);
  }
}

// PUT /api/users/me/password — needs the current password. A wrong one is a
// 400 on the field, not a 401: the session itself is still valid.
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
    await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, req.user.id]);
    return res.status(204).end();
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
