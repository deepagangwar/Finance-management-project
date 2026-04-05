const { Router } = require('express');
const { body, param, query } = require('express-validator');
const recordsController = require('../controllers/records.controller');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/requireRole');
const { ROLES } = require('../constants/roles');
const { validate } = require('../middleware/validate');
const FinancialRecord = require('../models/FinancialRecord');
const { TYPES } = FinancialRecord;

const router = Router();

router.use(authenticate);

const mongoId = param('id').isMongoId().withMessage('Invalid record id');

const listValidators = [
  query('type').optional().isIn(TYPES),
  query('category').optional().isString().trim().isLength({ max: 64 }),
  query('from').optional().isISO8601(),
  query('to').optional().isISO8601(),
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  validate,
];

const createValidators = [
  body('amount').isFloat({ gt: 0 }).withMessage('Amount must be a positive number'),
  body('type').isIn(TYPES).withMessage('Type must be income or expense'),
  body('category').trim().isLength({ min: 1, max: 64 }).withMessage('Category is required'),
  body('date').isISO8601().toDate().withMessage('Valid ISO date is required'),
  body('notes').optional().isString().isLength({ max: 2000 }),
  validate,
];

const updateValidators = [
  mongoId,
  body('amount').optional().isFloat({ gt: 0 }),
  body('type').optional().isIn(TYPES),
  body('category').optional().trim().isLength({ min: 1, max: 64 }),
  body('date').optional().isISO8601().toDate(),
  body('notes').optional().isString().isLength({ max: 2000 }),
  validate,
];

router.get('/', requireRole(ROLES.ANALYST, ROLES.ADMIN), listValidators, recordsController.list);
router.get('/:id', requireRole(ROLES.ANALYST, ROLES.ADMIN), mongoId, validate, recordsController.getOne);
router.post('/', requireRole(ROLES.ADMIN), createValidators, recordsController.create);
router.patch('/:id', requireRole(ROLES.ADMIN), updateValidators, recordsController.update);
router.delete(
  '/:id',
  requireRole(ROLES.ADMIN),
  mongoId,
  query('hard').optional().isIn(['true', 'false']),
  validate,
  recordsController.remove
);

module.exports = router;
