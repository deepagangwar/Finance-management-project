const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const { body } = require('express-validator');
const authController = require('../controllers/auth.controller');
const { validate } = require('../middleware/validate');

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
});

const loginValidators = [
  body('email').trim().isEmail().withMessage('Valid email is required'),
  body('password').isString().notEmpty().withMessage('Password is required'),
  validate,
];

const bootstrapValidators = [
  body('email').trim().isEmail().withMessage('Valid email is required'),
  body('password').isString().isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('name').trim().isLength({ min: 1, max: 120 }).withMessage('Name is required'),
  validate,
];

router.post('/login', authLimiter, loginValidators, authController.login);
router.post('/bootstrap', authLimiter, bootstrapValidators, authController.bootstrap);

module.exports = router;
