const { validationResult } = require('express-validator');
const { AppError } = require('../utils/errors');

function validate(req, res, next) {
  const result = validationResult(req);
  if (!result.isEmpty()) {
    const msg = result
      .array()
      .map((e) => e.msg)
      .join('; ');
    return next(new AppError(msg, 422, 'VALIDATION_ERROR'));
  }
  next();
}

module.exports = { validate };
