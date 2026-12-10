const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const authMiddleware = require('../middleware/auth');

router.use(authMiddleware);

// Same handler as GET /api/auth/me, kept under /users for API consumers.
router.get('/me', authController.me);
// There is deliberately no user list or lookup by id: it would hand every
// account's email to anyone who registers. Members are added by exact email.

module.exports = router;
