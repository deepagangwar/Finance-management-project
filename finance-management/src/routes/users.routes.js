const { Router } = require('express');
const { body, param } = require('express-validator');
const usersController = require('../controllers/users.controller');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/requireRole');
const { ROLES } = require('../constants/roles');
const { validate } = require('../middleware/validate');

const router = Router();

router.use(authenticate);
router.use(requireRole(ROLES.ADMIN));

const mongoId = param('id').isMongoId().withMessage('Invalid user id');

const createValidators = [
  body('email').trim().isEmail().withMessage('Valid email is required'),
  body('password').isString().isLength({ min: 8 }).withMessage('Password must be at least 8 characters'),
  body('name').trim().isLength({ min: 1, max: 120 }).withMessage('Name is required'),
  body('role')
    .optional()
    .isIn(Object.values(ROLES))
    .withMessage('Invalid role'),
  validate,
];

const updateValidators = [
  mongoId,
  body('name').optional().trim().isLength({ min: 1, max: 120 }),
  body('role').optional().isIn(Object.values(ROLES)),
  body('isActive').optional().isBoolean(),
  body('password').optional().isString().isLength({ min: 8 }),
  validate,
];

router.get('/', usersController.list);
router.get('/:id', mongoId, validate, usersController.getOne);
router.post('/', createValidators, usersController.create);
router.patch('/:id', updateValidators, usersController.update);

module.exports = router;
