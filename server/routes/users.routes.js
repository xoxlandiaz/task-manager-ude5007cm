const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const usersController = require('../controllers/users.controller');
const authMiddleware = require('../middleware/auth');
const validate = require('../middleware/validate');
const { passwordChangeLimiter } = require('../middleware/rateLimit');
const { validateUpdateProfile, validateChangePassword } = require('../validators');

router.use(authMiddleware);

// Same handler as GET /api/auth/me, kept under /users for API consumers.
router.get('/me', authController.me);
router.put('/me', validate(validateUpdateProfile), usersController.updateProfile);
router.put('/me/password', passwordChangeLimiter, validate(validateChangePassword), usersController.changePassword);
router.get('/me/tasks', usersController.listMyTasks);
// There is deliberately no user list or lookup by id: it would hand every
// account's email to anyone who registers. Members are added by exact email.

module.exports = router;
