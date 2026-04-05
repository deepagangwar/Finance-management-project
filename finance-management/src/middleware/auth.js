const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { UnauthorizedError, ForbiddenError } = require('../utils/errors');

function signToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is not configured');
  return jwt.sign(
    { sub: user._id.toString(), role: user.role },
    secret,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

async function authenticate(req, res, next) {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      throw new UnauthorizedError('Missing or invalid Authorization header');
    }
    const token = header.slice(7);
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new UnauthorizedError('Server auth misconfiguration');
    const payload = jwt.verify(token, secret);
    const user = await User.findById(payload.sub);
    if (!user) throw new UnauthorizedError('User no longer exists');
    if (!user.isActive) throw new ForbiddenError('Account is inactive');
    req.user = { id: user._id.toString(), role: user.role, email: user.email, name: user.name };
    req.userDoc = user;
    next();
  } catch (err) {
    if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
      return next(new UnauthorizedError('Invalid or expired token'));
    }
    next(err);
  }
}

module.exports = { authenticate, signToken };
