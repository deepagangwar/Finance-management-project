const User = require('../models/User');
const { ROLES } = require('../constants/roles');
const userService = require('../services/user.service');
const { signToken } = require('../middleware/auth');
const { UnauthorizedError, AppError } = require('../utils/errors');

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
    if (!user || !(await user.comparePassword(password))) {
      throw new UnauthorizedError('Invalid email or password');
    }
    if (!user.isActive) {
      throw new AppError('Account is inactive', 403, 'FORBIDDEN');
    }
    const token = signToken(user);
    res.json({
      token,
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (e) {
    next(e);
  }
}

async function bootstrap(req, res, next) {
  try {
    const count = await userService.countUsers();
    if (count > 0) {
      throw new AppError('Bootstrap is only allowed when no users exist', 403, 'FORBIDDEN');
    }
    const { email, password, name } = req.body;
    const user = await userService.createUser({
      email,
      password,
      name,
      role: ROLES.ADMIN,
    });
    const token = signToken({ _id: user._id, role: user.role });
    res.status(201).json({
      token,
      user: {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        role: user.role,
      },
    });
  } catch (e) {
    next(e);
  }
}

module.exports = { login, bootstrap };
