const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const authMiddleware = require('../middleware/auth');
const validate = require('../middleware/validate');
const { loginLimiter, registerLimiter } = require('../middleware/rateLimit');
const { validateRegister, validateLogin } = require('../validators');

router.post('/register', registerLimiter, validate(validateRegister), authController.register);
router.post('/login', loginLimiter, validate(validateLogin), authController.login);
router.get('/me', authMiddleware, authController.me);

module.exports = router;
