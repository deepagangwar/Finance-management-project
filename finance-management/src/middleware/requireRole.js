const { ForbiddenError } = require('../utils/errors');

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ForbiddenError('Authentication required'));
    }
    if (allowedRoles.length === 0) return next();
    const ok = allowedRoles.some((r) => req.user.role === r);
    if (!ok) {
      return next(new ForbiddenError('Insufficient permissions for this action'));
    }
    next();
  };
}

module.exports = { requireRole };
