const { Router } = require('express');
const { query } = require('express-validator');
const dashboardController = require('../controllers/dashboard.controller');
const { authenticate } = require('../middleware/auth');
const { validate } = require('../middleware/validate');

const router = Router();

router.use(authenticate);

const rangeValidators = [
  query('from').optional().isISO8601(),
  query('to').optional().isISO8601(),
  validate,
];

router.get('/summary', rangeValidators, dashboardController.summary);
router.get('/by-category', rangeValidators, dashboardController.byCategory);
router.get(
  '/trends',
  rangeValidators,
  query('granularity').optional().isIn(['month', 'week']),
  validate,
  dashboardController.trends
);
router.get(
  '/recent',
  rangeValidators,
  query('limit').optional().isInt({ min: 1, max: 50 }),
  validate,
  dashboardController.recent
);

module.exports = router;
